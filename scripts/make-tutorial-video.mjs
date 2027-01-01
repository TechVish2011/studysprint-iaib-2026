import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const OUT_DIR = path.resolve('scratch-video-v2');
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
          left: '36px',
          right: '36px',
          bottom: '18px',
          zIndex: '99999',
          background: 'rgba(11, 22, 48, 0.94)',
          border: '1px solid rgba(96, 165, 250, 0.55)',
          borderRadius: '14px',
          padding: '12px 20px',
          color: '#f8fbff',
          fontFamily: 'Plus Jakarta Sans, Inter, system-ui, sans-serif',
          boxShadow: '0 14px 34px rgba(6, 15, 33, 0.45)',
        });
        document.body.appendChild(el);
      }
      el.innerHTML = `<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#facc15;margin-bottom:3px">${title}</div><div style="font-size:16px;font-weight:600;color:#ffffff;line-height:1.35">${text}</div>`;
    },
    { title: stepTitle, text: captionText }
  );
}

function generateVoiceover(text, outMp3) {
  execFileSync(
    PYTHON,
    [
      '-m',
      'edge_tts',
      '--voice',
      'en-US-AndrewNeural',
      '--rate=+6%',
      '--text',
      text,
      '--write-media',
      outMp3,
    ],
    { stdio: 'inherit' }
  );
}

function getAudioDuration(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
    { encoding: 'utf8' }
  ).trim();
  const val = Number.parseFloat(out);
  return Number.isFinite(val) && val > 0 ? val : 42;
}

