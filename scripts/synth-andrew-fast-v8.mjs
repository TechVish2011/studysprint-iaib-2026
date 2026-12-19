import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PYTHON = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const OUT_DIR = path.resolve('scratch-memes-v8/audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

export const BEATS_V8 = [
  { id: '01', text: "Be honest. It's 11:47 PM, and you just whispered the biggest lie in student history: 'One quick lecture.'" },
  { id: '02', text: "Blink twice. Somehow you know a stranger's pancake recipe, three breakup edits, and zero Physics." },
  { id: '03', text: "Meanwhile, Newton is literally aging on page two, waiting for you to admit you're cooked." },
  { id: '04', text: "Give me two minutes. I'll show you the exact setup that fixes that midnight trap, link's right at the end." },
  { id: '05', text: "You're not lazy, bro. Your tools are just snitching on you. Or worse, politely cheering while you scroll." },
  { id: '06', text: "That's why I built StudySprint. One calm, zero-drama workspace that actually keeps your night together." },
  { id: '07', text: "One tap with Google and you're in. No fake demo clutter, no creepy public spreadsheets." },
  { id: '08', text: 'Step one: flip on Focus Shield. It slams the door on Instagram, YouTube, and whatever game ruined Tuesday.' },
  { id: '09', text: 'Switch tabs once? Integrity Score drops instantly. Turns out guilt works faster than willpower.' },
  { id: '10', text: "Because let's be real, your laptop isn't the problem. Your phone has been jumping you at midnight." },
  { id: '11', text: 'So I shipped an actual three-megabyte Android APK. Accessibility Service drags you straight back.' },
  { id: '12', text: 'When you finish, logging takes ten seconds. Subject, topic, minutes, and a brutally honest confidence score.' },
  { id: '13', text: 'Best part? No Monday-reset excuses. StudySprint tracks your real, rolling last seven days.' },
  { id: '14', text: "So if Chemistry's confidence hits 2.3, it throws a giant red spotlight right on it before exams do." },
  { id: '15', text: 'Ignore a subject for three days? It gently roasts you before your teacher definitely will.' },
  { id: '16', text: 'Now you get a live Gemini 2.5 Flash AI Coach right on the server, zero API keys to paste, plus an Arena router for Deep Reasoning.' },
  { id: '17', text: 'Paired with SM-2 flashcards that ambush you right before your brain forgets the formula.' },
  { id: '18', text: "And wait, before you think it's just another pretty dashboard, here's the part nobody else actually built." },
  { id: '19', text: 'Even better: Study Rooms mute chat during your twenty-five minute sprint, unlock on break, and let you tag at-Coach inline.' },
  { id: '20', text: "My favorite flex? Plan Your Future. Compare staying on this pace versus fixing it before it's ugly." },
  { id: '21', text: 'Drag tasks from To Do to Done. Surprisingly cheaper than therapy and ten times cleaner.' },
  { id: '22', text: 'Write two honest lines in your diary, close the laptop, and sleep without exam nightmares.' },
  { id: '23', text: "Over eighty-four days, your heatmap lights up. Proof you didn't just sit near a textbook again." },
  { id: '24', text: 'Climb Bronze to Master with fair daily-capped XP. Zero fake bots pretending they love Calculus.' },
  { id: '25', text: "Dark mode, offline ready, real APK. Don't fix your whole life tonight, hit studysprint-os.vercel.app for one sprint. Built by Vishnu Pratap Singh." },
];

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

let total = 0;
for (const b of BEATS_V8) {
  const out = path.join(OUT_DIR, `b_${b.id}.mp3`);
  if (!fs.existsSync(out) || fs.statSync(out).size < 1000) {
    let ok = false;
    for (let a = 1; a <= 4 && !ok; a += 1) {
      try {
        execFileSync(PYTHON, ['-m', 'edge_tts', '--voice', 'en-US-AndrewMultilingualNeural', '--rate=+12%', '--text', b.text, '--write-media', out], {
          stdio: 'pipe',
        });
        if (fs.existsSync(out) && fs.statSync(out).size > 1000) ok = true;
      } catch {
        if (a === 4) {
          execFileSync(PYTHON, ['-m', 'edge_tts', '--voice', 'en-US-BrianMultilingualNeural', '--rate=+12%', '--text', b.text, '--write-media', out], {
            stdio: 'pipe',
          });
          ok = true;
        } else {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 700 * a);
        }
      }
    }
  }
  const d = probe(out);
  total += d;
  console.log(`b_${b.id}.mp3: ${d.toFixed(2)}s`);
}
console.log(`TOTAL_RAW_AUDIO_V8 (+12%): ${total.toFixed(2)}s (${(total / 60).toFixed(2)} min)`);
