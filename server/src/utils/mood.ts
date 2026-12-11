import { AppError } from '../middleware/errorHandler.js';
import {
  addUtcDays,
  isValidIsoDateString,
  toUtcDateKey,
  toUtcMidnight,
} from './dashboard-calc.js';

export interface MoodEmojiCatalogEntry {
  emoji: string;
  label: string;
  keywords: string[];
  isDefault?: boolean;
}

export interface MonthlyMoodSummary {
  totalDaysLogged: number;
  mostFrequentMoodEmoji: string | null;
  mostFrequentMoodLabel: string | null;
}

/**
 * Curated 7 default quick-select presets surfaced first in the Mood Tracker UI.
 */
export const DEFAULT_MOOD_PRESETS: ReadonlyArray<MoodEmojiCatalogEntry> = [
  { emoji: '😊', label: 'Happy', keywords: ['happy', 'smile', 'joy', 'glad', 'good'], isDefault: true },
  { emoji: '😌', label: 'Calm', keywords: ['calm', 'peaceful', 'relaxed', 'serene', 'relieved'], isDefault: true },
  { emoji: '🤩', label: 'Excited', keywords: ['excited', 'star', 'amazed', 'hyped', 'thrilled'], isDefault: true },
  { emoji: '😐', label: 'Neutral', keywords: ['neutral', 'meh', 'okay', 'fine', 'blank'], isDefault: true },
  { emoji: '😴', label: 'Tired', keywords: ['tired', 'sleepy', 'exhausted', 'fatigue', 'sleep'], isDefault: true },
  { emoji: '😔', label: 'Sad', keywords: ['sad', 'down', 'pensive', 'blue', 'unhappy'], isDefault: true },
  { emoji: '😤', label: 'Stressed', keywords: ['stressed', 'frustrated', 'steam', 'angry', 'tense'], isDefault: true },
];

/**
 * Extended face-only emoji catalog (human/smiley expressions, animal faces, and skull faces).
 * Strictly excludes hand gestures, body gestures, objects, food, hearts, and flags.
 */
