import { lin, exp, hz, pct, ms, side } from './scales.js';
const K = (id, x, y, r, label, note, o) => ({ t: 'knob', id, x, y, r, label, note, ...o });
export default {
  id: 'voice', step: 'Make', name: 'Voice', kind: 'Synthesizer voice, 1970s',
  lead: 'One note at a time, built from left to right: a wave, a filter, an envelope. The panel is the diagram of the sound.',
  room: '#8FA9A3', finish: 'ink', w: 1240, h: 640, tilt: 0.52, body: 'cheeks', view: { az: -0.3, el: 0.72 }, tag: 'FP-01', face: 'voice',
  groups: [
    { x: 30, y: 74, w: 330, h: 536, label: 'OSCILLATOR' },
    { x: 380, y: 74, w: 370, h: 536, label: 'FILTER' },
    { x: 770, y: 74, w: 240, h: 536, label: 'ENVELOPE' },
    { x: 1030, y: 74, w: 180, h: 536, label: 'LFO' }],
  arrows: [[360, 342, 380], [750, 342, 770]],
  parts: [
    K('voice.wave', 118, 190, 34, 'WAVE', 'A pointer knob, because it chooses instead of adjusting. It clicks from one wave to the next.', { cap: 'pointer', steps: ['SAW', 'SQUARE', 'TRI'], v: 0 }),
    K('voice.octave', 272, 190, 34, 'OCTAVE', 'The same pointer as WAVE: same shape, same kind of decision.', { cap: 'pointer', steps: ['-1', '0', '+1'], v: 1 }),
    K('voice.detune', 118, 360, 30, 'DETUNE', 'Moves a second wave slightly out of tune. A little goes a long way, so the first half of the turn is fine.', { v: 0.35, to: v => 40 * v * v, fmt: n => `${n.toFixed(1)} cents` }),
    K('voice.glide', 272, 360, 30, 'GLIDE', 'How long the pitch takes to slide between notes.', { v: 0.2, to: v => 0.25 * v * v, fmt: ms }),
    K('voice.riff', 118, 520, 34, 'RIFF', 'Four short phrases to listen with.', { cap: 'pointer', steps: ['1', '2', '3', '4'], v: 0 }),
    { t: 'toggle', id: 'voice.hold', x: 272, y: 520, label: 'HOLD', on: 'ON', off: 'OFF', v: 0, note: 'A bat switch shows its state from across the room, and you can feel it in the dark. HOLD keeps one note going.' },
    K('voice.cutoff', 565, 240, 66, 'CUTOFF', 'The biggest knob on the panel, because it is the one you play. A large cap also makes small moves easier.', { v: 0.5, to: exp(90, 9000), fmt: hz, big: true, ticks: 10 }),
    K('voice.reso', 465, 450, 30, 'RESONANCE', 'Rings at the cutoff. It sits just under CUTOFF, because one hand works both.', { v: 0.45, to: lin(0.5, 18), fmt: n => n.toFixed(1) }),
    K('voice.amount', 665, 450, 30, 'ENV AMOUNT', 'How far each note opens the filter. It lives in FILTER, not in ENVELOPE, because that is where you hear it.', { v: 0.5, to: lin(0, 4), fmt: n => `${n.toFixed(1)} oct` }),
    { t: 'patch', id: 'voice.toFilter', x: 665, y: 582, x2: 1080, y2: 582, label: 'CUTOFF IN', label2: 'OUT 1', color: '#D09A34', v: 1, note: 'A patch cable: the LFO moves the cutoff only while the cable is in. Click either jack to plug or unplug it.' },
    { t: 'fader', id: 'voice.attack', x: 838, y0: 180, y1: 400, label: 'A', note: 'Time for the note to arrive. Two faders side by side draw the shape of the note.', v: 0.05, to: v => 0.003 + 0.6 * v * v, fmt: ms },
    { t: 'fader', id: 'voice.decay', x: 942, y0: 180, y1: 400, label: 'D', note: 'Time for the note to fall away.', v: 0.5, to: v => 0.05 + 1.4 * v * v, fmt: ms },
    K('voice.level', 890, 494, 30, 'LEVEL', 'The last control on the way out, at the end of the signal path.', { v: 0.75, to: v => v * v, fmt: pct }),
    K('voice.rate', 1120, 190, 30, 'RATE', 'Speed of the slow wave that moves other things.', { v: 0.42, to: exp(0.1, 14), fmt: hz }),
    { t: 'led', id: 'voice.lamp', x: 1120, y: 278, watch: 'lfo', label: '', note: 'Blinks at the LFO rate: you see the speed before you hear it.' },
    K('voice.depth', 1120, 390, 30, 'DEPTH', 'How far the slow wave pushes whatever is patched to it.', { v: 0.35, to: v => v, fmt: pct }),
    { t: 'patch', id: 'voice.toPitch', x: 200, y: 446, x2: 1160, y2: 582, label: 'PITCH IN', label2: 'OUT 2', color: '#B23A2E', v: 0, note: 'The same LFO, sent to the pitch: vibrato, or a siren with DEPTH up.' }],
  study: [
    ['Read it like a sentence', 'Oscillator, filter, envelope: the blocks follow the signal, left to right. The small arrows between the frames say it once, quietly.'],
    ['Size is a promise', 'CUTOFF is twice as wide as its neighbours. Before you read a word, you know which control matters most.'],
    ['Two shapes, two jobs', 'Pointers choose from a list. Round caps move along a range. The shape tells you whether to expect a click.'],
    ['Cables show the hidden part', 'A mustard cable from the LFO to the filter is a setting you can see from the other side of the room.']],
};
export { side };
