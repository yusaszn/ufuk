// Su dalgası: tek tanım. Deniz yüzeyi, gemiler, bağlı tekneler, köpük izi ve suya düşen araba aynı toplamı okur.
// Gölgelendiricide DALGA (dzT kayma, dzS eğim), oyunda SU.y(x, z). Deniz hâli U.uDz.x: .35 çarşaf gibi, 1 olağan esinti, 2.4 fırtına.
// Etkileşim: SU.halka (yayılan halka), SU.kopuk (köpük lekesi), SU.sicrat (damla demeti). Üçü iki çizim, boşken çizilmez.
import { THREE, U } from './gfx.js';
const { sin, cos, sqrt, min, max, hypot, random } = Math, V4 = THREE.Vector4;
U.uDz ??= { value: new V4(1, 0, 0, 0) }; U.uRuz ??= { value: 1 }; U.uYag ??= { value: 0 };
// [yön farkı, boy m, yükseklik m]: rüzgâr batı kuzeybatıdan, körfez boyunca
const YON = .53, G = 9.81, D = [[-.12, 33, .085], [.42, 20.5, .066], [-.5, 12.3, .052], [.16, 7.7, .036], [-.78, 4.9, .023], [.66, 3.05, .0135]].map(([a, L, A], i) => { const k = 6.28318 / L, c = cos(YON + a), s = sin(YON + a); return { L, A, k, c, s, x: c * k, z: s * k, w: sqrt(G * k), p: i * 1.7 }; });
const f = v => { const s = v.toFixed(5); return s; }, faz = q => `${f(q.x)}*e.x+${f(q.z)}*e.y-${f(q.w)}*t+${f(q.p)}`;
/** n: kullanılan dalga sayısı. dzT: köşe kayması (uzakta kısa dalga söner, ızgara titremez), w kıvrım. dzS: xy eğim, z yükseklik, w ayrıntıda kaybolan eğim. dzY: tek yükseklik (tekne, köpük) */
export const DALGA = (n = 6) => `uniform vec4 uDz;
vec2 dzE(vec2 p){return p+4.*vec2(sin(p.y*.0131+1.7)+sin(p.x*.0073+p.y*.0041),sin(p.x*.0117+.6)+sin(p.y*.0067-p.x*.0053));}
float dzG(vec2 p,float t){return .8+.34*sin(p.x*.0213-p.y*.0137-t*.13)*sin(p.y*.0171+p.x*.0061+t*.07);}
vec4 dzT(vec2 p,float t,float d){vec2 e=dzE(p);vec4 o=vec4(0.);float f,a;${D.slice(0, n).map(q => `f=${faz(q)};a=${f(q.A)}*(1.-smoothstep(${f(q.L * 5)},${f(min(q.L * 11, 290))},d));o+=vec4(${f(q.c * .95)}*cos(f),sin(f),${f(q.s * .95)}*cos(f),${f(q.k)}*sin(f))*a;`).join('')}return o*uDz.x*dzG(p,t);}
vec4 dzS(vec2 p,float t,float w){vec2 e=dzE(p);vec4 o=vec4(0.);float f,a;${D.slice(0, n).map(q => `f=${faz(q)};a=1.-smoothstep(${f(q.L * .22)},${f(q.L * .6)},w);o+=vec4(${f(q.x * q.A)}*cos(f),${f(q.z * q.A)}*cos(f),${f(q.A)}*sin(f),0.)*a;o.w+=${f((q.k * q.A) ** 2 / 2)}*(1.-a);`).join('')}return o*vec4(vec3(uDz.x*dzG(p,t)),uDz.x*uDz.x);}
vec3 dzY(vec2 p,float t){vec2 e=dzE(p);vec3 o=vec3(0.);float f;${D.slice(0, min(n, 4)).map(q => `f=${faz(q)};o+=vec3(${f(q.x * q.A)}*cos(f),${f(q.A)}*sin(f),${f(q.z * q.A)}*cos(f));`).join('')}return o*uDz.x*dzG(p,t);}
// kıyıya vuran çırpıntı: su çizgisi ileri geri gider (d: derinlik)
float dzK(vec2 p,float t,float d){float q=dot(dzE(p),vec2(.047,.039));return (.045+.05*uDz.x)*(sin(t*.92+q)+.35*sin(t*1.71+q*2.3+1.))*(1.-smoothstep(.25,1.7,d));}`;

