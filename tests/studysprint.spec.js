import { expect, test } from '@playwright/test';

function localISO(offsetDays = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

test.describe('StudySprint MVP Verification', () => {
  test('F1-F6 end-to-end: empty state, validation, add, persistence, edit, delete, filters, 7-day math, alerts, and responsive viewports', async ({
    page,
  }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // 1. Empty state & initial default goal
    await expect(page.getByRole('heading', { name: 'Study Overview' })).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('0m');
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('14h');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('No ratings yet');
    await expect(page.getByText('No study history yet')).toBeVisible();

    // 2. Navigate to Study Logger & verify validation (blank, invalid date, non-positive minutes)
    await page.getByRole('button', { name: 'Study Logger' }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Topic is required.')).toBeVisible();
    await expect(page.getByText('Minutes studied is required.')).toBeVisible();

    // Invalid / future date check
    await page.locator('#session-date').fill(localISO(2));
    await page.locator('#session-topic').fill('Future Test Topic');
    await page.locator('#session-minutes').fill('30');
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Study date cannot be in the future.')).toBeVisible();

    // Non-positive minutes check
    await page.locator('#session-date').fill(localISO(0));
    await page.locator('#session-minutes').fill('0');
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Minutes must be between 1 and 1440.')).toBeVisible();

    // 3. F1: Add valid session today (Mathematics, 120m, confidence 4)
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Linear Equations Practice');
    await page.locator('#session-minutes').fill('120');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    await expect(page.getByText(/Logged 120m for Mathematics/i)).toBeVisible();
    // Form reset check
    await expect(page.locator('#session-topic')).toHaveValue('');
    await expect(page.locator('#session-minutes')).toHaveValue('');

    // Duplicate prevention check
    await page.locator('#session-date').fill(localISO(0));
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Linear Equations Practice');
    await page.locator('#session-minutes').fill('120');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText(/already exists/i)).toBeVisible();

    // Add Science session 4 days ago (within 7-day window, triggers neglected-subject alert!)
    await page.locator('#session-date').fill(localISO(-4));
    await page.locator('#session-subject').selectOption('Science');
    await page.locator('#session-topic').fill('Acids Bases and Salts');
    await page.locator('#session-minutes').fill('60');
    await page.getByRole('radio', { name: /2\s*Low/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText(/Logged 60m for Science/i)).toBeVisible();

    // Add an older session 10 days ago (OUTSIDE 7-day window — should NOT count toward last 7 days total)
    await page.locator('#session-date').fill(localISO(-10));
    await page.locator('#session-subject').selectOption('English');
    await page.locator('#session-topic').fill('Old Essay Drill');
    await page.locator('#session-minutes').fill('180');
    await page.getByRole('radio', { name: /5\s*Strong/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText(/Logged 180m for English/i)).toBeVisible();

    // 4. F2: Refresh persistence check
    await page.reload();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('3h');
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('11h');
    await expect(page.getByTestId('kpi-sessions-count')).toHaveText('2');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('Science');

    // F6: Alerts check (Neglected Science 4 days + weekly target remaining)
    await expect(page.getByText("You haven't studied Science for 4 days.")).toBeVisible();
    await expect(page.getByText("You're 11 hours short of this week's 14h target.")).toBeVisible();

    // 5. F5: Update weekly goal in Settings (14 -> 10 hours) and verify immediate recalculation
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('#weekly-goal-hours').fill('10');
    await page.getByRole('button', { name: 'Save Goal' }).click();
    await expect(page.getByText('Weekly study goal updated to 10 hours.')).toBeVisible();

    await page.getByRole('button', { name: 'Overview' }).click();
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('7h');
    await expect(page.getByText("You're 7 hours short of this week's 10h target.")).toBeVisible();

    // 6. F4 & F3: History search, subject filter, date filter, clear filters, edit & delete
    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Showing 3 of 3 sessions')).toBeVisible();

    await page.locator('#history-search').fill('Acids');
    await expect(page.getByText('Showing 1 of 3 sessions')).toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByText('Showing 3 of 3 sessions')).toBeVisible();

    await page.locator('#history-subject-filter').selectOption('English');
    await expect(page.getByText('Showing 1 of 3 sessions')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();

    await page.getByRole('button', { name: 'Last 7 days' }).click();
    await expect(page.getByText('Showing 2 of 3 sessions')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();

    // Edit Science session from 60m to 120m
    await page.getByRole('button', { name: 'Edit Acids Bases and Salts' }).click();
    await page.locator('[id^="edit-minutes-"]').fill('120');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Total in current view: 7h')).toBeVisible();

    // Delete English session (requires confirmation)
    await page.getByRole('button', { name: 'Delete Old Essay Drill' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Session' }).click();
    await expect(page.getByText('Showing 2 of 2 sessions')).toBeVisible();

    // Verify Analytics & Revision Centre load cleanly
    await page.getByRole('button', { name: 'Analytics' }).click();
    await expect(page.getByRole('heading', { name: 'Study Analytics' })).toBeVisible();
    await page.getByRole('button', { name: 'Revision Centre' }).click();
    await expect(page.getByRole('heading', { name: 'Revision Centre' })).toBeVisible();

    // 7. Corrupted localStorage graceful recovery test
    await page.evaluate(() => {
      window.localStorage.setItem('studysprint_sessions_v1', '{broken-json');
    });
    await page.reload();
    await expect(page.getByText(/corrupted or unreadable data/i)).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('0m');

    // 8. Responsive viewports check (320px, 375px, 390px, 768px tablet)
    for (const vp of [
      { width: 320, height: 640 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(100);
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasHorizontalOverflow).toBeFalsy();
    }

    // Mobile navigation check at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator('.mobile-bottom-nav').getByRole('button', { name: 'Log' }).click();
    await expect(page.getByRole('heading', { name: 'Study Logger' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
