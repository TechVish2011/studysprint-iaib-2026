import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';
const V6_DIR = path.resolve('scratch-visual-showcase-v6');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

const probe = (f) => parseFloat(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], { encoding: 'utf8' }).trim());

const list = [];
for (let i = 1; i <= 26; i += 1) {
  if (i === 13) continue; // skip s_12_ambient_studio so final duration stays strictly under 3:00
  list.push(path.join(V6_DIR, `out_${String(i).padStart(2, '0')}.mp4`));
}

const cutTimes = [];
let acc = 0;
for (const f of list) {
  cutTimes.push(acc);
  acc += probe(f);
}

const ct = path.join(V6_DIR, 'concat_25.txt');
fs.writeFileSync(ct, list.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
const merged = path.join(V6_DIR, 'merged_25.mp4');
execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

// Regenerate exact-timestamp SFX WAV
const sr = 48000;
const n = Math.ceil(acc * sr);
const buf = new Float32Array(n);
const addPop = (s, f = 520, a = 0.2, d = 0.1) => {
  const s0 = Math.floor(s * sr);
  for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
    const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (f + t * 1800) * t) * Math.exp(-t * 32) * a;
  }
};
const addWhoosh = (s, a = 0.11, d = 0.22) => {
  const s0 = Math.floor(s * sr), len = Math.floor(d * sr);
  for (let i = 0; i < len && s0 + i < n; i += 1) {
    const noise = Math.sin(i * 12.9898) * 43758.5453;
    buf[s0 + i] += (noise - Math.floor(noise) - 0.5) * Math.sin(Math.PI * (i / len)) * a;
  }
};
const addThud = (s, a = 0.25, d = 0.22) => {
  const s0 = Math.floor(s * sr);
  for (let i = 0; i < Math.floor(d * sr) && s0 + i < n; i += 1) {
    const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * (95 - t * 160) * t) * Math.exp(-t * 18) * a;
  }
};
const addChime = (s, a = 0.15) => {
  [523.25, 659.25, 783.99].forEach((f, k) => {
    const s0 = Math.floor((s + k * 0.09) * sr);
    for (let i = 0; i < Math.floor(0.55 * sr) && s0 + i < n; i += 1) {
      const t = i / sr; buf[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5.2) * a;
    }
  });
};
cutTimes.forEach((t, i) => {
  if (i === 0) return;
  addWhoosh(Math.max(0, t - 0.08), 0.1, 0.22);
  if (i === 3 || i === 17) addChime(t, 0.15);
  else if (i === 4 || i === 7 || i === 10) addThud(t, 0.24, 0.2);
  else if (i === cutTimes.length - 1) addChime(t + 0.1, 0.18);
  else addPop(t, 460 + (i % 4) * 90, 0.14, 0.09);
});
const sfxWav = path.join(V6_DIR, 'sfx_25.wav');
const wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8);
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
fs.writeFileSync(sfxWav, wav);

execFileSync(FFMPEG, [
  '-y', '-i', merged, '-i', sfxWav,
  '-f', 'lavfi', '-i', `aevalsrc=0.042*sin(2*PI*110*t)+0.032*sin(2*PI*164.81*t)+0.025*sin(2*PI*220*t)+0.018*sin(2*PI*261.63*t)*sin(2*PI*0.09*t):s=48000:d=${acc.toFixed(3)}`,
  '-filter_complex', `[2:a]lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2).toFixed(3)}:d=2.0,volume=0.34[bg];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.68[sfx];[0:a][sfx][bg]amix=inputs=3:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
  '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
], { stdio: 'pipe' });

console.log('FINAL_25_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
