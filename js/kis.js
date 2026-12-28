/* KIŞ: otomatik hava, kar yağışı, biriken ve eriyen kar, sabah sisi, nefes buharı, karda tutuş.
   SV.sky: -1 otomatik, 0 açık, 1 bulutlu, 2 yağmurlu, 3 karlı, 4 sisli. Otomatik hava gerçek saatten hesaplanır: ortak sunucudaki herkes aynı havayı görür.
   KIS.simdi        o anki hava (0..4)          KIS.ST.kar yağış 0..1, KIS.ST.ort yerdeki örtü 0..1, KIS.ST.sis
   KIS.yerKar(y)    o yükseklikteki örtü 0..1   KIS.kaygan  fiziğe eklenen kayganlık (main.js, yarışta 0)
   Yüzeylerdeki kar js/kar-yuzey.js (uKar). Gökyüzü ve sis: KIS.gok, gfx.js/Sky.set içinden çağrılır. */
import { THREE, U } from './gfx.js';
import { GI, GU } from './gece-isik.js';
import { KU } from './kar-yuzey.js'; import { HV } from './gok.js';
import { clamp, lerp, damp, smooth } from './util.js';
const { sin, cos, min, max, abs, hypot, atan2, random: R01, floor, sqrt } = Math, V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c);
const DILIM = 14 * 60, BIRIK = 170, ERI = 330, KIYI = .56; // hava dilimi, örtünün dolma ve erime süresi (sn), deniz kıyısındaki pay
const karma = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
export const trAy = (t = Date.now()) => new Date(t + 108e5).getUTCMonth() + 1; // Türkiye saati (yaz saati yok)
// gerçek saatin dilimindeki hava: [tür, sis payı]. Kışın dilimlerin üçte biri karlı; arka arkaya üç karlı dilim olmaz
const zar = (d, ay) => { const r = karma(d * 7919 + 11), k = ay === 12 || ay < 3 ? [.33, .42, .66] : ay === 3 || ay === 11 ? [.08, .3, .56] : ay > 5 && ay < 10 ? [0, .06, .24] : [0, .2, .46]; return r < k[0] ? 3 : r < k[1] ? 2 : r < k[2] ? 1 : 0; };
export const dilimHava = (d, ay = trAy(d * DILIM * 1e3)) => { const t = zar(d, ay); return t === 3 && zar(d - 1, ay) === 3 && zar(d - 2, ay) === 3 ? 1 : t; };
const sisli = d => karma(d * 104729 + 5) < ([12, 1, 2].includes(trAy(d * DILIM * 1e3)) ? .5 : .22);

// ---------- yağan kar: tek çizim, kameranın çevresindeki kutuda dolanan taneler; sokak lambası, vitrin ve far ışığını gece ışık haritasından alır ----------
const KV = `attribute vec4 aS;uniform vec3 uOf,uB,uKy,uVr,uHor,uSunCol,uFp,uFd;uniform float uPx,uYn,uMik,uT,uFi,uNight,uSav;uniform highp sampler2D uGhar,uGhar2;uniform vec4 uGiK;uniform vec3 uGiS;varying vec2 v;varying vec4 vC;
void main(){float h=aS.w,h2=fract(h*37.7),h3=fract(h*91.3);vec3 sw=vec3(sin(uT*(.7+h*.9)+h2*40.),sin(uT*1.3+h3*30.)*.22,cos(uT*(.6+h2*.8)+h*50.))*(.16+.34*h3)*uSav;
float ks=h2<.55?.45:1.;vec3 B=uB*ks,ky=uKy*ks,m=cameraPosition+ky,p=mod(aS.xyz*B+vec3(uOf.x*(.8+.4*h3),uOf.y*(.72+.56*h2),uOf.z*(.8+.4*h3))+sw-m,B)-B*.5+ky,w=cameraPosition+p;float d=length(p),r=mix(.012,.034,h3*h3*h3)*(h2>.9?1.6:1.),g=max(r,d*uPx*.75);
vec3 l=uHor*.98+uSunCol*.07+.004+vec3(.12,.125,.14)*uNight;if(uGiK.w>.004){vec2 q=(w.xz-uGiK.xy)*uGiK.z;if(max(abs(q.x),abs(q.y))<.48){vec4 a=textureLod(uGhar,q+.5,0.);float e=dot(a.rgb,vec3(.3,.5,.2));if(e>.002){float H=max(textureLod(uGhar2,q+.5,0.).z/e,1.),yr=w.y-uGiS.x-a.a/e;l+=a.rgb*(uGiK.w*(.35+1.5*smoothstep(0.,H,yr))*smoothstep(H+.7,H-.6,yr)*smoothstep(-1.,.2,yr));}}}
{vec3 f=w-uFp;float z=length(f);l+=vec3(.95,.97,1.05)*(uFi*smoothstep(.88,.985,dot(f,uFd)/max(z,.1))*exp(-z*.075)*smoothstep(.3,2.5,z));}
vec4 c=viewMatrix*vec4(w,1.);vec2 s=(viewMatrix*vec4(uVr,0.)).xy;float L=length(s);s=L>1e-4?s/L:vec2(0.,1.);L=min(L*.5,.35);vec2 k=position.xy;c.xy+=(s*k.y+vec2(-s.y,s.x)*k.x)*g+s*(k.y*L);
float a=min(1.,r*r/(g*g)*1.6)*g/(g+L*.6)*step(h,uMik)*smoothstep(uYn,uYn+.7,d)*smoothstep(uB.x*.5,uB.x*.36,d)*(ks<1.?smoothstep(B.x*.5,B.x*.38,d):1.);v=k;vC=vec4(l,a*.92);gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*c;}`;
const KF = 'varying vec2 v;varying vec4 vC;void main(){float r=dot(v,v);if(r>1.)discard;float a=vC.a*smoothstep(1.,.25,r);gl_FragColor=vec4(vC.rgb*a,a);}';

