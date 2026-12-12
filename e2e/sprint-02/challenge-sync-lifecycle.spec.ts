import { test, expect } from '@playwright/test';

test.describe('Sprint 2 Feature 8: Challenge Sync, Lifecycle, Ratings & Comments (E2E-S2-02)', () => {
  const timestamp = Date.now();
  const managerEmail = `mgr.s2.sync.${timestamp}@example.com`;
  const participantEmail = `part.s2.sync.${timestamp}@example.com`;
  const password = 'SecurePassword123!';
  const challengeTitle = `30-Day Mindfulness Journey ${timestamp}`;

  test('E2E-S2-02: Full Challenge Lifecycle: Join -> Rate & Comment -> Unpublish -> Edit & Republish -> Sync -> Leave (Keep) -> Re-Join', async ({ page }) => {
    // -------------------------------------------------------------------------
    // 1. Manager registers and publishes Challenge
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Coach Taylor');
    await page.getByLabel(/email address/i).fill(managerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/program manager/i).check();
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL('**/manager');
    await expect(page.getByRole('heading', { name: 'Challenge Programs' })).toBeVisible();

    // Create challenge modal
    await page.getByRole('button', { name: /\+ create challenge/i }).first().click();
    await expect(page.getByText('Create a New Challenge')).toBeVisible();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

    await page.getByLabel(/program title/i).fill(challengeTitle);
    await page.getByLabel(/^category/i).selectOption('Mindfulness');
    await page.getByLabel(/start date/i).fill(`${currentYear}-${currentMonth}-01`);
    await page.getByLabel(/end date/i).fill(`${currentYear}-${currentMonth}-28`);
    await page.getByLabel(/activity 1 title/i).fill('Daily Breathwork');

    await page.getByRole('button', { name: /save as draft/i }).click();
    await expect(page.getByText(challengeTitle)).toBeVisible();

    // Publish to web
    await page.getByRole('button', { name: /^publish$/i }).first().click();
    await page.getByRole('button', { name: /publish to web/i }).click();
    await expect(page.getByText('PUBLISHED', { exact: true })).toBeVisible();

    // Manager logs out
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await page.waitForURL('**/login');

    // -------------------------------------------------------------------------
    // 2. Participant registers and discovers challenge on /challenges
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Alex Participant');
    await page.getByLabel(/email address/i).fill(participantEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/participant/i).check();
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL('**/calendar');

    // Navigate to Challenges Hub
    await page.goto('/challenges');
    await expect(page.getByRole('heading', { level: 1, name: 'Challenges Hub' })).toBeVisible();
    await expect(page.getByText(challengeTitle)).toBeVisible();

    // Open detail modal
    await page.getByRole('button', { name: new RegExp(`view details for ${challengeTitle}`, 'i') }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: challengeTitle })).toBeVisible();

    // -------------------------------------------------------------------------
    // 3. Participant Joins Challenge & Submits Rating + Comment
    // -------------------------------------------------------------------------
    const joinBtn = modal.getByRole('button', { name: 'Join Challenge' });
    await expect(joinBtn).toBeVisible();
    await joinBtn.click();
    await expect(modal.getByText(/successfully joined challenge/i)).toBeVisible();

    // Submit 5-star rating
    const starBtn = modal.getByRole('button', { name: /rate 5 stars/i });
    await expect(starBtn).toBeVisible();
    await starBtn.click();

    // Post a comment
    const commentInput = modal.getByLabel(/comment content/i);
    await expect(commentInput).toBeVisible();
    await commentInput.fill('Incredible routine, feeling focused!');
    await modal.getByRole('button', { name: /post comment/i }).click();
    await expect(modal.getByText('Incredible routine, feeling focused!')).toBeVisible();

    // Close modal
    await modal.getByRole('button', { name: /close modal/i }).click();
    await expect(modal).not.toBeVisible();

    // -------------------------------------------------------------------------
    // 4. Verify Cloned Habit & Golden Sand Badge on /calendar
    // -------------------------------------------------------------------------
    await page.goto('/calendar');
    await expect(page.getByText('Daily Breathwork')).toBeVisible();

    const challengeBadge = page.getByRole('button', { name: 'View challenge details' }).first();
    await expect(challengeBadge).toBeVisible();
    await expect(challengeBadge).toContainText('Challenge');

    // Participant logs out
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await page.waitForURL('**/login');

    // -------------------------------------------------------------------------
    // 5. Manager unpublishes, adds activity to template, and republishes
    // -------------------------------------------------------------------------
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill(managerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/manager');

    // Unpublish challenge
    const unpublishBtn = page.getByRole('button', { name: /^unpublish$/i }).first();
    await unpublishBtn.click();
    await page.getByRole('button', { name: /proceed & unpublish|unpublish challenge/i }).click();
    await expect(page.getByText('DRAFT', { exact: true })).toBeVisible();

    // Edit challenge template to add Activity 2
    const editBtn = page.getByRole('button', { name: /^edit$/i }).first();
    await editBtn.click();
    await expect(page.getByRole('heading', { name: 'Edit Challenge Draft' })).toBeVisible();

    await page.getByRole('button', { name: /\+ add activity/i }).click();
    await page.getByLabel(/activity 2 title/i).fill('Evening Reflection');
    await page.getByRole('button', { name: /save as draft/i }).click();

    // Publish updated template to web (increments version)
    await page.getByRole('button', { name: /^publish$/i }).first().click();
    await page.getByRole('button', { name: /publish to web/i }).click();
    await expect(page.getByText('PUBLISHED', { exact: true })).toBeVisible();

    // Manager logs out
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await page.waitForURL('**/login');

    // -------------------------------------------------------------------------
    // 6. Participant sees Update Available & Syncs Changes
    // -------------------------------------------------------------------------
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill(participantEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/calendar');

    // Open modal via badge
    const badgeOnCalendar = page.getByRole('button', { name: 'View challenge details' }).first();
    await badgeOnCalendar.click();

    const infoModal = page.getByRole('dialog');
    await expect(infoModal).toBeVisible();

    // Verify "Update Available" banner & sync
    await expect(infoModal.getByTestId('update-available-banner')).toBeVisible();
    const syncBtn = infoModal.getByRole('button', { name: 'Sync Changes' });
    await syncBtn.click();
    await expect(infoModal.getByText(/challenge curriculum synced successfully/i)).toBeVisible();
    await expect(infoModal.getByText('Evening Reflection')).toBeVisible();

    // -------------------------------------------------------------------------
    // 7. Leave Challenge with Keep as Personal Habits Option
    // -------------------------------------------------------------------------
    const leaveBtn = infoModal.getByRole('button', { name: 'Leave Challenge' });
    await leaveBtn.click();
    await expect(infoModal.getByTestId('keep-remove-prompt')).toBeVisible();

    const keepBtn = infoModal.getByRole('button', { name: 'Keep as Personal Habits' });
    await keepBtn.click();
    await expect(infoModal.getByText(/challenge habits converted to personal habits/i)).toBeVisible();

    // Close modal
    await infoModal.getByRole('button', { name: /close modal/i }).click();
    await expect(infoModal).not.toBeVisible();

    // -------------------------------------------------------------------------
    // 8. Re-Join Challenge from /challenges
    // -------------------------------------------------------------------------
    await page.goto('/challenges');
    const cardRejoinBtn = page.getByRole('button', { name: new RegExp(`view details for ${challengeTitle}`, 'i') });
    await expect(cardRejoinBtn).toContainText('Re-Join Challenge');
    await cardRejoinBtn.click();

    const rejoinModal = page.getByRole('dialog');
    await expect(rejoinModal).toBeVisible();
    const modalRejoinBtn = rejoinModal.getByRole('button', { name: 'Re-Join Challenge' });
    await modalRejoinBtn.click();
    await expect(rejoinModal.getByText(/successfully joined challenge/i)).toBeVisible();
  });
});
