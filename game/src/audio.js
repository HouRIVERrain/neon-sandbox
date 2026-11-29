// Small synthesized sound effects; the game ships no audio files.
let context = null;

export function unlockAudio() {
  if (context) return;
  try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { context = null; }
}

function tone(freq, duration, type = 'square', volume = 0.06, slide = 0) {
  if (!context) return;
  const start = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(35, freq + slide), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export const sfx = {
  place: () => tone(220, 0.07, 'triangle', 0.07, 80),
  bolt: () => tone(340, 0.08, 'square', 0.06, -80),
  launch: () => tone(160, 0.22, 'sawtooth', 0.08, 360),
  thud: (strength = 200) => tone(Math.max(55, 130 - strength / 30), 0.1, 'triangle', Math.min(0.11, strength / 5000), -35),
  collect: () => { tone(660, 0.12, 'sine', 0.08); setTimeout(() => tone(990, 0.16, 'sine', 0.07), 70); },
  erase: () => tone(180, 0.09, 'square', 0.05, -90),
};
