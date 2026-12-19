import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const WORK_DIR = path.resolve('scratch-motion-showcase');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

// Pass LinkedIn URL via env var LINKEDIN_URL if provided by creator
const LINKEDIN_URL = process.env.LINKEDIN_URL || 'https://www.linkedin.com/in/vishverse7';

fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(WORK_DIR, { recursive: true });

function shotUrl(name) {
  return `data:image/png;base64,${fs.readFileSync(path.join(SHOTS_DIR, name)).toString('base64')}`;
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Math.max(2.0, parseFloat(out) || 4.0);
}

// 10 sharp VishThink-voiced scenes (~2m 30s total) with distinct kinetic motion graphics!
const SCENES = [
  {
    id: '01_trap',
    type: 'trap',
    eyebrow: '11:47 PM · ANATOMY OF A LIE',
    title: '“I’ll just watch one 5-minute video.”',
    narration:
      'Every student knows the greatest piece of fiction ever written: I will just watch one five-minute lecture. Fast-forward forty-seven minutes, you know the lore of a random guy building a mud pool in the jungle, and Physics is still sitting on page two.',
  },
  {
    id: '02_broken',
    type: 'broken',
    eyebrow: 'PLOT TWIST',
    title: 'You’re not lazy. Your tools are fighting each other.',
    narration:
      'Here is the uncomfortable truth: you are not lazy. You are just running an exam season on duct tape. A timer cannot lock Instagram. A to-do list has no clue your Chemistry confidence crashed. And studying for six hours with zero proof is basically cardio for your chair.',
  },
  {
    id: '03_reveal',
    type: 'shot_kinetic',
    bg: 'radial-gradient(circle at 25% 25%, #312e81 0%, #050811 74%)',
    accent: '#6366f1',
    eyebrow: 'ENTER STUDYSPRINT',
    title: 'One OS that turns chaos into proof.',
    pill: 'PLAN → SHIELD → SPRINT → PROOF',
    shot: '01_intro_split.png',
    callout: 'Split Intro · Live Focus Reel',
    metric: { label: 'Setup Time', from: 0, to: 15, suffix: ' sec' },
    narration:
      'So we built StudySprint — a personal Student Learning OS built around one brutal rule: kill the distraction, run focused sprints, track real confidence, and make progress impossible to fake.',
  },
  {
    id: '04_shield',
    type: 'shield_motion',
    shot: '04_focus_shield.png',
    eyebrow: 'STEP 1 · PROTECT YOUR ATTENTION',
    title: 'Focus Shield blocks apps before your thumb wins.',
    narration:
      'First, stop trusting willpower at midnight. Flip on Focus Shield, pick Exam Lockdown or Social Detox, and lock out Instagram, YouTube, WhatsApp, and games. Switch tabs in the browser and your Integrity Score calls you out instantly.',
  },
  {
    id: '05_android',
    type: 'android_motion',
    mobileShot: '10_mobile_overview.png',
    eyebrow: 'BUILT FOR ANDROID · REAL APK',
    title: 'Blocking distractions right on your phone.',
    narration:
      'Because let us be honest — your laptop is rarely the villain. Your phone is. That is why StudySprint ships as an offline Android web app and a real downloadable APK powered by Android Accessibility Service, pulling you straight back whenever you reflex-open Instagram mid-sprint.',
  },
  {
    id: '06_proof',
    type: 'shot_kinetic',
    bg: 'radial-gradient(circle at 75% 25%, #1e1b4b 0%, #050811 75%)',
    accent: '#22c55e',
    eyebrow: 'PROOF > HOURS',
    title: 'Spot weak subjects before the exam does.',
    pill: 'WEAKEST: CHEMISTRY (2.3 / 5)',
    shot: '03_overview.png',
    callout: 'Live 7-Day Command Centre',
    metric: { label: '7-Day Goal Hit', from: 0, to: 67, suffix: '%' },
    narration:
      'Every sprint feeds your Command Centre. No calendar-week excuses — just your true rolling last seven days, exam countdown, and a neon warning sign pointing straight at your lowest-confidence subject before mock tests embarrass you.',
  },
  {
    id: '07_ai',
    type: 'ai_motion',
    shot: '07_ai_bots.png',
    eyebrow: '4 AI BOTS + PLAN YOUR FUTURE',
    title: 'An AI squad that actually read your week.',
    narration:
      'Overwhelmed? Four specialized AI bots read your actual sessions, confidence, and diary to build a three-day game plan in one click — paired with spaced-repetition flashcards and a Plan Your Future hub that forecasts what happens if you keep your current pace versus adjusting today.',
  },
  {
    id: '08_kanban',
    type: 'kanban_motion',
    shot: '06_diary_kanban.png',
    eyebrow: 'CALM MIND, CLEAN BOARD',
    title: 'Drag tasks out of your brain and onto paper.',
    narration:
      'Anxiety loves a messy head. Move assignments from To Do to Doing to Done on a crisp Kanban board, and drop a two-line reflection in your study diary so tomorrow starts clear instead of frantic.',
  },
  {
    id: '09_momentum',
    type: 'heatmap_motion',
    shot: '08_analytics.png',
    eyebrow: 'VISIBLE MOMENTUM + FAIR LEAGUES',
    title: 'Real students. Capped XP. Zero burnout.',
    narration:
      'Watch your twelve-week consistency heatmap light up day by day, then compete on honest real-student leaderboards from Bronze to Master. Daily-capped XP rewards steady habits — not bragging about unhealthy fourteen-hour all-nighters.',
  },
  {
    id: '10_outro',
    type: 'outro',
    eyebrow: 'YOUR MOVE TONIGHT',
    title: 'Don’t fix your whole life. Run one sprint.',
    narration:
      'Dark mode, offline ready, real Android APK, and free to start. Visit studysprint-os.vercel.app tonight, run one twenty-five minute sprint, and prove to yourself how locked in you can actually be. Built by Vishnu Pratap Singh — connect on GitHub and LinkedIn.',
  },
];

