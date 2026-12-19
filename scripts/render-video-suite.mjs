import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const WORK_DIR = path.resolve('scratch-video-suite');
const OUTPUT_DIR = path.resolve('output');

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(WORK_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function loadShotDataUrl(filename) {
  const full = path.join(SHOTS_DIR, filename);
  return `data:image/png;base64,${fs.readFileSync(full).toString('base64')}`;
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Math.max(2.0, parseFloat(out) || 4.0);
}

function renderSlideHtml({ eyebrow, title, subtitle, pill, accent, bg, shot, mobileShot, layout = 'split' }) {
  const mainImg = shot ? loadShotDataUrl(shot) : '';
  const phoneImg = mobileShot ? loadShotDataUrl(mobileShot) : '';

  if (layout === 'statement') {
    return `<!doctype html>
    <html><head><meta charset="utf-8" /><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1920px; height: 1080px; overflow: hidden;
        background: ${bg}; color: #f8fafc;
        font-family: Inter, system-ui, -apple-system, sans-serif;
        display: flex; flex-direction: column; justify-content: center; padding: 110px 140px; gap: 30px;
      }
      .eyebrow {
        display: inline-flex; width: fit-content; padding: 11px 22px; border-radius: 999px;
        font-size: 20px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #e0e7ff;
      }
      h1 { font-size: 98px; line-height: 1.05; font-weight: 900; letter-spacing: -0.03em; max-width: 1450px; }
      p { font-size: 38px; line-height: 1.42; color: #cbd5e1; max-width: 1280px; }
      .pill {
        display: inline-flex; width: fit-content; padding: 18px 34px; border-radius: 16px;
        font-size: 26px; font-weight: 800; color: #fff; background: ${accent}; margin-top: 12px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      }
      .brand {
        position: absolute; bottom: 52px; left: 140px; right: 140px;
        display: flex; justify-content: space-between; align-items: center;
        font-size: 24px; font-weight: 700; color: rgba(226,232,240,0.75);
      }
    </style></head><body>
      <div class="eyebrow">${eyebrow}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
      <div class="pill">${pill}</div>
      <div class="brand"><span>StudySprint · Student Learning OS</span><span>studysprint-os.vercel.app</span></div>
    </body></html>`;
  }

  if (layout === 'phone') {
    return `<!doctype html>
    <html><head><meta charset="utf-8" /><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1920px; height: 1080px; overflow: hidden;
        background: ${bg}; color: #f8fafc;
        font-family: Inter, system-ui, -apple-system, sans-serif;
        display: grid; grid-template-columns: 1.15fr 0.85fr; align-items: center;
        padding: 76px 110px; gap: 64px;
      }
      .copy { display: flex; flex-direction: column; gap: 26px; }
      .eyebrow {
        display: inline-flex; width: fit-content; padding: 10px 20px; border-radius: 999px;
        font-size: 18px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #e0e7ff;
      }
      h1 { font-size: 74px; line-height: 1.07; font-weight: 900; letter-spacing: -0.03em; }
      p { font-size: 30px; line-height: 1.45; color: #cbd5e1; }
      .pill {
        display: inline-flex; width: fit-content; padding: 16px 30px; border-radius: 14px;
        font-size: 24px; font-weight: 800; color: #fff; background: ${accent};
        box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      }
      .phone-wrap { display: flex; justify-content: center; align-items: center; }
      .phone {
        width: 420px; border-radius: 44px; padding: 14px;
        background: linear-gradient(145deg, #334155, #0f172a);
        border: 2px solid rgba(148,163,184,0.35);
        box-shadow: 0 40px 90px rgba(0,0,0,0.72);
      }
      .phone img { width: 100%; border-radius: 32px; display: block; }
      .foot { font-size: 22px; font-weight: 700; color: #a5b4fc; margin-top: 8px; }
    </style></head><body>
      <div class="copy">
        <div class="eyebrow">${eyebrow}</div>
        <h1>${title}</h1>
        <p>${subtitle}</p>
        <div class="pill">${pill}</div>
        <div class="foot">studysprint-os.vercel.app</div>
      </div>
      <div class="phone-wrap">
        <div class="phone"><img src="${phoneImg || mainImg}" /></div>
      </div>
    </body></html>`;
  }

  // Default: sleek split layout with real 16:9 desktop screenshot inside floating browser frame
  return `<!doctype html>
  <html><head><meta charset="utf-8" /><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden;
      background: ${bg}; color: #f8fafc;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      display: grid; grid-template-columns: 0.72fr 1.28fr; align-items: center;
      padding: 68px 88px; gap: 52px;
    }
    .copy { display: flex; flex-direction: column; gap: 22px; }
    .eyebrow {
      display: inline-flex; width: fit-content; padding: 9px 18px; border-radius: 999px;
      font-size: 16px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
      background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #e0e7ff;
    }
    h1 { font-size: 58px; line-height: 1.09; font-weight: 900; letter-spacing: -0.025em; }
    p { font-size: 25px; line-height: 1.48; color: #cbd5e1; }
    .pill {
      display: inline-flex; width: fit-content; padding: 14px 26px; border-radius: 14px;
      font-size: 20px; font-weight: 800; color: #fff; background: ${accent};
      box-shadow: 0 18px 46px rgba(0,0,0,0.45);
    }
    .foot { font-size: 20px; font-weight: 700; color: #a5b4fc; margin-top: 6px; }
    .browser {
      border-radius: 22px; overflow: hidden; background: #0f172a;
      border: 2px solid rgba(148,163,184,0.32);
      box-shadow: 0 38px 90px rgba(0,0,0,0.72);
    }
    .chrome {
      height: 36px; background: #1e293b; display: flex; align-items: center;
      padding: 0 16px; gap: 8px; border-bottom: 1px solid rgba(148,163,184,0.2);
    }
    .dot { width: 11px; height: 11px; border-radius: 999px; }
    .urlbar {
      margin-left: 14px; padding: 3px 16px; border-radius: 999px; font-size: 13px;
      background: #0f172a; color: #cbd5e1; font-weight: 600;
    }
    .browser img { width: 100%; display: block; }
  </style></head><body>
    <div class="copy">
      <div class="eyebrow">${eyebrow}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
      <div class="pill">${pill}</div>
      <div class="foot">studysprint-os.vercel.app</div>
    </div>
    <div class="browser">
      <div class="chrome">
        <span class="dot" style="background:#ef4444"></span>
        <span class="dot" style="background:#f59e0b"></span>
        <span class="dot" style="background:#22c55e"></span>
        <span class="urlbar">https://studysprint-os.vercel.app</span>
      </div>
      <img src="${mainImg}" />
    </div>
  </body></html>`;
}

async function buildVideo(browser, spec) {
  const projDir = path.join(WORK_DIR, spec.id);
  fs.mkdirSync(projDir, { recursive: true });
  const segmentPaths = [];

  console.log(`\n=== Building ${spec.id} (${spec.scenes.length} scenes) ===`);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  for (let i = 0; i < spec.scenes.length; i += 1) {
    const s = spec.scenes[i];
    const tag = String(i + 1).padStart(2, '0');
    const mp3 = path.join(projDir, `s_${tag}.mp3`);
    const png = path.join(projDir, `s_${tag}.png`);
    const segMp4 = path.join(projDir, `s_${tag}.mp4`);

    // 1. Generate scene voiceover and measure EXACT duration
    execFileSync(
      PYTHON,
      [
        '-m', 'edge_tts',
        '--voice', 'en-US-AvaMultilingualNeural',
        '--rate=+4%',
        '--text', s.narration,
        '--write-media', mp3,
      ],
      { stdio: 'pipe' }
    );
    const audioDur = probeDurationSec(mp3);
    const fps = 30;
    const totalFrames = Math.ceil((audioDur + 0.35) * fps);
    const exactSec = totalFrames / fps;

    // 2. Render crisp 1920x1080 composite slide with REAL screenshot
    const html = renderSlideHtml(s);
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForTimeout(120);
    await page.screenshot({ path: png });

    // 3. Produce exact-frame-count 1280x720 H.264 + exact-duration stereo 48kHz AAC segment (0.00ms drift!)
    const zoomExpr = i % 2 === 0
      ? `zoompan=z='min(1.0+0.00022*on,1.055)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1280x720:fps=${fps}`
      : `zoompan=z='max(1.05-0.00022*on,1.0)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=1280x720:fps=${fps}`;

    execFileSync(
      FFMPEG,
      [
        '-y',
        '-loop', '1', '-i', png,
        '-i', mp3,
        '-vf', `${zoomExpr},fade=t=in:st=0:d=0.22,fade=t=out:st=${(exactSec - 0.2).toFixed(3)}:d=0.20,format=yuv420p`,
        '-af', `apad=whole_dur=${exactSec.toFixed(4)}`,
        '-frames:v', String(totalFrames),
        '-t', exactSec.toFixed(4),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', String(fps),
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
        segMp4,
      ],
      { stdio: 'pipe' }
    );

    segmentPaths.push(segMp4);
    console.log(`  Scene ${tag}/${spec.scenes.length}: ${exactSec.toFixed(2)}s (${totalFrames} frames)`);
  }

  await page.close();

  // 4. Concatenate exact segments cleanly
  const concatTxt = path.join(projDir, 'concat.txt');
  fs.writeFileSync(
    concatTxt,
    segmentPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'),
    'utf8'
  );
  const rawMerged = path.join(projDir, 'merged.mp4');
  execFileSync(
    FFMPEG,
    ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c', 'copy', rawMerged],
    { stdio: 'pipe' }
  );

  // 5. Generate subtle, warm ambient background music bed and mix gently at -24dB under clear narration
  const totalDur = probeDurationSec(rawMerged);
  const outMp4 = path.join(OUTPUT_DIR, spec.outputFile);
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-i', rawMerged,
      '-f', 'lavfi',
      '-i', `aevalsrc=0.055*sin(2*PI*110*t)+0.045*sin(2*PI*164.81*t)+0.035*sin(2*PI*220*t)+0.025*sin(2*PI*261.63*t)*sin(2*PI*0.08*t):s=48000:d=${totalDur.toFixed(3)}`,
      '-filter_complex',
      `[1:a]lowpass=f=420,afade=t=in:st=0:d=1.5,afade=t=out:st=${Math.max(0.5, totalDur - 2.0).toFixed(3)}:d=2.0,volume=0.45[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
      '-map', '0:v', '-map', '[aout]',
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-movflags', '+faststart',
      outMp4,
    ],
    { stdio: 'pipe' }
  );

  // 6. Generate QC sheet
  const qcFrames = [];
  const step = Math.max(1, Math.floor(totalDur / 6));
  const qcDir = path.join(projDir, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  for (let k = 0; k < 6; k += 1) {
    const t = Math.min(totalDur - 0.5, k * step + 0.8);
    const outJpg = path.join(qcDir, `q_${k + 1}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', t.toFixed(2), '-i', outMp4, '-frames:v', '1', '-q:v', '3', outJpg], { stdio: 'pipe' });
    qcFrames.push(outJpg);
  }
  const qcSheet = path.join(projDir, `${spec.id}_qc.png`);
  execFileSync(MAGICK, ['montage', ...qcFrames, '-tile', '3x2', '-geometry', '426x240+6+6', qcSheet], { stdio: 'pipe' });

  const probe = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', outMp4],
    { encoding: 'utf8' }
  );
  console.log(`DONE ${spec.outputFile}:`, probe.replace(/\s+/g, ' '));
}

