// Audio: one job — tiny synthesized bleeps, no audio files, no network.
// Created lazily on first user gesture; silent until then.
let actx = null;
let muted = false;
export function setMuted(v) { muted = v; }
export function beep(freq = 660, dur = 0.09, type = 'sine', gain = 0.08) {
  if (muted) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch { /* audio is optional */ }
}
export function scanSound() { beep(880, 0.12, 'sine', 0.09); setTimeout(() => beep(1320, 0.14, 'sine', 0.07), 90); }
export function discoverSound() { beep(523, 0.1, 'triangle', 0.09); setTimeout(() => beep(659, 0.1, 'triangle', 0.09), 100); setTimeout(() => beep(784, 0.18, 'triangle', 0.09), 200); }
export function hitSound() { beep(140, 0.18, 'sawtooth', 0.08); }
