// Đồ chơi 3D và ba thế giới. Mọi mô hình đều dựng bằng mã; mũi xe, mỏ thuyền, đầu rùa hướng về +x.
import { T, E, uTime, makeWorld, renderer } from './engine.js';
import * as Water from './water.js';

const loader = new T.TextureLoader();
export const pending = [];
// Ảnh nền do người làm game cung cấp, trong img/. Đổi ảnh cùng tên là đổi được nền.
function photo(n) { const t = tex('../img/' + n + '.jpg', 1); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; return t; }
function tex(f, srgb, rep = 1) {
  let t;
  pending.push(new Promise(ok => { t = loader.load('./tex/' + f, ok, undefined, ok); }));
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
}
const TX = {
  sea: tex('sea.jpg', 1), seaN: tex('sea_n.jpg'), grass: tex('grass.jpg', 1), grassN: tex('grass_n.jpg'),
  asphalt: tex('asphalt.jpg', 1), dirt: tex('dirt.jpg', 1),
};

const heroTex = tex('../img/robot-top.webp', 1);

// ---------- vật liệu ----------
const cache = {};
export function toy(c, o = {}) {
  const k = c + JSON.stringify(o);
  return (cache[k] ||= new T.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, ...o }));
}
export const matte = (c, o = {}) => (cache['m' + c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }));
export const glass = toy(0x16323f, { roughness: 0.08 });
const metal = toy(0xc9d3d8, { metalness: 0.7, roughness: 0.25 });

// ---------- khối cơ bản ----------
const keep = g => { g.userData.keep = true; return g; };
const SPH = keep(new T.SphereGeometry(1, 40, 28)), CYL = keep(new T.CylinderGeometry(1, 1, 1, 40)), CON = keep(new T.ConeGeometry(1, 1, 32));
const HEMI = keep(new T.SphereGeometry(1, 40, 18, 0, 6.2832, 0, 1.5708));
const boxes = {};
export function rbox(w, h, d, r = 0.1) {
  const k = [w, h, d, r].join();
  if (boxes[k]) return boxes[k];
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const s = new T.Shape(), a = w / 2 - r, b = d / 2 - r, c = Math.min(r, a, b) * 0.9;
  s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b);
  s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c); s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * r), bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 5 });
  g.translate(0, 0, -(h - 2 * r) / 2); g.rotateX(-Math.PI / 2);
  return (boxes[k] = keep(g));
}
export function add(p, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
const SPL = keep(new T.SphereGeometry(1, 18, 12));
const ball = (p, m, x, y, z, sx, sy, sz) => add(p, Math.max(sx, sy ?? 0, sz ?? 0) < 0.3 ? SPL : SPH, m, x, y, z, sx, sy ?? sx, sz ?? sx);
const box = (p, m, x, y, z, w, h, d, r = 0.08) => add(p, rbox(w, h, d, r), m, x, y, z);
const cyl = (p, m, x, y, z, r, h, rx = 0, rz = 0) => add(p, CYL, m, x, y, z, r, h, r, rx, 0, rz);
const eye = (p, x, y, z, s) => { ball(p, toy(0xffffff), x, y, z, s); ball(p, toy(0x10202a), x + s * 0.42, y + s * 0.45, z, s * 0.62); };

// Gộp mọi khối tĩnh của một mô hình thành một lưới duy nhất có màu theo đỉnh: ít lệnh vẽ hơn nhiều nên khung hình đều hơn
const baked = {}, bakeMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 0.75 });
export function bake(g, key) {
  const ms = g.children.filter(o => o.isMesh);
  if (!baked[key]) {
    const P = [], N = [], C = [], I = [], v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    for (const m of ms) {
      m.updateMatrix(); nm.getNormalMatrix(m.matrix); const p = m.geometry.attributes.position, q = m.geometry.attributes.normal, base = P.length / 3, c = m.material.color;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); }
      if (m.geometry.index) for (const i of m.geometry.index.array) I.push(base + i); else for (let i = 0; i < p.count; i++) I.push(base + i);
    }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); b.setIndex(I); b.computeBoundingSphere(); baked[key] = keep(b);
  }
  ms.forEach(m => m.removeFromParent()); const o = new T.Mesh(baked[key], bakeMat); o.castShadow = o.receiveShadow = true; g.add(o); return g;
}

