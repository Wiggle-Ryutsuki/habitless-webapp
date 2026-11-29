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

  const [activePanel, setActivePanel] = useState<'ADD' | 'EDIT' | null>(null);
  const [draftHex, setDraftHex] = useState<string>('#9c27b0');
  const [hexInputError, setHexInputError] = useState<string | null>(null);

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

  const openAddPanel = () => {
    setDraftHex('#9c27b0');
    setHexInputError(null);
    setActivePanel('ADD');
  };

  const openEditPanel = () => {
    setDraftHex(normalizedValue);
    setHexInputError(null);
    setActivePanel('EDIT');
  };

  const closePanel = () => {
    setActivePanel(null);
    setHexInputError(null);
  };

  const handleDraftHexChange = (inputVal: string) => {
    let val = inputVal.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setDraftHex(val);
    if (/^#[0-9a-fA-F]{6}$/i.test(val)) {
      setHexInputError(null);
    } else {
      setHexInputError('Must be valid 6-char hex code (e.g. #9C27B0)');
    }
  };

  const handleConfirmAdd = () => {
    if (!/^#[0-9a-fA-F]{6}$/i.test(draftHex)) {
      setHexInputError('Please enter a valid 6-character hex code (e.g. #9C27B0)');
      return;
    }
    if (palette.length >= MAX_PALETTE_COLORS) {
      setHexInputError(`Palette maximum capacity (${MAX_PALETTE_COLORS}) reached.`);
      return;
    }

    const normalizedNew = draftHex.toLowerCase();
    const existingIndex = palette.findIndex((c) => c.hex.toLowerCase() === normalizedNew);
    if (existingIndex >= 0) {
      onChange(palette[existingIndex].hex);
      closePanel();
      return;
    }

    const updated = [...palette, { name: `Custom ${draftHex.toUpperCase()}`, hex: normalizedNew }];
    savePalette(updated);
    onChange(normalizedNew);
    closePanel();
  };

  const handleConfirmEdit = () => {
    if (!/^#[0-9a-fA-F]{6}$/i.test(draftHex)) {
      setHexInputError('Please enter a valid 6-character hex code (e.g. #9C27B0)');
      return;
    }

    const normalizedNew = draftHex.toLowerCase();
    const idx = palette.findIndex((c) => c.hex.toLowerCase() === normalizedValue);
    if (idx >= 0) {
      const updated = [...palette];
      updated[idx] = { name: `Custom ${draftHex.toUpperCase()}`, hex: normalizedNew };
      savePalette(updated);
      onChange(normalizedNew);
    }
    closePanel();
  };

  const handleRemoveColor = () => {
    if (palette.length <= 1) return;
    const filtered = palette.filter((c) => c.hex.toLowerCase() !== normalizedValue);
    savePalette(filtered);
    onChange(filtered[0]?.hex || DEFAULT_HABIT_COLORS[0].hex);
    closePanel();
  };

  const handleResetPalette = () => {
    savePalette([...DEFAULT_HABIT_COLORS]);
    onChange(DEFAULT_HABIT_COLORS[0].hex);
    closePanel();
  };

  const isCurrentDefault = DEFAULT_HABIT_COLORS.some((c) => c.hex.toLowerCase() === normalizedValue);

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Palette Swatches Row */}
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

        {/* Add Color Trigger Button (only when palette < 16) */}
        {palette.length < MAX_PALETTE_COLORS && (
          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
            <button
              id={`${id || 'color-picker'}-add-btn`}
              type="button"
              onClick={openAddPanel}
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
                backgroundColor: activePanel === 'ADD' ? 'var(--papaya-whip)' : 'transparent',
                transition: 'all 0.15s ease',
              }}
              title={`Add custom color (${palette.length}/${MAX_PALETTE_COLORS})`}
              aria-label="Add custom color"
            >
              +
            </button>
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
          <button
            type="button"
            onClick={openEditPanel}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--walnut)',
              textDecoration: 'underline',
              fontWeight: 600,
              padding: 0,
              fontSize: '0.75rem',
            }}
          >
            Edit Color
          </button>

          {/* Remove custom color trigger if not default or if > 1 */}
          {(!isCurrentDefault || palette.length > DEFAULT_HABIT_COLORS.length) && palette.length > 1 && (
            <button
              type="button"
              onClick={handleRemoveColor}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--light-coral)',
                textDecoration: 'underline',
                fontWeight: 600,
                padding: 0,
                fontSize: '0.75rem',
              }}
              title="Remove selected color from palette"
            >
              Remove Color
            </button>
          )}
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

      {/* Confirmation & Preview Popover Panel (Prevents Drag Spamming on Windows) */}
      {activePanel && (
        <div
          role="dialog"
          aria-label={activePanel === 'ADD' ? 'Add Custom Color Dialog' : 'Edit Color Dialog'}
          style={{
            marginTop: '0.75rem',
            padding: '12px 16px',
            backgroundColor: '#ffffff',
            border: '1px solid var(--papaya-whip)',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(114, 67, 25, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.8125rem', color: 'var(--walnut)' }}>
              {activePanel === 'ADD' ? 'Add Custom Color' : 'Edit Selected Color'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              Dragging preview does not save until confirmed
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Live Preview Circle */}
            <span
              data-testid="color-preview-circle"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: /^#[0-9a-fA-F]{6}$/i.test(draftHex) ? draftHex : '#cccccc',
                boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                border: '2px solid #ffffff',
                flexShrink: 0,
              }}
              title="Live color preview"
            />

            {/* Native Visual Color Picker (Updates draft preview only, never spams palette) */}
            <label
              htmlFor={`${id || 'color-picker'}-visual-input`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                backgroundColor: 'var(--papaya-whip)',
                color: 'var(--walnut)',
                padding: '6px 10px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              🎨 Pick Wheel
              <input
                id={`${id || 'color-picker'}-visual-input`}
                type="color"
                aria-label={activePanel === 'ADD' ? 'Custom color picker input' : 'Edit selected color input'}
                value={/^#[0-9a-fA-F]{6}$/i.test(draftHex) ? draftHex : '#9c27b0'}
                onChange={(e) => handleDraftHexChange(e.target.value)}
                style={{
                  position: 'absolute',
                  opacity: 0,
                  width: '1px',
                  height: '1px',
                  pointerEvents: 'none',
                }}
              />
            </label>

            {/* Manual Hex Input */}
            <input
              type="text"
              aria-label="Hex color code input"
              value={draftHex}
              placeholder="#RRGGBB"
              maxLength={7}
              onChange={(e) => handleDraftHexChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (activePanel === 'ADD') handleConfirmAdd();
                  else handleConfirmEdit();
                }
              }}
              style={{
                width: '90px',
                padding: '5px 8px',
                borderRadius: '6px',
                border: hexInputError ? '1px solid var(--light-coral)' : '1px solid #ccc',
                fontSize: '0.8125rem',
                fontFamily: 'monospace',
                textTransform: 'uppercase',
              }}
            />

            {/* Confirmation Buttons */}
            <button
              type="button"
              onClick={activePanel === 'ADD' ? handleConfirmAdd : handleConfirmEdit}
              style={{
                backgroundColor: 'var(--walnut)',
                color: '#ffffff',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {activePanel === 'ADD' ? 'Add to Palette' : 'Save Changes'}
            </button>

            <button
              type="button"
              onClick={closePanel}
              style={{
                backgroundColor: 'transparent',
                color: 'var(--color-text-muted)',
                border: '1px solid #ccc',
                padding: '5px 10px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>

          {hexInputError && (
            <div style={{ fontSize: '0.75rem', color: 'var(--light-coral)', fontWeight: 500 }}>
              {hexInputError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
