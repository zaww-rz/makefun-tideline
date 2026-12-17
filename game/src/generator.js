// generator.js — deterministic seeded scene generator.
// A scene is a list of harbor objects. The ALTERED panel is a clone of the
// ORIGINAL object list with exactly 8 registered forgeries applied, so the
// two panels can never differ anywhere else.
import { THEMES, LEVELS_PER_HARBOR, DIFFS_PER_SCENE } from './themes.js';

export const FORGERY_TYPES = [
  'missing', 'added', 'color', 'shifted', 'size', 'flipped', 'pattern',
  'count', 'rotation', 'shadow', 'label', 'crack', 'lit', 'trail',
]; // 14 forgery types

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedForScene(sceneIndex) { return (0x71de + sceneIndex * 2654435761) >>> 0; }

const KINDS = ['house','boat','lamp','crate','barrel','buoy','flag','sign','gull','lantern','awning','net','clock','chimney','sail','post','fishsign','lifering'];
const LABELS = ['FISH','TIDE','PORT','CAFE','FERRY','NETS','BAIT','PIER','SALT','BOATS','KELP','ROPE','HARBOR'];
// Only these four BIG shop signs carry lettering (one per panel quadrant of
// the skyline); every other object is identified by shape, not a tiny tag.
const SIGN_LABELS = ['CAFE', 'FERRY', 'KELP', 'HARBOR'];
const BOAT_COLORS = ['#e4572e', '#f2a03d', '#2a9d8f', '#d1495b', '#e9c46a'];
const COLORS = ['#e4572e','#f2a03d','#2a9d8f','#e9c46a','#d1495b','#4361ee','#7209b7','#06d6a0','#ef476f','#118ab2','#8ac926','#ff8c42'];

