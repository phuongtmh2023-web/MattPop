// Vật lý máy bay giấy, không dính tới đồ họa để kiểm tra bằng Node. Đơn vị mét, giây. Phải là +x, tiến về phía đích là -z.
export const H = 1 / 120, G = 9.8;
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* Cách gấp. glide: bay xa được bao nhiêu mét khi mất 1 m độ cao lúc lặng gió · v: vận tốc lượn đều
   cl: hệ số nâng lúc lượn đều · max: hệ số nâng lớn nhất trước khi cánh mất lực nâng */
const fold = (v, glide, c, max) => { const cd = c / (2 * glide); return { v, glide, cl: c, max, v1: v * Math.sqrt(c), cd0: cd, k: cd / (c * c), sink: v / glide }; };
export const WING = fold(5.4, 8, 0.6, 1.15);

// ---------- xóm nhỏ: nhà, cây, dây điện, mái tôn nóng, sân đích ----------
// [x, z, ngang, dài, cao tới mép mái, cao của mái, kiểu mái, màu tường]
export const HOUSES = [
  [-9.8, -11, 8, 8, 3.3, 1.9, 'tile', 0xf6d98a], [10, -11, 7.4, 9, 6.4, 0, 'flat', 0x8fd3c4],
  [-9.5, -31, 10, 12, 3.4, 1.1, 'tin', 0xe9e2d2], [10.4, -30, 8, 9, 3.3, 1.9, 'tile', 0xf4b9a6], [11, -48, 7.4, 8.4, 6.2, 0, 'flat', 0xf7e7b4],
  [-13.5, -78, 8, 9, 3.3, 1.9, 'tile', 0xa9d9e8], [8.8, -74, 10, 12, 3.4, 1.1, 'tin', 0xe9e2d2],
  [-12.5, -104, 8, 8, 3.3, 1.9, 'tile', 0xf6d98a], [13, -103, 8, 9, 3.3, 1.9, 'tile', 0xbfe0a4],
];
export const START = [0, 10.4, -0.6], GOAL = [0, -126], YARD = 10.5, POND = [-9.5, -55, 8, 6.5];
export const TREES = [[-6.4, -20.5, 1.9], [15.5, -21, 2.3], [6.4, -58, 1.9], [-17, -44, 2.6], [-6.2, -92, 1.9], [7, -93, 1.7], [-13, -122, 3.6], [13.5, -120, 2.4]]; // [x, z, cỡ]
export const POLES = [[5, -6], [5, -34], [5, -62], [-5, -62]], WIRE = 5.6, SAG = 0.7;
export const HEAT = [{ x: -8.6, z: -31, r: 4.8, w: 3 }, { x: 6.8, z: -74, r: 4.8, w: 3 }];

// ---------- gió: từng đợt nối nhau theo nhịp đọc được, chuyển đợt trong hơn một giây ----------
// mỗi vòng có một lịch gió và số mái tôn nóng riêng, đặt bằng course()
let BLOWS = [['xuoi', 0, -3.6, 9], ['lang', 0, 0, 1.6], ['trai', -2.3, 0, 5.5], ['lang', 0, 0, 1.6], ['nguoc', 0, 2.8, 6.5], ['lang', 0, 0, 1.6], ['phai', 2.3, 0, 5.5], ['lang', 0, 0, 1.6]], CYCLE = BLOWS.reduce((a, b) => a + b[3], 0); export const cyc = () => CYCLE;
export function course({ xuoi, ngang, nguoc, hot }) { const L = (s = 1.4) => ['lang', 0, 0, s]; BLOWS = [['xuoi', 0, -xuoi[0], xuoi[1]], L(), ['trai', -ngang[0], 0, ngang[1]], L(), ['nguoc', 0, nguoc[0], nguoc[1]], L(), ['phai', ngang[0], 0, ngang[1]], L()]; CYCLE = BLOWS.reduce((a, b) => a + b[3], 0); HEAT.forEach((h, i) => (h.w = hot[i])); }
export function wind(t) { // gió ở ngang mái nhà, [sang phải, về phía sau]
  let u = ((t % CYCLE) + CYCLE) % CYCLE, i = 0; while (u > BLOWS[i][3]) u -= BLOWS[i++][3]; const b = BLOWS[i], p = BLOWS[(i + BLOWS.length - 1) % BLOWS.length], k = sm(0, 1.2, u), f = 1 + 0.07 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1);
  return { x: (p[1] + (b[1] - p[1]) * k) * f, z: (p[2] + (b[2] - p[2]) * k) * f, name: k > 0.5 ? b[0] : p[0] };
}
// các đợt gió sắp tới: [{ name, t: còn bao lâu nữa thì tới, s: kéo dài mấy giây, v: tốc độ }], đợt đang thổi có t = 0
export function ahead(t, n) { let u = ((t % CYCLE) + CYCLE) % CYCLE, i = 0; while (u > BLOWS[i][3]) u -= BLOWS[i++][3]; const o = []; let q = -u; for (let k = 0; o.length < n; k++) { const b = BLOWS[(i + k) % BLOWS.length]; if (b[0] !== 'lang') o.push({ name: b[0], t: Math.max(0, q), s: b[3] + Math.min(0, q), v: Math.hypot(b[1], b[2]) }); q += b[3]; } return o; }
// gió sát đất yếu hơn gió trên cao
export const shear = y => 0.45 + 0.55 * sm(0, 8, y);
export const heatAt = (h, x, y, z, w) => { const u = Math.max(0, y - 4) * 0.28, d = Math.hypot(x - h.x - w.x * u, z - h.z - w.z * u); return h.w * Math.exp(-((d / h.r) ** 2)) * sm(2.5, 5.5, y) * (1 - sm(15, 21, y)); };
export function air(t, x, y, z) { const w = wind(t), k = shear(y); return { x: w.x * k, y: HEAT.reduce((s, h) => s + (h.w && heatAt(h, x, y, z, w)), 0), z: w.z * k }; }

