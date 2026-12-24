// Map trên trời: phi công cứu trợ. Cất cánh khi lực nâng thắng trọng lượng, giữ thăng bằng quanh cánh, thả hàng rơi theo quán tính.
import { T, E, Water, wait, label, burst, sfx } from './engine.js';
import * as M from './models.js';
import { pick, N, why, add, side, terrain, robot, seg, tube, gust, sprayer, winds, RIV, MX, Q, S } from './stage.js';

/* mode: load chọn số kiện · speed chọn tốc độ · wing chọn cánh · bal chia hai khoang · drop chọn điểm thả */
const LV = [
  { t: 'Chuyến hàng đầu tiên', mode: 'load', given: 1, msg: 'Làng trên đảo cần càng nhiều hàng càng tốt. Chất tối đa số kiện mà máy bay vẫn cất cánh được.' },
  { t: 'Thả hàng xuống đảo', mode: 'drop', given: 1, msg: 'Kiện hàng vẫn lao tới trước theo máy bay khi rơi. Phải thả từ trước khi tới đảo bao xa?' },
  { t: 'Hai khoang hàng', mode: 'bal', msg: 'Khoang trước và khoang sau cách cánh không bằng nhau. Chia kiện sao cho máy bay không chúi, không ngóc.' },
  { t: 'Trùm: Đường băng nóng', boss: 1, mode: 'load', msg: 'Lần này bạn phải tự tính lực nâng từ tốc độ. Tốc độ gấp đôi thì lực nâng gấp bốn.' },
  { t: 'Rơi bao lâu?', mode: 'drop', msg: 'Không ai cho sẵn thời gian rơi. Tính nó từ độ cao, rồi tìm chỗ thả.' },
  { t: 'Kéo ga đúng lúc', mode: 'speed', msg: 'Chậm quá thì rơi xuống vực, nhanh quá thì nổ lốp. Chọn tốc độ cất cánh vừa đủ.' },
  { t: 'Chia hàng tối đa', mode: 'bal', max: 1, msg: 'Chở càng nhiều càng tốt, nhưng phải vừa đủ nhẹ để bay vừa cân bằng hai khoang.' },
  { t: 'Trùm: Thả trong gió', boss: 1, mode: 'drop', wind: 1, msg: 'Gió thổi xuôi đẩy kiện hàng bay xa thêm trong suốt lúc rơi. Tính cả hai quãng đường.' },
  { t: 'Mua cánh mới', mode: 'wing', msg: 'Cánh rộng nâng khỏe hơn nhưng cũng nặng và đắt hơn. Mua cánh nhỏ nhất mà vẫn bay được.' },
  { t: 'Cất cánh ngược gió', mode: 'speed', wind: 1, msg: 'Gió thổi ngược giúp cánh có thêm tốc độ so với không khí. Bánh xe cần chạy nhanh bao nhiêu?' },
  { t: 'Chuyến bay ngược gió', mode: 'bal', max: 1, wind: 1, msg: 'Gió ngược làm tăng lực nâng. Tính xem chở thêm được bao nhiêu kiện, rồi chia đều sức nặng.' },
  { t: 'Trùm: Mắt bão', boss: 1, mode: 'drop', wind: -1, msg: 'Gió ngược vừa làm máy bay chậm lại, vừa thổi kiện hàng lùi về. Thả đúng một lần để mở đường xuống mặt đất.' },
];
const CR = 5; // mỗi kiện nặng 5 kN

export const pilot = {
  id: 'sky', name: 'Phi công cứu trợ', kind: 'Lực nâng, thăng bằng, rơi tự do', levels: LV,
  tip: 'Lực nâng tăng theo bình phương tốc độ: nhanh gấp 3 lần thì nâng gấp 9. Máy bay cất cánh khi lực nâng lớn hơn trọng lượng. Thăng bằng khi sức nặng × khoảng cách hai bên bằng nhau. Vật rơi t giây thì xuống được khoảng 5 × t² mét, còn quãng bay ngang là tốc độ × thời gian.',
  real: 'Phi công thật cũng tính tải, trọng tâm và tốc độ cất cánh trước mỗi chuyến bay, có trừ hao cho trời nóng và đường băng ướt. Màn này coi lực nâng chỉ phụ thuộc tốc độ, diện tích cánh, và bỏ qua lực cản lên kiện hàng.',
  run(r, ui) { return LV[r].mode === 'drop' ? drop(LV[r], ui) : takeoff(LV[r], ui); },
};

