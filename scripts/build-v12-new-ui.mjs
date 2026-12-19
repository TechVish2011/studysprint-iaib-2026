import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';

const AUD_DIR = path.resolve('scratch-approved-v11/audio');
const SHOTS_DIR = path.resolve('scratch-assets/shots');
const MEME_DIR = path.resolve('scratch-memes-v8/memes');
const V12_DIR = path.resolve('scratch-v13-latest-ui');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V12_DIR, { recursive: true, force: true });
fs.mkdirSync(V12_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

const cache = new Map();
const dUrl = (file, mime) => {
  if (!cache.has(file)) cache.set(file, `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`);
  return cache.get(file);
};

// All 25 beats using the BRAND-NEW warm charcoal + fiery orange (#ea580c) + cream UI screenshots!
// Zero old purple UI screenshots, zero frantic flashing pills, zero "tupp-tupp" pop spam.
const SCENES = [
  { id: '01', kind: 'clock', tag: '11:47 PM', headline: '00:05', sub: '“One quick lecture.”' },
  { id: '02', kind: 'meme_pair', tag: '47 MIN GONE', leftImg: 'pancakes.jpg', leftLbl: 'PANCAKE REEL · 0% PHYSICS', rightImg: 'sad_edit.jpg', rightLbl: '3 SAD BREAKUP EDITS' },
  { id: '03', kind: 'meme_single', tag: '12:34 AM · PAGE 2', headline: 'NEWTON\nWAITING', sub: "BRO, YOU'RE COOKED", img: 'newton.jpg', accent: '#ef4444', emoji: '💀' },
  { id: '04', kind: 'statement', tag: 'WATCH 2 MINUTES', headline: 'FIX TONIGHT', sub: 'LINK AT THE END' },
  { id: '05', kind: 'meme_single', tag: 'NOT LAZY', headline: 'YOUR TOOLS\nCHEER ON', sub: 'TIMER: “GREAT SCROLL!”', img: 'dog.jpg', accent: '#ea580c', flip: true },
  { id: '06', kind: 'shot', shot: '01_intro_split.png', tag: 'LATEST UI · ONE OS', headline: 'STUDYSPRINT' },
  { id: '07', kind: 'shot_spot', shot: '02_landing_login.png', tag: 'ONE-TAP GOOGLE', headline: 'PRIVATE WORKSPACE', box: 'bottom:7%;right:6%;width:35%;height:10%;border-color:#22c55e' },
  { id: '08', kind: 'shot_spot', shot: '04_focus_shield.png', tag: 'FOCUS SHIELD · ON', headline: 'BLOCKED MID-SPRINT', box: 'top:22%;left:18%;width:64%;height:34%;border-color:#38bdf8' },
  { id: '09', kind: 'shot', shot: '04_focus_shield.png', tag: 'TAB WATCH', headline: 'INTEGRITY SCORE' },
  { id: '10', kind: 'phone', shot: '10_mobile_overview.png', tag: 'ANDROID READY', headline: 'PHONE\nLOCKED', sub: 'NO MIDNIGHT AMBUSH' },
  { id: '11', kind: 'phone', shot: '10_mobile_overview.png', tag: '3.17 MB APK', headline: 'FOCUS\nSHIELD APK', sub: 'ACCESSIBILITY SERVICE' },
  { id: '12', kind: 'shot', shot: '05_study_sessions.png', tag: '10 SECONDS', headline: 'HONEST 1–5 LOG' },
  { id: '13', kind: 'shot', shot: '03_overview.png', tag: 'NO MONDAY RESET', headline: 'LAST 7 DAYS' },
  { id: '14', kind: 'shot_spot', shot: '03_overview.png', tag: 'WEAK SPOT · 2.3/5', headline: 'CHEMISTRY FLAGGED', box: 'top:36%;right:2%;width:20%;height:20%;border-color:#ef4444' },
  { id: '15', kind: 'emoji_card', shot: '03_overview.png', tag: '3 DAYS IDLE', headline: 'SMART ALERTS\nROAST FIRST', sub: '“WHERE WERE YOU?”', emoji: '😒', accent: '#f59e0b' },
  { id: '16', kind: 'shot', shot: '07_ai_bots.png', tag: 'GEMINI 2.5 FLASH', headline: 'BUILT-IN AI COACH' },
  { id: '17', kind: 'shot', shot: '07_ai_bots.png', tag: 'DAY 1 → DAY 21', headline: 'SM-2 FLASHCARDS' },
  { id: '18', kind: 'statement', tag: 'PLOT TWIST', headline: 'NOT JUST\nA DASHBOARD', sub: 'DISTRACTION-FREE SQUADS' },
  { id: '19', kind: 'shot', shot: '12_study_rooms.png', tag: 'SPRINT MUTED · @COACH', headline: 'STUDY ROOMS' },
  { id: '20', kind: 'shot', shot: '13_plan_future.png', tag: 'CAREER & FORECAST', headline: 'PLAN YOUR FUTURE' },
  { id: '21', kind: 'shot', shot: '06_diary_kanban.png', tag: 'TO DO → DONE', headline: 'KANBAN BOARD' },
  { id: '22', kind: 'shot', shot: '06_diary_kanban.png', tag: '2-LINE RESET', headline: 'STUDY DIARY' },
  { id: '23', kind: 'shot', shot: '08_analytics.png', tag: '84 DAYS LIT', headline: 'PROOF HEATMAP' },
  { id: '24', kind: 'emoji_card', shot: '09_leaderboards.png', tag: 'BRONZE → MASTER', headline: 'FAIR XP.\nZERO BOTS.', sub: '∫ e^(x²) dx = 😰', emoji: '🤖', accent: '#38bdf8' },
  { id: '25', kind: 'outro' },
];

function buildHtml(s, i) {
  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#f8fafc;background:#07111f;position:relative}
    .bg{position:absolute;inset:0;background:radial-gradient(circle at 18% 20%,rgba(59,130,246,0.28),transparent 52%),radial-gradient(circle at 82% 78%,rgba(6,182,212,0.22),transparent 52%),radial-gradient(circle at 55% 15%,rgba(250,204,21,0.08),transparent 42%),#07111f}
    .grid{position:absolute;inset:-48px;background-image:linear-gradient(rgba(56,189,248,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.07) 1px,transparent 1px);background-size:52px 52px}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:34px 56px}
    .big{font-size:66px;font-weight:900;letter-spacing:-0.04em;line-height:1.03}
    .chip{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;font-size:14px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.9);border:2px solid #38bdf8;color:#e0f2fe;box-shadow:0 14px 36px rgba(0,0,0,0.45)}
    .ui{border-radius:20px;overflow:hidden;border:2px solid rgba(56,189,248,0.38);background:#0f172a;box-shadow:0 34px 86px rgba(0,0,0,0.72)}
    .ui img{width:100%;display:block}
    .sticker{border-radius:28px;overflow:hidden;border:4px solid #bae6fd;box-shadow:0 28px 70px rgba(0,0,0,0.72)}
    .sticker img{width:100%;height:100%;object-fit:cover;display:block}
    .wm{position:absolute;top:20px;right:28px;font-size:12px;font-weight:700;color:rgba(186,230,253,0.75);z-index:15}
    .idx{position:absolute;bottom:18px;left:28px;font-size:12px;font-weight:800;color:rgba(203,213,225,0.68);z-index:15;letter-spacing:0.14em}
    .rail{position:absolute;bottom:0;left:0;height:5px;background:linear-gradient(90deg,#3b82f6,#06b6d4,#facc15);z-index:20}
    .tile{width:146px;height:146px;border-radius:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-weight:900;font-size:14px;letter-spacing:0.08em;border:3px solid rgba(255,255,255,0.35);position:relative;box-shadow:0 22px 54px rgba(0,0,0,0.72)}
    .lx{position:absolute;inset:0;border-radius:25px;background:rgba(127,29,29,0.76);display:flex;align-items:center;justify-content:center;font-size:74px;color:#fecaca}
  </style></head><body><div class="bg"></div><div id="g" class="grid"></div>
  <div class="wm">studysprint-os.vercel.app</div>
  <div class="idx">${s.id} / 25</div>
  <div id="rail" class="rail"></div>`;

  let body = '';
  let anim = '';

  if (s.kind === 'clock') {
    body = `<div class="stage" style="flex-direction:column;gap:26px">
      <div class="chip" style="border-color:#ef4444;color:#fca5a5">${s.tag}</div>
      <div id="m" class="big" style="font-size:164px;color:#fb923c;font-variant-numeric:tabular-nums">${s.headline}</div>
      <div class="chip">${s.sub}</div>
    </div>`;
    anim = `const n=Math.min(5,1+Math.floor(ease(t/3.6)*4));m.textContent='00:0'+n;m.style.transform='scale('+(0.94+0.06*back(t/0.45))+')';`;
  } else if (s.kind === 'statement') {
    body = `<div class="stage" style="flex-direction:column;gap:26px;text-align:center">
      <div class="chip" style="background:#2563eb;color:#fff">${s.tag}</div>
      <div id="m" class="big" style="font-size:82px;white-space:pre-line">${s.headline}</div>
      <div class="chip" style="border-color:#22c55e;color:#86efac;font-size:18px">${s.sub}</div>
    </div>`;
    anim = `m.style.transform='scale('+(0.9+0.1*back(t/0.45))+')';`;
  } else if (s.kind === 'meme_pair') {
    const l = dUrl(path.join(MEME_DIR, s.leftImg), 'image/jpeg');
    const r = dUrl(path.join(MEME_DIR, s.rightImg), 'image/jpeg');
    body = `<div class="stage" style="gap:44px">
      <div id="ml" style="display:flex;flex-direction:column;align-items:center;gap:16px">
        <div class="sticker" style="width:400px;height:400px;border-color:#f59e0b"><img src="${l}"/></div>
        <div class="chip" style="border-color:#f59e0b">${s.leftLbl}</div>
      </div>
      <div id="mr" style="display:flex;flex-direction:column;align-items:center;gap:16px">
        <div class="sticker" style="width:400px;height:400px;border-color:#cbd5e1"><img src="${r}"/></div>
        <div class="chip" style="border-color:#94a3b8;color:#e2e8f0">${s.rightLbl}</div>
      </div>
      <div class="chip" style="position:absolute;top:36px;background:#dc2626;border-color:#fca5a5;color:#fff;font-size:17px">${s.tag}</div>
    </div>`;
    anim = `const q1=back(t/0.45),q2=back((t-1.6)/0.45);ml.style.transform='rotate(-2deg) scale('+(0.82+0.18*q1)+')';mr.style.opacity=t>1.5?1:0;mr.style.transform='rotate(2deg) scale('+(0.8+0.2*q2)+')';`;
  } else if (s.kind === 'meme_single') {
    const im = dUrl(path.join(MEME_DIR, s.img), 'image/jpeg');
    const txt = `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:20px;max-width:480px">
      <div class="chip" style="border-color:${s.accent}">${s.tag}</div>
      <div class="big" style="font-size:74px;white-space:pre-line;color:${s.accent === '#ef4444' ? '#fca5a5' : '#f8fafc'}">${s.headline}</div>
      <div class="chip" style="background:${s.accent};color:#fff;font-size:17px">${s.sub}</div>
    </div>`;
    const pic = `<div id="m" class="sticker" style="width:430px;height:430px;border-color:${s.accent};position:relative"><img src="${im}"/>${s.emoji ? `<div style="position:absolute;top:16px;right:16px;font-size:62px">${s.emoji}</div>` : ''}</div>`;
    body = `<div class="stage" style="gap:52px">${s.flip ? txt + pic : pic + txt}</div>`;
    anim = `m.style.transform='scale('+(0.85+0.15*back(t/0.48))+') rotate('+Math.sin(t*1.6)*1.5+'deg)';`;
  } else if (s.kind === 'shot' || s.kind === 'shot_spot') {
    const im = dUrl(path.join(SHOTS_DIR, s.shot), 'image/png');
    body = `<div class="stage" style="flex-direction:column;gap:20px">
      <div style="display:flex;align-items:center;gap:14px">
        <div class="big" style="font-size:48px">${s.headline}</div>
        <div class="chip" style="background:#2563eb;color:#fff">${s.tag}</div>
      </div>
      <div id="m" class="ui" style="width:980px;position:relative">
        <img src="${im}"/>
        ${s.box ? `<div style="position:absolute;${s.box};border-width:5px;border-style:solid;border-radius:14px;box-shadow:0 0 0 10px rgba(234,88,12,0.22)"></div>` : ''}
      </div>
    </div>`;
    anim = `const q=back(t/0.55);m.style.transform='perspective(1200px) rotateX('+((1-q)*6)+'deg) scale('+(0.94+0.06*q+t*0.008)+')';`;
  } else if (s.kind === 'shield_apps') {
    const bg = dUrl(path.join(SHOTS_DIR, s.shot), 'image/png');
    body = `<img src="${bg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.15;filter:blur(5px)"/>
    <div class="stage" style="flex-direction:column;gap:34px">
      <div class="chip" style="background:#16a34a;border-color:#86efac;color:#fff;font-size:17px">🛡️ FOCUS SHIELD ON</div>
      <div class="big" style="font-size:64px">BLOCKED MID-SPRINT</div>
      <div style="display:flex;gap:30px">
        <div id="a0" class="tile" style="background:linear-gradient(135deg,#f59e0b,#e11d48,#7c3aed)"><span>INSTAGRAM</span><div id="x0" class="lx">✕</div></div>
        <div id="a1" class="tile" style="background:linear-gradient(135deg,#dc2626,#991b1b)"><span>YOUTUBE</span><div id="x1" class="lx">✕</div></div>
        <div id="a2" class="tile" style="background:linear-gradient(135deg,#ec4899,#f97316,#4c1d95)"><div style="font-size:40px;line-height:0.95">GTA<br/>VI</div><div id="x2" class="lx">✕</div></div>
        <div id="a3" class="tile" style="background:linear-gradient(135deg,#5865f2,#3730a3)"><span>DISCORD</span><div id="x3" class="lx">✕</div></div>
      </div>
    </div>`;
    anim = `for(let k=0;k<4;k++){const a=document.getElementById('a'+k),x=document.getElementById('x'+k),lt=1.2+k*0.35;a.style.transform='scale('+(0.88+0.12*back((t-k*0.18)/0.38))+')';x.style.opacity=t>lt?'1':'0';}`;
  } else if (s.kind === 'phone') {
    const im = dUrl(path.join(SHOTS_DIR, s.shot), 'image/png');
    body = `<div class="stage" style="gap:68px">
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:20px">
        <div class="chip" style="background:#2563eb;color:#fff">${s.tag}</div>
        <div class="big" style="font-size:68px;white-space:pre-line">${s.headline}</div>
        <div class="chip" style="border-color:#22c55e;color:#86efac">${s.sub}</div>
      </div>
      <div id="m" style="width:274px;padding:10px;border-radius:36px;background:linear-gradient(145deg,#44403c,#1c1917);border:2px solid rgba(251,146,60,0.45);box-shadow:0 36px 90px rgba(0,0,0,0.8)">
        <img src="${im}" style="width:100%;border-radius:26px;display:block"/>
      </div>
    </div>`;
    anim = `m.style.transform='translateY('+(Math.sin(t*1.8)*7)+'px) rotate(-2deg) scale('+(0.92+0.08*back(t/0.5))+')';`;
  } else if (s.kind === 'emoji_card') {
    const bg = dUrl(path.join(SHOTS_DIR, s.shot), 'image/png');
    body = `<img src="${bg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.14;filter:blur(4px)"/>
    <div class="stage" style="gap:52px">
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:20px;max-width:500px">
        <div class="chip" style="border-color:${s.accent}">${s.tag}</div>
        <div class="big" style="font-size:64px;white-space:pre-line">${s.headline}</div>
        <div class="chip" style="border-color:${s.accent};color:#fed7aa">${s.sub}</div>
      </div>
      <div id="m" style="width:370px;height:370px;border-radius:32px;display:flex;align-items:center;justify-content:center;font-size:150px;background:rgba(28,25,23,0.95);border:3px solid ${s.accent};box-shadow:0 28px 70px rgba(0,0,0,0.75)">${s.emoji}</div>
    </div>`;
    anim = `m.style.transform='scale('+(0.86+0.14*back(t/0.45))+')';`;
  } else {
    body = `<div class="stage" style="flex-direction:column;gap:24px;text-align:center">
      <div style="font-size:74px">⚡</div>
      <div class="big" style="font-size:70px">STUDYSPRINT</div>
      <div class="chip" style="background:#2563eb;border-color:#7dd3fc;color:#fff;font-size:24px;padding:15px 36px">studysprint-os.vercel.app</div>
      <div style="display:flex;gap:28px;align-items:center;padding:18px 32px;border-radius:18px;background:rgba(15,23,42,0.92);border:2px solid rgba(56,189,248,0.45);margin-top:8px">
        <div style="text-align:left"><div style="font-size:11px;font-weight:800;color:#7dd3fc;letter-spacing:0.12em">CREATOR</div><div style="font-size:24px;font-weight:900">Vishnu Pratap Singh</div></div>
        <div style="width:1px;height:42px;background:rgba(148,163,184,0.35)"></div>
        <div style="text-align:left;font-size:15px;line-height:1.7">
          <div><strong>GitHub:</strong> github.com/TechVish2011</div>
          <div><strong style="color:#facc15">LinkedIn:</strong> linkedin.com/in/vishverse7</div>
        </div>
      </div>
    </div>`;
    anim = ``;
  }

  return `${head}${body}<script>
    function ease(x){return 1-Math.pow(1-Math.max(0,Math.min(1,x)),3)}
    function back(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
    const g=document.getElementById('g'),rail=document.getElementById('rail'),m=document.getElementById('m'),ml=document.getElementById('ml'),mr=document.getElementById('mr');
    window.__seek=(t,gp)=>{g.style.transform='translate('+((t*14)%52)+'px,'+((t*9)%52)+'px)';rail.style.width=(gp*100).toFixed(2)+'%';${anim}};
    window.__seek(0,${i / 25});
  </script></body></html>`;
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const durs = SCENES.map((s) => probe(path.join(AUD_DIR, `b_${s.id}.mp3`)));
  const rawTotal = durs.reduce((a, b) => a + b, 0);
  const pad = Math.min(0.65, Math.max(0.22, (165 - rawTotal) / 25));
  console.log(`V12 NEW-UI (+5% Andrew) RAW: ${rawTotal.toFixed(2)}s | PAD: ${pad.toFixed(2)}s | EST: ${(rawTotal + 25 * pad).toFixed(2)}s`);

  const segs = [];
  const cutTimes = [];
  let acc = 0;
  const fps = 12;
  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i];
    const targetSec = durs[i] + pad;
    const frames = Math.ceil(targetSec * fps);
    const dir = path.join(V12_DIR, `f_${s.id}`);
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(V12_DIR, `h_${s.id}.html`);
    fs.writeFileSync(hf, buildHtml(s, i), 'utf8');
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < frames; f += 1) {
      await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: f / fps, gV: (acc + f / fps) / (rawTotal + 25 * pad) });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86 });
    }
    const seg = path.join(V12_DIR, `out_${s.id}.mp4`);
    execFileSync(FFMPEG, [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', path.join(AUD_DIR, `b_${s.id}.mp3`),
      '-vf', `fade=t=in:st=0:d=0.14,fade=t=out:st=${(targetSec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
      '-af', `apad=whole_dur=${targetSec.toFixed(4)}`, '-t', targetSec.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ], { stdio: 'pipe' });
    cutTimes.push(acc);
    acc += probe(seg);
    segs.push(seg);
    console.log(`V12 ${s.id}/25 (${targetSec.toFixed(2)}s)`);
  }
  await browser.close();

  const ct = path.join(V12_DIR, 'concat_v12.txt');
  fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V12_DIR, 'merged_v12.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  // Clean minimal SFX: ONLY 6 subtle purposeful cues (zero "tupp-tupp" pop spam!)
  const sr = 48000;
  const n = Math.ceil(acc * sr);
  const buf = new Float32Array(n);
  const thud = (s, a = 0.18, d = 0.28) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (88 - t * 105) * t) * Math.exp(-t * 11) * a;
    }
  };
  const chime = (s, a = 0.11) => {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((s + k * 0.09) * sr);
      for (let i = 0; i < Math.floor(0.6 * sr) && s0 + i < n; i += 1) {
        const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 4.8) * a;
      }
    });
  };
  thud(cutTimes[1] + 1.6, 0.18, 0.28);
  thud(cutTimes[2] + 1.8, 0.20, 0.30);
  chime(cutTimes[3] + 0.08, 0.11);
  thud(cutTimes[7] + 1.2, 0.18, 0.22);
  chime(cutTimes[15] + 0.08, 0.10);
  chime(cutTimes[24] + 0.15, 0.13);

  const sfxWav = path.join(V12_DIR, 'sfx_v12.wav');
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(sfxWav, wav);

  execFileSync(FFMPEG, [
    '-y', '-i', merged, '-i', sfxWav,
    '-f', 'lavfi', '-i', `aevalsrc=0.028*sin(2*PI*110*t)+0.02*sin(2*PI*164.81*t)+0.015*sin(2*PI*220*t):s=48000:d=${acc.toFixed(3)}`,
    '-filter_complex',
    `[0:a]highpass=f=85,equalizer=f=220:t=q:w=1.2:g=2.2,equalizer=f=3800:t=q:w=1.5:g=-1.8,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11[vo];` +
    `[2:a]lowpass=f=360,afade=t=in:st=0:d=1.5,afade=t=out:st=${Math.max(0.5, acc - 2.2).toFixed(3)}:d=2.2,volume=0.16[bg];` +
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.50[sfx];` +
    `[vo][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(V12_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const picks = [cutTimes[5] + 2.5, cutTimes[6] + 2.5, cutTimes[12] + 2.5, cutTimes[13] + 2.5, cutTimes[18] + 2.5, cutTimes[19] + 2.5, cutTimes[23] + 2.5, cutTimes[24] + 2.5];
  const qcs = picks.map((ts, k) => {
    const outJ = path.join(qcDir, `q_${k + 1}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(acc - 0.5, ts).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    return outJ;
  });
  const qcSheet = path.join(V12_DIR, 'qc_v12.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x2', '-geometry', '384x216+6+6', qcSheet], { stdio: 'pipe' });
  console.log('QC_V12:', qcSheet);
  console.log('V12_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
