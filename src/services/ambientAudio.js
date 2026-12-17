let audioCtx = null;
let activeNodes = [];
let masterGain = null;

/**
 * Generates procedural focus soundscapes ('brown' | 'rain' | 'pulse') via Web Audio API.
 */
export function startAmbientSound(mode = 'brown') {
  stopAmbientSound();
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;

  audioCtx = new AudioContextClass();
  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(0.14, audioCtx.currentTime + 0.6);
  masterGain.connect(audioCtx.destination);

  if (mode === 'pulse') {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(174, audioCtx.currentTime);
    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.25, audioCtx.currentTime);
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(masterGain.gain);
    osc.connect(masterGain);
    osc.start();
    lfo.start();
    activeNodes.push(osc, lfo);
    return true;
  }

  // Noise buffer for brown noise or filtered rain
  const bufferSize = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i += 1) {
    const white = Math.random() * 2 - 1;
    if (mode === 'brown') {
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.2;
    } else {
      output[i] = white * 0.45;
    }
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = mode === 'rain' ? 'bandpass' : 'lowpass';
  filter.frequency.setValueAtTime(mode === 'rain' ? 1100 : 340, audioCtx.currentTime);

  noise.connect(filter);
  filter.connect(masterGain);
  noise.start();
  activeNodes.push(noise);
  return true;
}

export function stopAmbientSound() {
  activeNodes.forEach((node) => {
    try {
      node.stop();
      node.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
  });
  activeNodes = [];
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch {
      // Ignore close error
    }
    audioCtx = null;
  }
  masterGain = null;
}
