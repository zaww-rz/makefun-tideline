// logic.js — pure game rules (no DOM). The tide, the bank, the hint tax,
// the false-alarm penalty and the surge live here so test.mjs can prove them.
import { generateScene, makeSurgeDiff, mulberry32 } from './generator.js';

export const MAX_SURGE_DIFFS = 4; // tide can wash in at most 4 extra forgeries

export function createRun(sceneIndex) {
  const scene = generateScene(sceneIndex);
  return {
    state: 'playing', sceneIndex, scene,
    banked: 0, unbanked: 0, multiplier: 1, streak: 0,
    falseAlarms: 0, hintsUsed: 0, flickerCharges: 3, surges: 0,
    tide: 0.04 + scene.level * 0.03, elapsed: 0, surgeTimer: scene.surgeEvery,
    hintQuadrant: null, hintTimer: 0, message: '', grade: null,
    rng: mulberry32(0x5eed + sceneIndex * 977),
  };
}
export const remaining = run => run.scene.diffs.filter(d => !d.found).length;
export const foundCount = run => run.scene.diffs.filter(d => d.found).length;

// Real seconds until the tide reaches the top of the panel:
// (1 - tide) * scene duration, where a scene's full-rise duration is
// 1 / tideSpeed. The HUD countdown is this number, ticking 1:1 with
// the water — never a decorative clock.
export function tideSecondsLeft(run) {
  return Math.max(0, (1 - run.tide) / run.scene.tideSpeed);
}
export function formatTideClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Click at normalized panel coords (either panel maps to the same diffs).
export function clickAt(run, x, y) {
  if (run.state !== 'playing') return { result: 'ignored' };
  const hit = run.scene.diffs.find(d => !d.found && Math.hypot(d.x - x, (d.y - y) * 0.94) <= Math.max(d.r, 0.045));
  if (hit) {
    hit.found = true;
    run.streak += 1;
    run.multiplier = 1 + Math.min(7, Math.floor(run.streak / 2));
    const gain = 100 * run.multiplier;
    run.unbanked += gain;
    if (remaining(run) === 0) finishScene(run);
    return { result: 'found', diff: hit, gain };
  }
  // False alarm: the unbanked streak burns and the tide jumps.
  const burned = run.unbanked;
  run.unbanked = 0; run.streak = 0; run.multiplier = 1;
  run.falseAlarms += 1;
  run.tide = Math.min(1, run.tide + 0.07);
  if (run.tide >= 1) run.state = 'gameover';
  return { result: 'false', burned };
}

// BANK: lock the unbanked streak in before a mistake or the tide takes it.
export function bank(run) {
  if (run.state !== 'playing' || run.unbanked <= 0) return { result: 'empty', amount: 0 };
  const amount = run.unbanked;
  run.banked += amount; run.unbanked = 0; run.streak = 0; run.multiplier = 1;
  return { result: 'banked', amount };
}

// HINT: pulse the quadrant of a remaining forgery, tax = half the unbanked.
export function hint(run) {
  if (run.state !== 'playing') return { result: 'ignored' };
  const left = run.scene.diffs.filter(d => !d.found);
  if (!left.length) return { result: 'none' };
  const tax = Math.floor(run.unbanked / 2);
  run.unbanked -= tax; run.hintsUsed += 1;
  const d = left[Math.floor(run.rng() * left.length)];
  run.hintQuadrant = { qx: d.x < 0.5 ? 0 : 1, qy: d.y < 0.5 ? 0 : 1, diff: d };
  run.hintTimer = 2.6;
  return { result: 'hint', tax, quadrant: run.hintQuadrant };
}

// FLICKER: blink-comparator — briefly swap panels so changes flash. 3 charges.
export function flicker(run) {
  if (run.state !== 'playing' || run.flickerCharges <= 0) return { result: 'empty' };
  run.flickerCharges -= 1;
  return { result: 'flicker', charges: run.flickerCharges };
}

// One surge: the tide washes a NEW forgery in — the counter goes UP.
export function surge(run) {
  if (run.surges >= MAX_SURGE_DIFFS) return null;
  const diff = makeSurgeDiff(run.scene, run.rng);
  if (!diff) return null;
  run.surges += 1;
  run.tide = Math.min(1, run.tide + 0.03);
  return diff;
}

// Advance time: tide rises in both panels; surges arrive on schedule.
export function tick(run, dt) {
  if (run.state !== 'playing') return [];
  const events = [];
  run.elapsed += dt;
  run.tide += run.scene.tideSpeed * dt;
  if (run.hintTimer > 0) { run.hintTimer -= dt; if (run.hintTimer <= 0) run.hintQuadrant = null; }
  run.surgeTimer -= dt;
  if (run.surgeTimer <= 0) {
    run.surgeTimer = run.scene.surgeEvery;
    const diff = surge(run);
    if (diff) events.push({ type: 'surge', diff });
  }
  if (run.tide >= 1) { run.tide = 1; run.state = 'gameover'; events.push({ type: 'drowned' }); }
  return events;
}

export function gradeFor(run) {
  const score = run.banked + run.unbanked;
  const clean = run.falseAlarms === 0 && run.hintsUsed === 0;
  if (clean && run.tide < 0.55) return 'S';
  if (score >= 1400 && run.falseAlarms <= 1) return 'A';
  if (score >= 700) return 'B';
  return 'C';
}
function finishScene(run) {
  run.grade = gradeFor(run);
  run.state = 'complete';
}
export function snapshot(run) {
  return {
    state: run.state, sceneIndex: run.sceneIndex,
    found: foundCount(run), total: run.scene.diffs.length,
    remaining: remaining(run), banked: run.banked, unbanked: run.unbanked,
    multiplier: run.multiplier, tide: Math.round(run.tide * 1000) / 1000,
    falseAlarms: run.falseAlarms,
  };
}
