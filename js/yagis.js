/* YAĞIŞ: damla çizgileri, uzaktaki yağmur perdesi, sıçrama, saçaktan ve gövdeden süzülen damla, yağmurda ve siste ışık huzmesi (far, sokak lambası), dallı şimşek.
   islak.js kullanır: YAG.kur(ISL, C) bir kez, YAG.kare(ISL, dt, cam) her karede. Işık: gece ışık haritası (gece-isik.js uGhar) ve kendi farımız. */
import { THREE, U } from './gfx.js';
import { GI, GU } from './gece-isik.js';
import { HV, GOKU } from './gok.js';
import { clamp, lerp, damp, smooth } from './util.js';
const { sin, cos, min, max, hypot, random: R01, floor } = Math, V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c);
// havadaki tanenin aldığı ışık: lamba haritası, kendi farımız, şimşek
export const ISIH = `uniform highp sampler2D uGhar,uGhar2;uniform vec4 uGiK,uSm;uniform vec3 uGiS,uFp,uFd,uHor;uniform float uFi,uNight;
vec3 isih(vec3 w){vec3 l=vec3(0.);if(uGiK.w>.004){vec2 q=(w.xz-uGiK.xy)*uGiK.z;if(max(abs(q.x),abs(q.y))<.48){vec4 a=textureLod(uGhar,q+.5,0.);float e=dot(a.rgb,vec3(.3,.5,.2));if(e>.002){float H=max(textureLod(uGhar2,q+.5,0.).z/e,1.),yr=w.y-uGiS.x-a.a/e;l+=a.rgb*(uGiK.w*(.3+1.9*smoothstep(0.,H,yr))*smoothstep(H+.7,H-.6,yr)*smoothstep(-1.,.2,yr));}}}
vec3 f=w-uFp;float z=length(f);l+=vec3(.95,.97,1.05)*(uFi*smoothstep(.9,.99,dot(f,uFd)/max(z,.1))*exp(-z*.06)*smoothstep(.3,2.5,z));return l+uSm.w*vec3(.5,.58,.75);}`;
export const YV = `attribute vec4 aS;uniform vec3 uOf,uVr,uB,uKy;uniform float uPx,uYn,uYag;varying vec2 v;varying vec4 vC;${ISIH}
void main(){float h=fract(aS.w*37.7),ks=h<.45?.42:1.;v=position.xy;if(fract(aS.w*91.3)>uYag*1.02){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 B=uB*ks,ky=uKy*ks,m=cameraPosition+ky,p=mod(aS.xyz*B+uOf*(.86+.28*h)-m,B)-B*.5+ky;float d=length(p),iri=mix(.6,1.25,aS.w*aS.w);vec3 r=uVr*(.62+.62*aS.w),w=cross(r,p);w/=max(length(w),1e-4);float g0=.0021*iri,g=max(g0,d*uPx*.55);vec3 q=cameraPosition+p+r*position.y+w*(position.x*g);
float a=min(g0/g*1.5,1.)*smoothstep(uYn,uYn+.8,d)*smoothstep(uB.x*.5,uB.x*.34,d)*(ks<1.?smoothstep(B.x*.5,B.x*.36,d):1.);vC=vec4(uHor*mix(1.12,1.32,uNight)+.014+isih(q)*1.05,a*(.34+.26*uYag));gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q,1.);}`;
export const YF = 'varying vec2 v;varying vec4 vC;void main(){float a=vC.a*max(1.-v.x*v.x,0.)*smoothstep(0.,.3,v.y)*smoothstep(1.,.55,v.y);gl_FragColor=vec4(vC.rgb*a,a*.6);}';
export const SV = `attribute vec4 aP;attribute vec2 aK;uniform float uT;varying vec2 v;varying float vT,vR;varying vec3 vC;${ISIH}
void main(){vT=(uT-aP.w)/aK.y;v=position.xy;vR=fract(aP.x*7.3+aP.z*3.1);if(vT<0.||vT>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 q=aP.xyz+(r*position.x+vec3(0.,position.y,0.))*aK.x;vec4 p=viewMatrix*vec4(q,1.);p.z+=.05;vC=(uHor*1.3+.016+isih(q)*1.1)*.8;gl_Position=projectionMatrix*p;}`;
export const SF = `varying vec2 v;varying float vT,vR;varying vec3 vC;float n(vec2 c,float r){vec2 q=v-c;q.y*=.55;return smoothstep(r,0.,length(q));}void main(){float t=vT,k=(vR-.5)*.6,l=length(v*vec2(1.,3.6)),e=abs(l-t*.92),a=smoothstep(.17,.0,e)*(1.-t)*.62+smoothstep(.5,.0,l)*max(1.-t*3.,0.)*.7;float y=2.7*t*(1.-t),tc=smoothstep(.06,.0,abs(abs(v.x+k*.2)-.12-.42*t))*smoothstep(y*.8,0.,v.y)*step(0.,v.y)*(1.-t)*.45;a+=tc+(n(vec2(.42*t+k*t,y*.86),.085)+n(vec2(-.6*t,y*.6),.07)+n(vec2(.07*t+k,y*1.05),.09)+n(vec2(-.27*t,y*.42),.065)+n(vec2(.78*t,y*.36),.06))*.5;a=min(a,1.)*(1.-t*t);if(a<.01)discard;gl_FragColor=vec4(vC*a,a*.55);}`;

