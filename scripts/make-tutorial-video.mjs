import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const EDIT_HOOK_MP4 =
  'C:\\Users\\Vishnu\\Desktop\\New folder\\vd6s.net Discipline, Focus, Obsessed _ Ainsi Bas La Vida hardtekk _ #discipline #fyp #obsessed #focus_1080p60_0-24.mp4';
const EDIT_STORY_MP4 =
  'C:\\Users\\Vishnu\\Desktop\\New folder\\vd6s.net Study Motivation Edit। solo leveling Edit।king sung jin woo। #shortsvideo #sololeveling_1080p60.mp4';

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

function generateVoiceover(text, outMp3) {
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-AndrewNeural', '--rate=+6%', '--text', text, '--write-media', outMp3],
    { stdio: 'inherit' }
  );
}

async function main() {
  // 1. Generate neural voiceover narration track
  const narrationScript =
    'Stop studying blindly, and start your StudySprint. ' +
    'Sign in to your private workspace, and personalize your academic track in seconds. ' +
    'Track your rolling seven-day study hours, smart alerts, and let four personalised AI bots build your action plan. ' +
    'Log every session with a built-in stopwatch and confidence rating, and organize daily tasks and reflections in your personal diary. ' +
    'Use Recovery Mode and the What-If Simulator to see how extra study blocks help you hit your weekly goal. ' +
    'Compete on real-user leaderboards, hover any button with Explain Mode, and turn every sprint into mastery.';

  const voiceMp3 = path.join(OUT_DIR, 'voiceover.mp3');
  generateVoiceover(narrationScript, voiceMp3);

  // 2. Capture real StudySprint UI slides
  const preview = spawn('npm.cmd', ['run', 'preview', '--', '--port', '4176', '--host', '127.0.0.1'], {
    stdio: 'ignore',
    shell: true,
  });

  await new Promise((r) => setTimeout(r, 2500));

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  try {
    await page.goto('http://127.0.0.1:4176', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await injectCaption(
      page,
      'Chapter 1 · Private Sign-In & Onboarding',
      'Sign in to your private workspace and personalize your academic track in seconds.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_01.png') });

    await page.locator('#landing-name').fill('Aanya Kapoor');
    await page.locator('#landing-email').fill('aanya@example.com');
    await page.locator('#landing-password').fill('study123');
    await page.getByRole('button', { name: 'Create Account & Personalize' }).click();
    await page.locator('#onb-school').fill('National Public School');
    await page.getByRole('button', { name: /Save Profile/i }).click();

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

    await injectCaption(
      page,
      'Chapter 3 · Study Sessions & Stopwatch',
      'Log every session with a built-in stopwatch, 1–5 confidence rating, and instant search.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_03.png') });

    await page.locator('.sidebar').getByRole('button', { name: 'Overview', exact: true }).click();
    await page.getByRole('button', { name: 'Generate 3-Day AI Plan' }).click();
    await page.waitForTimeout(300);
    await injectCaption(
      page,
      'Chapter 2 · Overview & 4 Personalised AI Bots',
      'Track rolling 7-day hours, smart alerts, and let 4 personalised AI bots build your plan.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_02.png') });

    await page.locator('.sidebar').getByRole('button', { name: 'Diary & Tasks', exact: true }).click();
    await page.locator('#task-title-input').fill('Revise Trigonometry Identities');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await page.locator('#diary-note').fill('Strong focus today — ready for timed practice tomorrow.');
    await page.getByRole('button', { name: 'Save Diary Entry' }).click();
    await injectCaption(
      page,
      'Chapter 4 · Personal Diary & Task Manager',
      'Organize priority tasks and log daily focus reflections that inform your AI Bots.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_04.png') });

    await page.locator('.sidebar').getByRole('button', { name: 'My Learning', exact: true }).click();
    await page.waitForTimeout(300);
    await injectCaption(
      page,
      'Chapter 5 · Recovery Mode & What-If Simulator',
      'Simulate extra daily study blocks and use Recovery Mode to stay on pace.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_05.png') });

    await page.locator('.sidebar').getByRole('button', { name: 'Leaderboards', exact: true }).click();
    await page.waitForTimeout(200);
    await injectCaption(
      page,
      'Chapter 6 · Real-User Leaderboards & Explain Mode (?)',
      'Compete on real-user leaderboards and hover any button with (?) to explain it.'
    );
    await page.screenshot({ path: path.join(OUT_DIR, 'slide_06.png') });
  } finally {
    await browser.close();
    preview.kill();
  }

  // 3. Build 5.5s motivational edit hook clip (1280x720 blurred-pillarbox from New folder edits)
  const hookClip = path.join(OUT_DIR, 'hook_clip.mp4');
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-ss', '1', '-t', '3.0', '-i', EDIT_HOOK_MP4,
      '-ss', '2', '-t', '3.0', '-i', EDIT_STORY_MP4,
      '-filter_complex',
      '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=18:2[bg0];' +
        '[0:v]scale=-2:720[fg0];[bg0][fg0]overlay=(W-w)/2:0,setsar=1,fps=30[v0];' +
        '[1:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=18:2[bg1];' +
        '[1:v]scale=-2:720[fg1];[bg1][fg1]overlay=(W-w)/2:0,setsar=1,fps=30[v1];' +
        '[v0][v1]xfade=transition=fade:duration=0.5:offset=2.5,format=yuv420p[vhook];' +
        '[0:a]atrim=0:3.0,asetpts=PTS-STARTPTS,afade=t=out:st=2.2:d=0.8,volume=0.22[a0];' +
        '[1:a]atrim=0:3.0,asetpts=PTS-STARTPTS,afade=t=out:st=2.2:d=0.8,volume=0.22[a1];' +
        '[a0][a1]acrossfade=d=0.5[ahook]',
      '-map', '[vhook]',
      '-map', '[ahook]',
      '-c:v', 'libx264',
      '-c:a', 'aac',
      '-ar', '48000',
      '-ac', '2',
      hookClip,
    ],
    { stdio: 'inherit' }
  );

  // 4. Combine hook clip + 6 UI walkthrough slides + neural voiceover into final MP4
  const slideInputs = ['slide_01.png', 'slide_02.png', 'slide_03.png', 'slide_04.png', 'slide_05.png', 'slide_06.png']
    .flatMap((f) => ['-loop', '1', '-t', '5.3', '-i', path.join(OUT_DIR, f)]);

  const filterComplex = [
    '[0:v]settb=AVTB,fps=30[s0]',
    '[1:v]settb=AVTB,fps=30[s1]',
    '[2:v]settb=AVTB,fps=30[s2]',
    '[3:v]settb=AVTB,fps=30[s3]',
    '[4:v]settb=AVTB,fps=30[s4]',
    '[5:v]settb=AVTB,fps=30[s5]',
    '[6:v]settb=AVTB,fps=30[s6]',
    '[s0][s1]xfade=transition=fade:duration=0.5:offset=5.0[v1]',
    '[v1][s2]xfade=transition=fade:duration=0.5:offset=9.8[v2]',
    '[v2][s3]xfade=transition=fade:duration=0.5:offset=14.6[v3]',
    '[v3][s4]xfade=transition=fade:duration=0.5:offset=19.4[v4]',
    '[v4][s5]xfade=transition=fade:duration=0.5:offset=24.2[v5]',
    '[v5][s6]xfade=transition=fade:duration=0.5:offset=29.0,format=yuv420p[vout]',
    '[0:a]apad[bg_music];[7:a]volume=1.35[vo];[bg_music][vo]amix=inputs=2:duration=longest:dropout_transition=2[aout]',
  ].join(';');

  execFileSync(
    FFMPEG,
    [
      '-y',
      '-i', hookClip,
      ...slideInputs,
      '-i', voiceMp3,
      '-filter_complex',
      filterComplex,
      '-map', '[vout]',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-ac', '2',
      '-r', '30',
      '-movflags', '+faststart',
      '-shortest',
      PUBLIC_MP4,
    ],
    { stdio: 'inherit' }
  );

  // 5. Generate QC contact sheet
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

  console.log('Narrated Visual Story MP4 generated:', PUBLIC_MP4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