function puffs(y0, y1, n = 9) { // mây trôi chậm phía sau
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, emissive: 0x9fb8c4, emissiveIntensity: 0.35 });
  for (let i = 0; i < n; i++) { const g = add(new T.Group()); for (let k = 0; k < 6; k++) { const o = new T.Mesh(M.ICO, m); o.position.set((k - 2.5) * 0.75, Math.sin(k * 2 + i) * 0.22, Math.cos(k * 3) * 0.4); o.scale.set(0.95 - Math.abs(k - 2.5) * 0.17, 0.6 - Math.abs(k - 2.5) * 0.11, 0.7); g.add(o); } const x0 = i * 4.1 - 16, y = y0 + ((i * 0.37) % 1) * (y1 - y0), v = 0.12 + (i % 3) * 0.06; g.position.set(0, y, -7 - (i % 4) * 2.5); g.scale.setScalar(0.8 + (i % 3) * 0.3); E.tickers.push(t => (g.position.x = ((x0 + t * v + 18) % 38) - 18)); }
}
function base(tilt, look, area, kind) { side(tilt, look, [0xaadcf0, 10, 70]).forEach(o => (o.visible = false)); const c = E.active.scene.children.includes(M.clouds) && M.clouds; if (c) { c.visible = false; const u = E.undo; E.undo = () => { u(); c.visible = true; }; } E.area = area; terrain(kind); gust.value = 0; }

