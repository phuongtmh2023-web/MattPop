// Lõi: dựng hình, camera, chuyển động theo thời gian, nhãn, chạm, âm thanh.
import * as T from './three.module.min.js';
import * as Water from './water.js';
export { T, Water };

const canvas = document.getElementById('gl');
const labelsEl = document.getElementById('labels');
export const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.autoClear = false;

export const uTime = { value: 0 };
export const E = {
  worlds: {}, active: null, home: true, time: 0, dt: 0, zoom: 1, input: null, tweens: [], tickers: [], labels: [],
  area: [13.5, 11], region: null, manual: !!window.__manual, sound: true, root: null,
};
window.__E = E;

// ---------- ánh sáng phản chiếu cho đồ chơi bóng ----------
function makeEnv() {
  const s = new T.Scene();
  s.background = new T.Color(0x9fd8e8);
  const panel = (w, h, x, y, z, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 0.95), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(5, 5, -4, 8, -3, 9); panel(3, 6, 7, 5, 2, 3); panel(8, 2, 0, 4, 8, 2);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: 0x2c6a5c }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3; s.add(floor);
  const g = new T.PMREMGenerator(renderer);
  return g.fromScene(s, 0.03).texture;
}
const env = makeEnv();

export function makeWorld(name, { sun, sunI, sky, ground, skyI, envI }) {
  const scene = new T.Scene();
  scene.environment = env; scene.environmentIntensity = envI;
  scene.add(new T.HemisphereLight(sky, ground, skyI));
  const l = new T.DirectionalLight(sun, sunI);
  l.position.set(-9, 18, -7); l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 45 });
  l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 5;
  scene.add(l);
  const decor = new T.Group(), diorama = new T.Group(), root = new T.Group();
  scene.add(decor, diorama, root);
  const cam = new T.PerspectiveCamera(28, 1, 1, 200);
  return (E.worlds[name] = { name, scene, decor, diorama, root, cam, sun: l, fit: null, tick: [] });
}

// ---------- camera: đưa vùng chơi vào khoảng trống của màn hình ----------
// tilt: góc nghiêng của máy quay so với phương thẳng đứng; look: điểm nhìn vào
E.tilt = 0.3; E.look = [0, 0, 0]; E.camD = 40; E.shake = 0; E.waterY = null; E.undo = null; E.fly = null; E.skin = 0xff6a2a;
let VW = innerWidth, VH = innerHeight;
export const damp = r => 1 - Math.exp(-r * E.dt);
function fitCam(w, region, area, k) {
  const W = VW, H = VH; if (E.fly && !E.home) return E.fly(w.cam, W, H); // màn bay tự lái máy quay
  const target = { u: Math.max(area[0] / region.w, area[1] / region.h), cx: region.x + region.w / 2, cy: region.y + region.h / 2 };
  if (!w.fit || k >= 1) w.fit = target;
  else for (const i in target) w.fit[i] += (target[i] - w.fit[i]) * k;
  const f = w.fit, D = (f.u * E.zoom * H) / 2 / Math.tan((w.cam.fov * Math.PI) / 360);
  w.cam.aspect = W / H;
  const [x, y, z] = E.look, s = E.shake, q = E.time * 40; E.shake *= Math.exp(-4 * E.dt); E.camD = D;
  w.cam.position.set(x + Math.sin(q) * s * 0.4, y + D * Math.cos(E.tilt) + Math.cos(q * 1.3) * s * 0.4, z + D * Math.sin(E.tilt));
  w.cam.far = D + (E.tilt > 0.5 ? 90 : 40); w.cam.near = E.tilt > 0.5 ? D * 0.35 : Math.max(1, D - 25);
  w.cam.lookAt(x, y, z);
  w.cam.setViewOffset(W, H, W / 2 - f.cx, H / 2 - f.cy, W, H);
  w.cam.updateMatrixWorld();
}

// Giới hạn số điểm ảnh để máy màn hình lớn vẫn giữ được 60 khung hình/giây
let scale = 1;
const pixelRatio = () => Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (innerWidth * innerHeight))) * scale;
export function resize() { VW = innerWidth; VH = innerHeight; renderer.setPixelRatio(pixelRatio()); renderer.setSize(VW, VH, false); }
addEventListener('resize', resize); resize();

