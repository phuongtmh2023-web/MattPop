// Map mặt đất: xây cầu dây văng. Trọng lượng, lực căng dây, lực nâng của gió đều tính thật; dây quá tải thì đứt, cầu sập.
import { T, E, Water, wait, label, burst, sfx, tween, ease } from './engine.js';
import * as M from './models.js';
import { pick, N, why, add, side, terrain, robot, seg, tube, V, S, pts, gust, sprayer, winds, RIV } from './stage.js';

const PX = 2, MET = 6; // một nhịp dài 2 đơn vị = 12 m
function truck(tons) {
  const g = new T.Group(), c = M.toy(E.skin), w = M.matte(0x1b2327), wh = [];
  M.box(g, M.toy(0x3a4c55), -0.1, 0.36, 0, 2.5, 0.12, 0.7, 0.04); M.box(g, c, 0.93, 0.74, 0, 0.62, 0.8, 0.98, 0.14); M.box(g, M.glass, 1.09, 0.88, 0, 0.36, 0.34, 0.88, 0.08); M.box(g, M.toy(0xfff6c8), 1.24, 0.5, 0.3, 0.06, 0.12, 0.18, 0.02); M.box(g, M.toy(0xfff6c8), 1.24, 0.5, -0.3, 0.06, 0.12, 0.18, 0.02);
  M.box(g, M.toy(0xe9eef0), -0.4, 0.47, 0, 1.85, 0.08, 1, 0.03);
  const n = Math.max(1, Math.round(tons / 5)); for (let i = 0; i < n; i++) M.box(g, M.toy(M.PAL[i % 5]), -1.02 + (i % 3) * 0.61, 0.7 + Math.floor(i / 3) * 0.42, 0, 0.56, 0.4, 0.9, 0.05);
  for (const x of [0.86, -0.55, -0.98]) for (const z of [-0.42, 0.42]) { const p = new T.Group(); p.position.set(x, 0.22, z); g.add(p); M.cyl(p, w, 0, 0, 0, 0.22, 0.18, Math.PI / 2); M.cyl(p, M.metal, 0, 0, 0, 0.11, 0.2, Math.PI / 2); M.box(p, M.matte(0x59666c), 0, 0, 0, 0.26, 0.05, 0.21, 0.02); wh.push(p); }
  g.userData.roll = d => wh.forEach(p => (p.rotation.z -= d / 0.22)); g.scale.setScalar(0.92); return g;
}
// tên, nặng kN mỗi nhịp, giá tỷ
const DECKS = [['Nhẹ', 90, 0], ['Vừa', 130, 2], ['Nặng', 180, 4]];
const KIND = ['Thép thường', 'Cường độ cao', 'Sợi carbon'], CAP = [60, 100, 160];
const LEN = (k, h) => Math.hypot(12 * (k + 1), h);
/* Mười hai vòng, mỗi vòng thêm một ý mới.
   ask: các cặp dây phải mua · H: tháp cho sẵn · len: cho sẵn chiều dài dây · kinds: được chọn loại cáp · imp: xe xóc làm tải tăng · weak: cáp cũ còn lại bao nhiêu phần sức chịu · wind: tốc độ gió, given: cho sẵn lực nâng */
