// Chín tình huống. Mỗi màn: run(r, ui) dựng cảnh cho vòng r (0..2), chờ người chơi quyết định, diễn hậu quả, trả {stars, head, why}.
import { T, E, Water, damp, tween, wait, moveTo, pop, face, follow, label, nearest, burst, sfx, ease } from './engine.js';
import * as M from './models.js';
import { swimmer, net } from './physics.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const N = x => (Math.round(x * 100) / 100).toLocaleString('vi-VN');
const A = (o, x = 0, z = 0, ry) => { o.position.x = x; o.position.z = z; if (ry !== undefined) o.rotation.y = ry; E.active.root.add(o); if (o.userData.tick) E.tickers.push(o.userData.tick); return o; };
const line = (a, b, w, c, op = 0.9, y = 0.05) => { const m = M.flat(Math.hypot(b[0] - a[0], b[1] - a[1]), w, c, op, y); m.position.x = (a[0] + b[0]) / 2; m.position.z = (a[1] + b[1]) / 2; m.rotation.set(-Math.PI / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])); E.active.root.add(m); return m; };
const dashed = (a, b, w, c, op = 0.9, y = 0.05) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.55)); for (let i = 0; i < n; i++) { const s = (i + 0.2) / n, t = (i + 0.75) / n; line([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], w, c, op, y); } };
const mid = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const step = s => `<li>${s}</li>`;
const why = (...s) => `<ol>${s.map(step).join('')}</ol>`;
const hero = (x, z, ry = 0, h = 2.1) => (E.hero = A(M.hero(h), x, z, ry));
function gridLines(w, h, c, big = 5, op = 0.3) { for (let i = -w; i <= w; i++) line([i, -h], [i, h], 0.035, c, i % big ? op : op * 1.8, 0.02); for (let j = -h; j <= h; j++) line([-w, j], [w, j], 0.035, c, j % big ? op : op * 1.8, 0.02); }
function helipad(x, z, c = 0xf2553d) { const g = new T.Group(); g.add(M.disc(0.95, 0xffffff, 0.92, 0.03), M.ring(0.95, 0.14, c, 1, 0.04)); const a = M.flat(1, 0.24, c, 1, 0.045), b = M.flat(0.24, 1, c, 1, 0.046); g.add(a, b); return A(g, x, z); }

// ============ 11–12 · TRỜI: pin drone (phần trăm) ============
const drone = {
  id: 'drone', name: 'Drone giao thuốc', kind: 'Phần trăm', real: 'Drone thật còn hao pin khi cất cánh, hạ cánh và khi trời lạnh, nên người điều khiển luôn chừa pin dự phòng.',
  tip: 'Tính pin cho từng chặng: số km × phần trăm mỗi km. Cộng các chặng lại, rồi cộng thêm phần pin phải còn khi về trạm.',
  async run(r, ui) {
    const res = pick([15, 20]), hub = [-4.6, 2.6]; let legs, pts;
    if (r === 0) { const d = pick([6, 8, 10, 12]), a = pick([3, 4]), b = 2; pts = [hub, [4.3, -2.2], hub]; legs = [[d, a, 'chở thuốc'], [d, b, 'bay không']]; }
    else if (r === 1) { const d1 = int(4, 7), d2 = int(3, 6), d3 = int(6, 9); pts = [hub, [-1.6, -3], [4.6, 0.4], hub]; legs = [[d1, 4, 'chở 2 gói'], [d2, 3, 'chở 1 gói'], [d3, 2, 'bay không']]; }
    else { const d = pick([8, 10]), a = 4, b = 2; pts = [hub, [4.3, -2.2], hub]; legs = [[d, a * 1.25, 'chở thuốc, ngược gió'], [d, b, 'bay không']]; }
    const use = legs.reduce((s, l) => s + l[0] * l[1], 0), need = use + res; E.sol = need;
    helipad(...hub, 0x1fa99a); A(M.house(0x1fa99a, undefined, 0.8), hub[0] - 1.4, hub[1] + 0.2, 0.2); label('Trạm y tế', hub[0], 0, hub[1] + 1.45);
    const stops = pts.slice(1, -1); stops.forEach((p, i) => { helipad(...p); A(M.house(M.PAL[i * 3], undefined, 0.8), p[0] + 1.3, p[1] - 0.5, -0.2); A(M.house(0xffc93c, undefined, 0.6), p[0] + 0.5, p[1] - 1.5, 0.3); });
    legs.forEach((l, i) => {
      const off = pts.length === 3 ? (i ? 0.55 : -0.55) : 0, a = [pts[i][0], pts[i][1] + off], b = [pts[i + 1][0], pts[i + 1][1] + off]; dashed(a, b, 0.09, i === legs.length - 1 ? 0x9ff0e4 : 0xffe08a, 0.95);
      const m = mid(a, b); label(`<b>${l[0]} km</b> ${i === legs.length - 1 ? 'về' : 'đi'}`, m[0], 0, m[1] + off * 0.6);
    });
    const d = A(M.drone(), ...hub); d.position.y = 0.45; const box = M.crate(); box.scale.setScalar(0.7); box.position.y = -0.6; d.add(box); face(d, 1, -0.5);
    if (r === 2) wind([-1, 0], ''); hero(-5.4, -3.2);
    ui.mission(r === 1 ? 'Giao thuốc cho hai làng rồi quay về trạm. Sạc đủ dùng thôi, vì mỗi phút chờ sạc là bệnh nhân phải đợi.' : r === 2 ? 'Hôm nay có gió ngược ở chiều đi. Gió làm drone tốn pin hơn 25% so với bình thường.' : 'Làng bên cần thuốc gấp. Sạc pin vừa đủ để drone giao xong và bay về an toàn.',
      r === 2 ? [['Chở thuốc, trời lặng', '4% mỗi km'], ['Chiều đi ngược gió', 'tốn thêm 25%'], ['Chiều về, bay không', '2% mỗi km'], ['Khi về phải còn', res + '%']]
        : [...legs.map(l => [l[2][0].toUpperCase() + l[2].slice(1), l[1] + '% mỗi km']), ['Khi về phải còn', res + '%']]);
    const s = ui.slider({ label: 'Sạc pin đến', min: 0, max: 100, step: 1, val: 50, fmt: v => v + '%' });
    await ui.go('Cất cánh');
    const x = s.val; let left = x, dead = null; sfx('go'); await tween(0.7, k => (d.position.y = 0.45 + k * 2.4));
    for (let i = 0; i < legs.length && dead === null; i++) {
      const [km, rate] = legs[i], cost = km * rate, can = Math.min(1, left / cost), from = left;
      await follow(d, [pts[i], mid(pts[i], pts[i + 1], can)], 0.8 + 1.9 * can, (q, L) => ui.hud(`Pin còn <b>${N(Math.max(0, from - cost * can * (L ? q / L : 1)))}%</b>`));
      left -= cost * can; if (can < 1) { dead = i; break; }
      if (i < legs.length - 1) { const c = M.crate(); A(c, ...pts[i + 1]); c.scale.setScalar(0.7); c.position.y = 2; if (i === legs.length - 2) box.visible = false; sfx('drop'); await moveTo(c, pts[i + 1][0], 0.05, pts[i + 1][1], 0.5, ease.in); sfx('land'); burst(pts[i + 1][0], 0.6, pts[i + 1][1], 12); }
    }
    if (dead !== null) { const ch = M.chute(); d.add(ch); pop(ch, 0.4); sfx('bad'); await tween(1.5, k => { d.position.y = 2.85 - 2.5 * k; d.rotation.z = Math.sin(k * 9) * 0.15; }); }
    else { await tween(0.6, k => (d.position.y = 2.85 - 2.4 * k)); sfx('land'); }
    const calc = why(...legs.map((l, i) => `Chặng ${i + 1}: ${r === 2 && !i ? `4% × 1,25 = 5% mỗi km, ${l[0]} × 5` : `${l[0]} × ${l[1]}`} = <b>${N(l[0] * l[1])}%</b>`), `Bay hết ${N(use)}%, cộng dự phòng ${res}%: cần <b>${N(need)}%</b>`);
    if (dead !== null) return { stars: 0, head: `Hết pin giữa đường. Bạn sạc ${x}% nhưng cả chuyến cần ${N(use)}%.`, why: calc };
    if (x < need) return { stars: 1, head: `Về tới nơi nhưng chỉ còn ${N(x - use)}%, thấp hơn mức an toàn ${res}%.`, why: calc };
    const o = x - need; return { stars: o <= 3 ? 3 : o <= 10 ? 2 : 1, head: o <= 3 ? `Vừa đủ! Drone về trạm với ${N(x - use)}% pin.` : `Giao xong, nhưng sạc thừa ${N(o)}% nên thuốc đến trễ hơn.`, why: calc };
  },
};
function wind(dir) { // vệt gió bay theo hướng dir
  M.U.wind.value.set(-dir[0] * 2, -dir[1] * 2); const g = new T.Group(); E.active.root.add(g); const a = -Math.atan2(dir[1], dir[0]); const S = [];
  for (let i = 0; i < 16; i++) { const m = M.flat(1 + Math.random(), 0.06, 0xffffff, 0.55, 1.6); m.rotation.set(-Math.PI / 2, 0, a); g.add(m); S.push([m, Math.random() * 16, (Math.random() - 0.5) * 12, 2.4 + Math.random() * 1.6]); }
  E.tickers.push(t => S.forEach(([m, o, q, v]) => { const s = ((t * v + o) % 16) - 8; m.position.x = dir[0] * s - dir[1] * q; m.position.z = dir[1] * s + dir[0] * q; m.material.opacity = 0.6 * Math.max(0, 1 - Math.abs(s) / 7); }));
}