// Build one harbor scene: layered backdrop anchors + ~64 study-able objects
// spread over sky, rooftops, quay and water so the frame stays dense.
export function generateScene(sceneIndex) {
  const harbor = Math.floor(sceneIndex / LEVELS_PER_HARBOR) % THEMES.length;
  const level = sceneIndex % LEVELS_PER_HARBOR; // 0..5, tide level
  const theme = THEMES[harbor];
  const rng = mulberry32(seedForScene(sceneIndex));
  const objects = [];
  let id = 0;
  const add = (kind, x, y, w, h, extra = {}) => {
    const o = Object.assign({
      id: id++, kind, x, y, w, h,
      color: COLORS[Math.floor(rng() * COLORS.length)],
      color2: COLORS[Math.floor(rng() * COLORS.length)],
      pattern: Math.floor(rng() * 3), count: 2 + Math.floor(rng() * 4),
      flip: rng() < 0.5 ? 1 : -1, rot: 0, lit: rng() < 0.55,
      label: LABELS[Math.floor(rng() * LABELS.length)],
      shadow: true, crack: false, trail: false, seed: Math.floor(rng() * 1e9),
    }, extra);
    objects.push(o); return o;
  };

  // Sky band: BIG gulls, flags and distant sails — shapes a judge can
  // compare at a glance instead of confetti. Fewer, larger, spaced.
  for (let i = 0; i < 4; i++) add('gull', 0.06 + rng() * 0.82, 0.04 + rng() * 0.13, 0.10, 0.06);
  for (let i = 0; i < 5; i++) add('flag', 0.05 + i * 0.19 + rng() * 0.03, 0.08 + (i % 2) * 0.05 + rng() * 0.03, 0.085, 0.12);
  for (let i = 0; i < 2; i++) add('sail', 0.12 + rng() * 0.68, 0.18 + rng() * 0.05, 0.105, 0.16);

  // Rooftop / building band: tall varied silhouettes filling the skyline
  // (width follows the slot so neighbours never merge), FOUR big signs.
  const houses = 5 + Math.floor(rng() * 2);
  const slot = 0.94 / houses;
  for (let i = 0; i < houses; i++) {
    const hx = 0.03 + i * slot + rng() * 0.008;
    const hw = slot * (0.86 + rng() * 0.12), hh = 0.31 + rng() * 0.15;
    const hy = 0.58 - hh;
    add('house', hx, hy, hw, hh, { color: theme.walls[i % theme.walls.length], color2: theme.roofs[i % theme.roofs.length], count: 3 + Math.floor(rng() * 4) });
    add('chimney', hx + hw * (0.15 + rng() * 0.6), hy - 0.065, 0.05, 0.085);
    if (i < SIGN_LABELS.length) add('sign', hx + hw * 0.02, hy + hh * 0.28, hw * 0.96, hh * 0.24, { label: SIGN_LABELS[i] });
    if (rng() < 0.4) add('awning', hx + hw * 0.08, hy + hh * 0.56, hw * 0.84, 0.055);
    if (rng() < 0.35) add('clock', hx + hw * 0.60, hy + hh * 0.52, 0.075, 0.075);
    if (rng() < 0.5) add('lantern', hx + hw * (rng() < 0.5 ? 0.02 : 0.84), hy + hh * 0.60, 0.055, 0.085);
  }

  // Quay band: chunky props with air between them — readable at 50%.
  for (let i = 0; i < 4; i++) add('lamp', 0.07 + i * 0.28 + rng() * 0.06, 0.46 + rng() * 0.03, 0.065, 0.19);
  for (let i = 0; i < 6; i++) add(rng() < 0.55 ? 'crate' : 'barrel', 0.03 + rng() * 0.84, 0.585 + rng() * 0.04, 0.095, 0.10);
  for (let i = 0; i < 2; i++) add('net', 0.10 + rng() * 0.72, 0.555 + rng() * 0.03, 0.145, 0.115);
  for (let i = 0; i < 3; i++) add('post', 0.06 + i * 0.38 + rng() * 0.06, 0.59, 0.05, 0.15);
  for (let i = 0; i < 2; i++) add('lifering', 0.12 + rng() * 0.70, 0.555 + rng() * 0.04, 0.085, 0.085);
  for (let i = 0; i < 2; i++) add('fishsign', 0.12 + rng() * 0.62, 0.50 + rng() * 0.03, 0.165, 0.09);

  // Water band: THREE big bright boats own the band; buoys read as
  // chunky markers, not specks. The tide hunts these first.
  for (let i = 0; i < 3; i++) add('boat', 0.025 + i * 0.33 + rng() * 0.02, 0.70 + (i % 2) * 0.075 + rng() * 0.015, 0.275, 0.185,
    { color: BOAT_COLORS[(i + Math.floor(rng() * 2)) % BOAT_COLORS.length] });
  for (let i = 0; i < 5; i++) add('buoy', 0.05 + rng() * 0.85, 0.72 + rng() * 0.18, 0.072, 0.092);
  for (let i = 0; i < 2; i++) add('barrel', 0.08 + rng() * 0.78, 0.87 + rng() * 0.03, 0.075, 0.082);

  // Pick 8 forgery targets: spaced apart, off the edges, mixed heights so
  // some drown early and some stay dry — the core tide decision.
  const pool = objects.filter(o => o.x > 0.02 && o.x + o.w < 0.98 && o.y > 0.03 && o.y + o.h < 0.985);
  // Shuffle deterministically, then greedily keep spaced targets.
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const types = [...FORGERY_TYPES];
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  const chosen = [];
  for (const cand of pool) {
    if (chosen.length >= DIFFS_PER_SCENE) break;
    const cx = cand.x + cand.w / 2, cy = cand.y + cand.h / 2;
    if (chosen.every(c => Math.hypot(c.cx - cx, c.cy - cy) > 0.155)) chosen.push({ obj: cand, cx, cy });
  }
  // Fallback with a looser radius (should not trigger, but guarantees 8).
  for (const cand of pool) {
    if (chosen.length >= DIFFS_PER_SCENE) break;
    if (chosen.some(c => c.obj === cand)) continue;
    const cx = cand.x + cand.w / 2, cy = cand.y + cand.h / 2;
    if (chosen.every(c => Math.hypot(c.cx - cx, c.cy - cy) > 0.10)) chosen.push({ obj: cand, cx, cy });
  }

  // Constrained forgeries are only fair where their evidence is drawn:
  // 'label' on a big shop sign (the only lettering), 'count' on the three
  // kinds that carry big countable rivets (crate/barrel/buoy — houses and
  // boats stay clean, no pip noise), 'pattern' on a solid-bodied kind
  // (never a gull or a net). Steer each onto a suitable chosen object,
  // or swap it for an unused unconstrained type.
  const COUNTABLE = ['crate', 'barrel', 'buoy'];
  const PATTERNABLE = ['house', 'boat', 'crate', 'barrel', 'buoy', 'sign', 'awning', 'sail'];
  const fits = (type, kind) => type === 'label' ? kind === 'sign'
    : type === 'count' ? COUNTABLE.includes(kind)
    : type === 'pattern' ? PATTERNABLE.includes(kind) : true;
  for (const constrained of ['label', 'count', 'pattern']) {
    const at = types.slice(0, DIFFS_PER_SCENE).indexOf(constrained);
    if (at < 0 || !chosen[at] || fits(constrained, chosen[at].obj.kind)) continue;
    const swapAt = chosen.findIndex((c, j) => j !== at && fits(constrained, c.obj.kind) && fits(types[j], chosen[at].obj.kind));
    if (swapAt >= 0) [types[at], types[swapAt]] = [types[swapAt], types[at]];
    else types[at] = types.slice(DIFFS_PER_SCENE).find(t => !['label', 'count', 'pattern'].includes(t));
  }

  const altered = objects.map(o => ({ ...o }));
  const byId = new Map(altered.map(o => [o.id, o]));
  const diffs = chosen.map((c, i) => {
    const type = types[i % types.length];
    const target = byId.get(c.obj.id);
    const diff = { index: i, type, objectId: c.obj.id, x: c.cx, y: c.cy, r: Math.max(c.obj.w, c.obj.h) * 0.72 + 0.018, found: false };
    applyForgery(target, type, rng, altered, diff);
    return diff;
  });

  return {
    sceneIndex, harbor, level, theme,
    name: `${theme.name} · Tide ${level + 1}`,
    objects, altered, diffs,
    tideSpeed: 0.010 + level * 0.0035,      // fraction of panel per second
    surgeEvery: Math.max(14, 24 - level * 2), // seconds between surges
  };
}

