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

test('syncs private records across devices and honors signup sharing and withdrawal', async ({ browser }) => {
  test.skip(process.env.VITE_STUDYSPRINT_EMULATORS !== '1', 'Requires local Firebase emulators');
  test.setTimeout(90000);
  const devices = await Promise.all(Array.from({ length: 3 }, () => browser.newContext()));
  const [first, second, peer] = await Promise.all(devices.map((device) => device.newPage()));
  await first.addInitScript(() => {
    const date = new Date();
    const records = [{
      id: 'android-focus-12345678-1234-1234-1234-123456789abc',
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
      minutes: 25,
    }];
    window.StudySprintSprints = {
      postMessage(message) {
        const command = JSON.parse(message);
        const outgoing = command.action === 'acknowledge' ? [] : records;
        setTimeout(() => this.onmessage?.({ data: JSON.stringify(outgoing) }), 0);
      },
    };
  });
  const suffix = Date.now();
  const ownerEmail = `owner-${suffix}@example.test`;
  const peerEmail = `peer-${suffix}@example.test`;
  const nav = (page, name) => page.locator('.sidebar').getByRole('button', { name, exact: true }).click();
  const sharing = (page) => page.getByRole('checkbox', { name: 'Share my leaderboard profile' });
  const podium = (page) => page.getByLabel('Top three podium');
  const signIn = async (page, email, name, shareOnSignup = true) => {
    await page.goto('/?skipIntro=1');
    if (name) {
      await page.locator('#landing-name').fill(name);
      const signupSharing = page.getByRole('checkbox', { name: 'Share on the leaderboard for new accounts' });
      await expect(signupSharing).toBeChecked();
      if (!shareOnSignup) await signupSharing.uncheck();
    } else await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.locator('#landing-email').fill(email);
    await page.locator('#landing-password').fill('emulator-test-password');
    await page.getByRole('button', { name: name ? 'Create Account & Personalize' : 'Sign In to Dashboard' }).click();
    if (name) await page.getByRole('button', { name: 'Close modal' }).click();
  };
  const addTask = async (page, title) => {
    await page.locator('#task-title-input').fill(title);
    await page.getByRole('button', { name: 'Add Task' }).click();
  };

  try {
    await Promise.all([signIn(first, ownerEmail, 'Owner Student'), signIn(peer, peerEmail, 'Peer Student', false)]);
    await signIn(second, ownerEmail);
    await Promise.all([first, second, peer].map((page) => nav(page, 'Diary & Tasks')));
    await first.locator('#diary-note').fill('Owner private study note');
    await first.getByRole('button', { name: 'Save Diary Entry' }).click();
    await expect(second.getByText('Owner private study note')).toBeVisible();
    await expect(peer.getByText('Owner private study note')).toHaveCount(0);
    await Promise.all([addTask(first, 'Task from device one'), addTask(second, 'Task from device two')]);
    await expect(first.getByText('Task from device two')).toBeVisible();
    await expect(second.getByText('Task from device one')).toBeVisible();

    await first.getByRole('button', { name: 'Sync Android sessions' }).click();
    await expect(first.getByText('Android focus sessions synced to this account.')).toBeVisible();
    await nav(second, 'Study Sessions');
    await expect(second.locator('.data-table').getByText('Android focus sprint', { exact: true })).toHaveCount(1);
    await first.reload();
    await first.getByRole('button', { name: 'Sync Android sessions' }).click();
    await expect(first.getByText('Android focus sessions synced to this account.')).toBeVisible();
    await expect(second.locator('.data-table').getByText('Android focus sprint', { exact: true })).toHaveCount(1);

    await nav(peer, 'Leaderboards');
    await expect(peer.getByText('1 student shares scores.')).toBeVisible();
    await expect(podium(peer).getByText('Owner Student')).toBeVisible();
    await expect(podium(peer).getByText('Peer Student (You)')).toHaveCount(0);
    await nav(first, 'Settings');
    await expect(first.getByRole('heading', { name: 'Exam Countdown (Optional)' })).toBeVisible();
    await expect(first.getByRole('heading', { name: 'Account Storage' })).toHaveCount(0);
    await expect(sharing(first)).toBeChecked();
    await nav(peer, 'Settings');
    await expect(sharing(peer)).not.toBeChecked();
    await sharing(peer).click();
    await nav(peer, 'Leaderboards');
    await expect(peer.getByText('2 students share scores.')).toBeVisible();
    await expect(podium(peer).getByText('Peer Student (You)')).toBeVisible();

    await nav(second, 'Settings');
    await expect(sharing(second)).toBeChecked();
    await sharing(second).click();
    await expect(podium(peer).getByText('Owner Student')).toHaveCount(0);
    await expect(peer.getByText('1 student shares scores.')).toBeVisible();
    await expect(sharing(first)).not.toBeChecked();
    await first.reload();
    await nav(first, 'Settings');
    await expect(sharing(first)).toBeEnabled();
    await expect(sharing(first)).not.toBeChecked();
  } finally {
    await Promise.all(devices.map((device) => device.close()));
  }
});

