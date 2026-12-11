import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DEFAULT_MOOD_PRESETS,
  FACE_EMOJI_CATALOG,
  computeMonthlyMoodSummary,
  getMoodEmojiLabel,
  normalizeMoodLabel,
  normalizeMoodNote,
  parseMoodMonthYear,
  resolveAnchorToday,
  validateMoodEmoji,
  validateMoodEntryDate,
} from '../../src/utils/mood.js';
import { AppError } from '../../src/middleware/errorHandler.js';

describe('Mood Domain Utility (UT-S3-01)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('validates the 7 default presets, human faces, animal faces, and skull faces with canonical labels', () => {
    expect(DEFAULT_MOOD_PRESETS.map((p) => p.emoji)).toEqual([
      '😊',
      '😌',
      '🤩',
      '😐',
      '😴',
      '😔',
      '😤',
    ]);

    const acceptedCases: Array<[string, string]> = [
      ['😊', 'Happy'],
      ['😌', 'Calm'],
      ['🥳', 'Partying'],
      ['🥺', 'Pleading'],
      ['😮‍💨', 'Exhaling'],
      ['😶‍🌫️', 'Head in Clouds'],
      ['😺', 'Grinning Cat'],
      ['😿', 'Crying Cat'],
      ['🐶', 'Dog Face'],
      ['🦊', 'Fox Face'],
      ['🐻', 'Bear Face'],
      ['🐼', 'Panda Face'],
      ['🐸', 'Frog Face'],
      ['💀', 'Skull'],
      ['☠️', 'Skull and Crossbones'],
    ];

    for (const [emoji, expectedLabel] of acceptedCases) {
      const resolved = validateMoodEmoji(emoji);
      expect(resolved.emoji).toBe(emoji);
      expect(resolved.label).toBe(expectedLabel);
      expect(getMoodEmojiLabel(emoji)).toBe(expectedLabel);
    }

    expect(FACE_EMOJI_CATALOG.length).toBeGreaterThan(80);
  });

  it('normalizes optional U+FE0F variation selectors cleanly', () => {
    expect(validateMoodEmoji('☠').emoji).toBe('☠️');
    expect(validateMoodEmoji('☠').label).toBe('Skull and Crossbones');
    expect(validateMoodEmoji('☺').emoji).toBe('☺️');
    expect(validateMoodEmoji('☹').emoji).toBe('☹️');
    expect(validateMoodEmoji('😶‍🌫').emoji).toBe('😶‍🌫️');
  });

  it('rejects hand/body gestures, objects, food, hearts, flags, multi-emoji strings, and text with 422 INVALID_MOOD_EMOJI', () => {
    const rejectedInputs: unknown[] = [
      '🤙',
      '🤞',
      '👍',
      '🤦',
      '🤷',
      '🙏',
      '🍕',
      '🚀',
      '❤️',
      '🏁',
      '😊😌',
      '',
      '   ',
      'happy',
      123,
      null,
      undefined,
    ];

    for (const invalid of rejectedInputs) {
      expect(() => validateMoodEmoji(invalid)).toThrow(AppError);
      try {
        validateMoodEmoji(invalid);
      } catch (err) {
        expect((err as AppError).statusCode).toBe(422);
        expect((err as AppError).code).toBe('INVALID_MOOD_EMOJI');
      }
    }
  });

  it('normalizes optional reflection note to empty string when omitted/blank and rejects >300 chars or non-string', () => {
    expect(normalizeMoodNote(undefined)).toBe('');
    expect(normalizeMoodNote(null)).toBe('');
    expect(normalizeMoodNote('')).toBe('');
    expect(normalizeMoodNote('   \n\t  ')).toBe('');
    expect(normalizeMoodNote('  Feeling steady today.  ')).toBe('Feeling steady today.');
    expect(normalizeMoodNote('a'.repeat(300))).toBe('a'.repeat(300));

    expect(() => normalizeMoodNote('a'.repeat(301))).toThrow(AppError);
    expect(() => normalizeMoodNote(42)).toThrow(AppError);
    try {
      normalizeMoodNote('a'.repeat(301));
    } catch (err) {
      expect((err as AppError).statusCode).toBe(422);
      expect((err as AppError).code).toBe('INVALID_MOOD_NOTE');
    }

    expect(normalizeMoodLabel(undefined, 'Happy')).toBeNull();
    expect(normalizeMoodLabel(null, 'Happy')).toBeNull();
    expect(normalizeMoodLabel('   ', 'Happy')).toBeNull();
    expect(normalizeMoodLabel('Happy', 'Happy')).toBeNull();
    expect(normalizeMoodLabel('  Quietly Proud  ', 'Happy')).toBe('Quietly Proud');
    expect(() => normalizeMoodLabel('x'.repeat(61), 'Happy')).toThrow(AppError);
    expect(() => normalizeMoodLabel(123, 'Happy')).toThrow(AppError);
  });

  it('resolves anchorToday capped at UTC today + 1 day and rejects future/invalid dates', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T18:00:00.000Z'));

    expect(resolveAnchorToday(undefined)).toBe('2026-12-10');
    expect(resolveAnchorToday('2026-12-10')).toBe('2026-12-10');
    expect(resolveAnchorToday('2026-12-11')).toBe('2026-12-11'); // UTC+7 local date allowed
    expect(resolveAnchorToday('2099-01-01')).toBe('2026-12-11'); // capped at UTC today + 1 day

    expect(() => resolveAnchorToday('2026-02-31')).toThrow(AppError);
    expect(() => validateMoodEntryDate('2026-02-31', '2026-12-10')).toThrow(AppError);

    try {
      validateMoodEntryDate('2026-12-11', '2026-12-10');
      expect.unreachable('Should throw FUTURE_DATE_NOT_ALLOWED');
    } catch (err) {
      expect((err as AppError).statusCode).toBe(422);
      expect((err as AppError).code).toBe('FUTURE_DATE_NOT_ALLOWED');
    }

    expect(parseMoodMonthYear('11', '2026', '2026-12-10')).toEqual({ month: 11, year: 2026 });
    expect(() => parseMoodMonthYear('13', '2026', '2026-12-10')).toThrow(AppError);
    expect(() => parseMoodMonthYear('12abc', '2026', '2026-12-10')).toThrow(AppError);
    expect(() => parseMoodMonthYear('12', '1899', '2026-12-10')).toThrow(AppError);
  });

  it('computes deterministic monthly mood summary without numeric average score and breaks ties by most recent entryDate', () => {
    expect(computeMonthlyMoodSummary([])).toEqual({
      totalDaysLogged: 0,
      mostFrequentMoodEmoji: null,
      mostFrequentMoodLabel: null,
    });

    const summary = computeMonthlyMoodSummary([
      { entryDate: '2026-12-01', moodEmoji: '🦊' },
      { entryDate: '2026-12-03', moodEmoji: '😊' },
      { entryDate: '2026-12-05', moodEmoji: '😊' },
      { entryDate: '2026-12-09', moodEmoji: '💀' },
      { entryDate: '2026-12-10', moodEmoji: '💀' },
    ]);

    expect(summary).toEqual({
      totalDaysLogged: 5,
      mostFrequentMoodEmoji: '💀',
      mostFrequentMoodLabel: 'Skull',
    });
    expect(Object.keys(summary)).not.toContain('averageMoodScore');
  });
});
