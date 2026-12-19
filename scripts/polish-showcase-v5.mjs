import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';

const V4_DIR = path.resolve('scratch-visual-showcase-v4');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || '';
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'claajdjIQmsOpc5w5TKY';
const ELEVENLABS_MODEL = 'eleven_flash_v2_5';

function probeDur(file) {
  return parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], {
      encoding: 'utf8',
    }).trim()
  );
}

async function tts(text, outMp3) {
  if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 1000) return outMp3;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(ELEVENLABS_VOICE_ID)}`, {
    method: 'POST',
    headers: { 'xi-api-key': ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text,
      model_id: ELEVENLABS_MODEL,
      voice_settings: { stability: 0.42, similarity_boost: 0.78, style: 0.18, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}: ${await res.text()}`);
  fs.writeFileSync(outMp3, Buffer.from(await res.arrayBuffer()));
  return outMp3;
}

function buildMiniHtml(kind, idx, total) {
  const base = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-52px;background-image:linear-gradient(rgba(99,102,241,0.09) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.09) 1px,transparent 1px);background-size:52px 52px}
    .orb{position:absolute;border-radius:999px;filter:blur(85px);opacity:0.45}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;text-align:center}
    .big{font-size:80px;font-weight:900;letter-spacing:-0.04em;line-height:1}
    .chip{display:inline-flex;align-items:center;padding:12px 26px;border-radius:999px;font-size:18px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.92);border:2px solid rgba(129,140,248,0.6)}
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

  if (kind === 'early_cta') {
    return `${base}<div class="stage">
      <div class="chip" style="border-color:#22c55e;color:#86efac">STAY FOR 2 MIN</div>
      <div id="hd" class="big">FIX TONIGHT</div>
      <div id="pill" class="chip" style="background:#4f46e5;border-color:#a5b4fc;font-size:22px;padding:15px 34px">WATCH → TRY IT FREE</div>
    </div><script>
      const g=document.getElementById('g'),hd=document.getElementById('hd'),pill=document.getElementById('pill'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{g.style.transform='translate('+((t*18)%52)+'px,'+((t*11)%52)+'px)';rail.style.width=(gp*100).toFixed(2)+'%';hd.style.transform='scale('+(0.84+0.16*e(t/0.45))+')';pill.style.transform='scale('+(0.86+0.14*e((t-0.3)/0.45)+Math.sin(t*3)*0.02)+')';};
      window.__seek(0,0.12);
    </script></body></html>`;
  }
  if (kind === 'mid_hook') {
    return `${base}<div class="stage">
      <div class="chip" style="border-color:#f59e0b;color:#fde68a">PLOT TWIST</div>
      <div id="hd" class="big" style="font-size:74px">NOT JUST PRETTY</div>
      <div id="pill" class="chip" style="background:#16a34a;border-color:#86efac;font-size:22px;padding:15px 34px">REAL FORECASTING</div>
    </div><script>
      const g=document.getElementById('g'),hd=document.getElementById('hd'),pill=document.getElementById('pill'),rail=document.getElementById('rail');
      function e(x){const t=Math.max(0,Math.min(1,x));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)}
      window.__seek=(t,gp)=>{g.style.transform='translate('+((t*18)%52)+'px,'+((t*11)%52)+'px)';rail.style.width=(gp*100).toFixed(2)+'%';hd.style.transform='scale('+(0.84+0.16*e(t/0.45))+')';pill.style.transform='scale('+(0.86+0.14*e((t-0.3)/0.45)+Math.sin(t*3)*0.02)+')';};
      window.__seek(0,0.72);
    </script></body></html>`;
  }
  // Crisp outro where brand + URL + Creator Card are fully visible right away!
  return `${base}<div class="stage" style="gap:24px">
    <div style="font-size:74px">⚡</div>
    <div class="big" style="font-size:70px">STUDYSPRINT</div>
    <div class="chip" style="background:#16a34a;border-color:#86efac;font-size:24px;padding:15px 34px">studysprint-os.vercel.app</div>
    <div style="display:flex;gap:28px;align-items:center;padding:18px 32px;border-radius:18px;background:rgba(15,23,42,0.94);border:2px solid rgba(129,140,248,0.52);margin-top:8px">
      <div style="text-align:left"><div style="font-size:11px;font-weight:800;color:#a5b4fc;letter-spacing:0.12em">CREATOR</div><div style="font-size:24px;font-weight:900">Vishnu Pratap Singh</div></div>
      <div style="width:1px;height:42px;background:rgba(148,163,184,0.35)"></div>
      <div style="text-align:left;font-size:15px;line-height:1.7">
        <div><strong>GitHub:</strong> github.com/TechVish2011</div>
        <div><strong style="color:#93c5fd">LinkedIn:</strong> linkedin.com/in/vishverse7</div>
      </div>
    </div>
  </div><script>
    const g=document.getElementById('g'),rail=document.getElementById('rail');
    window.__seek=(t,gp)=>{g.style.transform='translate('+((t*14)%52)+'px,'+((t*9)%52)+'px)';rail.style.width=(gp*100).toFixed(2)+'%';};
    window.__seek(0,0.99);
  </script></body></html>`;
}

