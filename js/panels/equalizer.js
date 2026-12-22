import { lin, db } from './scales.js';
export const BANDS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const name = f => f >= 1000 ? `${f / 1000}K` : String(f);
const START = [0.62, 0.66, 0.58, 0.46, 0.42, 0.46, 0.5, 0.56, 0.62, 0.58];
export default {
  id: 'equalizer', step: 'Shape', name: 'Equalizer', kind: 'Rack equalizer, 1980s',
  lead: 'Ten faders, low notes on the left, high notes on the right. Their caps draw the curve they make.',
  room: '#C2785C', finish: 'black', w: 1600, h: 440, tilt: 1.42, body: 'rack', view: { az: -0.34, el: 0.2 }, tag: 'FP-03', face: 'equalizer',
  groups: [{ x: 232, y: 34, w: 838, h: 372, label: '' }, { x: 1086, y: 34, w: 412, h: 372, label: 'SPECTRUM' }],
  lines: [[262, 66, 1040, '+12'], [262, 200, 1040, '0'], [262, 334, 1040, '-12']],
  parts: [
    { t: 'toggle', id: 'eq.on', x: 164, y: 130, label: 'EQ', on: 'IN', off: 'OUT', v: 1, note: 'Out, the sound goes straight past. The honest test: flip it and ask if you made things better.' },
    { t: 'knob', id: 'eq.gain', x: 164, y: 292, r: 32, label: 'GAIN', v: 0.5, detent: 0.5, to: lin(-12, 12), fmt: db, note: 'Makes up for the loudness the faders add or take away. Louder always sounds better, so match it before you judge.' },
    ...BANDS.map((f, i) => ({ t: 'fader', id: `eq.${f}`, x: 300 + i * 79, y0: 66, y1: 334, label: name(f), v: START[i], detent: 0.5, slim: true, to: lin(-12, 12), fmt: db, note: `Lifts or cuts around ${f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz'}. The middle clicks: zero should be easy to find without looking.` })),
    ...BANDS.map((f, i) => ({ t: 'ladder', id: `eq.see.${f}`, x: 1126 + i * 37, y: 216, w: 24, h: 250, n: 12, watch: `band:${i}`, note: 'What comes out, band by band. It stands beside the faders in the same order, so cause and effect line up.' })),
  ],
  study: [
    ['The control is the display', 'You set the curve and read the curve in the same place. That is why it is called a graphic equalizer.'],
    ['Zero has a feeling', 'Each fader has a small notch in the middle. Your finger finds "no change" before your eye does.'],
    ['Low is left', 'The bands follow the order of a piano. The spectrum repeats that order, so you never translate.'],
    ['Built to be a neighbour', 'A rack unit has the same width as all the others. Handles and ears belong to the rack, not to the sound.']],
};