function applyForgery(o, type, rng, altered, diff) {
  switch (type) {
    case 'missing': o.hidden = true; break;
    case 'added': {
      // A whole extra object appears only in the ALTERED panel, near the anchor.
      const extra = { ...o, id: 10000 + diff.index, x: clamp(o.x + 0.055, 0.02, 0.92), y: clamp(o.y + 0.01, 0.03, 0.93), seed: o.seed + 77 };
      altered.push(extra); diff.x = extra.x + extra.w / 2; diff.y = extra.y + extra.h / 2; diff.objectId = extra.id;
      break;
    }
    case 'color': o.color = COLORS[(COLORS.indexOf(o.color) + 5) % COLORS.length] || '#ff00aa'; if (!COLORS.includes(o.color)) o.color = '#d1495b'; break;
    case 'shifted': o.x = clamp(o.x + (o.x < 0.5 ? 0.035 : -0.035), 0.01, 0.95); diff.x = o.x + o.w / 2; break;
    case 'size': o.w *= 1.45; o.h *= 1.45; o.x -= o.w * 0.15; o.y -= o.h * 0.15; break;
    case 'flipped': o.flip = -o.flip; break;
    case 'pattern': o.pattern = (o.pattern + 1) % 3; break;
    case 'count': o.count = o.count >= 4 ? o.count - 2 : o.count + 2; break;
    case 'rotation': o.rot = (o.rot || 0) + 0.5; break;
    case 'shadow': o.shadow = false; break;
    case 'label': o.label = LABELS[(LABELS.indexOf(o.label) + 4) % LABELS.length]; break;
    case 'crack': o.crack = true; break;
    case 'lit': o.lit = !o.lit; break;
    case 'trail': o.trail = true; break;
  }
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// A surge forgery: one extra difference the tide washes in mid-scene.
export function makeSurgeDiff(scene, rng) {
  const used = new Set(scene.diffs.map(d => d.objectId));
  const cands = scene.objects.filter(o => !used.has(o.id) && o.x > 0.03 && o.x + o.w < 0.97 && o.y > 0.05 && o.y + o.h < 0.97
    && scene.diffs.every(d => Math.hypot(d.x - (o.x + o.w / 2), d.y - (o.y + o.h / 2)) > 0.14));
  if (!cands.length) return null;
  const o = cands[Math.floor(rng() * cands.length)];
  let type = FORGERY_TYPES[Math.floor(rng() * FORGERY_TYPES.length)];
  if (type === 'label' && o.kind !== 'sign') type = 'crack'; // lettering lives only on big signs
  if (type === 'count' && !['crate', 'barrel', 'buoy'].includes(o.kind)) type = 'crack'; // rivets likewise
  if (type === 'pattern' && !['house', 'boat', 'crate', 'barrel', 'buoy', 'sign', 'awning', 'sail'].includes(o.kind)) type = 'crack';
  const target = scene.altered.find(a => a.id === o.id);
  const diff = { index: scene.diffs.length, type, objectId: o.id, x: o.x + o.w / 2, y: o.y + o.h / 2, r: Math.max(o.w, o.h) * 0.72 + 0.018, found: false, surge: true };
  applyForgery(target, type, rng, scene.altered, diff);
  scene.diffs.push(diff);
  return diff;
}