// ============ 11–12 · ĐẤT: xe cứu thương (quãng đường, vận tốc, thời gian) ============
const ambu = {
  id: 'ambu', name: 'Xe cứu thương', kind: 'Quãng đường và vận tốc', real: 'Ứng dụng bản đồ cũng tìm đường theo cách này, chỉ khác là vận tốc được cập nhật liên tục theo tình hình kẹt xe.',
  tip: 'Đường ngắn chưa chắc nhanh. Thời gian (phút) = số km ÷ vận tốc × 60. Mẹo: ở 60 km/h, mỗi km mất 1 phút; ở 30 km/h, mỗi km mất 2 phút.',
  async run(r, ui) {
    const cols = [-5, 0, 5], rows = r === 0 ? [2.2, -2.2] : [3.7, 0, -3.7], P = []; rows.forEach(z => cols.forEach(x => P.push([x, z])));
    const base = []; for (let j = 0; j < rows.length; j++) for (let i = 0; i < 3; i++) { const k = j * 3 + i; if (i < 2) base.push([k, k + 1]); if (j < rows.length - 1) base.push([k, k + 3]); }
    const S = 0, G = P.length - 1, via = r === 2 ? pick([2, 6]) : null; let ed, best, all;
    const paths = es => { const out = []; const go = (p, t) => { const u = p[p.length - 1]; if (u === G) { if (via === null || p.includes(via)) out.push({ p: [...p], t }); return; } for (const e of es) { const w = e.a === u ? e.b : e.b === u ? e.a : -1; if (w >= 0 && !p.includes(w)) go([...p, w], t + e.t); } }; go([S], 0); return out.sort((a, b) => a.t - b.t); };
    for (let guard = 0; guard < 4000; guard++) {
      ed = base.map(([a, b]) => { const v = pick([30, 40, 60]), km = v === 40 ? pick([2, 4]) : int(2, v === 60 ? 7 : 4); return { a, b, v, km, t: (km * 60) / v }; });
      if (r === 1) { const i = int(0, ed.length - 1); ed.gone = ed[i]; ed = Object.assign(ed.filter((_, k) => k !== i), { gone: ed[i] }); }
      all = paths(ed); if (all.length < 3 || all[1].t - all[0].t < 1) continue; best = all[0];
      const km = q => q.p.slice(1).reduce((s, w, i) => s + ed.find(e => (e.a === w && e.b === q.p[i]) || (e.b === w && e.a === q.p[i])).km, 0);
      if (km(best) > Math.min(...all.map(km))) break; // đường nhanh nhất không phải đường ngắn nhất
    }
    E.sol = best.p; E.nodes = P;
    [...ed, ...(ed.gone ? [ed.gone] : [])].forEach(e => A(M.strip(P[e.a], P[e.b], 1.15), ...mid(P[e.a], P[e.b])));
    P.forEach(p => { const d = M.disc(0.78, 0x4c5358, 1, 0.024); A(d, ...p); });
    ed.forEach(e => { const m = mid(P[e.a], P[e.b]); label(`<b>${e.km} km</b><i class="sign">${e.v}</i>`, m[0], 0, m[1], 'road'); });
    if (ed.gone) { const m = mid(P[ed.gone.a], P[ed.gone.b]); A(M.cone(), m[0] - 0.35, m[1]); A(M.cone(), m[0] + 0.35, m[1] + 0.1); label('Đang sửa', m[0], 0, m[1] + 0.75, 'bad'); }
    const bx = [-2.5, 2.5], bz = r === 0 ? [0, 4.4, -4.4] : [1.85, -1.85]; let q = 0; for (const x of bx) for (const z of bz) { A(M.house(M.PAL[q % 5], undefined, 0.85), x - 0.7, z, (q % 2) * 0.1); A(M.tree(0.75, q), x + 0.8, z + 0.3); A(M.tree(0.55, q + 1), x + 0.55, z - 0.55); q++; }
    const H = M.house(0xe8372c, 0xffffff, 0.8); A(H, P[S][0] - 1.3, P[S][1] + (r ? 0.9 : 1.1)); label('Bệnh viện', P[S][0], 0, P[S][1] + 1.15);
    A(M.house(0xffc93c, undefined, 0.8), P[G][0] + 1.3, P[G][1] - 0.6); label('Người bệnh', P[G][0], 0, P[G][1] - 1.05, 'goal'); if (via !== null) { A(M.house(0x1fa99a, 0xffffff, 0.7), P[via][0] + (via === 2 ? 1.3 : -1.3), P[via][1]); label('Nhà thuốc', P[via][0], 0, P[via][1] + (via === 2 ? 1.05 : -1.05), 'goal'); }
    const am = A(M.ambulance(), ...P[S], 0); am.scale.setScalar(0.72); am.position.y = 0.03;
    ui.mission(r === 2 ? 'Người bệnh cần thuốc đặc trị. Ghé nhà thuốc trước, rồi đến nơi nhanh nhất có thể.' : r === 1 ? 'Một đoạn đường đang sửa. Tìm đường khác đến chỗ người bệnh nhanh nhất.' : 'Có người cần cấp cứu. Chọn đường đến nơi nhanh nhất, không phải đường ngắn nhất.',
      [['Bảng trắng', 'chiều dài đoạn đường'], ['Biển tròn đỏ', 'vận tốc tối đa (km/h)'], ['Cách chọn', 'chạm từng ngã tư để nối đường']]);
    let route = [S], marks = []; const edge = (a, b) => ed.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); const btn = ui.goBtn('Xuất phát');
    const rings = P.map(p => { const g = M.ring(0.72, 0.13, 0xffd43b, 0, 0.06); A(g, ...p); return g; });
    const draw = () => { marks.forEach(m => m.removeFromParent()); marks = route.slice(1).map((w, i) => line(P[route[i]], P[w], 0.34, 0xffd43b, 0.85, 0.05)); const u = route[route.length - 1]; rings.forEach((g, i) => { g.userData.on = u !== G && edge(u, i) && !route.includes(i); g.material.opacity = 0; }); btn.enable(u === G && (via === null || route.includes(via))); };
    E.tickers.push(t => rings.forEach(g => { if (g.userData.on) g.material.opacity = 0.65 + 0.35 * Math.sin(t * 5); })); draw();
    ui.extra('Xóa đường', () => { route = [S]; draw(); sfx('off'); });
    E.input = { down(p) { const n = nearest(P.map(([x, z], i) => ({ x, z, i })), p, 1.5); if (!n) return; const u = route[route.length - 1]; if (route.includes(n.i)) { route = route.slice(0, route.indexOf(n.i) + 1); sfx('off'); } else if (u !== G && edge(u, n.i)) { route.push(n.i); sfx('tap'); } draw(); } };
    await btn.done; E.input = null; rings.forEach(g => { g.userData.on = false; g.material.opacity = 0; }); sfx('go'); let T0 = 0;
    for (let i = 1; i < route.length; i++) { const e = edge(route[i - 1], route[i]); await follow(am, [P[route[i - 1]], P[route[i]]], 0.45 + e.t * 0.14, (s, L) => ui.hud(`Đã chạy <b>${N(Math.round((T0 + (e.t * s) / L) * 10) / 10)} phút</b>`), ease.lin); T0 += e.t; if (route[i] === via) { sfx('tap'); burst(...[P[via][0], 0.6, P[via][1]], 8); } }
    const sum = p => p.slice(1).map((w, i) => N(edge(p[i], w).t)).join(' + '); const o = T0 - best.t; if (!o) burst(P[G][0], 0.8, P[G][1], 20); else best.p.slice(1).forEach((w, i) => line(P[best.p[i]], P[w], 0.16, 0x4be3c5, 1, 0.07));
    const e0 = edge(best.p[0], best.p[1]);
    return { stars: o === 0 ? 3 : o <= 2 ? 2 : 1, head: o === 0 ? `Nhanh nhất rồi! Đến nơi sau ${N(T0)} phút.` : `Mất ${N(T0)} phút. Có đường chỉ ${N(best.t)} phút, là đường màu ngọc.`, why: why(`Đổi từng đoạn ra phút, ví dụ ${e0.km} km ở ${e0.v} km/h: ${e0.km} ÷ ${e0.v} × 60 = <b>${N(e0.t)} phút</b>`, `Đường của bạn: ${sum(route)} = <b>${N(T0)} phút</b>`, `Đường nhanh nhất: ${sum(best.p)} = <b>${N(best.t)} phút</b>`) };
  },
};

