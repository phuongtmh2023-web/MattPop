// Đồ dùng chung cho ba map nhìn từ bên hông: góc máy, địa hình, mặt nước, rừng, robot, dây.
import { T, E, Water, uTime } from './engine.js';
import * as M from './models.js';

export const pick = a => a[Math.floor(Math.random() * a.length)];
export const N = (x, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d });
export const why = (...s) => `<ol>${s.map(t => `<li>${t}</li>`).join('')}</ol>`;
export const add = o => (E.active.root.add(o), o);
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;

// Đổi cảnh sang góc nhìn nghiêng; clearStage sẽ gọi E.undo để trả lại như cũ
export function side(tilt, look, fog) {
  const w = E.active, g = w.scene.children.filter(o => o.renderOrder === -3 && o.isMesh), p = w.sun.position.clone();
  E.tilt = tilt; E.look = look; w.sun.position.set(-8, 17, 9); w.scene.fog = new T.Fog(fog[0], 1, 100); w.scene.background = new T.Color(fog[0]);
  E.tickers.push(() => { w.scene.fog.near = E.camD + fog[1]; w.scene.fog.far = E.camD + fog[2]; });
  E.undo = () => { E.tilt = 0.3; E.look = [0, 0, 0]; E.waterY = null; w.sun.position.copy(p); w.scene.fog = null; w.scene.background = null; g.forEach(o => (o.visible = true)); };
  return g;
}
export const NS = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n`;

// Mặt nước: cùng trường sóng với water.js, cộng gợn lăn tăn theo dòng chảy
export function waterMat(deep, shallow, opacity, flow, shore) {
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity, envMapIntensity: 1.5, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: uTime, wave: { value: Water.field }, cD: { value: new T.Color(deep) }, cS: { value: new T.Color(shallow) }, fl: { value: new T.Vector2(...flow) } });
    s.vertexShader = 'varying vec3 vW;uniform highp sampler2D wave;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vW=(modelMatrix*vec4(position,1.)).xyz; transformed.y+=texture2D(wave,vec2(vW.x/26.4+.5,vW.z/15.6+.5)).x*.8;`);
    s.fragmentShader = 'varying vec3 vW;uniform float uT;uniform vec2 fl;uniform vec3 cD,cS;uniform highp sampler2D wave;float foam;\n' + NS + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 p=vW.xz; float sh=${shore}; foam=smoothstep(.55,.95,sh+.35*(ns(p*3.+fl*uT*1.5)-.5)); vec4 wv=texture2D(wave,p/vec2(26.4,15.6)+.5);
        diffuseColor.rgb=mix(cD,cS,clamp(sh*.8+ns(p*.5+fl*uT*.4)*.3+wv.x*1.5,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,1.,.98),max(foam*.8,clamp(-wv.w*9.,0.,.7)));`)
      .replace('#include <normal_fragment_maps>', `vec2 q=p-fl*uT; float e=.05; vec2 g=wv.yz*1.4;
        for(int i=0;i<3;i++){float f=1.6*pow(2.1,float(i)),a=.05/f*1.7; vec2 r=q*f*vec2(1.,.6)+float(i)*7.+uT*.25*float(i+1); float n0=ns(r); g+=vec2(ns(r+vec2(e,0.))-n0,ns(r+vec2(0.,e))-n0)/e*f*a;}
        normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz);`);
  };
  m.customProgramCacheKey = () => 'w' + shore; return m;
}
export const sheet = (w, d, y, z, mat, sx = 130, sz = 70) => { const o = add(new T.Mesh(new T.PlaneGeometry(w, d, sx, sz).rotateX(-Math.PI / 2), mat)); o.position.set(0, y, z); o.receiveShadow = true; o.frustumCulled = false; return o; };

let robotTex;
export function robot(x, y, z, h = 2.4) { // robot người cua đứng xem, luôn quay mặt về máy quay
  robotTex ||= Object.assign(new T.TextureLoader().load('./img/robot.webp'), { colorSpace: T.SRGBColorSpace });
  const i = document.getElementById('bot'), k = i?.naturalWidth ? i.naturalWidth / i.naturalHeight : 0.7;
  const o = add(new T.Mesh(new T.PlaneGeometry(h * k, h).translate(0, h / 2, 0), new T.MeshStandardMaterial({ map: robotTex, alphaTest: 0.5, side: T.DoubleSide, roughness: 1, envMapIntensity: 0.7 })));
  o.castShadow = true; o.position.set(x, y, z); o.rotation.x = -(Math.PI / 2 - E.tilt) * 0.7; const s = { o, joy: 0 };
  E.tickers.push(t => { o.position.y = y + Math.abs(Math.sin(t * 7)) * 0.5 * s.joy; o.scale.y = 1 + Math.sin(t * 2.2) * 0.012; }); return s;
}
export const tube = new T.CylinderGeometry(1, 1, 1, 10); tube.userData.keep = true;
export const V = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), MX = new T.Matrix4(), P3 = new T.Vector3();
export function seg(mesh, i, a, b, r) { V.subVectors(b, a); const l = V.length() || 1e-5; Q.setFromUnitVectors(UP, V.divideScalar(l)); S.set(r, l * 1.03, r); P3.addVectors(a, b).multiplyScalar(0.5); mesh.setMatrixAt(i, MX.compose(P3, Q, S)); }
export const pts = n => Array.from({ length: n }, () => new T.Vector3());


// Khoảng cách tới mép bờ (dương là đất). JS dựng địa hình, GLSL vẽ bọt nước ven bờ
const SHAPES = {
  gorge: { e: (x, z) => Math.abs(x + 0.5 * Math.sin(z * 0.33) * Math.min(1, Math.abs(z) / 5)) - 7.35 - 0.35 * Math.sin(z * 0.9 + (x > 0 ? 2 : 0)) * Math.min(1, Math.abs(z) / 3), foam: 'smoothstep(-1.5,-.35,abs(p.x+.5*sin(p.y*.33)*min(1.,abs(p.y)/5.))-7.35)' },
  cliff: { e: (x, z) => 4.6 - x + 0.5 * Math.sin(z * 0.8) * Math.min(1, Math.abs(z) / 3), foam: 'smoothstep(-1.5,-.35,4.6-p.x+.5*sin(p.y*.8)*min(1.,abs(p.y)/3.))' },
  isle: { e: (x, z) => 2.1 - Math.hypot(x - 5, z * 0.75) + 0.22 * Math.sin(Math.atan2(z, x - 5) * 5), foam: 'smoothstep(-1.5,-.35,2.1-length(vec2(p.x-5.,p.y*.75))+.22*sin(atan(p.y,p.x-5.)*5.))' },
};
let bankAt = SHAPES.gorge.e; export const RIV = -2.5;
export function terrain(kind) {
  const isle = kind === 'isle'; bankAt = SHAPES[kind].e;
  const g = new T.PlaneGeometry(96, 88, 210, 165).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + 4, e = bankAt(x, z), road = sm(2, 4.5, Math.abs(z)), n = Math.sin(x * 1.9 + z * 0.7) * Math.cos(z * 1.7 - x * 0.6);
    let y = lerp(-3.9, isle ? RIV + 0.45 : 0, sm(-1.5, 0.55, e + n * 0.22)); if (!isle) y += road * sm(0.6, 4, e) * (0.22 * n + 0.25) + sm(-9, -26, z) * sm(0, 6, e) * (1.6 + 1.5 * Math.sin(x * 0.27 + 1) + Math.sin(x * 0.11 + z * 0.2)); if (e < 0.4) y += n * 0.12; p.setY(i, y); p.setZ(i, z);
  }
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 0.95, map: M.TX.grass, envMapIntensity: 0.6 });
  m.onBeforeCompile = s => {
    s.uniforms.dirt = { value: M.TX.dirt }; s.uniforms.rok = { value: M.TX.asphalt };
    s.vertexShader = 'varying vec3 vW,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position;vN=normal;');
    s.fragmentShader = 'varying vec3 vW,vN;uniform sampler2D dirt,rok;\n' + NS + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=vW.xz; vec3 gr=texture2D(map,p*.17).rgb*.62+texture2D(map,p.yx*.071+.3).rgb*.5; gr*=vec3(.93,1.12,.74)*(.72+.6*ns(p*.35)); gr=mix(gr,gr*vec3(1.35,1.15,.6),smoothstep(.55,.85,ns(p*.8+9.))*.5);
      vec3 w=pow(abs(normalize(vN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 rk=texture2D(rok,vW.zy*.22).rgb*w.x+texture2D(rok,p*.22).rgb*w.y+texture2D(rok,vW.xy*.22).rgb*w.z; float ly=ns(vec2(vW.y*5.+ns(p*.8)*2.,p.y*.25)); rk=rk*mix(vec3(.95,.74,.52),vec3(1.35,1.16,.92),ly)*1.15;
      float sl=smoothstep(.93,.78,normalize(vN).y+.10*(ns(p*2.6)-.5)); vec3 dr=texture2D(dirt,p*.25).rgb*vec3(1.15,1.,.8); vec3 c=mix(gr,dr,smoothstep(.02,.4,sl)); c=mix(c,rk,smoothstep(.4,.9,sl)); c=mix(c,rk*.55,smoothstep(-1.9,-2.4,vW.y)); diffuseColor.rgb=c;`);
  };
  m.customProgramCacheKey = () => 'terrain'; const o = add(new T.Mesh(g, m)); o.receiveShadow = o.castShadow = true;
  const h = (x, z) => { const e = bankAt(x, z), n = Math.sin(x * 1.9 + z * 0.7) * Math.cos(z * 1.7 - x * 0.6); return sm(2, 4.5, Math.abs(z)) * sm(0.6, 4, e) * (0.22 * n + 0.25) + sm(-9, -26, z) * sm(0, 6, e) * (1.6 + 1.5 * Math.sin(x * 0.27 + 1) + Math.sin(x * 0.11 + z * 0.2)); };
  if (!isle) forest(h); sheet(kind === 'gorge' ? 26.4 : 110, 90, RIV, 2, waterMat(0x0b4a52, 0x2f9c92, 0.9, kind === 'gorge' ? [0.08, 0.55] : [0.3, 0.14], SHAPES[kind].foam), kind === 'gorge' ? 100 : 180, 160); E.waterY = RIV;
  if (kind === 'gorge') for (let i = 0; i < 26; i++) { const z = -16 + i * 0.95 + Math.sin(i * 7) * 0.4, s = i % 2 ? 1 : -1; if (Math.abs(z) < 1.8) continue; const r = add(M.rock(0.28 + 0.3 * Math.abs(Math.sin(i * 3.1)), i)); r.position.set(s * (6.75 + 0.25 * Math.sin(i * 5)) - 0.5 * Math.sin(z * 0.33), RIV + 0.02, z); }
  return h;
}
function forest(h) { // rừng cây gộp thành vài lệnh vẽ, ngả theo gió
  const o = new T.Object3D(), list = [[], [], [], []]; let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900 && list.flat().length < 190; i++) { const x = (rnd() - 0.5) * 60, z = 7.5 - rnd() * 36; if (bankAt(x, z) < 1.1 || Math.abs(z) < 2.6 || (z > 0 && Math.abs(x) < 9.6)) continue; list[i % 4].push([x, h(x, z), z, 0.75 + rnd() * 0.75, rnd() * 6]); }
  list.forEach((l, k) => {
    const src = M.tree(1, k, true).children[0], mat = src.material.clone(); mat.clearcoat = 0.15; mat.roughness = 0.65; mat.onBeforeCompile = s => { s.uniforms.uT = uTime; s.uniforms.uG = gust; s.vertexShader = 'uniform float uT,uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float b=position.y*position.y*(.012+.09*uG); transformed.x+=b*(1.+.6*sin(uT*(1.7+2.*uG)+instanceMatrix[3].x*1.3+instanceMatrix[3].z));'); }; mat.customProgramCacheKey = () => 'tree';
    const m = add(new T.InstancedMesh(src.geometry, mat, l.length)); l.forEach(([x, y, z, s, a], i) => { o.position.set(x, y - 0.05, z); o.rotation.y = a * 0.12; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  });
}
export const gust = { value: 0 };


