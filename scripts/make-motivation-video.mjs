import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const WORK_DIR = path.resolve('scratch-motivation');
const FRAMES_DIR = path.join(WORK_DIR, 'frames');
const OUT_DIR = path.resolve('output');
const OUT_MP4 = path.join(OUT_DIR, 'studysprint-motivation.mp4');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const STORY_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 720px; overflow: hidden;
    background: radial-gradient(circle at 25% 25%, #1e1b4b, #0f172a 60%, #020617);
    color: #f8fafc; font-family: 'Inter', system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  canvas { position: absolute; inset: 0; }
  .stage {
    position: relative; z-index: 2; width: 1080px; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 22px;
  }
  .eyebrow {
    font-size: 15px; font-weight: 700; letter-spacing: 0.14em;
    text-transform: uppercase; color: #a5b4fc;
    padding: 6px 16px; border-radius: 999px;
    background: rgba(99,102,241,0.18); border: 1px solid rgba(165,180,252,0.35);
  }
  .headline {
    font-size: 54px; font-weight: 800; line-height: 1.1; letter-spacing: -0.03em;
    max-width: 960px;
  }
  .sub {
    font-size: 24px; color: #cbd5e1; max-width: 820px; line-height: 1.45;
  }
  .metric-row { display: flex; gap: 18px; margin-top: 8px; }
  .pill-card {
    background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(148, 163, 184, 0.25);
    border-radius: 14px; padding: 16px 24px; min-width: 210px;
  }
  .pill-val { font-size: 32px; font-weight: 800; color: #818cf8; }
  .pill-lbl { font-size: 13px; color: #94a3b8; margin-top: 4px; }
</style>
</head>
<body>
  <canvas id="bg" width="1280" height="720"></canvas>
  <div class="stage">
    <div id="eyebrow" class="eyebrow">THINK ABOUT IT · STUDYSPRINT</div>
    <h1 id="headline" class="headline">Why 99% of students study 6 hours and forget everything by morning.</h1>
    <p id="sub" class="sub">Highlighting a textbook feels productive — until the blank exam paper stares back at you.</p>
    <div id="metrics" class="metric-row"></div>
  </div>
  <script>
    const c = document.getElementById('bg');
    const ctx = c.getContext('2d');
    const pts = Array.from({length: 55}, () => ({
      x: Math.random()*1280, y: Math.random()*720,
      vx: (Math.random()-0.5)*1.2, vy: (Math.random()-0.5)*1.2, r: Math.random()*2+1.2
    }));
    function tick() {
      ctx.clearRect(0,0,1280,720);
      for (let i=0;i<pts.length;i++) {
        const p = pts[i]; p.x+=p.vx; p.y+=p.vy;
        if(p.x<0||p.x>1280) p.vx*=-1; if(p.y<0||p.y>720) p.vy*=-1;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle='rgba(165,180,252,0.6)'; ctx.fill();
        for(let j=i+1;j<pts.length;j++){
          const q=pts[j], d=Math.hypot(p.x-q.x,p.y-q.y);
          if(d<140){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle='rgba(99,102,241,'+(1-d/140)*0.25+')';ctx.stroke();}
        }
      }
      requestAnimationFrame(tick);
    }
    tick();

    window.setScene = function(eyebrow, headline, sub, metrics) {
      document.getElementById('eyebrow').textContent = eyebrow;
      document.getElementById('headline').textContent = headline;
      document.getElementById('sub').textContent = sub;
      const m = document.getElementById('metrics');
      m.innerHTML = (metrics || []).map(x => '<div class="pill-card"><div class="pill-val">'+x.v+'</div><div class="pill-lbl">'+x.l+'</div></div>').join('');
    };
  </script>
</body>
</html>`;

async function main() {
  const scriptText =
    'Why do ninety-nine percent of students study for six hours straight, and forget everything by morning? ' +
    'Because rereading notes is just coloring with extra stress. Your brain does not remember what feels easy; it remembers what makes it work. ' +
    'Real progress comes from focused sprints, honest confidence tracking, and fixing your weakest subject before exam week hits. ' +
    'Twenty-five focused minutes today beats a panicked all-nighter next week. ' +
    'Track your Learning DNA, flip your spaced-repetition cards, and outwork yesterday. Start your StudySprint today.';

  const voiceMp3 = path.join(WORK_DIR, 'motivation-voice.mp3');
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-AndrewNeural', '--rate=+3%', '--text', scriptText, '--write-media', voiceMp3],
    { stdio: 'inherit' }
  );

  const htmlFile = path.join(WORK_DIR, 'story.html');
  fs.writeFileSync(htmlFile, STORY_HTML, 'utf8');

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const cdp = await page.context().newCDPSession(page);

  const frames = [];
  let recording = true;
  cdp.on('Page.screencastFrame', async (evt) => {
    if (!recording) return;
    const idx = frames.length + 1;
    const fname = `m_${String(idx).padStart(5, '0')}.jpg`;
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
    await page.goto(`file:///${htmlFile.replace(/\\/g, '/')}`);
    await page.waitForTimeout(5500);

    await page.evaluate(() => {
      window.setScene(
        'THE ILLUSION OF BUSY WORK',
        'Rereading is just coloring with stress.',
        'Passive hours fool your ego. Active recall rewires your memory.',
        [
          { v: '6 hrs', l: 'Passive rereading' },
          { v: '20%', l: 'Retained next week' },
        ]
      );
    });
    await page.waitForTimeout(6000);

    await page.evaluate(() => {
      window.setScene(
        'THE STUDYSPRINT SHIFT',
        'Measure confidence, not just clock time.',
        'Spot neglected subjects in 3 days, flip SM-2 flashcards, and let AI Bots build your recovery plan.',
        [
          { v: '25 min', l: 'Focused Sprint' },
          { v: '1 → 5', l: 'Honest Confidence' },
          { v: 'SM-2', l: 'Spaced Recall' },
        ]
      );
    });
    await page.waitForTimeout(7000);

    await page.evaluate(() => {
      window.setScene(
        'CONSISTENCY WINS',
        'Twenty-five focused minutes beats a 2 AM all-nighter.',
        'Build your 12-week Focus Heatmap, earn daily-capped XP, and dominate your exams calmly.',
        [
          { v: '84 Days', l: 'Learning DNA' },
          { v: '100%', l: 'Exam Readiness' },
        ]
      );
    });
    await page.waitForTimeout(6500);

    await page.evaluate(() => {
      window.setScene(
        'YOUR MOVE',
        'Learn. Compete. Improve.',
        'Start your first StudySprint at studysprint-sand.vercel.app',
        []
      );
    });
    await page.waitForTimeout(5000);
  } finally {
    recording = false;
    frames.push({ file: frames[frames.length - 1]?.file, ts: Date.now() });
    try {
      await cdp.send('Page.stopScreencast');
    } catch {
      // Ignore
    }
    await browser.close();
  }

  const voDurationStr = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', voiceMp3],
    { encoding: 'utf8' }
  ).trim();
  const voDur = Math.max(20, parseFloat(voDurationStr) || 30);
  const rawTotalSec = Math.max(1, (frames[frames.length - 1].ts - frames[0].ts) / 1000);
  const scaleFactor = voDur / rawTotalSec;

  const concatLines = ['ffconcat version 1.0'];
  for (let i = 0; i < frames.length - 1; i += 1) {
    const dt = Math.max(0.016, ((frames[i + 1].ts - frames[i].ts) / 1000) * scaleFactor);
    concatLines.push(`file '${path.join(FRAMES_DIR, frames[i].file).replace(/\\/g, '/')}'`);
    concatLines.push(`duration ${dt.toFixed(4)}`);
  }
  concatLines.push(`file '${path.join(FRAMES_DIR, frames[frames.length - 2].file).replace(/\\/g, '/')}'`);
  const concatFile = path.join(WORK_DIR, 'frames.ffconcat');
  fs.writeFileSync(concatFile, concatLines.join('\n'), 'utf8');

  // Clean stereo voiceover without raw 110Hz electrical hum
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
      OUT_MP4,
    ],
    { stdio: 'inherit' }
  );

  execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height', '-of', 'default=noprint_wrappers=1', OUT_MP4],
    { stdio: 'inherit' }
  );

  for (let i = 1; i <= 5; i += 1) {
    const ts = Math.round(((i - 0.5) / 5) * voDur);
    execFileSync(
      FFMPEG,
      ['-y', '-ss', String(ts), '-i', OUT_MP4, '-vframes', '1', '-q:v', '3', path.join(WORK_DIR, `m_kf_${i}.jpg`)],
      { stdio: 'ignore' }
    );
  }
  execFileSync(
    MAGICK,
    ['montage', path.join(WORK_DIR, 'm_kf_*.jpg'), '-tile', '3x2', '-geometry', '426x240+4+4', path.join(WORK_DIR, 'motivation_qc.png')],
    { stdio: 'inherit' }
  );

  console.log(`Synced motivational video created (${frames.length - 1} frames scaled ${scaleFactor.toFixed(2)}x -> ${voDur.toFixed(2)}s):`, OUT_MP4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
