import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';

const V15_DIR = path.resolve('scratch-v15-avatar/render');
const AV_DIR = path.resolve('scratch-v15-avatar/avatar_clean');
const SHOTS_DIR = path.resolve('scratch-assets/shots');
const V16_DIR = path.resolve('scratch-v16-patch');
const ISHAN_MP3 = 'C:\\Users\\Vishnu\\.gemini\\antigravity\\brain\\80cb0a5f-f260-4643-9a0e-52f49d0fa935\\browser_sandbox\\downloads\\ElevenLabs_2026-12-19T15_31_26_Ishan_-_Bold_and_Upbeat_pvc_s50_f2-5.mp3';
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V16_DIR, { recursive: true, force: true });
fs.mkdirSync(V16_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

const dUrl = (file, mime) => `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;

// Rebuild ONLY the 5 requested beats with exact matching durations from V15!
const PATCHES = [
  {
    id: '01',
    bg: 'radial-gradient(circle at 20% 20%, #7f1d1d 0%, #20060c 52%, #090205 100%)',
    acc: '#ff3b5c', acc2: '#facc15',
    av1: 'A6', av2: 'A4',
    kTop: '11:47 PM', kBot: 'ONE<br/>LECTURE?',
    right: `
      <div style="width:100%;max-width:650px;height:460px;border-radius:26px;border:4px solid #ff3b5c;background:linear-gradient(155deg,#18181b,#09090b);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;box-shadow:0 32px 80px rgba(0,0,0,0.8)">
        <div style="font-size:24px;font-weight:900;letter-spacing:0.16em;color:#facc15">⚠ 11:47 PM</div>
        <div id="clk" style="font-size:128px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums;line-height:0.9">00:05</div>
        <div style="padding:10px 24px;border-radius:999px;background:#ef4444;color:#fff;font-size:20px;font-weight:900;transform:rotate(-2deg)">“ONE QUICK LECTURE”</div>
        <div style="display:flex;gap:14px;margin-top:6px;opacity:0.85">
          <div style="padding:6px 14px;border-radius:8px;background:#27272a;font-size:14px;font-weight:800">▶ 05:00 / 05:00</div>
          <div style="padding:6px 14px;border-radius:8px;background:#27272a;font-size:14px;font-weight:800">Autoplay: ON</div>
        </div>
      </div>`,
    anim: `const clk=document.getElementById('clk'); const m=Math.min(47,5+Math.floor(Math.min(1,t/2.8)*42)); clk.textContent='00:'+String(m).padStart(2,'0');`,
  },
  {
    id: '05',
    bg: 'radial-gradient(circle at 75% 25%, #78350f 0%, #231203 56%, #0a0501 100%)',
    acc: '#facc15', acc2: '#f97316',
    av1: 'B5', av2: 'A7',
    kTop: 'NOT LAZY', kBot: 'BLIND<br/>TOOLS',
    right: `
      <div style="display:flex;flex-direction:column;gap:18px;width:100%;max-width:650px">
        <div style="padding:20px 26px;border-radius:18px;background:#1c1917;border:3px solid #ef4444;display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:26px;font-weight:900">Plain Timer</div><div style="font-size:15px;color:#a8a29e">Watches you scroll IG</div></div>
          <div style="font-size:40px;font-weight:900;color:#ef4444">✕</div>
        </div>
        <div style="padding:20px 26px;border-radius:18px;background:#1c1917;border:3px solid #ef4444;display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:26px;font-weight:900">To-Do Checklist</div><div style="font-size:15px;color:#a8a29e">No clue confidence dropped</div></div>
          <div style="font-size:40px;font-weight:900;color:#ef4444">✕</div>
        </div>
        <div style="padding:20px 26px;border-radius:18px;background:#1c1917;border:3px solid #f59e0b;display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:26px;font-weight:900">6 Hours Sitting</div><div style="font-size:15px;color:#a8a29e">Cardio for your chair</div></div>
          <div style="font-size:40px;font-weight:900;color:#f59e0b">!</div>
        </div>
      </div>`,
    anim: ``,
  },
  {
    id: '09',
    bg: 'radial-gradient(circle at 18% 22%, #7f1d1d 0%, #20060c 52%, #090205 100%)',
    acc: '#ff3b5c', acc2: '#facc15',
    av1: 'A5', av2: 'A7',
    kTop: 'TAB SWITCH', kBot: 'INTEGRITY<br/>DROPS',
    right: `
      <div style="width:100%;aspect-ratio:16/9;max-height:460px;border-radius:22px;overflow:hidden;border:4px solid #ff3b5c;background:#0f172a;position:relative;box-shadow:0 32px 80px rgba(0,0,0,0.75)">
        <img src="${dUrl(path.join(SHOTS_DIR, '04_focus_shield.png'), 'image/png')}" style="width:100%;height:100%;object-fit:contain;display:block"/>
        <div style="position:absolute;bottom:34.5%;left:30%;width:28%;height:7%;border:4px solid #ef4444;border-radius:10px;box-shadow:0 0 0 10px rgba(239,68,68,0.28),0 0 28px rgba(239,68,68,0.7)"></div>
        <div id="dropBadge" style="position:absolute;top:24px;right:24px;padding:12px 22px;border-radius:14px;background:#dc2626;color:#fff;font-size:26px;font-weight:900;box-shadow:0 16px 36px rgba(0,0,0,0.6)">100% → 88%</div>
      </div>`,
    anim: `const db=document.getElementById('dropBadge'); db.textContent=t<1.4?'100% · 0 SWITCHES':'88% · 1 SWITCH'; db.style.background=t<1.4?'#16a34a':'#dc2626';`,
  },
  {
    id: '11',
    bg: 'radial-gradient(circle at 22% 78%, #065f46 0%, #041f18 56%, #020b09 100%)',
    acc: '#22c55e', acc2: '#38bdf8',
    av1: 'B0', av2: 'A3',
    kTop: '3.17 MB', kBot: 'REAL<br/>APK',
    right: `
      <div style="width:100%;aspect-ratio:16/9;max-height:460px;border-radius:22px;overflow:hidden;border:4px solid #22c55e;background:#0f172a;position:relative;box-shadow:0 32px 80px rgba(0,0,0,0.75)">
        <img src="${dUrl(path.join(SHOTS_DIR, '04_focus_shield.png'), 'image/png')}" style="width:100%;height:100%;object-fit:contain;display:block"/>
        <div style="position:absolute;bottom:14%;left:27%;width:58%;height:14%;border:4px solid #22c55e;border-radius:14px;box-shadow:0 0 0 10px rgba(34,197,94,0.28),0 0 28px rgba(34,197,94,0.7)"></div>
        <div style="position:absolute;top:24px;right:24px;padding:10px 20px;border-radius:12px;background:#16a34a;color:#fff;font-size:20px;font-weight:900">StudySprint-FocusShield.apk · 3.17 MB</div>
      </div>`,
    anim: ``,
  },
  {
    id: '13',
    bg: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 58%, #fef9c3 100%)',
    acc: '#1d4ed8', acc2: '#ea580c', light: true,
    av1: 'B2', av2: 'B3',
    kTop: 'NO RESET EXCUSES', kBot: 'LAST 7<br/>DAYS',
    right: `
      <div style="width:100%;aspect-ratio:16/9;max-height:460px;border-radius:22px;overflow:hidden;border:4px solid #1d4ed8;background:#0f172a;position:relative;box-shadow:0 32px 80px rgba(0,0,0,0.35)">
        <img src="${dUrl(path.join(SHOTS_DIR, '08_analytics.png'), 'image/png')}" style="width:100%;height:100%;object-fit:contain;display:block"/>
        <div style="position:absolute;top:20px;right:20px;padding:9px 18px;border-radius:10px;background:#1d4ed8;color:#fff;font-size:17px;font-weight:900">LIVE 7-DAY GRAPHS</div>
      </div>`,
    anim: ``,
  },
];

function buildHtml(p) {
  const ink = p.light ? '#0f172a' : '#f8fafc';
  const av1 = dUrl(path.join(AV_DIR, `${p.av1}.png`), 'image/png');
  const av2 = dUrl(path.join(AV_DIR, `${p.av2}.png`), 'image/png');
  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,sans-serif;background:${p.bg};color:${ink};position:relative}
    .grid{position:absolute;inset:-48px;background-image:linear-gradient(rgba(56,189,248,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.08) 1px,transparent 1px);background-size:48px 48px}
    #cam{position:relative;z-index:2;width:100%;height:100%;display:grid;grid-template-columns:410px 1fr;align-items:center;gap:26px;padding:34px 44px}
    .left{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:18px}
    .av-card{width:348px;height:390px;border-radius:30px;overflow:hidden;border:4px solid ${p.acc};box-shadow:0 28px 65px rgba(0,0,0,0.65);position:relative;background:#111521}
    .av-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .kicker{display:inline-flex;padding:8px 16px;border-radius:8px;background:${p.acc};color:${p.acc === '#facc15' ? '#0f172a' : '#fff'};font-size:16px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;transform:rotate(-2deg)}
    .huge{font-size:56px;font-weight:900;letter-spacing:-0.045em;line-height:0.95;text-transform:uppercase;transform:rotate(-2.5deg)}
    .wm{position:absolute;top:16px;right:24px;font-size:12px;font-weight:800;color:${p.light ? '#1e293b' : 'rgba(248,250,252,0.72)'};z-index:35}
  </style></head><body><div class="grid"></div><div class="wm">studysprint-os.vercel.app</div>
  <div id="cam">
    <div class="left">
      <div class="kicker">${p.kTop}</div>
      <div id="avCard" class="av-card"><img id="a1" src="${av1}"/><img id="a2" src="${av2}" style="opacity:0"/></div>
      <div class="huge">${p.kBot}</div>
    </div>
    <div style="display:flex;align-items:center;justify-content:center;width:100%">${p.right}</div>
  </div>
  <script>
    const a1=document.getElementById('a1'),a2=document.getElementById('a2'),avCard=document.getElementById('avCard');
    window.__seek=function(t, dur){
      const swap=t>=Math.min(dur*0.45,2.2);
      a1.style.opacity=swap?'0':'1'; a2.style.opacity=swap?'1':'0';
      avCard.style.transform='translateY('+(Math.sin(t*5)*3.5).toFixed(1)+'px) rotate('+(swap?'2':'-2')+'deg)';
      ${p.anim}
    }; window.__seek(0,5);
  </script></body></html>`;
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const patchMap = new Map();
  const fps = 15;

  for (const p of PATCHES) {
    const origSeg = path.join(V15_DIR, `s_${p.id}.mp4`);
    const dur = probe(origSeg);
    const frames = Math.ceil(dur * fps);
    const dir = path.join(V16_DIR, `f_${p.id}`);
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(V16_DIR, `h_${p.id}.html`);
    fs.writeFileSync(hf, buildHtml(p), 'utf8');
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < frames; f += 1) {
      await page.evaluate(({ tV, dV }) => window.__seek(tV, dV), { tV: f / fps, dV: dur });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86 });
    }
    const segOut = path.join(V16_DIR, `p_${p.id}.mp4`);
    execFileSync(FFMPEG, [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'),
      '-vf', 'format=yuv420p', '-t', dur.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30', '-an', segOut,
    ], { stdio: 'pipe' });
    patchMap.set(p.id, segOut);
    console.log(`Patched beat ${p.id} (${dur.toFixed(2)}s)`);
  }
  await browser.close();

  // Concat all 25 video streams (20 untouched V15 + 5 patched V16)
  const list = [];
  for (let i = 1; i <= 25; i += 1) {
    const id = String(i).padStart(2, '0');
    const src = patchMap.get(id) || path.join(V15_DIR, `s_${id}.mp4`);
    const vOnly = path.join(V16_DIR, `v_${id}.mp4`);
    execFileSync(FFMPEG, ['-y', '-i', src, '-c:v', 'copy', '-an', vOnly], { stdio: 'pipe' });
    list.push(vOnly);
  }
  const ct = path.join(V16_DIR, 'concat.txt');
  fs.writeFileSync(ct, list.map((x) => `file '${x.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V16_DIR, 'merged.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  const vDur = probe(merged);
  const aDur = probe(ISHAN_MP3);
  const scale = aDur / vDur;
  console.log(`V16 MERGED: ${vDur.toFixed(2)}s | ISHAN MP3: ${aDur.toFixed(2)}s | SCALE: ${scale.toFixed(5)}x`);

  // Mux with RAW, UNTOUCHED ElevenLabs Ishan MP3 (zero EQ, zero compressor, zero loudnorm!)
  execFileSync(FFMPEG, [
    '-y', '-i', merged, '-i', ISHAN_MP3,
    '-vf', `setpts=${scale.toFixed(6)}*PTS,fps=30,format=yuv420p`,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-shortest', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  console.log('V16_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
