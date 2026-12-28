// Güneş ve gölge: saate göre güneş rengi, üç kademeli gölge haritası (tek atlas, donanım süzmeli), güneşli yüzeylerden sıçrayan ışık.
// Kademeler: 0 oyuncunun çevresi (1-2 cm ayrıntı), 1 sokak, 2 mahalle. Uzak kademeler her karede çizilmez; telefonda iki kademe vardır.
// Başka gölgelendirici için: #include <shadowmap_pars_fragment> sonrası golgeDunya(vec3 dünya) -> 1 güneşli, 0 gölge (ISK.bag(uniforms) ile uniform'ları alır). YALNIZ gözenek (fragment) gölgelendiricide: köşe gölgelendiricide ANGLE bağlamı düşürüyor.
import * as THREE from '../lib/three.module.min.js'; import { clamp, lerp, smooth } from './util.js';
const V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c), V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), M4 = () => new THREE.Matrix4();
const BOS = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); BOS.compareFunction = THREE.LessEqualCompare; BOS.minFilter = BOS.magFilter = THREE.LinearFilter;
// uGolC: 0. kademenin koordinatından k. kademeye | uGolN: dünya -> 0. kademe | uGolK: x yüzeyden kaydırma (m), y derinlik payı, zw atlas yeri | uGolA: xy karo payı, zw atlas boyu | uGolB: x geniş süzgeç, y kademe sayısı, z uzak gölgeleyen eşiği | uSek: yerden ve duvardan sıçrayan güneş
export const GOL = { uGolge: { value: BOS }, uGolC: { value: [M4(), M4(), M4()] }, uGolN: { value: M4() }, uGolK: { value: [V4(), V4(), V4()] }, uGolA: { value: V4(.5, .5, 4096, 4096) }, uGolB: { value: V4(1, 0, .004, 0) }, uSek: { value: V4() }, uSekY: { value: V3(0, 1, 0) } };
export const GOLF = `
#ifndef GOLGE_K
#define GOLGE_K
uniform highp sampler2DShadow uGolge;uniform mat4 uGolC[3];uniform mat4 uGolN;uniform vec4 uGolK[3];uniform vec4 uGolA,uGolB;
float gT(vec2 u,float z){return textureLod(uGolge,vec3(u,z),0.);}
float gKat(int k,vec3 c){vec4 K=uGolK[k];float z=c.z-K.y;vec2 uv=(clamp(c.xy,.004,.996)*uGolA.xy+K.zw)*uGolA.zw,b=floor(uv+.5),s=uv+.5-b,p=1./uGolA.zw;b=(b-.5)*p;
if(uGolB.x>.5){vec3 wu=vec3(4.-3.*s.x,7.,1.+3.*s.x),wv=vec3(4.-3.*s.y,7.,1.+3.*s.y),u=vec3((3.-2.*s.x)/wu.x-2.,(3.+s.x)/7.,s.x/wu.z+2.)*p.x+b.x,v=vec3((3.-2.*s.y)/wv.x-2.,(3.+s.y)/7.,s.y/wv.z+2.)*p.y+b.y;
return (wv.x*(wu.x*gT(vec2(u.x,v.x),z)+wu.y*gT(vec2(u.y,v.x),z)+wu.z*gT(vec2(u.z,v.x),z))+wv.y*(wu.x*gT(vec2(u.x,v.y),z)+wu.y*gT(vec2(u.y,v.y),z)+wu.z*gT(vec2(u.z,v.y),z))+wv.z*(wu.x*gT(vec2(u.x,v.z),z)+wu.y*gT(vec2(u.y,v.z),z)+wu.z*gT(vec2(u.z,v.z),z)))/144.;}
vec2 wu=vec2(3.-2.*s.x,1.+2.*s.x),wv=vec2(3.-2.*s.y,1.+2.*s.y),u=vec2((2.-s.x)/wu.x-1.,s.x/wu.y+1.)*p.x+b.x,v=vec2((2.-s.y)/wv.x-1.,s.y/wv.y+1.)*p.y+b.y;
return (wv.x*(wu.x*gT(vec2(u.x,v.x),z)+wu.y*gT(vec2(u.y,v.x),z))+wv.y*(wu.x*gT(vec2(u.x,v.y),z)+wu.y*gT(vec2(u.y,v.y),z)))/16.;}
vec3 gYer(int k,vec3 v){return (uGolC[k]*vec4(v,1.)).xyz;}
// v: 0. kademe koordinatı, nw: dünya normali, nl: normal . ışık
float golgeK(vec3 v,vec3 nw,float nl){vec3 no=mat3(uGolN)*nw*sqrt(max(1.-nl*nl,.02)),c=v;int n=int(uGolB.y+.5),k=0;float d=9.;
for(int i=0;i<3;i++){if(i>=n)break;c=gYer(i,v+no*uGolK[i].x);vec2 e=abs(c.xy-.5);d=max(e.x,e.y);k=i;if(d<.485)break;}
if(d>=.485)return 1.;float s=gKat(k,c),f=smoothstep(.42,.485,d);bool son=k+1>=n;vec3 c2=son?c:gYer(k+1,v+no*uGolK[k+1].x);
if(k==0&&uGolB.x>.5){vec2 q=c2.xy*uGolA.xy+uGolK[1].zw,p=2.4/uGolA.zw;float zf=c2.z-uGolB.z,uz=1.-.25*(gT(q+p*vec2(1.,.4),zf)+gT(q+p*vec2(-.4,1.),zf)+gT(q+p*vec2(-1.,-.4),zf)+gT(q+p*vec2(.4,-1.),zf));f=max(f,.85*smoothstep(0.,.35,uz));}
if(f>0.)s=mix(s,son?1.:gKat(k+1,c2),f);return s;}
// tek okumalı: parçacık, su, ışık huzmesi
float golgeDunya(vec3 w){vec3 v=(uGolN*vec4(w,1.)).xyz;for(int k=0;k<3;k++){if(float(k)>=uGolB.y)break;vec3 c=gYer(k,v);vec2 e=abs(c.xy-.5);if(max(e.x,e.y)<.49)return gT(c.xy*uGolA.xy+uGolK[k].zw,c.z-uGolK[k].y*2.);}return 1.;}
#endif
`;
const KEY = [[-.38, .11, .15, .26], [-.24, .07, .09, .17], [-.15, .03, .03, .05], [-.07, .34, .13, .07], [0, 2.1, .86, .33], [.07, 3.3, 1.83, .80], [.2, 3.85, 2.75, 1.68], [.42, 4.05, 3.55, 2.92], [1.1, 4.2, 3.95, 3.5]]; // güneş yüksekliği, renk
const BIAS = M4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), UP = V3(0, 1, 0), SF = V3(), m4 = M4(), inv = M4(), pv = M4(), T = V3(), sc4 = V4();
export const ISK = {
  U: GOL, n: 3, esik: 0, kare: 0, liste: [0, 1, 2], tam: 1, cam: [], M: [M4(), M4(), M4()], F: [0, 1, 2].map(() => ({ x: 1e9, y: 0, z: 0, e: 0 })), yon: V3(), hazir: 0,
  bag(u) { for (const n in GOL) u[n] = GOL[n]; return u; },
  // ortak gölgelendirici parçaları (gfx.js açılışta bir kez çağırır)
  bagla(U, C) {
    Object.assign(U, GOL); C.shadowmap_pars_fragment += GOLF; const a = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
    if (!C.lights_fragment_begin.includes(a)) console.warn('gölge parçası yok'); C.lights_fragment_begin = C.lights_fragment_begin.replace(a, '( directionalLightShadow.shadowRadius < 0. ? golgeK( vDirectionalShadowCoord[ i ].xyz, (vec4(geometryNormal,0.)*viewMatrix).xyz, dot(geometryNormal,directLight.direction) ) : 1. )');
    C.lights_pars_begin = 'uniform vec4 uSek;uniform vec3 uSekY;\n' + C.lights_pars_begin; // güneş alan yer ve karşı duvar: aşağı ve güneşten öteye bakan yüze sıcak yansıma
    C.lights_fragment_end += '\n{vec3 sn=(vec4(normal,0.)*viewMatrix).xyz;reflectedLight.indirectDiffuse+=material.diffuseColor*uSek.rgb*((.5-.5*sn.y)+uSek.w*max(-dot(sn,uSekY),0.));}\n';
  },
  gunes(e, o) { let i = 0; while (i < KEY.length - 2 && e > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1); return o.set(lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t)); },
  // güneşin gücü ve yansıyan ışığı: Sky.set her karede
  guc(e, sc, d) { const g = e > -.055 ? smooth(-.05, .02, e) * 1.7 : smooth(-.07, -.22, e) * 1.8, k = e > 0 ? g * .035 * (.35 + .6 * e) : 0, h = Math.hypot(d.x, d.z) || 1; GOL.uSek.value.set(sc.x * k, sc.y * k * .97, sc.z * k * .9, .5); GOL.uSekY.value.set(d.x / h, 0, d.z / h); return g; },
  kur(sky) {
    this.sky = sky; const L = sky.sun, sh = L.shadow, R = this.R = sky.R, K = this; for (let k = 0; k < 3; k++) this.cam[k] = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
    sh.radius = -1; sh.bias = 0; sh.normalBias = 0; sh.getViewportCount = () => K.liste.length; sh.getViewport = i => K.VP[K.liste[i]]; sh.updateMatrices = (l, i) => { const k = K.liste[i], c = sh.camera = K.cam[k]; K.esik = K.n > 2 ? [0, .3, 1.3][k] : k ? 1.1 : .12; sh._frustum.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); if (i === K.liste.length - 1) K.liste = []; };
    // uzak kademelere küçük parça çizilmez (tekerlek, el kadar eşya; en uzakta insan)
    const kes = sh._frustum.intersectsSphere; sh._frustum.intersectsSphere = function (s) { return s.radius >= K.esik && kes.call(this, s); };
    // atlasın yalnız bu karede çizilecek karoları silinir
    const sil = R.clear; R.clear = function (a, b, c) { if (!K.map || R.getRenderTarget() !== K.map) return sil.call(R, a, b, c); if (K.tam) { K.tam = 0; return sil.call(R, true, true, false); } const s = K.map; for (const k of K.liste) { const v = K.VP[k]; R.state.scissor(sc4.set(v.x * K.kb, v.y * K.kb, K.kb, K.kb)); R.state.setScissorTest(true); sil.call(R, true, true, false); } R.state.setScissorTest(false); };
    this.boy(sky.Q0);
  },
  boy(Q) {
    const L = this.sky.sun, sh = L.shadow, iyi = !Q.mobile && Q.shadow >= 2048; L.castShadow = Q.shadow > 0; this.n = iyi ? 3 : 2; const kb = Q.shadow >= 4096 ? 2048 : Q.shadow >= 2048 ? 1280 : Math.max(Q.shadow, 256), sut = 2, sat = iyi ? 2 : 1; this.per = iyi ? [1, 1, Q.shadow >= 4096 ? 4 : 6] : [1, 2, 1]; GOL.uGolB.value.set(iyi && Q.shadow >= 4096 ? 1 : 0, this.n, 5 / 899, 0);
    if (this.kb === kb && this.sat === sat && this.map) return; this.kb = kb; this.sat = sat; this.VP = [V4(0, 0, 1, 1), V4(1, 0, 1, 1), V4(0, 1, 1, 1)]; this.map?.dispose(); this.dt?.dispose(); sh.mapSize.set(kb, kb); sh._frameExtents.set(sut, sat);
    const d = this.dt = new THREE.DepthTexture(kb * sut, kb * sat, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    sh.map = this.map = new THREE.WebGLRenderTarget(kb * sut, kb * sat, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat, depthTexture: d }); GOL.uGolge.value = d; GOL.uGolA.value.set(1 / sut, 1 / sat, kb * sut, kb * sat); this.tam = 1; this.hepsi = 1;
  },
  // kademeleri yerleştirir: metin ızgarasına oturur (titremez); ld güneşin yönü
  yer(sky, ld, focus, fwd) {
    const L = sky.sun, sh = L.shadow, ex = sky.ext, n = this.n; if (!L.castShadow) { GOL.uGolB.value.y = 0; L.position.copy(focus).addScaledVector(ld, 480); L.target.position.copy(focus); L.target.updateMatrixWorld(); return; }
    this.kare++; const E = n > 2 ? [Math.max(12, ex * .094), ex * .36, ex * 1.28] : [Math.max(15, ex * .2), ex * 1.1, 0]; let hep = this.hepsi || this.yon.dot(ld) < .99996; const kal = this.liste; this.hepsi = 0; this.yon.copy(ld); m4.lookAt(ld, SF.set(0, 0, 0), UP); inv.copy(m4).invert(); const li = [];
    for (let k = 0; k < n; k++) {
      const e = E[k], f = this.F[k], per = this.per[k], dx = focus.x - f.x, dz = focus.z - f.z; if (!hep && !kal.includes(k) && f.e === e && per > 1 && (this.kare + k) % per && dx * dx + dz * dz < e * e * .04) continue;
      f.x = focus.x; f.z = focus.z; f.e = e; li.push(k); const x = e * 2 / this.kb, c = this.cam[k]; T.set(focus.x + fwd.x * e * .5, focus.y, focus.z + fwd.z * e * .5).applyMatrix4(inv); T.x = Math.round(T.x / x) * x; T.y = Math.round(T.y / x) * x; T.applyMatrix4(m4);
      c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 900; c.updateProjectionMatrix(); c.position.copy(T).addScaledVector(ld, 480); c.quaternion.setFromRotationMatrix(m4); c.updateMatrixWorld(); this.M[k].multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).premultiply(BIAS);
      GOL.uGolK.value[k].set(x * (n > 2 ? 2.4 : 1.8), (.012 + x * .5) / 899, this.VP[k].x * GOL.uGolA.value.x, this.VP[k].y * GOL.uGolA.value.y); if (!k) { L.target.position.copy(T); L.position.copy(c.position); L.target.updateMatrixWorld(); }
    }
    this.liste = li; sh.matrix.copy(this.M[0]); GOL.uGolN.value.copy(this.M[0]); inv.copy(this.M[0]).invert(); for (let k = 0; k < n; k++) GOL.uGolC.value[k].multiplyMatrices(this.M[k], inv);
  },
};
