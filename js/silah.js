/* SİLAH: kimde hangi silah, kaç mermi. Küçük dosya, açılışta yüklenir; modeller, nişan, ateş js/silah-is.js ve js/silah-ciz.js içinde, ilk gerektiğinde iner.
   import { SILAH } from './silah.js';
   SILAH.L                  liste: [{ id, no (1..5), ad, tur, alt, hasar, menzil (m), hiz (saniyede atış), sarjor, doldur (sn), fiyat() ₺, mermi: { ad, adet, fiyat() } }]   fiyatlar js/fiyat.js
   SILAH.bul('tabanca')     tek kayıt ya da null
   SILAH.var('tabanca')     bende var mı            SILAH.ekle('tabanca') → true / false (zaten varsa); şarjörü dolu gelir
   SILAH.cikar('tabanca')   kayıttan siler (satış)  → true / false       SILAH.satis('tabanca') → geri satış parası (%50)
   SILAH.mermi('tabanca')   yedek mermi             SILAH.mermi('tabanca', 24) → gerçekten eklenen adet (yer yoksa 0; taşıma sınırı SILAH.sinir(id))
   SILAH.sec('tabanca')     eline al → true / false SILAH.birak() kaldır              SILAH.elde → '' ya da kod
   SILAH.uygun()            '' ya da neden silah çıkarılamıyor (arabada, görevde, yarışta ...)
   SILAH.model('tabanca')   → Promise<THREE.Group> dükkân rafı ve dönen model için (silah +z'ye bakar, metre)      SILAH.simge('tabanca') → Promise<'<svg ..>'>
   SILAH.HEDEF              Set: poligon hedefleri. { x, y, z, r, nx, nz (yüzünün baktığı yön, isteğe bağlı), vur({ id, x, y, z, uzak, sapma }) }  sapma: merkezden metre
   SILAH.acik               kendi "Silahlı oyun" ayarı (true / false)
   Alışveriş örneği: KAR.islem(() => KAR.harca(s.fiyat(), s.ad) && SILAH.ekle(s.id)) */
