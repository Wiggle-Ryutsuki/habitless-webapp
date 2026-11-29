export const DEFAULT_HABIT_COLORS = [
  '#448aff', // Blue Energy
  '#1565c0', // Ocean Deep
  '#009688', // Verdigris
  '#8bc34a', // Yellow Green
  '#ffc107', // Amber Gold
  '#ff9800', // Amber Glow
  '#f44336', // Cinnabar
  '#ad1457', // Cherry Rose
] as const;

export const ALLOWED_HABIT_COLORS = DEFAULT_HABIT_COLORS;

export type HabitColor = (typeof ALLOWED_HABIT_COLORS)[number];

const HEX_COLOR_REGEX_6 = /^#[0-9a-fA-F]{6}$/;
const HEX_COLOR_REGEX_8 = /^#[0-9a-fA-F]{8}$/;

export function isValidHabitColor(color: unknown): color is string {
  if (typeof color !== 'string') return false;
  const trimmed = color.trim();
  return HEX_COLOR_REGEX_6.test(trimmed) || HEX_COLOR_REGEX_8.test(trimmed);
}

export function normalizeHabitColor(color: string): string {
  const trimmed = color.trim().toLowerCase();
  if (trimmed.length === 9 && trimmed.endsWith('ff')) {
    return trimmed.slice(0, 7);
  }
  return trimmed;
}