// ============ 11–12 · BIỂN: bể cứu rùa (nồng độ) ============
const tank = {
  id: 'tank', name: 'Bể cứu hộ rùa', kind: 'Nồng độ và tỉ lệ', real: 'Nước biển trung bình có khoảng 35 g muối trong mỗi lít. Màn này coi như muối tan không làm nước nhiều thêm.',
  tip: 'Lượng muối (g) = số lít × số gam mỗi lít. Tính lượng muối bể cần có, rồi so với lượng đang có. 1 kg = 1000 g.',
  async run(r, ui) {
    const target = 35; let L, c0, ans, max, stp, unit;
    if (r === 0) { L = pick([200, 300, 400, 600]); c0 = 0; ans = (L * 35) / 1000; max = 30; stp = 0.5; unit = 'kg muối'; }
    else if (r === 1) { [L, c0] = pick([[400, 20], [500, 25], [300, 15], [600, 20], [400, 25]]); ans = (L * (35 - c0)) / 1000; max = 20; stp = 0.5; unit = 'kg muối'; }
    else { [L, c0] = pick([[350, 40], [280, 50], [210, 50], [250, 42], [350, 50]]); ans = (L * c0) / 35 - L; max = 300; stp = 10; unit = 'lít nước ngọt'; } E.sol = ans;
    for (let i = -6; i <= 6; i++) A(boxAt(0.72, 0.3, 8.6, i % 2 ? 0xb98a57 : 0xc79a66), i * 0.74, 0); // bến gỗ
    const tk = A(new T.Group()); const wall = new T.Mesh(new T.CylinderGeometry(2.9, 2.9, 1.2, 64, 1, true), M.toy(0x2e8fd6, { side: T.DoubleSide })); wall.position.y = 0.75; wall.castShadow = wall.receiveShadow = true; tk.add(wall);
    const rim = new T.Mesh(new T.TorusGeometry(2.9, 0.15, 16, 80), M.toy(0xffffff)); rim.rotation.x = Math.PI / 2; rim.position.y = 1.35; rim.castShadow = true; tk.add(rim);
    const wm = new T.MeshPhysicalMaterial({ color: 0x55d0cf, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.8 }), water = new T.Mesh(new T.CircleGeometry(2.88, 64), wm); water.rotation.x = -Math.PI / 2; water.position.y = 0.75; water.receiveShadow = true; tk.add(water); const bot = M.disc(2.88, 0x1b6f90, 1, 0.2); tk.add(bot);
    const col = c => wm.color.setHSL(0.49 + Math.min(1, Math.abs(c - 35) / 35) * (c < 35 ? 0.06 : -0.12), 0.62, 0.55); col(c0);
    const tu = A(M.turtle(1.05)); tu.position.y = 0.72; let mood = 0.25; E.tickers.push(t => { const a = t * 0.5 * mood; tu.position.x = Math.cos(a) * 1.35; tu.position.z = Math.sin(a) * 1.35; tu.rotation.y = -a - Math.PI / 2; });
    label(`<b>${L} lít</b> ${c0 ? `đang có ${c0} g muối mỗi lít` : 'nước ngọt, chưa có muối'}`, 0, 1.4, -3.5);
    const bags = [[-4, -1.6], [-4, 0], [-4, 1.6]].map(([x, z]) => { const g = new T.Group(); if (r < 2) { M.box(g, M.toy(0xffffff), 0, 0.4, 0, 0.95, 0.5, 1.2, 0.2); M.box(g, M.toy(0x2ec4b6), 0, 0.655, 0, 0.6, 0.02, 0.6, 0.008); } else { M.cyl(g, M.toy(0x5a8bff), 0, 0.6, 0, 0.45, 0.9); M.cyl(g, M.toy(0xffffff), 0, 1.06, 0, 0.36, 0.05); } return A(g, x, z, 0.1); }); label(r < 2 ? 'Muối' : 'Nước ngọt', -4, 0.4, 2.9); hero(4.9, 0.2, Math.PI);
    ui.mission(r === 0 ? 'Rùa bị thương vừa về trạm. Bể mới có nước ngọt, hãy thêm muối để giống nước biển.' : r === 1 ? 'Mưa lớn làm nước trong bể nhạt đi. Thêm bao nhiêu muối để trở lại như nước biển?' : 'Trời nắng gắt, nước bốc hơi nên bể quá mặn. Thêm nước ngọt để pha loãng.', [['Nước biển chuẩn', '35 g muối mỗi lít'], ['Trong bể có', L + ' lít'], ['Độ mặn hiện tại', c0 + ' g mỗi lít']]);
    const s = ui.slider({ label: r < 2 ? 'Thêm muối' : 'Thêm nước ngọt', min: 0, max, step: stp, val: 0, fmt: v => N(v) + (r < 2 ? ' kg' : ' lít') });
    await ui.go('Đổ vào bể'); const x = s.val, c1 = r < 2 ? c0 + (x * 1000) / L : (L * c0) / (L + x); sfx('go');
    const b = bags[1]; await moveTo(b, -2.2, 1.6, 0, 0.7); await tween(0.4, k => (b.rotation.z = -k * 1.1)); const g = new T.Group(); E.active.root.add(g); for (let i = 0; i < 40; i++) { const m = new T.Mesh(sGeo, r < 2 ? sW : sB); g.add(m); m.userData.o = i / 40; }
    await tween(1.9, k => { ui.hud(`Độ mặn <b>${N(Math.round((c0 + (c1 - c0) * k) * 10) / 10)} g/lít</b>`); col(c0 + (c1 - c0) * k); if (r === 2) water.position.y = 0.75 + 0.4 * k * Math.min(1, x / 200); g.children.forEach(m => { const u = (k * 5 + m.userData.o) % 1; m.position.set(-1.7 + u * 0.8 + Math.sin(m.userData.o * 40) * 0.14, 1.7 - u * u * 0.95, Math.cos(m.userData.o * 60) * 0.2); m.visible = x > 0 && k < 0.97; }); }); g.removeFromParent();
    const d = Math.abs(c1 - target), stars = d <= 0.5 ? 3 : d <= 3 ? 2 : d <= 7 ? 1 : 0; mood = stars === 3 ? 2.2 : stars ? 0.7 : 0.1; if (stars === 3) burst(0, 1.4, 0, 22); await wait(1);
    const w = r === 0 ? why(`Muối cần có: ${L} × 35 = ${N(L * 35)} g`, `Đổi ra kg: <b>${N(ans)} kg</b>`) : r === 1 ? why(`Mỗi lít còn thiếu 35 − ${c0} = ${35 - c0} g`, `Cả bể thiếu ${L} × ${35 - c0} = ${N(L * (35 - c0))} g = <b>${N(ans)} kg</b>`) : why(`Muối đang có: ${L} × ${c0} = ${N(L * c0)} g, không đổi khi thêm nước`, `Để còn 35 g mỗi lít cần ${N(L * c0)} ÷ 35 = ${N((L * c0) / 35)} lít`, `Thêm ${N((L * c0) / 35)} − ${L} = <b>${N(ans)} lít</b>`);
    return { stars, head: stars === 3 ? 'Đúng độ mặn của biển. Rùa bơi khỏe rồi!' : `Nước ${c1 < 35 ? 'còn nhạt' : 'quá mặn'}: ${N(Math.round(c1 * 10) / 10)} g mỗi lít thay vì 35.`, why: w };
  },
};
const sGeo = new T.SphereGeometry(0.06, 8, 6); sGeo.userData.keep = true; const sW = new T.MeshBasicMaterial({ color: 0xffffff }), sB = new T.MeshBasicMaterial({ color: 0x8fdcff });
function boxAt(w, h, d, c) { const g = new T.Group(); M.box(g, M.toy(c, { roughness: 0.7, clearcoat: 0.2 }), 0, h / 2, 0, w, h, d, 0.05); return g; }