export function homeBands() {
  const W = innerWidth, H = innerHeight, tall = H > W, top = E.head || 0, h = (H - top) / 3;
  return ['sky', 'land', 'sea'].map((n, i) => tall
    ? { n, tall, x: 0, y: i ? top + h * i : 0, w: W, h: i ? h : top + h, view: { x: 0, y: top + h * i, w: W, h: h * 0.8 } }
    : { n, tall, x: (W * i) / 3, y: 0, w: W / 3, h: H, view: { x: (W * i) / 3, y: top, w: W / 3, h: H - top - 110 } });
}

export function render() {
  renderer.setScissorTest(false); renderer.clear();
  if (E.home) {
    renderer.setScissorTest(true);
    for (const b of homeBands()) {
      const w = E.worlds[b.n];
      w.diorama.rotation.y = b.tall ? 0 : Math.PI / 2;
      fitCam(w, b.view, b.tall ? [8.4, 4.6] : [5.8, 7.6], 1);
      renderer.setScissor(b.x, innerHeight - b.y - b.h, b.w, b.h);
      renderer.render(w.scene, w.cam);
    }
    renderer.setScissorTest(false);
  } else if (E.active) {
    const r = E.region || { x: 0, y: 0, w: innerWidth, h: innerHeight };
    fitCam(E.active, r, E.area, E.snap ? 1 : damp(7)); E.snap = false;
    renderer.render(E.active.scene, E.active.cam);
  }
  placeLabels();
}

export function update(dt) {
  E.dt = dt; E.time += dt; uTime.value = E.time; Water.update(dt);
  for (const n in E.worlds) if (E.home || E.worlds[n] === E.active) for (const f of E.worlds[n].tick) f(E.time, dt);
  for (const f of [...E.tickers]) f(E.time, dt);
  for (const t of [...E.tweens]) {
    t.t += dt;
    const k = Math.min(1, t.t / t.d);
    t.fn(t.ease(k), k);
    if (k >= 1) { const i = E.tweens.indexOf(t); if (i >= 0) E.tweens.splice(i, 1); t.done(); }
  }
}

// Đo khung hình; máy yếu thì giảm dần độ phân giải rồi bóng đổ thay vì để giật
export const perf = { fps: 0, worst: 0, cpu: 0, level: 0 };
let last = 0, n = 0, sum = 0, worst = 0, cpu = 0, bad = 0, warm = 0;
function measure(raw, ms) {
  n++; sum += raw; cpu += ms; worst = Math.max(worst, raw); if (sum < 1) return;
  const f = n / sum; Object.assign(perf, { fps: f, worst: worst * 1000, cpu: cpu / n }); n = sum = worst = cpu = 0; E.onPerf?.(perf);
  if (warm++ < 2) return; bad = f < 52 ? bad + 1 : 0;
  if (bad < 2 || perf.level > 3) return; bad = 0; perf.level++;
  if (perf.level === 3) for (const w in E.worlds) { const l = E.worlds[w].sun; l.shadow.mapSize.set(1024, 1024); l.shadow.map?.dispose(); l.shadow.map = null; } else { scale *= 0.8; resize(); }
}
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; last = now;
  if (E.manual || document.hidden || raw > 0.5 || raw <= 0) return;
  const a = performance.now(); update(Math.min(raw, 0.05)); render(); measure(raw, performance.now() - a);
}
export const startLoop = () => requestAnimationFrame(loop);

// ---------- chuyển động ----------
export const ease = {
  lin: k => k, io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) ** 3, in: k => k * k,
  back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};
export const tween = (d, fn, e = ease.io) => new Promise(done => E.tweens.push({ t: 0, d, fn, ease: e, done }));
export const wait = d => tween(d, () => {});
export function moveTo(o, x, y, z, d, e = ease.io) {
  const a = o.position.clone();
  return tween(d, k => o.position.set(a.x + (x - a.x) * k, a.y + (y - a.y) * k, a.z + (z - a.z) * k), e);
}
export function pop(o, d = 0.45, s = o.userData.s || 1) {
  o.userData.s = s; o.scale.setScalar(0.001);
  return tween(d, k => o.scale.setScalar(Math.max(0.001, s * k)), ease.back);
}
const angTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
export function face(o, dx, dz, k = 1) { if (dx || dz) o.rotation.y = angTo(o.rotation.y, -Math.atan2(dz, dx), k); }
// Đi theo đường gấp khúc với tốc độ đều; on(quãng đường, tổng)
export function follow(o, pts, d, on, e = ease.io) {
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([L, l]); L += l; }
  return tween(d, k => {
    const s = k * L; let i = seg.findIndex(q => s <= q[0] + q[1]); if (i < 0) i = seg.length - 1;
    const u = seg[i][1] ? (s - seg[i][0]) / seg[i][1] : 1, a = pts[i], b = pts[i + 1];
    o.position.x = a[0] + (b[0] - a[0]) * u; o.position.z = a[1] + (b[1] - a[1]) * u;
    face(o, b[0] - a[0], b[1] - a[1], damp(14)); on && on(s, L, i, u);
  }, e);
}

