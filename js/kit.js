// The kit of parts. Each builder returns { group, box, set(value), show(level, dt) }.
// Local space: x right, y up along the plate, z out of the plate; one unit is one unit of the panel drawing.
import * as THREE from 'three';
import { HUES } from './panels/index.js';
import { angleOf, drawFace, drawMeter, drawDial, drawDigits, legend, wood } from './face.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const metal = (color = '#C9CBCE', o = {}) => mat(color, { metalness: 0.95, roughness: 0.32, ...o });
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rod = (r1, r2, h, n = 40) => { const g = new THREE.CylinderGeometry(r2, r1, h, n); g.rotateX(Math.PI / 2); g.translate(0, 0, h / 2); return g; };
function rounded(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
const slab = (shape, depth, bevel = 1.5, seg = 3) => new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 20 }).translate(0, 0, bevel);
const block = (w, h, d, r = 4, b = 1.5) => slab(rounded(w - b * 2, h - b * 2, r), d, b);
function knurl(r, n) { const s = new THREE.Shape(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = r * (i % 4 < 2 ? 1 : 0.95); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; }
const picture = (c, w, h, o = {}) => mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.6, ...o }));

const make = {
  knob(p, fin) {
    const g = new THREE.Group(), r = p.r, hue = HUES[p.color];
    if (p.cap === 'pointer') {
      const s = new THREE.Shape(), q = r * 0.5; s.moveTo(-q, -r * 0.62); s.quadraticCurveTo(0, -r * 1.02, q, -r * 0.62); s.quadraticCurveTo(r * 0.62, 0, r * 0.13, r * 0.98); s.lineTo(-r * 0.13, r * 0.98); s.quadraticCurveTo(-r * 0.62, 0, -q, -r * 0.62);
      g.add(mesh(rod(r * 0.72, r * 0.7, 5), mat('#15161A')), mesh(slab(s, r * 0.72, 2.5), mat(fin.cap, { roughness: 0.42 }), 0, 0, 4), mesh(new THREE.BoxGeometry(2.6, r * 0.95, 1), mat('#17181B'), 0, r * 0.42, 4 + r * 0.72));
    } else if (p.cap === 'spun') {
      const h = Math.min(r * 0.9, 46);
      g.add(mesh(slab(knurl(r * 0.96, Math.round(r * 1.1)), h, 1.5, 2), metal('#BFC0C0', { roughness: 0.36 })), mesh(rod(r * 0.86, r * 0.82, 3, 64), metal('#E4E4E0', { roughness: 0.22 }), 0, 0, h), mesh(new THREE.BoxGeometry(Math.max(3, r * 0.06), r * 0.36, 1.4), mat('#2A2B2E'), 0, r * 0.58, h + 2.8));
    } else {
      const h = p.big ? r * 0.62 : r * 0.86, n = p.big ? 44 : 26;
      g.add(mesh(rod(r, r * 0.95, 6, 56), mat('#17181B', { roughness: 0.45 })), mesh(slab(knurl(r * 0.8, n), h, 1.8, 2), mat('#1D1E22', { roughness: 0.5 }), 0, 0, 5), mesh(rod(r * 0.66, r * 0.64, 2.5, 48), hue ? mat(hue, { roughness: 0.4 }) : mat(fin.cap, { roughness: 0.35, metalness: 0.25 }), 0, 0, 5 + h));
      const ink = '#F4F1E6'; g.add(mesh(new THREE.BoxGeometry(p.big ? 4.5 : 3.2, r * 0.44, 1.2), mat(hue ? ink : '#17181B'), 0, r * 0.42, 5 + h + 2.4), mesh(new THREE.BoxGeometry(p.big ? 4.5 : 3.2, 1.4, h - 3), mat(ink), 0, r * 0.8, 5 + h / 2), mesh(new THREE.BoxGeometry(p.big ? 4.5 : 3.2, r * 0.16, 1), mat(ink), 0, r * 0.88, 6));
    }
    return { group: g, box: [r * 2 + 8, r * 2 + 8, r * 0.8], set: v => { g.rotation.z = -angleOf(p, v) * Math.PI / 180; } };
  },
  fader(p, fin) {
    const g = new THREE.Group(), cap = new THREE.Group(), [w, h] = p.wide ? [58, 40] : p.slim ? [34, 21] : [42, 30], L = p.y1 - p.y0, mid = -L / 2;
    const c = p.color ? HUES[p.color] : fin.cap, s = new THREE.Shape(), d = p.wide ? 26 : 20;
    s.moveTo(-h / 2, 0); s.lineTo(-h / 2 + 3, d); s.quadraticCurveTo(0, d * 0.62, h / 2 - 3, d); s.lineTo(h / 2, 0); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: w - 3, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.5, bevelSegments: 2, curveSegments: 14 }); geo.translate(0, 0, -(w - 3) / 2); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI / 2); geo.computeBoundingBox(); if (geo.boundingBox.max.z < 5) geo.rotateY(Math.PI);
    cap.add(mesh(geo, mat(c, { roughness: 0.42 }), 0, 0, 5), mesh(new THREE.BoxGeometry(w - 1, 2.4, 1.4), mat(p.color ? '#F4F1E6' : '#17181B'), 0, 0, 5 + d * 0.81), mesh(new THREE.BoxGeometry(5, 11, 8), metal(), 0, 0, 0));
    g.add(cap);
    return { group: g, at: [p.x, p.y0], plateBits: [mesh(new THREE.BoxGeometry(7, L + 16, 1), mat('#08090A', { roughness: 0.9 }), 0, mid, 0.3)], box: [w + 12, L + h, 12], boxAt: [0, mid], set: v => { cap.position.y = -L * (1 - v); } };
  },
  key(p, fin, labels) {
    const g = new THREE.Group(), hue = HUES[p.lamp], cap = mesh(block(p.w, p.h, 17, 5, 2), mat(fin.cap), 0, 0, 3), face = picture(legend(labels ? p.label : '', p.w - 12, p.h - 12, '#FFFFFF', '#1B1B1E', Math.min(p.h * 0.36, 26)), p.w - 12, p.h - 12); face.position.z = 20.3; face.castShadow = false; g.add(cap, face);
    face.material.emissiveMap = face.material.map;
    return { group: g, plateBits: [mesh(block(p.w + 10, p.h + 10, 3, 6, 0.8), mat('#121316'))], box: [p.w + 8, p.h + 8, 20], set: v => { g.position.z = v ? -7 : 0; face.material.color.set(v ? hue : fin.cap); face.material.emissive.set(v ? hue : '#000'); face.material.emissiveIntensity = v ? 0.75 : 0; } };
  },
  toggle(p) {
    const g = new THREE.Group(), bat = new THREE.Group();
    bat.add(mesh(rod(3.6, 7, 40, 24), metal('#DADBDC', { roughness: 0.2 })), mesh(new THREE.SphereGeometry(7, 24, 16), metal('#DADBDC', { roughness: 0.2 }), 0, 0, 40)); bat.position.z = 5; g.add(bat);
    return { group: g, plateBits: [mesh(rod(19, 19, 3, 6), metal('#B9BBBE')), mesh(rod(12, 11, 8, 32), metal('#8F9194'))], box: [50, 80, 36], set: v => { bat.rotation.x = v ? -0.42 : 0.42; } };
  },
  patch(p) {
    const g = new THREE.Group(), a = V(0, 0, 0), b = V(p.x2 - p.x, -(p.y2 - p.y), 0), d = Math.abs(b.x), m = mat(p.color, { roughness: 0.5 }), cable = new THREE.Group(), bits = [];
    for (const q of [a, b]) {
      bits.push(mesh(rod(15, 15, 4, 6), metal('#BFC1C4'), q.x, q.y), mesh(rod(10, 9.5, 6, 32), metal('#A5A7AA'), q.x, q.y), mesh(rod(5.5, 5.5, 0.6, 24), mat('#050506'), q.x, q.y, 6));
      cable.add(mesh(rod(4.5, 4.5, 8, 20), metal(), q.x, q.y, 4), mesh(rod(9, 7, 30, 24), m, q.x, q.y, 10));
    }
    const sag = Math.min(46, d * 0.1), z = 58, curve = new THREE.CatmullRomCurve3([V(a.x, a.y, 38), V(a.x + d * 0.04, a.y - 4, z), V(d * 0.3, (a.y * 0.7 + b.y * 0.3) - sag * 0.8, z), V(d * 0.7, (a.y * 0.3 + b.y * 0.7) - sag, z), V(b.x - d * 0.04, b.y - 4, z), V(b.x, b.y, 38)]);
    cable.add(mesh(new THREE.TubeGeometry(curve, 90, 4.6, 12), m)); g.add(cable);
    const hits = [[a.x, a.y, 34, 34, 34], [b.x, b.y, 34, 34, 34]];
    return { group: g, plateBits: bits, box: [36, 36, 40], hits, loose: cable, set: v => { cable.visible = !!v; } };
  },
  led(p) {
    const g = new THREE.Group(), m = mat('#4A100B', { roughness: 0.25, emissive: '#FF2408', emissiveIntensity: 0 }), s = mesh(new THREE.SphereGeometry(9, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), m, 0, 0, 3); g.add(s);
    return { group: g, plateBits: [mesh(rod(13, 12, 4, 32), metal())], box: [34, 34, 12], show: v => { m.emissiveIntensity = v * 1.1; } };
  },
  lamp(p, fin, labels) {
    const g = new THREE.Group(), c = legend(labels ? p.legend : '', p.w, p.h, '#FFFFFF', '#1A1712', 20), f = picture(c, p.w - 6, p.h - 6), m = f.material; m.emissiveMap = m.map; m.emissive.set('#FFB84A'); f.position.z = 9.2; f.castShadow = false; g.add(f);
    return { group: g, plateBits: [mesh(block(p.w + 4, p.h + 4, 9, 4, 1.2), mat('#17181B'))], box: [p.w, p.h, 10], show: v => { m.emissiveIntensity = v * 0.85; m.color.set(v > 0.5 ? '#FFD283' : '#8E8871'); } };
  },
  meter(p) {
    const g = new THREE.Group(), f = picture(drawMeter(p), p.w, p.h, { emissive: '#FFFFFF', emissiveIntensity: p.lit ? 0.5 : 0.14 }); f.material.emissiveMap = f.material.map; f.position.z = 4; f.castShadow = false;
    const pin = new THREE.Group(), L = p.h * 0.8, clip = p.h * 0.18; pin.position.set(0, -p.h * 0.52, 8); pin.add(mesh(new THREE.BoxGeometry(2.4, L - clip, 1.2), mat('#17130E'), 0, clip + (L - clip) / 2, 0)); let at = 0;
    g.add(f, pin); frame(g, p.w, p.h, 12);
    return { group: g, box: [p.w, p.h, 14], show: (v, dt) => { at += (v - at) * (1 - Math.exp(-dt / 0.11)); pin.rotation.z = -(at - 0.5) * 1.5; } };
  },
  dial(p) {
    const g = new THREE.Group(), f = picture(drawDial(p), p.w, p.h, { emissive: '#FFFFFF', emissiveIntensity: 0.55 }); f.material.emissiveMap = f.material.map; f.position.z = 4; f.castShadow = false;
    const pin = mesh(new THREE.BoxGeometry(5, p.h - 26, 3), mat('#D6361F', { emissive: '#D6361F', emissiveIntensity: 0.6 }), 0, 0, 7); g.add(f, pin); frame(g, p.w, p.h, 12);
    return { group: g, box: [p.w, p.h, 14], follow: v => { pin.position.x = -p.w / 2 + 50 + (p.w - 100) * v; }, light: v => { f.material.emissiveIntensity = v ? 0.55 : 0; f.material.color.set(v ? '#FFFFFF' : '#5A5248'); } };
  },
  display(p) {
    const c = document.createElement('canvas'); c.width = 360; c.height = 200; const g = new THREE.Group(), f = picture(c, 126, 70, { emissive: '#FFFFFF', emissiveIntensity: 0.9 }); f.material.emissiveMap = f.material.map; f.position.z = 5; f.castShadow = false; g.add(f); frame(g, 126, 70, 9); let was = '';
    return { group: g, box: [130, 76, 10], show: v => { const s = String(Math.round(v)).padStart(p.digits, ' '); if (s !== was) { was = s; drawDigits(c, s); f.material.map.needsUpdate = true; } } };
  },
  ladder(p) {
    const g = new THREE.Group(), n = p.n, h = p.h / n, m = new THREE.InstancedMesh(new THREE.BoxGeometry(p.w, h - 5, 4), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n), glow = new THREE.InstancedMesh(new THREE.BoxGeometry(p.w, h - 5, 4.6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), M = new THREE.Matrix4(), col = new THREE.Color(); let at = 0, was = -1;
    for (let i = 0; i < n; i++) { M.makeTranslation(0, -p.h / 2 + h * (i + 0.5), 3); m.setMatrixAt(i, M); glow.setMatrixAt(i, M); m.setColorAt(i, col.set(i > 9 ? '#3A1210' : i > 7 ? '#3A2B10' : '#12301F')); glow.setColorAt(i, col.set(i > 9 ? '#FF4A30' : i > 7 ? '#FFB637' : '#4FE08A')); }
    glow.count = 0; g.add(m, glow);
    return { group: g, plateBits: [mesh(new THREE.BoxGeometry(p.w + 8, p.h + 8, 1.4), mat('#0B0C0E'))], box: [p.w + 8, p.h + 8, 8], show: (v, dt) => { at = Math.max(v, at - dt * 1.1); const k = Math.round(at * n); if (k !== was) { was = k; glow.count = k; } } };
  },
};
function frame(g, w, h, d) { const o = rounded(w + 16, h + 16, 8); o.holes.push(rounded(w, h, 3)); g.add(mesh(slab(o, d, 1.2), mat('#141518', { roughness: 0.4 }))); }
function screw(x, y) { const g = new THREE.Group(), a = (x * 7 + y * 3) % 3; g.add(mesh(rod(10, 9, 3.5, 28), metal('#B4B6B9')), mesh(new THREE.BoxGeometry(12, 2.2, 0.8), mat('#1A1B1D'), 0, 0, 3.5), mesh(new THREE.BoxGeometry(2.2, 12, 0.8), mat('#1A1B1D'), 0, 0, 3.5)); g.rotation.z = a; g.position.set(x, y, 0); return g; }

