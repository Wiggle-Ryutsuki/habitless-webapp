import React, { useState, useEffect, useRef } from 'react';

export interface HabitColorOption {
  name: string;
  hex: string;
}

export const DEFAULT_HABIT_COLORS: HabitColorOption[] = [
  { name: 'Blue Energy', hex: '#448aff' },
  { name: 'Ocean Deep', hex: '#1565c0' },
  { name: 'Verdigris', hex: '#009688' },
  { name: 'Yellow Green', hex: '#8bc34a' },
  { name: 'Amber Gold', hex: '#ffc107' },
  { name: 'Amber Glow', hex: '#ff9800' },
  { name: 'Cinnabar', hex: '#f44336' },
  { name: 'Cherry Rose', hex: '#ad1457' },
];

export const HABIT_COLOR_PALETTE: HabitColorOption[] = DEFAULT_HABIT_COLORS;
export const MAX_PALETTE_COLORS = 16;
const PALETTE_STORAGE_KEY = 'habitless_custom_palette';

export interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange, id }) => {
  const [palette, setPalette] = useState<HabitColorOption[]>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.slice(0, MAX_PALETTE_COLORS);
          }
        }
      }
    } catch {
      // fallback to default
    }
    return [...DEFAULT_HABIT_COLORS];
  });

  const colorInputRef = useRef<HTMLInputElement>(null);
  const editColorInputRef = useRef<HTMLInputElement>(null);

  const normalizedValue = value ? value.toLowerCase() : DEFAULT_HABIT_COLORS[0].hex.toLowerCase();

  // If initial or incoming value is not in current palette, but is valid, add it if capacity permits
  useEffect(() => {
    if (value && /^#[0-9a-fA-F]{6}$/.test(value)) {
      const exists = palette.some((c) => c.hex.toLowerCase() === normalizedValue);
      if (!exists && palette.length < MAX_PALETTE_COLORS) {
        const updated = [...palette, { name: `Custom ${value.toUpperCase()}`, hex: value.toLowerCase() }];
        setPalette(updated);
        try {
          localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
      }
    }
  }, [value, normalizedValue]);

  const savePalette = (newPalette: HabitColorOption[]) => {
    setPalette(newPalette);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(newPalette));
      }
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % palette.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + palette.length) % palette.length;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange(palette[index].hex);
      return;
    } else {
      return;
    }

    const nextColor = palette[nextIndex].hex;
    onChange(nextColor);
    const el = document.getElementById(`${id || 'color-picker'}-opt-${nextIndex}`);
    if (el) el.focus();
  };

  const handleAddColor = (newHex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/i.test(newHex)) return;
    if (palette.length >= MAX_PALETTE_COLORS) return;

    const normalizedNew = newHex.toLowerCase();
    const existingIndex = palette.findIndex((c) => c.hex.toLowerCase() === normalizedNew);
    if (existingIndex >= 0) {
      onChange(palette[existingIndex].hex);
      return;
    }

    const updated = [...palette, { name: `Custom ${newHex.toUpperCase()}`, hex: normalizedNew }];
    savePalette(updated);
    onChange(normalizedNew);
  };

  const handleEditColor = (index: number, newHex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/i.test(newHex)) return;
    const normalizedNew = newHex.toLowerCase();
    const updated = [...palette];
    updated[index] = { name: `Custom ${newHex.toUpperCase()}`, hex: normalizedNew };
    savePalette(updated);
    onChange(normalizedNew);
  };

  const handleResetPalette = () => {
    savePalette([...DEFAULT_HABIT_COLORS]);
    onChange(DEFAULT_HABIT_COLORS[0].hex);
  };

  return (
    <div style={{ padding: '0.25rem 0' }}>
      <div
        id={id}
        role="radiogroup"
        aria-label="Habit color selection"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
        }}
      >
        {palette.map((option, index) => {
          const isSelected = normalizedValue === option.hex.toLowerCase();
          return (
            <div key={`${option.hex}-${index}`} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <button
                id={`${id || 'color-picker'}-opt-${index}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={option.name}
                tabIndex={isSelected || (!value && index === 0) ? 0 : -1}
                onClick={() => onChange(option.hex)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                style={{
                  width: '44px',
                  height: '44px',
                  minWidth: '44px',
                  minHeight: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  borderRadius: '50%',
                }}
              >
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: option.hex,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontWeight: 700,
                    boxShadow: isSelected
                      ? `0 0 0 3px #ffffff, 0 0 0 5px var(--walnut)`
                      : '0 2px 4px rgba(0,0,0,0.15)',
                    transition: 'box-shadow 0.15s ease, transform 0.15s ease',
                    transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                  }}
                >
                  {isSelected ? '✓' : ''}
                </span>
              </button>
            </div>
          );
        })}

        {/* Add Color Button (only when palette < 16) */}
        {palette.length < MAX_PALETTE_COLORS && (
          <div style={{ display: 'inline-flex', alignItems: 'center', position: 'relative' }}>
            <label
              htmlFor={`${id || 'color-picker'}-add-input`}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: '2px dashed var(--walnut)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--walnut)',
                fontSize: '18px',
                fontWeight: 700,
                backgroundColor: 'transparent',
                transition: 'all 0.15s ease',
              }}
              title={`Add custom color (${palette.length}/${MAX_PALETTE_COLORS})`}
              aria-label="Add custom color"
            >
              +
              <input
                id={`${id || 'color-picker'}-add-input`}
                ref={colorInputRef}
                type="color"
                aria-label="Custom color picker input"
                style={{
                  position: 'absolute',
                  opacity: 0,
                  width: '1px',
                  height: '1px',
                  pointerEvents: 'none',
                }}
                onChange={(e) => handleAddColor(e.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      {/* Palette Toolbar / Controls (Edit Selected Color, Count, Reset) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '0.625rem',
          fontSize: '0.75rem',
          color: 'var(--color-text-muted)',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span data-testid="palette-counter">
            Palette: {palette.length}/{MAX_PALETTE_COLORS} colors
            {palette.length >= MAX_PALETTE_COLORS ? ' (Max reached)' : ''}
          </span>

          {/* Edit current color trigger */}
          <label
            htmlFor={`${id || 'color-picker'}-edit-input`}
            style={{
              cursor: 'pointer',
              color: 'var(--walnut)',
              textDecoration: 'underline',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            Edit Color
            <input
              id={`${id || 'color-picker'}-edit-input`}
              ref={editColorInputRef}
              type="color"
              value={normalizedValue}
              aria-label="Edit selected color"
              style={{
                position: 'absolute',
                opacity: 0,
                width: '1px',
                height: '1px',
                pointerEvents: 'none',
              }}
              onChange={(e) => {
                const targetHex = e.target.value;
                const idx = palette.findIndex((c) => c.hex.toLowerCase() === normalizedValue);
                if (idx >= 0) {
                  handleEditColor(idx, targetHex);
                } else if (palette.length < MAX_PALETTE_COLORS) {
                  handleAddColor(targetHex);
                }
              }}
            />
          </label>
        </div>

        {palette.length !== DEFAULT_HABIT_COLORS.length ||
        palette.some((c, i) => c.hex.toLowerCase() !== DEFAULT_HABIT_COLORS[i]?.hex.toLowerCase()) ? (
          <button
            type="button"
            onClick={handleResetPalette}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--light-coral)',
              fontSize: '0.75rem',
              cursor: 'pointer',
              padding: 0,
              textDecoration: 'underline',
            }}
          >
            Reset to default 8
          </button>
        ) : null}
      </div>
    </div>
  );
};
