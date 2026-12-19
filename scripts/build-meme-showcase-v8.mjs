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
const V4_DIR = path.resolve('scratch-visual-showcase-v4');
const V7_DIR = path.resolve('scratch-video-handoff-v7');
const SHOTS_DIR = path.resolve('scratch-assets/shots');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

const dataUrl = (file, mime) => `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;

// Map each beat 01..25 to its source visual segment (custom meme beats rendered fresh below!)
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

function memeHtml(kind, idx) {
  const pancakes = dataUrl(path.join(MEME_DIR, 'pancakes.jpg'), 'image/jpeg');
  const sadEdit = dataUrl(path.join(MEME_DIR, 'sad_edit.jpg'), 'image/jpeg');
  const newton = dataUrl(path.join(MEME_DIR, 'newton.jpg'), 'image/jpeg');
  const dog = dataUrl(path.join(MEME_DIR, 'dog.jpg'), 'image/jpeg');
  const focusShot = dataUrl(path.join(SHOTS_DIR, '04_focus_shield.png'), 'image/png');

  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-52px;background-image:linear-gradient(rgba(99,102,241,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.08) 1px,transparent 1px);background-size:52px 52px}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
    .big{font-size:74px;font-weight:900;letter-spacing:-0.04em;line-height:1}
    .chip{display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:999px;font-size:15px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.94);border:2px solid rgba(129,140,248,0.6);box-shadow:0 16px 40px rgba(0,0,0,0.55)}
    .sticker{border-radius:28px;overflow:hidden;border:4px solid #f8fafc;box-shadow:0 28px 70px rgba(0,0,0,0.78)}
    .sticker img{width:100%;height:100%;object-fit:cover;display:block}
    .wm{position:absolute;top:22px;right:28px;font-size:12px;font-weight:700;color:rgba(226,232,240,0.72);z-index:15}
    .idx{position:absolute;bottom:18px;left:28px;font-size:12px;font-weight:800;color:rgba(203,213,225,0.68);z-index:15;letter-spacing:0.14em}
    .rail{position:absolute;bottom:0;left:0;height:6px;background:linear-gradient(90deg,#6366f1,#22c55e,#38bdf8);z-index:20}
    .app-tile{width:142px;height:142px;border-radius:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-weight:900;font-size:14px;letter-spacing:0.08em;box-shadow:0 22px 54px rgba(0,0,0,0.72);position:relative;border:3px solid rgba(255,255,255,0.35)}
    .lock-x{position:absolute;inset:0;border-radius:27px;background:rgba(127,29,29,0.72);display:flex;align-items:center;justify-content:center;font-size:76px;color:#fecaca}
  </style></head><body>
  <div id="g" class="grid"></div>
  <div class="wm">studysprint-os.vercel.app</div>
  <div class="idx">${idx} / 25</div>
  <div id="rail" class="rail"></div>`;

  if (kind === '02') {
    // Pancakes + Sad Edit rain frame switch mid-beat!
    return `${head}<div id="cam" class="stage" style="gap:44px;padding:30px 60px">
      <div id="leftM" style="display:flex;flex-direction:column;align-items:center;gap:18px">
        <div class="sticker" style="width:410px;height:410px;border-color:#fbbf24"><img src="${pancakes}"/></div>
        <div class="chip" style="border-color:#fbbf24;color:#fde68a">PANCAKE REEL · 0% PHYSICS</div>
      </div>
      <div id="rightM" style="display:flex;flex-direction:column;align-items:center;gap:18px">
        <div class="sticker" style="width:410px;height:410px;border-color:#cbd5e1;filter:contrast(1.15)"><img src="${sadEdit}"/></div>
        <div class="chip" style="border-color:#94a3b8;color:#e2e8f0">3 SAD BREAKUP EDITS</div>
      </div>
      <div id="badge" class="chip" style="position:absolute;top:40px;background:#dc2626;border-color:#fca5a5;font-size:20px;padding:12px 28px">47 MIN VANISHED</div>
    </div><script>
      const g=document.getElementById('g'),cam=document.getElementById('cam'),l=document.getElementById('leftM'),r=document.getElementById('rightM'),b=document.getElementById('badge'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{
        g.style.transform='translate('+((t*18)%52)+'px,'+((t*11)%52)+'px)';
        rail.style.width=(gp*100).toFixed(2)+'%';
        const q1=e(t/0.45), q2=e((t-1.8)/0.45);
        l.style.transform='rotate(-3deg) scale('+(0.75+0.25*q1)+') translateY('+((1-q1)*50)+'px)';
        r.style.opacity=t>1.7?1:0;
        r.style.transform='rotate(3deg) scale('+(0.72+0.28*q2)+') translateY('+((1-q2)*50)+'px)';
        b.style.transform='scale('+(0.88+0.12*e((t-0.3)/0.35)+Math.sin(t*4)*0.025)+')';
        const shake=t>1.8&&t<2.15?Math.sin(t*70)*8:0;
        cam.style.transform='translateX('+shake+'px)';
      }; window.__seek(0,0.06);
    </script></body></html>`;
  }

  if (kind === '03') {
    // Disappointed Sir Isaac Newton + Apple + Skull shake!
    return `${head}<div id="cam" class="stage" style="gap:54px;padding:30px 64px">
      <div id="nBox" class="sticker" style="width:450px;height:450px;border-color:#ef4444;position:relative">
        <img src="${newton}"/>
        <div id="sk" style="position:absolute;top:16px;right:16px;font-size:66px;filter:drop-shadow(0 8px 20px rgba(0,0,0,0.85))">💀</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px;max-width:480px">
        <div class="chip" style="border-color:#64748b;color:#cbd5e1">12:34 AM · PAGE 2</div>
        <div id="hd" class="big" style="font-size:78px;color:#f87171">NEWTON<br/>WAITING</div>
        <div id="ck" class="chip" style="background:#dc2626;border-color:#fca5a5;font-size:20px;padding:12px 26px">BRO, YOU'RE COOKED</div>
      </div>
    </div><script>
      const g=document.getElementById('g'),cam=document.getElementById('cam'),n=document.getElementById('nBox'),sk=document.getElementById('sk'),ck=document.getElementById('ck'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{
        g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
        rail.style.width=(gp*100).toFixed(2)+'%';
        const q=e(t/0.45), cq=e((t-2.2)/0.38);
        n.style.transform='rotate('+(-2+Math.sin(t*2)*1.5)+'deg) scale('+(0.78+0.22*q)+')';
        sk.style.opacity=t>2.2?1:0; sk.style.transform='scale('+(0.5+0.5*cq)+') rotate(10deg)';
        ck.style.opacity=t>2.1?1:0; ck.style.transform='scale('+(0.75+0.25*cq)+')';
        const shake=t>2.2&&t<2.6?Math.sin(t*80)*11:0;
        cam.style.transform='translate('+shake+'px,'+(shake*0.4)+'px)';
      }; window.__seek(0,0.10);
    </script></body></html>`;
  }

  if (kind === '05') {
    // "This is fine" Dog Meme sitting calmly in fire while tools cheer!
    return `${head}<div id="cam" class="stage" style="gap:54px;padding:30px 64px">
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px;max-width:500px">
        <div class="chip" style="border-color:#f59e0b;color:#fde68a">NOT LAZY</div>
        <div class="big" style="font-size:74px">YOUR TOOLS<br/>CHEER ON</div>
        <div class="chip" style="background:#991b1b;border-color:#f87171;font-size:18px;padding:12px 24px">TIMER: "GREAT SCROLL!"</div>
      </div>
      <div id="dBox" class="sticker" style="width:450px;height:450px;border-color:#f59e0b">
        <img src="${dog}"/>
      </div>
    </div><script>
      const g=document.getElementById('g'),d=document.getElementById('dBox'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{
        g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
        rail.style.width=(gp*100).toFixed(2)+'%';
        const q=e(t/0.5);
        d.style.transform='scale('+(0.75+0.25*q+Math.sin(t*3)*0.015)+') rotate('+(Math.sin(t*2)*2.5)+'deg)';
      }; window.__seek(0,0.18);
    </script></body></html>`;
  }

  // Beat 08: Focus Shield slams IG + YouTube + GTA 6 + Discord behind lock bars!
  return `${head}<img src="${focusShot}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.18;filter:blur(5px)"/>
  <div id="cam" class="stage" style="flex-direction:column;gap:36px">
    <div class="chip" style="background:#16a34a;border-color:#86efac;font-size:18px">🛡️ FOCUS SHIELD ON</div>
    <div class="big" style="font-size:66px">DOOR SLAMMED</div>
    <div style="display:flex;gap:34px">
      <div id="ap0" class="app-tile" style="background:linear-gradient(135deg,#f59e0b,#e11d48,#7c3aed)">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#fff"/></svg>
        <span>INSTAGRAM</span>
        <div id="lx0" class="lock-x">✕</div>
      </div>
      <div id="ap1" class="app-tile" style="background:linear-gradient(135deg,#dc2626,#991b1b)">
        <svg width="60" height="60" viewBox="0 0 24 24" fill="#fff"><path d="M21.5 7.2a2.5 2.5 0 0 0-1.8-1.8C18.1 5 12 5 12 5s-6.1 0-7.7.4a2.5 2.5 0 0 0-1.8 1.8C2.1 8.8 2.1 12 2.1 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.7.4 7.7.4s6.1 0 7.7-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>
        <span>YOUTUBE</span>
        <div id="lx1" class="lock-x">✕</div>
      </div>
      <div id="ap2" class="app-tile" style="background:linear-gradient(135deg,#ec4899,#f97316,#4c1d95)">
        <div style="font-size:44px;font-weight:900;line-height:1;letter-spacing:-0.06em">GTA<br/>VI</div>
        <span>BLOCKED</span>
        <div id="lx2" class="lock-x">✕</div>
      </div>
      <div id="ap3" class="app-tile" style="background:linear-gradient(135deg,#5865f2,#3730a3)">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="#fff"><path d="M19.3 5.3a16.8 16.8 0 0 0-4.2-1.3l-.5 1a15.3 15.3 0 0 0-5.2 0l-.5-1a16.8 16.8 0 0 0-4.2 1.3C2 9.4 1.3 13.4 1.6 17.3a17 17 0 0 0 5.1 2.6l1-1.6a11 11 0 0 1-1.6-.8l.4-.3a12 12 0 0 0 11 0l.4.3c-.5.3-1 .6-1.6.8l1 1.6a17 17 0 0 0 5.1-2.6c.4-4.5-.7-8.4-3.1-12zM8.7 15c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>
        <span>DISCORD</span>
        <div id="lx3" class="lock-x">✕</div>
      </div>
    </div>
  </div><script>
    const g=document.getElementById('g'),cam=document.getElementById('cam'),rail=document.getElementById('rail');
    function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
    window.__seek=(t,gp)=>{
      g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
      rail.style.width=(gp*100).toFixed(2)+'%';
      let shake=0;
      for(let i=0;i<4;i++){
        const ap=document.getElementById('ap'+i), lx=document.getElementById('lx'+i);
        const q=e((t-0.1-i*0.22)/0.38);
        ap.style.opacity=t>(0.05+i*0.22)?1:0;
        ap.style.transform='translateY('+((1-q)*40)+'px) scale('+(0.8+0.2*q)+')';
        const lt=1.45+i*0.42;
        lx.style.opacity=t>lt?'1':'0';
        lx.style.transform='scale('+(t>lt?1+0.3*(1-Math.min(1,(t-lt)/0.2)):1.6)+')';
        if(t>lt&&t<lt+0.16) shake=Math.sin(t*95)*9;
      }
      cam.style.transform='translateX('+shake+'px)';
    }; window.__seek(0,0.32);
  </script></body></html>`;
}

