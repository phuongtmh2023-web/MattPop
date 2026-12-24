// Cảnh sống ở màn hình chính: khinh khí cầu có robot cua vẫy tay, robot bơi với rùa, robot đứng bên đường.
import { T, E } from './engine.js';
import { balloon } from './sky.js';
import { robo } from './robo.js';
import { oak } from './nature.js';
import { anime } from './anime.js';

const on = (w, o, f) => w.tick.push((t, d) => { if (o.visible && o.parent?.visible) f(t, d); });
// Cảnh ở màn hình ngang bị xoay 90 độ, nên các vật này đứng trong nhóm xoay ngược lại để luôn thẳng đứng
const up = n => { const w = E.worlds[n], g = new T.Group(); w.diorama.add(g); w.tick.push(() => (g.rotation.y = E.home && !wide() ? -Math.PI / 2 : 0)); return g; }, wide = () => innerWidth <= innerHeight;
const sky = E.worlds.sky, S = up('sky'), balls = [[[-0.1, -0.75, 2.15], [2.35, -0.55, 1.45], 5.2, 0], [[-1.95, 1.75, 0.75], [-3.0, -0.3, 0.8], 3.2, 2], [[1.95, -2.5, 0.62], [-0.6, -1.7, 0.5], 2.4, 4]].map(([a, c, y, k]) => { // ngả thân cầu về phía máy quay để thấy cả vỏ, giỏ và phi công
  const h = new T.Group(), b = balloon(h, k ? [0x18b8a0, 0, 0xffb400, 0, 0x8a5be0][k] : undefined); h.rotation.x = -0.98; S.add(h); b.g.position.y = -1.25; let u = 0;
  on(sky, h, (t, d) => { const [x, z, s] = wide() ? c : a, q = t + k * 1.7, fire = Math.sin(q * 0.9) > 0.35 ? 1 : 0; h.scale.setScalar(s); u += (fire - u) * Math.min(1, d * 8); h.position.set(x + Math.sin(q * 0.33) * (k ? 0.5 : 0.25), y + Math.sin(q * 0.5) * 0.3, z + Math.sin(q * 0.47) * 0.2 - u * 0.1); b.g.rotation.set(Math.sin(q * 0.6) * 0.05, 0.35 + Math.sin(q * 0.21) * 0.35, Math.sin(q * 0.43) * 0.06); b.bas.rotation.z = Math.sin(q * 0.9) * 0.06; b.set(u, q, Math.sin(q * 0.7) * 0.06, 0.03, 0.1, 0); b.bot.userData.act(q, d, { pose: u > 0.4 ? 'fly' : 'wave', pull: u }); }); return b;
});
sky.tick.push(() => E.home && anime(sky.scene));
[[0.6, -3.7, 1.25], [3, -3.4, 1.05], [-3.4, 3.7, 1.2], [3.9, 3.6, 0.95]].forEach(([x, z, s], i) => { const o = oak(s, i); o.position.set(x, 0, z); E.worlds.land.diorama.add(o); });
export const paint = c => balls[0].paint(c);
for (const [n, tilt, h, a, c] of [['sea', -1.0, 2.5, [-1.35, 2.2, 0.5], [-2.9, 2.2, 0.9]], ['land', -0.85, 2.1, [1.95, 0.2, 1.15], [-3.1, 0.2, 1.75]]]) { const o = robo(h), g = new T.Group(); g.add(o); g.rotation.x = tilt; up(n).add(g); on(E.worlds[n], g, (t, d) => { const p = wide() ? c : a, k = n === 'sea' ? 1 : 0; g.position.set(p[0] + Math.sin(t * 0.3) * 0.25 * k, p[1], p[2] + Math.cos(t * 0.4) * 0.2 * k); o.rotation.z = Math.sin(t * 0.7) * 0.1 * k; o.userData.act(t, d, { pose: 'wave', x: k * 2 }); }); }
