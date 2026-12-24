// Robot người cua dựng 3D theo hình gốc: giáp cam kem, khớp thép tối, mai rùa có cánh quạt, hai càng, mắt có cuống phát sáng.
// Cao 1 đơn vị. Mỗi khớp là một nhóm riêng nên tay, đầu, càng cử động được.
import * as T from './three.module.min.js';
import * as M from './models.js';

const O = M.toy(0xf0601c), D = M.toy(0xc23f10), C = M.toy(0xecd9b0), J = M.toy(0x26303a), G = M.toy(0x59656f), base = new T.SphereGeometry(1, 30, 20);
const blk = {}; // khối giáp bo cạnh: n càng lớn càng vuông; tx, tz vuốt nhỏ dần lên trên
function sup(n, tx = 0, tz = 0) {
  return (blk[[n, tx, tz]] ||= (() => { const g = base.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n); x *= k; y *= k; z *= k; p.setXYZ(i, x * (1 + tx * y), y, z * (1 + tz * y)); } g.computeVertexNormals(); g.userData.keep = true; return g; })());
}
const put = (g, m, x, y, z, a, b, c, n = 3.2, tx = 0, tz = 0, rx = 0, ry = 0, rz = 0) => M.add(g, sup(n, tx, tz), m, x, y, z, a, b, c, rx, ry, rz);
const joint = (g, x, y, z, r, w) => { M.cyl(g, J, x, y, z, r, w, 0, Math.PI / 2); M.cyl(g, G, x, y, z, r * 0.6, w * 1.12, 0, Math.PI / 2); M.cyl(g, J, x, y, z, r * 0.28, w * 1.2, 0, Math.PI / 2); };
function horn(R, r, a0, a1, m, flat = 0.75) { // ngón càng cong, thon về đầu
  const n = 18, k = 14, P = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, q = r * (1 - t * t * 0.97) * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.6) * 3.14) * (1 - t)); for (let j = 0; j < k; j++) { const b = (j / k) * 6.2832, s = R + Math.cos(b) * q; P.push(Math.cos(a) * s, Math.sin(a) * s, Math.sin(b) * q * flat); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + ((j + 1) % k); I.push(a, b, a + k, b, b + k, a + k); if (a1 > a0) I.splice(-6, 6, a, a + k, b, b, a + k, b + k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.keep = true; return new T.Mesh(g, m);
}
const eyeMat = new T.MeshBasicMaterial({ color: 0x6ffff0 }), halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(140,255,240,.9)'); g.addColorStop(0.35, 'rgba(70,240,220,.28)'); g.addColorStop(1, 'rgba(70,240,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true }); })();

