import { describe, it, expect } from 'vitest';
import {
  ALLOWED_HABIT_COLORS,
  isValidHabitColor,
  normalizeHabitColor,
} from '../../src/utils/palette-validator.js';

describe('Fixed Habit Palette Color Validator (UT-01)', () => {
  it('accepts all 8 official 6-character habit palette colors in lowercase', () => {
    for (const color of ALLOWED_HABIT_COLORS) {
      expect(isValidHabitColor(color)).toBe(true);
      expect(normalizeHabitColor(color)).toBe(color);
    }
  });

  it('accepts all 8 official 6-character habit palette colors in uppercase', () => {
    for (const color of ALLOWED_HABIT_COLORS) {
      const upper = color.toUpperCase();
      expect(isValidHabitColor(upper)).toBe(true);
      expect(normalizeHabitColor(upper)).toBe(color);
    }
  });

  it('accepts 8-character hex equivalents (#RRGGBBff) and normalizes to 6-char', () => {
    for (const color of ALLOWED_HABIT_COLORS) {
      const eightChar = `${color}ff`;
      expect(isValidHabitColor(eightChar)).toBe(true);
      expect(normalizeHabitColor(eightChar)).toBe(color);
    }
  });

  it('accepts custom hex colors under Lab 7 revised rule (BR-02-REV)', () => {
    expect(isValidHabitColor('#9C27B0')).toBe(true);
    expect(isValidHabitColor('#000000')).toBe(true);
    expect(isValidHabitColor('#ffffff')).toBe(true);
    expect(isValidHabitColor('#724319')).toBe(true); // Custom brown
    expect(isValidHabitColor('#feeac7')).toBe(true); // Custom papaya whip
  });

  it('rejects malformed strings, names, and empty inputs', () => {
    expect(isValidHabitColor('blue')).toBe(false);
    expect(isValidHabitColor('#123')).toBe(false);
    expect(isValidHabitColor('')).toBe(false);
    expect(isValidHabitColor(null)).toBe(false);
    expect(isValidHabitColor(undefined)).toBe(false);
    expect(isValidHabitColor(123)).toBe(false);
  });
});

