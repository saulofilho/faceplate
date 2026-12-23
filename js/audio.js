// The sound behind the panels: voice -> console -> equalizer -> receiver -> your speakers.
import { get, real, onChange } from './state.js';
import { BANDS } from './panels/equalizer.js';
import { STATIONS } from './panels/receiver.js';
let C = null, N = null, on = false, timer = 0, next = 0, step = 0, held = 0, quiet = 0;
const players = new Set();
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const WAVES = ['sawtooth', 'square', 'triangle'];
const _ = null;
export const RIFFS = [
  [45, _, 57, 45, _, 48, 52, _, 45, _, 57, 55, _, 52, 48, 50],
  [57, _, _, 60, _, _, 64, _, 62, _, _, 60, _, _, 55, _],
  [45, 45, _, 45, _, 45, 48, _, 45, 45, _, 45, 52, _, 50, 48],
  [69, 64, 60, 57, 69, 64, 60, 57, 67, 64, 60, 55, 67, 64, 59, 55]];
const ROOTS = [33, 29, 36, 31];                                   // A F C G
const CHORDS = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]];
const smooth = (p, v, t = 0.02) => p.setTargetAtTime(v, C.currentTime, t);
const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
const biquad = (type, f, q = 0.7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
const analyser = n => { const a = C.createAnalyser(); a.fftSize = n; a.smoothingTimeConstant = 0.72; return a; };
const chain = (...n) => n.reduce((a, b) => (a.connect(b), b));

function build() {
  const n = N = { ch: {}, eq: [] };
  // voice: two oscillators, a filter, an envelope that drives both the loudness and the cutoff, one slow wave
  n.o1 = C.createOscillator(); n.o2 = C.createOscillator(); n.filter = biquad('lowpass', 800);
  n.env = C.createConstantSource(); n.env.offset.value = 0; n.vca = gain(0); n.amount = gain(0); n.voice = gain(0.5);
  n.lfo = C.createOscillator(); n.toFilter = gain(0); n.toPitch = gain(0);
  const a = gain(0.24), b = gain(0.24); n.o1.connect(a); n.o2.connect(b); a.connect(n.filter); b.connect(n.filter);
  chain(n.filter, n.vca, n.voice);
  n.env.connect(n.vca.gain); chain(n.env, n.amount, n.filter.detune);
  chain(n.lfo, n.toFilter, n.filter.detune); n.lfo.connect(n.toPitch); n.toPitch.connect(n.o1.detune); n.toPitch.connect(n.o2.detune);
  [n.o1, n.o2, n.env, n.lfo].forEach(o => o.start());
  // console
  n.master = gain(1);
  for (const id of ['drums', 'bass', 'keys', 'voice']) {
    const c = n.ch[id] = { in: gain(1), tone: biquad('lowpass', 18000), pan: C.createStereoPanner(), level: gain(0), see: analyser(512) };
    chain(c.in, c.tone, c.level, c.pan, n.master); c.level.connect(c.see);
  }
  n.voice.connect(n.ch.voice.in);
  n.mixSee = analyser(1024); n.master.connect(n.mixSee);
  // equalizer
  let last = n.master;
  for (const f of BANDS) { const q = biquad('peaking', f, 1.2); last.connect(q); last = q; n.eq.push(q); }
  n.eqGain = gain(1); last.connect(n.eqGain); n.bandSee = analyser(4096); n.eqGain.connect(n.bandSee);
  // receiver, with a small tuner of its own
  n.line = gain(1); n.fm = gain(0); n.eqGain.connect(n.line);
  n.low = biquad('lowshelf', 120); n.high = biquad('highshelf', 6000); n.loudLow = biquad('lowshelf', 90); n.loudHigh = biquad('highshelf', 8000);
  n.balance = C.createStereoPanner(); n.volume = gain(0); n.power = gain(1); n.limit = C.createDynamicsCompressor();
  n.limit.threshold.value = -4; n.limit.ratio.value = 14; n.limit.attack.value = 0.003;
  n.line.connect(n.low); n.fm.connect(n.low);
  n.outSee = analyser(1024);
  chain(n.low, n.high, n.loudLow, n.loudHigh, n.balance, n.volume, n.power, n.limit, C.destination); n.limit.connect(n.outSee);
  const len = C.sampleRate * 2, buf = C.createBuffer(1, len, C.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  n.noise = buf;
  const hiss = C.createBufferSource(); hiss.buffer = buf; hiss.loop = true; n.hiss = gain(0); chain(hiss, biquad('bandpass', 2600, 0.4), n.hiss, n.fm); hiss.start();
  n.stations = STATIONS.map(() => { const g = gain(0); g.connect(n.fm); return g; });
  [45, 52, 60, 64].forEach((m, i) => { const o = C.createOscillator(), g = gain(0.09), s = C.createOscillator(), sg = gain(0.04); o.type = 'triangle'; o.frequency.value = midi(m); s.frequency.value = 0.07 + i * 0.03; chain(s, sg, g.gain); chain(o, g, n.stations[0]); o.start(); s.start(); });
}
// How strongly a station comes in, 0 to 1, for a position of the tuning knob.
export const reception = (v, at) => Math.exp(-Math.pow((v - at) / 0.018, 2));
export const bestReception = v => Math.max(...STATIONS.map(([at]) => reception(v, at)));

function apply(id) {
  if (!C) return;
  const n = N, all = id === undefined, is = (...k) => all || k.some(x => id.startsWith(x));
  if (is('voice.wave')) n.o1.type = n.o2.type = WAVES[get('voice.wave')];
  if (is('voice.detune')) { n.o1.detune.setTargetAtTime(-real('voice.detune') / 2, C.currentTime, 0.02); n.o2.detune.setTargetAtTime(real('voice.detune') / 2, C.currentTime, 0.02); }
  if (is('voice.cutoff')) smooth(n.filter.frequency, real('voice.cutoff'));
  if (is('voice.reso')) smooth(n.filter.Q, real('voice.reso'));
  if (is('voice.amount')) smooth(n.amount.gain, real('voice.amount') * 1200);
  if (is('voice.level')) smooth(n.voice.gain, real('voice.level') * 0.9);
  if (is('voice.rate')) smooth(n.lfo.frequency, real('voice.rate'));
  if (is('voice.depth', 'voice.to')) { const d = real('voice.depth'); smooth(n.toFilter.gain, get('voice.toFilter') * d * 3000); smooth(n.toPitch.gain, get('voice.toPitch') * d * d * 900); }
  if (is('voice.hold')) hold();
  if (is('console')) {
    for (const [k, c] of Object.entries(n.ch)) {
      const p = `console.${k}.`;
      smooth(c.tone.frequency, real(p + 'tone')); smooth(c.pan.pan, real(p + 'pan') * real('console.width'));
      smooth(c.level.gain, get(p + 'mute') ? 0 : real(p + 'level'), 0.012);
    }
    smooth(n.master.gain, real('console.master'));
  }
  if (is('eq')) { BANDS.forEach((f, i) => smooth(n.eq[i].gain, get('eq.on') ? real(`eq.${f}`) : 0)); smooth(n.eqGain.gain, get('eq.on') ? Math.pow(10, real('eq.gain') / 20) : 1); }
  if (is('receiver')) {
    const fm = get('receiver.source') === 1, v = get('receiver.tune'), best = bestReception(v);
    smooth(n.line.gain, fm ? 0 : 1); smooth(n.fm.gain, fm ? 1 : 0);
    STATIONS.forEach(([at], i) => smooth(n.stations[i].gain, reception(v, at))); smooth(n.hiss.gain, 0.13 * (1 - best));
    smooth(n.low.gain, real('receiver.bass')); smooth(n.high.gain, real('receiver.treble'));
    smooth(n.loudLow.gain, get('receiver.loud') ? 7 : 0); smooth(n.loudHigh.gain, get('receiver.loud') ? 4 : 0);
    smooth(n.balance.pan, real('receiver.balance')); smooth(n.volume.gain, real('receiver.volume')); smooth(n.power.gain, get('receiver.power'), 0.05);
  }
}
function hold() {
  const e = N.env.offset, t = C.currentTime; e.cancelScheduledValues(t);
  e.setTargetAtTime(get('voice.hold') ? 0.8 : 0, t, 0.03);
  if (get('voice.hold')) pitch(45, t);
}
function pitch(note, t) {
  const f = midi(note + 12 * (get('voice.octave') - 1)), g = Math.max(0.001, real('voice.glide') / 4);
  N.o1.frequency.setTargetAtTime(f, t, g); N.o2.frequency.setTargetAtTime(f, t, g);
}
// A key under your own finger. The riff waits until you have been away for a moment.
export const onRiffNote = f => { players.add(f); };
export function keyDown(note) {
  if (!on) return; held = note; const t = C.currentTime, e = N.env.offset;
  for (const p of [e, N.o1.frequency, N.o2.frequency]) p.cancelScheduledValues(t);
  pitch(note, t); e.setTargetAtTime(1, t, real('voice.attack') / 3);
}
export function keyUp() {
  if (!held) return; held = 0; if (!C) return; const t = C.currentTime; quiet = t + 1.1;
  if (!get('voice.hold')) { N.env.offset.cancelScheduledValues(t); N.env.offset.setTargetAtTime(0, t, real('voice.decay') / 3); }
}
function blip(out, type, f, t, len, vol, f2) {
  const o = C.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * 0.5);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  chain(o, g, out); o.start(t); o.stop(t + len + 0.02);
}
function hit(out, f, t, len, vol, type = 'highpass') {
  const s = C.createBufferSource(), g = gain(0); s.buffer = N.noise; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  chain(s, biquad(type, f), g, out); s.start(t, Math.random()); s.stop(t + len + 0.02);
}
function schedule(i, t) {
  const s = i % 16, bar = Math.floor(i / 16) % 4, note = RIFFS[get('voice.riff')][s];
  if (note && !get('voice.hold') && !held && t > quiet) {
    players.forEach(f => f(note, Math.max(0, t - C.currentTime)));
    const e = N.env.offset, a = real('voice.attack'), d = real('voice.decay');
    pitch(note, t); e.setTargetAtTime(1, t, a / 3); e.setTargetAtTime(0, t + a * 1.2, d / 3);
  }
  if (get('console.play')) {
    const { drums, bass, keys } = N.ch;
    if (s === 0 || s === 8 || (s === 10 && bar % 2)) blip(drums.in, 'sine', 150, t, 0.34, 0.8, 44);
    if (s === 4 || s === 12) { hit(drums.in, 1500, t, 0.17, 0.34); blip(drums.in, 'triangle', 210, t, 0.1, 0.25, 150); }
    if (s % 2 === 0) hit(drums.in, 7800, t, s === 14 ? 0.16 : 0.045, s % 4 ? 0.2 : 0.12);
    if ([0, 3, 6, 8, 11, 14].includes(s)) blip(bass.in, 'triangle', midi(ROOTS[bar] + (s === 14 ? 12 : 0)), t, 0.3, 0.55);
    if (s === 2 || s === 7 || s === 10) CHORDS[bar].forEach(m => { blip(keys.in, 'triangle', midi(m + 12), t, 0.5, 0.13); blip(keys.in, 'sine', midi(m + 24), t, 0.3, 0.05); });
  }
  if (get('receiver.source') === 1) {
    if (i % 4 === 0) blip(N.stations[1], 'sine', i % 32 === 0 ? 1600 : 1000, t, i % 32 === 0 ? 0.5 : 0.11, 0.3);
    blip(N.stations[2], 'triangle', midi([57, 60, 64, 67, 71, 67, 64, 60][i % 8] + (bar === 3 ? -2 : 0)), t, 0.4, 0.2);
  }
}
function tick() {
  if (next < C.currentTime) next = C.currentTime + 0.05;
  while (next < C.currentTime + 0.14) { schedule(step++, next); next += 60 / real('console.tempo') / 4; }
}
export async function start() {
  if (!C) { C = new (window.AudioContext || window.webkitAudioContext)(); build(); apply(); onChange(apply); }
  await C.resume(); on = true; step = 0; next = C.currentTime + 0.06; clearInterval(timer); timer = setInterval(tick, 30);
}
export async function stop() { on = false; clearInterval(timer); if (C) await C.suspend(); }
export const running = () => on;

const wave = new Float32Array(1024), freq = new Float32Array(2048);
function rms(a) { const b = wave.subarray(0, a.fftSize); a.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; return Math.sqrt(s / b.length); }
const VU = [[-60, 0], [-20, 0.04], [-10, 0.27], [-5, 0.5], [0, 0.75], [3, 1]];
export function vu(level) {                                       // 0 VU stands at -14 dB below full scale
  const x = 20 * Math.log10(Math.max(level, 1e-6)) + 14;
  for (let i = 1; i < VU.length; i++) if (x < VU[i][0]) return Math.max(0, VU[i - 1][1] + (x - VU[i - 1][0]) / (VU[i][0] - VU[i - 1][0]) * (VU[i][1] - VU[i - 1][1]));
  return 1;
}
let stamp = -1;
// What a lamp or a meter shows right now, 0 to 1.
export function watch(what, now) {
  if (what === 'bpm') return real('console.tempo');
  if (what === 'tuned') return get('receiver.source') === 1 && get('receiver.power') && bestReception(get('receiver.tune')) > 0.6 ? 1 : 0;
  if (!on) return 0;
  if (what.startsWith('ch:')) return rms(N.ch[what.slice(3)].see) > 0.0015 ? 1 : 0;
  if (what === 'signal') return rms(N.mixSee) > 0.0015 ? 1 : 0;
  if (what === 'mix') return vu(rms(N.mixSee));
  if (what === 'out') return vu(rms(N.outSee));
  if (what.startsWith('band:')) {
    if (stamp !== now) { N.bandSee.getFloatFrequencyData(freq); stamp = now; }
    const f = BANDS[+what.slice(5)], w = C.sampleRate / 4096; let m = -120;
    for (let k = Math.max(1, Math.floor(f / 1.41 / w)); k <= Math.ceil(f * 1.41 / w) && k < 2048; k++) m = Math.max(m, freq[k]);
    return Math.max(0, Math.min(1, (m + 88 + 3 * Math.log2(f / 250)) / 66));
  }
  return 0;
}