const EXTENDED_FACE_EMOJIS: ReadonlyArray<MoodEmojiCatalogEntry> = [
  // Joy & Positive Human Faces
  { emoji: '😀', label: 'Grinning', keywords: ['grinning', 'smile', 'cheerful', 'happy'] },
  { emoji: '😃', label: 'Big Grin', keywords: ['big grin', 'happy', 'bright', 'cheerful'] },
  { emoji: '😄', label: 'Laughing Smile', keywords: ['laugh', 'smile', 'joy', 'happy'] },
  { emoji: '😁', label: 'Beaming', keywords: ['beaming', 'proud', 'teeth', 'grin'] },
  { emoji: '😆', label: 'Squinting Laugh', keywords: ['laugh', 'hilarious', 'xd', 'haha'] },
  { emoji: '😅', label: 'Relief Sweat', keywords: ['relief', 'phew', 'sweat', 'nervous laugh'] },
  { emoji: '🤣', label: 'Rolling Laugh', keywords: ['rofl', 'laughing', 'funny', 'tears'] },
  { emoji: '😂', label: 'Tears of Joy', keywords: ['joy', 'lol', 'funny', 'crying laugh'] },
  { emoji: '🙂', label: 'Slightly Smiling', keywords: ['content', 'mild', 'pleasant', 'okay'] },
  { emoji: '🙃', label: 'Upside-Down', keywords: ['silly', 'ironic', 'sarcasm', 'goofy'] },
  { emoji: '🫠', label: 'Melting', keywords: ['melting', 'overwhelmed', 'embarrassed', 'exhausted'] },
  { emoji: '😉', label: 'Winking', keywords: ['wink', 'playful', 'cheeky', 'flirty'] },
  { emoji: '😇', label: 'Innocent', keywords: ['angel', 'innocent', 'blessed', 'halo'] },
  { emoji: '🥰', label: 'Loving', keywords: ['love', 'affection', 'grateful', 'warm', 'hearts'] },
  { emoji: '😍', label: 'Heart Eyes', keywords: ['adore', 'love', 'smitten', 'crush'] },
  { emoji: '😘', label: 'Blowing Kiss', keywords: ['kiss', 'love', 'thankful', 'sweet'] },
  { emoji: '😗', label: 'Kissing', keywords: ['kiss', 'whistle', 'affection'] },
  { emoji: '☺️', label: 'Warm Smile', keywords: ['blush', 'warm', 'grateful', 'gentle'] },
  { emoji: '😚', label: 'Closed-Eyes Kiss', keywords: ['kiss', 'blush', 'sweet'] },
  { emoji: '😙', label: 'Smiling Kiss', keywords: ['kiss', 'cheerful', 'sweet'] },
  { emoji: '🥲', label: 'Bittersweet', keywords: ['bittersweet', 'proud', 'tear', 'touched'] },
  { emoji: '😋', label: 'Savouring', keywords: ['yummy', 'delicious', 'playful', 'tongue'] },
  { emoji: '😛', label: 'Playful Tongue', keywords: ['playful', 'tongue', 'silly'] },
  { emoji: '😜', label: 'Winking Tongue', keywords: ['wacky', 'playful', 'crazy', 'wink'] },
  { emoji: '🤪', label: 'Zany', keywords: ['zany', 'goofy', 'wild', 'energetic'] },
  { emoji: '😝', label: 'Squinting Tongue', keywords: ['tease', 'playful', 'silly'] },
  { emoji: '🤑', label: 'Money Mouth', keywords: ['rich', 'payday', 'motivated', 'money'] },
  { emoji: '🤗', label: 'Hugging', keywords: ['hug', 'warm', 'supportive', 'grateful'] },
  { emoji: '🤭', label: 'Giggling', keywords: ['giggle', 'oops', 'shy', 'covered mouth'] },
  { emoji: '🫢', label: 'Gasping', keywords: ['gasp', 'shock', 'surprised'] },
  { emoji: '🫣', label: 'Peeking', keywords: ['peek', 'nervous', 'shy', 'curious'] },
  { emoji: '🤫', label: 'Shushing', keywords: ['quiet', 'secret', 'hush'] },
  { emoji: '🤔', label: 'Thinking', keywords: ['thinking', 'reflective', 'pondering', 'hmm'] },
  { emoji: '🫡', label: 'Saluting', keywords: ['salute', 'determined', 'respect', 'focused'] },
  { emoji: '🥳', label: 'Partying', keywords: ['party', 'celebrating', 'achievement', 'yay'] },
  { emoji: '😎', label: 'Cool', keywords: ['cool', 'confident', 'sunglasses', 'chill'] },
  { emoji: '🤓', label: 'Focused Nerd', keywords: ['studious', 'nerd', 'glasses', 'focused'] },
  { emoji: '🧐', label: 'Curious', keywords: ['curious', 'inspect', 'monocle', 'analyzing'] },

  // Neutral, Unsure & Foggy Faces
  { emoji: '🤐', label: 'Zipper Mouth', keywords: ['quiet', 'silent', 'zipped'] },
  { emoji: '🤨', label: 'Skeptical', keywords: ['skeptical', 'eyebrow', 'doubt', 'suspicious'] },
  { emoji: '😑', label: 'Expressionless', keywords: ['unimpressed', 'flat', 'blank', 'done'] },
  { emoji: '😶', label: 'Speechless', keywords: ['speechless', 'quiet', 'numb', 'blank'] },
  { emoji: '🫥', label: 'Dotted Line', keywords: ['invisible', 'fading', 'drained', 'introverted'] },
  { emoji: '😶‍🌫️', label: 'Head in Clouds', keywords: ['foggy', 'brain fog', 'dreamy', 'clouds'] },
  { emoji: '😏', label: 'Smirking', keywords: ['smirk', 'smug', 'confident', 'sly'] },
  { emoji: '😒', label: 'Unamused', keywords: ['unamused', 'bored', 'annoyed', 'meh'] },
  { emoji: '🙄', label: 'Eye Roll', keywords: ['eyeroll', 'exasperated', 'annoyed'] },
  { emoji: '😬', label: 'Grimacing', keywords: ['awkward', 'cringe', 'tense', 'nervous'] },
  { emoji: '😮‍💨', label: 'Exhaling', keywords: ['exhale', 'sigh', 'relief', 'tired'] },
  { emoji: '🤥', label: 'Embarrassed', keywords: ['pinocchio', 'lying', 'awkward'] },
  { emoji: '🫨', label: 'Shaking', keywords: ['shaking', 'overstimulated', 'jittery', 'shocked'] },
  { emoji: '🫤', label: 'Indifferent', keywords: ['unsure', 'meh', 'mixed', 'hesitant'] },

  // Unwell, Overheated, Freezing & Overwhelmed Faces
  { emoji: '😪', label: 'Sleepy', keywords: ['sleepy', 'drowsy', 'nap', 'tired'] },
  { emoji: '🤤', label: 'Drooling', keywords: ['hungry', 'craving', 'zoned out'] },
  { emoji: '😷', label: 'Masked', keywords: ['sick', 'mask', 'unwell', 'cautious'] },
  { emoji: '🤒', label: 'Feverish', keywords: ['fever', 'sick', 'ill', 'thermometer'] },
  { emoji: '🤕', label: 'Hurt', keywords: ['headache', 'injured', 'bandage', 'sore'] },
  { emoji: '🤢', label: 'Nauseated', keywords: ['nauseous', 'queasy', 'gross', 'sick'] },
  { emoji: '🤮', label: 'Exhausted Sick', keywords: ['sick', 'ill', 'overwhelmed'] },
  { emoji: '🤧', label: 'Sneezing', keywords: ['cold', 'allergies', 'sneeze', 'tissue'] },
  { emoji: '🥵', label: 'Overheated', keywords: ['hot', 'sweating', 'burned out', 'workout'] },
  { emoji: '🥶', label: 'Freezing', keywords: ['cold', 'chilly', 'frozen'] },
  { emoji: '🥴', label: 'Woozy', keywords: ['woozy', 'dizzy', 'foggy', 'off'] },
  { emoji: '😵', label: 'Dizzy', keywords: ['dizzy', 'knocked out', 'spent'] },
  { emoji: '😵‍💫', label: 'Spiral Eyes', keywords: ['overwhelmed', 'dizzy', 'hypnotized', 'chaos'] },
  { emoji: '🤯', label: 'Mind Blown', keywords: ['overwhelmed', 'mind blown', 'amazed', 'boom'] },
  { emoji: '🥱', label: 'Yawning', keywords: ['yawn', 'tired', 'bored', 'sleepy'] },

  // Worried, Sad, Anxious & Angry Faces
  { emoji: '😕', label: 'Confused', keywords: ['confused', 'puzzled', 'unsure'] },
  { emoji: '😟', label: 'Worried', keywords: ['worried', 'concerned', 'anxious'] },
  { emoji: '🙁', label: 'Slightly Frowning', keywords: ['disappointed', 'down', 'frown'] },
  { emoji: '☹️', label: 'Frowning', keywords: ['unhappy', 'sad', 'frown'] },
  { emoji: '😮', label: 'Surprised', keywords: ['surprised', 'wow', 'open mouth'] },
  { emoji: '😯', label: 'Hushed', keywords: ['quiet', 'stunned', 'surprised'] },
  { emoji: '😲', label: 'Astonished', keywords: ['astonished', 'shocked', 'amazed'] },
  { emoji: '😳', label: 'Flushed', keywords: ['flushed', 'embarrassed', 'blushing', 'shy'] },
  { emoji: '🥺', label: 'Pleading', keywords: ['pleading', 'vulnerable', 'soft', 'puppy eyes'] },
  { emoji: '🥹', label: 'Holding Back Tears', keywords: ['moved', 'grateful', 'teary', 'emotional'] },
  { emoji: '😦', label: 'Frowning Open', keywords: ['dismayed', 'concerned', 'upset'] },
  { emoji: '😧', label: 'Anguished', keywords: ['anguished', 'distressed', 'tense'] },
  { emoji: '😨', label: 'Fearful', keywords: ['scared', 'fearful', 'nervous'] },
  { emoji: '😰', label: 'Anxious with Sweat', keywords: ['anxious', 'nervous', 'sweat', 'panic'] },
  { emoji: '😥', label: 'Sad but Relieved', keywords: ['relieved', 'disappointed', 'sweat', 'sad'] },
  { emoji: '😢', label: 'Crying', keywords: ['cry', 'tear', 'sad', 'grief'] },
  { emoji: '😭', label: 'Loudly Crying', keywords: ['sobbing', 'heartbroken', 'tears', 'cry'] },
  { emoji: '😱', label: 'Terrified', keywords: ['scream', 'panic', 'shocked', 'overwhelmed'] },
  { emoji: '😖', label: 'Confounded', keywords: ['frustrated', 'tense', 'scrunched'] },
  { emoji: '😣', label: 'Persevering', keywords: ['struggling', 'pushing through', 'determined'] },
  { emoji: '😞', label: 'Disappointed', keywords: ['let down', 'disappointed', 'low'] },
  { emoji: '😓', label: 'Downcast with Sweat', keywords: ['drained', 'hard work', 'exhausted'] },
  { emoji: '😩', label: 'Weary', keywords: ['weary', 'burnt out', 'fed up'] },
  { emoji: '😫', label: 'Distractedly Tired', keywords: ['exhausted', 'distressed', 'overdone'] },
  { emoji: '😡', label: 'Enraged', keywords: ['mad', 'furious', 'angry', 'red'] },
  { emoji: '😠', label: 'Angry', keywords: ['angry', 'annoyed', 'irritated'] },
  { emoji: '🤬', label: 'Furious', keywords: ['furious', 'cursing', 'rant', 'angry'] },
  { emoji: '😈', label: 'Mischievous', keywords: ['mischievous', 'playful', 'bold', 'devil'] },
  { emoji: '👿', label: 'Angry Imp', keywords: ['grumpy', 'mad', 'imp'] },
  { emoji: '🤡', label: 'Clown', keywords: ['foolish', 'silly', 'self-deprecating'] },

  // Cat Faces
  { emoji: '😺', label: 'Grinning Cat', keywords: ['cat', 'happy', 'smile', 'animal'] },
  { emoji: '😸', label: 'Beaming Cat', keywords: ['cat', 'grin', 'cheerful', 'animal'] },
  { emoji: '😹', label: 'Joyful Cat', keywords: ['cat', 'laugh', 'tears of joy', 'animal'] },
  { emoji: '😻', label: 'Heart-Eyes Cat', keywords: ['cat', 'love', 'adore', 'animal'] },
  { emoji: '😼', label: 'Cat Smirk', keywords: ['cat', 'smirk', 'sassy', 'animal'] },
  { emoji: '😽', label: 'Kissing Cat', keywords: ['cat', 'sweet', 'kiss', 'animal'] },
  { emoji: '🙀', label: 'Weary Cat', keywords: ['cat', 'shocked', 'surprised', 'animal'] },
  { emoji: '😿', label: 'Crying Cat', keywords: ['cat', 'sad', 'tear', 'animal'] },
  { emoji: '😾', label: 'Pouting Cat', keywords: ['cat', 'grumpy', 'pout', 'animal'] },

  // Animal Faces
  { emoji: '🐶', label: 'Dog Face', keywords: ['dog', 'puppy', 'loyal', 'animal', 'pet'] },
  { emoji: '🐱', label: 'Cat Face', keywords: ['cat', 'kitty', 'cozy', 'animal', 'pet'] },
  { emoji: '🐭', label: 'Mouse Face', keywords: ['mouse', 'shy', 'quiet', 'animal'] },
  { emoji: '🐹', label: 'Hamster Face', keywords: ['hamster', 'cute', 'cozy', 'animal'] },
  { emoji: '🐰', label: 'Rabbit Face', keywords: ['rabbit', 'bunny', 'bouncy', 'animal'] },
  { emoji: '🦊', label: 'Fox Face', keywords: ['fox', 'clever', 'alert', 'animal'] },
  { emoji: '🐻', label: 'Bear Face', keywords: ['bear', 'grounded', 'hibernating', 'animal'] },
  { emoji: '🐼', label: 'Panda Face', keywords: ['panda', 'chill', 'sleepy', 'animal'] },
  { emoji: '🐻‍❄️', label: 'Polar Bear Face', keywords: ['polar bear', 'cool', 'calm', 'animal'] },
  { emoji: '🐨', label: 'Koala Face', keywords: ['koala', 'sleepy', 'relaxed', 'animal'] },
  { emoji: '🐯', label: 'Tiger Face', keywords: ['tiger', 'fierce', 'strong', 'animal'] },
  { emoji: '🦁', label: 'Lion Face', keywords: ['lion', 'brave', 'bold', 'proud', 'animal'] },
  { emoji: '🐮', label: 'Cow Face', keywords: ['cow', 'mellow', 'steady', 'animal'] },
  { emoji: '🐷', label: 'Pig Face', keywords: ['pig', 'playful', 'happy', 'animal'] },
  { emoji: '🐸', label: 'Frog Face', keywords: ['frog', 'vibing', 'chill', 'animal'] },
  { emoji: '🐵', label: 'Monkey Face', keywords: ['monkey', 'playful', 'curious', 'animal'] },
  { emoji: '🙈', label: 'See-No-Evil Monkey', keywords: ['monkey', 'shy', 'avoiding', 'animal'] },
  { emoji: '🙉', label: 'Hear-No-Evil Monkey', keywords: ['monkey', 'tuning out', 'animal'] },
  { emoji: '🙊', label: 'Speak-No-Evil Monkey', keywords: ['monkey', 'oops', 'quiet', 'animal'] },
  { emoji: '🐺', label: 'Wolf Face', keywords: ['wolf', 'focused', 'lone', 'animal'] },
  { emoji: '🦝', label: 'Raccoon Face', keywords: ['raccoon', 'late night', 'tired', 'animal'] },
  { emoji: '🦄', label: 'Unicorn Face', keywords: ['unicorn', 'magical', 'creative', 'animal'] },
  { emoji: '🐴', label: 'Horse Face', keywords: ['horse', 'steady', 'driven', 'animal'] },
  { emoji: '🐔', label: 'Chicken Face', keywords: ['chicken', 'early bird', 'animal'] },
  { emoji: '🐧', label: 'Penguin Face', keywords: ['penguin', 'waddling', 'chill', 'animal'] },

  // Skull Faces
  { emoji: '💀', label: 'Skull', keywords: ['skull', 'dead', 'exhausted', 'wiped out'] },
  { emoji: '☠️', label: 'Skull and Crossbones', keywords: ['skull', 'drained', 'wiped out', 'danger'] },
];

