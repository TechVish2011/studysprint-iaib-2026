import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const WORK_DIR = path.resolve('scratch-visual-showcase-v3');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

// ElevenLabs support (never commit API keys to git!)
// Pass ELEVENLABS_API_KEY (starts with sk_) and ELEVENLABS_VOICE_ID (Keshav: kgtHcFiFHhJ3FFuaGsN7) via env vars.
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || '';
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'kgtHcFiFHhJ3FFuaGsN7';

// Keep cached MP3s / rendered segments if REUSE_CACHE=1 (default: true when present)
const REUSE_CACHE = process.env.REUSE_CACHE !== '0';
if (!REUSE_CACHE) {
  fs.rmSync(WORK_DIR, { recursive: true, force: true });
}
fs.mkdirSync(WORK_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

// Cache base64 screenshots in memory so 42 beats build instantaneously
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
  if (ELEVENLABS_API_KEY && ELEVENLABS_API_KEY.startsWith('sk_') && ELEVENLABS_VOICE_ID) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(ELEVENLABS_VOICE_ID)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.48, similarity_boost: 0.78, style: 0.14, use_speaker_boost: true },
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`ElevenLabs HTTP ${res.status}: ${errBody}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outMp3, buf);
    return `elevenlabs:${ELEVENLABS_VOICE_ID}`;
  }

  // Fallback: natural, warm, conversational male voice at PURE 1.0x speed (never use atempo!)
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-US-BrianMultilingualNeural', '--rate=+0%', '--text', text, '--write-media', outMp3],
    { stdio: 'pipe' }
  );
  return 'edge-tts:en-US-BrianMultilingualNeural';
}

// 42 exact ~5-second visual-first beats -> target 205–218s (strictly within 200–225s)
// Rule: MAX 2–4 words per frame. Let real StudySprint UI + motion carry every beat.
const SCENES = [
  {
    id: '01_time_loss',
    type: 'time_loss',
    narration: 'It is eleven forty-seven at night. One quick five-minute lecture.',
  },
  {
    id: '02_reels_drain',
    type: 'reels_drain',
    narration: 'Blink twice. Forty-seven minutes vanish to reels, shorts, and chats.',
  },
  {
    id: '03_physics_zero',
    type: 'physics_zero',
    narration: 'Meanwhile, Physics is still staring at you from page two.',
  },
  {
    id: '04_three_fails',
    type: 'three_fails',
    narration: 'Here is the honest truth. You are not lazy. Your tools are blind.',
  },
  {
    id: '05_ss_timer',
    type: 'stay_swap',
    stayTitle: 'PLAIN TIMER',
    staySub: 'Watches you scroll',
    swapTitle: 'FOCUS PROOF',
    swapSub: 'Catches every slip',
    shot: '04_focus_shield.png',
    narration: 'Stay with a plain timer that watches you scroll? Or swap to real proof?',
  },
  {
    id: '06_ss_hours',
    type: 'stay_swap',
    stayTitle: '6 HRS SITTING',
    staySub: 'Chair cardio',
    swapTitle: 'REAL MASTERY',
    swapSub: 'Measured focus',
    shot: '03_overview.png',
    narration: 'Six hours sitting without proof is just cardio for your chair.',
  },
  {
    id: '07_hero_reveal',
    type: 'hero_shot',
    shot: '01_intro_split.png',
    label: 'STUDYSPRINT',
    tag: 'ONE OS',
    accent: '#6366f1',
    narration: 'Meet StudySprint. One calm, distraction-free Student Learning OS built for real momentum.',
  },
  {
    id: '08_ss_scattered',
    type: 'stay_swap',
    stayTitle: '5 SCATTERED APPS',
    staySub: 'Lost tabs',
    swapTitle: 'ONE WORKSPACE',
    swapSub: 'Everything synced',
    shot: '03_overview.png',
    narration: 'Stop juggling five noisy apps. Swap them for one workspace that actually connects.',
  },
  {
    id: '09_google_login',
    type: 'google_spot',
    shot: '02_landing_login.png',
    narration: 'Sign in with Google in one tap. Your study history stays completely private.',
  },
  {
    id: '11_shield_block',
    type: 'shield_visual',
    shot: '04_focus_shield.png',
    narration: 'Flip on Focus Shield. Lock out Instagram, YouTube, and games mid-sprint.',
  },
  {
    id: '12_ss_reels',
    type: 'stay_swap',
    stayTitle: 'ENDLESS REELS',
    staySub: 'Broken streaks',
    swapTitle: 'EXAM LOCKDOWN',
    swapSub: '45-min preset',
    shot: '04_focus_shield.png',
    narration: 'Choose Exam Lockdown or Social Detox instead of losing another night to feeds.',
  },
  {
    id: '13_integrity_gauge',
    type: 'integrity_gauge',
    shot: '04_focus_shield.png',
    narration: 'Switch tabs once, and your live Integrity Score catches it in real time.',
  },
  {
    id: '14_phone_wall',
    type: 'phone_wall',
    mobileShot: '10_mobile_overview.png',
    narration: 'Because your phone is the real boss battle, StudySprint runs great on Android.',
  },
  {
    id: '15_apk_badge',
    type: 'apk_badge',
    mobileShot: '10_mobile_overview.png',
    narration: 'Download the real three-megabyte APK powered by Android Accessibility Service.',
  },
  {
    id: '16_ss_willpower',
    type: 'stay_swap',
    stayTitle: 'WILLPOWER ALONE',
    staySub: 'Beats you at midnight',
    swapTitle: 'ANDROID SHIELD',
    swapSub: 'Pulls you back',
    shot: '10_mobile_overview.png',
    narration: 'You cannot out-willpower billion-dollar algorithms. Swap willpower for a real shield.',
  },
  {
    id: '17_study_logger',
    type: 'confidence_visual',
    shot: '05_study_sessions.png',
    narration: 'Logging takes ten seconds. Subject, topic, minutes, and honest one-to-five confidence.',
  },
  {
    id: '18_ambient_studio',
    type: 'ambient_studio',
    shot: '05_study_sessions.png',
    narration: 'Add calm brown noise or soft rain right inside the Focus Studio.',
  },
  {
    id: '19_ss_guessing',
    type: 'stay_swap',
    stayTitle: 'JUST HOURS',
    staySub: 'Fake confidence',
    swapTitle: 'RATED 1 TO 5',
    staySub2: '',
    swapSub: 'Honest truth',
    shot: '05_study_sessions.png',
    narration: 'Stop counting blind hours. Rate your real confidence so weak topics cannot hide.',
  },
  {
    id: '20_rolling_seven',
    type: 'hero_shot',
    shot: '03_overview.png',
    label: 'LAST 7 DAYS',
    tag: 'ROLLING',
    accent: '#22c55e',
    narration: 'No Monday-reset excuses. StudySprint tracks your true rolling last seven days.',
  },
  {
    id: '21_spotlight_weak',
    type: 'spotlight',
    shot: '03_overview.png',
    label: 'WEAK SPOT',
    narration: 'A bright warning spotlight lands directly on your weakest subject automatically.',
  },
  {
    id: '22_alert_pulse',
    type: 'alert_pulse',
    shot: '03_overview.png',
    narration: 'Dynamic smart alerts warn you before neglected chapters silently pile up.',
  },
  {
    id: '23_ss_blind',
    type: 'stay_swap',
    stayTitle: 'EXAM SURPRISE',
    staySub: 'Panic week',
    swapTitle: 'EARLY RADAR',
    swapSub: 'Fix it today',
    shot: '08_analytics.png',
    narration: 'Stay blind until exam week? Or catch every gap three weeks early?',
  },
  {
    id: '24_ai_nodes',
    type: 'ai_nodes',
    shot: '07_ai_bots.png',
    narration: 'Four specialized AI bots sit inside your workspace. Planner, Tutor, Exam, and Diary.',
  },
  {
    id: '26_sm2_cards',
    type: 'sm2_cards',
    shot: '07_ai_bots.png',
    narration: 'Pair them with SM-2 flashcards timed right before memory starts to fade.',
  },
  {
    id: '27_ss_reread',
    type: 'stay_swap',
    stayTitle: 'REREADING',
    staySub: 'Forgets fast',
    swapTitle: 'SM-2 RECALL',
    swapSub: 'Sticks longer',
    shot: '07_ai_bots.png',
    narration: 'Highlighting notes feels productive. Active spaced recall actually wins the exam.',
  },
  {
    id: '28_future_forecast',
    type: 'forecast_bars',
    narration: 'Inside Plan Your Future, compare staying on your current pace versus adjusting today.',
  },
  {
    id: '29_career_chips',
    type: 'career_chips',
    narration: 'Connect your own Gemini key for deeper reasoning and twelve-month career roadmaps.',
  },
  {
    id: '30_kanban_fly',
    type: 'kanban_fly',
    shot: '06_diary_kanban.png',
    narration: 'Slide tasks cleanly from To Do to Doing to Done on your Kanban board.',
  },
  {
    id: '31_diary_calm',
    type: 'diary_calm',
    shot: '06_diary_kanban.png',
    narration: 'Drop a quick two-line reflection in your diary so tomorrow starts lighter.',
  },
  {
    id: '32_ss_chaos',
    type: 'stay_swap',
    stayTitle: 'STICKY NOTES',
    staySub: 'Mental clutter',
    swapTitle: 'CALM SYSTEM',
    swapSub: 'Clear tomorrow',
    shot: '06_diary_kanban.png',
    narration: 'Swap messy sticky notes and bedtime anxiety for one calm, visual checklist.',
  },
  {
    id: '33_heat_rise',
    type: 'heat_rise',
    shot: '08_analytics.png',
    narration: 'Watch eighty-four days of consistency light up across your personal focus heatmap.',
  },
  {
    id: '34_leagues_climb',
    type: 'leagues_climb',
    shot: '09_leaderboards.png',
    narration: 'Climb from Bronze to Master with fair daily-capped XP that rewards consistency.',
  },
  {
    id: '36_ss_alone',
    type: 'stay_swap',
    stayTitle: 'CRAM ALONE',
    staySub: 'Low energy',
    swapTitle: 'SPRINT ARENA',
    swapSub: 'Real momentum',
    shot: '09_leaderboards.png',
    narration: 'Studying alone gets quiet fast. Compete fairly and watch consistency turn fun.',
  },
  {
    id: '37_tour_guide',
    type: 'tour_guide',
    shot: '03_overview.png',
    narration: 'Confused by any button? Tap Explain Mode for an instant guided walkthrough.',
  },
  {
    id: '38_dark_offline',
    type: 'dark_offline',
    shot: '11_overview_dark.png',
    narration: 'Crisp dark mode for late nights, plus full offline persistence in your browser.',
  },
  {
    id: '39_ss_final',
    type: 'stay_swap_final',
    narration: 'You can stay stuck promising Monday. Or swap one habit tonight and start.',
  },
  {
    id: '40_sprint_cta',
    type: 'sprint_cta',
    narration: 'You do not need to fix your whole life today. Run one twenty-five minute sprint.',
  },
  {
    id: '41_url_reveal',
    type: 'url_reveal',
    shot: '01_intro_split.png',
    narration: 'Open studysprint-os.vercel.app right now, sign in, and build undeniable proof.',
  },
  {
    id: '42_outro_clean',
    type: 'outro',
    narration: 'StudySprint. Created by Vishnu Pratap Singh. Follow on GitHub and LinkedIn.',
  },
];

function buildHtml(s, index) {
  const img = s.shot ? shotUrl(s.shot) : '';
  const mImg = s.mobileShot ? shotUrl(s.mobileShot) : '';

  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-52px;background-image:linear-gradient(rgba(99,102,241,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.08) 1px,transparent 1px);background-size:52px 52px;z-index:0}
    .orb{position:absolute;border-radius:999px;filter:blur(85px);opacity:0.42;z-index:0}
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
    .ss-card{width:460px;height:360px;border-radius:28px;padding:38px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;text-align:center;box-shadow:0 28px 70px rgba(0,0,0,0.65);position:relative;overflow:hidden}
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
      <div class="chip" style="border-color:#6366f1;color:#c7d2fe">ONE 5-MIN LECTURE</div>
    </div>`;
    anim = `
      const sV=Math.min(5,1+Math.floor(easeOut(t/3.0)*4));
      clk.textContent='00:0'+sV;
      clk.style.transform='scale('+(0.94+0.06*easeBack(t/0.45)+Math.sin(t*3.2)*0.018)+')';`;
  } else if (s.type === 'reels_drain') {
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="big-word" style="font-size:74px;color:#fb7185">47 MIN GONE</div>
      <div style="width:780px;height:36px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;border:2px solid rgba(244,63,94,0.35)">
        <div id="bReels" style="height:100%;width:10%;background:linear-gradient(90deg,#f43f5e,#ef4444);border-radius:999px"></div>
      </div>
      <div style="display:flex;gap:24px">
        <div id="ic0" class="chip" style="background:#e11d48;border-color:#fda4af;font-size:18px;padding:12px 26px">IG REELS</div>
        <div id="ic1" class="chip" style="background:#dc2626;border-color:#fca5a5;font-size:18px;padding:12px 26px">YT SHORTS</div>
        <div id="ic2" class="chip" style="background:#16a34a;border-color:#86efac;font-size:18px;padding:12px 26px">CHATS</div>
      </div>
    </div>`;
    anim = `
      bReels.style.width=(10+easeOut(t/3.2)*86).toFixed(1)+'%';
      ['ic0','ic1','ic2'].forEach((id,i)=>{
        const el=document.getElementById(id), q=easeBack((t-(0.25+i*0.55))/0.45);
        el.style.opacity=t>(0.2+i*0.55)?1:0;
        el.style.transform='translateY('+(Math.sin(t*3+i)*8)+'px) scale('+(0.7+0.3*q)+')';
      });`;
  } else if (s.type === 'physics_zero') {
    body = `<div class="stage" style="flex-direction:column;gap:30px">
      <div class="chip" style="border-color:#64748b;color:#cbd5e1">12:34 AM</div>
      <div id="hd" class="big-word" style="font-size:96px;color:#e2e8f0">PAGE 2</div>
      <div style="width:700px;height:28px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;border:2px solid rgba(129,140,248,0.35)">
        <div id="pBar" style="height:100%;width:4%;background:#6366f1;border-radius:999px"></div>
      </div>
      <div class="chip" style="border-color:#ef4444;color:#fca5a5">PHYSICS · UNTOUCHED</div>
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
        const xq=easeBack((t-(1.1+i*0.55))/0.35);
        x.style.opacity=t>(1.1+i*0.55)?0.92:0;
        x.style.transform='scale('+(1.7-0.7*xq)+') rotate(-12deg)';
      }`;
  } else if (s.type === 'stay_swap') {
    body = `<div class="stage" style="position:relative">
      ${img ? `<img src="${img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.18;filter:blur(6px)"/>` : ''}
      <div style="position:relative;z-index:3;display:flex;align-items:center;gap:34px">
        <div id="stayCard" class="ss-card" style="background:linear-gradient(155deg,rgba(127,29,29,0.92),rgba(15,23,42,0.94));border:3px solid #ef4444">
          <div class="chip" style="background:#dc2626;border-color:#fca5a5;font-size:13px">STAY</div>
          <div style="font-size:42px;font-weight:900;line-height:1.06;color:#fecaca">${s.stayTitle}</div>
          <div style="font-size:20px;font-weight:700;color:#fca5a5">${s.staySub}</div>
        </div>
        <div id="vsArrow" style="font-size:48px;font-weight:900;color:#a5b4fc">→</div>
        <div id="swapCard" class="ss-card" style="background:linear-gradient(155deg,rgba(20,83,45,0.94),rgba(15,23,42,0.94));border:3px solid #22c55e">
          <div class="chip" style="background:#16a34a;border-color:#86efac;font-size:13px">SWAP</div>
          <div style="font-size:42px;font-weight:900;line-height:1.06;color:#dcfce7">${s.swapTitle}</div>
          <div style="font-size:20px;font-weight:700;color:#86efac">${s.swapSub}</div>
        </div>
      </div>
    </div>`;
    anim = `
      const q1=easeBack(t/0.45), q2=easeBack((t-0.7)/0.55);
      stayCard.style.transform='translateX('+((1-q1)*-60)+'px) scale('+(0.92+0.08*q1-(t>1.4?0.05:0))+')';
      stayCard.style.opacity=t>1.5?'0.62':'1';
      vsArrow.style.opacity=easeOut((t-0.45)/0.3);
      vsArrow.style.transform='scale('+(0.8+0.2*easeBack((t-0.45)/0.4))+')';
      swapCard.style.opacity=easeOut((t-0.65)/0.3);
      swapCard.style.transform='translateX('+((1-q2)*70)+'px) scale('+(0.86+0.14*q2+Math.sin(t*3)*0.015)+')';`;
  } else if (s.type === 'stay_swap_final') {
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="big-word" style="font-size:74px">YOUR CHOICE</div>
      <div style="display:flex;gap:34px;align-items:center">
        <div id="stayCard" class="chip" style="background:#7f1d1d;border-color:#ef4444;font-size:24px;padding:18px 34px">STAY · MONDAY</div>
        <div style="font-size:40px;font-weight:900;color:#818cf8">VS</div>
        <div id="swapCard" class="chip" style="background:#14532d;border-color:#22c55e;font-size:24px;padding:18px 34px">SWAP · TONIGHT</div>
      </div>
    </div>`;
    anim = `
      stayCard.style.opacity=t>1.2?'0.55':'1';
      swapCard.style.transform='scale('+(0.92+0.12*easeBack((t-0.6)/0.5)+Math.sin(t*3.5)*0.025)+')';`;
  } else if (s.type === 'hero_shot' || s.type === 'url_reveal') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div id="lbl" class="big-word" style="font-size:52px">${s.type === 'url_reveal' ? 'START NOW' : s.label}</div>
        <div id="tg" class="chip" style="background:${s.type === 'url_reveal' ? '#16a34a' : s.accent};border-color:#a5b4fc;font-size:${s.type === 'url_reveal' ? '20px' : '15px'}">${s.type === 'url_reveal' ? 'studysprint-os.vercel.app' : s.tag}</div>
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
  } else if (s.type === 'track_pick') {
    body = `<div class="stage" style="flex-direction:column;gap:28px">
      <div class="big-word" style="font-size:64px">YOUR TRACK</div>
      <div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center;max-width:920px">
        ${['BOARDS', 'JEE', 'NEET', 'FOUNDATION', 'CUSTOM'].map((tr, i) => `<div id="tr${i}" class="chip" style="font-size:22px;padding:16px 32px;border-color:#818cf8">${tr}</div>`).join('')}
      </div>
    </div>`;
    anim = `
      for(let i=0;i<5;i++){
        const el=document.getElementById('tr'+i), q=easeBack((t-i*0.3)/0.4);
        const hi=i===1 && t>1.8;
        el.style.opacity=t>(i*0.25)?1:0;
        el.style.transform='scale('+(0.8+0.2*q+(hi?0.1:0))+')';
        el.style.background=hi?'#4f46e5':'rgba(15,23,42,0.9)';
        el.style.borderColor=hi?'#22c55e':'#818cf8';
      }`;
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
      const pct=t<1.4?100:Math.max(85,100-Math.floor((t-1.4)*8));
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
        const el=document.getElementById('st'+n), on=t>(0.3+n*0.35);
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
        <div class="chip" style="background:${s.type === 'alert_pulse' ? '#ef4444' : '#f59e0b'};border-color:#fde68a;color:#0f172a">${s.type === 'alert_pulse' ? '3 DAYS IDLE' : 'WEAKEST · 2.3/5'}</div>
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
  } else if (s.type === 'ai_nodes' || s.type === 'plan_3day' || s.type === 'sm2_cards') {
    body = `<div class="stage" style="flex-direction:column;gap:24px;padding:30px 56px">
      <div style="display:flex;gap:16px">
        ${(s.type === 'sm2_cards' ? ['DAY 1', 'DAY 3', 'DAY 7', 'DAY 21'] : s.type === 'plan_3day' ? ['DAY 1 · FIX', 'DAY 2 · DRILL', 'DAY 3 · TEST'] : ['PLAN', 'TUTOR', 'EXAM', 'DIARY']).map((n, i) => `<div id="nd${i}" class="chip" style="border-color:#818cf8;background:rgba(79,70,229,0.3)">✦ ${n}</div>`).join('')}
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
          <div class="chip" style="border-color:#22c55e;color:#86efac">ADJUST NOW</div>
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
        const el=document.getElementById('cc'+i), q=easeBack((t-i*0.25)/0.35);
        el.style.opacity=t>(i*0.2)?1:0;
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
      const s1=easeOut((t-0.4)/0.9), s2=easeOut((t-1.8)/0.9);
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
      for(let i=0;i<84;i++){const on=t>(0.12+i*0.032);document.getElementById('sq'+i).style.background=on?cols[(i*3)%cols.length]:'#1e293b';}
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
        const on=t>(0.2+i*0.42), el=document.getElementById('lgb'+i);
        el.style.borderColor=on?bCols[i]:'#334155';
        el.style.color=on?'#f8fafc':'#64748b';
        el.style.transform=on?'scale('+(1+Math.sin(t*4+i)*0.05)+')':'scale(0.92)';
      }`;
  } else if (s.type === 'tour_guide') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:50px">TAP EXPLAIN</div>
        <div class="chip" style="background:#4f46e5;border-color:#a5b4fc">GUIDED TOUR</div>
      </div>
      <div id="fr" class="ui-frame" style="width:930px;position:relative">
        <img src="${img}"/>
        <div id="ringBox" style="position:absolute;bottom:9%;left:1.5%;width:15%;height:8%;border:5px solid #818cf8;border-radius:12px;box-shadow:0 0 0 12px rgba(99,102,241,0.3)"></div>
      </div>
    </div>`;
    anim = `
      fr.style.transform='scale('+(0.95+easeOut(t/0.7)*0.05)+')';
      ringBox.style.transform='scale('+(1+Math.sin(t*6)*0.06)+')';`;
  } else if (s.type === 'dark_offline') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:50px">DARK · OFFLINE</div>
        <div class="chip" style="background:#16a34a;border-color:#86efac">PWA READY</div>
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `fr.style.transform='perspective(1200px) rotateX('+((1-easeBack(t/0.6))*8)+'deg) scale('+(0.95+easeOut(t/0.7)*0.05)+')';`;
  } else if (s.type === 'sprint_cta') {
    body = `<div class="stage" style="flex-direction:column;gap:28px">
      <div class="chip" style="border-color:#22c55e;color:#86efac">START SMALL</div>
      <div id="tm" class="big-word" style="font-size:150px;color:#4ade80;font-variant-numeric:tabular-nums">25:00</div>
      <div class="chip" style="background:#4f46e5;border-color:#a5b4fc;font-size:20px;padding:14px 32px">ONE HONEST SPRINT</div>
    </div>`;
    anim = `
      const rem=Math.max(0,1500-Math.floor(t*3));
      tm.textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');
      tm.style.transform='scale('+(0.92+0.08*easeBack(t/0.45)+Math.sin(t*3)*0.02)+')';`;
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
      fr=document.getElementById('fr'),lbl=document.getElementById('lbl'),tg=document.getElementById('tg'),
      rg1=document.getElementById('rg1'),rg2=document.getElementById('rg2'),tm=document.getElementById('tm'),intNum=document.getElementById('intNum'),
      ph=document.getElementById('ph'),pr=document.getElementById('pr'),blk=document.getElementById('blk'),ringBox=document.getElementById('ringBox'),
      tk=document.getElementById('tk'),lg=document.getElementById('lg'),hd=document.getElementById('hd'),url=document.getElementById('url'),cr=document.getElementById('cr'),
      fb1=document.getElementById('fb1'),fb2=document.getElementById('fb2'),
      stayCard=document.getElementById('stayCard'),swapCard=document.getElementById('swapCard'),vsArrow=document.getElementById('vsArrow');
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
  const fps = 12; // Crisp animated motion graphics -> encoded 30fps H.264 CFR (fast local render)
  const meta = [];
  let voiceUsed = '';

  console.log(`Preparing ${SCENES.length} beats at pure 1.0x speed (reuseCache=${REUSE_CACHE})...`);
  for (let i = 0; i < SCENES.length; i += 1) {
    const mp3 = path.join(WORK_DIR, `${SCENES[i].id}.mp3`);
    if (REUSE_CACHE && fs.existsSync(mp3) && fs.statSync(mp3).size > 1000) {
      voiceUsed = ELEVENLABS_API_KEY && ELEVENLABS_API_KEY.startsWith('sk_')
        ? `elevenlabs:${ELEVENLABS_VOICE_ID} (cached)`
        : 'edge-tts:en-US-BrianMultilingualNeural (cached)';
    } else {
      voiceUsed = await synthesizeVoice(SCENES[i].narration, mp3);
    }
    const dur = probeDurationSec(mp3);
    meta.push({ mp3, audioDur: dur });
    process.stdout.write(`.`);
  }
  console.log(`\nVoice engine: ${voiceUsed}`);

  // Compute snappy breathing pad (ZERO atempo!) to stay strictly within 200–225s (target ~212s)
  const rawTotal = meta.reduce((a, b) => a + b.audioDur, 0);
  const padPerBeat = 0.14;
  for (const m of meta) {
    const exactBeatSec = m.audioDur + padPerBeat;
    m.frames = Math.ceil(exactBeatSec * fps);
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
    const seg = path.join(WORK_DIR, `s_${s.id}.mp4`);
    if (REUSE_CACHE && fs.existsSync(seg) && fs.statSync(seg).size > 10000) {
      const segDur = probeDurationSec(seg);
      if (Math.abs(segDur - m.sec) < 0.08) {
        segs.push(seg);
        before += segDur;
        console.log(`Cached ${i + 1}/${SCENES.length} ${s.id} (${segDur.toFixed(2)}s)`);
        continue;
      }
    }
    const dir = path.join(WORK_DIR, `f_${s.id}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(WORK_DIR, `h_${s.id}.html`);
    fs.writeFileSync(hf, buildHtml(s, i), 'utf8');
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < m.frames; f += 1) {
      const t = f / fps;
      await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: t, gV: (before + t) / totalSec });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 84 });
    }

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
    '-filter_complex', `[1:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, full - 2).toFixed(3)}:d=2.0,volume=0.42[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  // Build 4x4 (16-frame) visual QC sheet
  const qcDir = path.join(WORK_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcs = [];
  for (let k = 0; k < 16; k += 1) {
    const outJ = path.join(qcDir, `q_${String(k + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(full - 1, (k / 16) * full + 2.5).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    qcs.push(outJ);
  }
  const qcSheet = path.join(WORK_DIR, 'visual_v3_qc.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x4', '-geometry', '384x216+6+6', qcSheet], { stdio: 'pipe' });

  console.log('QC_SHEET:', qcSheet);
  console.log('VOICE_USED:', voiceUsed);
  console.log('VISUAL_V3_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
