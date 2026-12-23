import { PANELS, FINISHES, isControl, isSwitch, nameOf, read } from './panels/index.js';
import { get, set, onChange } from './state.js';
import { start, stop, running } from './audio.js';
import { silentBecause } from './chain.js';
const $ = id => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
let now = PANELS.find(p => `#${p.id}` === location.hash) || PANELS[0], labels = true, apart = false, stage = null, part = null, loopOffered = false;
const finish = Object.fromEntries(PANELS.map(p => [p.id, p.finish])), rows = new Map();

function tell(p) {
  part = p; const c = p && isControl(p);
  $('r-name').textContent = p ? nameOf(p) : ''; $('r-value').textContent = c ? read(p, get(p.id)) : '';
  $('r-note').textContent = p ? p.note : 'Point at any part to see why it looks the way it does.';
}
function whySilent() {
  const s = silentBecause(get, running());
  for (const box of [$('silent'), $('ink-silent')]) {
    box.replaceChildren(); if (!s || !running()) continue; box.append(s.text);
    const far = box.id === 'ink-silent';
    if (far || s.panel !== now.id) box.append(' ', el('button', { type: 'button', textContent: 'Go there', onclick: () => { go(PANELS.find(p => p.id === s.panel)); if (far) $('stage').scrollIntoView({ block: 'center' }); } }));
  }
}
function paint(keep) { document.documentElement.style.setProperty('--room', now.room); stage?.show(now, finish[now.id], labels, keep); }
function go(p) {
  now = p; history.replaceState(null, '', `#${p.id}`);
  // the mixer and what follows need more than one sound: start the loop the first time you get there
  if (p.id !== 'voice' && !loopOffered) { loopOffered = true; set('console.play', 1); }
  [...$('steps').children].forEach((b, i) => PANELS[i] === p ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  $('name').textContent = p.name; $('kind').textContent = p.kind; $('lead').textContent = p.lead;
  $('notes').replaceChildren(...p.study.map(([h, t]) => el('li', {}, el('h3', { textContent: h }), el('p', { textContent: t }))));
  list(); swatches(); tell(null); if (apart) toggleApart(); paint(); whySilent();
}
function list() {
  rows.clear();
  $('controls').replaceChildren(...now.parts.filter(isControl).map(p => {
    const out = el('output'); let field;
    if (p.steps) { field = el('select', {}, ...p.steps.map((s, i) => el('option', { value: i, textContent: s }))); field.onchange = () => set(p.id, +field.value); }
    else if (isSwitch(p)) { field = el('input', { type: 'checkbox' }); field.onchange = () => set(p.id, field.checked); }
    else { field = el('input', { type: 'range', min: 0, max: 1, step: 0.01 }); field.oninput = () => set(p.id, +field.value); }
    field.onfocus = () => { stage?.point(p); tell(p); }; field.onblur = () => { stage?.point(null); };
    const up = () => { const v = get(p.id), t = read(p, v); if (field.type === 'checkbox') field.checked = !!v; else field.value = v; out.textContent = p.steps ? '' : t; if (field.type === 'range') field.setAttribute('aria-valuetext', t); };
    rows.set(p.id, up); up(); return el('label', {}, el('span', { textContent: nameOf(p) }), field, out);
  }));
}
function swatches() {
  $('finishes').replaceChildren(...Object.entries(FINISHES).map(([k, f]) => { const b = el('button', { type: 'button', title: f.name }); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.setAttribute('aria-checked', finish[now.id] === k); b.style.setProperty('--c', f.plate); b.onclick = () => { finish[now.id] = k; swatches(); paint(true); $('finishes').querySelector('[aria-checked=true]').focus(); }; return b; }));
}
function toggleApart() { apart = !apart; $('apart').setAttribute('aria-pressed', apart); stage?.apart(apart); }

$('steps').append(...PANELS.map(p => el('button', { type: 'button', textContent: p.step, onclick: () => go(p) })));
async function sound(want) {
  if (want) await start(); else await stop();
  $('sound').classList.toggle('on', running()); $('sound').textContent = running() ? 'Sound off' : 'Sound on';
  $('ink-sound').textContent = running() ? 'Stop the green hand' : 'Start the green hand'; whySilent();
}
$('sound').onclick = $('ink-sound').onclick = () => sound(!running());
document.querySelectorAll('[data-look]').forEach(b => { b.onclick = () => stage?.look(b.dataset.look); });
$('apart').onclick = toggleApart;
$('labels').onclick = () => { labels = !labels; $('labels').setAttribute('aria-pressed', !labels); paint(true); };
$('in').onclick = () => stage?.zoom(1.5); $('out').onclick = () => stage?.zoom(1 / 1.5);
onChange(id => { rows.get(id)?.(); if (part?.id === id) $('r-value').textContent = read(part, get(id)); whySilent(); });
addEventListener('hashchange', () => { const p = PANELS.find(x => `#${x.id}` === location.hash); if (p && p !== now) go(p); });
if (matchMedia('(max-width: 820px)').matches) $('plain').open = true;

go(now);
import('./ink.js').then(m => { window.INKPRINT = m.createInk($('ink'), () => running() || sound(true)); }).catch(e => console.error(e));
try {
  await Promise.race([Promise.all([700, 800].map(w => document.fonts.load(`${w} 20px Overpass`))), new Promise(r => setTimeout(r, 2500))]);
  const { createStage } = await import('./stage.js');
  stage = createStage($('view'), tell); paint(); window.FACEPLATE = { stage, get, set };
} catch (e) {
  console.error(e); document.body.classList.add('no3d'); $('plain').open = true;
  $('r-note').textContent = 'The 3D view did not start in this browser. Every control still works in the list below.';
}