const e2 = (p, q) => p.x * q.x + p.z * q.z;
export const SU = {
  t: 0, hal: 1, W: null, scene: null, mob: false,
  /** dalga yüksekliği (m). d: suyun derinliği (sığda dalga ölür) */
  y(x, z, d = 9) { const t = U.uTime.value, ex = x + 4 * (sin(z * .0131 + 1.7) + sin(x * .0073 + z * .0041)), ez = z + 4 * (sin(x * .0117 + .6) + sin(z * .0067 - x * .0053)); let h = 0; for (let i = 0; i < 4; i++) { const q = D[i]; h += q.A * sin(ex * q.x + ez * q.z - q.w * t + q.p); } return h * U.uDz.value.x * (.8 + .34 * sin(x * .0213 - z * .0137 - t * .13) * sin(z * .0171 + x * .0061 + t * .07)) * min(1, max(0, (d - .05) / 2)); },
  /** deniz hâli: rüzgâr ve yağmurla yavaş değişir (hava4'ün uRzg'si varsa gerçek hız, yoksa uRuz) */
  adim(dt) { const t = U.uTime.value, r = U.uRzg?.value, ru = r ? min(.4 + r.z / 5.5, 2.4) : 1 + (U.uRuz.value - 1) * 1.5, yv = .5 + .5 * sin(t * .011 + 1) * sin(t * .0043 + 2); this.hal = this.zor ?? min(2.6, max(.32, ru * (.62 + .6 * yv) + (r ? r.w * .7 : U.uWet.value * .35))); const D_ = U.uDz.value; D_.x += (this.hal - D_.x) * min(1, dt * (this.zor ? 9 : .12)); D_.y = max(U.uYag.value, U.uRzg ? 0 : U.uWet.value); },
};