// ============ 13–14 · TRỜI: khí cầu phát sóng (Pythagoras) ============
const relay = {
  id: 'relay', name: 'Khí cầu phát sóng', kind: 'Định lý Pythagoras', real: 'Sau bão lớn, người ta từng dùng khí cầu mang trạm phát để nối lại sóng điện thoại. Sóng thật còn bị núi và nhà cao tầng che.',
  tip: 'Khoảng cách giữa hai điểm trên lưới = √(ngang² + dọc²). Nếu khí cầu ở độ cao h và sóng đi xa R, thì trên mặt đất sóng chỉ tới bán kính √(R² − h²).',
  async run(r, ui) {
    const [R, h] = r === 0 ? [5, 0] : r === 1 ? [5, 3] : pick([[5, 4], [6.5, 2.5]]), g = Math.sqrt(R * R - h * h), n = r === 2 ? 4 : 3; let V, C, ok; const W = 6, H = 4;
    for (let k = 0; k < 6000; k++) {
      C = [int(-3, 3), int(-2, 2)]; V = [];
      while (V.length < n) { const p = [int(-W, W), int(-H, H)], d = Math.hypot(p[0] - C[0], p[1] - C[1]); if (d > g + 1e-6 || d < g * 0.6) { if (Math.random() < 0.02) break; continue; } if (V.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2)) { if (Math.random() < 0.03) break; continue; } V.push(p); }
      if (V.length < n) continue; ok = []; for (let x = -W; x <= W; x++) for (let z = -H; z <= H; z++) if (V.every(p => Math.hypot(p[0] - x, p[1] - z) <= g + 1e-6)) ok.push([x, z]); if (ok.length <= (r ? 2 : 3)) break;
    }
    E.sol = ok; E.area = [13.5, 10.4]; gridLines(W, H, 0xffffff, 99, 0.42); label('Mỗi ô là 1 km', -W + 1.3, 0, H + 0.6, 'soft');
    const hs = V.map((p, i) => { const q = new T.Group(); const a = M.house(M.PAL[i], undefined, 0.6); q.add(a); const b = M.house(M.PAL[(i + 2) % 5], undefined, 0.42); b.position.set(0.72, 0, 0.36); q.add(b); q.add(M.disc(0.13, 0xffffff, 1, 0.06)); return A(q, ...p); });
    const tags = V.map((p, i) => label('Làng ' + 'ABCD'[i], p[0], 0, p[1] + 0.75));
    let at = [0, 0]; while (V.some(p => p[0] === at[0] && p[1] === at[1]) || ok.some(o => o[0] === at[0] && o[1] === at[1])) at = [int(-W, W), int(-H, H)];
    const b = A(M.balloon(), ...at); b.scale.setScalar(0.62); const alt = 1.75; b.position.y = alt; const foot = new T.Group(); foot.add(M.ring(0.42, 0.1, 0xffd43b, 1, 0.07), M.disc(0.12, 0xffd43b, 1, 0.07)); A(foot, ...at); const rope = M.cyl(foot, M.matte(0xffffff), 0, 0.45, 0, 0.02, 0.9);
    const rd = label('', at[0], 0, at[1] + 0.8, 'goal'); const show = () => { foot.position.set(at[0], 0, at[1]); rd.p.set(at[0], 0, at[1] - 0.8); rd.set('Neo ở đây'); }; show(); E.tickers.push(t => { b.position.x += (at[0] - b.position.x) * 0.2; b.position.z += (at[1] - 0.0 - b.position.z) * 0.2; b.position.y = alt + Math.sin(t * 1.4) * 0.06; });
    ui.mission(r === 0 ? 'Bão làm đổ cột sóng. Neo khí cầu ở một giao điểm của lưới sao cho cả ba làng đều gọi được điện thoại.' : `Khí cầu bay cao hơn để tránh gió giật, nên sóng phải đi xiên xuống. Phủ sóng cả ${n === 4 ? 'bốn' : 'ba'} làng.`, [['Sóng đi xa tối đa', N(R) + ' km'], ...(h ? [['Độ cao khí cầu', N(h) + ' km']] : [['Độ cao khí cầu', 'rất thấp, bỏ qua']]), ['Cách chơi', 'kéo khí cầu trên lưới']]);
    const mv = p => { const q = [Math.max(-W, Math.min(W, Math.round(p.x))), Math.max(-H, Math.min(H, Math.round(p.z)))]; if (q[0] !== at[0] || q[1] !== at[1]) { at = q; show(); sfx('tap'); } }; E.input = { down: mv, move: mv };
    await ui.go('Phát sóng'); E.input = null; rd.remove(); const wv = M.disc(1, 0x5fe0d0, 0.32, 0.055), wr = M.ring(1, 0.03, 0xffffff, 0.95, 0.06); A(wv, ...at); A(wr, ...at); sfx('go'); await tween(1.3, k => { wv.scale.setScalar(g * k + 0.01); wr.scale.setScalar(g * k + 0.01); }, ease.out);
    let good = 0; const st = []; for (let i = 0; i < n; i++) { const dx = Math.abs(V[i][0] - at[0]), dz = Math.abs(V[i][1] - at[1]), d = Math.hypot(dx, dz), yes = d <= g + 1e-6; line(at, V[i], 0.07, yes ? 0x9ffbe6 : 0xff6257, 1, 0.07); tags[i].el.classList.add(yes ? 'goal' : 'bad'); tags[i].set(`${'ABCD'[i]}: ${N(d)} km`); sfx(yes ? 'land' : 'bad'); if (yes) { good++; burst(V[i][0], 0.5, V[i][1], 8); } st.push(`Làng ${'ABCD'[i]}: √(${dx}² + ${dz}²) = ${N(d)} km ${yes ? '≤' : '>'} ${N(g)}`); await wait(0.45); }
    return { stars: good === n ? 3 : good === n - 1 ? 1 : 0, head: good === n ? 'Cả vùng có sóng trở lại!' : `Mới phủ sóng được ${good}/${n} làng.`, why: why(h ? `Bán kính trên mặt đất: √(${N(R)}² − ${N(h)}²) = <b>${N(g)} km</b>` : `Bán kính phủ sóng: <b>${R} km</b>`, ...st) };
  },
};

// ============ 13–14 · ĐẤT: vá đường (thể tích, tỉ lệ) ============
const poly = p => { const s = new T.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const patch = {
  id: 'patch', name: 'Đội vá đường', kind: 'Thể tích và tỉ lệ', real: 'Khi trộn thật, cát lấp vào kẽ đá nên bê tông co lại. Thợ phải chuẩn bị khoảng 1,5 m³ vật liệu khô cho mỗi 1 m³ bê tông. Màn này bỏ qua độ co đó.',
  tip: 'Thể tích hố = diện tích mặt hố × độ sâu, nhớ đổi cm ra m. Nếu tỉ lệ là 1 : 2 : 3 thì chia tổng thể tích thành 1 + 2 + 3 = 6 phần bằng nhau.',
  async run(r, ui) {
    let pts, S, D, txt, rt = [1, 2, 3], dims;
    if (r < 2) { const [L, W, d, q] = pick(r === 0 ? [[4, 3, 50], [5, 3, 40], [3, 2, 50], [5, 3, 20], [6, 4, 25]] : [[6, 4, 50], [5, 4, 60], [5, 3, 60], [6, 3, 50], [5, 4, 40, 1], [6, 4, 50, 1]]); if (q) rt = [1, 1, 2]; pts = [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]; S = L * W; D = d; txt = `${L} × ${W} = ${S} m²`; dims = [[[-L / 2, W / 2 + 0.4], [L / 2, W / 2 + 0.4], L], [[L / 2 + 0.45, -W / 2], [L / 2 + 0.45, W / 2], W]]; }
    else { const [L, W, a, b, d] = pick([[6, 4, 3, 2, 50], [6, 4, 2, 2, 60], [5, 4, 2, 1, 50], [6, 4, 4, 1, 30]]); pts = [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2 - b], [L / 2 - a, W / 2 - b], [L / 2 - a, W / 2], [-L / 2, W / 2]]; S = L * W - a * b; D = d; txt = `${L} × ${W} − ${a} × ${b} = ${S} m²`; dims = [[[-L / 2, W / 2 + 0.4], [L / 2, W / 2 + 0.4], L], [[-L / 2 - 0.45, -W / 2], [-L / 2 - 0.45, W / 2], W], [[L / 2 - a, -W / 2 + b - 0.0 + 0.35], [L / 2, -W / 2 + b + 0.35], a], [[L / 2 + 0.45, -W / 2], [L / 2 + 0.45, -W / 2 + b], b]]; }
    const V = (S * D) / 100, parts = rt[0] + rt[1] + rt[2], ans = rt.map(k => (k * V) / parts); E.sol = ans; E.area = [13.5, 10.5];
    A(M.road(40, 5.6, false)); const vis = 0.9, p = A(M.pit(poly(pts), vis));
    dims.forEach(([a, b, t]) => { line(a, b, 0.07, 0xffd43b, 1, 0.06); for (const q of [a, b]) { const v = a[0] === b[0]; line(v ? [q[0] - 0.14, q[1]] : [q[0], q[1] - 0.14], v ? [q[0] + 0.14, q[1]] : [q[0], q[1] + 0.14], 0.07, 0xffd43b, 1, 0.06); } const m = mid(a, b); label(`<b>${t} m</b>`, m[0], 0, m[1], 'goal'); });
    label(`sâu <b>${D} cm</b>`, pts.length > 4 ? -1.2 : 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => A(M.cone(), a * 4.6, b * 2.2));
    const mx = A(M.mixer(), -2.2, -4.1, 0); A(M.tree(0.9, 1), 5.4, -4.4); const names = ['Xi măng', 'Cát', 'Đá'], cols = [0x9aa3a6, 0xe3bd6b, 0x5f7480], hx = [0.9, 2.6, 4.3].map(x => x - 0.2);
    const piles = cols.map((c, i) => { const g = A(M.pile(c), hx[i], 4.4); g.scale.setScalar(0.001); return g; }); names.forEach((t, i) => label(t, hx[i], 0, 5.3, 'soft')); hero(-5.2, 4.3, -0.5);
    ui.mission(r === 2 ? 'Hố hình chữ L sau trận lũ. Lấy đúng vật liệu để vá phẳng, không thừa không thiếu.' : 'Mặt đường sụt sau mưa lớn. Lấy vừa đủ vật liệu để trộn bê tông vá hố.', [['Xi măng : cát : đá', rt.join(' : ')], ['Kích thước hố', 'xem trên mặt đường'], ['Đơn vị', 'm³ (mét khối)']]);
    const st = names.map((t, i) => ui.stepper({ label: t, min: 0, max: 12, step: 0.5, val: 0, fmt: v => N(v) + ' m³', on: v => { const s = Math.cbrt(v) * 0.52; const a = piles[i].scale.x; tween(0.2, k => piles[i].scale.setScalar(Math.max(0.001, a + (s - a) * k))); } }));
    const btn = ui.goBtn('Trộn và đổ'); btn.enable(true); await btn.done; const x = st.map(s => s.val), tot = x[0] + x[1] + x[2]; sfx('go');
    for (let i = 0; i < 3; i++) if (x[i]) { const a = piles[i].position.clone(), s = piles[i].scale.x; await tween(0.45, k => { piles[i].position.set(a.x + (-2.2 - a.x) * k, Math.sin(k * 3.14) * 2 + k * 1.4, a.z + (-4.1 - a.z) * k); piles[i].scale.setScalar(Math.max(0.001, s * (1 - k * 0.9))); }); piles[i].visible = false; sfx('tap'); }
    await follow(mx, [[-2.2, -4.1], [-0.2, -3.75]], 0.6); const f = tot / V, top = Math.min(f, 1.25); const c = [x[0] / rt[0], x[1] / rt[1], x[2] / rt[2]], good = tot > 0 && Math.max(...c) - Math.min(...c) < 1e-6;
    const arm = M.box(new T.Group(), M.metal, 0, 0, 0, 0.35, 0.12, 2.2, 0.05); const ag = arm.parent; A(ag, -1.7, -2.4); ag.position.y = 0.6; if (tot) await tween(2, k => { p.userData.fill(vis * top * k + (f > 0.99 ? 0.02 : 0)); ui.hud(`Đã đổ <b>${N(Math.round(tot * k * 10) / 10)} m³</b>`); }, ease.lin); ag.removeFromParent();
    if (f > 1.02) { const o = p.userData.slab; o.scale.x = o.scale.y = 1.06; }
    if (!good && tot) { const y = Math.min(0.05, -vis + vis * top + 0.05) + (f > 1 ? vis * (top - 1) : 0); for (let i = 0; i < 6; i++) { let a = [(Math.random() - 0.5) * 2.4 - (pts.length > 4 ? 0.8 : 0), (Math.random() - 0.5) * 1.2]; for (let k = 0; k < 4; k++) { const b = [a[0] + (Math.random() - 0.5) * 1, a[1] + (Math.random() - 0.5) * 0.7]; const l = line(a, b, 0.05, 0x1f2629, 0.9, y); l.renderOrder = -2; a = b; } } }
    const cs = [0xffc02e, 0x3fc7b7].map(c => A(M.car(c), -12, 0)); const hx0 = Math.max(...pts.map(q => q[0])); const dip = f < 0.97 ? -Math.min(0.55, vis * (1 - f)) : f > 1.03 ? vis * (top - 1) : 0;
    let bump = false; await Promise.all(cs.map((o, i) => wait(i * 0.9).then(() => tween(2.6, k => { const X = -10 + 21 * k; o.position.x = X; const ins = Math.max(0, Math.min(1, (hx0 + 0.6 - Math.abs(X)) / 0.7)); o.position.y = dip * ins + (Math.abs(dip) > 0.05 ? Math.abs(Math.sin(X * 5)) * 0.08 * ins : 0); o.rotation.z = Math.abs(dip) > 0.05 && ins > 0 && ins < 1 ? Math.sign(X) * dip * 0.5 : 0; if (ins > 0 && !bump && Math.abs(dip) > 0.05) { bump = true; sfx('bad'); } }, ease.lin))));
    const exact = Math.abs(f - 1) < 1e-6; if (exact && good) burst(0, 0.5, 0, 24); const near = Math.abs(f - 1) <= 0.12;
    const stars = exact && good ? 3 : good && near ? 2 : good || exact ? 1 : 0;
    const head = exact && good ? 'Mặt đường phẳng và chắc. Xe chạy êm!' : exact ? 'Vừa đầy hố, nhưng trộn sai tỉ lệ nên bê tông nứt.' : `${f < 1 ? 'Chưa đầy hố, xe bị xóc' : 'Đổ thừa, mặt đường gồ lên'}: ${N(tot)} m³ thay vì ${N(V)} m³${good || !tot ? '.' : ', và sai tỉ lệ nên bị nứt.'}`;
    return { stars, head, why: why(`Diện tích: ${txt}`, `Độ sâu ${D} cm = ${N(D / 100)} m, thể tích ${S} × ${N(D / 100)} = <b>${N(V)} m³</b>`, `Tỉ lệ ${rt.join(' : ')} có ${parts} phần, mỗi phần ${N(V)} ÷ ${parts} = ${N(V / parts)} m³`, `Xi măng <b>${N(ans[0])}</b>, cát <b>${N(ans[1])}</b>, đá <b>${N(ans[2])}</b> m³`) };
  },
};

