/* ARABA RESMİ (telefon, galeri): gerçek modelden stüdyo fotoğrafı. Oyunun kendi çizicisiyle, ayrı küçük bir sahnede çizilir; aynı ışık düzeni sayesinde yeni gölgelendirici derlenmez.
     import { RESIM } from './telefon-resim.js';
     RESIM.al('civ', { renk: '#c01018' })      → Promise<adres>  <img src> için (640 x 360). Bellekte tutulur: aynı araba ve renk ikinci kez çizilmez
     RESIM.al('civ', { benim: 1 })             kendi araban: rengi, plakası, modifiyesi
     RESIM.koy(img, 'civ', o)                  <img> gelince dolar, 'var' sınıfı alır; ekrana girince çizilir (listeler için)
     const c = RESIM.canli(tuval, 'civ', o)    dönen canlı resim (tek tane): c.renk('#ffffff'), c.cevir(rad), c.sil()
   Kare başına en çok bir iş yapılır. Gece, yağmur ve oyunun saati resmi etkilemez. Arka planı açık gri stüdyodur: kutunuzun zemini #aab4be olursa dikiş görünmez. */
import { THREE, U } from './gfx.js';
import * as ARB from './car.js';
import { Vehicle, SPECS } from './physics.js';
import { giydir, modSpec } from './modifiye.js';
import { bilgi } from './arabalar.js';
import { KAR } from './kariyer.js';
const { CarView, modelHazir, setHead } = ARB, { sin, cos, tan, abs, min, max, PI } = Math;
const EN = 640, BOY = 360, FOV = 24, ZEMIN = { y: 0, nx: 0, ny: 1, nz: 0, s: 0 }, DUZ = { ground: () => ZEMIN, cells: [], ci: () => 0, waterY: () => -1e4, wet: 0 };
let S = null, K, HD, ton, qs, qc, sun, buf = null, tik = 0, KUR = 0, ENV = null;
const TUT = new Map(), SIRA = [], KULLAN = []; // adres | sıradaki işler | kurduğum modeller (en eski başta)

