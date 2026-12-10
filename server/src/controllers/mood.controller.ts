import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { isValidIsoDateString, toUtcDateKey } from '../utils/dashboard-calc.js';
import {
  computeMonthlyMoodSummary,
  getMoodEmojiLabel,
  normalizeMoodLabel,
  normalizeMoodNote,
  parseMoodMonthYear,
  resolveAnchorToday,
  validateMoodEmoji,
  validateMoodEntryDate,
} from '../utils/mood.js';

function serializeMoodEntry(entry: {
  id: number;
  entryDate: Date;
  moodEmoji: string;
  moodLabel?: string | null;
  note: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: entry.id,
    entryDate: toUtcDateKey(entry.entryDate),
    moodEmoji: entry.moodEmoji,
    moodLabel: entry.moodLabel?.trim() || getMoodEmojiLabel(entry.moodEmoji),
    note: entry.note,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  };
}

/**
 * GET /api/mood
 * Returns caller's MoodEntry rows for the requested month/year plus qualitative summary.
 */
export async function getMoodMonth(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const anchorToday = resolveAnchorToday(req.query.date);
    const { month, year } = parseMoodMonthYear(req.query.month, req.query.year, anchorToday);

    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const entries = await prisma.moodEntry.findMany({
      where: {
        userId,
        entryDate: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      orderBy: {
        entryDate: 'asc',
      },
    });

    return res.status(200).json({
      month,
      year,
      today: anchorToday,
      entries: entries.map(serializeMoodEntry),
      summary: computeMonthlyMoodSummary(entries),
    });
  } catch (error) {
    next(error);
  }
}

async function performMoodUpsert(
  userId: number,
  rawEntryDate: unknown,
  body: Record<string, unknown>,
  anchorQuery: unknown
) {
  const anchorToday = resolveAnchorToday(anchorQuery);
  const validDateStr = validateMoodEntryDate(rawEntryDate, anchorToday);
  const emojiEntry = validateMoodEmoji(body?.moodEmoji);
  const customMoodLabel = normalizeMoodLabel(body?.moodLabel, emojiEntry.label);
  const normalizedNote = normalizeMoodNote(body?.note);

  const entryDateObj = new Date(`${validDateStr}T00:00:00.000Z`);

  const existing = await prisma.moodEntry.findUnique({
    where: {
      userId_entryDate: {
        userId,
        entryDate: entryDateObj,
      },
    },
    select: { id: true },
  });

  const saved = await prisma.moodEntry.upsert({
    where: {
      userId_entryDate: {
        userId,
        entryDate: entryDateObj,
      },
    },
    update: {
      moodEmoji: emojiEntry.emoji,
      moodLabel: customMoodLabel,
      note: normalizedNote,
    },
    create: {
      userId,
      entryDate: entryDateObj,
      moodEmoji: emojiEntry.emoji,
      moodLabel: customMoodLabel,
      note: normalizedNote,
    },
  });

  return {
    statusCode: existing ? 200 : 201,
    data: serializeMoodEntry(saved),
  };
}

/**
 * PUT /api/mood/:date
 * Creates (201) or updates (200) caller's mood entry for :date.
 */
export async function upsertMoodEntry(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await performMoodUpsert(
      req.user!.id,
      req.params.date,
      (req.body ?? {}) as Record<string, unknown>,
      req.query.date
    );
    return res.status(result.statusCode).json(result.data);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/mood
 * Upsert alias accepting entryDate inside request JSON body.
 */
export async function postMoodEntry(req: Request, res: Response, next: NextFunction) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await performMoodUpsert(req.user!.id, body.entryDate, body, req.query.date);
    return res.status(result.statusCode).json(result.data);
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/mood/:date
 * Deletes caller's mood entry for :date (204) or returns 404 MOOD_ENTRY_NOT_FOUND.
 */
export async function deleteMoodEntry(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const rawDate = req.params.date;

    if (typeof rawDate !== 'string' || !isValidIsoDateString(rawDate)) {
      throw new AppError(422, 'INVALID_DATE_FORMAT', 'Entry date must be formatted as YYYY-MM-DD.');
    }

    const entryDateObj = new Date(`${rawDate}T00:00:00.000Z`);
    const deleted = await prisma.moodEntry.deleteMany({
      where: {
        userId,
        entryDate: entryDateObj,
      },
    });

    if (deleted.count === 0) {
      throw new AppError(404, 'MOOD_ENTRY_NOT_FOUND', 'Mood entry not found for the requested date.');
    }

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