// ============ 13–14 · BIỂN: thợ lặn gỡ lưới (hàm bậc nhất, tối ưu) ============
const dive = {
  id: 'dive', name: 'Thợ lặn gỡ lưới', kind: 'Hàm bậc nhất và tối ưu', real: 'Càng sâu, áp suất càng lớn nên thợ lặn tốn khí nhanh hơn, đúng như công thức này. Thợ lặn thật còn phải tính thời gian ngoi lên từ từ để cơ thể kịp thích nghi.',
  tip: 'Ở độ sâu d mét, mỗi phút tốn 20 + 2 × d lít khí. Nhân với số phút ở từng chỗ, rồi tìm nhóm chỗ cứu được nhiều con nhất mà tổng khí không vượt mức cho phép.',
  async run(r, ui) {
    const n = 3 + r, keepL = [200, 300, 400][r]; let S, cap, best, tie;
    const val = m => S.reduce((a, s, i) => (m >> i) & 1 ? [a[0] + s.c, a[1] + s.k] : a, [0, 0]);
    for (;;) { S = Array.from({ length: n }, () => { const d = pick([10, 20, 30, 40]), m = pick(d === 40 ? [5] : d === 30 ? [5, 10] : [5, 10, 15]); return { d, m, k: int(1, 4), c: (20 + 2 * d) * m }; }); if (new Set(S.map(s => s.d + '-' + s.m)).size < n) continue; cap = pick([1000, 1200, 1400, 1600, 1800, 2000].slice(r, r + 4)); best = [-1, 0]; tie = 0; for (let m = 0; m < 1 << n; m++) { const [c, k] = val(m); if (c > cap) continue; if (k > best[1]) { best = [m, k]; tie = 0; } else if (k === best[1]) tie++; } const [c] = val(best[0]); if (tie || best[0] === (1 << n) - 1 || c < cap * 0.8) continue; let q = cap, gk = 0; [...S].sort((a, b) => b.k - a.k).forEach(s => { if (s.c <= q) { q -= s.c; gk += s.k; } }); if (gk < best[1] || Math.random() < 0.02) break; }
    E.sol = S.map((_, i) => (best[0] >> i) & 1); M.U.deep.value = 1; const X = { 3: [-4, 0.6, 4.3], 4: [-4.6, -1.3, 2, 4.9], 5: [-5.2, -2.5, 0.2, 2.8, 5.3] }[n]; const order = S.map((s, i) => i).sort(() => Math.random() - 0.5); const pos = []; order.forEach((i, j) => (pos[i] = [X[j], 3.1 - (S[i].d / 10) * 1.72 + 0.2]));
    [10, 20, 30, 40].forEach(d => { const z = 3.3 - (d / 10) * 1.72; dashed([-6.6, z], [6.6, z], 0.035, 0xbff5ee, 0.35, 0.03); label('sâu ' + d + ' m', -6.1, 0, z - 0.28, 'soft depth'); });
    const bo = A(M.boat(), 0, 4.1, 0); bo.scale.setScalar(1.15); bo.position.y = 0.3; E.tickers.push(Water.floater(bo, { push: 16, spring: 5, size: 0.9 }));
    const site = S.map((s, i) => {
      const [x, z] = pos[i], an = [], n = net(x, z);
      for (let k = 0; k < s.k; k++) {
        const a = i % 2 ? M.fish(M.PAL[(i + k) % 5], 0.68) : M.turtle(0.5, [0x3da85a, 0x2f9c8f, 0x7aa53a, 0x3da85a][k]), q = (k / s.k) * 6.28 + i, r = s.k > 1 ? 0.46 : 0; a.userData.tick = null;
        A(a, x + Math.cos(q) * r, z + Math.sin(q) * r * 0.85, i + k * 1.3); a.position.y = 0.12; const fl = Water.floater(a, { push: 15, spring: 20, size: 0.32, yaw: 9 }); let ph = k * 2; const st = { free: false }; E.tickers.push((t, dt) => { if (st.free) return; fl(t, dt); ph += dt * 3.2; a.userData.flap(ph, 0.5); }); an.push([a, st]);
      }
      const rg = M.ring(1.22, 0.12, 0xffd43b, 0, 0.05); A(rg, x, z); const lb = label(`<b>${s.k} con</b><br>sâu ${s.d} m · ${s.m} phút`, x, 0, z + 1.2, 'two'); return { an, n, rg, lb };
    });
    ui.mission('Lưới ma quấn sinh vật biển. Chọn những chỗ thợ lặn sẽ gỡ trong một lần lặn để cứu được nhiều con nhất.', [['Tốn khí ở mặt nước', '20 lít/phút'], ['Mỗi 10 m sâu thêm', '+20 lít/phút'], ['Bình khí', N(cap + keepL) + ' lít'], ['Phải chừa để lên bờ', keepL + ' lít']]);
    const on = new Set(); E.pos = pos; ui.note('Chạm vào từng lưới để chọn hoặc bỏ.'); const btn = ui.goBtn('Lặn xuống');
    E.input = { down(p) {
      const q = nearest(pos.map(([x, z], i) => ({ x, z, i })), p, 1.3); if (!q) return; const a = on.has(q.i) ? 0 : 1; a ? on.add(q.i) : on.delete(q.i); sfx(a ? 'tap' : 'off');
      const g = site[q.i].rg, o = g.material.opacity; tween(0.35, k => { g.material.opacity = Math.max(0, Math.min(1, o + (a - o) * k)); g.scale.setScalar(a ? 1.35 - 0.35 * k : 1); }, ease.back); btn.enable(on.size > 0);
    } };
    await btn.done; E.input = null; sfx('go');
    // Thợ lặn và robot nhảy xuống nước, bơi bằng lực đẩy thật; robot bám theo và kéo lưới đã gỡ về thuyền
    const dive = (o, x, big) => { o.position.set(x, 1.4, 3.5); Water.splash(x, 3.3, big, 0.5); sfx('water'); };
    const dv = A(M.diver(), 0, 3.4, Math.PI / 2); dv.userData.tick = null; dive(dv, -0.5, 1.1); const db = swimmer(dv, { speed: 3.4, accel: 7, y: 1.2 });
    const bot = hero(0.7, 3.6, Math.PI / 2, 2); dive(bot, 0.9, 0.9); const rb = swimmer(bot, { speed: 3.7, accel: 5.5, turn: 4, y: 1.55, wake: 0.09 }); setBubbles(dv); setBubbles(bot);
    const follow = { on: true }; E.tickers.push(() => { if (!follow.on) return; const c = Math.cos(dv.rotation.y), s = Math.sin(dv.rotation.y); rb.tx = dv.position.x - c * 1.1 + s * 0.9; rb.tz = dv.position.z + s * 1.1 + c * 0.9; });
    let air = cap, saved = 0, stop = null; const seq = [...on].sort((a, b) => S[b].d - S[a].d), hudAir = v => ui.hud(`Khí được dùng còn <b>${N(Math.round(v))} lít</b>`); hudAir(air);
    for (const i of seq) {
      const [x, z] = pos[i], me = site[i]; await db.go(x - 0.35, z + 0.85, 0.35); db.tz = z + 0.6; const c = S[i].c, can = Math.min(1, air / c), a0 = air;
      await tween(1.5 * can, k => { hudAir(a0 - c * can * k); me.n.shake = 26 * Math.sin(k * 3.14); }, ease.lin); me.n.shake = 0; air -= c * can; if (can < 1) { stop = i; break; }
      saved += S[i].k; me.rg.visible = false; me.lb.remove(); me.n.release(bot); Water.splash(x, z, 0.9, 0.5); burst(x, 0.5, z, 12, true); sfx('land');
      me.an.forEach(([a, st], k) => { st.free = true; const v = Math.random() * 6.28, f = swimmer(a, { speed: i % 2 ? 3 : 1.9, accel: i % 2 ? 8 : 4, turn: 4, y: 0.35, wake: 0.035 }); f.y = 0.45; const roam = () => { const w = v + (Math.random() - 0.5) * 1.6; f.go(Math.max(-9, Math.min(9, a.position.x + Math.cos(w) * 4)), Math.max(-6, Math.min(6.5, a.position.z + Math.sin(w) * 3)), 0.8).then(roam); }; roam(); });
      await wait(0.35);
    }
    if (stop !== null) sfx('bad'); await db.go(-0.5, 3.5, 0.5); follow.on = false; await rb.go(1.1, 3.5, 0.7); seq.forEach(i => { const n = site[i].n; if (n.cut) tween(1.1, k => { n.fade = 1 - 0.85 * k; n.mesh.material.opacity = 0.9 * (1 - k); }); });
    const used = seq.reduce((s, i) => s + S[i].c, 0), o = best[1] - saved, bs = S.map((s, i) => i).filter(i => E.sol[i]); const f = i => `${S[i].k} con ở ${S[i].d} m: (20 + 2 × ${S[i].d}) × ${S[i].m} = ${N(S[i].c)} lít`;
    if (stop !== null || o) bs.forEach(i => { const g = M.ring(1.36, 0.1, 0x4be3c5, 1, 0.06); A(g, ...pos[i]); });
    const w = why(...S.map((_, i) => f(i)), `Được dùng ${N(cap)} lít. Tốt nhất: ${bs.map(i => N(S[i].c)).join(' + ')} = ${N(val(best[0])[0])} lít, cứu <b>${best[1]} con</b>`);
    if (stop !== null) return { stars: 0, head: `Kế hoạch cần ${N(used)} lít nhưng chỉ được dùng ${N(cap)} lít. Thợ lặn phải lên sớm.`, why: w };
    return { stars: o === 0 ? 3 : o === 1 ? 2 : 1, head: o === 0 ? `Cứu được ${saved} con, nhiều nhất có thể!` : `Cứu được ${saved} con. Với cùng bình khí có thể cứu ${best[1]} con.`, why: w };
  },
};
function setBubbles(o) { const m = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.05 }), g = new T.Group(); E.active.root.add(g); const b = Array.from({ length: 12 }, (_, i) => { const q = new T.Mesh(sGeo, m); q.scale.setScalar(1 + (i % 3) * 0.7); g.add(q); return [q, i / 12, new T.Vector3()]; }); E.tickers.push(t => b.forEach(([q, k, p]) => { const u = (t * 0.7 + k) % 1; if (u < 0.05) p.set(o.position.x + Math.sin(k * 40) * 0.2, o.position.y, o.position.z + Math.cos(k * 30) * 0.2); q.position.set(p.x + Math.sin(t * 3 + k * 20) * 0.08, p.y + u * 3, p.z); q.visible = u > 0.05; })); }

