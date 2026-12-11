import type { MoodEntry, MoodMonthResponse, UpsertMoodPayload } from '../types/mood.js';

const API_BASE = '/api';

export class MoodApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    code = 'API_ERROR',
    status = 500,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = 'MoodApiError';
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RawServerErrorBody {
  error?: {
    code?: string;
    message?: string;
    fieldErrors?: Array<{ field: string; message: string }> | Record<string, string>;
  };
}

function normalizeFieldErrors(
  raw: Array<{ field: string; message: string }> | Record<string, string> | undefined
): Record<string, string> | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw)) {
    const mapped: Record<string, string> = {};
    for (const item of raw) {
      if (item && typeof item.field === 'string' && typeof item.message === 'string') {
        mapped[item.field] = item.message;
      }
    }
    return Object.keys(mapped).length > 0 ? mapped : undefined;
  }
  if (typeof raw === 'object') {
    return Object.keys(raw).length > 0 ? raw : undefined;
  }
  return undefined;
}

async function parseErrorAndThrow(res: Response): Promise<never> {
  let errBody: RawServerErrorBody = {};
  try {
    errBody = (await res.json()) as RawServerErrorBody;
  } catch {
    // Response might not be JSON
  }
  const message = errBody.error?.message || `Request failed with status ${res.status}`;
  const code = errBody.error?.code || 'API_ERROR';
  const fieldErrors = normalizeFieldErrors(errBody.error?.fieldErrors);
  throw new MoodApiError(message, code, res.status, fieldErrors);
}

/**
 * Fetches mood entries and qualitative summary for a given month/year.
 */
export async function fetchMoodMonth(
  month: number,
  year: number,
  date?: string
): Promise<MoodMonthResponse> {
  const params = new URLSearchParams();
  params.append('month', String(month));
  params.append('year', String(year));
  if (date) {
    params.append('date', date);
  }

  const res = await fetch(`${API_BASE}/mood?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!res.ok) {
    return parseErrorAndThrow(res);
  }
  return res.json() as Promise<MoodMonthResponse>;
}

/**
 * Creates or updates a mood entry for `entryDate` (YYYY-MM-DD).
 */
export async function upsertMoodEntry(
  entryDate: string,
  payload: UpsertMoodPayload,
  anchorDate?: string
): Promise<MoodEntry> {
  const query = anchorDate ? `?date=${encodeURIComponent(anchorDate)}` : '';
  const res = await fetch(`${API_BASE}/mood/${encodeURIComponent(entryDate)}${query}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return parseErrorAndThrow(res);
  }
  return res.json() as Promise<MoodEntry>;
}

/**
 * Deletes the caller's mood entry for `entryDate` (handles 204 No Content cleanly).
 */
export async function deleteMoodEntry(entryDate: string): Promise<void> {
  const res = await fetch(`${API_BASE}/mood/${encodeURIComponent(entryDate)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!res.ok) {
    return parseErrorAndThrow(res);
  }
}