// ===================== CẤT CÁNH =====================
async function takeoff(L, ui) {
  base(1.2, [0, 1.7, 0], [18.8, 11.6], 'cliff'); puffs(2.5, 6.5);
  // ---- đề bài: lực nâng = k × (tốc độ : 10)² ----
  const w = L.wind ? pick([5, 10]) : 0, d = pick([[2, 3], [3, 2], [2, 4], [4, 2], [3, 4], [4, 3]]); let v = pick([30, 40, 50]), k = pick([10, 12, 15]), empty, sol, vmin, vmax, per, vel = pick([40, 50]);
  const st = { n: 1, a: 1, b: 1, v: 30, s: 20 }, air = () => v + w, liftOf = u => k * (u / 10) ** 2; let W, facts, lift;
  const g = (a, b) => (b ? g(b, a % b) : a), q = g(d[0], d[1]), ra = d[1] / q, rb = d[0] / q; // tỉ lệ kiện trước : sau
  if (L.mode === 'load') { const n = pick([7, 8, 9, 10, 11, 12]); lift = liftOf(v); while (lift < n * CR + 40) { v += 10; lift = liftOf(v); } empty = lift - n * CR - pick([1, 2, 3]); sol = n; facts = [['Máy bay rỗng', N(empty) + ' kN'], ['Mỗi kiện hàng', CR + ' kN'], ...(L.given ? [['Lực nâng khi cất cánh', N(lift) + ' kN']] : [['Ở 10 m/s, cánh nâng', k + ' kN'], ['Tốc độ cất cánh', v + ' m/s']])]; }
  if (L.mode === 'bal') { const m = pick(ra + rb > 5 ? [1, 2] : ra + rb > 3 ? [2, 3] : [3, 4]); sol = [ra * m, rb * m]; const n = sol[0] + sol[1]; lift = liftOf(air()); while (lift < n * CR + 40) { v += 10; lift = liftOf(air()); } empty = L.max ? Math.round((lift - n * CR - 2) * 10) / 10 : Math.min(120, Math.round(lift * 0.5)); facts = [...(L.max ? [['Máy bay rỗng', N(empty) + ' kN'], ['Mỗi kiện hàng', CR + ' kN'], ['Ở 10 m/s, cánh nâng', k + ' kN'], ['Tốc độ cất cánh', v + ' m/s'], ...(w ? [['Gió ngược', w + ' m/s']] : [])] : [['Tổng số kiện phải chở', n]]), ['Khoang trước cách cánh', d[0] + ' m'], ['Khoang sau cách cánh', d[1] + ' m']]; }
  if (L.mode === 'speed') { const u = pick([40, 50, 60]) + w * 0; vmin = u - w; const n = pick([6, 8, 10]); W = liftOf(u) - 1; empty = W - n * CR; st.n = n; vmax = vmin + pick([14, 16, 18]); sol = vmin; facts = [['Máy bay và hàng', N(W) + ' kN'], ['Ở 10 m/s, cánh nâng', k + ' kN'], ...(w ? [['Gió ngược', w + ' m/s']] : []), ['Lốp chịu tối đa', vmax + ' m/s']]; }
  if (L.mode === 'wing') { per = pick([0.4, 0.5, 0.6]); const s = pick([24, 28, 32, 36, 40]); const each = per * (vel / 10) ** 2; empty = Math.round((s * (each - 0.5) - 1.5) * 10) / 10; v = vel; sol = s; st.n = 6; facts = [['Thân máy bay và hàng', N(empty) + ' kN'], ['Mỗi m² cánh nặng', '0,5 kN'], ['Ở 10 m/s, 1 m² nâng', N(per) + ' kN'], ['Tốc độ cất cánh', vel + ' m/s'], ['Giá cánh', '3 triệu/m²']]; }
  E.sol = sol;
  const calc = () => { const crates = L.mode === 'bal' ? st.a + st.b : st.n; const Wt = L.mode === 'speed' ? W : L.mode === 'wing' ? empty + 0.5 * st.s : empty + crates * CR; const Lf = L.mode === 'speed' ? liftOf(st.v + w) : L.mode === 'wing' ? per * st.s * (vel / 10) ** 2 : liftOf(air()); return { W: Wt, L: Lf, off: L.mode === 'bal' ? (st.a * d[0] - st.b * d[1]) / Math.max(1, crates) : 0 }; };
  // ---- cảnh ----
  const rw = add(M.road(26, 2.6)); rw.position.set(-8.4, 0.05, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const b = add(M.buoy(0xffc02e)); b.scale.setScalar(0.45); b.position.set(4.2 - i * 1.7, 0.06, s * 1.62); }
  const spray = sprayer(); winds(-1, 6, -1); gust.value = w ? 0.45 : 0.04; const bot = robot(2.6, 0.05, -2.6, 2.2);
  const ho = add(M.house(0x5a8bff, undefined, 1.5)); ho.position.set(-7.4, 0, -3.6); const pole = add(new T.Group()); M.cyl(pole, M.metal, 0, 0.8, 0, 0.04, 1.6); const sock = new T.Mesh(new T.ConeGeometry(0.2, 0.9, 16, 1, true), M.toy(0xff7a2f, { side: T.DoubleSide })); pole.add(sock); pole.position.set(0.4, 0, -2.5); E.tickers.push(t => { const a = Math.PI / 2 - (1 - Math.min(1, 0.25 + gust.value * 1.6)) * 1.1 + Math.sin(t * 6) * 0.05; sock.rotation.z = a; sock.position.set(-Math.sin(a) * 0.45, 1.55 + Math.cos(a) * 0.0 - (1 - Math.sin(a)) * 0.45, 0); });
  const pl = add(new T.Group()), body = M.plane(E.skin); pl.add(body); pl.scale.setScalar(0.92); const wheels = [[0.95, 0], [-0.25, 0.42], [-0.25, -0.42]].map(([x, z]) => { const p = new T.Group(); p.position.set(x, -0.62, z); pl.add(p); M.cyl(p, M.matte(0x1b2327), 0, 0, 0, 0.17, 0.13, Math.PI / 2); M.box(pl, M.metal, x, -0.42, z, 0.06, 0.36, 0.06, 0.02); return p; }); void wheels;
  const X0 = -5.6, GY = 0.05 + 0.79 * 0.92, s = { x: X0, y: GY, vx: 0, vy: 0, a: 0, w: 0, go: false, spin: 5, sp: 0, wet: false, burst: 0, air: false };
  E.tickers.push((t, dt) => { // quạt nhanh dần, thân rung nhẹ, giảm xóc
    s.spin += ((s.go && !s.wet ? 1 : 0.25) - s.sp) * 0; s.sp += ((s.go && !s.burst && !s.wet ? 1 : 0.16) - s.sp) * dt * 1.6; s.ph = (s.ph || 0) + dt * s.sp; body.userData.tick(s.ph);
    pl.position.set(s.x, s.y + (s.air ? 0 : Math.sin(t * 31) * 0.012 * (s.sp + s.vx * 0.3)), 0); pl.rotation.set(s.air ? Math.sin(t * 1.7) * 0.05 : 0, 0, s.a);
  });
  // thùng hàng: xếp cạnh máy bay, số lượng đổi theo lựa chọn
  const pool = Array.from({ length: 24 }, (_, i) => { const c = add(M.crate(M.PAL[i % 5])); c.scale.setScalar(0.62); c.visible = false; c.userData.y = 0; return c; });
  const layout = () => { let i = 0; const stack = (n, x) => { for (let j = 0; j < n && i < 24; j++, i++) { const c = pool[i]; if (!c.visible) c.userData.y = 1.6; c.visible = !s.go; c.position.x = x + (j % 3) * 0.44 - 0.44; c.position.z = 2.35; c.userData.h = 0.05 + Math.floor(j / 3) * 0.38; } }; if (L.mode === 'bal') { stack(st.a, X0 + 1.35); stack(st.b, X0 - 1.35); } else stack(Math.max(0, st.n), X0); for (; i < 24; i++) pool[i].visible = false; };
  E.tickers.push((t, dt) => pool.forEach(c => { c.userData.y *= Math.exp(-9 * dt); c.position.y = (c.userData.h || 0) + c.userData.y; }));
  if (L.mode === 'bal') { const A = label('', X0 + 1.35, -0.45, 2.6, 'goal'), B = label('', X0 - 1.35, -0.45, 2.6, 'goal'); E.tickers.push(() => { A.set(`trước ${st.a}`); B.set(`sau ${st.b}`); A.el.hidden = B.el.hidden = s.go; }); }
  let step = null; const phys = q => {
    if (!s.go) return; const c = calc(), over = (L.mode === 'speed' && st.v > vmax), vt = 4.6;
    if (s.burst) { s.vx *= 1 - 1.6 * q; s.a += (0.02 - s.a) * 3 * q; s.x += s.vx * q; if (s.x > 4.9) { s.vy -= 8 * q; s.y += s.vy * q; } if (s.y < RIV) splashIn(); return; }
    if (s.wet) { s.vy += ((RIV + 0.05 - s.y) * 12 - s.vy * 2.4) * q; s.vx *= 1 - 1.6 * q; s.y += s.vy * q; s.x += s.vx * q; s.a += (-0.12 - s.a) * 2 * q; return; }
    if (!s.air) { s.vx = Math.min(vt, s.vx + 2.5 * q); if (over && s.x > 1.2) { s.burst = 1; sfx('snap'); E.shake = 0.4; burst(s.x, 0.3, 0.5, 18); return; } if (s.x > 2.6 && c.L >= c.W) { s.air = true; s.vy = 0.25; } else if (s.x > 5.2) { s.air = true; s.vy = 0; } }
    else { const ok = c.L >= c.W, m = c.off; // mô men lệch làm ngóc hoặc chúi, ngóc quá thì mất lực nâng
      const want = ok ? 0.17 - m * 0.55 : -0.5; s.w += ((want - s.a) * 7 - s.w * 3.4) * q; s.a += s.w * q; const stall = Math.abs(s.a) > 0.62 ? 0 : 1, up = ok ? (c.L / c.W - 1) * 5 + 0.75 + s.a * 4.5 - s.vy * 0.9 : (c.L / c.W - 1) * 8 - 1.2; s.vy += (stall ? up : -5) * q; s.vx += (stall ? 0.35 : -1) * q; if (!stall) s.w -= 1.8 * q * Math.sign(1); }
    s.x += s.vx * q; s.y += s.air ? s.vy * q : 0; if (s.air && s.x < 4.6 && s.y < GY) { s.y = GY; s.vy = Math.max(0, s.vy); } if (s.y < RIV + 0.1) splashIn();
  };
  const splashIn = () => { if (s.wet) return; s.wet = true; s.burst = 0; Water.splash(s.x, 0, 2.6, 1.2); spray(s.x, 0, 46); sfx('water'); E.shake = 0.5; };
  let acc = 0; step = (t, dt) => { acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 120) { phys(1 / 120); acc -= 1 / 120; } }; E.tickers.push(step);
  const fl = label('', 0, 0, 0, ''), fw = label('', 0, 0, 0, 'bad'); E.tickers.push(() => { fl.el.hidden = fw.el.hidden = !s.go || s.wet || s.x > 9; const c = calc(); fl.p.set(s.x, s.y + 1.25, 0); fl.set(`nâng ${N(c.L * Math.min(1, (s.vx / 4.6) ** 2), 0)} kN`); fw.p.set(s.x, s.y - 1.15, 0); fw.set(`nặng ${N(c.W, 0)} kN`); });
  // ---- bảng điều khiển ----
  ui.mission(L.msg, facts);
  if (L.mode === 'load') ui.slider({ label: 'Số kiện hàng', min: 0, max: 20, step: 1, val: 1, fmt: v => `${v} <small>kiện</small>`, on: v => { st.n = v; layout(); } });
  if (L.mode === 'bal') [['a', 'Trước'], ['b', 'Sau']].forEach(([key, t]) => ui.slider({ label: t, mini: true, min: 0, max: 12, step: 1, val: 1, fmt: v => `${v} kiện`, on: v => { st[key] = v; layout(); } }));
  if (L.mode === 'speed') { ui.slider({ label: 'Tốc độ cất cánh', min: 20, max: 80, step: 1, val: 25, fmt: v => `${v} <small>m/s</small>`, on: v => { st.v = v; } }); layout(); }
  if (L.mode === 'wing') { ui.slider({ label: 'Diện tích cánh', min: 10, max: 60, step: 1, val: 16, fmt: v => `${v} <small>m² · ${v * 3} triệu</small>`, on: v => { st.s = v; body.children[2] && (body.wingS = v); } }); layout(); }
  ui.tool(() => { const c = calc(); return (c.L >= c.W ? `Lực nâng hơn trọng lượng ${N(c.L - c.W)} kN.` : `Lực nâng còn thiếu ${N(c.W - c.L)} kN.`) + (L.mode === 'bal' && Math.abs(c.off) > 0.01 ? ` Máy bay đang nặng ${c.off > 0 ? 'đầu' : 'đuôi'}.` : ''); });
  await ui.go('Cất cánh'); s.go = true; layout(); sfx('go');
  const t0 = E.time; while (E.time - t0 < 14) { await wait(0.1); ui.hud(`Tốc độ <b>${N(((s.vx / 4.6) * (L.mode === 'speed' ? st.v : v)), 0)} m/s</b>`); if (s.wet) { await wait(1.8); break; } if (s.x > 10.5 || s.y > 9) break; if (s.burst && s.vx < 0.3) { await wait(0.6); break; } }
  // ---- kết quả ----
  const c = calc(), n = L.mode === 'bal' ? st.a + st.b : st.n, li = []; let res;
  if (L.mode === 'load' || L.mode === 'bal' && L.max) { const u = air(); if (!L.given) li.push(`${w ? `Tốc độ so với không khí: ${v} + ${w} = ${u} m/s. ` : ''}Lực nâng: ${k} × (${u} : 10)² = <b>${N(lift)} kN</b>`); const m = L.mode === 'load' ? sol : sol[0] + sol[1]; li.push(`Còn cho hàng: ${N(lift)} − ${N(empty)} = ${N(lift - empty)} kN, tức ${m} kiện`); }
  if (L.mode === 'bal') li.push(`Thăng bằng: kiện trước × ${d[0]} = kiện sau × ${d[1]}. Vậy ${sol[0]} trước, ${sol[1]} sau: ${sol[0]} × ${d[0]} = ${sol[1]} × ${d[1]}`, `Bạn xếp ${st.a} × ${d[0]} = ${st.a * d[0]} và ${st.b} × ${d[1]} = ${st.b * d[1]}`);
  if (L.mode === 'load') li.push(`Bạn chở ${n} kiện: nặng ${N(c.W)} kN`);
  if (L.mode === 'speed') { const u = vmin + w; li.push(`Cần ${k} × (v : 10)² ≥ ${N(W)}, nên (v : 10)² ≥ ${N(W / k, 2)}`, `Căn bậc hai: v : 10 ≈ ${N(Math.sqrt(W / k), 2)}, tức khoảng ${u} m/s so với không khí${w ? `. Trừ gió ngược ${w}: bánh xe cần ${vmin} m/s` : ''}`, `Bạn chọn ${st.v} m/s: lực nâng ${N(c.L, 0)} kN`); }
  if (L.mode === 'wing') { const e = per * (vel / 10) ** 2; li.push(`1 m² cánh nâng: ${N(per)} × ${(vel / 10) ** 2} = ${N(e)} kN, trừ chính nó 0,5 kN, còn ${N(e - 0.5)} kN`, `Cần ${N(empty)} : ${N(e - 0.5)} = ${N(empty / (e - 0.5), 2)}, tức ${sol} m²`, `Bạn mua ${st.s} m²`); }
  const T0 = L.mode === 'bal' ? sol[0] + sol[1] : 0, off = Math.abs(c.off), good = () => { bot.joy = 1; };
  if (L.mode === 'speed' && st.v > vmax) res = { stars: 0, head: `${st.v} m/s vượt sức chịu của lốp (${vmax} m/s) nên lốp nổ.` };
  else if (c.L < c.W) res = { stars: 0, head: `Lực nâng ${N(c.L, 0)} kN không thắng nổi ${N(c.W, 0)} kN, máy bay rơi khỏi mép vực.` };
  else if (off > 0.75) res = { stars: 0, head: `Máy bay nặng ${c.off > 0 ? 'đầu nên chúi xuống' : 'đuôi nên ngóc lên rồi mất lực nâng'}.` };
  else if (L.mode === 'load') { good(); const m = sol - n; res = { stars: m === 0 ? 3 : m === 1 ? 2 : n >= sol / 2 ? 1 : 0, head: m === 0 ? `Cất cánh với đúng ${n} kiện, không thể nhiều hơn!` : n >= sol / 2 ? `Bay được, nhưng còn chở thêm được ${m} kiện.` : `Chỉ chở ${n} kiện thì làng không đủ hàng.` }; }
  else if (L.mode === 'bal') { const ex = n === T0 && off < 0.01, few = n < T0 * 0.6; if (!few) good(); res = few ? { stars: 0, head: `Mới chở ${n} trong ${T0} kiện, làng không đủ hàng.` } : { stars: ex ? 3 : n >= T0 - 1 && n <= T0 + 1 && off < 0.4 ? 2 : 1, head: ex ? 'Cân bằng hoàn hảo, máy bay lướt lên êm ru!' : off > 0.01 ? `Bay được nhưng chao đảo vì nặng ${c.off > 0 ? 'đầu' : 'đuôi'}.` : `Cân bằng, nhưng ${n} kiện chưa đúng ${T0} kiện.` }; }
  else if (L.mode === 'speed') { good(); const m = st.v - vmin; res = { stars: m <= 2 ? 3 : m <= 6 ? 2 : 1, head: m <= 2 ? `Rời đất ở ${st.v} m/s, vừa đủ và rất êm!` : `Bay được, nhưng nhanh hơn mức cần ${m} m/s nên mòn lốp.` }; }
  else { good(); const m = st.s - sol; res = { stars: m <= 1 ? 3 : m <= 4 ? 2 : 1, head: m <= 1 ? `Cánh ${st.s} m² vừa đủ, không phí đồng nào!` : `Bay được, nhưng mua dư ${m} m² cánh.` }; }
  if (res.stars) await wait(0.8); return { ...res, why: why(...li) };
}

