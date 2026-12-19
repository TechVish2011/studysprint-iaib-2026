import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

const V4_DIR = path.resolve('scratch-visual-showcase-v4');
const V6_DIR = path.resolve('scratch-visual-showcase-v6');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');
const VOICE = 'en-US-AndrewMultilingualNeural';

// Keep cached MP3s across retries so we never re-synthesize completed beats
fs.mkdirSync(V6_DIR, { recursive: true });

function probeDur(file) {
  return parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], {
      encoding: 'utf8',
    }).trim()
  );
}

const BEATS = [
  { seg: 's_01_time_loss.mp4', text: "Be honest. It's 11:47 PM, and you just whispered the biggest lie in student history: 'One quick lecture.'" },
  { seg: 's_02_reels_drain.mp4', text: "Blink twice. Somehow you know a stranger's pancake recipe, three breakup edits, and zero Physics." },
  { seg: 's_03_physics_zero.mp4', text: "Meanwhile, Newton is literally aging on page two, waiting for you to admit you're cooked." },
  { seg: 's_03b_early_cta.mp4', text: "Give me two minutes. I'll show you the exact setup that fixes that midnight trap — link's right at the end." },
  { seg: 's_04_three_fails.mp4', text: "You're not lazy, bro. Your tools are just snitching on you. Or worse, politely cheering while you scroll." },
  { seg: 's_05_hero_reveal.mp4', text: "That's why I built StudySprint. One calm, zero-drama workspace that actually keeps your night together." },
  { seg: 's_06_google_login.mp4', text: "One tap with Google and you're in. No fake demo clutter, no creepy public spreadsheets." },
  { seg: 's_07_shield_block.mp4', text: 'Step one: flip on Focus Shield. It slams the door on Instagram, YouTube, and whatever game ruined Tuesday.' },
  { seg: 's_08_integrity_gauge.mp4', text: 'Switch tabs once? Integrity Score drops instantly. Turns out guilt works faster than willpower.' },
  { seg: 's_09_phone_wall.mp4', text: "Because let's be real — your laptop isn't the problem. Your phone has been jumping you at midnight." },
  { seg: 's_10_apk_badge.mp4', text: 'So I shipped an actual three-megabyte Android APK. Accessibility Service drags you straight back.' },
  { seg: 's_11_study_logger.mp4', text: 'When you finish, logging takes ten seconds. Subject, topic, minutes, and a brutally honest confidence score.' },
  { seg: 's_13_rolling_seven.mp4', text: 'Best part? No Monday-reset excuses. StudySprint tracks your real, rolling last seven days.' },
  { seg: 's_14_spotlight_weak.mp4', text: "So if Chemistry's confidence hits 2.3, it throws a giant red spotlight right on it before exams do." },
  { seg: 's_15_alert_pulse.mp4', text: 'Ignore a subject for three days? It gently roasts you before your teacher definitely will.' },
  { seg: 's_16_ai_nodes.mp4', text: 'Then four AI bots show up — Planner, Tutor, Exam Strategist, and Diary — reading your actual logs.' },
  { seg: 's_17_sm2_cards.mp4', text: 'Paired with SM-2 flashcards that ambush you right before your brain forgets the formula.' },
  { seg: 's_17b_mid_hook.mp4', text: "And wait — before you think it's just another pretty dashboard, here's the part nobody else actually built." },
  { seg: 's_18_future_forecast.mp4', text: "My favorite flex? Plan Your Future. Compare staying on this pace versus fixing it before it's ugly." },
  { seg: 's_19_career_chips.mp4', text: 'Plug in your own Gemini key if you want deeper career roadmaps across six real pathways.' },
  { seg: 's_20_kanban_fly.mp4', text: 'Drag tasks from To Do to Done. Surprisingly cheaper than therapy and ten times cleaner.' },
  { seg: 's_21_diary_calm.mp4', text: 'Write two honest lines in your diary, close the laptop, and sleep without exam nightmares.' },
  { seg: 's_22_heat_rise.mp4', text: "Over eighty-four days, your heatmap lights up. Proof you didn't just sit near a textbook again." },
  { seg: 's_23_leagues_climb.mp4', text: 'Climb Bronze to Master with fair daily-capped XP. Zero fake bots pretending they love Calculus.' },
  { seg: 's_24_outro_v5.mp4', text: "Dark mode, offline ready, real APK. Don't fix your whole life tonight — hit studysprint-os.vercel.app for one sprint. Built by Vishnu Pratap Singh." },
];

