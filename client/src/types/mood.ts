export interface MoodEmojiOption {
  emoji: string;
  label: string;
  keywords: string[];
  isDefault?: boolean;
}

export interface MoodEntry {
  id: number;
  entryDate: string;
  moodEmoji: string;
  moodLabel: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyMoodSummary {
  totalDaysLogged: number;
  mostFrequentMoodEmoji: string | null;
  mostFrequentMoodLabel: string | null;
}

export interface MoodMonthResponse {
  month: number;
  year: number;
  today: string;
  entries: MoodEntry[];
  summary: MonthlyMoodSummary;
}

export interface UpsertMoodPayload {
  moodEmoji: string;
  moodLabel?: string | null;
  note?: string;
}
