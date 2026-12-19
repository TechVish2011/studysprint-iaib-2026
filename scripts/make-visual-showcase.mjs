import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const WORK_DIR = path.resolve('scratch-visual-showcase-v4');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

// ElevenLabs credentials strictly via env vars (NEVER commit keys to git!)
// Default voice: Vishnu (claajdjIQmsOpc5w5TKY — verified working on free tier with eleven_flash_v2_5).
// Set ELEVENLABS_VOICE_ID=lGGFLdW9FzR6iftNrecc for Keshav on paid plans.
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || '';
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'claajdjIQmsOpc5w5TKY';
const ELEVENLABS_MODEL = process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5';

const REUSE_CACHE = process.env.REUSE_CACHE !== '0';
if (!REUSE_CACHE) {
  fs.rmSync(WORK_DIR, { recursive: true, force: true });
}
fs.mkdirSync(WORK_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

const shotCache = new Map();
function shotUrl(name) {
  if (!shotCache.has(name)) {
    shotCache.set(
      name,
      `data:image/png;base64,${fs.readFileSync(path.join(SHOTS_DIR, name)).toString('base64')}`
    );
  }
  return shotCache.get(name);
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Math.max(1.5, parseFloat(out) || 4.0);
}

async function synthesizeVoice(text, outMp3) {
  if (ELEVENLABS_API_KEY && ELEVENLABS_API_KEY.startsWith('sk_')) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(ELEVENLABS_VOICE_ID)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: ELEVENLABS_MODEL,
        voice_settings: { stability: 0.42, similarity_boost: 0.78, style: 0.18, use_speaker_boost: true },
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`ElevenLabs HTTP ${res.status}: ${errBody}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outMp3, buf);
    return `elevenlabs:${ELEVENLABS_VOICE_ID}:${ELEVENLABS_MODEL}`;
  }

  // Fallback only if no ELEVENLABS_API_KEY is supplied
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-BrianMultilingualNeural', '--rate=+0%', '--text', text, '--write-media', outMp3],
    { stdio: 'pipe' }
  );
  return 'edge-tts:en-US-BrianMultilingualNeural';
}

// 24 cohesive, witty VishThink beats (~2,190 chars total -> ~1,095 ElevenLabs Flash credits -> ~162–176s)
// Strict visual rule: MAX 2–4 punchy words on screen. Let real UI + jokes carry the story!
const SCENES = [
  {
    id: '01_time_loss',
    type: 'time_loss',
    narration: "Be honest. It's 11:47 PM, and you just whispered the biggest lie in student history: 'One quick lecture.'",
  },
  {
    id: '02_reels_drain',
    type: 'reels_drain',
    narration: "Blink twice. Somehow you know a stranger's pancake recipe, three breakup edits, and zero Physics.",
  },
  {
    id: '03_physics_zero',
    type: 'physics_zero',
    narration: "Meanwhile, Newton is literally aging on page two, waiting for you to admit you're cooked.",
  },
  {
    id: '04_three_fails',
    type: 'three_fails',
    narration: "You're not lazy, bro. Your tools are just snitching on you. Or worse, politely cheering while you scroll.",
  },
  {
    id: '05_hero_reveal',
    type: 'hero_shot',
    shot: '01_intro_split.png',
    label: 'STUDYSPRINT',
    tag: 'ONE OS',
    accent: '#6366f1',
    narration: "That's why I built StudySprint. One calm, zero-drama workspace that actually keeps your night together.",
  },
  {
    id: '06_google_login',
    type: 'google_spot',
    shot: '02_landing_login.png',
    narration: "One tap with Google and you're in. No fake demo clutter, no creepy public spreadsheets.",
  },
  {
    id: '07_shield_block',
    type: 'shield_visual',
    shot: '04_focus_shield.png',
    narration: 'Step one: flip on Focus Shield. It slams the door on Instagram, YouTube, and whatever game ruined Tuesday.',
  },
  {
    id: '08_integrity_gauge',
    type: 'integrity_gauge',
    shot: '04_focus_shield.png',
    narration: 'Switch tabs once? Integrity Score drops instantly. Turns out guilt works faster than willpower.',
  },
  {
    id: '09_phone_wall',
    type: 'phone_wall',
    mobileShot: '10_mobile_overview.png',
    narration: "Because let's be real — your laptop isn't the problem. Your phone has been jumping you at midnight.",
  },
  {
    id: '10_apk_badge',
    type: 'apk_badge',
    mobileShot: '10_mobile_overview.png',
    narration: 'So I shipped an actual three-megabyte Android APK. Accessibility Service drags you straight back.',
  },
  {
    id: '11_study_logger',
    type: 'confidence_visual',
    shot: '05_study_sessions.png',
    narration: 'When you finish, logging takes ten seconds. Subject, topic, minutes, and a brutally honest confidence score.',
  },
  {
    id: '12_ambient_studio',
    type: 'ambient_studio',
    shot: '05_study_sessions.png',
    narration: 'Need vibes? Built-in brown noise and rain. Zero Spotify ads screaming mid-chapter.',
  },
  {
    id: '13_rolling_seven',
    type: 'hero_shot',
    shot: '03_overview.png',
    label: 'LAST 7 DAYS',
    tag: 'ROLLING',
    accent: '#22c55e',
    narration: 'Best part? No Monday-reset excuses. StudySprint tracks your real, rolling last seven days.',
  },
  {
    id: '14_spotlight_weak',
    type: 'spotlight',
    shot: '03_overview.png',
    label: 'WEAK SPOT',
    narration: "So if Chemistry's confidence hits 2.3, it throws a giant red spotlight right on it before exams do.",
  },
  {
    id: '15_alert_pulse',
    type: 'alert_pulse',
    shot: '03_overview.png',
    narration: 'Ignore a subject for three days? It gently roasts you before your teacher definitely will.',
  },
  {
    id: '16_ai_nodes',
    type: 'ai_nodes',
    shot: '07_ai_bots.png',
    narration: 'Then four AI bots show up — Planner, Tutor, Exam Strategist, and Diary — reading your actual logs.',
  },
  {
    id: '17_sm2_cards',
    type: 'sm2_cards',
    shot: '07_ai_bots.png',
    narration: 'Paired with SM-2 flashcards that ambush you right before your brain forgets the formula.',
  },
  {
    id: '18_future_forecast',
    type: 'forecast_bars',
    narration: "My favorite flex? Plan Your Future. Compare staying on this pace versus fixing it before it's ugly.",
  },
  {
    id: '19_career_chips',
    type: 'career_chips',
    narration: 'Plug in your own Gemini key if you want deeper career roadmaps across six real pathways.',
  },
  {
    id: '20_kanban_fly',
    type: 'kanban_fly',
    shot: '06_diary_kanban.png',
    narration: 'Drag tasks from To Do to Done. Surprisingly cheaper than therapy and ten times cleaner.',
  },
  {
    id: '21_diary_calm',
    type: 'diary_calm',
    shot: '06_diary_kanban.png',
    narration: 'Write two honest lines in your diary, close the laptop, and sleep without exam nightmares.',
  },
  {
    id: '22_heat_rise',
    type: 'heat_rise',
    shot: '08_analytics.png',
    narration: "Over eighty-four days, your heatmap lights up. Proof you didn't just sit near a textbook again.",
  },
  {
    id: '23_leagues_climb',
    type: 'leagues_climb',
    shot: '09_leaderboards.png',
    narration: 'Climb Bronze to Master with fair daily-capped XP. Zero fake bots pretending they love Calculus.',
  },
  {
    id: '24_outro_clean',
    type: 'outro',
    narration: "Dark mode, offline ready, real APK. Don't fix your whole life tonight — hit studysprint-os.vercel.app for one sprint. Built by Vishnu Pratap Singh.",
  },
];

function buildHtml(s, index) {
  const img = s.shot ? shotUrl(s.shot) : '';
  const mImg = s.mobileShot ? shotUrl(s.mobileShot) : '';

  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-52px;background-image:linear-gradient(rgba(99,102,241,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.08) 1px,transparent 1px);background-size:52px 52px;z-index:0}
    .orb{position:absolute;border-radius:999px;filter:blur(85px);opacity:0.44;z-index:0}
    canvas#fx{position:absolute;inset:0;width:1280px;height:720px;z-index:1;pointer-events:none}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
    .big-word{font-size:84px;font-weight:900;letter-spacing:-0.04em;line-height:1}
    .chip{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;font-size:15px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.9);border:2px solid rgba(129,140,248,0.52);box-shadow:0 14px 36px rgba(0,0,0,0.48)}
    .ui-frame{border-radius:20px;overflow:hidden;border:2px solid rgba(148,163,184,0.32);background:#0f172a;box-shadow:0 36px 90px rgba(0,0,0,0.78)}
    .ui-frame img{width:100%;display:block}
    .rail{position:absolute;bottom:0;left:0;height:6px;background:linear-gradient(90deg,#6366f1,#22c55e,#38bdf8);z-index:20}
    .wm{position:absolute;top:22px;right:28px;font-size:12px;font-weight:700;color:rgba(226,232,240,0.7);z-index:15;letter-spacing:0.04em}
    .idx{position:absolute;bottom:18px;left:28px;font-size:12px;font-weight:800;color:rgba(203,213,225,0.68);z-index:15;letter-spacing:0.14em}
    .icon-box{width:184px;height:184px;border-radius:36px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(15,23,42,0.9);border:2px solid rgba(148,163,184,0.28);box-shadow:0 24px 60px rgba(0,0,0,0.6);position:relative}
    .x-stamp{position:absolute;inset:-8px;display:flex;align-items:center;justify-content:center;font-size:118px;font-weight:900;color:#ef4444;text-shadow:0 0 30px rgba(239,68,68,0.6)}
  </style></head><body>
  <div id="g" class="grid"></div>
  <div id="o1" class="orb" style="width:460px;height:460px;background:#6366f1;top:-100px;left:-80px"></div>
  <div id="o2" class="orb" style="width:420px;height:420px;background:#22c55e;bottom:-110px;right:-70px"></div>
  <canvas id="fx" width="1280" height="720"></canvas>
  <div class="wm">studysprint-os.vercel.app</div>
  <div class="idx">${String(index + 1).padStart(2, '0')} / ${SCENES.length}</div>
  <div id="rail" class="rail"></div>`;

  let body = '';
  let anim = '';

  if (s.type === 'time_loss') {
    body = `<div class="stage" style="flex-direction:column;gap:28px">
      <div class="chip" style="border-color:#ef4444;color:#fca5a5">11:47 PM</div>
      <div id="clk" class="big-word" style="font-size:164px;color:#f87171;font-variant-numeric:tabular-nums">00:05</div>
      <div class="chip" style="border-color:#6366f1;color:#c7d2fe">"ONE QUICK LECTURE"</div>
    </div>`;
    anim = `
      const sV=Math.min(5,1+Math.floor(easeOut(t/3.6)*4));
      clk.textContent='00:0'+sV;
      clk.style.transform='scale('+(0.94+0.06*easeBack(t/0.45)+Math.sin(t*3.2)*0.018)+')';`;
  } else if (s.type === 'reels_drain') {
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="big-word" style="font-size:74px;color:#fb7185">47 MIN GONE</div>
      <div style="width:780px;height:36px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;border:2px solid rgba(244,63,94,0.35)">
        <div id="bReels" style="height:100%;width:10%;background:linear-gradient(90deg,#f43f5e,#ef4444);border-radius:999px"></div>
      </div>
      <div style="display:flex;gap:24px">
        <div id="ic0" class="chip" style="background:#e11d48;border-color:#fda4af;font-size:18px;padding:12px 26px">PANCAKE REEL</div>
        <div id="ic1" class="chip" style="background:#dc2626;border-color:#fca5a5;font-size:18px;padding:12px 26px">BREAKUP EDIT</div>
        <div id="ic2" class="chip" style="background:#334155;border-color:#94a3b8;font-size:18px;padding:12px 26px">0% PHYSICS</div>
      </div>
    </div>`;
    anim = `
      bReels.style.width=(10+easeOut(t/3.8)*86).toFixed(1)+'%';
      ['ic0','ic1','ic2'].forEach((id,i)=>{
        const el=document.getElementById(id), q=easeBack((t-(0.3+i*0.65))/0.45);
        el.style.opacity=t>(0.25+i*0.65)?1:0;
        el.style.transform='translateY('+(Math.sin(t*3+i)*8)+'px) scale('+(0.7+0.3*q)+')';
      });`;
  } else if (s.type === 'physics_zero') {
    body = `<div class="stage" style="flex-direction:column;gap:30px">
      <div class="chip" style="border-color:#64748b;color:#cbd5e1">12:34 AM</div>
      <div id="hd" class="big-word" style="font-size:96px;color:#e2e8f0">PAGE 2</div>
      <div style="width:700px;height:28px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;border:2px solid rgba(129,140,248,0.35)">
        <div id="pBar" style="height:100%;width:4%;background:#6366f1;border-radius:999px"></div>
      </div>
      <div class="chip" style="border-color:#ef4444;color:#fca5a5">NEWTON · WAITING</div>
    </div>`;
    anim = `
      hd.style.transform='scale('+(0.9+0.1*easeBack(t/0.5))+')';
      pBar.style.width=(4+Math.sin(t*4)*0.8).toFixed(1)+'%';`;
  } else if (s.type === 'three_fails') {
    body = `<div class="stage" style="flex-direction:column;gap:48px">
      <div class="big-word" style="font-size:66px">WRONG TOOLS</div>
      <div style="display:flex;gap:54px">
        ${[['⏱️', 'TIMER'], ['📝', 'LIST'], ['🪑', '6 HRS']].map(([ico, lbl], i) => `
          <div id="box${i}" class="icon-box">
            <div style="font-size:62px">${ico}</div>
            <div style="font-size:16px;font-weight:900;letter-spacing:0.12em;color:#cbd5e1">${lbl}</div>
            <div id="xs${i}" class="x-stamp">✕</div>
          </div>`).join('')}
      </div>
    </div>`;
    anim = `
      for(let i=0;i<3;i++){
        const b=document.getElementById('box'+i), x=document.getElementById('xs'+i);
        const q=easeBack((t-(0.1+i*0.4))/0.45);
        b.style.opacity=Math.min(1,Math.max(0,(t-(0.1+i*0.4))/0.18));
        b.style.transform='translateY('+((1-q)*32)+'px) scale('+(0.82+0.18*q)+')';
        const xq=easeBack((t-(1.4+i*0.65))/0.35);
        x.style.opacity=t>(1.4+i*0.65)?0.92:0;
        x.style.transform='scale('+(1.7-0.7*xq)+') rotate(-12deg)';
      }`;
  } else if (s.type === 'hero_shot') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div id="lbl" class="big-word" style="font-size:52px">${s.label}</div>
        <div id="tg" class="chip" style="background:${s.accent};border-color:#a5b4fc;font-size:15px">${s.tag}</div>
      </div>
      <div id="fr" class="ui-frame" style="width:940px"><img src="${img}"/></div>
    </div>`;
    anim = `
      const q=easeBack((t-0.08)/0.65);
      fr.style.opacity=Math.min(1,t/0.3);
      fr.style.transform='perspective(1200px) rotateX('+((1-q)*10)+'deg) scale('+(0.9+0.1*q+t*0.008)+')';
      lbl.style.transform='translateY('+((1-easeOut(t/0.45))*18)+'px)';
      tg.style.transform='scale('+(0.85+0.15*easeBack((t-0.3)/0.4))+')';`;
  } else if (s.type === 'google_spot') {
    body = `<div class="stage" style="flex-direction:column;gap:20px;padding:28px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:50px">ONE TAP</div>
        <div class="chip" style="background:#16a34a;border-color:#86efac">GOOGLE LOGIN</div>
      </div>
      <div id="fr" class="ui-frame" style="width:940px;position:relative">
        <img src="${img}"/>
        <div id="ringBox" style="position:absolute;bottom:7%;right:6%;width:35%;height:10%;border:5px solid #22c55e;border-radius:14px;box-shadow:0 0 0 12px rgba(34,197,94,0.28),0 0 36px rgba(34,197,94,0.55)"></div>
      </div>
    </div>`;
    anim = `
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';
      ringBox.style.transform='scale('+(1+Math.sin(t*6)*0.04)+')';
      ringBox.style.opacity=t>0.4?'1':'0';`;
  } else if (s.type === 'shield_visual') {
    body = `<div class="stage" style="gap:46px;padding:40px 64px">
      <div style="position:relative;width:300px;height:300px;display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <div id="rg1" style="position:absolute;inset:0;border-radius:999px;border:5px solid #22c55e;border-top-color:transparent"></div>
        <div id="rg2" style="position:absolute;inset:28px;border-radius:999px;border:4px dashed rgba(99,102,241,0.75)"></div>
        <div style="text-align:center">
          <div style="font-size:54px">🛡️</div>
          <div id="tm" style="font-size:36px;font-weight:900;font-variant-numeric:tabular-nums">25:00</div>
          <div style="font-size:12px;font-weight:900;color:#86efac;letter-spacing:0.14em">SHIELD ON</div>
        </div>
        ${['IG', 'YT', 'WA', 'SC'].map((a, i) => `<div id="ap${i}" class="chip" style="position:absolute;padding:7px 12px;font-size:13px;background:#dc2626;border-color:#fca5a5">${a} ✕</div>`).join('')}
      </div>
      <div id="fr" class="ui-frame" style="width:760px"><img src="${img}"/></div>
    </div>`;
    anim = `
      rg1.style.transform='rotate('+(t*120)+'deg)';
      rg2.style.transform='rotate('+(-t*55)+'deg)';
      const rem=Math.max(0,1500-Math.floor(t*4));
      tm.textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');
      for(let i=0;i<4;i++){
        const ang=t*0.9+(i*Math.PI/2), rad=148+Math.sin(t*3+i)*8;
        const el=document.getElementById('ap'+i);
        el.style.left=(150+Math.cos(ang)*rad-28)+'px';
        el.style.top=(150+Math.sin(ang)*rad-18)+'px';
      }
      fr.style.transform='perspective(1200px) rotateY(-5deg) scale('+(0.95+easeOut(t/0.8)*0.05)+')';`;
  } else if (s.type === 'integrity_gauge') {
    body = `<div class="stage" style="gap:54px;padding:36px 64px">
      <div style="display:flex;flex-direction:column;align-items:center;gap:20px;flex-shrink:0">
        <div style="width:240px;height:240px;border-radius:999px;border:16px solid #1e293b;border-top-color:#22c55e;border-right-color:#22c55e;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,23,42,0.85)">
          <div id="intNum" style="font-size:66px;font-weight:900;color:#4ade80;font-variant-numeric:tabular-nums">100%</div>
          <div style="font-size:12px;font-weight:900;letter-spacing:0.14em;color:#86efac">INTEGRITY</div>
        </div>
        <div class="chip" style="border-color:#f59e0b;color:#fde68a">TAB WATCH ACTIVE</div>
      </div>
      <div id="fr" class="ui-frame" style="width:740px"><img src="${img}"/></div>
    </div>`;
    anim = `
      const pct=t<1.6?100:Math.max(82,100-Math.floor((t-1.6)*7));
      intNum.textContent=pct+'%';
      intNum.style.color=pct<92?'#fbbf24':'#4ade80';
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';`;
  } else if (s.type === 'phone_wall' || s.type === 'apk_badge') {
    body = `<div class="stage" style="gap:70px">
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px">
        <div class="big-word" style="font-size:66px">${s.type === 'apk_badge' ? '3.17 MB<br/>APK' : 'PHONE<br/>LOCKED'}</div>
        <div class="chip" style="background:#22c55e;border-color:#86efac">${s.type === 'apk_badge' ? 'ACCESSIBILITY SHIELD' : 'ANDROID READY'}</div>
        <div id="blk" class="chip" style="background:#991b1b;border-color:#f87171">⛔ IG BLOCKED</div>
      </div>
      <div style="position:relative;display:flex;align-items:center;justify-content:center">
        <div id="pr" style="position:absolute;width:340px;height:340px;border-radius:999px;border:4px solid rgba(99,102,241,0.55)"></div>
        <div id="ph" style="width:276px;padding:10px;border-radius:36px;background:linear-gradient(145deg,#334155,#0f172a);border:2px solid rgba(148,163,184,0.45);box-shadow:0 36px 90px rgba(0,0,0,0.8)">
          <img src="${mImg}" style="width:100%;border-radius:26px;display:block"/>
        </div>
      </div>
    </div>`;
    anim = `
      const q=easeBack((t-0.08)/0.65);
      ph.style.transform='translateY('+((1-q)*60+Math.sin(t*2)*8)+'px) rotate('+(-3+Math.sin(t)*2)+'deg)';
      const p=1+(t%1.5)*0.22; pr.style.transform='scale('+p+')'; pr.style.opacity=String(Math.max(0,0.8-(t%1.5)*0.5));
      blk.style.opacity=t>0.9?1:0; blk.style.transform='scale('+(0.8+0.2*easeBack((t-0.9)/0.38))+')';`;
  } else if (s.type === 'confidence_visual') {
    body = `<div class="stage" style="flex-direction:column;gap:20px;padding:28px 56px">
      <div style="display:flex;align-items:center;gap:14px">
        <div class="big-word" style="font-size:48px">10 SEC LOG</div>
        ${[1, 2, 3, 4, 5].map((n) => `<div id="st${n}" class="chip" style="padding:8px 15px;border-color:#334155;color:#64748b">★ ${n}</div>`).join('')}
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `
      for(let n=1;n<=5;n++){
        const el=document.getElementById('st'+n), on=t>(0.3+n*0.4);
        el.style.borderColor=on?'#f59e0b':'#334155';
        el.style.color=on?'#fde68a':'#64748b';
        el.style.background=on?'rgba(245,158,11,0.22)':'rgba(15,23,42,0.85)';
        el.style.transform=on?'scale('+(1+Math.sin(t*4+n)*0.05)+')':'scale(0.95)';
      }
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';`;
  } else if (s.type === 'ambient_studio') {
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="big-word" style="font-size:66px">FOCUS AUDIO</div>
      <div style="display:flex;gap:16px;align-items:center;height:140px">
        ${Array.from({ length: 18 }, (_, i) => `<div id="eq${i}" style="width:18px;height:36px;border-radius:999px;background:linear-gradient(180deg,#818cf8,#22c55e)"></div>`).join('')}
      </div>
      <div style="display:flex;gap:18px">
        <div class="chip" style="border-color:#818cf8">BROWN NOISE</div>
        <div class="chip" style="border-color:#38bdf8">SOFT RAIN</div>
      </div>
    </div>`;
    anim = `
      for(let i=0;i<18;i++){
        const h=28+Math.abs(Math.sin(t*4.2+i*0.65))*96;
        document.getElementById('eq'+i).style.height=h.toFixed(1)+'px';
      }`;
  } else if (s.type === 'spotlight' || s.type === 'alert_pulse') {
    body = `<div class="stage" style="flex-direction:column;gap:20px;padding:28px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:48px">${s.type === 'alert_pulse' ? 'SMART ALERTS' : s.label}</div>
        <div class="chip" style="background:${s.type === 'alert_pulse' ? '#ef4444' : '#f59e0b'};border-color:#fde68a;color:#0f172a">${s.type === 'alert_pulse' ? '3 DAYS IDLE' : 'CHEMISTRY · 2.3/5'}</div>
      </div>
      <div id="fr" class="ui-frame" style="width:940px;position:relative">
        <img src="${img}"/>
        <div id="ringBox" style="position:absolute;${s.type === 'alert_pulse' ? 'top:58%;left:19%;width:79%;height:14%' : 'top:37%;right:2%;width:20%;height:20%'};border:5px solid #ef4444;border-radius:16px;box-shadow:0 0 0 12px rgba(239,68,68,0.28),0 0 40px rgba(239,68,68,0.6)"></div>
      </div>
    </div>`;
    anim = `
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';
      ringBox.style.transform='scale('+(1+Math.sin(t*6)*0.04)+')';
      ringBox.style.opacity=t>0.45?'1':'0';`;
  } else if (s.type === 'ai_nodes' || s.type === 'sm2_cards') {
    body = `<div class="stage" style="flex-direction:column;gap:24px;padding:30px 56px">
      <div style="display:flex;gap:16px">
        ${(s.type === 'sm2_cards' ? ['DAY 1', 'DAY 3', 'DAY 7', 'DAY 21'] : ['PLAN', 'TUTOR', 'EXAM', 'DIARY']).map((n, i) => `<div id="nd${i}" class="chip" style="border-color:#818cf8;background:rgba(79,70,229,0.3)">✦ ${n}</div>`).join('')}
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `
      for(let i=0;i<4;i++){
        const el=document.getElementById('nd'+i);
        if(!el) continue;
        const q=easeBack((t-(0.15+i*0.35))/0.4);
        el.style.opacity=t>(0.1+i*0.35)?1:0;
        el.style.transform='translateY('+((1-q)*-18)+'px) scale('+(0.82+0.18*q)+')';
      }
      fr.style.transform='perspective(1200px) rotateY('+(Math.sin(t*0.9)*3)+'deg) scale('+(0.95+easeOut(t/0.8)*0.05)+')';`;
  } else if (s.type === 'forecast_bars') {
    body = `<div class="stage" style="flex-direction:column;gap:28px">
      <div class="big-word" style="font-size:48px">PLAN YOUR FUTURE</div>
      <div style="display:flex;gap:76px;align-items:flex-end;height:255px;margin-top:10px">
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px">
          <div style="font-size:32px;font-weight:900;color:#f87171">1.9 / 5</div>
          <div id="fb1" style="width:150px;height:40px;border-radius:20px 20px 8px 8px;background:linear-gradient(180deg,#ef4444,#7f1d1d)"></div>
          <div class="chip" style="border-color:#ef4444;color:#fca5a5">SAME PACE</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px">
          <div style="font-size:32px;font-weight:900;color:#4ade80">4.2 / 5</div>
          <div id="fb2" style="width:150px;height:40px;border-radius:20px 20px 8px 8px;background:linear-gradient(180deg,#22c55e,#14532d)"></div>
          <div class="chip" style="border-color:#22c55e;color:#86efac">FIX TODAY</div>
        </div>
      </div>
    </div>`;
    anim = `
      fb1.style.height=(40+easeOut((t-0.2)/1.1)*55)+'px';
      fb2.style.height=(40+easeOut((t-0.45)/1.3)*145)+'px';`;
  } else if (s.type === 'career_chips') {
    body = `<div class="stage" style="flex-direction:column;gap:32px">
      <div class="big-word" style="font-size:58px">6 PATHWAYS</div>
      <div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center;max-width:960px">
        ${['AI / ML', 'ENGINEERING', 'MEDICINE', 'DESIGN', 'FINANCE', 'RESEARCH'].map((c, i) => `<div id="cc${i}" class="chip" style="font-size:20px;padding:14px 28px;border-color:#38bdf8">${c}</div>`).join('')}
      </div>
      <div class="chip" style="background:#4f46e5;border-color:#a5b4fc">GEMINI API + 12-MO ROADMAP</div>
    </div>`;
    anim = `
      for(let i=0;i<6;i++){
        const el=document.getElementById('cc'+i), q=easeBack((t-i*0.28)/0.35);
        el.style.opacity=t>(i*0.22)?1:0;
        el.style.transform='scale('+(0.75+0.25*q)+')';
      }`;
  } else if (s.type === 'kanban_fly') {
    body = `<div class="stage" style="position:relative">
      <img src="${img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.2;filter:blur(5px)"/>
      <div style="position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:34px">
        <div class="big-word" style="font-size:60px">TO DO · DONE</div>
        <div style="display:grid;grid-template-columns:repeat(3,260px);gap:24px;position:relative;height:190px">
          ${[['TO DO', '#64748b'], ['DOING', '#6366f1'], ['DONE ✓', '#22c55e']].map(([h, c]) => `<div style="border-radius:20px;border:2px solid ${c};background:rgba(15,23,42,0.88);padding:18px;text-align:center;font-weight:900;font-size:18px;color:${c}">${h}</div>`).join('')}
          <div id="tk" style="position:absolute;top:68px;left:22px;width:216px;padding:18px;border-radius:14px;background:#4f46e5;font-size:18px;font-weight:900;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,0.6)">CHEMISTRY PYQs</div>
        </div>
      </div>
    </div>`;
    anim = `
      const s1=easeOut((t-0.5)/1.0), s2=easeOut((t-2.1)/1.0);
      tk.style.transform='translateX('+(s1*284+s2*284)+'px) scale('+(1+Math.sin(t*4)*0.02)+')';
      tk.style.background=s2>0.6?'#16a34a':s1>0.5?'#6366f1':'#4f46e5';`;
  } else if (s.type === 'diary_calm') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:50px">STUDY DIARY</div>
        <div class="chip" style="border-color:#22c55e;color:#86efac">2-LINE RESET</div>
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';`;
  } else if (s.type === 'heat_rise') {
    body = `<div class="stage" style="gap:46px;padding:40px 64px">
      <div style="display:flex;flex-direction:column;align-items:center;gap:24px">
        <div class="big-word" style="font-size:50px">84 DAYS</div>
        <div style="display:grid;grid-template-columns:repeat(12,24px);gap:6px">
          ${Array.from({ length: 84 }, (_, i) => `<div id="sq${i}" style="width:24px;height:24px;border-radius:5px;background:#1e293b"></div>`).join('')}
        </div>
      </div>
      <div id="fr" class="ui-frame" style="width:650px"><img src="${img}"/></div>
    </div>`;
    anim = `
      const cols=['#312e81','#4f46e5','#6366f1','#22c55e'];
      for(let i=0;i<84;i++){const on=t>(0.15+i*0.036);document.getElementById('sq'+i).style.background=on?cols[(i*3)%cols.length]:'#1e293b';}
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';`;
  } else if (s.type === 'leagues_climb') {
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="big-word" style="font-size:64px">BRZ → MST</div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
        ${['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'MASTER'].map((l, i) => `<div id="lgb${i}" class="chip" style="font-size:18px;padding:14px 24px;border-color:#334155;color:#64748b">${l}</div>`).join('')}
      </div>
    </div>`;
    anim = `
      const bCols=['#cd7f32','#cbd5e1','#facc15','#38bdf8','#818cf8','#22c55e'];
      for(let i=0;i<6;i++){
        const on=t>(0.2+i*0.48), el=document.getElementById('lgb'+i);
        el.style.borderColor=on?bCols[i]:'#334155';
        el.style.color=on?'#f8fafc':'#64748b';
        el.style.transform=on?'scale('+(1+Math.sin(t*4+i)*0.05)+')':'scale(0.92)';
      }`;
  } else if (s.type === 'outro') {
    body = `<div class="stage" style="flex-direction:column;gap:26px;text-align:center">
      <div id="lg" style="font-size:76px">⚡</div>
      <div id="hd" class="big-word" style="font-size:68px">STUDYSPRINT</div>
      <div id="url" class="chip" style="background:#22c55e;border-color:#86efac;font-size:24px;padding:15px 34px">studysprint-os.vercel.app</div>
      <div id="cr" style="display:flex;gap:28px;align-items:center;padding:18px 30px;border-radius:18px;background:rgba(15,23,42,0.92);border:2px solid rgba(129,140,248,0.45);margin-top:8px">
        <div style="text-align:left"><div style="font-size:11px;font-weight:800;color:#a5b4fc;letter-spacing:0.12em">CREATOR</div><div style="font-size:22px;font-weight:900">Vishnu Pratap Singh</div></div>
        <div style="width:1px;height:40px;background:rgba(148,163,184,0.3)"></div>
        <div style="text-align:left;font-size:14px;line-height:1.7">
          <div><strong>GitHub:</strong> github.com/TechVish2011</div>
          <div><strong style="color:#93c5fd">LinkedIn:</strong> linkedin.com/in/vishverse7</div>
        </div>
      </div>
    </div>`;
    anim = `
      lg.style.transform='scale('+(0.75+0.25*easeBack(t/0.45)+Math.sin(t*3)*0.04)+')';
      hd.style.opacity=easeOut((t-0.1)/0.45);
      url.style.transform='scale('+(0.88+0.12*easeBack((t-0.45)/0.4))+')';
      cr.style.opacity=easeOut((t-0.7)/0.5); cr.style.transform='translateY('+((1-easeOut((t-0.7)/0.5))*20)+'px)';`;
  }

  return `${head}${body}<script>
    function easeOut(x){return 1-Math.pow(1-Math.max(0,Math.min(1,x)),3)}
    function easeBack(x){const t=Math.max(0,Math.min(1,x));const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}
    const fx=document.getElementById('fx'),ctx=fx.getContext('2d');
    const pts=Array.from({length:38},(_,i)=>({x:(i*97)%1280,y:(i*61)%720,r:1.5+(i%3),v:0.35+(i%4)*0.15}));
    const g=document.getElementById('g'),o1=document.getElementById('o1'),o2=document.getElementById('o2'),rail=document.getElementById('rail'),
      clk=document.getElementById('clk'),bReels=document.getElementById('bReels'),pBar=document.getElementById('pBar'),
      fr=document.getElementById('fr'),lbl=document.getElementById('lbl'),tg=document.getElementById('tg'),hd=document.getElementById('hd'),
      rg1=document.getElementById('rg1'),rg2=document.getElementById('rg2'),tm=document.getElementById('tm'),intNum=document.getElementById('intNum'),
      ph=document.getElementById('ph'),pr=document.getElementById('pr'),blk=document.getElementById('blk'),ringBox=document.getElementById('ringBox'),
      tk=document.getElementById('tk'),lg=document.getElementById('lg'),url=document.getElementById('url'),cr=document.getElementById('cr'),
      fb1=document.getElementById('fb1'),fb2=document.getElementById('fb2');
    window.__seek=function(t,gp){
      g.style.transform='translate('+((t*16)%52)+'px,'+((t*10)%52)+'px)';
      o1.style.transform='translate('+(Math.sin(t*0.6)*95)+'px,'+(Math.cos(t*0.4)*60)+'px)';
      o2.style.transform='translate('+(Math.cos(t*0.5)*-90)+'px,'+(Math.sin(t*0.5)*-55)+'px)';
      ctx.clearRect(0,0,1280,720);
      pts.forEach(p=>{const x=(p.x+t*36*p.v)%1280,y=(p.y-t*24*p.v+7200)%720;ctx.fillStyle='rgba(129,140,248,0.34)';ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();});
      rail.style.width=(gp*100).toFixed(2)+'%';
      ${anim}
    };
    window.__seek(0, ${index / SCENES.length});
  </script></body></html>`;
}

async function main() {
  const fps = 12;
  const totalChars = SCENES.reduce((a, s) => a + s.narration.length, 0);
  console.log(`SCENES: ${SCENES.length} | TOTAL CHARS: ${totalChars} | EST FLASH CREDITS: ${Math.ceil(totalChars * 0.5)}`);

  const meta = [];
  let voiceUsed = '';
  for (let i = 0; i < SCENES.length; i += 1) {
    const mp3 = path.join(WORK_DIR, `${SCENES[i].id}.mp3`);
    if (REUSE_CACHE && fs.existsSync(mp3) && fs.statSync(mp3).size > 1000) {
      voiceUsed = ELEVENLABS_API_KEY ? `elevenlabs:${ELEVENLABS_VOICE_ID}:${ELEVENLABS_MODEL} (cached)` : 'edge-tts:en-US-BrianMultilingualNeural (cached)';
    } else {
      voiceUsed = await synthesizeVoice(SCENES[i].narration, mp3);
    }
    const dur = probeDurationSec(mp3);
    meta.push({ mp3, audioDur: dur });
    console.log(`VO ${i + 1}/${SCENES.length} ${SCENES[i].id}: ${dur.toFixed(2)}s (${voiceUsed})`);
  }

  const rawTotal = meta.reduce((a, b) => a + b.audioDur, 0);
  // Keep total strictly inside 160–180s (2m 40s – 3m 00s)! ZERO atempo!
  let padPerBeat = 0.28;
  if (rawTotal + SCENES.length * padPerBeat < 163) {
    padPerBeat = Math.min(1.2, (168 - rawTotal) / SCENES.length);
  } else if (rawTotal + SCENES.length * padPerBeat > 177) {
    padPerBeat = Math.max(0.08, (176 - rawTotal) / SCENES.length);
  }
  for (const m of meta) {
    m.frames = Math.ceil((m.audioDur + padPerBeat) * fps);
    m.sec = m.frames / fps;
  }
  const totalSec = meta.reduce((a, b) => a + b.sec, 0);
  console.log(`RAW AUDIO: ${rawTotal.toFixed(2)}s | PAD/BEAT: ${padPerBeat.toFixed(2)}s | TOTAL: ${totalSec.toFixed(2)}s (${(totalSec / 60).toFixed(2)} min)`);

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const segs = [];
  let before = 0;

  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i];
    const m = meta[i];
    const dir = path.join(WORK_DIR, `f_${s.id}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(WORK_DIR, `h_${s.id}.html`);
    fs.writeFileSync(hf, buildHtml(s, i), 'utf8');
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < m.frames; f += 1) {
      const t = f / fps;
      await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: t, gV: (before + t) / totalSec });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 85 });
    }

    const seg = path.join(WORK_DIR, `s_${s.id}.mp4`);
    execFileSync(FFMPEG, [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', m.mp3,
      '-vf', `fade=t=in:st=0:d=0.14,fade=t=out:st=${(m.sec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
      '-af', `apad=whole_dur=${m.sec.toFixed(4)}`, '-t', m.sec.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ], { stdio: 'pipe' });
    segs.push(seg);
    before += m.sec;
    console.log(`Rendered ${i + 1}/${SCENES.length} ${s.id} (${m.sec.toFixed(2)}s)`);
  }
  await browser.close();

  const ct = path.join(WORK_DIR, 'concat.txt');
  fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(WORK_DIR, 'merged.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  const full = probeDurationSec(merged);
  execFileSync(FFMPEG, [
    '-y', '-i', merged,
    '-f', 'lavfi', '-i', `aevalsrc=0.05*sin(2*PI*110*t)+0.04*sin(2*PI*164.81*t)+0.03*sin(2*PI*220*t)+0.025*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${full.toFixed(3)}`,
    '-filter_complex', `[1:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, full - 2).toFixed(3)}:d=2.0,volume=0.40[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(WORK_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcs = [];
  for (let k = 0; k < 12; k += 1) {
    const outJ = path.join(qcDir, `q_${String(k + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(full - 1, (k / 12) * full + 3.0).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    qcs.push(outJ);
  }
  const qcSheet = path.join(WORK_DIR, 'visual_v4_qc.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x3', '-geometry', '384x216+6+6', qcSheet], { stdio: 'pipe' });

  console.log('QC_SHEET:', qcSheet);
  console.log('VOICE_USED:', voiceUsed);
  console.log('VISUAL_V4_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
