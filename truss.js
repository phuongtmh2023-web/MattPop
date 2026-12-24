// Vật lý cầu giàn: các nút khớp nối bằng thanh. Mỗi thanh chỉ chịu kéo hoặc nén, quá sức thì gãy.
// Không dính tới đồ họa, nên máy đo lực và bài kiểm tra trong dev/ chạy đúng cùng một phép tính với lúc chơi.
export const CELL = 2, G = 8, KN = 10 / G; // 1 ô = 2 m; gia tốc rơi trong cảnh; đổi lực mô phỏng ra kN
/* max: dài nhất (ô) · w: nặng kN mỗi ô · cap: chịu kéo kN · buck: độ dài mà sức chịu nén còn một nửa · price: triệu mỗi ô */
export const MATS = {
  road: { name: 'Đường', max: 2, w: 12, cap: 420, buck: 4, price: 20, soft: 0.006 },
  wood: { name: 'Gỗ', max: 2.3, w: 1.6, cap: 300, buck: 3.2, price: 10, soft: 0.006 },
  steel: { name: 'Thép', max: 4.2, w: 4, cap: 800, buck: 5, price: 26, soft: 0.004 },
  cable: { name: 'Cáp', max: 9, w: 0.7, cap: 620, buck: 0, price: 12, soft: 0.006 },
};
export const len = m => Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
export const capOf = (k, L, F) => (F >= 0 ? MATS[k].cap : MATS[k].cap / (1 + (L / MATS[k].buck) ** 2)); // thanh dài thì dễ oằn khi bị nén
export const costOf = d => d.reduce((s, m) => s + MATS[m.k].price * len(m), 0);
const id = p => p[0] + ',' + p[1];

/* d: [{ k, a: [x, y], b: [x, y] }] · anchors: các điểm neo vào bờ hoặc trụ
   cars: [{ w (tấn), at (lùi sau xe đầu), axles: [[lệch, phần tải], ...] }] · wind(t): kN nâng mỗi ô đường */
