/* İŞ YERLERİ: satın alınan dükkânlar. Kayıt, satın alma, mal, kendiliğinden satış, kasa, reklam, personel, toptancı, bagajdaki koliler, malı indirme sahnesi.
   kariyer.js açılışta yükler (MODUL listesi). Paneller ve telefon uygulamaları js/isyeri-ekran.js, yerler js/isyeri-yer.js, görünüş js/isyeri-ciz.js. Bütün rakamlar js/fiyat.js ISYERI.
   Dışarıdan: KAR.isyeri (aşağıdaki IS)
     IS.Y(id) yer bilgisi     IS.B(id) kendi dükkânının kaydı ya da null     IS.benim → ['iy1', ...]     IS.hiz(id) saniyede ₺     IS.raf(id) 0..1     IS.yuk toplam ₺ mal (arabada)
     IS.al(id, ad)   IS.sat(id)   IS.topla(id)   IS.malAl(tur, n)   IS.iade(tur)   IS.indir(id)   IS.personel(id, sira, simdikiSeviye)   IS.reklam(id, paket)   IS.adKoy(id, ad)   hepsi { ok, neden, n }
   Kayıt: KAR.depo('isyeri') = { v: 1, z: son görülen saat (sn), h: ileri alınmış saatin izi, L: { iy1: { a ad, r raftaki malın satılacağı ₺, k kasa, c toplam satış, b birikmiş kesir, p [[ad no, seviye], ..], m [kat, kalan sn], u boşaldı bildirildi } }, y: { telefon: ₺ mal, .. }, t: [alınan dükkân, getirilen mal ₺, toplam satış ₺] }
   Oran değişmez: 1 ₺'lik mal rafa 5 ₺ olarak girer, satıldıkça aynı sayı kasaya geçer (tam sayı, kayıp ve fazlalık olmaz). Hız yalnız ne kadar çabuk satıldığını değiştirir.
   Saat: oyun açıkken gerçek hız; kapalıyken (ya da sekme gizliyken) üçte bir hız, en çok 8 saatlik. Saat geri alınırsa o ileri zamana gelene dek (en çok 24 saat; oynadıkça 8 kat çabuk geçer) kapalı süre sayılmaz. */
import { THREE, std } from './gfx.js';
import { DUKKAN, DK, TIP } from './dukkan.js';
import { KAR } from './kariyer.js';
import * as FY from './fiyat.js';
import { YERLER, TOPTANCI } from './isyeri-yer.js';
import { SP } from './siparis.js'; // telefondan mal siparişi
const { min, max, floor, round, hypot, sin, cos, atan2, PI, ceil, abs } = Math, clamp = (v, a, b) => min(b, max(a, v)), tam = (v, a, b, y = a) => typeof v === 'number' && Number.isFinite(v) ? clamp(floor(v), a, b) : y, simdi = () => Date.now() / 1000, tl = FY.tl;
export const E = FY.ISYERI, KAT = E.kat;
// tür: grup hangi toptancı, ort bir satışın ortalama tutarı (₺)
export const TUR = {
  telefon: { ad: 'Telefoncu', mal: 'telefon ve aksesuar', grup: 'esya', ort: 640, renk: '#2f7de0' }, giyim: { ad: 'Giyim mağazası', mal: 'kıyafet', grup: 'esya', ort: 420, renk: '#c2478f' },
  market: { ad: 'Market', mal: 'market malı', grup: 'gida', ort: 95, renk: '#2f9e55' }, kafe: { ad: 'Kafe', mal: 'kafe malzemesi', grup: 'gida', ort: 130, renk: '#b0672f' } };