// Side view of the housing, in world axes: [z, y] points under and behind the plate.
function profile(def, out, back) {
  const t = def.tilt, n = [Math.sin(t), Math.cos(t)], d = [-Math.cos(t), Math.sin(t)], F = [0, front(def)], a = [F[0] + n[0] * out, F[1] + n[1] * out], b = [a[0] + d[0] * def.h, a[1] + d[1] * def.h], z = Math.min(a[0], b[0]) - back;
  return [[a[0], 12], a, b, [z, b[1]], [z, 12]];
}
const front = def => def.tilt > 1 ? 34 : 62;
function prism(pts, w, x, m) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - 4, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 }); g.rotateY(-Math.PI / 2); g.translate(x + w / 2 - 2, 0, 0); return mesh(g, m); }

export function buildPanel(def, fin, labels) {
  const root = new THREE.Group(), lean = new THREE.Group(), plate = new THREE.Group(), caps = new THREE.Group(), board = new THREE.Group(), parts = new Map(), hits = [];
  const X = x => x - def.w / 2, Y = y => def.h / 2 - y, t = def.tilt;
  lean.rotation.x = t - Math.PI / 2; lean.position.set(0, front(def) + def.h / 2 * Math.sin(t), -def.h / 2 * Math.cos(t)); lean.add(plate, caps, board); root.add(lean);
  // plate
  const map = tex(drawFace(def, fin, labels)); map.repeat.set(1 / def.w, 1 / def.h); map.offset.set(0.5, 0.5);
  const look = fin.metal ? { metalness: 0.45, roughness: 0.42 } : { roughness: 0.66 };
  const sheet = mesh(slab(rounded(def.w - 3, def.h - 3, 5), 7, 1.5), [new THREE.MeshStandardMaterial({ map, ...look }), mat(fin.plate, look)], 0, 0, -7); plate.add(sheet);
  const e = def.body === 'rack' ? [49, 34] : [16, 16]; for (const x of [e[0], def.w - e[0]]) for (const y of [e[1], def.h - e[1]]) plate.add(screw(X(x), Y(y)));
  // the circuit board under it, with the body of each part
  const pcb = mesh(new THREE.BoxGeometry(def.w - 40, def.h - 40, 5), mat('#1F5B42', { roughness: 0.5 }), 0, 0, -44); board.add(pcb);
  const tin = metal('#A9ABAD', { roughness: 0.4 }), blk = mat('#101114');
  for (const p of def.parts) {
    const q = make[p.t](p, fin, labels), [px, py] = q.at || [p.x, p.y], ox = X(px), oy = Y(py), holder = new THREE.Group();
    holder.position.set(ox, oy, 0); holder.add(q.group); caps.add(holder);
    for (const b of q.plateBits || []) { b.position.x += ox; b.position.y += oy; plate.add(b); }
    if (p.t === 'knob') board.add(mesh(rod(Math.min(p.r * 0.7, 30), Math.min(p.r * 0.7, 30), 18), tin, ox, oy, -42), mesh(rod(4, 4, 20, 16), tin, ox, oy, -26));
    else if (p.t === 'fader') board.add(mesh(new THREE.BoxGeometry(20, p.y1 - p.y0 + 30, 16), tin, ox, oy - (p.y1 - p.y0) / 2, -34));
    else if (p.t !== 'ladder') board.add(mesh(new THREE.BoxGeometry(26, 20, 14), blk, ox, oy, -35));
    const list = q.hits || [[...(q.boxAt || [0, 0]), ...q.box]];
    for (const [hx, hy, hw, hh, hd] of list) { const h = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), HIT); h.position.set(hx, hy, hd / 2); h.visible = false; h.userData.part = p; holder.add(h); hits.push(h); }
    parts.set(p.id, { ...q, part: p, holder, foot: list.map(l => l.slice(0, 4)) });
  }
  // housing
  const back = t > 1 ? 330 : t > 0.3 ? 40 : 30, skin = mat(fin.body, { roughness: 0.7 }), house = new THREE.Group(); house.add(prism(profile(def, -8, back), def.body === 'rack' ? def.w - 190 : def.w - 4, 0, skin)); root.add(house);
  if (def.body !== 'rack') {
    const w = tex(wood()); w.wrapS = w.wrapT = THREE.RepeatWrapping; w.repeat.set(1 / 420, 1 / 420); const wm = new THREE.MeshStandardMaterial({ map: w, roughness: 0.5 }), side = profile(def, def.body === 'cabinet' ? 12 : 16, back + 8);
    if (def.body === 'cabinet') { side[1][1] = side[0][1]; side[0][1] = side[4][1] = 10; side.splice(1, 1); side[1][1] += 26; side[2][1] = side[1][1]; }
    for (const s of [-1, 1]) house.add(prism(side, 30, s * (def.w / 2 + 15), wm));
    if (def.body === 'cabinet') { const [, b, c] = side; house.add(prism([[b[0], b[1] - 24], b, c, [c[0], c[1] - 24]], def.w, 0, wm), prism([[b[0] + 14, 10], [b[0] + 14, 32], [c[0], 32], [c[0], 10]], def.w, 0, wm)); }
  } else for (const x of [49, def.w - 43]) {
    const H = new THREE.CatmullRomCurve3([V(0, 110, 0), V(0, 110, 34), V(0, 96, 50), V(0, 0, 52), V(0, -96, 50), V(0, -110, 34), V(0, -110, 0)], false, 'catmullrom', 0.25); plate.add(mesh(new THREE.TubeGeometry(H, 60, 8, 14), metal('#C4C6C8'), X(x), 0, 0));
  }
  for (const x of [-1, 1]) { const p = profile(def, -8, back), zs = [p[0][0] - 40, p[3][0] + 40]; for (const z of zs) { const f = mesh(new THREE.CylinderGeometry(22, 20, 12, 28), mat('#0E0E10', { roughness: 0.9 }), x * (def.w / 2 - (def.body === 'rack' ? 150 : 70)), 6, z); house.add(f); } }
  // taking it apart: the board, the plate and the caps rise by different amounts
  const explode = k => { board.position.z = k * 150; plate.position.z = k * 400; caps.position.z = k * 580; };
  return { root, lean, caps, parts, hits, explode };
}
const HIT = new THREE.MeshBasicMaterial();
// An outline on the plate around the part you point at.
export function halo(feet, color) {
  const g = new THREE.Group(); for (const [x, y, w, h] of feet) { const r = Math.min(w, h) * 0.24, o = rounded(w + 14, h + 14, r + 5); o.holes.push(rounded(w + 8, h + 8, r + 2)); const m = new THREE.Mesh(new THREE.ShapeGeometry(o, 12), new THREE.MeshBasicMaterial({ color, toneMapped: false })); m.position.set(x, y, 1.6); g.add(m); } return g;
}
export function dispose(o) { o.traverse(m => { m.geometry?.dispose(); for (const x of [].concat(m.material || [])) if (x !== HIT) { x.map?.dispose(); x.dispose(); } }); }
