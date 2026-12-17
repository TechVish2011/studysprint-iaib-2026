import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const OUT_DIR = path.resolve('scratch-video');
const PUBLIC_MP4 = path.resolve('public/studysprint-tutorial.mp4');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function injectCaption(page, stepTitle, captionText) {
  await page.evaluate(
    ({ title, text }) => {
      let el = document.getElementById('ss-video-caption');
      if (!el) {
        el = document.createElement('div');
        el.id = 'ss-video-caption';
        Object.assign(el.style, {
          position: 'fixed',
          left: '32px',
          right: '32px',
          bottom: '22px',
          zIndex: '99999',
          background: 'rgba(15, 23, 42, 0.92)',
          border: '1px solid rgba(99, 102, 241, 0.6)',
          borderRadius: '12px',
          padding: '14px 20px',
          color: '#f8fafc',
          fontFamily: 'Inter, system-ui, sans-serif',
          boxShadow: '0 12px 30px rgba(2, 6, 23, 0.45)',
        });
        document.body.appendChild(el);
      }
      el.innerHTML = `<div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#a5b4fc;margin-bottom:3px">${title}</div><div style="font-size:16px;font-weight:600;color:#ffffff">${text}</div>`;
    },
    { title: stepTitle, text: captionText }
  );
}

async function main() {
  const preview = spawn('npm.cmd', ['run', 'preview', '--', '--port', '4175', '--host', '127.0.0.1'], {
    stdio: 'ignore',
    shell: true,
  });

  await new Promise((r) => setTimeout(r, 2500));

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  try {
    await page.goto('http://127.0.0.1:4175', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await injectCaption(
      page,
      'Step 1 · Landing & Sign-In Gate',
      'Create a student account or sign in with Google — your study data stays private.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_01.png') });

    // Sign up & complete onboarding for realistic screenshots
    await page.locator('#landing-name').fill('Aanya Kapoor');
    await page.locator('#landing-email').fill('aanya@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await page.locator('#onb-school').fill('National Public School');
    await page.getByRole('button', { name: /Save Profile/i }).click();

    // Add 2 real sessions so charts look alive
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Quadratic Equations & Discriminants');
    await page.locator('#session-minutes').fill('75');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    await page.locator('#session-subject').selectOption('Science');
    await page.locator('#session-topic').fill('Chemical Reactions & Balancing');
    await page.locator('#session-minutes').fill('50');
    await page.getByRole('radio', { name: /3\s*Okay/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    // Slide 3: Study Sessions
    await injectCaption(
      page,
      'Step 3 · Study Sessions & Focus Timer',
      'Log sessions with 1–5 confidence, use the stopwatch, and search or edit anytime.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_03.png') });

    // Slide 2: Overview + AI Bot
    await page.locator('.sidebar').getByRole('button', { name: 'Overview', exact: true }).click();
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await page.waitForTimeout(300);
    await injectCaption(
      page,
      'Step 2 · Overview & Personalised AI Bots',
      'View rolling 7-day hours, smart alerts, and generate personalized 3-day AI study plans.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_02.png') });

    // Slide 4: Diary & Tasks
    await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
    await page.locator('#task-title-input').fill('Revise Trigonometry Identities');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await page.locator('#diary-note').fill('Strong focus today — ready for timed practice tomorrow.');
    await page.getByRole('button', { name: 'Save Diary Entry' }).click();
    await injectCaption(
      page,
      'Step 4 · Personal Diary & Task Manager',
      'Track daily priority tasks and write study reflections that inform your AI Bots.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_04.png') });

    // Slide 5: My Learning (What-If + Recovery)
    await page.locator('.sidebar').getByRole('button', { name: 'My Learning', exact: true }).click();
    await page.waitForTimeout(300);
    await injectCaption(
      page,
      'Step 5 · My Learning & What-If Simulator',
      'Simulate extra daily study blocks and use Recovery Mode to stay on pace.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_05.png') });

    // Slide 6: Leaderboards + Explain Mode
    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await page.waitForTimeout(200);
    await injectCaption(
      page,
      'Step 6 · Real-User Leaderboards & Button Explainer (?)',
      'Compete with real student accounts and toggle (?) anytime to explain every button.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_06.png') });
  } finally {
    await browser.close();
    preview.kill();
  }

  // Stitch slides with smooth 0.5s crossfades into 24s 1280x720 MP4
  const inputs = ['slide_01.png', 'slide_02.png', 'slide_03.png', 'slide_04.png', 'slide_05.png', 'slide_06.png']
    .flatMap((f) => ['-loop', '1', '-t', '4.5', '-i', path.join(OUT_DIR, f)]);

  const filterComplex = [
    '[0:v][1:v]xfade=transition=fade:duration=0.5:offset=4[v01]',
    '[v01][2:v]xfade=transition=fade:duration=0.5:offset=8[v02]',
    '[v02][3:v]xfade=transition=fade:duration=0.5:offset=12[v03]',
    '[v03][4:v]xfade=transition=fade:duration=0.5:offset=16[v04]',
    '[v04][5:v]xfade=transition=fade:duration=0.5:offset=20,format=yuv420p[vout]',
  ].join(';');

  execFileSync(
    FFMPEG,
    [
      '-y',
      ...inputs,
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-c:v',
      'libx264',
      '-r',
      '30',
      '-movflags',
      '+faststart',
      PUBLIC_MP4,
    ],
    { stdio: 'inherit' }
  );

  // Build QC contact sheet
  execFileSync(
    MAGICK,
    [
      'montage',
      path.join(OUT_DIR, 'slide_*.png'),
      '-tile',
      '3x2',
      '-geometry',
      '426x240+4+4',
      path.join(OUT_DIR, 'qc_sheet.png'),
    ],
    { stdio: 'inherit' }
  );

  console.log('Tutorial video generated:', PUBLIC_MP4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