// Giọt nước bắn tung khi vật rơi xuống
export function sprayer(n = 90) {
  const m = add(new T.InstancedMesh(tube, new T.MeshPhysicalMaterial({ color: 0xe9fffb, roughness: 0.1, transparent: true, opacity: 0.85 }), n)), d = Array.from({ length: n }, () => ({ p: new T.Vector3(0, -50, 0), v: new T.Vector3(), l: 0 })); m.frustumCulled = false; let k = 0;
  E.tickers.push((t, dt) => { d.forEach((o, i) => { if (o.l) { o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < E.waterY) o.l = 0; } S.setScalar(o.l ? 0.055 : 0.0001); m.setMatrixAt(i, MX.compose(o.p, Q.identity(), S)); }); m.instanceMatrix.needsUpdate = true; });
  return (x, z, c = 14) => { for (let i = 0; i < c; i++) { const o = d[k++ % n], a = Math.random() * 6.28, s = 0.6 + Math.random() * 1.7; o.p.set(x + Math.cos(a) * 0.5, E.waterY, z + Math.sin(a) * 0.5); o.v.set(Math.cos(a) * s, 3 + Math.random() * 4.5, Math.sin(a) * s); o.l = 1; } };
}
// Vệt gió bay ngang, dài và nhanh theo gust; dir = -1 là gió thổi ngược chiều bay
export function winds(y0, y1, dir = 1, n = 46) {
  const m = add(new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), n)), w = Array.from({ length: n }, () => [Math.random() * 30 - 15, y0 + Math.random() * (y1 - y0), Math.random() * 7 - 4, 0.6 + Math.random()]); m.frustumCulled = false;
  E.tickers.push((t, dt) => { w.forEach((s, i) => { s[0] += dir * dt * (4 + gust.value * 22) * s[3]; if (Math.abs(s[0]) > 15) s[0] = -15 * dir; S.set(0.4 + gust.value * 2.2 * s[3], 0.022, 1); if (gust.value <= 0.02) S.setScalar(0.0001); m.setMatrixAt(i, MX.compose(P3.set(s[0], s[1] + Math.sin(s[0] * 0.5 + i) * 0.25, s[2]), Q.identity(), S)); }); m.instanceMatrix.needsUpdate = true; m.material.opacity = 0.15 + gust.value * 0.35; });
}
