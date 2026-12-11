import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MOOD_PRESETS,
  FACE_EMOJI_CATALOG,
  filterExtendedFaceEmojis,
  getMoodEmojiLabel,
  stripVariationSelectors,
} from '../constants/moodEmojis.js';
import { deleteMoodEntry, MoodApiError, upsertMoodEntry } from '../services/mood.service.js';
import type { MoodEntry } from '../types/mood.js';

export interface MoodEntryModalProps {
  isOpen: boolean;
  entryDate: string | null;
  existingEntry: MoodEntry | null;
  anchorDate: string;
  onClose: () => void;
  onSaved: (entry: MoodEntry) => void;
  onDeleted: (entryDate: string) => void;
}

function formatReadableDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

/**
 * Accessible create / view-card / edit / delete modal for daily face-emoji mood entries.
 * Logged dates open in a read-only View Card with Edit, Delete Entry, and Exit buttons.
 */
export const MoodEntryModal: React.FC<MoodEntryModalProps> = ({
  isOpen,
  entryDate,
  existingEntry,
  anchorDate,
  onClose,
  onSaved,
  onDeleted,
}) => {
  const [mode, setMode] = useState<'create' | 'view' | 'edit'>('create');
  const [selectedEmoji, setSelectedEmoji] = useState<string>('');
  const [customLabel, setCustomLabel] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [showMoreFaces, setShowMoreFaces] = useState<boolean>(false);
  const [faceSearch, setFaceSearch] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const initialEmoji = existingEntry?.moodEmoji ?? '';
    const isExtendedSelection =
      Boolean(initialEmoji) &&
      !DEFAULT_MOOD_PRESETS.some(
        (preset) =>
          stripVariationSelectors(preset.emoji) === stripVariationSelectors(initialEmoji)
      );

    const initialCustomLabel =
      existingEntry &&
      existingEntry.moodLabel.trim() !== getMoodEmojiLabel(existingEntry.moodEmoji)
        ? existingEntry.moodLabel
        : '';

    setMode(existingEntry ? 'view' : 'create');
    setSelectedEmoji(initialEmoji);
    setCustomLabel(initialCustomLabel);
    setNote(existingEntry?.note ?? '');
    setShowMoreFaces(isExtendedSelection);
    setFaceSearch('');
    setErrorMessage(null);
    setIsSubmitting(false);
    setConfirmingDelete(false);
  }, [isOpen, entryDate, existingEntry]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !entryDate) {
    return null;
  }

  const normalizedSelected = selectedEmoji ? stripVariationSelectors(selectedEmoji) : '';
  const selectedOption = FACE_EMOJI_CATALOG.find(
    (item) => stripVariationSelectors(item.emoji) === normalizedSelected
  );
  const selectedLabel = selectedEmoji
    ? selectedOption?.label ?? getMoodEmojiLabel(selectedEmoji)
    : '';

  const filteredExtraFaces = filterExtendedFaceEmojis(faceSearch);

  const handleCancelEdit = () => {
    if (mode === 'edit' && existingEntry) {
      const resetEmoji = existingEntry.moodEmoji;
      const isExtended = !DEFAULT_MOOD_PRESETS.some(
        (preset) =>
          stripVariationSelectors(preset.emoji) === stripVariationSelectors(resetEmoji)
      );
      setSelectedEmoji(resetEmoji);
      setCustomLabel(
        existingEntry.moodLabel.trim() !== getMoodEmojiLabel(resetEmoji)
          ? existingEntry.moodLabel
          : ''
      );
      setNote(existingEntry.note);
      setShowMoreFaces(isExtended);
      setFaceSearch('');
      setErrorMessage(null);
      setConfirmingDelete(false);
      setMode('view');
      return;
    }
    onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedEmoji) {
      setErrorMessage('Please select a mood emoji.');
      return;
    }

    const trimmedLabel = customLabel.trim();
    if (trimmedLabel.length > 60) {
      setErrorMessage('Emotion name cannot exceed 60 characters.');
      return;
    }

    const trimmedNote = note.trim();
    if (trimmedNote.length > 300) {
      setErrorMessage('Reflection note cannot exceed 300 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await upsertMoodEntry(
        entryDate,
        {
          moodEmoji: selectedOption?.emoji ?? selectedEmoji,
          moodLabel: trimmedLabel || null,
          note: trimmedNote,
        },
        anchorDate
      );
      onSaved(saved);
    } catch (err) {
      if (err instanceof MoodApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to save mood entry. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await deleteMoodEntry(entryDate);
      onDeleted(entryDate);
    } catch (err) {
      if (err instanceof MoodApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to delete mood entry. Please try again.');
      }
      setConfirmingDelete(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteConfirmationBlock = confirmingDelete && (
    <div
      style={{
        backgroundColor: '#fdf2f2',
        border: '1px solid var(--light-coral)',
        borderRadius: '10px',
        padding: '0.75rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}
    >
      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-error)' }}>
        Delete this mood entry?
      </span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={handleConfirmDelete}
          disabled={isSubmitting}
          style={{
            minHeight: '44px',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'var(--color-error)',
            color: '#fff',
            fontWeight: 700,
          }}
        >
          Confirm Delete
        </button>
        <button
          type="button"
          onClick={() => setConfirmingDelete(false)}
          disabled={isSubmitting}
          style={{
            minHeight: '44px',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            border: '1px solid var(--walnut)',
            backgroundColor: 'transparent',
            color: 'var(--walnut)',
            fontWeight: 600,
          }}
        >
          Keep Entry
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(45, 28, 11, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1000,
      }}
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mood-modal-title"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '2px solid var(--papaya-whip)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.25rem',
          boxShadow: '0 16px 40px rgba(45, 28, 11, 0.22)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <h2
            id="mood-modal-title"
            style={{
              fontSize: '1.2rem',
              fontWeight: 700,
              color: 'var(--walnut)',
            }}
          >
            Mood for {formatReadableDate(entryDate)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            style={{
              minWidth: '44px',
              minHeight: '44px',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: 'var(--walnut)',
              fontSize: '1.25rem',
              fontWeight: 700,
            }}
          >
            ×
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--color-error-bg)',
              color: 'var(--color-error)',
              border: '1px solid rgba(179, 38, 30, 0.35)',
              borderRadius: '8px',
              padding: '0.75rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              marginBottom: '1rem',
            }}
          >
            {errorMessage}
          </div>
        )}

        {/* Read-Only View Card Mode */}
        {mode === 'view' && existingEntry ? (
          <div
            data-testid="mood-entry-view-card"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div
              style={{
                backgroundColor: '#fafbec',
                border: '1px solid var(--golden-sand)',
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.9rem',
              }}
            >
              <span style={{ fontSize: '2.6rem', lineHeight: 1 }} aria-hidden="true">
                {existingEntry.moodEmoji}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--color-text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  Logged Mood
                </span>
                <span
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    color: 'var(--walnut)',
                  }}
                >
                  {existingEntry.moodLabel}
                </span>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#fffcf7',
                border: '1px solid var(--papaya-whip)',
                borderRadius: '12px',
                padding: '0.95rem 1rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  color: 'var(--walnut)',
                  marginBottom: '0.35rem',
                }}
              >
                Daily Reflection
              </div>
              <p
                data-testid="mood-view-note"
                style={{
                  fontSize: '0.9375rem',
                  color: existingEntry.note.trim()
                    ? 'var(--color-text-main)'
                    : 'var(--color-text-muted)',
                  fontStyle: existingEntry.note.trim() ? 'normal' : 'italic',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {existingEntry.note.trim()
                  ? existingEntry.note
                  : 'No reflection note recorded.'}
              </p>
            </div>

            {deleteConfirmationBlock}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.65rem',
                marginTop: '0.25rem',
              }}
            >
              <div>
                {!confirmingDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={isSubmitting}
                    style={{
                      minHeight: '44px',
                      padding: '0.55rem 0.95rem',
                      borderRadius: '8px',
                      border: '1px solid var(--light-coral)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-error)',
                      fontWeight: 600,
                    }}
                  >
                    Delete Entry
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginLeft: 'auto' }}>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(false);
                    setErrorMessage(null);
                    setMode('edit');
                  }}
                  disabled={isSubmitting}
                  style={{
                    minHeight: '44px',
                    padding: '0.55rem 1.15rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--walnut)',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Create / Edit Form Mode */
          <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Selected Mood Preview Badge */}
            {selectedEmoji && (
              <div
                data-testid="selected-mood-preview"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  alignSelf: 'flex-start',
                  backgroundColor: 'var(--papaya-whip)',
                  color: 'var(--walnut)',
                  borderRadius: '999px',
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                }}
              >
                <span>Selected:</span>
                <span style={{ fontSize: '1.15rem' }}>{selectedEmoji}</span>
                <span>{customLabel.trim() || selectedLabel}</span>
              </div>
            )}

            {/* Optional Custom Emotion Name */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.35rem',
                }}
              >
                <label
                  htmlFor="mood-label-input"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--color-text-main)',
                  }}
                >
                  Emotion Name (Optional)
                </label>
                <span
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--color-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  {customLabel.length} / 60
                </span>
              </div>
              <input
                id="mood-label-input"
                type="text"
                maxLength={60}
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder={selectedEmoji ? selectedLabel : 'Defaults to selected emoji name'}
                style={{
                  width: '100%',
                  minHeight: '44px',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid var(--papaya-whip)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text-main)',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {/* Emoji Picker Radiogroup */}
            <div role="radiogroup" aria-label="Select mood emoji">
              <div
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--color-text-main)',
                  marginBottom: '0.5rem',
                }}
              >
                How are you feeling?
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                  gap: '0.5rem',
                }}
              >
                {DEFAULT_MOOD_PRESETS.map((preset) => {
                  const isSelected = normalizedSelected === stripVariationSelectors(preset.emoji);
                  return (
                    <button
                      key={preset.emoji}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${preset.emoji} ${preset.label}`}
                      onClick={() => {
                        setSelectedEmoji(preset.emoji);
                        setErrorMessage(null);
                      }}
                      style={{
                        minHeight: '44px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        padding: '0.45rem 0.6rem',
                        borderRadius: '10px',
                        border: isSelected
                          ? '2px solid var(--walnut)'
                          : '1px solid var(--papaya-whip)',
                        backgroundColor: isSelected ? 'var(--papaya-whip)' : 'var(--color-surface)',
                        color: 'var(--color-text-main)',
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '0.875rem',
                      }}
                    >
                      <span style={{ fontSize: '1.2rem' }}>{preset.emoji}</span>
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Expandable Full Face-Only Emoji Library */}
              <div style={{ marginTop: '0.75rem' }}>
                <button
                  type="button"
                  aria-expanded={showMoreFaces}
                  onClick={() => setShowMoreFaces((prev) => !prev)}
                  style={{
                    minHeight: '44px',
                    width: '100%',
                    backgroundColor: 'transparent',
                    border: '1px dashed var(--walnut)',
                    borderRadius: '8px',
                    color: 'var(--walnut)',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    padding: '0.5rem 0.75rem',
                  }}
                >
                  {showMoreFaces ? 'Hide Extra Faces' : 'More Face Emojis'}
                </button>

                {showMoreFaces && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      border: '1px solid var(--papaya-whip)',
                      borderRadius: '10px',
                      padding: '0.65rem',
                      backgroundColor: '#fffcf7',
                    }}
                  >
                    <input
                      type="search"
                      value={faceSearch}
                      onChange={(e) => setFaceSearch(e.target.value)}
                      aria-label="Search face emojis"
                      placeholder="Search face emojis (e.g. anxious, fox, skull)..."
                      style={{
                        width: '100%',
                        minHeight: '44px',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid var(--papaya-whip)',
                        marginBottom: '0.65rem',
                        fontSize: '0.875rem',
                        color: 'var(--color-text-main)',
                        backgroundColor: 'var(--color-surface)',
                      }}
                    />

                    {filteredExtraFaces.length === 0 ? (
                      <p
                        style={{
                          fontSize: '0.85rem',
                          color: 'var(--color-text-muted)',
                          textAlign: 'center',
                          padding: '0.75rem 0',
                        }}
                      >
                        No matching face emojis found.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
                          gap: '0.35rem',
                          maxHeight: '210px',
                          overflowY: 'auto',
                          padding: '0.15rem',
                        }}
                      >
                        {filteredExtraFaces.map((item) => {
                          const isSelected = normalizedSelected === stripVariationSelectors(item.emoji);
                          return (
                            <button
                              key={item.emoji}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`${item.emoji} ${item.label}`}
                              title={item.label}
                              onClick={() => {
                                setSelectedEmoji(item.emoji);
                                setErrorMessage(null);
                              }}
                              style={{
                                minWidth: '44px',
                                minHeight: '44px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.35rem',
                                borderRadius: '8px',
                                border: isSelected
                                  ? '2px solid var(--walnut)'
                                  : '1px solid transparent',
                                backgroundColor: isSelected
                                  ? 'var(--papaya-whip)'
                                  : 'var(--color-surface)',
                              }}
                            >
                              {item.emoji}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Daily Reflection Note */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.35rem',
                }}
              >
                <label
                  htmlFor="mood-note-input"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--color-text-main)',
                  }}
                >
                  Daily Reflection (Optional)
                </label>
                <span
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--color-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  {note.length} / 300
                </span>
              </div>
              <textarea
                id="mood-note-input"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="How did today feel? (optional)"
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid var(--papaya-whip)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text-main)',
                  resize: 'vertical',
                  fontSize: '0.9375rem',
                }}
              />
            </div>

            {deleteConfirmationBlock}

            {/* Form Actions */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.65rem',
                marginTop: '0.25rem',
              }}
            >
              <div>
                {existingEntry && !confirmingDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={isSubmitting}
                    style={{
                      minHeight: '44px',
                      padding: '0.55rem 0.95rem',
                      borderRadius: '8px',
                      border: '1px solid var(--light-coral)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-error)',
                      fontWeight: 600,
                    }}
                  >
                    Delete Entry
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginLeft: 'auto' }}>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSubmitting}
                  style={{
                    minHeight: '44px',
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--walnut)',
                    backgroundColor: 'transparent',
                    color: 'var(--walnut)',
                    fontWeight: 600,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    minHeight: '44px',
                    padding: '0.55rem 1.15rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--walnut)',
                    color: '#fff',
                    fontWeight: 700,
                    opacity: isSubmitting ? 0.7 : 1,
                  }}
                >
                  {isSubmitting ? 'Saving...' : existingEntry ? 'Save Changes' : 'Save Entry'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
