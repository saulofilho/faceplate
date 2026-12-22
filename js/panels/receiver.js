import { lin, db, side, pct } from './scales.js';
export const STATIONS = [[0.2, 'Slow pad'], [0.52, 'Time signal'], [0.8, 'Night arpeggio']];
export const mhz = v => 88 + 20 * v;
export default {
  id: 'receiver', step: 'Listen', name: 'Receiver', kind: 'Hi-fi receiver, 1970s',
  lead: 'The same signal, now in a living room. Few controls, heavy knobs, and a warm light to come home to.',
  room: '#C79F5C', finish: 'aluminium', w: 1560, h: 480, tilt: 1.52, body: 'cabinet', view: { az: 0.32, el: 0.2 }, tag: 'FP-04', face: 'receiver',
  parts: [
    { t: 'meter', id: 'receiver.meter', x: 160, y: 135, w: 220, h: 160, watch: 'out', scaleText: ['0', '', '5', '', '10'], title: 'LEVEL', lit: true, note: 'A receiver shows its level to look alive as much as to inform.' },
    { t: 'dial', id: 'receiver.scale', x: 745, y: 135, w: 890, h: 160, follow: 'receiver.tune', from: 88, to_: 108, note: 'The longest thing on the panel. A long scale makes neighbouring stations easy to tell apart.' },
    { t: 'knob', id: 'receiver.tune', x: 1385, y: 135, r: 84, label: '', cap: 'spun', v: 0.34, slow: 0.35, to: mhz, fmt: n => `${n.toFixed(1)} MHz`, note: 'Large and heavy, so it coasts. Tuning is a search, and a search needs a control that is both fast and fine. Set SOURCE to FM to use it.' },
    { t: 'toggle', id: 'receiver.power', x: 90, y: 352, label: 'POWER', on: 'ON', off: 'OFF', v: 1, note: 'First on the left, where a reader starts.' },
    { t: 'knob', id: 'receiver.source', x: 250, y: 350, r: 38, label: 'SOURCE', cap: 'spun', steps: ['LINE', 'FM'], v: 0, note: 'LINE plays what the other three panels made. FM plays the tuner, with three stations to find.' },
    { t: 'knob', id: 'receiver.bass', x: 440, y: 350, r: 38, label: 'BASS', cap: 'spun', v: 0.5, detent: 0.5, to: lin(-12, 12), fmt: db, note: 'One knob for all the lows. Compare it with the ten faders of the equalizer.' },
    { t: 'knob', id: 'receiver.treble', x: 610, y: 350, r: 38, label: 'TREBLE', cap: 'spun', v: 0.5, detent: 0.5, to: lin(-12, 12), fmt: db, note: 'One knob for all the highs.' },
    { t: 'knob', id: 'receiver.balance', x: 780, y: 350, r: 38, label: 'BALANCE', cap: 'spun', v: 0.5, detent: 0.5, to: lin(-1, 1), fmt: side, note: 'For the chair that is not in the middle of the room.' },
    { t: 'toggle', id: 'receiver.loud', x: 930, y: 352, label: 'LOUDNESS', on: 'ON', off: 'OFF', v: 0, note: 'Lifts lows and highs for quiet listening, when the ear hears less of both.' },
    { t: 'led', id: 'receiver.lock', x: 1062, y: 338, watch: 'tuned', label: 'TUNED', note: 'Tells you to stop turning.' },
    { t: 'knob', id: 'receiver.volume', x: 1385, y: 352, r: 62, label: 'VOLUME', cap: 'spun', v: 0.6, to: v => v * v * 1.6, fmt: n => pct(n / 1.6), note: 'The one control everyone in the house uses: the second largest, at the edge, near the hand.' }],
  study: [
    ['Fewer choices, on purpose', 'Ten equalizer faders become BASS and TREBLE. The panel is for a listener, not for an engineer.'],
    ['Weight is a feature', 'The tuning knob is large because the movement is long. The size gives you speed at the rim and precision at the centre.'],
    ['Light sets the mood', 'The scale glows because this machine lives in a dark living room, next to people who are not working.'],
    ['Symmetry says furniture', 'Even gaps, one row, aluminium and walnut: it is made to sit beside a bookshelf.']],
};
