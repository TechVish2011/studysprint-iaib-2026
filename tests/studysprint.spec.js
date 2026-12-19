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

test('sign-in controls reflect whether Firebase is configured', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('studysprint_intro_seen', '1'));
  await page.goto('/');

  const configNotice = page.getByRole('alert').filter({
    hasText: 'Secure account sign-in is not configured for this deployment.',
  });
  const signUpButton = page.getByRole('button', { name: 'Create Account & Personalize' });

  if (await configNotice.isVisible()) {
    await expect(signUpButton).toBeDisabled();
  } else {
    await expect(signUpButton).toBeEnabled();
  }
});

test.describe('StudySprint Full Platform Verification', () => {
  test.skip(
    process.env.STUDYSPRINT_E2E_FIREBASE_TEST !== 'true',
    'Requires an explicitly configured Firebase test project; never run against production.'
  );

  test('Login gate, Landing Page, Onboarding, F1-F6, Diary & Tasks, AI Bots, Real-User Leaderboard, Tutorial & Responsive', async ({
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

    // 0. 4-Step Intro Flow: Edit -> StudySprint Brand -> Tutorial (Watch or Skip) -> Login Page
    await expect(page.getByRole('region', { name: 'StudySprint Welcome Experience' })).toBeVisible();
    await page.getByRole('button', { name: /Continue to StudySprint/i }).click();
    await expect(page.getByRole('heading', { name: 'StudySprint' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: /Watch the quick tutorial or jump straight to login/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Skip to Login/i }).first().click();

    // 1. Strict Login Gate on Landing Page + Micro-Demo
    await expect(
      page.getByRole('heading', { name: /Study Smarter\. Track Progress\. Dominate Academics\./i })
    ).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveCount(0);

    // 2. Create Student Account -> Student Profile Onboarding
    await page.locator('#landing-name').fill('Priya Sharma');
    await page.locator('#landing-email').fill('priya@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();

    await expect(page.getByRole('heading', { name: 'Personalize Your Study Profile' })).toBeVisible();
    await page.locator('#onb-school').fill('National Public School');
    await page.getByRole('button', { name: /Save Profile/i }).click();

    // 3. Overview Empty State (no demo sessions!) & AI Bots
    await expect(page.getByRole('heading', { name: 'Welcome back, Priya Sharma' })).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('0m');
    await expect(page.getByTestId('kpi-remaining-time')).toHaveText('14h');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('No ratings yet');
    await expect(page.getByText(/Load Demo/i)).toHaveCount(0);

    await page.getByRole('tab', { name: 'Exam Strategist Bot' }).click();
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await expect(page.getByText(/Priority Catch-Up|Core Focus/i)).toBeVisible();

    // 4. Interactive Tutorial & Button Explainer Mode
    await page.locator('.sidebar').getByRole('button', { name: /Tutorial & Video/i }).click();
    await expect(page.getByRole('heading', { name: /Interactive Tutorial/i })).toBeVisible();
    await page.getByRole('button', { name: 'Activate Hover Button Explainer' }).click();
    await expect(page.getByText(/Button Explainer:/i)).toBeVisible();
    await page.getByRole('button', { name: 'Exit Explain Mode' }).click();

    // 5. Diary & Task Manager + Kanban toggle
    await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
    await page.locator('#task-title-input').fill('Finish Trigonometry Sheet');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await expect(page.getByText('Finish Trigonometry Sheet')).toBeVisible();
    await page.getByRole('button', { name: 'Kanban Board' }).click();
    await expect(page.getByText('To Do (1)')).toBeVisible();
    await page.getByRole('button', { name: 'List View' }).click();
    await page.getByRole('button', { name: 'Complete Finish Trigonometry Sheet' }).click();

    await page.locator('#diary-note').fill('Solved 20 problems with strong focus.');
    await page.getByRole('button', { name: 'Save Diary Entry' }).click();
    await expect(page.getByText('Solved 20 problems with strong focus.')).toBeVisible();

    // 5b. My Learning -> Flashcards SM-2 review
    await page.locator('.sidebar').getByRole('button', { name: /^My Learning/i }).click();
    await page.locator('#fc-front').fill('What is Newton second law?');
    await page.locator('#fc-back').fill('F = m * a');
    await page.getByRole('button', { name: 'Add Card' }).click();
    await expect(page.getByText('What is Newton second law?')).toBeVisible();
    await page.getByRole('button', { name: 'Reveal Answer' }).click();
    await page.getByRole('button', { name: 'Good' }).click();
    await expect(page.getByText('All Caught Up')).toBeVisible();

    // 6. F1: Study Sessions validation, add, duplicate prevention
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Topic is required.')).toBeVisible();

    await page.locator('#session-date').fill(localISO(2));
    await page.locator('#session-topic').fill('Future Test');
    await page.locator('#session-minutes').fill('30');
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText('Study date cannot be in the future.')).toBeVisible();

    await page.locator('#session-date').fill(localISO(0));
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Linear Equations Practice');
    await page.locator('#session-minutes').fill('120');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await expect(page.getByText(/Logged 120m for Mathematics/i)).toBeVisible();

    // Science 4 days ago -> triggers neglected alert + weakest subject
    await page.locator('#session-date').fill(localISO(-4));
    await page.locator('#session-subject').selectOption('Science');
    await page.locator('#session-topic').fill('Acids Bases and Salts');
    await page.locator('#session-minutes').fill('60');
    await page.getByRole('radio', { name: /2\s*Low/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    // Session 10 days ago (outside rolling 7-day window)
    await page.locator('#session-date').fill(localISO(-10));
    await page.locator('#session-subject').selectOption('English');
    await page.locator('#session-topic').fill('Old Essay Drill');
    await page.locator('#session-minutes').fill('180');
    await page.getByRole('radio', { name: /5\s*Strong/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    // 7. F2 & F6: Persistence across reload & dynamic alerts
    await page.reload();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveText('3h');
    await expect(page.getByTestId('kpi-weakest-subject')).toHaveText('Science');
    await expect(page.getByText("You haven't studied Science for 4 days.")).toBeVisible();
    await expect(page.getByText("You're 11 hours short of this week's 14h target.")).toBeVisible();

    // 8. F5: Update Weekly Goal
    await page.locator('.sidebar').getByRole('button', { name: 'Settings', exact: true }).click();
    await page.locator('#weekly-goal-hours').fill('10');
    await page.getByRole('button', { name: 'Save Goal' }).click();
    await expect(page.getByText('Weekly study goal updated to 10 hours.')).toBeVisible();

    // 9. F3 & F4: Search, filters, edit, delete
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.locator('#history-search').fill('Acids');
    await expect(page.getByText('Showing 1 of 3 sessions')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();

    await page.getByRole('button', { name: 'Edit Acids Bases and Salts' }).click();
    await page.locator('[id^="edit-minutes-"]').fill('120');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Total in current view: 7h')).toBeVisible();

    await page.getByRole('button', { name: 'Delete Old Essay Drill' }).click();
    await page.getByRole('button', { name: 'Delete Session' }).click();
    await expect(page.getByText('Showing 2 of 2 sessions')).toBeVisible();

    // 10. Real-user Leaderboard check (no fictional names!)
    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await expect(page.getByText('Priya Sharma (You)').first()).toBeVisible();
    await expect(page.getByText('Aarav Mehta')).toHaveCount(0);

    // 11. Responsive viewports check (320px, 375px, 390px, 768px)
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

    // 12. Sign Out returns to Login Gate
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('.sidebar').getByRole('button', { name: 'Sign Out' }).click();
    await expect(
      page.getByRole('heading', { name: /Study Smarter\. Track Progress\. Dominate Academics\./i })
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