import * as F from './fiyat.js';
const f = id => () => F.SILAH_F?.[id] || 0, m = (id, ad) => ({ ad, get adet() { return F.MERMI_F?.[id]?.[0] || 0; }, fiyat: () => F.MERMI_F?.[id]?.[1] || 0 });
// hasar: tek isabet; sacma: bir atıştaki tane; tepme: kamera (rad); dag: dağılma (rad); ses: işitilme (m)
const L = [
  { id: 'sopa', no: 1, ad: 'Beyzbol sopası', tur: 'Yakın', alt: 'Mermi istemez, yakındaki şeyleri devirir', hasar: 22, menzil: 1.9, hiz: 1.5, sarjor: 0, doldur: 0, tepme: 0, dag: 0, ses: 0, fiyat: f('sopa'), mermi: null },
  { id: 'tabanca', no: 2, ad: 'Meltem 12', tur: 'Tabanca', alt: 'Hafif, çabuk çıkar', hasar: 16, menzil: 70, hiz: 4.5, sarjor: 12, doldur: 1.6, tepme: .021, dag: .009, ses: 260, fiyat: f('tabanca'), mermi: m('tabanca', 'Tabanca mermisi') },
  { id: 'pompali', no: 3, ad: 'Lodos 6', tur: 'Pompalı tüfek', alt: 'Yakında çok güçlü, uzakta dağılır', hasar: 8, sacma: 8, menzil: 32, hiz: 1.15, sarjor: 6, doldur: .55, tek: 1, tepme: .058, dag: .034, ses: 380, fiyat: f('pompali'), mermi: m('pompali', 'Fişek') },
  { id: 'otomatik', no: 4, ad: 'Poyraz 30', tur: 'Otomatik tüfek', alt: 'Tetiği basılı tut, seri atar', hasar: 11, menzil: 150, hiz: 9.5, sarjor: 30, doldur: 2.2, oto: 1, tepme: .0125, dag: .0085, ses: 420, fiyat: f('otomatik'), mermi: m('otomatik', 'Tüfek mermisi') },
  { id: 'durbunlu', no: 5, ad: 'Samyeli 5', tur: 'Dürbünlü tüfek', alt: 'Çok uzağa, tek tek atar', hasar: 55, menzil: 420, hiz: .8, sarjor: 5, doldur: 2.8, tepme: .05, dag: .0006, ses: 600, fiyat: f('durbunlu'), mermi: m('durbunlu', 'Uzun menzil mermisi') },
];
const YUM = { id: 'yumruk', no: 0, ad: 'Yumruk', hasar: 8, menzil: 1.6, hiz: 3, sarjor: 0, doldur: 0 }; // js/yumruk.js
const bul = id => L.find(s => s.id === id) || (id === 'yumruk' ? YUM : null), tam = (v, a, b) => Number.isInteger(v) ? Math.min(b, Math.max(a, v)) : a;
let KAR = null, C = null, bek = null, M = null; // M: çalışan motor (silah-is.js)
const sinir = id => (bul(id)?.sarjor || 0) * (id === 'pompali' || id === 'durbunlu' ? 8 : 10);
// kayıt: { s: { kod: [şarjörde, yedek] }, o: silahlı oyun, g: kaç kez anlatıldı }
const temiz = q => { const s = {}, k = q.s && typeof q.s === 'object' ? q.s : {}; for (const a of L) if (Object.hasOwn(k, a.id) && Array.isArray(k[a.id]) && k[a.id][2] !== 1) s[a.id] = [tam(k[a.id][0], 0, a.sarjor), tam(k[a.id][1], 0, sinir(a.id))]; return { s, o: q.o === 1 ? 1 : 0, g: tam(q.g, 0, 9) }; };
const d = () => { const q = KAR?.depo('silah'); return q ? (q.s ? q : KAR.depo('silah', temiz)) : { s: {}, o: 0, g: 9 }; };
export const SILAH = {
  L, bul, sinir, HEDEF: new Set(), get d() { return d(); }, get motor_() { return M; },
  var(id) { return !!bul(id) && Object.hasOwn(d().s, id); },
  get benim() { return L.filter(s => this.var(s.id)); },
  ekle(id) { const s = bul(id); if (!s || this.var(id) && d().s[id][2] !== 1) return false; d().s[id] = [s.sarjor, 0]; KAR.kaydet(); M?.degisti(); return true; },
  cikar(id) { if (!this.var(id) || d().s[id][2] === 1) return false; if (this.elde === id) this.birak(); delete d().s[id]; KAR.kaydet(); M?.degisti(); return true; },
  // görev için ödünç silah (js/dusman.js, cete.js, soygun.js): odunc(kod, yedek mermi), bitince oduncAl(). ac(): motoru şimdiden yükler. duy(x, z, r): silah sesi duyuldu. gorev = 1: süren görev silahla yapılır, KAR.mesgul silahı engellemez
  odunc(id, n = 0) { const s = bul(id); if (!s) return false; if (!this.var(id)) { d().s[id] = [s.sarjor, Math.min(n, sinir(id)), 1]; KAR.kaydet(); M?.degisti(); } return true; },
  oduncAl() { for (const id of Object.keys(d().s)) if (d().s[id][2] === 1) { if (this.elde === id) this.birak(); delete d().s[id]; KAR.kaydet(); M?.degisti(); } },
  ac() { return motor(); }, duy: null, gorev: 0,
  satis: id => Math.round(((bul(id)?.fiyat() || 0) * .5) / 10) * 10,
  sarjor(id) { return d().s[id]?.[0] || 0; },
  mermi(id, n) { const a = d().s[id]; if (!a) return 0; if (n === undefined) return a[1]; if (!Number.isInteger(n) || !bul(id).sarjor) return 0; const e = Math.max(0, Math.min(n, sinir(id) - a[1])); if (e) { a[1] += e; KAR.kaydet(); M?.degisti(); } return e; },
  get elde() { return M?.el || ''; },
  sec(id) { if (!this.var(id) || this.uygun()) return false; motor().then(q => q?.al(id)); return true; },
  birak() { M?.birak(); },
  uygun() { // '' ise silah çıkabilir
    if (!C) return 'Oyun açılıyor'; const Y = C.yaya(); if (!Y?.on || Y.is || Y.gec) return 'Silah yalnız yürürken çıkar'; if (Y.yl) return 'Arabada silah çıkmaz'; if (KAR.es?.oturuyor) return 'Otururken silah çıkmaz'; if (KAR.es?.tas) return 'Önce elindekini bırak'; if (C.FR?.()?.on) return 'Serbest görüşte silah çıkmaz'; if (M?.CAN?.baygin) return 'Şimdi olmaz'; const n = this.gorev ? '' : KAR.mesgul(); if (n) return n.replace(/ olmaz$/, ' silah çıkmaz'); return '';
  },
  async model(id) { const c = await import('./silah-ciz.js'); return new c.SilahModel(id).g; },
  async simge(id) { return (await import('./silah-ciz.js')).simge(id); },
  get acik() { return d().o === 1; }, set acik(v) { d().o = v ? 1 : 0; KAR.kaydet(); }
};
function motor() { return bek ||= import('./silah-is.js').then(q => M = new q.Motor(SILAH, KAR, C)).catch(e => { console.warn('silah dosyası', e?.message); setTimeout(() => bek = null, 4000); return null; }); }
const hata = {}; let dk = 0;
export default function (kar, c) {
  KAR = kar; C = c; KAR.depo('silah', temiz); KAR.koy('silah', SILAH); // telefon açılınca silah iner, can.js ayarı buradan okur
  // her karede: motor yoksa ucuz bir bakış, varsa kendi işi
  KAR.kanca('kare', dt => { if (M) { M.kare(dt); return; } if ((dk -= dt) > 0) return; dk = .6; if (C.yaya()?.on && (SILAH.benim.length || SILAH.acik)) { motor(); return; } for (const p of C.net.peers.values()) if (p.sl?.[0] > 0 && p.y) { motor(); return; } });
  KAR.kanca('tus', (k, e) => {
    if (C.mode() !== 'play' || !C.yaya()?.on || KAR.imlec || KAR.es?.oturuyor) return false; const n = /^Digit([1-5])$/.exec(k)?.[1];
    if (n) { const s = L[n - 1]; if (!SILAH.benim.length) return false; if (!SILAH.var(s.id)) { C.toast(`${s.ad} sende yok, silahçıdan alabilirsin`, 2.4); return true; } if (SILAH.elde === s.id) { SILAH.birak(); return true; } const u = SILAH.uygun(); if (u) C.toast(u, 2.2); else SILAH.sec(s.id); return true; }
    if (k === 'KeyR' && SILAH.elde) { M.doldur(1); return true; } return false;
  });
  // ayar satırı ve tuş listesi
  const D = document, set = D.getElementById('set'), son = D.getElementById('sS')?.closest('label'); if (set && son) { const l = D.createElement('label'), s = D.createElement('span'), q = D.createElement('select'); l.className = 'set'; s.textContent = 'Silahlı oyun'; q.id = 'sSl'; for (const [v, t] of [[0, 'Kapalı'], [1, 'Açık']]) q.append(new Option(t, v)); q.value = SILAH.acik ? 1 : 0; q.onchange = () => { SILAH.acik = q.value === '1'; C.toast(q.value === '1' ? 'Silahlı oyun açık: bu ayarı açık olan oyuncular birbirini vurabilir' : 'Silahlı oyun kapalı: kimse sana zarar veremez, sen de kimseye', 4); }; l.append(s, q); son.after(l); }
  const ky = set?.querySelector('.keys'); if (ky && !ky.querySelector('[data-sl]')) for (const [a, b] of [['1 – 5', 'Yürürken silah seç, yeniden basınca kaldır'], ['Sağ, sol tık', 'Elinde silah varken nişan al, ateş et'], ['R', 'Elinde silah varken doldur']]) { const x = D.createElement('b'), y = D.createElement('span'); x.textContent = a; y.textContent = b; x.dataset.sl = 1; ky.append(x, y); }
}
