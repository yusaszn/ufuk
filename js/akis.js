/* AKIŞ: sürerken takılma olmasın. İlk kez görünen bir şey (yeni gölgelendirici, büyük doku) hazır olana kadar çizilmez, hazırlığı arkada ve
   karelere bölünerek yapılır; hazır olduğu karede belirir. Oyuncunun kendi arabası ve bedeni beklemez.
     AKIS.kur({ R, post, scene, cam, muaf })  main.js bir kez            AKIS.kare()        karenin başında
     AKIS.derle(nesne, cam, sahne) -> söz     gölgelendiricileri tek tek, karelere bölerek derler (C.derle buraya gelir)
     AKIS.sira(function* () { ...; yield; ... }, ad) -> söz              uzun işi karelere böler (kare başına birkaç ms)
     AKIS.doku(doku) -> söz                   büyük dokuyu şerit şerit yükler (kare başına bayt payı)
     AKIS.cevre(pm, sahne, hedef)             çevre dokusunu hep aynı hedefe yazar: doku nesnesi değişmezse malzemeler yeniden aranmaz
     nesne.userData.hemen = 1                 bu ağ hiç bekletilmez
   Kural (yeni dosyalar için): sahneye koymadan önce C.derle(nesne) bekle; 512 pikselden büyük tuval dokusunu AKIS.doku ile yükle; 5 ms'den uzun
   kurulum AKIS.sira ile bölünür; çalışırken ışık ekleme/çıkarma, scene.environment ve scene.fog nesnesini değiştirme (bütün malzemeler yeniden aranır); CSS'te :has([style...]) yazma (her stil yazımı bütün sayfayı
   yeniden hesaplatır), tuvale yazıda yazı tipinde olmayan simge kullanma (ilk seferde sistem yazı tiplerini tarar). */