// ============ 15+ · TRỜI: thả dù (lượng giác, vectơ) ============
const airdrop = {
  id: 'airdrop', name: 'Thả dù cứu trợ', kind: 'Lượng giác và vectơ', real: 'Màn này coi như dù mở ngay và trôi đúng theo gió. Ngoài đời gió đổi theo độ cao, nên tổ bay đo gió ở nhiều tầng rồi mới tính.',
  tip: 'Thời gian rơi = độ cao ÷ tốc độ rơi. Quãng trôi = tốc độ gió × thời gian rơi. Tách quãng trôi: phần đông–tây nhân cos góc, phần bắc–nam nhân sin góc. Thả ngược hướng gió một đoạn bằng quãng trôi.',
  async run(r, ui) {
    const U = 50, vd = 5, sx = pick([1, -1]), sy = pick([1, -1]); let w, th, alts = [200, 300, 400], alt;
    if (r === 0) { w = pick([3, 4, 5]); th = 0; alt = pick([200, 300, 400].filter(a => (a / vd) * w >= 160)); } else if (r === 1) { th = pick([37, 53, 30]); w = pick([4, 5]); alt = pick([200, 300]); } else { th = pick([37, 30]); w = 5; alt = pick(alts); }
    const [cs, sn] = { 0: [1, 0], 37: [0.8, 0.6], 53: [0.6, 0.8], 30: [0.87, 0.5] }[th]; const drift = a => { const L = (a / vd) * w; return [sx * L * cs, -sy * L * sn]; };
    const D = drift(alt), tg = [Math.round(D[0] / U / 2 + (Math.random() - 0.5)), Math.max(-3.4, Math.min(3.4, D[1] / U / 2 + (Math.random() - 0.5) * 0.6))]; tg[1] = Math.round(tg[1] * 5) / 5; const W = 6.6, H = 4.8; E.area = [13.8, 11]; E.sol = { p: [tg[0] - D[0] / U, tg[1] - D[1] / U], alt };
    gridLines(6, 4, 0xffffff, 99, 0.34); label('Mỗi ô là 50 m', -4.8, 0, 4.6, 'soft'); label('Bắc', 0, 0, -4.7, 'soft'); label('Đông', 6.3, 0, 0, 'soft');
    helipad(...tg); A(M.house(0xf2553d, undefined, 0.6), tg[0] + 1.15, tg[1] - 0.8, 0.2); A(M.house(0x5a8bff, undefined, 0.55), tg[0] - 1.1, tg[1] - 0.9, -0.2); label('Làng bị lũ cô lập', tg[0], 0, tg[1] + 1.3, 'goal');
    const dir = [sx * cs, -sy * sn]; wind(dir); const storms = [];
    if (r === 2) alts.filter(a => a !== alt).forEach(a => { const q = drift(a), p = [tg[0] - q[0] / U, tg[1] - q[1] / U]; storms.push(p); A(M.storm(0.95), ...p); });
    const ang = th ? `lệch ${th}° về phía ${sy > 0 ? 'bắc' : 'nam'}` : 'thổi thẳng'; ui.mission(r === 2 ? 'Hai ổ giông chắn đường bay. Chọn độ cao và điểm thả sao cho tránh giông mà hàng vẫn rơi đúng làng.' : 'Nước lũ cô lập ngôi làng. Dù sẽ trôi theo gió, vậy phải thả hàng ở đâu để rơi trúng vòng tròn?',
      [...(r < 2 ? [['Độ cao máy bay', alt + ' m']] : []), ['Dù rơi xuống', vd + ' m mỗi giây'], ['Gió', `${w} m/s về hướng ${sx > 0 ? 'đông' : 'tây'}`], ...(th ? [['Góc gió', ang], [`cos ${th}° và sin ${th}°`, `${N(cs)} và ${N(sn)}`]] : [])]);
    ui.compass(Math.atan2(dir[1], dir[0]), w + ' m/s');
    let al = alt; if (r === 2) { al = 300; ui.choice({ label: 'Độ cao', items: alts.map(a => [a, a + ' m']), val: 300, on: v => (al = v) }); }
    let at = [tg[0], tg[1]]; const mk = new T.Group(); mk.add(M.ring(0.5, 0.1, 0xffd43b, 1, 0.07), M.flat(1.3, 0.05, 0xffd43b, 1, 0.07), M.flat(0.05, 1.3, 0xffd43b, 1, 0.071)); A(mk, ...at); const lb = label('', 0, 0, 0, 'goal'); lb.at = mk; lb.p.set(0, 0, -0.95);
    const show = () => { mk.position.set(at[0], 0, at[1]); const e = Math.round((at[0] - tg[0]) * U), n = Math.round((tg[1] - at[1]) * U); const a = []; if (e) a.push(`${Math.abs(e)} m ${e > 0 ? 'đông' : 'tây'}`); if (n) a.push(`${Math.abs(n)} m ${n > 0 ? 'bắc' : 'nam'}`); lb.set(a.length ? 'Cách làng ' + a.join(', ') : 'Kéo điểm thả đi'); }; show();
    const mv = p => { at = [Math.max(-W, Math.min(W, tg[0] + Math.round((p.x - tg[0]) * 5) / 5)), Math.max(-H, Math.min(H, tg[1] + Math.round((p.z - tg[1]) * 5) / 5))]; show(); }; E.input = { down: mv, move: mv }; ui.nudge((dx, dz) => mv({ x: at[0] + dx / 5, z: at[1] + dz / 5 }));
    await ui.go('Thả hàng'); E.input = null; sfx('go'); const T1 = al / vd, dd = drift(al); const calc = why(`Thời gian rơi: ${alt} ÷ ${vd} = ${alt / vd} giây`, `Dù trôi: ${w} × ${alt / vd} = ${(alt / vd) * w} m theo hướng gió`, ...(th ? [`Phần đông–tây: ${(alt / vd) * w} × ${N(cs)} = ${N((alt / vd) * w * cs)} m; phần bắc–nam: ${(alt / vd) * w} × ${N(sn)} = ${N((alt / vd) * w * sn)} m`] : []), `Thả cách làng <b>${N(Math.abs(D[0]))} m về phía ${sx > 0 ? 'tây' : 'đông'}</b>${th ? ` và <b>${N(Math.abs(D[1]))} m về phía ${sy > 0 ? 'nam' : 'bắc'}</b>` : ''}`, ...(r === 2 ? [`Hai độ cao còn lại đều phải thả ngay trong ổ giông, nên chọn <b>${alt} m</b>`] : []));
    const pl = A(M.plane(), -11, at[1]); pl.scale.setScalar(0.8); pl.position.y = 5; const wing = M.hero(1.8); wing.position.set(-2.6, 0, 1.9); pl.add(wing); E.tickers.push(wing.userData.tick); if (storms.some(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.9)) { const s = storms.find(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.9); await follow(pl, [[-11, at[1]], [s[0] - 2.6, at[1]], [s[0] - 3.4, at[1] - 3], [-11, at[1] - 4]], 2.6, (q, L) => (pl.rotation.x = q / L > 0.5 ? -0.4 : 0)); sfx('bad'); return { stars: 0, head: 'Điểm thả nằm trong ổ giông, máy bay phải quay về.', why: calc }; }
    let out = false; const pass = follow(pl, [[-11, at[1]], [12, at[1]]], 3.4, null, ease.lin); await wait(((at[0] + 11) / 23) * 3.4); sfx('drop'); mk.visible = false; lb.remove(); const c = A(M.crate(), ...at), ch = M.chute(); ch.position.y = 0.5; c.add(ch); pop(ch, 0.5); const h0 = 2.2 + al / 200; const sh = M.disc(0.4, 0x000000, 0.25, 0.05); A(sh, ...at);
    const trail = []; await tween(3.6, k => { c.position.set(at[0] + (dd[0] / U) * k, h0 * (1 - k), at[1] + (dd[1] / U) * k); sh.position.set(c.position.x, 0.05, c.position.z); c.rotation.z = Math.sin(k * 14) * 0.12 * (1 - k); c.scale.setScalar(1 + (1 - k) * 0.35); ui.hud(`Rơi được <b>${Math.round(T1 * k)} giây</b>`); const n = Math.floor(k * 16); if (n > trail.length) { const d = M.disc(0.07, 0xffffff, 0.9, 0.05); A(d, c.position.x, c.position.z); trail.push(d); } }, ease.lin); sfx('land'); tween(0.8, k => { ch.scale.set(1, Math.max(0.05, 1 - k), 1); ch.position.x = k * 0.7; });
    const e = Math.hypot(c.position.x - tg[0], c.position.z - tg[1]) * U, stars = e <= 15 ? 3 : e <= 40 ? 2 : e <= 90 ? 1 : 0; if (stars === 3) burst(tg[0], 0.6, tg[1], 24); await wait(0.7);
    return { stars, head: stars === 3 ? 'Trúng ngay vòng tròn!' : `Hàng rơi cách làng ${Math.round(e)} m.`, why: calc };
  },
};

