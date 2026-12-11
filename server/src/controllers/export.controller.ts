import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db/prisma.js';
import {
  buildHabitlessCsvExport,
  CsvExportHabitLogInput,
  parseCsvExportParams,
} from '../utils/csv-export.js';

/**
 * GET /api/export/csv
 * Streams an RFC-4180 UTF-8 CSV report of personal habit progress, daily activity logs,
 * and mood tracker entries for the authenticated Participant (204 No Content on empty scopes).
 */
export async function exportCsvReport(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const params = parseCsvExportParams(req.query as Record<string, unknown>);

    const needHabits = params.dataset === 'habits' || params.dataset === 'combined';
    const needMood = params.dataset === 'mood' || params.dataset === 'combined';

    const [habitsWithLogs, moodEntries] = await Promise.all([
      needHabits
        ? prisma.habit.findMany({
            where: {
              userId,
              isActive: true,
            },
            orderBy: { id: 'asc' },
            include: {
              logs: {
                where: { completed: true },
                select: {
                  habitId: true,
                  logDate: true,
                  completed: true,
                },
              },
            },
          })
        : Promise.resolve([]),
      needMood
        ? prisma.moodEntry.findMany({
            where: {
              userId,
              ...(params.rangeStart
                ? {
                    entryDate: {
                      gte: new Date(`${params.rangeStart}T00:00:00.000Z`),
                      lte: new Date(`${params.rangeEnd}T00:00:00.000Z`),
                    },
                  }
                : {}),
            },
            orderBy: { entryDate: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const logs: CsvExportHabitLogInput[] = [];
    for (const habit of habitsWithLogs) {
      for (const log of habit.logs) {
        logs.push(log);
      }
    }

    const result = buildHabitlessCsvExport({
      scope: params.scope,
      dataset: params.dataset,
      anchorToday: params.anchorToday,
      rangeStart: params.rangeStart,
      rangeEnd: params.rangeEnd,
      habits: habitsWithLogs,
      logs,
      moodEntries,
    });

    if (result.isEmpty || result.csv === null) {
      res.setHeader('X-Export-Empty', 'true');
      return res.status(204).send();
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.status(200).send(result.csv);
  } catch (error) {
    next(error);
  }
}
