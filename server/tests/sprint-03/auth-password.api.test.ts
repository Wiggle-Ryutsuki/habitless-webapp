import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../../src/app.js';
import { prisma } from '../../src/db/prisma.js';

describe('Account Password Change API (API-S3-03 / API-S3-05 - Feature 12)', () => {
  const stamp = Date.now();
  const participantEmail = `test.s3.pw.part.${stamp}@example.com`;
  const managerEmail = `test.s3.pw.mgr.${stamp}@example.com`;
  const initialPassword = 'OldPassword123!';
  const rotatedParticipantPassword = 'NewStrongPassword!2026';
  const rotatedManagerPassword = 'ManagerRotated!2026';

  let participantCookie: string[] = [];
  let managerCookie: string[] = [];

  beforeAll(async () => {
    const regPart = await request(app).post('/api/auth/register').send({
      email: participantEmail,
      password: initialPassword,
      fullName: 'S3 Password Participant',
      role: 'PARTICIPANT',
    });
    participantCookie = (regPart.headers['set-cookie'] || []) as unknown as string[];

    const regMgr = await request(app).post('/api/auth/register').send({
      email: managerEmail,
      password: initialPassword,
      fullName: 'S3 Password Manager',
      role: 'PROGRAM_MANAGER',
    });
    managerCookie = (regMgr.headers['set-cookie'] || []) as unknown as string[];
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [participantEmail, managerEmail],
        },
      },
    });
    await prisma.$disconnect();
  });

  it('rejects unauthenticated requests with 401 UNAUTHORIZED', async () => {
    const res = await request(app).put('/api/auth/password').send({
      currentPassword: initialPassword,
      newPassword: rotatedParticipantPassword,
      confirmPassword: rotatedParticipantPassword,
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects missing or non-string fields with 422 VALIDATION_ERROR and fieldErrors', async () => {
    const res = await request(app)
      .put('/api/auth/password')
      .set('Cookie', participantCookie)
      .send({
        currentPassword: '',
        newPassword: 12345678,
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.fieldErrors)).toBe(true);
    expect(res.body.error.fieldErrors.length).toBe(3);
  });

  it('rejects incorrect currentPassword with 401 INVALID_CURRENT_PASSWORD', async () => {
    const res = await request(app)
      .put('/api/auth/password')
      .set('Cookie', participantCookie)
      .send({
        currentPassword: 'WrongPassword123!',
        newPassword: rotatedParticipantPassword,
        confirmPassword: rotatedParticipantPassword,
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CURRENT_PASSWORD');
  });

  it('rejects mismatched newPassword and confirmPassword with 422 PASSWORD_MISMATCH', async () => {
    const res = await request(app)
      .put('/api/auth/password')
      .set('Cookie', participantCookie)
      .send({
        currentPassword: initialPassword,
        newPassword: rotatedParticipantPassword,
        confirmPassword: 'DifferentPassword!2026',
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PASSWORD_MISMATCH');
  });

  it('rejects Weak (< 8 chars, single-class, or > 128 chars) passwords with 422 WEAK_PASSWORD', async () => {
    for (const weak of ['Ab1!xyz', 'onlylowercase', `Aa1!${'z'.repeat(125)}`]) {
      const res = await request(app)
        .put('/api/auth/password')
        .set('Cookie', participantCookie)
        .send({
          currentPassword: initialPassword,
          newPassword: weak,
          confirmPassword: weak,
        });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('WEAK_PASSWORD');
    }
  });

  it('rejects reusing the current password with 422 PASSWORD_REUSE_NOT_ALLOWED', async () => {
    const res = await request(app)
      .put('/api/auth/password')
      .set('Cookie', participantCookie)
      .send({
        currentPassword: initialPassword,
        newPassword: initialPassword,
        confirmPassword: initialPassword,
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PASSWORD_REUSE_NOT_ALLOWED');
  });

  it('rotates passwordHash via bcrypt for PARTICIPANT, clears auth cookie to require re-login, and keeps old password invalid', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({
      email: participantEmail,
      password: initialPassword,
    });

    const beforeRes = await agent.get('/api/auth/me');
    expect(beforeRes.status).toBe(200);

    const res = await agent.put('/api/auth/password').send({
      currentPassword: initialPassword,
      newPassword: rotatedParticipantPassword,
      confirmPassword: rotatedParticipantPassword,
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: 'Password updated successfully. Please log in again with your new password.',
      strengthTier: 'Strong',
    });

    const rawBody = JSON.stringify(res.body);
    expect(rawBody).not.toContain(initialPassword);
    expect(rawBody).not.toContain(rotatedParticipantPassword);
    expect(rawBody).not.toContain('passwordHash');

    // Verify response cleared the token cookie
    const setCookies = (res.headers['set-cookie'] || []) as unknown as string[];
    const clearedCookie = setCookies.find((c: string) => c.startsWith('token=;'));
    expect(clearedCookie).toBeDefined();

    // Verify existing agent session is now unauthenticated (requires re-login)
    const afterRes = await agent.get('/api/auth/me');
    expect(afterRes.status).toBe(401);

    // Verify DB hash rotated
    const updatedUser = await prisma.user.findUnique({ where: { email: participantEmail } });
    expect(updatedUser).not.toBeNull();
    expect(await bcrypt.compare(rotatedParticipantPassword, updatedUser!.passwordHash)).toBe(true);
    expect(await bcrypt.compare(initialPassword, updatedUser!.passwordHash)).toBe(false);

    // Verify login works only with new password
    const oldLoginRes = await agent.post('/api/auth/login').send({
      email: participantEmail,
      password: initialPassword,
    });
    expect(oldLoginRes.status).toBe(401);

    const newLoginRes = await agent.post('/api/auth/login').send({
      email: participantEmail,
      password: rotatedParticipantPassword,
    });
    expect(newLoginRes.status).toBe(200);

    const postReloginMe = await agent.get('/api/auth/me');
    expect(postReloginMe.status).toBe(200);
  });

  it('allows PROGRAM_MANAGER accounts to rotate passwords via PUT /api/auth/password', async () => {
    const res = await request(app)
      .put('/api/auth/password')
      .set('Cookie', managerCookie)
      .send({
        currentPassword: initialPassword,
        newPassword: rotatedManagerPassword,
        confirmPassword: rotatedManagerPassword,
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: 'Password updated successfully. Please log in again with your new password.',
      strengthTier: 'Strong',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: managerEmail,
      password: rotatedManagerPassword,
    });
    expect(loginRes.status).toBe(200);
  });
});
