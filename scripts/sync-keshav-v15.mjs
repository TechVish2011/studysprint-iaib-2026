import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffmpeg.exe';
const FFPROBE = 'C:\\Users\\Vishnu\\AppData\\Local\\Programs\\FFmpeg\\bin\\ffprobe.exe';

const V15_RENDER = path.resolve('scratch-v15-avatar/render');
const MERGED_VID = path.join(V15_RENDER, 'merged.mp4');
const KESHAV_MP3 = path.resolve('scratch-v15-avatar/keshav_v15.mp3');
const SFX_DIR = 'C:\\Users\\Vishnu\\Desktop\\Animator setup\\assets\\sfx';
const OUT_MP4 = path.resolve('output/studysprint-showcase.mp4');

const probe = (f) =>
  parseFloat(
    execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', f], {
      encoding: 'utf8',
    }).trim()
  );

const vidDur = probe(MERGED_VID);
const audDur = probe(KESHAV_MP3);
const scale = audDur / vidDur;
console.log(`VID: ${vidDur.toFixed(2)}s | KESHAV MP3: ${audDur.toFixed(2)}s | SCALE: ${scale.toFixed(5)}x`);

const SFX_LIST = [
  'vine_boom.wav', 'glitch.wav', 'bonk.wav', 'whoosh.wav', 'soft_impact.wav',
  'impact.wav', 'ui_click.wav', 'impact.wav', 'glitch.wav', 'whoosh.wav',
  'usb_snap.wav', 'ui_click.wav', 'scan_sweep.wav', 'soft_impact.wav', 'bonk.wav',
  'spark.wav', 'whoosh.wav', 'vine_boom.wav', 'ui_click.wav', 'scan_sweep.wav',
  'ding.wav', 'shimmer.wav', 'spark.wav', 'soft_impact.wav', 'chime.wav',
];

// Read exact original cut times from V15 segment files
const cutTimes = [];
let acc = 0;
for (let i = 1; i <= 25; i += 1) {
  const seg = path.join(V15_RENDER, `s_${String(i).padStart(2, '0')}.mp4`);
  cutTimes.push(acc * scale);
  acc += probe(seg);
}

const inputs = ['-y', '-i', MERGED_VID, '-i', KESHAV_MP3];
const filterParts = [];
const sfxLabels = [];
let idx = 2;
for (let i = 0; i < SFX_LIST.length; i += 1) {
  const sf = path.join(SFX_DIR, SFX_LIST[i]);
  if (!fs.existsSync(sf)) continue;
  inputs.push('-i', sf);
  const delayMs = Math.max(0, Math.round((cutTimes[i] + (i === 0 ? 0.02 : 0)) * 1000));
  const vol = ['vine_boom.wav', 'impact.wav', 'bonk.wav'].includes(SFX_LIST[i]) ? '0.30' : '0.24';
  filterParts.push(`[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${vol},adelay=${delayMs}|${delayMs}[sx${idx}]`);
  sfxLabels.push(`[sx${idx}]`);
  idx += 1;
}

const filterGraph = [
  `[0:v]setpts=${scale.toFixed(6)}*PTS,fps=30,format=yuv420p[vout]`,
  `[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,equalizer=f=220:t=q:w=1.2:g=1.8,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=120,loudnorm=I=-15:TP=-1.2:LRA=10[vo]`,
  ...filterParts,
  `${sfxLabels.join('')}amix=inputs=${sfxLabels.length}:normalize=0:dropout_transition=0[sfxbus]`,
  `[vo][sfxbus]amix=inputs=2:duration=first:normalize=0:dropout_transition=0,alimiter=limit=0.95,aformat=channel_layouts=stereo:sample_rates=48000[aout]`,
].join(';');

execFileSync(FFMPEG, [
  ...inputs,
  '-filter_complex', filterGraph,
  '-map', '[vout]', '-map', '[aout]',
  '-t', audDur.toFixed(4),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-r', '30',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', OUT_MP4,
], { stdio: 'pipe' });

console.log('KESHAV_V15_FFPROBE:', execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels:format=duration,size', '-of', 'json', OUT_MP4], { encoding: 'utf8' }));
