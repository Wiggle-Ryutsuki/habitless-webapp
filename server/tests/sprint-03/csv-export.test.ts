import { describe, it, expect } from 'vitest';
import {
  buildHabitlessCsvExport,
  escapeCsvField,
  parseCsvExportParams,
} from '../../src/utils/csv-export.js';

describe('CSV Export Domain & RFC-4180 Builder (UT-S3-02)', () => {
  it('escapes quotes, commas, newlines per RFC-4180 and neutralizes formula prefixes without altering emojis', () => {
    expect(escapeCsvField('Plain text')).toBe('Plain text');
    expect(escapeCsvField('Morning Run, Yoga')).toBe('"Morning Run, Yoga"');
    expect(escapeCsvField('Said "Keep going" today')).toBe('"Said ""Keep going"" today"');
    expect(escapeCsvField('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
    expect(escapeCsvField('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
    expect(escapeCsvField('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvField('+100 points')).toBe("'+100 points");
    expect(escapeCsvField('-cmd|calc')).toBe("'-cmd|calc");
    expect(escapeCsvField('@FORMULA, "test"')).toBe('"\'@FORMULA, ""test"""');
    expect(escapeCsvField('🦊 Fox Face')).toBe('🦊 Fox Face');
    expect(escapeCsvField(42)).toBe('42');
    expect(escapeCsvField(null)).toBe('');
  });

  it('parses scope, dataset, custom ranges, and rejects invalid query params with 422', () => {
    const monthParams = parseCsvExportParams({
      scope: 'month',
      dataset: 'combined',
      month: '12',
      year: '2026',
      date: '2026-12-10',
    });
    expect(monthParams.scope).toBe('month');
    expect(monthParams.dataset).toBe('combined');
    expect(monthParams.rangeStart).toBe('2026-12-01');
    expect(monthParams.rangeEnd).toBe('2026-12-31');

    const customParams = parseCsvExportParams({
      scope: 'custom',
      dataset: 'habits',
      startDate: '2026-12-01',
      endDate: '2026-12-10',
      date: '2026-12-10',
    });
    expect(customParams.rangeStart).toBe('2026-12-01');
    expect(customParams.rangeEnd).toBe('2026-12-10');

    expect(() => parseCsvExportParams({ scope: 'weekly' })).toThrow('Export scope');
    expect(() => parseCsvExportParams({ dataset: 'notes' })).toThrow('Export dataset');
    expect(() =>
      parseCsvExportParams({
        scope: 'custom',
        startDate: '2026-12-10',
        endDate: '2026-12-05',
      })
    ).toThrow('End date cannot be earlier');
    expect(() =>
      parseCsvExportParams({
        scope: 'custom',
        startDate: '2026-02-30',
        endDate: '2026-03-01',
      })
    ).toThrow('YYYY-MM-DD');
  });

  it('builds combined CSV matching habit-stats streaks, frequency schedule, Completed/Missed rows, Challenge Link, and mood summary', () => {
    const result = buildHabitlessCsvExport({
      scope: 'custom',
      dataset: 'combined',
      anchorToday: '2026-12-10',
      rangeStart: '2026-12-08',
      rangeEnd: '2026-12-10',
      habits: [
        {
          id: 1,
          title: 'Morning Run',
          description: null,
          category: null,
          colorHex: '#009688',
          frequency: 'DAILY',
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          startDate: '2026-12-08T00:00:00.000Z',
          endDate: null,
          targetCount: 30,
          programId: null,
          isActive: true,
        },
        {
          id: 2,
          title: 'Challenge Breathwork',
          description: null,
          category: 'Mindfulness',
          colorHex: '#448aff',
          frequency: 'DAILY',
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          startDate: '2026-12-08T00:00:00.000Z',
          endDate: null,
          targetCount: 14,
          programId: 7,
          isActive: true,
        },
        {
          id: 3,
          title: 'Archived Habit',
          description: null,
          category: 'Health & Fitness',
          colorHex: '#ffc107',
          frequency: 'DAILY',
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          startDate: '2026-12-08T00:00:00.000Z',
          endDate: null,
          targetCount: 10,
          programId: null,
          isActive: false,
        },
      ],
      logs: [
        { habitId: 1, logDate: '2026-12-08T00:00:00.000Z', completed: true },
        { habitId: 1, logDate: '2026-12-09T00:00:00.000Z', completed: true },
        // 2026-12-10 unlogged today -> streak preserves 2 via unlogged anchorToday grace
        { habitId: 2, logDate: '2026-12-08T00:00:00.000Z', completed: true },
        { habitId: 2, logDate: '2026-12-10T00:00:00.000Z', completed: true },
        // Archived habit log must not appear
        { habitId: 3, logDate: '2026-12-08T00:00:00.000Z', completed: true },
      ],
      moodEntries: [
        {
          entryDate: '2026-12-08T00:00:00.000Z',
          moodEmoji: '😊',
          moodLabel: 'Happy',
          note: 'Good pace, "steady" breath',
        },
        {
          entryDate: '2026-12-10T00:00:00.000Z',
          moodEmoji: '🦊',
          moodLabel: 'Fox Face',
          note: '=GREAT_DAY\nNew line note',
        },
      ],
    });

    expect(result.isEmpty).toBe(false);
    expect(result.filename).toBe('habitless-export-combined-2026-12-10.csv');
    expect(result.csv).not.toBeNull();

    const csv = result.csv!;
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).not.toContain('Archived Habit');

    // Habit Progress Summary checks
    expect(csv).toContain(
      'Section,Habit Title,Category,Frequency,Start Date,End Date,Target Count,Total Completed Days,Scheduled Days in Range,Completion Rate (%),Current Streak,Highest Streak'
    );
    expect(csv).toContain(
      'Habit Progress Summary,Morning Run,Uncategorized,DAILY,2026-12-08,Ongoing,30,2,3,67,2,2'
    );
    expect(csv).toContain(
      'Habit Progress Summary,Challenge Breathwork,Mindfulness,DAILY,2026-12-08,Ongoing,14,2,3,67,1,1'
    );

    // Daily Habit Activity Log checks
    expect(csv).toContain('Section,Log Date,Habit Title,Category,Completion Status,Challenge Link');
    expect(csv).toContain('Daily Habit Activity Log,2026-12-08,Morning Run,Uncategorized,Completed,Personal');
    expect(csv).toContain('Daily Habit Activity Log,2026-12-09,Challenge Breathwork,Mindfulness,Missed,Challenge');

    // Daily Mood Tracker Log + tie-broken Summary (1 😊 vs 1 🦊 -> most recent 🦊 Fox Face)
    expect(csv).toContain('Section,Entry Date,Mood Emoji,Mood Label,Daily Reflection Entry');
    expect(csv).toContain('Daily Mood Tracker Log,2026-12-08,😊,Happy,"Good pace, ""steady"" breath"');
    expect(csv).toContain('Daily Mood Tracker Log,2026-12-10,🦊,Fox Face,"\'=GREAT_DAY\nNew line note"');
    expect(csv).toContain('Mood Summary,Total Days Logged,2,Most Frequent Mood,🦊 Fox Face');
  });

  it('detects empty scopes cleanly per dataset (habits, mood, combined)', () => {
    const emptyCombined = buildHabitlessCsvExport({
      scope: 'month',
      dataset: 'combined',
      anchorToday: '2026-12-10',
      rangeStart: '2026-12-01',
      rangeEnd: '2026-12-31',
      habits: [],
      logs: [],
      moodEntries: [],
    });
    expect(emptyCombined.isEmpty).toBe(true);
    expect(emptyCombined.csv).toBeNull();

    const emptyMoodOnly = buildHabitlessCsvExport({
      scope: 'month',
      dataset: 'mood',
      anchorToday: '2026-12-10',
      rangeStart: '2026-12-01',
      rangeEnd: '2026-12-31',
      habits: [
        {
          id: 1,
          title: 'Daily Walk',
          description: null,
          category: null,
          colorHex: '#009688',
          frequency: 'DAILY',
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          startDate: '2026-12-01T00:00:00.000Z',
          endDate: null,
          targetCount: 10,
          programId: null,
          isActive: true,
        },
      ],
      logs: [],
      moodEntries: [],
    });
    expect(emptyMoodOnly.isEmpty).toBe(true);
    expect(emptyMoodOnly.csv).toBeNull();
    expect(emptyMoodOnly.filename).toBe('habitless-export-moodtracker-2026-12-10.csv');

    const habitsOnlyFilename = buildHabitlessCsvExport({
      scope: 'month',
      dataset: 'habits',
      anchorToday: '2026-12-10',
      rangeStart: '2026-12-01',
      rangeEnd: '2026-12-31',
      habits: [],
      logs: [],
      moodEntries: [],
    }).filename;
    expect(habitsOnlyFilename).toBe('habitless-export-habitsandactivities-2026-12-10.csv');
  });
});
