import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, fit, reach, noteName, KNOBS, KNOB_NAMES, FADERS } from '../js/ink-layout.js';
import { PARTS } from '../js/panels/index.js';
import { RIFFS } from '../js/audio.js';
for (const narrow of [false, true]) test(`the ${narrow ? 'narrow' : 'wide'} print: keys in order, controls apart and inside the case`, () => {
  const L = layout(narrow), notes = L.keys.map(k => k.note).sort((a, b) => a - b);
  notes.forEach((n, i) => assert.equal(n, notes[0] + i));
  for (const k of L.keys) assert.ok(k.x >= L.x && k.x + k.w <= L.x + L.w && k.y + k.h <= L.bottom, String(k.note));
  const boxes = [...[...L.knobs, ...L.riffs].map(q => [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r]), ...L.faders.map(f => [f.x - 21, f.y0 - 12, f.x + 21, f.y1 + 12])];
  boxes.forEach((a, i) => { assert.ok(a[0] > L.x && a[2] < L.x + L.w && a[1] > L.y && a[3] < L.keysY, `control ${i}`); for (const b of boxes.slice(i + 1)) assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `control ${i}`); });
  for (const r of RIFFS) for (const n of r) if (n) assert.ok(L.keys.some(k => k.note === fit(n, L)), String(n));
});
test('its controls are controls of the Voice', () => { assert.equal(KNOBS.length, KNOB_NAMES.length); for (const id of [...KNOBS, ...FADERS]) assert.ok(PARTS.has(id), id); });
test('names of notes and the nearest finger', () => { assert.equal(noteName(45), 'A 2'); assert.equal(noteName(60), 'C 4'); assert.equal(noteName(69), 'A 4'); assert.equal(reach(100, 150, [-50, 0, 50]), 2); assert.equal(reach(100, 10, [-50, 0, 50]), 0); });
