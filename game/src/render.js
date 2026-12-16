// render.js — canvas drawing: dense layered harbor panels, rising tide with
// foam line, paired markers, HUD, banner, buttons, map and overlays.
import { mulberry32 } from './generator.js';
import { remaining, foundCount, tideSecondsLeft, formatTideClock } from './logic.js';

export const W = 1280, H = 800;
export const PANELS = [
  { x: 20, y: 124, w: 612, h: 548, label: 'ORIGINAL' },
  { x: 648, y: 124, w: 612, h: 548, label: 'ALTERED' },
];
export const BUTTONS = {
  bank:    { x: 20,  y: 690, w: 300, h: 58 },
  hint:    { x: 336, y: 690, w: 360, h: 58 },
  flicker: { x: 712, y: 690, w: 250, h: 58 },
  pause:   { x: 978, y: 690, w: 132, h: 58 },
  map:     { x: 1126, y: 690, w: 134, h: 58 },
};
const INK = '#10222e', PAPER = '#fdf6e3';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
// Lift a hex colour toward white by `amt` (0..1) — brightens theme seas
// while keeping each harbor's hue.
function mixWhite(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = v => Math.round(v + (255 - v) * amt);
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
function text(c, s, x, y, size, color, align = 'left', weight = 800) {
  c.fillStyle = color; c.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}

export function draw(c, run, view) {
  c.fillStyle = '#0b1c28'; c.fillRect(0, 0, W, H);
  drawHud(c, run, view);
  drawBanner(c, run, view);
  const swap = view.flickerUntil > view.now && Math.floor(view.now / 140) % 2 === 0;
  for (let i = 0; i < 2; i++) {
    const objects = (i === 1) !== swap ? run.scene.altered : run.scene.objects;
    drawPanel(c, run, view, PANELS[i], objects, i);
  }
  drawBottom(c, run, view);
  drawFloaters(c, view);
  if (view.screen === 'menu') drawMenu(c, run, view);
  if (view.screen === 'map') drawMap(c, run, view);
  if (run.state === 'paused') overlay(c, 'PAUSED', 'The tide waits for no one — except now.', 'Click or press P to resume');
  if (run.state === 'complete') drawComplete(c, run);
  if (run.state === 'gameover') overlay(c, 'THE TIDE TOOK IT', `${foundCount(run)} of ${run.scene.diffs.length} forgeries found before the water closed over.`, 'Click to retry this harbor');
}

function drawHud(c, run, view) {
  const g = c.createLinearGradient(0, 0, 0, 78);
  g.addColorStop(0, '#14324a'); g.addColorStop(1, '#0d2436');
  c.fillStyle = g; c.fillRect(0, 0, W, 78);
  text(c, '🌊 TIDELINE', 24, 30, 34, '#ffd166');
  text(c, run.scene.name.toUpperCase(), 26, 60, 15, '#9fd8e8', 'left', 700);
  // Explicit tide countdown in the empty header space: real seconds
  // until full tide, red under 30s — pressure you can read, not guess.
  const secsLeft = tideSecondsLeft(run);
  const urgent = secsLeft < 30;
  rr(c, 268, 14, 232, 50, 12);
  c.fillStyle = urgent ? '#7a1f2b' : '#0d3a52'; c.fill();
  c.strokeStyle = urgent ? '#ff5d5d' : '#37b6d9'; c.lineWidth = 2.4; c.stroke();
  text(c, `🌊 TIDE ${formatTideClock(secsLeft)}`, 384, 40, 32, urgent ? '#ff8a8a' : '#bfeaff', 'center', 900);
  // Big remaining counter + pips — the brief, readable at a glance.
  const left = remaining(run);
  const pulse = view.counterPulse > view.now ? 1 + 0.18 * Math.sin((view.counterPulse - view.now) / 90) : 1;
  c.save(); c.translate(640, 34); c.scale(pulse, pulse);
  text(c, `${left} LEFT`, 0, 0, 46, left <= 3 ? '#ff8c42' : '#ffffff', 'center', 900);
  c.restore();
  const total = run.scene.diffs.length;
  for (let i = 0; i < total; i++) {
    const px = 640 + (i - (total - 1) / 2) * 22;
    c.beginPath(); c.arc(px, 66, 7, 0, 7);
    c.fillStyle = i < foundCount(run) ? '#06d6a0' : 'rgba(255,255,255,.22)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.stroke();
  }
  text(c, 'BANKED', 900, 20, 14, '#9fd8e8', 'center', 700);
  text(c, String(run.banked), 900, 48, 32, '#06d6a0', 'center', 900);
  text(c, 'UNBANKED', 1064, 20, 14, '#9fd8e8', 'center', 700);
  text(c, String(run.unbanked), 1064, 48, 32, run.unbanked > 0 ? '#ffd166' : '#5a7a8a', 'center', 900);
  // Multiplier badge
  rr(c, 1160, 14, 96, 50, 12); c.fillStyle = run.multiplier > 1 ? '#e4572e' : '#23465e'; c.fill();
  text(c, `×${run.multiplier}`, 1208, 40, 32, '#ffffff', 'center', 900);
}

function drawBanner(c, run, view) {
  const g = c.createLinearGradient(0, 78, W, 78);
  g.addColorStop(0, '#e4572e'); g.addColorStop(0.55, '#f2a03d'); g.addColorStop(1, '#e4572e');
  c.fillStyle = g; c.fillRect(0, 78, W, 38);
  text(c, 'THE TIDE COVERS WHAT YOU MISS!', 640, 98, 27, '#ffffff', 'center', 900);
  text(c, '⚠', 330, 98, 24, '#ffffff', 'center');
  text(c, '⚠', 950, 98, 24, '#ffffff', 'center');
}

function drawBottom(c, run, view) {
  const b = BUTTONS;
  const bankReady = run.unbanked > 0;
  button(c, b.bank, bankReady ? `🏦 BANK +${run.unbanked}` : '🏦 BANK', bankReady ? '#06d6a0' : '#23465e', bankReady ? '#06281e' : '#7fa3b5', bankReady && Math.sin(view.now / 160) > -0.2);
  button(c, b.hint, '🔍 HINT −½ UNBANKED', '#4361ee', '#ffffff', false);
  button(c, b.flicker, `⚡ FLICKER ×${run.flickerCharges}`, run.flickerCharges > 0 ? '#7209b7' : '#23465e', '#ffffff', false);
  button(c, b.pause, '⏸ PAUSE', '#23465e', '#cfe8f2', false);
  button(c, b.map, '🗺 MAP', '#23465e', '#cfe8f2', false);
  text(c, '72 SCENES · 576 DIFFERENCES · 12 HARBORS · 14 FORGERY TYPES', 640, 772, 22, '#ffd166', 'center', 900);
}
function button(c, r, label, bg, fg, glow) {
  if (glow) { c.save(); c.shadowColor = bg; c.shadowBlur = 22; }
  rr(c, r.x, r.y, r.w, r.h, 14); c.fillStyle = bg; c.fill();
  if (glow) c.restore();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.stroke();
  text(c, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 24, fg, 'center', 900);
}

// ---------- one panel ----------
function drawPanel(c, run, view, p, objects, panelIndex) {
  const shake = view.shakeUntil > view.now ? (Math.random() - 0.5) * 6 : 0;
  c.save();
  rr(c, p.x, p.y, p.w, p.h, 16); c.clip();
  c.translate(shake, shake * 0.6);
  drawBackdrop(c, run, p, view.now);
  const sorted = [...objects].filter(o => !o.hidden).sort((a, b2) => a.y - b2.y);
  for (const o of sorted) drawObject(c, p, o, view.now);
  drawForeground(c, run, p);
  drawTide(c, run, p, view.now);
  // Hint quadrant pulse on both panels.
  if (run.hintQuadrant) {
    const q = run.hintQuadrant, a = 0.16 + 0.13 * Math.sin(view.now / 130);
    c.fillStyle = `rgba(255,209,102,${a})`;
    c.fillRect(p.x + q.qx * p.w / 2, p.y + q.qy * p.h / 2, p.w / 2, p.h / 2);
    c.strokeStyle = '#ffd166'; c.lineWidth = 4; c.setLineDash([14, 10]);
    c.strokeRect(p.x + q.qx * p.w / 2 + 4, p.y + q.qy * p.h / 2 + 4, p.w / 2 - 8, p.h / 2 - 8);
    c.setLineDash([]);
  }
  // Paired markers: ring + check on BOTH panels for every found forgery.
  for (const d of run.scene.diffs) if (d.found) drawMarker(c, p.x + d.x * p.w, p.y + d.y * p.h, Math.min(28, Math.max(20, d.r * p.w * 0.38)));
  drawParticles(c, view, p, panelIndex);
  c.restore();
  // Frame + label tab
  rr(c, p.x, p.y, p.w, p.h, 16); c.strokeStyle = '#ffd166'; c.lineWidth = 3; c.stroke();
  rr(c, p.x + 14, p.y + 10, 168, 36, 10); c.fillStyle = panelIndex === 0 ? '#14324a' : '#7a1f2b'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.stroke();
  text(c, p.label, p.x + 98, p.y + 29, 21, '#ffffff', 'center', 900);
  // Tide gauge on the outer edge
  const gx = panelIndex === 0 ? p.x + p.w - 16 : p.x + 6;
  rr(c, gx, p.y + 56, 10, p.h - 76, 5); c.fillStyle = 'rgba(10,30,45,.55)'; c.fill();
  const th = (p.h - 76) * run.tide;
  rr(c, gx, p.y + 56 + (p.h - 76) - th, 10, th, 5); c.fillStyle = '#37b6d9'; c.fill();
}

function drawBackdrop(c, run, p, now) {
  const t = run.scene.theme;
  const sky = c.createLinearGradient(0, p.y, 0, p.y + p.h * 0.68);
  sky.addColorStop(0, t.sky[0]); sky.addColorStop(0.6, t.sky[1]); sky.addColorStop(1, t.sky[2]);
  c.fillStyle = sky; c.fillRect(p.x, p.y, p.w, p.h * 0.70);
  const rng = mulberry32(run.sceneIndex * 31 + 7);
  // Sun / moon with halo
  const sx = p.x + p.w * 0.82, sy = p.y + p.h * t.sunY;
  const halo = c.createRadialGradient(sx, sy, 4, sx, sy, 90);
  halo.addColorStop(0, t.sun); halo.addColorStop(0.35, t.sun + '88'); halo.addColorStop(1, 'transparent');
  c.fillStyle = halo; c.fillRect(sx - 95, sy - 95, 190, 190);
  c.beginPath(); c.arc(sx, sy, 26, 0, 7); c.fillStyle = t.sun; c.fill();
  // Clouds (few, soft — sky objects must stay comparable)
  c.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 4; i++) {
    const cx = p.x + rng() * p.w, cy = p.y + 18 + rng() * p.h * 0.20, s = 16 + rng() * 26;
    for (const [dx, dy, r] of [[0, 0, 1], [-0.9, 0.25, 0.7], [0.9, 0.25, 0.75], [0.2, -0.4, 0.8]]) {
      c.beginPath(); c.ellipse(cx + dx * s, cy + dy * s * 0.5, s * r, s * r * 0.45, 0, 0, 7); c.fill();
    }
  }
  // Distant hills + lighthouse silhouette
  c.fillStyle = t.hill;
  c.beginPath(); c.moveTo(p.x, p.y + p.h * 0.58);
  for (let i = 0; i <= 8; i++) c.lineTo(p.x + (i / 8) * p.w, p.y + p.h * (0.44 + 0.10 * Math.abs(Math.sin(i * 1.7 + run.sceneIndex))));
  c.lineTo(p.x + p.w, p.y + p.h * 0.58); c.closePath(); c.fill();
  const lx = p.x + p.w * 0.07, ly = p.y + p.h * 0.30;
  c.fillStyle = '#f4f1de'; c.fillRect(lx, ly, 20, p.h * 0.28);
  c.fillStyle = '#d1495b';
  for (let i = 0; i < 3; i++) c.fillRect(lx, ly + 18 + i * 44, 20, 20);
  c.fillStyle = INK; c.fillRect(lx - 3, ly - 14, 26, 16);
  c.fillStyle = 'rgba(255,240,170,.35)';
  c.beginPath(); c.moveTo(lx + 10, ly - 6); c.lineTo(lx + 190, ly + 26 + Math.sin(now / 900) * 12); c.lineTo(lx + 190, ly + 66); c.closePath(); c.fill();
  // Quay planks (sparse lines — props on top must read first)
  c.fillStyle = '#9a7852'; c.fillRect(p.x, p.y + p.h * 0.585, p.w, p.h * 0.115);
  c.strokeStyle = 'rgba(60,40,20,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(p.x, p.y + p.h * (0.585 + i * 0.029)); c.lineTo(p.x + p.w, p.y + p.h * (0.585 + i * 0.029)); c.stroke(); }
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(p.x + i * p.w / 8, p.y + p.h * 0.585); c.lineTo(p.x + i * p.w / 8 - 14, p.y + p.h * 0.70); c.stroke(); }
  // Sea: theme hue lifted toward bright teal so hulls/buoys/markers pop
  // instead of sinking into a dark-blue band.
  const sea = c.createLinearGradient(0, p.y + p.h * 0.70, 0, p.y + p.h);
  sea.addColorStop(0, mixWhite(t.sea, 0.42)); sea.addColorStop(1, mixWhite(t.deep, 0.22));
  c.fillStyle = sea; c.fillRect(p.x, p.y + p.h * 0.70, p.w, p.h * 0.30);
  // Broad foam-capped wave strokes + sun glitter: bright, chunky, sparse.
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3.4; c.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const wx = p.x + rng() * p.w, wy = p.y + p.h * (0.72 + rng() * 0.26), wl = 26 + rng() * 52;
    c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + wl / 2, wy - 5, wx + wl, wy); c.stroke();
  }
  c.lineCap = 'butt';
  c.fillStyle = 'rgba(70,50,32,.38)';
  for (let i = 0; i < 5; i++) c.fillRect(p.x + (i / 5 + 0.05) * p.w, p.y + p.h * 0.70, 8, p.h * 0.30);
  c.fillStyle = 'rgba(255,244,200,.55)';
  for (let i = 0; i < 34; i++) {
    const gy = p.y + p.h * (0.72 + rng() * 0.26);
    c.fillRect(p.x + p.w * (0.70 + rng() * 0.24), gy, 12 + rng() * 34, 4);
  }
  // ONE bunting string, big flags, hugging the top edge so it never
  // collides with markers or sky objects.
  const bunt = ['#e4572e', '#f2a03d', '#2a9d8f', '#e9c46a', '#d1495b'];
  const y0 = 0.022, sag = 0.030;
  c.strokeStyle = 'rgba(40,40,50,.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(p.x, p.y + p.h * y0);
  c.quadraticCurveTo(p.x + p.w / 2, p.y + p.h * (y0 + sag * 2), p.x + p.w, p.y + p.h * y0); c.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9, bx = p.x + t * p.w;
    const by = p.y + p.h * (y0 + sag * 2 * 2 * t * (1 - t));
    c.fillStyle = bunt[i % bunt.length];
    c.beginPath(); c.moveTo(bx - 14, by); c.lineTo(bx + 14, by); c.lineTo(bx, by + 26); c.closePath(); c.fill();
  }
  if (t.fog > 0) { c.fillStyle = `rgba(230,240,244,${t.fog})`; c.fillRect(p.x, p.y, p.w, p.h); }
}

