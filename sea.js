// Map dưới biển: trục vớt bằng túi khí. Vật chìm, nổi, lao vọt hay lật đều do lực đẩy Archimedes và mô men quyết định.
import { T, E, Water, uTime, wait, label, burst, sfx } from './engine.js';
import * as M from './models.js';
import { pick, N, why, add, side, robot, seg, tube, waterMat, sheet, NS, MX, Q, S, P3 } from './stage.js';

const TOP = 8.2;
const backMat = () => new T.ShaderMaterial({ depthWrite: false, uniforms: { uT: uTime }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uT;' + NS + `void main(){vec2 p=(vU-.5)*vec2(80.,1.);float y=vU.y;vec3 c=mix(vec3(.010,.13,.19),vec3(.10,.55,.58),pow(y,1.4));float a=p.x*.32-y*1.6;float r=pow(ns(vec2(a*2.3+uT*.09,uT*.13)),2.)*.8+pow(ns(vec2(a*6.-uT*.12,3.)),3.)*.6;c+=vec3(.35,.75,.62)*r*pow(y,1.5)*.55;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const skyMat = () => new T.ShaderMaterial({ depthWrite: false, uniforms: { uT: uTime }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float uT;' + NS + `void main(){float y=(p.y+20.)*.12;float c=smoothstep(.5,.85,ns(vec2(p.x*.16+uT*.03,y*2.2))*.65+ns(vec2(p.x*.5+uT*.05,y*6.))*.35);vec3 k=mix(vec3(.72,.92,.95),vec3(.28,.63,.87),clamp(y,0.,1.));gl_FragColor=vec4(mix(k,vec3(1.),c*.8),1.);
  #include <colorspace_fragment>
  }` });
function wreck(kind) {
  const g = new T.Group();
  if (kind === 0) { const w = M.toy(0x8a4f26, { roughness: 0.6, clearcoat: 0.3 }), y = M.toy(0xffc02e, { metalness: 0.5 }); M.box(g, w, 0, -0.1, 0, 1.9, 0.9, 1.2, 0.08); const l = M.cyl(g, w, 0, 0.34, 0, 0.6, 1.88, 0, Math.PI / 2); l.scale.set(0.42, 1.88, 0.6); for (const x of [-0.72, 0, 0.72]) M.box(g, y, x, 0.05, 0, 0.16, 1.24, 1.26, 0.04); M.box(g, y, 0, 0.15, 0.64, 0.4, 0.42, 0.1, 0.04); }
  if (kind === 1) { const m = M.toy(0xcdd3cf, { roughness: 0.7, clearcoat: 0.2 }), d = M.toy(0x9aa8a4, { roughness: 0.7, clearcoat: 0.2 }); M.box(g, m, 0, 0, 0, 2.3, 1.1, 1.1, 0.07); for (let i = 0; i < 5; i++) M.box(g, d, -0.9 + i * 0.45, 0, 0.53, 0.2, 0.8, 0.1, 0.04); M.box(g, d, 0, 0.53, 0, 2.36, 0.12, 1.16, 0.04); M.box(g, d, 0, -0.5, 0, 2.36, 0.12, 1.16, 0.04); }
  if (kind === 2) { const s = M.ship(); s.scale.set(1.35, 1.2, 1.2); s.position.y = -0.65; g.add(s); }
  return g;
}
const MATS = [['đá hoa cương', 2.7], ['bê tông', 2.4], ['đá cẩm thạch', 2.6]];