function killTree(pid) {
  if (!pid) return;
  try {
    execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } catch {
    // ignore if already exited
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Preview server did not respond at ${url}`);
}

async function main() {
  // 1. Generate neural voiceover narration matching all 8 updated chapters
  const narrationScript =
    'Welcome to StudySprint v2, your complete Student Learning OS. ' +
    'Start on the clean glassmorphic workspace with live particle motion, sign in, and create your private student account. ' +
    'Next, personalize your school name, academic track, tough subjects, and daily study routine in a quick two-step wizard. ' +
    'Your Overview Command Centre builds Today’s Personalized Plan with an inline sprint timer, Proof-of-Study quiz lock, and four AI bots. ' +
    'Log sessions with a live stopwatch and Focus Shield inside Study Sessions. ' +
    'Clear pending chapters in Rescue & Doubts using Backlog Triage and the Hinglish Doubt Tutor. ' +
    'Open the upgraded Study Toolkit for over 140 class-wise formulas across Class 6 to 8, Boards, and JEE or NEET, complete with one-tap flashcard export. ' +
    'You also get a built-in Scientific Calculator and interactive 118-element Periodic Table, plus real-account leaderboards and Explain Mode. Start your sprint today.';

  const voiceMp3 = path.join(OUT_DIR, 'voiceover_v2.mp3');
  generateVoiceover(narrationScript, voiceMp3);
  const voiceDur = getAudioDuration(voiceMp3);
  console.log(`Voiceover duration: ${voiceDur.toFixed(2)}s`);

  // 2. Start preview server against fresh dist/
  const port = 4183;
  const baseUrl = `http://127.0.0.1:${port}`;
  const preview = spawn(
    process.execPath,
    ['./node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--host', '127.0.0.1', '--strictPort'],
    { stdio: 'ignore' }
  );

  let browser;
  try {
    await waitForServer(baseUrl);
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

    // Slide 1: Landing Page (skipIntro=1 for crisp hero frame)
    await page.goto(`${baseUrl}/?skipIntro=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await injectCaption(
      page,
      '01 · StudySprint v2 · Sign In & Live Particle Workspace',
      'Clean Blue, Cyan & Yellow UI with live particle motion. Create your private student account in seconds.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_01.png') });

    // Sign up to enter onboarding
    await page.locator('#landing-name').fill('Aanya Kapoor');
    await page.locator('#landing-email').fill('aanya-tour@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await page.waitForSelector('#onb-school', { timeout: 10000 });
    await page.locator('#onb-school').fill('Delhi Public School');
    await page.locator('#onb-exam-title').fill('Class 10 Boards 2027');
    await page.waitForTimeout(300);

    // Slide 2: Onboarding Modal (School Name fixed & 2-step wizard)
    await injectCaption(
      page,
      '02 · 2-Step Onboarding (School Name & Track)',
      'Set your School / Institute, Academic Track, exam target, toughest subjects, and daily study window.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_02.png') });

    // Complete step 1 & step 2
    await page.getByRole('button', { name: /Next: Customize Plan/i }).click();
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: /Build My Daily Plan/i }).click();
    await page.waitForTimeout(500);

    // Seed 2 real sessions first so Overview & charts look rich
    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.waitForTimeout(250);
    await page.locator('#session-subject').selectOption('Mathematics');
    await page.locator('#session-topic').fill('Quadratic Equations & Discriminants');
    await page.locator('#session-minutes').fill('60');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();

    await page.locator('#session-subject').selectOption('Physics');
    await page.locator('#session-topic').fill('Ohm Law & Parallel Circuits');
    await page.locator('#session-minutes').fill('45');
    await page.getByRole('radio', { name: /3\s*Okay/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await page.waitForTimeout(300);

    // Slide 4: Study Sessions & Focus Shield
    await injectCaption(
      page,
      '04 · Study Sessions, Focus Shield & Stopwatch',
      'Log sessions with a built-in stopwatch, 1–5 confidence ratings, and distraction-blocking Focus Shield.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_04.png') });

    // Slide 3: Overview & Today's Personalized Plan
    await page.locator('.sidebar').getByRole('button', { name: 'Overview', exact: true }).click();
    await page.waitForTimeout(500);
    await injectCaption(
      page,
      '03 · Overview & Today’s Personalized Plan',
      'See 7-day progress, inline countdown sprint timer, Proof-of-Study quiz lock, and 4 Personalised AI Bots.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_03.png') });

    // Slide 5: Rescue & Doubts Hub
    await page.locator('.sidebar').getByRole('button', { name: 'Rescue & Doubts', exact: true }).click();
    await page.waitForTimeout(450);
    await injectCaption(
      page,
      '05 · Rescue & Doubts (Backlog Triage & Hinglish Tutor)',
      'Slice overdue chapters into daily rescue missions and solve doubts step-by-step without spoiling answers.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_05.png') });

    // Slide 6: Study Toolkit — 142+ Class-Wise Formula Sheets
    await page.locator('.sidebar').getByRole('button', { name: 'Study Toolkit', exact: true }).click();
    await page.waitForTimeout(300);
    await page.getByRole('tab', { name: /Formula Sheets/i }).click();
    await page.waitForTimeout(350);
    await injectCaption(
      page,
      '06 · Study Toolkit · 142+ Class-Wise Formulas',
      'Filter Class 6–8, Class 9–10 Boards, Class 11–12 & JEE/NEET by subject, laws, and 1-tap + Flashcard.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_06.png') });

    // Slide 7: Study Toolkit — Periodic Table (118)
    await page.getByRole('tab', { name: /Periodic Table/i }).click();
    await page.waitForTimeout(350);
    await injectCaption(
      page,
      '07 · Scientific Calculator & 118-Element Periodic Table',
      'Search every element by name, symbol, or atomic number and add any card to SM-2 Chemistry flashcards.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_07.png') });

    // Slide 8: Leaderboards & Explain Mode (?)
    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await page.waitForTimeout(450);
    await injectCaption(
      page,
      '08 · Real-User Leaderboards & Explain Mode (?)',
      'Compete fairly with daily-capped XP across Bronze to Master leagues, and use (?) to explain any button.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_08.png') });
  } finally {
    if (browser) await browser.close();
    killTree(preview.pid);
  }

  // 3. Render smooth cross-faded 1280x720 30fps MP4 synced exactly to voiceover duration
  const slides = [
    'slide_01.png',
    'slide_02.png',
    'slide_03.png',
    'slide_04.png',
    'slide_05.png',
    'slide_06.png',
    'slide_07.png',
    'slide_08.png',
  ];
  const fade = 0.45;
  const n = slides.length;
  const perSlide = (voiceDur + fade * (n - 1) + 0.6) / n;
  const slideInputs = slides.flatMap((f) => ['-loop', '1', '-t', perSlide.toFixed(3), '-i', path.join(OUT_DIR, f)]);

  const filterParts = slides.map((_, idx) => `[${idx}:v]scale=1280:720,setsar=1,settb=AVTB,fps=30[s${idx}]`);
  let prev = 's0';
  for (let i = 1; i < n; i += 1) {
    const offset = (i * (perSlide - fade)).toFixed(3);
    const outLabel = i === n - 1 ? 'vout' : `v${i}`;
    const formatSuffix = i === n - 1 ? ',format=yuv420p' : '';
    filterParts.push(`[${prev}][s${i}]xfade=transition=fade:duration=${fade}:offset=${offset}${formatSuffix}[${outLabel}]`);
    prev = outLabel;
  }

  const videoOnly = path.join(OUT_DIR, 'tutorial_muted.mp4');
  execFileSync(
    FFMPEG,
    [
      '-y',
      ...slideInputs,
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[vout]',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '22',
      '-r',
      '30',
      '-pix_fmt',
      'yuv420p',
      videoOnly,
    ],
    { stdio: 'inherit' }
  );

  // Mux voiceover cleanly per project media standard
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-i',
      videoOnly,
      '-i',
      voiceMp3,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      PUBLIC_MP4,
    ],
    { stdio: 'inherit' }
  );

  // 4. Generate 4x2 QC contact sheet
  execFileSync(
    MAGICK,
    [
      'montage',
      path.join(OUT_DIR, 'slide_*.png'),
      '-tile',
      '4x2',
      '-geometry',
      '400x225+4+4',
      path.join(OUT_DIR, 'qc_sheet_v2.png'),
    ],
    { stdio: 'inherit' }
  );

  const stat = fs.statSync(PUBLIC_MP4);
  console.log(`Updated tutorial video: ${PUBLIC_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${voiceDur.toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
