// All sound is synthesized with WebAudio — no audio files. A soft pad chord
// under the dusk, footsteps, gem chimes, the key's bright clink, a wisp's
// cold sigh and the moon gate's opening arpeggio.
let ctx = null, master = null, muted = false, padTimer = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startPad();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function startPad() {
  const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 220, 329.6]];
  let i = 0;
  const play = () => { chords[i++ % chords.length].forEach((f) => tone(f, 4.6, 'triangle', 0.028)); };
  play();
  padTimer = setInterval(play, 4200);
}
export const sfx = {
  step: () => tone(140 + Math.random() * 40, 0.07, 'triangle', 0.045, 90),
  bump: () => tone(90, 0.09, 'square', 0.05, 60),
  gem: (n = 0) => { tone(880 + n * 110, 0.35, 'sine', 0.14); tone(1320 + n * 110, 0.4, 'sine', 0.07, null, 0.06); },
  key: () => { tone(1568, 0.25, 'triangle', 0.15); tone(2093, 0.4, 'triangle', 0.12, null, 0.09); },
  locked: () => { tone(196, 0.16, 'square', 0.07); tone(185, 0.22, 'square', 0.07, null, 0.13); },
  wisp: () => tone(620, 0.55, 'sine', 0.16, 180),
  hint: () => tone(1046, 0.3, 'sine', 0.08, 1568),
  gate: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 0.6, 'triangle', 0.14, null, i * 0.11)),
  win: () => [392, 523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.8, 'triangle', 0.15, null, i * 0.14)),
  click: () => tone(660, 0.08, 'triangle', 0.08),
};
