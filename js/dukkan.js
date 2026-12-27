/* DÜKKÂNLAR: galeri, modifiyeci, berber, giyim, oto yıkama. Haritada simge, yerde durma alanı, E düğmesi, yakınken kurulan model.
   Dosyanızın üst düzeyinde (js/galeri.js gibi; kariyer.js açılışta yükler):

     import { DUKKAN } from './dukkan.js';
     DUKKAN.push({
       id: 'berber1', tip: 'berber', ad: 'Köşe Berber', harita: 'izmit',       // tip: galeri | modifiye | berber | giyim | yikama | market | silah     harita: izmit | ada
       x: 350, z: -2008, yaw: 1.57,        // arsanın ORTASI (dünya, m) ve ön cephenin baktığı yön (yola doğru): yön = (sin yaw, cos yaw)
       en: 8, derin: 10,                   // arsa boyu: en = yerel x, derin = yerel z. İçinde ağaç, lamba, sokak eşyası çıkmaz. alan: [[x0, z0, x1, z1]] ek yerel boşluklar (giriş yolu)
       kapi: { x: 0, z: 5.6 },             // YEREL metre: +z ön cephe (yola doğru), +x yan. Yürüyenin durduğu yer
       dur: { x: 0, z: 0, a: Math.PI },    // isteğe bağlı, YEREL: arabanın durduğu yer, a = yaw'a eklenen açı (Math.PI: burnu dükkâna). Verilmezse 'araba' için kapı önü, ötekiler için yol kenarı
       gir: 'yaya',                        // 'araba' içeri arabayla (galeri avlusu, modifiyeci), 'yaya' yürüyerek (arabada "Arabadan in" çıkar), 'ikisi' yol kenarından arabayla da
       yazi: 'Berbere gir',                // isteğe bağlı düğme yazısı      acik: () => '' | 'neden giremez'      halka: false → yerde çizgi yok
       kur(yer) { ... return grup; },      // model, YEREL eksende (orta nokta 0,0,0, zemin y = 0, ön +z). Yakınlaşınca çağrılır, uzaklaşınca silinir
       ac(o) { KAR.ac('berber', o) },      // düğmeye basılınca. o = { d, yer, araba: arabayla mı }
       yaninda(p, yurur, yer) { },         // isteğe bağlı: her kare (60 m içinde); p oyuncunun yeri. { yazi, alt, id, o } dönerse düğme çıkar, basılınca ac({ d, yer, araba, ...o })
     });

   kur(yer): bir THREE nesnesi, ya da { g, kare(dt), sil() }, ya da üreteç (function*): her yield en çok 10 ms sürsün, sonunda return eder.
     yer: { W, C, KAR, d, x, y, z, yaw, mob, n(lx, lz) → { x, z } dünya, zemin(lx, lz) → yerel yükseklik,
            kutu(lx, lz, hx, hz, y0, y1, açı) çarpışma kutusu (yarım boylar; y0, y1 yerel), silindir(lx, lz, r, y0, y1), levha(yazı, { en, boy, renk, yazi }) ışıklı tabela }
     Gerçek ışık eklemeyin (gece için emissive). Malzeme ve geometri silinir; ortak kullanılanlara userData.ortak = 1 yazın. Taban en çok 5 cm yüksek olsun, yoksa yerdeki çizgi altında kalır.

   DK.en_yakin('berber') → { d, m } en yakın dükkân ve uzaklığı      DK.hepsi('berber') uzaklığa göre sıralı [{ d, m }]      DK.rota(d) yol tarifi verir      DK.git(d) ışınlanır
   DK.bul('berber1') → dükkân      DK.kurulu('berber1') → { g, yer } ya da null      DK.yakin → şu an içinde durulan dükkân ya da null
   TIP[tip] → { ad, renk, gir, ikon (24x24 svg path) }
   Arsa seçimi: node S/kariyer/arsa.mjs izmit X Z YARIÇAP EN DERIN  (boş arsaları x, z, yaw ile yazar) ve  node S/kariyer/arsa.mjs denetle  (bütün DUKKAN kayıtlarını denetler)
   Oyunda: __ufuk.DK.denetle() → [{ id, sorun }]      ?dukkan=test  her iki haritada başlangıcın yanında deneme dükkânı */
