// Chọn tải trước khi bay: nhìn dáng để đoán, đặt lên cân để biết, tính thùng hàng bằng thể tích × khối lượng mỗi lít.
import { T, E, renderer, sfx } from './engine.js';
import { add, N } from './stage.js';
import { human, parcel, scale } from './nature.js';
import { anime } from './anime.js';

const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// h: chiều cao m, b: số đo so với trung bình. Số kg tính từ hai số đó nên nhìn dáng là đoán được.
const CAST = [
  { id: 'na', name: 'Bé Na', h: 1.22, b: 0.84, top: 0xff7fa8, bot: 0x5a6ad0, hair: 0x2a1b14, girl: 1 },
  { id: 'ti', name: 'Bé Tí', h: 1.36, b: 0.92, top: 0x35b7a3, bot: 0x2f4a78, hair: 0x231a16, skin: 1, hat: 0xf2553d },
  { id: 'mai', name: 'Chị Mai', h: 1.58, b: 0.9, top: 0xffc93c, bot: 0x8a4fc4, hair: 0x1f1613, girl: 1 },
  { id: 'khoa', name: 'Anh Khoa', h: 1.74, b: 1.0, top: 0x3a7be0, bot: 0x39424c, hair: 0x1c1512, skin: 1, bag: 21 },
  { id: 'binh', name: 'Chú Bình', h: 1.69, b: 1.42, top: 0x59b04b, bot: 0x4b3b2d, hair: 0x2b211c, skin: 1 },
  { id: 'tu', name: 'Bác Tư', h: 1.72, b: 1.24, top: 0xb7553a, bot: 0x2f3b4c, hair: 0x9a9a96, skin: 2, old: 1, hat: 0xe6cf98 },
  { id: 'lan', name: 'Cô Lan', h: 1.6, b: 1.18, top: 0xe8505b, bot: 0x33506b, hair: 0x35211a, girl: 1 },
  { id: 'sau', name: 'Ông Sáu', h: 1.62, b: 0.94, top: 0xf0ece0, bot: 0x55606a, hair: 0xe4e2dc, skin: 2, old: 1 },
  { id: 'hung', name: 'Thầy Hùng', h: 1.86, b: 1.12, top: 0x2d3e57, bot: 0x8a7a62, hair: 0x201713 },
];
const kgOf = d => Math.round(21.6 * d.h * d.h * d.b * (0.97 + Math.random() * 0.06) + (d.bag || 0));
export const cast = n => mix(CAST).slice(0, n).map(d => ({ ...d, kg: kgOf(d) }));
const GOODS = [
  { id: 'bong', name: 'Bông gòn', v: [240, 320, 280], d: 0.05, col: 0xf6f3ea, kind: 'sack' }, { id: 'nuoc', name: 'Nước sạch', v: [30, 40, 50], d: 1, col: 0x3f9ad8, kind: 'drum' },
  { id: 'gao', name: 'Bao gạo', v: [50, 60, 75], d: 0.8, col: 0xe9dcb8, kind: 'sack' }, { id: 'dinh', name: 'Đinh sắt', v: [10, 12, 15], d: 4, col: 0x7d8890, kind: 'box' },
  { id: 'sach', name: 'Sách vở', v: [40, 50, 60], d: 0.7, col: 0xc7503a, kind: 'box' }, { id: 'cam', name: 'Trái cây', v: [80, 90, 100], d: 0.5, col: 0xf29a2e, kind: 'box' },
  { id: 'dau', name: 'Dầu ăn', v: [20, 30, 40], d: 0.9, col: 0xe5b92f, kind: 'drum' }, { id: 'len', name: 'Chăn len', v: [100, 120, 150], d: 0.1, col: 0x9a6bd0, kind: 'sack' },
];
const goods = n => mix(GOODS).slice(0, n).map(g => { const v = g.v[Math.floor(Math.random() * 3)]; return { ...g, v, kg: Math.round(v * g.d) }; });