// ---------- máy bay ----------
export const plane = () => ({ f: WING, x: START[0], y: START[1], z: START[2], vx: 0, vy: 0, vz: 0, roll: 0, c: WING.cl, V: 0, up: 0, on: true, t: 0, top: START[1], heat: 0 });
export function toss(p, speed, turn, lift = 0.1) { p.vx = Math.sin(turn) * speed * Math.cos(lift); p.vz = -Math.cos(turn) * speed * Math.cos(lift); p.vy = Math.sin(lift) * speed; }
/* u: nghiêng cánh -1..1 (phải dương) · v: ngóc mũi -1..1. Lực nâng vuông góc với luồng khí, lực cản ngược chiều; cả hai tỉ lệ bình phương vận tốc */
export function step(p, t, u, v) {
  const f = p.f, w = air(t, p.x, p.y, p.z), ax = p.vx - w.x, ay = p.vy - w.y, az = p.vz - w.z, V = Math.hypot(ax, ay, az) || 1e-3; p.V = V; p.up = w.y; p.heat += w.y > 0.4 ? H : 0;
  p.roll += (cl(u, -1, 1) * 0.7 - p.roll) * (1 - Math.exp(-7 * H)); const n = 1 / Math.cos(p.roll) ** 0.75;
  const want = (v > 0 ? f.cl + v * (f.max - f.cl) : f.cl * (1 + v * 0.92)) * n - (ay + f.sink) * 0.16; p.c += (cl(want, 0, f.max) - p.c) * (1 - Math.exp(-9 * H));
  const q = G * (V / f.v1) ** 2, L = q * p.c, D = q * (f.cd0 + f.k * p.c * p.c), h = Math.hypot(ax, az) || 1e-3, rx = -az / h, rz = ax / h; // hướng sang phải của máy bay
  const ux = -(ax / h) * (ay / V), uy = h / V, uz = -(az / h) * (ay / V), c = Math.cos(p.roll), s = Math.sin(p.roll);
  p.vx += (L * (ux * c + rx * s) - D * (ax / V)) * H; p.vy += (L * uy * c - D * (ay / V) - G) * H; p.vz += (L * (uz * c + rz * s) - D * (az / V)) * H;
  p.x += p.vx * H; p.y += p.vy * H; p.z += p.vz * H; p.t += H; p.top = Math.max(p.top, p.y);
}
// chỗ chạm đất nếu cứ lượn thẳng với gió lúc này: thời gian rơi = độ cao : tốc độ rơi, quãng đường = (vận tốc lượn + gió) × thời gian
export function reach(p, t, turn) { const f = p.f, w = wind(t), T = Math.max(0, p.y) / f.sink, k = shear(p.y * 0.6); return { x: p.x + (Math.sin(turn) * f.v + w.x * k) * T, z: p.z + (-Math.cos(turn) * f.v + w.z * k) * T, T }; }