export const FACE_EMOJI_CATALOG: ReadonlyArray<MoodEmojiCatalogEntry> = [
  ...DEFAULT_MOOD_PRESETS,
  ...EXTENDED_FACE_EMOJIS,
];

/**
 * Strips optional U+FE0F variation selectors so callers sending e.g. ☠ or ☺
 * resolve cleanly to their canonical FACE_EMOJI_CATALOG entry.
 */
export function stripVariationSelectors(emoji: string): string {
  return emoji.replace(/\uFE0F/g, '');
}

const CATALOG_BY_NORMALIZED_EMOJI = new Map<string, MoodEmojiCatalogEntry>();
for (const entry of FACE_EMOJI_CATALOG) {
  CATALOG_BY_NORMALIZED_EMOJI.set(stripVariationSelectors(entry.emoji), entry);
}

/**
 * Looks up a mood emoji in FACE_EMOJI_CATALOG after U+FE0F normalization.
 * Returns null if the value is not a supported face-only emoji.
 */
export function resolveMoodEmoji(input: unknown): MoodEmojiCatalogEntry | null {
  if (typeof input !== 'string' || input.length === 0) {
    return null;
  }
  const normalizedKey = stripVariationSelectors(input);
  return CATALOG_BY_NORMALIZED_EMOJI.get(normalizedKey) ?? null;
}

