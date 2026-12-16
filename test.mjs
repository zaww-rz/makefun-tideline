// test.mjs — proves the numbers on the cover: 72 scenes, 576 differences,
// 12 harbors, 14 forgery types, deterministic seeds, exactly 8 spaced
// mutations per scene, and the bank/hint/false-alarm/surge/tide rules.
import assert from 'node:assert/strict';
import { THEMES, SCENE_COUNT, TOTAL_DIFFS, DIFFS_PER_SCENE } from './game/src/themes.js';
import { generateScene, FORGERY_TYPES } from './game/src/generator.js';
import { createRun, clickAt, bank, hint, flicker, surge, tick, remaining, snapshot, tideSecondsLeft, formatTideClock } from './game/src/logic.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`ok ${passed} - ${name}`); };

check('cover numbers are real: 72 scenes / 576 differences / 12 harbors / 14 forgery types', () => {
  assert.equal(SCENE_COUNT, 72);
  assert.equal(TOTAL_DIFFS, 576);
  assert.equal(THEMES.length, 12);
  assert.equal(FORGERY_TYPES.length, 14);
  assert.equal(new Set(FORGERY_TYPES).size, 14);
});

check('every one of the 72 scenes has exactly 8 registered, spaced, in-frame diffs', () => {
  let total = 0;
  const typesSeen = new Set();
  for (let i = 0; i < 72; i++) {
    const s = generateScene(i);
    assert.equal(s.diffs.length, DIFFS_PER_SCENE, `scene ${i}`);
    assert.ok(s.objects.length >= 55, `scene ${i} dense (${s.objects.length} objects)`);
    for (const d of s.diffs) {
      typesSeen.add(d.type);
      assert.ok(FORGERY_TYPES.includes(d.type));
      assert.ok(d.x > 0.01 && d.x < 0.99 && d.y > 0.01 && d.y < 0.99, `scene ${i} diff in frame`);
    }
    for (let a = 0; a < s.diffs.length; a++) for (let b = a + 1; b < s.diffs.length; b++) {
      const dist = Math.hypot(s.diffs[a].x - s.diffs[b].x, s.diffs[a].y - s.diffs[b].y);
      assert.ok(dist > 0.09, `scene ${i} diffs ${a}/${b} do not overlap (${dist.toFixed(3)})`);
    }
    total += s.diffs.length;
  }
  assert.equal(total, 576);
  assert.equal(typesSeen.size, 14, 'all 14 forgery types actually appear');
});

check('altered panel differs from original ONLY at the 8 registered forgeries', () => {
  for (const i of [0, 7, 20, 41, 71]) {
    const s = generateScene(i);
    const diffIds = new Set(s.diffs.map(d => d.objectId));
    const orig = new Map(s.objects.map(o => [o.id, JSON.stringify(o)]));
    let changed = 0;
    for (const o of s.altered) {
      if (!orig.has(o.id)) { assert.ok(diffIds.has(o.id), 'added object is registered'); changed++; continue; }
      if (orig.get(o.id) !== JSON.stringify(o)) { assert.ok(diffIds.has(o.id), `scene ${i} unregistered change on ${o.id}`); changed++; }
    }
    assert.equal(changed, 8, `scene ${i} exactly 8 mutations`);
  }
});

check('seeds are deterministic: same scene index, identical scene', () => {
  for (const i of [0, 13, 20, 55, 71]) {
    const a = generateScene(i), b = generateScene(i);
    assert.equal(JSON.stringify(a.objects), JSON.stringify(b.objects));
    assert.equal(JSON.stringify(a.diffs), JSON.stringify(b.diffs));
  }
  assert.notEqual(JSON.stringify(generateScene(0).diffs), JSON.stringify(generateScene(1).diffs));
});

check('finding diffs: counter drops, unbanked + multiplier rise, scene completes with a grade', () => {
  const run = createRun(20);
  assert.equal(remaining(run), 8);
  for (const d of [...run.scene.diffs]) {
    const before = remaining(run);
    const res = clickAt(run, d.x, d.y);
    assert.equal(res.result, 'found');
    assert.equal(remaining(run), before - 1);
  }
  assert.equal(run.state, 'complete');
  assert.ok(['S', 'A', 'B', 'C'].includes(run.grade));
  assert.ok(run.unbanked > 800 && run.multiplier > 1);
});

check('BANK locks unbanked in and resets the multiplier', () => {
  const run = createRun(3);
  const d = run.scene.diffs[0];
  clickAt(run, d.x, d.y);
  const held = run.unbanked;
  assert.ok(held > 0);
  const res = bank(run);
  assert.equal(res.amount, held);
  assert.equal(run.banked, held);
  assert.equal(run.unbanked, 0);
  assert.equal(run.multiplier, 1);
  assert.equal(bank(run).result, 'empty');
});