// ---------- nhãn chữ gắn vào cảnh ----------
const v = new T.Vector3();
export function label(html, x, y, z, cls = '') {
  const el = document.createElement('div'); el.className = 'lb ' + cls; el.innerHTML = html; labelsEl.append(el);
  const L = { el, p: new T.Vector3(x, y, z), at: null, set(h) { if (L.h !== h) { L.h = h; el.innerHTML = h; } }, remove() { el.remove(); const i = E.labels.indexOf(L); if (i >= 0) E.labels.splice(i, 1); } };
  E.labels.push(L); return L;
}
function placeLabels() {
  if (!E.active) return;
  for (const l of E.labels) {
    v.copy(l.at ? l.at.position : l.p); if (l.at) v.add(l.p);
    v.project(E.active.cam);
    let x = ((v.x + 1) / 2) * VW, y = ((1 - v.y) / 2) * VH; const back = v.z > 1;
    if (l.clamp) { if (back) { x = VW - x; y = VH; } const m = l.el.offsetWidth / 2 + 8; const wide = E.fly && VW > VH, tall = E.fly && !wide; x = Math.max(m + (wide ? 74 : 0), Math.min(VW - m - (wide ? (VH < 520 ? 162 : 222) : 0), x)); y = Math.max(tall ? 68 + VH * 0.24 + 24 : VH * 0.16, Math.min(VH * 0.62, y)); }
    l.el.style.visibility = back && !l.clamp ? 'hidden' : ''; l.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  }
}
E.toScreen = (x, z, y = 0) => { v.set(x, y, z).project(E.active.cam); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; };

// ---------- chạm và kéo ----------
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
function ground(e, w = E.active) {
  ray.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), w.cam);
  const p = new T.Vector3(); return ray.ray.intersectPlane(plane, p) && p;
}
// Chạm hoặc rê trên biển thì mặt nước gợn sóng, ở cả màn hình chính
let trail = null;
function touchWater(e, press) {
  const sea = E.worlds.sea;
  if (E.home) { const b = homeBands()[2]; if (e.clientX < b.x || e.clientY < b.y) { trail = null; return; } } else if (E.active !== sea && E.waterY === null) return;
  plane.constant = -(E.home ? 0 : E.waterY ?? 0); const p = ground(e, E.home ? sea : E.active); plane.constant = 0; if (!p) return;
  if (press) { Water.splash(p.x, p.z, 1.0, 0.48); sfx('water'); trail = p; } else if (!trail || trail.distanceTo(p) > 0.45) { if (trail) Water.splash(p.x, p.z, 0.16, 0.32); trail = p; }
}
addEventListener('pointerdown', e => { if (e.target === canvas || E.home) touchWater(e, true); }, { passive: true });
addEventListener('pointermove', e => { if (e.target === canvas || E.home) touchWater(e, false); }, { passive: true });
let held = false;
for (const [ev, fn] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']])
  canvas.addEventListener(ev, e => {
    if (E.home || !E.input) return;
    if (fn === 'down') { held = true; try { canvas.setPointerCapture(e.pointerId); } catch {} }
    if (fn !== 'down' && !held) return;
    if (fn === 'up') held = false;
    const p = ground(e); if (p && E.input[fn]) E.input[fn](p);
  });
export const nearest = (list, p, r = 1.1) => {
  let b = null, bd = r;
  for (const o of list) { const d = Math.hypot(o.x - p.x, o.z - p.z) / (o.k || 1); if (d < bd) { bd = d; b = o; } }
  return b;
};

export function clearStage() {
  E.undo?.(); E.undo = null; E.shake = 0;
  E.tweens.length = 0; E.tickers.length = 0; E.input = null; E.hero = null; held = false;
  for (const l of [...E.labels]) l.remove();
  for (const n in E.worlds) {
    const r = E.worlds[n].root;
    r.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); });
    r.clear();
  }
}