/**
 * Validates and canonicalizes `moodEmoji`, rejecting non-face emojis, gestures,
 * objects, multi-emoji strings, and plain text with 422 INVALID_MOOD_EMOJI.
 */
export function validateMoodEmoji(input: unknown): MoodEmojiCatalogEntry {
  const entry = resolveMoodEmoji(input);
  if (!entry) {
    throw new AppError(
      422,
      'INVALID_MOOD_EMOJI',
      'Mood emoji must be a valid face emoji from the supported library.',
      [{ field: 'moodEmoji', message: 'Select a valid face mood emoji.' }]
    );
  }
  return entry;
}

/**
 * Returns the canonical human-readable moodLabel for a stored moodEmoji.
 */
export function getMoodEmojiLabel(moodEmoji: string): string {
  return resolveMoodEmoji(moodEmoji)?.label ?? 'Mood';
}

/**
 * Normalizes optional custom emotion name (`moodLabel`, 0–60 trimmed chars).
 * Returns null when omitted, null, blank, or identical to `defaultEmojiLabel`
 * so the entry falls back cleanly to the selected emoji's canonical name.
 */
export function normalizeMoodLabel(rawLabel: unknown, defaultEmojiLabel: string): string | null {
  if (rawLabel === undefined || rawLabel === null) {
    return null;
  }
  if (typeof rawLabel !== 'string') {
    throw new AppError(422, 'INVALID_MOOD_LABEL', 'Emotion name must be a string.', [
      { field: 'moodLabel', message: 'Emotion name must be a string.' },
    ]);
  }
  const trimmed = rawLabel.trim();
  if (trimmed.length > 60) {
    throw new AppError(422, 'INVALID_MOOD_LABEL', 'Emotion name cannot exceed 60 characters.', [
      { field: 'moodLabel', message: 'Emotion name cannot exceed 60 characters.' },
    ]);
  }
  if (trimmed.length === 0 || trimmed === defaultEmojiLabel) {
    return null;
  }
  return trimmed;
}

