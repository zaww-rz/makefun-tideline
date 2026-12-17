// main.js — wiring: input, state screens, particles/floaters, shot staging,
// QA hooks. Rules live in logic.js, drawing in render.js.
import { createRun, clickAt, bank, hint, flicker, tick, snapshot, remaining } from './logic.js';
import { draw, PANELS, BUTTONS, MAP_CELL, W, H } from './render.js';
import { ensureAudio, setTideLevel, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const qa = params.get('qa') === '1';

let grades = {};
try { grades = JSON.parse(localStorage.getItem('tideline-grades') || '{}'); } catch { grades = {}; }
let run = createRun(shot ? 20 : 0); // Coral Bay · Tide 3 for staging
const view = {
  screen: shot ? 'playing' : 'menu', grades,
  particles: [], floaters: [], now: shot ? 1200 : performance.now(),
  shakeUntil: 0, flickerUntil: 0, counterPulse: 0,
};
window.__gameState = () => snapshot(run);
if (qa) window.__qa = {
  diffs: () => run.scene.diffs.map(d => ({ x: d.x, y: d.y, found: d.found, type: d.type })),
  panels: PANELS, buttons: BUTTONS,
};

function burst(x, y, color, n = 26, panel = -1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 0.02 + Math.random() * 0.10;
    view.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.05, life: 1, size: 3 + Math.random() * 5, color, panel });
  }
}
function floater(textStr, x, y, color = '#ffd166', size = 30, big = false) {
  view.floaters.push({ text: textStr, x, y, color, size, big, life: 1.6 });
}
function saveGrade() {
  if (run.grade) {
    grades[run.sceneIndex] = run.grade;
    try { localStorage.setItem('tideline-grades', JSON.stringify(grades)); } catch { /* private mode */ }
  }
}
function startScene(index) {
  run = createRun(((index % 72) + 72) % 72);
  view.screen = 'playing'; view.particles = []; view.floaters = [];
}

function handlePanelClick(nx, ny, panelIndex) {
  const res = clickAt(run, nx, ny);
  if (res.result === 'found') {
    sfx.found(run.streak);
    burst(res.diff.x, res.diff.y, '#06d6a0', 30);
    burst(res.diff.x, res.diff.y, '#ffd166', 14);
    const p = PANELS[panelIndex];
    floater(`+${res.gain}`, p.x + res.diff.x * p.w, p.y + res.diff.y * p.h - 44, '#06d6a0', 30, true);
    if (run.state === 'complete') { saveGrade(); sfx.win(); }
  } else if (res.result === 'false') {
    sfx.falseAlarm(); view.shakeUntil = view.now + 320;
    const p = PANELS[panelIndex];
    floater(res.burned > 0 ? `✗ UNBANKED −${res.burned} BURNED!` : '✗ FALSE ALARM — TIDE JUMPS!', p.x + nx * p.w, p.y + ny * p.h - 30, '#ff5d5d', 27, true);
    burst(nx, ny, '#ff5d5d', 18, panelIndex);
    if (run.state === 'gameover') sfx.lose();
  }
}
function doBank() {
  const res = bank(run);
  if (res.result === 'banked') {
    sfx.bank();
    floater(`🏦 BANKED +${res.amount}`, 170, 660, '#06d6a0', 36, true);
    for (let i = 0; i < 40; i++) view.particles.push({
      x: 0.5, y: 0.9, vx: (Math.random() - 0.5) * 0.16, vy: -Math.random() * 0.16,
      life: 1, size: 3 + Math.random() * 5, color: i % 2 ? '#ffd166' : '#06d6a0', panel: i % 2,
    });
  } else floater('NOTHING TO BANK YET', 170, 660, '#9fd8e8', 24, true);
}
function doHint() {
  const res = hint(run);
  if (res.result === 'hint') {
    sfx.hint();
    floater(res.tax > 0 ? `🔍 HINT −${res.tax} UNBANKED` : '🔍 HINT — QUADRANT PULSING', 640, 660, '#ffd166', 30, true);
  }
}
function doFlicker() {
  const res = flicker(run);
  if (res.result === 'flicker') { sfx.flicker(); view.flickerUntil = view.now + 1100; }
  else floater('FLICKER EMPTY', 837, 660, '#9fd8e8', 24, true);
}
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W;
  const y = (e.clientY - rect.top) / rect.height * H;
  if (view.screen === 'menu') { if (inRect(x, y, { x: 490, y: 548, w: 300, h: 66 })) { sfx.click(); startScene(0); } return; }
  if (view.screen === 'map') {
    const m = MAP_CELL;
    for (let i = 0; i < 72; i++) {
      const cx = m.x + (i % m.cols) * (m.w + m.gap), cy = m.y + Math.floor(i / m.cols) * (m.h + m.gap);
      if (inRect(x, y, { x: cx, y: cy, w: m.w, h: m.h })) { sfx.click(); startScene(i); return; }
    }
    view.screen = 'playing'; return;
  }
  if (run.state === 'complete') { startScene(run.sceneIndex + 1); return; }
  if (run.state === 'gameover') { startScene(run.sceneIndex); return; }
  if (run.state === 'paused') { run.state = 'playing'; return; }
  if (inRect(x, y, BUTTONS.bank)) return doBank();
  if (inRect(x, y, BUTTONS.hint)) return doHint();
  if (inRect(x, y, BUTTONS.flicker)) return doFlicker();
  if (inRect(x, y, BUTTONS.pause)) { run.state = 'paused'; return; }
  if (inRect(x, y, BUTTONS.map)) { view.screen = 'map'; return; }
  for (let i = 0; i < 2; i++) {
    const p = PANELS[i];
    if (inRect(x, y, p)) handlePanelClick((x - p.x) / p.w, (y - p.y) / p.h, i);
  }
});
window.addEventListener('keydown', e => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (k === 'b') doBank();
  else if (k === 'h') doHint();
  else if (k === 'f') doFlicker();
  else if (k === 'm') view.screen = view.screen === 'map' ? 'playing' : 'map';
  else if (k === 'p' || k === ' ') { if (run.state === 'playing') run.state = 'paused'; else if (run.state === 'paused') run.state = 'playing'; }
});

