// Buồng lái dùng chung cho các map tự điều khiển: nút giữ, phím, máy quay bám theo, lời nhắc. Mọi thứ tự dọn khi rời màn.
import { T, E, burner } from './engine.js';

export const TOUCH = matchMedia('(pointer: coarse)').matches;
/* pads: [{ k, t, kb, keys, cls, tap }] theo thứ tự trái sang phải; hai nút đầu nằm bên trái màn hình.
   inst: HTML bảng đồng hồ · view(W, H): { x, y, h } điểm nhìn và chiều cao khung nhìn, đơn vị cảnh */
export function cockpit({ pads, inst, view, tilt = 0.12, map = true }) {
  const W = E.active, cam = W.cam, fov = cam.fov, panel = document.getElementById('panel'), fly = document.createElement('div'), ctl = {}, off = [], on = (o, e, f, x) => { o.addEventListener(e, f, x); off.push(() => o.removeEventListener(e, f)); };
  fly.id = 'fly'; fly.className = 'brief deck'; fly.innerHTML = `${map ? '<canvas id="radar" width="420" height="250"></canvas>' : ''}<div id="inst">${inst}</div><p id="hint"></p><div id="deck">${pads.map((p, i) => `<button type="button" id="p${p.k}" class="${p.cls || ''}"${i === 2 ? ' data-r' : ''}><span>${p.t}</span><small class="kb">${p.kb}</small></button>`).join('')}</div>`; document.getElementById('game').append(fly);
  const $ = i => fly.querySelector('#' + i), hint = $('hint'), me = { ctl, $, fly, live: false, sayT: 0 };
  const set = (p, v) => { if (v && !me.live) return; if (!!ctl[p.k] === !!v) return; ctl[p.k] = v ? 1 : 0; $('p' + p.k).classList.toggle('on', !!v); if (v) p.tap?.(); };
  for (const p of pads) { ctl[p.k] = 0; const b = $('p' + p.k); on(b, 'pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(p, 1); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, () => set(p, 0)); on(b, 'contextmenu', e => e.preventDefault()); }
  const key = (e, v) => { if (!me.live) return; const p = pads.find(p => p.keys.includes(e.key.length === 1 ? e.key.toLowerCase() : e.key)); if (!p) return; e.preventDefault(); if (!e.repeat) set(p, v); };
  on(window, 'keydown', e => key(e, 1)); on(window, 'keyup', e => key(e, 0)); on(window, 'blur', () => pads.forEach(p => set(p, 0)));
  // máy quay nhìn ngang, bám mượt; bánh xe chuột để phóng to thu nhỏ
  let zoom = 1, aim = null; on(document.getElementById('gl'), 'wheel', e => (zoom = Math.max(0.65, Math.min(1.6, zoom * (1 + e.deltaY * 0.001)))), { passive: true });
  E.fly = (c, w, h) => {
    const v = view(w, h), k = 1 - Math.exp(-5 * E.dt), H = v.h * zoom, D = H / 2 / Math.tan((c.fov * Math.PI) / 360); const a = v.tilt ?? tilt; if (!aim) aim = { x: v.x, y: v.y, z: v.z || 0, D, a }; aim.a += (a - aim.a) * k; aim.z += ((v.z || 0) - aim.z) * k; aim.x += (v.x - aim.x) * k; aim.y += (v.y - aim.y) * k; aim.D += (D - aim.D) * k; E.camD = aim.D;
    const s = E.shake, q = E.time * 40; E.shake *= Math.exp(-4 * E.dt); c.aspect = w / h; c.near = aim.D * 0.3; c.far = aim.D + 90; c.position.set(aim.x + Math.sin(q) * s * 0.4, aim.y + aim.D * Math.sin(aim.a) + Math.cos(q * 1.3) * s * 0.4, aim.z + aim.D * Math.cos(aim.a)); c.lookAt(aim.x, aim.y, aim.z);
    const br = !me.live && !panel.classList.contains('away'); c.setViewOffset(w, h, br && w > h ? Math.min(200, w * 0.17) : 0, br && w <= h ? h * 0.2 : w <= h ? h * 0.04 : 0, w, h); c.updateMatrixWorld();
  };
  me.say = (t, bad, s = 3.2) => { hint.textContent = t; hint.classList.toggle('bad', !!bad); me.sayT = s; };
  E.tickers.push((t, dt) => { me.sayT -= dt; hint.style.opacity = me.sayT > 0 ? 1 : 0; });
  me.start = () => { panel.classList.add('away'); fly.classList.remove('brief'); me.live = true; document.activeElement?.blur?.(); };
  me.stop = () => { me.live = false; pads.forEach(p => { ctl[p.k] = 0; $('p' + p.k).classList.remove('on'); }); burner(false); };
  me.dispose = () => { me.stop(); fly.remove(); off.splice(0).forEach(f => f()); E.fly = null; };
  me.end = () => { me.stop(); panel.classList.remove('away'); fly.classList.add('brief'); };
  const old = E.undo; E.undo = () => { old?.(); me.stop(); E.fly = null; E.sim = null; cam.fov = fov; fly.remove(); panel.classList.remove('away'); off.splice(0).forEach(f => f()); };
  return me;
}
// Thanh lực hình thước kẻ học sinh: giữ nút thì kim chạy lên rồi chạy về, thả ra là lấy lực đang chỉ
export function ruler(fly, { from = 0, max, unit, step = 1, name = 'Lực' }) {
  const o = document.createElement('div'), n = Math.round((max - from) / step), P = v => ((v - from) / (max - from)) * 100; o.id = 'ruler'; o.innerHTML = `<b>${name}</b><div class="rl"><s></s>${Array.from({ length: n * 5 + 1 }, (_, i) => `<i class="${i % 5 ? '' : 'big'}" style="left:${(i / (n * 5)) * 100}%">${i % 5 ? '' : `<em>${+(from + (i / 5) * step).toFixed(1)}</em>`}</i>`).join('')}<u></u></div><output></output>`; fly.append(o);
  const s = o.querySelector('s'), u = o.querySelector('u'), out = o.querySelector('output'); let t = -1;
  return { el: o, set(v) { s.style.width = u.style.left = P(v) + '%'; out.textContent = v.toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' ' + unit; }, press() { t = 0; }, cancel() { t = -1; o.classList.remove('hot'); }, get on() { return t >= 0; }, tick(dt, k = 1.5) { t += dt / k; o.classList.add('hot'); const q = 1 - Math.abs(1 - (t % 2)); return from + (max - from) * q; } };
}