// Ảnh chân dung: vẽ mô hình 3D vào góc canvas rồi chép sang thẻ, trong cùng một nhịp nên không nháy hình
let st = null;
function portrait(o, cv) {
  if (!st) { st = { s: new T.Scene(), c: new T.PerspectiveCamera(20, 1, 0.1, 10) }; st.s.background = new T.Color(0x8fd0ee); st.s.add(new T.HemisphereLight(0xe4f6ff, 0x7d8b6a, 1.1)); const l = new T.DirectionalLight(0xfff0d8, 2.4); l.position.set(1.5, 2.4, 3); st.s.add(l); } st.s.environment = E.active.scene.environment; st.s.environmentIntensity = 0.4;
  const w = 96, h = 104, b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3()), H = Math.max(0.4, b.max.y - b.min.y), g = new T.Group(); void H; g.add(o); st.s.add(g); anime(g); g.rotation.y = -0.35; st.c.aspect = w / h; st.c.position.set(0, 0.24, 1.22); st.c.lookAt(0, 0.185, 0); st.c.updateProjectionMatrix(); void c;
  const pr = renderer.getPixelRatio(); renderer.setScissorTest(true); renderer.setScissor(0, 0, w, h); renderer.setViewport(0, 0, w, h); renderer.clear(); renderer.render(st.s, st.c); cv.width = w * pr; cv.height = h * pr; cv.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - Math.round(h * pr), Math.round(w * pr), Math.round(h * pr), 0, 0, cv.width, cv.height); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); st.s.remove(g);
}

/* q: { men: [số ứng viên, số cần], box: [số thùng, số thùng của lời giải], weigh } · max: sức chở còn lại nếu không có đồ nghề
   row(i, n): chỗ đứng thứ i trên đảo · nơi đặt cân · seat(mesh, k): đưa vào giỏ. Trả về { kg, gear, items } */
