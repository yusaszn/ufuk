// Gece ışığı: sokak lambası, vitrin, tabela, durak ve araba ışıkları kamerayla kayan küçük bir ışık haritasında (GPU'da) toplanır;
// bütün ışık alan malzemeler bu haritayı iki doku okumasıyla kullanır (yer, kaldırım, duvar, insan, araba). Harita iki dokudur:
//   uGhar: rgb = yerdeki aydınlık, a = aydınlık x yer yüksekliği   |   uGhar2: aydınlık x (lambaya x, lambaya z, lamba boyu, uzaklık)
// Başka modül için: GI.karo(anahtar, [..12'şer sayı]) kalıcı ışık, GI.karo(anahtar) siler; GI.DYN.push(ekle => ekle(x, y, z, boy, r, g, b, tip, dx, dz, yarıçap, yarıUzunluk)) her karede değişen ışık.
// tip: 0 sokak lambası, 1 düz ışıklı yüzey (vitrin, tabela; dx dz = baktığı yön), 2 far, 3 stop lambası, 4 her yöne (top, fener).
import * as THREE from '../lib/three.module.min.js'; import { KU, karEk } from './kar-yuzey.js';
const V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c), kis = (v, a, b) => v < a ? a : v > b ? b : v;
const BOS = new THREE.DataTexture(new Uint8Array(4), 1, 1); BOS.needsUpdate = true;
// uGiK: xy merkez, z 1/boy, w güç | uGiS: x yükseklik tabanı, y parlama (bilgisayar), z gök + şehir ışığı | uGiA: araba yeri, w çatı boyu | uGiB: yarı en, yarı boy, ön ışık, arka ışık | uGiC: sin, cos, gölge payı, ışık açık pencere payı | uGiO: ev içi (oyuncunun yeri, oda lambası)
export const GU = { uGhar: { value: BOS }, uGhar2: { value: BOS }, uGiK: { value: V4() }, uGiS: { value: V3() }, uGiA: { value: V4(0, -999) }, uGiB: { value: V4(1, 2, 0, 0) }, uGiC: { value: V4(0, 1, 0, 1) }, uGiO: { value: V4() } };

