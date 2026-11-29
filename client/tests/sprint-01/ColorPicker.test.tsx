import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ColorPicker, HABIT_COLOR_PALETTE } from '../../src/components/ColorPicker.js';

describe('Color Swatch Picker Component (UI-02)', () => {
  it('renders exactly 8 circular color swatch buttons', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#ff9800" onChange={handleChange} />);

    const radioGroup = screen.getByRole('radiogroup', { name: /habit color selection/i });
    expect(radioGroup).toBeInTheDocument();

    const swatches = screen.getAllByRole('radio');
    expect(swatches.length).toBe(8);

    // Verify all 8 palette names are present
    for (const option of HABIT_COLOR_PALETTE) {
      expect(screen.getByRole('radio', { name: option.name })).toBeInTheDocument();
    }
  });

  it('highlights the selected color and sets aria-checked="true"', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#009688" onChange={handleChange} />);

    const selectedSwatch = screen.getByRole('radio', { name: 'Verdigris' });
    expect(selectedSwatch).toHaveAttribute('aria-checked', 'true');
    expect(selectedSwatch).toHaveTextContent('✓');

    const unselectedSwatch = screen.getByRole('radio', { name: 'Blue Energy' });
    expect(unselectedSwatch).toHaveAttribute('aria-checked', 'false');
    expect(unselectedSwatch).not.toHaveTextContent('✓');
  });

  it('invokes onChange with hex code when a swatch button is clicked', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#ff9800" onChange={handleChange} />);

    const blueEnergySwatch = screen.getByRole('radio', { name: 'Blue Energy' });
    fireEvent.click(blueEnergySwatch);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('#448aff');
  });

  it('supports keyboard navigation via ArrowRight and ArrowLeft', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#448aff" onChange={handleChange} id="test-picker" />);

    const firstSwatch = screen.getByRole('radio', { name: 'Blue Energy' });
    firstSwatch.focus();

    // ArrowRight should select next color (Ocean Deep #1565c0)
    fireEvent.keyDown(firstSwatch, { key: 'ArrowRight' });
    expect(handleChange).toHaveBeenCalledWith('#1565c0');

    // ArrowLeft should cycle to previous color (Cherry Rose #ad1457)
    fireEvent.keyDown(firstSwatch, { key: 'ArrowLeft' });
    expect(handleChange).toHaveBeenCalledWith('#ad1457');
  });

  it('Lab 7 (FR-05-REV): displays palette capacity counter and allows adding custom color', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#448aff" onChange={handleChange} id="custom-picker" />);

    expect(screen.getByTestId('palette-counter')).toHaveTextContent(/8\/16 colors/i);

    // Click Add Custom Color button to open confirm panel
    const addBtn = screen.getByRole('button', { name: /add custom color/i });
    fireEvent.click(addBtn);

    const addInput = screen.getByLabelText(/custom color picker input/i);
    expect(addInput).toBeInTheDocument();

    // Select color (#9c27b0) and confirm
    fireEvent.change(addInput, { target: { value: '#9c27b0' } });
    const confirmBtn = screen.getByRole('button', { name: /add to palette/i });
    fireEvent.click(confirmBtn);

    expect(handleChange).toHaveBeenCalledWith('#9c27b0');
    expect(screen.getByTestId('palette-counter')).toHaveTextContent(/9\/16 colors/i);
  });

  it('Lab 7 (FR-05-REV): disables add color input when maximum 16 colors is reached', () => {
    // Fill localStorage with 16 colors
    const sixteenColors = Array.from({ length: 16 }, (_, i) => ({
      name: `Color ${i + 1}`,
      hex: `#${i.toString(16).padStart(2, '0')}0000`,
    }));
    localStorage.setItem('habitless_custom_palette', JSON.stringify(sixteenColors));

    const handleChange = vi.fn();
    render(<ColorPicker value="#000000" onChange={handleChange} id="max-picker" />);

    expect(screen.getByTestId('palette-counter')).toHaveTextContent(/16\/16 colors \(Max reached\)/i);
    expect(screen.queryByRole('button', { name: /add custom color/i })).not.toBeInTheDocument();

    localStorage.removeItem('habitless_custom_palette');
  });

  it('Lab 7 (FR-05-REV): supports editing selected color swatch via edit color input', () => {
    const handleChange = vi.fn();
    render(<ColorPicker value="#448aff" onChange={handleChange} id="edit-picker" />);

    // Click Edit Color button to open edit panel
    const editBtn = screen.getByRole('button', { name: /edit color/i });
    fireEvent.click(editBtn);

    const editInput = screen.getByLabelText(/edit selected color input/i);
    expect(editInput).toBeInTheDocument();

    // Edit selected color from #448aff to #e91e63 and confirm
    fireEvent.change(editInput, { target: { value: '#e91e63' } });
    const saveBtn = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveBtn);

    expect(handleChange).toHaveBeenCalledWith('#e91e63');
  });
});