export function loading(ui, { q, max, base, row, at, face, seat }) {
  const men = q.men ? cast(q.men[0]) : [], box = q.box ? goods(q.box[0]) : [], kn = q.men?.[1] || 0; let need = 0, room = 8 + Math.floor(Math.random() * 5);
  if (kn) { const k = men.map(m => m.kg).sort((a, b) => a - b); room += k.slice(0, kn).reduce((a, b) => a + b, 0) + Math.round((k[kn] - k[kn - 1]) * 0.5); }
  if (q.box) { const t = mix(box).slice(0, q.box[1]).reduce((a, b) => a + b.kg, 0); need = t - 5; room += t - 4; }
  room = Math.min(room, Math.floor(max)); const gear = Math.floor(max) - room, items = [...men, ...box].map((d, i) => ({ ...d, i, on: false, seen: false, man: i < men.length })), sc = scale(); let left = q.weigh;
  sc.g.position.copy(at); sc.g.rotation.y = face; add(sc.g); items.forEach((o, i) => { o.m = add(o.man ? human(o) : parcel(o)); o.home = row(i, items.length); o.m.position.copy(o.home); o.m.rotation.y = face; o.px = 0; });
  let onScale = null; const hop = (o, to, d = 0.5, hi = 0.28) => { const a = o.m.position.clone(); o.busy = 1; sfx('hop'); return new Promise(ok => E.tweens.push({ t: 0, d, ease: k => k, done: () => { o.busy = 0; ok(); }, fn: k => { o.m.position.lerpVectors(a, to, k); o.m.position.y += Math.sin(k * 3.1416) * hi; o.m.scale.set(1 - 0.12 * Math.sin(k * 6.28), 1 + 0.14 * Math.sin(k * 6.28), 1 - 0.12 * Math.sin(k * 6.28)).multiplyScalar(o.man ? 0.2 : 0.3); } })); };
  E.tickers.push((t, dt) => { sc.set(onScale ? onScale.kg : 0, Math.min(dt, 1 / 40)); if (!state.done) items.forEach((o, i) => { if (o.man && !o.busy && !o.on) { o.m.rotation.z = Math.sin(t * 1.6 + i * 2) * 0.025; o.m.scale.y = 0.2 * (1 + Math.sin(t * 2.4 + i) * 0.008); } }); });
  const state = { items, room, need, kn, gear, done: false }; E.load = state;
  ui.mission(kn && need ? `Chọn đủ ${kn} khách và ít nhất ${need} kg hàng mà không vượt sức nâng.` : kn ? `Chọn ${kn} khách lên cầu. Nhìn dáng để ước lượng, rồi dùng bàn cân cho người bạn chưa chắc.` : `Đảo cần ít nhất ${need} kg hàng. Tính số kg từng kiện: thể tích × số kg mỗi lít.`, [['Khí nóng ở 110 °C nâng được', `${N(max + base, 0)} kg`], ['Vỏ, giỏ, phi công, đồ nghề, bình gas', `${N(base + gear, 0)} kg`], ['Còn chở được', `<b class="big">${room} kg</b>`]]);
  const el = document.createElement('div'); el.className = 'load'; el.innerHTML = `<div class="cards">${items.map(o => `<div class="card" data-i="${o.i}"><button type="button" class="pk" aria-pressed="false" aria-label="Chọn ${o.name}"><canvas></canvas><b>${o.name}</b><em>${o.man ? `cao ${N(o.h, 2)} m${o.bag ? ', có ba lô' : ''}` : `${o.v} lít × ${N(o.d, 2)} kg`}</em></button>${o.man ? '<button type="button" class="wb"></button>' : '<span class="kg">? kg</span>'}</div>`).join('')}</div><div class="tot"><span></span><u><s></s></u></div><button type="button" class="go">Lên cầu, thử tải</button><p class="note" role="status"></p>`; ui.put(el); document.getElementById('panel').classList.add('loading');
  const cards = [...el.querySelectorAll('.card')], tot = el.querySelector('.tot span'), bar = el.querySelector('.tot s'), note = el.querySelector('.note');
  items.forEach((o, i) => { const c = (o.man ? human(o) : parcel(o)); if (!o.man) { c.scale.setScalar(0.3); c.position.y = 0.06; } portrait(c, cards[i].querySelector('canvas')); });
  const draw = () => { let kg = 0, q2 = 0, m = 0; items.forEach((o, i) => { const c = cards[i]; c.classList.toggle('on', o.on); c.firstChild.setAttribute('aria-pressed', o.on); if (o.on) { if (o.seen) kg += o.kg; else q2++; if (o.man) m++; } const w = c.querySelector('.wb'); if (w) { w.innerHTML = o.seen ? `<b>${o.kg} kg</b>` : 'Cân'; w.disabled = o.seen || !left; w.classList.toggle('seen', o.seen); } else { c.lastChild.innerHTML = o.seen ? `<b>${o.kg} kg</b>` : '? kg'; } });
    tot.innerHTML = `${kn ? `<b>${m}/${kn}</b> khách · ` : ''}<b>${kg} kg</b>${q2 ? ` + ${q2} ${need && !kn ? 'kiện' : kn && need ? 'món' : 'người'} ${need && !kn ? 'chưa tính' : 'chưa cân'}` : ''} / ${room} kg${kn ? ` · còn ${left} lần cân` : ''}`; bar.style.width = Math.min(100, (kg / room) * 100) + '%'; bar.className = kg > room ? 'low' : ''; };
  const say = (t, bad) => { note.textContent = t; note.classList.toggle('bad', !!bad); };
  return new Promise(ok => {
    let k = 0; const busy = () => items.some(o => o.busy);
    items.forEach((o, i) => {
      cards[i].querySelector('.pk').onclick = async () => { if (o.busy || state.done) return; if (onScale === o) onScale = null; o.on = !o.on; draw(); say(''); if (o.on) { o.k = [0, 1, 2, 3, 4, 5].find(n => !items.some(p => p !== o && p.on && p.k === n)) ?? k++ % 6; const p = seat(o.k); await hop(o, p, 0.6, 0.45); } else await hop(o, o.home); };
      const w = cards[i].querySelector('.wb'); if (w) w.onclick = async () => { if (busy() || !left || o.seen || state.done) return; left--; if (onScale) { const p = onScale; onScale = null; hop(p, p.home); } const was = o.on; o.on = false; draw(); await hop(o, at.clone().setY(at.y + 0.075)); onScale = o; sfx('weigh'); await new Promise(r => E.tweens.push({ t: 0, d: 0.7, ease: x => x, fn() {}, done: r })); o.seen = true; draw(); say(`${o.name} nặng ${o.kg} kg.${o.bag ? ` Trong đó ba lô ${o.bag} kg.` : ''}`); if (was) { onScale = null; o.on = true; draw(); await hop(o, seat(o.k), 0.6, 0.45); } };
    });
    el.querySelector('.go').onclick = () => {
      if (busy() || state.done) return; const on = items.filter(o => o.on), kg = on.reduce((a, o) => a + o.kg, 0), m = on.filter(o => o.man).length, b = on.filter(o => !o.man).reduce((a, o) => a + o.kg, 0);
      if (m < kn) { sfx('bad'); return say(`Mới có ${m} khách, cần đủ ${kn}.`, true); } on.forEach(o => (o.seen = true)); draw();
      if (kg > room) { sfx('bad'); state.over = (state.over || 0) + 1; E.shake = 0.12; return say(`Quá tải ${kg - room} kg! Tổng ${kg} kg, khí sẽ phải nóng hơn 110 °C làm hỏng vải. Đổi lại nhé.`, true); }
      if (b < need) { sfx('bad'); return say(`Mới có ${b} kg hàng, đảo cần ít nhất ${need} kg.`, true); }
      state.done = true; document.getElementById('panel').classList.remove('loading'); sfx('go'); if (onScale) { const p = onScale; onScale = null; hop(p, p.home); } ok({ kg, gear, over: state.over || 0, left, on, off: items.filter(o => !o.on) });
    }; draw();
  });
}