async function renderMemeBeat(page, id, targetSec) {
  const fps = 12;
  const frames = Math.ceil(targetSec * fps);
  const dir = path.join(V8_DIR, `f_${id}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const hf = path.join(V8_DIR, `h_${id}.html`);
  fs.writeFileSync(hf, memeHtml(id, id), 'utf8');
  await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
  for (let f = 0; f < frames; f += 1) {
    await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: f / fps, gV: Number(id) / 25 });
    await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86 });
  }
  const mp3 = path.join(AUD_DIR, `b_${id}.mp3`);
  const seg = path.join(V8_DIR, `out_${id}.mp4`);
  execFileSync(
    FFMPEG,
    [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', mp3,
      '-vf', `fade=t=in:st=0:d=0.14,fade=t=out:st=${(targetSec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
      '-af', `apad=whole_dur=${targetSec.toFixed(4)}`, '-t', targetSec.toFixed(4),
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
  const addPop = (s, f = 540, a = 0.2, d = 0.1) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (f + t * 1800) * t) * Math.exp(-t * 30) * a;
    }
  };
  const addWhoosh = (s, a = 0.12, d = 0.22) => {
    const s0 = Math.floor(s * sr), len = Math.floor(d * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      buf[s0 + i] += (noise - Math.floor(noise) - 0.5) * Math.sin(Math.PI * (i / len)) * a;
    }
  };
  const addBoom = (s, a = 0.34, d = 0.42) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (110 - t * 155) * t) * Math.exp(-t * 9.5) * a;
    }
  };
  const addChime = (s, a = 0.16) => {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((s + k * 0.08) * sr);
      for (let i = 0; i < Math.floor(0.5 * sr) && s0 + i < n; i += 1) {
        const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * a;
      }
    });
  };

  cutTimes.forEach((t, i) => {
    if (i > 0) addWhoosh(Math.max(0, t - 0.08), 0.11, 0.22);
    if (i === 1) { addPop(t + 0.15, 600, 0.2, 0.12); addBoom(t + 1.85, 0.32, 0.38); } // Pancake pop + sad edit boom!
    else if (i === 2) { addBoom(t + 2.2, 0.36, 0.45); } // Newton "you're cooked" bass hit!
    else if (i === 7) { [1.45, 1.87, 2.29, 2.71].forEach((o) => addBoom(t + o, 0.24, 0.22)); } // IG/YT/GTA6/Discord lock slams!
    else if (i === 3 || i === 15 || i === 17 || i === 18) addChime(t, 0.15);
    else if (i === cutTimes.length - 1) addChime(t + 0.1, 0.19);
    else addPop(t, 480 + (i % 4) * 90, 0.14, 0.09);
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
  const audioDurs = [];
  for (let i = 1; i <= 25; i += 1) {
    const id = String(i).padStart(2, '0');
    audioDurs.push({ id, dur: probe(path.join(AUD_DIR, `b_${id}.mp3`)) });
  }
  const rawTotal = audioDurs.reduce((a, b) => a + b.dur, 0);
  let pad = 0.25;
  if (rawTotal + 25 * pad < 163) pad = Math.min(1.2, (167 - rawTotal) / 25);
  else if (rawTotal + 25 * pad > 177) pad = Math.max(0.08, (175 - rawTotal) / 25);
  console.log(`V8 (+12%) RAW: ${rawTotal.toFixed(2)}s | PAD: ${pad.toFixed(2)}s | EST: ${(rawTotal + 25 * pad).toFixed(2)}s`);

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const segs = [];
  const cutTimes = [];
  let acc = 0;
  for (const { id, dur } of audioDurs) {
    const targetSec = dur + pad;
    let segOut;
    if (['02', '03', '05', '08'].includes(id)) {
      segOut = await renderMemeBeat(page, id, targetSec);
      console.log(`MEME_BEAT ${id}: ${targetSec.toFixed(2)}s`);
    } else {
      const srcVid = EXISTING_SEG_MAP[id];
      const srcDur = probe(srcVid);
      const pts = (targetSec / srcDur).toFixed(6);
      segOut = path.join(V8_DIR, `out_${id}.mp4`);
      execFileSync(FFMPEG, [
        '-y', '-i', srcVid, '-i', path.join(AUD_DIR, `b_${id}.mp3`),
        '-filter:v', `setpts=${pts}*PTS,fps=30,format=yuv420p`,
        '-af', `apad=whole_dur=${targetSec.toFixed(4)}`, '-t', targetSec.toFixed(4),
        '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', segOut,
      ], { stdio: 'pipe' });
    }
    cutTimes.push(acc);
    acc += probe(segOut);
    segs.push(segOut);
  }
  await browser.close();

  const ct = path.join(V8_DIR, 'concat_v8.txt');
  fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V8_DIR, 'merged_v8.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  const sfxWav = path.join(V8_DIR, 'sfx_v8.wav');
  writeSfxWav(sfxWav, cutTimes, acc);

  execFileSync(FFMPEG, [
    '-y', '-i', merged, '-i', sfxWav,
    '-f', 'lavfi', '-i', `aevalsrc=0.042*sin(2*PI*110*t)+0.032*sin(2*PI*164.81*t)+0.025*sin(2*PI*220*t)+0.018*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
    '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.34[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.72[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(V8_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const picks = [cutTimes[1] + 2.5, cutTimes[2] + 2.8, cutTimes[4] + 2.2, cutTimes[7] + 3.2];
  const qcs = picks.map((ts, k) => {
    const outJ = path.join(qcDir, `q_${k + 1}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', ts.toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    return outJ;
  });
  const qcSheet = path.join(V8_DIR, 'qc_memes_v8.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '2x2', '-geometry', '640x360+8+8', qcSheet], { stdio: 'pipe' });

  console.log('QC_MEMES:', qcSheet);
  console.log('V8_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