const METAL = [['đồng thau', 8.5], ['gang', 7], ['thép', 8]];
/* give: cách đề bài cho biết khối lượng và thể tích · atm: áp suất ở độ sâu đó (khí bơm từ mặt nước bị nén lại) · brine: hồ rất mặn, nước nặng hơn */
const LV = [
  { t: 'Chiếc rương đầu tiên', o: 0, give: 'mass', msg: 'Rương châu báu nằm dưới đáy vịnh. Bơm túi khí vừa đủ để nó nổi lên từ từ. Bơm quá tay, nó lao vọt lên và vỡ.' },
  { t: 'Nhãn ghi lạ', o: 0, give: 'kg', msg: 'Nhãn trên rương ghi bằng ki-lô-gam và lít. Đổi đơn vị cẩn thận rồi hãy bơm khí.' },
  { t: 'Khối đá đền cổ', o: 1, give: 'dens', msg: 'Khối đá của ngôi đền chìm. Không có cân, bạn phải tự tính nó nặng bao nhiêu.' },
  { t: 'Trùm: Rương kim loại', boss: 1, o: 0, give: 'metal', msg: 'Rương đúc đặc bằng kim loại. Chỉ biết khối lượng, còn thể tích phải tự suy ra.' },
  { t: 'Tàu nghiêng', o: 2, give: 'mass', msg: 'Tàu đắm nặng lệch một bên. Chia khí cho hai túi để tàu vừa nổi, vừa giữ thăng bằng.' },
  { t: 'Vùng nước sâu', o: 0, give: 'mass', atm: [2, 3], msg: 'Khí bơm từ thuyền xuống sâu bị nước ép nhỏ lại. Phải bơm nhiều hơn mới đủ.' },
  { t: 'Cân dưới nước', o: 1, give: 'water', msg: 'Thợ lặn móc cân vào khối đá ngay dưới nước. Số trên cân nói cho bạn điều gì?' },
  { t: 'Trùm: Tàu dưới vực', boss: 1, o: 2, give: 'mass', atm: [2, 3], msg: 'Tàu vừa lệch vừa nằm sâu. Tính khí cho từng túi rồi nhân với độ nén.' },
  { t: 'Hồ nước mặn', o: 0, give: 'mass', brine: 1, msg: 'Hồ này mặn như Biển Chết, nước nặng hơn nên đẩy mạnh hơn. Đừng bơm quá tay.' },
  { t: 'Cột đá ở đáy sâu', o: 1, give: 'dens', atm: [2, 3, 4], msg: 'Khối đá nằm rất sâu. Tính trọng lượng từ kích thước, rồi tính khí bị nén.' },
  { t: 'Tàu trong hồ mặn', o: 2, give: 'mass', brine: 1, msg: 'Tàu lệch trọng tâm trong hồ nước mặn. Nước ở đây nặng 12 kN mỗi m³.' },
  { t: 'Trùm: Kho báu cuối cùng', boss: 1, o: 2, give: 'kg', atm: [3, 4], brine: 1, msg: 'Con tàu chở kho báu của cả vương quốc. Sâu, mặn và nặng lệch. Tất cả những gì bạn đã học nằm ở đây.' },
];
export const salvage = {
  id: 'sea', name: 'Thợ trục vớt', kind: 'Định luật Archimedes', levels: LV,
  tip: 'Nước đẩy vật lên một lực bằng trọng lượng phần nước bị chiếm chỗ, tính cho cả vật lẫn túi khí. Tổng lực đẩy phải nhỉnh hơn trọng lượng một chút. Hai túi cân bằng khi khí mỗi bên × khoảng cách tới trọng tâm bằng nhau. Ở 3 atm, khí chỉ còn 1/3 thể tích.',
  real: 'Thợ trục vớt thật dùng đúng loại túi khí này. Khi nổi lên, khí nở ra và lực đẩy tăng dần, nên túi có van xả để giữ thể tích. Màn này coi van giữ thể tích không đổi và bỏ qua trọng lượng túi.',
  async run(r, ui) {
    const L = LV[r], w = E.active, rw = L.brine ? 12 : 10, atm = L.atm ? pick(L.atm) : 1; side(1.24, [0, 4.5, 0], [0x0f6a74, 5, 34]); E.area = [15.5, 12.4];
    // ---- đề bài ----
    let W, vol, facts, d1 = 1, d2 = 1, sol, name = ['Rương', 'Khối đá', 'Tàu'][L.o], how; const half = x => [x / 2, x / 2], up = x => Math.floor(x * 2 + 1e-6) / 2 + 0.5;
    if (L.o === 2) { const [p, q] = pick([[1, 2], [2, 1], [1, 3], [2, 3], [3, 2]]), k = pick(p + q > 4 ? [1, 1.5] : [1.5, 2, 2.5]); d1 = p * 2; d2 = q * 2; sol = [q * k, p * k]; vol = pick([2, 3, 4]); W = (vol + sol[0] + sol[1]) * rw - 3; }
    else if (L.give === 'dens' || L.give === 'water') { const [mn, rho] = pick(MATS), [a, b, c] = pick([[2, 1, 1.5], [2, 1.5, 1], [2.5, 1, 1], [2, 2, 1]]); vol = a * b * c; W = rho * vol * 10; sol = half(up((W - vol * rw) / rw)); name = 'Khối ' + mn; how = `Thể tích: ${[a, b, c].map(v => N(v)).join(' × ')} = ${N(vol)} m³. Trọng lượng: ${N(vol)} × ${N(rho)} × 10 = <b>${N(W)} kN</b>`; facts = L.give === 'water' ? [['Cân trên bờ', N(W) + ' kN'], ['Cân dưới nước', N(W - vol * rw) + ' kN']] : [['Kích thước', `${[a, b, c].map(v => N(v)).join(' × ')} m`], ['1 m³ ' + mn, N(rho) + ' tấn']]; }
    else if (L.give === 'metal') { const [mn, rho] = pick(METAL); vol = pick([0.5, 1, 1.5]); W = rho * vol * 10; sol = half(up((W - vol * rw) / rw)); facts = [['Khối lượng rương', N(W / 10, 2) + ' tấn'], ['1 m³ ' + mn, N(rho) + ' tấn']]; how = `Trọng lượng: ${N(W / 10, 2)} × 10 = <b>${N(W)} kN</b>. Thể tích: ${N(W / 10, 2)} : ${N(rho)} = ${N(vol)} m³`; }
    else { vol = pick([1.5, 2, 2.5, 3]); const x = pick([3, 3.5, 4, 4.5, 5]); W = (vol + x) * rw - 3; sol = half(x); }
    if (!facts) facts = L.give === 'kg' ? [['Khối lượng ' + name.toLowerCase(), N(W * 100, 0) + ' kg'], ['Thể tích ' + name.toLowerCase(), N(vol * 1000, 0) + ' lít']] : [['Khối lượng ' + name.toLowerCase(), N(W / 10, 2) + ' tấn'], ['Thể tích ' + name.toLowerCase(), N(vol) + ' m³']];
    if (L.o === 2) facts.push(['Trọng tâm cách túi trái', d1 + ' m'], ['Trọng tâm cách túi phải', d2 + ' m']); how ||= (L.give === 'kg' ? `Đổi: ${N(W * 100, 0)} kg = ${N(W / 10, 2)} tấn, ${N(vol * 1000, 0)} lít = ${N(vol)} m³. ` : '') + `Trọng lượng: ${N(W / 10, 2)} × 10 = <b>${N(W)} kN</b>`;
    E.sol = sol.map(x => x * atm); const need = W - vol * rw;
    // ---- cảnh ----
    const back = add(new T.Mesh(new T.PlaneGeometry(90, TOP + 1), backMat())); back.position.set(0, TOP / 2 - 0.5, -13); back.renderOrder = -4;
    sheet(60, 14.6, TOP, -5.9, waterMat(0x0b6470, 0x35b3a8, 0.93, [0.25, 0.12], '.12'), 160, 60); E.waterY = TOP;
    const rim = add(new T.Mesh(new T.PlaneGeometry(60, 0.09), new T.MeshBasicMaterial({ color: 0xd8fff6, transparent: true, opacity: 0.75 }))); rim.position.set(0, TOP - 0.03, 1.42);
    const skyP = add(new T.Mesh(new T.PlaneGeometry(140, 40), skyMat())); skyP.position.set(0, TOP + 19.5, -13.2);
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = s * (3.6 + ((i * 1.37) % 6)), z = -7 + ((i * 2.9) % 9.5); if (i % 3 === 0) { const k = add(M.rock(0.4 + (i % 5) * 0.16, i)); k.position.set(x, 0.1, z); } else if (i % 3 === 1) { const c = add(M.coral(i, 0.8 + (i % 4) * 0.15)); c.position.set(x, 0, z); } else M.weeds(w.root, x, z, 12); }
    [[-4, 5.2, -2.6, 0xff8a2b], [3.5, 3.1, -3.4, 0xffd23c], [1.5, 6, -4.5, 0x5a8bff], [-5.5, 2.4, -4, 0xb06be0], [5, 5.6, -2.8, 0xff6257]].forEach(([x, y, z, c], i) => { const f = add(M.fish(c, 0.8)); E.tickers.push(t => { const a = t * (0.3 + i * 0.05) + i * 2; f.position.set(x + Math.cos(a) * 2.2, y + Math.sin(t * 0.8 + i) * 0.3, z + Math.sin(a) * 1.2); f.rotation.y = -Math.atan2(Math.cos(a) * 1.2, -Math.sin(a) * 2.2); f.userData.flap(t * 5 + i, 1.4); }); });
    const boat = add(M.boat()); boat.scale.setScalar(1.5); boat.position.set(-3.4, TOP - 0.12, -1.4); E.tickers.push(Water.floater(boat, { tilt: 1.2, size: 0.9 })); const bot = robot(-3.05, TOP + 0.5, -1.4, 1.9);
    // ---- vật và túi khí ----
    const OFF = L.o === 2 ? (d2 - d1) / (d1 + d2) : 0, HW = L.o === 2 ? 1.75 : 0.72, REST = L.o === 2 ? 0.62 : 0.58, cg = OFF * HW * -1, att = [[-HW, 0.75], [HW, 0.75]], body = add(new T.Group()), obj = wreck(L.o); body.add(obj); obj.position.x = -cg; // gốc quay đặt ở trọng tâm
    const bags = [0, 1].map(i => { const g = add(new T.Group()), m = M.toy(i ? 0xffc02e : E.skin, { roughness: 0.38 }), geo = new T.SphereGeometry(1, 40, 30), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), s = 1 + 0.035 * Math.cos(a * 10) * (1 - y * y); const q = y < 0 ? 1 - 0.42 * y * y : 1; p.setX(k, p.getX(k) * s * q); p.setZ(k, p.getZ(k) * s * q); p.setY(k, y < 0 ? y * 1.25 : y); } geo.computeVertexNormals(); const o = new T.Mesh(geo, m); o.castShadow = true; g.add(o); return { g, o, v: 0, r: 0.3, x: 0, vx: 0, y: 0, vy: 0, ph: i * 2 }; });
    const ropes = add(new T.InstancedMesh(tube, M.matte(0xf4f0dc), 2)); ropes.frustumCulled = false; const vols = [0, 0], s = { x: 0, y: REST, vy: 0, a: 0, w: 0, on: false, top: 0, wet: true, F: 0 }; const A1 = new T.Vector3(), B1 = new T.Vector3();
    const rad = v => 0.24 + 0.46 * Math.cbrt(v), LEN = 1.0, pos = i => { const lx = att[i][0] - cg, ly = att[i][1], c = Math.cos(s.a), n = Math.sin(s.a); return [s.x + lx * c - ly * n, s.y + lx * n + ly * c]; };
    bags.forEach((b, i) => { const p = pos(i); b.x = p[0]; b.y = p[1] + LEN; });
    const sub = (y, h) => Math.min(1, Math.max(0, (TOP - (y - h)) / (2 * h))); // phần chìm dưới nước
    const step = q => {
      let F = vol * rw * sub(s.y, 0.6), tq = 0;
      bags.forEach((b, i) => { const f = b.v * rw * sub(b.y, b.r), p = pos(i); F += s.on ? f : 0; tq += (s.on ? f : 0) * (p[0] - s.x); });
      const net = F - W, m = (W / 8) * 1.5, water = sub(s.y, 0.6); s.F = F; let ay = (net - 6 * s.vy * Math.abs(s.vy) * (0.15 + water) - 1.2 * s.vy) / m;
      if (s.y <= REST && s.vy <= 0 && ay < 0) { ay = 0; s.vy = 0; s.y = REST; if (s.on) { const lim = Math.max(-0.16, Math.min(0.16, tq / W)); s.a += (lim - s.a) * 1.5 * q; } s.w = 0; } else { s.w += (tq / (W * 0.45) - s.w * 2.2) * q; s.a += s.w * q; s.a = Math.max(-1.2, Math.min(1.2, s.a)); }
      s.vy += ay * q; s.y = Math.max(REST, s.y + s.vy * q);
      bags.forEach((b, i) => { const p = pos(i), gap = Math.max(0.2, LEN * 0.55 + b.r * 0.8); b.vx += ((p[0] - b.x) * 30 + (i ? 1 : -1) * Math.max(0, bags[0].r + bags[1].r - Math.abs(bags[1].x - bags[0].x)) * 60 - b.vx * 4) * q; b.vy += ((p[1] + gap - b.y) * 160 + 0 - b.vy * 14 + s.vy * 14) * q; b.x += b.vx * q; b.y += b.vy * q; });
    };
    const BN = 80, bub = add(new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: 0xeafffb, roughness: 0.05, transparent: true, opacity: 0.55 }), BN)), bl = Array.from({ length: BN }, () => ({ x: 0, y: 99, z: 0, r: 0 })); bub.frustumCulled = false; let bi = 0; const bubble = (x, y, z, n = 1) => { while (n--) Object.assign(bl[bi++ % BN], { x: x + (Math.random() - 0.5) * 0.5, y, z: z + (Math.random() - 0.5) * 0.5, r: 0.03 + Math.random() * 0.07 }); };
    let acc = 0, bt = 0, wasUp = false;
    E.tickers.push((t, dt) => {
      acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 240) { step(1 / 240); acc -= 1 / 240; }
      body.position.set(s.x, s.y, 0); body.rotation.z = s.a; bags.forEach((b, i) => { const v = vols[i]; if (Math.abs(b.v - v) > 0.01) { b.v += (v - b.v) * (1 - Math.exp(-5 * dt)); if (Math.random() < 0.4) bubble(b.x, b.y - b.r, 0.3); } b.r = rad(b.v); const k = b.v < 0.15 ? 0.45 : 1, wob = Math.sin(t * 2.3 + b.ph) * 0.02 - Math.max(-0.12, Math.min(0.12, b.vy * 0.02)); b.o.scale.set(b.r * (1 + wob) * (k < 1 ? 0.7 : 1), b.r * (1 - wob), b.r * (1 + wob) * k); b.g.position.set(b.x, b.y, 0); b.g.rotation.z = (pos(i)[0] - b.x) * 0.25 + Math.sin(t * 0.9 + b.ph) * 0.03; const p = pos(i); seg(ropes, i, A1.set(p[0], p[1] - 0.25, 0), B1.set(b.x, b.y - b.r * 1.1, 0), 0.035); }); ropes.instanceMatrix.needsUpdate = true;
      bt += dt; if (bt > 0.09 && s.on && Math.abs(s.vy) > 0.15) { bt = 0; bubble(s.x + (Math.random() - 0.5) * 2, s.y - 0.4, 0, 2); }
      bl.forEach((b, i) => { if (b.y < TOP) { b.y += (0.9 + b.r * 9) * dt; b.x += Math.sin(t * 4 + i) * 0.25 * dt; if (b.y >= TOP) { Water.splash(b.x, b.z, 0.05, 0.25); b.y = 99; } } S.setScalar(b.y < TOP ? b.r : 0.0001); bub.setMatrixAt(i, MX.compose(P3.set(b.x, Math.min(b.y, TOP), b.z), Q.identity(), S)); }); bub.instanceMatrix.needsUpdate = true;
      const out = Math.max(...bags.map(b => b.y + b.r)) > TOP; if (out && !wasUp) { const k = Math.min(1.8, 0.4 + s.vy * 0.7); Water.splash(bags[0].x, 0, k, 0.7); Water.splash(bags[1].x, 0, k, 0.7); sfx('water'); s.hit = s.vy; } wasUp = out;
    });
    // ---- nhãn: mũi tên lực ----
    const arrow = (c, cls) => { const g = add(new T.Group()), m = new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), a = M.box(g, m, 0, 0.5, 0, 0.13, 1, 0.13, 0.02), h = new T.Mesh(new T.ConeGeometry(0.2, 0.34, 20), m); g.add(h); a.renderOrder = h.renderOrder = 6; a.castShadow = false; return { g, l: label('', 0, 0, 0, cls), set(x, y, len) { g.position.set(x, y, 1.1); a.scale.y = Math.abs(len); a.position.y = len / 2; h.position.y = len; h.rotation.x = len < 0 ? Math.PI : 0; } }; };
    const aW = arrow(0xff5a3c, 'bad'), aF = arrow(0x4be3c5, ''); aF.g.visible = false; aF.l.el.hidden = true;
    E.tickers.push(() => { aW.set(s.x, s.y - 0.1, -0.95); aW.l.p.set(s.x + 0.95, s.y - (L.o === 2 ? 1.5 : 0.75), 1.1); aW.l.set(L.give !== 'mass' && L.give !== 'water' && !s.on ? 'trọng lượng ?' : `nặng ${N(W, 0)} kN`); if (s.on) { aF.g.visible = true; aF.l.el.hidden = false; const n = (s.F / W) * 0.95; aF.set(s.x, s.y + 0.1, Math.max(0.2, n)); aF.l.p.set(s.x + (L.o === 2 ? 0 : 1.1), s.y + (L.o === 2 ? 1.25 : 0.55), 1.1); aF.l.set(`đẩy lên ${N(s.F, 0)} kN`); } });
    const bagL = [0, 1].map(i => label('', 0, 0, 0, 'goal')); E.tickers.push(() => bagL.forEach((l, i) => { const b = bags[i]; l.p.set(b.x, b.y + 0.1, b.r); l.set(`${N(vols[i] * atm, 2)} m³`); }));
    if (L.o === 2) { const gl = []; E.tickers.push(() => gl.forEach(l => (l.el.hidden = s.on))); gl.push(...[0, 1].map(i => { const l = label(`${i ? d2 : d1} m`, 0, 0, 0, 'soft'); l.p.set((att[i][0] - cg) / 2, 0.1, 1.5); return l; })); const l = label('trọng tâm', 0, 0, 0, 'soft'); l.p.set(0, 0.72, 1.7); gl.push(l); }
    ui.mission(L.msg, [...facts, ...(L.give === 'mass' || L.give === 'dens' || L.give === 'metal' ? [['1 tấn nặng', '10 kN']] : []), ['1 m³ nước nặng', rw + ' kN'], ...(atm > 1 ? [['Áp suất ở đáy', `${atm} atm (sâu ${(atm - 1) * 10} m)`]] : [])]);
    const lab = atm > 1 ? 'Khí bơm từ thuyền' : 'Tổng khí hai túi', um = v => `${N(v)} <small>m³</small>`;
    if (L.o < 2) ui.slider({ label: lab, min: 0, max: 12 * atm, step: 0.5 * atm, val: atm, fmt: um, on: v => { vols[0] = vols[1] = v / 2 / atm; } });
    else ['Túi trái', 'Túi phải'].forEach((t, i) => ui.slider({ label: t, mini: true, min: 0, max: 10 * atm, step: 0.5 * atm, val: atm, fmt: um, on: v => { vols[i] = v / atm; } }));
    ui.tool(() => { const n = (vols[0] + vols[1] + vol) * rw - W; return (n <= 0.01 ? `Lực đẩy còn thiếu ${N(-n)} kN.` : `Lực đẩy đang thừa ${N(n)} kN.`) + (L.o === 2 && Math.abs(vols[0] * d1 - vols[1] * d2) > 0.01 ? ` Tàu sẽ nghiêng sang bên ${vols[0] * d1 > vols[1] * d2 ? 'phải' : 'trái'}.` : ''); });
    await ui.go('Thả neo, cho nổi');
    // ---- thả ----
    const Va = vols[0] + vols[1], F = (Va + vol) * rw, net = F - W, off = L.o === 2 ? Math.abs(vols[0] * d1 - vols[1] * d2) / (Va || 1) : 0; bags.forEach((b, i) => (b.v = vols[i])); s.on = true; sfx('go'); bubble(0, 0.4, 0.5, 14);
    const t = E.time; let slip = false; while (E.time - t < 24) { await wait(0.1); ui.hud(`Độ sâu còn <b>${N(Math.max(0, ((TOP - s.y - 1.3) / (TOP - REST - 1.3)) * Math.max(10, (atm - 1) * 10)), 0)} m</b>`); if (net <= 0.01 && E.time - t > 3) break; if (Math.abs(s.a) > 0.75) { slip = true; break; } if (wasUp) { await wait(2.4); break; } }
    const steps = L.give === 'water' ? [`Nước đỡ bớt: ${N(W)} − ${N(need)} = ${N(vol * rw)} kN. Vậy túi khí chỉ phải gánh số trên cân dưới nước: <b>${N(need)} kN</b>`] : [how, `Nước đẩy riêng ${name.toLowerCase()}: ${N(vol)} × ${rw} = ${N(vol * rw)} kN`, `Túi khí phải gánh: ${N(W)} − ${N(vol * rw)} = ${N(need)} kN`]; steps.push(`Khí cần ở dưới đáy: ${N(need)} : ${rw} = ${N(need / rw, 2)} m³, bơm nhỉnh hơn một chút`); if (atm > 1) steps.push(`Khí bị nén còn 1/${atm}, nên bơm từ thuyền gấp ${atm} lần`); if (L.o === 2) steps.push(`Thăng bằng: khí trái × ${d1} = khí phải × ${d2}. Đáp án đẹp nhất: ${N(E.sol[0])} và ${N(E.sol[1])} m³`); steps.push(`Bạn bơm ${N(Va * atm)} m³: tổng lực đẩy ${N(F)} kN`);
    let res; if (net <= 0.01) res = { stars: 0, head: `Lực đẩy ${N(F)} kN chưa thắng được ${N(W)} kN, nó vẫn nằm dưới đáy.` };
    else if (slip || off > 1) { sfx('bad'); res = { stars: 0, head: 'Lực đẩy lệch khỏi trọng tâm nên tàu bị lật nghiêng, hàng rơi hết xuống đáy.' }; }
    else if (net > 25) { sfx('snap'); E.shake = 0.5; burst(s.x, s.y + 0.6, 0.6, 22); await wait(1); res = { stars: 0, head: `Lực đẩy thừa tới ${N(net)} kN, nó lao vọt lên mặt nước và vỡ.` }; }
    else { bot.joy = 1; burst(s.x, TOP + 0.6, 0, 24); const g = net <= rw / 2 + 0.01 && off <= 0.26; res = { left: Math.max(0, 0.3 - net / 60), stars: g ? 3 : net <= rw * 1.2 && off <= 0.6 ? 2 : 1, head: g ? `Nổi êm! Lực đẩy chỉ nhỉnh hơn trọng lượng ${N(net)} kN.` : off > 0.26 ? 'Lên được mặt nước nhưng tàu nghiêng, suýt rơi hàng.' : `Lên được mặt nước nhưng hơi nhanh, thừa ${N(net)} kN lực đẩy.` }; await wait(1.3); }
    return { ...res, why: why(...steps) };
  },
};