let C = null, SKY = null; const gr = V3(), son = V3(1e9), kv = V3(), of = V3();
const ST = { kar: 0, ort: 0, sis: 0, bul: 0, arac: 0, t: 0, ilk: 0, d: 0, taze: 1 };
export const KIS = {
  ST, dilim: dilimHava, simdi: 0, yaris: 0, islak: 0, kaygan: 0, zorla: null,
  // main.js: seçilen havayı o anki havaya çevirir (her karede)
  hava(sky, saat) {
    if (this.zorla !== null) sky = this.zorla; HV.sec = sky; this.hiz = sky < 0 ? ST.t < 3 ? 4 : .06 : 1.1; let t = sky | 0; if (t > 4) t = t === 5 ? 2 : 1; /* 5 fırtına, 6 parçalı bulut */ if (t < 0) { const d = floor(Date.now() / 1e3 / DILIM); if (d !== ST.d) { ST.d = d; ST.h = dilimHava(d); ST.s = sisli(d); } t = ST.h; if (t < 2 && ST.s && saat > 4.6 && saat < 9.6) t = 4; }
    if (!ST.ilk) { ST.ilk = 1; // oyuna kar yağarken giren, birikmiş karı görür
      if (sky < 0) { const n = Date.now() / 1e3, d = floor(n / DILIM); let o = 0; for (let i = d - 3; i <= d; i++) { const s = i === d ? n - d * DILIM : DILIM; o = dilimHava(i) === 3 ? min(1, o + s / BIRIK) : max(0, o - s / ERI); } ST.ort = o; if (ST.h === 3) ST.kar = ST.bul = 1; } else if (t === 3) ST.ort = .45; }
    return this.simdi = t;
  },
  // main.js: hava() ve ISL.adim'dan sonra. yaris: tutuş herkes için aynı kalsın
  adim(dt, wet, yaris) {
    const hk = this.hiz < .1 ? .12 : 1, t = this.simdi, S = ST; S.t += dt; S.kar = damp(S.kar, t === 3 ? 1 : 0, (t === 3 ? .35 : .5) * hk, dt); S.bul = damp(S.bul, t === 3 ? 1 : 0, .4 * hk, dt); S.sis = damp(S.sis, t === 4 ? 1 : 0, .28 * hk, dt); /* kendi hâlinde hava bir iki dakikada döner */ if (S.kar < .004 && t !== 3) S.kar = 0; if (S.sis < .004 && t !== 4) S.sis = 0;
    S.ort = clamp(S.ort + dt * (S.kar > .3 ? S.kar / BIRIK * (1.25 - S.ort * .5) : -(1 + 2.2 * wet) / ERI), 0, 1); S.taze = damp(S.taze, S.kar > .2 ? 1 : 0, .06, dt);
    const k = KU.uKar.value; k.x = this.ic ? 0 : S.ort; k.y = KIYI; k.z = lerp(1, .62, S.kar * smooth(.35, 1, S.ort)); k.w = S.taze; this.islak = this.mob ? 0 : S.ort * .24; this.kaygan = yaris ? 0 : this.yerKar(C?.P.pos.y || 0) * 1.05;
  },
  yerKar(y) { return ST.ort * lerp(KIYI, 1, smooth(8, 150, y)); },
  // gfx.js/Sky.set: karlı ve sisli gök. e: güneş yüksekliği
  gok(sky, e) {
    const k = ST.bul, s = ST.sis, o = ST.ort, T = U.uTop.value, H = U.uHor.value, F = U.uFogSun.value, n = U.uNight.value; sky.sisY = 0; if (k + s + o < .004) { this.gE = 0; return; }
    const gri = (v, m, kk, sg = 1) => { const l = (v.x * .3 + v.y * .5 + v.z * .2) * m; v.lerp(gr.set(l * .96 * sg, l, l * 1.06), kk); };
    if (k > .004) { const l = H.x * .3 + H.y * .5 + H.z * .2; gri(H, .84, .9 * k); T.lerp(gr.set(l * .56, l * .6, l * .66), .86 * k); gri(F, .66, .9 * k); U.uSunCol.value.multiplyScalar(1 - .84 * k); U.uCloud.value = lerp(U.uCloud.value, 1.3, k); H.x += .022 * n * k; H.y += .0195 * n * k; H.z += .019 * n * k; T.x += .012 * n * k; T.y += .011 * n * k; T.z += .012 * n * k; } // gece şehir ışığı alçak buluttan ve kardan döner
    if (s > .004) { const l = H.x * .3 + H.y * .5 + H.z * .2, w = smooth(.35, .0, e) * .5; gri(H, .9, .72 * s); H.x += .05 * w * s * l; T.lerp(gr.set(l * .74, l * .77, l * .8), .9 * s); U.uSunCol.value.multiplyScalar(1 - .72 * s); U.uCloud.value = lerp(U.uCloud.value, 1.1, s); const sh = .3 + .7 * HV.seh; H.x += .118 * n * s * sh; H.y += .098 * n * s * sh; H.z += .080 * n * s * sh; T.x += .06 * n * s * sh; T.y += .052 * n * s * sh; T.z += .046 * n * s * sh; }
    sky.sisY = s * .0055 * (1 - .4 * smooth(.25, .55, e) + .5 * n) + ST.kar * .0021; if (o > .01) { const g = U.uGround.value, d = .5 * (1 - n) + .012; g.lerp(gr.set(d * .94, d * .98, d * 1.05), o * .8); }
    const y = k * 2 + s + o; if (abs(y - (this.gE || 0)) > .5) { this.gE = y; sky.kisE = 1; }
  },
  kur() {
    const M = this.mob = !!C.mob, n = M ? 2200 : 9500, a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R01(); for (let i = 0; i < n; i++) a[i * 4 + 3] = (i + .5) / n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.u = { uOf: { value: V3() }, uB: { value: M ? V3(27, 14, 27) : V3(42, 21, 42) }, uKy: { value: V3() }, uVr: { value: V3() }, uFp: { value: V3() }, uFd: { value: V3(0, 0, 1) }, uFi: { value: 0 }, uPx: { value: .002 }, uYn: { value: .5 }, uMik: { value: 0 }, uSav: { value: 1 }, uT: { value: 0 }, uHor: U.uHor, uSunCol: U.uSunCol, uNight: U.uNight, uGhar: GU.uGhar, uGhar2: GU.uGhar2, uGiK: GU.uGiK, uGiS: GU.uGiS };
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: KV, fragmentShader: KF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.matrixAutoUpdate = false; C.scene.add(m);
  },
  // her karede (KAR kancası)
  kare(dt) {
    const S = ST, c = C.cam.position, y = C.yaya?.(), G = globalThis.__ufuk?.KAR; if (!this.m) { if (S.kar <= 0 && S.ort <= 0 && S.t < 9) return; this.kur(); C.derle?.(this.m); }
    const kp = !!(GI.icte || GI.ev || G?.icSahne); this.ic = kp; if ((this.tt = (this.tt || 0) - dt) < 0) { this.tt = .3; this.tu = C.W.inTunnel?.(c.x, c.z, C.W.ground(c.x, c.z, c.y + .5).y + 1) ? 1 : 0; } this.tun = damp(this.tun || 0, this.tu || 0, 5, dt);
    const g = kp || G?.al?.('modifiyeci')?.acik ? 0 : S.kar * (1 - this.tun), u = this.u; this.m.visible = g > .02; if (g > .02) {
      if (dt > 0) { const x = (c.x - son.x) / dt, yy = (c.y - son.y) / dt, z = (c.z - son.z) / dt; if (x * x + yy * yy + z * z < 14400) kv.set(damp(kv.x, x, 9, dt), damp(kv.y, yy, 9, dt), damp(kv.z, z, 9, dt)); else kv.set(0, 0, 0); } son.copy(c);
      const RZ = U.uRzg.value, rz = RZ.z * (.62 + .3 * sin(S.t * .53) * sin(S.t * .21)), rx = rz * RZ.x + .3 * sin(S.t * .9), rk = rz * RZ.y, D = 1.5; u.uSav.value = .8 + RZ.z * .16; of.x = (of.x + rx * dt) % 3800; of.y -= D * dt; if (of.y < -4e3) of.y += 4e3; of.z = (of.z + rk * dt) % 3800; u.uOf.value.copy(of); u.uVr.value.set(rx - kv.x, -D - kv.y, rk - kv.z).multiplyScalar(.02); const e = C.cam.matrixWorld.elements, B = u.uB.value; u.uKy.value.set(-e[8] * B.x * .33, -e[9] * B.y * .2, -e[10] * B.z * .33);
      u.uMik.value = g; u.uT.value = S.t; u.uPx.value = 2 / (C.cam.projectionMatrix.elements[5] * (C.R.domElement.height || 720)); u.uYn.value = globalThis.__ufuk?.ick?.on ? 1.7 : 1.15; const P = C.P, f = P.fw; u.uFi.value = smooth(.1, .5, U.uNight.value) * (y?.on && !P.lt ? 0 : 1.1); u.uFp.value.set(P.pos.x + f.x * P.s.L * .45, P.pos.y - P.s.comY + .7, P.pos.z + f.z * P.s.L * .45); u.uFd.value.set(f.x, f.y - .03, f.z).normalize();
    } else son.copy(c);
    this.araba(dt); if (C.fx) C.fx.kar = kp || S.ort < .12 ? 0 : min(.3, this.yerKar(C.P.pos.y) * .42); this.nefes(dt, kp);
  },
  // oyuncunun arabası: dururken kar tutar, hızlanınca savrulur, motor kaputu yavaşça eritir
  araba(dt) {
    const S = ST, sp = C.P.speed, D = C.view?.()?.m?.dirt; S.arac = clamp(S.arac + dt * (S.kar > .2 ? S.kar / 95 * smooth(16, 3, sp) : -1 / 260) - dt * S.arac * smooth(7, 32, sp) / 9, 0, S.ort + .05); if (D?.uKa) D.uKa.value = S.ort > .003 ? min(1.7, S.arac / S.ort * 1.5) : 0;
    if (S.arac > .22 && sp > 9 && S.t - (S.sv || 0) > .06 && C.mode() === 'play') { S.sv = S.t; const P = C.P, f = P.fw, l = P.lf, a = (R01() - .5) * P.s.W * .8, b = -P.s.L * (.1 + R01() * .3); C.fx.add(P.pos.x + f.x * b + l.x * a, P.pos.y - P.s.comY + P.s.H, P.pos.z + f.z * b + l.z * a, P.vel.x * .55, .6 + R01(), P.vel.z * .55, .5, .18, 1.5, 1, 1.03, 1.08, .16 * min(1, S.arac * 2), .5); }
  },
  // soğuk havada nefes: oyuncu ve en yakın birkaç kişi
  nefes(dt, kp) {
    const k = this.soguk; if (kp || !(k > .1) || C.mode() !== 'play' || (this.nt = (this.nt || 0) - dt) > 0) return; this.nt = .55; const y = C.yaya?.(), h = globalThis.__ufuk?.halk, c = C.cam.position, n = this.nn = (this.nn || 0) + 1, ver = (p, yaw, o) => { const s = sin(yaw), q = cos(yaw); for (let i = 0; i < 2; i++) C.fx.add(p.x + s * (.17 + i * .07), p.y + o, p.z + q * (.17 + i * .07), s * (.42 + i * .2), .1 + .08 * i, q * (.42 + i * .2), 1 + R01() * .5, .07 + i * .03, .34, 1.02, 1.05, 1.1, .15 * k, -.05, 1.6); };
    if (y?.on && !y.yl && !y.is && n % 5 === 0) ver(y.pos, y.yon ?? 0, 1.56 * (y.b || 1)); if (h?.L) { let b = 0; for (const w of h.L) { if (b > 2 || !w || w.gizli || (w.i + n) % 6 || w.x === undefined) continue; const dx = w.x - c.x, dz = w.z - c.z; if (dx * dx + dz * dz > (this.mob ? 90 : 220)) continue; b++; ver(w, w.a ?? 0, 1.54); } }
  },
  // ne kadar soğuk: kışın her zaman biraz, karda tam
  get soguk() { const a = trAy(); return max(ST.kar, ST.ort > .1 ? .9 : 0, a === 12 || a < 3 ? smooth(.45, .05, U.uSunDir.value.y) * .8 + .1 : 0); },
  bagla(c) { C = c; this.mob = !!c.mob; SKY = c.sky; SKY.kis = (s, e) => this.gok(s, e); }
};
if (typeof window !== 'undefined') window.KIS = KIS;
export default function (KAR, c) { KIS.bagla(c); KAR.kis = KIS; KAR.kanca('kare', dt => KIS.kare(dt)); }
