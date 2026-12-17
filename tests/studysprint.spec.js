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

test.describe('StudySprint Competitive Platform Verification', () => {
  test('F1-F6 + Competition Arena + Leaderboards + Challenges + Achievements + My Learning + Responsive', async ({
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

    // 1. Empty state & Overview command centre
    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('0m');
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('14h');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('No ratings yet');
    await expect(page.getByText('No study history yet')).toBeVisible();

    // Test AI Study Strategist
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await expect(page.getByText(/Priority Catch-Up|Core Focus/i)).toBeVisible();

    // Test Sign Up + Student Profile Onboarding flow
    await page.getByRole('button', { name: 'Personalize Profile / Sign In' }).click();
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.locator('#auth-signup-name').fill('Rohan Verma');
    await page.locator('#auth-signup-email').fill('rohan@example.com');
    await page.locator('#auth-signup-password').fill('secret123');
    await page.getByRole('button', { name: 'Create & Personalize' }).click();
    await page.locator('#onb-school').fill('National Public School');
    await page.getByRole('button', { name: 'Save Profile & Start Studying' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back, Rohan Verma' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign Out' }).click();

    // 2. Navigate to Study Sessions & verify validation
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Topic is required.')).toBeVisible();
    await expect(page.getByText('Minutes studied is required.')).toBeVisible();

    // Future date rejection
    await page.locator('#session-date').fill(localISO(2));
    await page.locator('#session-topic').fill('Future Test Topic');
    await page.locator('#session-minutes').fill('30');
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Study date cannot be in the future.')).toBeVisible();

    // Non-positive minutes rejection
    await page.locator('#session-date').fill(localISO(0));
    await page.locator('#session-minutes').fill('0');
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Minutes must be between 1 and 1440.')).toBeVisible();

    // 3. F1: Add valid session today (Mathematics, 120m, confidence 4) -> unlocks First Step & Deep Focus achievements
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Linear Equations Practice');
    await page.locator('#session-minutes').fill('120');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    await expect(page.getByText(/Logged 120m for Mathematics/i)).toBeVisible();
    await expect(page.getByText(/Achievement Unlocked:/i)).toBeVisible();
    await expect(page.locator('#session-topic')).toHaveValue('');

    // Duplicate prevention
    await page.locator('#session-date').fill(localISO(0));
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Linear Equations Practice');
    await page.locator('#session-minutes').fill('120');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText(/already exists/i)).toBeVisible();

    // Add Science session 4 days ago (triggers neglected alert + weakest subject)
    await page.locator('#session-date').fill(localISO(-4));
    await page.locator('#session-subject').selectOption('Science');
    await page.locator('#session-topic').fill('Acids Bases and Salts');
    await page.locator('#session-minutes').fill('60');
    await page.getByRole('radio', { name: /2\s*Low/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    // Add session 10 days ago (outside 7-day rolling window)
    await page.locator('#session-date').fill(localISO(-10));
    await page.locator('#session-subject').selectOption('English');
    await page.locator('#session-topic').fill('Old Essay Drill');
    await page.locator('#session-minutes').fill('180');
    await page.getByRole('radio', { name: /5\s*Strong/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    // 4. F2: Persistence across reload
    await page.reload();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('3h');
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('11h');
    await expect(page.getByTestId('kpi-sessions-count')).toHaveText('2');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('Science');

    // F6: Dynamic smart alerts
    await expect(page.getByText("You haven't studied Science for 4 days.")).toBeVisible();
    await expect(page.getByText("You're 11 hours short of this week's 14h target.")).toBeVisible();

    // 5. F5: Update weekly goal & profile in Settings
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('#student-name-input').fill('Priya Test');
    await page.getByRole('button', { name: 'Save Profile' }).click();
    await expect(page.getByText('Profile preferences saved.')).toBeVisible();

    await page.locator('#weekly-goal-hours').fill('10');
    await page.getByRole('button', { name: 'Save Goal' }).click();
    await expect(page.getByText('Weekly study goal updated to 10 hours.')).toBeVisible();

    await page.getByRole('button', { name: 'Overview' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back, Priya Test' })).toBeVisible();
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('7h');

    // 6. F4 & F3: Search, filters, edit, delete in Study Sessions
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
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

    // Delete English session with confirmation
    await page.getByRole('button', { name: 'Delete Old Essay Drill' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Session' }).click();
    await expect(page.getByText('Showing 2 of 2 sessions')).toBeVisible();

    // 7. Navigate all remaining modules: My Learning, Analytics, Competition Arena, Leaderboards, Challenges, Achievements
    await page.getByRole('button', { name: 'My Learning' }).click();
    await expect(page.getByRole('heading', { name: 'My Learning' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recovery Mode' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What-If Schedule Simulator' })).toBeVisible();

    await page.locator('.sidebar').getByRole('button', { name: 'Analytics', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Study Analytics' })).toBeVisible();

    await page.locator('.sidebar').getByRole('button', { name: 'Competition Arena', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Competition Arena' })).toBeVisible();
    await expect(page.getByText('Demonstration Mode · Fictional Competitors')).toBeVisible();

    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Leaderboards' })).toBeVisible();
    await expect(page.getByText('Priya Test (You)').first()).toBeVisible();

    await page.locator('.sidebar').getByRole('button', { name: 'Challenges', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Challenges' })).toBeVisible();

    await page.locator('.sidebar').getByRole('button', { name: 'Achievements', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Achievements' })).toBeVisible();

    // 8. Corrupted localStorage graceful recovery
    await page.evaluate(() => {
      window.localStorage.setItem('studysprint_sessions_v1', '{broken-json');
    });
    await page.reload();
    await expect(page.getByText(/corrupted or unreadable data/i)).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('0m');

    // 9. Responsive checks (320px, 375px, 390px, 768px)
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

    // Mobile drawer + bottom nav check at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator('.mobile-bottom-nav').getByRole('button', { name: 'More' }).click();
    await page.locator('.mobile-drawer').getByRole('button', { name: 'Leaderboards' }).click();
    await expect(page.getByRole('heading', { name: 'Leaderboards' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