function drawForeground(c, run, p) {
  // Big mooring posts + rope at the frame edges: depth you can study past.
  for (const fx of [0.005, 0.955]) {
    const x = p.x + fx * p.w, y0 = p.y + p.h * 0.52;
    c.fillStyle = '#5a4030'; c.fillRect(x, y0, 26, p.h * 0.48);
    c.fillStyle = '#6e5138'; c.fillRect(x + 3, y0, 6, p.h * 0.48);
    c.fillStyle = '#3c2a1e'; c.fillRect(x - 3, y0 - 8, 32, 14);
    c.strokeStyle = '#c9a876'; c.lineWidth = 5;
    c.beginPath(); c.arc(x + 13, y0 + 34, 15, 0, 7); c.stroke();
  }
  c.strokeStyle = 'rgba(70,50,30,.45)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(p.x + 16, p.y + p.h * 0.545);
  c.quadraticCurveTo(p.x + p.w / 2, p.y + p.h * 0.625, p.x + p.w - 16, p.y + p.h * 0.545); c.stroke();
  // Foreground crates bottom corners (kept small so boats own the water)
  for (const [fx, s] of [[0.02, 46], [0.915, 52]]) {
    const x = p.x + fx * p.w, y = p.y + p.h - s - 4;
    c.fillStyle = '#a87c50'; c.fillRect(x, y, s, s);
    c.strokeStyle = '#6e5138'; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, s - 4, s - 4);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + s); c.moveTo(x + s, y); c.lineTo(x, y + s); c.stroke();
  }
}

