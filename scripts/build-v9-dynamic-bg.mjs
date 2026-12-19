import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';

const V8_DIR = path.resolve('scratch-memes-v8');
const AUD_DIR = path.join(V8_DIR, 'audio');
const MEME_DIR = path.join(V8_DIR, 'memes');
const V9_DIR = path.resolve('scratch-v9-dynamic');
const V4_DIR = path.resolve('scratch-visual-showcase-v4');
const V7_DIR = path.resolve('scratch-video-handoff-v7');
const SHOTS_DIR = path.resolve('scratch-assets/shots');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V9_DIR, { recursive: true, force: true });
fs.mkdirSync(V9_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

const dataCache = new Map();
const dUrl = (file, mime) => {
  if (!dataCache.has(file)) dataCache.set(file, `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`);
  return dataCache.get(file);
};

// 6 distinct background worlds so the video NEVER feels stuck on one flat dark navy screen!
const WORLDS = {
  crimson: { bg: 'radial-gradient(circle at 20% 20%,#3b0a18 0%,#14050b 55%,#060205 100%)', line: 'rgba(244,63,94,0.12)', orb1: '#e11d48', orb2: '#f97316', ink: '#f8fafc' },
  amber: { bg: 'radial-gradient(circle at 75% 25%,#3a2305 0%,#140d04 58%,#060402 100%)', line: 'rgba(245,158,11,0.13)', orb1: '#f59e0b', orb2: '#ef4444', ink: '#f8fafc' },
  emerald: { bg: 'radial-gradient(circle at 25% 75%,#063528 0%,#041712 58%,#020907 100%)', line: 'rgba(34,197,94,0.12)', orb1: '#22c55e', orb2: '#14b8a6', ink: '#f8fafc' },
  violet: { bg: 'radial-gradient(circle at 80% 70%,#2a1052 0%,#100626 58%,#04020d 100%)', line: 'rgba(139,92,246,0.13)', orb1: '#8b5cf6', orb2: '#ec4899', ink: '#f8fafc' },
  cyan: { bg: 'radial-gradient(circle at 30% 20%,#082f49 0%,#051424 58%,#02070d 100%)', line: 'rgba(56,189,248,0.13)', orb1: '#38bdf8', orb2: '#6366f1', ink: '#f8fafc' },
  light: { bg: 'linear-gradient(135deg,#eef2ff 0%,#e0f2fe 50%,#ecfdf5 100%)', line: 'rgba(79,70,229,0.09)', orb1: '#818cf8', orb2: '#34d399', ink: '#0f172a' },
};

// Fast GIF-style pop-in / pop-out reaction bursts layered over every single beat!
const BURSTS = {
  '01': { world: 'crimson', b1: '⏰ TICK TOCK', b2: '🧢 BIG CAP', b3: '😴 11:47 PM' },
  '02': { world: 'crimson', b1: '🥞 +100% CHEF', b2: '💔 SAD EDIT', b3: '📉 0% PHYSICS' },
  '03': { world: 'amber', b1: '🍎 BONK!', b2: '💀 COOKED', b3: '📖 PAGE 2' },
  '04': { world: 'light', b1: '⚡ 2 MIN FIX', b2: '👀 WATCH THIS', b3: '🎁 FREE LINK' },
  '05': { world: 'amber', b1: '🔥 THIS IS FINE', b2: '☕ SIP SIP', b3: '🤡 BLIND TIMER' },
  '06': { world: 'violet', b1: '✨ ZERO DRAMA', b2: '🚀 ONE OS', b3: '🎯 LOCK IN' },
  '07': { world: 'cyan', b1: '🔐 1-TAP GOOGLE', b2: '🛡️ PRIVATE', b3: '🚫 NO FAKE LOGS' },
  '08': { world: 'crimson', b1: '⛔ IG SLAM', b2: '🚫 YT BLOCK', b3: '🎮 NO GTA VI' },
  '09': { world: 'amber', b1: '👀 CAUGHT!', b2: '📉 -12% TAB', b3: '😬 GUILT > WILL' },
  '10': { world: 'violet', b1: '📱 MIDNIGHT OPP', b2: '🥊 AMBUSH', b3: '⚠️ REAL BOSS' },
  '11': { world: 'emerald', b1: '🤖 ANDROID APK', b2: '📦 3.17 MB', b3: '🧲 PULLS BACK' },
  '12': { world: 'cyan', b1: '⚡ 10 SECONDS', b2: '⭐ HONEST 1-5', b3: '🧠 REAL TRUTH' },
  '13': { world: 'light', b1: '📅 LAST 7 DAYS', b2: '🚫 NO RESET', b3: '📊 LIVE DATA' },
  '14': { world: 'crimson', b1: '🧪 CHEM 2.3/5', b2: '🚨 RED ALERT', b3: '🔍 FOUND IT' },
  '15': { world: 'amber', b1: '⏳ 3 DAYS IDLE', b2: '🔥 MINI ROAST', b3: '😤 WAKE UP' },
  '16': { world: 'violet', b1: '✨ GEMINI 2.5', b2: '🔑 ZERO KEYS', b3: '⚔️ ARENA ROUTER' },
  '17': { world: 'cyan', b1: '🧠 SM-2 TIMED', b2: '⚡ AMBUSH CARD', b3: '💾 SAVED' },
  '18': { world: 'light', b1: '🎬 PLOT TWIST', b2: '😮 WAIT...', b3: '💎 REAL FLEX' },
  '19': { world: 'emerald', b1: '🔇 SPRINT MUTED', b2: '💬 BREAK OPEN', b3: '🤖 @COACH' },
  '20': { world: 'violet', b1: '📈 4.2 vs 1.9', b2: '🔮 FORECAST', b3: '🛠️ FIX NOW' },
  '21': { world: 'cyan', b1: '✅ DRAG DONE', b2: '😌 CHEAPER', b3: '🧹 CLEAN BOARD' },
  '22': { world: 'emerald', b1: '📓 2 LINES', b2: '🌙 CALM SLEEP', b3: '🚫 NIGHTMARES' },
  '23': { world: 'emerald', b1: '🟩 84 DAYS', b2: '🔥 STREAK LIT', b3: '💯 PROOF' },
  '24': { world: 'amber', b1: '🏆 BRZ → MST', b2: '⚖️ FAIR XP', b3: '🤖 NO FAKE BOTS' },
  '25': { world: 'light', b1: '⚡ GO NOW', b2: '🔗 LIVE LINK', b3: '🔥 1 SPRINT' },
};

const EXISTING_SEG_MAP = {
  '01': path.join(V4_DIR, 's_01_time_loss.mp4'),
  '04': path.join(V4_DIR, 's_03b_early_cta.mp4'),
  '06': path.join(V4_DIR, 's_05_hero_reveal.mp4'),
  '07': path.join(V4_DIR, 's_06_google_login.mp4'),
  '09': path.join(V4_DIR, 's_08_integrity_gauge.mp4'),
  '10': path.join(V4_DIR, 's_09_phone_wall.mp4'),
  '11': path.join(V4_DIR, 's_10_apk_badge.mp4'),
  '12': path.join(V4_DIR, 's_11_study_logger.mp4'),
  '13': path.join(V4_DIR, 's_13_rolling_seven.mp4'),
  '14': path.join(V4_DIR, 's_14_spotlight_weak.mp4'),
  '15': path.join(V4_DIR, 's_15_alert_pulse.mp4'),
  '16': path.join(V7_DIR, 'patch_ai_coach.mp4'),
  '17': path.join(V4_DIR, 's_17_sm2_cards.mp4'),
  '18': path.join(V4_DIR, 's_17b_mid_hook.mp4'),
  '19': path.join(V7_DIR, 'patch_study_rooms.mp4'),
  '20': path.join(V4_DIR, 's_18_future_forecast.mp4'),
  '21': path.join(V4_DIR, 's_20_kanban_fly.mp4'),
  '22': path.join(V4_DIR, 's_21_diary_calm.mp4'),
  '23': path.join(V4_DIR, 's_22_heat_rise.mp4'),
  '24': path.join(V4_DIR, 's_23_leagues_climb.mp4'),
  '25': path.join(V4_DIR, 's_24_outro_v5.mp4'),
};

function renderWorldOverlayHtml(id, baseImgData, isMeme) {
  const cfg = BURSTS[id];
  const w = WORLDS[cfg.world];
  const isLight = cfg.world === 'light';
  const chipBg = isLight ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.94)';
  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;background:${w.bg};color:${w.ink};position:relative}
    .grid{position:absolute;inset:-60px;background-image:linear-gradient(${w.line} 1px,transparent 1px),linear-gradient(90deg,${w.line} 1px,transparent 1px);background-size:48px 48px}
    .stripe{position:absolute;top:-200px;bottom:-200px;width:160px;background:linear-gradient(90deg,transparent,${w.orb1}22,transparent);transform:rotate(22deg)}
    .orb{position:absolute;border-radius:999px;filter:blur(90px);opacity:${isLight ? '0.28' : '0.45'}}
    .burst{position:absolute;padding:12px 24px;border-radius:999px;background:${chipBg};color:#f8fafc;border:3px solid ${w.orb1};font-size:19px;font-weight:900;letter-spacing:0.06em;box-shadow:0 18px 44px rgba(0,0,0,0.48);z-index:30;white-space:nowrap}
    .frame{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:10}
    .inner{border-radius:22px;overflow:hidden;border:3px solid ${isLight ? 'rgba(15,23,42,0.2)' : 'rgba(248,250,252,0.26)'};box-shadow:0 28px 80px rgba(0,0,0,0.55);${isMeme ? 'width:1180px;height:664px' : 'width:1120px;height:630px'}}
    .inner img{width:100%;height:100%;object-fit:cover;display:block}
    .flash{position:absolute;inset:0;background:#ffffff;z-index:40;pointer-events:none;opacity:0}
  </style></head><body>
  <div id="g" class="grid"></div>
  <div id="st" class="stripe" style="left:-200px"></div>
  <div class="orb" style="width:420px;height:420px;background:${w.orb1};top:-80px;left:-70px"></div>
  <div class="orb" style="width:420px;height:420px;background:${w.orb2};bottom:-90px;right:-70px"></div>
  <div class="frame"><div id="inn" class="inner"><img id="pic" src="${baseImgData}"/></div></div>
  <div id="b1" class="burst" style="top:34px;left:38px">${cfg.b1}</div>
  <div id="b2" class="burst" style="bottom:48px;right:40px;border-color:${w.orb2}">${cfg.b2}</div>
  <div id="b3" class="burst" style="top:38px;right:44px;border-color:#facc15">${cfg.b3}</div>
  <div id="fl" class="flash"></div>
  <script>
    const g=document.getElementById('g'),st=document.getElementById('st'),inn=document.getElementById('inn'),fl=document.getElementById('fl');
    const b1=document.getElementById('b1'),b2=document.getElementById('b2'),b3=document.getElementById('b3');
    function eBack(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
    function fastWindow(t, start, dur){
      const end=start+dur;
      if(t<start||t>end) return {vis:0,sc:0.4,y:24};
      const local=t-start;
      const inP=Math.min(1,local/0.22);
      const outP=Math.min(1,(end-t)/0.18);
      const sc=local<0.22?(0.45+0.55*eBack(inP)):(outP<1?0.5+0.5*outP:1+Math.sin(t*10)*0.025);
      return {vis:Math.min(inP,outP),sc,y:(1-Math.min(inP,outP))*22};
    }
    window.__seek=function(t, dur){
      g.style.transform='translate('+((t*24)%48)+'px,'+((t*15)%48)+'px)';
      st.style.left=(-200+((t*420)%(1800)))+'px';
      const zoom=1+0.025*Math.sin(t*1.2);
      inn.style.transform='scale('+zoom.toFixed(4)+')';
      fl.style.opacity=t<0.12?((0.12-t)/0.12*0.42).toFixed(3):'0';
      const w1=fastWindow(t,0.18,1.75), w2=fastWindow(t,Math.max(1.5,dur*0.36),1.75), w3=fastWindow(t,Math.max(2.9,dur*0.66),1.65);
      [[b1,w1,-5],[b2,w2,4],[b3,w3,-3]].forEach(([el,v,rot])=>{
        el.style.opacity=v.vis.toFixed(3);
        el.style.transform='translateY('+v.y.toFixed(1)+'px) scale('+v.sc.toFixed(3)+') rotate('+rot+'deg)';
      });
    };
  </script></body></html>`;
}

// Fast overlay compositing: capture 1 static clean base PNG per segment frame? No, even faster:
// Render a real animated background + fast pop-in/pop-out PNG overlay frame sequence ONLY on beats,
// OR render crisp animated world frames using each existing segment's crisp midpoint JPEG framed inside the rotating world!
// WAIT — using the real animated video stream scaled slightly inside the color-changing world keeps 100% REAL motion!
async function buildBeatOverlayFrames(page, id, dur, srcVid) {
  const snap = path.join(V9_DIR, `snap_${id}.jpg`);
  execFileSync(FFMPEG, ['-y', '-ss', (probe(srcVid) * 0.62).toFixed(2), '-i', srcVid, '-frames:v', '1', '-q:v', '3', snap], { stdio: 'pipe' });
  const isMeme = ['02', '03', '05', '08'].includes(id);
  const hf = path.join(V9_DIR, `h_${id}.html`);
  fs.writeFileSync(hf, renderWorldOverlayHtml(id, dUrl(snap, 'image/jpeg'), isMeme), 'utf8');
  await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });

  const fps = 12;
  const frames = Math.ceil(dur * fps);
  const dir = path.join(V9_DIR, `f_${id}`);
  fs.mkdirSync(dir, { recursive: true });
  for (let f = 0; f < frames; f += 1) {
    await page.evaluate(({ tV, dV }) => window.__seek(tV, dV), { tV: f / fps, dV: dur });
    await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 84 });
  }

  const mp3 = path.join(AUD_DIR, `b_${id}.mp3`);
  const seg = path.join(V9_DIR, `out_${id}.mp4`);
  execFileSync(
    FFMPEG,
    [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', mp3,
      '-vf', `fade=t=in:st=0:d=0.08,fade=t=out:st=${(dur - 0.1).toFixed(3)}:d=0.1,format=yuv420p`,
      '-af', `apad=whole_dur=${dur.toFixed(4)}`, '-t', dur.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ],
    { stdio: 'pipe' }
  );
  return seg;
}

function writeSfxWav(outWav, cutTimes, totalSec) {
  const sr = 48000;
  const n = Math.ceil(totalSec * sr);
  const buf = new Float32Array(n);
  const addPop = (s, f = 560, a = 0.2, d = 0.085) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (f + t * 1900) * t) * Math.exp(-t * 34) * a;
    }
  };
  const addWhoosh = (s, a = 0.12, d = 0.2) => {
    const s0 = Math.floor(s * sr), len = Math.floor(d * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      buf[s0 + i] += (noise - Math.floor(noise) - 0.5) * Math.sin(Math.PI * (i / len)) * a;
    }
  };
  const addBoom = (s, a = 0.34, d = 0.4) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (110 - t * 155) * t) * Math.exp(-t * 9.5) * a;
    }
  };
  const addChime = (s, a = 0.16) => {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((s + k * 0.08) * sr);
      for (let i = 0; i < Math.floor(0.45 * sr) && s0 + i < n; i += 1) {
        const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * a;
      }
    });
  };
  cutTimes.forEach((t, i) => {
    const d = (i + 1 < cutTimes.length ? cutTimes[i + 1] : totalSec) - t;
    if (i > 0) addWhoosh(Math.max(0, t - 0.07), 0.12, 0.18);
    // Sync pops directly to the 3 fast pop-in/pop-out GIF-style reaction bursts!
    addPop(t + 0.18, 520 + (i % 3) * 85, 0.16, 0.08);
    addPop(t + Math.max(1.5, d * 0.36), 640, 0.14, 0.08);
    addPop(t + Math.max(2.9, d * 0.66), 760, 0.13, 0.08);
    if (i === 1 || i === 2 || i === 7) addBoom(t + 0.05, 0.30, 0.35);
    if (i === 3 || i === 15 || i === 17 || i === 18 || i === cutTimes.length - 1) addChime(t + 0.08, 0.16);
  });
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(outWav, wav);
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const audioDurs = [];
  for (let i = 1; i <= 25; i += 1) {
    const id = String(i).padStart(2, '0');
    audioDurs.push({ id, dur: probe(path.join(AUD_DIR, `b_${id}.mp3`)) });
  }
  const rawTotal = audioDurs.reduce((a, b) => a + b.dur, 0);
  const pad = Math.min(0.45, Math.max(0.25, (167 - rawTotal) / 25));
  console.log(`V9 (+12% Andrew, 6 BG worlds, 75 fast bursts) RAW: ${rawTotal.toFixed(2)}s | PAD: ${pad.toFixed(2)}s`);

  const segs = [];
  const cutTimes = [];
  let acc = 0;
  for (const { id, dur } of audioDurs) {
    const srcVid = ['02', '03', '05', '08'].includes(id) ? path.join(V8_DIR, `out_${id}.mp4`) : EXISTING_SEG_MAP[id];
    const targetSec = dur + pad;
    const seg = await buildBeatOverlayFrames(page, id, targetSec, srcVid);
    cutTimes.push(acc);
    acc += probe(seg);
    segs.push(seg);
    console.log(`V9 ${id}/25 [${BURSTS[id].world}] ${targetSec.toFixed(2)}s`);
  }
  await browser.close();

  const ct = path.join(V9_DIR, 'concat_v9.txt');
  fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V9_DIR, 'merged_v9.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  const sfxWav = path.join(V9_DIR, 'sfx_v9.wav');
  writeSfxWav(sfxWav, cutTimes, acc);

  execFileSync(FFMPEG, [
    '-y', '-i', merged, '-i', sfxWav,
    '-f', 'lavfi', '-i', `aevalsrc=0.04*sin(2*PI*110*t)+0.03*sin(2*PI*164.81*t)+0.022*sin(2*PI*220*t)+0.018*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
    '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.0,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.32[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.72[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(V9_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcs = [];
  for (let k = 0; k < 12; k += 1) {
    const outJ = path.join(qcDir, `q_${String(k + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(acc - 0.8, (k / 12) * acc + 1.2).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    qcs.push(outJ);
  }
  const qcSheet = path.join(V9_DIR, 'qc_v9.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x3', '-geometry', '384x216+6+6', qcSheet], { stdio: 'pipe' });

  console.log('QC_V9:', qcSheet);
  console.log('V9_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
