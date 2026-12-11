import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  if (!user) return null;

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const isParticipant = user.role === 'PARTICIPANT';

  const triggerUnderConstruction = () => {
    setToastMessage('Dashboard is still under construction');
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  return (
    <>
      <header style={{
        backgroundColor: 'var(--color-surface)',
        borderBottom: '1px solid var(--papaya-whip)',
        padding: '0 1.5rem',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        {/* Brand & Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <Link to={isParticipant ? '/calendar' : '/manager'} style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: 'var(--walnut)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            textDecoration: 'none',
          }}>
            HabitLess
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '1rem' }}>
            {isParticipant ? (
              <>
                <Link to="/calendar" style={{
                  color: location.pathname === '/calendar' ? 'var(--walnut)' : 'var(--color-text-muted)',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.9375rem',
                  fontWeight: location.pathname === '/calendar' ? 600 : 500,
                }}>
                  Habit Calendar
                </Link>
                <Link
                  to="/dashboard"
                  style={{
                    color: location.pathname === '/dashboard' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/dashboard' ? 600 : 500,
                  }}
                >
                  Dashboard
                </Link>
                <Link
                  to="/habits"
                  style={{
                    color: location.pathname === '/habits' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/habits' ? 600 : 500,
                  }}
                >
                  Habits
                </Link>
                <Link
                  to="/challenges"
                  style={{
                    color: location.pathname === '/challenges' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/challenges' ? 600 : 500,
                  }}
                >
                  Challenges
                </Link>
                <Link
                  to="/mood"
                  style={{
                    color: location.pathname === '/mood' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/mood' ? 600 : 500,
                  }}
                >
                  Mood Tracker
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/manager"
                  style={{
                    color: location.pathname === '/manager' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/manager' ? 600 : 500,
                  }}
                >
                  Programs
                </Link>
                <Link
                  to="/manager/dashboard"
                  style={{
                    color: location.pathname === '/manager/dashboard' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname === '/manager/dashboard' ? 600 : 500,
                  }}
                >
                  Dashboard
                </Link>
                <Link
                  to="/manager/challenges"
                  style={{
                    color: location.pathname.startsWith('/manager/challenges') ? 'var(--walnut)' : 'var(--color-text-muted)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.9375rem',
                    fontWeight: location.pathname.startsWith('/manager/challenges') ? 600 : 500,
                  }}
                >
                  Directory
                </Link>
              </>
            )}
          </nav>
      </div>

      {/* Desktop User Dropdown Menu */}
      <div
        ref={userMenuRef}
        className="desktop-user-actions"
        style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
      >
        <button
          type="button"
          onClick={() => setUserMenuOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={userMenuOpen}
          aria-label={`Account menu for ${user.fullName}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
            backgroundColor: userMenuOpen ? 'var(--papaya-whip)' : 'transparent',
            border: '1px solid var(--papaya-whip)',
            padding: '6px 12px',
            minHeight: '38px',
            borderRadius: '8px',
            color: 'var(--color-text-main)',
            whiteSpace: 'nowrap',
            transition: 'background-color 0.15s ease',
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
            {user.fullName}
          </span>
          <span style={{
            backgroundColor: 'var(--golden-sand)',
            color: 'var(--walnut)',
            fontSize: '0.75rem',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            {user.role === 'PARTICIPANT' ? 'Participant' : 'Manager'}
          </span>
          <span aria-hidden="true" style={{ fontSize: '0.75rem', color: 'var(--walnut)' }}>
            ▾
          </span>
        </button>

        {userMenuOpen && (
          <div
            role="menu"
            aria-label="Account options"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              minWidth: '210px',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--papaya-whip)',
              borderRadius: '10px',
              boxShadow: '0 10px 28px rgba(45, 28, 11, 0.14)',
              padding: '0.375rem',
              zIndex: 200,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                navigate('/account/security');
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.55rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor:
                  location.pathname === '/account/security' ? 'var(--papaya-whip)' : 'transparent',
                color: 'var(--walnut)',
                fontWeight: 600,
                fontSize: '0.875rem',
              }}
            >
              Change Password
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.55rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'transparent',
                color: 'var(--color-error)',
                fontWeight: 600,
                fontSize: '0.875rem',
              }}
            >
              Log Out
            </button>
          </div>
        )}
      </div>

      {/* Mobile Hamburger Toggle Button */}
      <button
        className="mobile-menu-btn"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle Navigation Menu"
        style={{
          display: 'none',
          background: 'none',
          border: 'none',
          fontSize: '1.5rem',
          color: 'var(--walnut)',
          padding: '4px 8px',
        }}
      >
        ☰
      </button>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-drawer"
          style={{
            position: 'fixed',
            top: '64px',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(45, 28, 11, 0.4)',
            zIndex: 99,
          }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              borderBottom: '2px solid var(--walnut)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--papaya-whip)' }}>
              <div style={{ fontWeight: 700, color: 'var(--walnut)' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>{user.email}</div>
              <span style={{
                display: 'inline-block',
                marginTop: '4px',
                backgroundColor: 'var(--golden-sand)',
                color: 'var(--walnut)',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '12px',
              }}>
                {user.role}
              </span>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {isParticipant ? (
                <>
                  <Link
                    to="/calendar"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/calendar' ? 600 : 500,
                      color: location.pathname === '/calendar' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Habit Calendar
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/dashboard' ? 600 : 500,
                      color: location.pathname === '/dashboard' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/habits"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/habits' ? 600 : 500,
                      color: location.pathname === '/habits' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Habits
                  </Link>
                  <Link
                    to="/challenges"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/challenges' ? 600 : 500,
                      color: location.pathname === '/challenges' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Challenges
                  </Link>
                  <Link
                    to="/mood"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/mood' ? 600 : 500,
                      color: location.pathname === '/mood' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Mood Tracker
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/manager"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/manager' ? 600 : 500,
                      color: location.pathname === '/manager' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Programs
                  </Link>
                  <Link
                    to="/manager/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname === '/manager/dashboard' ? 600 : 500,
                      color: location.pathname === '/manager/dashboard' ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/manager/challenges"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 0',
                      fontWeight: location.pathname.startsWith('/manager/challenges') ? 600 : 500,
                      color: location.pathname.startsWith('/manager/challenges') ? 'var(--walnut)' : 'var(--color-text-muted)',
                    }}
                  >
                    Directory
                  </Link>
                </>
              )}
            </nav>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/account/security');
              }}
              style={{
                marginTop: '0.5rem',
                backgroundColor: 'transparent',
                color: 'var(--walnut)',
                border: '1px solid var(--walnut)',
                padding: '10px',
                minHeight: '44px',
                borderRadius: '6px',
                fontWeight: 600,
                width: '100%',
              }}
            >
              Change Password
            </button>

            <button
              onClick={handleLogout}
              style={{
                marginTop: '0.5rem',
                backgroundColor: 'var(--walnut)',
                color: '#fff',
                border: 'none',
                padding: '10px',
                borderRadius: '6px',
                fontWeight: 600,
              }}
            >
              Log Out
            </button>
          </div>
        </div>
      )}

      {/* Embedded Responsive Media Queries */}
      <style>{`
        @media (max-width: 991px) {
          .desktop-nav, .desktop-user-actions {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>
    </header>

    {/* Floating Toast Notification */}
    {toastMessage && (
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'fixed',
          top: '76px',
          right: '1.5rem',
          backgroundColor: 'var(--walnut)',
          color: '#ffffff',
          padding: '0.75rem 1.25rem',
          borderRadius: '8px',
          boxShadow: '0 8px 24px rgba(114, 67, 25, 0.25)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          fontSize: '0.9375rem',
          fontWeight: 600,
        }}
      >
        <span>🚧 {toastMessage}</span>
        <button
          onClick={() => setToastMessage(null)}
          aria-label="Dismiss notification"
          style={{
            background: 'none',
            border: 'none',
            color: '#ffffff',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '1rem',
            padding: '0 4px',
            lineHeight: 1,
          }}
        >
          ✕
        </button>
      </div>
    )}

    </>
  );
};

