// Mặt nước: phương trình sóng trên lưới, bước cố định 60 lần/giây. Shader và vật nổi đọc cùng một trường nên sóng nhìn thấy đúng là sóng đẩy vật.
import * as T from './three.module.min.js';
const NX = 176, NZ = 104, W = 26.4, H = 15.6, DX = W / NX, DT = 1 / 60, C = 4.6, K = (C * DT / DX) ** 2;
let h = new Float32Array(NX * NZ), v = new Float32Array(NX * NZ), acc = 0, energy = 0, dirty = true;
const damp = new Float32Array(NX * NZ), out = new Uint16Array(NX * NZ * 4), half = T.DataUtils.toHalfFloat;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const e = Math.min(i, j, NX - 1 - i, NZ - 1 - j); damp[j * NX + i] = e < 12 ? 0.86 + 0.136 * (e / 12) : 0.996; }
export const field = new T.DataTexture(out, NX, NZ, T.RGBAFormat, T.HalfFloatType);
field.magFilter = field.minFilter = T.LinearFilter; field.needsUpdate = true;
export const SIZE = [W, H];

export function splash(x, z, amp = 0.5, r = 0.42) { // ấn mặt nước xuống ở giữa, dồn nước ra vành: tạo một vòng sóng gọn
  const ci = (x + W / 2) / DX, cj = (z + H / 2) / DX, R = Math.ceil((r * 3) / DX);
  for (let j = Math.max(1, Math.floor(cj - R)); j <= Math.min(NZ - 2, cj + R); j++) for (let i = Math.max(1, Math.floor(ci - R)); i <= Math.min(NX - 2, ci + R); i++) {
    const q = (((i - ci) ** 2 + (j - cj) ** 2) * DX * DX) / (r * r); h[j * NX + i] -= amp * (1 - q) * Math.exp(-q);
  }
  energy = 1;
}
function step() {
  for (let j = 1; j < NZ - 1; j++) for (let i = 1, k = j * NX + 1; i < NX - 1; i++, k++) v[k] = (v[k] + K * (0.8 * (h[k - 1] + h[k + 1] + h[k - NX] + h[k + NX]) + 0.05 * (h[k - 1 - NX] + h[k + 1 - NX] + h[k - 1 + NX] + h[k + 1 + NX]) * 1 - 3.4 * h[k])) * damp[k];
  let m = 0; for (let k = 0; k < h.length; k++) { h[k] += v[k]; const a = h[k] < 0 ? -h[k] : h[k]; if (a > m) m = a; } energy = m;
}
export function update(dt) {
  if (energy < 0.0008) { if (dirty) { h.fill(0); v.fill(0); upload(); dirty = false; } acc = 0; return; }
  acc = Math.min(acc + dt, 0.1); let n = 0; while (acc >= DT) { step(); acc -= DT; n++; } if (n) { upload(); dirty = true; }
}
function upload() {
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, o = k * 4, l = h[k - 1], r = h[k + 1], u = h[k - NX], d = h[k + NX]; out[o] = half(h[k]); out[o + 1] = half((r - l) / (2 * DX)); out[o + 2] = half((d - u) / (2 * DX)); out[o + 3] = half(l + r + u + d - 4 * h[k]); }
  field.needsUpdate = true;
}
const S = [0, 0, 0];
export function sample(x, z) { // [độ cao, độ dốc x, độ dốc z], nội suy song tuyến
  const a = Math.min(NX - 3, Math.max(1, (x + W / 2) / DX)), b = Math.min(NZ - 3, Math.max(1, (z + H / 2) / DX)), i = a | 0, j = b | 0, u = a - i, w = b - j, k = j * NX + i;
  const p = h[k], q = h[k + 1], r = h[k + NX], s = h[k + NX + 1]; S[0] = (p * (1 - u) + q * u) * (1 - w) + (r * (1 - u) + s * u) * w; S[1] = ((q - p) * (1 - w) + (s - r) * w) / DX; S[2] = ((r - p) * (1 - u) + (s - q) * u) / DX; return S;
}
export function calm() { h.fill(0); v.fill(0); upload(); energy = 0; }

