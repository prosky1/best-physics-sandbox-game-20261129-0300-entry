// Synthesized sound effects: thuds, creaks, balloon pops and a rocket roar.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, gain, freq) {
  if (!ctx || !master) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

export function playThud(strength) {
  const s = Math.min(1, strength / 500);
  tone(70 + s * 40, 0.12, 'sine', 0.5 * s + 0.1, 45);
  noiseBurst(0.08, 0.25 * s, 400);
}

export function playPop() {
  noiseBurst(0.06, 0.5, 2400);
  tone(500, 0.08, 'square', 0.15, 120);
}

export function playClick() {
  tone(880, 0.05, 'square', 0.08);
}

export function playIgnite() {
  noiseBurst(0.7, 0.5, 900);
  tone(90, 0.7, 'sawtooth', 0.2, 180);
}

export function playWin() {
  tone(523, 0.14, 'triangle', 0.25);
  setTimeout(() => tone(659, 0.14, 'triangle', 0.25), 120);
  setTimeout(() => tone(784, 0.22, 'triangle', 0.3), 240);
}
