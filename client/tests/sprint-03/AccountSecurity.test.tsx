import { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from '../../src/components/Header.js';
import { ProtectedRoute } from '../../src/components/ProtectedRoute.js';
import { AccountSecurityPage } from '../../src/pages/AccountSecurityPage.js';
import { LoginPage } from '../../src/pages/LoginPage.js';
import * as AuthContextModule from '../../src/context/AuthContext.js';
import * as AuthService from '../../src/services/auth.service.js';

describe('Account Security Page & Header User Dropdown (UI-S3-03 - Feature 12)', () => {
  const mockParticipant = {
    id: 1,
    email: 'alex@example.com',
    fullName: 'Alex Rivera',
    role: 'PARTICIPANT' as const,
    isActive: true,
  };

  const mockManager = {
    id: 2,
    email: 'manager@example.com',
    fullName: 'Jordan Wells',
    role: 'PROGRAM_MANAGER' as const,
    isActive: true,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderAppShell = (
    user: typeof mockParticipant | typeof mockManager | null,
    initialPath = '/account/security',
    logoutMock = vi.fn().mockResolvedValue(undefined)
  ) => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user,
      isLoading: false,
      error: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: logoutMock,
      clearError: vi.fn(),
    });

    return render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/calendar" element={<Header />} />
          <Route path="/manager" element={<Header />} />
          <Route path="/account/security" element={<AccountSecurityPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('opens user-name dropdown in Header containing Change Password and Log Out for both PARTICIPANT and PROGRAM_MANAGER', async () => {
    const participantLogout = vi.fn().mockResolvedValue(undefined);
    const { unmount } = renderAppShell(mockParticipant, '/calendar', participantLogout);

    // Dropdown closed initially -> Change Password menuitem not shown
    expect(screen.queryByRole('menuitem', { name: 'Change Password' })).not.toBeInTheDocument();

    // Open desktop user-name dropdown
    const partMenuTrigger = screen.getByRole('button', { name: 'Account menu for Alex Rivera' });
    expect(partMenuTrigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(partMenuTrigger);

    expect(partMenuTrigger).toHaveAttribute('aria-expanded', 'true');
    const changePasswordItem = screen.getByRole('menuitem', { name: 'Change Password' });
    expect(screen.getByRole('menuitem', { name: 'Log Out' })).toBeInTheDocument();

    // Navigating via Change Password opens standalone /account/security page (no navbar)
    fireEvent.click(changePasswordItem);
    expect(screen.getByRole('heading', { name: 'Change Password' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByText(/alex@example\.com/i)).toBeInTheDocument();

    unmount();

    // Manager dropdown + Log Out action + mobile drawer
    const managerLogout = vi.fn().mockResolvedValue(undefined);
    renderAppShell(mockManager, '/manager', managerLogout);

    const mgrTrigger = screen.getByRole('button', { name: 'Account menu for Jordan Wells' });
    fireEvent.click(mgrTrigger);
    expect(screen.getByRole('menuitem', { name: 'Change Password' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Log Out' }));

    await waitFor(() => {
      expect(managerLogout).toHaveBeenCalledTimes(1);
    });
  });

  it('toggles visibility independently for Current, New, and Confirm New password inputs', () => {
    renderAppShell(mockParticipant, '/account/security');

    const currentInput = screen.getByLabelText('Current Password') as HTMLInputElement;
    const newInput = screen.getByLabelText('New Password') as HTMLInputElement;
    const confirmInput = screen.getByLabelText('Confirm New Password') as HTMLInputElement;

    expect(currentInput.type).toBe('password');
    expect(newInput.type).toBe('password');
    expect(confirmInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show current password' }));
    expect(currentInput.type).toBe('text');
    expect(newInput.type).toBe('password');
    expect(confirmInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show new password' }));
    expect(newInput.type).toBe('text');
    expect(confirmInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show confirm new password' }));
    expect(confirmInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Hide new password' }));
    expect(newInput.type).toBe('password');
  });

  it('updates live role="meter", 5-item criteria checklist, and confirmation match indicators across Weak/Fair/Good/Strong', () => {
    renderAppShell(mockParticipant, '/account/security');

    const newInput = screen.getByLabelText('New Password');
    const confirmInput = screen.getByLabelText('Confirm New Password');

    fireEvent.change(newInput, { target: { value: 'abc' } });
    let meter = screen.getByRole('meter', { name: 'Password strength' });
    expect(meter).toHaveAttribute('aria-valuenow', '1');
    expect(meter).toHaveAttribute('aria-valuetext', 'Weak');

    fireEvent.change(newInput, { target: { value: 'abcd1234' } });
    meter = screen.getByRole('meter', { name: 'Password strength' });
    expect(meter).toHaveAttribute('aria-valuenow', '2');
    expect(meter).toHaveAttribute('aria-valuetext', 'Fair');

    fireEvent.change(newInput, { target: { value: 'Abcd1234' } });
    meter = screen.getByRole('meter', { name: 'Password strength' });
    expect(meter).toHaveAttribute('aria-valuenow', '3');
    expect(meter).toHaveAttribute('aria-valuetext', 'Good');

    fireEvent.change(newInput, { target: { value: 'NewStrongPass!26' } });
    meter = screen.getByRole('meter', { name: 'Password strength' });
    expect(meter).toHaveAttribute('aria-valuenow', '4');
    expect(meter).toHaveAttribute('aria-valuetext', 'Strong');

    const criteriaList = screen.getByRole('list', { name: 'Password requirements' });
    expect(criteriaList.querySelectorAll('li[data-met="true"]')).toHaveLength(5);

    fireEvent.change(confirmInput, { target: { value: 'Mismatch!' } });
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();

    fireEvent.change(confirmInput, { target: { value: 'NewStrongPass!26' } });
    expect(screen.getByText('Passwords match')).toBeInTheDocument();
  });

  it('blocks Weak/mismatched client submission and displays server 401/422 errors cleanly', async () => {
    const changeSpy = vi
      .spyOn(AuthService, 'changePassword')
      .mockRejectedValueOnce(
        new AuthService.AuthApiError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.')
      )
      .mockRejectedValueOnce(
        new AuthService.AuthApiError(
          422,
          'PASSWORD_REUSE_NOT_ALLOWED',
          'New password cannot be the same as your current password.'
        )
      );

    renderAppShell(mockParticipant, '/account/security');

    const currentInput = screen.getByLabelText('Current Password');
    const newInput = screen.getByLabelText('New Password');
    const confirmInput = screen.getByLabelText('Confirm New Password');
    const submitBtn = screen.getByRole('button', { name: 'Update Password' });

    fireEvent.change(currentInput, { target: { value: 'OldPassword123!' } });
    fireEvent.change(newInput, { target: { value: 'short' } });
    fireEvent.change(confirmInput, { target: { value: 'short' } });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(
      /password must be at least 8 characters and meet fair strength/i
    );
    expect(changeSpy).not.toHaveBeenCalled();

    fireEvent.change(newInput, { target: { value: 'NewStrongPass!26' } });
    fireEvent.change(confirmInput, { target: { value: 'NewStrongPass!26' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Current password is incorrect.');
    });

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'New password cannot be the same as your current password.'
      );
    });
  });

  it('logs out session and redirects to /login with status notice after 200 OK password change', async () => {
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(AuthService, 'changePassword').mockResolvedValueOnce({
      message: 'Password updated successfully. Please log in again with your new password.',
      strengthTier: 'Strong',
    });

    renderAppShell(mockParticipant, '/account/security', logoutMock);

    fireEvent.change(screen.getByLabelText('Current Password'), {
      target: { value: 'OldPassword123!' },
    });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'NewStrongPass!26' },
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'NewStrongPass!26' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1);
      expect(logoutMock).toHaveBeenCalledWith({ skipRequest: true });
      expect(screen.getByRole('status')).toHaveTextContent(
        'Password updated successfully. Please log in again with your new password.'
      );
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });

  it('DEF-HL-03 regression: inside ProtectedRoute, lands cleanly on /login (no ?redirect=) and displays status banner when session clears', async () => {
    sessionStorage.clear();
    vi.spyOn(AuthService, 'changePassword').mockResolvedValueOnce({
      message: 'Password updated successfully. Please log in again with your new password.',
      strengthTier: 'Strong',
    });

    const LocationProbe = () => {
      const loc = useLocation();
      return <div data-testid="login-location">{`${loc.pathname}${loc.search}`}</div>;
    };

    const StatefulProtectedHarness = () => {
      const [currentUser, setCurrentUser] = useState<typeof mockParticipant | null>(mockParticipant);

      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: currentUser,
        isLoading: false,
        error: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: async () => {
          setCurrentUser(null);
        },
        clearError: vi.fn(),
      });

      return (
        <MemoryRouter initialEntries={['/account/security']}>
          <Routes>
            <Route
              path="/account/security"
              element={
                <ProtectedRoute allowedRoles={['PARTICIPANT', 'PROGRAM_MANAGER']}>
                  <AccountSecurityPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={
                <>
                  <LocationProbe />
                  <LoginPage />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      );
    };

    render(<StatefulProtectedHarness />);

    fireEvent.change(screen.getByLabelText('Current Password'), {
      target: { value: 'OldPassword123!' },
    });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'NewStrongPass!26' },
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'NewStrongPass!26' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(screen.getByTestId('login-location')).toHaveTextContent('/login');
      expect(screen.getByTestId('login-location').textContent).not.toContain('redirect=');
      expect(screen.getByRole('status')).toHaveTextContent(
        'Password updated successfully. Please log in again with your new password.'
      );
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });
});