function buildSceneHtml(s, index) {
  const mainImg = s.shot ? shotUrl(s.shot) : '';
  const phoneImg = s.mobileShot ? shotUrl(s.mobileShot) : '';

  const commonHead = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f8fafc;background:#050811;position:relative}
    canvas#particles{position:absolute;inset:0;width:1280px;height:720px;z-index:1;pointer-events:none}
    .orb{position:absolute;border-radius:999px;filter:blur(70px);opacity:0.42;z-index:0;pointer-events:none}
    .bg-grid{position:absolute;inset:-40px;background-image:linear-gradient(rgba(129,140,248,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(129,140,248,0.07) 1px,transparent 1px);background-size:48px 48px;z-index:0;pointer-events:none}
    .wipe{position:absolute;inset:0;background:linear-gradient(110deg,transparent 0%,rgba(99,102,241,0.35) 45%,rgba(34,197,94,0.22) 55%,transparent 100%);z-index:9;pointer-events:none}
    .chapter{position:absolute;bottom:18px;left:28px;font-size:11px;font-weight:800;letter-spacing:0.14em;color:rgba(203,213,225,0.72);z-index:8;text-transform:uppercase;display:flex;align-items:center;gap:8px}
    .ch-dot{width:7px;height:7px;border-radius:999px;background:#22c55e}
    .kw{display:inline-block;margin-right:0.22em}
    .orbit-chip{position:absolute;z-index:6;padding:7px 13px;border-radius:999px;font-size:12px;font-weight:800;background:rgba(15,23,42,0.92);border:1px solid rgba(129,140,248,0.48);color:#e0e7ff;box-shadow:0 12px 30px rgba(0,0,0,0.5)}
    .wrap{position:relative;z-index:2;width:100%;height:100%;padding:48px 64px;display:flex;flex-direction:column;justify-content:center}
    .eyebrow{display:inline-flex;width:fit-content;padding:7px 14px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;background:rgba(99,102,241,0.18);border:1px solid rgba(129,140,248,0.42);color:#c7d2fe}
    .title{font-size:48px;line-height:1.08;font-weight:900;letter-spacing:-0.03em}
    .pill{display:inline-flex;width:fit-content;padding:10px 18px;border-radius:12px;font-size:15px;font-weight:800;color:#fff;box-shadow:0 16px 36px rgba(0,0,0,0.45)}
    .chrome{border-radius:16px;overflow:hidden;background:#0f172a;border:2px solid rgba(148,163,184,0.3);box-shadow:0 28px 70px rgba(0,0,0,0.72)}
    .chrome-bar{height:28px;background:#1e293b;display:flex;align-items:center;padding:0 12px;gap:6px;border-bottom:1px solid rgba(148,163,184,0.18)}
    .dot{width:9px;height:9px;border-radius:999px}
    .url{margin-left:10px;font-size:11px;padding:2px 12px;border-radius:999px;background:#0f172a;color:#cbd5e1;font-weight:600}
    .chrome img{width:100%;display:block}
    .progress-rail{position:absolute;bottom:0;left:0;height:6px;background:linear-gradient(90deg,#6366f1,#22c55e,#38bdf8);z-index:10}
    .wm{position:absolute;top:20px;right:28px;font-size:12px;font-weight:700;color:rgba(203,213,225,0.7);z-index:8;background:rgba(15,23,42,0.55);padding:4px 10px;border-radius:999px;border:1px solid rgba(148,163,184,0.2)}
    .grid2{display:grid;grid-template-columns:0.8fr 1.2fr;align-items:center;gap:40px}
    .card-float{background:rgba(15,23,42,0.92);border:1px solid rgba(148,163,184,0.28);border-radius:14px;padding:12px 16px;box-shadow:0 16px 38px rgba(0,0,0,0.55)}
    .notif{position:absolute;right:80px;width:360px;background:rgba(15,23,42,0.96);border:1px solid rgba(239,68,68,0.45);border-radius:16px;padding:14px 18px;box-shadow:0 20px 50px rgba(0,0,0,0.6);display:flex;gap:12px;align-items:center}
    .n-ico{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#fff;flex-shrink:0}
  </style></head><body>
  <div id="bgGrid" class="bg-grid"></div>
  <div id="orb1" class="orb" style="width:420px;height:420px;background:#6366f1;top:-80px;left:-60px"></div>
  <div id="orb2" class="orb" style="width:380px;height:380px;background:#22c55e;bottom:-90px;right:-60px"></div>
  <canvas id="particles" width="1280" height="720"></canvas>
  <div id="wipe" class="wipe"></div>
  <div class="wm">studysprint-os.vercel.app</div>
  <div class="chapter"><span class="ch-dot"></span>${String(index + 1).padStart(2, '0')} / ${SCENES.length} · ${s.eyebrow}</div>
  <div id="rail" class="progress-rail"></div>`;

  const particleJs = `
    function easeOut(x){return 1-Math.pow(1-Math.max(0,Math.min(1,x)),3)}
    function easeBack(x){const t=Math.max(0,Math.min(1,x));const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)}
    const pCanvas = document.getElementById('particles');
    const pCtx = pCanvas.getContext('2d');
    const pts = Array.from({length:48},(_,i)=>({x:(i*97)%1280,y:(i*53)%720,r:1.5+(i%3),vx:0.25+((i%5)*0.12),vy:-0.18-((i%4)*0.08)}));
    function drawParticles(t){
      pCtx.clearRect(0,0,1280,720);
      pts.forEach(p=>{
        const x=(p.x+t*40*p.vx)%1280;
        const y=(p.y+t*40*p.vy+7200)%720;
        pCtx.fillStyle='rgba(129,140,248,0.28)';
        pCtx.beginPath(); pCtx.arc(x,y,p.r,0,Math.PI*2); pCtx.fill();
      });
      pCtx.strokeStyle='rgba(99,102,241,0.08)';
      for(let i=0;i<pts.length;i+=4){
        const a=pts[i],b=pts[(i+5)%pts.length];
        pCtx.beginPath(); pCtx.moveTo((a.x+t*40*a.vx)%1280,(a.y+t*40*a.vy+7200)%720);
        pCtx.lineTo((b.x+t*40*b.vx)%1280,(b.y+t*40*b.vy+7200)%720); pCtx.stroke();
      }
    }`;

  let body = '';
  let seekFn = '';

  if (s.type === 'trap') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 22% 28%,#4c1d95 0%,#050811 72%)">
        <div id="e" class="eyebrow">${s.eyebrow}</div>
        <h1 id="t" class="title" style="font-size:62px;max-width:680px;margin:18px 0">${s.title}</h1>
        <div id="clk" style="font-size:84px;font-weight:900;font-variant-numeric:tabular-nums;color:#f87171;margin-top:8px">00:00</div>
        <div style="font-size:15px;color:#fca5a5;font-weight:700">MINUTES LOST TO “ONE QUICK REEL”</div>
        <div id="n1" class="notif" style="top:140px"><div class="n-ico" style="background:#e11d48">IG</div><div><strong style="font-size:14px">Instagram Reels</strong><div style="font-size:12px;color:#cbd5e1">Just 18 more scrolls...</div></div></div>
        <div id="n2" class="notif" style="top:245px"><div class="n-ico" style="background:#dc2626">YT</div><div><strong style="font-size:14px">YouTube Shorts</strong><div style="font-size:12px;color:#cbd5e1">Guy builds jungle mud pool (pt. 4)</div></div></div>
        <div id="n3" class="notif" style="top:350px"><div class="n-ico" style="background:#16a34a">WA</div><div><strong style="font-size:14px">WhatsApp Group (42)</strong><div style="font-size:12px;color:#cbd5e1">“Bro did u finish chapter 6?”</div></div></div>
        <div id="stamp" style="position:absolute;bottom:92px;right:120px;padding:14px 28px;border:4px solid #ef4444;border-radius:12px;font-size:32px;font-weight:900;color:#fca5a5;transform:rotate(-8deg)">PHYSICS: PAGE 2</div>
      </div>`;
    seekFn = `
      const p=easeOut(t/0.7);
      e.style.opacity=p; e.style.transform='translateY('+(1-p)*18+'px)';
      tEl.style.opacity=easeOut((t-0.15)/0.7); tEl.style.transform='translateX('+(-(1-easeOut((t-0.15)/0.7))*30)+'px)';
      const mins=Math.min(47,Math.floor(Math.max(0,(t-0.5)/4.5)*47));
      clk.textContent='00:'+String(mins).padStart(2,'0');
      [['n1',1.0],['n2',2.2],['n3',3.4]].forEach(([id,st])=>{
        const el=document.getElementById(id); if(!el) return; const q=easeBack((t-st)/0.55);
        el.style.opacity=Math.min(1,Math.max(0,(t-st)/0.25));
        el.style.transform='translateX('+((1-q)*420)+'px)';
      });
      const sp=easeBack((t-5.0)/0.45);
      stamp.style.opacity=t>5?1:0; stamp.style.transform='rotate(-8deg) scale('+(0.4+0.6*sp)+')';`;
  } else if (s.type === 'broken') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 75% 25%,#1e1b4b 0%,#050811 74%)">
        <div id="e" class="eyebrow">${s.eyebrow}</div>
        <h1 id="t" class="title" style="max-width:960px;margin:16px 0 34px">${s.title}</h1>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
          <div id="c1" class="card-float" style="padding:26px;border-color:rgba(239,68,68,0.45)"><div style="font-size:32px;margin-bottom:10px">⏱️</div><strong style="font-size:21px">Plain Timer</strong><p style="font-size:15px;color:#94a3b8;margin-top:8px">Watches you scroll Instagram politely. Does literally nothing.</p><div id="x1" style="margin-top:16px;font-weight:900;color:#f87171">✗ ZERO BLOCKING</div></div>
          <div id="c2" class="card-float" style="padding:26px;border-color:rgba(245,158,11,0.45)"><div style="font-size:32px;margin-bottom:10px">📝</div><strong style="font-size:21px">Static To-Do List</strong><p style="font-size:15px;color:#94a3b8;margin-top:8px">Has zero idea your Chemistry confidence dropped to 2.3/5.</p><div id="x2" style="margin-top:16px;font-weight:900;color:#fbbf24">✗ ZERO INSIGHT</div></div>
          <div id="c3" class="card-float" style="padding:26px;border-color:rgba(148,163,184,0.35)"><div style="font-size:32px;margin-bottom:10px">🪑</div><strong style="font-size:21px">6 Hours “Busy”</strong><p style="font-size:15px;color:#94a3b8;margin-top:8px">Zero proof of mastery. Basically cardio for your chair.</p><div id="x3" style="margin-top:16px;font-weight:900;color:#cbd5e1">✗ ZERO PROOF</div></div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      [['c1',0.6],['c2',1.6],['c3',2.6]].forEach(([id,st])=>{
        const el=document.getElementById(id); if(!el) return; const q=easeBack((t-st)/0.55);
        el.style.opacity=Math.min(1,Math.max(0,(t-st)/0.25));
        el.style.transform='translateY('+((1-q)*46)+'px) scale('+(0.92+0.08*q)+')';
      });`;
  } else if (s.type === 'shot_kinetic') {
    body = `
      <div class="wrap" style="background:${s.bg}">
        <div class="grid2">
          <div style="display:flex;flex-direction:column;gap:18px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title">${s.title}</h1>
            <div id="p" class="pill" style="background:${s.accent}">${s.pill}</div>
            <div id="m" class="card-float" style="width:fit-content;min-width:190px">
              <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase">${s.metric.label}</div>
              <div id="mv" style="font-size:38px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums">0</div>
            </div>
          </div>
          <div id="br" class="chrome" style="position:relative">
            <div class="chrome-bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span class="url">studysprint-os.vercel.app</span></div>
            <img src="${mainImg}"/>
          </div>
        </div>
        <div id="co" class="card-float" style="position:absolute;bottom:42px;right:68px;border-color:${s.accent};font-size:13px;font-weight:800;color:#e0e7ff">✦ ${s.callout}</div>
        <div class="orbit-chip" style="top:86px;right:82px;border-color:${s.accent}">⚡ +20 Sprint XP</div>
        <div class="orbit-chip" style="bottom:112px;left:470px;border-color:#22c55e">🔥 7-Day Proof Loop</div>
      </div>`;
    seekFn = `
      const a=easeOut(t/0.6); e.style.opacity=a; tEl.style.opacity=easeOut((t-0.15)/0.6);
      pEl.style.opacity=easeOut((t-0.3)/0.5); pEl.style.transform='translateY('+((1-easeOut((t-0.3)/0.5))*16)+'px)';
      const bp=easeBack((t-0.25)/0.75);
      br.style.transform='perspective(1200px) rotateY('+((1-bp)*-16-4)+'deg) translateX('+((1-bp)*90)+'px) scale('+(0.94+0.06*bp+Math.sin(t*0.7)*0.01)+')';
      br.style.opacity=Math.min(1,t/0.35);
      const mp=easeOut((t-0.9)/1.8);
      mv.textContent=Math.round(${s.metric.from}+(${s.metric.to}-${s.metric.from})*mp)+'${s.metric.suffix}';
      co.style.opacity=easeOut((t-1.4)/0.5); co.style.transform='translateY('+Math.sin(t*2.4)*5+'px)';`;
  } else if (s.type === 'shield_motion') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 20% 45%,#312e81 0%,#050811 76%)">
        <div class="grid2">
          <div style="display:flex;flex-direction:column;gap:16px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title">${s.title}</h1>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
              ${['Instagram', 'YouTube', 'WhatsApp', 'Snapchat', 'Games'].map((app, idx) => `<span id="b${idx}" class="pill" style="padding:9px 14px;font-size:13px;background:#ef4444">🔒 ${app}</span>`).join('')}
            </div>
            <div class="card-float" style="display:flex;align-items:center;gap:16px;width:fit-content;border-color:#22c55e">
              <div id="ring" style="width:54px;height:54px;border-radius:999px;border:5px solid #22c55e;border-top-color:transparent"></div>
              <div><div style="font-size:11px;color:#86efac;font-weight:800">SHIELD ACTIVE</div><div id="tm" style="font-size:26px;font-weight:900;font-variant-numeric:tabular-nums">25:00</div></div>
            </div>
          </div>
          <div id="br" class="chrome"><div class="chrome-bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span class="url">studysprint-os.vercel.app · Focus Shield</span></div><img src="${mainImg}"/></div>
        </div>
        <div class="orbit-chip" style="top:74px;right:66px;border-color:#22c55e">🛡️ Strict Mode ON</div>
        <div class="orbit-chip" style="bottom:56px;right:110px;border-color:#ef4444">🚫 0 Tab Switches</div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      for(let i=0;i<5;i++){const el=document.getElementById('b'+i),q=easeBack((t-(0.7+i*0.35))/0.45);el.style.opacity=Math.min(1,Math.max(0,(t-(0.7+i*0.35))/0.2));el.style.transform='scale('+(0.5+0.5*q)+')';}
      ring.style.transform='rotate('+(t*160)+'deg)';
      const rem=Math.max(0,1500-Math.floor(t*3));
      tm.textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');
      const bp=easeOut((t-0.2)/0.8); br.style.transform='translateX('+((1-bp)*70)+'px) scale('+(0.95+0.05*bp)+')';`;
  } else if (s.type === 'android_motion') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 78% 40%,#1e1b4b 0%,#030612 76%)">
        <div style="display:grid;grid-template-columns:1.15fr 0.85fr;align-items:center;gap:40px">
          <div style="display:flex;flex-direction:column;gap:18px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title" style="font-size:54px">${s.title}</h1>
            <div class="pill" style="background:#22c55e">✓ Real Compiled StudySprint-FocusShield.apk (3.17 MB)</div>
            <div class="card-float" style="width:fit-content;font-size:14px;color:#cbd5e1">Native <strong>AccessibilityService</strong> detects blocked apps &amp; brings StudySprint straight back.</div>
            <div id="pop" class="card-float" style="width:fit-content;border-color:#ef4444;background:rgba(127,29,29,0.88);font-weight:800">⛔ Instagram Blocked — Back to Sprint!</div>
          </div>
          <div style="display:flex;justify-content:center">
            <div id="ph" style="width:270px;padding:10px;border-radius:34px;background:linear-gradient(145deg,#334155,#0f172a);border:2px solid rgba(148,163,184,0.4);box-shadow:0 36px 80px rgba(0,0,0,0.75)">
              <img src="${phoneImg}" style="width:100%;border-radius:24px;display:block"/>
            </div>
          </div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      const q=easeBack((t-0.2)/0.75); ph.style.transform='translateY('+((1-q)*60+Math.sin(t*1.6)*6)+'px) rotate('+(-2+Math.sin(t*1.1)*1.5)+'deg)';
      const pq=easeBack((t-2.2)/0.5); pop.style.opacity=t>2.2?1:0; pop.style.transform='scale('+(0.7+0.3*pq)+')';`;
  } else if (s.type === 'ai_motion') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 75% 20%,#312e81 0%,#050811 76%)">
        <div class="grid2">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title" style="font-size:44px">${s.title}</h1>
            ${['Planner Bot → 3-Day Schedule', 'Concept Tutor → Weak Topics', 'Exam Strategist → Marks Impact', 'Plan Your Future → Career Roadmap'].map((lbl, idx) => `<div id="ai${idx}" class="card-float" style="font-size:14px;font-weight:700;border-color:#6366f1">✦ ${lbl}</div>`).join('')}
          </div>
          <div id="br" class="chrome"><div class="chrome-bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span class="url">studysprint-os.vercel.app · AI Bots</span></div><img src="${mainImg}"/></div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      for(let i=0;i<4;i++){const el=document.getElementById('ai'+i),q=easeBack((t-(0.6+i*0.5))/0.5);el.style.opacity=Math.min(1,Math.max(0,(t-(0.6+i*0.5))/0.25));el.style.transform='translateX('+(-(1-q)*60)+'px)';}
      const bp=easeOut((t-0.2)/0.8); br.style.transform='scale('+(0.95+0.05*bp)+')';`;
  } else if (s.type === 'kanban_motion') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 25% 75%,#064e3b 0%,#050811 76%)">
        <div class="grid2">
          <div style="display:flex;flex-direction:column;gap:16px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title">${s.title}</h1>
            <div class="card-float" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;position:relative;height:96px;align-items:center">
              <div style="font-size:11px;font-weight:800;color:#94a3b8;text-align:center">TO DO</div>
              <div style="font-size:11px;font-weight:800;color:#a5b4fc;text-align:center">DOING</div>
              <div style="font-size:11px;font-weight:800;color:#86efac;text-align:center">DONE</div>
              <div id="chip" style="position:absolute;bottom:14px;left:12px;width:118px;padding:7px 10px;border-radius:8px;background:#4f46e5;font-size:11px;font-weight:800;text-align:center">Chem PYQs</div>
            </div>
          </div>
          <div id="br" class="chrome"><div class="chrome-bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span class="url">studysprint-os.vercel.app · Diary & Kanban</span></div><img src="${mainImg}"/></div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      const slide=easeOut((t-1.2)/1.4);
      const slide2=easeOut((t-3.4)/1.4);
      chip.style.transform='translateX('+(slide*136+slide2*136)+'px)';
      chip.style.background=slide2>0.5?'#16a34a':slide>0.5?'#6366f1':'#4f46e5';`;
  } else if (s.type === 'heatmap_motion') {
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 60% 30%,#1e1b4b 0%,#050811 76%)">
        <div class="grid2">
          <div style="display:flex;flex-direction:column;gap:16px">
            <div id="e" class="eyebrow">${s.eyebrow}</div>
            <h1 id="t" class="title">${s.title}</h1>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master'].map((lg, idx) => `<span id="lg${idx}" style="padding:6px 11px;border-radius:999px;font-size:12px;font-weight:800;background:rgba(15,23,42,0.85);border:1px solid rgba(148,163,184,0.3)">${lg}</span>`).join('')}
            </div>
            <div id="hm" style="display:grid;grid-template-columns:repeat(12,16px);gap:4px">
              ${Array.from({ length: 36 }, (_, i) => `<div id="h${i}" style="width:16px;height:16px;border-radius:4px;background:#1e293b"></div>`).join('')}
            </div>
          </div>
          <div id="br" class="chrome"><div class="chrome-bar"><span class="dot" style="background:#ef4444"></span><span class="dot" style="background:#f59e0b"></span><span class="dot" style="background:#22c55e"></span><span class="url">studysprint-os.vercel.app · Analytics</span></div><img src="${mainImg}"/></div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5); tEl.style.opacity=easeOut((t-0.1)/0.6);
      const colors=['#312e81','#4f46e5','#6366f1','#22c55e'];
      for(let i=0;i<36;i++){const on=t>(0.4+i*0.09);document.getElementById('h'+i).style.background=on?colors[i%colors.length]:'#1e293b';}
      for(let i=0;i<6;i++){const on=t>(1.0+i*0.45);const el=document.getElementById('lg'+i);el.style.borderColor=on?'#f59e0b':'rgba(148,163,184,0.3)';el.style.color=on?'#fde68a':'#94a3b8';}`;
  } else if (s.type === 'outro') {
    const linkedinLine = `<span style="color:#93c5fd;font-weight:800">${LINKEDIN_URL.replace('https://www.', '').replace('https://', '')}</span>`;
    body = `
      <div class="wrap" style="background:radial-gradient(circle at 50% 45%,#4338ca 0%,#020617 76%);align-items:center;text-align:center;gap:18px">
        <div id="e" class="eyebrow">${s.eyebrow}</div>
        <h1 id="t" class="title" style="font-size:60px;max-width:960px">${s.title}</h1>
        <div id="cta" class="pill" style="background:#22c55e;font-size:24px;padding:16px 34px">https://studysprint-os.vercel.app</div>
        <div id="cr" class="card-float" style="display:flex;gap:28px;align-items:center;padding:18px 28px;margin-top:14px;border-color:rgba(129,140,248,0.5)">
          <div style="text-align:left">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#a5b4fc;text-transform:uppercase">Created By</div>
            <div style="font-size:22px;font-weight:900">Vishnu Pratap Singh</div>
          </div>
          <div style="width:1px;height:40px;background:rgba(148,163,184,0.3)"></div>
          <div style="text-align:left;font-size:14px;line-height:1.7">
            <div><strong style="color:#e0e7ff">GitHub:</strong> github.com/TechVish2011</div>
            <div><strong style="color:#93c5fd">LinkedIn:</strong> ${linkedinLine}</div>
          </div>
        </div>
      </div>`;
    seekFn = `
      e.style.opacity=easeOut(t/0.5);
      const q=easeBack((t-0.15)/0.65); tEl.style.opacity=Math.min(1,t/0.25); tEl.style.transform='scale('+(0.9+0.1*q)+')';
      const cq=easeBack((t-0.8)/0.55); cta.style.opacity=t>0.8?1:0; cta.style.transform='scale('+(0.85+0.15*cq+Math.sin(t*3)*0.02)+')';
      cr.style.opacity=easeOut((t-1.6)/0.6); cr.style.transform='translateY('+((1-easeOut((t-1.6)/0.6))*24)+'px)';`;
  }

  return `${commonHead}${body}<script>
    ${particleJs}
    const e=document.getElementById('e'),tEl=document.getElementById('t'),pEl=document.getElementById('p'),
      br=document.getElementById('br'),mv=document.getElementById('mv'),co=document.getElementById('co'),
      clk=document.getElementById('clk'),stamp=document.getElementById('stamp'),ring=document.getElementById('ring'),
      tm=document.getElementById('tm'),ph=document.getElementById('ph'),pop=document.getElementById('pop'),
      chip=document.getElementById('chip'),cta=document.getElementById('cta'),cr=document.getElementById('cr'),
      rail=document.getElementById('rail');
    window.__seek = function(t, dur, globalProg){
      drawParticles(t);
      const gridEl=document.getElementById('bgGrid');
      if(gridEl) gridEl.style.transform='translate('+((t*14)%48)+'px,'+((t*8)%48)+'px)';
      const o1=document.getElementById('orb1'), o2=document.getElementById('orb2');
      if(o1) o1.style.transform='translate('+(Math.sin(t*0.55)*90)+'px,'+(Math.cos(t*0.45)*55)+'px) scale('+(1+Math.sin(t*0.8)*0.12)+')';
      if(o2) o2.style.transform='translate('+(Math.cos(t*0.5)*-85)+'px,'+(Math.sin(t*0.6)*-50)+'px) scale('+(1+Math.cos(t*0.7)*0.14)+')';
      const wEl=document.getElementById('wipe');
      if(wEl){const wp=t/0.65; wEl.style.opacity=wp<1?'1':'0'; wEl.style.transform='translateX('+((wp*220-110))+'%)';}
      if(rail) rail.style.width = (globalProg*100).toFixed(2)+'%';
      ${seekFn}
      if(tEl && !tEl.dataset.wrapped){
        const words=tEl.textContent.trim().split(/\\s+/);
        tEl.innerHTML=words.map((w,idx)=>'<span class="kw" data-wi="'+idx+'">'+w+'</span>').join(' ');
        tEl.dataset.wrapped='1';
      }
      if(tEl){
        tEl.style.opacity='1';
        tEl.querySelectorAll('.kw').forEach((sp,idx)=>{
          const q=easeBack((t-0.08-idx*0.065)/0.42);
          sp.style.opacity=Math.min(1,Math.max(0,(t-0.08-idx*0.065)/0.18));
          sp.style.transform='translateY('+((1-q)*26)+'px)';
        });
      }
      document.querySelectorAll('.orbit-chip').forEach((ch,idx)=>{
        const q=easeBack((t-(0.9+idx*0.4))/0.5);
        ch.style.opacity=Math.min(1,Math.max(0,(t-(0.9+idx*0.4))/0.22));
        ch.style.transform='translateY('+((1-q)*20+Math.sin(t*2.1+idx)*7)+'px) scale('+(0.85+0.15*q)+')';
      });
    };
    window.__seek(0, 10, ${index / SCENES.length});
  </script></body></html>`;
}

async function main() {
  const fps = 18; // Smooth real-time animated motion graphics -> encoded 30fps CFR
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const segmentPaths = [];
  const totalMeta = [];

  // 1. Pre-generate all scene voiceovers & measure EXACT duration
  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i];
    const mp3 = path.join(WORK_DIR, `${s.id}.mp3`);
    execFileSync(
      PYTHON,
      ['-m', 'edge_tts', '--voice', 'en-US-AvaMultilingualNeural', '--rate=+5%', '--text', s.narration, '--write-media', mp3],
      { stdio: 'pipe' }
    );
    const dur = probeDurationSec(mp3);
    const exactFrames = Math.ceil((dur + 0.3) * fps);
    totalMeta.push({ mp3, dur, exactFrames, exactSec: exactFrames / fps });
    console.log(`VO ${i + 1}/${SCENES.length} ${s.id}: ${(exactFrames / fps).toFixed(2)}s (${exactFrames} frames)`);
  }

  // 2. Render deterministic animated frames per scene in Chromium (isolated page per scene)
  const totalVideoSec = totalMeta.reduce((acc, m) => acc + m.exactSec, 0);
  let elapsedBefore = 0;

  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i];
    const meta = totalMeta[i];
    const framesDir = path.join(WORK_DIR, `f_${s.id}`);
    fs.mkdirSync(framesDir, { recursive: true });

    const htmlFile = path.join(WORK_DIR, `scene_${s.id}.html`);
    fs.writeFileSync(htmlFile, buildSceneHtml(s, i), 'utf8');
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`file:///${htmlFile.replace(/\\/g, '/')}`, { waitUntil: 'load' });

    for (let f = 0; f < meta.exactFrames; f += 1) {
      const t = f / fps;
      const globalProg = (elapsedBefore + t) / totalVideoSec;
      await page.evaluate(({ tVal, dVal, gVal }) => window.__seek(tVal, dVal, gVal), {
        tVal: t,
        dVal: meta.exactSec,
        gVal: globalProg,
      });
      await page.screenshot({
        path: path.join(framesDir, `frame_${String(f + 1).padStart(4, '0')}.jpg`),
        type: 'jpeg',
        quality: 86,
      });
    }
    await page.close();

    const segMp4 = path.join(WORK_DIR, `seg_${s.id}.mp4`);
    execFileSync(
      FFMPEG,
      [
        '-y',
        '-framerate', String(fps),
        '-i', path.join(framesDir, 'frame_%04d.jpg'),
        '-i', meta.mp3,
        '-vf', `fade=t=in:st=0:d=0.18,fade=t=out:st=${(meta.exactSec - 0.16).toFixed(3)}:d=0.16,format=yuv420p`,
        '-af', `apad=whole_dur=${meta.exactSec.toFixed(4)}`,
        '-t', meta.exactSec.toFixed(4),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
        segMp4,
      ],
      { stdio: 'pipe' }
    );
    segmentPaths.push(segMp4);
    elapsedBefore += meta.exactSec;
    console.log(`Rendered scene ${i + 1}/${SCENES.length}: ${s.id}`);
  }
  await browser.close();

  // 3. Concat + mix soft ambient music pad underneath crystal-clear narration
  const concatTxt = path.join(WORK_DIR, 'concat.txt');
  fs.writeFileSync(concatTxt, segmentPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(WORK_DIR, 'merged.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c', 'copy', merged], { stdio: 'pipe' });

  const fullDur = probeDurationSec(merged);
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-i', merged,
      '-f', 'lavfi',
      '-i', `aevalsrc=0.05*sin(2*PI*110*t)+0.04*sin(2*PI*164.81*t)+0.03*sin(2*PI*220*t)+0.025*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${fullDur.toFixed(3)}`,
      '-filter_complex',
      `[1:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, fullDur - 2).toFixed(3)}:d=2.0,volume=0.45[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
      '-map', '0:v', '-map', '[aout]',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-movflags', '+faststart',
      OUT_MP4,
    ],
    { stdio: 'pipe' }
  );

  // 4. Generate 9-frame QC sheet across the whole motion-graphics video
  const qcDir = path.join(WORK_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcPaths = [];
  for (let k = 0; k < 9; k += 1) {
    const ts = Math.min(fullDur - 1, (k / 9) * fullDur + 4.0);
    const outJ = path.join(qcDir, `q_${k + 1}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', ts.toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    qcPaths.push(outJ);
  }
  execFileSync(MAGICK, ['montage', ...qcPaths, '-tile', '3x3', '-geometry', '426x240+6+6', path.join(WORK_DIR, 'motion_qc.png')], { stdio: 'pipe' });

  const probe = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4],
    { encoding: 'utf8' }
  );
  console.log('MOTION_SHOWCASE_FFPROBE:', probe);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