// ============ 15+ · ĐẤT: tốc độ an toàn khi mưa (hàm bậc hai) ============
const brake = {
  id: 'brake', name: 'Tốc độ khi trời mưa', kind: 'Hàm bậc hai', real: 'Gia tốc phanh trong màn này là mức điển hình cho đường khô và đường ướt. Ngoài đời nó còn tùy lốp xe, tải trọng và mặt đường.',
  tip: 'Trước khi phanh, xe vẫn chạy thêm v × t mét. Khi phanh, xe trượt thêm v² ÷ (2a) mét. Tìm v lớn nhất để tổng hai đoạn không vượt quá tầm nhìn.',
  async run(r, ui) {
    const c = [{ a: 8, t: 1, vs: [12, 16, 20], n: 'khô ráo' }, { a: 5, t: 1, vs: [10, 13, 15, 17], n: 'ướt mưa' }, { a: 4, t: 1.5, vs: [8, 10, 12, 14], n: 'trơn, xuống dốc' }][r], v0 = pick(c.vs), f = v => v * c.t + (v * v) / (2 * c.a), S = Math.ceil(f(v0)) + (Math.ceil(f(v0)) + 1 < f(v0 + 1) ? 1 : 0); E.sol = v0; const K = 0.19, x0 = -5.2, X = m => x0 + m * K; E.area = [13.8, 9.5]; M.U.wet.value = r ? 1 : 0;
    const rd = A(M.road(40, 4.6)); if (r) { rd.children[0].material.roughness = 0.18; rd.children[0].material.color.setHex(0x4f575e); } for (let m = 0; m <= 50; m += 10) { line([X(m), 2.6], [X(m), 3], 0.06, 0xffffff, 0.9, 0.06); label(m + ' m', X(m), 0, 3.3, 'soft'); }
    [[-4.5, -3.8, 0], [-1.5, -4, 1], [2.4, -3.7, 2], [5.4, -4, 3], [-6, 4.6, 1], [6, 4.7, 2]].forEach(([x, z, i]) => A(M.tree(1.05, i), x, z)); const lg = A(M.log(3.6), X(S) + 0.4, 0.3, 0.15); label('Cây đổ', X(S) + 0.5, 0.8, -2.2, 'bad'); line([X(0), -2.62], [X(S), -2.62], 0.08, 0xffd43b, 1, 0.06); label(`Tầm nhìn <b>${S} m</b>`, X(S / 2), 0, -2.62, 'goal'); if (r) rain();
    const cr = A(M.car(0xffc02e), x0 - 1.1, 1.1); ui.mission(r === 0 ? 'Khúc cua che khuất tầm nhìn. Đặt tốc độ tối đa để tài xế thấy cây đổ vẫn dừng kịp, mà xe không phải chạy quá chậm.' : r === 1 ? 'Trời mưa, đường ướt nên phanh kém hơn. Đặt lại tốc độ an toàn cao nhất.' : 'Mưa to, đường dốc và tài xế phản ứng chậm hơn. Tốc độ an toàn cao nhất là bao nhiêu?', [['Mặt đường', c.n], ['Tài xế kịp đạp phanh sau', N(c.t) + ' giây'], ['Phanh làm giảm', c.a + ' m/s mỗi giây'], ['Tầm nhìn', S + ' m']]);
    const s = ui.slider({ label: 'Tốc độ tối đa', min: 5, max: 25, step: 1, val: 5, fmt: v => `${v} m/s <small>= ${N(v * 3.6)} km/h</small>` }); await ui.go('Cho xe chạy'); const v = s.val, d1 = v * c.t, d2 = (v * v) / (2 * c.a), tot = d1 + d2, hit = tot > S + 1e-9; sfx('go');
    await tween(0.7, k => (cr.position.x = -12 + (x0 - 1.1 + 12) * k), ease.lin); const a = M.flat(1, 1.5, 0x4da3ff, 0.55, 0.05), b = M.flat(1, 1.5, 0xff5a4a, 0.55, 0.05); A(a, 0, 1.1); A(b, 0, 1.1); const put = (m, p, q) => { m.scale.x = Math.max(0.001, (q - p) * K); m.position.x = X((p + q) / 2); }; put(a, 0, 0); put(b, 0, 0); const slow = 1.25, end = Math.min(tot, S);
    const at = t => { t = Math.min(t, c.t + v / c.a); return t <= c.t ? v * t : d1 + v * (t - c.t) - (c.a * (t - c.t) ** 2) / 2; }; const TT = c.t + v / c.a; let done = false; await tween(TT * slow, k => { if (done) return; const q = k * TT, m = Math.min(at(q), S); cr.position.x = X(m) - 1.1; put(a, 0, Math.min(m, d1)); if (m > d1) put(b, d1, m); cr.rotation.z = q > c.t ? -0.05 : 0; ui.hud(`${q < c.t ? 'Đang phản ứng' : 'Đang phanh'}: <b>${Math.round(m)} m</b>`); if (hit && m >= S) { done = true; sfx('bad'); burst(X(S), 0.6, 1.1, 18); const p0 = cr.position.x; tween(0.5, z => { cr.position.x = p0 - 0.6 * z; cr.rotation.y = 0.25 * z; lg.rotation.y = 0.15 + 0.3 * z; }, ease.out); } }, ease.lin); cr.rotation.z = 0; await wait(0.8);
    const w = why(`Quãng dừng: ${N(c.t)}v + v² ÷ ${2 * c.a} ≤ ${S}`, `Thử v = ${v0}: ${N(c.t * v0)} + ${N((v0 * v0) / (2 * c.a))} = ${N(f(v0))} m, dừng kịp`, `Thử v = ${v0 + 1}: ${N(c.t * (v0 + 1))} + ${N((v0 + 1) ** 2 / (2 * c.a))} = ${N(f(v0 + 1))} m, quá ${S} m`, `Nhanh nhất là <b>${v0} m/s</b>, tức ${N(v0 * 3.6)} km/h`); if (!hit && v === v0) burst(cr.position.x, 1, 1.1, 20);
    return { stars: hit ? 0 : v === v0 ? 3 : v >= v0 - 2 ? 2 : 1, head: hit ? `Xe cần ${N(tot)} m để dừng, nhưng chỉ nhìn thấy trước ${S} m.` : v === v0 ? `Dừng kịp, còn cách ${N(S - tot)} m. Không thể nhanh hơn!` : `An toàn, nhưng xe còn chạy nhanh hơn được ${v0 - v} m/s nữa.`, why: w };
  },
};
function rain() { const n = 260, g = new T.InstancedMesh(new T.BoxGeometry(0.02, 0.6, 0.02), new T.MeshBasicMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.5 }), n), o = new T.Object3D(), P = Array.from({ length: n }, () => [(Math.random() - 0.5) * 24, Math.random(), (Math.random() - 0.5) * 18]); g.frustumCulled = false; E.active.root.add(g); E.tickers.push(t => { P.forEach((p, i) => { const u = (p[1] + t * 1.5) % 1; o.position.set(p[0] - u * 0.8, 9 * (1 - u), p[2]); o.rotation.z = -0.09; o.updateMatrix(); g.setMatrixAt(i, o.matrix); }); g.instanceMatrix.needsUpdate = true; }); }

