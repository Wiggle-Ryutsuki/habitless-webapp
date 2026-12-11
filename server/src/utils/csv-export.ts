import { AppError } from '../middleware/errorHandler.js';
import { daysInMonth, isHabitScheduledForDate } from './frequency.js';
import {
  addUtcDays,
  isValidIsoDateString,
  toUtcDateKey,
  toUtcMidnight,
} from './dashboard-calc.js';
import { computeHabitStreaks, StatsHabitInput } from './habit-stats.js';
import {
  computeMonthlyMoodSummary,
  getMoodEmojiLabel,
  parseMoodMonthYear,
  resolveAnchorToday,
  resolveMoodEmoji,
} from './mood.js';

export type ExportScope = 'month' | 'all' | 'custom';
export type ExportDataset = 'habits' | 'mood' | 'combined';

export interface CsvExportHabitInput extends StatsHabitInput {
  isActive: boolean;
}

export interface CsvExportHabitLogInput {
  habitId: number;
  logDate: Date | string;
  completed: boolean;
}

export interface CsvExportMoodInput {
  entryDate: Date | string;
  moodEmoji: string;
  moodLabel?: string | null;
  note: string;
}

export interface ParsedCsvExportParams {
  scope: ExportScope;
  dataset: ExportDataset;
  anchorToday: string;
  rangeStart: string | null;
  rangeEnd: string;
}

export interface CsvExportBuildInput {
  scope: ExportScope;
  dataset: ExportDataset;
  anchorToday: string;
  rangeStart: string | null;
  rangeEnd: string;
  habits: ReadonlyArray<CsvExportHabitInput>;
  logs: ReadonlyArray<CsvExportHabitLogInput>;
  moodEntries: ReadonlyArray<CsvExportMoodInput>;
}

export interface CsvExportBuildResult {
  csv: string | null;
  isEmpty: boolean;
  filename: string;
}

const VALID_SCOPES: ReadonlyArray<ExportScope> = ['month', 'all', 'custom'];
const VALID_DATASETS: ReadonlyArray<ExportDataset> = ['habits', 'mood', 'combined'];
const UTF8_BOM = '\uFEFF';

const EXPORT_DATASET_FILENAME_LABELS: Record<ExportDataset, string> = {
  habits: 'habitsandactivities',
  mood: 'moodtracker',
  combined: 'combined',
};

/**
 * Formats the dataset-labeled export filename (`habitless-export-<dataset>-YYYY-MM-DD.csv`).
 */
export function getCsvExportFilename(dataset: ExportDataset, anchorToday: string): string {
  return `habitless-export-${EXPORT_DATASET_FILENAME_LABELS[dataset]}-${anchorToday}.csv`;
}

/**
 * Escapes a single cell value according to RFC-4180 and neutralizes spreadsheet
 * formula prefixes (`=`, `+`, `-`, `@`) on string values without altering emojis or dates.
 */