// ---------- va chạm ----------
export const wireY = k => WIRE - SAG * (1 - (Math.cosh((k - 0.5) * 3) - 1) / (Math.cosh(1.5) - 1));
export const roofY = ([x, z, w, d, h, r, kind], px, pz) => { const u = Math.abs(px - x) / (w / 2 + 0.5), v = Math.abs(pz - z) / (d / 2 + 0.5); return u > 1 || v > 1 ? -1 : kind === 'flat' ? h + 0.9 * (u > 0.88 || v > 0.88) : h + r * (1 - u); };
export function crash(p) {
  for (const h of HOUSES) { const y = roofY(h, p.x, p.z); if (y > 0 && p.y < y + 0.12) return p.y > y - 0.7 ? 'mai' : 'tuong'; }
  for (const [x, z, s] of TREES) if (Math.hypot(p.x - x, (p.y - s * 0.82) * 1.05, p.z - z) < s * 0.5 || (Math.hypot(p.x - x, p.z - z) < 0.2 * s && p.y < s)) return 'cay';
  for (const [x, z, h] of PALMS) if (Math.hypot(p.x - x, (p.y - h) * 1.5, p.z - z) < 1.3 || (Math.hypot(p.x - x, p.z - z) < 0.2 && p.y < h)) return 'cay';
  for (let i = 1; i < POLES.length; i++) { const a = POLES[i - 1], b = POLES[i], dx = b[0] - a[0], dz = b[1] - a[1], k = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz); if (k < 0 || k > 1) continue; const d = Math.hypot(p.x - a[0] - dx * k, p.z - a[1] - dz * k), y = wireY(k); if (d < 0.14 && (Math.abs(p.y - y) < 0.12 || Math.abs(p.y - y + 0.45) < 0.12)) return 'day'; }
  for (const [x, z] of POLES) if (p.y < 6.1 && Math.hypot(p.x - x, p.z - z) < 0.22) return 'cot';
  if (p.z > 1.6 && p.y < 9 && Math.abs(p.x) < 5) return 'tuong';
  if (p.y < 0.06) { const [x, z, a, b] = POND; return ((p.x - x) / a) ** 2 + ((p.z - z) / b) ** 2 < 1 ? 'ao' : 'dat'; }
  return Math.abs(p.x) > 45 || p.z < -165 || p.z > 25 ? 'xa' : '';
}
export const miss = p => Math.hypot(p.x - GOAL[0], p.z - GOAL[1]);
export const stars = (d, how) => (how !== 'dat' ? 0 : d <= 2 ? 3 : d <= 5 ? 2 : d <= YARD ? 1 : 0);

// ---------- năm vòng: gió xuôi ngắn dần, gió ngược dài và mạnh dần, mái tôn nóng ít dần ----------
export const COURSES = [
  { xuoi: [4, 13], ngang: [1.5, 4], nguoc: [1.8, 4.5], hot: [3.4, 3.4] },
  { xuoi: [3.8, 10], ngang: [2.3, 5], nguoc: [3.2, 7.5], hot: [3, 3] },
  { xuoi: [4.4, 9], ngang: [2.4, 4.5], nguoc: [3.8, 10], hot: [3, 0] },
  { xuoi: [4.6, 8], ngang: [3.2, 4.5], nguoc: [4.2, 12], hot: [2.8, 0] },
  { xuoi: [5, 7], ngang: [3.4, 4.5], nguoc: [4.6, 14], hot: [2.6, 0] },
];

// ---------- máy bay tự lái, dùng để kiểm tra độ khó ----------
export function pilot(p, t, o) { // o: { via: [chỉ số mái tôn sẽ ghé], skill 0..1, n }
  const turn = Math.atan2(p.vx, -p.vz), go = o.via.find(i => p.z > HEAT[i].z - 1 && !(o.done ||= {})[i]), h = go === undefined ? null : HEAT[go]; if (h && p.y > 14) o.done[go] = 1;
  const g = h || { x: GOAL[0], z: GOAL[1] }, w = wind(t), T = Math.min(2.5, Math.hypot(g.x - p.x, g.z - p.z) / 6), a = Math.atan2(g.x - p.x - w.x * T * 0.6, -(g.z - p.z)); let e = Math.atan2(Math.sin(a - turn), Math.cos(a - turn));
  if (o.skill < 1) e += (1 - o.skill) * 0.5 * Math.sin(t * 1.3 + o.n) + (1 - o.skill) * 0.3 * Math.sin(t * 3.1 + o.n * 2);
  const r = reach(p, t, turn), over = miss({ x: p.x, z: p.z }) - Math.hypot(r.x - p.x, r.z - p.z); let v = 0; if (!h && over < -1) v = Math.max(-0.75, over * 0.09); return [cl(e * 1.8, -1, 1), v];
}
export function fly({ t0 = 0, speed, turn = 0, via = [], skill = 1, n = 0 }) { const p = plane(), o = { via, skill, n }; toss(p, speed ?? WING.v * 1.15, turn); let t = t0, how = ''; while (!(how = crash(p)) && p.t < 90) { const [u, v] = pilot(p, t, o); step(p, t, u, v); t += H; } return { how, d: miss(p), t: p.t, z: p.z, top: p.top, s: stars(miss(p), how) }; }
// cây dừa [x, z, cao] và cây ở rìa xóm, cũng va chạm thật
export const PALMS = [[-5.7, -40, 6.4], [6, -86, 6], [-15.5, -61, 6.8], [5.6, -41.5, 5.6], [-10.5, -118, 6.6], [16.5, -62, 6.2]];
for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; TREES.push([s * (20 + ((i * 7.7) % 9)), 4 - i * 5.9 - (i % 3), 3 + ((i * 3.1) % 1.8)]); }
