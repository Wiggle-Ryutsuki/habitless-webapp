import React, { useCallback, useEffect, useState } from 'react';
import { Header } from '../components/Header.js';
import { MoodEntryModal } from '../components/MoodEntryModal.js';
import { CsvExportModal } from '../components/CsvExportModal.js';
import { computeMonthlySummaryFromEntries } from '../constants/moodEmojis.js';
import { fetchMoodMonth, MoodApiError } from '../services/mood.service.js';
import type { MonthlyMoodSummary, MoodEntry } from '../types/mood.js';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function getMonthLeadingOffset(year: number, month: number): number {
  const jsDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return isoDay - 1;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatMonthYearLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Participant-only Daily Mood Tracker page (/mood) with Mon-Sun calendar grid,
 * qualitative monthly mood summary strip, and create/edit/delete mood modal.
 */
export const MoodTrackerPage: React.FC = () => {
  const localTodayStr = new Date().toLocaleDateString('en-CA');
  const [initialYear, initialMonth] = localTodayStr.split('-').map((part) => parseInt(part, 10));

  const [year, setYear] = useState<number>(initialYear || new Date().getFullYear());
  const [month, setMonth] = useState<number>(initialMonth || new Date().getMonth() + 1);
  const [anchorToday, setAnchorToday] = useState<string>(localTodayStr);

  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [summary, setSummary] = useState<MonthlyMoodSummary>({
    totalDaysLogged: 0,
    mostFrequentMoodEmoji: null,
    mostFrequentMoodLabel: null,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MoodEntry | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);

  const loadMonth = useCallback(
    async (targetMonth: number, targetYear: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetchMoodMonth(targetMonth, targetYear, localTodayStr);
        setEntries(res.entries);
        setSummary(res.summary);
        if (res.today) {
          setAnchorToday(res.today);
        }
      } catch (err) {
        if (err instanceof MoodApiError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Unable to load mood tracker.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [localTodayStr]
  );

  useEffect(() => {
    void loadMonth(month, year);
  }, [month, year, loadMonth]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((prev) => prev - 1);
    } else {
      setMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((prev) => prev + 1);
    } else {
      setMonth((prev) => prev + 1);
    }
  };

  const handleOpenCell = (dateStr: string, existing: MoodEntry | null) => {
    setSelectedDate(dateStr);
    setSelectedEntry(existing);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedDate(null);
    setSelectedEntry(null);
  };

  const handleEntrySaved = (saved: MoodEntry) => {
    setEntries((prev) => {
      const exists = prev.some((e) => e.entryDate === saved.entryDate);
      const next = exists
        ? prev.map((e) => (e.entryDate === saved.entryDate ? saved : e))
        : [...prev, saved].sort((a, b) => a.entryDate.localeCompare(b.entryDate));
      setSummary(computeMonthlySummaryFromEntries(next));
      return next;
    });
    handleCloseModal();
  };

  const handleEntryDeleted = (deletedDate: string) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.entryDate !== deletedDate);
      setSummary(computeMonthlySummaryFromEntries(next));
      return next;
    });
    handleCloseModal();
  };

  const entriesByDate = new Map<string, MoodEntry>();
  for (const item of entries) {
    entriesByDate.set(item.entryDate, item);
  }

  const leadingOffset = getMonthLeadingOffset(year, month);
  const daysInMonth = getDaysInMonth(year, month);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--powder-blush)' }}>
      <Header />

      <main
        className="mood-main"
        style={{
          maxWidth: '1040px',
          margin: '0 auto',
          padding: '1.75rem 1.25rem 3rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        {/* Page Heading & Month Navigator */}
        <section
          className="mood-card"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--papaya-whip)',
            borderRadius: '14px',
            padding: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '1.65rem',
                fontWeight: 700,
                color: 'var(--walnut)',
                marginBottom: '0.25rem',
              }}
            >
              Daily Mood Tracker
            </h1>
            <p style={{ fontSize: '0.9375rem', color: 'var(--color-text-muted)' }}>
              Track how each day felt alongside your daily habit journey.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              style={{
                minHeight: '44px',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: '1px solid var(--walnut)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--walnut)',
                fontWeight: 600,
                fontSize: '0.875rem',
                whiteSpace: 'nowrap',
              }}
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                borderRadius: '8px',
                border: '1px solid var(--walnut)',
                backgroundColor: 'transparent',
                color: 'var(--walnut)',
                fontWeight: 700,
                fontSize: '1.15rem',
              }}
            >
              ‹
            </button>
            <span
              data-testid="mood-month-label"
              className="mood-month-label"
              style={{
                minWidth: '140px',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: '1.05rem',
                color: 'var(--walnut)',
              }}
            >
              {formatMonthYearLabel(year, month)}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              style={{
                minWidth: '44px',
                minHeight: '44px',
                borderRadius: '8px',
                border: '1px solid var(--walnut)',
                backgroundColor: 'transparent',
                color: 'var(--walnut)',
                fontWeight: 700,
                fontSize: '1.15rem',
              }}
            >
              ›
            </button>
          </div>
        </section>

        {/* Monthly Mood Summary Strip */}
        <section
          aria-label="Monthly mood summary"
          className="mood-summary-strip"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Total Days Logged
            </span>
            <span
              data-testid="summary-total-days"
              style={{
                fontSize: '1.35rem',
                fontWeight: 700,
                color: 'var(--walnut)',
              }}
            >
              {summary.totalDaysLogged} {summary.totalDaysLogged === 1 ? 'day logged' : 'days logged'}
            </span>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Most Frequent Mood Emoji
            </span>
            <span
              data-testid="summary-top-mood"
              style={{
                fontSize: '1.35rem',
                fontWeight: 700,
                color: 'var(--walnut)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              {summary.mostFrequentMoodEmoji
                ? `${summary.mostFrequentMoodEmoji} ${summary.mostFrequentMoodLabel}`
                : 'No mood entries yet'}
            </span>
          </div>
        </section>

        {/* Loading & Error Banners */}
        {isLoading && (
          <div
            role="status"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              color: 'var(--walnut)',
              fontWeight: 600,
            }}
          >
            Loading mood calendar...
          </div>
        )}

        {error && !isLoading && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--color-error-bg)',
              border: '1px solid rgba(179, 38, 30, 0.35)',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              color: 'var(--color-error)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}
          >
            <span style={{ fontWeight: 600 }}>{error}</span>
            <button
              type="button"
              onClick={() => loadMonth(month, year)}
              style={{
                minHeight: '44px',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: '1px solid var(--walnut)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--walnut)',
                fontWeight: 700,
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Mon-Sun Emoji Mood Calendar Matrix */}
        {!isLoading && !error && (
          <section
            className="mood-card"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '14px',
              padding: '1.25rem',
              minWidth: 0,
            }}
          >
            <div
              className="mood-weekday-row"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: '0.5rem',
                marginBottom: '0.5rem',
              }}
            >
              {WEEKDAY_HEADERS.map((dayHeader) => (
                <div
                  key={dayHeader}
                  className="mood-weekday-header"
                  style={{
                    textAlign: 'center',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    color: 'var(--walnut)',
                    backgroundColor: 'var(--papaya-whip)',
                    padding: '0.4rem 0.25rem',
                    borderRadius: '8px',
                    minWidth: 0,
                  }}
                >
                  {dayHeader}
                </div>
              ))}
            </div>

            <div
              role="grid"
              aria-label="Monthly mood calendar"
              className="mood-calendar-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: '0.5rem',
              }}
            >
              {Array.from({ length: leadingOffset }).map((_, idx) => (
                <div key={`spacer-${idx}`} aria-hidden="true" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = toIsoDate(year, month, dayNum);
                const isFuture = dateStr > anchorToday;
                const isToday = dateStr === anchorToday;
                const entry = entriesByDate.get(dateStr) ?? null;

                if (isFuture) {
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled
                      aria-disabled="true"
                      aria-label={`${dateStr}: Future date disabled`}
                      className="mood-day-cell"
                      style={{
                        borderRadius: '10px',
                        border: '1px solid #ece3d7',
                        backgroundColor: '#f7f3ed',
                        color: '#9b8f82',
                        padding: '0.45rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'not-allowed',
                        opacity: 0.65,
                      }}
                    >
                      <span style={{ fontSize: '0.8125rem', fontWeight: 600, alignSelf: 'flex-start' }}>
                        {dayNum}
                      </span>
                      <span style={{ fontSize: '0.75rem' }}>—</span>
                    </button>
                  );
                }

                if (entry) {
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={`${dateStr}: ${entry.moodEmoji} ${entry.moodLabel}`}
                      title={`${entry.moodEmoji} ${entry.moodLabel}${entry.note ? ` — ${entry.note}` : ''}`}
                      onClick={() => handleOpenCell(dateStr, entry)}
                      className="mood-day-cell"
                      style={{
                        borderRadius: '10px',
                        border: isToday ? '2px solid var(--walnut)' : '1px solid var(--golden-sand)',
                        backgroundColor: '#fafbec',
                        color: 'var(--color-text-main)',
                        padding: '0.45rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.2rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          color: 'var(--walnut)',
                          alignSelf: 'flex-start',
                        }}
                      >
                        {dayNum}
                      </span>
                      <span className="mood-cell-emoji" style={{ fontSize: '1.55rem', lineHeight: 1.1 }}>{entry.moodEmoji}</span>
                      <span
                        className="mood-cell-label"
                        style={{
                          fontSize: '0.6875rem',
                          fontWeight: 600,
                          color: 'var(--walnut)',
                          backgroundColor: 'var(--golden-sand)',
                          borderRadius: '999px',
                          padding: '1px 6px',
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {entry.moodLabel}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={dateStr}
                    type="button"
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`Log mood for ${dateStr}`}
                    onClick={() => handleOpenCell(dateStr, null)}
                    className="mood-day-cell"
                    style={{
                      borderRadius: '10px',
                      border: isToday ? '2px solid var(--walnut)' : '1px solid var(--papaya-whip)',
                      backgroundColor: 'var(--color-surface)',
                      color: 'var(--color-text-muted)',
                      padding: '0.45rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: isToday ? 700 : 600,
                        color: isToday ? 'var(--walnut)' : 'var(--color-text-main)',
                        alignSelf: 'flex-start',
                      }}
                    >
                      {dayNum}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        fontSize: '1.25rem',
                        fontWeight: 700,
                        color: 'var(--walnut)',
                        lineHeight: 1,
                      }}
                    >
                      +
                    </span>
                    <span style={{ fontSize: '0.6875rem', color: 'transparent' }}>.</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <MoodEntryModal
        isOpen={modalOpen}
        entryDate={selectedDate}
        existingEntry={selectedEntry}
        anchorDate={anchorToday}
        onClose={handleCloseModal}
        onSaved={handleEntrySaved}
        onDeleted={handleEntryDeleted}
      />

      <CsvExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        defaultMonth={month}
        defaultYear={year}
        defaultDataset="mood"
        anchorDate={anchorToday}
      />

      <style>{`
        .mood-day-cell {
          min-height: 88px;
          min-width: 0;
          transition: border-color 0.15s ease, transform 0.1s ease;
        }
        .mood-day-cell:hover:not(:disabled) {
          border-color: var(--walnut) !important;
        }
        @media (max-width: 767px) {
          .mood-main {
            padding: 1rem 0.65rem 2.5rem !important;
          }
          .mood-card {
            padding: 0.85rem 0.55rem !important;
          }
          .mood-month-label {
            min-width: 115px !important;
            font-size: 0.95rem !important;
          }
          .mood-summary-strip {
            grid-template-columns: 1fr !important;
          }
          .mood-calendar-grid, .mood-weekday-row {
            gap: 0.2rem !important;
          }
          .mood-weekday-header {
            font-size: 0.72rem !important;
            padding: 0.35rem 0.1rem !important;
          }
          .mood-day-cell {
            min-height: 56px !important;
            padding: 0.25rem 0.1rem !important;
          }
          .mood-cell-emoji {
            font-size: 1.25rem !important;
          }
          .mood-cell-label {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