// ===================== THẢ HÀNG =====================
async function drop(L, ui) {
  base(1.27, [-1.2, 2.3, 0], [18.4, 13], 'isle'); puffs(0.5, 5.5, 11);
  const U = 1 / 14, h = pick([45, 80, 80, 125]), t1 = Math.sqrt(h / 5), va = pick(h === 45 ? [40, 50, 60] : h === 80 ? [30, 40, 45] : [30, 35]), hw = L.wind < 0 ? pick([5, 10]) : 0, dr = L.wind > 0 ? pick([2, 3, 4, 5]) : hw ? pick([2, 3]) : 0, vg = va - hw, drift = L.wind > 0 ? dr : -dr, sol = (vg + drift) * t1; E.sol = sol;
  const TX = 5, GY = RIV + 0.45, PY = GY + h * U; let x0 = 20;
  winds(0, 6, L.wind < 0 ? -1 : 1); gust.value = L.wind ? 0.55 : 0.05; const spray = sprayer(), bot = robot(TX + 0.9, GY - 0.05, -0.7, 1.7);
  const pad = add(new T.Group()); pad.add(M.disc(0.95, 0xffffff, 0.95, 0.03), M.ring(0.95, 0.2, 0xf2553d, 1, 0.04), M.disc(0.3, 0xf2553d, 1, 0.05)); pad.position.set(TX, GY + 0.1, 0.3); const ho = add(M.house(0xf2553d, undefined, 0.75)); ho.position.set(TX - 0.9, GY, -0.9); const tr = add(M.tree(0.9, 2)); tr.position.set(TX + 0.1, GY, -1.2);
  const pl = add(new T.Group()), body = M.plane(E.skin); pl.add(body); pl.scale.setScalar(0.7); const s = { x: -12.5, vx: 0, go: false }; const box = add(M.crate(0xffc02e)); box.scale.setScalar(0.85); const b = { on: false, x: 0, y: 0, vx: 0, vy: 0, land: 0, a: 0 };
  // cột mốc điểm thả và vệt đường bay của kiện hàng
  const mark = add(new T.Mesh(new T.PlaneGeometry(0.06, h * U), new T.MeshBasicMaterial({ color: 0xffc62b, transparent: true, opacity: 0.8 }))), ml = label('', 0, 0, 0, 'goal'), dim = add(new T.InstancedMesh(tube, new T.MeshBasicMaterial({ color: 0xffffff }), 1)), A = new T.Vector3(), B = new T.Vector3(), dots = add(new T.InstancedMesh(new T.SphereGeometry(0.06, 10, 8), new T.MeshBasicMaterial({ color: 0xffe08a }), 60)); dim.frustumCulled = dots.frustumCulled = false; for (let i = 0; i < 60; i++) dots.setMatrixAt(i, MX.makeScale(0, 0, 0)); let dn = 0, dt0 = 0;
  const hl = label(`cao ${h} m`, -9.2, GY + (h * U) / 2, 0, 'soft'), dl = label('', 0, 0, 0, 'soft'); void hl; label('đảo', TX, GY - 0.75, 1.6, 'soft');
  const bar = add(new T.InstancedMesh(tube, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 1)); bar.frustumCulled = false; seg(bar, 0, A.set(-9.9, GY, 0), B.set(-9.9, PY, 0), 0.03);
  let acc = 0; const phys = q => {
    s.x += s.vx * q; if (s.go && !b.on && !b.land && s.x >= TX - x0 * U) { b.on = true; b.x = TX - x0 * U; b.y = PY - 0.45 + 0.45; b.vx = vg * U; sfx('drop'); }
    if (b.on) { b.vy -= 10 * U * q; b.x += (b.vx + drift * U) * q; b.y += b.vy * q; b.a -= 0.5 * q; const e = Math.hypot(b.x - TX, 0) < 1.9, y = e ? GY + 0.1 : RIV - 0.1; if (b.y <= y) { b.on = false; b.y = y; b.land = e ? 1 : 2; b.err = (b.x - TX) / U; if (e) { sfx('land'); burst(b.x, GY + 0.5, 0.3, 14); E.shake = 0.15; } else { Water.splash(b.x, 0, 1.6, 0.8); spray(b.x, 0, 30); sfx('water'); } } }
  };
  E.tickers.push((t, dt) => {
    acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 240) { phys(1 / 240); acc -= 1 / 240; } body.userData.tick(t); const idle = !s.go; pl.position.set(idle ? -9.2 + Math.sin(t * 0.8) * 0.25 : s.x, PY + 0.3 + Math.sin(t * 1.4) * 0.05, 0); pl.rotation.set(Math.sin(t * 1.1) * 0.05, 0, Math.sin(t * 0.9) * 0.02);
    if (b.on || b.land) { box.position.set(b.x, b.land === 2 ? b.y + Math.sin(t * 2) * 0.05 : b.y, 0.3); box.rotation.z = b.land === 1 ? 0 : b.a; } else { box.position.set(pl.position.x, PY - 0.3, 0); box.rotation.z = 0; }
    dt0 += dt; if (b.on && dt0 > 0.12 && dn < 60) { dt0 = 0; dots.setMatrixAt(dn++, MX.makeTranslation(b.x, b.y + 0.3, 0.3)); dots.instanceMatrix.needsUpdate = true; }
    const mx = TX - x0 * U; mark.position.set(mx, GY + (h * U) / 2, 0); ml.p.set(mx, PY + 1.05, 0); ml.set(`thả cách ${x0} m`); seg(dim, 0, A.set(mx, GY - 0.05, 0.6), B.set(TX, GY - 0.05, 0.6), 0.022); dim.instanceMatrix.needsUpdate = true; dl.p.set((mx + TX) / 2, GY + 0.28, 0.6); dl.set(`${x0} m`); dl.el.hidden = x0 < 40;
  });
  ui.mission(L.msg, [['Độ cao', h + ' m'], ...(L.given ? [['Thời gian rơi', N(t1) + ' giây']] : [['Rơi t giây được', '5 × t² mét']]), [hw ? 'Tốc độ khi trời lặng' : 'Tốc độ máy bay', va + ' m/s'], ...(hw ? [['Gió ngược làm chậm', hw + ' m/s']] : []), ...(dr ? [[L.wind > 0 ? 'Gió đẩy kiện hàng tới' : 'Gió thổi kiện hàng lùi', dr + ' m mỗi giây']] : [])]);
  ui.slider({ label: 'Thả trước đảo', min: 0, max: 200, step: 5, val: 20, fmt: v => `${v} <small>m</small>`, on: v => { x0 = v; } });
  ui.tool(() => { const e = sol - x0; return Math.abs(e) < 3 ? 'Kiện hàng sẽ rơi trúng tâm.' : e > 0 ? `Kiện hàng sẽ bay quá đảo ${N(e, 0)} m.` : `Kiện hàng sẽ rơi trước đảo ${N(-e, 0)} m.`; });
  await ui.go('Bay và thả'); s.go = true; s.vx = vg * U; s.x = Math.min(-9.2, TX - x0 * U - 1.5); sfx('go'); const T1 = E.time; while (!b.land && E.time - T1 < 20) { await wait(0.1); ui.hud(b.on ? `Độ cao kiện hàng <b>${N(Math.max(0, (b.y - GY) / U), 0)} m</b>` : `Còn <b>${N(Math.max(0, (TX - s.x) / U), 0)} m</b> tới đảo`); }
  const e = Math.abs(x0 - sol), stars = e <= 5 ? 3 : e <= 13 ? 2 : e <= 25 ? 1 : 0; if (stars) { bot.joy = 1; } await wait(1.6);
  const li = [L.given ? `Kiện hàng rơi trong ${N(t1)} giây` : `Thời gian rơi: 5 × t² = ${h}, nên t² = ${h / 5}, t = <b>${N(t1)} giây</b>`]; if (hw) li.push(`Tốc độ thật so với mặt đất: ${va} − ${hw} = ${vg} m/s`); li.push(`Quãng bay ngang: ${vg} × ${N(t1)} = ${N(vg * t1)} m`); if (dr) li.push(`Gió ${L.wind > 0 ? 'đẩy thêm' : 'thổi lùi'}: ${dr} × ${N(t1)} = ${N(dr * t1)} m. Vậy phải thả trước đảo ${N(sol)} m`); li.push(`Bạn thả trước ${x0} m, lệch ${N(e)} m`);
  return { stars, head: stars === 3 ? 'Trúng ngay tâm! Cả đảo reo mừng.' : stars ? `Rơi trên đảo nhưng lệch tâm ${N(e)} m.` : `Kiện hàng rơi xuống biển, ${x0 < sol ? 'bay quá' : 'rơi trước'} đảo ${N(e)} m.`, why: why(...li) };
}