/**
 * Normalizes optional reflection `note` (0–300 chars trimmed).
 * Omitted, null, or whitespace-only values resolve cleanly to "".
 */
export function normalizeMoodNote(note: unknown): string {
  if (note === undefined || note === null) {
    return '';
  }
  if (typeof note !== 'string') {
    throw new AppError(422, 'INVALID_MOOD_NOTE', 'Reflection note must be a string.', [
      { field: 'note', message: 'Reflection note must be a string.' },
    ]);
  }
  const trimmed = note.trim();
  if (trimmed.length > 300) {
    throw new AppError(
      422,
      'INVALID_MOOD_NOTE',
      'Reflection note cannot exceed 300 characters.',
      [{ field: 'note', message: 'Reflection note cannot exceed 300 characters.' }]
    );
  }
  return trimmed;
}

/**
 * Resolves `anchorToday` from optional `?date=YYYY-MM-DD`, capped at UTC today + 1 day
 * to support eastern timezones (e.g. UTC+7), or defaulting to UTC today when omitted.
 */
export function resolveAnchorToday(dateQuery?: unknown): string {
  const utcTodayKey = new Date().toISOString().split('T')[0];

  if (dateQuery === undefined || dateQuery === '') {
    return utcTodayKey;
  }

  if (typeof dateQuery !== 'string' || !isValidIsoDateString(dateQuery)) {
    throw new AppError(422, 'INVALID_DATE_FORMAT', 'Date must be formatted as YYYY-MM-DD.');
  }

  const maxAllowedKey = toUtcDateKey(addUtcDays(toUtcMidnight(utcTodayKey), 1));
  return dateQuery > maxAllowedKey ? maxAllowedKey : dateQuery;
}

