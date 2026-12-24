// Vật lý cho sinh vật, robot và lưới. Không có hoạt ảnh lặp sẵn: mọi thứ có vận tốc, lực đẩy, lực cản và chịu sóng của water.js.
import { T, E, Water } from './engine.js';
const STEP = 1 / 120;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Cơ thể bơi: tăng tốc về phía đích, giảm tốc khi tới gần, quay đầu theo hướng bơi, nghiêng người khi rẽ
export function swimmer(o, { speed = 3.2, accel = 6.5, drag = 1.5, turn = 5, wave = 9, wake = 0.07, y = 1.1 } = {}) {
  const b = { o, vx: 0, vz: 0, tx: o.position.x, tz: o.position.z, w: 0, roll: 0, pitch: 0, ph: Math.random() * 6, speed, y, near: 0.3, done: null, trail: 0 };
  o.userData.body = b; o.rotation.order = 'YXZ';
  const step = q => {
    const dx = b.tx - o.position.x, dz = b.tz - o.position.z, d = Math.hypot(dx, dz) || 1e-6, want = Math.min(b.speed, d * 2.4), f = Water.sample(o.position.x, o.position.z);
    let ax = (dx / d) * want - b.vx, az = (dz / d) * want - b.vz; const l = Math.hypot(ax, az), m = accel; ax *= Math.min(1, m / (l * 4 + 1e-6)) * 4; az *= Math.min(1, m / (l * 4 + 1e-6)) * 4;
    b.vx += (ax - f[1] * wave) * q; b.vz += (az - f[2] * wave) * q; const k = 1 - drag * 0.25 * q; b.vx *= k; b.vz *= k;
    o.position.x += b.vx * q; o.position.z += b.vz * q; const s = Math.hypot(b.vx, b.vz);
    if (s > 0.25) { const err = wrap(-Math.atan2(b.vz, b.vx) - o.rotation.y); b.w += (err * turn * 6 - b.w * 7) * q; } else b.w *= 1 - 5 * q;
    o.rotation.y += b.w * q; b.roll += (Math.max(-0.7, Math.min(0.7, -b.w * 0.22)) + f[2] * 0.5 - b.roll) * 6 * q; b.pitch += (-f[1] * 0.5 - b.pitch) * 6 * q;
    b.ph += (1.6 + s * 3.4) * q; b.s = s;
  };
  let acc = 0;
  E.tickers.push((t, dt) => {
    acc = Math.min(acc + dt, 0.1); while (acc >= STEP) { step(STEP); acc -= STEP; }
    o.position.y = b.y + Water.sample(o.position.x, o.position.z)[0] * 0.5; o.rotation.x = b.roll; o.rotation.z = b.pitch; o.userData.flap?.(b.ph, b.s);
    b.trail += b.s * dt; if (wake && b.trail > 0.38) { b.trail = 0; Water.splash(o.position.x, o.position.z, wake * Math.min(1, b.s / 2), 0.3); }
    if (b.done && Math.hypot(b.tx - o.position.x, b.tz - o.position.z) < b.near) { const f = b.done; b.done = null; f(); }
  });
  b.go = (x, z, near = 0.3) => new Promise(ok => { b.tx = x; b.tz = z; b.near = near; b.done = ok; });
  return b;
}

// Lưới dây mô phỏng bằng các nút nối nhau (Verlet). Lúc đầu mép lưới mắc vào đáy; khi cắt, mép buông ra và lưới bị kéo theo người cầm
export function net(cx, cz, R = 1.02) {
  const N = 11, P = [], Q = [], rest = [], links = [], id = (i, j) => j * N + i;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, v = (j / (N - 1)) * 2 - 1, x = u * Math.sqrt(1 - v * v / 2), z = v * Math.sqrt(1 - u * u / 2), r = Math.min(1, x * x + z * z); const p = [cx + x * R, 0.66 * Math.sqrt(1 - r) + 0.05, cz + z * R]; P.push([...p]); Q.push([...p]); rest.push(p); }
  const L = (a, b) => links.push([a, b, Math.hypot(...[0, 1, 2].map(k => P[a][k] - P[b][k]))]); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (i < N - 1) L(id(i, j), id(i + 1, j)); if (j < N - 1) L(id(i, j), id(i, j + 1)); }
  const pos = new Float32Array(links.length * 6), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); const mesh = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xf4fffb, transparent: true, opacity: 0.9 })); mesh.frustumCulled = false; E.active.root.add(mesh);
  const s = { mesh, cut: false, hold: null, shake: 0, fade: 1 }, edge = P.map((_, k) => { const i = k % N, j = (k / N) | 0; return !i || !j || i === N - 1 || j === N - 1; }); let acc = 0;
  const step = q => {
    const c = Math.cos(s.hold?.rotation.y || 0), n = Math.sin(s.hold?.rotation.y || 0);
    for (let k = 0; k < P.length; k++) {
      const p = P[k], o = Q[k]; if (!s.cut && edge[k]) { p[0] = o[0] = rest[k][0]; p[1] = o[1] = rest[k][1]; p[2] = o[2] = rest[k][2]; continue; }
      const f = Water.sample(p[0], p[2]), kf = s.cut ? 0 : 46, dr = s.cut ? 0.972 : 0.955; let ax = -f[1] * 22 + (rest[k][0] - p[0]) * kf, ay = f[0] * 6 + (s.cut ? -0.9 : (rest[k][1] - p[1]) * kf), az = -f[2] * 22 + (rest[k][2] - p[2]) * kf; if (s.shake) { ax += Math.sin(k * 7 + E.time * 38) * s.shake; az += Math.cos(k * 5 + E.time * 33) * s.shake; }
      for (let a = 0, A = [ax, ay, az]; a < 3; a++) { const v = (p[a] - o[a]) * dr; o[a] = p[a]; p[a] += v + A[a] * q * q; } if (p[1] < 0.05) p[1] = 0.05;
    }
    for (let it = 0; it < 5; it++) {
      for (const [a, b, l] of links) { const p = P[a], r = P[b], x = r[0] - p[0], y = r[1] - p[1], z = r[2] - p[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, m = ((d - l * s.fade) / d) * 0.5; if (!s.cut && d < l) continue; p[0] += x * m; p[1] += y * m; p[2] += z * m; r[0] -= x * m; r[1] -= y * m; r[2] -= z * m; }
      if (s.hold) { const h = s.hold.position; for (const [i, side] of [[0, -0.34], [4, -0.1], [6, 0.1], [10, 0.34]]) { const p = P[id(i, 0)], fw = s.grip ?? 0.75; p[0] = h.x + fw * c + side * n; p[2] = h.z - fw * n + side * c; p[1] = h.y; } }
    }
  };
  E.tickers.push((t, dt) => { acc = Math.min(acc + dt, 0.05); while (acc >= STEP) { step(STEP); acc -= STEP; } let k = 0; for (const [a, b] of links) { pos.set(P[a], k); pos.set(P[b], k + 3); k += 6; } geo.attributes.position.needsUpdate = true; });
  s.release = who => { s.cut = true; s.hold = who; }; return s;
}
