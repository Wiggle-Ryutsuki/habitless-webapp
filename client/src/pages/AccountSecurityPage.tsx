import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { AuthApiError, changePassword } from '../services/auth.service.js';
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type PasswordStrengthTier,
} from '../utils/passwordStrength.js';

const TIER_COLORS: Record<PasswordStrengthTier, string> = {
  Weak: '#b3261e',
  Fair: '#d97706',
  Good: '#009688',
  Strong: '#2e7d32',
};

const EyeIcon: React.FC<{ visible: boolean }> = ({ visible }) =>
  visible ? (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

/**
 * Dedicated Account & Security page (/account/security) for both Participant and
 * Program Manager roles. Updates password with live 4-tier strength evaluation
 * and enforces re-login by clearing session state and redirecting to /login.
 */
export const AccountSecurityPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);
  const hasNewPassword = newPassword.length > 0;
  const hasConfirmPassword = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmPassword && newPassword === confirmPassword;
  const tierColor = TIER_COLORS[strength.tier];

  const homePath = user?.role === 'PROGRAM_MANAGER' ? '/manager' : '/calendar';
  const homeLabel = user?.role === 'PROGRAM_MANAGER' ? 'Back to Programs' : 'Back to Habit Calendar';

  const criteriaItems = [
    {
      key: 'minLength',
      label: 'At least 8 characters (12+ recommended for Strong)',
      met: strength.criteria.hasMinLength,
    },
    {
      key: 'uppercase',
      label: 'Uppercase letter (A–Z)',
      met: strength.criteria.hasUppercase,
    },
    {
      key: 'lowercase',
      label: 'Lowercase letter (a–z)',
      met: strength.criteria.hasLowercase,
    },
    {
      key: 'digit',
      label: 'Number (0–9)',
      met: strength.criteria.hasDigit,
    },
    {
      key: 'special',
      label: 'Special character (!@#$...)',
      met: strength.criteria.hasSpecialSymbol,
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMessage('Current password, new password, and confirmation are required.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    if (
      newPassword.length < PASSWORD_MIN_LENGTH ||
      newPassword.length > PASSWORD_MAX_LENGTH ||
      !strength.isAcceptable
    ) {
      setErrorMessage(
        'Password must be at least 8 characters and meet Fair strength (at least 2 character classes).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      const statusMessage =
        result.message ||
        'Password updated successfully. Please log in again with your new password.';
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      try {
        sessionStorage.setItem('habitless_login_status', statusMessage);
      } catch {
        // Ignore storage errors in restricted environments
      }
      navigate('/login', {
        replace: true,
        state: { statusMessage },
      });
      await logout({ skipRequest: true });
    } catch (err) {
      if (err instanceof AuthApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to update password right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPasswordField = (
    id: string,
    label: string,
    value: string,
    onChangeValue: (val: string) => void,
    visible: boolean,
    onToggleVisible: () => void,
    toggleLabel: string,
    autoComplete: string
  ) => (
    <div style={{ marginBottom: '0.875rem' }}>
      <label
        htmlFor={id}
        style={{
          display: 'block',
          fontWeight: 600,
          fontSize: '0.875rem',
          marginBottom: '0.35rem',
          color: 'var(--color-text-main)',
        }}
      >
        {label}
      </label>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          disabled={isSubmitting}
          value={value}
          onChange={(e) => {
            onChangeValue(e.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          style={{
            width: '100%',
            minHeight: '44px',
            padding: '0 2.75rem 0 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--papaya-whip)',
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-text-main)',
          }}
        />
        <button
          type="button"
          onClick={onToggleVisible}
          aria-label={toggleLabel}
          disabled={isSubmitting}
          style={{
            position: 'absolute',
            right: '4px',
            minWidth: '38px',
            minHeight: '38px',
            background: 'none',
            border: 'none',
            borderRadius: '6px',
            color: 'var(--color-text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <EyeIcon visible={visible} />
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--powder-blush)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <main
        style={{
          width: '100%',
          maxWidth: '480px',
        }}
      >
        <section
          aria-labelledby="account-security-heading"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderRadius: '14px',
            border: '2px solid var(--papaya-whip)',
            boxShadow: '0 12px 32px rgba(45, 28, 11, 0.12)',
            padding: '1.75rem',
          }}
        >
          <div style={{ marginBottom: '0.875rem' }}>
            <Link
              to={homePath}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--walnut)',
              }}
            >
              ← {homeLabel}
            </Link>
          </div>

          <div
            style={{
              paddingBottom: '0.875rem',
              borderBottom: '1px solid var(--papaya-whip)',
              marginBottom: '1.125rem',
            }}
          >
            <h1
              id="account-security-heading"
              style={{
                fontSize: '1.5rem',
                fontWeight: 700,
                color: 'var(--walnut)',
                marginBottom: '0.25rem',
              }}
            >
              Change Password
            </h1>
            {user && (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                {user.email} • {user.role === 'PROGRAM_MANAGER' ? 'Program Manager' : 'Participant'}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {errorMessage && (
              <div
                role="alert"
                style={{
                  backgroundColor: 'var(--color-error-bg)',
                  color: 'var(--color-error)',
                  border: '1px solid #f5c2c0',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  marginBottom: '0.875rem',
                }}
              >
                {errorMessage}
              </div>
            )}

            {renderPasswordField(
              'current-password',
              'Current Password',
              currentPassword,
              setCurrentPassword,
              showCurrent,
              () => setShowCurrent((prev) => !prev),
              showCurrent ? 'Hide current password' : 'Show current password',
              'current-password'
            )}

            {renderPasswordField(
              'new-password',
              'New Password',
              newPassword,
              setNewPassword,
              showNew,
              () => setShowNew((prev) => !prev),
              showNew ? 'Hide new password' : 'Show new password',
              'new-password'
            )}

            <div style={{ marginBottom: '0.875rem' }}>
              {hasNewPassword ? (
                <div
                  role="meter"
                  aria-valuemin={1}
                  aria-valuemax={4}
                  aria-valuenow={strength.score}
                  aria-valuetext={strength.tier}
                  aria-label="Password strength"
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.35rem',
                      fontSize: '0.8125rem',
                    }}
                  >
                    <span style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                      Password strength
                    </span>
                    <span style={{ color: tierColor, fontWeight: 700 }}>{strength.tier}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                    {[1, 2, 3, 4].map((segment) => (
                      <div
                        key={segment}
                        style={{
                          height: '8px',
                          borderRadius: '999px',
                          backgroundColor:
                            segment <= strength.score ? tierColor : 'var(--papaya-whip)',
                          transition: 'background-color 0.15s ease',
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.35rem',
                      fontSize: '0.8125rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    <span>Password strength</span>
                    <span>Enter a new password</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                    {[1, 2, 3, 4].map((segment) => (
                      <div
                        key={segment}
                        style={{
                          height: '8px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--papaya-whip)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <ul
                aria-label="Password requirements"
                style={{
                  listStyle: 'none',
                  marginTop: '0.625rem',
                  padding: '0.625rem 0.75rem',
                  backgroundColor: '#fffaf2',
                  border: '1px solid var(--papaya-whip)',
                  borderRadius: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                  fontSize: '0.8125rem',
                }}
              >
                {criteriaItems.map((item) => (
                  <li
                    key={item.key}
                    data-met={item.met ? 'true' : 'false'}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      color: item.met ? '#2e7d32' : 'var(--color-text-muted)',
                      fontWeight: item.met ? 600 : 400,
                    }}
                  >
                    <span aria-hidden="true">{item.met ? '✓' : '○'}</span>
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {renderPasswordField(
              'confirm-password',
              'Confirm New Password',
              confirmPassword,
              setConfirmPassword,
              showConfirm,
              () => setShowConfirm((prev) => !prev),
              showConfirm ? 'Hide confirm new password' : 'Show confirm new password',
              'new-password'
            )}

            {hasConfirmPassword && (
              <p
                aria-live="polite"
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: passwordsMatch ? '#2e7d32' : 'var(--color-error)',
                  marginTop: '-0.35rem',
                  marginBottom: '0.875rem',
                }}
              >
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}

            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
              Updating your password will sign you out so you can log back in with your new credentials.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                gap: '0.625rem',
                marginTop: '1rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--papaya-whip)',
              }}
            >
              <Link
                to={homePath}
                style={{
                  minHeight: '44px',
                  padding: '0 1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--walnut)',
                  backgroundColor: 'transparent',
                  color: 'var(--walnut)',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                }}
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  minHeight: '44px',
                  padding: '0 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--walnut)',
                  color: '#ffffff',
                  fontWeight: 600,
                  opacity: isSubmitting ? 0.7 : 1,
                }}
              >
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};
