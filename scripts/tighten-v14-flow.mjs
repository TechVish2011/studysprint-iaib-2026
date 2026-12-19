import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';

const AUD_DIR = path.resolve('scratch-approved-v11/audio');
const SRC_DIR = path.resolve('scratch-v13-latest-ui');
const V14_DIR = path.resolve('scratch-v14-tight');
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

fs.rmSync(V14_DIR, { recursive: true, force: true });
fs.mkdirSync(V14_DIR, { recursive: true });

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

// 1. Strip leading/trailing silence from every cached MP3 so there are NO hesitant pauses between sentences!
const tightSegs = [];
let acc = 0;
for (let i = 1; i <= 25; i += 1) {
  const id = String(i).padStart(2, '0');
  const rawMp3 = path.join(AUD_DIR, `b_${id}.mp3`);
  const cleanMp3 = path.join(V14_DIR, `a_${id}.wav`);
  execFileSync(FFMPEG, [
    '-y', '-i', rawMp3,
    '-af', 'silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.08,areverse',
    '-ar', '48000', '-ac', '2', cleanMp3,
  ], { stdio: 'pipe' });

  const audDur = probe(cleanMp3);
  const breath = i === 1 ? 0.14 : i === 25 ? 0.45 : 0.12;
  const targetDur = audDur + breath;

  const srcVid = path.join(SRC_DIR, `out_${id}.mp4`);
  const srcDur = probe(srcVid);
  const pts = (targetDur / srcDur).toFixed(6);
  const outSeg = path.join(V14_DIR, `s_${id}.mp4`);

  execFileSync(FFMPEG, [
    '-y', '-i', srcVid, '-i', cleanMp3,
    '-filter:v', `setpts=${pts}*PTS,fps=30,format=yuv420p`,
    '-af', `apad=whole_dur=${targetDur.toFixed(4)}`,
    '-t', targetDur.toFixed(4),
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', outSeg,
  ], { stdio: 'pipe' });

  tightSegs.push(outSeg);
  acc += probe(outSeg);
}

const ct = path.join(V14_DIR, 'concat.txt');
fs.writeFileSync(ct, tightSegs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
const merged = path.join(V14_DIR, 'merged.mp4');
execFileSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', ct, '-c', 'copy', merged], { stdio: 'pipe' });

// Clean warm broadcast EQ + gentle ambient bed (zero pop spam, zero hesitation!)
execFileSync(FFMPEG, [
  '-y', '-i', merged,
  '-f', 'lavfi', '-i', `aevalsrc=0.025*sin(2*PI*110*t)+0.018*sin(2*PI*164.81*t)+0.014*sin(2*PI*220*t):s=48000:d=${acc.toFixed(3)}`,
  '-filter_complex',
  `[0:a]highpass=f=85,equalizer=f=220:t=q:w=1.2:g=2.2,equalizer=f=3800:t=q:w=1.5:g=-1.8,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11[vo];` +
  `[1:a]lowpass=f=360,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0.5, acc - 2.0).toFixed(3)}:d=2.0,volume=0.14[bg];` +
  `[vo][bg]amix=inputs=2:duration=first:dropout_transition=0,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
  '-map', '0:v', '-map', '[aout]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
], { stdio: 'pipe' });

console.log('V14_TIGHT_DURATION:', acc.toFixed(2) + 's');
console.log('V14_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
