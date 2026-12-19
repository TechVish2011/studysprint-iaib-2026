import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';

const V8_DIR = path.resolve('scratch-memes-v8');
const V10_DIR = path.resolve('scratch-v10-clean');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V10_DIR, { recursive: true, force: true });
fs.mkdirSync(V10_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

// Use the REAL animated V8 segments (zero frantic flashing corner pills!)
const segs = [];
const cutTimes = [];
let acc = 0;
for (let i = 1; i <= 25; i += 1) {
  const f = path.join(V8_DIR, `out_${String(i).padStart(2, '0')}.mp4`);
  cutTimes.push(acc);
  acc += probe(f);
  segs.push(f);
}

const ct = path.join(V10_DIR, 'concat_v10.txt');
fs.writeFileSync(ct, segs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
const merged = path.join(V10_DIR, 'merged_v10.mp4');
execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

// Minimal, tasteful SFX bed: ZERO repetitive "tupp-tupp" pop blips!
// Only 6 subtle purposeful cues across the entire 2m 47s video.
const sr = 48000;
const n = Math.ceil(acc * sr);
const buf = new Float32Array(n);

const addSoftThud = (s, amp = 0.22, dur = 0.28) => {
  const s0 = Math.floor(s * sr);
  for (let i = 0; i < Math.floor(dur * sr) && s0 + i < n; i += 1) {
    const t = i / sr;
    buf[s0 + i] += Math.sin(2 * Math.PI * (88 - t * 110) * t) * Math.exp(-t * 11) * amp;
  }
};
const addSoftChime = (s, amp = 0.12) => {
  [523.25, 659.25, 783.99].forEach((f, k) => {
    const s0 = Math.floor((s + k * 0.09) * sr);
    for (let i = 0; i < Math.floor(0.6 * sr) && s0 + i < n; i += 1) {
      const t = i / sr;
      buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 4.8) * amp;
    }
  });
};

// Exactly 6 clean cues:
addSoftThud(cutTimes[1] + 1.85, 0.20, 0.30); // Sad edit reveal
addSoftThud(cutTimes[2] + 2.20, 0.22, 0.32); // Newton "you're cooked"
addSoftChime(cutTimes[3] + 0.08, 0.11);      // Early CTA
addSoftThud(cutTimes[7] + 1.45, 0.22, 0.24); // Focus Shield lock slam
addSoftChime(cutTimes[15] + 0.08, 0.10);     // Built-In AI Coach reveal
addSoftChime(cutTimes[24] + 0.15, 0.13);     // Final creator outro

const sfxWav = path.join(V10_DIR, 'sfx_minimal.wav');
const wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
fs.writeFileSync(sfxWav, wav);

// Clean warm voice EQ + ultra-gentle ambient bed (0.18) + minimal 6-cue SFX (0.55)
execFileSync(FFMPEG, [
  '-y', '-i', merged, '-i', sfxWav,
  '-f', 'lavfi', '-i', `aevalsrc=0.03*sin(2*PI*110*t)+0.022*sin(2*PI*164.81*t)+0.016*sin(2*PI*220*t):s=48000:d=${acc.toFixed(3)}`,
  '-filter_complex',
  `[0:a]highpass=f=85,equalizer=f=220:t=q:w=1.2:g=2.5,equalizer=f=3800:t=q:w=1.5:g=-2.0,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11[vo];` +
  `[2:a]lowpass=f=360,afade=t=in:st=0:d=1.5,afade=t=out:st=${Math.max(0.5, acc - 2.2).toFixed(3)}:d=2.2,volume=0.18[bg];` +
  `[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.55[sfx];` +
  `[vo][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
  '-map', '0:v', '-map', '[aout]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
], { stdio: 'pipe' });

console.log('V10_CLEAN_DURATION:', acc.toFixed(2) + 's');
console.log('V10_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
