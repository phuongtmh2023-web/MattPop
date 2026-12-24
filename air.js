// Không khí của map trên trời: mây mềm, luồng gió nhìn thấy được, lá bay, mưa, ống gió. Phần lớn chạy trong shader cho nhẹ.
import { T, uTime } from './engine.js';
import * as M from './models.js';
import { add, NS, MX, Q, S, P3 } from './stage.js';

const FBM = NS + 'float fb(vec2 p){return ns(p)*.5+ns(p*2.07+3.1)*.26+ns(p*4.2+7.7)*.15+ns(p*8.7+1.3)*.09;}';
export const wet = { value: 0 }, flash = { value: 0 }; // độ mưa và chớp, dùng chung cho trời, mây, nắng

/* Mây: mỗi đám là nhiều tấm mờ luôn quay về máy quay, viền xù bằng nhiễu, sáng ở phía mặt trời.
   list: [x, y, z, cỡ, tối, đứng yên] */
export function clouds(list) {
  const n = 11, N = list.length * n, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N;
  const c = new Float32Array(N * 4), d = new Float32Array(N * 3), off = []; let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  list.forEach((o, i) => { for (let k = 0; k < n; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.7, top = rnd(), s = (0.95 - r * 0.28) * (0.75 + rnd() * 0.45); off.push([Math.cos(a) * r * 1.35 * o[3], (top * 0.75 * (1.25 - r * 0.5) - 0.12) * o[3], Math.sin(a) * r * o[3] * 0.8]); const j = i * n + k; c[j * 4 + 3] = s * o[3]; d.set([rnd() * 40, o[4] || 0, 0.25 + top * 0.6], j * 3); } });
  const ca = new T.InstancedBufferAttribute(c, 4); ca.setUsage(T.DynamicDrawUsage); g.setAttribute('c', ca); g.setAttribute('d', new T.InstancedBufferAttribute(d, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: uTime, wet, flash }, vertexShader: 'attribute vec4 c;attribute vec3 d;varying vec2 p;varying vec3 vD;varying float vZ;void main(){p=position.xy;vD=d;vec4 v=viewMatrix*vec4(c.xyz,1.);vZ=-v.z;v.xy+=position.xy*c.w*1.35;v.z+=c.w*.3;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying vec2 p;varying vec3 vD;varying float vZ;uniform float uT,wet,flash;' + FBM + `void main(){float r=length(p);vec2 q=p*1.15+vD.x;float n=fb(q+uT*.02),n2=fb(q+vec2(-.16,.2)+uT*.02);float a=smoothstep(.0,.07+vZ*.0012,(1.-r)*1.25+(n-.52)*1.15-.24);if(a<.01)discard;
    float l=clamp(vD.z+p.y*.50-p.x*.22+(n-n2)*.7,0.,1.);vec3 c=mix(vec3(.58,.73,.94),vec3(.80,.89,.99),smoothstep(.34,.40,l));c=mix(c,vec3(1.,.995,.97),smoothstep(.60,.66,l));c=mix(c,mix(vec3(.10,.13,.18),vec3(.40,.45,.52),l),vD.y);c=mix(c,c*vec3(.66,.70,.76),wet*.8);c+=flash*vec3(.5,.55,.7)*(.4+vD.y);c=mix(c,mix(vec3(.70,.88,.97),vec3(.45,.52,.62),wet),smoothstep(26.,120.,vZ)*.75);
    gl_FragColor=vec4(c,a*smoothstep(4.,13.,vZ));
    #include <colorspace_fragment>
    }` });
  const o = add(new T.Mesh(g, m)); o.frustumCulled = false; o.renderOrder = 3; const p = list.map(o => [o[0], o[2]]);
  return (dt, wind, cx, cz) => { list.forEach((o, i) => { if (!o[5]) { const w = wind(o[1]); p[i][0] += w[0] * dt; p[i][1] += w[1] * dt; if (p[i][0] - cx > 62) p[i][0] -= 124; if (p[i][0] - cx < -62) p[i][0] += 124; if (p[i][1] - cz > 62) p[i][1] -= 124; if (p[i][1] - cz < -62) p[i][1] += 124; } for (let k = 0; k < n; k++) { const j = i * n + k; c[j * 4] = p[i][0] + off[j][0]; c[j * 4 + 1] = o[1] + off[j][1]; c[j * 4 + 2] = p[i][1] + off[j][2]; } }); ca.needsUpdate = true; };
}