// ---------- halka ve köpük lekesi: tek örneklenmiş dörtgen ağı ----------
function izKur(scene, mob) {
  const n = SU.hn = mob ? 28 : 72, g = new THREE.InstancedBufferGeometry(), P = [], I = [], m = 6; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) P.push(i / m * 2 - 1, 0, j / m * 2 - 1); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i; I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const A = SU.hA = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = SU.hB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', A); g.setAttribute('b', B); A.array.fill(-9e4); g.instanceCount = 0;
  // a: x, z, su düzeyi, doğuş | b: ilk yarıçap, büyüme m/sn, ömür, tür (0 halka, 1 köpük; ,x güç)
  const M = SU.hM = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: 2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U },
    vertexShader: `attribute vec4 a,b;uniform float uTime;varying vec2 vQ,vP;varying vec3 vK;\n${DALGA(4)}\n#include <fog_pars_vertex>\nvoid main(){float s=uTime-a.w,k=clamp(s/b.z,0.,1.),R=b.x+b.y*s*(1.-.35*k);vQ=position.xz;vec2 p=a.xy+position.xz*R*1.15;vP=p;vK=vec3(k,floor(b.w),fract(b.w));vec3 h=dzY(p,uTime);vec3 w=vec3(p.x,a.z+(a.z>-.5&&a.z<.5?h.y*.7:0.)+.03,p.y);if(k>=1.)w=vec3(0.,-9e4,0.);vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform sampler2D uNoise;uniform float uTime;uniform vec3 uHor,uSunCol,uTop;varying vec2 vQ,vP;varying vec3 vK;\n#include <fog_pars_fragment>\nvoid main(){float r=length(vQ)*1.15,k=vK.x;if(r>1.)discard;float n=texture2D(uNoise,vP*.33+uTime*.012).g*.6+texture2D(uNoise,vP*1.1).b*.4,dl=dot(uHor,vec3(.33))*1.05+dot(uSunCol,vec3(.05)),g=vK.z;vec3 c;float a;
if(vK.y<.5){float w=0.,x=(r-.9)*mix(9.,15.,k);w=exp(-x*x)*1.+exp(-(x+2.6)*(x+2.6))*.6+exp(-(x+5.)*(x+5.))*.35;float y=(r-.93)*mix(9.,15.,k),q=exp(-y*y)-exp(-x*x);a=w*(1.-k)*(1.-k)*g*(.55+.6*n);c=mix(uHor*.35+uTop*.3,uHor*1.15+uSunCol*.05,.5+.5*sign(x)*.7);a*=.8;}
else{float e=smoothstep(1.,.25,r+(n-.5)*.7),d=smoothstep(.3+.42*k,.62+.34*k,n+.18*e);a=e*d*(1.-k)*g*smoothstep(0.,.06,k);c=vec3(.93,.96,.97)*dl;}
gl_FragColor=vec4(c,clamp(a,0.,.95));\n#include <fog_fragment>\n}` })); M.frustumCulled = false; M.renderOrder = 4; M.matrixAutoUpdate = false; M.name = 'su izi'; M.visible = false; scene.add(M);
  // damlalar: yeri gölgelendiricide hesaplanır, kare başına işlem yok
  const N = SU.dn = mob ? 110 : 420, h = new THREE.InstancedBufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); h.setIndex([0, 1, 2, 2, 1, 3]); const p = SU.dP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-9e4), 4), v = SU.dV = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); p.setUsage(THREE.DynamicDrawUsage); v.setUsage(THREE.DynamicDrawUsage); h.setAttribute('p', p); h.setAttribute('v', v); h.instanceCount = N;
  const K = SU.dM = new THREE.Mesh(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: 2, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U },
    vertexShader: `attribute vec4 p,v;uniform float uTime;varying vec2 vQ;varying vec3 vK;\n#include <fog_pars_vertex>\nvoid main(){float b=abs(v.w),om=v.w<0.?.95:1.5,s=uTime-p.w,k=s/om;vQ=position.xy;vK=vec3(k,step(0.,-v.w),fract(p.x*7.3+p.z*3.1));vec3 dr=v.w<0.?vec3((1.-exp(-s*1.7))/1.7):vec3(s),w=p.xyz+v.xyz*dr-vec3(0.,(v.w<0.?2.6:4.9)*s*s,0.),V=v.xyz-vec3(0.,9.8*s,0.);if(s<0.||k>=1.)w=vec3(0.,-9e4,0.);vec4 m=viewMatrix*vec4(w,1.);vec2 d=(viewMatrix*vec4(V,0.)).xy;float L=length(d);d=L>.01?d/L:vec2(0.,1.);float z=b*(v.w<0.?1.+3.2*s:1.),u=v.w<0.?z:z+min(L*.018,.35);m.xy+=vec2(-d.y,d.x)*position.x*z+d*position.y*u;vec4 mvPosition=m;gl_Position=projectionMatrix*m;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform sampler2D uNoise;uniform vec3 uHor,uSunCol;varying vec2 vQ;varying vec3 vK;\n#include <fog_pars_fragment>\nvoid main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=texture2D(uNoise,vQ*.13+vK.z).g*.55+texture2D(uNoise,vQ*.37+vK.z*3.).b*.45,dl=dot(uHor,vec3(.33))*1.1+dot(uSunCol,vec3(.055));float a=vK.y>.5?smoothstep(.44,.74,n+.26*(1.-r)-.3*vK.x)*(1.-r)*(1.-vK.x)*(1.-vK.x)*.5:(1.-r*r)*.85*(1.-vK.x*vK.x);gl_FragColor=vec4(vec3(.95,.98,1.)*dl*(vK.y>.5?1.:1.15),a);\n#include <fog_fragment>\n}` })); K.frustumCulled = false; K.renderOrder = 5; K.matrixAutoUpdate = false; K.name = 'su damlası'; K.visible = false; scene.add(K);
}
let hi = 0, di = 0, hS = -9, dS = -9;
Object.assign(SU, {
  iz(x, z, y, r0, bu, om, tur, g) { if (!this.hM) return; const i = hi = (hi + 1) % this.hn, o = i * 4, t = U.uTime.value; this.hA.array.set([x, z, y, t], o); this.hB.array.set([r0, bu, om, tur + min(.98, max(.02, g))], o); this.hA.needsUpdate = this.hB.needsUpdate = true; this.hM.geometry.instanceCount = this.hn; this.hM.visible = true; hS = max(hS, t + om); },
  halka(x, z, y = 0, g = .6, bu = 1.6, om = 2.4, r0 = .25) { this.iz(x, z, y, r0, bu, om, 0, g); },
  kopuk(x, z, y = 0, r0 = 1, bu = .4, om = 5, g = .8) { this.iz(x, z, y, r0, bu, om, 1, g); },
  /** n damla ve n/4 su bulutu; g çıkış hızı m/sn, yay yarıçapı r, vx vz sürükleyen hız */
  sicrat(x, y, z, n, g, r = .4, vx = 0, vz = 0) { if (!this.dM) return; const t = U.uTime.value; n = this.mob ? n * .4 | 0 : n; for (let k = 0; k < n; k++) { const i = di = (di + 1) % this.dn, a = random() * 6.283, s = sqrt(random()), b = k % 6 === 0, h = g * (b ? .4 + .25 * random() : .45 + .8 * random()); this.dP.array.set([x + cos(a) * r * s, y, z + sin(a) * r * s, t - random() * .06], i * 4); this.dV.array.set([vx * (.3 + .5 * random()) + cos(a) * g * .5 * s, h * (1 - .3 * s), vz * (.3 + .5 * random()) + sin(a) * g * .5 * s, b ? -(.12 + .03 * g) * (.6 + .8 * random()) : (.014 + .03 * random() ** 2) * (1 + g * .06)], i * 4); } this.dP.needsUpdate = this.dV.needsUpdate = true; this.dM.visible = true; dS = t + 1.5; },
  kur(W, scene, mob) { if (this.scene) return; this.W = W; this.scene = scene; this.mob = !!mob; izKur(scene, mob); },
});

