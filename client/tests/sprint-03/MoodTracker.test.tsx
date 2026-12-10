import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MoodTrackerPage } from '../../src/pages/MoodTrackerPage.js';
import { Header } from '../../src/components/Header.js';
import * as AuthContextModule from '../../src/context/AuthContext.js';
import * as MoodService from '../../src/services/mood.service.js';
import type { MoodMonthResponse } from '../../src/types/mood.js';

describe('Mood Tracker Page & Entry Modal (UI-S3-01)', () => {
  const mockParticipant = {
    id: 1,
    email: 'alex@example.com',
    fullName: 'Alex Rivera',
    role: 'PARTICIPANT' as const,
    isActive: true,
  };

  const mockManager = {
    id: 2,
    email: 'manager@example.com',
    fullName: 'Jordan Manager',
    role: 'PROGRAM_MANAGER' as const,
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
  });

  const renderMoodPage = () =>
    render(
      <MemoryRouter initialEntries={['/mood']}>
        <MoodTrackerPage />
      </MemoryRouter>
    );

  it('shows Mood Tracker link in Header for PARTICIPANT and omits it for PROGRAM_MANAGER', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/mood']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Mood Tracker' })).toHaveAttribute('href', '/mood');
    fireEvent.click(screen.getByLabelText('Toggle Navigation Menu'));
    expect(screen.getAllByRole('link', { name: 'Mood Tracker' })).toHaveLength(2);
    unmount();

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: mockManager,
      isLoading: false,
      error: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });
    render(
      <MemoryRouter initialEntries={['/manager']}>
        <Header />
      </MemoryRouter>
    );
    expect(screen.queryByRole('link', { name: 'Mood Tracker' })).not.toBeInTheDocument();
  });

  it('renders Mon-Sun calendar, today highlight, disabled future dates, and empty/populated summary strip', async () => {
    const initialData: MoodMonthResponse = {
      month: 12,
      year: 2026,
      today: '2026-12-10',
      entries: [
        {
          id: 11,
          entryDate: '2026-12-08',
          moodEmoji: '🦊',
          moodLabel: 'Fox Face',
          note: 'Focused morning',
          createdAt: '2026-12-08T09:00:00.000Z',
          updatedAt: '2026-12-08T09:00:00.000Z',
        },
      ],
      summary: {
        totalDaysLogged: 1,
        mostFrequentMoodEmoji: '🦊',
        mostFrequentMoodLabel: 'Fox Face',
      },
    };

    const prevMonthEmpty: MoodMonthResponse = {
      month: 11,
      year: 2026,
      today: '2026-12-10',
      entries: [],
      summary: {
        totalDaysLogged: 0,
        mostFrequentMoodEmoji: null,
        mostFrequentMoodLabel: null,
      },
    };

    const fetchSpy = vi
      .spyOn(MoodService, 'fetchMoodMonth')
      .mockResolvedValueOnce(initialData)
      .mockResolvedValueOnce(prevMonthEmpty);

    renderMoodPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Daily Mood Tracker' })).toBeInTheDocument();
    });

    expect(screen.getByTestId('mood-month-label')).toHaveTextContent('December 2026');
    expect(screen.getByTestId('summary-total-days')).toHaveTextContent('1 day logged');
    expect(screen.getByTestId('summary-top-mood')).toHaveTextContent('🦊 Fox Face');
    expect(screen.queryByText(/average mood score/i)).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: '2026-12-08: 🦊 Fox Face' })).toBeInTheDocument();
    const todayBtn = screen.getByRole('button', { name: 'Log mood for 2026-12-10' });
    expect(todayBtn).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('button', { name: '2026-12-15: Future date disabled' })).toBeDisabled();

    // Navigate to previous month (empty summary state)
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(11, 2026, '2026-12-10');
      expect(screen.getByTestId('summary-total-days')).toHaveTextContent('0 days logged');
      expect(screen.getByTestId('summary-top-mood')).toHaveTextContent('No mood entries yet');
    });
  });

  it('supports logging a mood with empty optional note, expanding/searching face library, validation alert, edit, and delete', async () => {
    const emptyMonth: MoodMonthResponse = {
      month: 12,
      year: 2026,
      today: '2026-12-10',
      entries: [],
      summary: {
        totalDaysLogged: 0,
        mostFrequentMoodEmoji: null,
        mostFrequentMoodLabel: null,
      },
    };

    vi.spyOn(MoodService, 'fetchMoodMonth').mockResolvedValueOnce(emptyMonth);

    const createdSkullEntry = {
      id: 21,
      entryDate: '2026-12-10',
      moodEmoji: '💀',
      moodLabel: 'Skull',
      note: '',
      createdAt: '2026-12-10T10:05:00.000Z',
      updatedAt: '2026-12-10T10:05:00.000Z',
    };
    const updatedHappyEntry = {
      id: 21,
      entryDate: '2026-12-10',
      moodEmoji: '😊',
      moodLabel: 'Sunny Vibes',
      note: 'Recovered nicely',
      createdAt: '2026-12-10T10:05:00.000Z',
      updatedAt: '2026-12-10T10:08:00.000Z',
    };

    const upsertSpy = vi
      .spyOn(MoodService, 'upsertMoodEntry')
      .mockResolvedValueOnce(createdSkullEntry)
      .mockResolvedValueOnce(updatedHappyEntry);
    const deleteSpy = vi.spyOn(MoodService, 'deleteMoodEntry').mockResolvedValueOnce(undefined);

    renderMoodPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Log mood for 2026-12-10' })).toBeInTheDocument();
    });

    // Open create modal for today
    fireEvent.click(screen.getByRole('button', { name: 'Log mood for 2026-12-10' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Missing emoji shows alert
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please select a mood emoji.');
    expect(upsertSpy).not.toHaveBeenCalled();

    // Expand More Face Emojis and search for skull
    fireEvent.click(screen.getByRole('button', { name: 'More Face Emojis' }));
    fireEvent.change(screen.getByLabelText('Search face emojis'), { target: { value: 'skull' } });
    fireEvent.click(screen.getByRole('radio', { name: '💀 Skull' }));

    // Save with empty optional note
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => {
      expect(upsertSpy).toHaveBeenCalledWith(
        '2026-12-10',
        { moodEmoji: '💀', moodLabel: null, note: '' },
        '2026-12-10'
      );
      expect(screen.getByRole('button', { name: '2026-12-10: 💀 Skull' })).toBeInTheDocument();
      expect(screen.getByTestId('summary-total-days')).toHaveTextContent('1 day logged');
      expect(screen.getByTestId('summary-top-mood')).toHaveTextContent('💀 Skull');
    });

    // Clicking logged entry opens read-only View Card with Edit, Delete Entry, and X Close (no Exit button)
    fireEvent.click(screen.getByRole('button', { name: '2026-12-10: 💀 Skull' }));
    expect(screen.getByTestId('mood-entry-view-card')).toBeInTheDocument();
    expect(screen.getByTestId('mood-view-note')).toHaveTextContent('No reflection note recorded.');
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Entry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close modal' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Exit' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Daily Reflection (Optional)')).not.toBeInTheDocument();

    // Top-right X closes View Card cleanly without mutating
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen View Card, click Edit -> choose Happy + optional custom emotion name + note -> Save Changes
    fireEvent.click(screen.getByRole('button', { name: '2026-12-10: 💀 Skull' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('radio', { name: '😊 Happy' }));
    const emotionNameInput = screen.getByLabelText('Emotion Name (Optional)');
    expect(emotionNameInput).toHaveAttribute('placeholder', 'Happy');
    fireEvent.change(emotionNameInput, {
      target: { value: 'Sunny Vibes' },
    });
    fireEvent.change(screen.getByLabelText('Daily Reflection (Optional)'), {
      target: { value: 'Recovered nicely' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(upsertSpy).toHaveBeenLastCalledWith(
        '2026-12-10',
        { moodEmoji: '😊', moodLabel: 'Sunny Vibes', note: 'Recovered nicely' },
        '2026-12-10'
      );
      expect(screen.getByRole('button', { name: '2026-12-10: 😊 Sunny Vibes' })).toBeInTheDocument();
      expect(screen.getByTestId('summary-top-mood')).toHaveTextContent('😊 Sunny Vibes');
    });

    // Reopen logged entry View Card showing custom emotion label & reflection note, then delete directly
    fireEvent.click(screen.getByRole('button', { name: '2026-12-10: 😊 Sunny Vibes' }));
    expect(screen.getByTestId('mood-entry-view-card')).toHaveTextContent('Sunny Vibes');
    expect(screen.getByTestId('mood-view-note')).toHaveTextContent('Recovered nicely');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Entry' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('2026-12-10');
      expect(screen.getByRole('button', { name: 'Log mood for 2026-12-10' })).toBeInTheDocument();
      expect(screen.getByTestId('summary-total-days')).toHaveTextContent('0 days logged');
      expect(screen.getByTestId('summary-top-mood')).toHaveTextContent('No mood entries yet');
    });
  });

  it('displays error banner with working Retry control when initial load fails', async () => {
    const recoveredMonth: MoodMonthResponse = {
      month: 12,
      year: 2026,
      today: '2026-12-10',
      entries: [],
      summary: {
        totalDaysLogged: 0,
        mostFrequentMoodEmoji: null,
        mostFrequentMoodLabel: null,
      },
    };

    const fetchSpy = vi
      .spyOn(MoodService, 'fetchMoodMonth')
      .mockRejectedValueOnce(new MoodService.MoodApiError('Service unavailable', 'API_ERROR', 503))
      .mockResolvedValueOnce(recoveredMonth);

    renderMoodPage();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Service unavailable');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('grid', { name: 'Monthly mood calendar' })).toBeInTheDocument();
    });
  });
});