export const GIF = `
uniform highp sampler2D uGhar,uGhar2;uniform vec4 uGiK,uGiA,uGiB,uGiC,uGiO;uniform vec3 uGiS;vec3 gi_L,gi_S;
// w: dünya noktası, n: dünya normali. Dönen: yüzeye düşen gece ışığı. gi_L: en güçlü lambanın yönü, gi_S: o yönden gelen dik ışık (parlama için)
vec3 giIsik(vec3 w,vec3 n){vec3 o=vec3(0.);gi_L=vec3(0.,1.,0.);gi_S=vec3(0.);if(uGiO.w>.001){vec3 q=w-uGiO.xyz;return vec3(1.,.80,.60)*(uGiO.w*(.5+.5*n.y+.18*n.x)*smoothstep(11.,8.,length(q.xz))*smoothstep(3.4,2.6,abs(q.y)));}if(uGiS.z<.0005&&uGiB.z+uGiB.w<.002)return o;
float gz=1.;vec3 cp=w-uGiA.xyz;vec2 cl=vec2(cp.x*uGiC.y-cp.z*uGiC.x,cp.x*uGiC.x+cp.z*uGiC.y);
if(uGiK.w>.004){vec2 q=(w.xz-uGiK.xy)*uGiK.z;float f=smoothstep(.5,.41,max(abs(q.x),abs(q.y)));if(f>0.){vec4 a=texture2D(uGhar,q+.5);float l=dot(a.rgb,vec3(.3,.5,.2));if(l>.0008){vec4 b=texture2D(uGhar2,q+.5)/l;
float yr=w.y-uGiS.x-a.a/l,H=max(b.z,.4);vec3 L=vec3(b.x,H-yr,b.y);float bb=dot(b.xy,b.xy),d0=bb+H*H,dd=dot(L,L),d=max(dd,3.),c0=H/sqrt(d0);vec3 ln=L*inversesqrt(dd+1e-3);
float D=.38+.56*mix(1.,min(sqrt(bb)/max(b.w,.3),1.),smoothstep(.6,2.5,b.w)),us=smoothstep(3.,4.,H),cut=mix(smoothstep(-.95,-.3,ln.y),smoothstep(-.04,.3,ln.y),us),yk=smoothstep(-6.,-2.5,yr),nl=dot(n,ln),k=min(d0/d,3.2)*cut*min(max(nl,0.)/c0,2.6);
if(uGiC.z>.01&&cp.y<.4&&cp.y>-.6&&us>.5){float t=(.6-cp.y)/max(L.y,1.);vec2 lh=vec2(L.x*uGiC.y-L.z*uGiC.x,L.x*uGiC.x+L.z*uGiC.y)*t,e=abs(cl+lh)-uGiB.xy;float s=.1+.3*length(lh);gz=mix(1.,smoothstep(-s,s,max(e.x,e.y)),uGiC.z);}
float iso=(.55+.45*n.y)*smoothstep(H+2.5,H-1.5,yr),se=.13*exp(-max(yr,0.)*.3)*(.55-.45*n.y);vec3 E=a.rgb*(f*yk*uGiK.w/(1.+.5*max(l*uGiK.w-.4,0.)));o=E*(mix(iso,k*gz,D)+se);gi_L=ln;gi_S=E*(D*min(d0/d,3.2)*cut/c0*gz);}}}
if(uGiB.z+uGiB.w>.002){float yk=smoothstep(1.7,.2,abs(cp.y)),zf=cl.y-uGiB.y,zr=-cl.y-uGiB.y;if(yk>0.&&max(zf,zr)<16.){float x2=cl.x*cl.x,u=.35+.65*max(n.y,0.),z=max(zf,0.),r=max(zr,0.);
o+=vec3(1.,.97,.9)*(uGiB.z*yk*u*smoothstep(-1.1,1.6,zf)*exp(-z*.2-x2/(2.6+z*z*.34)));vec2 x3=abs(cl.x)-vec2(uGiB.x*.62,0.);o+=vec3(1.,.035,.018)*(uGiB.w*yk*(.3+.7*max(n.y,0.))*smoothstep(-.25,.55,zr)*(1.3*exp(-r*1.05-x3.x*x3.x/(.28+r*r*.3))));}}
return o+vec3(.62,.74,1.)*(uGiS.z*(.5+.5*n.y))*mix(gz,1.,.6);}
// ıslak zemin için: bakışın yansıma yönünde (r, dünya) lamba düzlemine çıkıp orada parlayan lambayı okur
vec3 giYansi(vec3 w,vec3 r){if(uGiK.w<.004||r.y<.02)return vec3(0.);vec2 q0=(w.xz-uGiK.xy)*uGiK.z+.5;vec4 a=texture2D(uGhar,q0);float l=dot(a.rgb,vec3(.3,.5,.2));float H=l>.0008?max(texture2D(uGhar2,q0).z/l,1.):7.;vec2 q=(w.xz+r.xz*min(H/r.y,60.)-uGiK.xy)*uGiK.z;float f=smoothstep(.5,.41,max(abs(q.x),abs(q.y)));if(f<=0.)return vec3(0.);vec3 c=texture2D(uGhar,q+.5).rgb;float m=min(max(c.r,max(c.g,c.b)),1.6);return c*(m*m*m*f*uGiK.w);}
`;
const GSON = `#include <lights_fragment_end>
{vec3 gw=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,gn=normalize((vec4(normal,0.)*viewMatrix).xyz);reflectedLight.directDiffuse+=giIsik(gw,gn)*material.diffuseColor;
#ifdef STANDARD
if(uGiS.y>.5&&gi_S.r>.002){vec3 lv=(viewMatrix*vec4(gi_L,0.)).xyz,vv=normalize(vViewPosition);float nl=max(dot(normal,lv),0.);if(nl>0.)reflectedLight.directSpecular+=min(gi_S*nl*3.1416*BRDF_GGX(lv,vv,normal,material),vec3(2.5))*smoothstep(.1,.32,material.roughness);
#ifdef USE_CLEARCOAT
{vec3 vw=normalize(gw-cameraPosition),cw=normalize((vec4(clearcoatNormal,0.)*viewMatrix).xyz);float fr=.05+.95*pow(1.-max(-dot(vw,cw),0.),5.);vec3 gy=giYansi(gw,reflect(vw,cw));clearcoatSpecularDirect+=min(gy*(fr*1.5*min(gy.g*1.4,1.)),vec3(.4));}
float nc=max(dot(clearcoatNormal,lv),0.);if(nc>0.)clearcoatSpecularDirect+=min(gi_S*nc*3.1416*BRDF_GGX_Clearcoat(lv,vv,clearcoatNormal,material),vec3(1.2));
#endif
}
#endif
}`;
// gölgelendirici kancası: gfx.js/patch çağırır; ışık almayan malzemeye dokunmaz
const DISI = /^(mkDis|iyDis|glDis|mdDis|slhDis|glAvlu|sokak|izsimge)$/; // dükkân önü, meydan ve sokak parçaları: yağmurda yatay yüzleri koyulaşır, parlar
export function islat(sh, key, say) { if (!DISI.test(key)) return; let f = sh.fragmentShader; if (!f.includes('#include <lights_physical_fragment>')) return; if (!/uniform[^;]*\buWet\b/.test(f)) f = 'uniform float uWet;\n' + f; f = 'float iuI=0.;\n' + f.replace('#include <lights_physical_fragment>', (f.includes('float iKar') ? 'iuI=(1.-iKar)*uWet*' : 'iuI=uWet*') + 'smoothstep(.8,.97,(vec4(normal,0.)*viewMatrix).y);diffuseColor.rgb*=1.-.56*iuI;roughnessFactor=mix(roughnessFactor,.3,iuI*.85);\n#include <lights_physical_fragment>'); if (!say) f = f.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.-.3*iuI;'); sh.fragmentShader = f; }
export function giEk(sh, key) { if (GI.eksiz) return; const f = sh.fragmentShader; if (!f.includes('#include <lights_fragment_end>') || !f.includes('#include <lights_pars_begin>') || f.includes('giIsik(')) return; for (const n in GU) sh.uniforms[n] = GU[n]; sh.uniforms.uKar = KU.uKar; sh.fragmentShader = karEk(f, key, sh.skinning).replace('#include <lights_pars_begin>', '#include <lights_pars_begin>' + GIF).replace('#include <lights_fragment_end>', GSON); }

// ---------- ışık haritası çizimi ----------
const VS = `attribute vec4 aP,aC,aD;uniform vec3 uM;varying vec2 vO;varying vec4 vC,vD;varying vec2 vH;void main(){vO=position.xy*aD.z;vC=aC;vD=aD;vH=vec2(aP.w,aP.y);gl_Position=vec4((aP.xz+vO-uM.xy)*uM.z*2.,0.,1.);}`;
const FS = `precision highp float;layout(location=0) out highp vec4 o0;layout(location=1) out highp vec4 o1;in vec2 vO;in vec4 vC,vD;in vec2 vH;
void main(){float r=length(vO),R=vD.z,H=vH.x,E;vec2 L=-vO;float wn=1.-smoothstep(.55,1.,r/R);if(wn<=0.)discard;int t=int(vC.a+.5);vec2 n=vD.xy;float v=dot(vO,n),u=dot(vO,vec2(-n.y,n.x));
if(t==0){float k=r/(H*1.12);E=1.12*pow(1.+k*k,-1.8)*mix(1.,.45,smoothstep(1.,8.,-v));}
else if(t==1){float s=vD.w,du=max(abs(u)-s,0.)*sign(u),q2=v*v+du*du,k2=q2/(3.6+1.1*H);E=smoothstep(-.25,.35,v)*pow(1.+k2,-1.2);L=-(n*v+vec2(-n.y,n.x)*du);}
else if(t==2){float w=.95+.2*max(v,0.);E=smoothstep(.0,3.5,v)*exp(-u*u/(w*w)-v*.075);}
else if(t==3){E=smoothstep(-.1,.7,v)*1.2*exp(-v*.95-u*u/(.8+v*v*.36));}
else{float k=r/(H*1.1+.6);E=pow(1.+k*k,-1.4);}
vec3 c=vC.rgb*(E*wn);float l=dot(c,vec3(.3,.5,.2));o0=vec4(c,l*vH.y);o1=vec4(L*l,l*H,l*length(L));}`;
const N12 = 12;
export const GI = {
  U: GU, KR: new Map(), DYN: [], sur: 0, n: 0, dn: 0, guc: .5, acik: 1, ic: 0, saat: 12, goz: 1, parlak: 0, BR: null, P: null, L: null, hl: 0, _x: 1e9, _z: 1e9, _s: -1,
  // kalıcı ışıklar: anahtar başına düz dizi (x, y, z, boy, r, g, b, tip, dx, dz, yarıçap, yarı uzunluk)
  karo(k, a) { if (a?.length) this.KR.set(k, a); else if (!this.KR.delete(k)) return; this.sur++; },
  // çok sayıda küçük süs ışığını (neon, ampul dizisi) 5 metrelik gözlerde tek ışıkta toplar; p [x, y, z], h renk 0xrrggbb, yer zemin yüksekliği
  topak(p, h, yer) { const k = 'tp' + Math.floor(p[0] / 5) + '_' + Math.floor(p[2] / 5); let a = this.KR.get(k); const c = [16, 8, 0].map(s => ((h >> s & 255) / 255) ** 2.2); if (!a) this.karo(k, a = [p[0], yer, p[2], kis(p[1] - yer, .8, 6), 0, 0, 0, 4, 0, 0, 10, 0]); for (let i = 0; i < 3; i++) a[4 + i] = Math.min(.2, a[4 + i] + c[i] * .05); this.sur++; },
  kur(Q) { // kalite değişince yeniden
    const N = Q.mobile ? 192 : 384, boy = Q.mobile ? 192 : 256; GU.uGiS.value.y = Q.mobile || Q.shadow < 2048 ? 0 : 1; this.mob = !!Q.mobile; if (this.N === N) return; this.N = N; this.boy = boy; this.rt?.dispose(); this.rt = null; this._s = -1;
  },
  hazirla(R) {
    if (this.yok) return false; if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) { this.yok = 1; return false; }
    const o = { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }; this.rt = new THREE.WebGLRenderTarget(this.N, this.N, o); GU.uGhar.value = this.rt.textures[0]; GU.uGhar2.value = this.rt.textures[1];
    if (this.sc) return true; const cap = this.cap = this.mob ? 420 : 760, dc = this.dc = 72, ag = n => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * N12), N12); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('aD', new THREE.InterleavedBufferAttribute(b, 4, 8)); g.instanceCount = 0; const m = new THREE.Mesh(g, this.mt); m.frustumCulled = false; m.userData.b = b; return m; };
    this.mt = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uM: { value: V3() } }, vertexShader: VS.replace(/attribute/g, 'in').replace(/varying/g, 'out'), fragmentShader: FS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.sc = new THREE.Scene(); this.A = ag(cap); this.B = ag(dc); this.sc.add(this.A, this.B); this.cam = new THREE.Camera(); return true;
  },
  // her karede çizimden hemen önce (gfx.js/Post): R çizici, cam kamera, gece 0..1
  ciz(R, cam, gece, ic) {
    this.gece = gece; ic = ic || this.icte; this.ic = ic ? 1 : 0; const K = GU.uGiK.value, S = GU.uGiS.value, g = kis(gece * 1.5, 0, 1); K.w = ic || this.kapali ? 0 : (g < .05 && this.flas ? .3 : g) * this.guc; if (g < .05 && this.flas) this._s = -1; S.z = ic ? 0 : Math.max(gece * .02, this.flas ? .0006 : 0); if (ic) { GU.uGiB.value.z = GU.uGiB.value.w = 0; } if (K.w < .004) return; if (!this.rt && !this.hazirla(R)) { K.w = 0; return; }
    const e = cam.matrixWorld.elements, h = Math.hypot(e[8], e[10]) || 1, il = this.boy * .33, cx = Math.round((e[12] - e[8] / h * il) / 8) * 8, cz = Math.round((e[14] - e[10] / h * il) / 8) * 8, yer = cx !== this._x || cz !== this._z, yeni = yer || this._s !== this.sur; this.kare = (this.kare || 0) + 1;
    if (yeni) { this._x = cx; this._z = cz; this._s = this.sur; S.x = Math.round(e[13]); this.topla(cx, cz, S.x); K.set(cx, cz, 1 / this.boy, K.w); }
    const dn = this.dn; if (yeni || !this.mob || this.kare % 3 === 0) this.devingen(cx, cz, S.x); if (!yeni && !this.dn && !dn || !yeni && this.mob && this.kare % 3) return;
    this.mt.uniforms.uM.value.set(cx, cz, 1 / this.boy); const t = R.getRenderTarget(), ac = R.autoClear; R.setRenderTarget(this.rt); R.getClearColor(CC); const ca = R.getClearAlpha(); R.setClearColor(0, 0); R.autoClear = false; R.clear(true, false, false); this.A.visible = this.n > 0 && g >= .05; R.render(this.sc, this.cam); R.setClearColor(CC, ca); R.autoClear = ac; R.setRenderTarget(t);
  },
  topla(cx, cz, y0) { const b = this.A.userData.b, D = b.array, h = this.boy / 2, cap = this.cap; let n = 0; for (const a of this.KR.values()) for (let i = 0; i < a.length && n < cap; i += N12) { const r = a[i + 10]; if (Math.abs(a[i] - cx) > h + r || Math.abs(a[i + 2] - cz) > h + r) continue; const o = n++ * N12; for (let j = 0; j < N12; j++) D[o + j] = a[i + j]; D[o + 1] -= y0; } this.n = n; this.A.geometry.instanceCount = n; this.A.visible = n > 0; b.clearUpdateRanges(); b.addUpdateRange(0, n * N12); b.needsUpdate = true; },
  devingen(cx, cz, y0) {
    const b = this.B.userData.b, D = b.array, h = this.boy / 2; let n = 0; const ekle = (x, y, z, H, r, g, bb, t, dx, dz, R, s = 0) => { if (n >= this.dc || Math.abs(x - cx) > h + R || Math.abs(z - cz) > h + R) return; const o = n++ * N12; D[o] = x; D[o + 1] = y - y0; D[o + 2] = z; D[o + 3] = H; D[o + 4] = r; D[o + 5] = g; D[o + 6] = bb; D[o + 7] = t; D[o + 8] = dx; D[o + 9] = dz; D[o + 10] = R; D[o + 11] = s; };
    if (this.L) for (const c of this.L) { const f = c.fw, L = c.s.L / 2, y = c.pos.y - c.s.comY; ekle(c.pos.x + f.x * L, y, c.pos.z + f.z * L, .7, .25, .245, .225, 2, f.x, f.z, 24); const k = c.br > 0 ? .5 : .2; ekle(c.pos.x - f.x * L, y, c.pos.z - f.z * L, .8, k, k * .035, k * .02, 3, -f.x, -f.z, 6); }
    for (const f of this.DYN) f(ekle); this.dn = n; this.B.geometry.instanceCount = n; this.B.visible = n > 0; if (n) { b.clearUpdateRanges(); b.addUpdateRange(0, n * N12); b.needsUpdate = true; }
  },
  // oyuncunun arabası: gölgesi lambadan uzağa düşer, farın yakın dağılımı ve stop ışığı (main.js her karede)
  arac(P, far, fren, yuru) { const s = P.s, y = P.pos.y - s.comY; GU.uGiA.value.set(P.pos.x, y, P.pos.z, s.H || 1.4); GU.uGiB.value.set((s.W || 1.8) * .46, s.L * .47, yuru ? 0 : far * .5, far > .02 ? (fren ? .27 : .07) * Math.min(1, far * 1.5) : fren ? .16 : 0); GU.uGiC.value.set(Math.sin(P.yaw), Math.cos(P.yaw), .86, GU.uGiC.value.w); },
  // main.js her karede: araba, far gücü, trafik listesi, oyuncunun yeri, saat
  onKare(dt, P, hl, L, p, saat, scene, H, ben) {
    this.L = L; this.arac(P, hl, P.brkLight); { const I = this.ev, o = GU.uGiO.value; if (I && ben) o.set(ben.x, ben.y + 1, ben.z, (this.gece || 0) * ((I.isik < 0 ? I.S?.r?.lambaAcik : I.isik) ? .34 : .05)); else o.w = 0; } if (scene) this.golge(scene, dt, p, L, H, ben); const n = this.gece || 0, B = this.BR, pr = this.ic ? 1 : B?.ac ? B.ac * kis((66 - (B.uz ?? 999)) / 24, 0, 1) : 0; this.parlak += (pr - this.parlak) * (dt ? Math.min(1, dt * 3) : 1); // kendi ışığı bol yer (kapalı mekan, Barlar Sokağı): göz kısılır, gece açılması kalkar
    const k = n > .02 ? Math.max(this.parlak, kis(this.yerIsik(p.x, p.z) * 1.6, 0, 1)) : 1, fz = kis((this.yerIsik(p.x, p.z) - .8) / 1.2, 0, 1) * (1 - this.parlak), h = 1 + n * (.3 * (1 - k) - .2 * fz); this.goz += (h - this.goz) * Math.min(1, dt * (h > this.goz ? .55 : 1.6));
    const s = (saat + 12) % 24; GU.uGiC.value.w = s < 11 ? 1 : s < 14.5 ? 1 - (s - 11) / 3.5 * .72 : s < 17 ? .28 : s < 18.5 ? .28 + (s - 17) / 1.5 * .5 : .8; // gece ilerledikçe evlerin ışığı söner
  },
  // göz uyumu: oyuncunun olduğu yerdeki lamba ışığı (0 karanlık .. 1 aydınlık)
  yerIsik(x, z) { let e = 0; const D = this.A?.userData.b.array; if (D) for (let i = 0; i < this.n; i++) { const o = i * N12, dx = D[o] - x, dz = D[o + 2] - z, H = D[o + 3], R = D[o + 10], d2 = dx * dx + dz * dz; if (d2 < R * R) e += (D[o + 4] + D[o + 5] + D[o + 6]) / 3 / (1 + d2 / (H * H * 1.6 + 2)); } return Math.min(e, 1.5); },
};
const CC = new THREE.Color();
// ---------- temas gölgesi: insanların, trafikteki ve park etmiş arabaların altındaki yumuşak koyuluk; hepsi tek çizim ----------
const PARK = new Map(), PK = 32, pkey = (x, z) => Math.floor(x / PK) * 65536 + Math.floor(z / PK);
Object.assign(GI, {
  // park etmiş araba: m, sütun düzeninde 16 sayılık yer matrisi (sehir-sokak.js/koy)
  park(m) { const k = pkey(m[12], m[14]); let L = PARK.get(k); if (!L) PARK.set(k, L = []); if (!L.some(o => Math.abs(o[12] - m[12]) + Math.abs(o[14] - m[14]) < .2)) L.push(m); },
  golgeKur(scene) {
    const n = this.gN = this.mob ? 44 : 110, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const b = this.gB = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 12), 12); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a0', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('a1', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('a2', new THREE.InterleavedBufferAttribute(b, 4, 8));
    const m = this.gM = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: 'attribute vec4 a0,a1,a2;varying vec3 v;varying float k;void main(){vec3 p=a0.xyz+a1.xyz*position.x+a2.xyz*position.z;v=vec3(position.xz,a1.w);k=a0.w*(1.-smoothstep(a2.w*.7,a2.w,distance(p,cameraPosition)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 v;varying float k;void main(){float a;if(v.z>.5){vec2 q=max(abs(v.xy)-vec2(.38,.62),0.)/vec2(.62,.38);a=1.-smoothstep(0.,1.,length(q));a*=a*(3.-2.*a);}else{a=max(1.-dot(v.xy,v.xy),0.);a*=a;}gl_FragColor=vec4(0.,0.,0.,a*k);}' })); m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; scene.add(m); this.gL = []; this.gT = 0; this.pn = 0;
  },
  // p: oyuncu, L: trafik, H: yayalar { x, y, z }, ben: yürüyen oyuncu ya da null
  golge(scene, dt, p, L, H, ben) {
    if (!this.gM) this.golgeKur(scene); const D = this.gB.array, cap = this.gN, R = this.mob ? 38 : 70; let n = 0; const koy = (x, y, z, ux, uy, uz, vx, vy, vz, a, t, r) => { if (n >= cap) return; const o = n++ * 12; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = a; D[o + 4] = ux; D[o + 5] = uy; D[o + 6] = uz; D[o + 7] = t; D[o + 8] = vx; D[o + 9] = vy; D[o + 10] = vz; D[o + 11] = r; };
    if (ben) koy(ben.x, ben.y + .025, ben.z, .46, 0, 0, 0, 0, .46, .5, 0, R); this.AYK?.(koy, R); /* ayak altı: kisi-isik.js */
    if (L) for (const c of L) { const d = Math.abs(c.pos.x - p.x) + Math.abs(c.pos.z - p.z); if (d > R * 1.3) continue; const f = c.fw, N = c._n || c.n || { x: 0, y: 1, z: 0 }, w = c.s.W * .66, l = c.s.L * .58, ny = Math.max(N.y, .4), fy = -(f.x * N.x + f.z * N.z) / ny, sy = -(f.z * N.x - f.x * N.z) / ny; koy(c.pos.x, c.pos.y - c.s.comY + .045, c.pos.z, f.z * w, sy * w, -f.x * w, f.x * l, fy * l, f.z * l, .74, 1, R); }
    if (H) for (const w of H) if (w && w.x !== undefined && Math.abs(w.x - p.x) + Math.abs(w.z - p.z) < R) koy(w.x, (w.y || 0) + .025, w.z, .44, 0, 0, 0, 0, .44, .46, 0, R * .75);
    if ((this.gT -= dt) < 0) { this.gT = .4; const G = this.gL; G.length = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const q = PARK.get(pkey(p.x + i * PK, p.z + j * PK)); if (q) for (const m of q) if (Math.abs(m[12] - p.x) + Math.abs(m[14] - p.z) < R * 1.2) G.push(m); } }
    for (const m of this.gL) koy(m[12], m[13] + .05, m[14], m[0] * 1.16, m[1] * 1.16, m[2] * 1.16, m[8] * 2.6, m[9] * 2.6, m[10] * 2.6, .74, 1, R);
    this.gM.geometry.instanceCount = n; this.gM.visible = n > 0; if (n) { this.gB.clearUpdateRanges(); this.gB.addUpdateRange(0, n * 12); this.gB.needsUpdate = true; }
  },
});
// sokak lambasının rengi: ana yolda beyaz LED, ara sokakta yarı yarıya sıcak sodyum; bir sokağın lambaları aynı renktir
export const LAMBA = [[1.06, 1., .93], [1.2, .9, .6], [1.36, .74, .3]];
export const lambaTip = (c, no) => { const h = Math.abs(Math.sin((no + 1) * 78.233) * 43758.5453) % 1; return c <= 2 ? (h < .8 ? 0 : 1) : c <= 4 ? (h < .34 ? 0 : h < .7 ? 1 : 2) : h < .2 ? 0 : h < .5 ? 1 : 2; };