// ---------- stüdyo ----------
function kur() {
  const C = KAR.C, R = C.R; S = new THREE.Scene(); S.fog = new THREE.FogExp2(0, 0); K = new THREE.PerspectiveCamera(FOV, EN / BOY, .3, 60);
  // ışık sayısı ana sahneyle bire bir: gölgelendiriciler ortak
  const n = { d: 0, s: 0, p: 0, h: 0, a: 0 }; C.scene.traverse(o => { if (o.isLight) { o.isDirectionalLight ? n.d++ : o.isSpotLight ? n.s++ : o.isPointLight ? n.p++ : o.isHemisphereLight ? n.h++ : o.isAmbientLight && n.a++; } });
  for (let i = 0; i < n.d; i++) { const L = new THREE.DirectionalLight(0xfffaf2, i ? 0 : 2.1); if (!i) { sun = L; L.castShadow = C.sky.sun.castShadow; L.shadow.mapSize.setScalar(1024); L.shadow.bias = -.0006; L.shadow.normalBias = .03; const c = L.shadow.camera; c.left = c.bottom = -4.6; c.right = c.top = 4.6; c.near = 2; c.far = 24; L.position.set(4.2, 8, 5); } S.add(L, L.target); }
  for (let i = 0; i < n.s; i++) S.add(new THREE.SpotLight(0xffffff, 0)); for (let i = 0; i < n.p; i++) S.add(new THREE.PointLight(0xffffff, 0)); for (let i = 0; i < n.h; i++) S.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 0)); if (n.a) S.add(new THREE.AmbientLight(0xffffff, 0));
  // yansıma: açık ufuk, koyu zemin, tavanda uzun ışık panelleri
  const kure = (fs, u) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u || {}, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*30.,1.);gl_Position=p.xyww;}', fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = -100; return m; };
  const E = new THREE.Scene(); E.add(kure(`varying vec3 vD;float k(vec2 p,vec2 c,vec2 r,float y){vec2 q=abs(p-c)-r;return smoothstep(y,0.,max(q.x,q.y));}
void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(vec3(.70,.74,.80),vec3(.17,.20,.25),smoothstep(0.,.5,h));c=mix(c,vec3(.20,.205,.21)*(1.-.55*smoothstep(0.,-.6,h)),smoothstep(.015,-.03,h));
if(h>.03){vec2 p=d.xz/h;c+=vec3(3.6)*k(p,vec2(0.),vec2(.4,1.7),.22)+vec3(1.9,2.,2.15)*(k(p,vec2(2.1,0.),vec2(.3,2.4),.3)+k(p,vec2(-2.1,0.),vec2(.3,2.4),.3));}gl_FragColor=vec4(c,1.);}`)); S.environmentIntensity = 1.05;
  // görünen fon: ufukta kaybolan zemin (kamera yüksekliğinden hesaplanır)
  S.add(kure(`varying vec3 vD;void main(){vec3 d=normalize(vD),u=vec3(.262,.30,.342);vec3 c=mix(u,vec3(.118,.142,.172),smoothstep(0.,.42,d.y));if(d.y<0.){float t=cameraPosition.y/-d.y;vec2 p=cameraPosition.xz+d.xz*t;c=mix(vec3(.335,.365,.40),u,smoothstep(1.5,11.,length(p)));}gl_FragColor=vec4(c,1.);}`));
  HD = [0, 1].map(() => [new THREE.WebGLRenderTarget(EN, BOY, { type: THREE.HalfFloatType, samples: 4 }), new THREE.WebGLRenderTarget(EN, BOY, { depthBuffer: false })]); // liste, canlı resim
  ton = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec3 c=max(texture2D(t,u).rgb,0.);c=c/(c+.27);c=min(c*sqrt(c)*1.05,1.);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.1),0.);c=mix(c,c*c*(3.-2.*c),.3);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}' }); // oyunun film eğrisi
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ton); q.frustumCulled = false; qs = new THREE.Scene(); qs.add(q); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // gölgelendiriciler ekran kartında ayrı derlenir, sonra yansıma çizilir: oyunda takılma olmaz
  const dr = (s, k, h) => { const o = R.getRenderTarget(); R.setRenderTarget(h); try { return R.compileAsync(s, k); } finally { R.setRenderTarget(o); } }; Promise.all([dr(E, K, HD[0][0]), dr(qs, qc, HD[0][1])]).catch(() => { }).then(() => { KUR = 1; ENV = E; });
}
// ---------- stüdyodaki araba ----------
class Cekim {
  constructor(id, o) {
    const { SV, LED } = KAR.C; this.id = id; this.lod = o.uzak ? 1 : 0; const v = this.v = new CarView(id, o.benim ? SV.col[id] : o.renk || bilgi(id)?.renk || SV.col[id] || '#8d949c', this.lod, o.benim ? SV.plate : undefined); let sp = SPECS[id];
    if (o.benim && !this.lod) try { sp = modSpec(id, sp, SV.mod[id]) || sp; giydir(v, id, SV.mod[id], SV.par[id], SV.ses[id]); LED[SV.led] && v.setLed(LED[SV.led][1]); } catch (e) { console.warn('resim giydirme', e.message); }
    S.add(v.g, v.sh); const s = this.s = new Vehicle(DUZ, sp); s.place(0, 0, 0); let y = 0; for (const w of s.wh) { w.len = s.L0 - s.sag; w.sd = w.f ? .34 : 0; y += sp.r - w.hy + w.len; } s.pos.y = y / 4; s.sync(); v.update(s, 1, DUZ); try { KAR.C.yaya()?.surKoy?.(v); } catch { } this.gor(0);
  }
  gor(a) { this.v.g.visible = this.v.sh.visible = !!a; }
  sil() { this.v.dispose(); }
}
function kamera(c, aci, sabit) { // arabayı kadraja oturt; sabit: dönerken uzaklık değişmesin
  const s = SPECS[c.id], L = s.L, W = s.W, H = s.H, ta = tan(FOV * PI / 360), f = K.aspect, e = .15; const gen = sabit ? L * .94 : abs(sin(aci)) * L + abs(cos(aci)) * W, u = max(gen / 2 / (ta * f) * 1.1, (H * 1.12 + W * .1) / 2 / ta * 1.12) + (sabit ? W * .5 : abs(cos(aci)) * L * .32);
  K.position.set(sin(aci) * cos(e) * u, H * .43 + sin(e) * u, cos(aci) * cos(e) * u); K.lookAt(0, H * .43, 0); K.updateMatrixWorld();
}
// çizer, sonucu ekran kartından beklemeden okur → Promise<Uint8Array>
function ciz(c, w, h, aci, sabit) {
  const [rt, r2] = HD[sabit ? 1 : 0], R = KAR.C.R, T = R.getRenderTarget(), ac = R.autoClear; K.aspect = w / h; K.updateProjectionMatrix(); kamera(c, aci, sabit); if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); r2.setSize(w, h); }
  const n = U.uNight.value, y = U.uWet.value, d = U.uSunDir.value.clone(); U.uNight.value = U.uWet.value = 0; U.uSunDir.value.set(.41, .78, .48); setHead(0); c.gor(1); R.autoClear = true;
  try { R.setRenderTarget(rt); R.render(S, K); ton.uniforms.t.value = rt.texture; R.setRenderTarget(r2); R.render(qs, qc); } finally { R.setRenderTarget(T); R.autoClear = ac; c.gor(0); U.uNight.value = n; U.uWet.value = y; U.uSunDir.value.copy(d); }
  const N = w * h * 4, b = buf && buf.length === N ? buf : new Uint8Array(N); buf = null; return R.readRenderTargetPixelsAsync(r2, 0, 0, w, h, b).then(() => b);
}
const derle = async c => { const R = KAR.C.R, T = R.getRenderTarget(); c.gor(1); R.setRenderTarget(HD[0][0]); let p; try { p = R.compileAsync(S, K); } finally { R.setRenderTarget(T); c.gor(0); } await p; };
// ---------- model belleği: resim için kurulan modeller birikmesin ----------
const kullanilir = id => { const C = KAR.C; if (id === C.SV.car || canli?.id === id || is?.id === id || KAR.al('vale')?.id === id) return true; for (const g of C.ghosts.values()) if (g.id === id) return true; return (C.race.bots || []).some(b => b.v?.s === SPECS[id]); };
function kullan(id, lod) { const k = id + '/' + lod, i = KULLAN.indexOf(k); if (i >= 0) KULLAN.splice(i, 1); KULLAN.push(k); const son = KAR.C.mob ? 2 : 6; for (let j = 0; j < KULLAN.length - son;) { const [a, l] = KULLAN[j].split('/'); if (kullanilir(a) || ARB.modelSil?.(a, +l) === false) { j++; continue; } KULLAN.splice(j, 1); } }
// ---------- iş sırası ----------
let is = null, canli = null, kanca = 0;
const ac = () => { if (!S) kur(); if (!kanca) { kanca = 1; KAR.kanca('kare', kare); } };
const anahtar = (id, o) => { const V = KAR.C.SV; return o.benim ? ['b', id, V.col[id], V.mod[id], V.par[id], V.plate, V.led].join('|') : [id, o.renk || '', o.uzak ? 1 : 0].join('|'); };
function kare(dt) {
  if (!KUR) return; if (ENV) { const R = KAR.C.R, o = R.getRenderTarget(); S.environment = KAR.C.sky.pm.fromScene(ENV, 0, .1, 200).texture; R.setRenderTarget(o); ENV = null; return; }
  if (canli) { canli._kare(dt); if (canli && canli.hal !== 3 || ++tik & 3) return; } // canlı resim açıkken liste yavaş yavaş dolar
  if (!is) { is = SIRA.shift(); if (!is) return; is.hal = 0; }
  const q = is, bitir = (a, e) => { q.c?.sil(); q.c = null; if (is === q) is = null; for (const f of q.L) e ? f[1](e) : f[0](a); };
  try {
    if (q.hal === 0) { if (modelHazir(q.id, KAR.C.R, q.o.uzak ? 1 : 0)) q.hal = 1; }
    else if (q.hal === 1) { kullan(q.id, q.o.uzak ? 1 : 0); q.c = new Cekim(q.id, q.o); q.hal = 2; }
    else if (q.hal === 2) { q.hal = 9; const ileri = () => { q.hal = 3; }; derle(q.c).then(ileri, ileri); }
    else if (q.hal === 3) { q.hal = 9; ciz(q.c, EN, BOY, .62).then(b => { q.c?.sil(); q.c = null; if (is === q) is = null; const t = document.createElement('canvas'); t.width = EN; t.height = BOY; t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer, 0, EN * BOY * 4), EN, BOY), 0, 0); t.toBlob(B => { buf = b; const a = B ? URL.createObjectURL(B) : t.toDataURL('image/jpeg', .9); TUT.set(q.k, a); bitir(a); }, 'image/webp', .9); }).catch(e => bitir(null, e)); }
  } catch (e) { console.warn('araba resmi ' + q.id, e); bitir(null, e); }
}
let goz = null; const IST = new WeakMap(); // ekrana giren kutular
export const RESIM = {
  al(id, o = {}) {
    ac(); if (KAR.C.mob && !o.benim && o.uzak === undefined) o = { ...o, uzak: 1 }; const k = anahtar(id, o), v = TUT.get(k); if (v) return Promise.resolve(v); if (!SPECS[id]) return Promise.reject(new Error('araba yok'));
    let q = is?.k === k ? is : SIRA.find(s => s.k === k); return new Promise((c, r) => { if (!q) { q = { k, id, o, L: [], hal: 0 }; const i = o.once ? SIRA.findIndex(s => !s.o.once) : -1; if (i >= 0) SIRA.splice(i, 0, q); else SIRA.push(q); } q.L.push([c, r]); });
  },
  var(id, o = {}) { if (KAR.C.mob && !o.benim && o.uzak === undefined) o = { ...o, uzak: 1 }; return TUT.get(anahtar(id, o)) || ''; },
  koy(img, id, o = {}) {
    const v = this.var(id, o); if (v) { img.src = v; img.classList.add('var'); return; } const yap = () => { const c = { ...o, once: 1 }; this.al(id, c).then(a => { img.src = a; img.classList.add('var'); }, () => { }); };
    if (typeof IntersectionObserver === 'undefined') return yap(); goz ||= new IntersectionObserver(L => { for (const e of L) { const f = IST.get(e.target); if (!e.isIntersecting || !f) continue; IST.delete(e.target); goz.unobserve(e.target); f(); } }, { rootMargin: '60px' }); IST.set(img, yap); goz.observe(img);
  },
  hazirla() { ac(); }, // stüdyoyu önceden kurar (boş bir anda çağırın)
  bosalt() { for (let i = SIRA.length - 1; i >= 0; i--) if (SIRA[i].o.once) for (const f of SIRA.splice(i, 1)[0].L) f[1](new Error('vazgeçildi')); }, // telefon kapandı: listenin bekleyen resimleri düşer
  canli(tuval, id, o = {}) {
    ac(); canli?.sil(); const g = tuval.getContext('2d'), c = canli = {
      id, o: { ...o }, c: null, a: .62, h: .3, t: 0, no: 0, bek: 0, hal: 0, el: 0,
      renk(r) { this.o.renk = r; this.c?.v.setColor(r); this.t = 1; }, cevir(r) { this.a += r; this.el = 2.5; this.t = 1; },
      sil() { const c = this.c; this.c = null; if (canli === this) canli = null; this.bitti = 1; if (c) this.der ? this.der.then(() => c.sil()) : c.sil(); }, // derlenirken silinmez
      _kare(dt) {
        this.no++; if (this.hal === 0) { if (modelHazir(id, KAR.C.R)) this.hal = 1; return; } if (this.hal === 1) { kullan(id, 0); try { this.c = new Cekim(id, this.o); } catch (e) { console.warn('canlı resim', e); this.sil(); return; } this.hal = 2; return; }
        if (this.hal === 2) { this.hal = 9; const ileri = () => { this.hal = 3; this.der = null; }; this.der = derle(this.c).then(ileri, ileri); return; } if (this.hal !== 3) return;
        if (this.el > 0) this.el -= dt; else this.a += this.h * dt; this.t += dt; const pr = min(devicePixelRatio || 1, 2), w = min(KAR.C.mob ? 720 : 880, Math.round(tuval.clientWidth * pr)) & ~3, h = Math.round(w * (tuval.clientHeight / (tuval.clientWidth || 1))) & ~1; if (this.bek || this.t < 1 / 32 || w < 60 || h < 40) return; this.t = 0; this.bek = 1;
        ciz(this.c, w, h, this.a, 1).then(b => { this.bek = 0; if (this.bitti) return; if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; } g.putImageData(new ImageData(new Uint8ClampedArray(b.buffer, 0, w * h * 4), w, h), 0, 0); buf = b; if (!this.gor) { this.gor = 1; tuval.classList.add('var'); } }, () => { this.bek = 0; });
      },
    }; return c;
  },
};