check('HINT pulses a quadrant and taxes exactly half the unbanked', () => {
  const run = createRun(5);
  clickAt(run, run.scene.diffs[0].x, run.scene.diffs[0].y);
  clickAt(run, run.scene.diffs[1].x, run.scene.diffs[1].y);
  const before = run.unbanked;
  const res = hint(run);
  assert.equal(res.result, 'hint');
  assert.equal(res.tax, Math.floor(before / 2));
  assert.equal(run.unbanked, before - res.tax);
  assert.ok(run.hintQuadrant && [0, 1].includes(run.hintQuadrant.qx));
});

check('false alarm burns unbanked, resets multiplier, and the tide jumps', () => {
  const run = createRun(9);
  clickAt(run, run.scene.diffs[0].x, run.scene.diffs[0].y);
  const tideBefore = run.tide;
  // Find a point far from every diff.
  let px = 0.5, py = 0.5;
  outer: for (let gx = 0.05; gx < 1; gx += 0.05) for (let gy = 0.05; gy < 1; gy += 0.05) {
    if (run.scene.diffs.every(d => Math.hypot(d.x - gx, d.y - gy) > 0.12)) { px = gx; py = gy; break outer; }
  }
  const res = clickAt(run, px, py);
  assert.equal(res.result, 'false');
  assert.equal(run.unbanked, 0);
  assert.equal(run.multiplier, 1);
  assert.equal(run.falseAlarms, 1);
  assert.ok(run.tide > tideBefore + 0.05);
});

check('surge washes in a NEW forgery: the counter goes UP', () => {
  const run = createRun(20);
  clickAt(run, run.scene.diffs[0].x, run.scene.diffs[0].y);
  assert.equal(remaining(run), 7);
  const diff = surge(run);
  assert.ok(diff, 'surge produced a diff');
  assert.equal(remaining(run), 8, 'counter went up');
  assert.equal(run.scene.diffs.length, 9);
  // The new forgery is findable like any other.
  assert.equal(clickAt(run, diff.x, diff.y).result, 'found');
});

check('tide rises with time, surges fire on schedule, drowning ends the scene', () => {
  const run = createRun(0);
  const t0 = run.tide;
  tick(run, 5);
  assert.ok(run.tide > t0, 'tide rose');
  const events = tick(run, run.scene.surgeEvery + 1);
  assert.ok(events.some(e => e.type === 'surge'), 'scheduled surge fired');
  run.tide = 0.999;
  tick(run, 5);
  assert.equal(run.state, 'gameover');
  // HUD countdown is real: (1 - tide) * full-rise duration (1/tideSpeed),
  // ticking 1:1 with the water, formatted m:ss, red zone under 30s.
  const staged = createRun(20); // Coral Bay · Tide 3, tideSpeed 0.017/s
  staged.tide = 0.45; // cover staging
  assert.ok(Math.abs(tideSecondsLeft(staged) - 0.55 / 0.017) < 1e-9);
  assert.equal(formatTideClock(tideSecondsLeft(staged)), '0:33');
  const before = tideSecondsLeft(staged);
  tick(staged, 3);
  assert.ok(Math.abs((before - tideSecondsLeft(staged)) - 3) < 0.01, 'countdown ticks 1:1 with real time');
  staged.tide = 0.95;
  assert.ok(tideSecondsLeft(staged) < 30, 'under-30s red zone reachable');
  assert.equal(formatTideClock(tideSecondsLeft(staged)), '0:03');
  staged.tide = 1;
  assert.equal(tideSecondsLeft(staged), 0);
  assert.equal(formatTideClock(0), '0:00');
  assert.equal(formatTideClock(97), '1:37');
});

check('FLICKER has exactly 3 charges per scene', () => {
  const run = createRun(1);
  assert.equal(flicker(run).result, 'flicker');
  assert.equal(flicker(run).result, 'flicker');
  assert.equal(flicker(run).result, 'flicker');
  assert.equal(flicker(run).result, 'empty');
});

check('snapshot exposes the read-only state contract', () => {
  const run = createRun(20);
  const s = snapshot(run);
  assert.deepEqual(Object.keys(s).sort(),
    ['banked', 'falseAlarms', 'found', 'multiplier', 'remaining', 'sceneIndex', 'state', 'tide', 'total', 'unbanked']);
  assert.equal(s.total, 8); assert.equal(s.remaining, 8); assert.equal(s.state, 'playing');
});

console.log(`\n${passed}/${passed} tests passed — TIDELINE numbers verified.`);
