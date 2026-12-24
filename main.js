// Màn hình chính, bảng điều khiển, tính sao và luồng chơi.
import { E, Water, startLoop, clearStage, resize, render, update, sfx, homeBands, tween, ease } from './engine.js';
import { pending, U } from './models.js';
import { BANDS, WORLDS, GAMES } from './games.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const ROUNDS = 3, KEY = 'mattpop1';
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
save.stars ||= {}; save.band = Math.min(2, Math.max(0, save.band ?? 1)); if (save.mute) E.sound = false;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const total = id => (save.stars[id] || []).reduce((a, b) => a + (b || 0), 0);
const starRow = (n, of = 3) => `<span class="stars" role="img" aria-label="${n} trên ${of} sao">${Array.from({ length: of }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z"/></svg>`).join('')}</span>`;

const home = $('#home'), game = $('#game'), body = $('#body'), panel = $('#panel'), hud = $('#hud'), comp = $('#compass');
let session = 0, cur = null;

// ---------- màn hình chính ----------
$('#ages').append(...BANDS.map((b, i) => { const x = el('button', '', b.name); x.type = 'button'; x.onclick = () => { save.band = i; store(); sfx('tap'); drawHome(); }; return x; }));
// Bản so sánh: chỉ mở các màn đã trau chuốt xong
const READY = new Set(['dive']);
const cards = WORLDS.map(w => { const c = el('button', 'world'); c.type = 'button'; c.onclick = () => { if (!READY.has(GAMES[save.band][w.id].id)) return; sfx('go'); play(w.id, save.band, 0); }; $('#worlds').append(c); return c; });
function drawHome() {
  [...$('#ages').children].forEach((x, i) => x.setAttribute('aria-pressed', i === save.band));
  WORLDS.forEach((w, i) => { const g = GAMES[save.band][w.id]; cards[i].innerHTML = `<span class="tag"><b>${w.name}</b><strong>${g.name}</strong><em>${g.kind}</em><span class="pts">${READY.has(g.id) ? `${starRow(1, 1)} ${total(g.id)}/${ROUNDS * 3}` : 'Làm sau'}</span></span>`; cards[i].setAttribute('aria-disabled', !READY.has(g.id)); });
  layoutHome();
}
function layoutHome() {
  if (home.hidden) return; E.head = Math.round($('#head').getBoundingClientRect().bottom);
  homeBands().forEach((b, i) => Object.assign(cards[i].style, { left: b.x + 'px', top: (b.tall ? b.view.y : 0) + 'px', width: b.w + 'px', height: (b.tall ? innerHeight - E.head : innerHeight * 3) / 3 + 'px', paddingTop: b.tall ? 0 : E.head + 'px' }));
}
function showHome() { session++; cur = null; clearStage(); reset(); E.home = true; home.hidden = false; game.hidden = true; document.body.classList.remove('playing'); drawHome(); }

// ---------- vùng trống dành cho cảnh chơi ----------
function region() {
  if (game.hidden) return; const p = panel.getBoundingClientRect(), side = p.height > innerHeight * 0.55 && p.width < innerWidth * 0.6 || innerWidth > innerHeight; const top = $('#bar').getBoundingClientRect().bottom + 6;
  E.region = side ? { x: 8, y: top, w: p.left - 16, h: innerHeight - top - 10 } : { x: 4, y: top, w: innerWidth - 8, h: Math.max(160, p.top - top - 6) };
  hud.style.left = comp.style.left = E.region.x + E.region.w / 2 + 'px'; hud.style.top = top + 4 + 'px'; comp.style.left = E.region.x + 44 + 'px'; comp.style.top = top + 44 + 'px';
}
new ResizeObserver(region).observe(panel); addEventListener('resize', () => { region(); layoutHome(); }); new ResizeObserver(layoutHome).observe($('#head'));

function reset() { U.deep.value = U.harbor.value = U.wet.value = 0; U.wind.value.set(1, 0.2); E.area = [13.5, 11]; for (const n in E.worlds) { E.worlds[n].decor.visible = true; E.worlds[n].diorama.visible = E.home; } hud.hidden = comp.hidden = true; }

// ---------- các mảnh giao diện mà màn chơi dùng ----------
let nudge = null;
function makeUI(g) {
  let ctl; const need = () => ctl;
  const ui = {
    mission(t, facts) {
      body.innerHTML = ''; body.append(el('p', 'mission', t)); const dl = el('dl', 'facts'); dl.innerHTML = facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); body.append(dl);
      ctl = el('div', 'ctl'); body.append(ctl); const tip = el('details', 'tip', `<summary>Gợi ý</summary><p>${g.tip}</p>`); body.append(tip); panel.scrollTop = 0;
    },
    slider({ label, min, max, step, val, fmt, on }) {
      const o = { val }, b = el('label', 'slide', `<span>${label}</span><output></output>`), r = el('input'); Object.assign(r, { type: 'range', min, max, step, value: val, id: 'r' + need().children.length });
      const row = el('div', 'rangeRow'), mk = (d, t) => { const x = el('button', 'round', d < 0 ? '−' : '+'); x.type = 'button'; x.setAttribute('aria-label', t); x.onclick = e => { e.preventDefault(); r.value = +r.value + d * step; up(); sfx('tap'); }; return x; };
      const up = () => { o.val = +r.value; b.querySelector('output').innerHTML = fmt(o.val); r.style.setProperty('--p', ((o.val - min) / (max - min)) * 100 + '%'); r.setAttribute('aria-valuetext', fmt(o.val).replace(/<[^>]+>/g, '')); on && on(o.val); }; r.oninput = up; row.append(mk(-1, 'Giảm'), r, mk(1, 'Tăng')); ctl.append(b, row); b.htmlFor = r.id; up(); return o;
    },
    stepper({ label, min, max, step, val, fmt, on }) {
      const o = { val }, b = el('div', 'step', `<span>${label}</span>`), out = el('output'), mk = (d, t) => { const x = el('button', 'round', d < 0 ? '−' : '+'); x.type = 'button'; x.setAttribute('aria-label', `${t} ${label.toLowerCase()}`); x.onclick = () => { const v = Math.min(max, Math.max(min, o.val + d * step)); if (v !== o.val) { o.val = v; out.innerHTML = fmt(v); on && on(v); sfx(d > 0 ? 'tap' : 'off'); } }; return x; };
      out.innerHTML = fmt(val); b.append(mk(-1, 'Bớt'), out, mk(1, 'Thêm')); ctl.append(b); return o;
    },
    choice({ label, items, val, on }) { const b = el('div', 'choice', `<span>${label}</span>`), r = el('div', 'seg'); items.forEach(([v, t]) => { const x = el('button', '', t); x.type = 'button'; x.setAttribute('aria-pressed', v === val); x.onclick = () => { [...r.children].forEach(c => c.setAttribute('aria-pressed', c === x)); on(v); sfx('tap'); }; r.append(x); }); b.append(r); ctl.append(b); },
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
addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && nudge && e.target.type !== 'range') { e.preventDefault(); nudge(...d); } if (e.key === 'Escape' && !game.hidden) showHome(); });

// Chuyển cảnh: màn nước mở ra từ giữa, máy quay hạ dần xuống
const veil = $('#veil');
function replay(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
function enter() {
  update(0.001); render(); Water.calm(); E.zoom = 1.28; tween(1.1, k => (E.zoom = 1.28 - 0.28 * k), ease.out);
  if (E.active.name === 'sea') tween(0.35, () => {}).then(() => Water.splash(0, 0, 1.2, 0.6)); replay(veil, 'open'); replay(panel, 'in');
}
E.onPerf = p => { $('#fps').innerHTML = `<b>${Math.round(p.fps)}</b> hình/giây · khung chậm nhất ${Math.round(p.worst)} ms${p.level ? ' · giảm nét mức ' + p.level : ''}`; };

// ---------- luồng chơi ----------
async function play(world, band, round) {
  const me = ++session, g = GAMES[band][world]; cur = { world, band, round }; E.home = false; E.active = E.worlds[world]; E.active.fit = null; home.hidden = true; game.hidden = false; document.body.classList.add('playing');
  $('#name').textContent = g.name; $('#kind').textContent = g.kind;
  for (let r = round; r < ROUNDS; ) {
    clearStage(); reset(); cur.round = r; nudge = null; panel.classList.remove('run', 'over'); $('#dots').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i === r ? 'now' : (save.stars[g.id] || [])[i] ? 'ok' : ''}"></i>`).join(''); $('#dots').setAttribute('aria-label', `Thử thách ${r + 1} trên ${ROUNDS}`);
    const run = g.run(r, makeUI(g)); region(); E.snap = true; enter(); const res = await run; if (me !== session) return;
    const s = (save.stars[g.id] ||= []); s[r] = Math.max(s[r] || 0, res.stars); store(); const act = await showResult(g, r, res); if (me !== session) return; if (act === 'next') r++;
  }
  finish(g, me);
}
function showResult(g, r, res) {
  return new Promise(ok => {
    sfx(res.stars === 3 ? 'win' : res.stars ? 'land' : 'bad'); hud.hidden = true; if (E.hero) { const h = E.hero; if (res.stars === 3) tween(1.1, k => (h.userData.spin = k * 6.283)); }
    panel.classList.remove('run'); panel.classList.add('over'); body.innerHTML = ''; body.append(el('div', 'bigstars', starRow(res.stars)), el('h2', '', res.head)); const d = el('details', 'why', `<summary>Cách tính</summary>${res.why}`); d.open = res.stars < 3 && innerHeight > 700; body.append(d, el('details', 'tip', `<summary>Ngoài đời thì sao?</summary><p>${g.real}</p>`));
    const row = el('div', 'acts'), mk = (c, t, v) => { const x = el('button', c, t); x.type = 'button'; x.onclick = () => ok(v); row.append(x); return x; }; if (res.stars) { mk('go', r < ROUNDS - 1 ? 'Thử thách tiếp' : 'Hoàn thành', 'next'); if (res.stars < 3) mk('ghost', 'Làm lại với số mới', 'again'); } else mk('go', 'Thử lại với số mới', 'again'); body.append(row); panel.scrollTop = 0; region();
  });
}
function finish(g, me) {
  const t = total(g.id); cur = null; body.innerHTML = ''; panel.classList.add('over'); body.append(el('div', 'bigstars', `<span class="sum">${starRow(1, 1)} ${t}/${ROUNDS * 3}</span>`), el('h2', '', t === 9 ? 'Tuyệt đối! Bạn làm chủ dạng toán này.' : 'Xong nhiệm vụ!'), el('p', 'mission', g.real)); const row = el('div', 'acts'), a = el('button', 'go', 'Chọn nhiệm vụ khác'); a.onclick = () => { sfx('tap'); showHome(); }; row.append(a); if (t < 9) { const b = el('button', 'ghost', 'Chơi lại từ đầu'); b.onclick = () => { const w = E.active.name, k = GAMES.findIndex(x => x[w] === g); play(w, k, 0); }; row.append(b); } body.append(row); if (me === session) sfx('win');
}
$('#back').onclick = () => { sfx('off'); showHome(); };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { E.sound = !E.sound; save.mute = !E.sound; store(); muteUI(); sfx('tap'); };
const muteUI = () => document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', !E.sound); b.setAttribute('aria-label', E.sound ? 'Tắt âm thanh' : 'Bật âm thanh'); }); muteUI();

let loaded = 0; pending.forEach(p => p.then(() => { loaded++; $('#fill').style.transform = `scaleX(${loaded / pending.length})`; }));
await Promise.all([...pending, Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 2500))])]); resize();
window.__play = play;
const start = d => { showHome(); if (d?.world && WORLDS.some(w => w.id === d.world) && BANDS[d.band] && d.round < ROUNDS) play(d.world, d.band, d.round | 0); $('#boot').classList.add('bye'); setTimeout(() => $('#boot').remove(), 500); window.__ready = 1; if (!E.manual) startLoop(); };
window.claude?.hot?.snapshot?.(() => cur || {}); if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