const LV = [
  { t: 'Sợi cáp đầu tiên', ask: [2], H: 1, len: 1, cargo: [10, 14, 18], msg: 'Cặp dây ngoài cùng còn trống. Mua đủ số tao cáp để xe hàng qua sông.' },
  { t: 'Ba cặp dây', ask: [0, 1, 2], H: 1, len: 1, cargo: [10, 14, 18, 22], msg: 'Cả ba cặp dây đều do bạn mua. Dây càng xiên càng căng, nên mỗi cặp cần số tao khác nhau.' },
  { t: 'Đoàn thùng hàng', ask: [0, 1, 2], H: 1, len: 1, boxes: 1, msg: 'Xe chở nhiều thùng. Tính xem cả xe nặng bao nhiêu rồi mới mua cáp.' },
  { t: 'Trùm: Xe siêu trọng', boss: 1, ask: [0, 1, 2], H: 1, cargo: [34, 38, 42], msg: 'Xe chở máy phát điện, nặng gấp đôi bình thường. Không ai đo sẵn chiều dài dây cho bạn nữa.' },
  { t: 'Dựng tháp', ask: [0, 1, 2], cargo: [18, 22, 26], len: 1, msg: 'Lần này bạn mua cả tháp. Tháp thấp thì dây rất căng, tháp cao thì tốn tiền.' },
  { t: 'Chợ cáp', ask: [0, 1, 2], H: 1, len: 1, kinds: 1, cargo: [18, 22, 26], msg: 'Cửa hàng có ba loại cáp. Loại rẻ mỗi mét chưa chắc đã rẻ nhất cho mỗi kN.' },
  { t: 'Gió luồn dưới cầu', ask: [0, 1, 2], H: 1, len: 1, wind: [32, 36, 40], given: 1, cargo: [14, 18, 22], msg: 'Gió nhấc mặt cầu lên. Mặt cầu phải nặng hơn lực nâng, nhưng nặng quá thì dây phải to hơn.' },
  { t: 'Trùm: Bão cấp 12', boss: 1, ask: [0, 1, 2], wind: [36, 40, 44], cargo: [18, 22, 26], msg: 'Bão tới. Tự tính lực nâng từ tốc độ gió, rồi chọn mặt cầu, tháp và cáp.' },
  { t: 'Đường xóc', ask: [0, 1, 2], imp: 1.25, cargo: [15, 19, 23], msg: 'Mặt đường xấu, xe nảy lên nảy xuống làm sức nặng tăng thêm 25%.' },
  { t: 'Cáp cũ', ask: [0, 1, 2], weak: 0.8, cargo: [18, 22, 26], msg: 'Kho chỉ còn cáp cũ, chịu được 80% so với cáp mới. Mua bù bao nhiêu thì đủ?' },
  { t: 'Chợ cáp ngày bão', ask: [0, 1, 2], kinds: 1, wind: [36, 40, 44], cargo: [18, 22, 26], msg: 'Vừa phải chọn loại cáp, vừa phải chống gió. Tính giá cho mỗi kN trước khi mua.' },
  { t: 'Trùm: Cây cầu cuối cùng', boss: 1, ask: [0, 1, 2], kinds: 1, wind: [40, 44], imp: 1.25, cargo: [23, 27, 31], msg: 'Bão lớn, đường xóc, xe nặng. Cây cầu này nối sang vùng biển.' },
];
const TIP = 'Lúc xe đứng đúng chỗ mắc dây, dây đó gánh cả xe lẫn một nhịp mặt cầu. Dây kéo xiên nên căng hơn tải: lực căng = tải × chiều dài dây : chiều cao tháp. Chiều dài dây tính bằng định lí Pythagoras.';