export function robo(h = 1) {
  const g = new T.Group(), S = new T.Group(), part = (p, x, y, z, key, f) => { const o = new T.Group(), k = new T.Group(); o.position.set(x, y, z); f(k); o.add(M.bake(k, 'robo' + key)); p.add(o); return o; }; g.add(S);
  // chân đứng yên
  part(S, 0, 0, 0, 'legs', k => { for (const s of [-1, 1]) {
    const x = s * 0.095; put(k, O, x, 0.036, 0.022, 0.047, 0.03, 0.078, 3.4, -0.12, -0.25); put(k, J, x, 0.011, 0.02, 0.051, 0.012, 0.084, 5); put(k, C, x, 0.06, 0.045, 0.034, 0.016, 0.034, 3, 0, 0, 0.45); joint(k, x, 0.078, -0.005, 0.026, 0.085);
    put(k, O, x, 0.17, 0, 0.05, 0.085, 0.052, 2.8, 0.14, 0.1); put(k, D, x, 0.165, 0.046, 0.022, 0.05, 0.01, 4); put(k, J, x + s * 0.047, 0.16, 0, 0.006, 0.024, 0.014, 4); joint(k, x, 0.272, -0.004, 0.032, 0.088); put(k, C, x, 0.277, 0.034, 0.03, 0.037, 0.02, 4, 0.1);
    put(k, O, x * 1.02, 0.375, 0.002, 0.056, 0.09, 0.058, 2.7, 0.16, 0.12); put(k, D, x * 1.02, 0.39, 0.056, 0.02, 0.05, 0.008, 4); put(k, C, x, 0.312, 0.046, 0.022, 0.02, 0.014, 4); M.ball(k, J, s * 0.088, 0.462, 0, 0.046); } });
  const hip = part(S, 0, 0.49, 0, 'hip', k => { put(k, O, 0, 0, 0, 0.088, 0.048, 0.062, 3, 0.22); put(k, O, 0, -0.035, 0.012, 0.036, 0.035, 0.05, 3); put(k, J, 0, 0.055, 0, 0.08, 0.05, 0.05, 3); });
  const tor = part(hip, 0, 0.09, 0, 'torso', k => {
    for (let i = 0; i < 3; i++) put(k, C, 0, -0.018 + i * 0.041, 0.045 + i * 0.005, 0.046 + i * 0.006, 0.018, 0.022, 3.6); for (const s of [-1, 1]) { put(k, J, s * 0.068, 0.02, 0.018, 0.026, 0.06, 0.036, 3); put(k, O, s * 0.079, 0.156, 0.03, 0.078, 0.062, 0.064, 2.7, 0.08, 0.1, 0, s * 0.22, s * 0.06); put(k, D, s * 0.06, 0.098, 0.058, 0.044, 0.007, 0.03, 4, 0, 0, 0, s * 0.2, s * 0.22); put(k, G, s * 0.085, 0.205, 0.074, 0.013, 0.013, 0.008, 4); put(k, O, s * 0.07, 0.228, 0, 0.06, 0.02, 0.05, 3, 0, 0, 0, 0, -s * 0.3); }
    put(k, O, 0, 0.14, -0.01, 0.13, 0.09, 0.066, 3, 0.12); M.cyl(k, J, 0, 0.255, 0, 0.036, 0.06); M.cyl(k, G, 0, 0.247, 0, 0.044, 0.014); M.cyl(k, C, 0, 0.236, 0, 0.062, 0.018);
    // mai trên lưng, sáu tấm giáp, hai ống phụt, bốn chân cua nhỏ
    M.ball(k, C, 0, 0.13, -0.078, 0.176, 0.192, 0.05); M.ball(k, O, 0, 0.13, -0.085, 0.165, 0.18, 0.088); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52, l = M.cyl(k, D, Math.cos(a) * 0.112, 0.13 + Math.sin(a) * 0.122, -0.15, 0.0045, 0.095); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a), Math.sin(a), 0.62).normalize()); const b = a + 0.5236, e = M.cyl(k, D, Math.cos(b) * 0.066, 0.13 + Math.sin(b) * 0.072, -0.165, 0.0045, 0.082); e.rotation.z = b; }
    for (const s of [-1, 1]) { const t = M.cyl(k, C, s * 0.115, 0.02, -0.13, 0.026, 0.07, 1.1); t.rotation.z = s * 0.5; const q = M.cyl(k, J, s * 0.128, 0.002, -0.158, 0.021, 0.03, 1.1); q.rotation.z = s * 0.5; for (const y of [0.17, 0.08]) { const L = horn(0.075, 0.014, 2.5, 0.25, O); L.position.set(s * 0.2, y - 0.03, -0.09); L.scale.x = s; if (s < 0) { L.scale.x = 1; L.rotation.y = Math.PI; } k.add(L); M.ball(k, J, s * 0.262, y + 0.012, -0.09, 0.012); } } M.cyl(k, D, 0, 0.255, -0.12, 0.034, 0.05); M.cyl(k, G, 0, 0.29, -0.12, 0.018, 0.04); });
  const prop = part(tor, 0, 0.318, -0.12, 'prop', k => { M.ball(k, G, 0, 0, 0, 0.015); for (let i = 0; i < 4; i++) { const b = put(k, J, Math.cos(i * 1.571) * 0.05, 0, Math.sin(i * 1.571) * 0.05, 0.043, 0.0035, 0.014, 2.4); b.rotation.set(0.35, -i * 1.571, 0, 'YXZ'); } });
  const head = part(tor, 0, 0.285, 0.004, 'head', k => {
    put(k, O, 0, 0.066, 0, 0.082, 0.082, 0.083, 2.5); put(k, C, 0, 0.137, 0.008, 0.026, 0.018, 0.064, 3); put(k, C, 0, 0.036, 0.065, 0.034, 0.028, 0.03, 3.4, 0.25); put(k, O, 0, 0.0, 0.052, 0.036, 0.016, 0.036, 3.4); put(k, D, 0, 0.098, 0.068, 0.05, 0.012, 0.02, 3); for (const s of [-1, 1]) { put(k, O, s * 0.052, 0.022, 0.044, 0.024, 0.034, 0.036, 3); put(k, J, s * 0.034, 0.07, 0.074, 0.029, 0.015, 0.014, 3, 0, 0, 0, s * 0.3, s * 0.2); M.cyl(k, C, s * 0.084, 0.064, 0, 0.032, 0.016, 0, Math.PI / 2); M.cyl(k, J, s * 0.092, 0.064, 0, 0.022, 0.012, 0, Math.PI / 2); } });
  const gl = new T.Mesh(sup(2.6), eyeMat); for (const s of [-1, 1]) { const e = gl.clone(); e.position.set(s * 0.034, 0.071, 0.083); e.scale.set(0.022, 0.0075, 0.009); e.rotation.set(0, s * 0.3, s * 0.22); head.add(e); }
  const stalks = [-1, 1].map(s => { const o = part(head, s * 0.045, 0.13, 0.01, 'stalk', k => { M.cyl(k, J, 0, 0.006, 0, 0.012, 0.02); M.cyl(k, O, 0, 0.036, 0, 0.0085, 0.055); M.ball(k, O, 0, 0.076, 0, 0.0265); M.cyl(k, J, 0, 0.076, 0.02, 0.021, 0.016, Math.PI / 2); }); o.rotation.z = -s * 0.22; const e = new T.Mesh(sup(2), eyeMat); e.position.set(0, 0.076, 0.027); e.scale.set(0.015, 0.015, 0.006); const f = new T.Sprite(halo); f.position.set(0, 0.076, 0.045); f.scale.setScalar(0.1); o.add(e, f); return o; });
  const arms = [-1, 1].map(s => { // vai, khuỷu, cổ tay, hai ngón càng
    const sh = part(tor, s * 0.17, 0.18, 0, 'sh' + s, k => { M.ball(k, J, 0, 0, 0, 0.04); put(k, O, s * 0.02, 0.018, 0, 0.056, 0.05, 0.056, 2.7, -0.1, 0, 0, 0, -s * 0.25); put(k, D, s * 0.03, -0.024, 0, 0.044, 0.008, 0.05, 4, 0, 0, 0, 0, -s * 0.25); put(k, C, s * 0.012, -0.076, 0, 0.034, 0.036, 0.036, 3); joint(k, s * 0.012, -0.13, 0, 0.026, 0.07); });
    const el = part(sh, s * 0.012, -0.13, 0, 'el', k => { put(k, O, 0, -0.082, 0, 0.044, 0.064, 0.046, 2.8, -0.16, -0.12); put(k, C, 0, -0.142, 0, 0.042, 0.014, 0.044, 3.4); put(k, D, 0, -0.08, 0.044, 0.016, 0.034, 0.007, 4); M.cyl(k, J, 0, -0.165, 0, 0.02, 0.03); });
    const wr = part(el, 0, -0.185, 0, 'wr', k => { M.ball(k, O, 0, -0.02, 0, 0.038, 0.034, 0.032); M.cyl(k, J, 0, -0.03, 0.028, 0.014, 0.012, Math.PI / 2); const a = horn(0.062, 0.037, 2.0, -1.25, O, 0.85); a.position.set(-0.012, -0.092, 0); a.rotation.z = Math.PI; k.add(a); for (let i = 0; i < 5; i++) M.ball(k, J, -0.012 - Math.cos(0.75 - i * 0.36) * 0.038, -0.09 - Math.sin(0.75 - i * 0.36) * 0.038, 0, 0.0055); });
    const fi = part(wr, 0.022, -0.045, 0, 'fi', k => { const a = horn(0.05, 0.026, -2.3, 0.45, O, 0.85); a.position.set(-0.012, -0.034, 0); k.add(a); M.ball(k, J, -0.002, 0, 0, 0.015); }); wr.scale.x = s; return { sh, el, wr, fi };
  });
  g.scale.setScalar(h); g.userData.robo = { tor, head, arms, prop, stalks }; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  /* pose: 'fly' kéo dây đốt và vịn giỏ · 'wave' vẫy · 'idle' đứng xem · joy 0..1 nhảy mừng */
  const u = { pull: 0, joy: 0 };
  g.userData.act = (t, dt, { pose = 'idle', pull = 0, look = 0, joy = 0, lean = 0, x = 0 } = {}) => {
    const k = 1 - Math.exp(-9 * Math.min(dt, 0.1)); u.pull += (pull - u.pull) * k; u.joy += (joy - u.joy) * k; prop.rotation.y = t * (6 + 16 * u.joy); const b = Math.sin(t * 1.9 + x);
    tor.rotation.set(0.03 * b + lean * 0.12, look * 0.25, Math.sin(t * 0.9 + x) * 0.03); head.rotation.set(-u.pull * 0.42 + 0.05 * Math.sin(t * 1.3 + x), look * 0.6 + 0.22 * Math.sin(t * 0.5 + x), 0.06 * Math.sin(t * 0.8)); stalks.forEach((s, i) => { s.rotation.x = 0.13 * Math.sin(t * 2.6 + i * 1.4); s.rotation.z = (i ? -1 : 1) * 0.22 + 0.07 * Math.sin(t * 2.1 + i); });
    S.position.y = Math.abs(Math.sin(t * 7)) * 0.16 * u.joy; const [L, R] = arms, set = (a, sx, sz, e, c) => { a.sh.rotation.x += (sx - a.sh.rotation.x) * k; a.sh.rotation.z += (sz - a.sh.rotation.z) * k; a.el.rotation.x += (e - a.el.rotation.x) * k; a.fi.rotation.z = c; };
    const snap = 0.25 + 0.25 * Math.sin(t * 5 + x), up = 2.7 + 0.15 * Math.sin(t * 9);
    if (u.joy > 0.3) { set(L, -up, -0.35, -0.3, snap); set(R, -up, 0.35, -0.3, snap); } else if (pose === 'fly') { set(R, -0.7 - 2.1 * u.pull, 0.25 - 0.1 * u.pull, -0.95 + 0.55 * u.pull, 0.45 * (1 - u.pull)); set(L, -0.62, -0.38, -0.85, 0.12); } else if (pose === 'wave') { set(L, -0.35, -0.3, -0.7, 0.2); set(R, -2.5, 0.55 + 0.32 * Math.sin(t * 6), -0.35, snap); } else { set(L, -0.12 + 0.05 * b, -0.17, -0.32, 0.2); set(R, -0.12 - 0.05 * b, 0.17, -0.32, 0.2); }
  };
  g.userData.act(0, 1); return g;
}