// ---------- hạt lấp lánh ----------
const sparkGeo = new T.OctahedronGeometry(0.13); sparkGeo.userData.keep = true;
const sparkMats = [0xffd43b, 0xffffff, 0xff7a59, 0x5fe0d0].map(c => new T.MeshBasicMaterial({ color: c }));
export function burst(x, y, z, n = 16, bubble = false) {
  const g = new T.Group(); E.active.root.add(g);
  const ps = [];
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(sparkGeo, sparkMats[bubble ? 1 : i % 4]); const a = (i / n) * 6.28 + Math.random(), s = 1 + Math.random() * 1.6;
    g.add(m); ps.push([m, Math.cos(a) * s, 1 + Math.random() * 2, Math.sin(a) * s]);
  }
  g.position.set(x, y, z);
  tween(0.9, k => ps.forEach(([m, a, b, c]) => { m.position.set(a * k, b * k, c * k); m.scale.setScalar((1 - k) * 1.3 + 0.001); m.rotation.y = k * 6; }), ease.out).then(() => g.removeFromParent());
}

// ---------- âm thanh tự tổng hợp ----------
let ac;
export function sfx(kind) {
  if (!E.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const tone = (f, t, d, type = 'sine', g = 0.14, to = f) => {
      const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t;
      o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d);
      a.gain.setValueAtTime(0.0001, s); a.gain.linearRampToValueAtTime(g, s + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, s + d);
      o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d + 0.02);
    };
    if (kind === 'tap') tone(520, 0, 0.09, 'triangle', 0.1, 700);
    if (kind === 'off') tone(520, 0, 0.09, 'triangle', 0.1, 360);
    if (kind === 'drop') tone(900, 0, 0.35, 'sine', 0.1, 300);
    if (kind === 'land') { tone(180, 0, 0.16, 'sine', 0.25, 70); tone(780, 0.03, 0.12, 'triangle', 0.08); }
    if (kind === 'water') { tone(420, 0, 0.16, 'sine', 0.07, 980); tone(260, 0.03, 0.22, 'sine', 0.05, 520); }
    if (kind === 'snap') { tone(1400, 0, 0.12, 'square', 0.1, 120); tone(90, 0.02, 0.5, 'sawtooth', 0.14, 40); }
    if (kind === 'go') { tone(330, 0, 0.14, 'triangle', 0.12); tone(495, 0.1, 0.2, 'triangle', 0.12); }
    if (kind === 'thunder') { tone(70, 0, 1.6, 'sawtooth', 0.1, 30); tone(46, 0.2, 2, 'triangle', 0.16, 28); }
    if (kind === 'horn') { tone(392, 0, 0.35, 'square', 0.05); tone(494, 0, 0.35, 'square', 0.05); }
    if (kind === 'bad') { tone(300, 0, 0.22, 'triangle', 0.14, 210); tone(220, 0.18, 0.3, 'triangle', 0.14, 150); }
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.32, 'triangle', 0.13));
  } catch {}
}


// Tiếng lửa phụt: ồn trắng lọc trầm, bật tắt theo nút đốt
let fire;
export function burner(on) {
  if (!ac || (!fire && !on)) return;
  if (!fire) { const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); fire = ac.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; fire.gain.value = 0; s.connect(f).connect(fire).connect(ac.destination); s.start(); }
  fire.gain.setTargetAtTime(on && E.sound ? 0.16 : 0, ac.currentTime, 0.06);
}

// Tiếng nền liên tục (gió, mưa): ồn trắng qua bộ lọc, chỉnh to nhỏ mượt
const nz = {};
export function noise(name, g, f = 400, type = 'lowpass') {
  if (!ac || (!nz[name] && g <= 0)) return; let o = nz[name];
  if (!o) { const n = ac.sampleRate * 3, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); o = nz[name] = { f: ac.createBiquadFilter(), g: ac.createGain() }; s.buffer = buf; s.loop = true; o.f.type = type; o.g.gain.value = 0; s.connect(o.f).connect(o.g).connect(ac.destination); s.start(); }
  o.g.gain.setTargetAtTime(E.sound ? g : 0, ac.currentTime, 0.25); o.f.frequency.setTargetAtTime(f, ac.currentTime, 0.25);
}