export const bridge = {
  id: 'land', name: 'Thợ xây cầu', kind: 'Trọng lượng, lực căng, lực gió', levels: LV, tip: TIP,
  real: 'Kỹ sư cầu thật còn nhân thêm hệ số an toàn, tính cả hàng xe nối đuôi và độ mỏi của dây. Màn này coi cả chiếc xe dồn về một điểm và tháp không bị cong.',
  async run(r, ui) {
    const L = LV[r]; side(1.14, [0, 1.3, 0], [0xbfe3e6, 6, 62]).forEach(o => (o.visible = false)); E.area = [18.4, 12.6]; terrain('gorge'); gust.value = 0;
    // ---- đề bài ----
    const empty = pick([12, 14, 16]), box = [pick([4, 5, 6]), pick([2.5, 3, 3.5])], cargo = L.boxes ? box[0] * box[1] : pick(L.cargo), P0 = (empty + cargo) * 10, P = P0 * (L.imp || 1), wind = L.wind ? pick(L.wind) : 0, q = (wind * wind) / 1600, lift = q * 120, H0 = pick([16, 18]), weak = L.weak || 1;
    const rate = [1, 1.18, 1.36].sort(() => Math.random() - 0.5), cap = CAP.map(c => c * weak), price = CAP.map((c, i) => (L.kinds ? Math.round(c * 0.15 * rate[i]) : c * 0.15) / 1000);
    const pull = (load, k, h) => (load * LEN(k, h)) / h, cost = (h, n, dk, kd) => 0.2 * h + 2 * price[kd] * n.reduce((s, v, k) => s + v * LEN(k, h), 0) + DECKS[dk][2];
    let best = null; for (const kd of L.kinds ? [0, 1, 2] : [1]) for (const h of L.H ? [H0] : Array.from({ length: 13 }, (_, i) => 12 + i * 3)) for (const dk of wind ? [0, 1, 2] : [1]) { if (DECKS[dk][1] <= lift) continue; const n = [0, 1, 2].map(k => Math.ceil(pull(P + DECKS[dk][1], k, h) / cap[kd] - 1e-9)); if (Math.max(...n) > 30) continue; const c = cost(h, n, dk, kd); if (!best || c < best.c) best = { c, h, n, dk, kd }; }
    const budget = Math.ceil(best.c * 1.3), st = { h: L.H ? H0 : 30, n: [0, 1, 2].map(k => (L.ask.includes(k) ? 2 : best.n[k] + 2)), dk: wind ? 0 : 1, kd: L.kinds ? 0 : 1 }; const bestC = L.ask.length < 3 ? cost(best.h, best.n.map((v, k) => (L.ask.includes(k) ? v : st.n[k])), best.dk, best.kd) : best.c, bud = Math.max(budget, Math.ceil(bestC * 1.3)); E.sol = best; E.st = st;
    // ---- dựng cầu ----
    const W = 1.15, roads = [-1, 1].map(s => { const o = add(M.road(26, 2.1)); o.position.set(s * 21, 0.05, 0); return o; }); void roads;
    for (const s of [-1, 1]) { const a = new T.Group(); M.box(a, M.matte(0xb9b6aa), 0, -1.35, 0, 1.1, 2.5, 2.9, 0.08); add(a); a.position.set(s * 8.35, 0, 0); }
    const tower = add(new T.Group()), legs = [-1, 1].map(s => M.box(tower, M.toy(0xf6f3ea), 0, 0, s * (W + 0.28), 0.42, 1, 0.34, 0.07)), beams = [0, 1, 2].map(() => M.box(tower, M.toy(0xf2553d), 0, 0, 0, 0.34, 0.26, 2 * W + 0.5, 0.06)), caps = [-1, 1].map(s => M.ball(tower, M.toy(0xffc02e), 0, 0, s * (W + 0.28), 0.26)); M.box(tower, M.matte(0xb9b6aa), 0, -2.6, 0, 1.5, 1.6, 3.5, 0.12);
    let top = st.h / MET; const setTop = () => { const t = Math.max(0.2, top); legs.forEach(l => { l.scale.y = t + 2.6; l.position.y = (t - 2.6) / 2; }); beams[0].position.y = -0.36; beams[1].position.y = t * 0.62; beams[2].position.y = t * 0.93; caps.forEach(c => (c.position.y = t + 0.14)); };
    const panels = Array.from({ length: 8 }, () => { const g = new T.Group(); M.box(g, M.toy(0xdfe5e4), 0, -0.1, 0, 2.02, 0.2, 2.36, 0.05); M.box(g, M.matte(0x4d555b), 0, 0.01, 0, 2.03, 0.04, 1.86, 0.015); for (const z of [-1, 1]) { M.box(g, M.toy(0xffc02e), 0, 0.12, z * 1.06, 2.02, 0.16, 0.1, 0.03); M.box(g, M.matte(0xf4f4ea), 0, 0.036, z * 0.8, 2.02, 0.012, 0.06, 0.004); } M.box(g, M.matte(0xf4f4ea), 0, 0.036, 0, 0.9, 0.012, 0.09, 0.004); return add(M.bake(g, 'panel')); });
    // ---- vật lý ----
    const G = 8, mk = (x, fix) => ({ x, y: 0, vx: 0, vy: 0, fix, load: 0 }), J = Array.from({ length: 9 }, (_, i) => mk(-8 + i * PX, i % 4 === 0)), pan = Array.from({ length: 8 }, (_, i) => ({ a: J[i], b: J[i + 1], free: 0 }));
    const cab = [1, 2, 3, 5, 6, 7].map(i => ({ i, k: Math.abs(i - 4) - 1, p: J[i], T: 0, cut: false, pluck: 0, ph: i })), SEG = 12, rope = add(new T.InstancedMesh(tube, new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.6 }), 12 * SEG)); rope.castShadow = true; rope.frustumCulled = false; const col = new T.Color(), tmp = pts(SEG + 1);
    const dead = () => DECKS[st.dk][1], capOf = c => st.n[c.k] * cap[st.kd]; let up = 0, testing = false;
    const tr = { o: add(truck(cargo)), x: -11.2, v: 0, on: true, vy: 0, w: 0, y: 0.08, go: false, stop: 12.5, s: 0, sv: 0, splash: false };
    const yAt = x => { if (Math.abs(x) >= 8) return 0; const p = pan[Math.min(7, Math.floor((x + 8) / PX))], u = (x - p.a.x) / (p.b.x - p.a.x || 1); return p.a.y + (p.b.y - p.a.y) * u; };
    const snap = c => {
      if (c.cut) return; c.cut = true; sfx('snap'); E.shake = 0.35; const a = [-1, 1].map(s => { const t = new T.Vector3(0, top, s * (W + 0.28)), b = new T.Vector3(c.p.x, c.p.y, s * W); return Array.from({ length: SEG + 1 }, (_, i) => { const p = t.clone().lerp(b, i / SEG); return { p, o: p.clone().add(new T.Vector3((c.p.x > 0 ? 1 : -1) * 0.05 * (i / SEG), -0.045 * (i / SEG), 0)) }; }); }); c.rope = a; c.L = t0(c) / SEG; burst(c.p.x, c.p.y + 0.4, W, 10);
      const d = mk(c.p.x, false); Object.assign(d, { y: c.p.y, vy: c.p.vy }); pan[c.i].a = d; J.push(d); pan[c.i - 1].free = pan[c.i].free = 1;
      if (tr.on && Math.abs(tr.x - c.p.x) < 1.4) { tr.on = false; tr.w = -(0.5 + Math.random() * 0.4); tr.vy = c.p.vy; }
    };
    const t0 = c => Math.hypot(c.p.x, top);
    const step = q => {
      const w = dead(); for (const p of J) p.load = 0;
      if (tr.on && Math.abs(tr.x) < 8) { const p = pan[Math.floor((tr.x + 8) / PX)], u = Math.min(1, Math.max(0, (tr.x - p.a.x) / PX)); p.a.load += P * (1 - u); p.b.load += P * u; }
      for (const p of J) { p.ox = p.x; p.oy = p.y; if (p.fix) continue; const m = w / G; let fy = p.load + w, fx = 0; fy = up - fy + (up ? Math.sin(E.time * 5.3 + p.x) * up * 0.1 : 0);
        const c = cab.find(c => c.p === p && !c.cut); if (c) { const h = top - p.y, L = Math.hypot(p.x, h), L0 = Math.hypot(PX * (c.k + 1), top), T0 = (w * L0) / top; const kv = 1500 * (L0 / top) ** 2; c.T = Math.max(0, T0 + kv * (L - L0)); fy += (c.T * h) / L; fx -= (c.T * p.x) / L; if (!c.over || !testing) c.over = false; }
        else if (p.y < RIV) { fy += w * 0.9 + p.vy * -40; }
        p.vy += (fy / m) * q; p.vx += (fx / m) * q; const d = c ? 1 - 8 * q : 1 - 0.4 * q; p.vy *= d; p.vx *= d; p.x += p.vx * q; p.y += p.vy * q; }
      for (let it = 0; it < 6; it++) for (const s of pan) { const x = s.b.x - s.a.x, y = s.b.y - s.a.y, d = Math.hypot(x, y) || 1e-6, t = s.free ? PX : Math.min(PX * 1.05, Math.max(PX, d)); if (d === t) continue; const wa = s.a.fix ? 0 : 1, wb = s.b.fix ? 0 : 1, e = (d - t) / d / (wa + wb || 1); s.a.x += x * e * wa; s.a.y += y * e * wa; s.b.x -= x * e * wb; s.b.y -= y * e * wb; }
      for (const p of J) if (!p.fix) { p.vx = (p.x - p.ox) / q; p.vy = (p.y - p.oy) / q; if (p.y < -3.6) { p.y = -3.6; p.vy = 0; p.vx *= 0.9; } if (!p.wet && p.y < RIV) { p.wet = true; Water.splash(p.x, 0, 1.4, 0.8); sfx('water'); spray(p.x, 0); } }
      if (tr.go) { const w = tr.x > 10.4 ? 0 : 1.9; tr.v += (w - tr.v) * 1.6 * q; }
      const px = tr.x; tr.x += tr.v * q; if (tr.on) tr.o.userData.roll(tr.x - px);
      if (tr.on) { const y = yAt(tr.x) + 0.05; tr.vy = (y - tr.y) / q; tr.y = y; } else { tr.vy -= G * q; tr.y += tr.vy * q; tr.rz = (tr.rz || 0) + tr.w * q; if (tr.y < RIV - 0.2) { if (!tr.splash) { tr.splash = true; Water.splash(tr.x, 0, 2.4, 1.1); spray(tr.x, 0, 40); sfx('water'); E.shake = 0.5; } tr.vy += (G + (RIV - 0.55 - tr.y) * 9 - tr.vy * 2.5) * q; tr.v *= 1 - 2 * q; tr.w += (-0.35 - tr.rz) * 6 * q - tr.w * 3 * q; } }
      for (const c of cab) if (c.rope) for (const R of c.rope) { for (let i = 1; i <= SEG; i++) { const a = R[i]; for (const k of ['x', 'y', 'z']) { const v = (a.p[k] - a.o[k]) * 0.996; a.o[k] = a.p[k]; a.p[k] += v; } a.p.y -= G * q * q; } for (let it = 0; it < 5; it++) for (let i = 1; i <= SEG; i++) { const a = R[i - 1].p, b = R[i].p; V.subVectors(b, a); const d = V.length() || 1e-6, e = (d - c.L) / d; if (i === 1) b.addScaledVector(V, -e); else { a.addScaledVector(V, e / 2); b.addScaledVector(V, -e / 2); } } }
      if (testing) for (const c of cab) { if (c.cut) continue; const need = pull(P + w, c.k, st.h), lim = capOf(c); if (need > lim + 0.01 && (c.T >= lim * 0.98 || (tr.on && Math.abs(tr.x - c.p.x) < 0.08 && c.T > lim * 0.9))) snap(c); }
    };
    const spray = sprayer(); winds(-1.8, 5.2);
    let acc = 0; const top0 = new T.Vector3(), low = new T.Vector3();
    E.tickers.push((t, dt) => {
      top += (st.h / MET - top) * (1 - Math.exp(-9 * dt)); setTop(); acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 240) { step(1 / 240); acc -= 1 / 240; }
      pan.forEach((s, i) => { const o = panels[i]; o.position.set((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, 0); o.rotation.z = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x); o.rotation.x = up ? Math.sin(t * 3.1 + i * 0.8) * 0.05 * (up / 120) : s.free ? o.rotation.x + dt * 0.12 : 0; });
      cab.forEach((c, ci) => { const th = 0.02 + 0.0165 * Math.sqrt(st.n[c.k]), load = c.T / capOf(c); if (c.cut) col.set(0xe8452f); else col.setHSL(Math.max(0, 0.36 * (1 - Math.max(0, testing ? load : 0.0))), 0.75, testing ? 0.5 : 0.93); c.pluck *= Math.exp(-2.5 * dt); if (testing && !c.cut) c.pluck = Math.max(c.pluck, Math.min(0.06, Math.abs(c.p.vy) * 0.05 + (up ? 0.05 : 0)));
        for (const s of [0, 1]) { const sg = s ? 1 : -1; for (let i = 0; i <= SEG; i++) { const u = i / SEG; if (c.rope) tmp[i].copy(c.rope[s][i].p); else { tmp[i].copy(top0.set(0, top, sg * (W + 0.28))).lerp(low.set(c.p.x, c.p.y + 0.08, sg * (W + 0.02)), u); const b = Math.sin(u * Math.PI); tmp[i].y -= b * (c.T < 1 ? 0.5 : 0.04); tmp[i].z += b * c.pluck * Math.sin(t * 34 + ci); } } for (let i = 0; i < SEG; i++) { const id = (ci * 2 + s) * SEG + i; seg(rope, id, tmp[i], tmp[i + 1], th); rope.setColorAt(id, col); } } });
      rope.instanceMatrix.needsUpdate = rope.instanceColor.needsUpdate = true;
      tr.sv += (-tr.s * 90 - tr.sv * 7 + (Math.random() - 0.5) * tr.v * (L.imp ? 9 : 1.2)) * dt; tr.s += tr.sv * dt; const a = tr.on ? Math.atan2(yAt(tr.x + 0.6) - yAt(tr.x - 0.6), 1.2) : tr.rz; tr.o.position.set(tr.x, tr.y + tr.s * 0.4, 0); tr.o.rotation.z = a + tr.s * 0.12;
    });
    if (wind) gust.value = 0.25;
    const bot = robot(-9.3, 0.05, 2.8, 2.3);
    // ---- nhãn ----
    const tl = label('', 0, 0, 0, 'goal'), dist = [1, 2, 3].map(i => label(`${12 * i} m`, i * PX, -0.62, W + 0.1, 'soft')), len = !L.len ? [] : [0, 1, 2].map(k => label('', 0, 0, 0, 'soft')), num = cab.map(c => label('', c.p.x, 0, 0, '')); E.lab = num;
    E.tickers.push(() => { tl.p.set(0, top + 0.75, 0); tl.set(`tháp cao ${st.h} m`); len.forEach((l, k) => { const u = [0.35, 0.55, 0.72][k]; l.el.hidden = testing; l.set(`${N(LEN(k, st.h))} m`); l.p.set(PX * (k + 1) * u, top * (1 - u) + 0.05, W); }); cab.forEach((c, i) => { const l = num[i]; l.p.set(c.p.x, c.p.y + 0.42, W + 0.25); if (testing) { l.set(c.cut ? 'đứt!' : `${Math.round(c.T)} kN`); l.el.classList.toggle('bad', c.cut || (c.T > capOf(c) && pull(P + dead(), c.k, st.h) > capOf(c))); } else { l.el.hidden = c.p.x > 0; l.set(`${st.n[c.k]} tao`); } if (testing) l.el.hidden = false; }); });
    // ---- cửa hàng vật liệu ----
    const btn = {}, rows = []; const c0 = () => { const c = cost(st.h, st.n, st.dk, st.kd); rows.forEach(x => x.draw()); ui.hud(`Tiền còn <b>${N(bud - c)}</b> / ${bud} tỷ`); btn.b?.enable(c <= bud + 1e-6); return c; };
    ui.mission(L.msg, [['Xe + hàng', L.boxes ? `${empty} tấn + ${box[0]} thùng × ${N(box[1])} tấn` : `${empty} + ${cargo} tấn`], ...(L.imp ? [['Xe xóc', 'nặng thêm 25%']] : []), ...(wind ? (L.given ? [['Gió nâng mỗi nhịp', N(lift) + ' kN']] : [['Áp lực gió (kN/m²)', `${wind}² : 1.600`], ['Mỗi nhịp hứng gió', '12 × 10 m']]) : [['Mỗi nhịp mặt cầu', DECKS[1][1] + ' kN']]), ['1 tấn nặng', '10 kN'], ...(L.kinds ? KIND.map((k, i) => [k, `${N(cap[i])} kN · ${N(price[i] * 1000)} triệu/m`]) : [['Mỗi tao cáp chịu', weak < 1 ? '80% của 100 kN' : '100 kN']])]);
    ui.shop('Mua vật liệu');
    if (!L.H) ui.slider({ label: 'Tháp', mini: true, min: 12, max: 48, step: 3, val: st.h, fmt: v => `${v} m<small>${N(v * 0.2)} tỷ</small>`, on: v => { st.h = v; c0(); } });
    if (wind) ui.choice({ label: 'Mặt cầu (kN mỗi nhịp)', items: DECKS.map((d, i) => [i, `${d[1]}<small>${d[2] ? '+' + d[2] + ' tỷ' : 'có sẵn'}</small>`]), val: 0, on: v => { st.dk = v; c0(); } });
    if (L.kinds) ui.choice({ label: 'Loại cáp', items: KIND.map((k, i) => [i, `${['Thường', 'Khỏe', 'Carbon'][i]}<small>${N(cap[i])} kN</small>`]), val: 0, on: v => { st.kd = v; c0(); } });
    L.ask.forEach(k => rows.push(ui.slider({ label: `Dây ${12 * (k + 1)} m`, mini: true, min: 1, max: 30, step: 1, val: st.n[k], fmt: v => `${v} tao<small>${N(2 * price[st.kd] * v * LEN(k, st.h))} tỷ</small>`, on: v => { if (v !== st.n[k]) cab.forEach(c => c.k === k && (c.pluck = 0.07)); st.n[k] = v; c0(); } })));
    ui.tool(() => { const k = [0, 1, 2].find(k => pull(P + dead(), k, st.h) > st.n[k] * cap[st.kd] + 0.01); return wind && lift >= dead() ? `Gió nâng ${N(lift)} kN, lớn hơn mặt cầu ${dead()} kN.` : k === undefined ? 'Mọi dây đều chịu được với thiết kế này.' : `Khi xe đi qua, dây ${12 * (k + 1)} m bị kéo tới ${N(pull(P + dead(), k, st.h), 0)} kN.`; });
    btn.b = ui.goBtn('Xây và cho xe chạy'); c0(); await btn.b.done;
    // ---- chạy thử ----
    testing = true; sfx('go'); const need = [0, 1, 2].map(k => pull(P + dead(), k, st.h)), bad = need.map((v, k) => v > st.n[k] * cap[st.kd] + 0.01), c = cost(st.h, st.n, st.dk, st.kd), flip = lift >= dead(); let res;
    ui.hud(wind ? `Gió <b>${wind} m/s</b> nâng mỗi nhịp ${N(lift)} kN` : `Xe nặng <b>${N(P)} kN</b>`);
    if (wind) { tween(2.2, k => { gust.value = 0.25 + 0.75 * k; up = lift * k; }, ease.io); await wait(3); }
    if (flip) { for (const x of cab.filter(x => x.k !== 1)) { snap(x); await wait(0.25); } await wait(3); }
    else { tr.go = true; const t = E.time; while (tr.x < 10.8 && !tr.splash && E.time - t < 25) await wait(0.1); await wait(tr.splash ? 2.2 : 0.4); }
    const load = `${N(P)} + ${dead()}`, pre = []; if (L.boxes) pre.push(`Xe nặng: ${empty} + ${box[0]} × ${N(box[1])} = ${N(empty + cargo)} tấn, tức ${N(P0)} kN`); if (L.imp) pre.push(`Xe xóc: ${P0} × 1,25 = <b>${N(P)} kN</b>`); if (wind && !L.given) pre.push(`Áp lực gió: ${wind}² : 1.600 = ${N(q, 2)} kN/m². Lực nâng: ${N(q, 2)} × 12 × 10 = <b>${N(lift)} kN</b>`); if (!L.len) pre.push(`Dây 36 m dài √(36² + ${st.h}²) = ${N(LEN(2, st.h))} m`); if (weak < 1) pre.push('Mỗi tao cáp cũ chịu: 100 × 80% = 80 kN'); if (L.kinds) pre.push('Giá cho 1 kN: ' + KIND.map((k, i) => `${k.toLowerCase()} ${N((price[i] * 1000) / cap[i], 3)}`).join(', ') + ' triệu/m');
    const line = L.ask.map(k => `Dây ${12 * (k + 1)} m: (${load}) × ${N(LEN(k, st.h))} : ${st.h} = <b>${N(need[k], 0)} kN</b>, cần ${Math.ceil(need[k] / cap[st.kd] - 1e-9)} tao, bạn mua ${st.n[k]}`), bst = L.ask.length < 3 ? '' : `Phương án rẻ nhất: tháp ${best.h} m${wind ? ', mặt cầu ' + DECKS[best.dk][1] + ' kN' : ''}${L.kinds ? ', cáp ' + KIND[best.kd].toLowerCase() : ''}, ${best.n.join(', ')} tao, hết ${N(best.c)} tỷ`;
    if (flip) res = { stars: 0, head: `Gió nâng ${N(lift)} kN, mặt cầu chỉ nặng ${dead()} kN nên bị nhấc bổng.` };
    else if (bad.some(Boolean)) { const k = bad.lastIndexOf(true); res = { stars: 0, head: `Dây ${12 * (k + 1)} m bị kéo ${N(need[k], 0)} kN nhưng chỉ chịu được ${N(st.n[k] * cap[st.kd])} kN.` }; }
    else { bot.joy = 1; burst(tr.x, 1.6, 0, 26); const e = c / bestC; res = { stars: e <= 1.1 ? 3 : e <= 1.2 ? 2 : 1, left: 1 - c / bud, head: e <= 1.1 ? `Cầu đứng vững, xe qua an toàn, còn dư ${N(bud - c)} tỷ!` : `Cầu đứng vững nhưng hơi tốn: ${N(c)} tỷ, có thể chỉ hết ${N(bestC)} tỷ.` }; await wait(1.2); }
    return { ...res, why: why(...[...pre, ...line, bst].filter(Boolean)) };
  },
};
