import { S } from './store.js';

// Sons sintetizados na hora (nada de arquivo de áudio), vibração e tela acesa.
let ctx = null, master = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { /* sem som */ }
}

const ready = () => S.settings.sound && ctx && ctx.state === 'running';

function tone(f, d, { type = 'sine', vol = 0.25, at = 0, slide = 0 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + d + 0.05);
}

function noise(d, { vol = 0.8, from = 2500, to = 60 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * d);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + d);
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0.05, { type: 'triangle', vol: 0.12 }); },
  tick(hi) { tone(hi ? 1500 : 1050, 0.03, { type: 'square', vol: 0.05 }); },
  strike() { tone(190, 0.38, { type: 'sawtooth', vol: 0.28, slide: -90 }); },
  good() { tone(880, 0.08, { type: 'triangle', vol: 0.18 }); tone(1320, 0.12, { type: 'triangle', vol: 0.16, at: 0.07 }); },
  boom() { noise(1.7); tone(70, 1.3, { type: 'sine', vol: 0.5, slide: -40 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.2, at: i * 0.11 })); },
  beep() { tone(880, 0.12, { vol: 0.2 }); },
  go() { tone(1320, 0.28, { vol: 0.25 }); },
  wrong() { tone(260, 0.18, { type: 'square', vol: 0.12, slide: -60 }); }
};

export function vibrate(p) {
  if (!S.settings.vibrate) return;
  try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignora */ }
}

let lock = null, want = false;
export async function keepAwake(on) {
  want = on;
  try {
    if (on && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch (e) { lock = null; }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && want && !lock) keepAwake(true);
  });
}
