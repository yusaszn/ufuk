// Arabaların yansıttığı çevre: vernik, cam, krom ve far merceği buradan okur.
// Bilgisayarda (kalite 2 ve 3) araba çevresini gören küçük canlı küp, her karede bir yüzü yenilenir. Telefonda ve düşük kalitede
// 64 yönlük ufuk şeridi: her yönde binanın yüksekliği, gün ışığındaki rengi ve gece lambası; gerisi gökyüzü formülü (tek küçük doku).
import { THREE, U, GI } from './gfx.js';
const V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), kis = (v, a, b) => v < a ? a : v > b ? b : v, N = 64, TAU = Math.PI * 2;
const D = new Uint8Array(N * 8), SR = new THREE.DataTexture(D, N, 2, THREE.RGBAFormat); SR.wrapS = THREE.RepeatWrapping; SR.magFilter = SR.minFilter = THREE.LinearFilter; SR.needsUpdate = true;
const BOS = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })); BOS.needsUpdate = true;
// uCvK: x canlı küp (1 bilgisayar, .7 telefonun hafif küpü, 0 yok), y gece lambası payı, z şerit gücü, w küp boyu
export const CVU = { uCvH: { value: SR }, uCvC: { value: BOS }, uCvK: { value: V4(0, 0, 1, 1) }, uCvY: { value: 0 } };
export const CVF = `
#ifdef USE_ENVMAP
uniform sampler2D uCvH;uniform samplerCube uCvC;uniform vec4 uCvK;uniform vec3 uTop,uHor,uSunCol;uniform float uCloud,uCvY;
vec3 cvYer(vec3 r){vec2 p=r.xz/(-r.y+.09);return (uHor*.5+uTop*.28+uSunCol*(uCvY*.3))*(.07+.07*texture2D(uNoise,p*.05).r)*envMapIntensity;}
vec3 cvGok(vec3 r){float y=max(r.y,0.);vec3 c=mix(uHor,uTop,1.-pow(1.-y,3.2));vec2 p=r.xz/(y+.14)*.115+vec2(uTime*.0011,uTime*.0004);float n=texture2D(uNoise,p).r;
c=mix(c,uHor*.72+uSunCol*.2,smoothstep(.62-uCloud*.32,.86-uCloud*.2,n)*smoothstep(.02,.2,y)*.9);return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.62)*envMapIntensity;}
vec3 cevre(vec3 r,float ro,float w){float lo=log2(w*uCvK.w*.5+1e-4);vec3 e=vec3(0.);if(uCvK.x>.9)e=textureLod(uCvC,r,max(.6+ro*6.,lo)).rgb;else{
float u=r.y/(abs(r.y)+length(r.xz)+1e-4),s=.018+ro*.3;vec2 a=vec2(atan(r.z,r.x)*.15915494+.5,.25);
if(uCvK.x>.5)e=textureLod(uCvC,r,max(ro*5.,lo)).rgb;else{e=cvGok(r);vec4 h=texture2D(uCvH,a);float kt=.78+.3*smoothstep(.16,.34,abs(fract(u*13.)-.5));e=mix(e,h.rgb*h.rgb*(2.*kt),smoothstep(h.a+s,h.a-s,u)*smoothstep(-.03,.0,u)*smoothstep(.0,.05,h.a)*uCvK.z);}
if(r.y<.02)e=mix(e,cvYer(r),smoothstep(.015,-.03,r.y));
if(uCvK.y>.01){a.y=.75;vec4 l=texture2D(uCvH,a);float q=(u-l.a)*11.;e+=l.rgb*l.rgb*(4.5*uCvK.y*exp(-q*q));}}return e;}
#endif
`;
const IBL = 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', IBC = 'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', LFM = THREE.ShaderChunk.lights_fragment_maps;
const YON = n => `vec3 cvR=inverseTransformDirection(reflect(-geometryViewDir,${n}),viewMatrix);float cvW=length(fwidth(cvR));`; // türev dallanmadan önce alınır: eğri yüzeyde uzak küp basamağı
// tur: 'vernik' (vernik katı), 'cam' (tam yansıma), 'metal' (parlak metal parlaklığı oranında)
export function cvEk(sh, tur) {
  const a = '#include <lights_physical_pars_fragment>', b = '#include <lights_fragment_maps>'; if (!LFM.includes(IBL) || !sh.fragmentShader.includes(a) || !sh.fragmentShader.includes(b)) return; Object.assign(sh.uniforms, CVU); for (const k of ['uTop', 'uHor', 'uSunCol', 'uCloud']) sh.uniforms[k] = U[k];
  sh.fragmentShader = sh.fragmentShader.replace(a, a + CVF).replace(b, tur === 'vernik' ? LFM.replace(IBC, `{${YON('geometryClearcoatNormal')}if(uCvK.z>.01)clearcoatRadiance+=cevre(cvR,material.clearcoatRoughness-.0525,cvW);else ${IBC}}`) : tur === 'cam' ? LFM.replace(IBL, `{${YON('geometryNormal')}if(uCvK.z>.01)radiance+=cevre(cvR,0.,cvW);else ${IBL}}`) : LFM.replace(IBL, `{${YON('geometryNormal')}if(material.roughness<.42&&uCvK.z>.01)radiance+=cevre(cvR,material.roughness*.8,cvW);else ${IBL}}`));
}
let YZ = 1; const koy = (j, v) => { D[j] += Math.round((kis(v, 0, 1) * 255 - D[j]) * YZ); };
const cepheler = [[.62, .58, .5], [.55, .54, .52], [.66, .6, .46], [.5, .42, .36], [.42, .44, .47], [.6, .5, .42], [.68, .67, .64]];
const YUZ = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const CV = {
  U: CVU, i: 0, f: 0, n: 0, kap: 0, HG: 32,
  kur(Q) { this.kok = null; this.bl.length = 0; this.hb = 0; this.kup = !Q.mobile && Q.shadow >= 2048; this.her = Q.shadow >= 4096 ? 2 : 3; CVU.uCvK.value.w = this.boy = Q.shadow >= 4096 ? 192 : 128; if (this.rt && this.rt.width !== this.boy || !this.kup) { this.rt?.dispose(); this.rt = null; this.hk = 5; CVU.uCvC.value = BOS; CVU.uCvK.value.x = 0; this.n = 0; } },
  // her karede çizimden önce. p: arabanın yeri, giz: küpe çizilmeyecek ağlar
  kare(R, scene, W, p, Q, giz, ic) {
    if (this.Q !== Q) { this.Q = Q; this.kur(Q); } if (this.sc !== scene) { this.sc = scene; const Z = CVU.uCvK.value; Z.z = 0; scene.onBeforeRender = () => { Z.z = 1; }; scene.onAfterRender = () => { Z.z = 0; }; } /* galeri fotoğrafı gibi ayrı sahnelerde arabalar o sahnenin çevresini yansıtır */ const K = CVU.uCvK.value, g = U.uNight.value; CVU.uCvY.value = Math.max(0, U.uSunDir.value.y); K.y = ic ? 0 : g; if (ic) { K.x = 0; this.hk = 5; return; } if (!this.kup || this.kapali) { this.hafif(R, scene, p, g); this.serit(W, p, g); return; }
    if (this.n < 6 && !K.x) this.serit(W, p, g); /* küp dolana dek ufuk şeridi */ if (++this.s % this.her) return; try { this.ciz(R, scene, p, giz, 1); } catch (e) { console.error('çevre küpü', e); this.kapali = 1; }
  },
  // telefon ve düşük kalite: 64 noktalık küp, yalnız gök ve en yakın sekiz bina parçası; üç karede bir yüz, araba durunca hiç
  bl: [], isik: [], kok: null, dom: null, hk: 0, hs: 0, hb: 0, hx: 1e9, hz: 0, hg: 9, hy: 9, sec: new Array(8).fill(null), sd: new Float32Array(8),
  hafif(R, scene, p, g) {
    const K = CVU.uCvK.value, sy = U.uSunDir.value.y; if (this.hbit) { K.x = 0; return; } if (++this.hs % 3) return;
    if (Math.abs(p.x - this.hx) + Math.abs(p.z - this.hz) > 1.2 || Math.abs(g - this.hg) > .03 || Math.abs(sy - this.hy) > .02) { this.hk = 5; this.hx = p.x; this.hz = p.z; this.hg = g; this.hy = sy; } if (!this.hk) return;
    if (--this.hb <= 0) { this.hb = 60; this.bl.length = 0; const bk = o => { if (o.isMesh && (o.material.customProgramCacheKey?.() || '').startsWith('pizbina')) this.bl.push(o); }; if (!this.kok) { for (const o of scene.children) { if (o.isLight) o.layers.enable(7); if (o.renderOrder === -100 && o.isMesh) { this.dom = o; o.layers.enable(7); } if (o.children.length && !o.isLight) { o.traverse(bk); if (this.bl.length && !this.kok) this.kok = o; } } } else this.kok.traverse(bk); }
    if (!this.dom) return; try {
      if (!this.rt) { this.rt = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.cc = new THREE.CubeCamera(.5, 260, this.rt); this.cc.coordinateSystem = R.coordinateSystem; this.cc.updateCoordinateSystem(); for (const c of this.cc.children) c.layers.set(7); this.n = 0; K.w = 64; }
      this.f = (this.f + 1) % 6; if (this.f === 3) this.f = 4; this.hk--; /* alt yüz çizilmez, yer formülden gelir */ const f = this.f, D = YUZ[f], X = this.sec, Y = this.sd, V = this.hv ||= new THREE.Vector3(), cc = this.cc; X.fill(null); Y.fill(150);
      for (const m of this.bl) { const s = m.geometry.boundingSphere; if (!s || !m.visible) continue; V.copy(s.center).applyMatrix4(m.matrixWorld); const x = V.x - p.x, y = V.y - p.y, z = V.z - p.z; if (x * D[0] + y * D[1] + z * D[2] < -s.radius) continue; let d = Math.hypot(x, y, z) - s.radius, o = m; if (d < Y[7]) for (let i = 0; i < 8; i++) if (d < Y[i] || !X[i]) { const a = Y[i], b = X[i]; Y[i] = d; X[i] = o; d = a; o = b; if (!o) break; } }
      const sm = R.shadowMap.autoUpdate, mu = scene.matrixWorldAutoUpdate, T = R.getRenderTarget(), ac = R.autoClear, ar = R.info.autoReset, kx = K.x; cc.position.set(p.x, p.y + .6, p.z); cc.updateMatrixWorld(true); for (const m of X) m?.layers.enable(7); R.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false; R.autoClear = true; R.info.autoReset = false; U.uDisc.value = 0; CVU.uCvC.value = BOS;
      try { R.setRenderTarget(this.rt, f); R.render(scene, cc.children[f]); this.n++; } finally { R.setRenderTarget(T); R.shadowMap.autoUpdate = sm; scene.matrixWorldAutoUpdate = mu; R.autoClear = ac; R.info.autoReset = ar; U.uDisc.value = 1; for (const m of X) m?.layers.disable(7); CVU.uCvC.value = this.rt.texture; K.x = this.n >= 5 ? .7 : 0; }
    } catch (e) { console.error('hafif küp', e); this.hbit = 1; K.x = 0; }
  },
  gl: [], gz(a, b, c, d, e, f) { const L = this.gl; L[0] = a; L[1] = b; L[2] = c; L[3] = d; L[4] = e; L[5] = f; return L; },
  s: 0, uf: new WeakMap(),
  // küçük ya da kısa ömürlü şeyler (insan, parçacık, sokak eşyası, teker, plaket) yansımada seçilmez: küp ucuz kalsın
  ufak(o) { let v = this.uf.get(o); if (v === undefined) { const k = o.material?.customProgramCacheKey?.() || ''; v = !!(o.isSkinnedMesh || o.isPoints || o.isLine || o.userData.sokak && !/^ot\d/.test(o.userData.sokak) || /^p(tkr|boya|trim|plaka|kirli)/.test(k) || o.material?.isShaderMaterial && o.renderOrder > 0); this.uf.set(o, v); } return v; },
  ciz(R, scene, p, giz, n) {
    if (!this.rt) { this.rt = new THREE.WebGLCubeRenderTarget(this.boy, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.cc = new THREE.CubeCamera(.35, 240, this.rt); this.cc.coordinateSystem = R.coordinateSystem; this.cc.updateCoordinateSystem(); this.n = 0; }
    const cc = this.cc, sm = R.shadowMap.autoUpdate, mu = scene.matrixWorldAutoUpdate, T = R.getRenderTarget(), G = this.G ||= [], ac = R.autoClear, ar = R.info.autoReset; cc.position.set(p.x, p.y + .55, p.z); cc.updateMatrixWorld(true); G.length = 0; for (const o of giz) if (o?.visible) { o.visible = false; G.push(o); } for (const o of scene.children) if (o.visible && (this.ufak(o) || o.isMesh && !o.material.length && !R.properties.get(o.material).currentProgram)) { o.visible = false; G.push(o); } /* henüz derlenmemiş malzeme küp yüzünden derlenmesin */
    R.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false; R.autoClear = true; R.info.autoReset = false; U.uDisc.value = 0; CVU.uCvC.value = BOS; const x = CVU.uCvK.value.x; CVU.uCvK.value.x = 0;
    try { for (let i = 0; i < n; i++) { this.f = (this.f + 1) % 6; R.setRenderTarget(this.rt, this.f); R.render(scene, cc.children[this.f]); this.n++; } } finally { R.setRenderTarget(T); R.shadowMap.autoUpdate = sm; scene.matrixWorldAutoUpdate = mu; R.autoClear = ac; R.info.autoReset = ar; U.uDisc.value = 1; for (const o of G) o.visible = true; CVU.uCvC.value = this.rt.texture; CVU.uCvK.value.x = this.n >= 6 ? 1 : x; }
  },
  // ufuk şeridi: karede dört yön; ışın bina kutularını keser
  serit(W, p, g) {
    if (!W?.cells) return; const x0 = p.x, z0 = p.z, y0 = p.y + .5, H = U.uHor.value, T = U.uTop.value, S = U.uSunCol.value, sd = U.uSunDir.value, raw = W.carpT, hg = this.HG, q = this.uz ||= [6, 22, 38, 54, 70, 88], say = this.n ? 4 : N, L = GI.A?.userData.b.array, LN = g > .03 ? GI.n : 0, ly = GI.U.uGiS.value.x;
    if (Math.abs(x0 - (this.px ?? 1e9)) + Math.abs(z0 - (this.pz ?? 1e9)) > .05 || Math.abs(g - (this.pg ?? 9)) > .01 || Math.abs(sd.y - (this.ps ?? 9)) > .01) { this.dur = 0; this.px = x0; this.pz = z0; this.pg = g; this.ps = sd.y; } else if (++this.dur > 120) { if (this.dur % 90) return; } // dururken yenileme durur
    for (let c = 0; c < say; c++) {
      const i = this.i = (this.i + 7) % N, a = ((i + .5) / N - .5) * TAU, dx = Math.cos(a), dz = Math.sin(a); let mu = 0, mb = 0, mn = 0;
      if (!(CVU.uCvK.value.x > .5)) for (const d of q) { const x = x0 + dx * d, z = z0 + dz * d, ci = raw ? kis((z - W.z0) / hg | 0, 0, W.HZ - 1) * W.HX + kis((x - W.x0) / hg | 0, 0, W.HX - 1) : W.ci(x, z), C = W.cells[ci]; if (!C) continue;
        for (const o of C) { if (o.t || o.rail || o.y1 < y0 + 1.5 || o.y0 > y0 + 4 || o.b === undefined && o.hx * o.hz < 4) continue; const rx = x0 - o.x, rz = z0 - o.z, lx = rx * o.c - rz * o.s, lz = rx * o.s + rz * o.c, ex = dx * o.c - dz * o.s, ez = dx * o.s + dz * o.c; const ax = (-o.hx * Math.sign(ex || 1) - lx) / (ex || 1e-6), az = (-o.hz * Math.sign(ez || 1) - lz) / (ez || 1e-6), bx = (o.hx * Math.sign(ex || 1) - lx) / (ex || 1e-6), bz = (o.hz * Math.sign(ez || 1) - lz) / (ez || 1e-6), t = Math.max(ax, az); if (t < .5 || t > Math.min(bx, bz) || t > 95) continue; const h = o.y1 - y0, u = h / (h + t); if (u > mu) { mu = u; mb = o.b ?? (o.x * 7 + o.z | 0); const ux = ax > az; /* yüz normali */ mn = ux ? -Math.sign(ex) * (o.c * sd.x - o.s * sd.z) : -Math.sign(ez) * (o.s * sd.x + o.c * sd.z); } } }
      const k = i * 4, F = cepheler[Math.abs(mb * 2654435761 | 0) % 7], gn = Math.max(0, mn) * .34 * (sd.y > 0 ? 1 : 0), ge = g * (.035 + .05 * ((mb * 7919 >>> 3) % 5) / 4), yz = this.n ? .5 : 1; YZ = yz;
      koy(k + 3, mu); if (mu > .02) { koy(k, Math.sqrt((F[0] * (H.x * .42 + T.x * .2 + S.x * gn) + ge * 1.25) / 2)); koy(k + 1, Math.sqrt((F[1] * (H.y * .42 + T.y * .2 + S.y * gn) + ge) / 2)); koy(k + 2, Math.sqrt((F[2] * (H.z * .42 + T.z * .2 + S.z * gn) + ge * .7) / 2)); }
      let br = 0, bu = 0, r = 0, gg = 0, b = 0; for (let j = 0; j < LN; j++) { const o = j * 12, X = L[o] - x0, Z = L[o + 2] - z0, d = Math.hypot(X, Z) + .1, cs = (X * dx + Z * dz) / d; if (cs < .985 || d > 60) continue; const w = Math.min(1, 9 / d) * (cs - .985) / .015; const I = (L[o + 4] + L[o + 5] + L[o + 6]) * w; if (I > br) { br = I; const h = Math.max(.1, L[o + 1] + ly + L[o + 3] - y0); bu = h / (h + d); r = L[o + 4] * w; gg = L[o + 5] * w; b = L[o + 6] * w; } }
      const m = k + N * 4; D[m + 3] = br ? Math.round(bu * 255) : D[m + 3]; koy(m, Math.sqrt(r)); koy(m + 1, Math.sqrt(gg)); koy(m + 2, Math.sqrt(b));
    }
    this.n = 1; SR.needsUpdate = true;
  }
};
// ---------- far ve stop merceği ----------
// Her mercek parçasına yerel koordinat verir (mrc: u, v, yarı en, yarı boy; metre). Gölgelendirici içerideki çanağı, ampulü ve
// dişli camı bununla derinlikli çizer: göz kayınca iç katman camın arkasında kayar.
export function mercek(g) {
  const P = g.attributes.position, n = P?.count || 0, m = new Float32Array(n * 4); if (n && g.index) {
    const I = g.index.array, K = new Map(), kok = new Int32Array(n), bul = i => { while (kok[i] !== i) i = kok[i] = kok[kok[i]]; return i; }, p = P.array; for (let i = 0; i < n; i++) { const k = `${Math.round(p[i * 3] * 2e3)},${Math.round(p[i * 3 + 1] * 2e3)},${Math.round(p[i * 3 + 2] * 2e3)}`, a = K.get(k); kok[i] = a ?? i; if (a === undefined) K.set(k, i); }
    for (let i = 0; i < I.length; i += 3) { const a = bul(I[i]), b = bul(I[i + 1]), c = bul(I[i + 2]); kok[b] = a; kok[bul(c)] = a; }
    const T = new Map(); for (let i = 0; i < I.length; i += 3) { const r = bul(I[i]), a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], q = T.get(r) || [0, 0, 0, 0, 0]; if (q[3] === 0) T.set(r, q); const X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u; q[0] += X; q[1] += Y; q[2] += Z; q[3] += Math.hypot(X, Y, Z); q[4] += p[a + 2]; }
    for (const q of T.values()) { const l = Math.hypot(q[0], q[1], q[2]); let [x, y, z] = l > q[3] * .15 ? [q[0] / l, q[1] / l, q[2] / l] : [0, 0, Math.sign(q[4]) || 1]; const h = Math.hypot(x, z) || 1, tx = z / h, tz = -x / h; q.t = [tx, 0, tz]; q.b = [y * tz, z * tx - x * tz, -y * tx]; q.s = [1e9, -1e9, 1e9, -1e9]; }
    const uv = (i, q) => [p[i * 3] * q.t[0] + p[i * 3 + 2] * q.t[2], p[i * 3] * q.b[0] + p[i * 3 + 1] * q.b[1] + p[i * 3 + 2] * q.b[2]];
    for (let i = 0; i < n; i++) { const q = T.get(bul(i)); if (!q) continue; const [u, v] = uv(i, q), s = q.s; s[0] = Math.min(s[0], u); s[1] = Math.max(s[1], u); s[2] = Math.min(s[2], v); s[3] = Math.max(s[3], v); }
    for (let i = 0; i < n; i++) { const q = T.get(bul(i)); if (!q) continue; const [u, v] = uv(i, q), s = q.s; m.set([u - (s[0] + s[1]) / 2, v - (s[2] + s[3]) / 2, (s[1] - s[0]) / 2, (s[3] - s[2]) / 2], i * 4); }
  }
  g.setAttribute('mrc', new THREE.BufferAttribute(m, 4)); return g;
}
// parlaklık çarpanı mP ışımaya, desen yayınık renge ve çanağın eğimine girer
export const MRC = hd => `float mP=1.;vec3 mN=normal;if(vMr.w>.004&&vMr.z>.004){vec3 tV=normalize(cross(viewMatrix[1].xyz,normal)),bV=cross(normal,tV),vV=normalize(vViewPosition);float nV=max(dot(vV,normal),0.),hh=min(vMr.w,vMr.z),d=min(${hd ? '.05,hh*.9' : '.016,hh*.45'});
vec2 p=vMr.xy-d*vec2(dot(vV,tV),dot(vV,bV))/max(nV,.4);float n=max(1.,floor(vMr.z/vMr.w+.45)),m=max(1.,floor(vMr.w/vMr.z+.45));vec2 c=(clamp(p/vMr.zw,-1.,1.)*.5+.5)*vec2(n,m),q=(fract(c*.9999)-.5)*2.;float r=length(q),px=fwidth(vMr.x)+fwidth(vMr.y),yk=smoothstep(.5,.12,px/hh);
${hd ? `if(vLc.r>.5&&vMr.w>.022){float rf=smoothstep(.36,.42,r),ob=sin(atan(q.y,q.x)*24.)*rf*smoothstep(.012,.004,px);normal=normalize(normal-(tV*q.x+bV*q.y)*mix(-1.5,.95,rf)*yk+tV*ob*.22);diffuseColor.rgb*=mix(1.,mix(.5,1.,rf)*(1.-.75*smoothstep(.05,.0,abs(r-.39)))*mix(1.,.45,smoothstep(.78,1.,r)),yk);
mP=mix(.62,(exp(-r*r*7.)*1.7+.2+.16*rf*(.6+.4*ob))*mix(.3,1.,nV*nV),yk);}` : `vec2 h=p/.0062,hf=abs(fract(h+vec2(floor(h.y)*.5,0.))-.5);float pr=max(hf.x,hf.y),ds=smoothstep(.0045,.0015,px);diffuseColor.rgb*=mix(1.,.55+.75*smoothstep(.5,.12,pr),ds)*mix(1.,.6,smoothstep(.75,1.05,r)*yk);mP=mix(.7,(exp(-r*r*2.6)*1.25+.3)*mix(1.,.72+.5*smoothstep(.5,.1,pr),ds)*mix(.45,1.,nV),yk);`}}`;
export const MRD = '\n#ifdef USE_ENVMAP\nif(uCvK.z>.01){vec3 cR=inverseTransformDirection(reflect(-normalize(vViewPosition),mN),viewMatrix);float cW=length(fwidth(cR)),cF=1.-saturate(dot(mN,normalize(vViewPosition)));reflectedLight.indirectSpecular+=cevre(cR,.02,cW)*(.045+.85*cF*cF*cF*cF*cF)*(1.-kA);}\n#endif\n';