// Luồng gió: dải khí mảnh uốn lượn, hiện dần rồi tan; dài và nhanh theo đúng tốc độ gió ở độ cao của nó
export function wisps(n = 64) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1, 64, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4), A = new T.InstancedBufferAttribute(a, 4), B = new T.InstancedBufferAttribute(b, 4); A.setUsage(T.DynamicDrawUsage); B.setUsage(T.DynamicDrawUsage); g.setAttribute('a', A); g.setAttribute('b', B);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: uTime, k: { value: 0 } }, vertexShader: `attribute vec4 a,b;uniform float uT;varying vec2 u;varying float o;
    vec3 at(float x){vec3 d=vec3(b.x,0.,b.y),s=vec3(-b.y,0.,b.x);float e=x*b.z,w=.05+.035*b.z;float ph=a.w*6.28;vec3 p=a.xyz+d*e;p.y+=sin(e*1.3+ph+uT*1.4)*w+sin(e*1.9-uT*2.2+ph*3.)*w*.25;p+=s*(sin(e*1.05+ph*2.-uT*1.1)*w*1.5);float c=step(.93,a.w);float t=clamp((x-.1)*2.4,0.,1.);p+=c*(d*sin(t*6.283)*.42+vec3(0.,1.,0.)*(1.-cos(t*6.283))*.42);return p;}
    void main(){float x=position.x;u=vec2(x+.5,position.y*2.);vec4 v=viewMatrix*vec4(at(x),1.),w=viewMatrix*vec4(at(x+.02),1.);vec2 t=w.xy-v.xy;float tl=length(t),sw=.02*b.z;t/=tl+1e-5;v.xy+=vec2(-t.y,t.x)*position.y*(.10+.42*sin(u.x*3.1416))*(.6+a.w);o=b.w*smoothstep(.12,.5,tl/sw)*smoothstep(1.5,5.,-v.z)*smoothstep(34.,16.,-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 u;varying float o;uniform float k,uT;` + NS + `void main(){float s=sin(u.x*3.1416),b=1.-u.y*u.y;vec2 q=vec2(u.x*4.-uT*.9+o,u.y*3.5+o*9.);float st=ns(q*vec2(1.,2.2))*.55+ns(q*vec2(1.6,6.))*.45;float e=pow(s,1.4)*b*b*smoothstep(.36,.78,st);gl_FragColor=vec4(mix(vec3(.66,.77,.86),vec3(1.),smoothstep(.45,.75,st)),e*o);
    #include <colorspace_fragment>
    }` });
  const o = add(new T.Mesh(g, m)); o.frustumCulled = false; o.renderOrder = 4; const s = Array.from({ length: n }, () => ({ l: Math.random() * 3, d: 1 })); let first = true;
  return (dt, wind, X, Y, Z, gust) => {
    s.forEach((w, i) => { w.l -= dt; if (w.l <= 0 || first) { w.d = 1.6 + Math.random() * 2.2; w.l = first ? Math.random() * w.d : w.d; const y = Math.max(-3, Y + (Math.random() - 0.42) * 13), v = wind(y), r = Math.random(); a.set([X + (Math.random() - 0.5) * 26 - v[0] * 0.9, y, Z + (Math.random() - 0.5) * 26 - v[1] * 0.9, r], i * 4); }
      const v = wind(a[i * 4 + 1]), sp = Math.hypot(v[0], v[1]) || 1e-3; a[i * 4] += v[0] * dt * 1.7; a[i * 4 + 2] += v[1] * dt * 1.7; b.set([v[0] / sp, v[1] / sp, 1.1 + sp * 3.2 + gust * 1.6, Math.sin((1 - w.l / w.d) * 3.1416) * Math.min(0.72, 0.26 + sp * 0.3 + gust * 0.26)], i * 4); }); first = false; A.needsUpdate = B.needsUpdate = true;
  };
}
// Lá và cánh hoa bị cuốn theo gió, nhiều hẳn lên khi có gió giật
export function leaves(n = 46) {
  const g = new T.SphereGeometry(1, 6, 4); g.scale(0.055, 0.006, 0.03); const m = add(new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.8, side: T.DoubleSide }), n)); m.frustumCulled = false; const C = [0x7fae3f, 0xc9a13a, 0xd9743a, 0x5d8f36].map(c => new T.Color(c)), s = Array.from({ length: n }, (_, i) => (m.setColorAt(i, C[i % 4]), [Math.random() * 20 - 10, Math.random() * 10, Math.random() * 20 - 10, Math.random() * 6])), e = new T.Euler(); let amt = 0;
  return (t, dt, wind, X, Y, Z, gust) => { amt += (Math.min(1, 0.25 + gust) - amt) * Math.min(1, dt * 2); s.forEach((p, i) => { const v = wind(p[1]); p[0] += (v[0] * 1.5 + Math.sin(t * 2 + i) * 0.25) * dt; p[2] += (v[1] * 1.5 + Math.cos(t * 1.7 + i) * 0.25) * dt; p[1] += (Math.sin(t * 1.3 + i * 2) * 0.5 - 0.12) * dt; for (const [k, c, r] of [[0, X, 10], [1, Y, 6], [2, Z, 10]]) { if (p[k] - c > r) p[k] -= 2 * r; if (p[k] - c < -r) p[k] += 2 * r; } e.set(t * 3 + i, t * 2.1 + i * 2, t * 2.6); const k = i < n * amt ? 1 : 0.0001; m.setMatrixAt(i, MX.compose(P3.set(p[0], p[1], p[2]), Q.setFromEuler(e), S.setScalar(k))); }); m.instanceMatrix.needsUpdate = true; };
}
// Mưa: hạt rơi xiên đúng theo gió, cuộn vòng quanh máy quay
export function rain(n = 2800) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n; const s = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('s', new T.InstancedBufferAttribute(s, 3));
  const u = { wet, o: { value: new T.Vector3() }, vel: { value: new T.Vector3(0, -14, 0) } }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: 'attribute vec3 s;uniform vec3 o,vel;uniform float wet;varying float a;void main(){vec3 B=vec3(20.,15.,20.);vec3 p=mod(s*B+o-cameraPosition,B)-B*.5+cameraPosition;p+=vel*position.y*.032;vec4 v=viewMatrix*vec4(p,1.);vec2 t=normalize((viewMatrix*vec4(vel,0.)).xy);v.xy+=vec2(-t.y,t.x)*position.x*(.006+.0011*-v.z);a=step(s.x*.98+.01,wet)*(.72-abs(position.y)*.9)*smoothstep(.6,2.,-v.z)*smoothstep(11.,6.,-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(.86,.93,.98,a);}' });
  const o = add(new T.Mesh(g, m)); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return (dt, w) => { o.visible = wet.value > 0.01; u.vel.value.set(w[0] * 2.4, -14, w[1] * 2.4); u.o.value.addScaledVector(u.vel.value, dt); };
}
// Ống gió trên đảo: phồng, xoay và ngóc lên theo gió thật ở chỗ đó
export function sock(parent, x, z) {
  const g = new T.Group(), p = new T.Group(), a = M.matte(0xf2602e, { side: T.DoubleSide }), b = M.matte(0xfaf6ea, { side: T.DoubleSide }); g.position.set(x, 0, z); parent.add(g); g.add(p); M.cyl(g, M.metal, 0, 0.62, 0, 0.018, 1.24); p.position.y = 1.2; const seg = []; let q = p;
  for (let i = 0; i < 5; i++) { const s = new T.Group(); s.position.x = i ? 0.15 : 0.02; q.add(s); const r = 0.1 - i * 0.013, m = new T.Mesh(new T.CylinderGeometry(r - 0.013, r, 0.155, 16, 1, true).rotateZ(-Math.PI / 2).translate(0.075, 0, 0), i % 2 ? b : a); m.castShadow = true; s.add(m); seg.push(s); q = s; }
  return (t, w) => { const v = Math.hypot(w[0], w[1]); p.rotation.y = -Math.atan2(w[1], w[0]) + Math.sin(t * 1.7) * 0.12; const droop = 0.42 * Math.max(0, 1 - v / 9); seg.forEach((s, i) => (s.rotation.z = -droop + Math.sin(t * (6 + v * 0.7) - i * 1.1) * (0.03 + 0.008 * v))); };
}
