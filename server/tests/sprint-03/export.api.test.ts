import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app.js';
import { prisma } from '../../src/db/prisma.js';

describe('CSV Export API Integration (API-S3-02)', () => {
  let participant1Token: string;
  let participant1Id: number;
  let participant2Token: string;
  let emptyParticipantToken: string;
  let managerToken: string;

  const ts = Date.now();
  const p1Email = `export.p1.${ts}@example.com`;
  const p2Email = `export.p2.${ts}@example.com`;
  const emptyEmail = `export.empty.${ts}@example.com`;
  const mgrEmail = `export.mgr.${ts}@example.com`;
  const password = 'Password123!';

  beforeAll(async () => {
    const p1Res = await request(app).post('/api/auth/register').send({
      email: p1Email,
      password,
      fullName: 'Export Participant 1',
      role: Role.PARTICIPANT,
    });
    participant1Token = p1Res.body.token;
    participant1Id = p1Res.body.user.id;

    const p2Res = await request(app).post('/api/auth/register').send({
      email: p2Email,
      password,
      fullName: 'Export Participant 2',
      role: Role.PARTICIPANT,
    });
    participant2Token = p2Res.body.token;

    const emptyRes = await request(app).post('/api/auth/register').send({
      email: emptyEmail,
      password,
      fullName: 'Empty Participant',
      role: Role.PARTICIPANT,
    });
    emptyParticipantToken = emptyRes.body.token;

    const mgrRes = await request(app).post('/api/auth/register').send({
      email: mgrEmail,
      password,
      fullName: 'Export Manager',
      role: Role.PROGRAM_MANAGER,
    });
    managerToken = mgrRes.body.token;

    // Seed Participant 1 habit + log + mood entry in current/past dates
    const habitRes = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({
        title: 'Hydrate, "Daily" Check',
        category: 'Health & Fitness',
        colorHex: '#009688',
        frequency: 'DAILY',
        startDate: '2026-11-01',
        targetCount: 30,
      });

    const habitId = habitRes.body.id;

    await request(app)
      .post('/api/tracking/log')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({
        habitId,
        date: '2026-11-02',
        completed: true,
      });

    await request(app)
      .put('/api/mood/2026-11-02')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({
        moodEmoji: '😌',
        note: 'Steady morning,\nfollowed by "calm" focus',
      });

    // Seed Participant 2 isolated records (must NEVER leak into Participant 1's export)
    await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${participant2Token}`)
      .send({
        title: 'Secret P2 Habit',
        category: 'Finance',
        colorHex: '#448aff',
        frequency: 'DAILY',
        startDate: '2026-11-01',
        targetCount: 15,
      });

    await request(app)
      .put('/api/mood/2026-11-02')
      .set('Authorization', `Bearer ${participant2Token}`)
      .send({
        moodEmoji: '🤩',
        note: 'Private P2 reflection note',
      });
  });

  afterAll(async () => {
    await prisma.habit.deleteMany({
      where: { userId: participant1Id },
    });
    await prisma.user.deleteMany({
      where: {
        email: { in: [p1Email, p2Email, emptyEmail, mgrEmail] },
      },
    });
  });

  it('enforces auth (401) and PARTICIPANT role RBAC (403 for PROGRAM_MANAGER)', async () => {
    const unauth = await request(app).get('/api/export/csv');
    expect(unauth.status).toBe(401);
    expect(unauth.body.error.code).toBe('UNAUTHORIZED');

    const mgrRes = await request(app)
      .get('/api/export/csv')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(mgrRes.status).toBe(403);
    expect(mgrRes.body.error.code).toBe('PARTICIPANT_ROLE_REQUIRED');
  });

  it('validates invalid scope, dataset, and custom date ranges with 422', async () => {
    const badScope = await request(app)
      .get('/api/export/csv?scope=yearly')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(badScope.status).toBe(422);
    expect(badScope.body.error.code).toBe('INVALID_EXPORT_SCOPE');

    const badDataset = await request(app)
      .get('/api/export/csv?dataset=invalid')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(badDataset.status).toBe(422);
    expect(badDataset.body.error.code).toBe('INVALID_EXPORT_DATASET');

    const badCustomOrder = await request(app)
      .get('/api/export/csv?scope=custom&startDate=2026-11-10&endDate=2026-11-01')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(badCustomOrder.status).toBe(422);
    expect(badCustomOrder.body.error.code).toBe('INVALID_DATE_RANGE');

    const missingCustom = await request(app)
      .get('/api/export/csv?scope=custom&startDate=2026-11-01')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(missingCustom.status).toBe(422);
    expect(missingCustom.body.error.code).toBe('INVALID_DATE_FORMAT');
  });

  it('exports RFC-4180 CSV for month, custom, and all scopes with strict participant isolation', async () => {
    const res = await request(app)
      .get('/api/export/csv?scope=custom&dataset=combined&startDate=2026-11-01&endDate=2026-11-03')
      .set('Authorization', `Bearer ${participant1Token}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-type']).toContain('charset=utf-8');
    expect(res.headers['content-disposition']).toMatch(
      /attachment; filename="habitless-export-combined-\d{4}-\d{2}-\d{2}\.csv"/
    );

    const body = res.text;
    expect(body.startsWith('\uFEFF')).toBe(true);
    expect(body).toContain('"Hydrate, ""Daily"" Check"');
    expect(body).toContain('Daily Habit Activity Log,2026-11-02,"Hydrate, ""Daily"" Check",Health & Fitness,Completed,Personal');
    expect(body).toContain('Daily Mood Tracker Log,2026-11-02,😌,Calm,"Steady morning,\nfollowed by ""calm"" focus"');
    expect(body).toContain('Mood Summary,Total Days Logged,1,Most Frequent Mood,😌 Calm');

    // Strict privacy isolation
    expect(body).not.toContain('Secret P2 Habit');
    expect(body).not.toContain('Private P2 reflection note');

    // Dataset filtering: habits only omits Mood Tracker section
    const habitsOnly = await request(app)
      .get('/api/export/csv?scope=month&month=11&year=2026&dataset=habits')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(habitsOnly.status).toBe(200);
    expect(habitsOnly.headers['content-disposition']).toMatch(
      /attachment; filename="habitless-export-habitsandactivities-\d{4}-\d{2}-\d{2}\.csv"/
    );
    expect(habitsOnly.text).toContain('Habit Progress Summary');
    expect(habitsOnly.text).not.toContain('Daily Mood Tracker Log');

    // Dataset filtering: mood only with scope=all omits Habit sections
    const moodAll = await request(app)
      .get('/api/export/csv?scope=all&dataset=mood')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(moodAll.status).toBe(200);
    expect(moodAll.headers['content-disposition']).toMatch(
      /attachment; filename="habitless-export-moodtracker-\d{4}-\d{2}-\d{2}\.csv"/
    );
    expect(moodAll.text).toContain('Daily Mood Tracker Log');
    expect(moodAll.text).not.toContain('Habit Progress Summary');
  });

  it('returns 204 No Content with X-Export-Empty: true when scope has zero records', async () => {
    const emptyAll = await request(app)
      .get('/api/export/csv?scope=all&dataset=combined')
      .set('Authorization', `Bearer ${emptyParticipantToken}`);
    expect(emptyAll.status).toBe(204);
    expect(emptyAll.headers['x-export-empty']).toBe('true');

    const emptyRange = await request(app)
      .get('/api/export/csv?scope=custom&dataset=combined&startDate=2025-01-01&endDate=2025-01-31')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(emptyRange.status).toBe(204);
    expect(emptyRange.headers['x-export-empty']).toBe('true');
  });
});