export function escapeCsvField(
  value: string | number | null | undefined,
  sanitizeFormula = true
): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  let normalized = String(value);
  if (sanitizeFormula && /^[=+\-@]/.test(normalized)) {
    normalized = `'${normalized}`;
  }

  if (/[",\r\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }

  return normalized;
}

/**
 * Joins an array of fields into an RFC-4180 CSV line.
 */
export function formatCsvRow(fields: ReadonlyArray<string | number | null | undefined>): string {
  return fields.map((field) => escapeCsvField(field)).join(',');
}

/**
 * Validates and resolves query parameters for GET /api/export/csv.
 */
export function parseCsvExportParams(query: Record<string, unknown>): ParsedCsvExportParams {
  const rawScope = query.scope === undefined || query.scope === '' ? 'month' : query.scope;
  if (typeof rawScope !== 'string' || !VALID_SCOPES.includes(rawScope as ExportScope)) {
    throw new AppError(
      422,
      'INVALID_EXPORT_SCOPE',
      "Export scope must be one of 'month', 'all', or 'custom'."
    );
  }
  const scope = rawScope as ExportScope;

  const rawDataset = query.dataset === undefined || query.dataset === '' ? 'combined' : query.dataset;
  if (typeof rawDataset !== 'string' || !VALID_DATASETS.includes(rawDataset as ExportDataset)) {
    throw new AppError(
      422,
      'INVALID_EXPORT_DATASET',
      "Export dataset must be one of 'habits', 'mood', or 'combined'."
    );
  }
  const dataset = rawDataset as ExportDataset;

  const anchorToday = resolveAnchorToday(query.date);

  if (scope === 'month') {
    const { month, year } = parseMoodMonthYear(query.month, query.year, anchorToday);
    const totalDays = daysInMonth(year, month - 1);
    const paddedMonth = String(month).padStart(2, '0');
    return {
      scope,
      dataset,
      anchorToday,
      rangeStart: `${year}-${paddedMonth}-01`,
      rangeEnd: `${year}-${paddedMonth}-${String(totalDays).padStart(2, '0')}`,
    };
  }

  if (scope === 'custom') {
    const startRaw = query.startDate;
    const endRaw = query.endDate;
    if (
      typeof startRaw !== 'string' ||
      typeof endRaw !== 'string' ||
      !isValidIsoDateString(startRaw) ||
      !isValidIsoDateString(endRaw)
    ) {
      throw new AppError(
        422,
        'INVALID_DATE_FORMAT',
        'Custom date range requires valid YYYY-MM-DD startDate and endDate parameters.'
      );
    }
    if (endRaw < startRaw) {
      throw new AppError(
        422,
        'INVALID_DATE_RANGE',
        'End date cannot be earlier than start date.'
      );
    }
    return {
      scope,
      dataset,
      anchorToday,
      rangeStart: startRaw,
      rangeEnd: endRaw,
    };
  }

  return {
    scope,
    dataset,
    anchorToday,
    rangeStart: null,
    rangeEnd: anchorToday,
  };
}

function buildAllTimeStartKey(
  activeHabits: ReadonlyArray<CsvExportHabitInput>,
  moodEntries: ReadonlyArray<CsvExportMoodInput>,
  anchorToday: string
): string | null {
  let earliestKey: string | null = null;

  for (const habit of activeHabits) {
    const startKey = toUtcDateKey(habit.startDate);
    if (startKey <= anchorToday && (earliestKey === null || startKey < earliestKey)) {
      earliestKey = startKey;
    }
  }

  for (const mood of moodEntries) {
    const entryKey = toUtcDateKey(mood.entryDate);
    if (entryKey <= anchorToday && (earliestKey === null || entryKey < earliestKey)) {
      earliestKey = entryKey;
    }
  }

  return earliestKey;
}

/**
 * Builds an RFC-4180 UTF-8 CSV report matching habit-stats.ts and mood.ts rules.
 */
export function buildHabitlessCsvExport(input: CsvExportBuildInput): CsvExportBuildResult {
  const filename = getCsvExportFilename(input.dataset, input.anchorToday);
  const anchorTodayDate = toUtcMidnight(input.anchorToday);
  const activeHabits = input.habits.filter((h) => h.isActive);

  let resolvedStartKey = input.rangeStart;
  if (input.scope === 'all' || resolvedStartKey === null) {
    resolvedStartKey = buildAllTimeStartKey(activeHabits, input.moodEntries, input.anchorToday);
    if (resolvedStartKey === null) {
      return { csv: null, isEmpty: true, filename };
    }
  }

  const rangeStartDate = toUtcMidnight(resolvedStartKey);
  const rangeEndDate = toUtcMidnight(input.rangeEnd);
  const effectiveEndDate =
    rangeEndDate.getTime() > anchorTodayDate.getTime() ? anchorTodayDate : rangeEndDate;
  const effectiveEndKey = toUtcDateKey(effectiveEndDate);

  const rangeHasElapsed = effectiveEndDate.getTime() >= rangeStartDate.getTime();

  const matchingHabits = rangeHasElapsed
    ? activeHabits
        .filter((habit) => {
          const habitStart = toUtcMidnight(habit.startDate);
          const habitEnd = habit.endDate ? toUtcMidnight(habit.endDate) : null;
          return (
            habitStart.getTime() <= effectiveEndDate.getTime() &&
            (!habitEnd || habitEnd.getTime() >= rangeStartDate.getTime())
          );
        })
        .sort((a, b) => a.id - b.id)
    : [];

  const moodInRange = rangeHasElapsed
    ? input.moodEntries
        .map((entry) => ({
          entry,
          dateKey: toUtcDateKey(entry.entryDate),
        }))
        .filter(
          ({ dateKey }) => dateKey >= resolvedStartKey! && dateKey <= effectiveEndKey
        )
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    : [];

  const hasHabitData = matchingHabits.length > 0;
  const hasMoodData = moodInRange.length > 0;

  if (
    (input.dataset === 'habits' && !hasHabitData) ||
    (input.dataset === 'mood' && !hasMoodData) ||
    (input.dataset === 'combined' && !hasHabitData && !hasMoodData)
  ) {
    return { csv: null, isEmpty: true, filename };
  }

  const lines: string[] = [];
  const includeHabits = input.dataset === 'habits' || input.dataset === 'combined';
  const includeMood = input.dataset === 'mood' || input.dataset === 'combined';

  if (includeHabits) {
    const completedByHabit = new Map<number, Set<string>>();
    for (const log of input.logs) {
      if (!log.completed) continue;
      let set = completedByHabit.get(log.habitId);
      if (!set) {
        set = new Set<string>();
        completedByHabit.set(log.habitId, set);
      }
      set.add(toUtcDateKey(log.logDate));
    }

    lines.push(
      formatCsvRow([
        'Section',
        'Habit Title',
        'Category',
        'Frequency',
        'Start Date',
        'End Date',
        'Target Count',
        'Total Completed Days',
        'Scheduled Days in Range',
        'Completion Rate (%)',
        'Current Streak',
        'Highest Streak',
      ])
    );

    const dailyActivityRows: Array<{
      logDateKey: string;
      habitId: number;
      title: string;
      category: string;
      completionStatus: 'Completed' | 'Missed';
      challengeLink: 'Challenge' | 'Personal';
    }> = [];

    for (const habit of matchingHabits) {
      const completedSet = completedByHabit.get(habit.id) ?? new Set<string>();
      const streaks = computeHabitStreaks(habit, completedSet, anchorTodayDate);

      const habitStart = toUtcMidnight(habit.startDate);
      const habitEnd = habit.endDate ? toUtcMidnight(habit.endDate) : null;
      const evalStart =
        habitStart.getTime() > rangeStartDate.getTime() ? habitStart : rangeStartDate;
      const evalEnd =
        habitEnd && habitEnd.getTime() < effectiveEndDate.getTime()
          ? habitEnd
          : effectiveEndDate;

      let scheduledDaysInRange = 0;
      let totalCompletedDays = 0;
      const categoryLabel = habit.category?.trim() || 'Uncategorized';
      const challengeLink =
        habit.programId !== null && habit.programId !== undefined ? 'Challenge' : 'Personal';

      for (
        let cursor = evalStart;
        cursor.getTime() <= evalEnd.getTime();
        cursor = addUtcDays(cursor, 1)
      ) {
        if (!isHabitScheduledForDate(habit, cursor)) {
          continue;
        }
        scheduledDaysInRange += 1;
        const dateKey = toUtcDateKey(cursor);
        const isCompleted = completedSet.has(dateKey);
        if (isCompleted) {
          totalCompletedDays += 1;
        }
        dailyActivityRows.push({
          logDateKey: dateKey,
          habitId: habit.id,
          title: habit.title,
          category: categoryLabel,
          completionStatus: isCompleted ? 'Completed' : 'Missed',
          challengeLink,
        });
      }

      const completionRate =
        scheduledDaysInRange === 0
          ? 0
          : Math.min(100, Math.round((totalCompletedDays / scheduledDaysInRange) * 100));

      lines.push(
        formatCsvRow([
          'Habit Progress Summary',
          habit.title,
          categoryLabel,
          habit.frequency,
          toUtcDateKey(habit.startDate),
          habit.endDate ? toUtcDateKey(habit.endDate) : 'Ongoing',
          habit.targetCount,
          totalCompletedDays,
          scheduledDaysInRange,
          completionRate,
          streaks.currentStreak,
          streaks.highestStreak,
        ])
      );
    }

    lines.push(
      formatCsvRow([
        'Section',
        'Log Date',
        'Habit Title',
        'Category',
        'Completion Status',
        'Challenge Link',
      ])
    );

    dailyActivityRows.sort(
      (a, b) => a.logDateKey.localeCompare(b.logDateKey) || a.habitId - b.habitId
    );

    for (const row of dailyActivityRows) {
      lines.push(
        formatCsvRow([
          'Daily Habit Activity Log',
          row.logDateKey,
          row.title,
          row.category,
          row.completionStatus,
          row.challengeLink,
        ])
      );
    }
  }

  if (includeMood) {
    lines.push(
      formatCsvRow([
        'Section',
        'Entry Date',
        'Mood Emoji',
        'Mood Label',
        'Daily Reflection Entry',
      ])
    );

    for (const { entry, dateKey } of moodInRange) {
      const canonicalEmoji = resolveMoodEmoji(entry.moodEmoji)?.emoji ?? entry.moodEmoji;
      const resolvedLabel = entry.moodLabel?.trim() || getMoodEmojiLabel(canonicalEmoji);
      lines.push(
        formatCsvRow([
          'Daily Mood Tracker Log',
          dateKey,
          canonicalEmoji,
          resolvedLabel,
          entry.note,
        ])
      );
    }

    const moodSummary = computeMonthlyMoodSummary(moodInRange.map((item) => item.entry));
    const mostFrequentDisplay =
      moodSummary.totalDaysLogged > 0 && moodSummary.mostFrequentMoodEmoji
        ? `${moodSummary.mostFrequentMoodEmoji} ${moodSummary.mostFrequentMoodLabel}`
        : 'None';

    lines.push(
      formatCsvRow([
        'Mood Summary',
        'Total Days Logged',
        moodSummary.totalDaysLogged,
        'Most Frequent Mood',
        mostFrequentDisplay,
      ])
    );
  }

  return {
    csv: `${UTF8_BOM}${lines.join('\r\n')}\r\n`,
    isEmpty: false,
    filename,
  };
}
