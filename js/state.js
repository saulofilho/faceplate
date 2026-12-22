import { PANELS, isControl, PARTS } from './panels/index.js';
// Where every control stands. The 3D, the plain controls and the sound all read this and nothing else.
const values = new Map(), first = new Map(), ears = new Set();
for (const p of PANELS) for (const q of p.parts) if (isControl(q)) { values.set(q.id, q.v); first.set(q.id, q.v); }
export const get = id => values.get(id);
export const real = id => { const p = PARTS.get(id), v = values.get(id); return p.to ? p.to(v) : v; };
export function set(id, v) {
  const p = PARTS.get(id);
  if (p.steps) v = Math.max(0, Math.min(p.steps.length - 1, Math.round(v)));
  else if (p.t === 'knob' || p.t === 'fader') v = Math.max(0, Math.min(1, v));
  else v = v ? 1 : 0;
  if (v === values.get(id)) return;
  values.set(id, v); ears.forEach(f => f(id, v));
}
export const reset = id => set(id, first.get(id));
export const onChange = f => { ears.add(f); };
