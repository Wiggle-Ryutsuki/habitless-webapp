import { test, expect } from '@playwright/test';
import fs from 'fs';

test.describe('Sprint 3 Daily Mood Tracker & CSV Export Journey (E2E-S3-01 - Features 10 & 11)', () => {
  const uniqueEmail = `playwright.s3.mood.${Date.now()}@example.com`;
  const password = 'SecurePassword123!';

  test('E2E-S3-01: Participant navigates to /mood, logs face emoji, edits, deletes, creates habit & exports scoped CSV on /mood and /calendar', async ({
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

    // 8. Re-log today's mood (with escaped quote reflection), create & complete a habit, then export Combined CSV on /mood
    await page.getByRole('button', { name: `Log mood for ${todayStr}` }).click();
    await modal.getByRole('radio', { name: '😊 Happy' }).click();
    await modal.getByLabel('Daily Reflection (Optional)').fill('Feeling "focused", steady pace');
    await modal.getByRole('button', { name: 'Save Entry' }).click();
    await expect(page.getByRole('button', { name: `${todayStr}: 😊 Happy` })).toBeVisible();

    await page.getByRole('link', { name: 'Habit Calendar' }).click();
    await page.waitForURL('**/calendar');
    await page.getByRole('button', { name: '+ New Habit' }).click();
    const createHabitDialog = page.getByRole('dialog');
    await expect(createHabitDialog).toBeVisible();
    await createHabitDialog.getByLabel(/habit name/i).fill('Export Yoga Stretch');
    await createHabitDialog.getByRole('button', { name: /save habit/i }).click();
    await expect(page.getByText('Export Yoga Stretch')).toBeVisible();

    const todayDayNum = new Date().getDate();
    await page.getByRole('button', { name: `Export Yoga Stretch, Day ${todayDayNum}: Not completed` }).click();
    await expect(page.getByRole('button', { name: `Export Yoga Stretch, Day ${todayDayNum}: Completed` })).toBeVisible();

    // Verify Export CSV on /mood auto-selects Mood Tracker Logs, then switch to Combined Report
    await page.getByRole('link', { name: 'Mood Tracker' }).click();
    await page.waitForURL('**/mood');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    const exportDialog = page.getByRole('dialog');
    await expect(exportDialog).toBeVisible();
    await expect(exportDialog.getByLabel('Mood Tracker Logs')).toBeChecked();
    await exportDialog.getByLabel('Combined Report (Habit Activity logs + Mood Tracker)').check();

    const [combinedDownload] = await Promise.all([
      page.waitForEvent('download'),
      exportDialog.getByRole('button', { name: 'Download CSV' }).click(),
    ]);
    expect(combinedDownload.suggestedFilename()).toMatch(
      /^habitless-export-combined-\d{4}-\d{2}-\d{2}\.csv$/
    );
    const combinedPath = await combinedDownload.path();
    const combinedCsv = fs.readFileSync(combinedPath!, 'utf-8');
    expect(combinedCsv.startsWith('\uFEFF')).toBe(true);
    expect(combinedCsv).toContain('Habit Progress Summary,Export Yoga Stretch');
    expect(combinedCsv).toContain('Daily Habit Activity Log');
    expect(combinedCsv).toContain('Completed,Personal');
    expect(combinedCsv).toContain('Daily Mood Tracker Log');
    expect(combinedCsv).toContain('😊,Happy,"Feeling ""focused"", steady pace"');
    expect(combinedCsv).toContain('Mood Summary,Total Days Logged,1,Most Frequent Mood,😊 Happy');
    await exportDialog.getByRole('button', { name: 'Close export modal' }).click();

    // 9. Verify Export CSV on /calendar auto-selects Habit Progress & Activity Logs, switch to All-Time
    await page.getByRole('link', { name: 'Habit Calendar' }).click();
    await page.waitForURL('**/calendar');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    await expect(exportDialog).toBeVisible();
    await expect(exportDialog.getByLabel('Habit Progress & Activity Logs')).toBeChecked();
    await exportDialog.getByLabel('All-Time').check();

    const [habitsDownload] = await Promise.all([
      page.waitForEvent('download'),
      exportDialog.getByRole('button', { name: 'Download CSV' }).click(),
    ]);
    expect(habitsDownload.suggestedFilename()).toMatch(
      /^habitless-export-habitsandactivities-\d{4}-\d{2}-\d{2}\.csv$/
    );
    const habitsPath = await habitsDownload.path();
    const habitsCsv = fs.readFileSync(habitsPath!, 'utf-8');
    expect(habitsCsv.startsWith('\uFEFF')).toBe(true);
    expect(habitsCsv).toContain('Habit Progress Summary,Export Yoga Stretch');
    expect(habitsCsv).not.toContain('Daily Mood Tracker Log');
    await exportDialog.getByRole('button', { name: 'Close export modal' }).click();

    await page.getByRole('link', { name: 'Habits', exact: true }).click();
    await page.waitForURL('**/habits');
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
  });
});