export const GRUP = { gida: { ad: 'Gıda toptancısı' }, esya: { ad: 'Telefon ve giyim toptancısı' } };
export const KISI = [['Elif', 1], ['Murat', 0], ['Zeynep', 1], ['Emre', 0], ['Ayşe', 1], ['Burak', 0], ['Selin', 1], ['Kerem', 0], ['Derya', 1], ['Onur', 0], ['Melis', 1], ['Serkan', 0], ['Gamze', 1], ['Volkan', 0], ['Pınar', 1], ['Tolga', 0]]; // [ad, kadın mı]
const IY = /^iy\d{1,2}$/, YER = new Map(YERLER.map(y => [y.id, y])), BOS_AD = { telefon: 'Köşe Telefon', giyim: 'Yeni Vitrin', market: 'Mahalle Market', kafe: 'Çınaraltı Kafe', iy4: 'Cadde Market', iy5: 'Cadde Giyim', iy6: 'Çarşı Moda', iy9: 'Durak Kafe', iy10: 'Kullar Telefon' }, bosAd = id => BOS_AD[id] || BOS_AD[YER.get(id)?.tur] || 'Dükkân'; // ad yazılmazsa
export const adTemiz = s => String(s ?? '').replace(/[<>\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();

// ---------- kayıt: ne gelirse gelsin düzgün bir kayıt döner ----------
const nes = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, rafCiro = id => (YER.has(id) ? E.boy[YER.get(id).boy] : E.boy[2]).raf * KAT;
export function temiz(h) {
  h = nes(h); const c = { v: 1, z: tam(h.z, 0, 1e11, 0), h: min(tam(h.h, 0, 1e11, 0), floor(simdi()) + 86400), L: {}, y: {}, t: [0, 1, 2].map(i => tam(h.t?.[i], 0, 1e12, 0)) };
  for (const id of Object.keys(nes(h.L)).slice(0, 40)) {
    const q = h.L[id]; if (!IY.test(id) || !q || typeof q !== 'object') continue; const P = (Array.isArray(q.p) ? q.p : []).slice(0, 2).filter(Array.isArray).map(p => [tam(p[0], 0, KISI.length - 1), tam(p[1], 1, 5, 1)]); if (!P.length) P.push(ilkKisi(id, 0));
    const kt = E.reklam.some(r => r[1] === q.m?.[0]) ? q.m[0] : 0, kl = kt && Number.isFinite(q.m[1]) ? clamp(q.m[1], 0, E.reklamEn * 60) : 0;
    c.L[id] = { a: adTemiz(q.a) || bosAd(id), r: tam(q.r, 0, rafCiro(id), 0), k: tam(q.k, 0, 1e9, 0), c: tam(q.c, 0, 1e12, 0), b: Number.isFinite(q.b) ? clamp(q.b, 0, 1e4) : 0, p: P, m: kl > 0 ? [kt, kl] : [0, 0], u: q.u ? 1 : 0 }; SP.oku(c.L[id], q, rafCiro(id) / KAT);
  }
  for (const t in TUR) { const n = tam(h.y?.[t], 0, 1e6, 0); if (n) c.y[t] = n; } return c;
}
const ilkKisi = (id, i) => [((+id.slice(2) || 0) * 5 + i * 7) % KISI.length, 1], TEMIZ = new WeakSet();
const D = () => { const o = KAR.depo('isyeri'); if (TEMIZ.has(o)) return o; const t = KAR.depo('isyeri', temiz); TEMIZ.add(t); return t; }; // öbür sekmeden ya da geri alınan işlemden gelen nesne de temizlenir

// ---------- çizim dosyası: tembel ----------
let CZ = null; const cizim = () => { if (CZ || cizim.p || performance.now() < (cizim.t || 0)) return; const kotu = e => { console.warn('dükkân çizimi: ' + e.message); cizim.p = null; cizim.t = performance.now() + 30000; }; cizim.p = import('./isyeri-ciz.js').then(m => { if (!m.CIZ) throw new Error('boş'); CZ = m.CIZ; }).catch(kotu); }; // inmezse yarım dakika sonra yeniden dener
const MODEL = new Map(); // id → kurulmuş görünüş
const yalin = (yer, ad, renk) => { // çizim dosyası gelmezse
  const g = new THREE.Group(), m = std({ color: 0xc9c2b4, roughness: .85 }), en = yer.d.en - 1, de = min(3, yer.d.derin / 2), o = new THREE.Mesh(new THREE.BoxGeometry(en, 3.2, de), m); o.position.set(0, 1.6, -yer.d.derin / 2 + de / 2); o.castShadow = o.receiveShadow = true; g.add(o); const L = yer.levha(ad, { en: en * .8, boy: .7, renk }); L.position.set(0, 2.7, -yer.d.derin / 2 + de + .06); g.add(L); yer.kutu(0, -yer.d.derin / 2 + de / 2, en / 2, de / 2, -.5, 3.2); return { g }; };
function* kur(yer) {
  const d = yer.d, id = d.id; cizim(); const son = performance.now() + 12000; while (!CZ && cizim.p && performance.now() < son) yield 'bekle'; let o = null;
  try { const r = d.top ? CZ?.toptan?.(yer, { tur: d.top.tur, ad: d.ad }) : CZ?.kur?.(yer, IS.gorunus(id)); o = r && typeof r.next === 'function' ? yield* r : r; } catch (e) { console.error('dükkân görünüşü ' + id, e); }
  if (!o?.g) o = yalin(yer, d.top ? d.ad : IS.B(id)?.a || d.ad, d.top ? '#6b4a1e' : TUR[YER.get(id).tur].renk); o.v_ = null; MODEL.set(id, o); if (!d.top) IS.yansit(id, 1);
  return { g: o.g, kare: o.kare ? dt => o.kare(dt) : null, sil() { if (MODEL.get(id) === o) MODEL.delete(id); o.sil?.(); } };
}

// ---------- haritadaki dükkânlar ----------
const DK_IK = 'M4 4h16l1.200 5.200a2.700 2.700 0 0 1-2.200 2.600V20H5v-8.200a2.700 2.700 0 0 1-2.200-2.600zM7 12v6h4v-6zm6 0v3.500h4V12z', KO_IK = 'M4 7.500 12 3.500l8 4v9l-8 4-8-4zM6 9.200v6.200l5 2.500v-6.200zm12 0-5 2.500v6.200l5-2.500zM7.300 7.700 12 10l4.700-2.300L12 5.400z';
TIP.isyeri = { ad: 'Satılık dükkân', renk: '#a3a89f', gir: 'Dükkânı satın al', ikon: DK_IK }; TIP.isyerim = { ad: 'Dükkânım', renk: '#ffd23d', gir: 'Dükkâna gir', ikon: DK_IK }; TIP.toptan = { ad: 'Toptancı', renk: '#e08a3c', gir: 'Mal al', ikon: KO_IK };
for (const y of YERLER) DUKKAN.push({
  id: y.id, harita: 'izmit', x: y.x, z: y.z, yaw: y.yaw, en: y.en, derin: y.derin, kapi: y.kapi, dur: y.dur, alan: y.alan, gir: 'yaya', kur,
  get tip() { return IS.B(y.id) ? 'isyerim' : 'isyeri'; }, get ad() { return IS.B(y.id)?.a || y.ad || `Satılık ${TUR[y.tur].ad.toLocaleLowerCase('tr')}, ${y.semt}`; },
  get yazi() { return IS.sah?.id === y.id ? 'Mal indiriliyor' : IS.B(y.id) ? IS.indirilir(y.id) ? 'Malı indir' : 'Dükkâna gir' : 'Dükkânı satın al'; }, acik: () => IS.sah ? 'Mal indiriliyor' : '',
  ac(o) { if (IS.B(y.id) && IS.indirilir(y.id)) IS.sahneAc(y.id); else KAR.ac('isyeri', { id: y.id, yer: o?.yer }); } });
for (const t of TOPTANCI) DUKKAN.push({ id: t.id, tip: 'toptan', ad: t.ad, harita: 'izmit', x: t.x, z: t.z, yaw: t.yaw, en: t.en, derin: t.derin, kapi: t.kapi, dur: t.dur, alan: t.alan, gir: 'ikisi', yazi: 'Mal al', top: t, kur, ac(o) { KAR.ac('toptan', { id: t.id, yer: o?.yer }); } });

const yok = neden => ({ ok: false, neden });
export const IS = {
  C: null, YERLER, sah: null, ozet: null, KL: [], kirli: 0, yazT: 0, sn: 0, hed: new Map(),
  bosAd, Y(id) { return YER.get(id) || null; }, B(id) { return YER.has(id) && Object.hasOwn(D().L, id) ? D().L[id] : null; }, get benim() { const L = D().L; return YERLER.filter(y => Object.hasOwn(L, y.id)).map(y => y.id); }, get t() { return D().t; }, get y() { return D().y; }, get yuk() { let n = 0; for (const t in D().y) n += D().y[t]; return n; },
  boy(id) { return E.boy[YER.get(id).boy]; }, semt(id) { const y = YER.get(id), s = y.semt + ' ' + (y.yer || ''); return y.s_ ||= E.semt[Object.keys(E.semt).find(k => s.includes(k))] || [1, 1]; },
  fiyat(id) { return round(this.boy(id).f * this.semt(id)[0] / 5000) * 5000; },
  // ---------- hız ----------
  kisiKat(q) { return E.sv[q.p[0][1] - 1] + (q.p[1] ? E.iki * E.sv[q.p[1][1] - 1] : 0); }, carpan(q, rk = q.m[1] > 0 ? q.m[0] : 1) { return min(E.enKat, this.kisiKat(q) * rk); }, taban(id) { return this.boy(id).raf * KAT / (this.boy(id).dk / this.semt(id)[1] * 60); },
  hiz(id) { const q = this.B(id); return q ? this.taban(id) * this.carpan(q) : 0; }, raf(id) { const q = this.B(id); return q ? q.r / rafCiro(id) : 0; }, kalanSn(id) { const q = this.B(id); return q ? q.r / this.hiz(id) : 0; }, bosRaf(id) { const q = this.B(id); return q ? floor((rafCiro(id) - q.r) / KAT) : 0; },
  kisi(q) { return q.p.map(([n, sv]) => ({ ad: KISI[n][0], kadin: KISI[n][1], sv })); },
  gorunus(id) { const y = YER.get(id), q = this.B(id); return { tur: y.tur, boy: y.boy, ad: q ? q.a : y.ad || '', sahip: q ? 1 : 0, doluluk: q ? this.raf(id) : .7, personel: q ? this.kisi(q) : [], reklam: q?.m[1] > 0 ? 1 : 0 }; },
  yansit(id, hep) { // görünüş kayda uysun
    const o = MODEL.get(id); if (!o) return; const g = this.gorunus(id), v = o.v_ ||= {}, k = (ad, x, s = x) => { if (hep || v[ad] !== s) { v[ad] = s; try { o[ad]?.(x); } catch (e) { console.error('dükkân görünüşü ' + ad, e); } } };
    k('sahip', g.sahip); k('ad', g.ad); k('personel', g.personel, JSON.stringify(g.personel)); k('reklam', g.reklam); if (this.sah?.id !== id || this.sah.dolu) k('doluluk', g.doluluk, round(g.doluluk * 50));
  },
  // ---------- satın alma, satma ----------
  sonFiyat(id, i, sv) { return round(this.boy(id).raf * (i ? E.ikiSv : 1) * E.svF[sv - 1] / 100) * 100; }, // bu seviyeye çıkmanın fiyatı
  ikinci(id) { return YER.get(id).boy === 2 ? round(this.boy(id).raf * E.ikiF / 100) * 100 : 0; },
  kisiTop(id) { const q = this.B(id); let n = 0; q?.p.forEach(([, sv], i) => { if (i) n += this.ikinci(id); for (let s = 2; s <= sv; s++) n += this.sonFiyat(id, i, s); }); return n; },
  satisF(id) { const q = this.B(id); return q ? round((this.fiyat(id) + this.kisiTop(id)) * E.sat / 10) * 10 + floor(q.r / KAT) + (q.s ? q.s[0] : 0) : 0; }, // dükkân ve personel %60, raftaki mal aldığın fiyata
  al(id, ad, bedava) { // bedava: yalnız yönetici panelinden
    const y = YER.get(id); if (!y) return yok('Bu dükkân satılık değil'); if (this.B(id)) return yok('Bu dükkân zaten senin'); const n = bedava ? 0 : this.fiyat(id), m = KAR.mesgul(); if (m) return yok(m); if (KAR.para < n) return yok(`${tl(n - KAR.para)} eksik`);
    const a = adTemiz(ad) || y.ad || bosAd(id), ok = KAR.islem(() => { const d = D(); if (d.L[id] || !KAR.harca(n, 'Dükkân, ' + y.semt)) return false; d.L[id] = { a, r: round(rafCiro(id) * E.ilk), k: 0, c: 0, b: 0, p: [ilkKisi(id, 0)], m: [0, 0], u: 0 }; if (!d.z) d.z = floor(simdi()); d.t[0]++; }); if (!ok) return yok('Satın alınamadı, paran sende'); this.degisti(id); return { ok, n };
  },
  sat(id) { const q = this.B(id), m = KAR.mesgul(); if (!q) return yok('Bu dükkân sende değil'); if (m) return yok(m); if (this.sah) return yok('Mal indiriliyor'); let n = 0; const ok = KAR.islem(() => { const b = D().L[id]; if (!b) return false; n = this.satisF(id) + b.k; delete D().L[id]; KAR.kazan(n, 'Dükkân satışı'); }); if (!ok) return yok('Satılamadı'); this.degisti(id); return { ok, n }; },
  degisti(id) { const s = DK.S.find(q => q.d.id === id); if (s?.h.length) DK._halkaSil(s); this.yansit(id); this.ek?.yenile?.(); this.ag_ = null; },
  adKoy(id, ad) { const q = this.B(id), a = adTemiz(ad); if (!q) return yok('Bu dükkân sende değil'); if (a.length < 2) return yok('En az iki harf yaz'); const ok = KAR.islem(() => { const b = D().L[id]; if (!b) return false; b.a = a; }); this.degisti(id); return ok ? { ok } : yok('Kaydedilemedi'); },
  // ---------- kasa ----------
  get kasaTop() { let n = 0; for (const id of this.benim) n += D().L[id].k; return n; },
  topla(id) { let n = 0; const L = id ? [id] : this.benim, ok = KAR.islem(() => { const d = D(); for (const i of L) { const b = d.L[i]; if (!b?.k) continue; const k = b.k; b.k = 0; n += k; KAR.kazan(k, 'Dükkân, ' + b.a); } return n > 0; }); if (!ok) return yok('Kasa boş'); this.ek?.yenile?.(); return { ok, n }; },
  // ---------- mal ----------
  kapasite(id = KAR.C?.SV.car) { return E.yuk[id] || E.yukD; }, bosYuk() { return max(0, this.kapasite() - this.yuk); },
  arabada() { const C = this.C, y = C?.yaya(); if (!C) return true; if (!y?.on) return true; return hypot(C.P.pos.x - y.pos.x, C.P.pos.z - y.pos.z) < 70; }, // toptancıda: araban yakında mı
  malAl(tur, n) {
    n = floor(n); if (!TUR[tur] || !(n >= 100)) return yok('Miktar seç'); const m = KAR.mesgul(); if (m) return yok(m); if (KAR.odunc) return yok('Mal kendi arabanla taşınır'); if (!this.arabada()) return yok('Önce arabanı buraya getir'); if (n > this.bosYuk()) return yok(this.bosYuk() < 100 ? 'Araban dolu' : `Arabana en çok ${tl(this.bosYuk())} mal sığar`); if (KAR.para < n) return yok(`${tl(n - KAR.para)} eksik`);
    const ok = KAR.islem(() => { if (!KAR.harca(n, 'Mal alımı')) return false; const y = D().y; y[tur] = (y[tur] || 0) + n; }); if (!ok) return yok('Alınamadı, paran sende'); this.koliT = 0; this.ek?.yenile?.(); return { ok, n };
  },
  iade(tur) { let n = 0; const ok = KAR.islem(() => { const y = D().y; n = y[tur] || 0; if (!n) return false; delete y[tur]; KAR.kazan(n, 'Mal iadesi'); }); this.koliT = 0; return ok ? { ok, n } : yok('Arabanda bu mal yok'); },
  arabaYakin(id) { const C = this.C, s = DK.S.find(q => q.d.id === id), p = C?.P.pos; if (!s || !p) return false; for (const q of [s.dur, s.kapi]) if (q && hypot(q.x - p.x, q.z - p.z) < 95) return true; return false; },
  indirilir(id) { return (D().y[YER.get(id).tur] || 0) > 0 && this.bosRaf(id) >= 1 && !KAR.odunc && this.arabaYakin(id); },
  indir(id) { // arabadaki maldan rafa sığdığı kadar; kalan arabada bekler
    const q = this.B(id), t = YER.get(id)?.tur; if (!q) return yok('Bu dükkân sende değil'); const m = KAR.mesgul(); if (m) return yok(m); let n = 0;
    const ok = KAR.islem(() => { const d = D(), b = d.L[id]; n = min(d.y[t] || 0, floor((rafCiro(id) - b.r) / KAT)); if (!(n > 0)) return false; d.y[t] -= n; if (!d.y[t]) delete d.y[t]; b.r += n * KAT; b.u = 0; d.t[1] += n; }); if (!ok) return yok(D().y[t] ? 'Raflar zaten dolu' : 'Arabanda bu dükkânın malı yok'); this.koliT = 0; this.ek?.yenile?.(); return { ok, n };
  },
  // ---------- personel, reklam ----------
  personel(id, i, sv) { // sv: ekranda görünen seviye (0: işe al). Çift dokunuşta ikinci basış eski seviyeyi gösterir, bir şey olmaz
    const q = this.B(id); if (!q) return yok('Bu dükkân sende değil'); const p = q.p[i]; if ((p?.[1] || 0) !== sv) return yok(''); if (!p && (i !== 1 || !this.ikinci(id))) return yok('Bu dükkânda tek çalışan olur'); if (sv >= 5) return yok('En üst seviyede'); const n = p ? this.sonFiyat(id, i, sv + 1) : this.ikinci(id); if (KAR.para < n) return yok(`${tl(n - KAR.para)} eksik`);
    const ok = KAR.islem(() => { if (!KAR.harca(n, p ? 'Personel eğitimi' : 'Yeni personel')) return false; const b = D().L[id]; if (!b || (b.p[i]?.[1] || 0) !== sv) return false; if (p) b.p[i][1]++; else b.p.push(ilkKisi(id, 1)); }); if (!ok) return yok('Olmadı, paran sende'); this.yansit(id); this.ek?.yenile?.(); return { ok, n, ad: KISI[this.B(id).p[i][0]][0], sv: this.B(id).p[i][1] };
  },
  reklamF(id, k) { return round(this.boy(id).raf * E.reklam[k][2] / 100) * 100; },
  reklam(id, k) { // aynı ya da başka paket üst üste: güçlü etki kalır, süre uzar (zayıfın süresi etkisi oranında çevrilir)
    const q = this.B(id), R = E.reklam[k]; if (!q || !R) return yok('Bu dükkân sende değil'); if (!q.r) return yok('Raflar boş. Önce mal getir'); const n = this.reklamF(id, k); if (KAR.para < n) return yok(`${tl(n - KAR.para)} eksik`); let [kt, kl] = q.m[1] > 0 ? q.m : [0, 0]; const y = max(kt, R[1]), sn = (kt ? kl * (kt - 1) / (y - 1) : 0) + R[0] * 60 * (R[1] - 1) / (y - 1); if (sn > E.reklamEn * 60) return yok('Reklam süresi dolu, biraz bekle');
    const ok = KAR.islem(() => { if (!D().L[id] || !KAR.harca(n, 'Reklam')) return false; D().L[id].m = [y, round(sn)]; }); if (!ok) return yok('Olmadı, paran sende'); this.yansit(id); this.ek?.yenile?.(); return { ok, n, kat: y, sn };
  },
  // ---------- satış ----------
  tutar(id) { const o = TUR[YER.get(id).tur].ort, r = Math.random(), a = o * (r < .7 ? .25 + Math.random() * .75 : 1 + Math.random() * 1.6), k = o > 300 ? 10 : 5; return max(k, round(a / k) * k); },
  sats(d, id, q, n) { q.r -= n; q.k += n; q.c += n; d.t[2] += n; },
  canli(id, q, dt) { // oyun açık: birikir, müşteri başına tek tek düşer
    const d = D(); if (q.r <= 0) return 0; q.b += this.taban(id) * this.carpan(q) * dt; if (q.m[1] > 0 && (q.m[1] -= dt) <= 0) { q.m = [0, 0]; this.haber(id, 'reklam'); } let s = 0; for (let i = 0; i < 40; i++) { let h = this.hed.get(id); if (!h) this.hed.set(id, h = this.tutar(id)); h = min(h, q.r); if (q.b < h || h <= 0) break; q.b -= h; this.sats(d, id, q, h); s += h; this.hed.delete(id); } if (s) { this.kirli = 1; this.satildi(id, s); } if (q.r <= 0) this.bosaldi(id, q); return s;
  },
  kapali(id, q, sn, ger = sn) { // sn: sayılan süre (en çok 8 saat), ger: gerçekte geçen
    const d = D(), a = this.taban(id) * E.kapali; let s = q.b, k = sn, r = q.m[1] > 0 ? min(q.m[1], sn) : 0; if (r) { const h = a * this.carpan(q), u = min(r, max(0, q.r - s) / h); s += h * u; k -= u; const bit = u < r - 1e-6; q.m[1] -= bit ? u : min(q.m[1], ger); if (q.m[1] <= 1) q.m = [0, 0]; if (bit) k = 0; } s += a * this.carpan(q, 1) * k; const n = min(q.r, floor(s)); q.b = n < q.r ? clamp(s - n, 0, 1) : 0; if (n > 0) this.sats(d, id, q, n); if (q.r <= 0) { q.b = 0; q.u = 1; } return n;
  },
  zaman(s = simdi()) { // saniyede bir: geçen süreyi işle. Dönen: oyun kapalıyken satılan ₺
    const d = D(), L = Object.keys(d.L).filter(i => YER.has(i)); if (!L.length) { d.z = floor(s); return 0; } if (!d.z) d.z = floor(s); const g = s - d.z; let n = 0;
    if (g < -3) { d.h = max(d.h, min(d.z, floor(s) + 86400)); d.z = floor(s); this.kirli = 1; return 0; } // saat geri alınmış
    const h0 = d.h; if (h0 > s) d.h -= min(8 * max(0, min(g, 3)), h0 - s); if (d.h <= s) d.h = 0;
    if (g > 20) { const bas = max(d.z, h0), say = clamp(s - bas, 0, E.saat * 3600); if (!d.h && say > 0) { const o = this.ozet ||= { n: 0, bos: [], sn: 0 }; for (const id of L) { const q = d.L[id], v = q.r > 0, m = SP.kapali(id, q, say, g, h0); n += m; if (v && !q.r) o.bos.push(id); this.yansit(id); } o.n += n; o.sn += say; } d.z = floor(s); this.kirli = 1; return n; }
    if (g >= .95) { for (const id of L) { this.canli(id, d.L[id], min(g, 3)); SP.canli(id, d.L[id], g); this.yansit(id); } d.z = g < 3 ? d.z + g : floor(s); } return 0;
  },
  satildi(id, n) { const C = this.C, o = MODEL.get(id); if (!o || !C || this.sessiz) return; const y = C.yaya(), p = y?.on ? y.pos : C.P.pos, d = YER.get(id), u = hypot(p.x - d.x, p.z - d.z); if (u < 70) try { o.musteri?.(1); } catch (e) { console.error('müşteri', e); } if (u < 16 && y?.on && C.mode() === 'play' && C.snd.tone) { C.snd.tone(1420, 1420, .05, .035, 'triangle'); C.snd.tone(1890, 1890, .12, .03, 'triangle', .06); } },
  bosaldi(id, q) { q.b = 0; this.hed.delete(id); if (q.u) return; q.u = 1; this.kirli = 2; this.haber(id, 'bos'); },
  haber(id, ne) { if (!this.KL.some(k => k[0] === id && k[1] === ne)) this.KL.push([id, ne]); if (ne === 'bos') KAR.al('telefon')?.bildir?.('dukkanlarim'); else if (ne === 'para' || ne === 'geldi') KAR.al('telefon')?.bildir?.('siparis'); }, // bildirim sırası: oynarken, görev ve yarış dışında çıkar
  // ---------- her kare ----------
  kare(dt) {
    const C = this.C; if ((this.sn += dt) >= .5) { this.sn = 0; this.zaman(); this.yayaYol(); if (this.sah) { const q = this.B(this.sah.id); if (!q) this.sah = null; } }
    if (this.kirli && (this.yazT += dt) > (this.kirli > 1 ? .5 : 12)) { this.yazT = 0; this.kirli = 0; KAR.kaydet(); } if ((this.koliT = (this.koliT || 0) - dt) < 0) { this.koliT = 1; this.koliler(); } this.sar(); if (this.sah) this.sahneKare(dt); this.kucak();
    if (C.mode() !== 'play' || C.race.on || KAR.mesgul()) { this.sak = 0; return; } if ((this.sak = (this.sak || 0) + dt) < 2.2) return;
    const o = this.ozet; if (o) { this.ozet = null; const b = this.benim; if (o.n >= 50 && o.sn > 60 || o.sg) { C.toast(SP.ozet(o, b), o.sg ? 7 : 5); this.sak = -4; if (o.bos.length) KAR.al('telefon')?.bildir?.('dukkanlarim'); return; } }
    const k = this.KL.shift(); if (!k) return; const q = this.B(k[0]); if (!q || k[1] === 'bos' && q.r > 0) return; const yz = SP.yazi(k[0], k[1], q); if (yz === null) return; C.toast(yz ? yz : k[1] === 'bos' ? `${q.a}: raflar boşaldı, mal getir` : `${q.a}: reklam bitti`, 4); C.snd.tone?.(660, 660, .12, .09, 'sine'); C.snd.tone?.(520, 520, .2, .08, 'sine', .13); this.sak = -3;
  },
  sakla() { if (this.kirli) { this.kirli = 0; KAR.simdiYaz(); } },
  // ---------- yaya caddesindeki dükkân: haritada kapısı görünür; arabayla giderken rota yanaşılan yere, inince kapıya ----------
  yayaYol() {
    const C = this.C; if (!DK.S.length) return; const U = this.uzL ||= DK.S.filter(s => YER.has(s.d.id) && s.dur && hypot(s.dur.x - s.kapi.x, s.dur.z - s.kapi.z) > 30).map(s => { s.simge = s.kapi; return s; }); if (!U.length || C.mode() !== 'play') return;
    const w = C.wp(), Y = C.yaya(), yur = !!Y?.on && !Y.yl, p = Y?.on ? Y.pos : C.P.pos, ayni = q => w && abs(w.x - q.x) < 1 && abs(w.z - q.z) < 1; for (const s of U) { const m = hypot(s.dur.x - p.x, s.dur.z - p.z); if (ayni(s.kapi) && !yur && m > 25) { C.hedef(s.dur.x, s.dur.z, s.d.ad); this.yy = s; return; } if (ayni(s.dur) && (w.ad === s.d.ad || !this.yy)) this.yy = s; }
    const s = this.yy; if (!s) return; if (yur && (!w || ayni(s.dur))) { const k = s.kapi, u = hypot(k.x - p.x, k.z - p.z); if (hypot(s.dur.x - p.x, s.dur.z - p.z) < 90 || u < 160) { this.yy = null; if (u > 14) { C.hedef(k.x, k.z, s.d.ad); const q = C.wp(); if (q) { q.yol = [[p.x, p.z], [k.x, k.z]]; q.km = u / 1000; q.t = Infinity; } /* yayaya düz çizgi: araba yollarından hesaplanan rota onu caddeden uzağa, kilometrelerce dolaştırıyordu */ C.toast(`${s.d.ad}: kapıya kadar yürü`, 3); } } } else if (!w && hypot(s.dur.x - p.x, s.dur.z - p.z) > 60 || w && !ayni(s.dur)) this.yy = null; // rota silindi ya da değişti
  },
  // ---------- toptancı ----------
  toptanci(id) { const g = TUR[YER.get(id).tur].grup, L = DK.hepsi('toptan').filter(q => q.d.top.tur === g); return L[0]?.d || null; }, malRota(id) { const d = this.toptanci(id); if (!d) return false; DK.rota(d); this.C.toast(`Rota: ${d.ad}`, 2.6); return true; },
  // ---------- koliler: bagajda ----------
  koliMal() { // koli ağı: çizim dosyasınınki, yoksa sade kutu
    if (this.km) return this.km; let g = null, m = null; if (CZ?.koli) try { CZ.koli(1, this.C.mob).traverse(o => { if (!g && o.isMesh) { g = o.geometry; m = o.material; } }); } catch { } if (!g) { if (!CZ && this.yuk) cizim(); if (!CZ && cizim.p) return null; g = new THREE.BoxGeometry(.42, .34, .32); g.translate(0, .17, 0); m = std({ color: 0xb98a55, roughness: .9 }); } g.computeBoundingBox(); const b = g.boundingBox; return this.km = { g, m, w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z, y0: b.min.y, cx: (b.max.x + b.min.x) / 2, cz: (b.max.z + b.min.z) / 2 };
  },
  koliler() {
    const BG = this.BG, n = KAR.odunc ? 0 : this.yuk; let m = this.kmesh; if (!BG || !n) { if (m) m.visible = false; return; } const b = BG.ben, K = this.koliMal(); if (!b?.ic || !K) { if (m) m.visible = false; return; } if (!m) { m = this.kmesh = new THREE.InstancedMesh(K.g, K.m, 30); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
    const es = KAR.es && !KAR.odunc ? KAR.es.doluluk?.() || 0 : 0, an = b.id + round(n / 500) + '.' + (es > 0); m.visible = true; if (m.parent !== b.ic) b.ic.add(m); if (this.kan === an) return; const ic = this.BAG?.[b.id]?.ic; if (!ic) return; if (!b._d) b.nokta(); const Du = b._d; if (!Du) return; this.kan = an;
    // taban çevresi P: arkadan öne [z, yarı en]; eşya varsa koliler ön yarıya dizilir
    const P = ic.P, z0 = P[0][0], z1 = P[P.length - 1][0], en = z => { let w = P[0][1]; for (let i = 1; i < P.length; i++) if (z >= P[i][0]) w = P[i][1]; else { const t = clamp((z - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1), 0, 1); w = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; break; } return w; }, ty = (ic.raf || ic.on || ic.tav || (ic.bos ? ic.y + .75 : ic.y + .5)) - ic.y - .03;
    let o = min(1, ty / K.h); if (o < .62) o = .62; const w = K.w * o + .012, h = K.h * o + .004, d = K.d * o + .012, bz = es ? z0 + (z1 - z0) * .5 : z0 + .05, kat = max(1, min(ic.tav ? 4 : 3, floor(ty / h + .02))), Y = [], ist = clamp(ceil(n / 1700), 1, 30); for (let k = 0; k < kat; k++) for (let z = z1 - .03 - d / 2; z - d / 2 > bz - .02; z -= d) { const g = min(en(z - d / 2), en(z + d / 2)) - .02, a = floor(2 * g / w); for (let i = 0; i < a; i++) Y.push([(i - (a - 1) / 2) * w, ic.y + .008 + k * h, z]); }
    const q = this.v ||= new THREE.Vector3(), M = this.m4 ||= new THREE.Matrix4(); let i = 0; for (const [x, y, z] of Y) { if (i >= ist) break; q.set((ic.x || 0) + x, y, z); Du.disina(q); M.makeRotationY((Du.a || 0) + (((i * 37) % 11) / 11 - .5) * .07).scale(q2.set(o, o, o)); M.setPosition(q.x, q.y - K.y0 * o, q.z); m.setMatrixAt(i++, M); } m.count = i; m.instanceMatrix.needsUpdate = true;
  },
  // ---------- malı indirme: kutu taşıyan karakter ----------
  sahneAc(id) {
    const C = this.C, Y = C.yaya(); if (this.sah || !Y?.on || Y.is || Y.gec || Y.yl || Y.tr_ || Y.yum_ || Y.ds > 0) return; const r = this.indir(id); if (!r.ok) { if (r.neden) C.toast(r.neden, 2.8); return; } KAR.simdiYaz(); // para ve mal işlemi bitti; sahne yalnız görüntü
    const s = DK.S.find(q => q.d.id === id), k = s.kapi, W = C.W, gy = (x, z, y) => Y.zemin ? Y.zemin(x, z, y + .4, {}).y : W.ground(x, z, y + 1).y, q = Y.kutu?.(C.P);
    const arac = (x, z, e = .34) => { if (!q) return false; const dx = x - q.x, dz = z - q.z; return abs(dx * q.c - dz * q.s) < q.hx + e && abs(dx * q.s + dz * q.c) < q.hz + e; }, acik = (x, z) => { const y = gy(x, z, k.y); return abs(y - k.y) < .7 && !arac(x, z) && (!Y.bos || Y.bos(x, z, y)); };
    let u = 1, ay = 0, en = -9; for (const a of [0, .5, -.5, .95, -.95, 1.3, -1.3]) { let m = 0; const X = sin(s.d.yaw + a), Z = cos(s.d.yaw + a); for (let b = .4; b <= 4.21 && acik(k.x + X * b, k.z + Z * b); b += .4) m = b; const p = m - abs(a) * .7; if (m >= 1 && p > en + .01) { en = p; u = m; ay = a; } } // kapıya engelsiz varılan en uzun yön; araba kapının önündeyse yandan
    const yo = s.d.yaw + ay, ux = sin(yo), uz = cos(yo), ky = [1.1, -1.1].find(e => acik(k.x + ux * u + uz * e, k.z + uz * u - ux * e)) || 0;
    const S = this.sah = { id, n: r.n, t: 0, faz: 'perde', dolu: 0, a: { x: k.x + ux * u, z: k.z + uz * u }, b: { x: k.x, z: k.z }, yon: yo + PI, kap: s.d.yaw + PI, yig: null }; const git = () => { if (this.sah !== S) return; const p = Y.pos; if (!Y.on) { this.sahneBit(1); return; } p.x = S.a.x; p.z = S.a.z; p.y = gy(p.x, p.z, k.y); Y.vel.x = Y.vel.y = Y.vel.z = 0; Y.yon = S.yon; Y.cy = S.yon + (ay > 0 ? -.95 : .95); Y.ct = 0; Y.cp = .16; if (Y.uz === 3) Y.uz = 1; Y.sabitle?.(); S.faz = 'yuru'; S.t = 0; S.el = 1; C.snd.hiss?.(.12, .06, 700); this.yigin(S, ky, uz, ux); };
    Y.stkSifir?.(); if (Y.perde) Y.perde(git); else git();
  },
  yigin(S, ac, uz, ux) { // başlangıçta yanda bekleyen koliler (ac: yana uzaklık, 0 kaldırır)
    const C = this.C; if (S.yig) { S.yig.removeFromParent(); S.yig = null; } if (!ac) return; const n = clamp(round(S.n / 3000), 1, 9), g = CZ?.koli ? CZ.koli(n, C.mob) : null; if (!g) return; const x = S.a.x + uz * ac, z = S.a.z - ux * ac; g.position.set(x, C.W.ground(x, z, C.yaya().pos.y + 1).y, z); g.rotation.y = S.yon + .3; g.traverse(o => { o.frustumCulled = false; }); C.scene.add(g); S.yig = g;
  },
  sahneKare(dt) {
    const S = this.sah, C = this.C, Y = C.yaya(); if (!Y?.on || C.mode() !== 'play' || Y.yl || S.faz !== 'perde' && Y.st > .5) { this.sahneBit(1); return; } S.t += dt; if (S.faz === 'perde') { if (S.t > 3) this.sahneBit(1); return; }
    Y.ct = 0; /* kamera yanda kalsın, kutu görünsün; oyuncu yine çevirebilir */ if (S.faz === 'yuru') { const p = Y.pos, dx = S.b.x - p.x, dz = S.b.z - p.z, d = hypot(dx, dz); if (d < .12 || S.t > 4.5) { S.faz = 'koy'; S.t = 0; Y.vel.x = Y.vel.z = 0; } } else if (S.faz === 'koy') { if (S.el && S.t > .45) { S.el = 0; S.dolu = 1; this.yigin(S, 0); C.snd.tone?.(150, 80, .1, .16, 'sine'); C.snd.hiss?.(.08, .1, 900); this.yansit(S.id); } if (S.t > .95) this.sahneBit(); }
  },
  sahneBit(kes) { const S = this.sah; if (!S) return; this.sah = null; this.yigin(S, 0); this.yansit(S.id); const C = this.C, q = this.B(S.id); if (!q) return; C.snd.ding?.(); const k = this.yuk; C.toast(`${q.a}: ${tl(S.n)} mal rafa girdi, ${tl(S.n * KAT)} satacak${k ? `. Arabanda ${tl(k)} mal kaldı` : ''}`, 4.5); if (kes) this.kucak(); },
  sar() { // yürüyen kişiye takılır: sahnede adımları biz atarız, kollar kutuyu tutar
    const Y = this.C.yaya(); if (!Y) return; if (!Y.isy_) { Y.isy_ = 1; const { adim, tus } = Y; Y.adim = (h, inp) => { const S = this.sah; if (!S || S.faz === 'perde') return adim.call(Y, h, inp); const p = Y.pos, v = Y.vel, o = Y.o_, dx = S.b.x - p.x, dz = S.b.z - p.z, d = hypot(dx, dz), hz = S.faz === 'yuru' ? min(1.55, .5 + S.t * 3) : 0, u = min(d, hz * h); if (d > .01) { p.x += dx / d * u; p.z += dz / d * u; } v.x = d > .05 ? dx / d * hz : 0; v.z = d > .05 ? dz / d * hz : 0; v.y = 0; Y.yer = 1; Y.mx = Y.mz = Y.zip = Y.don = 0; Y.frn = Y.dnp = Y.dnw = 0; const yn = S.faz === 'koy' ? S.kap : S.yon, e = atan2(sin(yn - Y.yon), cos(yn - Y.yon)); Y.yon += e * min(1, h * 9); const g = Y.zemin(p.x, p.z, p.y + .3, this.gz_ ||= { y: 0, ny: 1, s: 0 }); if (abs(g.y - p.y) < .6) p.y = g.y; o.x = p.x; o.y = p.y; o.z = p.z; o.a = Y.yon; }; Y.tus = () => { if (this.sah) return; return tus.call(Y); }; }
    if (Y.har && Y.har !== this.hh) { const H = this.hh = Y.har, poz = H.poz; H.poz = (dt, s, z) => { poz.call(H, dt, s, z); if (this.sah?.el) this.kollar(Y.ben, H); }; }
  },
  kollar(B, H) { const b = B?.b; if (!b?.[16]) return; const e = this.sah.faz === 'koy' ? clamp(this.sah.t / .45, 0, 1) : 0, k = (i, x, z) => { const r = b[i].rotation; r.x = x; r.y = 0; r.z = z; }; k(14, .06 - e * .35, -.24); k(15, -1.12 + e * .3, 0); k(7, .06 - e * .35, .24); k(8, -1.12 + e * .3, 0); if (e) { b[1].rotation.x += .3 * e; b[2].rotation.x += .25 * e; } H.parmak?.(17, 1, .6); H.parmak?.(10, -1, .6); },
  kucak() { // kucaktaki koli
    const S = this.sah, Y = this.C.yaya(), B = Y?.ben, v = !!(S?.el && B?.g); let m = this.kk; if (!v) { if (m) m.removeFromParent(); return; } if (!m) { const K = this.koliMal(); if (!K) return; m = this.kk = new THREE.Mesh(K.g, K.m); m.castShadow = true; m.frustumCulled = false; } if (m.parent !== B.g) B.g.add(m); const e = S.faz === 'koy' ? clamp(S.t / .45, 0, 1) : 0, h = B.cins ? .06 : 0; m.position.set(0, .86 - h - e * .38, .34 - h * .5 + e * .1); m.rotation.x = 0;
  }
};
const q2 = new THREE.Vector3();
// ---------- yönetici paneli: denemeyi çabuklaştıran düğmeler (js/yonetici.js gösterir, yalnız oyunun sahibine) ----------
const uzak = (C, q) => { const y = C.yaya(), p = y?.on ? y.pos : C.P.pos; return hypot(q.x - p.x, q.z - p.z); }, yakinlar = (C, L) => [...L].sort((a, b) => uzak(C, YER.get(a)) - uzak(C, YER.get(b)));
async function gotur(C, d) { // ışınla; yürüyerek girilen dükkânda kapının önüne indir
  const m = KAR.mesgul(); if (m) return C.toast(m, 2.6); const s = DK.S.find(q => q.d.id === d.id), t = s?.hedef; if (!t) return C.toast('Yer bulunamadı', 2.6); if (C.mode() !== 'play') C.play(); await C.isinla(t.x, t.z, t.yaw, t.y, s.d.ad); if (s.d.top) return C.toast(s.d.ad, 2.6);
  const Y = C.yaya(), k = s.kapi; if (!Y) return; if (!Y.on) { if (Y.ben) Y.in(1); else { Y.tus(); for (let i = 0; i < 80 && !Y.on; i++) await new Promise(r => setTimeout(r, 100)); } } if (!Y.on) return C.toast(s.d.ad + ': arabadan in, kapıya yürü', 3); KAR.yuruk(); Y.is = null; const p = Y.pos; p.x = k.x + sin(s.d.yaw) * .5; p.z = k.z + cos(s.d.yaw) * .5; p.y = k.y; Y.vel.x = Y.vel.y = Y.vel.z = 0; Y.yon = Y.cy = s.d.yaw + PI; Y.sabitle(); C.toast(s.d.ad, 2.6);
}
const deneler = C => {
  const T = (t, s = 3) => C.toast(t, s), B = 'Dükkân', once = () => T('Önce bir dükkân al'), hep = (ad, f) => ({ bolum: B, ad, f() { const L = IS.benim; if (!L.length) return once(); const n = KAR.islem(() => { for (const id of L) f(id, D().L[id]); }); for (const id of L) IS.yansit(id); IS.ek?.yenile?.(); return n; } });
  const dol = hep('Raflar dolsun', (id, q) => { q.r = rafCiro(id); q.u = 0; }), bos = hep('Raflar boşalsın', (id, q) => { q.r = 0; q.u = 0; IS.bosaldi(id, q); });
  return [
    { bolum: B, ad: 'Bedava dükkân al (en yakın)', f() { const id = yakinlar(C, IS.YERLER.map(y => y.id).filter(i => !IS.B(i)))[0]; if (!id) return T('Bütün dükkânlar zaten senin'); const r = IS.al(id, '', 1), m = uzak(C, YER.get(id)); T(r.ok ? `${IS.B(id).a} artık senin: ${YER.get(id).semt}, ${m < 995 ? round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'} ötede` : r.neden || 'Alınamadı', 4); } },
    { bolum: B, ad: dol.ad, f() { if (dol.f()) T('Bütün dükkânlarında raflar doldu'); } }, { bolum: B, ad: bos.ad, f() { if (bos.f()) T('Raflar boşaldı, satış durdu'); } },
    { bolum: B, ad: '1 saat geçsin', f() { const L = IS.benim; if (!L.length) return once(); let n = 0; IS.sessiz = 1; try { KAR.islem(() => { for (const id of L) for (let i = 0; i < 3600; i++) { const q = D().L[id]; if (!(q?.r > 0 || q?.s)) break; n += IS.canli(id, q, 1); SP.canli(id, q, 1); } }); } finally { IS.sessiz = 0; } for (const id of L) IS.yansit(id); IS.ek?.yenile?.(); T(n ? `1 saat geçti: ${tl(n)} satış, para kasada` : 'Raflar boş, satış olmadı. Önce mal getir', 4); } },
    { bolum: B, ad: 'Kasaya 10.000 ₺', f() { const id = yakinlar(C, IS.benim)[0]; if (!id) return once(); if (KAR.islem(() => { D().L[id].k += 10000; })) { IS.ek?.yenile?.(); T(`${IS.B(id).a}: kasada ${tl(IS.B(id).k)} var`); } } },
    { bolum: B, ad: 'En yakın dükkânıma ışınla', f() { const id = yakinlar(C, IS.benim)[0]; if (!id) return once(); return gotur(C, { id }).catch(e => { console.warn('ışınlama', e); T('Işınlanamadı'); }); } },
    { bolum: B, ad: 'Toptancıya ışınla', f() { const id = yakinlar(C, IS.benim)[0], d = id ? IS.toptanci(id) : DK.en_yakin('toptan')?.d; if (!d) return T('Toptancı bulunamadı'); return gotur(C, d).catch(e => { console.warn('ışınlama', e); T('Işınlanamadı'); }); } }];
};
export default function (KAR_, C) {
  if (!C.IZ) return; IS.C = C; KAR.isyeri = IS; D(); IS.zaman(); (KAR.DENE ||= []).push(...deneler(C)); SP.kur(C); KAR.kanca('kare', dt => { IS.kare(dt); }); addEventListener('pagehide', () => IS.sakla()); document.addEventListener('visibilitychange', () => { if (document.hidden) IS.sakla(); });
  import('./bagaj.js').then(m => { IS.BG = m.BAGAJ; IS.BAG = m.BAG; }).catch(() => { }); const p = import('./isyeri-ekran.js').then(m => { IS.ek = m.default(IS, KAR, C); }).catch(e => console.error('iş yeri ekranı', e)); KAR.kanca('kamera', (dt, pn) => IS.ek?.kamera?.(dt, pn, MODEL) || false); return p;
}
