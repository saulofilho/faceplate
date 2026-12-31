# FACEPLATE

A study of sound panels. Four of them, built in 3D and wired in series, with every knob, fader, key and switch working.

**Page:** https://saulofilho.github.io/faceplate/

![The console panel](assets/share.png)

| Step | Panel | What it studies |
| --- | --- | --- |
| Make | Voice, a synthesizer voice | Signal flow from left to right, size as importance, patch cables |
| Mix | Console, a four-channel mixer | Repetition, colour with a job, distance as protection |
| Shape | Equalizer, ten bands in a rack | A row of faders that draws its own graph |
| Listen | Receiver, a living-room hi-fi | Few controls, weight, light |

The sound made on the Voice goes through the other three, so a setting on one panel is still heard on the next.

## The ink print

![A keyboard printed in ink, with a dark hand on the keys](assets/ink.jpg)

**Played by hand** is the same Voice without light, shadow or depth: a rough brush line, flat colour that misses the line
a little, three colours in all. The dark hand plays the riff. The light one is yours: click the keys, slide across them, or type
A to L. The knobs are the ones on the 3D panel, so moving one moves the other. All of it is drawn by code.

## What you can do

- Drag a knob up or down, drag a fader, click a key, a switch or a jack. Shift makes fine moves. Double-click resets.
- Point at any part to read why it looks the way it does.
- Drag the empty space to turn the panel. **Front** shows it flat, **Take apart** lifts the caps, the plate and the board.
- **Hide labels** removes the lettering: can you still find your way?
- Five finishes for every panel.
- When something keeps the page silent, it says what, and takes you there.
- Every control is also in a plain list, for the keyboard, for small screens and for browsers without WebGL.

## Install it

FACEPLATE is an app: install it from the browser menu ("Install", or "Add to Home Screen" on a phone) and it opens in its own window, also without internet. `sw.js` lists the files it keeps; it is generated, and needs a rebuild when a file is added, renamed or removed.

## Run it

No build step. Serve the folder and open it:

```bash
python3 -m http.server 9233
```

```bash
npm test
```

## How it is made

| File | What it holds |
| --- | --- |
| `js/panels/*.js` | One description per panel: parts, positions, notes, values. Everything else reads it |
| `js/state.js` | Where every control stands |
| `js/kit.js`, `js/face.js` | The kit of parts in 3D, and the printing on the plate |
| `js/stage.js` | Camera, light and dragging |
| `js/audio.js` | The sound, with the Web Audio API |
| `js/ink.js`, `js/ink-layout.js` | The ink print: the brush, the hands, the cables, and where everything sits |
| `js/chain.js` | Finds what keeps the page silent |

To add a panel, write a description and list it in `js/panels/index.js`. The tests check that its parts fit on the plate,
do not overlap, and have a name and a note.

[Three.js](https://threejs.org) (MIT) and the typefaces [Overpass](https://overpassfont.org), Londrina Solid and Jost (OFL) load from a CDN. The panels
are types, not copies of real products. The next steps are in [PLAN.md](PLAN.md).