/**
 * Validates strict YYYY-MM-DD entryDate and rejects dates beyond `anchorToday`.
 */
export function validateMoodEntryDate(entryDateInput: unknown, anchorToday: string): string {
  if (typeof entryDateInput !== 'string' || !isValidIsoDateString(entryDateInput)) {
    throw new AppError(422, 'INVALID_DATE_FORMAT', 'Entry date must be formatted as YYYY-MM-DD.');
  }
  if (entryDateInput > anchorToday) {
    throw new AppError(
      422,
      'FUTURE_DATE_NOT_ALLOWED',
      'Cannot log or modify mood entries for future dates.'
    );
  }
  return entryDateInput;
}

/**
 * Parses strictly numeric integer query params for month (1..12) and year (1900..2100).
 */
export function parseMoodMonthYear(
  monthQuery: unknown,
  yearQuery: unknown,
  anchorToday: string
): { month: number; year: number } {
  const [anchorYearStr, anchorMonthStr] = anchorToday.split('-');
  let month = parseInt(anchorMonthStr, 10);
  let year = parseInt(anchorYearStr, 10);

  if (monthQuery !== undefined && monthQuery !== '') {
    if (typeof monthQuery !== 'string' || !/^\d+$/.test(monthQuery)) {
      throw new AppError(422, 'INVALID_MONTH', 'Month must be an integer between 1 and 12.');
    }
    const parsedMonth = parseInt(monthQuery, 10);
    if (parsedMonth < 1 || parsedMonth > 12) {
      throw new AppError(422, 'INVALID_MONTH', 'Month must be an integer between 1 and 12.');
    }
    month = parsedMonth;
  }

  if (yearQuery !== undefined && yearQuery !== '') {
    if (typeof yearQuery !== 'string' || !/^\d+$/.test(yearQuery)) {
      throw new AppError(422, 'INVALID_YEAR', 'Year must be an integer between 1900 and 2100.');
    }
    const parsedYear = parseInt(yearQuery, 10);
    if (parsedYear < 1900 || parsedYear > 2100) {
      throw new AppError(422, 'INVALID_YEAR', 'Year must be an integer between 1900 and 2100.');
    }
    year = parsedYear;
  }

  return { month, year };
}