test('keeps private diary data isolated when switching local accounts', async ({ page }) => {
  test.skip(process.env.VITE_STUDYSPRINT_EMULATORS === '1', 'Requires local account fallback');
  await page.addInitScript(() => {
    if (sessionStorage.getItem('studysprint_isolation_seeded')) return;
    sessionStorage.setItem('studysprint_isolation_seeded', '1');
    localStorage.setItem('studysprint_active_user_v1', JSON.stringify({
      id: 'isolation-a', name: 'First Student', email: 'first@example.test',
    }));
  });
  await page.goto('/?skipIntro=1');
  await expect(page.getByRole('heading', { name: 'Welcome back, First Student' })).toBeVisible();
  const diary = () => page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true });
  await diary().click();
  await page.locator('#diary-note').fill('Private note for the first account');
  await page.getByRole('button', { name: 'Save Diary Entry' }).click();
  await expect(page.getByText('Private note for the first account')).toBeVisible();
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page.getByRole('button', { name: 'Create Account & Personalize' })).toBeVisible();

  await page.locator('#landing-name').fill('Second Student');
  await page.locator('#landing-email').fill('second@example.test');
  await page.locator('#landing-password').fill('local-test-password');
  await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back, Second Student' })).toBeVisible();
  await page.getByRole('button', { name: 'Close modal' }).click();
  await diary().click();
  await expect(page.getByText('Private note for the first account')).toHaveCount(0);
  const stored = await page.evaluate(() => {
    const second = JSON.parse(localStorage.getItem('studysprint_active_user_v1')).id;
    return {
      first: JSON.parse(localStorage.getItem('studysprint_diary_isolation-a')),
      second: JSON.parse(localStorage.getItem(`studysprint_diary_${second}`)),
    };
  });
  expect(stored.first).toHaveLength(1);
  expect(stored.second).toEqual([]);
});

test.describe('StudySprint Full Platform Verification', () => {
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
      page.getByRole('heading', { name: /Study Smarter\. Track Proof\. Dominate Exams\./i })
    ).toBeVisible();
    await expect(page.getByTestId('kpi-weekly-total')).toHaveCount(0);

    // 2. Create Student Account -> Student Profile Onboarding
    await page.locator('#landing-name').fill('Priya Sharma');
    await page.locator('#landing-email').fill('priya@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();

    await expect(page.getByRole('heading', { name: 'Personalize StudySprint (1/2)' })).toBeVisible();
    await expect(page.locator('#onb-track')).toContainText('Class 6–8 (Middle School)');
    await page.locator('#onb-school').fill('National Public School');
    await page.getByRole('button', { name: 'Next: Customize Plan' }).click();
    await page.getByRole('button', { name: 'Build My Daily Plan' }).click();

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
    await expect(page.getByRole('heading', { name: 'No shared scores to display' })).toBeVisible();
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
      page.getByRole('heading', { name: /Study Smarter\. Track Proof\. Dominate Exams\./i })
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
