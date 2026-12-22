import voice from './voice.js';
import mixer from './console.js';
import equalizer from './equalizer.js';
import receiver from './receiver.js';
export const PANELS = [voice, mixer, equalizer, receiver];
export const PARTS = new Map(PANELS.flatMap(p => p.parts.map(q => [q.id, q])));
// a control is a part you can move; the others only show something
export const isControl = p => ['knob', 'fader', 'key', 'toggle', 'patch'].includes(p.t);
export const isSwitch = p => ['key', 'toggle', 'patch'].includes(p.t);
// what a position means, in words: "1.2 kHz", "SAW", "on"
export function read(p, v) {
  if (p.steps) return p.steps[v];
  if (p.t === 'toggle') return v ? p.on : p.off;
  if (p.t === 'patch') return v ? 'plugged in' : 'unplugged';
  if (p.t === 'key') return v ? 'on' : 'off';
  return p.fmt(p.to(v));
}
export const FINISHES = {
  grey: { name: 'Studio grey', plate: '#BEBEB9', ink: '#1F2023', body: '#2A2B30', cap: '#CFCEC8' },
  ink: { name: 'Ink black', plate: '#232428', ink: '#E6E2D6', body: '#141518', cap: '#D9D5C8' },
  black: { name: 'Anodized', plate: '#33363B', ink: '#F0EFEA', body: '#17181B', cap: '#C9CBCE', metal: true },
  aluminium: { name: 'Aluminium', plate: '#D5D4CF', ink: '#232326', body: '#2B2A29', cap: '#E2E1DC', metal: true },
  cream: { name: 'Cream', plate: '#E5D9BC', ink: '#33281C', body: '#3A2F26', cap: '#F1E8D0' },
};
export const HUES = { blue: '#3E627F', mustard: '#D09A34', red: '#B23A2E', amber: '#EBB548' };
// A name that makes sense away from the panel: "DRUMS level", "62 Hz", "CUTOFF".
export function nameOf(p) {
  const [panel, a, b] = p.id.split('.');
  if (panel === 'console' && b) return b === 'lamp' ? `${a.toUpperCase()} lamp` : `${a.toUpperCase()} ${b}`;
  if (panel === 'console' && a === 'master') return 'MASTER level';
  if (panel === 'console' && a === 'vu') return 'VU meter';
  if (panel === 'eq' && a === 'see') return `Spectrum, ${+b >= 1000 ? b / 1000 + ' kHz' : b + ' Hz'}`;
  if (panel === 'eq' && +a) return +a >= 1000 ? `${a / 1000} kHz` : `${a} Hz`;
  if (p.id === 'voice.attack') return 'ATTACK';
  if (p.id === 'voice.decay') return 'DECAY';
  if (p.id === 'voice.lamp') return 'LFO lamp';
  if (p.id === 'voice.toFilter') return 'Cable: LFO to cutoff';
  if (p.id === 'voice.toPitch') return 'Cable: LFO to pitch';
  if (p.id === 'receiver.tune') return 'TUNING';
  if (p.id === 'receiver.scale') return 'Tuning scale';
  if (p.id === 'receiver.meter') return 'Level meter';
  return p.label;
}
