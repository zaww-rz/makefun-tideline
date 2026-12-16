// audio.js — procedural WebAudio: no files, no network. Every sound is
// synthesized; the tide gets a soft filtered-noise wash that rises with it.
let ctx = null, master = null, tideGain = null;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Looping tide wash: filtered noise, gain follows the water level.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    tideGain = ctx.createGain(); tideGain.gain.value = 0.0;
    src.connect(filt).connect(tideGain).connect(master); src.start();
  } catch { ctx = null; }
}
export function setTideLevel(t) { if (tideGain) tideGain.gain.setTargetAtTime(0.015 + t * 0.06, ctx.currentTime, 0.4); }
function tone(freq, dur, type = 'sine', vol = 0.25, slide = 0, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
export const sfx = {
  found(streak = 0) { tone(660 + streak * 60, 0.18, 'triangle', 0.3); tone(990 + streak * 60, 0.24, 'sine', 0.22, 0, 0.07); },
  falseAlarm() { tone(180, 0.3, 'sawtooth', 0.18, -90); tone(120, 0.35, 'square', 0.1, -40, 0.05); },
  bank() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.24, 0, i * 0.06)); },
  hint() { tone(880, 0.15, 'sine', 0.18); tone(1175, 0.2, 'sine', 0.14, 0, 0.1); },
  surge() { tone(220, 0.6, 'sine', 0.3, 320); tone(110, 0.7, 'triangle', 0.22, 140, 0.05); },
  flicker() { tone(1400, 0.06, 'square', 0.08); tone(1400, 0.06, 'square', 0.08, 0, 0.12); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.26, 0, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.24, 0, i * 0.16)); },
  click() { tone(520, 0.07, 'triangle', 0.14); },
};
