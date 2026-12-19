import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const SHOTS_DIR = path.resolve('scratch-assets/shots');
const WORK_DIR = path.resolve('scratch-visual-showcase-v2');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

// Optional ElevenLabs support (never commit API keys to git!)
// Pass ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID (e.g. Keshav voice ID) via env vars.
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || '';
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || '';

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

async function synthesizeVoice(text, outMp3) {
  if (ELEVENLABS_API_KEY && ELEVENLABS_VOICE_ID) {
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
        voice_settings: { stability: 0.48, similarity_boost: 0.78 },
      }),
    });
    if (!res.ok) {
      throw new Error(`ElevenLabs HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outMp3, buf);
    return 'elevenlabs';
  }

  // Fallback: closest free natural Indian-English male neural voice
  execFileSync(
    PYTHON,
    ['-m', 'edge_tts', '--voice', 'en-IN-PrabhatNeural', '--rate=+32%', '--text', text, '--write-media', outMp3],
    { stdio: 'pipe' }
  );
  return 'edge-tts:en-IN-PrabhatNeural';
}

// Visual-first rule: MAX 2–4 words per frame. Let motion + real UI tell the story!
const SCENES = [
  {
    id: '01_time_loss',
    type: 'time_loss',
    narration:
      'Every student knows the biggest lie ever told at eleven forty-seven at night: I will just watch one five-minute lecture. Blink twice, and forty-seven minutes are gone to reels, shorts, and group chats, while Physics is still sitting on page two.',
  },
  {
    id: '02_three_fails',
    type: 'three_fails',
    narration:
      'Here is the plot twist: you are not lazy. Your tools are just blind. A plain timer politely watches you open Instagram. A static checklist has no clue your confidence is crashing. And sitting at a desk for six hours with zero proof is basically cardio for your chair.',
  },
  {
    id: '03_hero_reveal',
    type: 'hero_shot',
    shot: '01_intro_split.png',
    label: 'STUDYSPRINT',
    tag: 'ONE OS',
    accent: '#6366f1',
    narration:
      'That is why we built StudySprint — one clean, distraction-free Student Learning OS designed to turn effort into real, measurable proof every single week.',
  },
  {
    id: '04_google_login',
    type: 'google_spot',
    shot: '02_landing_login.png',
    narration:
      'Getting in takes five seconds. Sign in straight with your Google account or a private email, pick your academic track, and every single chart, task, and XP milestone stays completely isolated to you.',
  },
  {
    id: '05_shield_block',
    type: 'shield_visual',
    shot: '04_focus_shield.png',
    narration:
      'Now stop trusting willpower at midnight. Flip on Focus Shield, choose a preset like Exam Lockdown or Social Detox, and select the exact apps that steal your night. Switch tabs during a sprint, and your live Integrity Score calls you out immediately.',
  },
  {
    id: '06_phone_wall',
    type: 'phone_wall',
    mobileShot: '10_mobile_overview.png',
    narration:
      'Because let us be honest, your laptop is rarely the villain — your phone is. StudySprint runs smoothly on Android as an offline app, and ships with a real downloadable three-megabyte APK powered by Android Accessibility Service to pull you straight back whenever you reflex-open Instagram or YouTube.',
  },
  {
    id: '07_study_logger',
    type: 'confidence_visual',
    shot: '05_study_sessions.png',
    narration:
      'When your sprint ends, logging takes ten seconds: pick the subject, topic, minutes, and an honest one-to-five confidence rating. Pair it with built-in Focus Studio soundscapes like brown noise or soft rain so deep focus actually feels calm.',
  },
  {
    id: '08_spotlight_weak',
    type: 'spotlight',
    shot: '03_overview.png',
    label: 'WEAK SPOT',
    narration:
      'No calendar-week excuses here. StudySprint calculates your true rolling last seven days, tracks your exam countdown, and puts a bright warning spotlight straight on your lowest-confidence subject before mock tests embarrass you.',
  },
  {
    id: '09_ai_nodes',
    type: 'ai_nodes',
    shot: '07_ai_bots.png',
    narration:
      'Feeling overwhelmed? Four specialized AI study bots read your real sessions, pending tasks, and diary reflections to build a concrete three-day game plan in one click, paired with SM-2 spaced-repetition flashcards that hit right before you forget.',
  },
  {
    id: '10_future_forecast',
    type: 'forecast_bars',
    narration:
      'Inside Plan Your Future, plug in your interests or an optional Gemini API key to extract hidden patterns, compare what happens if you keep your current pace versus adjusting today, and explore personalized twelve-month career roadmaps.',
  },
  {
    id: '11_kanban_fly',
    type: 'kanban_fly',
    shot: '06_diary_kanban.png',
    narration:
      'Anxiety loves a messy head. Drag tasks smoothly from To Do to Doing to Done on your Kanban board, and drop a quick two-line reflection in your study diary so tomorrow starts calm instead of frantic.',
  },
  {
    id: '12_heat_rise',
    type: 'heat_rise',
    shot: '08_analytics.png',
    narration:
      'Watch eighty-four days light up across your consistency heatmap, and climb honest real-student leaderboards from Bronze to Master with daily-capped XP that rewards steady habits instead of toxic fourteen-hour cramming.',
  },
  {
    id: '13_outro_clean',
    type: 'outro',
    narration:
      'Dark mode, offline ready, real Android APK, Google Sign-In, and free to start. You do not need to overhaul your whole life tonight. Just visit studysprint-os.vercel.app, run one twenty-five minute sprint, and watch your week transform. Built by Vishnu Pratap Singh.',
  },
];

function buildHtml(s, index) {
  const img = s.shot ? shotUrl(s.shot) : '';
  const mImg = s.mobileShot ? shotUrl(s.mobileShot) : '';

  const head = `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f8fafc;background:#04070f;position:relative}
    .grid{position:absolute;inset:-48px;background-image:linear-gradient(rgba(99,102,241,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.08) 1px,transparent 1px);background-size:52px 52px;z-index:0}
    .orb{position:absolute;border-radius:999px;filter:blur(85px);opacity:0.45;z-index:0}
    canvas#fx{position:absolute;inset:0;width:1280px;height:720px;z-index:1;pointer-events:none}
    .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
    .big-word{font-size:88px;font-weight:900;letter-spacing:-0.04em;line-height:1}
    .chip{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;background:rgba(15,23,42,0.88);border:2px solid rgba(129,140,248,0.5);box-shadow:0 16px 40px rgba(0,0,0,0.5)}
    .ui-frame{border-radius:20px;overflow:hidden;border:2px solid rgba(148,163,184,0.3);background:#0f172a;box-shadow:0 36px 90px rgba(0,0,0,0.78)}
    .ui-frame img{width:100%;display:block}
    .rail{position:absolute;bottom:0;left:0;height:6px;background:linear-gradient(90deg,#6366f1,#22c55e,#38bdf8);z-index:20}
    .wm{position:absolute;top:22px;right:28px;font-size:12px;font-weight:700;color:rgba(226,232,240,0.68);z-index:15;letter-spacing:0.04em}
    .idx{position:absolute;bottom:18px;left:28px;font-size:12px;font-weight:800;color:rgba(203,213,225,0.65);z-index:15;letter-spacing:0.14em}
    .icon-box{width:180px;height:180px;border-radius:36px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(15,23,42,0.88);border:2px solid rgba(148,163,184,0.25);box-shadow:0 24px 60px rgba(0,0,0,0.6);position:relative}
    .x-stamp{position:absolute;inset:-8px;display:flex;align-items:center;justify-content:center;font-size:120px;font-weight:900;color:#ef4444;text-shadow:0 0 30px rgba(239,68,68,0.6)}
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
    body = `<div class="stage" style="flex-direction:column;gap:34px">
      <div class="chip" style="border-color:#ef4444;color:#fca5a5">11:47 PM</div>
      <div id="clk" class="big-word" style="font-size:150px;color:#f87171;font-variant-numeric:tabular-nums">00:05</div>
      <div style="width:760px;display:flex;flex-direction:column;gap:18px">
        <div style="display:flex;align-items:center;gap:18px">
          <span style="width:120px;font-size:16px;font-weight:900;color:#fca5a5;text-align:right">REELS</span>
          <div style="flex:1;height:28px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden">
            <div id="bReels" style="height:100%;width:10%;background:linear-gradient(90deg,#f43f5e,#ef4444);border-radius:999px"></div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:18px">
          <span style="width:120px;font-size:16px;font-weight:900;color:#94a3b8;text-align:right">PHYSICS</span>
          <div style="flex:1;height:28px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden">
            <div style="height:100%;width:3%;background:#6366f1;border-radius:999px"></div>
          </div>
        </div>
      </div>
      <div id="ic0" class="chip" style="position:absolute;top:145px;left:135px;background:#e11d48;border-color:#fda4af">IG</div>
      <div id="ic1" class="chip" style="position:absolute;top:210px;right:140px;background:#dc2626;border-color:#fca5a5">YT</div>
      <div id="ic2" class="chip" style="position:absolute;bottom:195px;left:165px;background:#16a34a;border-color:#86efac">WA</div>
    </div>`;
    anim = `
      const mins=Math.min(47,5+Math.floor(easeOut(t/5.2)*42));
      clk.textContent='00:'+String(mins).padStart(2,'0');
      bReels.style.width=(8+easeOut(t/5.2)*88).toFixed(1)+'%';
      ['ic0','ic1','ic2'].forEach((id,i)=>{
        const el=document.getElementById(id), q=easeBack((t-(0.6+i*1.0))/0.5);
        el.style.opacity=t>(0.6+i*1.0)?1:0;
        el.style.transform='translateY('+(Math.sin(t*2.6+i)*12)+'px) scale('+(0.5+0.5*q)+') rotate('+((i-1)*9)+'deg)';
      });`;
  } else if (s.type === 'three_fails') {
    body = `<div class="stage" style="flex-direction:column;gap:48px">
      <div class="big-word" style="font-size:66px">WRONG TOOLS</div>
      <div style="display:flex;gap:54px">
        ${[['⏱️', 'TIMER'], ['📝', 'LIST'], ['🪑', '6 HRS']].map(([ico, lbl], i) => `
          <div id="box${i}" class="icon-box">
            <div style="font-size:64px">${ico}</div>
            <div style="font-size:16px;font-weight:900;letter-spacing:0.12em;color:#cbd5e1">${lbl}</div>
            <div id="xs${i}" class="x-stamp">✕</div>
          </div>`).join('')}
      </div>
    </div>`;
    anim = `
      for(let i=0;i<3;i++){
        const b=document.getElementById('box'+i), x=document.getElementById('xs'+i);
        const q=easeBack((t-(0.2+i*0.7))/0.5);
        b.style.opacity=Math.min(1,Math.max(0,(t-(0.2+i*0.7))/0.2));
        b.style.transform='translateY('+((1-q)*40)+'px) scale('+(0.8+0.2*q)+')';
        const xq=easeBack((t-(1.8+i*1.0))/0.35);
        x.style.opacity=t>(1.8+i*1.0)?0.92:0;
        x.style.transform='scale('+(1.8-0.8*xq)+') rotate(-12deg)';
      }`;
  } else if (s.type === 'hero_shot') {
    body = `<div class="stage" style="flex-direction:column;gap:24px;padding:34px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div id="lbl" class="big-word" style="font-size:52px">${s.label}</div>
        <div id="tg" class="chip" style="background:${s.accent};border-color:#a5b4fc">${s.tag}</div>
      </div>
      <div id="fr" class="ui-frame" style="width:940px"><img src="${img}"/></div>
    </div>`;
    anim = `
      const q=easeBack((t-0.1)/0.75);
      fr.style.opacity=Math.min(1,t/0.35);
      fr.style.transform='perspective(1200px) rotateX('+((1-q)*12)+'deg) scale('+(0.88+0.12*q+t*0.005)+')';
      lbl.style.transform='translateY('+((1-easeOut(t/0.5))*20)+'px)';
      tg.style.transform='scale('+(0.8+0.2*easeBack((t-0.4)/0.45))+')';`;
  } else if (s.type === 'google_spot') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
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
      fr.style.transform='scale('+(0.95+easeOut(t/0.8)*0.05)+')';
      ringBox.style.transform='scale('+(1+Math.sin(t*6)*0.04)+')';
      ringBox.style.opacity=t>0.7?'1':'0';`;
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
      fr.style.transform='perspective(1200px) rotateY(-5deg) scale('+(0.95+easeOut(t/0.9)*0.05)+')';`;
  } else if (s.type === 'phone_wall') {
    body = `<div class="stage" style="gap:70px">
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px">
        <div class="big-word" style="font-size:66px">PHONE<br/>LOCKED</div>
        <div class="chip" style="background:#22c55e;border-color:#86efac">ANDROID APK · 3.17 MB</div>
        <div id="blk" class="chip" style="background:#991b1b;border-color:#f87171">⛔ IG BLOCKED</div>
      </div>
      <div style="position:relative;display:flex;align-items:center;justify-content:center">
        <div id="pr" style="position:absolute;width:340px;height:340px;border-radius:999px;border:4px solid rgba(99,102,241,0.55)"></div>
        <div id="ph" style="width:280px;padding:10px;border-radius:36px;background:linear-gradient(145deg,#334155,#0f172a);border:2px solid rgba(148,163,184,0.45);box-shadow:0 36px 90px rgba(0,0,0,0.8)">
          <img src="${mImg}" style="width:100%;border-radius:26px;display:block"/>
        </div>
      </div>
    </div>`;
    anim = `
      const q=easeBack((t-0.1)/0.7);
      ph.style.transform='translateY('+((1-q)*70+Math.sin(t*1.8)*8)+'px) rotate('+(-3+Math.sin(t)*2)+'deg)';
      const p=1+(t%1.6)*0.22; pr.style.transform='scale('+p+')'; pr.style.opacity=String(Math.max(0,0.8-(t%1.6)*0.5));
      blk.style.opacity=t>1.4?1:0; blk.style.transform='scale('+(0.75+0.25*easeBack((t-1.4)/0.4))+')';`;
  } else if (s.type === 'confidence_visual') {
    body = `<div class="stage" style="flex-direction:column;gap:22px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:14px">
        <div class="big-word" style="font-size:48px">10 SEC</div>
        ${[1, 2, 3, 4, 5].map((n) => `<div id="st${n}" class="chip" style="padding:8px 15px;border-color:#334155;color:#64748b">★ ${n}</div>`).join('')}
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `
      for(let n=1;n<=5;n++){
        const el=document.getElementById('st'+n), on=t>(0.5+n*0.4);
        el.style.borderColor=on?'#f59e0b':'#334155';
        el.style.color=on?'#fde68a':'#64748b';
        el.style.background=on?'rgba(245,158,11,0.22)':'rgba(15,23,42,0.85)';
        el.style.transform=on?'scale('+(1+Math.sin(t*4+n)*0.05)+')':'scale(0.95)';
      }
      fr.style.transform='scale('+(0.95+easeOut(t/0.8)*0.05)+')';`;
  } else if (s.type === 'spotlight') {
    body = `<div class="stage" style="flex-direction:column;gap:20px;padding:30px 56px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="big-word" style="font-size:48px">${s.label}</div>
        <div class="chip" style="background:#f59e0b;border-color:#fde68a;color:#0f172a">CHEMISTRY · 2.3 / 5</div>
      </div>
      <div id="fr" class="ui-frame" style="width:940px;position:relative">
        <img src="${img}"/>
        <div id="ringBox" style="position:absolute;top:37%;right:2%;width:20%;height:20%;border:5px solid #ef4444;border-radius:16px;box-shadow:0 0 0 12px rgba(239,68,68,0.28),0 0 40px rgba(239,68,68,0.6)"></div>
      </div>
    </div>`;
    anim = `
      fr.style.transform='scale('+(0.94+easeOut(t/0.8)*0.06)+')';
      ringBox.style.transform='scale('+(1+Math.sin(t*6)*0.045)+')';
      ringBox.style.opacity=t>0.8?'1':'0';`;
  } else if (s.type === 'ai_nodes') {
    body = `<div class="stage" style="flex-direction:column;gap:24px;padding:34px 56px">
      <div style="display:flex;gap:18px">
        ${['PLAN', 'TUTOR', 'EXAM', 'FUTURE'].map((n, i) => `<div id="nd${i}" class="chip" style="border-color:#818cf8;background:rgba(79,70,229,0.28)">✦ ${n}</div>`).join('')}
      </div>
      <div id="fr" class="ui-frame" style="width:930px"><img src="${img}"/></div>
    </div>`;
    anim = `
      for(let i=0;i<4;i++){
        const el=document.getElementById('nd'+i), q=easeBack((t-(0.2+i*0.45))/0.45);
        el.style.opacity=t>(0.2+i*0.45)?1:0;
        el.style.transform='translateY('+((1-q)*-22)+'px) scale('+(0.8+0.2*q)+')';
      }
      fr.style.transform='perspective(1200px) rotateY('+(Math.sin(t*0.8)*3)+'deg) scale('+(0.94+easeOut(t/0.9)*0.06)+')';`;
  } else if (s.type === 'forecast_bars') {
    body = `<div class="stage" style="flex-direction:column;gap:28px">
      <div class="big-word" style="font-size:48px">PLAN YOUR FUTURE</div>
      <div style="display:flex;gap:72px;align-items:flex-end;height:255px;margin-top:10px">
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
      <div style="display:flex;gap:14px">
        <div class="chip">GEMINI AI</div>
        <div class="chip">CAREER MATCH</div>
        <div class="chip">12-MO ROADMAP</div>
      </div>
    </div>`;
    anim = `
      fb1.style.height=(40+easeOut((t-0.3)/1.4)*55)+'px';
      fb2.style.height=(40+easeOut((t-0.6)/1.6)*145)+'px';`;
  } else if (s.type === 'kanban_fly') {
    body = `<div class="stage" style="position:relative">
      <img src="${img}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.22;filter:blur(5px)"/>
      <div style="position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:34px">
        <div class="big-word" style="font-size:60px">CALM. CLEAR. DONE.</div>
        <div style="display:grid;grid-template-columns:repeat(3,260px);gap:24px;position:relative;height:190px">
          ${[['TO DO', '#64748b'], ['DOING', '#6366f1'], ['DONE ✓', '#22c55e']].map(([h, c]) => `<div style="border-radius:20px;border:2px solid ${c};background:rgba(15,23,42,0.88);padding:18px;text-align:center;font-weight:900;font-size:18px;color:${c}">${h}</div>`).join('')}
          <div id="tk" style="position:absolute;top:68px;left:22px;width:216px;padding:18px;border-radius:14px;background:#4f46e5;font-size:18px;font-weight:900;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,0.6)">CHEMISTRY PYQs</div>
        </div>
      </div>
    </div>`;
    anim = `
      const s1=easeOut((t-0.7)/1.2), s2=easeOut((t-2.6)/1.2);
      tk.style.transform='translateX('+(s1*284+s2*284)+'px) scale('+(1+Math.sin(t*4)*0.02)+')';
      tk.style.background=s2>0.6?'#16a34a':s1>0.5?'#6366f1':'#4f46e5';`;
  } else if (s.type === 'heat_rise') {
    body = `<div class="stage" style="gap:46px;padding:40px 64px">
      <div style="display:flex;flex-direction:column;align-items:center;gap:24px">
        <div class="big-word" style="font-size:50px">84 DAYS</div>
        <div style="display:grid;grid-template-columns:repeat(12,24px);gap:6px">
          ${Array.from({ length: 84 }, (_, i) => `<div id="sq${i}" style="width:24px;height:24px;border-radius:5px;background:#1e293b"></div>`).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          ${['BRZ', 'SLV', 'GLD', 'PLT', 'DMN', 'MST'].map((l, i) => `<span id="lr${i}" style="padding:5px 10px;border-radius:999px;font-size:11px;font-weight:900;background:#0f172a;border:2px solid #334155">${l}</span>`).join('')}
        </div>
      </div>
      <div id="fr" class="ui-frame" style="width:650px"><img src="${img}"/></div>
    </div>`;
    anim = `
      const cols=['#312e81','#4f46e5','#6366f1','#22c55e'];
      for(let i=0;i<84;i++){const on=t>(0.2+i*0.055);document.getElementById('sq'+i).style.background=on?cols[(i*3)%cols.length]:'#1e293b';}
      for(let i=0;i<6;i++){const on=t>(0.8+i*0.6);const el=document.getElementById('lr'+i);el.style.borderColor=on?'#f59e0b':'#334155';el.style.color=on?'#fde68a':'#64748b';}
      fr.style.transform='scale('+(0.95+easeOut(t/0.9)*0.05)+')';`;
  } else if (s.type === 'outro') {
    body = `<div class="stage" style="flex-direction:column;gap:26px;text-align:center">
      <div id="lg" style="font-size:78px">⚡</div>
      <div id="hd" class="big-word" style="font-size:72px">RUN ONE SPRINT</div>
      <div id="url" class="chip" style="background:#22c55e;border-color:#86efac;font-size:24px;padding:16px 36px">studysprint-os.vercel.app</div>
      <div id="cr" style="display:flex;gap:28px;align-items:center;padding:18px 30px;border-radius:18px;background:rgba(15,23,42,0.9);border:2px solid rgba(129,140,248,0.45);margin-top:10px">
        <div style="text-align:left"><div style="font-size:11px;font-weight:800;color:#a5b4fc;letter-spacing:0.12em">CREATOR</div><div style="font-size:22px;font-weight:900">Vishnu Pratap Singh</div></div>
        <div style="width:1px;height:40px;background:rgba(148,163,184,0.3)"></div>
        <div style="text-align:left;font-size:14px;line-height:1.7">
          <div><strong>GitHub:</strong> github.com/TechVish2011</div>
          <div><strong style="color:#93c5fd">LinkedIn:</strong> linkedin.com/in/vishverse7</div>
        </div>
      </div>
    </div>`;
    anim = `
      lg.style.transform='scale('+(0.7+0.3*easeBack(t/0.55)+Math.sin(t*3)*0.04)+')';
      hd.style.opacity=easeOut((t-0.15)/0.5);
      url.style.transform='scale('+(0.85+0.15*easeBack((t-0.6)/0.45)+Math.sin(t*2.8)*0.025)+')';
      cr.style.opacity=easeOut((t-1.2)/0.6); cr.style.transform='translateY('+((1-easeOut((t-1.2)/0.6))*24)+'px)';`;
  }

  return `${head}${body}<script>
    function easeOut(x){return 1-Math.pow(1-Math.max(0,Math.min(1,x)),3)}
    function easeBack(x){const t=Math.max(0,Math.min(1,x));const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}
    const fx=document.getElementById('fx'),ctx=fx.getContext('2d');
    const pts=Array.from({length:42},(_,i)=>({x:(i*97)%1280,y:(i*61)%720,r:1.6+(i%3),v:0.35+(i%4)*0.15}));
    const g=document.getElementById('g'),o1=document.getElementById('o1'),o2=document.getElementById('o2'),rail=document.getElementById('rail'),
      clk=document.getElementById('clk'),bReels=document.getElementById('bReels'),fr=document.getElementById('fr'),lbl=document.getElementById('lbl'),
      tg=document.getElementById('tg'),rg1=document.getElementById('rg1'),rg2=document.getElementById('rg2'),tm=document.getElementById('tm'),
      ph=document.getElementById('ph'),pr=document.getElementById('pr'),blk=document.getElementById('blk'),ringBox=document.getElementById('ringBox'),
      tk=document.getElementById('tk'),lg=document.getElementById('lg'),hd=document.getElementById('hd'),url=document.getElementById('url'),cr=document.getElementById('cr'),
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
  const fps = 12; // Fast, silky rendering for full 2.5m cut -> 30fps H.264 output
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const meta = [];
  let voiceUsed = '';
  for (let i = 0; i < SCENES.length; i += 1) {
    const mp3 = path.join(WORK_DIR, `${SCENES[i].id}.mp3`);
    voiceUsed = await synthesizeVoice(SCENES[i].narration, mp3);
    const dur = probeDurationSec(mp3);
    const frames = Math.ceil((dur + 0.35) * fps);
    meta.push({ mp3, frames, sec: frames / fps });
    console.log(`VO ${i + 1}/${SCENES.length} ${SCENES[i].id}: ${(frames / fps).toFixed(2)}s (${voiceUsed})`);
  }

  const totalSec = meta.reduce((a, b) => a + b.sec, 0);
  console.log(`TOTAL PLANNED DURATION: ${totalSec.toFixed(2)}s (${(totalSec / 60).toFixed(2)} min)`);

  const segs = [];
  let before = 0;
  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i], m = meta[i];
    const dir = path.join(WORK_DIR, `f_${s.id}`);
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(WORK_DIR, `h_${s.id}.html`);
    fs.writeFileSync(hf, buildHtml(s, i), 'utf8');
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < m.frames; f += 1) {
      const t = f / fps;
      await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: t, gV: (before + t) / totalSec });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86 });
    }
    await page.close();

    const seg = path.join(WORK_DIR, `s_${s.id}.mp4`);
    execFileSync(FFMPEG, [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', m.mp3,
      '-vf', `fade=t=in:st=0:d=0.16,fade=t=out:st=${(m.sec - 0.14).toFixed(3)}:d=0.14,format=yuv420p`,
      '-af', `apad=whole_dur=${m.sec.toFixed(4)}`, '-t', m.sec.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ], { stdio: 'pipe' });
    segs.push(seg);
    before += m.sec;
    console.log(`Rendered ${i + 1}/${SCENES.length} ${s.id}`);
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
    '-filter_complex', `[1:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, full - 2).toFixed(3)}:d=2.0,volume=0.45[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  const qcDir = path.join(WORK_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcs = [];
  for (let k = 0; k < 12; k += 1) {
    const outJ = path.join(qcDir, `q_${String(k + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(full - 1, (k / 12) * full + 4).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    qcs.push(outJ);
  }
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x3', '-geometry', '384x216+6+6', path.join(WORK_DIR, 'visual_v2_qc.png')], { stdio: 'pipe' });
  console.log('VOICE_USED:', voiceUsed);
  console.log('VISUAL_V2_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