function writeSfxWav(outWav, cutTimes, totalSec) {
  const sr = 48000;
  const n = Math.ceil(totalSec * sr);
  const buf = new Float32Array(n);
  const addPop = (sec, freq = 520, amp = 0.2, dur = 0.1) => {
    const s0 = Math.floor(sec * sr);
    for (let i = 0; i < Math.floor(dur * sr) && s0 + i < n; i += 1) {
      const t = i / sr;
      buf[s0 + i] += Math.sin(2 * Math.PI * (freq + t * 1800) * t) * Math.exp(-t * 32) * amp;
    }
  };
  const addWhoosh = (sec, amp = 0.11, dur = 0.24) => {
    const s0 = Math.floor(sec * sr);
    const len = Math.floor(dur * sr);
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const p = i / len;
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      buf[s0 + i] += (noise - Math.floor(noise) - 0.5) * Math.sin(Math.PI * p) * amp;
    }
  };
  const addThud = (sec, amp = 0.25, dur = 0.22) => {
    const s0 = Math.floor(sec * sr);
    for (let i = 0; i < Math.floor(dur * sr) && s0 + i < n; i += 1) {
      const t = i / sr;
      buf[s0 + i] += Math.sin(2 * Math.PI * (95 - t * 160) * t) * Math.exp(-t * 18) * amp;
    }
  };
  const addChime = (sec, amp = 0.15) => {
    [523.25, 659.25, 783.99].forEach((f, k) => {
      const s0 = Math.floor((sec + k * 0.09) * sr);
      for (let i = 0; i < Math.floor(0.55 * sr) && s0 + i < n; i += 1) {
        const t = i / sr;
        buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * amp;
      }
    });
  };
  cutTimes.forEach((ct, i) => {
    if (i === 0) return;
    addWhoosh(Math.max(0, ct - 0.08), 0.1, 0.22);
    if (i === 3 || i === 18) addChime(ct, 0.15);
    else if (i === 4 || i === 7 || i === 10) addThud(ct, 0.24, 0.2);
    else if (i === cutTimes.length - 1) addChime(ct + 0.1, 0.18);
    else addPop(ct, 460 + (i % 4) * 90, 0.14, 0.09);
  });
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) {
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outWav, wav);
}

console.log(`Synthesizing ${BEATS.length} beats with ${VOICE} (pure 1.0x)...`);
const mp3s = [];
const audioDurs = [];
for (let i = 0; i < BEATS.length; i += 1) {
  const mp3 = path.join(V6_DIR, `b_${String(i + 1).padStart(2, '0')}.mp3`);
  const cleanText = BEATS[i].text.replace(/—/g, ',');
  if (!fs.existsSync(mp3) || fs.statSync(mp3).size < 1000) {
    let ok = false;
    for (let attempt = 1; attempt <= 4 && !ok; attempt += 1) {
      try {
        execFileSync(PYTHON, ['-m', 'edge_tts', '--voice', VOICE, '--rate=+0%', '--text', cleanText, '--write-media', mp3], { stdio: 'pipe' });
        if (fs.existsSync(mp3) && fs.statSync(mp3).size > 1000) ok = true;
      } catch (err) {
        if (attempt === 4) {
          // Final fallback to BrianMultilingualNeural on this beat if Andrew hiccups
          execFileSync(PYTHON, ['-m', 'edge_tts', '--voice', 'en-US-BrianMultilingualNeural', '--rate=+0%', '--text', cleanText, '--write-media', mp3], { stdio: 'pipe' });
          ok = true;
        } else {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 900 * attempt);
        }
      }
    }
  }
  mp3s.push(mp3);
  audioDurs.push(probeDur(mp3));
  process.stdout.write('.');
}
const rawTotal = audioDurs.reduce((a, b) => a + b, 0);
let pad = 0.25;
if (rawTotal + BEATS.length * pad < 163) pad = Math.min(1.0, (167 - rawTotal) / BEATS.length);
else if (rawTotal + BEATS.length * pad > 177) pad = Math.max(0.08, (175 - rawTotal) / BEATS.length);
console.log(`\nRAW: ${rawTotal.toFixed(2)}s | PAD: ${pad.toFixed(2)}s | EST TOTAL: ${(rawTotal + BEATS.length * pad).toFixed(2)}s`);

const outSegs = [];
const cutTimes = [];
let acc = 0;
for (let i = 0; i < BEATS.length; i += 1) {
  const srcVid = path.join(V4_DIR, BEATS[i].seg);
  const srcDur = probeDur(srcVid);
  const targetDur = audioDurs[i] + pad;
  const ptsFactor = (targetDur / srcDur).toFixed(6);
  const segOut = path.join(V6_DIR, `out_${String(i + 1).padStart(2, '0')}.mp4`);
  execFileSync(FFMPEG, [
    '-y', '-i', srcVid, '-i', mp3s[i],
    '-filter:v', `setpts=${ptsFactor}*PTS,fps=30,format=yuv420p`,
    '-af', `apad=whole_dur=${targetDur.toFixed(4)}`,
    '-t', targetDur.toFixed(4),
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', segOut,
  ], { stdio: 'pipe' });
  cutTimes.push(acc);
  acc += probeDur(segOut);
  outSegs.push(segOut);
}

const ct = path.join(V6_DIR, 'concat.txt');
fs.writeFileSync(ct, outSegs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
const merged = path.join(V6_DIR, 'merged.mp4');
execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

const sfxWav = path.join(V6_DIR, 'sfx.wav');
writeSfxWav(sfxWav, cutTimes, acc);

execFileSync(FFMPEG, [
  '-y', '-i', merged, '-i', sfxWav,
  '-f', 'lavfi', '-i', `aevalsrc=0.042*sin(2*PI*110*t)+0.032*sin(2*PI*164.81*t)+0.025*sin(2*PI*220*t)+0.018*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
  '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.34[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.68[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
  '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
], { stdio: 'pipe' });

console.log('VOICE_USED:', VOICE);
console.log('V6_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