// ---------- phương tiện, con vật ----------
export function plane(c = 0xf2553d) {
  const g = new T.Group(), w = toy(0xfff6e6), r = toy(c), y = toy(0xffc02e);
  ball(g, w, 0, 0, 0, 1.55, 0.42, 0.42); ball(g, r, 1.1, 0, 0, 0.56, 0.37, 0.37);
  ball(g, r, 0.2, 0.12, 0, 0.42, 0.1, 2.15); ball(g, w, 0.24, 0.17, 0, 0.3, 0.09, 1.2);
  for (const s of [-1, 1]) { ball(g, y, 0.2, 0.13, s * 1.9, 0.36, 0.12, 0.28); cyl(g, metal, 0.5, 0.12, s * 0.95, 0.17, 0.55, 0, Math.PI / 2); }
  ball(g, r, -1.3, 0.05, 0, 0.26, 0.07, 0.8); ball(g, y, -1.32, 0.3, 0, 0.26, 0.4, 0.07);
  ball(g, glass, 0.62, 0.25, 0, 0.34, 0.22, 0.27);
  const props = [[1.68, 0], [0.84, 0.95], [0.84, -0.95]].map(([x, z]) => {
    const p = new T.Group(); p.position.set(x, x > 1 ? 0 : 0.12, z); g.add(p); ball(p, y, 0, 0, 0, 0.11);
    box(p, matte(0x2b3b44), 0, 0, 0, 0.05, x > 1 ? 0.95 : 0.7, 0.1, 0.02); return p;
  });
  g.userData.tick = t => props.forEach(p => (p.rotation.x = t * 24)); return g;
}
export function drone() {
  const g = new T.Group(), w = toy(0xffffff), o = toy(0xff7a2f);
  box(g, w, 0, 0, 0, 1.05, 0.34, 0.8, 0.16); box(g, o, 0.05, 0.19, 0, 0.62, 0.14, 0.42, 0.06); ball(g, glass, 0.5, 0.02, 0, 0.17);
  const ps = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const arm = box(g, toy(0x35505c), a * 0.56, 0.02, b * 0.52, 0.72, 0.12, 0.15, 0.05); arm.rotation.y = -a * b * 0.75;
    cyl(g, o, a * 0.82, 0.08, b * 0.78, 0.12, 0.22);
    const ring = add(g, keep(new T.TorusGeometry(0.42, 0.035, 10, 36)), toy(0x35505c), a * 0.82, 0.16, b * 0.78); ring.rotation.x = Math.PI / 2;
    const p = new T.Group(); p.position.set(a * 0.82, 0.21, b * 0.78); g.add(p); box(p, matte(0x22333b), 0, 0, 0, 0.74, 0.03, 0.08, 0.012); ps.push(p);
  }
  g.userData.tick = t => ps.forEach((p, i) => (p.rotation.y = t * (i % 2 ? 26 : -26))); return g;
}
const PAL = [0xff6257, 0xffc93c, 0x3fc7b7, 0x5a8bff, 0xb06be0];
export function balloon() { // khí cầu phát sóng
  const g = new T.Group(), segs = 12;
  for (let i = 0; i < segs; i++) add(g, keep(new T.SphereGeometry(1.15, 8, 28, (i / segs) * 6.2832, 6.2832 / segs)), toy(i % 2 ? 0xffffff : 0xff6a4d), 0, 0, 0, 1, 1.05, 1);
  cyl(g, toy(0xffc93c), 0, 1.2, 0, 0.18, 0.1); box(g, metal, 0, -1.6, 0, 0.5, 0.35, 0.5, 0.08); return g;
}
export function crate(c = 0xff6a4d) {
  const g = new T.Group(); box(g, toy(0xffd27a), 0, 0.3, 0, 0.6, 0.6, 0.6, 0.07); box(g, toy(c), 0, 0.3, 0, 0.64, 0.62, 0.16, 0.03); box(g, toy(c), 0, 0.3, 0, 0.16, 0.62, 0.64, 0.03); return bake(g, 'cr' + c);
}
export function chute() {
  const g = new T.Group();
  for (let i = 0; i < 10; i++) add(g, keep(new T.SphereGeometry(1, 6, 14, (i / 10) * 6.2832, 0.62832, 0, 1.35)), toy(i % 2 ? 0xffffff : 0xff5b4a, { side: T.DoubleSide }), 0, 1.1, 0, 1, 0.75, 1);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; const l = cyl(g, matte(0xffffff), Math.cos(a) * 0.48, 0.92, Math.sin(a) * 0.48, 0.015, 1.1); l.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
  return g;
}
export function house(c = 0xf2553d, wall = 0xfff1da, s = 1) {
  const g = new T.Group(); box(g, toy(wall), 0, 0.38, 0, 1.25, 0.76, 1, 0.06);
  const sh = new T.Shape(); sh.moveTo(-0.68, 0); sh.lineTo(0, 0.58); sh.lineTo(0.68, 0); sh.closePath();
  const k = 'roof'; boxes[k] ||= keep(new T.ExtrudeGeometry(sh, { depth: 1.4, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }).translate(0, 0, -0.7).rotateY(Math.PI / 2));
  add(g, boxes[k], toy(c), 0, 0.72, 0);
  for (let i = -2; i <= 2; i++) for (const q of [-1, 1]) { const b = box(g, toy(c), i * 0.27, 1.04, q * 0.36, 0.05, 0.05, 0.8, 0.02); b.rotation.x = q * 0.7; }
  box(g, toy(0xd9c3a5), 0.35, 1.28, 0.24, 0.2, 0.42, 0.2, 0.04); g.scale.setScalar(s); g.userData.s = s; return bake(g, 'ho' + c + wall);
}
const greens = [0x3f9b3a, 0x57b045, 0x2f8640, 0x7fbf45];
const ICO = keep(new T.SphereGeometry(1, 26, 18));
const ICL = keep(new T.SphereGeometry(1, 11, 8)); // bản ít mặt cho rừng cây ở xa
for (const G of [ICO, ICL]) { const p = G.attributes.position, q = new T.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); q.multiplyScalar(1 + 0.09 * Math.sin(q.x * 9 + q.y * 5) * Math.cos(q.z * 8)); p.setXYZ(i, q.x, q.y, q.z); } G.computeVertexNormals(); }
export function tree(s = 1, i = 0, far = false) {
  const I = far ? ICL : ICO, g = new T.Group(), m = toy(greens[i % 4], { clearcoat: 0.35, roughness: 0.6 }), n = toy(greens[(i + 1) % 4], { clearcoat: 0.35, roughness: 0.6 });
  if (far) box(g, matte(0x7b5434), 0, 0.3, 0, 0.18, 0.6, 0.18, 0.02); else cyl(g, matte(0x7b5434), 0, 0.3, 0, 0.12, 0.6);
  add(g, I, m, 0, 0.95, 0, 0.62); add(g, I, n, 0.36, 0.78, 0.2, 0.42); add(g, I, m, -0.32, 0.75, 0.26, 0.4); add(g, I, n, 0.02, 1.32, -0.12, 0.4);
  g.scale.setScalar(s); g.rotation.y = i * 2.1; return bake(g, (far ? 'tf' : 'tr') + (i % 4));
}
function wheels(g, L, W, r = 0.24) { for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl(g, matte(0x1b2327), a * L, r, b * W, r, 0.2, Math.PI / 2); cyl(g, metal, a * L, r, b * W, r * 0.5, 0.22, Math.PI / 2); } }
export function car(c = 0xffc02e) {
  const g = new T.Group(); wheels(g, 0.68, 0.48);
  box(g, toy(c), 0, 0.45, 0, 2.2, 0.46, 1.1, 0.2); box(g, glass, -0.12, 0.76, 0, 1.22, 0.42, 0.92, 0.17); box(g, toy(c), -0.15, 0.97, 0, 0.78, 0.1, 0.8, 0.045);
  for (const s of [-1, 1]) { ball(g, toy(0xfff6c8, {}), 1.03, 0.5, s * 0.36, 0.1, 0.1, 0.13); ball(g, toy(0xe03028), -1.05, 0.52, s * 0.36, 0.08, 0.08, 0.14); }
  return bake(g, 'ca' + c);
}
export function ambulance() {
  const g = new T.Group(), w = toy(0xffffff), r = toy(0xe8372c); wheels(g, 0.8, 0.52);
  box(g, w, -0.28, 0.74, 0, 1.75, 0.98, 1.14, 0.14); box(g, w, 0.86, 0.52, 0, 0.8, 0.56, 1.08, 0.16); box(g, glass, 0.72, 0.84, 0, 0.42, 0.4, 0.98, 0.12);
  box(g, r, -0.3, 1.235, 0, 0.72, 0.06, 0.22, 0.02); box(g, r, -0.3, 1.235, 0, 0.22, 0.06, 0.72, 0.02); box(g, r, -0.28, 0.6, 0, 1.78, 0.14, 1.17, 0.05);
  const L = [new T.MeshBasicMaterial({ color: 0xff3020 }), new T.MeshBasicMaterial({ color: 0x3080ff })];
  L.forEach((m, i) => { const b = add(g, rbox(0.2, 0.14, 0.4, 0.05), m, 0.42, 1.28, i ? 0.24 : -0.24); b.castShadow = false; });
  g.userData.tick = t => L.forEach((m, i) => m.color.setHex((Math.floor(t * 5) + i) % 2 ? 0x552222 : i ? 0x50a0ff : 0xff4030)); return g;
}
export function mixer() {
  const g = new T.Group(), y = toy(0xffb81f); wheels(g, 1.05, 0.55, 0.28); cyl(g, matte(0x1b2327), 0.2, 0.28, 0.55, 0.28, 0.2, Math.PI / 2); cyl(g, matte(0x1b2327), 0.2, 0.28, -0.55, 0.28, 0.2, Math.PI / 2);
  box(g, toy(0x3a4c55), 0, 0.5, 0, 3, 0.2, 0.9, 0.06); box(g, y, 1.18, 0.9, 0, 0.8, 0.9, 1.15, 0.16); box(g, glass, 1.4, 1.05, 0, 0.42, 0.42, 1.0, 0.1);
  const d = new T.Group(); d.position.set(-0.35, 1.15, 0); d.rotation.z = -0.16; g.add(d);
  const drum = keep(new T.LatheGeometry([[0, -1.1], [0.34, -1.1], [0.42, -0.9], [0.72, -0.1], [0.7, 0.45], [0.45, 0.85], [0, 0.9]].map(p => new T.Vector2(...p)), 40));
  const spin = new T.Group(); d.add(spin); add(spin, drum, toy(0xf4f7f7), 0, 0, 0, 1, 1, 1, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 3; i++) { const b = add(spin, keep(new T.TorusGeometry(0.71, 0.045, 8, 40)), toy(0xf2553d), -0.05 + i * 0.22 - 0.2, 0, 0); b.rotation.set(0, Math.PI / 2 - 0.3, 0); }
  box(g, metal, -1.55, 0.75, 0, 0.6, 0.1, 0.34, 0.04).rotation.z = 0.4; g.userData.tick = t => (spin.rotation.x = t * 1.6); return g;
}
export function turtle(s = 1, c = 0x3da85a) {
  const g = new T.Group(), sk = toy(0x9ddc6a), sh = toy(c), d = toy(0x2b7d47);
  add(g, HEMI, sh, 0, 0.12, 0, 0.72, 0.46, 0.6); add(g, CYL, toy(0xe9d58b), 0, 0.12, 0, 0.75, 0.1, 0.63);
  for (const [x, z, r] of [[0, 0, 0.2], [0.36, 0, 0.14], [-0.36, 0, 0.14], [0.18, 0.3, 0.14], [-0.18, 0.3, 0.14], [0.18, -0.3, 0.14], [-0.18, -0.3, 0.14]]) {
    const h = Math.sqrt(Math.max(0, 1 - (x / 0.72) ** 2 - (z / 0.6) ** 2)) * 0.46 + 0.12; const m = add(g, HEMI, d, x, h - 0.035, z, r, 0.07, r); m.rotation.set(z * 1.1, 0, -x * 0.9);
  }
  ball(g, sk, 0.92, 0.18, 0, 0.27, 0.22, 0.23); eye(g, 1.0, 0.33, 0.13, 0.085); eye(g, 1.0, 0.33, -0.13, 0.085); ball(g, sk, -0.8, 0.1, 0, 0.16, 0.05, 0.07);
  const f = [[0.42, 0.66, 0.2, 0.5], [0.42, -0.66, 0.2, 0.5], [-0.5, 0.52, 0.14, 0.27], [-0.5, -0.52, 0.14, 0.27]].map(([x, z, a, b]) => { const p = new T.Group(); p.position.set(x, 0.1, z * 0.7); g.add(p); ball(p, sk, -0.12, 0, z * 0.5, a, 0.07, b); return p; });
  g.userData.flap = (t, s = 0.6) => f.forEach((p, i) => { p.rotation.x = Math.sin(t + (i > 1 ? 1.5 : 0)) * 0.3 * (i % 2 ? -1 : 1) * Math.min(1, 0.3 + s * 0.4); p.rotation.y = Math.sin(t + (i > 1 ? 1.5 : 0)) * (0.12 + Math.min(0.5, s * 0.22)) * (i % 2 ? -1 : 1); }); g.userData.tick = t => f.forEach((p, i) => { p.rotation.y = Math.sin(t * 3 + (i > 1 ? 1.5 : 0)) * 0.35 * (i % 2 ? -1 : 1); }); g.scale.setScalar(s); g.userData.s = s; return bake(g, 'tu' + c);
}
export function fish(c = 0xff8a2b, s = 1) {
  const g = new T.Group(), m = toy(c), w = toy(0xffffff); ball(g, m, 0, 0.2, 0, 0.55, 0.24, 0.26); ball(g, w, 0.16, 0.2, 0, 0.07, 0.25, 0.268); ball(g, w, -0.2, 0.2, 0, 0.05, 0.22, 0.24);
  const t = new T.Group(); t.position.set(-0.5, 0.2, 0); g.add(t); ball(t, m, -0.2, 0, 0, 0.25, 0.09, 0.17); ball(g, m, -0.02, 0.44, 0, 0.24, 0.12, 0.04);
  for (const q of [-1, 1]) { eye(g, 0.36, 0.32, q * 0.13, 0.06); ball(g, m, 0.02, 0.18, q * 0.3, 0.12, 0.03, 0.14); }
  g.userData.flap = (q, s = 0.6) => { t.rotation.y = Math.sin(q * 1.6) * (0.2 + Math.min(0.55, s * 0.2)); }; g.userData.tick = q => { t.rotation.y = Math.sin(q * 9) * 0.5; }; g.scale.setScalar(s); g.userData.s = s; return bake(g, 'fi' + c);
}
export function diver() {
  const g = new T.Group(), k = toy(0x24343f), y = toy(0xffc02e); ball(g, k, 0, 0.3, 0, 0.6, 0.24, 0.32); box(g, y, -0.05, 0.6, 0.13, 0.75, 0.24, 0.22, 0.1); box(g, y, -0.05, 0.6, -0.13, 0.75, 0.24, 0.22, 0.1);
  ball(g, toy(0xff6a4d), 0.68, 0.36, 0, 0.24); ball(g, glass, 0.82, 0.38, 0, 0.14, 0.12, 0.18);
  const L = [-1, 1].map(s => { const p = new T.Group(); p.position.set(-0.5, 0.26, s * 0.16); g.add(p); ball(p, k, -0.3, 0, 0, 0.36, 0.11, 0.11); ball(p, toy(0x2ec4b6), -0.78, 0, 0, 0.26, 0.05, 0.15); ball(g, k, 0.36, 0.26, s * 0.42, 0.34, 0.09, 0.1).rotation.y = s * -0.6; return p; });
  g.userData.flap = (t, s = 1) => L.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.3 + i * 3.14) * Math.min(0.4, 0.08 + s * 0.12); p.rotation.y = Math.sin(t * 1.3 + i * 3.14) * Math.min(0.2, 0.04 + s * 0.06); }); g.userData.tick = t => L.forEach((p, i) => (p.rotation.y = Math.sin(t * 7 + i * 3.14) * 0.25)); return bake(g, 'di');
}
function hull(L, W, H) {
  const s = new T.Shape(); s.moveTo(-L, -W); s.lineTo(L * 0.35, -W); s.quadraticCurveTo(L * 0.8, -W * 0.85, L, 0); s.quadraticCurveTo(L * 0.8, W * 0.85, L * 0.35, W); s.lineTo(-L, W); s.quadraticCurveTo(-L * 1.08, 0, -L, -W);
  return keep(new T.ExtrudeGeometry(s, { depth: H, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 18 }).rotateX(-Math.PI / 2));
}
const SH = hull(1.9, 0.62, 0.5), SD = hull(1.72, 0.5, 0.1), BH = hull(0.95, 0.42, 0.3), BD = hull(0.8, 0.3, 0.08);
export function ship() {
  const g = new T.Group(); add(g, SH, toy(0xe8432f), 0, 0, 0); add(g, SD, toy(0xe9c48c), 0, 0.55, 0);
  let i = 0; for (const x of [-0.45, 0.15, 0.75]) for (const z of [-0.25, 0.25]) box(g, toy(PAL[i++ % 5]), x, 0.92, z, 0.52, 0.44, 0.44, 0.05);
  box(g, toy(0xffffff), -1.3, 1.1, 0, 0.62, 0.85, 0.86, 0.1); box(g, glass, -1.06, 1.25, 0, 0.2, 0.26, 0.74, 0.05); cyl(g, toy(0xffc02e), -1.42, 1.65, 0, 0.14, 0.4); return bake(g, 'sh');
}
export function boat() { const g = new T.Group(); add(g, BH, toy(0xffffff), 0, 0, 0); add(g, BD, toy(0xe9c48c), 0, 0.35, 0); box(g, toy(0x2ec4b6), -0.35, 0.6, 0, 0.5, 0.4, 0.5, 0.1); return bake(g, 'bo'); }
export function buoy(c = 0xf2553d) { const g = new T.Group(); ball(g, toy(c), 0, 0.12, 0, 0.26); cyl(g, toy(0xffffff), 0, 0.14, 0, 0.268, 0.1); return bake(g, 'bu' + c); }
export function log(l = 3) { const g = new T.Group(); cyl(g, matte(0x7a5230), 0, 0.35, 0, 0.34, l, Math.PI / 2); for (const s of [-1, 1]) cyl(g, matte(0xd9ab74), 0, 0.35, s * l / 2, 0.29, 0.04, Math.PI / 2); for (let i = 0; i < 4; i++) add(g, ICO, toy(greens[i], { roughness: 0.6, clearcoat: 0.3 }), 0.15 * (i % 2 ? 1 : -1), 0.55, (i / 3 - 0.5) * l * 1.1, 0.42); return g; }
export function cone() { const g = new T.Group(), o = toy(0xff6a26); box(g, o, 0, 0.04, 0, 0.5, 0.08, 0.5, 0.03); add(g, CON, o, 0, 0.4, 0, 0.2, 0.7, 0.2); cyl(g, toy(0xffffff), 0, 0.36, 0, 0.135, 0.14); return bake(g, 'co'); }
export function pile(c) { const g = new T.Group(); add(g, ICO, matte(c), 0, 0, 0, 1, 0.75, 1); for (let i = 0; i < 6; i++) add(g, ICO, matte(c), Math.cos(i * 1.05) * 0.75, 0, Math.sin(i * 1.05) * 0.75, 0.42, 0.3, 0.42); return g; }
export function storm(r) { const g = new T.Group(), m = [toy(0x46525f, { transparent: true, opacity: 0.93, clearcoat: 0.2, roughness: 0.8 }), toy(0x5d6b79, { transparent: true, opacity: 0.93, clearcoat: 0.2, roughness: 0.8 })]; for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i ? r * 0.55 : 0; add(g, ICO, m[i % 2], Math.cos(a) * q, 0.4 + (i % 3) * 0.12, Math.sin(a) * q, r * (i ? 0.45 : 0.62)); } g.userData.tick = t => { g.rotation.y = t * 0.15; m[0].emissive = m[0].emissive.setHex(Math.sin(t * 2.3) * Math.sin(t * 7.1) > 0.8 ? 0x8090c0 : 0); }; return g; }
function coral(i, s = 1) {
  const g = new T.Group(), c = [0xff6f7d, 0xff9d3c, 0xc06ae6, 0xffd24a, 0xff5fa2][i % 5], m = toy(c, { roughness: 0.5 });
  if (i % 3 === 0) for (let k = 0; k < 9; k++) { const a = k * 2.4, r = Math.sqrt(k) * 0.24; const b = add(g, CYL, m, Math.cos(a) * r, 0.28, Math.sin(a) * r, 0.1, 0.55 + (k % 3) * 0.2, 0.1, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); ball(g, m, b.position.x * 1.35, 0.6 + (k % 3) * 0.1, b.position.z * 1.35, 0.13); }
  else if (i % 3 === 1) { add(g, ICO, m, 0, 0.1, 0, 0.55, 0.45, 0.55); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = Math.sqrt(k / 14) * 0.48; ball(g, m, Math.cos(a) * r, 0.5 - r * r * 0.9, Math.sin(a) * r, 0.09); } }
  else for (let k = 0; k < 5; k++) { const a = k * 1.2566; const d = add(g, HEMI, m, Math.cos(a) * 0.36, 0.2 + k * 0.05, Math.sin(a) * 0.36, 0.4, 0.12, 0.4); d.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
  g.scale.setScalar(s); return g;
}
const rockG = [0, 1, 2].map(i => { const g = new T.SphereGeometry(1, 28, 20), p = g.attributes.position, q = new T.Vector3(); for (let k = 0; k < p.count; k++) { q.fromBufferAttribute(p, k); q.multiplyScalar(0.85 + 0.2 * Math.sin(q.x * 3 + i * 2) * Math.cos(q.z * 2.6 + i) + 0.07 * Math.sin(q.y * 9 + q.x * 7)); p.setXYZ(k, q.x, q.y * 0.6, q.z); } g.computeVertexNormals(); return keep(g); });
export const rock = (s, i = 0) => { const m = new T.Mesh(rockG[i % 3], matte([0x6f8a86, 0x8c8f80, 0x5d7a7c][i % 3])); m.castShadow = m.receiveShadow = true; m.scale.setScalar(s); m.rotation.y = i * 1.7; return m; };
const blade = keep(new T.ConeGeometry(0.09, 1.5, 5, 6).translate(0, 0.75, 0));
const weedMat = toy(0x2f9e5a, { roughness: 0.55, clearcoat: 0.4 });
weedMat.onBeforeCompile = s => { s.uniforms.uT = uTime; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float b=position.y*position.y*.22; vec3 ip=instanceMatrix[3].xyz; transformed.x+=b*(sin(uT*1.3+ip.x*2.+ip.z)*.6+.4); transformed.z+=b*cos(uT*1.1+ip.x)*.6;`); };
function weeds(parent, x, z, n = 14) {
  const m = new T.InstancedMesh(blade, weedMat, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.2; o.position.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); o.rotation.set(Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5); o.scale.set(1.3, 0.8 + (i % 4) * 0.22, 1.3); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.castShadow = true; m.frustumCulled = false; parent.add(m);
}

// ---------- mặt nền có vân ảnh thật, phủ thêm shader ----------
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cloudAt(vec2 p,vec2 w,float t){vec2 q=p*.16+w*t*.02;float n=fbm(q+fbm(q*1.7)*.35);float e=smoothstep(4.5,11.,length(p*vec2(.82,1.)));return smoothstep(.6-.22*e,.86-.14*e,n+.12*e);}
`;
export const U = {
  wind: { value: new T.Vector2(1, 0.2) }, deep: { value: 0 }, tide: { value: 0 }, harbor: { value: 0 }, wet: { value: 0 },
};
const WEB = Water.causticTexture();
function ground(map, normalMap, nScale, body, img, rough = 0.9) {
  const m = new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(nScale, nScale), roughness: rough });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: uTime, uWind: U.wind, uDeep: U.deep, uTide: U.tide, uHarbor: U.harbor, uWet: U.wet, dirt: { value: TX.dirt }, photo: { value: img }, wave: { value: Water.field }, web: { value: WEB } });
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW;uniform float uT,uDeep,uTide,uHarbor,uWet;uniform vec2 uWind;uniform sampler2D dirt,photo,web;uniform highp sampler2D wave;float extra;\n vec3 ph(vec2 p){return texture2D(photo,vec2(p.x/21.+.5,.5-p.y/11.81)).rgb;}\n' + NOISE + body.fn + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec2 p=vW.xz;extra=0.;vec3 c;' + body.main + 'diffuseColor.rgb=pow(max(c,0.),vec3(' + body.gamma + '));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=' + (body.emit || 'vec3(0.)') + ';');
  };
  m.customProgramCacheKey = () => body.main;
  const o = new T.Mesh(new T.PlaneGeometry(90, 90), m); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; o.renderOrder = -3;
  return o;
}
TX.sea.repeat.set(9, 9); TX.seaN.repeat.set(9, 9); TX.grass.repeat.set(12, 12); TX.grassN.repeat.set(12, 12);

