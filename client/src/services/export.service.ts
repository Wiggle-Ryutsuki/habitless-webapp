export type ExportScope = 'month' | 'all' | 'custom';
export type ExportDataset = 'habits' | 'mood' | 'combined';

export interface CsvExportRequestOptions {
  scope: ExportScope;
  dataset: ExportDataset;
  month?: number;
  year?: number;
  startDate?: string;
  endDate?: string;
  date?: string;
}

export interface CsvExportResult {
  empty: boolean;
  filename: string | null;
  csvText?: string;
}

export class ExportApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.name = 'ExportApiError';
    this.code = code;
    this.status = status;
  }
}

interface RawServerErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

const DATASET_FILENAME_LABELS: Record<ExportDataset, string> = {
  habits: 'habitsandactivities',
  mood: 'moodtracker',
  combined: 'combined',
};

function extractFilenameFromHeader(
  headerValue: string | null,
  dataset: ExportDataset,
  fallbackDate: string
): string {
  if (headerValue) {
    const match = /filename="?([^";]+)"?/i.exec(headerValue);
    if (match?.[1]) {
      return match[1];
    }
  }
  return `habitless-export-${DATASET_FILENAME_LABELS[dataset]}-${fallbackDate}.csv`;
}

export function triggerCsvDownload(csvText: string, filename: string): void {
  const utf8Content = csvText.startsWith('\uFEFF') ? csvText : `\uFEFF${csvText}`;
  const blob = new Blob([utf8Content], { type: 'text/csv;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Fetches `/api/export/csv` and triggers a UTF-8 `.csv` download on `200 OK`,
 * or returns `{ empty: true, filename: null }` on `204 No Content`.
 */
export async function downloadCsvExport(
  options: CsvExportRequestOptions
): Promise<CsvExportResult> {
  const params = new URLSearchParams();
  params.set('scope', options.scope);
  params.set('dataset', options.dataset);

  if (options.date) {
    params.set('date', options.date);
  }
  if (options.scope === 'month') {
    if (options.month !== undefined) params.set('month', String(options.month));
    if (options.year !== undefined) params.set('year', String(options.year));
  } else if (options.scope === 'custom') {
    if (options.startDate) params.set('startDate', options.startDate);
    if (options.endDate) params.set('endDate', options.endDate);
  }

  const res = await fetch(`/api/export/csv?${params.toString()}`, {
    method: 'GET',
    credentials: 'include',
  });

  if (res.status === 204 || res.headers.get('X-Export-Empty') === 'true') {
    return { empty: true, filename: null };
  }

  if (!res.ok) {
    let errBody: RawServerErrorBody = {};
    try {
      errBody = (await res.json()) as RawServerErrorBody;
    } catch {
      // Response may not be JSON
    }
    throw new ExportApiError(
      errBody.error?.message || `Failed to export CSV (status ${res.status}).`,
      errBody.error?.code || 'API_ERROR',
      res.status
    );
  }

  const csvText = await res.text();
  const fallbackDate = options.date || new Date().toLocaleDateString('en-CA');
  const filename = extractFilenameFromHeader(
    res.headers.get('Content-Disposition'),
    options.dataset,
    fallbackDate
  );

  triggerCsvDownload(csvText, filename);

  return {
    empty: false,
    filename,
    csvText,
  };
}
