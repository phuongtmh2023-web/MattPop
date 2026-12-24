// Chạy thử bản vẽ mẫu của cả 12 vòng xây cầu bằng đúng vật lý của game: node dev/bridge.mjs
import { LEVELS } from '../levels.js'; import { trial, costOf, MATS, len } from '../truss.js';
let bad = 0;
LEVELS.forEach((L, i) => { const r = [[1, 1500], [1.6, 1500], [2.4, 1500], [2.8, 1500], [1.6, 2700], [2.4, 3900]].map(([v, h]) => trial(L.sol, L, v, h)), bare = trial(L.sol.filter(m => m.k === 'road'), L).ok, long = L.sol.some(m => len(m) > MATS[m.k].max + 1e-6 || !L.use.includes(m.k)), z = L.ship, hit = z && L.sol.some(m => { for (let u = 0.05; u < 1; u += 0.05) { const x = m.a[0] + (m.b[0] - m.a[0]) * u, y = m.a[1] + (m.b[1] - m.a[1]) * u; if (x > z[0] && x < z[1] && y < z[2] - 0.01) return true; } }); const ok = r.every(q => q.ok) && !bare && !long && !hit && costOf(L.sol) <= L.budget; if (!ok) bad++;
  console.log(i + 1, ok ? 'ĐẠT' : 'LỖI', L.t, 'giá', costOf(L.sol).toFixed(0), 'mốc 3 sao', L.gold, 'tiền', L.budget, 'tải', r.map(q => (q.peak * 100).toFixed(0) + '%').join(' '), bare ? 'chỉ đường cũng qua!' : '', long ? 'thanh quá dài' : '', hit ? 'chạm lối tàu' : ''); });
process.exit(bad ? 1 : 0);
