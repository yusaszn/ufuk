/* HAVAİ FİŞEK: bütün gösteri tek çizim (uçan, parlayan, sönen taneleri ekran kartı hesaplar; işlemci yalnız yeni taneyi yazar).
   HAVAI.bagla(C)                               bir kez
   HAVAI.at(x, y, z, { tip, renk, h, s, z })    yerden roket: h yükseklik (m), s tane payı (1 tam), z kaç sn sonra
   HAVAI.patla(x, y, z, tip, renk, s, z)        havada açılma. tip: 0 top, 1 söğüt, 2 halka, 3 palmiye, 4 çıtırtılı, 5 iki renkli
   HAVAI.serp(x, y, z, vx, vy, vz, omur, boy, renk, yer, sur, iz, kir)   tek kıvılcım (volkan, maytap)
   HAVAI.kare(dt)  HAVAI.sil()                  Zarar vermez, kimseyi kaçırmaz. */
import { THREE, U } from './gfx.js';
import { GI } from './gece-isik.js';
const { sin, cos, min, max, hypot, exp, random: R01, floor, PI, sqrt } = Math, N16 = 16;
const VS = `attribute vec4 aP,aV,aC,aE;uniform float uT,uPx,uSis;varying vec2 v;varying vec3 vC;
vec3 yer(float a){float k=aE.y,e=(1.-exp(-k*a))/k;return aP.xyz+aV.xyz*e+vec3(.55*a,-aE.x*(a-e)/k,.3*a);}
void main(){float a=uT-aP.w;v=position.xy;vC=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);if(a<0.||a>aV.w)return;
vec4 h=viewMatrix*vec4(yer(a),1.),t=viewMatrix*vec4(yer(max(a-aE.z,0.)),1.);if(h.z>-.15||t.z>-.15)return;float D=-h.z;vec2 d=h.xy/D-t.xy/-t.z;float L=length(d);d=L>1e-5?d/L:vec2(0.,1.);
float r=aC.w,g=max(r,D*uPx*1.15);vec4 c=mix(t,h,position.y*.5+.5);c.xy+=(d*position.y+vec2(-d.y,d.x)*position.x)*g;
float u=a/aV.w,q=fract(sin(dot(aV.xyz,vec3(12.9,78.2,37.7)))*4375.5),b=pow(1.-u,1.3)*(1.+2.5*exp(-a*9.));if(aE.w>.0&&u>.35)b*=mix(1.,step(.55,fract(q*7.+a*(9.+q*7.)))*2.2,aE.w);
vC=aC.rgb*b*mix(.55,1.,clamp(r*r/(g*g)*4.,0.,1.))*exp(-D*uSis);gl_Position=projectionMatrix*c;}`;
const FS = 'varying vec2 v;varying vec3 vC;void main(){float e=v.y*.5+.5,x=abs(v.x),k=smoothstep(1.,0.,x)*smoothstep(0.,.75,e)*smoothstep(1.,.8,e);if(k<.01)discard;float c=smoothstep(.5,0.,x)*smoothstep(.55,.95,e);gl_FragColor=vec4(vC*k*(1.1+c*1.6)+dot(vC,vec3(.33))*c*.35,0.);}';
const HX = h => [16, 8, 0].map(s => ((h >> s & 255) / 255) ** 2.2);
export const RENK = [0xff3a2e, 0xffc24a, 0x46d06a, 0x3f8cff, 0xc65cff, 0xffffff, 0xff7ac0, 0x35e0d8, 0xff8a2a];
let C = null, S = null, m = null, D = null, b = null, i0 = 0, yaz0 = -1, yazN = 0, T = 0; const BEK = [], ISI = Array.from({ length: 5 }, () => ({ t: -9, x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, k: 0 })); let is = 0, sonSes = -1, n0 = 0;
function kur() {
  n0 = C.mob ? 1500 : 4400; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); D = new Float32Array(n0 * N16); for (let i = 0; i < n0; i++) { D[i * N16 + 3] = -99; D[i * N16 + 13] = 1; }
  b = new THREE.InstancedInterleavedBuffer(D, N16); b.setUsage(THREE.DynamicDrawUsage); ['aP', 'aV', 'aC', 'aE'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = n0;
  m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: .002 }, uSis: { value: 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 8; m.matrixAutoUpdate = false; m.visible = false; C.scene.add(m); C.derle?.(m);
}
const yaz = (x, y, z, t0, vx, vy, vz, om, r, g, bb, boy, yer, sur, iz, kir) => { const o = i0 * N16; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = t0; D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = om; D[o + 8] = r; D[o + 9] = g; D[o + 10] = bb; D[o + 11] = boy; D[o + 12] = yer; D[o + 13] = sur; D[o + 14] = iz; D[o + 15] = kir; if (yaz0 < 0) yaz0 = i0; yazN++; i0 = (i0 + 1) % n0; if (t0 + om > HAVAI.son) HAVAI.son = t0 + om; };
const uzak = (x, y, z) => { const c = C.cam.position; return hypot(x - c.x, y - c.y, z - c.z); };
const ses = (f, k) => { const s = C.snd; if (!s?.c || s.c.state !== 'running' || k < .012) return; f(s, k); };
const TIP = [ // tane, hız, ömür, yer çekimi, sürtünme, iz, boy, kırpışma
  { n: 1, v: 34, o: 2.1, g: 3.2, k: 1.5, iz: .13, b: .2, w: .35 }, { n: .8, v: 21, o: 3.7, g: 3.4, k: 1.05, iz: .5, b: .17, w: .25 }, { n: .5, v: 30, o: 1.9, g: 3, k: 1.3, iz: .1, b: .22, w: 0 },
  { n: .34, v: 30, o: 2.6, g: 4.6, k: 1, iz: .42, b: .34, w: 0 }, { n: 1, v: 30, o: 2.6, g: 3, k: 1.7, iz: .05, b: .2, w: 1 }, { n: 1, v: 36, o: 2.2, g: 3.2, k: 1.5, iz: .12, b: .2, w: .2 }];