function drawTide(c, run, p, now) {
  const tideY = p.y + p.h * (1 - run.tide);
  // Submerged tint over EVERYTHING below the line — differences drown visibly.
  const g = c.createLinearGradient(0, tideY, 0, p.y + p.h);
  g.addColorStop(0, 'rgba(90,205,235,.15)'); g.addColorStop(1, 'rgba(16,105,160,.30)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(p.x, tideY);
  for (let x = 0; x <= p.w; x += 16) c.lineTo(p.x + x, tideY + Math.sin(x / 46 + now / 420) * 4);
  c.lineTo(p.x + p.w, p.y + p.h); c.lineTo(p.x, p.y + p.h); c.closePath(); c.fill();
  // Foam line (fat, with a second broken foam row under it)
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 6; c.beginPath();
  for (let x = 0; x <= p.w; x += 12) {
    const y = tideY + Math.sin(x / 46 + now / 420) * 4;
    x === 0 ? c.moveTo(p.x + x, y) : c.lineTo(p.x + x, y);
  }
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.8)';
  const rng = mulberry32(Math.floor(now / 500) + run.sceneIndex);
  for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(p.x + rng() * p.w, tideY + 4 + rng() * 16, 2 + rng() * 4, 0, 7); c.fill(); }
  // Label riding the waterline
  rr(c, p.x + p.w / 2 - 98, tideY - 38, 196, 34, 10);
  c.fillStyle = 'rgba(8,44,74,.92)'; c.fill();
  c.strokeStyle = '#7fd4f2'; c.lineWidth = 2.4; c.stroke();
  text(c, '🌊 TIDE RISING', p.x + p.w / 2, tideY - 20, 21, '#bfeaff', 'center', 900);
}