export function makeSim(d, { span, anchors, cars, wind }) {
  const N = [], at = {}, fixed = new Set(anchors.map(id)), node = (p, fix) => { const n = { x: p[0], y: p[1], vx: 0, vy: 0, m: 0.04, add: 0, fix, up: 0 }; N.push(n); return n; }, get = p => (at[id(p)] ||= node(p, fixed.has(id(p))));
  const M = d.map(m => { const L = len(m), q = MATS[m.k], o = { k: m.k, a: get(m.a), b: get(m.b), L, F: 0, use: 0, peak: 0, pf: 0, cut: false, src: m, inv: (q.soft * L) / (q.cap / KN) }; const w = (q.w * L) / 10 / 2; o.a.m += w; o.b.m += w; return o; });
  const S = { N, M, at, t: 0, half: span / 2, cars, breaks: [], onBreak: null, road: M.filter(m => m.k === 'road') };
  S.under = x => { if (Math.abs(x) >= S.half) return { y: 0 }; let r = null; for (const m of S.road) { if (m.cut) continue; const l = m.a.x < m.b.x ? m.a : m.b, h = l === m.a ? m.b : m.a; if (x < l.x - 0.02 || x > h.x + 0.02 || h.x - l.x < 0.3) continue; const u = Math.min(1, Math.max(0, (x - l.x) / (h.x - l.x))), y = l.y + (h.y - l.y) * u; if (!r || y > r.y) r = { y, l, h, u, m }; } return r; };
  const snap = m => { // gãy đôi: mỗi nửa còn dính vào một đầu
    m.cut = true; const x = (m.a.x + m.b.x) / 2, y = (m.a.y + m.b.y) / 2; S.breaks.push(m); m.half = [m.a, m.b].map(e => { const f = { x, y, vx: e.vx + (Math.random() - 0.5) * 2, vy: e.vy - Math.random(), m: 0.12, add: 0, fix: false, up: 0 }; N.push(f); const o = { k: m.k, a: e, b: f, L: m.L / 2, F: 0, use: 0, peak: 0, cut: false, stub: true, inv: 0.0004 }; M.push(o); return o; }); S.onBreak?.(m);
  };
  S.step = (h, x) => { // x: vị trí xe đầu
    S.t += h; const lift = wind ? wind(S.t) : 0; for (const n of N) { n.add = 0; n.up = 0; }
    for (const c of cars) if (!c.off) for (const [dx, f] of c.axles) { const g = S.under(x - c.at + dx); if (g?.l) { g.l.add += c.w * f * (1 - g.u); g.h.add += c.w * f * g.u; } }
    if (lift) for (const m of S.road) if (!m.cut) { m.a.up += (lift * m.L) / 2 / KN; m.b.up += (lift * m.L) / 2 / KN; }
    for (const n of N) { if (n.fix) continue; n.ox = n.x; n.oy = n.y; const k = 1 - 0.5 * h; n.vy = (n.vy - G * h + (n.up / (n.m + n.add)) * h) * k; n.vx *= k; n.x += n.vx * h; n.y += n.vy * h; }
    for (const m of M) {
      if (m.cut) continue; const a = m.a, b = m.b, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, C = d - m.L; m.f0 = 0; if (m.k === 'cable' && C <= 0) continue;
      const wa = a.fix ? 0 : 1 / (a.m + a.add), wb = b.fix ? 0 : 1 / (b.m + b.add); if (!(wa + wb)) continue; const nx = dx / d, ny = dy / d, vr = (a.fix ? 0 : -(a.x - a.ox) * nx - (a.y - a.oy) * ny) + (b.fix ? 0 : (b.x - b.ox) * nx + (b.y - b.oy) * ny), al = m.inv / (h * h), be = 0.0035 / h; // co giãn nhẹ và có giảm chấn
      const l = (C + be * vr) / ((1 + be) * (wa + wb) + al); a.x += nx * l * wa; a.y += ny * l * wa; b.x -= nx * l * wb; b.y -= ny * l * wb; m.f0 = (l / (h * h)) * KN;
    }
    for (const n of N) if (!n.fix) { n.vx = (n.x - n.ox) / h; n.vy = (n.y - n.oy) / h; if (n.y < -3.7) { n.y = -3.7; n.vy = 0; n.vx *= 0.9; } else if (n.y < -2.6) { const k = 1 - 3 * h; n.vx *= k; n.vy *= k; } }
    const s = 1 - Math.exp(-h / 0.05); for (let i = 0; i < M.length; i++) { const m = M[i]; if (m.cut || m.stub) continue; m.F += (m.f0 - m.F) * s; m.use = m.k === 'cable' && m.F < 0 ? 0 : Math.abs(m.F) / capOf(m.k, m.L, m.F); if (S.t < 0.5) continue; if (m.use > m.peak) { m.peak = m.use; m.pf = m.F; } if (m.use > 1 && S.t > 0.6) snap(m); }
  };
  return S;
}
export const H = 1 / 960;
// Chạy thử nhanh không vẽ hình: xe đi hết cầu với tốc độ v (ô mỗi giây)
export function trial(d, L, v = 1.6, hold = 1500) {
  const s = makeSim(d, { ...L, cars: L.cars.map(c => ({ ...c })) }), far = Math.max(...L.cars.map(c => c.at)) + L.span / 2 + 2; let x = -L.span / 2 - 1.5; for (let i = 0; i < hold; i++) s.step(H, x);
  while (x < far) { x += v * H; s.step(H, x); if (s.breaks.length) break; for (const c of L.cars) for (const [dx] of c.axles) if (!s.under(x - c.at + dx)) return { ok: false, sim: s, x, gap: true, peak: 1 }; } let sag = 0; for (const m of s.road) sag = Math.min(sag, m.a.y, m.b.y);
  return { ok: !s.breaks.length, sim: s, x, sag, peak: Math.max(0, ...s.M.map(m => m.peak || 0)) };
}