// ---------- suya giren araba ve yürüyen kişi ----------
const araba = { s: 0, n: 0, vy: 0 }, kisi = { s: 0, n: 0 };
function gir(S, dt, p, y, vx, vy, vz, d, en, boy) { // d: gövdenin suya gömülmesi m
  const v = hypot(vx, vz), t = U.uTime.value, ic = d > .06; if (ic && !S.s) { const g = min(1, (v * .06 + max(0, -S.vy || 0) * .16)); if (g > .12) { SU.sicrat(p.x, y, p.z, 90 + 260 * g * en | 0, 2.4 + 6 * g, en * 1.25, vx * .5, vz * .5); for (let i = 0; i < 3; i++) SU.halka(p.x, p.z, y, .9 - i * .2, 2.2 + 2.6 * g - i * .7, 3.4 + i * .5, en * .8); SU.kopuk(p.x, p.z, y, en * 1.3, 1.1 + g, 7, .95); SU.kopuk(p.x + vx * .1, p.z + vz * .1, y, en, .8, 5, .8); } S.n = t + .12; }
  S.s = ic ? 1 : 0; S.vy = vy; if (!ic || t < S.n) return; const h = min(1, v / (boy > 1 ? 9 : 3));
  if (v > .35) { S.n = t + (boy > 1 ? .11 : .34) + .12 * (1 - h); const q = v || 1, ox = vx / q * boy, oz = vz / q * boy; SU.halka(p.x, p.z, y, .3 + .5 * h, 1.1 + 1.4 * h, 1.8, en * .55); if (boy > 1) { SU.kopuk(p.x - ox * .8, p.z - oz * .8, y, en * .8, .5, 3.6, .4 + .5 * h); if (h > .15) for (const k of [-1, 1]) SU.sicrat(p.x + ox * .8 - vz / q * en * k, y, p.z + oz * .8 + vx / q * en * k, 3 + 12 * h | 0, 1.2 + 3.4 * h, .3, vx * .6 - vz / q * 2.4 * k * h, vz * .6 + vx / q * 2.4 * k * h); } else if (h > .3) SU.sicrat(p.x + ox * .2, y, p.z + oz * .2, 5, .9 + .8 * h, .16, vx * .5, vz * .5); }
  else { S.n = t + 1.5 + random(); SU.halka(p.x, p.z, y, .28, .9, 2.6, en * .6); }
}
// bağlı tekneler (İzmit marinası): durağan ağın köşeleri aynı dalgayı izler, direk ucu da yatar
const SALLA = 'İzmit sahili tekneler'; let sal = null, sT = 0;
function salla(C) { for (const o of C.scene.children) { if (o.userData.simge !== SALLA || o.userData.sal) continue; o.userData.sal = 1; const a = o.material; if (!sal) { sal = a.clone(); sal.onBeforeCompile = function (sh, R) { a.onBeforeCompile(sh, R); sh.uniforms.uDz = U.uDz; sh.uniforms.uTime = U.uTime; const v = sh.vertexShader; sh.vertexShader = (/uniform float uTime/.test(v) ? '' : 'uniform float uTime;\n') + DALGA(4) + '\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 y_=dzY((modelMatrix*vec4(position,1.)).xz,uTime)*.72;float h_=max(transformed.y,0.);transformed.y+=y_.y;transformed.xz-=y_.xz*h_*.8;}'); }; const k = a.customProgramCacheKey.bind(a); sal.customProgramCacheKey = () => k() + 'sal'; } const m = o; Promise.resolve(C.derle?.(Object.assign(m.clone(), { material: sal }))).catch(() => { }).then(() => { m.material = sal; }); } }
export default function (KAR, C) {
  const W = C.W; SU.C = C;
  KAR.kanca('kare', dt => { SU.adim(dt); if ((sT -= dt) < 0) { sT = 1.3; salla(C); } const t = U.uTime.value; if (SU.hM) { if (SU.hM.visible && t > hS) { SU.hM.visible = false; SU.hM.geometry.instanceCount = 0; } if (SU.dM.visible && t > dS) SU.dM.visible = false; } if (C.mode() !== 'play' || !W.izmit || !SU.hM) return;
    const P = C.P, y = C.yaya?.(); if (P?.s) { const s = W.waterY(P.pos.x, P.pos.z), al = P.pos.y - P.s.comY + .1; if (s > -900) gir(araba, dt, P.pos, s, P.vel.x, P.vel.y, P.vel.z, s - al, 1, P.s.L * .5); else araba.s = 0; }
    if (y?.on && !y.yl) { const p = y.pos, s = W.waterY(p.x, p.z), o = kisi.o ||= { x: p.x, y: p.y, z: p.z }, k = 1 / max(dt, .004); const vx = (p.x - o.x) * k, vy = (p.y - o.y) * k, vz = (p.z - o.z) * k; o.x = p.x; o.y = p.y; o.z = p.z; kisi.fx = (kisi.fx || 0) * .8 + vx * .2; kisi.fz = (kisi.fz || 0) * .8 + vz * .2; if (s > -900 && hypot(vx, vz) < 30) gir(kisi, dt, p, s, kisi.fx, vy, kisi.fz, s - p.y + .02, .3, .4); else kisi.s = 0; } });
}
