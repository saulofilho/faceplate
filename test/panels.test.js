import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PANELS, PARTS, FINISHES, isControl, isSwitch, nameOf, read } from '../js/panels/index.js';
import { silentBecause } from '../js/chain.js';
import { get, set, reset, real, onChange } from '../js/state.js';
import { reception, vu, RIFFS } from '../js/audio.js';
import { fader } from '../js/panels/scales.js';
import { STATIONS } from '../js/panels/receiver.js';

const box = p => p.t === 'knob' ? [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]
  : p.t === 'fader' ? [p.x - 21, p.y0 - 12, p.x + 21, p.y1 + 12] : p.t === 'toggle' ? [p.x - 19, p.y - 30, p.x + 19, p.y + 30]
  : p.t === 'led' ? [p.x - 13, p.y - 13, p.x + 13, p.y + 13] : p.t === 'display' ? [p.x - 65, p.y - 38, p.x + 65, p.y + 38]
  : p.t === 'patch' ? [p.x - 15, p.y - 15, p.x + 15, p.y + 15] : [p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2];

test('four panels, in signal order, with every id used once', () => {
  assert.deepEqual(PANELS.map(p => p.id), ['voice', 'console', 'equalizer', 'receiver']);
  assert.equal(PARTS.size, PANELS.reduce((n, p) => n + p.parts.length, 0));
  for (const p of PANELS) { assert.ok(FINISHES[p.finish]); assert.equal(p.study.length, 4); }
});
test('parts stay on the plate and never overlap', () => {
  for (const d of PANELS) d.parts.forEach((p, i) => {
    const a = box(p); assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= d.w && a[3] <= d.h, `${p.id} is off the plate`);
    for (const q of d.parts.slice(i + 1)) { const b = box(q); assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${p.id} overlaps ${q.id}`); }
  });
});
test('every part has a name and a note, and names repeat only between panels', () => {
  for (const d of PANELS) { const names = d.parts.map(nameOf); assert.equal(new Set(names).size, names.length, d.id); d.parts.forEach((p, i) => { assert.ok(names[i], p.id); assert.ok(p.note?.length > 15, p.id); }); }
});
test('every control reads as words at both ends and in the middle', () => {
  for (const p of PARTS.values()) if (isControl(p)) for (const v of p.steps ? p.steps.keys() : isSwitch(p) ? [0, 1] : [0, 0.5, 1]) assert.doesNotMatch(String(read(p, v)), /undefined|NaN|Infinity/, p.id);
});
test('the state keeps values in range, tells listeners once, and resets', () => {
  let n = 0; onChange(() => n++);
  set('voice.cutoff', 3); assert.equal(get('voice.cutoff'), 1); set('voice.cutoff', 1); assert.equal(n, 1);
  set('voice.wave', 9); assert.equal(get('voice.wave'), 2);
  reset('voice.cutoff'); reset('voice.wave'); assert.equal(get('voice.cutoff'), 0.5);
  assert.ok(real('voice.cutoff') > 800 && real('voice.cutoff') < 1000);
});
test('it says why there is no sound', () => {
  assert.equal(silentBecause(get, false).panel, null);
  assert.equal(silentBecause(get, true), null);
  const why = (id, v) => { const was = get(id); set(id, v); const s = silentBecause(get, true); set(id, was); return s?.panel; };
  assert.equal(why('receiver.power', 0), 'receiver'); assert.equal(why('receiver.volume', 0), 'receiver');
  assert.equal(why('console.master', 0), 'console'); assert.equal(why('console.voice.mute', 1), 'console'); assert.equal(why('voice.level', 0), 'voice');
  set('console.play', 1); assert.equal(why('voice.level', 0), undefined); set('console.play', 0);
});
test('faders, meter, riffs and stations', () => {
  assert.equal(fader(0.8), 1); assert.equal(fader(0), 0);
  assert.equal(vu(0), 0); assert.equal(vu(1), 1); assert.ok(Math.abs(vu(Math.pow(10, -14 / 20)) - 0.75) < 1e-9);
  for (const r of RIFFS) assert.equal(r.length, 16);
  for (const [at] of STATIONS) { assert.equal(reception(at, at), 1); for (const [b] of STATIONS) if (b !== at) assert.ok(reception(b, at) < 0.001); }
});