function drawMarker(c, x, y, r) {
  // Slim white halo under a green ring + small check: the marker pops
  // off any scene colour, but the forgery inside it stays VISIBLE —
  // the ring frames the evidence instead of covering it.
  c.save();
  c.shadowColor = 'rgba(255,255,255,.9)'; c.shadowBlur = 6;
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.stroke();
  c.restore();
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.strokeStyle = '#00c853'; c.lineWidth = 5; c.stroke();
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#ffffff'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(x - r * 0.34, y + r * 0.04); c.lineTo(x - r * 0.10, y + r * 0.28); c.lineTo(x + r * 0.38, y - r * 0.30); c.stroke();
  c.strokeStyle = '#00c853'; c.lineWidth = 5.2;
  c.beginPath(); c.moveTo(x - r * 0.34, y + r * 0.04); c.lineTo(x - r * 0.10, y + r * 0.28); c.lineTo(x + r * 0.38, y - r * 0.30); c.stroke();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---------- objects ----------
function drawObject(c, p, o, now) {
  const x = p.x + o.x * p.w, y = p.y + o.y * p.h, w = o.w * p.w, h = o.h * p.h;
  c.save();
  c.translate(x + w / 2, y + h / 2);
  if (o.rot) c.rotate(o.rot);
  c.translate(-w / 2, -h / 2);
  if (o.shadow) { c.fillStyle = 'rgba(20,30,40,.28)'; c.beginPath(); c.ellipse(w / 2 + 4, h + 3, w * 0.46, Math.max(3, h * 0.09), 0, 0, 7); c.fill(); }
  if (o.trail) {
    c.fillStyle = 'rgba(40,30,20,.55)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-8 - i * 13, h - 2 + (i % 2) * 7, 5, 3, 0.4, 0, 7); c.fill(); }
  }
  // Body flips (the 'flipped' forgery); tags/pips/text never mirror.
  c.save();
  c.translate(w / 2, 0); c.scale(o.flip, 1); c.translate(-w / 2, 0);
  const draw = OBJECT_DRAW[o.kind] || OBJECT_DRAW.crate;
  draw(c, o, w, h, now);
  c.restore();
  drawPattern(c, o, w, h);
  if (o.crack) {
    c.strokeStyle = 'rgba(25,18,12,.9)'; c.lineWidth = 2.4; c.beginPath();
    c.moveTo(w * 0.3, 2); c.lineTo(w * 0.45, h * 0.35); c.lineTo(w * 0.34, h * 0.55); c.lineTo(w * 0.52, h * 0.9);
    c.moveTo(w * 0.45, h * 0.35); c.lineTo(w * 0.68, h * 0.5); c.stroke();
  }
  if (o.lit) {
    const gl = c.createRadialGradient(w * 0.82, h * 0.18, 1, w * 0.82, h * 0.18, Math.max(w, h) * 0.38);
    gl.addColorStop(0, 'rgba(255,220,120,.55)'); gl.addColorStop(1, 'transparent');
    c.fillStyle = gl; c.fillRect(-w * 0.4, -h * 0.5, w * 1.8, h * 1.6);
    c.beginPath(); c.arc(w * 0.82, h * 0.18, 4.5, 0, 7); c.fillStyle = '#ffe9a8'; c.fill();
  }
  // Count pips ONLY on kinds that naturally carry them (crate/barrel/
  // buoy/boat/house — the generator steers 'count' forgeries there).
  // No tiny text tag anywhere: lettering lives on the four big signs.
  if (['crate', 'barrel', 'buoy', 'boat', 'house'].includes(o.kind)) {
    for (let i = 0; i < o.count; i++) {
      c.beginPath(); c.arc(9 + i * 11.5, h - 8, 3.9, 0, 7);
      c.fillStyle = PAPER; c.fill();
      c.strokeStyle = 'rgba(16,34,46,.85)'; c.lineWidth = 1.6; c.stroke();
    }
  }
  c.restore();
}
function drawPattern(c, o, w, h) {
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  // Whisper-quiet pattern: still comparable side-by-side (stripes vs dots
  // vs bands) without striping every silhouette into noise.
  c.fillStyle = 'rgba(255,255,255,.17)'; c.strokeStyle = 'rgba(255,255,255,.20)';
  if (o.pattern === 0) { for (let i = -2; i < 8; i++) { c.save(); c.translate(i * 22, 0); c.rotate(0.5); c.fillRect(0, -h, 7, h * 3); c.restore(); } }
  else if (o.pattern === 1) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(9 + i * (w / 3.6), 9 + j * (h / 2.8), 3.4, 0, 7); c.fill(); } }
  else { c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, (i + 0.5) * h / 3); c.lineTo(w, (i + 0.5) * h / 3); c.stroke(); } }
  c.restore();
}
const OBJECT_DRAW = {
  house(c, o, w, h) {
    // Three roof silhouettes by seed (steep gable / shallow gable / flat
    // parapet) so neighbouring houses never read as clones.
    const roofKind = o.seed % 3;
    const eave = roofKind === 2 ? h * 0.14 : h * 0.32;
    c.fillStyle = o.color; c.fillRect(4, eave, w - 8, h - eave);
    c.strokeStyle = 'rgba(16,34,46,.35)'; c.lineWidth = 2.4; c.strokeRect(4, eave, w - 8, h - eave);
    c.fillStyle = o.color2; c.beginPath();
    if (roofKind === 0) { c.moveTo(-3, eave); c.lineTo(w / 2, -h * 0.10); c.lineTo(w + 3, eave); }
    else if (roofKind === 1) { c.moveTo(-3, eave); c.lineTo(w * 0.28, h * 0.03); c.lineTo(w * 0.74, h * 0.03); c.lineTo(w + 3, eave); }
    else { c.rect(-3, 0, w + 6, eave); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.30)'; c.lineWidth = 2.4; c.stroke();
    // ONE big window + door (asymmetric, so 'flipped' reads instantly).
    // The big shop sign sits in the band above them.
    const wx = w * 0.09, wy = h * 0.68, ww = w * 0.40, wh = h * 0.21;
    c.fillStyle = '#ffffff'; c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    c.fillStyle = o.lit ? '#ffbe3c' : '#2c4f66'; c.fillRect(wx, wy, ww, wh);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(wx, wy, ww, wh);
    c.beginPath();
    c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh);
    c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
    c.fillStyle = o.color2; rr(c, w * 0.62, h * 0.66, w * 0.26, h * 0.34, 5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2.4; c.stroke();
    c.beginPath(); c.arc(w * 0.82, h * 0.82, 3.6, 0, 7); c.fillStyle = '#ffd166'; c.fill();
  },
  boat(c, o, w, h, now) {
    const bob = Math.sin(now / 700 + o.seed) * 2;
    c.translate(0, bob);
    // Foam wake + soft hull reflection anchor the boat in bright water.
    c.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w * (0.14 + i * 0.18), h * 0.97, w * 0.09, 4, 0, 0, 7); c.fill(); }
    c.fillStyle = o.color; c.globalAlpha = 0.28;
    c.beginPath(); c.ellipse(w / 2, h * 1.0, w * 0.36, 6, 0, 0, 7); c.fill();
    c.globalAlpha = 1;
    // Big white mainsail + coloured jib: the silhouette judges compare.
    c.strokeStyle = '#5a4030'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(w * 0.5, h * 0.60); c.lineTo(w * 0.5, 0); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath();
    c.moveTo(w * 0.54, h * 0.04); c.quadraticCurveTo(w * 0.78, h * 0.30, w * 0.94, h * 0.58);
    c.lineTo(w * 0.54, h * 0.58); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(16,34,46,.4)'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = o.color2; c.beginPath();
    c.moveTo(w * 0.46, h * 0.10); c.quadraticCurveTo(w * 0.28, h * 0.34, w * 0.08, h * 0.58);
    c.lineTo(w * 0.46, h * 0.58); c.closePath(); c.fill();
    c.stroke();
    // Bright hull with a white waterline stripe.
    c.fillStyle = o.color; c.beginPath();
    c.moveTo(0, h * 0.60); c.lineTo(w, h * 0.60); c.lineTo(w * 0.84, h * 0.94); c.lineTo(w * 0.16, h * 0.94); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(16,34,46,.45)'; c.lineWidth = 2.6; c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(w * 0.045, h * 0.60, w * 0.91, h * 0.10);
    c.fillStyle = '#d1495b'; c.beginPath();
    c.moveTo(w * 0.5, 0); c.lineTo(w * 0.74, h * 0.09); c.lineTo(w * 0.5, h * 0.18); c.closePath(); c.fill();
  },
  sail(c, o, w, h) {
    c.fillStyle = PAPER; c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w * 0.5, h * 0.8); c.lineTo(w, h * 0.8); c.closePath(); c.fill();
    c.fillStyle = o.color; c.beginPath(); c.moveTo(w * 0.44, h * 0.18); c.lineTo(w * 0.44, h * 0.8); c.lineTo(0, h * 0.8); c.closePath(); c.fill();
    c.fillStyle = '#5a4030'; c.fillRect(0, h * 0.8, w, h * 0.14);
  },
  lamp(c, o, w, h) {
    c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, h * 0.16); c.quadraticCurveTo(w / 2, 0, w * 0.95, h * 0.08); c.stroke();
    c.fillStyle = o.lit ? '#ffe9a8' : '#9db4bd';
    c.beginPath(); c.arc(w * 0.95, h * 0.16, w * 0.34, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    c.fillStyle = o.color; c.fillRect(w * 0.28, h * 0.94, w * 0.44, h * 0.06);
  },
  crate(c, o, w, h) {
    c.fillStyle = '#b98a5a'; c.fillRect(0, 0, w, h);
    c.fillStyle = o.color; c.fillRect(0, 0, w, h * 0.22);
    c.strokeStyle = '#6e5138'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  },
  barrel(c, o, w, h) {
    c.fillStyle = o.color; rr(c, w * 0.12, 0, w * 0.76, h, 9); c.fill();
    c.fillStyle = o.color2; c.fillRect(w * 0.12, h * 0.20, w * 0.76, h * 0.12); c.fillRect(w * 0.12, h * 0.68, w * 0.76, h * 0.12);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2;
    for (const fx of [0.32, 0.5, 0.68]) { c.beginPath(); c.moveTo(w * fx, 2); c.lineTo(w * fx, h - 2); c.stroke(); }
    c.beginPath(); c.ellipse(w / 2, 3, w * 0.38, 5, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
  },
  buoy(c, o, w, h, now) {
    c.translate(0, Math.sin(now / 600 + o.seed) * 2.4);
    c.fillStyle = o.color; c.beginPath();
    c.moveTo(w * 0.5, 0); c.lineTo(w * 0.88, h * 0.75); c.lineTo(w * 0.12, h * 0.75); c.closePath(); c.fill();
    c.fillStyle = PAPER; c.fillRect(w * 0.30, h * 0.42, w * 0.40, h * 0.16);
    c.fillStyle = o.color2; c.fillRect(w * 0.05, h * 0.75, w * 0.9, h * 0.16);
  },
  flag(c, o, w, h, now) {
    c.strokeStyle = '#5a4030'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(3, 0); c.lineTo(3, h); c.stroke();
    const wave = Math.sin(now / 300 + o.seed) * 3;
    c.fillStyle = o.color; c.beginPath();
    c.moveTo(3, 2); c.quadraticCurveTo(w * 0.6, 2 + wave, w, h * 0.22 + wave);
    c.quadraticCurveTo(w * 0.6, h * 0.42 + wave, 3, h * 0.44); c.closePath(); c.fill();
    c.fillStyle = o.color2; c.beginPath(); c.arc(w * 0.42, h * 0.23 + wave * 0.6, h * 0.11, 0, 7); c.fill();
  },
  sign(c, o, w, h) {
    // One of at most four BIG shop signs per panel: full-width board,
    // lettering readable across the room.
    rr(c, 0, 0, w, h, 8); c.fillStyle = o.color; c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.stroke();
    c.save(); c.translate(w / 2, 0); c.scale(o.flip, 1); // un-mirror the lettering
    text(c, o.label, 0, h * 0.52, Math.min(30, w / Math.max(3.2, o.label.length * 0.66)), '#ffffff', 'center', 900);
    c.restore();
  },
  fishsign(c, o, w, h) {
    c.fillStyle = o.color; c.beginPath();
    c.ellipse(w * 0.42, h * 0.5, w * 0.36, h * 0.34, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(w * 0.74, h * 0.5); c.lineTo(w, h * 0.16); c.lineTo(w, h * 0.84); c.closePath(); c.fill();
    c.fillStyle = o.color2; c.beginPath(); c.arc(w * 0.24, h * 0.44, 3.4, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
    c.beginPath(); c.arc(w * 0.42, h * 0.5, h * 0.24, -1, 1); c.stroke();
  },
  gull(c, o, w, h, now) {
    const flap = Math.sin(now / 260 + o.seed) * h * 0.22;
    c.lineCap = 'round';
    for (const [col, lw] of [['rgba(16,34,46,.55)', 8], ['#ffffff', 5]]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.beginPath(); c.moveTo(0, h * 0.4 + flap); c.quadraticCurveTo(w * 0.28, h * 0.05, w * 0.5, h * 0.42);
      c.quadraticCurveTo(w * 0.72, h * 0.05, w, h * 0.4 - flap); c.stroke();
    }
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(w * 0.5, h * 0.5, w * 0.20, h * 0.24, 0, 0, 7); c.fill();
    c.fillStyle = o.color; c.beginPath(); c.moveTo(w * 0.68, h * 0.46); c.lineTo(w * 0.92, h * 0.56); c.lineTo(w * 0.66, h * 0.62); c.closePath(); c.fill();
    c.lineCap = 'butt';
  },
  lantern(c, o, w, h) {
    c.strokeStyle = INK; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h * 0.16); c.stroke();
    rr(c, w * 0.16, h * 0.16, w * 0.68, h * 0.72, 8);
    c.fillStyle = o.lit ? '#ffd166' : '#8aa5b5'; c.fill();
    c.strokeStyle = o.color; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.moveTo(w * 0.16, h * 0.52); c.lineTo(w * 0.84, h * 0.52); c.stroke();
  },
  awning(c, o, w, h) {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? PAPER : o.color;
      c.beginPath();
      c.moveTo(i * w / 6, 0); c.lineTo((i + 1) * w / 6, 0); c.lineTo((i + 1) * w / 6 + 4, h * 0.8);
      c.arc(i * w / 6 + w / 12 + 2, h * 0.8, w / 12, 0, Math.PI); c.lineTo(i * w / 6 + 4, h * 0.8);
      c.closePath(); c.fill();
    }
  },
  net(c, o, w, h) {
    c.strokeStyle = 'rgba(240,230,200,.55)'; c.lineWidth = 1.8;
    for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(i * w / 5, 0); c.quadraticCurveTo(i * w / 5 + 6, h / 2, i * w / 5, h); c.stroke(); }
    for (let j = 0; j <= 4; j++) { c.beginPath(); c.moveTo(0, j * h / 4); c.quadraticCurveTo(w / 2, j * h / 4 + 7, w, j * h / 4); c.stroke(); }
    c.fillStyle = o.color;
    for (let i = 0; i <= 5; i++) { c.beginPath(); c.arc(i * w / 5, 2, 3.6, 0, 7); c.fill(); }
    c.fillStyle = o.color2; c.beginPath(); c.ellipse(w * 0.62, h * 0.62, 7, 4.4, 0.5, 0, 7); c.fill();
  },
  clock(c, o, w, h) {
    c.beginPath(); c.arc(w / 2, h / 2, w * 0.46, 0, 7); c.fillStyle = PAPER; c.fill();
    c.strokeStyle = o.color; c.lineWidth = 4.4; c.stroke();
    const a = (o.seed % 12) / 12 * Math.PI * 2;
    c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * w * 0.30, h / 2 + Math.sin(a) * w * 0.30); c.stroke();
    c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a * 3) * w * 0.40, h / 2 + Math.sin(a * 3) * w * 0.40); c.stroke();
    c.lineCap = 'butt';
  },
  chimney(c, o, w, h) {
    c.fillStyle = '#9d4a38'; c.fillRect(0, h * 0.2, w, h * 0.8);
    c.fillStyle = o.color; c.fillRect(-2, h * 0.08, w + 4, h * 0.16);
    c.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * (0.5 + i * 0.22), h * 0.02 - i * 4, 4 + i * 2.4, 0, 7); c.fill(); }
  },
  post(c, o, w, h) {
    c.fillStyle = '#6e5138'; c.fillRect(w * 0.3, 0, w * 0.4, h);
    c.fillStyle = o.color; c.fillRect(w * 0.3, h * 0.10, w * 0.4, h * 0.12);
    c.strokeStyle = '#c9a876'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(w * 0.5, h * 0.34, w * 0.34, 0, 7); c.stroke();
  },
  lifering(c, o, w, h) {
    c.beginPath(); c.arc(w / 2, h / 2, w * 0.44, 0, 7); c.fillStyle = PAPER; c.fill();
    c.fillStyle = o.color;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      c.save(); c.translate(w / 2, h / 2); c.rotate(a); c.fillRect(w * 0.20, -h * 0.13, w * 0.26, h * 0.26); c.restore();
    }
    c.beginPath(); c.arc(w / 2, h / 2, w * 0.20, 0, 7); c.fillStyle = 'rgba(20,40,55,.85)'; c.fill();
  },
};

