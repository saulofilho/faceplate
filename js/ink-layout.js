// Where everything sits in the ink print, in drawing units. No drawing here, so it can be tested.
const WHITE = [0, 2, 3, 5, 7, 8, 10], BLACK = [1, 4, 6, 9, 11], NAMES = ['A', 'A sharp', 'B', 'C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp'];
export const FIRST = 45;                                       // the A two octaves below 440 Hz
export const noteName = n => { const k = n - FIRST; return `${NAMES[k % 12]} ${Math.floor((n - 12) / 12)}`; };
export const KNOBS = ['cutoff', 'reso', 'amount', 'detune', 'glide', 'rate', 'depth', 'level'].map(k => `voice.${k}`);
export const KNOB_NAMES = ['CUTOFF', 'RING', 'SWEEP', 'DETUNE', 'GLIDE', 'RATE', 'DEPTH', 'LEVEL'];
export const FADERS = ['voice.attack', 'voice.decay'];
export function layout(narrow) {
  const L = narrow ? { W: 800, H: 1130, x: 40, y: 250, w: 720, panel: 246, keysH: 330, whites: 8, plug: 't' }
    : { W: 1600, H: 1000, x: 604, y: 180, w: 956, panel: 226, keysH: 310, whites: 15, plug: 'l' };
  L.narrow = narrow; L.keysY = L.y + L.panel; L.bottom = L.keysY + L.keysH; L.palm = L.H - 128;
  const kw = L.kw = (L.w - 28) / L.whites, x0 = L.x + 14; L.keys = [];
  for (let i = 0; i < L.whites; i++) L.keys.push({ note: FIRST + 12 * Math.floor(i / 7) + WHITE[i % 7], x: x0 + i * kw, y: L.keysY, w: kw, h: L.keysH, black: false });
  const last = L.keys[L.whites - 1].note;
  for (let n = FIRST; n < last; n++) if (BLACK.includes((n - FIRST) % 12)) { const left = L.keys.find(k => !k.black && k.note === n - 1); L.keys.push({ note: n, x: left.x + kw * 0.69, y: L.keysY, w: kw * 0.62, h: L.keysH * 0.56, black: true }); }
  L.last = last;
  const kx = narrow ? L.x + 16 : L.x + 236, step = narrow ? 98 : 96;
  L.plate = { x: kx, y: L.y + 16, w: step * 4 + 8, h: L.panel - 34 };
  L.knobs = KNOBS.map((id, i) => ({ id, x: kx + 4 + step * (i % 4 + 0.5), y: L.y + 56 + 93 * Math.floor(i / 4), r: 27 }));
  const fx = L.plate.x + L.plate.w + (narrow ? 44 : 50);
  L.faders = FADERS.map((id, i) => ({ id, x: fx + i * 58, y0: L.y + 42, y1: L.y + L.panel - 58 }));
  const rx = L.faders[1].x + 42; L.riffs = [0, 1, 2, 3].map(i => ({ i, x: rx + 34 + (i % 2) * 68, y: L.y + 58 + Math.floor(i / 2) * 78, r: 27 }));
  return L;
}
// A note that is not on this keyboard moves by octaves until it is.
export function fit(note, L) { while (note > L.last) note -= 12; while (note < FIRST) note += 12; return note; }
// The finger that reaches a key with the smallest move of the hand.
export function reach(handX, keyX, offsets) { let best = 0; offsets.forEach((o, i) => { if (Math.abs(keyX - o - handX) < Math.abs(keyX - offsets[best] - handX)) best = i; }); return best; }
