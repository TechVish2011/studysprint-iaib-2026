import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const WORK_DIR = path.resolve('scratch-walkthrough');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const PUBLIC_MP4 = path.resolve('public/studysprint-tutorial.mp4');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

async function smoothType(locator, text, delay = 22) {
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(text, { delay });
}

async function main() {
  const narration =
    'Welcome to StudySprint, your Student Learning OS. ' +
    'On the landing page, test your daily sprint pace with the interactive preview, then create a private account in seconds. ' +
    'Inside onboarding, choose your academic track so your subjects and weekly goals configure automatically. ' +
    'In Study Sessions, record your topic, minutes, and one-to-five confidence rating while using Focus Studio soundscapes. ' +
    'Switch to Diary and Tasks to manage your Kanban board and log daily reflections. ' +
    'In My Learning, let your personalised AI Bots build a three-day plan and review spaced repetition flashcards. ' +
    'Track your twelve-week consistency heatmap in Analytics, and check real-user standings on the Leaderboard.';

  const voiceMp3 = path.join(WORK_DIR, 'walkthrough-voice.mp3');
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-AndrewNeural', '--rate=+6%', '--text', narration, '--write-media', voiceMp3],
    { stdio: 'inherit' }
  );

  const preview = spawn('npm.cmd', ['run', 'preview', '--', '--port', '4177', '--host', '127.0.0.1'], {
    stdio: 'ignore',
    shell: true,
  });

  await new Promise((r) => setTimeout(r, 2500));

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const cdp = await page.context().newCDPSession(page);

  const frames = [];
  let recording = true;
  cdp.on('Page.screencastFrame', async (evt) => {
    if (!recording) return;
    const idx = frames.length + 1;
    const fname = `f_${String(idx).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(FRAMES_DIR, fname), Buffer.from(evt.data, 'base64'));
    frames.push({ file: fname, ts: Date.now() });
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: evt.sessionId });
    } catch {
      // Ignore
    }
  });

  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });

  try {
    await page.goto('http://127.0.0.1:4177', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'JEE / NEET' }).click();
    await page.waitForTimeout(900);

    await smoothType(page.locator('#landing-name'), 'Aanya Kapoor');
    await smoothType(page.locator('#landing-email'), 'aanya.live@example.com');
    await smoothType(page.locator('#landing-password'), 'study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await page.waitForTimeout(700);
    await smoothType(page.locator('#onb-school'), 'National Public School');
    await page.getByRole('button', { name: /Save Profile/i }).click();
    await page.waitForTimeout(1100);

    await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
    await page.waitForTimeout(600);
    await page.locator('#session-subject').selectOption('Mathematics');
    await smoothType(page.locator('#session-topic'), 'Quadratic Equations & Roots');
    await smoothType(page.locator('#session-minutes'), '60');
    await page.getByRole('radio', { name: /4\s*Good/i }).click();
    await page.getByRole('button', { name: 'Save Study Session' }).click();
    await page.waitForTimeout(900);

    await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
    await page.waitForTimeout(600);
    await smoothType(page.locator('#task-title-input'), 'Solve 15 Calculus Integrals');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Kanban Board' }).click();
    await page.waitForTimeout(900);

    await page.locator('.sidebar').getByRole('button', { name: 'My Learning', exact: true }).click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await page.waitForTimeout(1100);

    await page.locator('.sidebar').getByRole('button', { name: 'Analytics', exact: true }).click();
    await page.waitForTimeout(1100);

    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await page.waitForTimeout(1800);
  } finally {
    recording = false;
    frames.push({ file: frames[frames.length - 1]?.file, ts: Date.now() });
    try {
      await cdp.send('Page.stopScreencast');
    } catch {
      // Ignore
    }
    await browser.close();
    preview.kill();
  }

  const voDurationStr = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', voiceMp3],
    { encoding: 'utf8' }
  ).trim();
  const voDur = Math.max(20, parseFloat(voDurationStr) || 35);
  const rawTotalSec = Math.max(1, (frames[frames.length - 1].ts - frames[0].ts) / 1000);
  const scaleFactor = voDur / rawTotalSec;

  const concatLines = ['ffconcat version 1.0'];
  for (let i = 0; i < frames.length - 1; i += 1) {
    const dt = Math.max(0.033, ((frames[i + 1].ts - frames[i].ts) / 1000) * scaleFactor);
    concatLines.push(`file '${path.join(FRAMES_DIR, frames[i].file).replace(/\\/g, '/')}'`);
    concatLines.push(`duration ${dt.toFixed(4)}`);
  }
  concatLines.push(`file '${path.join(FRAMES_DIR, frames[frames.length - 2].file).replace(/\\/g, '/')}'`);
  const concatFile = path.join(WORK_DIR, 'frames.ffconcat');
  fs.writeFileSync(concatFile, concatLines.join('\n'), 'utf8');

  execFileSync(
    FFMPEG,
    [
      '-y',
      '-f', 'concat', '-safe', '0', '-i', concatFile,
      '-i', voiceMp3,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-ac', '2',
      '-movflags', '+faststart',
      '-shortest',
      PUBLIC_MP4,
    ],
    { stdio: 'inherit' }
  );

  execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height', '-of', 'default=noprint_wrappers=1', PUBLIC_MP4],
    { stdio: 'inherit' }
  );

  for (let i = 1; i <= 6; i += 1) {
    const ts = Math.round((i / 6.5) * voDur);
    execFileSync(
      FFMPEG,
      ['-y', '-ss', String(ts), '-i', PUBLIC_MP4, '-vframes', '1', '-q:v', '3', path.join(WORK_DIR, `kf_${i}.jpg`)],
      { stdio: 'ignore' }
    );
  }
  execFileSync(
    MAGICK,
    ['montage', path.join(WORK_DIR, 'kf_*.jpg'), '-tile', '3x2', '-geometry', '426x240+4+4', path.join(WORK_DIR, 'walkthrough_qc.png')],
    { stdio: 'inherit' }
  );

  console.log(`Synced live walkthrough created (${frames.length - 1} frames scaled ${scaleFactor.toFixed(2)}x -> ${voDur.toFixed(2)}s):`, PUBLIC_MP4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
