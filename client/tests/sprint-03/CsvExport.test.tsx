import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HabitCalendarPage } from '../../src/pages/HabitCalendarPage.js';
import { HabitsDirectoryPage } from '../../src/pages/HabitsDirectoryPage.js';
import { MoodTrackerPage } from '../../src/pages/MoodTrackerPage.js';
import * as AuthContextModule from '../../src/context/AuthContext.js';
import * as HabitsService from '../../src/services/habits.service.js';
import * as MoodService from '../../src/services/mood.service.js';
import * as ExportService from '../../src/services/export.service.js';

describe('CSV Export Modal & Page Triggers (UI-S3-02)', () => {
  const mockParticipant = {
    id: 1,
    email: 'alex@example.com',
    fullName: 'Alex Rivera',
    role: 'PARTICIPANT' as const,
    isActive: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T10:00:00.000Z'));

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: mockParticipant,
      isLoading: false,
      error: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders Export CSV trigger on /calendar, /habits, and /mood and auto-selects dataset by active page in expected order', async () => {
    vi.spyOn(HabitsService, 'fetchCalendarMatrix').mockResolvedValue({
      month: 12,
      year: 2026,
      daysInMonth: 31,
      dayInitials: Array(31).fill('M'),
      habits: [],
    });
    vi.spyOn(HabitsService, 'fetchNotes').mockResolvedValue([]);
    vi.spyOn(HabitsService, 'fetchHabits').mockResolvedValue([]);
    vi.spyOn(MoodService, 'fetchMoodMonth').mockResolvedValue({
      month: 12,
      year: 2026,
      today: '2026-12-10',
      entries: [],
      summary: { totalDaysLogged: 0, mostFrequentMoodEmoji: null, mostFrequentMoodLabel: null },
    });

    const cal = render(
      <MemoryRouter initialEntries={['/calendar']}>
        <HabitCalendarPage />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));
    const datasetRadios = screen
      .getAllByRole('radio')
      .filter((el) => (el as HTMLInputElement).name === 'export-dataset');
    expect(datasetRadios.map((el) => (el as HTMLInputElement).value)).toEqual([
      'habits',
      'mood',
      'combined',
    ]);
    expect(screen.getByLabelText('Habit Progress & Activity Logs')).toBeChecked();
    expect(
      screen.getByLabelText('Combined Report (Habit Activity logs + Mood Tracker)')
    ).not.toBeChecked();
    cal.unmount();

    const dir = render(
      <MemoryRouter initialEntries={['/habits']}>
        <HabitsDirectoryPage />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));
    expect(screen.getByLabelText('Habit Progress & Activity Logs')).toBeChecked();
    dir.unmount();

    render(
      <MemoryRouter initialEntries={['/mood']}>
        <MoodTrackerPage />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));
    expect(screen.getByLabelText('Mood Tracker Logs')).toBeChecked();
  });

  it('supports scope/dataset switching, custom range validation, and 200 OK CSV download', async () => {
    vi.spyOn(HabitsService, 'fetchHabits').mockResolvedValue([]);
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-csv-url');
    const revokeObjectUrlSpy = vi.fn();
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    });

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Section,Habit Title\r\nHabit Progress Summary,Morning Walk\r\n', {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="habitless-export-moodtracker-2026-12-10.csv"',
        },
      })
    );

    render(
      <MemoryRouter initialEntries={['/habits']}>
        <HabitsDirectoryPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    // Switch to Custom Date Range and trigger invalid order validation alert
    fireEvent.click(screen.getByLabelText('Custom Date Range'));
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-12-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    expect(screen.getByRole('alert')).toHaveTextContent('End Date cannot be earlier than Start Date.');
    expect(fetchMock).not.toHaveBeenCalled();

    // Correct range and select Mood Tracker Logs dataset
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-12-10' } });
    fireEvent.click(screen.getByLabelText('Mood Tracker Logs'));
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][0]).toContain(
        '/api/export/csv?scope=custom&dataset=mood&date=2026-12-10&startDate=2026-12-01&endDate=2026-12-10'
      );
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-csv-url');
      expect(screen.getByTestId('csv-export-status')).toHaveTextContent(
        'Export downloaded: habitless-export-moodtracker-2026-12-10.csv'
      );
    });
  });

  it('displays non-error role=status notice on 204 No Content without triggering download, and role=alert on error', async () => {
    vi.spyOn(MoodService, 'fetchMoodMonth').mockResolvedValue({
      month: 12,
      year: 2026,
      today: '2026-12-10',
      entries: [],
      summary: { totalDaysLogged: 0, mostFrequentMoodEmoji: null, mostFrequentMoodLabel: null },
    });

    const triggerDownloadSpy = vi.spyOn(ExportService, 'triggerCsvDownload');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(null, {
          status: 204,
          headers: { 'X-Export-Empty': 'true' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication token is required.',
            },
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <MemoryRouter initialEntries={['/mood']}>
        <MoodTrackerPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Mood Tracker Logs')).toBeChecked();

    // 204 empty response -> informational notice, zero file download
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    await waitFor(() => {
      expect(screen.getByTestId('csv-export-status')).toHaveTextContent(
        'No habit or mood data found to export for the selected range.'
      );
    });
    expect(triggerDownloadSpy).not.toHaveBeenCalled();

    // 401 error response -> inline alert
    fireEvent.click(screen.getByLabelText('All-Time'));
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Authentication token is required.');
    });
  });
});
