// Tô kiểu anime cho map trên trời: mảng sáng tối rõ ràng, nét viền mảnh, bảng màu như tranh phim hoạt hình.
// Cảnh vẫn là 3D thật: vật liệu gốc được thay bằng vật liệu nhẹ hơn (Lambert), nên máy cũng đỡ phải tính.
import { T, E, uTime } from './engine.js';
import { NS } from './stage.js';
import { PAINT } from './models.js';
import { wet, flash } from './air.js';

const INK = 0x2a2440;
// Độ sáng của mặt trời tại điểm ảnh (đã tính bóng đổ), từ 0 đến 1
const LIT = `float li=.65;
#if NUM_DIR_LIGHTS>0
{ vec3 lc=directionalLights[0].color; li=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb*lc,vec3(1.))*RECIPROCAL_PI,1e-4),0.,1.); }
#endif
vec3 al=diffuseColor.rgb;`;
const END = `outgoingLight*=1.-wet*vec3(.34,.30,.22); outgoingLight+=flash*vec3(.22,.24,.32);
#include <opaque_fragment>`;
const LOOK = {
  // đồ vật, người, robot: ba mảng sáng, vệt sáng ở rìa
  thing: `float a=smoothstep(.27,.33,li),b=smoothstep(.80,.86,li),rm=smoothstep(.66,.72,1.-abs(dot(normalize(vViewPosition),normal)))*step(.02,normal.y+.35);
    outgoingLight=mix(al*vec3(.60,.57,.80)+vec3(.015,.012,.04),al,a)*mix(1.,1.07,b)+vec3(1.,.96,.86)*rm*(.05+.13*a)+totalEmissiveRadiance;`,
  // tán lá: ba sắc xanh, chia theo hướng nắng và độ cao trong tán
  leaf: `float tk=li*.62+smoothstep(.40,.92,vColor.g)*.52; float tn=step(.5,fract(vColor.r*37.))*.05; vec3 g0=vec3(.045,.24,.20),g1=vec3(.10,.42,.13),g2=vec3(.29,.66,.13),g3=vec3(.62,.86,.24);
    vec3 c=mix(g0,g1,smoothstep(.20,.24,tk+tn)); c=mix(c,g2,smoothstep(.50,.55,tk+tn)); c=mix(c,g3,smoothstep(.90,.95,tk+tn)); outgoingLight=c;`,
  grass: `float a=smoothstep(.22,.30,li),tp=smoothstep(.12,.42,vColor.g); outgoingLight=mix(vec3(.20,.56,.08),vec3(.60,.86,.22),tp)*mix(vec3(.45,.55,.80),vec3(1.),a);`,
};
export const inkMax = { value: 0.0085 }; // nét viền dày nhất, đơn vị cảnh; cảnh theo mét cần nét lớn hơn
const inked = new WeakSet(), made = new WeakMap(), inks = new WeakMap();
const patch = (src, look) => s => {
  src.onBeforeCompile(s); s.uniforms.wet = wet; s.uniforms.flash = flash;
  s.fragmentShader = 'uniform float wet,flash;\n'.replace(src.userData.wet ? 'wet,' : '\0', '') + s.fragmentShader.replace('#include <opaque_fragment>', LIT + LOOK[look] + END);
};
function toon(src) {
  let m = made.get(src); if (m) return m; const look = src.userData.look || 'thing';
  m = new T.MeshLambertMaterial({ map: src.map, side: src.side, alphaTest: src.alphaTest, vertexColors: src.vertexColors, transparent: src.transparent, opacity: src.opacity, emissive: src.emissive, emissiveIntensity: src.emissiveIntensity, depthWrite: src.depthWrite, fog: src.fog, toneMapped: false });
  m.alphaToCoverage = src.alphaToCoverage; m.color = src.color; m.userData = { ...src.userData, toon: true }; m.onBeforeCompile = patch(src, look); m.customProgramCacheKey = () => 'anime' + look + src.customProgramCacheKey(); made.set(src, m); made.set(m, m); return m;
}
// Nét viền: vẽ lại vật ở mặt sau, nở ra một chút, màu mực tím than
function ink(src) {
  const own = src.userData.bend ? src : INK; let m = own === src ? inks.get(src) : ink.all; if (m) return m;
  m = new T.MeshBasicMaterial({ color: INK, side: T.BackSide, toneMapped: false });
  m.onBeforeCompile = s => { const f = s.fragmentShader; if (own === src) src.onBeforeCompile(s); s.fragmentShader = f; s.uniforms.inkMax = inkMax; s.vertexShader = 'uniform float inkMax;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec3 en=normalize(normalMatrix*normal); float w=min(.0021*-mvPosition.z,inkMax); mvPosition.xyz+=en*w; gl_Position=projectionMatrix*mvPosition; }`); };
  m.customProgramCacheKey = () => 'muc' + (own === src ? src.customProgramCacheKey() : ''); own === src ? inks.set(src, m) : (ink.all = m); return m;
}
export function anime(root) { // đổi mọi vật chưa đổi trong cảnh; gọi mỗi khung hình cũng rất nhẹ
  const todo = []; root.traverse(o => { if (o.isMesh && !inked.has(o)) todo.push(o); });
  for (const o of todo) {
    inked.add(o); if (o.userData.plain) continue; const list = Array.isArray(o.material) ? o.material : [o.material]; if (!list.some(m => m.isMeshStandardMaterial)) continue;
    const src = list[0], look = src.userData.look; o.material = Array.isArray(o.material) ? list.map(toon) : toon(src); if (look === 'leaf') o.receiveShadow = false;
    if (look || src.transparent || o.isInstancedMesh || !o.geometry.attributes.normal || !(o.castShadow || o.userData.ink)) continue;
    const l = new T.Mesh(o.geometry, ink(src)); l.frustumCulled = o.frustumCulled; inked.add(l); o.add(l);
  }
}

// ---------- đảo: cỏ mướt nhiều mảng màu, mép đất, vách đá phân tầng tô phẳng ----------
let isle; export function isleMat() {
  if (isle) return isle; isle = new T.MeshLambertMaterial({ toneMapped: false }); isle.onBeforeCompile = s => { s.uniforms.wet = wet; s.uniforms.flash = flash;
    s.vertexShader = 'varying vec3 vW,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position;vN=normal;');
    s.fragmentShader = 'varying vec3 vW,vN;uniform float wet,flash;\n' + NS + `float st(float e,float v){float w=fwidth(v)+.004;return smoothstep(e-w,e+w,v);}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=vW.xz; float an=atan(p.y,p.x); vec3 n0=normalize(vN);
      float q1=ns(p*1.1+3.)+.35*ns(p*4.3),q2=ns(p*1.7+11.)+.3*ns(p*5.1); vec3 gr=vec3(.27,.63,.10); gr=mix(gr,vec3(.40,.73,.14),st(.62,q1)); gr=mix(gr,vec3(.19,.53,.12),st(.80,q2)); gr=mix(gr,vec3(.56,.80,.20),st(.98,q1));
      float yy=vW.y+.10*ns(p*2.2)+.035*sin(an*9.); float ly=fract(yy*2.1),id=floor(yy*2.1); float cr=ns(vec2(an*7.+id*3.1,vW.y*1.1+id)); vec3 rk=mix(vec3(.62,.50,.40),vec3(.76,.66,.53),st(.42,fract(id*.37+.15))); rk=mix(rk,rk*vec3(.70,.66,.74),st(.80,ly)); rk=mix(rk,rk*vec3(1.18,1.17,1.10),1.-st(.13,ly)); rk=mix(rk,rk*vec3(.80,.77,.84),st(.66,cr)); rk=mix(rk,rk*1.12,1.-st(.26,cr));
      rk=mix(rk,vec3(.30,.50,.16),st(.70,ns(vec2(an*5.,vW.y*1.6)+5.))*step(-1.7,vW.y)); rk=mix(rk,rk*vec3(.62,.62,.86),smoothstep(-.6,-3.6,vW.y)*.8);
      float drip=.12+.16*ns(vec2(an*16.,1.))+.10*ns(vec2(an*43.,4.)); float top=st(-drip-.10,vW.y+.12*smoothstep(.2,.9,n0.y)); vec3 c=mix(rk,vec3(.13,.42,.11),top); c=mix(c,gr,top*st(.60,n0.y+.12*(ns(p*6.)-.5))); diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', LIT + `float a=smoothstep(.20,.27,li),b=smoothstep(.62,.70,li); outgoingLight=mix(al*vec3(.50,.55,.86)+vec3(.0,.01,.035),al*mix(vec3(.88,.90,.98),vec3(1.04,1.02,.96),b),a);` + END); };
  isle.customProgramCacheKey = () => 'daoAnime'; return isle;
}

// ---------- trời: xanh trong, mây tích cuộn ở chân trời, mép mây rõ ----------
const PUFF = NS + `
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4373.7);}
// một hàng búi mây: hợp của các cung tròn to nhỏ khác nhau; trả về (độ cao mép, hướng nghiêng của mép)
vec2 arc(float x,float n,float s){ float g=floor(x); vec2 m=vec2(-.6,0.); for(int i=-1;i<=1;i++){ float c=g+float(i),k=mod(c,n),h=hs(vec2(k,s)),o=c+.2+.6*hs(vec2(k,s+3.3)),R=.48+.44*h,q=R*R-(x-o)*(x-o); if(q>0.){ float e=sqrt(q)+(h-.5)*.7; if(e>m.x)m=vec2(e,(x-o)/R); } } return m; }`;
export function animeDome() {
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { wet, flash, uT: uTime }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform float wet,flash,uT;' + PUFF + `
  void main(){vec3 n=normalize(d);float y=n.y,az=atan(n.z,n.x); vec3 c=mix(vec3(.38,.72,.95),vec3(.04,.24,.72),smoothstep(-.02,.62,y)); c=mix(c,vec3(.74,.91,.97),smoothstep(.16,-.06,y));
    float s=max(dot(n,normalize(vec3(-.55,.62,.42))),0.); c+=vec3(1.,.93,.72)*(smoothstep(.9975,.9982,s)*.9+pow(s,40.)*.22+pow(s,7.)*.08)*(1.-wet);
    vec2 wn=n.xz*9.+n.y*13.; float w1=ns(wn*2.3)-.5,w2=ns(wn*7.1+5.)-.5;
    for(int k=0;k<7;k++){ float f=float(k)/6.,nn=floor(mix(58.,34.,f)),un=6.2831853/nn,a1=az+f*.9; float x=(az+3.14159265)/un+uT*.006*(1.+f)+w1*.22+w2*.10; float ww=sin(a1*3.)*.5+sin(a1*5.+1.)*.32+sin(a1*8.+2.)*.18; float en=(.02+1.15*smoothstep(-.2,.85,ww))*mix(2.5,.2,f)*(.85+.3*hs(vec2(float(k),9.))); vec2 ar=arc(x,nn,float(k)*5.1); float d=(en+ar.x-(y+.075)/un)+w2*.10;
      float lt=.62-d*.95-ar.y*.32+w1*.35; vec3 sh=mix(vec3(.60,.79,.96),vec3(.67,.80,.97),f),md=mix(vec3(.76,.89,.99),vec3(.86,.93,1.),f),hi=mix(vec3(.92,.97,1.),vec3(1.,.995,.97),f); vec3 cc=mix(sh,md,smoothstep(-.02,.03,lt)); cc=mix(cc,hi,smoothstep(.34,.39,lt)); cc=mix(cc,vec3(.76,.91,.98),smoothstep(.10,-.05,y)*.7); c=mix(c,cc,smoothstep(0.,.045,d)); }
    c=mix(c,mix(vec3(.50,.56,.66),vec3(.27,.33,.46),smoothstep(0.,.7,y))+(c-.7)*.16,wet*.9)+flash*vec3(.35,.38,.5); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` });
}
// Mặt đất nhìn từ trên cao: ảnh nền của map được đổi thành các mảng màu vẽ tay
export function animeGround(m, bias = 1.6) { // m: MeshBasicMaterial có ảnh
  const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.toneMapped = false; m.onBeforeCompile = s => { old.call(m, s); s.uniforms.wet = wet; s.fragmentShader = 'uniform float wet;\n' + PAINT + s.fragmentShader.replace('#include <map_fragment>', `vec4 sm0=texture2D(map,vMapUv,${bias.toFixed(1)}); diffuseColor.rgb*=paint(sm0.rgb)*(1.-wet*vec3(.42,.36,.28));`); }; m.customProgramCacheKey = () => 'datAnime' + key; return m;
}
E.anime = anime;
