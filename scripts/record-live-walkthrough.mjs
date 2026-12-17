import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const WORK_DIR = path.resolve('scratch-walkthrough');
const AUDIO_DIR = path.join(WORK_DIR, 'audio');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const PUBLIC_MP4 = path.resolve('public/studysprint-tutorial.mp4');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const SCENES = [
  {
    id: '01_landing',
    text: 'Welcome to StudySprint. Preview your daily sprint pace right on the landing page, then create your private account.',
  },
  {
    id: '02_onboarding',
    text: 'Pick your academic track in onboarding so your subjects and weekly target configure automatically.',
  },
  {
    id: '03_sessions',
    text: 'In Study Sessions, log your topic, minutes, and confidence rating, or activate Focus Shield to block distractions.',
  },
  {
    id: '04_diary_kanban',
    text: 'Organize priorities in Diary and Tasks, and switch to the Kanban board to track progress.',
  },
  {
    id: '05_ai_bots',
    text: 'Inside My Learning, generate a personalized three-day plan with your AI Bots.',
  },
  {
    id: '06_analytics_leaderboard',
    text: 'Watch your twelve-week consistency heatmap grow in Analytics and climb the real-user Leaderboard.',
  },
];

function probeDurationSec(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Math.max(1.5, parseFloat(out) || 4.0);
}

async function smoothType(locator, text, delay = 14) {
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(text, { delay });
}

async function runScene(page, durationSec, actionFn) {
  const start = Date.now();
  await actionFn();
  const elapsed = Date.now() - start;
  const remaining = Math.max(0, Math.round(durationSec * 1000) - elapsed);
  if (remaining > 0) {
    await page.waitForTimeout(remaining);
  }
}

async function main() {
  const audioInputs = [];
  for (const scene of SCENES) {
    const mp3 = path.join(AUDIO_DIR, `${scene.id}.mp3`);
    execFileSync(
      PYTHON,
      [
        '-m',
        'edge_tts',
        '--voice',
        'en-US-AvaMultilingualNeural',
        '--rate=+5%',
        '--text',
        scene.text,
        '--write-media',
        mp3,
      ],
      { stdio: 'inherit' }
    );
    scene.durationSec = probeDurationSec(mp3);
    audioInputs.push(mp3);
  }

  const audioConcat = path.join(WORK_DIR, 'audio.ffconcat');
  fs.writeFileSync(
    audioConcat,
    [
      'ffconcat version 1.0',
      ...audioInputs.map((f) => `file '${f.replace(/\\/g, '/')}'`),
    ].join('\n'),
    'utf8'
  );
  const fullVoice = path.join(WORK_DIR, 'full-voice.m4a');
  execFileSync(
    FFMPEG,
    ['-y', '-f', 'concat', '-safe', '0', '-i', audioConcat, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', fullVoice],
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
  let recording = false;
  cdp.on('Page.screencastFrame', async (evt) => {
    if (recording) {
      const idx = frames.length + 1;
      const fname = `f_${String(idx).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(FRAMES_DIR, fname), Buffer.from(evt.data, 'base64'));
      frames.push({ file: fname, ts: Date.now() });
    }
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: evt.sessionId });
    } catch {
      // Ignore
    }
  });

  try {
    // Preload page before starting clock so Scene 1 starts immediately on frame 1
    await page.goto('http://127.0.0.1:4177/?skipIntro=1', { waitUntil: 'networkidle' });
    recording = true;
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });

    // Scene 1: Landing page + micro-demo + quick signup
    await runScene(page, SCENES[0].durationSec, async () => {
      await page.getByRole('button', { name: 'JEE / NEET' }).click();
      await smoothType(page.locator('#landing-name'), 'Aanya Kapoor', 14);
      await smoothType(page.locator('#landing-email'), 'aanya.live@example.com', 14);
      await smoothType(page.locator('#landing-password'), 'study123', 14);
      await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    });

    // Scene 2: Onboarding modal
    await runScene(page, SCENES[1].durationSec, async () => {
      await page.locator('#onb-school').waitFor({ state: 'visible' });
      await smoothType(page.locator('#onb-school'), 'National Public School', 14);
      await page.getByRole('button', { name: /Save Profile/i }).click();
    });

    // Scene 3: Study Sessions
    await runScene(page, SCENES[2].durationSec, async () => {
      await page.locator('.sidebar').getByRole('button', { name: 'Study Sessions', exact: true }).click();
      await page.locator('#session-subject').selectOption('Mathematics');
      await smoothType(page.locator('#session-topic'), 'Quadratic Equations & Roots', 14);
      await smoothType(page.locator('#session-minutes'), '60', 14);
      await page.getByRole('radio', { name: /4\s*Good/i }).click();
      await page.getByRole('button', { name: 'Save Study Session' }).click();
    });

    // Scene 4: Diary & Kanban Board
    await runScene(page, SCENES[3].durationSec, async () => {
      await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
      await smoothType(page.locator('#task-title-input'), 'Solve 15 Calculus Integrals', 14);
      await page.getByRole('button', { name: 'Add Task' }).click();
      await page.getByRole('button', { name: 'Kanban Board' }).click();
    });

    // Scene 5: My Learning & AI Bots
    await runScene(page, SCENES[4].durationSec, async () => {
      await page.locator('.sidebar').getByRole('button', { name: 'My Learning', exact: true }).click();
      await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    });

    // Scene 6: Analytics & Leaderboards
    await runScene(page, SCENES[5].durationSec, async () => {
      await page.locator('.sidebar').getByRole('button', { name: 'Analytics', exact: true }).click();
      await page.waitForTimeout(Math.round(SCENES[5].durationSec * 450));
      await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    });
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

  // 1:1 Real-time frame durations (zero global stretching!)
  const concatLines = ['ffconcat version 1.0'];
  for (let i = 0; i < frames.length - 1; i += 1) {
    const dt = Math.max(0.033, (frames[i + 1].ts - frames[i].ts) / 1000);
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
      '-i', fullVoice,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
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

  const qcFramesDir = path.join(WORK_DIR, 'qc_frames');
  fs.mkdirSync(qcFramesDir, { recursive: true });
  execFileSync(
    FFMPEG,
    ['-y', '-i', PUBLIC_MP4, '-vf', 'fps=1/5,scale=426:-1', path.join(qcFramesDir, 'qc_%02d.jpg')],
    { stdio: 'inherit' }
  );
  const qcList = fs.readdirSync(qcFramesDir).sort().slice(0, 6).map((f) => path.join(qcFramesDir, f));
  if (qcList.length > 0) {
    execFileSync(
      MAGICK,
      ['montage', ...qcList, '-tile', '3x2', '-geometry', '+6+6', path.join(WORK_DIR, 'walkthrough_qc.png')],
      { stdio: 'inherit' }
    );
  }

  const probe = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', PUBLIC_MP4],
    { encoding: 'utf8' }
  );
  console.log('WALKTHROUGH_FFPROBE:', probe);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
