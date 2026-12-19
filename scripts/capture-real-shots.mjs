import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const OG_PATH = path.resolve('public/og-preview.png');

fs.rmSync(SHOTS_DIR, { recursive: true, force: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function isoOffset(days) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function seedRichStudentData(page, userId) {
  const sessions = [
    { id: 's1', date: isoOffset(0), subject: 'Physics', topic: 'Electrostatics & Gauss Law', minutes: 75, confidence: 4 },
    { id: 's2', date: isoOffset(0), subject: 'Mathematics', topic: 'Integration by Parts', minutes: 60, confidence: 3 },
    { id: 's3', date: isoOffset(-1), subject: 'Chemistry', topic: 'Organic Reaction Mechanisms', minutes: 55, confidence: 2 },
    { id: 's4', date: isoOffset(-1), subject: 'Physics', topic: 'Rotational Motion Problems', minutes: 50, confidence: 4 },
    { id: 's5', date: isoOffset(-2), subject: 'Mathematics', topic: 'Differential Equations', minutes: 80, confidence: 5 },
    { id: 's6', date: isoOffset(-3), subject: 'English', topic: 'Essay Structure & Rhetoric', minutes: 40, confidence: 5 },
    { id: 's7', date: isoOffset(-4), subject: 'Computer Science', topic: 'Dynamic Programming Graphs', minutes: 90, confidence: 4 },
    { id: 's8', date: isoOffset(-5), subject: 'Chemistry', topic: 'Chemical Equilibrium PYQs', minutes: 45, confidence: 2 },
    { id: 's9', date: isoOffset(-6), subject: 'Mathematics', topic: 'Matrices & Determinants', minutes: 65, confidence: 4 },
    { id: 's10', date: isoOffset(-8), subject: 'Physics', topic: 'Work Energy & Power', minutes: 55, confidence: 4 },
    { id: 's11', date: isoOffset(-10), subject: 'Computer Science', topic: 'Binary Trees & Traversals', minutes: 70, confidence: 5 },
    { id: 's12', date: isoOffset(-12), subject: 'Physics', topic: 'Thermodynamics Cycles', minutes: 50, confidence: 3 },
    { id: 's13', date: isoOffset(-16), subject: 'Mathematics', topic: 'Vectors & 3D Geometry', minutes: 60, confidence: 4 },
    { id: 's14', date: isoOffset(-21), subject: 'Chemistry', topic: 'Periodic Trends Notes', minutes: 45, confidence: 3 },
    { id: 's15', date: isoOffset(-26), subject: 'English', topic: 'Literature Annotations', minutes: 35, confidence: 4 },
    { id: 's16', date: isoOffset(-34), subject: 'Physics', topic: 'Wave Optics Derivations', minutes: 70, confidence: 4 },
  ].map((s) => ({ ...s, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));

  const tasks = [
    { id: 't1', title: 'Complete 20 Electrostatics numericals', subject: 'Physics', priority: 'High', dueDate: isoOffset(1), completed: false, status: 'doing' },
    { id: 't2', title: 'Revise Aldehyde & Ketone mechanisms', subject: 'Chemistry', priority: 'High', dueDate: isoOffset(0), completed: false, status: 'todo' },
    { id: 't3', title: 'Solve 2025 Calculus PYQ paper', subject: 'Mathematics', priority: 'Medium', dueDate: isoOffset(2), completed: false, status: 'todo' },
    { id: 't4', title: 'Review DP memoization notes', subject: 'Computer Science', priority: 'Low', dueDate: isoOffset(0), completed: true, status: 'done' },
  ];

  const diary = [
    {
      id: 'd1',
      date: isoOffset(0),
      mood: 'Focused',
      note: 'Blocked Instagram and YouTube with Focus Shield for 60 minutes — finished Gauss Law without picking up my phone once.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'd2',
      date: isoOffset(-1),
      mood: 'Tired',
      note: 'Organic mechanisms felt dense today. Need 25m flashcard revision tomorrow morning.',
      createdAt: new Date().toISOString(),
    },
  ];

  const flashcards = [
    {
      id: 'fc1',
      subject: 'Physics',
      front: 'State Gauss’s Law for Electrostatics.',
      back: 'Total electric flux through any closed surface equals Q_enclosed / ε₀.',
      repetitions: 1,
      intervalDays: 1,
      easeFactor: 2.5,
      dueDate: isoOffset(0),
    },
    {
      id: 'fc2',
      subject: 'Chemistry',
      front: 'What does Tollens’ reagent distinguish?',
      back: 'Aldehydes (silver mirror) from ketones (no reaction).',
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      dueDate: isoOffset(0),
    },
  ];

  const settings = {
    studentName: 'Aarav Mehta',
    schoolName: 'Delhi Public School',
    academicTrack: 'Class 11–12 (Senior Secondary)',
    weeklyGoalHours: 14,
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Computer Science', 'English', 'Other'],
    examCountdown: { title: 'Board Finals 2027', date: isoOffset(42) },
  };

  // Add a couple of peer accounts so Leaderboard looks authentically populated in screenshots
  const peerUsers = [
    { id: 'peer_1', name: 'Ananya Verma', email: 'ananya.preview@example.com', provider: 'email', passwordHash: 'x', createdAt: new Date().toISOString() },
    { id: 'peer_2', name: 'Kabir Nair', email: 'kabir.preview@example.com', provider: 'email', passwordHash: 'x', createdAt: new Date().toISOString() },
  ];

  await page.evaluate(
    ({ uid, sessions, tasks, diary, flashcards, settings, peerUsers }) => {
      window.localStorage.setItem(`studysprint_sessions_${uid}`, JSON.stringify(sessions));
      window.localStorage.setItem(`studysprint_tasks_${uid}`, JSON.stringify(tasks));
      window.localStorage.setItem(`studysprint_diary_${uid}`, JSON.stringify(diary));
      window.localStorage.setItem(`studysprint_flashcards_${uid}`, JSON.stringify(flashcards));
      window.localStorage.setItem(`studysprint_settings_${uid}`, JSON.stringify({ ...settings, onboardingCompleted: true }));
      window.localStorage.setItem('studysprint_shield_streak', '5');

      const rawUsers = window.localStorage.getItem('studysprint_users_v1');
      const existing = rawUsers ? JSON.parse(rawUsers) : [];
      const merged = [...existing, ...peerUsers.filter((p) => !existing.some((e) => e.id === p.id))];
      window.localStorage.setItem('studysprint_users_v1', JSON.stringify(merged));

      // Give peer users real sessions so leaderboard shows honest relative rankings
      window.localStorage.setItem(
        'studysprint_sessions_peer_1',
        JSON.stringify([
          { id: 'p1s1', date: sessions[0].date, subject: 'Physics', topic: 'Optics', minutes: 90, confidence: 5, createdAt: sessions[0].createdAt, updatedAt: sessions[0].updatedAt },
          { id: 'p1s2', date: sessions[2].date, subject: 'Chemistry', topic: 'Kinetics', minutes: 75, confidence: 4, createdAt: sessions[0].createdAt, updatedAt: sessions[0].updatedAt },
          { id: 'p1s3', date: sessions[4].date, subject: 'Mathematics', topic: 'Matrices', minutes: 60, confidence: 5, createdAt: sessions[0].createdAt, updatedAt: sessions[0].updatedAt },
        ])
      );
      window.localStorage.setItem(
        'studysprint_settings_peer_1',
        JSON.stringify({ studentName: 'Ananya Verma', schoolName: 'National Public School', weeklyGoalHours: 16, subjects: ['Physics', 'Chemistry', 'Mathematics'] })
      );
      window.localStorage.setItem(
        'studysprint_sessions_peer_2',
        JSON.stringify([
          { id: 'p2s1', date: sessions[2].date, subject: 'Mathematics', topic: 'Vectors', minutes: 60, confidence: 4, createdAt: sessions[0].createdAt, updatedAt: sessions[0].updatedAt },
        ])
      );
      window.localStorage.setItem(
        'studysprint_settings_peer_2',
        JSON.stringify({ studentName: 'Kabir Nair', schoolName: 'Kendriya Vidyalaya', weeklyGoalHours: 12, subjects: ['Mathematics', 'Physics'] })
      );
    },
    { uid: userId, sessions, tasks, diary, flashcards, settings, peerUsers }
  );
}

async function main() {
  const preview = spawn('npm.cmd', ['run', 'preview', '--', '--port', '4179', '--host', '127.0.0.1'], {
    stdio: 'ignore',
    shell: true,
  });
  await new Promise((r) => setTimeout(r, 2500));

  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    // Desktop 1280x720 captures
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
    const page = await ctx.newPage();
    page.on('dialog', (dialog) => dialog.accept());

    // 1. Split-screen Intro
    await page.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS_DIR, '01_intro_split.png') });

    // 2. Landing + Login + Always-visible Google Sign-In
    await page.goto('http://127.0.0.1:4179/?skipIntro=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02_landing_login.png') });

    // Sign up a fresh preview account, seed rich data, reload
    await page.locator('#landing-name').fill('Aarav Mehta');
    await page.locator('#landing-email').fill('aarav.preview@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await page.locator('#onb-school').waitFor({ state: 'visible' });
    await page.locator('#onb-school').fill('Delhi Public School');
    await page.getByRole('button', { name: /Save Profile/i }).click();
    await page.waitForTimeout(500);

    const activeUser = await page.evaluate(() => JSON.parse(window.localStorage.getItem('studysprint_active_user_v1')));
    await seedRichStudentData(page, activeUser.id);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(900);

    // 3. Overview Command Centre
    await page.screenshot({ path: path.join(SHOTS_DIR, '03_overview.png') });

    // 4. Study Sessions & Focus Shield (scroll cleanly to Focus Shield)
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05_study_sessions.png') });

    const shieldHeading = page.getByRole('heading', { name: /Focus Shield & App Blocker/i });
    await shieldHeading.evaluate((el) => el.closest('.card')?.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await page.evaluate(() => window.scrollBy(0, -18));
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Activate Focus Shield' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS_DIR, '04_focus_shield.png') });
    await page.getByRole('button', { name: 'End Focus Shield' }).click();

    // 5. Diary & Kanban Board
    await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Kanban Board' }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '06_diary_kanban.png') });

    // 6. My Learning (4 AI Bots + 3-day plan)
    await page.locator('.sidebar').getByRole('button', { name: /^My Learning/i }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07_ai_bots.png') });

    // 7. Analytics (Charts + 12-week heatmap + Learning DNA)
    await page.locator('.sidebar').getByRole('button', { name: 'Analytics', exact: true }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS_DIR, '08_analytics.png') });

    // 8. Leaderboards
    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS_DIR, '09_leaderboards.png') });

    // 8b. Study Rooms (NEW — Sprint-Gated Chat + @Coach + Model Router!)
    const roomsBtn = page.locator('.sidebar').getByRole('button', { name: /Study Rooms/i });
    if (await roomsBtn.count()) {
      await roomsBtn.first().click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SHOTS_DIR, '12_study_rooms.png') });
    }

    // 8c. Plan Your Future (NEW)
    const futureBtn = page.locator('.sidebar').getByRole('button', { name: /Plan.*Future/i });
    if (await futureBtn.count()) {
      await futureBtn.first().click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SHOTS_DIR, '13_plan_future.png') });
    }

    // Dark Mode Overview capture (shows contrast & theme depth!)
    await page.locator('.sidebar').getByRole('button', { name: 'Overview', exact: true }).click();
    await page.waitForTimeout(400);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '11_overview_dark.png') });

    // 9. Build real 1200x630 Open Graph preview image for SEO (public/og-preview.png)
    const ogDataUrl = fs.readFileSync(path.join(SHOTS_DIR, '03_overview.png')).toString('base64');
    const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await ogPage.setContent(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              width: 1200px; height: 630px; overflow: hidden;
              background: radial-gradient(circle at 20% 25%, #312e81 0%, #0b1120 65%, #020617 100%);
              font-family: Inter, system-ui, -apple-system, sans-serif; color: #f8fafc;
              display: grid; grid-template-columns: 1.02fr 1fr; align-items: center; padding: 48px 54px; gap: 36px;
            }
            .tag {
              display: inline-flex; width: fit-content; padding: 7px 14px; border-radius: 999px;
              font-size: 13px; font-weight: 800; letter-spacing: 0.1em; color: #a5b4fc;
              background: rgba(99,102,241,0.2); border: 1px solid rgba(129,140,248,0.45); margin-bottom: 18px;
            }
            h1 { font-size: 50px; line-height: 1.08; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 16px; }
            p { font-size: 20px; line-height: 1.48; color: #cbd5e1; margin-bottom: 22px; }
            .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
            .pills span {
              padding: 7px 12px; border-radius: 999px; font-size: 13px; font-weight: 700;
              background: rgba(15,23,42,0.85); border: 1px solid rgba(148,163,184,0.3); color: #e2e8f0;
            }
            .url { font-size: 17px; font-weight: 800; color: #818cf8; }
            .frame {
              border-radius: 16px; overflow: hidden; border: 2px solid rgba(148,163,184,0.28);
              box-shadow: 0 28px 60px rgba(0,0,0,0.65); background: #0f172a;
              transform: perspective(1000px) rotateY(-8deg) rotateX(2deg);
            }
            .frame img { width: 100%; display: block; }
          </style>
        </head>
        <body>
          <div>
            <div class="tag">STUDENT LEARNING OS · WEB &amp; ANDROID</div>
            <h1>StudySprint</h1>
            <p>Block distracting apps, track real 7-day study progress, plan with 4 AI study bots, and climb real student leagues.</p>
            <div class="pills">
              <span>Focus Shield Blocker</span>
              <span>7-Day Analytics</span>
              <span>4 AI Bots</span>
              <span>SM-2 Flashcards</span>
            </div>
            <div class="url">studysprint-os.vercel.app</div>
          </div>
          <div class="frame">
            <img src="data:image/png;base64,${ogDataUrl}" />
          </div>
        </body>
      </html>
    `);
    await ogPage.waitForTimeout(300);
    await ogPage.screenshot({ path: OG_PATH });
    await ogPage.close();
    await ctx.close();

    // 10. Mobile 390x844 capture (Android phone mockup frame!)
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const mPage = await mCtx.newPage();
    await mPage.goto('http://127.0.0.1:4179/?skipIntro=1', { waitUntil: 'networkidle' });
    await mPage.locator('#landing-name').fill('Aarav Mehta');
    await mPage.locator('#landing-email').fill('aarav.mobile@example.com');
    await mPage.locator('#landing-password').fill('study123');
    await mPage.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await mPage.locator('#onb-school').waitFor({ state: 'visible' });
    await mPage.locator('#onb-school').fill('Delhi Public School');
    await mPage.getByRole('button', { name: /Save Profile/i }).click();
    await mPage.waitForTimeout(400);
    const mUser = await mPage.evaluate(() => JSON.parse(window.localStorage.getItem('studysprint_active_user_v1')));
    await seedRichStudentData(mPage, mUser.id);
    await mPage.reload({ waitUntil: 'networkidle' });
    await mPage.waitForTimeout(700);
    await mPage.screenshot({ path: path.join(SHOTS_DIR, '10_mobile_overview.png') });
    await mCtx.close();

    console.log('CAPTURED_SHOTS:', fs.readdirSync(SHOTS_DIR).sort());
  } finally {
    await browser.close();
    preview.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