async function renderSeg(page, id, kind, mp3, padSec, idx, total) {
  const fps = 12;
  const dur = probeDur(mp3) + padSec;
  const frames = Math.ceil(dur * fps);
  const exactSec = frames / fps;
  const dir = path.join(V4_DIR, `f_${id}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const hf = path.join(V4_DIR, `h_${id}.html`);
  fs.writeFileSync(hf, buildMiniHtml(kind, idx, total), 'utf8');
  await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
  for (let f = 0; f < frames; f += 1) {
    await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: f / fps, gV: idx / total });
    await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 85 });
  }
  const seg = path.join(V4_DIR, `s_${id}.mp4`);
  execFileSync(FFMPEG, [
    '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', mp3,
    '-vf', `fade=t=in:st=0:d=0.14,fade=t=out:st=${(exactSec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
    '-af', `apad=whole_dur=${exactSec.toFixed(4)}`, '-t', exactSec.toFixed(4),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
  ], { stdio: 'pipe' });
  return seg;
}

// Generate crisp PCM WAV sound-effect track (whooshes, pops, buzzer, lock thud, chime) synced to EXACT cut timestamps!
function writeSfxWav(outWav, cutTimes, totalSec) {
  const sr = 48000;
  const n = Math.ceil(totalSec * sr);
  const buf = new Float32Array(n);

  function addPop(sec, freq = 520, amp = 0.22, dur = 0.11) {
    const s0 = Math.floor(sec * sr);
    const len = Math.floor(dur * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const t = i / sr;
      const env = Math.exp(-t * 32);
      buf[s0 + i] += Math.sin(2 * Math.PI * (freq + t * 1800) * t) * env * amp;
    }
  }
  function addWhoosh(sec, amp = 0.12, dur = 0.26) {
    const s0 = Math.floor(sec * sr);
    const len = Math.floor(dur * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const p = i / len;
      const env = Math.sin(Math.PI * p);
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      const r = noise - Math.floor(noise) - 0.5;
      buf[s0 + i] += r * env * amp * (0.4 + 0.6 * Math.sin(p * Math.PI));
    }
  }
  function addThud(sec, amp = 0.26, dur = 0.22) {
    const s0 = Math.floor(sec * sr);
    const len = Math.floor(dur * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const t = i / sr;
      const env = Math.exp(-t * 18);
      buf[s0 + i] += Math.sin(2 * Math.PI * (95 - t * 160) * t) * env * amp;
    }
  }
  function addChime(sec, amp = 0.16) {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((sec + k * 0.09) * sr);
      const len = Math.floor(0.55 * sr);
      for (let i = 0; i < len && s0 + i < n; i += 1) {
        const t = i / sr;
        buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * amp;
      }
    });
  }

  cutTimes.forEach((ct, i) => {
    if (i === 0) return;
    addWhoosh(Math.max(0, ct - 0.08), 0.10, 0.22);
    if (i === 4 || i === 18) addChime(ct, 0.15); // Early CTA & mid-hook plot twist
    else if (i === 7 || i === 10) addThud(ct, 0.25, 0.22); // Focus Shield lock & APK slam
    else if (i === 3) addThud(ct, 0.22, 0.18); // Wrong tools X impact
    else if (i === cutTimes.length - 1) addChime(ct + 0.1, 0.19); // Final CTA outro
    else addPop(ct, 460 + (i % 4) * 90, 0.14, 0.09);
  });

  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24);
  wav.writeUInt32LE(sr * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) {
    const v = Math.max(-1, Math.min(1, buf[i]));
    wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outWav, wav);
}

