// audio.js — tiny synthesized feedback: a click for selection, a thud for
// a hit, a chime for a heal, a low toll when a unit falls. WebAudio only,
// created lazily on the first user gesture; M toggles mute.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  return ctx;
}

function tone(freq, dur, type, gain, slide) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || "square"; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.05, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}

export const sfx = {
  select() { tone(660, 0.06, "square", 0.03); },
  move() { tone(330, 0.08, "triangle", 0.05, 440); },
  hit() { tone(140, 0.14, "sawtooth", 0.07, 70); },
  crit() { tone(180, 0.2, "sawtooth", 0.09, 60); setTimeout(() => tone(900, 0.1, "square", 0.04), 30); },
  miss() { tone(500, 0.1, "sine", 0.05, 900); },
  heal() { tone(520, 0.16, "sine", 0.05, 780); },
  fall() { tone(220, 0.4, "triangle", 0.07, 55); },
  turn() { tone(440, 0.09, "square", 0.04); setTimeout(() => tone(587, 0.09, "square", 0.04), 90); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, "square", 0.05), i * 110)); },
  toggleMute() { muted = !muted; return muted; },
};
