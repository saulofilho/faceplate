import { lin, exp, hz, side, fader, faderDb } from './scales.js';
const CH = [['drums', 'DRUMS'], ['bass', 'BASS'], ['keys', 'KEYS'], ['voice', 'VOICE']];
const X = i => 122 + i * 176;
const strips = CH.flatMap(([id, name], i) => [
  { t: 'lamp', id: `console.${id}.lamp`, x: X(i), y: 88, w: 128, h: 36, legend: name, watch: `ch:${id}`, note: `Lights up when ${name.toLowerCase()} can be heard. The name is the lamp, so there is nothing to match up.` },
  { t: 'knob', id: `console.${id}.tone`, x: X(i), y: 186, r: 27, label: 'TONE', v: 1, to: exp(180, 18000), fmt: hz, color: 'blue', note: 'Takes the highs off. Blue caps mean tone, on every strip.' },
  { t: 'knob', id: `console.${id}.pan`, x: X(i), y: 298, r: 27, label: 'PAN', v: 0.5, detent: 0.5, to: lin(-1, 1), fmt: side, color: 'mustard', note: 'Left or right. Mustard caps mean place. Straight up is the centre, so you can check the row at a glance.' },
  { t: 'key', id: `console.${id}.mute`, x: X(i), y: 410, w: 96, h: 46, label: 'MUTE', v: 0, lamp: 'red', note: 'Red, because a lit MUTE is the usual answer to "why is there no sound?"' },
  { t: 'fader', id: `console.${id}.level`, x: X(i) + 14, y0: 500, y1: 676, label: '', scale: true, v: [0.8, 0.76, 0.7, 0.74][i], to: fader, fmt: faderDb, note: 'Long travel, for fine moves. The thick line at 8 is unity: the sound leaves as loud as it came in.' }]);
export default {
  id: 'console', step: 'Mix', name: 'Console', kind: 'Mixing console, 1980s',
  lead: 'Four sounds become one. Learn the first strip and you already know the other three.',
  room: '#979896', finish: 'grey', w: 1420, h: 760, tilt: 0.13, body: 'cheeks', view: { az: -0.2, el: 0.98 }, tag: 'FP-02', face: 'console',
  groups: [{ x: 22, y: 26, w: 716, h: 708, label: 'CHANNELS' }, { x: 752, y: 26, w: 196, h: 708, label: 'MASTER', heavy: true }, { x: 962, y: 26, w: 436, h: 708, label: 'MONITOR' }],
  rules: [1, 2, 3].map(i => [X(i) - 88, 70, 716]),
  parts: [
    ...strips,
    { t: 'led', id: 'console.signal', x: 850, y: 100, watch: 'signal', label: 'SIGNAL', note: 'On while sound leaves the console.' },
    { t: 'knob', id: 'console.width', x: 850, y: 230, r: 27, label: 'WIDTH', v: 0.7, to: v => v, fmt: n => `${Math.round(n * 100)}%`, note: 'Scales every PAN knob at once, from mono to full stereo.' },
    { t: 'fader', id: 'console.master', x: 864, y0: 400, y1: 676, label: '', scale: true, wide: true, color: 'red', v: 0.8, to: fader, fmt: faderDb, note: 'Red and wider than the rest: it changes everything, so your hand should never find it by mistake.' },
    { t: 'meter', id: 'console.vu', x: 1180, y: 190, w: 370, h: 230, watch: 'mix', scaleText: ['-20', '-10', '-5', '0', '+3'], title: 'VU', note: 'A needle is slow on purpose. It shows how loud the music feels, not every peak.' },
    { t: 'display', id: 'console.bpm', x: 1092, y: 408, digits: 3, watch: 'bpm', label: 'BPM', note: 'Red digits read well in a dark room.' },
    { t: 'knob', id: 'console.tempo', x: 1290, y: 408, r: 36, label: 'TEMPO', v: 0.42, to: v => Math.round(70 + 90 * v), fmt: n => `${n} BPM`, note: 'Next to its own display, so the hand and the eye work in one place.' },
    { t: 'key', id: 'console.play', x: 1180, y: 610, w: 330, h: 84, label: 'PLAY', v: 0, lamp: 'amber', note: 'The largest key on the panel starts and stops the loop.' }],
  study: [
    ['Repetition is a kindness', 'Every strip has the same parts in the same places. Four channels cost no more to learn than one.'],
    ['Colour has a job', 'Blue is tone, mustard is place, red is danger. Cover the labels and you can still find your way.'],
    ['The fader is a picture', 'A row of faders shows the balance of the mix without a screen.'],
    ['Distance prevents accidents', 'The master sits behind a thick line, away from the channels, in its own colour.']],
};
