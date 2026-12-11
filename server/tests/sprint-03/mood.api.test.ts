import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app.js';
import { prisma } from '../../src/db/prisma.js';

describe('Mood Tracker API Integration (API-S3-01)', () => {
  let participant1Token: string;
  let participant2Token: string;
  let managerToken: string;

  const p1Email = `mood.p1.${Date.now()}@example.com`;
  const p2Email = `mood.p2.${Date.now()}@example.com`;
  const mgrEmail = `mood.mgr.${Date.now()}@example.com`;
  const password = 'Password123!';

  const utcTodayStr = new Date().toISOString().split('T')[0];
  const pastDateObj = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const pastDateStr = pastDateObj.toISOString().split('T')[0];
  const futureObj = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const futureDateStr = futureObj.toISOString().split('T')[0];

  beforeAll(async () => {
    const p1Res = await request(app).post('/api/auth/register').send({
      email: p1Email,
      password,
      fullName: 'Mood Participant 1',
      role: Role.PARTICIPANT,
    });
    participant1Token = p1Res.body.token;

    const p2Res = await request(app).post('/api/auth/register').send({
      email: p2Email,
      password,
      fullName: 'Mood Participant 2',
      role: Role.PARTICIPANT,
    });
    participant2Token = p2Res.body.token;

    const mgrRes = await request(app).post('/api/auth/register').send({
      email: mgrEmail,
      password,
      fullName: 'Mood Manager',
      role: Role.PROGRAM_MANAGER,
    });
    managerToken = mgrRes.body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: { in: [p1Email, p2Email, mgrEmail] },
      },
    });
  });

  it('enforces auth and PARTICIPANT RBAC across all mood endpoints', async () => {
    const unauthGet = await request(app).get('/api/mood');
    expect(unauthGet.status).toBe(401);
    expect(unauthGet.body.error.code).toBe('UNAUTHORIZED');

    const mgrGet = await request(app)
      .get('/api/mood')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(mgrGet.status).toBe(403);
    expect(mgrGet.body.error.code).toBe('PARTICIPANT_ROLE_REQUIRED');

    const mgrPut = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ moodEmoji: '😊', note: 'Manager attempt' });
    expect(mgrPut.status).toBe(403);
    expect(mgrPut.body.error.code).toBe('PARTICIPANT_ROLE_REQUIRED');

    const mgrDelete = await request(app)
      .delete(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(mgrDelete.status).toBe(403);
  });

  it('supports create (201), update (200), optional omitted/blank note, extended animal faces & skull', async () => {
    // 1. Create with extended animal face emoji and omitted note -> 201 Created, note: ""
    const createRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '🦊' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.entryDate).toBe(pastDateStr);
    expect(createRes.body.moodEmoji).toBe('🦊');
    expect(createRes.body.moodLabel).toBe('Fox Face');
    expect(createRes.body.note).toBe('');

    // 2. Update same date with skull face, custom emotion name & trimmed note -> 200 OK
    const updateRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '💀', moodLabel: '  Sprint Crunch Mode  ', note: '  Long sprint crunch!  ' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.moodEmoji).toBe('💀');
    expect(updateRes.body.moodLabel).toBe('Sprint Crunch Mode');
    expect(updateRes.body.note).toBe('Long sprint crunch!');

    // Clearing custom emotion name reverts cleanly to emoji default label
    const resetLabelRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '💀', moodLabel: '', note: 'Long sprint crunch!' });

    expect(resetLabelRes.status).toBe(200);
    expect(resetLabelRes.body.moodLabel).toBe('Skull');

    // 3. POST /api/mood alias for today with dog/cat animal face & whitespace note -> 201
    const postRes = await request(app)
      .post('/api/mood')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ entryDate: utcTodayStr, moodEmoji: '🐶', note: '   ' });

    expect(postRes.status).toBe(201);
    expect(postRes.body.moodEmoji).toBe('🐶');
    expect(postRes.body.moodLabel).toBe('Dog Face');
    expect(postRes.body.note).toBe('');
  });

  it('supports optional ?date anchor capped at UTC today + 1 day and rejects future/invalid inputs (422)', async () => {
    const tomorrowObj = new Date(`${utcTodayStr}T00:00:00.000Z`);
    tomorrowObj.setUTCDate(tomorrowObj.getUTCDate() + 1);
    const utcTomorrowStr = tomorrowObj.toISOString().split('T')[0];

    // Valid local timezone +1 day anchor accepted
    const tzRes = await request(app)
      .post(`/api/mood?date=${utcTomorrowStr}`)
      .set('Authorization', `Bearer ${participant2Token}`)
      .send({ entryDate: utcTomorrowStr, moodEmoji: '😸', note: 'Eastern timezone morning' });
    expect(tzRes.status).toBe(201);
    expect(tzRes.body.moodEmoji).toBe('😸');
    expect(tzRes.body.moodLabel).toBe('Beaming Cat');

    // Spoofing far future date via ?date is still blocked because anchor is capped at UTC today + 1 day
    const spoofRes = await request(app)
      .put(`/api/mood/${futureDateStr}?date=${futureDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊' });
    expect(spoofRes.status).toBe(422);
    expect(spoofRes.body.error.code).toBe('FUTURE_DATE_NOT_ALLOWED');

    // Reject gestures and non-face objects/food
    for (const badEmoji of ['🤙', '🤦', '🙏', '🍕', '🚀', 'not-an-emoji']) {
      const badEmojiRes = await request(app)
        .put(`/api/mood/${pastDateStr}`)
        .set('Authorization', `Bearer ${participant1Token}`)
        .send({ moodEmoji: badEmoji, note: 'Test' });
      expect(badEmojiRes.status).toBe(422);
      expect(badEmojiRes.body.error.code).toBe('INVALID_MOOD_EMOJI');
    }

    // Reject >300 char note and non-string note
    const longNoteRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊', note: 'x'.repeat(301) });
    expect(longNoteRes.status).toBe(422);
    expect(longNoteRes.body.error.code).toBe('INVALID_MOOD_NOTE');

    const nonStringNoteRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊', note: 999 });
    expect(nonStringNoteRes.status).toBe(422);
    expect(nonStringNoteRes.body.error.code).toBe('INVALID_MOOD_NOTE');

    const longLabelRes = await request(app)
      .put(`/api/mood/${pastDateStr}`)
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊', moodLabel: 'x'.repeat(61) });
    expect(longLabelRes.status).toBe(422);
    expect(longLabelRes.body.error.code).toBe('INVALID_MOOD_LABEL');

    // Reject rollover date
    const rolloverRes = await request(app)
      .put('/api/mood/2026-02-31')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊' });
    expect(rolloverRes.status).toBe(422);
    expect(rolloverRes.body.error.code).toBe('INVALID_DATE_FORMAT');
  });

  it('isolates entries across participants, summarizes month, and deletes caller entry cleanly', async () => {
    const [p1Year, p1Month] = pastDateStr.split('-').map((v) => parseInt(v, 10));

    // Seed historical month with tie in Dec 2025 for deterministic tie-break check
    await request(app)
      .put('/api/mood/2025-12-02')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😊', note: 'Earlier tie' });
    await request(app)
      .put('/api/mood/2025-12-08')
      .set('Authorization', `Bearer ${participant1Token}`)
      .send({ moodEmoji: '😌', note: 'Later tie' });

    const decRes = await request(app)
      .get('/api/mood?month=12&year=2025')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(decRes.status).toBe(200);
    expect(decRes.body.summary).toEqual({
      totalDaysLogged: 2,
      mostFrequentMoodEmoji: '😌',
      mostFrequentMoodLabel: 'Calm',
    });

    // Participant 2 cannot see or delete Participant 1's entries
    const p2DecRes = await request(app)
      .get('/api/mood?month=12&year=2025')
      .set('Authorization', `Bearer ${participant2Token}`);
    expect(p2DecRes.status).toBe(200);
    expect(p2DecRes.body.entries).toEqual([]);
    expect(p2DecRes.body.summary).toEqual({
      totalDaysLogged: 0,
      mostFrequentMoodEmoji: null,
      mostFrequentMoodLabel: null,
    });

    const crossDeleteRes = await request(app)
      .delete('/api/mood/2025-12-08')
      .set('Authorization', `Bearer ${participant2Token}`);
    expect(crossDeleteRes.status).toBe(404);
    expect(crossDeleteRes.body.error.code).toBe('MOOD_ENTRY_NOT_FOUND');

    // Participant 1 deletes their own entry
    const ownDeleteRes = await request(app)
      .delete('/api/mood/2025-12-08')
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(ownDeleteRes.status).toBe(204);

    // Invalid month/year query validation
    const invalidMonth = await request(app)
      .get(`/api/mood?month=13&year=${p1Year}`)
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(invalidMonth.status).toBe(422);
    expect(invalidMonth.body.error.code).toBe('INVALID_MONTH');

    const validMonth = await request(app)
      .get(`/api/mood?month=${p1Month}&year=${p1Year}`)
      .set('Authorization', `Bearer ${participant1Token}`);
    expect(validMonth.status).toBe(200);
    expect(validMonth.body.entries.length).toBeGreaterThanOrEqual(1);
  });
});
