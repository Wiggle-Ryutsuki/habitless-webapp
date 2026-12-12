import { test, expect } from '@playwright/test';

test.describe('Sprint 2 Feature 9: Program Manager Analytics, Directory & Preview Journey (E2E-S2-03)', () => {
  const timestamp = Date.now();
  const managerAEmail = `mgr.a.s2.${timestamp}@example.com`;
  const managerBEmail = `mgr.b.s2.${timestamp}@example.com`;
  const participantEmail = `part.s2.preview.${timestamp}@example.com`;
  const password = 'SecurePassword123!';
  const challengeTitle = `Deep Focus Mastery ${timestamp}`;

  test('E2E-S2-03: Manager in-place preview -> Global directory discovery & read-only detail view -> Dashboard analytics -> Manager 1-level comment reply', async ({ page }) => {
    // -------------------------------------------------------------------------
    // 1. Manager A registers and navigates to Manager Programs
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Manager Alice');
    await page.getByLabel(/email address/i).fill(managerAEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/program manager/i).check();
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL('**/manager');
    await expect(page.getByRole('heading', { name: 'Challenge Programs' })).toBeVisible();

    // -------------------------------------------------------------------------
    // 2. Manager A creates challenge and verifies In-Place Preview tab
    // -------------------------------------------------------------------------
    await page.getByRole('button', { name: /\+ create challenge/i }).first().click();
    await expect(page.getByText('Create a New Challenge')).toBeVisible();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

    await page.getByLabel(/program title/i).fill(challengeTitle);
    await page.getByLabel(/^category/i).selectOption('Productivity');
    await page.getByLabel(/start date/i).fill(`${currentYear}-${currentMonth}-01`);
    await page.getByLabel(/end date/i).fill(`${currentYear}-${currentMonth}-28`);
    await page.getByLabel(/activity 1 title/i).fill('Deep Work Session');

    // Switch to Preview tab inside the modal
    const previewTab = page.getByRole('tab', { name: 'Preview' });
    await expect(previewTab).toBeVisible();
    await previewTab.click();

    // Verify In-Place Preview banner & disabled join button (FR-S2-17, UI-S2-09)
    await expect(page.getByTestId('preview-mode-banner')).toBeVisible();
    const disabledJoinBtn = page.getByTestId('preview-mode-join-disabled');
    await expect(disabledJoinBtn).toBeVisible();
    await expect(disabledJoinBtn).toBeDisabled();
    await expect(disabledJoinBtn).toContainText('Preview Mode (Enrollment Disabled)');

    // Switch back to Edit tab and verify form state is preserved
    const editTab = page.getByRole('tab', { name: 'Edit' });
    await expect(editTab).toBeVisible();
    await editTab.click();
    await expect(page.getByLabel(/program title/i)).toHaveValue(challengeTitle);
    await expect(page.getByLabel(/activity 1 title/i)).toHaveValue('Deep Work Session');

    // Save as draft
    await page.getByRole('button', { name: /save as draft/i }).click();
    await expect(page.getByText(challengeTitle)).toBeVisible();
    await expect(page.getByText('DRAFT', { exact: true })).toBeVisible();

    // -------------------------------------------------------------------------
    // 3. Manager A exercises row View button to inspect read-only view
    // -------------------------------------------------------------------------
    const viewDraftBtn = page.getByRole('button', { name: /^view$/i }).first();
    await expect(viewDraftBtn).toBeVisible();
    await viewDraftBtn.click();

    await page.waitForURL('**/manager/challenges/**');
    const backToProgramsBtn = page.getByTestId('back-to-programs-btn');
    await expect(backToProgramsBtn).toBeVisible();
    await expect(backToProgramsBtn).toContainText('Back to Challenge Programs');
    await backToProgramsBtn.click();

    await page.waitForURL('**/manager');
    await expect(page.getByRole('heading', { name: 'Challenge Programs' })).toBeVisible();

    // -------------------------------------------------------------------------
    // 4. Manager A publishes challenge to web
    // -------------------------------------------------------------------------
    await page.getByRole('button', { name: /^publish$/i }).first().click();
    await page.getByRole('button', { name: /publish to web/i }).click();
    await expect(page.getByText('PUBLISHED', { exact: true })).toBeVisible();

    // Manager A logs out
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await page.waitForURL('**/login');

    // -------------------------------------------------------------------------
    // 5. Participant registers, joins challenge, and submits comment
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Participant Charlie');
    await page.getByLabel(/email address/i).fill(participantEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/participant/i).check();
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL('**/calendar');

    // Navigate to /challenges
    await page.goto('/challenges');
    await expect(page.getByRole('heading', { level: 1, name: 'Challenges Hub' })).toBeVisible();
    await expect(page.getByText(challengeTitle)).toBeVisible();

    // Open detail modal and join
    await page.getByRole('button', { name: new RegExp(`view details for ${challengeTitle}`, 'i') }).click();
    const joinModal = page.getByRole('dialog');
    await expect(joinModal).toBeVisible();

    const joinBtn = joinModal.getByRole('button', { name: 'Join Challenge' });
    await expect(joinBtn).toBeVisible();
    await joinBtn.click();
    await expect(joinModal.getByText(/successfully joined challenge/i)).toBeVisible();

    // Submit 5-star rating and comment
    const starBtn = joinModal.getByRole('button', { name: /rate 5 stars/i });
    await expect(starBtn).toBeVisible();
    await starBtn.click();

    const commentInput = joinModal.getByLabel(/comment content/i);
    await expect(commentInput).toBeVisible();
    await commentInput.fill('This deep focus routine really elevated my daily productivity!');
    await joinModal.getByRole('button', { name: /post comment/i }).click();
    await expect(joinModal.getByText('This deep focus routine really elevated my daily productivity!')).toBeVisible();

    // Participant logs out
    await page.getByRole('button', { name: /close modal/i }).click();
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await page.waitForURL('**/login');

    // -------------------------------------------------------------------------
    // 6. Manager B registers as a second Program Manager
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Manager Bob');
    await page.getByLabel(/email address/i).fill(managerBEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByLabel(/program manager/i).check();
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL('**/manager');

    // -------------------------------------------------------------------------
    // 7. Manager B explores Global Directory (/manager/challenges)
    // -------------------------------------------------------------------------
    await page.getByRole('link', { name: 'Directory' }).click();
    await page.waitForURL('**/manager/challenges');
    await expect(page.getByTestId('manager-directory-page')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Manager Challenges Directory' })).toBeVisible();

    // Search for Manager A's challenge
    const searchInput = page.getByTestId('directory-search-input');
    await searchInput.fill(challengeTitle);

    // Verify challenge appears in directory
    await expect(page.getByText(challengeTitle)).toBeVisible();
    await expect(page.getByText('Manager Alice')).toBeVisible();

    // Verify Manager B does NOT see "Your Program" on Manager A's challenge (BR-S2-10)
    const card = page.locator(`[data-testid^="directory-challenge-card-"]`).filter({ hasText: challengeTitle });
    await expect(card).toBeVisible();
    await expect(card.getByTestId('your-program-badge')).not.toBeVisible();

    // Click "View Challenge Details"
    await card.getByRole('button', { name: /view challenge details/i }).click();

    // -------------------------------------------------------------------------
    // 8. Manager B inspects Read-Only Detail View & Posts 1-Level Reply
    // -------------------------------------------------------------------------
    await page.waitForURL('**/manager/challenges/**');
    await expect(page.getByTestId('manager-challenge-detail-page')).toBeVisible();
    await expect(page.getByRole('heading', { name: challengeTitle })).toBeVisible();
    await expect(page.getByText('Deep Work Session')).toBeVisible();

    // Verify Read-Only Isolation (BR-S2-10): No Edit/Publish/Unpublish/Delete buttons
    await expect(page.getByRole('button', { name: /^edit challenge$/i })).not.toBeVisible();
    await expect(page.getByRole('button', { name: /^unpublish$/i })).not.toBeVisible();
    await expect(page.getByRole('button', { name: /^delete draft$/i })).not.toBeVisible();

    // Verify Participant Comment
    await expect(page.getByText('This deep focus routine really elevated my daily productivity!')).toBeVisible();

    // Manager B replies to Participant Comment (API-S2-09, BR-S2-09)
    const replyBtn = page.getByRole('button', { name: /reply as manager/i }).first();
    await expect(replyBtn).toBeVisible();
    await replyBtn.click();

    const replyTextarea = page.getByPlaceholder(/write a helpful response/i);
    await expect(replyTextarea).toBeVisible();
    await replyTextarea.fill('Delighted to hear that Charlie! Keep crushing your deep work goals.');

    await page.getByRole('button', { name: /post reply/i }).click();
    await expect(page.getByText('Delighted to hear that Charlie! Keep crushing your deep work goals.')).toBeVisible();
    await expect(page.getByText('Manager Bob')).toBeVisible();

    // Navigate back to Directory via Back button
    const backToDirBtn = page.getByTestId('back-to-directory-btn');
    await expect(backToDirBtn).toBeVisible();
    await expect(backToDirBtn).toContainText('Back to Directory');
    await backToDirBtn.click();
    await page.waitForURL('**/manager/challenges');

    // -------------------------------------------------------------------------
    // 9. Manager B visits Analytics Dashboard (/manager/dashboard)
    // -------------------------------------------------------------------------
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.waitForURL('**/manager/dashboard');
    await expect(page.getByTestId('manager-dashboard')).toBeVisible();

    // Verify KPI Cards (API-S2-10, FR-S2-15)
    await expect(page.getByTestId('kpi-published-challenges')).toBeVisible();
    await expect(page.getByTestId('kpi-active-enrollments')).toBeVisible();

    // Verify Most Popular Challenges panel contains ranked entries
    const popularSection = page.getByTestId('popular-challenges-section');
    await expect(popularSection).toBeVisible();

    // Exercise View button from Popular Challenges table
    const popularRow = popularSection.locator('tbody tr').first();
    await expect(popularRow).toBeVisible();
    await popularRow.getByRole('button', { name: 'View' }).click();

    // Verify arriving with from=dashboard gives "Back to Dashboard" button
    await page.waitForURL('**/manager/challenges/**');
    const backToDashBtn = page.getByTestId('back-to-dashboard-btn');
    await expect(backToDashBtn).toBeVisible();
    await expect(backToDashBtn).toContainText('Back to Dashboard');
    await backToDashBtn.click();

    // Successfully returned to dashboard
    await page.waitForURL('**/manager/dashboard');
    await expect(page.getByTestId('manager-dashboard')).toBeVisible();

    // Verify Top Categories breakdown includes Productivity
    const categoriesSection = page.getByTestId('top-categories-section');
    await expect(categoriesSection).toBeVisible();
    await expect(categoriesSection.getByText('Productivity')).toBeVisible();
  });
});
