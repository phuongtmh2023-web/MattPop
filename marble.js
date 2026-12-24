// Vật lý bi ve: lăn, trượt, xoáy, va chạm, dội vỉa hè. Không dính tới đồ họa nên robot dùng nó để tính nước đi và dev/marble.mjs dùng để kiểm tra.
// Đơn vị: ô gạch vẽ phấn. v là vận tốc tâm bi, u là vận tốc do bi tự quay; hai cái bằng nhau thì bi lăn, khác nhau thì bi trượt.
export const ROLL = 3, SLIDE = 9, H = 1 / 240, EB = 0.93, EW = 0.8, MAXD = 9;
export const speed = d => Math.sqrt(2 * ROLL * d); // búng mạnh cỡ này thì lăn được đúng d ô
export const ball = (x, z, r = 0.3, o = {}) => ({ x, z, r, m: (r / 0.3) ** 3, vx: 0, vz: 0, ux: 0, uz: 0, on: true, ...o });
export function step(B, F, hit) { // F: { hx, hz } nửa chiều dài, nửa chiều rộng sân
  let moving = false;
  for (const b of B) {
    if (!b.on) continue; const v = Math.hypot(b.vx, b.vz), sx = b.vx - b.ux, sz = b.vz - b.uz, s = Math.hypot(sx, sz); if (v < 0.04 && s < 0.08) { b.vx = b.vz = b.ux = b.uz = 0; continue; } moving = true;
    if (s > 0.06) { const k = Math.min(SLIDE * H, s / 3.5) / s; b.vx -= sx * k; b.vz -= sz * k; b.ux += sx * k * 2.5; b.uz += sz * k * 2.5; }
    else { const k = Math.max(0, 1 - (ROLL * H) / (v || 1)); b.vx *= k; b.vz *= k; b.ux = b.vx; b.uz = b.vz; }
    b.x += b.vx * H; b.z += b.vz * H; const X = F.hx - b.r, Z = F.hz - b.r;
    if (Math.abs(b.x) > X && b.x * b.vx > 0) { b.x = Math.sign(b.x) * X; hit?.('wall', Math.abs(b.vx), b); b.vx *= -EW; b.vz *= EW; b.ux *= -EW; b.uz *= EW; }
    if (Math.abs(b.z) > Z && b.z * b.vz > 0) { b.z = Math.sign(b.z) * Z; hit?.('wall', Math.abs(b.vz), b); b.vz *= -EW; b.vx *= EW; b.uz *= -EW; b.ux *= EW; }
  }
  for (let i = 0; i < B.length; i++) { const a = B[i]; if (!a.on) continue; for (let j = i + 1; j < B.length; j++) { const b = B[j]; if (!b.on) continue; const dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r, q = dx * dx + dz * dz; if (q >= R * R || q < 1e-9) continue; const d = Math.sqrt(q), nx = dx / d, nz = dz / d, M = a.m + b.m, e = R - d; a.x -= (nx * e * b.m) / M; a.z -= (nz * e * b.m) / M; b.x += (nx * e * a.m) / M; b.z += (nz * e * a.m) / M; const w = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (w <= 0) continue; const p = ((1 + EB) * w * a.m * b.m) / M; a.vx -= (p / a.m) * nx; a.vz -= (p / a.m) * nz; b.vx += (p / b.m) * nx; b.vz += (p / b.m) * nz; hit?.('ball', w, a, b); moving = true; } }
  return moving;
}
// Bi trong vòng văng ra khỏi vạch phấn thì bị ăn
export const outs = (B, R) => B.filter(b => b.on && b.goal && b.x * b.x + b.z * b.z > R * R);
export function shoot(B, c, dir, d) { const v = speed(d); c.vx = c.ux = Math.cos(dir) * v; c.vz = c.uz = Math.sin(dir) * v; }
export function play(B0, ci, dir, d, F, R) { const B = B0.map(b => ({ ...b })); shoot(B, B[ci], dir, d); let n = 0; for (let i = 0; i < 2400; i++) { const m = step(B, F); for (const b of outs(B, R)) { b.on = false; n++; } if (!m) break; } return { n, B }; }
// Đường ngắm: tia từ viên bi cái tới chỗ chạm đầu tiên
export function cast(B, c, x, z, dx, dz, F, max) {
  let t = max, hit = null; for (const b of B) { if (!b.on || b === c) continue; const ex = b.x - x, ez = b.z - z, p = ex * dx + ez * dz; if (p <= 0) continue; const R = b.r + c.r, q = R * R - (ex * ex + ez * ez - p * p); if (q <= 0) continue; const s = p - Math.sqrt(q); if (s >= 0 && s < t) { t = s; hit = b; } }
  let wall = 0; const X = F.hx - c.r, Z = F.hz - c.r; if (dx) { const s = (Math.sign(dx) * X - x) / dx; if (s >= 0 && s < t) { t = s; hit = null; wall = 1; } } if (dz) { const s = (Math.sign(dz) * Z - z) / dz; if (s >= 0 && s < t) { t = s; hit = null; wall = 2; } } return { t, hit, wall, x: x + dx * t, z: z + dz * t };
}
// Robot thử nhiều hướng rồi chọn, tay hơi run. skill 0..1. Chia nhỏ từng bước để không làm khựng hình
export function* think(B, ci, F, R, skill) {
  const c = B[ci], T = B.filter(b => b.on && b.goal), far = b => Math.hypot(b.x - c.x, b.z - c.z); T.sort((a, b) => far(a) - far(b));
  if (T.length && Math.random() > skill) { const g = T[Math.floor(Math.random() * Math.min(3, T.length))]; return { dir: Math.atan2(g.z - c.z, g.x - c.x) + (Math.random() - 0.5) * 0.34, d: 5 + Math.random() * 2.5 }; } // bắn theo cảm tính
  let best = { s: -1, dir: 0, d: 6 };
  for (const g of T) for (const off of [-0.45, 0, 0.45]) for (const d of [5, 7, 9]) { const D = Math.hypot(g.x - c.x, g.z - c.z), dir = Math.atan2(g.z - c.z, g.x - c.x) + Math.asin(Math.min(1, ((c.r + g.r) * off) / D)); const p = play(B, ci, dir, d, F, R), s = p.n * 10 - d * 0.1 + Math.random() * (1 + 28 * (1 - skill)); if (s > best.s) best = { s, dir, d, n: p.n }; yield; }
  const e = (1 - skill) * 0.13; return { ...best, dir: best.dir + (Math.random() + Math.random() - 1) * e, d: Math.min(MAXD, best.d * (1 + (Math.random() - 0.5) * 0.25)) };
}
export function rack(n = 7, r = 0.3) { const o = [ball(0, 0, r, { goal: true })]; for (let i = 0; o.length < n; i++) { const a = (i * Math.PI) / 3 + 0.26, k = i < 6 ? 1.0 : 1.9; o.push(ball(Math.cos(a) * k, Math.sin(a) * k, r, { goal: true })); } return o; }
