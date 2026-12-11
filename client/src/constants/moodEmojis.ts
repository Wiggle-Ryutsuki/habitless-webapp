import type { MoodEmojiOption } from '../types/mood.js';

/**
 * Curated 7 default quick-select mood presets (matching server/src/utils/mood.ts).
 */
export const DEFAULT_MOOD_PRESETS: ReadonlyArray<MoodEmojiOption> = [
  { emoji: '😊', label: 'Happy', keywords: ['happy', 'smile', 'joy', 'glad', 'good'], isDefault: true },
  { emoji: '😌', label: 'Calm', keywords: ['calm', 'peaceful', 'relaxed', 'serene', 'relieved'], isDefault: true },
  { emoji: '🤩', label: 'Excited', keywords: ['excited', 'star', 'amazed', 'hyped', 'thrilled'], isDefault: true },
  { emoji: '😐', label: 'Neutral', keywords: ['neutral', 'meh', 'okay', 'fine', 'blank'], isDefault: true },
  { emoji: '😴', label: 'Tired', keywords: ['tired', 'sleepy', 'exhausted', 'fatigue', 'sleep'], isDefault: true },
  { emoji: '😔', label: 'Sad', keywords: ['sad', 'down', 'pensive', 'blue', 'unhappy'], isDefault: true },
  { emoji: '😤', label: 'Stressed', keywords: ['stressed', 'frustrated', 'steam', 'angry', 'tense'], isDefault: true },
];

/**
 * Extended face-only emoji library covering human/smiley faces, animal faces, and skull faces.
 * Strictly mirrors server/src/utils/mood.ts (no hand gestures, body gestures, food, or objects).
 */
export const EXTENDED_FACE_EMOJIS: ReadonlyArray<MoodEmojiOption> = [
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

export const FACE_EMOJI_CATALOG: ReadonlyArray<MoodEmojiOption> = [
  ...DEFAULT_MOOD_PRESETS,
  ...EXTENDED_FACE_EMOJIS,
];

export function stripVariationSelectors(emoji: string): string {
  return emoji.replace(/\uFE0F/g, '');
}

const CATALOG_BY_NORMALIZED_EMOJI = new Map<string, MoodEmojiOption>();
for (const entry of FACE_EMOJI_CATALOG) {
  CATALOG_BY_NORMALIZED_EMOJI.set(stripVariationSelectors(entry.emoji), entry);
}

export function getMoodEmojiLabel(moodEmoji: string): string {
  return CATALOG_BY_NORMALIZED_EMOJI.get(stripVariationSelectors(moodEmoji))?.label ?? 'Mood';
}

export function filterExtendedFaceEmojis(query: string): ReadonlyArray<MoodEmojiOption> {
  const q = query.trim().toLowerCase();
  if (!q) {
    return EXTENDED_FACE_EMOJIS;
  }
  return EXTENDED_FACE_EMOJIS.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.emoji.includes(q) ||
      item.keywords.some((kw) => kw.toLowerCase().includes(q))
  );
}

export function computeMonthlySummaryFromEntries(
  entries: ReadonlyArray<{ entryDate: string; moodEmoji: string; moodLabel?: string }>
): {
  totalDaysLogged: number;
  mostFrequentMoodEmoji: string | null;
  mostFrequentMoodLabel: string | null;
} {
  if (entries.length === 0) {
    return {
      totalDaysLogged: 0,
      mostFrequentMoodEmoji: null,
      mostFrequentMoodLabel: null,
    };
  }

  const counts = new Map<string, { emoji: string; label: string; count: number; latestDate: string }>();
  for (const item of entries) {
    const resolved = CATALOG_BY_NORMALIZED_EMOJI.get(stripVariationSelectors(item.moodEmoji));
    const emoji = resolved?.emoji ?? item.moodEmoji;
    const label = item.moodLabel?.trim() || resolved?.label || 'Mood';
    const existing = counts.get(emoji);
    if (!existing) {
      counts.set(emoji, { emoji, label, count: 1, latestDate: item.entryDate });
    } else {
      existing.count += 1;
      if (item.entryDate >= existing.latestDate) {
        existing.latestDate = item.entryDate;
        existing.label = label;
      }
    }
  }

  let best: { emoji: string; label: string; count: number; latestDate: string } | null = null;
  for (const candidate of counts.values()) {
    if (
      !best ||
      candidate.count > best.count ||
      (candidate.count === best.count && candidate.latestDate > best.latestDate)
    ) {
      best = candidate;
    }
  }

  return {
    totalDaysLogged: entries.length,
    mostFrequentMoodEmoji: best?.emoji ?? null,
    mostFrequentMoodLabel: best?.label ?? null,
  };
}