export const sky = makeWorld('sky', { sun: 0xfff0d2, sunI: 2.5, sky: 0xcfe8ff, ground: 0x6d8b54, skyI: 0.45, envI: 0.38 });
export const land = makeWorld('land', { sun: 0xfff0d8, sunI: 2.5, sky: 0xdff2ff, ground: 0x6f9a50, skyI: 0.4, envI: 0.36 });
export const sea = makeWorld('sea', { sun: 0xeafff4, sunI: 2.3, sky: 0xbff5ee, ground: 0x0f5c60, skyI: 0.5, envI: 0.42 });

// Trời: ảnh ruộng bậc thang, phủ bóng mây trôi
sky.scene.add(ground(TX.grass, TX.grassN, 0.25, {
  fn: '', gamma: '1.', main: `c=ph(p); float dt=dot(texture2D(map,vMapUv*2.).rgb,vec3(.333)); c*=.72+1.0*dt; c*=1.-.4*cloudAt(p+vec2(1.6,1.4),uWind,uT);`,
}, photo('sky')));
function cloudLayer(y) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: uTime, uWind: U.wind }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: 'varying vec3 vW;uniform float uT;uniform vec2 uWind;' + NOISE + `void main(){vec2 p=vW.xz;float d=cloudAt(p,uWind,uT);if(d<.01)discard;float l=cloudAt(p+vec2(-.45,-.4),uWind,uT);float s=clamp(.5+(d-l)*1.3,0.,1.);vec3 c=mix(vec3(.60,.74,.85),vec3(1.,.985,.95),s*.6+.4*(1.-d*.35));gl_FragColor=vec4(c,smoothstep(0.,.75,d)*.93);
    #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(new T.PlaneGeometry(70, 70), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.renderOrder = 5; return o;
}
export const clouds = cloudLayer(3.4); sky.scene.add(clouds);

// Đất: ảnh bãi cỏ giữa khu nhà
land.scene.add(ground(TX.grass, TX.grassN, 0.4, {
  fn: '', gamma: '1.', main: `c=ph(p); float dt=dot(texture2D(map,vMapUv*2.).rgb,vec3(.333)); c*=.7+1.1*dt; c*=1.-.35*uWet;`,
}, photo('land')));
// Biển: ảnh rạn san hô, khúc xạ và vệt nắng chuyển động; chế độ cảng có bãi cạn theo thủy triều
sea.scene.add(ground(TX.sea, TX.seaN, 0.25, {
  gamma: '1.', fn: `float caus(vec2 u,float t){return min(texture2D(web,u+vec2(t*.011,t*.007)).r,texture2D(web,u.yx*.83+vec2(-t*.009,t*.012)+.37).r);}
  float bed(vec2 p){float w=smoothstep(1.2,3.6,abs(p.y+.5*sin(p.x*.5)));float bar=exp(-p.x*p.x*.35);return mix(-3.2+3.*bar,3.4,w)+.5*(ns(p*1.1)-.5);}`,
  main: `vec2 wob=vec2(ns(p*.9+uT*.35),ns(p*.9+7.-uT*.3))-.5; vec4 wv=texture2D(wave,vec2(p.x/26.4+.5,p.y/15.6+.5)); vec2 gr=wv.yz; vec2 rf=wob*.10-clamp(gr*.8,-.55,.55);
  c=ph(p+rf); vec3 t0=c; c*=.80+.55*texture2D(dirt,(p+rf)*.33).r; c=pow(c,vec3(1.18))*vec3(.50,.96,.94)+vec3(0.,.020,.028);
  float big=ns(p*.22+3.); float ca=pow(caus((p+rf*1.6)*.115+wob*.035,uT),1.7)*2.5+.22*pow(caus((p+rf)*.05+wob*.03+.2,uT*.7),1.5);
  float lit=dot(gr,normalize(vec2(-.46,-.38))); float foc=clamp(-wv.w*16.,-.6,1.5); c*=max(.3,1.+clamp(wv.x*3.,-.5,.6)+clamp(lit*1.5,-.6,.8)+min(foc,0.)); float dk=uDeep*smoothstep(4.5,-6.5,p.y); c=mix(c,c*vec3(.10,.24,.42),dk*.93); extra=ca*(1.-.75*dk)*(.55+big*.7)+max(foc,0.)*.75+pow(clamp(lit*2.2,0.,1.),3.)*.9;
  if(uHarbor>.5){float d=uTide-bed(p)+.06*sin(uT*1.6+p.x*2.); vec3 sand=vec3(.72,.55,.31)*(.7+texture2D(dirt,p*.2).r*.9); float s=smoothstep(4.5,0.,d); vec3 wat=mix(vec3(.01,.16,.24),vec3(.22,.74,.68),s); wat=mix(wat,sand*vec3(.72,.95,.85),smoothstep(1.6,0.,d)*.75)*(.85+.3*t0.r); c=mix(sand*mix(.72,1.,smoothstep(0.,-.35,d)),wat,smoothstep(-.02,.05,d)); extra*=smoothstep(0.,.5,d)*.8; float foam=smoothstep(.22,.02,abs(d-.06))*smoothstep(.35,.6,ns(p*5.+uT*.5)); c=mix(c,vec3(1.),foam);}`,
  emit: 'vec3(.55,.95,.82)*extra*.42',
}, photo('sea'), 0.75));

// ---------- cảnh trang trí ----------
const put = (p, o, x, z, ry) => { o.position.x = x; o.position.z = z; if (ry !== undefined) o.rotation.y = ry; p.add(o); return o; };
const live = (w, o, f) => { w.tick.push((t, d) => { if (!o.visible || (o.parent && !o.parent.visible)) return; o.userData.tick?.(t, d); f && f(t, d); }); return o; };
{ // đáy biển
  const S = sea.diorama; const tu = put(S, turtle(1.25), 0.4, 0.5); live(sea, tu, t => { tu.position.x = -0.4 + Math.sin(t * 0.35) * 0.8; tu.position.z = 0.8 + Math.sin(t * 0.7) * 0.5; tu.position.y = 0.9 + Math.sin(t) * 0.12; tu.rotation.y = Math.sin(t * 0.35) * -0.4; });
  const he = put(S, hero(2.3), 0, 0); live(sea, he, t => { he.position.set(-1.9 + Math.sin(t * 0.3) * 0.5, 1.4, -0.9 + Math.cos(t * 0.4) * 0.4); });
  [[-0.6, 2.1, 0xff8a2b], [2.9, 1.8, 0xffd23c], [-2.2, 2, 0x5a8bff]].forEach(([x, z, c], i) => { const f = put(S, fish(c, 0.95), x, z); live(sea, f, t => { const a = t * 0.5 + i * 2.1; f.position.set(x + Math.cos(a) * 0.9, 0.7, z + Math.sin(a) * 0.5); f.rotation.y = -Math.atan2(Math.cos(a) * 0.5, -Math.sin(a) * 0.9); }); });
}
{ // đồng cỏ
  const S = land.diorama; S.add(road(40, 4.4));
  const mk = (o, z, v, off) => { put(S, o, 0, z, v > 0 ? 0 : Math.PI); live(land, o, t => { o.position.x = (((t * v + off) % 16) + 16) % 16 - 8; }); };
  mk(ambulance(), 1.05, 1.5, 7.6); mk(car(0xffc02e), 1.05, 1.5, 13); mk(car(0x3fc7b7), -1.05, -1.2, 9.5); mk(car(0xf2553d), -1.05, -1.2, 2.5);
  put(S, house(0xf2553d, undefined, 1.35), -2.6, -3.6, 0.1); put(S, tree(1.2, 1), 0.6, -3.7); put(S, tree(1, 2), 3, -3.4); put(S, tree(1.15, 0), -3.4, 3.7); put(S, house(0x5a8bff, undefined, 1.3), 1.6, 3.8, -0.1); put(S, tree(0.9, 3), 3.9, 3.6);
}
{ // trên trời
  const S = sky.diorama; const p = put(S, plane(), 0, 0); p.scale.setScalar(0.9); live(sky, p, t => { p.position.set(Math.sin(t * 0.3) * 0.9, 5, 0.6 + Math.sin(t * 0.5) * 0.4); p.rotation.set(Math.sin(t * 0.5) * 0.14, Math.sin(t * 0.4) * 0.12, 0); });
  const b = put(S, balloon(), 2.9, -1.7); b.scale.setScalar(0.62); const he = put(S, hero(1.7), 0, 0); live(sky, he, t => { he.position.set(-2.6 + Math.sin(t * 0.3 + 0.4) * 0.8, 4.6, 1.5 + Math.sin(t * 0.6) * 0.3); }); live(sky, b, t => { b.position.y = 4 + Math.sin(t * 0.8) * 0.3; });
}

// Robot người cua: ảnh nhìn từ trên, nằm trong mặt phẳng ngang, đầu hướng về +x
export function hero(h = 2.1) {
  const g = new T.Group(), q = new T.PlaneGeometry(h * 353 / 640, h).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  const m = new T.Mesh(q, new T.MeshStandardMaterial({ map: heroTex, color: 0xcfcfcf, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9, envMapIntensity: 0.4, emissive: 0xffffff, emissiveMap: heroTex, emissiveIntensity: 0.05 }));
  m.castShadow = true; g.add(m); g.position.y = 1.1;
  g.userData.tick = t => { m.position.y = Math.sin(t * 2) * 0.12; m.rotation.x = Math.sin(t * 1.5) * 0.08; m.rotation.y = (g.userData.spin || 0) + Math.sin(t * 1.1) * 0.06; };
  return g;
}
export function road(L, W, dash = true) {
  const g = new T.Group(); const t = TX.asphalt.clone(); t.repeat.set(L / 5, W / 5); t.needsUpdate = true;
  const m = new T.MeshStandardMaterial({ map: t, color: 0x6f757b, roughness: 0.8 });
  const o = add(g, new T.PlaneGeometry(L, W), m, 0, 0.012, 0, 1, 1, 1, -Math.PI / 2); o.castShadow = false; o.renderOrder = -2.8; o.geometry.userData.keep = true;
  for (const s of [-1, 1]) { box(g, matte(0xd5d2c4), 0, 0.03, s * (W / 2 + 0.12), L, 0.16, 0.24, 0.04); const l = add(g, keep(new T.PlaneGeometry(L, 0.09)), matte(0xf4f4ea), 0, 0.02, s * (W / 2 - 0.2), 1, 1, 1, -Math.PI / 2); l.castShadow = false; l.renderOrder = -2.7; }
  if (dash) { const n = Math.floor(L / 1.8), q = new T.InstancedMesh(keep(new T.PlaneGeometry(0.95, 0.13).rotateX(-Math.PI / 2)), matte(0xf4f4ea), n), ob = new T.Object3D(); for (let i = 0; i < n; i++) { ob.position.set((i - (n - 1) / 2) * 1.8, 0.022, 0); ob.updateMatrix(); q.setMatrixAt(i, ob.matrix); } q.receiveShadow = true; q.renderOrder = -2.7; g.add(q); }
  return g;
}
export const strip = (a, b, W) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = TX.asphalt.clone(); t.repeat.set(L / 4, W / 4); t.needsUpdate = true; const g = new T.Group(); const o = add(g, new T.PlaneGeometry(L, W), new T.MeshStandardMaterial({ map: t, color: 0x6f757b, roughness: 0.8 }), 0, 0.012, 0, 1, 1, 1, -Math.PI / 2); o.castShadow = false; for (const s of [-1, 1]) { const l = add(g, new T.PlaneGeometry(L, 0.06), matte(0xf4f4ea), 0, 0.02, s * (W / 2 - 0.08), 1, 1, 1, -Math.PI / 2); l.castShadow = false; } g.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); return g; };
export const disc = (r, c, op = 1, y = 0.03) => { const m = new T.Mesh(new T.CircleGeometry(r, 56), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
export const ring = (r, w, c, op = 1, y = 0.04) => { const m = new T.Mesh(new T.RingGeometry(r - w, r, 72), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
export const flat = (w, d, c, op = 1, y = 0.03) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

// Hố có chiều sâu thật: khoét độ sâu của mặt đường rồi vẽ thành hố bên trong
export function pit(shape, depth) {
  const g = new T.Group(), cap = new T.Mesh(new T.ShapeGeometry(shape), new T.ShaderMaterial({ depthFunc: T.AlwaysDepth, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.05,.04,.03,1.);gl_FragDepth=1.;}' }));
  cap.rotation.x = -Math.PI / 2; cap.position.y = 0.025; cap.renderOrder = -2.5; g.add(cap);
  const t = TX.dirt.clone(); t.repeat.set(0.35, 0.35); t.needsUpdate = true;
  const wall = new T.Mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), new T.MeshStandardMaterial({ map: t, side: T.BackSide, roughness: 1, color: 0xc9a98c }));
  wall.rotation.x = -Math.PI / 2; wall.position.y = -depth; wall.receiveShadow = true; wall.renderOrder = -2.4; g.add(wall);
  const slab = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }), new T.MeshStandardMaterial({ color: 0xaeb4b3, roughness: 0.55, map: TX.asphalt }));
  slab.rotation.x = -Math.PI / 2; slab.position.y = -depth + 0.01; slab.scale.z = 0.001; slab.receiveShadow = true; slab.renderOrder = -2.3; g.add(slab);
  g.userData = { slab, fill: h => (slab.scale.z = Math.max(0.001, h)) }; return g;
}
export { weeds, coral, put, box, ball, cyl, metal, CYL, HEMI, ICO, PAL, TX };