const VIDEO_SPECS = [
  {
    id: 'focus_ad',
    outputFile: 'studysprint-focus-ad.mp4',
    scenes: [
      {
        layout: 'statement',
        bg: 'radial-gradient(circle at 22% 28%, #4c1d95 0%, #090d16 70%)',
        eyebrow: '11:42 PM · EXAM IN 9 DAYS',
        title: 'One "quick" reel just stole 45 minutes.',
        subtitle: 'YouTube Shorts. Instagram. WhatsApp pings. Studying isn’t hard — protecting your attention is.',
        pill: 'STOP THE DISTRACTION TRAP',
        accent: '#ef4444',
        narration: 'You opened YouTube for one lecture, and forty-five minutes later you are still scrolling reels.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 75% 25%, #312e81 0%, #090d16 72%)',
        eyebrow: 'MEET FOCUS SHIELD',
        title: 'Block Instagram, YouTube & Games in one tap.',
        subtitle: 'Pick a preset — Exam Lockdown, Social Detox, or Deep Work — and track your Focus Integrity score live.',
        pill: 'INTEGRITY: 100% · 0 SWITCHES',
        accent: '#22c55e',
        shot: '04_focus_shield.png',
        narration: 'Meet StudySprint Focus Shield. Pick the apps that break your focus, hit Activate, and lock into a real sprint with zero tab switches.',
      },
      {
        layout: 'phone',
        bg: 'radial-gradient(circle at 25% 50%, #1e1b4b 0%, #020617 75%)',
        eyebrow: 'WEB + NATIVE ANDROID APP',
        title: 'Built to run effortlessly on Android.',
        subtitle: 'Offline PWA + native AccessibilityService app blocker source ready to block distracting apps system-wide.',
        pill: 'ANDROID & OFFLINE READY',
        accent: '#6366f1',
        mobileShot: '10_mobile_overview.png',
        narration: 'It runs smoothly on Android as an installable offline app, with native app-blocking support for Instagram, YouTube, and games.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 50% 45%, #4338ca 0%, #020617 78%)',
        eyebrow: 'TRY IT FREE TODAY',
        title: 'Lock in tonight. Outwork yesterday.',
        subtitle: 'Every focused sprint updates your 7-day analytics, XP, and real-student league rank automatically.',
        pill: 'START AT STUDYSPRINT-OS.VERCEL.APP',
        accent: '#f59e0b',
        shot: '03_overview.png',
        narration: 'Stop negotiating with your phone. Lock in tonight and start your first sprint at studysprint-os.vercel.app.',
      },
    ],
  },
  {
    id: 'learning_os_demo',
    outputFile: 'studysprint-learning-os-demo.mp4',
    scenes: [
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 20% 25%, #1e1b4b 0%, #090d16 74%)',
        eyebrow: 'STUDYSPRINT LEARNING OS',
        title: 'Your entire study life. One command centre.',
        subtitle: 'Rolling 7-day study hours, live weekly progress, exam countdowns, and neglected-subject smart alerts.',
        pill: 'REAL DATA · ZERO FAKE STATS',
        accent: '#6366f1',
        shot: '03_overview.png',
        narration: 'Welcome to StudySprint — one clean command centre that tracks your real rolling seven-day study hours and alerts you before you fall behind.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 75% 25%, #312e81 0%, #090d16 74%)',
        eyebrow: '4 AI BOTS + SM-2 FLASHCARDS',
        title: 'Turn weak topics into a 3-day game plan.',
        subtitle: 'Planner, Concept Tutor, Exam Strategist, and Diary Bots turn your sessions into actionable tasks and sprints.',
        pill: '4 PERSONALIZED AI BOTS',
        accent: '#3b82f6',
        shot: '07_ai_bots.png',
        narration: 'Four personalized AI study bots read your weak subjects and build concrete three-day plans, paired with spaced repetition flashcards.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 30% 70%, #064e3b 0%, #090d16 76%)',
        eyebrow: 'KANBAN + STUDY DIARY + HEATMAP',
        title: 'Clear tasks. Calmer mind. Visible momentum.',
        subtitle: 'Drag through To Do, Doing, and Done while tracking daily mood reflections and your 12-week focus heatmap.',
        pill: '12-WEEK FOCUS HEATMAP',
        accent: '#22c55e',
        shot: '08_analytics.png',
        narration: 'Organize priorities on a Kanban board, reflect in your study diary, and watch your twelve-week consistency heatmap light up.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 50% 45%, #4338ca 0%, #020617 78%)',
        eyebrow: 'REAL STUDENT LEAGUES',
        title: 'Bronze to Master. Zero fake bots.',
        subtitle: 'Fair daily-capped XP rewards steady consistency — not unhealthy cramming.',
        pill: 'VISIT STUDYSPRINT-OS.VERCEL.APP',
        accent: '#f59e0b',
        shot: '09_leaderboards.png',
        narration: 'Climb from Bronze to Master with fair daily-capped XP. Try StudySprint free today at studysprint-os.vercel.app.',
      },
    ],
  },
  {
    id: 'flagship_showcase',
    outputFile: 'studysprint-showcase.mp4',
    scenes: [
      {
        layout: 'statement',
        bg: 'radial-gradient(circle at 20% 25%, #3b0764 0%, #060913 72%)',
        eyebrow: '11:42 PM · EXAMS COMING FAST',
        title: 'Ever study all day... and still feel behind?',
        subtitle: 'Three tabs open. Forty minutes lost to shorts. Twelve pending chapters. Zero proof of what actually moved forward.',
        pill: 'EVERY STUDENT KNOWS THIS FEELING',
        accent: '#ef4444',
        narration: 'It is almost midnight. Your exams are getting closer. You sat at your desk for hours, yet somehow you still feel behind. You opened YouTube for one concept video, blinked, and lost an hour to shorts.',
      },
      {
        layout: 'statement',
        bg: 'radial-gradient(circle at 80% 25%, #1e1b4b 0%, #060913 75%)',
        eyebrow: 'THE REAL PROBLEM',
        title: 'You’re not lazy. Your study system is scattered.',
        subtitle: 'A plain timer can’t block Instagram. A notes app can’t tell you Chemistry confidence is dropping. And fake streaks don’t pass exams.',
        pill: 'YOU NEED ONE SYSTEM',
        accent: '#f59e0b',
        narration: 'Here is the truth: you are not lazy. Your tools are just disconnected. A stopwatch cannot stop Instagram. A checklist cannot warn you that Chemistry confidence is slipping. And mindless streaks do not equal mastery.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 30% 30%, #312e81 0%, #020617 75%)',
        eyebrow: 'INTRODUCING STUDYSPRINT',
        title: 'Stop studying blind. Sprint with proof.',
        subtitle: 'StudySprint brings focus blocking, real study analytics, AI planning, flashcards, and fair student competition into one fast workspace.',
        pill: 'STUDENT LEARNING OS',
        accent: '#6366f1',
        shot: '01_intro_split.png',
        narration: 'That is why we built StudySprint — a personal Student Learning OS built around one simple loop: kill the distraction, focus with purpose, track what actually worked, and see real progress every single week.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 72% 28%, #1e293b 0%, #020617 78%)',
        eyebrow: 'FAST & PRIVATE',
        title: 'Start in seconds. Your data stays yours.',
        subtitle: 'Create a private account, preview your weekly sprint target immediately, and sign in on laptop or Android anytime.',
        pill: 'NO CLUTTER · GOOGLE READY',
        accent: '#3b82f6',
        shot: '02_landing_login.png',
        narration: 'Getting started takes seconds. Preview your daily sprint pace right on the homepage, create a private account or sign in with Google once enabled, and your data stays isolated to you.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 20% 50%, #312e81 0%, #060913 76%)',
        eyebrow: 'FIRST: PROTECT YOUR ATTENTION',
        title: 'Meet Focus Shield. Lock distractions out.',
        subtitle: 'Select Instagram, YouTube, WhatsApp, Snapchat, Discord, or custom sites. Track tab switches and protect your Focus Integrity score.',
        pill: 'EXAM LOCKDOWN · SOCIAL DETOX',
        accent: '#22c55e',
        shot: '04_focus_shield.png',
        narration: 'First, protect your attention. Inside Focus Shield, choose a preset like Exam Lockdown or Social Detox, add custom distracting sites, and hit Activate. In the browser, it tracks every tab switch and scores your Focus Integrity live.',
      },
      {
        layout: 'phone',
        bg: 'radial-gradient(circle at 75% 40%, #1e1b4b 0%, #020617 78%)',
        eyebrow: 'ANDROID APP & OFFLINE PWA',
        title: 'Blocking apps right where distraction lives.',
        subtitle: 'Install StudySprint straight to your Android home screen — offline-ready, thumb-friendly, with native AccessibilityService app-blocker source ready to build.',
        pill: 'MADE FOR ANDROID STUDENTS',
        accent: '#6366f1',
        mobileShot: '10_mobile_overview.png',
        narration: 'Because real distractions happen on your phone, StudySprint is built for Android too. Install it as a fast offline app, and pair it with our native Android Focus Shield project that uses AccessibilityService to pull you right back whenever you accidentally open Instagram or YouTube during a sprint.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 30% 25%, #0f172a 0%, #020617 78%)',
        eyebrow: 'CLARITY OVER GUESSWORK',
        title: 'Know what you studied — and what you neglected.',
        subtitle: 'Your live dashboard turns rolling 7-day minutes, exam countdowns, and 1–5 confidence ratings into instant next-step alerts.',
        pill: 'ROLLING 7-DAY INTELLIGENCE',
        accent: '#6366f1',
        shot: '03_overview.png',
        narration: 'Every time you finish a session, you stop guessing. StudySprint instantly shows your true seven-day total, remaining weekly target, exam countdown, and the exact subject where your confidence is lowest — before exam week catches you off guard.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 75% 20%, #312e81 0%, #060913 76%)',
        eyebrow: 'SMART GUIDANCE',
        title: 'Four AI study bots tailored to your week.',
        subtitle: 'Planner, Concept Tutor, Exam Strategist, and Diary Bots turn your real numbers into concrete 3-day plans and SM-2 flashcard reviews.',
        pill: '1-CLICK PLAN → TASK → SPRINT',
        accent: '#3b82f6',
        shot: '07_ai_bots.png',
        narration: 'Need a plan when you are overwhelmed? Four specialized AI study bots read your actual sessions, pending tasks, and mood notes to build a realistic three-day game plan — while spaced repetition flashcards lock concepts into long-term memory.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 25% 75%, #064e3b 0%, #060913 78%)',
        eyebrow: 'CALM PRODUCTIVITY',
        title: 'Plan visually. Reflect honestly.',
        subtitle: 'Move assignments from To Do to Done on a clean Kanban board, and capture daily wins or blockers inside your personal study diary.',
        pill: 'DIARY + KANBAN WORKSPACE',
        accent: '#10b981',
        shot: '06_diary_kanban.png',
        narration: 'When everything lives in your head, stress skyrockets. Drop tasks onto your Kanban board, move them smoothly from To Do to Done, and write a two-line reflection in your study diary so tomorrow starts with total clarity.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 60% 30%, #1e1b4b 0%, #020617 78%)',
        eyebrow: 'VISUAL MOMENTUM',
        title: 'Watch your consistency light up week after week.',
        subtitle: 'Daily trends, subject balance bars, a 12-week consistency heatmap, and 5-axis Learning DNA make effort impossible to ignore.',
        pill: '12-WEEK HEATMAP · LEARNING DNA',
        accent: '#818cf8',
        shot: '08_analytics.png',
        narration: 'Motivation fades, but visual proof sticks. Watch your daily trend climb, balance every subject, and fill your twelve-week consistency heatmap until breaking the chain feels unthinkable.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 40% 60%, #4c1d95 0%, #020617 78%)',
        eyebrow: 'HEALTHY COMPETITION',
        title: 'Real students. Fair leagues. Zero burnout.',
        subtitle: 'Daily-capped XP rewards steady daily effort across Bronze to Master leagues — never toxic 14-hour cramming or fake bots.',
        pill: 'BRONZE → MASTER LEAGUES',
        accent: '#f59e0b',
        shot: '09_leaderboards.png',
        narration: 'And because studying alone gets boring, StudySprint turns consistency into a fair game. Daily-capped XP rewards real habits instead of unhealthy cramming, with honest standings across real registered student accounts.',
      },
      {
        layout: 'split',
        bg: 'radial-gradient(circle at 50% 45%, #4338ca 0%, #020617 78%)',
        eyebrow: 'READY FOR YOUR NEXT CHAPTER?',
        title: 'Dark mode. Offline ready. Built for students.',
        subtitle: 'One visit is all it takes to feel the difference. Open StudySprint, lock in one 25-minute sprint, and own your week.',
        pill: 'TRY STUDYSPRINT-OS.VERCEL.APP',
        accent: '#22c55e',
        shot: '11_overview_dark.png',
        narration: 'Light mode, dark mode, offline support, Android Focus Shield, and zero clutter. You do not need to overhaul your whole life tonight — just visit studysprint-os.vercel.app, start one focused sprint, and prove to yourself what you can build.',
      },
    ],
  },
];

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const spec of VIDEO_SPECS) {
      await buildVideo(browser, spec);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