// uzaktaki yağmur perdesi: kameranın çevresinde iç içe silindirler; çizgiler gürültü dokusunun gözlerinden
const PV = `uniform vec3 uVr;uniform float uGn;varying vec3 vP,vI;varying float vR;${ISIH}void main(){vP=position;vR=length(position.xz);vec3 w=cameraPosition+position;vI=uHor*1.2+.012+isih(w)*.8;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const PF = `varying vec3 vP,vI;varying float vR;uniform sampler2D uNoise;uniform vec3 uVr;uniform float uYag,uT,uGn,uKo;
void main(){vec2 n=vP.xz-uVr.xz/max(uVr.y,.05)*vP.y;float nl=length(n)/vR,an=atan(n.y,n.x)/6.2831853,u=an*uKo,y=vP.y/(vR*.052+.55)+fract(sin(floor(u*256.)*12.9898)*4375.85)*61.;
float a,b=textureLod(uNoise,vec2(u*.73+.37,y/330.+uT*.092),0.).a;a=textureLod(uNoise,vec2(u,y/256.+uT*.115),0.).a;float e=mix(.94,.8,uYag),s=smoothstep(e,1.,a)+.7*smoothstep(e,1.,b);
float g=textureLod(uNoise,vec2(an*3.+uT*.006,uT*.013),0.).r;s*=smoothstep(.12,.5,nl)*smoothstep(1.75,1.15,nl)*smoothstep(-.42,-.2,vP.y/vR)*smoothstep(1.05,.45,vP.y/vR)*uYag*(.55+.9*g)*uGn;s=min(s,1.)*.3;if(s<.004)discard;gl_FragColor=vec4(vI*s,s*.7);}`;

// saçak ve gövde damlası: tepeden kopar, yere çarpınca küçük taç
const DV = `attribute vec4 aD;attribute vec4 aE;uniform float uT,uMk,uPx;varying vec2 v;varying vec4 vC;varying float vS;${ISIH}
void main(){vS=-1.;v=position.xy;vC=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);if(aE.z<uT-14.||aE.w>uMk)return;float T=.55+aE.y*1.6,f=fract(uT/T+aD.w),t=f*T,H=aD.y-aE.x,tf=sqrt(max(H,.05)/4.9);vec3 c=vec3(aD.x,aD.y-4.9*t*t,aD.z);if(t>tf+.2)return;vec3 rg=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
if(t>tf){vS=(t-tf)/.2;c=vec3(aD.x,aE.x+.01,aD.z)+(rg*position.x+vec3(0.,position.y,0.))*.085;}else{float d=distance(c,cameraPosition),g=max(.0055,d*uPx*.7);c+=rg*position.x*g+vec3(0.,position.y*(.02+9.8*t*.016),0.);vC.a=min(.0055/g*1.4,1.);}
vC.rgb=uHor*1.5+.016+isih(c)*1.2;if(vS>=0.)vC.a=1.;vec4 p=viewMatrix*vec4(c,1.);p.z+=.03;gl_Position=projectionMatrix*p;}`;
const DF = `varying vec2 v;varying vec4 vC;varying float vS;void main(){float a;if(vS<0.)a=max(1.-v.x*v.x,0.)*smoothstep(-.3,.1,v.y)*smoothstep(1.,.3,v.y);else{float t=vS,e=abs(length(v*vec2(1.,3.))-t*.9);a=smoothstep(.2,.02,e)*(1.-t)+smoothstep(.13,.03,length(v-vec2(.4*t,2.2*t*(1.-t))))+smoothstep(.12,.03,length(v-vec2(-.5*t,1.7*t*(1.-t))));}a*=vC.a;if(a<.01)discard;a=min(a,1.);gl_FragColor=vec4(vC.rgb*a,a*.55);}`;

// ışık huzmesi: tür 0 sokak lambası konisi, 1 far, 2 lambanın çevresindeki hale
const HV_ = `attribute vec4 aA,aB,aC;uniform float uT;varying vec3 v;varying vec3 vC;varying vec3 vW;void main(){v=vec3(position.xy,aA.w);vec3 c,s;float w,k=1.;
if(aA.w>1.5){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);c=aA.xyz+(r*position.x+u*(position.y*2.-1.))*aC.w;c+=normalize(cameraPosition-c)*.35;k=smoothstep(1.5,5.,distance(cameraPosition,aA.xyz));}
else{c=aA.xyz+aB.xyz*(aB.w*position.y);vec3 g=c-cameraPosition;s=cross(aB.xyz,g);float l=length(s),d=length(g);s/=max(l,1e-3);vec3 g1=aA.xyz+aB.xyz*(aB.w*.4)-cameraPosition;float ac=length(cross(aB.xyz,normalize(g1)));k=smoothstep(aA.w<.5?.04:.1,aA.w<.5?.3:.5,ac)*smoothstep(.6,aA.w<.5?5.:2.5,d);w=mix(aA.w<.5?.16:.17,aC.w,position.y);c+=s*(position.x*w);}
vC=aC.rgb*k;vW=c;gl_Position=k<.002?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(c,1.);}`;
const HF_ = `varying vec3 v,vC,vW;uniform sampler2D uNoise;uniform float uT,uYag;uniform vec4 uSk;void main(){float a;vec2 w=vec2(min(v.x*v.x,1.),clamp(v.y,0.,1.));/* ince dörtgende ara değer taşar */if(v.z>1.5){float r=min(length(vec2(v.x,v.y*2.-1.)),1.);a=pow(max(1.-r,0.),2.6)*.9+pow(max(1.-r,0.),9.)*1.4;}
else{a=(exp(-w.x*4.)+.25*exp(-w.x*22.))*(1.-w.x);if(v.z<.5)a*=pow(1.-w.y,1.15)*(.35+1.5*exp(-w.y*4.))*smoothstep(0.,.03,w.y);else a*=exp(-w.y*3.)*smoothstep(0.,.14,w.y)*(1.-w.y)*1.5;
vec4 n=texture2D(uNoise,vW.xz*.045-uSk.xy*2.2+vW.y*vec2(.021,.013)),m=texture2D(uNoise,vec2(vW.x*.9+vW.z*.7,vW.y*.11+uT*1.6));a*=mix(.55+.9*n.r,.5+1.2*smoothstep(.4,.85,m.b),uYag*(v.z<.5?.6:.15));}
if(!(a>.002))discard;gl_FragColor=vec4(vC*min(a,3.),0.);}`;

const premul = o => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });
const dort = (y0 = 0, n = 1) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, y0, 0, 1, y0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
let C = null;
export const YAG = {
  U: null, T: 0, di: 0, hn: 0, isik: u => ({ uFp: u.uFp, uFd: u.uFd, uFi: u.uFi, uHor: U.uHor, uYag: U.uYag, uGhar: GU.uGhar, uGhar2: GU.uGhar2, uGiK: GU.uGiK, uGiS: GU.uGiS, uSm: GOKU.uSm, uNight: U.uNight }),
  kur(I, c) {
    C = c; const mob = this.mob = !!c.mobil, u = this.U = { ...this.isik(I.lu), uNoise: U.uNoise, uSk: GOKU.uSk, uT: { value: 0 }, uPx: { value: .002 } }, S = C.scene, ek = (g, v, f, o, r) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial(premul({ uniforms: { ...u, ...o }, vertexShader: v, fragmentShader: f }))); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = r; m.visible = false; S.add(m); return m; };
    { // perde
      const P = [], ix = [], R = mob ? [19, 46] : [13, 27, 58], s = 28, y = [-.42, -.15, .15, .5, 1.05]; for (const r of R) for (let j = 0; j < 5; j++) for (let i = 0; i <= s; i++) { const a = i / s * 6.2831853, o = P.length / 3; P.push(cos(a) * r, y[j] * r, sin(a) * r); if (i < s && j < 4) ix.push(o, o + 1, o + s + 1, o + s + 1, o + 1, o + s + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); this.per = ek(g, PV, PF, { uVr: I.yu.uVr, uGn: { value: 1 }, uKo: { value: 5 } }, 6.5); }
    { const n = this.dn = mob ? 40 : 150, g = dort(-.3); this.aD = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.aE = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aD', this.aD); g.setAttribute('aE', this.aE); g.instanceCount = n; this.dam = ek(g, DV, DF, { uMk: this.uMk = { value: 0 } }, 5); }
    { const n = this.hN = mob ? 22 : 74, g = dort(); this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 12), 12).setUsage(THREE.DynamicDrawUsage); ['aA', 'aB', 'aC'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4))); g.instanceCount = 0; this.huz = ek(g, HV_, HF_, {}, 8.5); }
  },
  // bir damlalık seç: yakındaki yapının kameraya bakan kenarı ya da duran arabamızın tavan kenarı
  damlat(c, fx, fz) {
    const W = C.W, i = this.di = (this.di + 1) % this.dn, D = this.aD, E = this.aE, P = C.P; if (R01() < .16 && P.speed < 3) { const s = P.s, f = P.fw, l = P.lf, q = R01() < .5 ? 1 : -1, b = (R01() - .5) * s.L * .5, y = P.pos.y - s.comY; D.setXYZW(i, P.pos.x + f.x * b + l.x * q * s.W * .47, y + s.H * (.55 + R01() * .1), P.pos.z + f.z * b + l.z * q * s.W * .47, R01()); E.setXYZW(i, y + .01, R01() * .5, this.T, R01() * .8); return 1; }
    if (!W.cells) return 0; const a = Math.atan2(fx, fz) + (R01() - .5) * 1.9, r = 3 + 21 * R01(), L = W.cells[W.ci(c.x + sin(a) * r, c.z + cos(a) * r)]; if (!L?.length) return 0; const b = L[floor(R01() * L.length)]; if (b.t || b.off || b.hx * b.hz < 5 || b.y1 - b.y0 < 2.2) return 0;
    const dx = c.x - b.x, dz = c.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, kx = Math.abs(lx) - b.hx > Math.abs(lz) - b.hz; let u, v, ta = .22; const yr0 = W.ground(b.x + (dx > 0 ? 1 : -1) * .01, b.z, c.y).y; if (kx) { u = Math.sign(lx) * b.hx; v = clamp(lz + (R01() - .5) * 26, -b.hz, b.hz); } else { v = Math.sign(lz) * b.hz; u = clamp(lx + (R01() - .5) * 26, -b.hx, b.hx); }
    let y = b.y1; const nx = kx ? Math.sign(lx) : 0, nz = kx ? 0 : Math.sign(lz); if (b.y1 - yr0 > 5.5) { y = yr0 + (R01() < .7 ? 2.9 : 6.1); ta = y - yr0 < 4 ? .95 : .5; } u += nx * ta; v += nz * ta; const x = b.x + u * b.c + v * b.s, z = b.z - u * b.s + v * b.c, g = W.ground(x, z, c.y + 2).y; if (y - g < 1.2 || y - g > 14) return 0; D.setXYZW(i, x, y, z, R01()); E.setXYZW(i, g, R01(), this.T, R01()); return 1;
  },
  kare(I, dt, cam) {
    if (!this.U) return; const S = I.ST, c = cam.position, m = cam.matrixWorld.elements, fx = -m[8], fz = -m[10], g = U.uNight.value, ya = U.uYag.value, ic = !!(GI.icte || GI.ev || I.icte), K = globalThis.KIS, u = this.U; this.T = (this.T + dt) % 3600; u.uT.value = this.T; u.uPx.value = 2 / (cam.projectionMatrix.elements[5] * (I._s?.y || C.R.domElement.height || 720));
    this.per.visible = !ic && ya > .05 && I.yagM.visible; this.per.material.uniforms.uGn.value = lerp(1, .8, g) * (this.mob ? 1.35 : 1);
    // saçak: yağmur dindikten sonra da bir süre damlar
    const dm = clamp(max(ya * 1.1, (S.w - .35) * .7) * (1 - S.tun), 0, 1); this.uMk.value = dm; this.dam.visible = !ic && dm > .03; if (this.dam.visible) { let k = 0; for (let i = 0; i < (this.mob ? 1 : 3); i++) k += this.damlat(c, fx, fz); if (k) this.aD.needsUpdate = this.aE.needsUpdate = true; }
    this.huzme(I, dt, c, fx, fz, g, ya, ic, K?.ST.sis || 0, K?.ST.kar || 0);
  },
  huzme(I, dt, c, fx, fz, g, ya, ic, sis, kar) {
    const A = this.b.array, N = this.hN, yo = ic ? 0 : clamp(sis * 1.15 + ya * .62 + kar * .4 + GOKU.uSs.value.w * .22 + .05 * g, 0, 1.2) * (1 - I.ST.tun); if (yo < .03) { this.huz.visible = false; return; } let n = 0;
    const koy = (x, y, z, t, dx, dy, dz, l, r, G, b, w) => { if (n >= N) return; const o = n++ * 12; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = t; A[o + 4] = dx; A[o + 5] = dy; A[o + 6] = dz; A[o + 7] = l; A[o + 8] = r; A[o + 9] = G; A[o + 10] = b; A[o + 11] = w; };
    if (g > .05) { if (I.ST.w <= .02 && ((this.lt = (this.lt || 0) - dt) < 0)) { this.lt = 1.3; I.tara(c); } let q = 0; const M = this.mob ? 6 : 26; for (const l of I.L) { if (l.t || q >= M) continue; const dx = l.x - c.x, dz = l.z - c.z, d = hypot(dx, dz); if (dx * fx + dz * fz < -4 || d > 130) continue; q++; const k = g * yo * smooth(130, 70, d) * smooth(4, 20, d) * .34, H = l.y - l.gy; koy(l.x, l.y - .05, l.z, 0, 0, -1, 0, H, k, k * .74, k * .45, H * .52); const e = g * smooth(130, 70, d) * (.06 + .2 * yo); koy(l.x, l.y, l.z, 2, 0, 1, 0, 1, e, e * .74, e * .46, .8 + 1.5 * yo); } }
    const far = max(smooth(.1, .5, g), ya * .35, sis * .5) * lerp(.3, 1, g), ar = (v, ben) => { const p = v.pos, dx = p.x - c.x, dz = p.z - c.z, d = hypot(dx, dz); if (d > (this.mob ? 60 : 110)) return; const f = v.fw, s = v.s, l = hypot(f.x, f.z) || 1, a = f.x / l, b = f.z / l, y = p.y - s.comY + .66, k = far * yo * (ben ? .27 : .22) * smooth(110, 60, d); if (k < .004) return; const L = 11 + 5 * (1 - yo); for (const e of ben || !this.mob ? [-1, 1] : [0]) koy(p.x + a * s.L * .5 + b * s.W * .34 * e, y, p.z + b * s.L * .5 - a * s.W * .34 * e, 1, a, f.y / l - .035, b, L, k, k * .98, k * .93, 3.6); };
    if (far > .02) { if (C.view?.()?.g?.visible !== false && (!C.yaya?.()?.on || C.P.lt & 16)) ar(C.P, 1); let q = 0; for (const v of C.traffic.L) { if (q > (this.mob ? 3 : 14)) break; q++; ar(v); } }
    this.huz.visible = n > 0; this.huz.geometry.instanceCount = n; if (n) { this.b.clearUpdateRanges(); this.b.addUpdateRange(0, n * 12); this.b.needsUpdate = true; }
  },
  // dallı şimşek: gövde + dört dal; tek şerit ağı, kopan dallar sıfır genişlikle
  dal(g, c, a, d) {
    const P = g.attributes.position, R = clamp(d, 700, 2600), rx = cos(a), rz = -sin(a), x = c.x + sin(a) * R, z = c.z + cos(a) * R, bo = max(R * .5, 620), nK = 26; let i = 0, o = (R01() - .5) * 120, y = c.y + bo; const yz = (oo, yy, w) => { P.setXYZ(i * 2, x + rx * (oo - w), yy, z + rz * (oo - w)); P.setXYZ(i * 2 + 1, x + rx * (oo + w), yy, z + rz * (oo + w)); i++; }, W0 = R * .0024, K = [];
    for (let k = 0; k < nK; k++) { yz(o, y, lerp(W0 * 1.25, W0 * .7, k / nK)); if (k === 4 || k === 8 || k === 12 || k === 16) K.push([o, y]); o += (R01() - .5) * R * .03; y -= bo / (nK - 1) * (.75 + R01() * .5); }
    for (const [bo_, by] of K) { let q = bo_, w = by; const yn = R01() < .5 ? -1 : 1; yz(q, w, 0); for (let k = 0; k < 6; k++) { yz(q, w, W0 * lerp(.55, .1, k / 5)); q += yn * R * (.008 + R01() * .02); w -= bo * (.02 + R01() * .035); } yz(q, w, 0); } while (i * 2 < P.count) yz(o, y, 0); P.needsUpdate = true;
  },
  DALN: 26 + 4 * 8,
};
