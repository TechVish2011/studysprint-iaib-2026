import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const WORK_DIR = path.resolve('scratch-os-demo');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const OUTPUT_DIR = path.resolve('output');
const OUT_MP4 = path.join(OUTPUT_DIR, 'studysprint-learning-os-demo.mp4');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const SCENES = [
  {
    id: '01_os',
    durationSec: 5.0,
    bg: 'radial-gradient(circle at 20% 25%, #1e1b4b 0%, #090d16 70%)',
    tag: 'STUDYSPRINT LEARNING OS',
    title: 'Your Entire Study Life. One Command Centre.',
    desc: 'Rolling 7-day analytics, weekly goal tracking, and neglected-subject smart alerts that update live.',
    stat: '7-Day Rolling Window · Zero Fake Data',
    accent: '#6366f1',
  },
  {
    id: '02_bots_flashcards',
    durationSec: 5.5,
    bg: 'radial-gradient(circle at 80% 25%, #312e81 0%, #090d16 70%)',
    tag: '4 AI BOTS + SM-2 MEMORY ENGINE',
    title: 'AI Study Bots & Spaced Repetition Flashcards.',
    desc: 'Planner, Concept Tutor, Exam Strategist, and Diary Bots convert weak topics into 1-click tasks and sprints.',
    stat: 'SM-2 Interval Scheduling · 1-Click Action Chips',
    accent: '#3b82f6',
  },
  {
    id: '03_kanban_dna',
    durationSec: 5.0,
    bg: 'radial-gradient(circle at 50% 20%, #064e3b 0%, #090d16 75%)',
    tag: 'KANBAN DIARY + LEARNING DNA',
    title: 'Kanban Tasks, Study Diary & 12-Week Heatmap.',
    desc: 'Track To Do, Doing, and Done tasks alongside mood reflections, Focus Heatmap, and 5-axis Learning DNA.',
    stat: '12-Week Consistency · Offline Web Audio',
    accent: '#22c55e',
  },
  {
    id: '04_leagues_cta',
    durationSec: 5.0,
    bg: 'radial-gradient(circle at 50% 50%, #4338ca 0%, #020617 75%)',
    tag: 'REAL-USER LEAGUES · ANDROID READY',
    title: 'Bronze to Master. Built for Real Students.',
    desc: 'Earn fair daily-capped XP, block distractions with Focus Shield, and start at studysprint-os.vercel.app.',
    stat: 'studysprint-os.vercel.app',
    accent: '#f59e0b',
  },
];

async function main() {
  const voiceText =
    'Welcome to StudySprint Learning OS — your all-in-one academic command centre. ' +
    'Get rolling seven-day analytics, four personalized AI study bots, and SM-2 spaced repetition flashcards. ' +
    'Organize Kanban tasks, log daily diary reflections, and watch your twelve-week focus heatmap grow. ' +
    'Compete in real student leagues from Bronze to Master. Start free today at studysprint-os.vercel.app.';

  const voiceMp3 = path.join(WORK_DIR, 'demo-voice.mp3');
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-AvaMultilingualNeural', '--rate=+6%', '--text', voiceText, '--write-media', voiceMp3],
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
  }
  .wrap {
    width: 100%; height: 100%; padding: 68px 86px;
    display: flex; flex-direction: column; justify-content: center; gap: 22px;
    position: relative;
  }
  .tag {
    display: inline-flex; width: fit-content; padding: 8px 16px; border-radius: 999px;
    font-size: 13px; font-weight: 800; letter-spacing: 0.12em;
    background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.2);
    color: #e0e7ff;
  }
  h1 { font-size: 62px; line-height: 1.08; font-weight: 900; letter-spacing: -0.03em; max-width: 980px; }
  p { font-size: 25px; line-height: 1.45; color: #cbd5e1; max-width: 880px; }
  .stat {
    display: inline-flex; width: fit-content; padding: 13px 24px; border-radius: 12px;
    font-size: 19px; font-weight: 800; color: #fff; margin-top: 6px;
  }
  .bar { position: absolute; bottom: 0; left: 0; height: 7px; background: #818cf8; }
</style>
</head>
<body>
  <div id="wrap" class="wrap">
    <div id="tag" class="tag"></div>
    <h1 id="title"></h1>
    <p id="desc"></p>
    <div id="stat" class="stat"></div>
    <div id="bar" class="bar"></div>
  </div>
</body>
</html>`;

  const htmlPath = path.join(WORK_DIR, 'demo.html');
  fs.writeFileSync(htmlPath, html, 'utf8');

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`);

  const fps = 30;
  let frameIdx = 0;
  const totalSec = SCENES.reduce((acc, s) => acc + s.durationSec, 0);

  for (const scene of SCENES) {
    const count = Math.round(scene.durationSec * fps);
    for (let i = 0; i < count; i += 1) {
      const prog = (frameIdx / (totalSec * fps)) * 100;
      const enter = Math.min(1, i / 10);
      await page.evaluate(
        ({ s, enterVal, p }) => {
          document.getElementById('wrap').style.background = s.bg;
          document.getElementById('tag').textContent = s.tag;
          const t = document.getElementById('title');
          t.textContent = s.title;
          t.style.opacity = String(enterVal);
          t.style.transform = `translateY(${(1 - enterVal) * 16}px)`;
          const d = document.getElementById('desc');
          d.textContent = s.desc;
          d.style.opacity = String(enterVal);
          const st = document.getElementById('stat');
          st.textContent = s.stat;
          st.style.background = s.accent;
          document.getElementById('bar').style.width = `${p.toFixed(2)}%`;
        },
        { s: scene, enterVal: enter, p: prog }
      );
      frameIdx += 1;
      await page.screenshot({
        path: path.join(FRAMES_DIR, `os_${String(frameIdx).padStart(4, '0')}.jpg`),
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
      '-i', path.join(FRAMES_DIR, 'os_%04d.jpg'),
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

  const qc = [60, 210, 360, 510].map((n) => path.join(FRAMES_DIR, `os_${String(n).padStart(4, '0')}.jpg`));
  execFileSync(
    MAGICK,
    ['montage', ...qc, '-tile', '2x2', '-geometry', '480x270+6+6', path.join(WORK_DIR, 'os_demo_qc.png')],
    { stdio: 'inherit' }
  );

  const probe = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4],
    { encoding: 'utf8' }
  );
  console.log('OS_DEMO_FFPROBE:', probe);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
