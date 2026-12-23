# FACEPLATE: project plan

**FACEPLATE** is a study of sound panels: how the front of an instrument, a mixer, an equalizer or a receiver tells your
hands what to do. Four panels are built in 3D from one small kit of parts. They are wired in series, so one sound goes
through all of them, and every knob, fader, key and switch changes it.

It started as the 3D console of SYNTH DESK, the same author's sibling project.

## The idea: four panels, one signal

| Step | Panel | What it studies |
| --- | --- | --- |
| 1. Make | **Voice**, a synthesizer voice | Left to right as signal flow; size as importance; patch cables |
| 2. Mix | **Console**, a four-channel mixer | Repetition: learn one strip and you know them all; colour for danger |
| 3. Shape | **Equalizer**, ten bands in a rack | A row of faders that draws its own graph |
| 4. Listen | **Receiver**, a hi-fi for the living room | One big knob, a lit scale, and few controls for people who are not engineers |

Settings stay when you move to the next panel, because the sound has already passed through it.

## The ink print

A section under the 3D panels that draws the Voice again as a two-dimensional print. It asks the opposite question: how much
can you take away before a panel stops being readable? It shares `js/state.js` with the panels. The style reference was a
picture from the user (brush lines, monster hands, tangled cables); the drawings, the lettering and the layout are our own.
It uses three colours only, chosen by the user: #F0DC82, #464D22 and #40360A. The two dark ones are close in value, so
the hands differ by light and dark instead of by hue.

## Rules

- No brands, logos or copies of a real product. The panels are types, not portraits.
- Every control does something you can hear or see. Nothing is decoration, except screws, handles and feet.
- One description per panel (`js/panels/*.js`): the 3D, the plain controls, the notes and the sound all read it.
- Every control has a plain HTML twin, so the page works with a keyboard or without WebGL.
- English only. No build step. Three.js comes from a CDN.

## Phases

| Phase | What | State |
| --- | --- | --- |
| 1 | Kit of parts, four panels, sound, finishes, exploded view, notes, plain controls | done, 2026-12-22 |
| 1b | The ink print: playable keyboard, two hands, shared knobs | done, 2026-12-23 |
| 2 | More panels: tape recorder transport, drum machine, test oscilloscope | open |
| 3 | A composer: lay out your own panel from the kit and save it as a file | open |
| 4 | Compare: two versions of one panel side by side, one with a layout mistake to find | open |