import { THREE, U, canvas, tex, std } from './gfx.js';
import { CITY } from './world.js';
import { KAR } from './kariyer.js';
import { isaret } from './yol-doku.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const DUKKAN = [];
export const TIP = {
  galeri: { ad: 'Araba galerisi', renk: '#4da3ff', gir: 'Galeriye gir', ikon: 'M3 16v-4l2.500-1 2-4.500h9l2.500 4.500 2 1v4h-2.200a2.300 2.300 0 0 1-4.600 0H9.800a2.300 2.300 0 0 1-4.600 0zM8.600 8.200 7.400 11h9.400l-1.300-2.800z' },
  modifiye: { ad: 'Modifiyeci', renk: '#b98bff', gir: 'Modifiyeciye gir', ikon: 'M20.500 7.200a5 5 0 0 1-6.700 5.600l-6.300 7a2.300 2.300 0 0 1-3.300-3.300l7-6.300a5 5 0 0 1 5.600-6.700l-2.900 2.900.6 2.300 2.300.6z' },
  berber: { ad: 'Berber', renk: '#ff6f91', gir: 'Berbere gir', ikon: 'M7 3l5.200 8.200L17 3l1.400 1.200-5 8.600 1.300 2a3.200 3.200 0 1 1-1.600 1L12 13.900l-1.100 1.900a3.200 3.200 0 1 1-1.600-1l1.300-2-5-8.600zM7.600 16.200a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm8.800 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z' },
  giyim: { ad: 'Giyim mağazası', renk: '#ffc94d', gir: 'Mağazaya gir', ikon: 'M8.500 4C9.200 5.600 10.400 6.400 12 6.400S14.800 5.600 15.500 4L21 7l-2 4-2-.8V20H7v-9.800L5 11 3 7z' },
  yikama: { ad: 'Oto yıkama', renk: '#4fd6f0', gir: 'Arabayı yıkat', ikon: 'M12 3c3.600 4.600 5.800 7.800 5.800 10.900a5.800 5.800 0 0 1-11.600 0C6.200 10.800 8.400 7.600 12 3z' },
  market: { ad: 'Market', renk: '#5fd07a', gir: 'Markete gir', ikon: 'M3 4h2.600l.7 2.500H21l-2.200 8H8.300L5.400 6 5 5.600H3zM9.500 16.500a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400zm7.500 0a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400z' },
  silah: { ad: 'Av bayii', renk: '#d9a066', gir: 'Dükkâna gir', ikon: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zm0 2.600a5.900 5.900 0 1 1 0 11.800 5.900 5.900 0 0 1 0-11.800zM12 9.600a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800z' } };
let D = [], AC = 0; const YOL = {}, yolu = t => YOL[t] ||= new Path2D(TIP[t].ikon.replace(/(\.\d)00/g, '$1'));
const donus = d => { d.s_ = sin(d.yaw); d.c_ = cos(d.yaw); d.en ||= 14; d.derin ||= 14; d.kapi ||= { x: 0, z: d.derin / 2 + 1 }; return d; }, dunya = (d, lx, lz) => ({ x: d.x + lx * d.c_ + lz * d.s_, z: d.z - lx * d.s_ + lz * d.c_ });
const icinde = (d, x, z, p = .8) => { const dx = x - d.x, dz = z - d.z; if (abs(dx) + abs(dz) > 120) return false; const lx = dx * d.c_ - dz * d.s_, lz = dx * d.s_ + dz * d.c_; if (abs(lx) < d.en / 2 + p && abs(lz) < d.derin / 2 + p) return true; if (d.alan) for (const [a, b, e, f] of d.alan) if (lx > a - p && lx < e + p && lz > b - p && lz < f + p) return true; return false; };
// ---------- arsa: yalnız seçilen haritanın dükkânları; dünya kurulunca, çizim başlamadan önce bir kez ----------
export function dukkanAc(W) {
  if (AC) return; AC = 1; if (typeof location !== 'undefined' && /[?&]dukkan=test\b/.test(location.search) && ['localhost', '127.0.0.1'].includes(location.hostname)) DUKKAN.push(...denemeler()); const m = W.izmit ? 'izmit' : 'ada', G = new Set(); D = DUKKAN.filter(d => { const k = d && d.harita === m && TIP[d.tip] && Number.isFinite(d.x) && Number.isFinite(d.z) && Number.isFinite(d.yaw) && !G.has(d.id); if (k) G.add(d.id); else if (d?.harita === m) console.warn('dükkân kaydı bozuk', d?.id); return k; }).map(donus);
  const eski = W.isAlani, ic = (x, z) => { for (const d of D) if (icinde(d, x, z)) return true; return false; }; W.isAlani0 = eski; if (!D.length) return; W.isAlani = (x, z) => ic(x, z) || !!eski?.(x, z);
  if (!W.izmit) { const N = Math.round(Math.sqrt(W.data.length / 4)), C = 4096 / (N - 1); for (const d of D) { const r = hypot(d.en, d.derin) / 2 + 12; for (let j = Math.floor((d.z - r + 2048) / C); j < (d.z + r + 2048) / C; j++) for (let i = Math.floor((d.x - r + 2048) / C); i < (d.x + r + 2048) / C; i++) if (ic(i * C - 2048, j * C - 2048)) W.data[(j * N + i) * 4 + 3] = 0; for (let a = -r; a <= r; a += 2) for (let b = -r; b <= r; b += 2) for (const o of W.cells[W.ci(d.x + a, d.z + b)] || []) if (o.t === 1 && ic(o.x, o.z)) { o.y0 = o.y1 = -1e6; } } for (const k of ['trees', 'rocks']) W[k] = W[k].filter(t => !ic(t.x, t.z)); return; }
  const deco = W.deco; W.deco = function (tx, tz) { const id = tz * this.TX + tx; if (this.decoT[id]) return this.decoT[id]; const cyl = this.addCyl; this.addCyl = (x, z, ...r) => ic(x, z) ? {} : cyl.call(this, x, z, ...r); try { const Q = deco.call(this, tx, tz); Q.trees = Q.trees.filter(t => !ic(t.x, t.z)); Q.lamps = Q.lamps.filter(t => !ic(t.x, t.z)); return Q; } finally { this.addCyl = cyl; } };
}
// İzmit: ray, tramvay ve yaya yolu üstünde mi (yol uzaklığı bunları saymaz)
const rayda = (W, x, z) => { const S = W.S, c = clamp((z - W.z0) / 16 | 0, 0, W.gz - 1) * W.gx + clamp((x - W.x0) / 16 | 0, 0, W.gx - 1); for (let p = W.cs[c]; p < W.cs[c + 1]; p++) { const q = W.ce[p], k = W.C[q]; if (k < 8 || W.K[q] === 2) continue; const o = q * 8, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1); if (hypot(S[o] + S[o + 2] * t - x, S[o + 1] + S[o + 3] * t - z) < (k === 10 || k === 11 ? 3.2 : k === 12 ? 2.5 : 1)) return k === 12 ? 'dere' : k > 9 ? 'ray' : 'yaya yolu'; } return ''; };
// arsa boş mu: '' ya da neden. o: { yol: yoldan en az uzaklık (1), egim: arsa içindeki en çok yükseklik farkı (.8) }
export function bosMu(W, x, z, yaw, en, derin, o = {}) {
  const d = donus({ x, z, yaw, en, derin }), nx = Math.ceil(en / 1.5), nz = Math.ceil(derin / 1.5), yol = o.yol ?? 1; let lo = 1e9, hi = -1e9; const y0 = W.izmit ? W.ground(x, z, W.h(x, z) + 2).y : W.ground(x, z).y;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const p = dunya(d, (i / nx - .5) * en, (j / nz - .5) * derin), X = p.x, Z = p.z, y = W.izmit ? W.ground(X, Z, W.h(X, Z) + 2).y : W.ground(X, Z).y; lo = min(lo, y); hi = max(hi, y); if (hi - lo > (o.egim ?? .8)) return 'eğim ' + (hi - lo).toFixed(1); if (W.waterY(X, Z) > y - .3) return 'su'; if (W.isAlani0?.(X, Z)) return 'yük sahası';
    if (W.izmit) { const tx = (X - W.x0) / 256 | 0, tz = (Z - W.z0) / 256 | 0; if (W.roadDist(X, Z) < yol) return 'yol'; const ry = rayda(W, X, Z); if (ry) return ry; W.bld(tx, tz); if (W.inBld(X, Z, tx, tz)) return 'bina'; }
    else if (W.inCity(X, Z)) { const a = abs(X - CITY.x0 - Math.round((X - CITY.x0) / CITY.p) * CITY.p), b = abs(Z - CITY.z0 - Math.round((Z - CITY.z0) / CITY.p) * CITY.p); if (min(a, b) < 7.1 + yol) return 'yol'; } else if (W.bil(W.roadD, X, Z) < yol) return 'yol';
    const L = W.cells[W.ci(X, Z)]; if (L) for (const b of L) { if (b.off || b.tree || b.duk || b.y1 < y0 + .3 || b.y0 > y0 + 6) continue; const dx = X - b.x, dz = Z - b.z; if (b.t === 0 ? abs(dx * b.c - dz * b.s) < b.hx + .5 && abs(dx * b.s + dz * b.c) < b.hz + .5 : b.t === 1 && b.r > .5 && dx * dx + dz * dz < b.r * b.r) return 'engel'; }
  } return '';
}
// verilen yerin çevresindeki boş arsalar, yakından uzağa: [{ x, z, yaw, yol: ön cepheden yola m, uz }]
export function arsaBul(W, x, z, R, en, derin, o = {}) {
  const A = [], ad = o.adim ?? 4, K = []; for (let b = -R; b <= R; b += ad) for (let a = -R; a <= R; a += ad) { const m = hypot(a, b); if (m <= R) K.push([m, x + a, z + b]); } K.sort((p, q) => p[0] - q[0]);
  for (const [uz, X, Z] of K) { if (A.some(q => hypot(q.x - X, q.z - Z) < (o.ara ?? 30))) continue; if (W.izmit) { const m = W.roadDist(X, Z); if (m < derin / 2 + 1 || m > derin / 2 + (o.uzak ?? 7)) continue; } const r = W.nearestRoad(X, Z, W.izmit ? q => W.C[q] >= (o.c0 ?? 2) && W.C[q] <= (o.c1 ?? 7) && !W.K[q] && W.ok[W.sa[q]] && W.ok[W.sb[q]] : undefined); if (!r) continue; const m = hypot(r.x - X, r.z - Z); if (m > derin / 2 + 16 || m < derin / 2 + 2) continue;
    const q = r.yaw + PI / 2, u = (r.x - X) * sin(q) + (r.z - Z) * cos(q) > 0 ? q : q + PI, yaw = atan2(sin(u), cos(u)); if (bosMu(W, X, Z, yaw, en, derin, o)) continue; const on = { x: X + sin(yaw) * (derin / 2 + 3), z: Z + cos(yaw) * (derin / 2 + 3) }; if (bosMu(W, on.x, on.z, yaw, min(en, 5), 3, { yol: -9, egim: 1.2 })) continue; A.push({ x: +X.toFixed(1), z: +Z.toFixed(1), yaw: +yaw.toFixed(3), yol: +(m - derin / 2).toFixed(1), uz: Math.round(uz) }); if (A.length >= (o.n ?? 8)) break; } return A;
}
// ---------- motor ----------
export const DK = {
  C: null, yakin: null, tus: null, t: 0, S: [],
  kur(C) {
    this.C = C; const M = C.ms(), W = C.W; this.S = D.map(d => {
      const y = this._y(d.x, d.z), n = (q, a) => { const p = dunya(d, q.x, q.z); return { ...p, yaw: d.yaw + a, y: this._y(p.x, p.z) }; }, kapi = n(d.kapi, 0); let dur; if (d.dur) dur = n(d.dur, d.dur.a || 0); else if (d.gir === 'araba') dur = n(d.kapi, PI); else { const p = dunya(d, 0, d.derin / 2 + 3), k = M?.kenar(p.x, p.z); dur = k && hypot(k.x - p.x, k.z - p.z) < 70 ? { x: k.x, z: k.z, y: k.y, yaw: k.yaw } : null; }
      return { d, y, kapi, dur, hedef: dur || kapi, m: 1e9, g: null, is: null, h: [], kutular: null };
    });
  },
  _y(x, z) { const W = this.C.W; return W.izmit ? W.ground(x, z, W.h(x, z) + 2).y : W.ground(x, z).y; },
  _p() { const y = this.C.yaya(); return y?.on ? y.pos : this.C.P.pos; },
  bul(id) { return D.find(d => d.id === id) || null; }, kurulu(id) { const q = this.S.find(s => s.d.id === id); return q?.g ? { g: q.g, yer: q.yer } : null; },
  hepsi(tip) { const p = this._p(); return this.S.filter(s => (!tip || s.d.tip === tip) && s.d.simge !== 0).map(s => ({ d: s.d, m: hypot(s.hedef.x - p.x, s.hedef.z - p.z) })).sort((a, b) => a.m - b.m); }, en_yakin(tip) { return this.hepsi(tip)[0] || null; },
  rota(d) { const s = this.S.find(q => q.d === d || q.d.id === d); if (!s) return false; this.C.hedef(s.hedef.x, s.hedef.z, s.d.ad); return true; }, git(d) { const s = this.S.find(q => q.d === d || q.d.id === d); if (s) this.C.isinla(s.hedef.x, s.hedef.z, s.hedef.yaw, s.hedef.y, s.d.ad); return !!s; },
  // ---------- her kare ----------
  kare(dt) {
    const C = this.C; if (!C || !this.S.length) return; const p = this._p(), R = C.mob ? 180 : 260; if ((this.t -= dt) < 0) { this.t = .25; for (const s of this.S) { const m = s.m = hypot(s.d.x - p.x, s.d.z - p.z); if (m < R && !s.g && !s.is) this._kur(s); else if (m > R * 1.35 && (s.g || s.is)) this._sil(s); if (m < 110 && !s.h.length) this._halka(s); else if (m > 150 && s.h.length) this._halkaSil(s); } }
    let son = performance.now() + 5; for (const s of this.S) { if (s.is && performance.now() < son) this._adim(s, son); if (s.kare && s.gor) try { s.kare(dt); } catch (e) { console.error('dükkân ' + s.d.id, e); s.kare = null; } }
    this.yakin = this.tus = null; const oyun = C.mode() === 'play' && !C.race.on; if (oyun !== this.oy) { this.oy = oyun; for (const s of this.S) for (const m of s.h) { if (!oyun) { m.giz = m.visible; m.visible = false; } else if (m.giz) m.visible = true; } } if (!oyun) return; /* dükkânın içindeyken yerdeki çizgi görünmez */ const y = C.yaya(), yur = !!y?.on; if (yur && y.is) return;
    for (const s of this.S) { if (s.m > 60 || !s.gor || !s.d.yaninda) continue; const q = s.d.yaninda(p, yur, this._yer(s)); if (q) { this.yakin = s.d; this.s_ = { s, inis: false, o: q.o }; this.tus = [q.yazi, q.alt, q.id]; return; } } // dükkânın önündeki eşya (galeride vitrin arabası)
    for (const s of this.S) { if (s.m > 90) continue; const d = s.d, g = d.gir || 'yaya', k = s.kapi, a = s.dur; let arac = false, ic = yur && g !== 'araba' && abs(p.y - k.y) < 2.5 && hypot(p.x - k.x, p.z - k.z) < 1.5; if (!ic && a && abs(p.y - a.y) < 3.5) { const dx = p.x - a.x, dz = p.z - a.z, S = sin(a.yaw), c = cos(a.yaw), u = dx * S + dz * c, v = dx * c - dz * S; arac = abs(u) < 3.4 && abs(v) < 1.75; if (arac && yur) { if (g === 'araba') { this.tus = null; ic = false; arac = false; } else arac = false; } if (arac && C.P.speed > 3.5) arac = false; }
      if (!ic && !arac) continue; this.yakin = d; const mg = KAR.mesgul(); if (mg && C.ms()?.tus) return; this.s_ = { s, inis: arac && g === 'yaya' }; this.tus = arac && g === 'yaya' ? ['Arabadan in', `${d.ad}, kapıya yürü`, 'in' + d.id] : [d.yazi || TIP[d.tip].gir, d.ad, d.id + (d.yazi || '')]; return; }
  },
  bas() { // E, eylem düğmesi
    const C = this.C, t = this.tus, q = this.s_; if (!t || !q) return false; const mg = KAR.mesgul(), n = mg || q.s.d.acik?.() || (['modifiye', 'yikama'].includes(q.s.d.tip) && !q.inis && KAR.odunc ? 'Ödünç araca işlem yapılmaz' : ''); if (n) { C.snd.click(); C.toast(n, 2.6); return true; }
    if (q.inis) { C.yaya().tus(); return true; } const d = q.s.d; C.snd.click(); KAR.say('dukkan'); KAR.say('dukkan.' + d.tip); KAR.yay('dukkan', { d, tip: d.tip }); try { d.ac?.({ d, yer: this._yer(q.s), araba: !C.yaya()?.on, ...q.o }); } catch (e) { console.error('dükkân ' + d.id, e); C.toast('Dükkân şu an kapalı', 2.6); } return true;
  },
  // ---------- model ----------
  _yer(s) {
    if (s.yer) return s.yer; const { d } = s, C = this.C, W = C.W, T = s.kutular || (s.kutular = []), ilk = !T.length, ek = o => { o.duk = 1; T.push(o); return o; }; return s.yer = { W, C, KAR, d, x: d.x, y: s.y, z: d.z, yaw: d.yaw, mob: C.mob, dur: s.dur, kapi: s.kapi, n: (lx, lz) => dunya(d, lx, lz), zemin: (lx, lz) => { const p = dunya(d, lx, lz); return this._y(p.x, p.z) - s.y; }, levha,
      kutu: (lx, lz, hx, hz, y0, y1, a = 0) => { const p = dunya(d, lx, lz); return s.kt ? null : ek(W.addBox(p.x, p.z, hx, hz, d.yaw + a, s.y + y0, s.y + y1)); }, silindir: (lx, lz, r, y0, y1) => { const p = dunya(d, lx, lz); return s.kt ? null : ek(W.addCyl(p.x, p.z, r, s.y + y0, s.y + y1)); } }; // çarpışma kutuları bir kez eklenir, model silinse de kalır
  },
  _kur(s) { try { const r = s.d.kur?.(this._yer(s)); if (r && typeof r.next === 'function') s.is = r; else this._bitir(s, r); } catch (e) { console.error('dükkân modeli ' + s.d.id, e); s.g = new THREE.Group(); s.gor = 0; } },
  _adim(s, son) { try { do { const q = s.is.next(); if (!q.done && q.value === 'bekle') return; /* çizim dosyası iniyor */ if (q.done) { s.is = null; this._bitir(s, q.value); return; } } while (performance.now() < son); } catch (e) { console.error('dükkân modeli ' + s.d.id, e); s.is = null; s.g = new THREE.Group(); s.gor = 0; } },
  _bitir(s, r) { // önce gölgelendirici ve dokular hazırlanır, sonra görünür: geçerken takılmaz
    s.kt = 1; const g = r?.isObject3D ? r : r?.g || new THREE.Group(); s.g = g; s.kare = r?.kare || null; s.silF = r?.sil || null; s.gor = 0; g.position.set(s.d.x, s.y, s.d.z); g.rotation.y = s.d.yaw; g.updateMatrixWorld(true); g.visible = false; const D3 = new Set(); g.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture) D3.add(m[k]); }); const T = [...D3], R = this.C.R;
    const goster = () => { if (s.g !== g) return; g.visible = true; s.gor = 1; }, doku = () => { if (s.g !== g) return; const t = T.pop(); if (!t) { this.C.scene.add(g); g.visible = true; const q = this.C.derle?.(g); g.visible = false; let ok = 0; const son = () => { if (!ok++) goster(); }; setTimeout(son, 2500); q?.then ? q.then(son, son) : son(); return; } try { if (t.image) R.initTexture(t); } catch { } setTimeout(doku, 20); }; doku();
  },
  _sil(s) { s.is = null; const g = s.g; s.g = s.kare = null; s.gor = 0; if (!g) return; try { s.silF?.(); } catch (e) { console.error(e); } g.removeFromParent(); g.traverse(o => { if (o.geometry && !o.geometry.userData.ortak) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.userData.ortak) continue; for (const k in m) if (m[k]?.isTexture && !m[k].userData.ortak) m[k].dispose(); m.dispose(); } }); },
  // ---------- yerdeki durma alanı (görev motorunun çizgisi) ----------
  _halka(s) { const d = s.d, T = TIP[d.tip]; if (d.halka === false) return; const m = isaret(this.C.W, d.tip, T.ikon, T.renk, { dur: s.dur, yaya: (d.gir || 'yaya') !== 'araba' ? s.kapi : null }), ac = () => { this.hz = 1; m.giz = true; m.visible = this.oy !== false; }; m.visible = this.hz === 1; this.C.scene.add(m); s.h.push(m); if (!this.hz) { const q = this.C.derle?.(m); q?.then ? q.then(ac, ac) : ac(); } },
  _halkaSil(s) { for (const m of s.h) { m.removeFromParent(); m.geometry.dispose(); } s.h = []; },
  // ---------- harita ----------
  _ikon(g, t, x, y, r) { g.save(); g.translate(x, y); g.scale(r / 12, r / 12); g.translate(-12, -12); g.fillStyle = '#11151c'; g.fill(yolu(t), 'evenodd'); g.restore(); },
  mini(pt, g) { for (const s of this.S) { if (s.d.simge === 0) continue; const q = pt((s.simge || s.hedef).x, (s.simge || s.hedef).z, TIP[s.d.tip].renk, 13); if (q) this._ikon(g, s.d.tip, q[0], q[1], 10.5); } },
  harita(dot, g, X, Y, s, gen) { const iz = this.C?.W.izmit, B = s > (iz ? .3 : .28), r = s > (iz ? .05 : 0) ? 12 : 8; for (const q of this.S) { if (q.d.simge === 0 || q.d.kucuk && s < .2) continue; const h = q.simge || q.hedef; dot(h.x, h.z, TIP[q.d.tip].renk, r, B && gen > 300 ? q.d.ad : ''); this._ikon(g, q.d.tip, X(h.x), Y(h.z), r * .82); } },
  noktalar() { return this.S.filter(s => s.d.simge !== 0).map(s => ({ x: (s.simge || s.hedef).x, z: (s.simge || s.hedef).z, ad: s.d.ad })); },
  liste(satir, L, el) { if (!this.S.length) return; L.append(el('h3', '', 'Dükkânlar')); let kc = 0; for (const { d, m } of this.hepsi()) if (!d.kucuk || kc++ < 3) satir(TIP[d.tip].renk, d.ad, `${TIP[d.tip].ad}, ${m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'}`, () => this.git(d)); if (!this.C.W.izmit) L.append(el('h3', '', 'Yarışlar')); },
  denetle() { const W = this.C.W, sp = W.spawn || this.C.P.pos; return this.S.map(s => { const d = s.d, L = [], n = bosMu(W, d.x, d.z, d.yaw, d.en, d.derin, { yol: .2 }); if (n) L.push('arsa: ' + n); if (s.dur && W.izmit) { const r = W.route(sp.x, sp.z, s.dur.x, s.dur.z); if (!r || r.length < 2) L.push('yol yok'); const q = W.nearestRoad(s.dur.x, s.dur.z); if (!q || hypot(q.x - s.dur.x, q.z - s.dur.z) > 30) L.push('duruş yoldan uzak'); } if (s.dur && this.C.ms() && !this.C.ms().bos(s.dur.x, s.dur.z, s.dur.y, 1.1)) L.push('duruşta engel'); if (!s.dur) L.push('araba durağı yok'); return { id: d.id, sorun: L.join(', ') }; }); }
};
// ---------- ortak tabela: gece hafif ışır ----------
export function levha(yazi, { en = 4, boy = .9, renk = '#20242b', yazi: yr = '#fff', kalin = .1, ok = 0 } = {}) {
  const pw = 1024, ph = Math.max(64, Math.round(pw * boy / en)), t = tex(canvas(pw, ph, (g, w, h) => { g.fillStyle = renk; g.fillRect(0, 0, w, h); g.fillStyle = yr; g.textAlign = 'center'; let b = h * .74; do { g.font = `italic 800 ${b}px "Barlow Condensed","Arial Narrow",Arial`; b -= 4; } while (b > 20 && g.measureText(yazi).width > w * (ok ? .8 : .92)); if (ok) { const s = b * .3, x = w / 2 + ok * (g.measureText(yazi).width / 2 + s * .6), y = h / 2; g.beginPath(); g.moveTo(x + ok * s * 1.5, y); g.lineTo(x, y - s); g.lineTo(x, y + s); g.fill(); } g.fillText(yazi, w / 2 - ok * b * .32, h / 2 + b * .35); }), { clamp: 1 }), m = std({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }, null, 'dukLevha'), y = std({ color: new THREE.Color(renk), roughness: .6 }); const o = new THREE.Mesh(new THREE.BoxGeometry(en, boy, kalin), [y, y, y, y, m, y]); o.castShadow = true; return o;
}
// ---------- ?dukkan=test ----------
const denemeler = () => { const kur = yer => { const g = new THREE.Group(), d = std({ color: 0xb9b2a6, roughness: .85 }), k = std({ color: 0x3a3f47, roughness: .7 }), cam = std({ color: 0x22303a, roughness: .12, metalness: .3 }), kt = (w, h, l, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }; kt(9, 3.4, 6, 0, 1.7, -2, d); kt(9.4, .25, 6.5, 0, 3.5, -2, k); kt(3.4, 2.6, .08, -2, 1.3, 1.02, k); kt(2.6, 1.7, .08, 2.4, 1.6, 1.02, cam); const L = levha(yer.d.ad, { en: 6, boy: .8 }); L.position.set(0, 3.05, 1.12); g.add(L); yer.kutu(0, -2, 4.5, 3, -1, 3.6); return { g, kare() { } }; };
  const ac = o => { if (o.d.tip === 'modifiye') return KAR.C.open('mod'); if (o.d.tip === 'berber') return KAR.C.open('kar'); KAR.C.toast(o.d.ad + ' açıldı', 2.6); }; return ORNEK.map(q => ({ en: 10, derin: 10, kur, ac, ...q })); };
const ORNEK = [
  { id: 'dene1', tip: 'modifiye', ad: 'Deneme Garajı', harita: 'izmit', x: -1322, z: -1206, yaw: 3.034, gir: 'ikisi' }, { id: 'dene2', tip: 'berber', ad: 'Deneme Berberi', harita: 'izmit', x: -1278, z: -1202, yaw: 3.032, gir: 'yaya' },
  { id: 'dene3', tip: 'modifiye', ad: 'Deneme Garajı', harita: 'ada', x: -260, z: 1042, yaw: -2.973, gir: 'ikisi' }, { id: 'dene4', tip: 'berber', ad: 'Deneme Berberi', harita: 'ada', x: -220, z: 1014, yaw: .099, gir: 'yaya' }];