import * as THREE from '../lib/three.module.min.js';
const now = () => performance.now(), MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'lightMap', 'bumpMap', 'clearcoatNormalMap', 'transmissionMap'];
const YK = new Map(), yazi = s => { let i = YK.get(s); if (i === undefined) YK.set(s, i = YK.size); return i; }; // uzun metin -> kısa numara
let R = null, P = null, gl = null, post = null, sahne = null, kam = null, muaf = () => false, yak = null, mob = false;
const E = [], son = new WeakMap(); let taze = null, erte = null; // E: yenilenen büyük dokular
const hz = new Set(), bek = new Map(), Q = [], D = [], IS = []; let dS = new WeakMap(), AC = new WeakSet(); // hz: hazır gölgelendirici imzaları, bek: sıradakiler (imza -> iş), Q: derleme sırası, D: doku sırası, IS: bölünmüş işler
const bitOf = (o, m) => 1 << ((o.isInstancedMesh ? 1 : 0) | (o.isSkinnedMesh ? 2 : 0) | (o.instanceColor ? 4 : 0) | m.side << 3);
// malzemenin hangi gölgelendirici programını isteyeceğinin kısa imzası (three'nin kendi anahtarına yakın; tutmazsa yalnız birkaç kare geç belirir)
function imza(m, o, g, golge, yuz = m.side) {
  let k = (golge ? 'G' : '') + m.type + yazi(m.customProgramCacheKey()) + (m.isShaderMaterial ? ',' + yazi(m.vertexShader) + ',' + yazi(m.fragmentShader) : '') + (m.defines ? yazi(JSON.stringify(m.defines)) : '') + '|' + yuz + (m.transparent ? 1 : 0) + (m.blending === 1 ? 1 : 0) + (m.alphaTest > 0 ? 1 : 0) + (m.vertexColors ? 1 : 0) + (m.fog ? 1 : 0) + (m.flatShading ? 1 : 0) + (m.premultipliedAlpha ? 1 : 0) + (m.dithering ? 1 : 0) + (m.sizeAttenuation ? 1 : 0) + (m.wireframe ? 1 : 0) + (m.clearcoat > 0 ? 1 : 0) + (m.transmission > 0 ? 1 : 0) + (m.sheen > 0 ? 1 : 0) + '|';
  for (const a of MAPS) { const t = m[a]; k += t ? 1 + (t.channel | 0) : 0; } const A = g?.attributes || {}; if (m.envMap) k += 'e' + m.envMap.mapping;
  return k + '|' + (o.isInstancedMesh ? 1 : 0) + (o.isSkinnedMesh ? 1 : 0) + (o.instanceColor ? 1 : 0) + (o.isSprite ? 1 : 0) + (o.isPoints ? 1 : 0) + (A.tangent ? 1 : 0) + (m.vertexColors && A.color?.itemSize === 4 ? 1 : 0) + (g?.morphAttributes?.position ? 1 : 0);
}
const boyut = t => { const i = t.image; return i ? i.data?.byteLength || (i.width || 0) * (i.height || 0) * 4 : 0; };
const boyut0 = t => t ? boyut(t) : 0;
// ekran kartına henüz gitmemiş büyük doku (pay: bundan küçüğü o karede gider)
function eksikDoku(m, p) { const bak = t => t?.isTexture && t.version > 0 && !t.isRenderTargetTexture && !t.isCubeTexture && !t.isCompressedTexture && !t.isVideoTexture && !t.isData3DTexture && !t.isDataArrayTexture && (dS.has(t) ? !dS.get(t).ok : P.get(t).__version !== t.version && boyut(t) > 262144); for (const a of MAPS) if (bak(m[a])) return m[a]; const u = p.uniforms || m.uniforms; if (u) for (const a in u) { const v = u[a]?.value; if (v?.isTexture && bak(v)) return v; } return null; }
// Pencere boyunu sormak tarayıcıya sayfa düzenini o an yeniden hesaplatır; göstergeler her karede değiştiği için telefonda karede 5-6 ms yiyordu.
// Boy yalnız pencere değişince (ve arada bir karenin başında) okunur, soranlar saklanan değeri alır.
const EK = { w: 0, h: 0, oku: null };
try {
  const a = Object.getOwnPropertyDescriptor(window, 'innerWidth'), b = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  if (a?.get && b?.get && a.configurable && b.configurable) { const oku = EK.oku = () => { EK.w = a.get.call(window); EK.h = b.get.call(window); }; oku(); for (const n of ['resize', 'orientationchange', 'pageshow', 'fullscreenchange']) addEventListener(n, oku, true); window.visualViewport?.addEventListener('resize', oku); Object.defineProperty(window, 'innerWidth', { configurable: true, enumerable: true, get: () => EK.w, set: a.set && (v => a.set.call(window, v)) }); Object.defineProperty(window, 'innerHeight', { configurable: true, enumerable: true, get: () => EK.h, set: b.set && (v => b.set.call(window, v)) }); }
} catch { }
// Üstteki kısa bildirim açıkken bazı kutular gizlenir. Bunu :has(#toast[style*=...]) ile soran kural yüzünden göstergedeki her stil yazımı bütün sayfanın
// stilini baştan hesaplatıyordu (telefonda karede 10 ms). Aynı bilgi artık #hud.tst sınıfıyla veriliyor.
function bildirim() { const t = document.getElementById('toast'), h = document.getElementById('hud'); if (!t || !h) return; const f = () => { const a = t.style.opacity === '1'; if (h.classList.contains('tst') !== a) h.classList.toggle('tst', a); }; f(); new MutationObserver(f).observe(t, { attributes: true, attributeFilter: ['style'] }); }
export const AKIS = {
  on: 0, serbest: 1, sf: 0, kul: 0, n: { der: 0, doku: 0, atla: 0, gec: 0, ms: 0 }, BUT: 3, _f: 0, _e: 0,
  kur(o) {
    ({ R, post, scene: sahne, cam: kam } = o); if (o.muaf) muaf = o.muaf; this.isit = o.isit; this.oyunda = o.oyunda || (() => false); bildirim(); P = R.properties; gl = R.getContext(); mob = !!o.mob; if (!P?.get || !gl.texSubImage2D) return; this.BUT = mob ? 3 : 4;
    const rbd = R.renderBufferDirect, self = this;
    R.renderBufferDirect = function (c, s, g, m, ob, gr) { // bilinen malzeme: tek bakış, olduğu gibi çizim
      if (!self.on || s !== null && s !== sahne) return rbd(c, s, g, m, ob, gr); const p = P.get(m); if (p.ak & bitOf(ob, m) && (p.akV === m.version || m.transparent && !m.forceSinglePass)) { if (s === null && m.map && m.map !== p.akM) { /* gölge malzemesi ortak: resmi her çizimde değişir */ if (!self.serbest && !muaf(ob)) { const d = eksikDoku(m, p); if (d) { self.doku(d); return; } } p.akM = m.map; } return rbd(c, s, g, m, ob, gr); }
      if (self.yeni(s, g, m, ob, p)) { const t = now(); rbd(c, s, g, m, ob, gr); self.kul += now() - t; p.ak |= bitOf(ob, m); p.akV = m.version; } };
    // doku yüklemesini araya girip şeritlere böl: three yerini ayırır, pikseller sonraki karelerde gider
    const ts = gl.texSubImage2D.bind(gl), gm = gl.generateMipmap.bind(gl), ps = gl.pixelStorei.bind(gl); this._gl = { ts, gm, ps };
    const td = gl.texStorage2D.bind(gl), dt = gl.deleteTexture.bind(gl); gl.texStorage2D = (...a) => { taze = a[0] === gl.TEXTURE_2D ? gl.getParameter(gl.TEXTURE_BINDING_2D) : null; td(...a); }; gl.deleteTexture = h => { for (let i = E.length; i--;) if (E[i].h === h) E.splice(i, 1); dt(h); };
    gl.texSubImage2D = (...a) => { if (yak && a[0] === gl.TEXTURE_2D && a[1] === 0) { taze = null; return void yak.L.push(a); } erte = null; if (a[0] !== gl.TEXTURE_2D || a[1] !== 0 || !self.ertele(a)) ts(...a); if (a[1] === 0) taze = null; }; gl.generateMipmap = h => { if (yak && yak.L.length) yak.mip = 1; else if (erte && h === gl.TEXTURE_2D) { erte.mip = 1; erte = null; } else gm(h); }; gl.pixelStorei = (a, b) => { if (yak) yak.ps.set(a, b); ps(a, b); };
    this.serit = this.dene(); const ca = R.compileAsync; this._ca = ca; R.compileAsync = (ob, c, s = null) => this.on && !this.serbest ? this.derle(ob, c, s) : ca(ob, c, s); this.on = 1;
    R.domElement.addEventListener('webglcontextlost', () => { this.serbest = 1; this.sf = 0; }); R.domElement.addEventListener('webglcontextrestored', () => { P = R.properties; hz.clear(); bek.clear(); for (const e of Q.splice(0)) e.bit?.(); for (const s of D.splice(0)) { s.ok = 1; s.r(s.t); } E.length = 0; dS = new WeakMap(); AC = new WeakSet(); taze = erte = null; this._pb = 0; this.serbest = 1; this.sf = 0; }); // ekran kartı bağlamı düşüp gelirse her şey baştan yüklenir: o sırada hiçbir şey bekletilmez
  },
  // tuvalin bir bölümünü yüklemek bu tarayıcıda doğru çalışıyor mu (ters çevirme her yerde aynı değil): 1x4 deneme, açılışta bir kez
  dene() { try { const { ts, ps } = this._gl, c = document.createElement('canvas'); c.width = 1; c.height = 4; const x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < 4; i++) { x.fillStyle = `rgb(${40 + i * 60},0,0)`; x.fillRect(0, i, 1, 1); } const t = gl.createTexture(), f = gl.createFramebuffer(), b = gl.getParameter(gl.TEXTURE_BINDING_2D), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 4); ps(gl.UNPACK_FLIP_Y_WEBGL, true); ps(gl.UNPACK_ALIGNMENT, 4); for (const y of [0, 2]) { ps(gl.UNPACK_SKIP_ROWS, y); ts(gl.TEXTURE_2D, 0, 0, y, 1, 2, gl.RGBA, gl.UNSIGNED_BYTE, c); } ps(gl.UNPACK_SKIP_ROWS, 0); ps(gl.UNPACK_FLIP_Y_WEBGL, false); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const d = new Uint8Array(16); gl.readPixels(0, 0, 1, 4, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindTexture(gl.TEXTURE_2D, b); gl.deleteFramebuffer(f); gl.deleteTexture(t); return [220, 160, 100, 40].every((v, i) => Math.abs(d[i * 4] - v) < 4); } catch { return false; } },
  // ilk kez çizilecek malzeme. true: şimdi çiz, false: bu karede atla
  yeni(s, g, m, ob, p) {
    if (this.serbest || p.ak & bitOf(ob, m)) { hz.add(imza(m, ob, g, s === null)); return true; } /* zaten görünen bir şeyin malzemesi değişti: kaybolup gelmesin, olduğu gibi çizilir */ if (ob.userData.hemen || muaf(ob)) return true; const golge = s === null, k = imza(m, ob, g, golge);
    if (!hz.has(k)) { const b = bek.get(k); this.n.atla++; if (b) { b.gor = this._f; return false; } const cp = p.currentProgram, e = { k, m, ob, g, yuz: m.side, s, golge, fog: golge ? null : s.fog, env: golge ? null : s.environment, t: now(), gor: this._f }; if (cp && (p.__version === undefined || p.__version === m.version)) e.p = cp; bek.set(k, e); Q.push(e); return false; }
    if (!golge && !p.uniforms && m.userData.patched && boyut0(m.map) > 3e6) { const h = 'H' + m.uuid; if (!hz.has(h)) { if (!bek.has(h)) { const e = { k: h, m, ob, g, yuz: m.side, s, golge: false, fog: s.fog, env: s.environment, t: now(), gor: 1e9 }; bek.set(h, e); Q.push(e); } this.n.atla++; return false; } } /* ek dokuları (araba maskesi) malzeme bir kez kurulunca belli olur */
    const d = eksikDoku(m, p); if (d) { this.doku(d); this.n.atla++; return false; } if (this.kul > this.BUT) { this.n.gec++; return false; } return true;
  },
  ac(cp) { if (!cp || AC.has(cp)) return; AC.add(cp); try { cp.getUniforms(); cp.getAttributes(); } catch { } },
  // tek malzemeyi derlemeye gönder; nesnenin kendisi değil, yalnız o malzemeyi taşıyan gölgesi gezilir
  bas(e) {
    const m = e.m, T = R.getRenderTarget(), o = Object.create(e.ob, { material: { value: m, writable: true }, geometry: { value: e.g || e.ob.geometry }, traverse: { value(f) { f(this); } }, traverseVisible: { value() { } } }), s = e.golge ? sahne : e.s, f = s.fog, en = s.environment, sd = m.side, fs = m.forceSinglePass, t = now();
    try { R.setRenderTarget(e.T || post.rt); s.fog = e.fog; s.environment = e.env; m.side = e.yuz; m.forceSinglePass = true; R.compile(o, e.c || kam, s); e.p = P.get(m).currentProgram; } catch { e.p = null; } finally { s.fog = f; s.environment = en; m.side = sd; m.forceSinglePass = fs; R.setRenderTarget(T); } if (!e.p) e.yok = 1; this.n.der++; return e.ms = now() - t;
  },
  durum() { return { der: Q.length, doku: D.length, is: IS.length, hazir: hz.size, serit: this.serit, serbest: this.serbest, ilk: Q.slice(0, 4).map(e => e.k) }; },
  bitti(e) { if (e.k) { if (bek.get(e.k) === e) bek.delete(e.k); hz.add(e.k); } e.bit?.(); },
  kare() {
    if (!(++this._e % 30)) EK.oku?.(); if (!this.on) return; this._f++; this.kul = 0; if (this.serbest) { if (!document.getElementById('load') && ++this.sf > 60) { this.serbest = 0; try { this.isit?.(); } catch (e) { console.warn('akış', e); } } return; } const t0 = now(), but = mob ? 5 : 4; let u = 0, w = 0;
    for (let i = 0; i < Q.length; i++) { const e = Q[i]; if (!e.p && !e.yok) continue; let ok = e.yok; try { ok ||= e.p.isReady(); } catch { ok = 1; } if (!ok && t0 - e.t < 6000) continue; if (!e.yok && !AC.has(e.p)) { if (this._f - (e.hf ??= this._f) < 3) continue; /* sürücü bağlamadan sonra da biraz çalışıyor */ if (u) continue; u = 1; this.ac(e.p); } Q.splice(i--, 1); this.bitti(e); } // bağlanan program: tek tek açılır
    for (let i = 0; i < Q.length && now() - t0 < but * .5; i++) { const e = Q[i]; if (e.p || e.yok) continue; if (e.k && hz.has(e.k)) { Q.splice(i--, 1); this.bitti(e); continue; } if (this._f - e.gor > 90) { Q.splice(i--, 1); bek.delete(e.k); continue; } this.bas(e); if (++w > 2) break; }
    if (D.length && now() - t0 < but) this.dokuAdim(D[0]); else if (E.length && now() - t0 < but) this.erteAdim(E[0]); while (IS.length && now() - t0 < but) { const j = IS[0]; let r; try { r = j.it.next(); } catch (h) { IS.shift(); j.h(h); continue; } if (r.done) { IS.shift(); j.r(r.value); } } this.n.ms = Math.max(this.n.ms, now() - t0);
  },
  sira(f, ad) { const it = f(); if (!this.on || this.serbest) { let r; while (!(r = it.next()).done); return Promise.resolve(r.value); } return new Promise((r, h) => IS.push({ it, r, h, ad })); },
  // C.derle yolu: nesnenin bütün malzemeleri tek tek sıraya girer
  derle(ob, c, s) {
    if (s !== sahne) return this._ca(ob, c, s); const L = [], G = new Set(), T = R.getRenderTarget(), fog = s.fog, env = s.environment; // çağıran sisi ve çevreyi geçici kapatmış olabilir
    ob.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const yuz of m.transparent && m.side === 2 && !m.forceSinglePass ? [1, 0] : [m.side]) { const golge = !!(m.isMeshDepthMaterial || m.isMeshDistanceMaterial), k = golge || fog ? imza(m, o, o.geometry, golge, yuz) : ''; if (k ? hz.has(k) || G.has(k) : 0) continue; G.add(k); L.push({ k, m, ob: o, g: o.geometry, yuz, s, c, T, golge, fog, env, t: now(), gor: 1e9 }); } });
    if (!L.length) return Promise.resolve(ob); return new Promise(r => { let n = L.length; for (const e of L) { e.bit = () => { if (!--n) r(ob); }; Q.push(e); } });
  },
  doku(t) { let s = dS.get(t); if (s && s.v === t.version) return s.s; s = { t, v: t.version }; s.s = new Promise(r => { s.r = r; }); dS.set(t, s); if (!this.on || this.serbest) { try { R.initTexture(t); } catch { } s.ok = 1; s.r(t); return s.s; } D.push(s); return s.s; },
  // zaten kartta duran büyük dokunun yenilenmesi (tabela atlası, avlu haritası): eskisi görünürken yenisi şeritlerle üstüne yazılır. true: ertelendi
  ertele(a) {
    if (!this.on || this.serbest || !this.serit || a[2] || a[3] || !this.oyunda()) return false; const el = a.length === 7, src = a[a.length - 1], w = el ? src?.width : a[4], h = el ? src?.height : a[5], by = el ? w * h * 4 : src?.byteLength; if (!(by > 1e6) || el && !src.getContext || !el && (a.length !== 9 || src.length % (w * h))) return false;
    const T = gl.getParameter(gl.TEXTURE_BINDING_2D), t = now(), so = son.get(T); if (!T || T === taze) return false; son.set(T, t); if (so && t - so < 700 && !E.some(e => e.h === T)) return false; /* sürekli oynayan doku (ekran, pano) olduğu gibi gider */ const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL); if (!el && flip) return false;
    let e = E.find(e => e.h === T); if (e) { e.a = a; e.yine = e.y > 0; } else E.push(e = { h: T, a, y: 0, mip: 0, ps: [gl.UNPACK_FLIP_Y_WEBGL, flip, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), gl.UNPACK_ALIGNMENT, gl.getParameter(gl.UNPACK_ALIGNMENT), gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL)] }); erte = e; this.n.ert = (this.n.ert || 0) + 1; return true;
  },
  erteAdim(e) {
    const { ts, gm, ps } = this._gl, a = e.a, el = a.length === 7, src = a[a.length - 1], w = el ? src.width : a[4], h = el ? src.height : a[5], b = el ? 4 : src.byteLength / (w * h), n = Math.min(Math.max(8, Math.floor((mob ? 524288 : 2097152) / (w * b))), h - e.y);
    try { R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D, e.h); for (let i = 0; i < 8; i += 2) ps(e.ps[i], e.ps[i + 1]); if (el) { ps(gl.UNPACK_SKIP_ROWS, e.y); ts(a[0], 0, 0, e.y, w, n, a[4], a[5], src); ps(gl.UNPACK_SKIP_ROWS, 0); } else ts(a[0], 0, 0, e.y, w, n, a[6], a[7], src, e.y * w * (src.length / (w * h))); if ((e.y += n) >= h) { if (e.mip) gm(gl.TEXTURE_2D); if (e.yine) { e.yine = 0; e.y = 0; } else E.splice(E.indexOf(e), 1); } R.state.unbindTexture(); ps(gl.UNPACK_FLIP_Y_WEBGL, false); ps(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } catch (x) { console.warn('akış yenileme', x); E.splice(E.indexOf(e), 1); }
  },
  dokuAdim(s) {
    const t = s.t, { ts, gm, ps } = this._gl; this.n.doku++; try {
      if (!s.L) { const im = t.image; if (im?.decode && !s.dc) { s.dc = 1; s.bk = 1; im.decode().catch(() => { }).then(() => { s.bk = 0; }); } if (s.bk) { D.push(D.shift()); return; } if (!this.serit || !(im?.getContext || im?.data && !t.flipY)) { R.initTexture(t); D.shift(); s.ok = 1; s.r(t); return; }
        yak = { L: [], ps: new Map(), mip: 0 }; let Y; try { R.initTexture(t); } finally { Y = yak; yak = null; } s.L = Y.L; s.ps = Y.ps; s.mip = Y.mip; s.y = 0; if (!Y.L.length) { D.shift(); s.ok = 1; s.r(t); } return; } // bu karede yalnız yer ayrıldı
      const w = t.image.width, h = t.image.height, ad = t.image.data ? t.image.data.BYTES_PER_ELEMENT * Math.round(t.image.data.length / (w * h)) : 4, sat = Math.max(8, Math.floor((mob ? 524288 : 2097152) / (w * ad))), n = Math.min(sat, h - s.y); R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D, P.get(t).__webglTexture); for (const [a, b] of s.ps) ps(a, b);
      for (const a of s.L) { const el = a.length === 7, f = el ? a[4] : a[6], ty = el ? a[5] : a[7], src = el ? a[6] : a[8]; if (el) { ps(gl.UNPACK_SKIP_ROWS, s.y); ts(a[0], 0, 0, s.y, w, n, f, ty, src); ps(gl.UNPACK_SKIP_ROWS, 0); } else ts(a[0], 0, 0, s.y, w, n, f, ty, src, s.y * w * Math.round(src.length / (w * h))); }
      s.y += n; if (s.y >= h) { if (s.mip) gm(gl.TEXTURE_2D); D.shift(); s.ok = 1; s.r(t); } R.state.unbindTexture(); ps(gl.UNPACK_FLIP_Y_WEBGL, false); ps(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    } catch (e) { yak = null; console.warn('akış dokusu', e); D.shift(); s.ok = 1; s.r(t); t.needsUpdate = true; }
  },
  // çevre ışıması (PMREM) her seferinde yeni doku açmasın: aynı hedefe yazılır, geçici malzemenin programı elde tutulur
  cevre(pm, S, eski) {
    if (!this._pb) S.onBeforeRender = z => { const M = z.info?.programs?.find(p => p.name === 'PMREM.Background'); if (M) { M.usedTimes++; this._pb = 1; S.onBeforeRender = () => { }; } }; const al = pm._allocateTargets; if (eski && al && pm._pingPongRenderTarget) pm._allocateTargets = () => eski; let r; try { r = pm.fromScene(S, 0, .1, 200); } finally { if (Object.hasOwn(pm, '_allocateTargets')) delete pm._allocateTargets; }
    return r;
  }
};
// ---------- kamera engeli: arabayla kamera arasındaki kutular ----------
// Hücredeki yüzlerce parça her karede altı kez geziliyordu (telefonda karenin sekizde biri). Aynı hesap, önce kaba kutu elemesiyle ve düz dizide.
let kL = null, kN = -1, kA = new Float64Array(0), kS = 0, kF = 0;
export function engel(L, gx, gz, cx, cz, cy) { // -> 1: açık, yoksa kameranın yaklaşacağı pay
  if (!L) return 1; if (L !== kL || L.length !== kN || ++kF > 240) { kL = L; kN = L.length; kF = 0; if (kA.length < kN * 7) kA = new Float64Array(kN * 7 + 350); let n = 0; for (const o of L) { if (o.rail || o.tree || o.t !== 0) continue; kA[n] = o.x; kA[n + 1] = o.z; kA[n + 2] = o.c; kA[n + 3] = o.s; kA[n + 4] = o.hx + .4; kA[n + 5] = o.hz + .4; kA[n + 6] = o.y1; n += 7; } kS = n; }
  const A = kA, mx = (gx + cx) / 2, mz = (gz + cz) / 2, rx = Math.abs(cx - gx) / 2, rz = Math.abs(cz - gz) / 2; let en = 7;
  for (let i = 0; i < kS; i += 7) { const r = A[i + 4] + A[i + 5]; if (Math.abs(A[i] - mx) > rx + r || Math.abs(A[i + 1] - mz) > rz + r || cy > A[i + 6]) continue;
    for (let q = 1; q < en; q++) { const t = q / 6, dx = gx + (cx - gx) * t - A[i], dz = gz + (cz - gz) * t - A[i + 1]; if (Math.abs(dx * A[i + 2] - dz * A[i + 3]) < A[i + 4] && Math.abs(dx * A[i + 3] + dz * A[i + 2]) < A[i + 5]) { en = q; break; } } if (en === 1) break; }
  return en < 7 ? Math.max(.25, en / 6 - .2) : 1;
}
