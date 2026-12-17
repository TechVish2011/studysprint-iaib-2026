import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const WORK_DIR = path.resolve('scratch-focus-ad');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const OUTPUT_DIR = path.resolve('output');
const OUT_MP4 = path.join(OUTPUT_DIR, 'studysprint-focus-ad.mp4');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const AD_SCENES = [
  {
    id: '01_hook',
    durationSec: 4.5,
    bg: 'radial-gradient(circle at 25% 25%, #3b0764 0%, #090d16 70%)',
    badge: '11:14 PM · EXAM TOMORROW',
    headline: 'One "quick" reel just stole 45 minutes.',
    sub: 'YouTube Shorts. Instagram. WhatsApp pings. Your focus is under attack.',
    pill: 'DISTRACTION TRAP',
    pillColor: '#ef4444',
  },
  {
    id: '02_shield',
    durationSec: 5.5,
    bg: 'radial-gradient(circle at 75% 25%, #312e81 0%, #090d16 70%)',
    badge: 'MEET STUDYSPRINT FOCUS SHIELD',
    headline: 'Block Instagram, YouTube & Games in one tap.',
    sub: 'Native Android AccessibilityService + Browser Lock keeps you locked inside your study sprint.',
    pill: 'SHIELD ACTIVE · 45:00',
    pillColor: '#22c55e',
  },
  {
    id: '03_os',
    durationSec: 5.0,
    bg: 'radial-gradient(circle at 50% 20%, #1e1b4b 0%, #090d16 75%)',
    badge: 'ALL-IN-ONE STUDENT LEARNING OS',
    headline: '7-Day Analytics. 4 AI Bots. Real Leagues.',
    sub: 'Plan with AI, review SM-2 flashcards, log your diary, and climb from Bronze to Master.',
    pill: '100% INTEGRITY · +50 XP',
    pillColor: '#6366f1',
  },
  {
    id: '04_cta',
    durationSec: 5.0,
    bg: 'radial-gradient(circle at 50% 50%, #4338ca 0%, #020617 75%)',
    badge: 'FREE · NO LOGIN NOISE · ANDROID READY',
    headline: 'Lock In Tonight. Outwork Yesterday.',
    sub: 'studysprint-sand.vercel.app · Install on Android & Web',
    pill: 'START YOUR FIRST SPRINT',
    pillColor: '#f59e0b',
  },
];

async function main() {
  const voiceText =
    'Opening Instagram or YouTube when your exam is tomorrow? ' +
    'Meet StudySprint Focus Shield. Block distracting apps on Android and lock your study tab in one tap. ' +
    'Combine 7-day analytics, four AI study bots, flashcards, and real student leagues. ' +
    'Install StudySprint today and turn every sprint into mastery.';

  const voiceMp3 = path.join(WORK_DIR, 'ad-voice.mp3');
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-AvaMultilingualNeural', '--rate=+7%', '--text', voiceText, '--write-media', voiceMp3],
    { stdio: 'inherit' }
  );

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 720px; overflow: hidden;
    font-family: Inter, system-ui, -apple-system, sans-serif;
    color: #f8fafc; background: #020617;
    display: flex; align-items: center; justify-content: center;
  }
  .stage {
    width: 100%; height: 100%; padding: 64px 84px;
    display: flex; flex-direction: column; justify-content: center; gap: 22px;
    position: relative;
  }
  .badge {
    display: inline-flex; width: fit-content; align-items: center; gap: 8px;
    padding: 8px 16px; border-radius: 999px; font-size: 14px; font-weight: 800;
    letter-spacing: 0.12em; background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.18); color: #e0e7ff;
  }
  h1 {
    font-size: 64px; line-height: 1.08; font-weight: 900; letter-spacing: -0.03em;
    max-width: 980px;
  }
  p {
    font-size: 26px; line-height: 1.45; color: #cbd5e1; max-width: 860px;
  }
  .pill {
    display: inline-flex; width: fit-content; align-items: center; gap: 10px;
    padding: 14px 26px; border-radius: 14px; font-size: 20px; font-weight: 800;
    color: #ffffff; margin-top: 8px;
    box-shadow: 0 18px 40px rgba(0,0,0,0.45);
  }
  .bar {
    position: absolute; bottom: 0; left: 0; height: 8px; background: #6366f1;
  }
</style>
</head>
<body>
  <div id="stage" class="stage">
    <div id="badge" class="badge"></div>
    <h1 id="headline"></h1>
    <p id="sub"></p>
    <div id="pill" class="pill"></div>
    <div id="bar" class="bar"></div>
  </div>
</body>
</html>`;

  const htmlPath = path.join(WORK_DIR, 'ad.html');
  fs.writeFileSync(htmlPath, html, 'utf8');

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`);

  const fps = 30;
  let frameIdx = 0;
  const totalSec = AD_SCENES.reduce((acc, s) => acc + s.durationSec, 0);

  for (const scene of AD_SCENES) {
    const count = Math.round(scene.durationSec * fps);
    for (let i = 0; i < count; i += 1) {
      const progress = (frameIdx / (totalSec * fps)) * 100;
      const enter = Math.min(1, i / 10);
      await page.evaluate(
        ({ s, enterVal, prog }) => {
          const st = document.getElementById('stage');
          st.style.background = s.bg;
          document.getElementById('badge').textContent = s.badge;
          const h = document.getElementById('headline');
          h.textContent = s.headline;
          h.style.opacity = String(enterVal);
          h.style.transform = `translateY(${(1 - enterVal) * 18}px)`;
          const sub = document.getElementById('sub');
          sub.textContent = s.sub;
          sub.style.opacity = String(enterVal);
          const pill = document.getElementById('pill');
          pill.textContent = s.pill;
          pill.style.background = s.pillColor;
          document.getElementById('bar').style.width = `${prog.toFixed(2)}%`;
        },
        { s: scene, enterVal: enter, prog: progress }
      );
      frameIdx += 1;
      await page.screenshot({
        path: path.join(FRAMES_DIR, `ad_${String(frameIdx).padStart(4, '0')}.jpg`),
        type: 'jpeg',
        quality: 90,
      });
    }
  }
  await browser.close();

  execFileSync(
    FFMPEG,
    [
      '-y',
      '-framerate', '30',
      '-i', path.join(FRAMES_DIR, 'ad_%04d.jpg'),
      '-i', voiceMp3,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-ac', '2',
      '-movflags', '+faststart',
      '-shortest',
      OUT_MP4,
    ],
    { stdio: 'inherit' }
  );

  // QC 4-frame grid
  const qc = [60, 210, 360, 510].map((n) => path.join(FRAMES_DIR, `ad_${String(n).padStart(4, '0')}.jpg`));
  execFileSync(
    MAGICK,
    ['montage', ...qc, '-tile', '2x2', '-geometry', '480x270+6+6', path.join(WORK_DIR, 'ad_qc.png')],
    { stdio: 'inherit' }
  );

  const probe = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4],
    { encoding: 'utf8' }
  );
  console.log('FOCUS_AD_FFPROBE:', probe);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