/**
 * Computes qualitative monthly mood summary (no numeric average mood scores).
 * Ties for highest frequency break deterministically by most recent `entryDate`.
 */
export function computeMonthlyMoodSummary(
  entries: ReadonlyArray<{ entryDate: Date | string; moodEmoji: string; moodLabel?: string | null }>
): MonthlyMoodSummary {
  if (entries.length === 0) {
    return {
      totalDaysLogged: 0,
      mostFrequentMoodEmoji: null,
      mostFrequentMoodLabel: null,
    };
  }

  const statsByEmoji = new Map<
    string,
    { emoji: string; label: string; count: number; latestDate: string }
  >();

  for (const item of entries) {
    const canonicalEmoji = resolveMoodEmoji(item.moodEmoji)?.emoji ?? item.moodEmoji;
    const resolvedLabel = item.moodLabel?.trim() || getMoodEmojiLabel(canonicalEmoji);
    const dateKey =
      typeof item.entryDate === 'string' && isValidIsoDateString(item.entryDate)
        ? item.entryDate
        : toUtcDateKey(item.entryDate);

    const existing = statsByEmoji.get(canonicalEmoji);
    if (!existing) {
      statsByEmoji.set(canonicalEmoji, {
        emoji: canonicalEmoji,
        label: resolvedLabel,
        count: 1,
        latestDate: dateKey,
      });
    } else {
      existing.count += 1;
      if (dateKey >= existing.latestDate) {
        existing.latestDate = dateKey;
        existing.label = resolvedLabel;
      }
    }
  }

  let leading: { emoji: string; label: string; count: number; latestDate: string } | null = null;
  for (const candidate of statsByEmoji.values()) {
    if (
      !leading ||
      candidate.count > leading.count ||
      (candidate.count === leading.count && candidate.latestDate > leading.latestDate)
    ) {
      leading = candidate;
    }
  }

  return {
    totalDaysLogged: entries.length,
    mostFrequentMoodEmoji: leading?.emoji ?? null,
    mostFrequentMoodLabel: leading?.label ?? null,
  };
}
