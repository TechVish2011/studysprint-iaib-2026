import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const MAGICK = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\ImageMagick\\magick.exe';

const AUD_DIR = path.resolve('scratch-v14-tight');
const AV_DIR = path.resolve('scratch-v15-avatar/avatar_clean');
const SHOTS_DIR = path.resolve('scratch-assets/shots');
const MEME_DIR = path.resolve('scratch-memes-v8/memes');
const SFX_DIR = 'C:\\Users\\Vishnu\\Desktop\\Animator setup\\assets\\sfx';
const V15_DIR = path.resolve('scratch-v15-avatar/render');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V15_DIR, { recursive: true, force: true });
fs.mkdirSync(V15_DIR, { recursive: true });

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

// Preload palette worlds for bold polarity shifts (zero slide-deck monotony!)
const WORLDS = {
  chaos: { bg: 'radial-gradient(circle at 18% 22%, #7f1d1d 0%, #20060c 52%, #090205 100%)', acc: '#ff3b5c', acc2: '#facc15', ink: '#f8fafc', card: '#14050a', grid: 'rgba(255,59,92,0.10)', light: false },
  obsidian: { bg: 'radial-gradient(circle at 82% 20%, #1d4ed8 0%, #091326 52%, #040812 100%)', acc: '#38bdf8', acc2: '#facc15', ink: '#f8fafc', card: '#0b1428', grid: 'rgba(56,189,248,0.09)', light: false },
  cream: { bg: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 58%, #fef9c3 100%)', acc: '#1d4ed8', acc2: '#ea580c', ink: '#0f172a', card: '#ffffff', grid: 'rgba(29,78,216,0.07)', light: true },
  emerald: { bg: 'radial-gradient(circle at 22% 78%, #065f46 0%, #041f18 56%, #020b09 100%)', acc: '#22c55e', acc2: '#38bdf8', ink: '#f8fafc', card: '#071d16', grid: 'rgba(34,197,94,0.10)', light: false },
  amber: { bg: 'radial-gradient(circle at 75% 25%, #78350f 0%, #231203 56%, #0a0501 100%)', acc: '#facc15', acc2: '#f97316', ink: '#f8fafc', card: '#1a0f04', grid: 'rgba(250,204,21,0.10)', light: false },
  violet: { bg: 'radial-gradient(circle at 80% 75%, #4c1d95 0%, #15092b 56%, #05020d 100%)', acc: '#a78bfa', acc2: '#38bdf8', ink: '#f8fafc', card: '#120826', grid: 'rgba(167,139,250,0.10)', light: false },
};

// 25 high-energy, avatar-hosted beats. Each beat auto-switches between sub-frame A (avatar punchline) -> sub-frame B (macro zoomed UI / meme) for fast 2-3s visual cuts!
const SCENES = [
  { id: '01', world: 'chaos', av1: 'A6', av2: 'A4', k1: '11:47 PM', k2: 'ONE\nLECTURE?', sub: 'BIGGEST LIE', shot: '04_focus_shield.png', z: { s: 1.9, ox: '75%', oy: '56%' }, sfx: 'vine_boom.wav', shake: true },
  { id: '02', world: 'amber', av1: 'A4', av2: 'A5', k1: '47 MIN\nGONE', k2: '0% PHYSICS', meme1: 'pancakes.jpg', meme2: 'sad_edit.jpg', sfx: 'glitch.wav', shake: true },
  { id: '03', world: 'chaos', av1: 'A2', av2: 'A6', k1: 'PAGE 2', k2: "YOU'RE\nCOOKED", meme1: 'newton.jpg', sfx: 'bonk.wav', shake: true },
  { id: '04', world: 'cream', av1: 'B0', av2: 'B3', k1: '2 MINUTES', k2: 'FIX\nTONIGHT', sub: 'LINK AT THE END', sfx: 'whoosh.wav', cta: true },
  { id: '05', world: 'amber', av1: 'B5', av2: 'A7', k1: 'NOT LAZY', k2: 'BLIND\nTOOLS', meme1: 'dog.jpg', sfx: 'soft_impact.wav' },
  { id: '06', world: 'obsidian', av1: 'B3', av2: 'B0', k1: 'STUDYSPRINT', k2: 'ONE OS', shot: '01_intro_split.png', z: { s: 1.08, ox: '50%', oy: '50%' }, sfx: 'impact.wav', shake: true },
  { id: '07', world: 'cream', av1: 'B0', av2: 'B3', k1: 'ONE TAP', k2: 'GOOGLE\nLOGIN', shot: '02_landing_login.png', z: { s: 1.38, ox: '92%', oy: '78%' }, box: 'bottom:8%;right:5%;width:35%;height:11%', sfx: 'ui_click.wav' },
  { id: '08', world: 'obsidian', av1: 'B1', av2: 'A1', k1: 'SHIELD ON', k2: 'BLOCKED', shot: '04_focus_shield.png', z: { s: 1.32, ox: '62%', oy: '46%' }, box: 'top:22%;left:19%;width:76%;height:34%', sfx: 'impact.wav', shake: true },
  { id: '09', world: 'chaos', av1: 'A5', av2: 'A7', k1: 'TAB SWITCH', k2: 'INTEGRITY\nDROPS', shot: '04_focus_shield.png', z: { s: 1.35, ox: '74%', oy: '56%' }, sfx: 'glitch.wav' },
  { id: '10', world: 'violet', av1: 'A4', av2: 'B1', k1: 'THE REAL\nBOSS', k2: 'YOUR\nPHONE', phone: '10_mobile_overview.png', sfx: 'whoosh.wav' },
  { id: '11', world: 'emerald', av1: 'B0', av2: 'A3', k1: '3.17 MB', k2: 'REAL\nAPK', phone: '10_mobile_overview.png', sfx: 'usb_snap.wav' },
  { id: '12', world: 'obsidian', av1: 'B3', av2: 'B0', k1: '10 SEC LOG', k2: 'HONEST\n1–5', shot: '05_study_sessions.png', z: { s: 1.30, ox: '45%', oy: '50%' }, sfx: 'ui_click.wav' },
  { id: '13', world: 'cream', av1: 'B2', av2: 'B3', k1: 'NO RESET\nEXCUSES', k2: 'LAST 7\nDAYS', shot: '03_overview.png', z: { s: 1.24, ox: '56%', oy: '40%' }, sfx: 'scan_sweep.wav' },
  { id: '14', world: 'chaos', av1: 'A2', av2: 'B1', k1: 'RED ALERT', k2: 'CHEM\n2.3 / 5', shot: '03_overview.png', z: { s: 1.38, ox: '98%', oy: '44%' }, box: 'top:36%;right:2%;width:21%;height:21%', sfx: 'soft_impact.wav', shake: true },
  { id: '15', world: 'amber', av1: 'A5', av2: 'A6', k1: '3 DAYS\nIDLE', k2: 'ROASTED\nFIRST', shot: '03_overview.png', z: { s: 1.28, ox: '56%', oy: '68%' }, sfx: 'bonk.wav' },
  { id: '16', world: 'violet', av1: 'A3', av2: 'B0', k1: 'GEMINI 2.5', k2: 'AI COACH\nLIVE', shot: '07_ai_bots.png', z: { s: 1.26, ox: '58%', oy: '58%' }, sfx: 'spark.wav' },
  { id: '17', world: 'obsidian', av1: 'B4', av2: 'B3', k1: 'SM-2\nCARDS', k2: 'AMBUSH\nRECALL', shot: '07_ai_bots.png', z: { s: 1.24, ox: '55%', oy: '38%' }, sfx: 'whoosh.wav' },
  { id: '18', world: 'cream', av1: 'B6', av2: 'A3', k1: 'PLOT TWIST', k2: 'SQUAD\nROOMS', sub: 'REAL ACCOUNTABILITY', sfx: 'vine_boom.wav', shake: true, cta: true },
  { id: '19', world: 'emerald', av1: 'B1', av2: 'B3', k1: 'STUDY\nROOMS', k2: 'MUTED\nSPRINT', shot: '12_study_rooms.png', z: { s: 1.26, ox: '74%', oy: '48%' }, sfx: 'ui_click.wav' },
  { id: '20', world: 'violet', av1: 'B4', av2: 'B0', k1: 'PLAN\nFUTURE', k2: 'CAREER\nRADAR', shot: '13_plan_future.png', z: { s: 1.26, ox: '52%', oy: '42%' }, sfx: 'scan_sweep.wav' },
  { id: '21', world: 'obsidian', av1: 'B0', av2: 'A0', k1: 'TO DO', k2: 'DONE ✓', shot: '06_diary_kanban.png', z: { s: 1.26, ox: '44%', oy: '55%' }, sfx: 'ding.wav' },
  { id: '22', world: 'emerald', av1: 'B3', av2: 'B7', k1: '2 LINES', k2: 'CALM\nSLEEP', shot: '06_diary_kanban.png', z: { s: 1.26, ox: '78%', oy: '48%' }, sfx: 'shimmer.wav' },
  { id: '23', world: 'emerald', av1: 'A3', av2: 'B0', k1: '84 DAYS', k2: 'REAL\nPROOF', shot: '08_analytics.png', z: { s: 1.24, ox: '58%', oy: '62%' }, sfx: 'spark.wav' },
  { id: '24', world: 'amber', av1: 'A1', av2: 'A7', k1: 'BRZ → MST', k2: 'ZERO\nBOTS', shot: '09_leaderboards.png', z: { s: 1.22, ox: '56%', oy: '46%' }, sfx: 'soft_impact.wav' },
  { id: '25', world: 'cream', av1: 'B7', av2: 'A0', k1: 'ONE SPRINT', k2: 'START\nNOW', outro: true, sfx: 'chime.wav' },
];

function buildHtml(s, dur) {
  const w = WORLDS[s.world];
  const av1 = dUrl(path.join(AV_DIR, `${s.av1}.png`), 'image/png');
  const av2 = dUrl(path.join(AV_DIR, `${s.av2}.png`), 'image/png');
  const shotUrl = s.shot ? dUrl(path.join(SHOTS_DIR, s.shot), 'image/png') : '';
  const phoneUrl = s.phone ? dUrl(path.join(SHOTS_DIR, s.phone), 'image/png') : '';
  const m1Url = s.meme1 ? dUrl(path.join(MEME_DIR, s.meme1), 'image/jpeg') : '';
  const m2Url = s.meme2 ? dUrl(path.join(MEME_DIR, s.meme2), 'image/jpeg') : '';

  const splitAt = s.id === '01' ? 1.8 : Math.min(dur * 0.44, 2.5);
  const z = s.z || { s: 1.3, ox: '50%', oy: '50%' };

  const rightStage = s.outro
    ? `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px;max-width:680px">
         <div class="kicker">⚡ STUDYSPRINT · LIVE NOW</div>
         <div id="heroTxt" class="huge" style="font-size:96px">ONE SPRINT.<br/>TONIGHT.</div>
         <div class="url-btn">studysprint-os.vercel.app</div>
         <div class="creator">
           <strong>Vishnu Pratap Singh</strong> · GitHub: <span>TechVish2011</span> · LinkedIn: <span>vishverse7</span>
         </div>
       </div>`
    : s.cta
      ? `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px;max-width:700px">
           <div class="kicker">${s.k1}</div>
           <div id="heroTxt" class="huge" style="font-size:106px">${s.k2.replace(/\n/g, '<br/>')}</div>
           <div class="url-btn" style="background:${w.acc2};color:#0f172a">${s.sub}</div>
         </div>`
      : s.meme1 && s.meme2
        ? `<div class="media-wrap" id="mWrap">
             <img id="imgA" src="${m1Url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"/>
             <img id="imgB" src="${m2Url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0"/>
             <div class="corner-tag" id="cTag">${s.k1.replace(/\n/g, ' ')}</div>
           </div>`
        : s.meme1
          ? `<div class="media-wrap" id="mWrap" style="max-width:560px;height:520px">
               <img id="imgA" src="${m1Url}" style="width:100%;height:100%;object-fit:cover"/>
               <div class="corner-tag">${s.k2.replace(/\n/g, ' ')}</div>
             </div>`
          : s.phone
            ? `<div class="phone-frame" id="mWrap">
                 <img src="${phoneUrl}" style="width:100%;display:block;border-radius:30px"/>
               </div>`
            : `<div class="ui-stage" id="mWrap">
                 <div id="uiInner" style="width:100%;height:100%;position:relative;transform-origin:${z.ox} ${z.oy}">
                   <img src="${shotUrl}" style="width:100%;height:100%;object-fit:contain;background:#0f172a;display:block"/>
                   ${s.box ? `<div id="spotBox" style="position:absolute;${s.box};border:5px solid ${w.acc2};border-radius:14px;box-shadow:0 0 0 10px ${w.acc2}44,0 0 32px ${w.acc2}99"></div>` : ''}
                 </div>
                 ${s.id === '01' ? `<div id="alarm" style="position:absolute;inset:0;background:rgba(220,38,38,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:5">
                   <div style="font-size:28px;font-weight:900;letter-spacing:0.18em;color:#fef08a">⚠ 11:47 PM</div>
                   <div id="clkBig" style="font-size:112px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums;line-height:0.95">00:05</div>
                   <div style="font-size:22px;font-weight:900;background:#0f172a;color:#fef08a;padding:8px 20px;border-radius:999px;transform:rotate(-3deg)">“ONE QUICK LECTURE”</div>
                 </div>` : ''}
               </div>`;

  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1280px;height:720px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;background:${w.bg};color:${w.ink};position:relative}
    .grid{position:absolute;inset:-64px;background-image:linear-gradient(${w.grid} 1.5px,transparent 1.5px),linear-gradient(90deg,${w.grid} 1.5px,transparent 1.5px);background-size:48px 48px;z-index:0}
    .stripe{position:absolute;top:-160px;bottom:-160px;width:240px;background:linear-gradient(90deg,transparent,${w.acc}18,transparent);transform:rotate(20deg);z-index:0}
    .flash{position:absolute;inset:0;background:${w.light ? '#0f172a' : '#ffffff'};opacity:0;z-index:50;pointer-events:none}
    #cam{position:relative;z-index:2;width:100%;height:100%;display:grid;grid-template-columns:410px 1fr;align-items:center;gap:26px;padding:34px 44px}
    .left{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:18px;position:relative;z-index:10}
    .av-card{width:348px;height:390px;border-radius:30px;overflow:hidden;border:4px solid ${w.acc};box-shadow:0 28px 65px rgba(0,0,0,${w.light ? '0.28' : '0.78'}),0 0 0 6px ${w.acc}28;position:relative;background:#111521}
    .av-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .kicker{display:inline-flex;padding:8px 16px;border-radius:8px;background:${w.acc};color:${w.world === 'amber' ? '#0f172a' : '#ffffff'};font-size:16px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;transform:rotate(-2deg);box-shadow:0 10px 26px rgba(0,0,0,0.35)}
    .huge{font-size:70px;font-weight:900;letter-spacing:-0.045em;line-height:0.95;text-transform:uppercase;transform:rotate(-2.5deg);text-shadow:${w.light ? 'none' : '0 10px 34px rgba(0,0,0,0.55)'}}
    .ui-stage{width:100%;aspect-ratio:16/9;max-height:460px;border-radius:22px;overflow:hidden;border:4px solid ${w.acc};background:#0f172a;box-shadow:0 32px 80px rgba(0,0,0,0.72);position:relative;transform:perspective(1100px) rotateY(-4deg)}
    .media-wrap{width:100%;max-width:640px;height:540px;border-radius:28px;overflow:hidden;border:5px solid ${w.acc2};background:#0f172a;box-shadow:0 32px 80px rgba(0,0,0,0.78);position:relative;margin:auto}
    .phone-frame{width:300px;padding:12px;border-radius:42px;background:linear-gradient(145deg,#334155,#0f172a);border:4px solid ${w.acc};box-shadow:0 36px 90px rgba(0,0,0,0.8);margin:auto}
    .corner-tag{position:absolute;bottom:20px;left:20px;padding:10px 20px;border-radius:10px;background:${w.acc2};color:#0f172a;font-size:20px;font-weight:900;letter-spacing:0.04em;transform:rotate(-3deg);box-shadow:0 12px 28px rgba(0,0,0,0.45)}
    .url-btn{padding:16px 34px;border-radius:14px;background:#2563eb;color:#fff;font-size:28px;font-weight:900;letter-spacing:-0.01em;box-shadow:0 16px 40px rgba(37,99,235,0.42)}
    .creator{font-size:17px;font-weight:700;color:${w.light ? '#334155' : '#cbd5e1'};background:${w.light ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'};padding:12px 20px;border-radius:12px;border:2px solid ${w.acc}55}
    .creator span{color:${w.light ? '#1d4ed8' : '#7dd3fc'};font-weight:900}
    .rail{position:absolute;bottom:0;left:0;height:7px;background:linear-gradient(90deg,${w.acc},${w.acc2});z-index:40}
    .wm{position:absolute;top:16px;right:24px;font-size:12px;font-weight:800;letter-spacing:0.06em;color:${w.light ? '#1e293b' : 'rgba(248,250,252,0.72)'};z-index:35}
    .badge-top{position:absolute;top:18px;left:44px;font-size:13px;font-weight:900;letter-spacing:0.14em;color:${w.light ? '#1d4ed8' : w.acc};z-index:35;text-transform:uppercase}
  </style></head><body>
    <div id="g" class="grid"></div>
    <div id="st" class="stripe" style="left:-260px"></div>
    <div class="wm">studysprint-os.vercel.app</div>
    <div class="badge-top">⚡ STUDYSPRINT</div>
    <div id="cam">
      <div class="left">
        ${s.cta || s.outro ? '' : `<div id="kTop" class="kicker">${s.k1.replace(/\n/g, ' ')}</div>`}
        <div id="avCard" class="av-card">
          <img id="av1" src="${av1}"/>
          <img id="av2" src="${av2}" style="opacity:0"/>
        </div>
        ${s.cta || s.outro ? '' : `<div id="kBot" class="huge" style="font-size:${s.k2.length > 10 ? '50px' : '58px'}">${s.k2.replace(/\n/g, '<br/>')}</div>`}
      </div>
      <div style="display:flex;align-items:center;justify-content:center;width:100%">
        ${rightStage}
      </div>
    </div>
    <div id="fl" class="flash"></div>
    <div id="rail" class="rail"></div>
    <script>
      function eOut(x){return 1-Math.pow(1-Math.max(0,Math.min(1,x)),3)}
      function eBack(x){const t=Math.max(0,Math.min(1,x));const c=2.1;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}
      const g=document.getElementById('g'),st=document.getElementById('st'),cam=document.getElementById('cam'),fl=document.getElementById('fl'),
        avCard=document.getElementById('avCard'),av1=document.getElementById('av1'),av2=document.getElementById('av2'),
        kTop=document.getElementById('kTop'),kBot=document.getElementById('kBot'),rail=document.getElementById('rail'),
        mWrap=document.getElementById('mWrap'),uiInner=document.getElementById('uiInner'),
        imgB=document.getElementById('imgB'),alarm=document.getElementById('alarm'),clkBig=document.getElementById('clkBig'),
        spotBox=document.getElementById('spotBox'),heroTxt=document.getElementById('heroTxt');
      const SPLIT=${splitAt.toFixed(3)}, DUR=${dur.toFixed(3)}, ZS=${z.s}, SHAKE=${s.shake ? 'true' : 'false'};
      window.__seek=function(t, gp){
        g.style.transform='translate('+((t*38)%48)+'px,'+((t*24)%48)+'px)';
        st.style.left=(-260+((t*680)%1900))+'px';
        rail.style.width=(gp*100).toFixed(2)+'%';
        // Crisp 3-frame hard-cut flash on entry
        fl.style.opacity=t<0.09?((0.09-t)/0.09*0.55).toFixed(3):(Math.abs(t-SPLIT)<0.06?'0.28':'0');
        // Impact shake on hook / shield / alert / twist hits
        let sx=0, sy=0;
        if(SHAKE && t<0.32){ sx=Math.sin(t*95)*9*(1-t/0.32); sy=Math.cos(t*85)*5*(1-t/0.32); }
        else if(SHAKE && t>SPLIT && t<SPLIT+0.25){ const p=1-(t-SPLIT)/0.25; sx=Math.sin(t*105)*10*p; sy=Math.cos(t*92)*5*p; }
        cam.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px)';
        // Avatar slams in fast, then swaps to expression #2 right at SPLIT!
        const aIn=eBack(t/0.22);
        const aSwap=t>=SPLIT;
        av1.style.opacity=aSwap?'0':'1';
        av2.style.opacity=aSwap?'1':'0';
        const pop=aSwap?eBack((t-SPLIT)/0.2):aIn;
        const bob=Math.sin(t*5.5)*4;
        const tilt=aSwap?2.5:-2.5;
        avCard.style.transform='translateY('+((1-pop)*28+bob).toFixed(1)+'px) rotate('+tilt+'deg) scale('+(0.88+0.12*pop).toFixed(3)+')';
        // Aggressive kinetic typography entry
        if(kTop) kTop.style.transform='translateX('+((1-eOut(t/0.18))*-40)+'px) rotate(-2deg)';
        if(kBot) kBot.style.transform='translateY('+((1-eBack(Math.max(0,t-0.1)/0.22))*26)+'px) rotate(-2.5deg) scale('+(aSwap?1.06:1.0)+')';
        if(heroTxt) heroTxt.style.transform='scale('+(0.86+0.14*eBack(t/0.24))+') rotate(-2deg)';
        // Macro UI whip-zoom at SPLIT (no slow flat full-page holds!)
        if(uiInner){
          const zp=eOut((t-SPLIT)/0.26);
          const sc=t<SPLIT?1.04:(1.04+(ZS-1.04)*zp);
          uiInner.style.transform='scale('+sc.toFixed(3)+')';
        }
        if(spotBox){
          spotBox.style.opacity=t>SPLIT?'1':'0';
          spotBox.style.transform='scale('+(1+Math.sin(t*9)*0.035).toFixed(3)+')';
        }
        if(mWrap && !uiInner){
          const mq=eBack(t/0.26);
          const extra=t>=SPLIT?1.04:1.0;
          mWrap.style.transform='scale('+(0.86+0.14*mq*extra).toFixed(3)+') rotate('+(t>=SPLIT?1.5:-1.5)+'deg)';
        }
        if(imgB) imgB.style.opacity=t>=SPLIT?'1':'0';
        if(alarm && clkBig){
          if(t<SPLIT){
            alarm.style.opacity='1';
            const mins=Math.min(47,5+Math.floor(eOut(t/SPLIT)*42));
            clkBig.textContent='00:'+String(mins).padStart(2,'0');
          } else {
            alarm.style.opacity=Math.max(0,1-(t-SPLIT)/0.14).toFixed(3);
          }
        }
      };
      window.__seek(0,0);
    </script></body></html>`;
}

async function main() {
  const fps = 24; // Native 24fps crisp fast-paced motion (NO setpts stretching!)
  const durs = SCENES.map((s) => probe(path.join(AUD_DIR, `a_${s.id}.wav`)) + (s.id === '25' ? 0.55 : 0.14));
  const totalSec = durs.reduce((a, b) => a + b, 0);
  console.log(`V15 AGGRESSIVE AVATAR (24fps native, ${SCENES.length} beats): ${totalSec.toFixed(2)}s (${(totalSec / 60).toFixed(2)} min)`);

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const segs = [];
  const cutTimes = [];
  let acc = 0;
  for (let i = 0; i < SCENES.length; i += 1) {
    const s = SCENES[i];
    const targetSec = durs[i];
    const frames = Math.ceil(targetSec * fps);
    const exactSec = frames / fps;
    const dir = path.join(V15_DIR, `f_${s.id}`);
    fs.mkdirSync(dir, { recursive: true });
    const hf = path.join(V15_DIR, `h_${s.id}.html`);
    fs.writeFileSync(hf, buildHtml(s, exactSec), 'utf8');
    await page.goto(`file:///${hf.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    for (let f = 0; f < frames; f += 1) {
      const t = f / fps;
      await page.evaluate(({ tV, gV }) => window.__seek(tV, gV), { tV: t, gV: (acc + t) / totalSec });
      await page.screenshot({ path: path.join(dir, `f_${String(f + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 84 });
    }
    const seg = path.join(V15_DIR, `s_${s.id}.mp4`);
    execFileSync(FFMPEG, [
      '-y', '-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-i', path.join(AUD_DIR, `a_${s.id}.wav`),
      '-vf', 'format=yuv420p',
      '-af', `apad=whole_dur=${exactSec.toFixed(4)}`, '-t', exactSec.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', seg,
    ], { stdio: 'pipe' });
    cutTimes.push(acc);
    acc += probe(seg);
    segs.push(seg);
    console.log(`V15 ${s.id}/25 [${s.world}|${s.av1}→${s.av2}] ${exactSec.toFixed(2)}s`);
  }
  await browser.close();

  const ct = path.join(V15_DIR, 'concat.txt');
  fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const merged = path.join(V15_DIR, 'merged.mp4');
  execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

  // Mix REAL studio WAV SFX from C:\Users\Vishnu\Desktop\Animator setup\assets\sfx\ (1 hit per beat cut, ZERO sine drones, ZERO "tupp-tupp" spam!)
  const inputs = ['-y', '-i', merged];
  const filterParts = [];
  let mixIdx = 1;
  const sfxLabels = [];
  for (let i = 0; i < SCENES.length; i += 1) {
    const sf = path.join(SFX_DIR, SCENES[i].sfx);
    if (!fs.existsSync(sf)) continue;
    inputs.push('-i', sf);
    const delayMs = Math.max(0, Math.round((cutTimes[i] + (i === 0 ? 0.02 : 0)) * 1000));
    const vol = ['vine_boom.wav', 'impact.wav', 'bonk.wav'].includes(SCENES[i].sfx) ? '0.32' : '0.26';
    filterParts.push(`[${mixIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${delayMs}|${delayMs}[sx${mixIdx}]`);
    sfxLabels.push(`[sx${mixIdx}]`);
    mixIdx += 1;
  }

  const filterGraph = [
    `[0:a]highpass=f=85,equalizer=f=210:t=q:w=1.2:g=2.4,equalizer=f=3800:t=q:w=1.5:g=-1.6,acompressor=threshold=-18dB:ratio=2.6:attack=8:release=110,loudnorm=I=-15:TP=-1.2:LRA=10[vo]`,
    ...filterParts,
    `${sfxLabels.join('')}amix=inputs=${sfxLabels.length}:normalize=0:dropout_transition=0[sfxbus]`,
    `[vo][sfxbus]amix=inputs=2:duration=first:normalize=0:dropout_transition=0,alimiter=limit=0.95,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
  ].join(';');

  execFileSync(FFMPEG, [
    ...inputs,
    '-filter_complex', filterGraph,
    '-map', '0:v', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ], { stdio: 'pipe' });

  // Build 4x3 QC sheet covering hook, avatars, polarity shifts, macro UI zooms, and outro
  const qcDir = path.join(V15_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const picks = [
    cutTimes[0] + 0.6, cutTimes[0] + 2.8, cutTimes[1] + 2.6, cutTimes[2] + 2.2,
    cutTimes[3] + 1.8, cutTimes[5] + 2.2, cutTimes[6] + 2.8, cutTimes[7] + 3.2,
    cutTimes[13] + 2.8, cutTimes[15] + 3.2, cutTimes[18] + 3.0, cutTimes[24] + 2.4,
  ];
  const qcs = picks.map((ts, k) => {
    const outJ = path.join(qcDir, `q_${String(k + 1).padStart(2, '0')}.jpg`);
    execFileSync(FFMPEG, ['-y', '-ss', Math.min(acc - 0.5, ts).toFixed(2), '-i', OUT_MP4, '-frames:v', '1', '-q:v', '3', outJ], { stdio: 'pipe' });
    return outJ;
  });
  const qcSheet = path.join(V15_DIR, 'qc_v15.png');
  execFileSync(MAGICK, ['montage', ...qcs, '-tile', '4x3', '-geometry', '426x240+6+6', qcSheet], { stdio: 'pipe' });

  console.log('QC_V15:', qcSheet);
  console.log('V15_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
}

main().catch((e) => { console.error(e); process.exit(1); });