async function main() {
  const earlyMp3 = await tts(
    "Give me two minutes. I'll show you the exact setup that fixes that midnight trap — link's right at the end.",
    path.join(V4_DIR, '03b_early_cta.mp3')
  );
  const midMp3 = await tts(
    "And wait — before you think it's just another pretty dashboard, here's the part nobody else actually built.",
    path.join(V4_DIR, '17b_mid_hook.mp3')
  );

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const earlySeg = await renderSeg(page, '03b_early_cta', 'early_cta', earlyMp3, 0.9, 4, 26);
  const midSeg = await renderSeg(page, '17b_mid_hook', 'mid_hook', midMp3, 0.9, 19, 26);
  const outroSeg = await renderSeg(page, '24_outro_v5', 'outro', path.join(V4_DIR, '24_outro_clean.mp3'), 1.35, 26, 26);
  await browser.close();

  const order = [
    's_01_time_loss.mp4', 's_02_reels_drain.mp4', 's_03_physics_zero.mp4',
    path.basename(earlySeg),
    's_04_three_fails.mp4', 's_05_hero_reveal.mp4', 's_06_google_login.mp4',
    's_07_shield_block.mp4', 's_08_integrity_gauge.mp4', 's_09_phone_wall.mp4', 's_10_apk_badge.mp4',
    's_11_study_logger.mp4', 's_12_ambient_studio.mp4', 's_13_rolling_seven.mp4',
    's_14_spotlight_weak.mp4', 's_15_alert_pulse.mp4', 's_16_ai_nodes.mp4', 's_17_sm2_cards.mp4',
    path.basename(midSeg),
    's_18_future_forecast.mp4', 's_19_career_chips.mp4', 's_20_kanban_fly.mp4',
    's_21_diary_calm.mp4', 's_22_heat_rise.mp4', 's_23_leagues_climb.mp4',
    path.basename(outroSeg),
  ].map((f) => path.join(V4_DIR, f));

  const cutTimes = [];
  let acc = 0;
  for (const f of order) {
    cutTimes.push(acc);
    acc += probeDur(f);
  }
  console.log(`FINAL 26-BEAT DURATION: ${acc.toFixed(2)}s (${(acc / 60).toFixed(2)} min)`);

  const ct = path.join(V4_DIR, 'concat_v5.txt');
  fs.writeFileSync(ct, order.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V4_DIR, 'merged_v5.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  const sfxWav = path.join(V4_DIR, 'sfx_v5.wav');
  writeSfxWav(sfxWav, cutTimes, acc);

  execFileSync(FFMPEG, [
    '-y', '-i', merged,
    '-i', sfxWav,
    '-f', 'lavfi', '-i', `aevalsrc=0.045*sin(2*PI*110*t)+0.035*sin(2*PI*164.81*t)+0.028*sin(2*PI*220*t)+0.02*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
    '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.36[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.65[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(V4_DIR, 'qc_v5');
  fs.rmSync(qcDir, { recursive: true, force: true });
  fs.mkdirSync(qcDir, { recursive: true });
  const samples = [1, 18, 28, 42, 56, 72, 88, 104, 118, 132, 148, Math.max(1, acc - 2.0)];
  const qcs = samples.map((t, i) => {
    const outJ = path.join(qcDir, `q_${String(i + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(acc - 0.5, t).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    return outJ;
  });
  const qcSheet = path.join(V4_DIR, 'visual_v5_qc.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x3', '-geometry', '384x216+6+6', qcSheet], { stdio: 'pipe' });

  console.log('QC_SHEET:', qcSheet);
  console.log('V5_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
