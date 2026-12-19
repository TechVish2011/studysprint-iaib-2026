import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const V6_DIR = path.resolve('scratch-visual-showcase-v6');
const PATCH_DIR = path.resolve('scratch-video-handoff-v7');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');
const VOICE = 'en-US-AndrewMultilingualNeural';

fs.rmSync(PATCH_DIR, { recursive: true, force: true });
fs.mkdirSync(PATCH_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

function synthAndrew(text, outMp3) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      execFileSync(PYTHON, ['-m', 'edge_tts', '--voice', VOICE, '--rate=+0%', '--text', text, '--write-media', outMp3], {
        stdio: 'pipe',
      });
      if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 1000) return outMp3;
    } catch {
      if (attempt === 4) {
        execFileSync(
          PYTHON,
          ['-m', 'edge_tts', '--voice', 'en-US-BrianMultilingualNeural', '--rate=+0%', '--text', text, '--write-media', outMp3],
          { stdio: 'pipe' }
        );
        return outMp3;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 900 * attempt);
    }
  }
  return outMp3;
}

function buildCardHtml(kind, idx, total) {
  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-52px;background-image:linear-gradient(rgba(99,102,241,0.09) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.09) 1px,transparent 1px);background-size:52px 52px}
    .orb{position:absolute;border-radius:999px;filter:blur(85px);opacity:0.44}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:36px 56px;text-align:center}
    .big{font-size:66px;font-weight:900;letter-spacing:-0.04em;line-height:1}
    .chip{display:inline-flex;align-items:center;gap:8px;padding:11px 22px;border-radius:999px;font-size:15px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.92);border:2px solid rgba(129,140,248,0.55)}
    .card{border-radius:24px;padding:28px;background:rgba(15,23,42,0.92);border:2px solid rgba(148,163,184,0.3);box-shadow:0 26px 64px rgba(0,0,0,0.68)}
    .wm{position:absolute;top:22px;right:28px;font-size:12px;font-weight:700;color:rgba(226,232,240,0.72);z-index:15}
    .idx{position:absolute;bottom:18px;left:28px;font-size:12px;font-weight:800;color:rgba(203,213,225,0.68);z-index:15;letter-spacing:0.14em}
    .rail{position:absolute;bottom:0;left:0;height:6px;background:linear-gradient(90deg,#6366f1,#22c55e,#38bdf8);z-index:20}
  </style></head><body>
  <div id="g" class="grid"></div>
  <div class="orb" style="width:460px;height:460px;background:#6366f1;top:-100px;left:-80px"></div>
  <div class="orb" style="width:420px;height:420px;background:#22c55e;bottom:-110px;right:-70px"></div>
  <div class="wm">studysprint-os.vercel.app</div>
  <div class="idx">${String(idx).padStart(2, '0')} / ${total}</div>
  <div id="rail" class="rail"></div>`;

  if (kind === 'ai_coach') {
    return `${head}<div class="stage">
      <div class="chip" style="background:#4f46e5;border-color:#a5b4fc">ZERO KEY SETUP</div>
      <div class="big">BUILT-IN AI COACH</div>
      <div style="display:grid;grid-template-columns:repeat(3,280px);gap:22px;margin-top:6px">
        <div id="c0" class="card" style="border-color:#22c55e">
          <div class="chip" style="background:#16a34a;border-color:#86efac;font-size:12px;padding:7px 14px">LIVE NOW</div>
          <div style="font-size:26px;font-weight:900;margin-top:16px">Gemini 2.5 Flash</div>
          <div style="font-size:14px;color:#86efac;margin-top:8px;font-weight:700">10/min · 30/day cap</div>
        </div>
        <div id="c1" class="card" style="border-color:#818cf8">
          <div class="chip" style="border-color:#818cf8;font-size:12px;padding:7px 14px">ARENA ROUTER</div>
          <div style="font-size:26px;font-weight:900;margin-top:16px">Deep Reasoning</div>
          <div style="font-size:14px;color:#c7d2fe;margin-top:8px;font-weight:700">Hard problems</div>
        </div>
        <div id="c2" class="card" style="border-color:#38bdf8">
          <div class="chip" style="border-color:#38bdf8;font-size:12px;padding:7px 14px">ARENA ROUTER</div>
          <div style="font-size:26px;font-weight:900;margin-top:16px">Pro Tutor</div>
          <div style="font-size:14px;color:#bae6fd;margin-top:8px;font-weight:700">Step-by-step help</div>
        </div>
      </div>
    </div><script>
      const g=document.getElementById('g'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{
        g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
        rail.style.width=(gp*100).toFixed(2)+'%';
        for(let i=0;i<3;i++){const el=document.getElementById('c'+i),q=e((t-0.15-i*0.45)/0.45);el.style.opacity=t>(0.1+i*0.45)?1:0;el.style.transform='translateY('+((1-q)*28)+'px) scale('+(0.88+0.12*q)+')';}
      }; window.__seek(0, ${idx / total});
    </script></body></html>`;
  }

  // Study Rooms — Sprint-Gated Chat + 1-Tap Pings + @Coach
  return `${head}<div class="stage">
    <div style="display:flex;align-items:center;gap:14px">
      <div class="big" style="font-size:58px">STUDY ROOMS</div>
      <div class="chip" style="background:#16a34a;border-color:#86efac">SQUAD CODE · 6 CHAR</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;width:980px;margin-top:6px">
      <div id="sCard" class="card" style="border-color:#ef4444;background:linear-gradient(155deg,rgba(127,29,29,0.55),rgba(15,23,42,0.94));text-align:left">
        <div class="chip" style="background:#dc2626;border-color:#fca5a5;font-size:12px">25m SPRINT · MUTED</div>
        <div style="font-size:28px;font-weight:900;margin:18px 0 14px">Zero Distractions</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px">
          <div class="chip" style="font-size:13px;padding:8px 14px;border-color:#fca5a5">Locked in</div>
          <div class="chip" style="font-size:13px;padding:8px 14px;border-color:#fde68a">Stuck</div>
          <div class="chip" style="font-size:13px;padding:8px 14px;border-color:#bae6fd">Hint</div>
          <div class="chip" style="font-size:13px;padding:8px 14px;border-color:#86efac">Final 5m</div>
        </div>
      </div>
      <div id="bCard" class="card" style="border-color:#22c55e;background:linear-gradient(155deg,rgba(20,83,45,0.58),rgba(15,23,42,0.94));text-align:left">
        <div class="chip" style="background:#16a34a;border-color:#86efac;font-size:12px">5m BREAK · UNLOCKED</div>
        <div style="font-size:28px;font-weight:900;margin:18px 0 14px">Chat + @Coach</div>
        <div style="padding:14px 18px;border-radius:14px;background:rgba(15,23,42,0.88);border:2px solid #818cf8;font-size:16px;font-weight:700;color:#e0e7ff">@Coach explain Gauss law fast</div>
        <div style="font-size:13px;font-weight:800;color:#86efac;margin-top:12px">→ Instant Gemini 2.5 Flash reply</div>
      </div>
    </div>
  </div><script>
    const g=document.getElementById('g'),rail=document.getElementById('rail'),sCard=document.getElementById('sCard'),bCard=document.getElementById('bCard');
    function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
    window.__seek=(t,gp)=>{
      g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
      rail.style.width=(gp*100).toFixed(2)+'%';
      const q1=e(t/0.45), q2=e((t-0.6)/0.45);
      sCard.style.transform='translateX('+((1-q1)*-36)+'px) scale('+(0.92+0.08*q1)+')';
      bCard.style.opacity=t>0.5?1:0;
      bCard.style.transform='translateX('+((1-q2)*42)+'px) scale('+(0.9+0.1*q2)+')';
    }; window.__seek(0, ${idx / total});
  </script></body></html>`;
}

async function renderBeat(page, id, kind, text, idx, total) {
  const mp3 = synthAndrew(text, path.join(PATCH_DIR, `${id}.mp3`));
  const dur = probe(mp3) + 0.14;
  const fps = 12;
  const frames = Math.ceil(dur * fps);
  const exactSec = frames / fps;
  const dir = path.join(PATCH_DIR, `f_${id}`);
  fs.mkdirSync(dir, { recursive: true });
  const hf = path.join(PATCH_DIR, `h_${id}.html`);
  fs.writeFileSync(hf, buildCardHtml(kind, idx, total), 'utf8');
  await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
  for (let f = 0; f < frames; f += 1) {
    await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: f / fps, gV: idx / total });
    await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86 });
  }
  const seg = path.join(PATCH_DIR, `${id}.mp4`);
  execFileSync(
    FFMPEG,
    [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', mp3,
      '-vf', `fade=t=in:st=0:d=0.14,fade=t=out:st=${(exactSec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
      '-af', `apad=whole_dur=${exactSec.toFixed(4)}`, '-t', exactSec.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ],
    { stdio: 'pipe' }
  );
  console.log(`Rendered ${id}: ${exactSec.toFixed(2)}s`);
  return seg;
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const aiCoachSeg = await renderBeat(
    page,
    'patch_ai_coach',
    'ai_coach',
    'Now you get a live Gemini 2.5 Flash AI Coach right on the server, zero API keys to paste, plus an Arena router for Deep Reasoning.',
    16,
    25
  );
  const roomsSeg = await renderBeat(
    page,
    'patch_study_rooms',
    'study_rooms',
    'Even better: Study Rooms mute chat during your twenty-five minute sprint, unlock on break, and let you tag at-Coach inline.',
    19,
    25
  );
  await browser.close();

  // Map V6 segments (skip index 13 = ambient studio), swap 17 (AI bots) -> aiCoachSeg and 21 (career chips) -> roomsSeg
  const list = [];
  for (let i = 1; i <= 26; i += 1) {
    if (i === 13) continue;
    if (i === 17) list.push(aiCoachSeg);
    else if (i === 21) list.push(roomsSeg);
    else list.push(path.join(V6_DIR, `out_${String(i).padStart(2, '0')}.mp4`));
  }

  const cutTimes = [];
  let acc = 0;
  for (const f of list) {
    cutTimes.push(acc);
    acc += probe(f);
  }
  console.log(`FINAL V7 DURATION: ${acc.toFixed(2)}s (${(acc / 60).toFixed(2)} min)`);

  const ct = path.join(PATCH_DIR, 'concat_v7.txt');
  fs.writeFileSync(ct, list.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(PATCH_DIR, 'merged_v7.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  // Regenerate exact-timestamp SFX WAV
  const sr = 48000;
  const n = Math.ceil(acc * sr);
  const buf = new Float32Array(n);
  const addPop = (s, f = 520, a = 0.2, d = 0.1) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (f + t * 1800) * t) * Math.exp(-t * 32) * a;
    }
  };
  const addWhoosh = (s, a = 0.11, d = 0.22) => {
    const s0 = Math.floor(s * sr), len = Math.floor(d * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      buf[s0 + i] += (noise - Math.floor(noise) - 0.5) * Math.sin(Math.PI * (i / len)) * a;
    }
  };
  const addThud = (s, a = 0.25, d = 0.22) => {
    const s0 = Math.floor(s * sr);
    for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (95 - t * 160) * t) * Math.exp(-t * 18) * a;
    }
  };
  const addChime = (s, a = 0.15) => {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((s + k * 0.09) * sr);
      for (let i = 0; i < Math.floor(0.55 * sr) && s0 + i < n; i += 1) {
        const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * a;
      }
    });
  };
  cutTimes.forEach((t, i) => {
    if (i === 0) return;
    addWhoosh(Math.max(0, t - 0.08), 0.1, 0.22);
    if (i === 3 || i === 15 || i === 17 || i === 19) addChime(t, 0.15);
    else if (i === 4 || i === 7 || i === 10) addThud(t, 0.24, 0.2);
    else if (i === cutTimes.length - 1) addChime(t + 0.1, 0.18);
    else addPop(t, 460 + (i % 4) * 90, 0.14, 0.09);
  });
  const sfxWav = path.join(PATCH_DIR, 'sfx_v7.wav');
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(sfxWav, wav);

  execFileSync(FFMPEG, [
    '-y', '-i', merged, '-i', sfxWav,
    '-f', 'lavfi', '-i', `aevalsrc=0.042*sin(2*PI*110*t)+0.032*sin(2*PI*164.81*t)+0.025*sin(2*PI*220*t)+0.018*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
    '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.34[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.68[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  // Quick 2-frame QC sheet of just the 2 newly patched beats
  const q1 = path.join(PATCH_DIR, 'qc_ai_coach.jpg');
  const q2 = path.join(PATCH_DIR, 'qc_study_rooms.jpg');
  execFileSync(FFMPEG, ['-y', '-ss', (cutTimes[15] + 2.5).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', q1], { stdio: 'pipe' });
  execFileSync(FFMPEG, ['-y', '-ss', (cutTimes[19] + 2.5).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', q2], { stdio: 'pipe' });
  const qcSheet = path.join(PATCH_DIR, 'qc_patch_v7.png');
  execFileSync(MAGICK, ['montage', q1, q2, '-tile', '2x1', '-geometry', '640x360+8+8', qcSheet], { stdio: 'pipe' });

  console.log('QC_PATCH:', qcSheet);
  console.log('V7_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
