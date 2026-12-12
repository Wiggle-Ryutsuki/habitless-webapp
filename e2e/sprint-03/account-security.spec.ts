import { test, expect } from '@playwright/test';

test.describe('Feature 12: Account Security Page, User Dropdown & Forced Re-Login (E2E-S3-02)', () => {
  const uniqueEmail = `playwright.s3.sec.${Date.now()}@example.com`;
  const initialPassword = 'OldPassword123!';
  const newPassword = 'NewStrongPassword!2026';

  test('E2E-S3-02: Participant navigates via user-name dropdown to /account/security, updates password, is logged out to /login, and re-authenticates', async ({
    page,
  }) => {
    // 1. Register a fresh synthetic Participant account so seeded accounts remain untouched
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Security E2E User');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password/i).fill(initialPassword);
    await page.getByLabel(/participant/i).check();
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL('**/calendar');

    // 2. Open user-name dropdown -> assert Change Password & Log Out -> navigate to /account/security
    await page.getByRole('button', { name: 'Account menu for Security E2E User' }).click();
    await expect(page.getByRole('menuitem', { name: 'Change Password' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Log Out' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Change Password' }).click();

    await page.waitForURL('**/account/security');
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();
    await expect(page.locator('header')).toHaveCount(0);

    // 3. Verify independent visibility toggles
    const currentInput = page.getByLabel('Current Password', { exact: true });
    const newInput = page.getByLabel('New Password', { exact: true });
    const confirmInput = page.getByLabel('Confirm New Password', { exact: true });

    await expect(currentInput).toHaveAttribute('type', 'password');
    await expect(newInput).toHaveAttribute('type', 'password');
    await expect(confirmInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show new password' }).click();
    await expect(newInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide new password' }).click();
    await expect(newInput).toHaveAttribute('type', 'password');

    // 4. Verify live role="meter" transitions (Weak -> Fair -> Good -> Strong) and checklist
    await newInput.fill('abc');
    const meter = page.getByRole('meter', { name: 'Password strength' });
    await expect(meter).toHaveAttribute('aria-valuenow', '1');
    await expect(meter).toHaveAttribute('aria-valuetext', 'Weak');

    await newInput.fill('abcd1234');
    await expect(meter).toHaveAttribute('aria-valuenow', '2');
    await expect(meter).toHaveAttribute('aria-valuetext', 'Fair');

    await newInput.fill('Abcd1234');
    await expect(meter).toHaveAttribute('aria-valuenow', '3');
    await expect(meter).toHaveAttribute('aria-valuetext', 'Good');

    await newInput.fill(newPassword);
    await expect(meter).toHaveAttribute('aria-valuenow', '4');
    await expect(meter).toHaveAttribute('aria-valuetext', 'Strong');

    const metItems = page.locator('ul[aria-label="Password requirements"] li[data-met="true"]');
    await expect(metItems).toHaveCount(5);

    // 5. Wrong current password -> inline alert
    await currentInput.fill('WrongPass123!');
    await confirmInput.fill(newPassword);
    await page.getByRole('button', { name: 'Update Password' }).click();
    await expect(page.getByRole('alert')).toHaveText('Current password is incorrect.');

    // 6. Reuse current password -> inline alert
    await currentInput.fill(initialPassword);
    await newInput.fill(initialPassword);
    await confirmInput.fill(initialPassword);
    await page.getByRole('button', { name: 'Update Password' }).click();
    await expect(page.getByRole('alert')).toHaveText(
      'New password cannot be the same as your current password.'
    );

    // 7. Responsive /account/security & Header layout checks (Desktop 1280px, Tablet 768px, Mobile 360px)
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth > doc.clientWidth;
      });
      expect(overflow).toBe(false);
    }
    await page.setViewportSize({ width: 1280, height: 800 });

    // 8. Submit valid Strong password -> automatically signed out & redirected cleanly to /login without spurious /api/auth/logout 401
    let logoutCalled = false;
    page.on('request', (req) => {
      if (req.url().includes('/api/auth/logout')) {
        logoutCalled = true;
      }
    });

    await newInput.fill(newPassword);
    await confirmInput.fill(newPassword);
    await expect(page.getByText('Passwords match')).toBeVisible();
    await page.getByRole('button', { name: 'Update Password' }).click();

    await page.waitForURL((url) => url.pathname === '/login' && url.search === '');
    expect(logoutCalled).toBe(false);
    await expect(page.getByRole('status')).toHaveText(
      'Password updated successfully. Please log in again with your new password.'
    );

    // 9. Verify protected route requires re-login before access is granted
    await page.goto('/calendar');
    await page.waitForURL('**/login*');

    // 10. Old password fails and new password succeeds
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password/i).fill(initialPassword);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    await page.getByLabel(/^password/i).fill(newPassword);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/calendar');
    await expect(page.getByText('Security E2E User')).toBeVisible();
  });

  test('E2E-S3-02 (Manager): Program Manager navigates to /account/security and logs out via user-name dropdown', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('manager@habitless.internal');
    await page.getByLabel(/^password/i).fill('ManagerPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/manager');

    await page.getByRole('button', { name: /account menu for dr\. jordan wells/i }).click();
    await expect(page.getByRole('menuitem', { name: 'Change Password' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Log Out' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Change Password' }).click();

    await page.waitForURL('**/account/security');
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();
    await expect(page.locator('header')).toHaveCount(0);
    await expect(page.getByText(/manager@habitless\.internal • Program Manager/i)).toBeVisible();

    await page.getByRole('link', { name: /back to programs/i }).click();
    await page.waitForURL('**/manager');

    await page.getByRole('button', { name: /account menu for dr\. jordan wells/i }).click();
    await page.getByRole('menuitem', { name: 'Log Out' }).click();
    await page.waitForURL('**/login');
  });
});
