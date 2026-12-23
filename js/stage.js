// The 3D view: camera, light, dragging. It reads and writes state.js and nothing else on the page.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPanel, halo, dispose } from './kit.js';
import { FINISHES, isControl, isSwitch } from './panels/index.js';
import { get, set, reset, real, onChange } from './state.js';
import { watch, running } from './audio.js';
const S = 0.01, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage(canvas, onPoint) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.5, 200), pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
  const sun = new THREE.DirectionalLight('#FFF8EC', 1.75); sun.position.set(-7, 13, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(sun, floor);
  let P = null, def = null, mark = null, dirty = true, apart = 0, apartTo = 0, zoom = 1, pan = [0, 0], view = { az: 0, el: 1 }, goal = { az: 0, el: 1 }, phase = 0, corners = [], middle = new THREE.Vector3(), drag = null, hot = null;
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();

  function show(d, finish, labels, keepView) {
    if (P) { scene.remove(P.root); dispose(P.root); } mark = null; hot = null;
    def = d; P = buildPanel(d, FINISHES[finish], labels); P.root.scale.setScalar(S); scene.add(P.root); P.explode(apart);
    for (const q of P.parts.values()) if (q.set) q.set(get(q.part.id)); follow();
    if (!keepView) { goal = { ...d.view }; view = calm ? { ...goal } : { az: goal.az + 0.35, el: goal.el }; zoom = 1; pan = [0, 0]; }
    measure(); dirty = true;
  }
  function follow() { for (const q of P.parts.values()) { if (q.follow) q.follow(get(q.part.follow)); if (q.light) q.light(get('receiver.power')); } }
  function measure() { P.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(P.root); b.getCenter(middle); corners = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) corners.push(new THREE.Vector3(x, y, z).sub(middle)); }
  onChange(id => { const q = P?.parts.get(id); if (q?.set) q.set(get(id)); if (P) follow(); dirty = true; });

  // Stand far enough away for every corner to fit, whatever the angle.
  function place() {
    const { az, el } = view, out = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3().crossVectors(out, right), ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect; let d = 0;
    for (const c of corners) { const z = c.dot(out); d = Math.max(d, Math.abs(c.dot(right)) / (tx * 0.94) + z, Math.abs(c.dot(up)) / (ty * 0.9) + z); }
    d /= zoom; const eye = middle.clone().addScaledVector(right, pan[0]).addScaledVector(up, pan[1]);
    cam.up.copy(up); cam.position.copy(eye).addScaledVector(out, d); cam.lookAt(eye); cam.userData = { right, up, unit: 2 * d * ty / canvas.clientHeight };
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }
  new ResizeObserver(size).observe(canvas); size();

  function pick(e) { const b = canvas.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); return ray.intersectObjects(P.hits, false)[0]?.object.userData.part || null; }
  function point(p, from) {
    if (hot === p) return; hot = p; if (mark) { mark.parent?.remove(mark); dispose(mark); mark = null; }
    if (p && P.parts.has(p.id)) { const q = P.parts.get(p.id); mark = halo(q.foot, '#E8A92E'); q.holder.add(mark); }
    dirty = true; if (from !== 'page') onPoint(p);
  }
  // how many screen pixels, and in which direction, a fader's full travel covers
  function travel(p) { const q = P.parts.get(p.id), a = q.holder.localToWorld(new THREE.Vector3(0, 0, 10)).project(cam), b = q.holder.localToWorld(new THREE.Vector3(0, -(p.y1 - p.y0), 10)).project(cam); return [(a.x - b.x) * canvas.clientWidth / 2, (b.y - a.y) * canvas.clientHeight / 2]; }
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return; const p = pick(e); canvas.setPointerCapture(e.pointerId); point(p);
    drag = { p, x: e.clientX, y: e.clientY, v: p && isControl(p) ? get(p.id) : 0, moved: 0, dir: p?.t === 'fader' ? travel(p) : null, acc: 0 };
    if (p && isControl(p)) { canvas.style.cursor = 'grabbing'; if (e.pointerType !== 'mouse') e.preventDefault(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { const p = pick(e); if (e.pointerType === 'mouse') { point(p); canvas.style.cursor = p ? isControl(p) ? isSwitch(p) ? 'pointer' : 'grab' : 'help' : 'move'; } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, p = drag.p; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy)); drag.x = e.clientX; drag.y = e.clientY;
    if (p && isControl(p)) {
      if (isSwitch(p)) return;
      const fine = e.shiftKey ? 0.2 : 1;
      if (drag.dir) { const [a, b] = drag.dir; drag.v += fine * (dx * a + dy * b) / (a * a + b * b); } else drag.v += fine * (dx - dy) / (p.steps ? 45 : 190 / (p.slow || 1));
      if (!p.steps) drag.v = clamp(drag.v, -0.05, 1.05);
      set(p.id, p.detent !== undefined && Math.abs(drag.v - p.detent) < 0.022 ? p.detent : drag.v); return;
    }
    if (zoom > 1) { const u = cam.userData.unit; pan[0] = clamp(pan[0] - dx * u, -9, 9); pan[1] = clamp(pan[1] + dy * u, -6, 6); } else { goal.az = view.az = clamp(view.az - dx * 0.006, -1.25, 1.25); goal.el = view.el = clamp(view.el + dy * 0.005, 0.05, 1.5); }
    dirty = true;
  });
  const end = e => { if (!drag) return; const { p, moved } = drag; drag = null; canvas.style.cursor = ''; if (e.type === 'pointerup' && p && isControl(p) && moved < 6) { if (isSwitch(p)) set(p.id, !get(p.id)); else if (p.steps) set(p.id, (get(p.id) + 1) % p.steps.length); } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag) point(null); });
  canvas.addEventListener('dblclick', e => { const p = pick(e); if (p && isControl(p) && !isSwitch(p) && !p.steps) reset(p.id); });
  // on a touch screen a finger on a control moves it, and anywhere else it scrolls the page
  canvas.addEventListener('touchstart', e => { const t = e.touches[0]; if (zoom > 1 || (t && isControl(pick(t) || {}))) e.preventDefault(); }, { passive: false });

  let last = 0, seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; dirty = true; }).observe(canvas);
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!P || !seen || !canvas.clientWidth) return;
    const ease = calm ? 1 : 1 - Math.exp(-dt * 7);
    for (const k of ['az', 'el']) if (Math.abs(goal[k] - view[k]) > 1e-4) { view[k] += (goal[k] - view[k]) * ease; dirty = true; }
    if (Math.abs(apartTo - apart) > 1e-4) { apart += (apartTo - apart) * ease; if (Math.abs(apartTo - apart) < 1e-3) apart = apartTo; P.explode(apart); measure(); dirty = true; }
    phase = (phase + dt * real('voice.rate')) % 1;
    const live = running(); for (const q of P.parts.values()) if (q.show) q.show(q.part.watch === 'lfo' ? (live && phase < 0.5 ? 1 : 0) : +watch(q.part.watch, now), dt);
    if (live || dirty || settle > 0) { settle = live || dirty ? 60 : settle - 1; dirty = false; place(); R.render(scene, cam); }
  }
  let settle = 60; requestAnimationFrame(frame);
  return {
    show, point: p => point(p, 'page'),
    look(name) { zoom = 1; pan = [0, 0]; goal = name === 'front' ? { az: 0, el: clamp(Math.PI / 2 - def.tilt, 0.05, 1.5) } : { ...def.view }; dirty = true; },
    apart(on) { apartTo = on ? 1 : 0; if (on) goal = def.tilt < 1 ? { az: def.view.az * 1.8, el: 0.3 } : { az: Math.sign(def.view.az) * 0.98, el: 0.24 }; else goal = { ...def.view }; zoom = 1; pan = [0, 0]; dirty = true; },
    zoom(k) { zoom = clamp(zoom * k, 1, 4); if (zoom === 1) pan = [0, 0]; canvas.style.touchAction = zoom > 1 ? 'none' : 'pan-y'; dirty = true; return zoom; },
    // where a part is on screen, for tests
    where(id) { const q = P.parts.get(id), v = new THREE.Vector3((q.boxAt || [0, 0])[0], (q.boxAt || [0, 0])[1], 8); q.holder.localToWorld(v).project(cam); const b = canvas.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; },
    snapshot() { place(); R.render(scene, cam); return canvas.toDataURL('image/png'); },
  };
}
