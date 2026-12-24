// Kiểm tra vật lý bi và độ khó: node dev/marble.mjs
import { ball, step, shoot, play, outs, think, rack, H } from '../marble.js';
const F = { hx: 7.5, hz: 4.5 }, near = (a, b, e) => Math.abs(a - b) <= e, T = [], ok = (n, v, x) => { T.push(v); console.log(v ? 'ĐẠT' : 'LỖI', n, x); };
{ const b = ball(-7, 0, 0.3), W = { hx: 99, hz: 99 }; shoot([b], b, 0, 5); while (step([b], W)); ok('búng 5 ô thì lăn 5 ô', near(b.x, -2, 0.06), (b.x + 7).toFixed(2)); }
{ const b = ball(0, 0, 0.3); shoot([b], b, 0.7, 12); let a = null; while (step([b], F, k => k === 'wall' && !a && (a = [b.vx, b.vz]))) if (a) break; ok('góc dội bằng góc tới', near(Math.abs(Math.atan2(b.vz, b.vx)), 0.7, 0.03), Math.abs(Math.atan2(b.vz, b.vx)).toFixed(3)); }
{ const a = ball(0, 0, 0.3), b = ball(2, 0, 0.3); shoot([a, b], a, 0, 10); let p0 = 0, p1 = 0; const W = { hx: 99, hz: 99 }; for (;;) { p0 = a.vx + b.vx; let h = 0; step([a, b], W, () => (h = 1)); if (h) { p1 = a.vx + b.vx; break; } } ok('va chạm giữ nguyên động lượng', near(p0, p1, 0.05), p0.toFixed(2) + ' -> ' + p1.toFixed(2)); }
const pick = (B, ci, s) => { const g = think(B, ci, F, R, s); let r; do r = g.next(); while (!r.done); return r.value; }, R = 2.3; let w = [0, 0], turns = 0;
for (let m = 0; m < 40; m++) { let B = [ball(-5.5, 0.9, 0.36), ball(5.5, -0.9, 0.36), ...rack(7)], who = m % 2, s = [0, 0], t = 0; while (Math.max(...s) < 4 && t < 60) { t++; const c = pick(B, who, who ? 0.45 : 0.8), r = play(B, who, c.dir, c.d, F, R); B = r.B; B.forEach(b => (b.vx = b.vz = b.ux = b.uz = 0)); s[who] += r.n; if (!r.n) who = 1 - who; } w[s[0] >= 4 ? 0 : 1]++; turns += t; }
ok('trận đấu kết thúc gọn', turns / 40 < 14, `${(turns / 40).toFixed(1)} lượt mỗi trận, người chơi khá thắng ${w[0]}/40`); process.exit(T.every(Boolean) ? 0 : 1);
