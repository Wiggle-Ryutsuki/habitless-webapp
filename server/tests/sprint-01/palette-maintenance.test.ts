import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { prisma } from '../../src/db/prisma.js';
import { Role } from '@prisma/client';
import {
  isValidHabitColor,
  normalizeHabitColor,
} from '../../src/utils/palette-validator.js';

describe('Lab 7 Maintenance (CR-HL-S1-01): Editable & Expandable Habit Color Validation', () => {
  const testEmail = `palette.maint.${Date.now()}@example.com`;
  const password = 'Password123!';
  let participantToken: string;

  beforeAll(async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        email: testEmail,
        password,
        fullName: 'Palette Maintenance Tester',
        role: Role.PARTICIPANT,
      });
    participantToken = regRes.body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testEmail },
    });
  });

  it('TC-PALETTE-MAINT-01: isValidHabitColor accepts custom hex colors outside the original 8-color fixed list', () => {
    // Custom colors requested by participants
    expect(isValidHabitColor('#9C27B0')).toBe(true); // Purple
    expect(isValidHabitColor('#4CAF50')).toBe(true); // Material Green
    expect(isValidHabitColor('#E91E63')).toBe(true); // Pink
    expect(isValidHabitColor('#000000')).toBe(true); // Black
    expect(isValidHabitColor('#FFFFFF')).toBe(true); // White
    expect(isValidHabitColor('#9c27b0ff')).toBe(true); // 8-char alpha hex
    expect(normalizeHabitColor('#9c27b0ff')).toBe('#9c27b0');
  });

  it('TC-PALETTE-MAINT-02: API accepts habit creation with custom hex color (#9C27B0)', async () => {
    const res = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${participantToken}`)
      .send({
        title: 'Mindfulness Meditation',
        description: 'Daily 15 min session',
        colorHex: '#9C27B0', // Custom purple
        frequency: 'DAILY',
        targetCount: 15,
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.colorHex).toBe('#9c27b0');
  });

  it('TC-PALETTE-MAINT-03: API accepts updating existing habit to custom hex color (#4CAF50)', async () => {
    // First create habit with default color
    const createRes = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${participantToken}`)
      .send({
        title: 'Morning Yoga Routine',
        colorHex: '#448aff',
        frequency: 'DAILY',
      });

    expect(createRes.status).toBe(201);
    const habitId = createRes.body.id;

    // Update with custom green
    const updateRes = await request(app)
      .put(`/api/habits/${habitId}`)
      .set('Authorization', `Bearer ${participantToken}`)
      .send({
        colorHex: '#4CAF50',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.colorHex).toBe('#4caf50');
  });
});
