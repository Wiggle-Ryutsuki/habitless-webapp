import { test, expect } from '@playwright/test';

test.describe('Sprint 3 Daily Mood Tracker Journey (E2E-S3-01 - Feature 10)', () => {
  const uniqueEmail = `playwright.s3.mood.${Date.now()}@example.com`;
  const password = 'SecurePassword123!';

  test('E2E-S3-01: Participant navigates to /mood, logs face emoji without forced note, reloads, edits, deletes, and checks responsive viewports', async ({
    page,
  }) => {
    // 1. Register Participant
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Sprint3 Mood Participant');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/participant/i).check();
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL('**/calendar');

    // 2. Navigate via Header Mood Tracker link -> /mood
    await page.getByRole('link', { name: 'Mood Tracker' }).click();
    await page.waitForURL('**/mood');
    await expect(page.getByRole('heading', { name: 'Daily Mood Tracker' })).toBeVisible();
    await expect(page.getByTestId('summary-total-days')).toHaveText('0 days logged');

    // 3. Log today's mood using expanded face-only library (Fox Face) with optional note omitted
    const todayStr = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
    await page.getByRole('button', { name: `Log mood for ${todayStr}` }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: 'More Face Emojis' }).click();
    await modal.getByLabel('Search face emojis').fill('fox');
    await modal.getByRole('radio', { name: '🦊 Fox Face' }).click();
    await modal.getByRole('button', { name: 'Save Entry' }).click();

    await expect(modal).not.toBeVisible();
    await expect(page.getByRole('button', { name: `${todayStr}: 🦊 Fox Face` })).toBeVisible();
    await expect(page.getByTestId('summary-total-days')).toHaveText('1 day logged');
    await expect(page.getByTestId('summary-top-mood')).toHaveText('🦊 Fox Face');

    // 4. Reload page to verify PostgreSQL persistence
    await page.reload();
    await expect(page.getByRole('button', { name: `${todayStr}: 🦊 Fox Face` })).toBeVisible();
    await expect(page.getByTestId('summary-total-days')).toHaveText('1 day logged');

    // 5. Open logged entry View Card -> verify X close, Edit & Delete Entry (no Exit button) -> Edit with custom emotion name
    await page.getByRole('button', { name: `${todayStr}: 🦊 Fox Face` }).click();
    await expect(modal).toBeVisible();
    await expect(modal.getByTestId('mood-entry-view-card')).toBeVisible();
    await expect(modal.getByTestId('mood-view-note')).toHaveText('No reflection note recorded.');
    await expect(modal.getByRole('button', { name: 'Edit' })).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Delete Entry' })).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Exit' })).not.toBeVisible();
    await modal.getByRole('button', { name: 'Close modal' }).click();
    await expect(modal).not.toBeVisible();

    await page.getByRole('button', { name: `${todayStr}: 🦊 Fox Face` }).click();
    await modal.getByRole('button', { name: 'Edit' }).click();
    await modal.getByRole('radio', { name: '😊 Happy' }).click();
    await modal.getByLabel('Emotion Name (Optional)').fill('Peaceful Glow');
    await modal.getByLabel('Daily Reflection (Optional)').fill('Felt peaceful after journaling.');
    await modal.getByRole('button', { name: 'Save Changes' }).click();

    await expect(page.getByRole('button', { name: `${todayStr}: 😊 Peaceful Glow` })).toBeVisible();
    await expect(page.getByTestId('summary-top-mood')).toHaveText('😊 Peaceful Glow');

    // 6. Responsive Viewport Verification (Desktop 1280px, Tablet 768px, Mobile 360px)
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const overflowCheck = await page.evaluate(() => {
        const doc = document.documentElement;
        const culprits = Array.from(document.querySelectorAll('*'))
          .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
          .slice(0, 5)
          .map((el) => `${el.tagName}.${el.className}(${Math.round(el.getBoundingClientRect().right)})`);
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          culprits,
        };
      });
      expect(overflowCheck.scrollWidth, `Viewport ${width}px overflow: ${JSON.stringify(overflowCheck)}`).toBeLessThanOrEqual(
        overflowCheck.clientWidth
      );
    }
    await page.setViewportSize({ width: 1280, height: 800 });

    // 7. Open View Card showing saved custom emotion name & reflection, then Delete mood entry with confirmation
    await page.getByRole('button', { name: `${todayStr}: 😊 Peaceful Glow` }).click();
    await expect(modal.getByTestId('mood-entry-view-card')).toContainText('Peaceful Glow');
    await expect(modal.getByTestId('mood-view-note')).toHaveText('Felt peaceful after journaling.');
    await modal.getByRole('button', { name: 'Delete Entry' }).click();
    await modal.getByRole('button', { name: 'Confirm Delete' }).click();

    await expect(page.getByRole('button', { name: `Log mood for ${todayStr}` })).toBeVisible();
    await expect(page.getByTestId('summary-total-days')).toHaveText('0 days logged');
    await expect(page.getByTestId('summary-top-mood')).toHaveText('No mood entries yet');
  });
});