function drawParticles(c, view, p, panelIndex) {
  for (const pt of view.particles) {
    if (pt.panel !== panelIndex && pt.panel !== -1) continue;
    const x = p.x + pt.x * p.w, y = p.y + pt.y * p.h;
    c.globalAlpha = Math.max(0, pt.life);
    c.fillStyle = pt.color;
    c.beginPath(); c.arc(x, y, pt.size * pt.life + 1, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function drawFloaters(c, view) {
  for (const f of view.floaters) {
    c.globalAlpha = Math.min(1, f.life * 1.6);
    if (f.big) {
      c.font = `900 ${f.size || 26}px "Trebuchet MS", Verdana, sans-serif`;
      const w = c.measureText(f.text).width + 44;
      rr(c, f.x - w / 2, f.y - (f.size || 26) * 0.78, w, (f.size || 26) * 1.56, 16);
      c.fillStyle = 'rgba(8,26,40,.88)'; c.fill();
      c.strokeStyle = f.color; c.lineWidth = 2.6; c.stroke();
    }
    text(c, f.text, f.x, f.y, f.size || 26, f.color, 'center', 900);
  }
  c.globalAlpha = 1;
}

function overlay(c, title, sub, hintText) {
  c.fillStyle = 'rgba(6,22,34,.78)'; c.fillRect(0, 116, W, 560);
  text(c, title, 640, 330, 64, '#ffd166', 'center', 900);
  text(c, sub, 640, 392, 25, '#e8f4f8', 'center', 700);
  text(c, hintText, 640, 448, 22, '#9fd8e8', 'center', 700);
}
function drawComplete(c, run) {
  c.fillStyle = 'rgba(6,34,28,.80)'; c.fillRect(0, 116, W, 560);
  text(c, 'HARBOR CLEARED!', 640, 300, 60, '#06d6a0', 'center', 900);
  c.beginPath(); c.arc(640, 420, 62, 0, 7); c.fillStyle = '#ffd166'; c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
  text(c, run.grade || 'C', 640, 424, 72, '#7a4a00', 'center', 900);
  text(c, `Banked ${run.banked} · Unbanked ${run.unbanked} · False alarms ${run.falseAlarms} · Hints ${run.hintsUsed}`, 640, 528, 25, '#e8f4f8', 'center', 700);
  text(c, 'Click for the next harbor', 640, 576, 22, '#9fd8e8', 'center', 700);
}
function drawMenu(c, run, view) {
  c.fillStyle = 'rgba(6,22,34,.86)'; c.fillRect(0, 116, W, 560);
  text(c, '🌊 TIDELINE', 640, 230, 84, '#ffd166', 'center', 900);
  text(c, 'The tide covers what you miss.', 640, 300, 32, '#ffffff', 'center', 800);
  const lines = [
    'Spot 8 forgeries between ORIGINAL and ALTERED before the water closes over them.',
    'Every surge washes a NEW forgery in — the counter goes UP.',
    'BANK your streak, or push the multiplier and risk a false alarm burning it all.',
    'HINT pulses a quadrant for half your unbanked. FLICKER blink-compares the panels.',
  ];
  lines.forEach((s, i) => text(c, s, 640, 362 + i * 40, 23, '#cfe8f2', 'center', 600));
  rr(c, 490, 548, 300, 66, 16); c.fillStyle = '#06d6a0'; c.fill();
  text(c, '▶  PLAY', 640, 582, 34, '#06281e', 'center', 900);
  text(c, '72 scenes · 576 differences · 12 harbors · 14 forgery types', 640, 648, 20, '#9fd8e8', 'center', 700);
}
export const MAP_CELL = { x: 150, y: 168, w: 76, h: 62, gap: 6, cols: 12 };
function drawMap(c, run, view) {
  c.fillStyle = 'rgba(6,22,34,.94)'; c.fillRect(0, 116, W, 568);
  text(c, '🗺 72 HARBOR SCENES — pick your tide', 640, 146, 32, '#ffd166', 'center', 900);
  const m = MAP_CELL;
  for (let i = 0; i < 72; i++) {
    const col = i % m.cols, row = Math.floor(i / m.cols);
    const x = m.x + col * (m.w + m.gap), y = m.y + row * (m.h + m.gap);
    const done = view.grades[i];
    rr(c, x, y, m.w, m.h, 10);
    c.fillStyle = i === run.sceneIndex ? '#e4572e' : done ? '#14532d' : '#1d4258'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.4; c.stroke();
    text(c, String(i + 1), x + m.w / 2, y + 20, 20, '#ffffff', 'center', 900);
    text(c, done ? `GRADE ${done}` : `TIDE ${(i % 6) + 1}`, x + m.w / 2, y + 44, 13, done ? '#ffd166' : '#9fd8e8', 'center', 700);
  }
}
