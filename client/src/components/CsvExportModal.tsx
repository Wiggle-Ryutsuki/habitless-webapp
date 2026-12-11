import React, { useEffect, useId, useRef, useState } from 'react';
import {
  downloadCsvExport,
  ExportApiError,
  ExportDataset,
  ExportScope,
} from '../services/export.service.js';

export interface CsvExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth?: number;
  defaultYear?: number;
  defaultScope?: ExportScope;
  defaultDataset?: ExportDataset;
  anchorDate?: string;
}

function formatMonthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

/**
 * Reusable accessible native `<dialog>` modal allowing Participants to choose export
 * scope (Current Month, All-Time, Custom Date Range) and dataset before downloading CSV.
 */
export const CsvExportModal: React.FC<CsvExportModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
  defaultYear,
  defaultScope = 'month',
  defaultDataset = 'combined',
  anchorDate,
}) => {
  const localToday = anchorDate || new Date().toLocaleDateString('en-CA');
  const [todayYear, todayMonth] = localToday.split('-').map((n) => parseInt(n, 10));
  const activeMonth = defaultMonth ?? todayMonth;
  const activeYear = defaultYear ?? todayYear;
  const monthStartFallback = `${activeYear}-${String(activeMonth).padStart(2, '0')}-01`;

  const [scope, setScope] = useState<ExportScope>(defaultScope);
  const [dataset, setDataset] = useState<ExportDataset>(defaultDataset);
  const [startDate, setStartDate] = useState<string>(monthStartFallback);
  const [endDate, setEndDate] = useState<string>(localToday);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const startInputId = useId();
  const endInputId = useId();

  useEffect(() => {
    if (!isOpen) return;
    setScope(defaultScope);
    setDataset(defaultDataset);
    setStartDate(monthStartFallback);
    setEndDate(localToday);
    setIsExporting(false);
    setErrorMessage(null);
    setStatusMessage(null);
  }, [isOpen, defaultScope, defaultDataset, monthStartFallback, localToday]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.hasAttribute('open')) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen]);

  const handleNativeCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    if (!isExporting) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (scope === 'custom') {
      if (!startDate || !endDate) {
        setErrorMessage('Please select both Start Date and End Date.');
        return;
      }
      if (endDate < startDate) {
        setErrorMessage('End Date cannot be earlier than Start Date.');
        return;
      }
    }

    setIsExporting(true);
    try {
      const result = await downloadCsvExport({
        scope,
        dataset,
        month: activeMonth,
        year: activeYear,
        startDate: scope === 'custom' ? startDate : undefined,
        endDate: scope === 'custom' ? endDate : undefined,
        date: localToday,
      });

      if (result.empty) {
        setStatusMessage('No habit or mood data found to export for the selected range.');
      } else {
        setStatusMessage(`Export downloaded: ${result.filename}`);
      }
    } catch (err) {
      if (err instanceof ExportApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to export CSV right now. Please try again.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      className="csv-export-dialog"
      aria-labelledby={titleId}
      onCancel={handleNativeCancel}
      style={{
        border: '2px solid var(--papaya-whip)',
        borderRadius: '14px',
        backgroundColor: 'var(--color-surface)',
        color: 'var(--color-text-main)',
        width: 'min(92vw, 520px)',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '1.35rem',
        boxShadow: '0 16px 40px rgba(45, 28, 11, 0.22)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <h1
          id={titleId}
          style={{
            margin: 0,
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--walnut)',
          }}
        >
          Export Activity &amp; Mood CSV
        </h1>
        <button
          type="button"
          onClick={onClose}
          disabled={isExporting}
          aria-label="Close export modal"
          style={{
            minWidth: '44px',
            minHeight: '44px',
            borderRadius: '8px',
            border: '1px solid var(--papaya-whip)',
            backgroundColor: 'transparent',
            color: 'var(--walnut)',
            fontSize: '1.25rem',
            fontWeight: 700,
          }}
        >
          ×
        </button>
      </div>

      <p
        style={{
          margin: '0 0 1rem 0',
          fontSize: '0.875rem',
          color: 'var(--color-text-muted)',
        }}
      >
        Download your personal progress metrics, daily logs, and mood reflections as a portable UTF-8 CSV file.
      </p>

      {errorMessage && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--color-error-bg)',
            border: '1px solid var(--light-coral)',
            color: 'var(--color-error)',
            borderRadius: '8px',
            padding: '0.75rem 0.9rem',
            fontSize: '0.875rem',
            marginBottom: '1rem',
          }}
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          data-testid="csv-export-status"
          style={{
            backgroundColor: 'var(--papaya-whip)',
            border: '1px solid var(--golden-sand)',
            color: 'var(--walnut)',
            borderRadius: '8px',
            padding: '0.75rem 0.9rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            marginBottom: '1rem',
          }}
        >
          {statusMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        {/* Export Scope */}
        <fieldset
          style={{
            border: '1px solid var(--papaya-whip)',
            borderRadius: '10px',
            padding: '0.85rem 1rem',
          }}
        >
          <legend
            style={{
              padding: '0 0.4rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--walnut)',
            }}
          >
            Export Scope
          </legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-scope"
                value="month"
                checked={scope === 'month'}
                onChange={() => setScope('month')}
                autoFocus
              />
              <span>Current Month ({formatMonthLabel(activeYear, activeMonth)})</span>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-scope"
                value="all"
                checked={scope === 'all'}
                onChange={() => setScope('all')}
              />
              <span>All-Time</span>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-scope"
                value="custom"
                checked={scope === 'custom'}
                onChange={() => setScope('custom')}
              />
              <span>Custom Date Range</span>
            </label>
          </div>

          {scope === 'custom' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '0.75rem',
                marginTop: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label
                  htmlFor={startInputId}
                  style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--walnut)' }}
                >
                  Start Date
                </label>
                <input
                  id={startInputId}
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{
                    minHeight: '44px',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '8px',
                    border: '1px solid var(--papaya-whip)',
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label
                  htmlFor={endInputId}
                  style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--walnut)' }}
                >
                  End Date
                </label>
                <input
                  id={endInputId}
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{
                    minHeight: '44px',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '8px',
                    border: '1px solid var(--papaya-whip)',
                  }}
                />
              </div>
            </div>
          )}
        </fieldset>

        {/* Export Dataset */}
        <fieldset
          style={{
            border: '1px solid var(--papaya-whip)',
            borderRadius: '10px',
            padding: '0.85rem 1rem',
          }}
        >
          <legend
            style={{
              padding: '0 0.4rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--walnut)',
            }}
          >
            Dataset Selection
          </legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-dataset"
                value="habits"
                checked={dataset === 'habits'}
                onChange={() => setDataset('habits')}
              />
              <span>Habit Progress &amp; Activity Logs</span>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-dataset"
                value="mood"
                checked={dataset === 'mood'}
                onChange={() => setDataset('mood')}
              />
              <span>Mood Tracker Logs</span>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minHeight: '44px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="export-dataset"
                value="combined"
                checked={dataset === 'combined'}
                onChange={() => setDataset('combined')}
              />
              <span>Combined Report (Habit Activity logs + Mood Tracker)</span>
            </label>
          </div>
        </fieldset>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '0.25rem',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            style={{
              minHeight: '44px',
              padding: '0.55rem 1.1rem',
              borderRadius: '8px',
              border: '1px solid var(--walnut)',
              backgroundColor: 'transparent',
              color: 'var(--walnut)',
              fontWeight: 600,
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isExporting}
            style={{
              minHeight: '44px',
              padding: '0.55rem 1.25rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--walnut)',
              color: '#ffffff',
              fontWeight: 700,
              opacity: isExporting ? 0.75 : 1,
            }}
          >
            {isExporting ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </form>
    </dialog>
  );
};
