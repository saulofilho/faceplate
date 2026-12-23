// The ink print: a keyboard drawn with a rough brush. It plays the Voice and shares its knobs with the 3D panels.
import { get, set, real, reset, onChange } from './state.js';
import { PARTS, read } from './panels/index.js';
import { onRiffNote, keyDown, keyUp, running } from './audio.js';
import { layout, fit, reach, noteName, KNOB_NAMES } from './ink-layout.js';
// three colours: buff paper, olive, and a brown dark enough to be the line
const INK = '#40360A', CREAM = '#F0DC82', OLIVE = '#464D22', FACE = '"Londrina Solid", Overpass, sans-serif';
const hash = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, s) * (1 - k) + hash(i + 1, s) * k; };
const mix = (a, b, t) => a + (b - a) * t;
let boil = 0;                                                    // which drawing of the line we are on: it trembles a little

// a smooth line through points, sampled every few units
function curve(p, closed, gap = 5) {
  const out = [], n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / gap));
    for (let j = 0; j < k; j++) { const t = j / k, u = t * t, v = u * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); }
  }
  if (!closed) out.push(p[n - 1]); return out;
}
// one brush stroke: uneven width, broken edge, thin ends
function brush(g, pts, w, o = {}) {
  const q = o.straight ? line(pts) : curve(pts, o.closed), n = q.length, s = (o.seed || 1) + boil * 0.37, L = [], R = [], thin = o.thin ?? 0.25;
  if (o.closed) q.push(q[0], q[1]);
  for (let i = 0; i < q.length; i++) {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    const end = o.closed ? 1 : Math.min(1, thin + Math.min(i, n - 1 - i) * 5 / (w * 4)), half = w / 2 * end * (0.72 + 0.56 * wave(i * 0.13, s)), e = Math.min(1.6, w * 0.2);
    L.push([q[i][0] + nx * (half + (hash(i, s) - 0.5) * e), q[i][1] + ny * (half + (hash(i, s) - 0.5) * e)]);
    R.push([q[i][0] - nx * (half + (hash(i, s + 9) - 0.5) * e), q[i][1] - ny * (half + (hash(i, s + 9) - 0.5) * e)]);
  }
  g.fillStyle = o.color || INK; g.beginPath(); L.concat(R.reverse()).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.fill();
}
function line(p) { const out = []; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], k = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = 0; j < k; j++) out.push([mix(a[0], b[0], j / k), mix(a[1], b[1], j / k)]); } out.push(p[p.length - 1]); return out; }
// flat colour, with the edge of a cut stencil
function flat(g, pts, color, o = {}) { const q = o.straight ? line([...pts, pts[0]]) : curve(pts, true, 7), s = o.seed || 3; g.fillStyle = color; g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + (hash(i, s) - 0.5) * 1.7, p[1] + (hash(i, s + 5) - 0.5) * 1.7)); g.closePath(); g.fill(); }
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const ring = (x, y, r, n = 9, s = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = r * (0.95 + 0.1 * hash(i, s)); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
function word(g, s, x, y, size, color, weight = 900) { g.font = `${weight} ${size}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); }
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// worn ink: small holes, a few big ones
function worn() { const c = sheet(700, 700), g = c.getContext('2d'); g.fillStyle = '#000'; for (let i = 0; i < 5200; i++) { const r = hash(i, 3) ** 12 * 2 + 0.35; g.globalAlpha = 0.25 + hash(i, 4) * 0.6; g.beginPath(); g.ellipse(hash(i, 1) * 700, hash(i, 2) * 700, r, r * (0.5 + hash(i, 5)), hash(i, 6) * 3, 0, 7); g.fill(); } return c; }
function paper() { const c = sheet(420, 420), g = c.getContext('2d'); for (let i = 0; i < 15000; i++) { g.fillStyle = hash(i, 7) < 0.56 ? 'rgba(64,54,10,.075)' : 'rgba(255,250,215,.16)'; g.fillRect(hash(i, 8) * 420, hash(i, 9) * 420, 1 + hash(i, 10) * 1.6, 1 + hash(i, 11) * 1.6); } for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(64,54,10,.09)'; g.beginPath(); g.arc(hash(i, 12) * 420, hash(i, 13) * 420, 1 + hash(i, 14) * 3.4, 0, 7); g.fill(); } return c; }

// everything that never moves: the case, the key bed, the plates
function drawCase(g, L, holes) {
  const k = 10, x = L.x, y = L.y, w = L.w;
  flat(g, [[x, y], [x + w, y - 3], [x + w + (L.narrow ? 14 : 24), L.bottom + 20], [x - (L.narrow ? 14 : 20), L.bottom + 24]], INK, { straight: true, seed: 11 });
  flat(g, rect(x + 13, L.keysY, w - 26, L.keysH), CREAM, { straight: true, seed: 12 });
  brush(g, [[x + 6, L.keysY - 13], [x + w - 6, L.keysY - 14]], 4, { color: CREAM, straight: true, seed: 2 }); brush(g, [[x + 6, L.keysY - 6], [x + w - 6, L.keysY - 7]], 1.8, { color: CREAM, straight: true, seed: 3 });
  const P = L.plate; flat(g, rect(P.x, P.y, P.w, P.h), CREAM, { straight: true, seed: 14 });
  L.knobs.forEach((q, i) => word(g, KNOB_NAMES[i], q.x, q.y + 45, 21, INK, 400));
  for (const f of L.faders) { for (let i = 0; i <= 10; i++) { const yy = mix(f.y0, f.y1, i / 10); brush(g, [[f.x - 19, yy], [f.x + 19, yy + 0.5]], i % 5 ? 1.8 : 3.4, { color: CREAM, straight: true, seed: i + f.x }); } brush(g, [[f.x, f.y0 - 8], [f.x, f.y1 + 8]], 9, { straight: true, seed: 7 }); }
  word(g, 'RISE', L.faders[0].x, L.faders[0].y1 + 34, 21, CREAM, 400); word(g, 'FALL', L.faders[1].x, L.faders[1].y1 + 34, 21, CREAM, 400);
  word(g, 'RIFF', (L.riffs[0].x + L.riffs[1].x) / 2, L.faders[0].y1 + 34, 21, CREAM, 400);
  if (!L.narrow) { word(g, 'FACE', x + 116, y + 66, 92, CREAM); word(g, 'PLATE', x + 116, y + 140, 78, CREAM); for (let i = 0; i < 13; i++) brush(g, [[x + 34 + hash(i, 1) * 14, y + 182 + i * 1.5], [x + 120 + hash(i, 2) * 80, y + 182 + i * 1.5]], 1.4, { color: CREAM, straight: true, seed: i }); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.createPattern(holes, 'repeat'); g.fillRect(0, 0, L.W, L.H); g.globalCompositeOperation = 'source-over';
}
function drawKeys(g, L, down) {
  const white = L.keys.filter(q => !q.black);
  // a key under the dark hand fills up; under the light one it is hatched
  for (const q of white) if (down.has(q.note)) {
    if (down.get(q.note) === OLIVE) flat(g, rect(q.x + 5, q.y + 6, q.w - 4, q.h - 4), OLIVE, { straight: true, seed: q.note });
    else for (let y = q.y + 12; y < q.y + q.h - 14; y += 13) brush(g, [[q.x + 7, y + 12], [q.x + q.w - 5, y - 2]], 5, { color: OLIVE, straight: true, seed: y, thin: 0.7 });
  }
  white.forEach((q, i) => { if (i) brush(g, [[q.x, q.y], [q.x + (hash(i, 4) - 0.5) * 3, q.y + q.h]], 3.6, { straight: true, seed: q.note, thin: 0.8 }); });
  for (const q of L.keys) if (q.black) { const d = down.get(q.note); flat(g, rect(q.x, q.y - 2, q.w + (hash(q.note, 2) - 0.5) * 5, q.h + (hash(q.note, 3) - 0.5) * 12), INK, { straight: true, seed: q.note }); if (d) flat(g, rect(q.x + 9, q.y + 10, q.w - 14, q.h - 26), CREAM, { straight: true, seed: q.note + 1 }); }
}
// ink dragged down from the panel onto the keys, as if the roller was dry
function drawSmear(g, L) { for (let i = 0; i < 190; i++) { const x = L.x + 16 + hash(i, 31) * (L.w - 34), h = 6 + hash(i, 32) ** 3 * 66; g.globalAlpha = 0.35 + hash(i, 33) * 0.6; g.fillStyle = INK; g.fillRect(x, L.keysY - 3, 0.8 + hash(i, 34) * 2.6, h); } g.globalAlpha = 1; }
function drawControls(g, L, hot, blink) {
  L.knobs.forEach((q, i) => {
    const a = (-135 + 270 * get(q.id)) * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a), col = (i + Math.floor(i / 4)) % 2 ? OLIVE : CREAM;
    flat(g, ring(q.x + 3, q.y + 2, q.r - 1, 9, i), col, { seed: i }); brush(g, ring(q.x, q.y, q.r, 9, i + 4), hot === q.id ? 7 : 4.4, { closed: true, seed: i + 20 });
    brush(g, [[q.x - s * 3, q.y - c * 3], [q.x + s * q.r * 0.86, q.y + c * q.r * 0.86]], 7.5, { color: col === OLIVE ? CREAM : INK, straight: true, seed: i + 40, thin: 0.6 });
  });
  for (const f of L.faders) { const y = mix(f.y1, f.y0, get(f.id)); const a = f === L.faders[0]; flat(g, rect(f.x - 20, y - 11, 41, 24), a ? OLIVE : CREAM, { straight: true, seed: 5 }); brush(g, [...rect(f.x - 20, y - 12, 40, 23), [f.x - 20, y - 12]], hot === f.id ? 6 : 3.6, { color: a ? CREAM : INK, straight: true, seed: 6, thin: 1 }); brush(g, [[f.x - 15, y], [f.x + 15, y]], 3, { color: a ? CREAM : INK, straight: true }); }
  L.riffs.forEach(q => { const on = get('voice.riff') === q.i; flat(g, ring(q.x, q.y, q.r, 9, q.i + 60), on ? OLIVE : CREAM, { seed: q.i }); if (on) brush(g, ring(q.x, q.y, q.r, 9, q.i + 60), 4, { color: CREAM, closed: true, seed: q.i }); word(g, String(q.i + 1), q.x, q.y + 1, 34, on ? CREAM : INK); if (on && blink) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + boil; brush(g, [[q.x + Math.cos(a) * (q.r + 4), q.y + Math.sin(a) * (q.r + 4)], [q.x + Math.cos(a) * (q.r + 11), q.y + Math.sin(a) * (q.r + 11)]], 3, { color: CREAM, straight: true, seed: i, thin: 0.7 }); } });
}
// cables: each starts at a plug, loops around a few times and leaves the page
function makeCables(L) {
  const out = [], n = L.narrow ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const side = L.plug === 'l', p = side ? [L.x - 2, L.y + 60 + i * 74] : [L.x + 110 + i * 150, L.y], dir = side ? [-1, 0] : [0, -1], pts = [[p[0] + dir[0] * 44, p[1] + dir[1] * 40], [p[0] + dir[0] * (side ? 60 : 80), p[1] + dir[1] * 74 + (side ? 14 : 0)]];
    if (side) pts.push([L.x - 64 - i % 3 * 8, 575 + i * 14]);
    const cx = side ? 270 : L.W * (0.2 + 0.2 * i), cy = side ? 775 : 118, turns = side ? 9 + i % 3 * 4 : 8, way = i % 2 ? 1 : -1; let a = side ? -0.5 : 1;
    for (let j = 0; j < turns; j++) { a += way * (0.72 + hash(i * 9 + j, 71) * 0.4); const r = 0.3 + wave(j * 0.6, 72 + i) * 0.72, slide = side ? (j / turns - 0.5) * 260 * way : 0; pts.push([cx + slide + (hash(i, 73) - 0.5) * (side ? 150 : 60) + Math.cos(a) * r * (side ? 190 : 190), cy + (hash(i, 74) - 0.5) * (side ? 50 : 30) + Math.sin(a) * r * (side ? 180 : 78)]); }
    pts.push(side ? (i % 2 ? [-30, 640 + i * 50] : [70 + i * 74, L.H + 30]) : (i % 2 ? [L.W + 30, 30 + i * 40] : [-30, 60 + i * 50]));
    out.push({ p, dir, pts, color: i % 2 ? INK : OLIVE, w: 8 + hash(i, 75) * 4 });
  }
  return out;
}
function drawCables(g, cables, shake) {
  cables.forEach((c, i) => {
    const pts = c.pts.map(([x, y], j) => j < 2 ? [x, y] : [x + Math.sin(boil * 2.1 + i + j) * shake * 7, y + Math.cos(boil * 1.7 + i * 2 + j) * shake * 7]); brush(g, pts, c.w, { seed: 80 + i, thin: 0.9 });
    const [dx, dy] = c.dir, at = t => [c.p[0] + dx * t, c.p[1] + dy * t], bar = (a, b, w, col) => brush(g, [at(a), at(b)], w, { color: col, straight: true, seed: 90 + i, thin: 1 });
    bar(-2, 14, 17, c.color); bar(14, 48, 23, INK); bar(22, 26, 24, CREAM); bar(32, 36, 24, CREAM);
  });
}

const stroke = brush;
// ---- hands ----
const SPREAD = [-118, -58, 0, 57, 108];
function makeHand(L, x, color, fur) { return { x, to: x, home: x, color, fur, press: -1, key: null, tips: SPREAD.map(o => [x + o, L.bottom - 20]), kick: 0 }; }
function moveHand(h, L, step) {
  h.x = mix(h.x, h.key ? h.to : h.home, step);
  h.tips.forEach((t, i) => {
    const on = h.key && i === h.press, k = h.key, thumb = i === 0;
    const X = on ? k.x + k.w / 2 : h.x + SPREAD[i] * (h.key ? 1 : 0.92), Y = on ? (k.black ? k.y + k.h * 0.74 : L.bottom - 84) : L.bottom + (thumb ? 34 : [0, 4, -18, -10, 12][i]) + (h.key ? 8 : 0);
    t[0] = mix(t[0], X, on ? 0.75 : step); t[1] = mix(t[1], Y, 0.7);
  });
}
function drawHand(g, h, L) {
  const dark = h.color === OLIVE, brush = (g, p, w, o) => stroke(g, p, w, { color: dark ? CREAM : INK, ...o });        // the dark hand is drawn like a woodcut, in light line
  const P = L.palm, F = h.tips.map((t, i) => {
    const b = [h.x + SPREAD[i] * 0.6, P - 36 + [58, 8, -8, 0, 26][i]], d = Math.hypot(t[0] - b[0], t[1] - b[1]) || 1, u = [(t[0] - b[0]) / d, (t[1] - b[1]) / d], n = [-u[1], u[0]], bend = [26, 12, 3, -8, -20][i], W = h.fur ? [27, 29, 23, 25, 16] : [20, 24, 15, 19, 9];
    const at = (s, off) => { const k = Math.sin(s * Math.PI) * bend; return [b[0] + u[0] * d * s - n[0] * k + n[0] * off, b[1] + u[1] * d * s - n[1] * k + n[1] * off]; }, S = [0, 0.27, 0.5, 0.68, 0.84];
    const left = S.map((s, j) => at(s, -W[j])), right = S.map((s, j) => at(s, W[j])); return { b, t, at, left, right, W, n };
  });
  const armL = [[F[0].left[0][0], F[0].left[0][1]], [h.x - 108, P + 40], [h.x - 88, L.H + 30]], armR = [[F[4].right[0][0], F[4].right[0][1]], [h.x + 104, P + 34], [h.x + 90, L.H + 30]];
  // colour first, a little out of register
  g.save(); g.translate(6, 5);
  flat(g, [...armL.slice().reverse(), [F[1].b[0], F[1].b[1] - 12], [F[2].b[0], F[2].b[1] - 16], [F[3].b[0], F[3].b[1] - 12], ...armR], h.color, { seed: 2 });
  F.forEach((f, i) => flat(g, [...f.left, f.at(0.93, 0), ...f.right.slice().reverse(), f.at(-0.18, 0)], h.color, { seed: i })); g.restore();
  // then the line
  brush(g, armL, 6, { seed: 101 }); brush(g, armR, 6, { seed: 102 });
  F.forEach((f, i) => {
    const s = 110 + i * 10, w = f.W[4]; brush(g, f.left, 5.6, { seed: s }); brush(g, f.right, 5.6, { seed: s + 1 });
    const c0 = f.at(0.82, -w), c1 = f.at(0.82, w), hook = i < 2 ? 1 : -1, m0 = f.at(0.94, -w * 0.8 + hook * 4), m1 = f.at(0.93, w * 0.72 + hook * 4);
    flat(g, [c0, m0, f.t, m1, c1], dark ? INK : OLIVE, { seed: s }); brush(g, [c0, m0, f.t], 4.6, { seed: s + 2 }); brush(g, [f.t, m1, c1], 4.6, { seed: s + 3 }); brush(g, [f.at(0.82, -w * 1.1), f.at(0.79, 0), f.at(0.82, w * 1.1)], 3.8, { seed: s + 4 });
    for (const q of h.fur ? [0.5] : [0.24, 0.5, 0.54]) brush(g, [f.at(q, -f.W[2] * 0.55), f.at(q - 0.03, 0), f.at(q, f.W[2] * 0.5)], 3, { seed: s + q * 50 });
    if (!h.fur) for (let j = 0; j < 3; j++) brush(g, [f.at(0.62 + j * 0.05, -3 + j * 2), f.at(0.65 + j * 0.05, 6 - j)], 2.4, { straight: true, seed: s + j });
    if (i) brush(g, [[mix(f.b[0], h.x, 0.1), f.b[1] + 34], [mix(f.b[0], h.x, 0.35), P + 62], [mix(f.b[0], h.x, 0.5), P + 88]], 3, { seed: s + 6 });
    // hair or scales down the finger
    for (let j = 0; j < (h.fur ? 22 : 5); j++) { const q = hash(j, s) * 0.68, side = hash(j, s + 1) < 0.5 ? -1 : 1, edge = f.W[1] * (h.fur ? 0.25 + hash(j, s + 2) * 0.85 : 1), a = f.at(q, side * edge), l = h.fur ? 13 + hash(j, s + 3) * 15 : 8, e = [a[0] + side * l * 0.6, a[1] - l * (h.fur ? -0.7 : 0.6)]; brush(g, [a, [mix(a[0], e[0], 0.5) + side * 2, mix(a[1], e[1], 0.4)], e], 2.6, { seed: s + j }); }
  });
  for (let j = 0; j < (h.fur ? 90 : 34); j++) { const x = h.x + (hash(j, 201) - 0.5) * 170, y = P + 4 + hash(j, 202) * 88, l = h.fur ? 12 + hash(j, 203) * 16 : 7 + hash(j, 203) * 8; brush(g, h.fur ? [[x, y], [x + (x - h.x) * 0.06, y + l * 0.6], [x + (x - h.x) * 0.16, y + l]] : [[x, y], [x + l * 0.7, y - 3], [x + l, y + 4]], h.fur ? 2.6 : 2.8, { seed: j }); }
  // the sleeve of black fur
  const cuff = [], top = L.H - 34; for (let i = 0; i <= 22; i++) { const x = h.x - 128 + i * 256 / 22; cuff.push([x, top + 20 + hash(i, 205) * 8], [x + 4 + (hash(i, 206) - 0.5) * 12, top - 12 - hash(i + boil, 207) * 26]); }
  g.fillStyle = INK; g.beginPath(); g.moveTo(h.x - 140, L.H + 30); cuff.forEach(q => g.lineTo(q[0], q[1])); g.lineTo(h.x + 140, L.H + 30); g.fill();
}

export function createInk(root, wake) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 820px)'), box = root.querySelector('#print'), canvas = box.querySelector('canvas'), hits = box.querySelector('#hits'), tip = box.querySelector('#ink-tip'), g = canvas.getContext('2d'), holes = worn(), tile = paper();
  root.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter></svg>');
  root.style.backgroundImage = `url(${tile.toDataURL()})`; root.style.backgroundSize = '420px';
  let L, still, cables, riffer, player, k = 1, seen = false, hot = null, mine = null, shake = 0, dirty = true, tipTimer = 0; const down = new Map(), keyEls = new Map(), sliders = new Map();

  function build() {
    L = layout(small.matches); cables = makeCables(L); const mid = L.x + L.w / 2;
    riffer = makeHand(L, L.narrow ? L.x + 150 : mid - 235, OLIVE, false); player = makeHand(L, L.narrow ? L.x + L.w - 130 : mid + 235, CREAM, true); mine = null; down.clear();
    size(); overlay(); dirty = true;
  }
  function size() {
    const w = box.clientWidth; if (!w || !L) return; k = Math.min(w * Math.min(devicePixelRatio, 2), 2200) / L.W; canvas.width = Math.round(L.W * k); canvas.height = Math.round(L.H * k);
    still = sheet(canvas.width, canvas.height); const s = still.getContext('2d'); s.scale(k, k); const b = boil; boil = 0; drawCase(s, L, holes); boil = b; dirty = true;
  }
  const place = (e, x, y, w, h) => Object.assign(e.style, { left: `${x / L.W * 100}%`, top: `${y / L.H * 100}%`, width: `${w / L.W * 100}%`, height: `${h / L.H * 100}%` });
  function say(text, x, y) { tip.textContent = text; tip.style.left = `${x / L.W * 100}%`; tip.style.top = `${(y - 10) / L.H * 100}%`; tip.style.opacity = 1; clearTimeout(tipTimer); tipTimer = setTimeout(() => { tip.style.opacity = 0; }, 1400); }
  function overlay() {
    hits.replaceChildren(); keyEls.clear(); sliders.clear();
    for (const q of [...L.knobs, ...L.faders]) {
      const p = PARTS.get(q.id), fader = q.y0 !== undefined, e = document.createElement('div'), X = q.x, Y = fader ? q.y0 : q.y - q.r;
      Object.assign(e, { tabIndex: 0 }); e.setAttribute('role', 'slider'); e.setAttribute('aria-label', q.id === 'voice.attack' ? 'ATTACK' : q.id === 'voice.decay' ? 'DECAY' : p.label); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100); if (fader) e.setAttribute('aria-orientation', 'vertical');
      if (fader) place(e, q.x - 28, q.y0 - 16, 56, q.y1 - q.y0 + 32); else place(e, q.x - q.r - 10, q.y - q.r - 8, q.r * 2 + 20, q.r * 2 + 18);
      const sayIt = () => say(`${e.getAttribute('aria-label')} ${read(p, get(q.id))}`, X, Y); let from = null;
      e.onpointerdown = ev => { e.setPointerCapture(ev.pointerId); from = [ev.clientX, ev.clientY, get(q.id)]; sayIt(); };
      e.onpointermove = ev => { if (!from) return; const u = box.clientWidth / L.W, d = fader ? (from[1] - ev.clientY) / ((q.y1 - q.y0) * u) : (ev.clientX - from[0] + from[1] - ev.clientY) / 180; set(q.id, from[2] + d); sayIt(); };
      e.onpointerup = e.onpointercancel = () => { from = null; }; e.ondblclick = () => { reset(q.id); sayIt(); };
      e.onpointerenter = e.onfocus = () => { hot = q.id; dirty = true; }; e.onpointerleave = e.onblur = () => { hot = null; dirty = true; };
      e.onkeydown = ev => { const d = { ArrowUp: 0.04, ArrowRight: 0.04, ArrowDown: -0.04, ArrowLeft: -0.04, PageUp: 0.2, PageDown: -0.2 }[ev.key]; if (d) { ev.preventDefault(); set(q.id, get(q.id) + d); sayIt(); } };
      sliders.set(q.id, () => { e.setAttribute('aria-valuenow', Math.round(get(q.id) * 100)); e.setAttribute('aria-valuetext', read(p, get(q.id))); }); sliders.get(q.id)(); hits.append(e);
    }
    for (const q of L.riffs) { const e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', `Riff ${q.i + 1}`); place(e, q.x - 32, q.y - 32, 64, 64); e.onclick = () => set('voice.riff', q.i); const up = () => e.setAttribute('aria-pressed', get('voice.riff') === q.i); sliders.set(`riff${q.i}`, up); up(); hits.append(e); }
    for (const q of L.keys.slice().sort((a, b) => a.note - b.note)) {
      const e = document.createElement('button'); e.type = 'button'; e.className = q.black ? 'black' : 'white'; e.dataset.note = q.note; e.setAttribute('aria-label', noteName(q.note)); e.tabIndex = q.note === L.keys[0].note ? 0 : -1; place(e, q.x, q.y, q.w, q.h);
      e.onkeydown = ev => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); const n = keyEls.get(q.note + d); if (n) { e.tabIndex = -1; n.tabIndex = 0; n.focus(); } } else if ((ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); if (!ev.repeat) press(q.note); } };
      e.onkeyup = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); lift(); } }; e.onblur = () => { if (!finger) lift(); }; keyEls.set(q.note, e); hits.append(e);
    }
  }
  const keyOf = n => L.keys.find(q => q.note === n);
  function send(h, note) { const q = keyOf(note), x = q.x + q.w / 2; h.press = reach(h.x, x, SPREAD.slice(1)) + 1; h.key = q; h.to = x - SPREAD[h.press]; down.set(note, h.color); shake = 1; dirty = true; }
  function rest(h) { if (h.key && !(h === riffer && mine === h.key.note)) down.delete(h.key.note); h.key = null; dirty = true; }
  async function press(note) { if (mine === note) return; if (mine !== null) rest(player); mine = note; rest(riffer); send(player, note); await wake(); if (mine === note) keyDown(note); }
  function lift() { if (mine === null) return; mine = null; rest(player); keyUp(); }
  // your finger may slide from key to key
  let finger = false; const under = e => +document.elementFromPoint(e.clientX, e.clientY)?.dataset?.note || 0;
  hits.addEventListener('pointerdown', e => { const n = under(e); if (!n || e.button) return; if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); finger = true; press(n); });
  addEventListener('pointermove', e => { if (finger) { const n = under(e); if (n) press(n); } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (finger) { finger = false; lift(); } });
  const typed = c => { let i = 0; for (const q of L.keys.slice().sort((a, b) => a.note - b.note)) { const ch = MAP[i++]; if (ch === c) return q.note; } return 0; }, MAP = ['a', 'w', 's', 'd', 'r', 'f', 't', 'g', 'h', 'u', 'j', 'i', 'k', 'o', 'l'];
  let letter = ''; addEventListener('keydown', e => { if (!seen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const c = e.key.toLowerCase(), n = MAP.includes(c) && typed(c); if (n) { letter = c; press(n); } });
  addEventListener('keyup', e => { if (e.key.toLowerCase() === letter) { letter = ''; lift(); } }); addEventListener('blur', () => { finger = false; lift(); });
  let off = 0; onRiffNote((note, wait) => { if (!seen) return; setTimeout(() => { if (mine !== null || !running()) return; rest(riffer); send(riffer, fit(note, L)); clearTimeout(off); off = setTimeout(() => rest(riffer), Math.max(150, Math.min(420, real('voice.decay') * 500))); }, wait * 1000); });
  onChange(id => { if (id.startsWith('voice.')) { sliders.forEach(f => f()); dirty = true; } });

  let last = 0, phase = 0;
  function draw() {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, L.W, L.H); drawCables(g, cables, shake);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    drawKeys(g, L, down); drawSmear(g, L); drawControls(g, L, hot, running() && phase < 0.5); drawHand(g, riffer, L); drawHand(g, player, L);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, L.W, L.H); g.globalCompositeOperation = 'source-over';
  }
  // a hand with nothing to do steps aside for the one that plays
  function dodge(idle, busy) { if (idle.key || !busy.key || Math.abs(busy.to - idle.home) > 235) return; const a = L.narrow ? 190 : L.x + L.w / 2 - 235, b = L.narrow ? 630 : L.x + L.w / 2 + 235; idle.home = busy.to < (a + b) / 2 ? b : a; }
  // twelve drawings a second, like hand-drawn film; the line itself changes on every third
  let count = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (!seen || now - last < 80) return; const dt = Math.min(0.3, (now - last) / 1000); last = now; phase = (phase + dt * real('voice.rate')) % 1;
    dodge(player, riffer); dodge(riffer, player);
    const moving = [riffer, player].some(h => Math.abs(h.x - (h.key ? h.to : h.home)) > 0.8 || h.moved !== h.key); [riffer, player].forEach(h => { h.moved = h.key; moveHand(h, L, 0.6); });
    if (calm) { shake = 0; if (moving || dirty || running()) { dirty = false; draw(); } return; }
    if (++count % 3 === 0) boil = (boil + 1) % 4; shake *= 0.8; if (shake < 0.05) shake = 0; dirty = false; draw();
  }
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (!seen && mine !== null) lift(); }, { threshold: 0.08 }).observe(box);
  new ResizeObserver(size).observe(box); small.addEventListener('change', build); build();
  document.fonts.load(`900 40px ${FACE}`).then(() => document.fonts.load(`400 20px ${FACE}`)).then(size); requestAnimationFrame(frame);
  return { cost(n = 10) { const t = performance.now(); for (let i = 0; i < n; i++) draw(); return (performance.now() - t) / n; } };
}
