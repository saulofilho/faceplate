// The printing on the plate: frames, ticks and lettering, drawn once on a canvas.
export const FONT = 'Overpass';
export const angleOf = (p, v) => p.steps ? (v - (p.steps.length - 1) / 2) * (p.steps.length === 2 ? 80 : 50) : -135 + 270 * v;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export const type = (g, size, weight = 700) => { g.font = `${weight} ${size}px ${FONT}, "DIN Alternate", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function drawFace(def, fin, labels) {
  const k = 2, c = canvas(def.w * k, def.h * k), g = c.getContext('2d'), r = rnd(def.w);
  g.scale(k, k); g.fillStyle = fin.plate; g.fillRect(0, 0, def.w, def.h);
  if (fin.metal) for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; g.fillRect(r() * def.w - 200, r() * def.h, 200 + r() * 500, 0.6); }
  else for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * def.w, r() * def.h, 1, 1); }
  g.strokeStyle = g.fillStyle = fin.ink; g.lineCap = 'butt';
  const text = (s, x, y, size, o = {}) => { if (!labels || !s) return; type(g, size, o.weight); if (o.align) g.textAlign = o.align; g.letterSpacing = `${o.space ?? 0.6}px`; g.fillText(s, x, y + size * 0.07); };
  const line = (x1, y1, x2, y2, w = 1.5) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  for (const q of def.groups || []) {
    g.lineWidth = q.heavy ? 5 : 1.5; g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, 8); g.stroke();
    if (q.label && labels) { type(g, 17, 800); g.letterSpacing = '1.5px'; const w = g.measureText(q.label).width; g.fillStyle = fin.plate; g.fillRect(q.x + 18, q.y - 8, w + 16, 16); g.fillStyle = fin.ink; text(q.label, q.x + 26, q.y, 17, { align: 'left', weight: 800, space: 1.5 }); }
  }
  for (const [x, a, b] of def.rules || []) { g.globalAlpha = 0.45; line(x, a, x, b); g.globalAlpha = 1; }
  for (const [a, y, b] of def.arrows || []) { line(a + 2, y, b - 6, y, 2.5); g.beginPath(); g.moveTo(b - 1, y); g.lineTo(b - 10, y - 6); g.lineTo(b - 10, y + 6); g.fill(); }
  for (const [x1, y, x2, s] of def.lines || []) { g.globalAlpha = s === '0' ? 0.9 : 0.4; line(x1 + 18, y, x2, y, s === '0' ? 2 : 1); g.globalAlpha = 1; text(s, x1 + 8, y, 12, { align: 'right' }); }
  for (const p of def.parts) {
    if (p.t === 'knob') {
      const n = p.steps ? p.steps.length : (p.ticks || 10) + 1, R = p.r + (p.big ? 12 : 8);
      for (let i = 0; i < n; i++) {
        const a = angleOf(p, p.steps ? i : i / (n - 1)) * Math.PI / 180, s = Math.sin(a), q = -Math.cos(a), main = p.steps || i === 0 || i === n - 1 || (n % 2 && i === (n - 1) / 2);
        line(p.x + s * R, p.y + q * R, p.x + s * (R + (main ? 8 : 5)), p.y + q * (R + (main ? 8 : 5)), main ? 2.4 : 1.3);
        if (p.steps) text(p.steps[i], p.x + s * (R + 24), p.y + q * (R + 18), 13);
        else if (p.big) text(String(i), p.x + s * (R + 22), p.y + q * (R + 22), 14);
      }
      text(p.label, p.x, p.y + R + (p.big ? 34 : 18), p.big ? 24 : 15.5, { weight: p.big ? 800 : 700 });
    } else if (p.t === 'fader') {
      if (p.scale) for (let i = 0; i <= 10; i++) { const y = p.y1 + (p.y0 - p.y1) * i / 10, u = i === 8; line(p.x - (u ? 42 : 36), y, p.x - 26, y, u ? 4 : 1.4); if (i % 2 === 0) text(String(i), p.x - 52, y, 12); }
      text(p.label, p.x, p.y1 + 40, 16);
    } else if (p.t === 'toggle') { text(p.on, p.x, p.y - 44, 12.5); text(p.off, p.x, p.y + 45, 12.5); text(p.label, p.x, p.y + 70, 15.5); }
    else if (p.t === 'led') text(p.label, p.x, p.y + 28, 14);
    else if (p.t === 'display') text(p.label, p.x, p.y + 56, 15.5);
    else if (p.t === 'patch') { text(p.label, p.x, p.y - 29, 13); text(p.label2, p.x2, p.y2 - 29, 13); }
  }
  if (def.body === 'rack') { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(98, 0, 2, def.h); g.fillRect(def.w - 86, 0, 2, def.h); }
  return c;
}
export function drawMeter(p) {
  const k = 2, c = canvas(p.w * k, p.h * k), g = c.getContext('2d'), cx = p.w / 2, cy = p.h * 1.02, R = p.h * 0.72;
  g.scale(k, k); g.fillStyle = p.lit ? '#F3C66A' : '#EFE3BE'; g.fillRect(0, 0, p.w, p.h);
  g.strokeStyle = g.fillStyle = '#26211A';
  const at = t => -Math.PI / 2 + (t - 0.5) * 1.5, n = p.scaleText.length;
  g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, at(0), at(0.75)); g.stroke();
  g.strokeStyle = '#B23A2E'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R + 2, at(0.75), at(1)); g.stroke();
  p.scaleText.forEach((s, i) => { const t = i / (n - 1), a = at(t), hot = t > 0.76; g.strokeStyle = g.fillStyle = hot ? '#B23A2E' : '#26211A'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10)); g.stroke(); type(g, p.w * 0.052); g.fillText(s, cx + Math.cos(a) * (R + 23), cy + Math.sin(a) * (R + 23)); });
  g.fillStyle = '#26211A'; type(g, p.w * 0.085, 800); g.fillText(p.title, cx, p.h * 0.62);
  return c;
}
export function drawDial(p) {
  const k = 2, c = canvas(p.w * k, p.h * k), g = c.getContext('2d'), X = v => 50 + (p.w - 100) * v; g.scale(k, k);
  const f = g.createLinearGradient(0, 0, 0, p.h); f.addColorStop(0, '#5C3A0E'); f.addColorStop(0.5, '#C98A2B'); f.addColorStop(1, '#5C3A0E'); g.fillStyle = f; g.fillRect(0, 0, p.w, p.h);
  g.fillStyle = g.strokeStyle = '#FFF0C4';
  for (let i = 0; i <= 40; i++) { const x = X(i / 40), m = i % 4 === 0; g.lineWidth = m ? 3 : 1.4; g.beginPath(); g.moveTo(x, 92); g.lineTo(x, m ? 72 : 81); g.stroke(); if (m) { type(g, 26); g.fillText(String(88 + i / 2), x, 50); } }
  g.fillRect(X(0), 92, X(1) - X(0), 2); type(g, 16, 800); g.textAlign = 'left'; g.letterSpacing = '2px'; g.fillText('FM  MHz', 50, 128);
  return c;
}
export function legend(s, w, h, bg, ink, size) { const c = canvas(w * 3, h * 3), g = c.getContext('2d'); g.scale(3, 3); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; type(g, size, 800); g.letterSpacing = '1px'; g.fillText(s, w / 2, h / 2 + size * 0.08); return c; }
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function drawDigits(c, text) {
  const g = c.getContext('2d'), W = c.width / text.length, H = c.height; g.fillStyle = '#1A0705'; g.fillRect(0, 0, c.width, H);
  [...text].forEach((d, i) => { const x = i * W + W * 0.22, w = W * 0.52, y = H * 0.16, h = H * 0.34, b = W * 0.1, S = { a: [x, y, w, b], g: [x, y + h, w, b], d: [x, y + 2 * h, w, b], f: [x - b / 2, y + b, b, h - b], b: [x + w - b / 2, y + b, b, h - b], e: [x - b / 2, y + h + b, b, h - b], c: [x + w - b / 2, y + h + b, b, h - b] }; for (const s in S) { g.fillStyle = (SEG[d] || '').includes(s) ? '#FF4A30' : '#34100B'; g.fillRect(...S[s]); } });
}
export function wood() {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rnd(77); g.fillStyle = '#6B4227'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 150; i++) { const y = r() * 512, a = 3 + r() * 9; g.strokeStyle = r() < 0.6 ? `rgba(45,22,10,${0.1 + r() * 0.25})` : `rgba(168,110,66,${0.08 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 2.6; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 2 + y / 60) * a); g.stroke(); }
  return c;
}