// ---- deterministic screenshot staging (?shot=cover|hint|bank|map) ----
function stageShot(name) {
  run = createRun(20); // Coral Bay · Tide 3 — bright, dense, readable
  view.screen = 'playing';
  const find = n => run.scene.diffs.slice(0, n).forEach(d => { d.found = true; });
  if (name === 'cover') {
    // Found set excludes the label forgery so no marker sits on shop-sign
    // lettering in the cover (signs must read whole at a glance).
    const picked = run.scene.diffs.filter(d => d.type !== 'label').slice(0, 5);
    picked.forEach(d => { d.found = true; });
    run.banked = 1200; run.unbanked = 1500; run.multiplier = 4; run.streak = 6; run.tide = 0.45;
    // Causal banner small and high, over the seam sky — never mid-scene.
    floater('COUNTER WENT UP!', 640, 152, '#ff5d5d', 26, true);
    const d = picked[1];
    floater('+400', PANELS[1].x + d.x * PANELS[1].w, PANELS[1].y + d.y * PANELS[1].h - 54, '#06d6a0', 25, true);
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2;
      view.particles.push({ x: d.x + Math.cos(a) * 0.045, y: d.y + Math.sin(a) * 0.045, vx: 0, vy: 0, life: 0.95, size: 4.5, color: i % 2 ? '#ffd166' : '#06d6a0', panel: -1 });
    }
    // A few big debris chunks the surge washed in, riding the foam line.
    for (let i = 0; i < 7; i++) view.particles.push({ x: 0.12 + i * 0.13, y: 0.545 + (i % 2) * 0.014, vx: 0, vy: 0, life: 1, size: 7, color: i % 2 ? '#c9a876' : '#ffffff', panel: -1 });
  } else if (name === 'hint') {
    find(3); run.banked = 800; run.unbanked = 600; run.multiplier = 2; run.tide = 0.34; run.hintsUsed = 1;
    const d = run.scene.diffs[5];
    run.hintQuadrant = { qx: d.x < 0.5 ? 0 : 1, qy: d.y < 0.5 ? 0 : 1, diff: d }; run.hintTimer = 99;
    floater('🔍 HINT −300 UNBANKED — WATCH THE QUADRANT', 640, 156, '#ffd166', 27, true);
  } else if (name === 'bank') {
    find(4); run.banked = 2700; run.unbanked = 0; run.multiplier = 1; run.tide = 0.38;
    floater('🏦 BANKED +1500', 640, 158, '#06d6a0', 36, true);
    floater('COUNTER WENT UP!', 640, 204, '#ff5d5d', 25, true);
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2;
      view.particles.push({ x: 0.5 + Math.cos(a) * (0.06 + (i % 5) * 0.03), y: 0.42 + Math.sin(a) * (0.05 + (i % 4) * 0.025), vx: 0, vy: 0, life: 0.95, size: 5, color: i % 3 ? '#ffd166' : '#06d6a0', panel: -1 });
    }
  } else if (name === 'map') {
    view.screen = 'map';
    view.grades = { 0: 'S', 1: 'A', 2: 'A', 3: 'B', 4: 'S', 5: 'B', 6: 'A', 7: 'C', 12: 'A', 18: 'B', 20: 'S' };
    find(2); run.banked = 1900; run.unbanked = 300; run.tide = 0.30;
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) {
    view.now = now;
    if (view.screen === 'playing') {
      for (const ev of tick(run, dt)) {
        if (ev.type === 'surge') {
          sfx.surge(); view.counterPulse = now + 900;
          floater('COUNTER WENT UP!', 640, 154, '#ff5d5d', 27, true);
          floater('🌊 the tide washed in a new forgery', 640, 194, '#bfeaff', 22, true);
          for (let i = 0; i < 22; i++) view.particles.push({
            x: Math.random(), y: 1 - run.tide, vx: (Math.random() - 0.5) * 0.05, vy: -Math.random() * 0.04,
            life: 1, size: 4 + Math.random() * 4, color: i % 2 ? '#ffffff' : '#c9a876', panel: -1,
          });
        }
        if (ev.type === 'drowned') sfx.lose();
      }
      setTideLevel(run.tide);
    }
    for (const pt of view.particles) { pt.x += pt.vx * dt * 3; pt.y += pt.vy * dt * 3; pt.vy += dt * 0.12; pt.life -= dt * 1.1; }
    view.particles = view.particles.filter(pt => pt.life > 0);
    for (const f of view.floaters) { f.y -= dt * 26; f.life -= dt; }
    view.floaters = view.floaters.filter(f => f.life > 0);
  }
  draw(ctx, run, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