// Vật nổi buộc dây neo: đọc mặt nước ở bốn phía để bị đẩy, chòng chành và xoay theo sóng
export function floater(o, { push = 26, spring = 14, drag = 2.2, size = 0.6, tilt = 1.1, yaw = 5 } = {}) {
  const a = o.position.clone(), r0 = o.rotation.y, s = { x: 0, z: 0, vx: 0, vz: 0, rx: 0, rz: 0, wx: 0, wz: 0, ry: 0, wy: 0, y: 0, vy: 0 }, seed = a.x * 1.7 + a.z; let acc = 0; o.rotation.order = 'YXZ';
  const at = (x, z) => sample(a.x + s.x + x, a.z + s.z + z)[0];
  return (t, dt) => {
    acc = Math.min(acc + dt, 0.1); while (acc >= 1 / 120) {
      const q = 1 / 120; acc -= q; const c = Math.cos(r0 + s.ry), n = Math.sin(r0 + s.ry), f = at(size * c, -size * n), b = at(-size * c, size * n), l = at(size * n * 0.6, size * c * 0.6), r = at(-size * n * 0.6, -size * c * 0.6), gx = sample(a.x + s.x, a.z + s.z), g1 = gx[1], g2 = gx[2], h = gx[0];
      const side = sample(a.x + s.x + size * c, a.z + s.z - size * n), sl = side[1] * n + side[2] * c, bk = sample(a.x + s.x - size * c, a.z + s.z + size * n), sb = bk[1] * n + bk[2] * c;
      s.vx += (-g1 * push - s.x * spring - s.vx * drag) * q; s.vz += (-g2 * push - s.z * spring - s.vz * drag) * q; s.x += s.vx * q; s.z += s.vz * q; s.vy += ((h - s.y) * 60 - s.vy * 5) * q; s.y += s.vy * q;
      s.wz += (((f - b) / (2 * size)) * tilt * 70 - s.rz * 70 - s.wz * 5) * q; s.rz += s.wz * q; s.wx += (((r - l) / (1.2 * size)) * tilt * 70 - s.rx * 70 - s.wx * 5) * q; s.rx += s.wx * q; s.wy += ((sl - sb) * yaw - s.ry * 3 - s.wy * 1.6) * q; s.ry += s.wy * q;
    }
    o.position.set(a.x + s.x + Math.sin(t * 0.43 + seed) * 0.05, a.y + s.y * 0.8, a.z + s.z + Math.cos(t * 0.37 + seed) * 0.05); o.rotation.set(s.rx + Math.sin(t * 0.8 + seed) * 0.02, r0 + s.ry, s.rz + Math.cos(t * 0.9 + seed) * 0.02);
  };
}

// Vân nắng lặp liền mép: mạng ô Voronoi, sáng ở chỗ hai ô giáp nhau
export function causticTexture(N = 384, cells = 9) {
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); const P = Array.from({ length: cells * cells }, () => [rnd(), rnd()]), D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wob = 0.32, tx = (x / N) * 6.2832, ty = (y / N) * 6.2832; const px = (x / N) * cells + wob * Math.sin(ty * 5 + Math.sin(tx * 3)) , py = (y / N) * cells + wob * Math.sin(tx * 4 + Math.sin(ty * 5)); const ix = Math.floor(px), iy = Math.floor(py); let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[((iy + j + cells) % cells) * cells + ((ix + i + cells) % cells)], d = Math.hypot(ix + i + p[0] - px, iy + j + p[1] - py); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = b - a, c = Math.min(1, Math.exp(-e * 13) * 0.75 + Math.exp(-e * 4) * 0.3), o = (y * N + x) * 4; D[o] = D[o + 1] = D[o + 2] = c * 255; D[o + 3] = 255;
  }
  const t = new T.DataTexture(D, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
