// Màn hình chính, bảng điều khiển, tính sao và luồng chơi.
import { E, Water, settle, startLoop, clearStage, resize, render, update, sfx, homeBands, tween, ease } from './engine.js';
import { pending, U } from './models.js';
import { pilot } from './sky.js';
import { marbles } from './bi.js';
import { paper } from './giay.js';
import { salvage } from './sea.js';
import { paint } from './home.js';
import { sound } from './audio.js';
import { guide, tipsChange } from './guide.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const KEY = 'mattpop2', ORDER = ['sky', 'land', 'sea'], GAMES = { sky: pilot, land: marbles, sea: salvage, paper }, WHERE = { sky: 'Trên trời', land: 'Mặt đường', sea: 'Dưới biển' };
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
save.stars ||= {}; save.coins ??= 40; save.tools ??= 2; save.own ||= [0]; save.skin ??= 0; for (const w in GAMES) save.stars[w] ||= []; save.seen ||= {}; if (!save.bi) { save.stars.land = []; save.bi = 1; } if (save.mute) E.sound = false; E.tips = !save.noTips;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const total = w => save.stars[w].reduce((a, b) => a + (b || 0), 0), passed = w => { let n = 0; while (n < 12 && save.stars[w][n]) n++; return n; };
const openMap = i => save.free || i === 0 || passed(ORDER[i - 1]) === 12, openLv = (w, l) => !GAMES[w].levels[l]?.soon && (save.free || l <= passed(w)), home0 = w => GAMES[w].host || w; // vòng thử nằm nhờ trong map khác
const COIN = '<svg class="coinI" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc62b" stroke="#c97900" stroke-width="2"/><path d="M12 6.5l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.9-3.4 1.9.7-3.8-2.8-2.6 3.8-.5z" fill="#fff3c4"/></svg>', LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0110 0v2h1.5v10h-13V10zm2.2 0h5.6V8a2.8 2.8 0 00-5.6 0z"/></svg>';
const starRow = (n, of = 3) => `<span class="stars" role="img" aria-label="${n} trên ${of} sao">${Array.from({ length: of }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z"/></svg>`).join('')}</span>`;

const veil = $('#veil');
function replay(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
const home = $('#home'), game = $('#game'), body = $('#body'), panel = $('#panel'), hud = $('#hud'), comp = $('#compass');
let session = 0, cur = null;

// ---------- màn hình chính: ba map ----------
const cards = ORDER.map((w, i) => { const c = el('button', 'world'); c.type = 'button'; c.onclick = () => { if (!openMap(i)) { sfx('bad'); replay(c, 'nope'); return; } sfx('go'); showMap(w); }; $('#worlds').append(c); return c; });
function drawHome() {
  $('#purse').innerHTML = `${COIN} ${save.coins}`;
  ORDER.forEach((w, i) => { const ok = openMap(i), g = GAMES[w]; cards[i].classList.toggle('shut', !ok); cards[i].innerHTML = `<span class="tag"><b>Map ${i + 1} · ${WHERE[w]}</b><strong>${g.name}</strong><em>${ok ? g.kind : 'Vượt đủ 12 vòng của map ' + i + ' để mở'}</em><span class="pts">${ok ? `${passed(w)}/12 vòng · ${starRow(1, 1)} ${total(w)}` : LOCK}</span></span>`; });
  layoutHome();
}
function layoutHome() {
  if (home.hidden) return; E.head = Math.round($('#head').getBoundingClientRect().bottom);
  homeBands().forEach((b, i) => Object.assign(cards[i].style, { left: b.x + 'px', top: (b.tall ? b.view.y : 0) + 'px', width: b.w + 'px', height: (b.tall ? innerHeight - E.head : innerHeight * 3) / 3 + 'px', paddingTop: b.tall ? 0 : E.head + 'px' }));
}
const screen = n => { home.hidden = n !== 'home'; $('#map').hidden = n !== 'map'; game.hidden = n !== 'game'; document.body.classList.toggle('playing', n === 'game'); };
function showHome() { session++; cur = null; clearStage(); reset(); E.home = true; E.active = null; screen('home'); sound.scene('sky', true); drawHome(); for (const n in E.worlds) { E.worlds[n].diorama.visible = true; E.worlds[n].diorama.scale.setScalar(1); } }

// ---------- bản đồ 12 vòng ----------
function showMap(w, fresh = -1) {
  session++; cur = { map: w }; clearStage(); reset(); sound.scene(w); E.home = false; E.active = E.worlds[w]; E.active.fit = null; E.active.diorama.visible = innerWidth > innerHeight; E.active.diorama.rotation.y = 0; E.active.diorama.scale.setScalar(w === 'land' ? 1 : 0.6); E.area = innerWidth > innerHeight ? [17, 9] : [7, 13]; E.region = null; E.snap = true; screen('map');
  $('#mname').textContent = `Map ${ORDER.indexOf(w) + 1}: ${GAMES[w].name}`; $('#mkind').textContent = GAMES[w].kind; drawMap(w, fresh); replay(veil, 'open');
}
function drawMap(w, fresh = -1) {
  $('#shopBtn').innerHTML = `${COIN}<b>${save.coins}</b>`; const box = $('#nodes'), now = passed(w); box.innerHTML = '';
  GAMES[w].levels.forEach((l, i) => { const ok = openLv(w, i), s = save.stars[w][i] || 0, b = el('button', `node${l.boss ? ' boss' : ''}${ok ? '' : ' shut'}${i === now && ok ? ' now' : ''}${i === fresh ? ' fresh' : ''}`, `<i>${ok ? i + 1 : LOCK}</i>${s ? starRow(s) : ''}<span>${l.t.replace('Trùm: ', '')}</span>`); b.type = 'button'; b.setAttribute('aria-label', `Vòng ${i + 1}: ${l.t}${ok ? '' : ', chưa mở'}`); b.onclick = () => { if (!ok) { sfx('bad'); replay(b, 'nope'); return; } sfx('go'); play(w, i); }; box.append(b); });
  $('#trial').hidden = w !== 'sky'; $('#trial div').innerHTML = paper.levels.map((l, i) => { const s = save.stars.paper[i] || 0, ok = openLv('paper', i); return `<button type="button" data-i="${i}" class="${ok ? '' : 'shut'}${ok && i === passed('paper') ? ' now' : ''}" aria-label="Máy bay giấy vòng ${i + 1}: ${l.t}${ok ? '' : ', chưa mở'}">${ok ? i + 1 : LOCK}${s ? `<small>${'★'.repeat(s)}</small>` : ''}</button>`; }).join(''); layoutMap();
}
function layoutMap() { // đường mòn uốn lượn qua 12 vòng, tự đổi số cột theo màn hình
  if ($('#map').hidden) return; const W = innerWidth, H = innerHeight - ($('#trial').hidden ? 0 : 52), top = $('#mbar').getBoundingClientRect().bottom + 8, cols = W > H ? 6 : 3, rows = 12 / cols, padX = Math.min(W * 0.1, 110) + (cols === 3 ? 14 : 0), p = [];
  [...$('#nodes').children].forEach((b, i) => { const r = Math.floor(i / cols), k = i % cols, c = r % 2 ? cols - 1 - k : k, x = padX + ((W - 2 * padX) * c) / (cols - 1), y = top + ((H - top) * (r + 0.42)) / rows + Math.sin(c * 1.7 + r) * Math.min(26, H * 0.03); p.push([x, y]); b.style.left = x + 'px'; b.style.top = y + 'px'; });
  let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], turn = Math.abs(x - a) < 4, m = turn ? (a > W / 2 ? 1 : -1) * Math.min(70, padX * 0.8) : 0; d += turn ? `C${a + m},${b} ${x + m},${y} ${x},${y}` : `C${(a + x) / 2},${b} ${(a + x) / 2},${y} ${x},${y}`; }
  $('#trail').innerHTML = `<path d="${d}"/><path class="done" d="${d}" pathLength="11" style="stroke-dasharray:${Math.min(11, passed(cur.map))} 20"/>`;
}
addEventListener('resize', layoutMap);

// ---------- cửa hàng ----------
const SKINS = [['Cam Cua', 0xff6a2a, 0], ['Xanh ngọc', 0x18b8a0, 60], ['Tím nho', 0x8a5be0, 120], ['Vàng kim', 0xffb400, 250]], shop = $('#shop');
const wear = () => paint((E.skin = SKINS[save.skin][1])); wear();
function openShop() {
  const row = (ic, t, sub, price, on, done) => `<div class="item"><i style="background:${ic}"></i><div><b>${t}</b><span>${sub}</span></div>${done ? `<em>${done}</em>` : `<button type="button" class="buy" data-k="${on}" ${save.coins < price ? 'disabled' : ''}>${price ? COIN + ' ' + price : 'Dùng'}</button>`}</div>`;
  shop.innerHTML = `<h2>Cửa hàng</h2><p class="bal">${COIN} <b>${save.coins}</b> xu</p>` + row('radial-gradient(circle at 35% 30%,#d8fff4,#22b8a0)', 'Máy đo lực', `Đo thử thiết kế trước khi chạy. Đang có ${save.tools}.`, 30, 'tool') + SKINS.map((s, i) => row('#' + s[1].toString(16).padStart(6, '0'), 'Màu ' + s[0], 'Sơn khinh khí cầu, xe tải và túi khí', save.own.includes(i) ? 0 : s[2], i, save.skin === i ? 'Đang dùng' : '')).join('') + '<button type="button" class="ghost" id="shopX">Đóng</button>';
  for (const b of shop.querySelectorAll('.buy')) b.onclick = () => { const k = b.dataset.k; if (k === 'tool') { save.coins -= 30; save.tools++; } else { const i = +k; if (!save.own.includes(i)) { save.coins -= SKINS[i][2]; save.own.push(i); } save.skin = i; wear(); } sfx('land'); store(); openShop(); if (cur?.map) drawMap(cur.map); }; $('#shopX').onclick = () => shop.close(); if (!shop.open) shop.showModal();
}
$('#shopBtn').onclick = () => { sfx('tap'); openShop(); }; $('#mback').onclick = () => { sfx('off'); showHome(); };
$('#free').onclick = () => { save.free = !save.free; store(); sfx('tap'); freeUI(); drawHome(); }; const freeUI = () => { $('#free').textContent = save.free ? 'Bản thử: đang mở hết vòng' : 'Bản thử: mở hết vòng để xem'; }; freeUI();

// ---------- vùng trống dành cho cảnh chơi ----------
function region() {
  if (game.hidden || E.fly && panel.classList.contains('away')) return; const p = panel.getBoundingClientRect(), side = p.height > innerHeight * 0.55 && p.width < innerWidth * 0.6 || innerWidth > innerHeight; const top = $('#bar').getBoundingClientRect().bottom + 6;
  E.region = side ? { x: 8, y: top, w: p.left - 16, h: innerHeight - top - 10 } : { x: 4, y: top, w: innerWidth - 8, h: Math.max(160, p.top - top - 6) };
  hud.style.left = comp.style.left = E.region.x + E.region.w / 2 + 'px'; hud.style.top = top + 4 + 'px'; comp.style.left = E.region.x + 44 + 'px'; comp.style.top = top + 44 + 'px';
}
new ResizeObserver(region).observe(panel); addEventListener('resize', () => { region(); layoutHome(); }); new ResizeObserver(layoutHome).observe($('#head'));

function reset() { U.deep.value = U.harbor.value = U.wet.value = 0; U.wind.value.set(1, 0.2); E.area = [13.5, 11]; for (const n in E.worlds) { E.worlds[n].decor.visible = true; E.worlds[n].diorama.visible = false; } hud.hidden = comp.hidden = true; }

// ---------- các mảnh giao diện mà màn chơi dùng ----------
let nudge = null;
function makeUI(g) {
  let ctl; const need = () => ctl;
  const ui = {
    mission(t, facts) {
      body.innerHTML = ''; body.append(el('p', 'mission', t)); const dl = el('dl', 'facts'); dl.innerHTML = facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); body.append(dl);
      ctl = el('div', 'ctl'); body.append(ctl); const tip = el('details', 'tip', `<summary>Gợi ý</summary><p>${g.tip}</p>`); body.append(tip); panel.scrollTop = 0;
    },
    slider({ label, min, max, step, val, fmt, on, mini }) {
      const o = { val, draw: () => (out.innerHTML = fmt(o.val)) }, b = el('label', 'slide', `<span>${label}</span><output></output>`), out = b.lastChild, r = el('input'); Object.assign(r, { type: 'range', min, max, step, value: val, id: 'r' + need().children.length });
      const row = el('div', 'rangeRow'), mk = (d, t) => { const x = el('button', 'round', d < 0 ? '−' : '+'); x.type = 'button'; x.setAttribute('aria-label', t); x.onclick = e => { e.preventDefault(); r.value = +r.value + d * step; up(); sfx('tap'); }; return x; };
      const up = () => { o.val = +r.value; o.draw(); r.style.setProperty('--p', ((o.val - min) / (max - min)) * 100 + '%'); r.setAttribute('aria-valuetext', fmt(o.val).replace(/<[^>]+>/g, '')); on && on(o.val); }; r.oninput = up; row.append(mk(-1, 'Giảm'), r, mk(1, 'Tăng')); if (mini) { row.replaceChildren(b.firstChild, r, b.lastChild); row.classList.add('mini'); r.setAttribute('aria-label', label); ctl.append(row); } else ctl.append(b, row); b.htmlFor = r.id; up(); return o;
    },
    stepper({ label, min, max, step, val, fmt, on }) {
      const o = { val }, b = el('div', 'step', `<span>${label}</span>`), out = el('output'), mk = (d, t) => { const x = el('button', 'round', d < 0 ? '−' : '+'); x.type = 'button'; x.setAttribute('aria-label', `${t} ${label.toLowerCase()}`); x.onclick = () => { const v = Math.min(max, Math.max(min, o.val + d * step)); if (v !== o.val) { o.val = v; out.innerHTML = fmt(v); on && on(v); sfx(d > 0 ? 'tap' : 'off'); } }; return x; };
      out.innerHTML = fmt(val); b.append(mk(-1, 'Bớt'), out, mk(1, 'Thêm')); ctl.append(b); return o;
    },
    choice({ label, items, val, on }) { const b = el('div', 'choice', `<span>${label}</span>`), r = el('div', 'seg'); items.forEach(([v, t]) => { const x = el('button', '', t); x.type = 'button'; x.setAttribute('aria-pressed', v === val); x.onclick = () => { [...r.children].forEach(c => c.setAttribute('aria-pressed', c === x)); on(v); sfx('tap'); }; r.append(x); }); b.append(r); ctl.append(b); },
    put(e) { ctl.append(e); region(); },
    shop(t) { ctl.append(el('p', 'shopT', t)); },
    tool(fn, name = 'Dùng máy đo lực') { const x = el('button', 'ghost tool'), d = () => { x.innerHTML = `${name} <small>(còn ${save.tools})</small>`; x.disabled = !save.tools; }; x.type = 'button'; d(); const n = el('p', 'note'); n.hidden = true; x.onclick = () => { if (!save.tools) return; save.tools--; store(); sfx('tap'); n.hidden = false; n.textContent = fn(); d(); }; ctl.append(x, n); },
    note(t) { ctl.append(el('p', 'note', t)); },
    extra(t, fn) { const x = el('button', 'ghost', t); x.type = 'button'; x.onclick = fn; ctl.append(x); },
    nudge(fn) { nudge = fn; const b = el('div', 'nudge', '<span>Dịch từng 10 m</span>'); [['←', -1, 0, 'tây'], ['↑', 0, -1, 'bắc'], ['↓', 0, 1, 'nam'], ['→', 1, 0, 'đông']].forEach(([t, x, z, n]) => { const k = el('button', 'round', t); k.type = 'button'; k.setAttribute('aria-label', 'Dịch về phía ' + n); k.onclick = () => { fn(x, z); sfx('tap'); }; b.append(k); }); ctl.append(b); },
    goBtn(t) { const x = el('button', 'go', t); x.type = 'button'; x.disabled = true; ctl.append(x); return { enable: v => (x.disabled = !v), done: new Promise(ok => (x.onclick = () => { nudge = null; panel.classList.add('run'); ok(); })) }; },
    go(t) { const b = ui.goBtn(t); b.enable(true); return b.done; },
    hud(h) { hud.hidden = false; if (hud.last !== h) hud.innerHTML = hud.last = h; },
    compass(a, t) { comp.hidden = false; comp.innerHTML = `<svg viewBox="-24 -24 48 48"><path style="transform:rotate(${(a * 180) / Math.PI}deg)" d="M-16-4H4V-12L19 0 4 12V4H-16z"/></svg><b>${t}</b>`; },
  };
  return ui;
}
addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && nudge && e.target.type !== 'range') { e.preventDefault(); nudge(...d); } if (e.key === 'Escape' && !shop.open) { if (!game.hidden) showMap(E.active.name); else if (!$('#map').hidden) showHome(); } });

// Chuyển cảnh: màn nước mở ra từ giữa, máy quay hạ dần xuống
function enter() {
  update(0.001); render(); Water.calm(); E.zoom = 1.28; tween(1.1, k => (E.zoom = 1.28 - 0.28 * k), ease.out);
  if (E.active.name === 'sea' && E.waterY === null) tween(0.35, () => {}).then(() => Water.splash(0, 0, 1.2, 0.6)); replay(veil, 'open'); replay(panel, 'in');
}
E.onPerf = p => { $('#fps').innerHTML = `<b>${Math.round(p.fps)}</b> hình/giây<span> · khung chậm nhất ${Math.round(p.worst)} ms${p.level ? ' · giảm nét mức ' + p.level : ''}</span>`; };

// ---------- luồng chơi ----------
async function play(world, lv) {
  const me = ++session, g = GAMES[world], l = g.levels[lv]; const at = home0(world); if (!l || l.soon) return showMap(at); sound.scene(at); E.home = false; E.active = E.worlds[at]; E.active.fit = null; screen('game');
  $('#name').textContent = l.t; $('#kind').textContent = g.trial ? `Vòng thử ${lv + 1}/${g.levels.length} · Máy bay giấy` : `Vòng ${lv + 1}/12 · ${g.name}`;
  const seen = { land: 'land4', paper: 'paper2' }[world] || world; // cách chơi map đất đã đổi nên hiện lại hướng dẫn
  if (!save.seen[seen] && !E.manual) { clearStage(); reset(); panel.classList.add('away'); await guide(world); panel.classList.remove('away'); save.seen[seen] = 1; store(); if (me !== session) return; }
  for (;;) {
    clearStage(); reset(); settle(); cur = { world, lv }; nudge = null; panel.classList.remove('run', 'over'); panel.classList.toggle('bossy', !!l.boss);
    const run = g.run(lv, makeUI(g)); region(); E.snap = true; enter(); const res = await run; if (me !== session) return;
    const old = save.stars[world][lv] || 0, gain = res.stars ? (res.stars > old ? (res.stars - old) * 10 : 2) + (!old && l.boss ? 20 : 0) + (res.stars === 3 && !old ? 5 : 0) + (res.extra || 0) : 0; save.stars[world][lv] = Math.max(old, res.stars); save.coins += gain; store();
    const act = await showResult(g, lv, res, gain); if (me !== session) return; if (act === 'again') continue;
    if (act === 'map') return showMap(at, old || g.trial ? -1 : lv + 1); if (lv === 11) return finish(world, me); return play(world, lv + 1);
  }
}
function showResult(g, lv, res, gain) {
  return new Promise(ok => {
    sfx(res.stars === 3 ? 'win' : res.stars ? 'land' : 'bad'); hud.hidden = true;
    panel.classList.remove('run'); panel.classList.add('over'); body.innerHTML = ''; body.append(el('div', 'bigstars', starRow(res.stars)), el('h2', '', res.head)); if (gain) body.append(el('p', 'gain', `${COIN} +${gain} xu`)); const d = el('details', 'why', `<summary>Cách tính</summary>${res.why}`); d.open = res.stars < 3 && innerHeight > 700; body.append(d, el('details', 'tip', `<summary>Ngoài đời thì sao?</summary><p>${g.real}</p>`));
    const row = el('div', 'acts'), mk = (c, t, v) => { const x = el('button', c, t); x.type = 'button'; x.onclick = () => ok(v); row.append(x); }; if (res.stars) { const end = !g.levels[lv + 1] || g.levels[lv + 1].soon; if (end && lv < 11) mk('go', 'Chơi lại vòng này', 'again'); else mk('go', lv < 11 ? 'Vòng tiếp theo' : 'Hoàn thành map', 'next'); if (res.stars < 3 && !(end && lv < 11)) mk('ghost', 'Chơi lại lấy 3 sao', 'again'); } else mk('go', g.retry || 'Thử lại với số mới', 'again'); mk('ghost', 'Bản đồ', 'map'); body.append(row); panel.scrollTop = 0; region();
  });
}
function finish(w, me) {
  const i = ORDER.indexOf(w), nx = ORDER[i + 1], ok = passed(w) === 12; cur = { map: w }; body.innerHTML = ''; panel.classList.add('over'); body.append(el('div', 'bigstars', `<span class="sum">${starRow(1, 1)} ${total(w)}/36</span>`), el('h2', '', !ok ? 'Xong vòng cuối! Còn vài vòng trước chưa qua.' : nx ? `Phá đảo map ${i + 1}! Map ${WHERE[nx].toLowerCase()} đã mở.` : 'Bạn đã phá đảo cả ba map của MattPop!'), el('p', 'mission', GAMES[w].real)); const row = el('div', 'acts'), a = el('button', 'go', ok && nx ? 'Sang map ' + WHERE[nx].toLowerCase() : 'Về bản đồ'); a.onclick = () => { sfx('go'); if (ok && nx) showMap(nx); else showMap(w); }; row.append(a); body.append(row); if (me === session) sfx('win');
}
for (const b of document.querySelectorAll('.help')) b.onclick = () => { sfx('tap'); guide(cur?.world || E.active.name, 'Đã hiểu'); }; tipsChange(v => { save.noTips = !v; store(); });
$('#trial').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (!openLv('paper', i)) { sfx('bad'); replay(b, 'nope'); return; } sfx('go'); play('paper', i); };
$('#back').onclick = () => { sfx('off'); showMap(E.active.name); };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { E.sound = !E.sound; save.mute = !E.sound; store(); muteUI(); sfx('tap'); };
const muteUI = () => document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', !E.sound); b.setAttribute('aria-label', E.sound ? 'Tắt âm thanh' : 'Bật âm thanh'); }); muteUI();

let loaded = 0; pending.forEach(p => p.then(() => { loaded++; $('#fill').style.transform = `scaleX(${loaded / pending.length})`; }));
await Promise.all([...pending, Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 2500))])]); resize();
window.__play = play; window.__guide = guide;
const start = d => { showHome(); if (GAMES[d?.world]?.levels[d.lv]) play(d.world, d.lv); else if (GAMES[d?.map]) showMap(d.map); $('#boot').classList.add('bye'); setTimeout(() => $('#boot').remove(), 500); window.__ready = 1; if (!E.manual) startLoop(); };
window.claude?.hot?.snapshot?.(() => cur || {}); if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
