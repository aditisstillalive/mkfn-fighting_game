// Every sound is synthesised with Web Audio at run time (no sound files): thumps and cracks for
// hits sized by damage, a glassy clink for blocks, whooshes for swings, a tide rush for waves and
// a low boom for a K.O. The audio context starts on the first key or click, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let noiseBuffer = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, endFreq, duration, type, volume, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noise(duration, filterFreq, volume, type = 'lowpass', delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  src.stop(t + duration + 0.02);
}

/** Play the sounds for this frame's match events. */
export function playEvents(events) {
  if (!ctx || muted) return;
  for (const e of events) {
    if (e.type === 'hit' || e.type === 'throw') {
      const heavy = e.power >= 90;
      tone(heavy ? 120 : 190, 45, heavy ? 0.28 : 0.16, 'sine', heavy ? 0.8 : 0.55);
      noise(heavy ? 0.2 : 0.1, heavy ? 1800 : 3200, heavy ? 0.6 : 0.45);
      if (e.counter) tone(880, 660, 0.18, 'square', 0.12, 0.02);
    } else if (e.type === 'block') {
      tone(1400, 900, 0.12, 'triangle', 0.25);
      tone(2100, 1700, 0.08, 'sine', 0.15);
      noise(0.05, 5000, 0.15, 'highpass');
    } else if (e.type === 'armor') {
      tone(300, 200, 0.2, 'sawtooth', 0.2);
    } else if (e.type === 'swing') {
      if (e.sfx === 'super') {
        tone(110, 880, 0.5, 'sawtooth', 0.18);
        noise(0.6, 400, 0.3, 'bandpass', 0, 4000);
      } else noise(e.sfx === 'heavy' ? 0.18 : 0.1, e.sfx === 'heavy' ? 900 : 1600, 0.18, 'bandpass', 0, e.sfx === 'heavy' ? 2400 : 4200);
    } else if (e.type === 'cast') {
      noise(0.5, 300, 0.35, 'lowpass', 0, 1800);
    } else if (e.type === 'ko') {
      tone(90, 30, 1.2, 'sine', 0.9);
      noise(0.9, 600, 0.5, 'lowpass', 0, 80);
    } else if (e.type === 'fight') {
      tone(440, 440, 0.12, 'square', 0.12);
      tone(660, 660, 0.25, 'square', 0.12, 0.12);
    } else if (e.type === 'tech' || e.type === 'clash') {
      tone(1800, 1200, 0.15, 'triangle', 0.25);
    } else if (e.type === 'land' && e.hard) {
      noise(0.25, 400, 0.4);
    } else if (e.type === 'menu') {
      tone(e.ok ? 760 : 520, e.ok ? 990 : 520, 0.07, 'triangle', 0.18);
    }
  }
}