// ============ 15+ · BIỂN: tàu vào cảng (hàm số lượng giác) ============
const harbor = {
  id: 'harbor', name: 'Tàu vào cảng', kind: 'Hàm số lượng giác', real: 'Thủy triều thật có chu kỳ khoảng 12 giờ 25 phút và mỗi ngày mỗi khác. Màn này làm tròn thành 12 giờ.',
  tip: 'Tàu qua được bãi cạn khi độ sâu ≥ mớn nước + khoảng an toàn. Giải bất phương trình cos(…) ≥ số đó. Nhớ: cos 30° ≈ 0,87; cos 60° = 0,5; cos 90° = 0. Mỗi giờ ứng với góc 30°.',
  async run(r, ui) {
    const Tt = pick([11, 12, 13]), Am = 2, m = pick([3, 4]), dl = r === 0 ? pick([2, 3]) : pick([2, 3, 4]), need = m + Am * { 2: 0.5, 3: 0, 4: -0.5 }[dl], safe = r === 0 ? 0 : 0.5, draft = need - safe, h = t => m + Am * Math.cos((Math.PI / 6) * (t - Tt)), t0 = Tt - dl; E.sol = { t: t0, d: 2 * dl }; M.U.harbor.value = 1; E.area = [13.8, 9.5]; const tide = t => { M.U.tide.value = -0.05 + (h(t) - need) * 0.75; }; let now = Tt - 6; tide(now); hide('sea', true);
    const sp = A(M.ship(), -5.2, 0, 0); sp.scale.setScalar(0.85); const fl = () => { sp.position.y = 0.0 + 0.04 * Math.sin(E.time * 1.5); }; E.tickers.push(fl); const by = [[-2.2, 1.9], [-2.2, -1.9], [2.2, 1.9], [2.2, -1.9]].map(([x, z], i) => A(M.buoy(i % 2 ? 0x35b36a : 0xf2553d), x, z)); E.tickers.push(t => by.forEach((b, i) => (b.position.y = 0.05 * Math.sin(t * 2 + i))));
    A(boxAt(2.2, 0.5, 1.5, 0xb9c2c6), 5.4, -2.3); const kr = new T.Group(); M.box(kr, M.toy(0xffb81f), 0, 1.3, 0.3, 0.3, 0.25, 3, 0.06); M.box(kr, M.toy(0xf2553d), 0, 0.9, -0.7, 0.8, 0.9, 0.8, 0.1); A(kr, 5.4, -2.2); [[-5, -4], [0, -4.3], [3, 4], [-3, 4.2]].forEach(([x, z], i) => { A(M.tree(0.8, i), x, z); A(M.rock(0.4, i), x + 1.2, z + 0.4); }); label('Bãi cạn', 0, 0, 2.3, 'bad'); label('Bến cảng', 5.4, 0, -3.6, 'goal'); hero(3.2, -3.4, -Math.PI / 2, 1.7);
    ui.mission(r === 2 ? 'Tàu vào cảng dỡ hàng rồi phải ra ngay trong cùng một con nước. Chọn giờ vào và số giờ dỡ hàng để dỡ được nhiều nhất.' : 'Bãi cạn chắn lối vào cảng, chỉ qua được khi triều đủ cao. Cho tàu vào sớm nhất có thể để hàng không bị trễ.', [['Độ sâu ở bãi cạn lúc t giờ', `h = ${m} + 2·cos(π/6·(t − ${Tt}))`], ['Mớn nước của tàu', N(draft) + ' m'], ...(safe ? [['Khoảng an toàn dưới đáy tàu', N(safe) + ' m']] : []), ['Cảng làm việc', '6 giờ đến 18 giờ']]);
    const clock = v => `${Math.floor(v)} giờ${v % 1 ? ' 30' : ''}`; const s = ui.slider({ label: 'Giờ vào', min: 6, max: 18, step: 0.5, val: 6, fmt: clock }); const q = r === 2 ? ui.stepper({ label: 'Dỡ hàng', min: 1, max: 10, step: 1, val: 1, fmt: v => v + ' giờ' }) : null; await ui.go('Vào cảng'); const t = s.val; sfx('go');
    const run = (a, b, d) => tween(d, k => { now = a + (b - a) * k; tide(now); ui.hud(`${clock(Math.floor(now * 2) / 2)} · sâu <b>${N(Math.round(h(now) * 10) / 10)} m</b>`); }, ease.lin); await run(now, t, 1.8); const okIn = h(t) >= need - 1e-6; const c = why(`Cần h ≥ ${N(draft)}${safe ? ` + ${N(safe)}` : ''} = ${N(need)} m`, `${m} + 2·cos(π/6·(t − ${Tt})) ≥ ${N(need)}, suy ra cos(…) ≥ ${N((need - m) / 2)}`, `Góc không quá ${dl * 30}°, tức lệch không quá ${dl} giờ so với đỉnh triều lúc ${Tt} giờ`, r === 2 ? `Vào lúc <b>${t0} giờ</b>, ra lúc ${Tt + dl} giờ, dỡ được <b>${2 * dl} giờ</b>` : `Sớm nhất là <b>${t0} giờ</b>`);
    const stuck = async (from, to) => { await moveTo(sp, to, 0, 0, 1.6); sfx('bad'); await tween(0.8, k => { sp.rotation.x = 0.16 * k; sp.rotation.z = Math.sin(k * 12) * 0.05 * (1 - k); }); burst(to + 1, 0.4, 0.4, 10, true); await wait(0.6); };
    if (!okIn) { await stuck(-5.2, -0.9); return { stars: 0, head: `Lúc ${clock(t)} bãi cạn chỉ sâu ${N(Math.round(h(t) * 100) / 100)} m, tàu cần ${N(need)} m nên mắc cạn.`, why: c }; }
    await moveTo(sp, 4.6, 0, 0, 2.6); sfx('land'); const late = t - t0; if (r < 2) { if (!late) burst(4.6, 0.8, 0, 22); await wait(0.5); return { stars: late <= 0 ? 3 : late <= 1 ? 2 : 1, head: late <= 0 ? `Vào cảng lúc ${clock(t)}, không thể sớm hơn!` : `Vào được, nhưng tàu đã chờ thừa ${N(late)} giờ.`, why: c }; }
    const te = t + q.val; await run(t, te, 1.8); await tween(0.6, k => (sp.rotation.y = Math.PI * k)); if (h(te) < need - 1e-6) { await stuck(4.6, 0.9); return { stars: 0, head: `Lúc ${clock(te)} nước chỉ còn ${N(Math.round(h(te) * 100) / 100)} m, tàu mắc cạn khi ra.`, why: c }; } await moveTo(sp, -5.4, 0, 0, 2.6); const o = 2 * dl - q.val; if (!o) burst(-4.6, 0.8, 0, 22); return { stars: o === 0 ? 3 : o <= 1 ? 2 : 1, head: o === 0 ? `Dỡ được trọn ${q.val} giờ mà vẫn kịp ra khơi!` : `Ra kịp, nhưng còn dỡ thêm được ${o} giờ nữa.`, why: c };
  },
};
function hide(n, h) { E.worlds[n].decor.visible = !h; }

export const BANDS = [{ id: 'a', name: '11–12 tuổi' }, { id: 'b', name: '13–14 tuổi' }, { id: 'c', name: '15 tuổi trở lên' }];
export const WORLDS = [{ id: 'sky', name: 'Trên trời' }, { id: 'land', name: 'Mặt đường' }, { id: 'sea', name: 'Dưới biển' }];
export const GAMES = [{ sky: drone, land: ambu, sea: tank }, { sky: relay, land: patch, sea: dive }, { sky: airdrop, land: brake, sea: harbor }];