export const HAVAI = {
  son: -1, get t() { return T; }, get hazir() { return !!m; }, bagla(c) { C = c; S = c.sky; GI.DYN.push(e => { for (const q of ISI) { const a = T - q.t; if (a < 0 || a > 1.3) continue; const k = q.k * exp(-a * 3.2); e(q.x, q.y, q.z, 34, q.r * k, q.g * k, q.b * k, 0, 0, 0, 95, 0); } }); },
  serp(x, y, z, vx, vy, vz, om, boy, h, yer = 6, sur = .6, iz = .06, kir = .4) { if (!m) kur(); const [r, g, bb] = typeof h === 'number' ? HX(h) : h; yaz(x, y, z, T, vx, vy, vz, om, r * 4, g * 4, bb * 4, boy, yer, sur, iz, kir); },
  at(x, y, z, { tip = 0, renk = 0, r2 = 1, h = 90, s = 1, z: g = 0, yan = 0 } = {}) { // roket: g sn sonra kalkar, tepede açılır
    if (!m) kur(); const t0 = T + g, TT = max(.7, sqrt(h) * .17), v = h / TT + 4.9 * TT, dx = (R01() - .5) * 5 + yan, dz = (R01() - .5) * 5; yaz(x, y, z, t0, dx, v, dz, TT, 5, 3.2, 1.5, .16 + h * .0008, 9.8, .02, .22, 0); for (let i = 0; i < (C.mob ? 6 : 14); i++) yaz(x, y, z, t0 + .02 + i * .012, dx + (R01() - .5) * 1.6, v * (.985 - i * .012), dz + (R01() - .5) * 1.6, TT * (.55 + R01() * .35), 2.4, 1.2, .4, .09, 9.8, .03, .1, .6);
    BEK.push({ t: t0 + TT * .96, x: x + dx * TT * .96 + .53 * TT, y: y + v * TT * .96 - 4.9 * (TT * .96) ** 2, z: z + dz * TT * .96 + .29 * TT, tip, renk, r2, s, h }); const u = uzak(x, y, z), k = 1 / (1 + u / 45); if (g < .5) ses(q => { const a = g + u / 343; q.tone(420, 1500, TT * .8, k * .05, 'sine', a); q.hiss(TT * .8, k * .09, 2600, a); }, k);
  },
  patla(x, y, z, tip = 0, renk = 0, r2 = 1, s = 1, h = 90) {
    if (!m) kur(); const P = TIP[tip] || TIP[0], n = max(8, floor((C.mob ? 96 : 250) * P.n * min(1, s))), ol = min(1.15, sqrt(h / 90)) * (.92 + R01() * .16), V = P.v * ol * 1.35, A = HX(RENK[renk % RENK.length]), B = HX(RENK[r2 % RENK.length]), W = [1, .55, .16], ex = R01() * PI, ey = .5 + R01() * .9, bo = P.b * (.55 + .45 * ol) * (C.mob ? 1.6 : 1.35);
    for (let i = 0; i < n; i++) { let dx, dy, dz, w = 1; if (tip === 2) { const a = i / n * 2 * PI, c = cos(a), q = sin(a); dx = c * cos(ex) - q * sin(ex) * cos(ey); dz = c * sin(ex) + q * cos(ex) * cos(ey); dy = q * sin(ey); } else { dy = 1 - 2 * (i + .5) / n; const r = sqrt(1 - dy * dy), a = i * 2.39996 + ex; dx = r * cos(a); dz = r * sin(a); w = tip === 0 && i % 4 === 0 ? .45 + R01() * .2 : .93 + R01() * .1; } const c = tip === 1 ? W : tip === 5 ? (i % 4 === 0 ? B : A) : tip === 0 && i % 4 === 0 ? B : A; if (tip === 5 && i % 4 === 0) w *= .55;
      yaz(x, y, z, T, dx * V * w, dy * V * w, dz * V * w, P.o * (.82 + R01() * .3), c[0] * 4 + .12, c[1] * 4 + .12, c[2] * 4 + .12, bo, P.g, P.k, P.iz, P.w); }
    yaz(x, y, z, T, .01, .01, .01, .22, 9, 8, 7, 2.6 * ol, 0, 1, .001, 0);
    const q = ISI[is = (is + 1) % ISI.length], yk = min(1, h / 60); q.t = T; q.x = x; q.z = z; q.y = C.W.ground(x, z).y; q.r = A[0] * .8 + .25; q.g = A[1] * .8 + .25; q.b = A[2] * .8 + .25; q.k = .75 * yk;
    const u = uzak(x, y, z), k = min(1, h / 55) / (1 + u / 150); if (T - sonSes > .09) { sonSes = T; ses(c => { const a = u / 343; c.tone(74, 27, .75, k * .55, 'sine', a); c.hiss(.42, k * .5, 520, a); c.hiss(1.1, k * .14, 260, a + .08); if (tip === 4 || tip === 1) for (let i = 0; i < 7; i++) c.hiss(.035, k * .16, 4200 + R01() * 2600, a + .5 + R01() * 1.3); }, k); }
  },
  kare(dt) { T += dt; if (!m) return; for (let i = BEK.length - 1; i >= 0; i--) { const q = BEK[i]; if (q.t <= T) { BEK.splice(i, 1); this.patla(q.x, q.y, q.z, q.tip, q.renk, q.r2, q.s, q.h); } }
    m.visible = T < this.son; if (!m.visible) return; const u = m.material.uniforms; u.uT.value = T; u.uPx.value = 2 / (C.cam.projectionMatrix.elements[5] * (C.R.domElement.height || 720)); u.uSis.value = (S?.sisY || 0) * .8 + .00012;
    if (yazN) { b.clearUpdateRanges(); if (yazN >= n0) b.addUpdateRange(0, n0 * N16); else { const a = min(yazN, n0 - yaz0); b.addUpdateRange(yaz0 * N16, a * N16); if (a < yazN) b.addUpdateRange(0, (yazN - a) * N16); } b.needsUpdate = true; yaz0 = -1; yazN = 0; } },
  hazirla() { if (!m) kur(); }, sil() { BEK.length = 0; this.son = -1; }
};
