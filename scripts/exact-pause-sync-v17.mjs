import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';

const V16_DIR = path.resolve('scratch-v16-patch');
const V17_DIR = path.resolve('scratch-v17-exact-sync');
const SANKET_MP3 =
  'C:\\Users\\Vishnu\\.gemini\\antigravity\\brain\\80cb0a5f-f260-4643-9a0e-52f49d0fa935\\browser_sandbox\\downloads\\ElevenLabs_2026-12-19T15_40_55_Sanket_-_Professional_Indian_English_pvc_s50_f2-5.mp3';
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V17_DIR, { recursive: true, force: true });
fs.mkdirSync(V17_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

// 1. Read exact original 25 scene durations from V16 patched segments
const origDurs = [];
for (let i = 1; i <= 25; i += 1) {
  origDurs.push(probe(path.join(V16_DIR, `v_${String(i).padStart(2, '0')}.mp4`)));
}
const origTotal = origDurs.reduce((a, b) => a + b, 0);
const audDur = probe(SANKET_MP3);

// 2. Detect ALL real sentence pauses in Sanket's raw MP3
let silenceLog = '';
try {
  execFileSync(FFMPEG, ['-i', SANKET_MP3, '-af', 'silencedetect=noise=-32dB:d=0.22', '-f', 'null', '-'], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
} catch (e) {
  silenceLog = String(e.stderr || '');
}
if (!silenceLog) {
  // Run via spawnSync fallback to capture stderr reliably when exit code is 0
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(FFMPEG, ['-i', SANKET_MP3, '-af', 'silencedetect=noise=-32dB:d=0.22', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  silenceLog = String(r.stderr || '');
}

const pauses = [];
const re = /silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/g;
let m;
while ((m = re.exec(silenceLog)) !== null) {
  const end = parseFloat(m[1]);
  const dur = parseFloat(m[2]);
  if (end > 1.5 && end < audDur - 1.5) pauses.push({ end, dur, mid: end - dur * 0.35 });
}
console.log(`Detected ${pauses.length} pauses in Sanket MP3 (${audDur.toFixed(2)}s)`);

// 3. Snap each of the 24 scene boundaries monotonically to the best nearby sentence pause
const cuts = [0];
let cumOrig = 0;
let lastCut = 0;
for (let i = 0; i < 24; i += 1) {
  cumOrig += origDurs[i];
  const expected = (cumOrig / origTotal) * audDur;
  const minT = lastCut + 1.8;
  const maxT = audDur - (24 - i) * 1.4;
  let best = expected;
  let bestScore = Infinity;
  for (const p of pauses) {
    if (p.mid < minT || p.mid > maxT) continue;
    const dist = Math.abs(p.mid - expected);
    if (dist > 3.2) continue;
    // Prefer longer sentence pauses slightly over tiny comma pauses
    const score = dist - p.dur * 1.6;
    if (score < bestScore) {
      bestScore = score;
      best = p.mid;
    }
  }
  cuts.push(best);
  lastCut = best;
  console.log(`Cut ${String(i + 1).padStart(2, '0')}→${String(i + 2).padStart(2, '0')}: expected=${expected.toFixed(2)}s snapped=${best.toFixed(2)}s`);
}
cuts.push(audDur);

// 4. Individually re-time each video segment v_01..v_25 to match its exact snapped Sanket window
const outSegs = [];
for (let i = 0; i < 25; i += 1) {
  const id = String(i + 1).padStart(2, '0');
  const srcVid = path.join(V16_DIR, `v_${id}.mp4`);
  const srcDur = origDurs[i];
  const targetDur = Math.max(1.2, cuts[i + 1] - cuts[i]);
  const pts = (targetDur / srcDur).toFixed(6);
  const segOut = path.join(V17_DIR, `s_${id}.mp4`);
  execFileSync(
    FFMPEG,
    [
      '-y', '-i', srcVid,
      '-vf', `setpts=${pts}*PTS,fps=30,format=yuv420p`,
      '-t', targetDur.toFixed(4),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30', '-an', segOut,
    ],
    { stdio: 'pipe' }
  );
  outSegs.push(segOut);
}

const ct = path.join(V17_DIR, 'concat.txt');
fs.writeFileSync(ct, outSegs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
const merged = path.join(V17_DIR, 'merged.mp4');
execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

// 5. Mux with RAW, UNTOUCHED ElevenLabs Sanket MP3 + clean 6s outro hold (132.0s total)
const targetTotal = 132.0;
execFileSync(
  FFMPEG,
  [
    '-y', '-i', merged, '-i', SANKET_MP3,
    '-filter_complex', `[0:v]tpad=stop_mode=clone:stop_duration=7,fps=30,format=yuv420p[v];[1:a]apad=whole_dur=${targetTotal}[a]`,
    '-map', '[v]', '-map', '[a]',
    '-t', String(targetTotal),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
  ],
  { stdio: 'pipe' }
);

console.log('V17_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
