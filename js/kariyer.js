/* KARİYER: para, arabalar, parçalar, defter, olaylar. Fiyatlar js/fiyat.js, dükkânlar js/dukkan.js içinde.
   Kayıt: SV.kar (localStorage ufuk1 içinde). Nakit eskisi gibi SV.yuk.p, ama yalnız buradaki harca/kazan değiştirir.

   import { KAR } from './kariyer.js';
   PARA       KAR.para                      eldeki nakit (₺, tam sayı)
              KAR.harca(500, 'Berber')      → true / false (yetmezse hiçbir şey olmaz)      KAR.kazan(250, 'XP panosu')
              KAR.defter                    son 30 hareket, yeniden eskiye: [{ t: saniye, n: -500, ne: 'Berber' }]
   ARABALAR   KAR.arabalar                  kendi arabalarının kodları: ['tof', 'civ']          KAR.var('civ')   KAR.simdi (son kullandığın kendi araban)
              KAR.binili → 'tak'            şu an altındaki araba; KAR.odunc → null ya da { id, neden: 'is' | 'yuk' | 'yaris' | 'deneme' }
              KAR.kayit('civ')              → { f: ödenen, t: alış zamanı, km, p: parçalar } (yalnız okuyun)
              KAR.satinAl('civ', '#d01018', { teslimat: true, bedava: false }) → { ok, neden, n }   parayı alır, arabayı garaja koyar, hemen kaydeder
              KAR.sat('civ')                → { ok, neden, n }   %60; son araba, görevdeki araba satılmaz. Altındaki satılırsa başka araban gelir
              KAR.ekle(id, renk) hediye     KAR.cagir('civ', { x, z, yaw, y }) → { ok, neden }   araban oraya gelir (yer yoksa en yakın yol kenarı);
                                            yürürken de çalışır, binmezsin. Altındaki garaja gider. Yarışta ve görevde olmaz
              KAR.mesgul()                  '' ya da neden ('Görev sürerken olmaz'): alışverişten, çağırmadan önce sorun
   PARÇALAR   kod kısa yazı: 'alan:değer' ('jt:3', 'par.rz:2', 'motor:1', 'boya:#d01018')   araba başına, ödenen hep senin
              KAR.parcaVar('tof', 'jt:3')   KAR.parcaAl('tof', ['jt:3', 'par.rz:2'], 2100, 'Modifiye') → true / false (para, kayıt, olay tek işlemde)
              KAR.sayi('tof', 'motor') → 0  KAR.sayiYaz('tof', 'motor', 2)   araba başına küçük sayılar (performans kademesi). specOf içinde kullanılabilir
              KAR.renk(id, '#rrggbb')   KAR.far(0..3)   KAR.plaka('34 ABC 12')   KAR.yika()   görünümü değiştirir ve kaydeder (para almaz)
              KAR.eski                      { mod, par, ses, col, led } ya da null: kariyerden önceki bedava modifiyeler ("Eski tarzın")
   İŞLEM      KAR.islem(() => { if (!KAR.harca(..)) return false; ...; }) → true / false   ortasında hata olursa her şey geri alınır, sonunda hemen kaydeder
   SAYAÇ      KAR.say('berber') bir artırır, KAR.sayac('berber') okur. Hazır sayaçlar: is, is.taksi .. is.yuk, yaris, birinci, km, kazanc, harcama, alis, satis, mod, dukkan
   DEPO       KAR.depo('hedef', o => ({ bol: +o.bol || 0 }))   dosyanıza özel kayıt nesnesi (en çok 20 KB). İşlev bozuk veriyi temizler.
              Nesneyi saklamayın, her seferinde KAR.depo('hedef') deyin; değiştirince KAR.kaydet() (birazdan) ya da KAR.simdiYaz() (hemen)
   OLAYLAR    const birak = KAR.on('para', e => ...)
              'para' { n, ne, para }   'araba' { tip: 'al' | 'sat' | 'degis' | 'cagir', id }   'mod' { id, kodlar, n }   'basladi' {}
              'is' { id: 'taksi' | .. | 'yuk', n, sev }   'yaris' { ev, tur, sira, rekor, n }   'dukkan' { d, tip }  (dükkâna girildi)
   BAŞLANGIÇ  KAR.basladi → oluşturma ekranı bitti mi; bitince KAR.basla()
   MENÜ       KAR.hedef = { ad: 'İlk modifiyeni taktır', alt: '500 ₺', oran: .4 }   menüde görünür (null: gizle)
              KAR.koy('telefon', { ac() {} })   menüdeki Telefon düğmesi bunu açar. KAR.al('telefon') başka dosyadan ister. Adlar serbest
   EK DOSYALAR js/baslangic.js, telefon.js, galeri.js, modifiyeci.js, can.js, market.js, silah.js, silahci.js varsa açılışta yüklenir (ağır parçaları kendiniz sonra import edin).
              Dosyanın üst düzeyinde DUKKAN.push(...); export default function (KAR, C) { ... } oyun hazır olunca bir kez çağrılır.
              C: { W, scene, P, SV, cam, R, sky, snd, fx, el, toast, PS, race, net, ghosts, traffic, props, inp, keys, orbit, IDS, LED, MAP, IZ, mob (küçük ekran),
                   open(p), play(), mode() 'play' | 'menu', panel(), isinla(x, z, yaw, y, ad), hedef(x, z, ad), perde(ad, iş), koy(x, z, yaw, y) arabayı koy,
                   touch(), yaya(), view(), gorev(), ms(), oda(), KR(), MD(), FR(), hour(), derle(nesne) gölgelendiriciyi önceden hazırla, addXP(n), save() }
              KAR.kanca('kare', dt => {})                her karede                  KAR.kanca('tus', (kod, e) => true)   tuşu siz aldınız (Escape dahil)
              KAR.kanca('girdi', (inp, dt) => true)      gaz, fren, direksiyonu siz yazdınız
              KAR.kanca('kamera', (dt, panel) => true)   kamerayı siz koydunuz        KAR.kanca('saat', h => 13)   ışık için başka saat
              KAR.panel('galeri', { ac(o) {}, kapat() {}, esc() {} })   id'si aynı olan <section class="panel" hidden> sizin; KAR.ac('galeri', o) açar, C.play() kapatır.
              KAR.imlec = true                           oyun sürerken imleç serbest kalsın (telefon ekranı gibi)
   DENEME     ?kar=yeni  yeni oyuncu, ?kar=zengin  5.000.000 ₺; ikisi de kayda dokunmaz, yalnız bu bilgisayardaki kopyada çalışır */
import { SPECS } from './physics.js';
import { cleanPlate } from './car.js';
import { tl, on as onluk, fiyat, teslimat, satis, satilik, ISARAC, var_, yarisOdul, beceriOdul, BECERI_DK, radarOdul, PANO, isCarpan, yukCarpan } from './fiyat.js';
const { min, max, round, floor, abs, hypot, exp } = Math, clamp = (v, a, b) => min(b, max(a, v)), nes = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, sayi = (v, a, b, y = 0) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : y;
const AD = /^[a-z0-9][a-z0-9_]{0,23}$/i, KOD = /^[\wçğıöşü.:|#\- ]{1,40}$/i, RENK = /^#[0-9a-f]{6}$/i, EN = 1e9, KALAN = 30, simdiSn = () => floor(Date.now() / 1000), arabaYeni = f => ({ f, t: simdiSn(), km: 0, p: [], x: {} });
const sozlukler = (o, f, n = 80) => { const c = {}; for (const k of Object.keys(nes(o)).slice(0, n)) if (AD.test(k)) { const v = f(o[k]); if (v !== undefined) c[k] = v; } return c; }, kisa = u => v => typeof v === 'string' && v.length <= u && v ? v : undefined, renkli = v => typeof v === 'string' && RENK.test(v) ? v : undefined;
// ---------- doğrulama: ne gelirse gelsin düzgün bir kariyer döner ----------
export function dogrula(h) {
  h = nes(h); const k = { v: 1, b: h.b ? 1 : 0, a: {}, i: 'tof', h: [], c: {}, eski: null, x: {} };
  for (const id of Object.keys(nes(h.a)).slice(0, 80)) { const q = h.a[id]; if (!q || !AD.test(id) || ISARAC.includes(id)) continue; k.a[id] = { f: round(sayi(q.f, 0, EN)), t: floor(sayi(q.t, 0, 1e11)), km: sayi(q.km, 0, 1e7), p: (Array.isArray(q.p) ? q.p : []).filter(s => typeof s === 'string' && KOD.test(s)).slice(0, 600), x: sozlukler(q.x, v => typeof v === 'number' && Number.isFinite(v) ? v : undefined, 40) }; }
  if (!Object.keys(k.a).some(var_)) k.a.tof = arabaYeni(0); // garaj hiç boş kalmaz. Bu sürümde bulunmayan araba kayıtta durur, yalnız gösterilmez
  k.i = typeof h.i === 'string' && Object.hasOwn(k.a, h.i) && var_(h.i) ? h.i : Object.keys(k.a).find(var_);
  if (Array.isArray(h.h)) for (const q of h.h.slice(0, KALAN)) if (Array.isArray(q) && Number.isFinite(q[1]) && typeof q[2] === 'string') k.h.push([floor(sayi(q[0], 0, 1e11)), round(clamp(q[1], -EN, EN)), q[2].slice(0, 40)]);
  for (const s of Object.keys(nes(h.c)).slice(0, 200)) if (/^[a-z0-9.]{1,20}$/i.test(s)) k.c[s] = sayi(h.c[s], 0, EN);
  if (h.eski && typeof h.eski === 'object') { const e = nes(h.eski); k.eski = { mod: sozlukler(e.mod, kisa(40)), par: sozlukler(e.par, kisa(80)), ses: sozlukler(e.ses, kisa(20)), col: sozlukler(e.col, renkli), led: floor(sayi(e.led, 0, 3)) }; }
  for (const s of Object.keys(nes(h.x)).slice(0, 60)) if (AD.test(s) && h.x[s] && typeof h.x[s] === 'object') try { if (JSON.stringify(h.x[s]).length < 20000) k.x[s] = h.x[s]; } catch { } return k;
}
// kaydın geri kalanı (renk, modifiye, rekor): yalnız doğru türdeki değerler kalır
function temizle(S, D) {
  const y = nes(S.yuk), sy = {}; for (const k in y) if (AD.test(k) && Number.isFinite(Number(y[k]))) sy[k] = Number(y[k]); sy.p = floor(sayi(sy.p, 0, EN)); S.yuk = sy;
  S.xp = floor(sayi(S.xp, 0, EN)); S.col = { ...D.col, ...sozlukler(S.col, renkli) }; S.mod = sozlukler(S.mod, kisa(40)); S.par = sozlukler(S.par, kisa(80)); S.ses = sozlukler(S.ses, kisa(20));
  for (const k of ['best', 'rad']) S[k] = sozlukler(S[k], v => typeof v === 'number' && v > 0 && v < 1e7 ? v : undefined, 300); S.kir = sozlukler(S.kir, v => Array.isArray(v) ? [sayi(v[0], 0, 1), sayi(v[1], 0, 1)] : undefined);
  S.boards = (Array.isArray(S.boards) ? S.boards : []).filter(v => typeof v === 'number' || typeof v === 'string' && v.length < 20).slice(0, 500); S.mes = nes(S.mes); S.plate = cleanPlate(S.plate); S.nick = adTemiz(S.nick); const tam = (v, a, b, y) => Number.isInteger(v) && v >= a && v <= b ? v : y; S.q = tam(S.q, -1, 3, -1); S.sky = S.hv ? tam(S.sky, -1, 4, -1) : tam(S.sky, 1, 2, -1); S.hv = 1; /* ilk kez: hava otomatik */ S.steer = tam(S.steer, 0, 1, 0); S.kam = tam(S.kam, 0, 4, 0); S.hour = sayi(S.hour, 0, 24, 16.6) % 24; if (!/^[0-9a-z]{0,12}$/.test(S.gor)) S.gor = '';
}
const al = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }; // depo kapalıysa boş
const adTemiz = s => String(s ?? '').replace(/[<>\u0000-\u001f]/g, '').slice(0, 14);
// başka yerden gelen kayıt (ilerleme kodu, öbür sekme): yalnız taşınan alanlar, temizlenmiş
const suz = (h, D) => { const v = JSON.parse(JSON.stringify(D)); for (const k of TASI) if (typeof h[k] === typeof v[k] && h[k] !== null) v[k] = h[k]; v.kar = dogrula(v.kar); temizle(v, D); return v; };
// ---------- ek dosyalar ----------
const MODUL = ['fx-cevre', 'kis', 'yilbasi', 'hasar', 'olay', 'spor-ciz', 'muzik', 'ortam-ses', 'disko', 'barlar-mekan', 'isyeri', 'hesap', 'ev', 'esya', 'baslangic', 'dovmeci', 'telefon', 'galeri', 'modifiyeci', 'can', 'market', 'silah', 'silahci', 'yaris', 'petyik', 'davet', 'yarislobi', 'davet-harita', 'yumruk', 'siper', 'heli', 'spor', 'cete', 'ortakgorev', 'yonetici', 'emlak', 'olum', 'arac-ates', 'aranma', 'hikaye', 'ses-ayar', 'arama', 'isler', 'karakter-ara', 'elde-telefon', 'banka', 'sokak-soygun', 'telefon-yigin', 'su-dalga'], YUKLU = [];
export const TASI = ['kar', 'yuk', 'mes', 'xp', 'boards', 'best', 'rad', 'col', 'mod', 'par', 'ses', 'gor', 'plate', 'nick', 'led', 'kir', 'trl', 'seen'];
let SV = null, D0 = null, K = dogrula(null), kuyruk = null; const DOG = new Map(), DIN = new Map(), KAN = { kare: [], tus: [], girdi: [], kamera: [], saat: [] }, PAN = new Map(), KOY = new Map();
const yay = (ne, e) => { if (kuyruk) { kuyruk.push([ne, e]); return; } for (const f of [...DIN.get(ne) || []]) try { f(e); } catch (x) { console.error('kariyer olayı ' + ne, x); } };
const kancala = (ad, ...a) => { const L = KAN[ad]; for (let i = L.length - 1; i >= 0; i--) { const f = L[i]; try { const r = f(...a); if (r) return r; } catch (x) { console.error('kanca ' + ad, x); if ((f.kotu = (f.kotu || 0) + 1) > 3) L.splice(i, 1); } } }; // üst üste hata veren kanca sökülür
export const KAR = {
  deneme: '', C: null, od: null, imlec: false, geriAl: null, _n: '', _hedef: null, _m: 0, _b: [], fiyat, tl,
  // ---------- kayıt ----------
  once(s) { SV = s; D0 = JSON.parse(JSON.stringify(s)); if (typeof location === 'undefined') return; const q = /[?&]kar=(yeni|zengin)\b/.exec(location.search)?.[1]; if (q && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) this.deneme = q; },
  oku() { // kayıt okununca bir kez (main.js): bozuk ya da eski kayıttan düzgün kariyer kurar, SV.car'ı kendi arabana çevirir
    if (this.deneme) { for (const k of TASI) SV[k] = JSON.parse(JSON.stringify(D0[k])); SV.kar = { v: 1 }; if (this.deneme === 'zengin') { SV.kar.b = 1; SV.yuk.p = 5e6; } }
    temizle(SV, D0); let h = nes(SV.kar); if (!this.deneme) { this.no = al('ufuk1n'); if (!h.v) try { const y = JSON.parse(al('ufuk1k')); if (nes(y).b) h = y; } catch { } } const ilk = !h.v; K = SV.kar = dogrula(h);
    if (ilk) { // kariyerden önceki kayıt: para, rekor, ad, görünüş kalır; bedava modifiyeler "Eski tarzın" olur, araba fabrika hâlinde Tofaş
      const col = {}; for (const id in SV.col) if (SV.col[id] !== D0.col[id]) col[id] = SV.col[id]; const e = { mod: SV.mod, par: SV.par, ses: SV.ses, col, led: SV.led | 0 }; if ([e.mod, e.par, e.ses, col].some(o => Object.keys(o).length) || e.led) K.eski = e;
      SV.mod = {}; SV.par = {}; SV.ses = {}; SV.col = { ...D0.col }; SV.led = 0;
    } SV.car = K.i; delete SV.mes.e; // görev ortasında kapanmışsa kendi arabana dönersin
  },
  kaydet() { this._bek = 1; this.C?.save(); }, simdiYaz() { this._bek = 0; return this.C ? this.C.simdiYaz() : false; }, _birak() { if (this._bek) this.simdiYaz(); }, // _birak: sayfa kapanırken bekleyen kayıt yazılır
  // ---------- iki sekme ----------
  // Her yazılan kayıt bir numara alır (ufuk1n). Numara bu sekmenin bildiği değilse öbür sekmede oynanmış: onun parası, arabaları, parçaları geçerlidir, bu sekme üstüne yazmaz
  no: '', dur_: 0, hs_: null, bak_() { if (this.deneme) return false; if (this.dur_) return true; /* hesap öbür cihazda açık: buradan yazılmaz */ const n = al('ufuk1n'); if (n === this.no) return false; this.no = n; try { return this.esitle_(JSON.parse(al('ufuk1'))); } catch (e) { console.warn('öbür sekme', e?.message); return false; } },
  yazildi_() { const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); try { localStorage.setItem('ufuk1n', n); this.no = n; if (K.b) localStorage.setItem('ufuk1k', JSON.stringify(SV.kar)); } catch { } try { sessionStorage.removeItem('ufuk1y'); } catch { } this.hs_?.(); },
  yazilmadi_() { try { sessionStorage.setItem('ufuk1y', JSON.stringify(SV)); } catch { } /* depo dolu: yenileyince buradan okunur */ if (this.uy_ || !K.b || this.C?.mode() !== 'play') return; this.uy_ = 1; this.C.toast('Bu tarayıcı kayıt tutamıyor. Ayarlar, İlerlemeyi taşı bölümünden kodunu al', 7); },
  esitle_(h, yazi = 'Öbür sekmedeki ilerlemen alındı') {
    if (!nes(nes(h).kar).b) return false; const v = suz(h, D0), C = this.C, id = SV.car, im = o => JSON.stringify([o.mod[id], o.par[id], o.ses[id], o.col[id], o.plate, o.kar.a[id]?.x]), oz = () => [this.para, this.arabalar.join()].join(), a = im(SV), e = oz(); if (C && this._p && C.mode() === 'menu') C.open('menu');
    for (const k of TASI) SV[k] = v[k]; K = SV.kar; for (const [a, f] of DOG) this.depo(a, f); if (!C) return true; if (!this.od) { if (!this.var(id)) this._gec(K.i); else { K.i = id; if (im(SV) !== a) this._gec(id); } } try { this.es?.oku?.(); } catch (x) { console.error(x); } this.menu(); if (yazi && oz() !== e) C.toast(yazi, 3); return true;
  },
  islem(f) {
    if (kuyruk) return f() !== false; this.bak_(); const A = ['kar', 'yuk', 'col', 'mod', 'par', 'ses', 'led', 'plate', 'gor', 'kir'], y = JSON.stringify(A.map(k => SV[k])), od = this.od; let ok = false; kuyruk = []; try { ok = f() !== false; } catch (e) { console.error('kariyer işlemi', e); } const q = kuyruk; kuyruk = null;
    if (!ok) { JSON.parse(y).forEach((v, i) => { SV[A[i]] = v; }); K = SV.kar; this.od = od; return false; } this.simdiYaz(); for (const [a, b] of q) yay(a, b); return true;
  },
  // ---------- para ----------
  get para() { return floor(sayi(SV?.yuk?.p, 0, EN)); },
  get defter() { return K.h.map(([t, n, ne]) => ({ t, n, ne })); },
  _yaz(n, ne) { const p = this.para + n; SV.yuk.p = clamp(p, 0, EN); ne = String(ne || 'Diğer').slice(0, 40); const t = simdiSn(), s = K.h[0]; if (s && s[2] === ne && s[1] > 0 === n > 0 && t - s[0] < 180 && t >= s[0]) { s[1] += n; s[0] = t; } else { K.h.unshift([t, n, ne]); K.h.length = min(K.h.length, KALAN); } this.say(n > 0 ? 'kazanc' : 'harcama', abs(n)); this.kaydet(); yay('para', { n, ne, para: this.para }); },
  harca(n, ne) { n = round(n); if (!(n >= 0) || this.para < n) return false; if (n) this._yaz(-n, ne); return true; },
  kazan(n, ne) { n = round(n); if (!(n > 0)) return 0; this._yaz(n, ne); return n; },
  // ---------- arabalar ----------
  get arabalar() { return Object.keys(K.a).filter(var_); }, var(id) { return typeof id === 'string' && Object.hasOwn(K.a, id) && var_(id); }, kayit(id) { return this.var(id) ? K.a[id] : null; },
  get simdi() { return K.i; }, get binili() { return SV.car; }, get odunc() { return this.od; }, get eski() { return K.eski; }, satilik,
  benim(tirsiz) { const u = id => this.var(id) && !(tirsiz && id === 'tir'); return u(K.i) ? K.i : this.arabalar.find(u) || (tirsiz ? 'tof' : this.arabalar[0]); },
  mesgul() { const C = this.C; if (!C) return 'Oyun açılıyor'; return C.race.on ? 'Yarış sürerken olmaz' : C.ms()?.on || C.ms()?.geri ? 'Görev sürerken olmaz' : C.gorev()?.on ? 'Yük görevi sürerken olmaz' : ''; },
  _fabrika(id, renk) { for (const k of ['mod', 'par', 'ses', 'kir']) delete SV[k][id]; SV.col[id] = RENK.test(renk) ? renk : D0.col[id] || '#8d949c'; },
  ekle(id, renk, f = 0) { if (!var_(id) || ISARAC.includes(id) || this.var(id)) return false; this._fabrika(id, renk); K.a[id] = arabaYeni(f); if (this.od?.id === id) { this.od = null; K.i = id; } this.kaydet(); yay('araba', { tip: 'al', id }); return true; },
  satinAl(id, renk, o = {}) {
    if (!var_(id) || !fiyat(id)) return { ok: false, neden: 'Bu araba satılık değil' }; if (this.var(id)) return { ok: false, neden: 'Bu araba zaten sende' }; const n = o.bedava ? 0 : o.teslimat ? teslimat(id) : fiyat(id); if (this.para < n) return { ok: false, neden: `${tl(n - this.para)} eksik`, n };
    const ok = this.islem(() => { if (!this.harca(n, SPECS[id].name)) return false; if (!this.ekle(id, renk, n)) return false; this.say('alis'); }); return ok ? { ok, n } : { ok, neden: 'Araba alınamadı', n };
  },
  sat(id) {
    if (!this.var(id)) return { ok: false, neden: 'Bu araba sende yok' }; if (this.arabalar.length < 2) return { ok: false, neden: 'Son araban satılmaz' }; const m = this.mesgul(); if (m) return { ok: false, neden: m };
    const n = satis(id), ok = this.islem(() => { delete K.a[id]; if (K.i === id) K.i = this.arabalar.sort((a, b) => (K.a[b].f || 0) - (K.a[a].f || 0))[0]; this._fabrika(id); this.kazan(n, SPECS[id].name + ' satışı'); this.say('satis'); yay('araba', { tip: 'sat', id }); });
    if (ok && SV.car === id) this._gec(K.i); return ok ? { ok, n } : { ok, neden: 'Satılamadı' };
  },
  _gec(id) { const y = this.C.yaya()?.on; this.C.setCar(id, y ? { yaya: 1 } : undefined); }, // yürürken binmeden değiştir
  async cagir(id, yer) {
    if (!this.var(id)) return { ok: false, neden: 'Bu araba sende yok' }; const m = this.mesgul(); if (m) return { ok: false, neden: m }; const C = this.C, y = C.yaya(), yur = y?.on; yer ||= yur ? this.yakinYer() : null; if (yur && !yer) return { ok: false, neden: 'Yakında yol yok' };
    this._gec(id); if (yer) C.koy(yer.x, yer.z, yer.yaw, yer.y); if (yur) y.uyku = 0; yay('araba', { tip: 'cagir', id }); return { ok: true };
  },
  yakinYer() { // yürüyen oyuncuya en yakın, boş yol kenarı
    const C = this.C, M = C.ms(), p = C.yaya()?.on ? C.yaya().pos : C.P.pos, n = M?.kenar(p.x, p.z); if (!n || hypot(n.x - p.x, n.z - p.z) > 400) { const r = C.W.nearestRoad?.(p.x, p.z); return r ? { x: r.x, z: r.z, yaw: r.yaw, y: r.y } : null; }
    for (const u of [0, 6, -6, 11, -11, 17]) { const x = n.x + n.fx * u, z = n.z + n.fz * u; if (hypot(x - p.x, z - p.z) < 3 || !M.bos(x, z, n.y, 1.3) || C.traffic.L.some(c => hypot(c.pos.x - x, c.pos.z - z) < 5) || [...C.ghosts.values()].some(g => hypot(g.v.pos.x - x, g.v.pos.z - z) < 5)) continue; return { x, z, yaw: n.yaw, y: n.y }; } return { x: n.x, z: n.z, yaw: n.yaw, y: n.y };
  },
  // ---------- araba değişimi: kendi araban ya da ödünç ----------
  surus(id, neden, ham) { if (neden === 'is' && !this.var(id) && this.C && !this.C.ms()?.on) id = this.benim(); this._n = neden; ham(id); }, // görev motoru ve yük görevi setCar yerine bunu çağırır
  gecti(id) { const n = this._n; this._n = ''; if (this.var(id)) { K.i = id; this.od = null; } else this.od = { id, neden: n || 'deneme' }; yay('araba', { tip: 'degis', id }); }, // her setCar'ın sonunda
  yuruk() { const y = this.C?.yaya(); if (!y) return; y.birak?.(); y.kapiKapa?.(); y.uyku = 0; },
  yarisAraba(ev, ham) { // yarış başlıyor: ödünç iş aracıyla yarışılmaz; arazi aracı gerekiyorsa kendi 4x4'ün, yoksa ödünç
    const P = this.C.P; if (this.od && this.od.neden !== 'deneme' && !(this.od.neden === 'yaris' && ev.need)) ham(K.i); if (!ev.need || P.s.crawl) return; const k = this.arabalar.find(id => SPECS[id].crawl); if (k) { this.don_ = this.don_ || K.i; ham(k); this.C.toast(SPECS[k].name + ' ile başlıyorsun', 3); } else { this._n = 'yaris'; ham(ev.need); this.C.toast(SPECS[ev.need].name + ' ödünç verildi', 3); }
  },
  _geri(dt) { // ödünç araç işi bitince geri gider
    const C = this.C, od = this.od, r = document.getElementById('res'), d = this.don_ && !C.race.on, yr = C.yaya()?.on; if (!d && (!od || od.neden === 'deneme') || C.race.on || C.mode() !== 'play' || C.gorev()?.on || C.ms()?.on || C.ms()?.geri || !r.hidden || C.P.speed > 3 && !yr) { this.gt = 0; return; }
    if ((this.gt = (this.gt || 0) + dt) < (od?.neden === 'yuk' ? 4 : .4)) return; this.gt = 0; const id = d && this.var(this.don_) ? this.don_ : K.i; this.don_ = null; if (SV.car === id) return; const ad = SPECS[SV.car].name, on = !!this.od; this._gec(id); C.toast(on ? `${ad} geri verildi, ${SPECS[id].name} sende` : `${SPECS[id].name} geldi`, 3);
  },
  // ---------- parçalar ve görünüm ----------
  parcaVar(id, kod) { return this.var(id) && K.a[id].p.includes(kod); },
  parcaAl(id, kodlar, n, ne = 'Modifiye') { if (!this.var(id)) return false; const L = [].concat(kodlar).filter(k => KOD.test(k) && !K.a[id].p.includes(k)); return this.islem(() => { if (!this.harca(n, ne)) return false; K.a[id].p.push(...L); this.say('mod', max(1, L.length)); yay('mod', { id, kodlar: [].concat(kodlar), n }); }); },
  sayi(id, ad) { return Object.hasOwn(K.a, id) ? K.a[id].x[ad] || 0 : 0; }, sayiYaz(id, ad, v) { if (!this.var(id) || !AD.test(ad) || !Number.isFinite(v)) return false; K.a[id].x[ad] = v; this.kaydet(); return true; },
  renk(id, c) { if (!RENK.test(c)) return false; SV.col[id] = c; if (SV.car === id && this.C) { this.C.view().setColor(c); this.C.setTrl(); } this.kaydet(); return true; },
  far(i) { if (!this.C?.LED[i]) return false; SV.led = i; this.C.view().setLed(this.C.LED[i][1]); this.kaydet(); return true; }, plaka(t) { SV.plate = cleanPlate(t); this.C?.view().setPlate(SV.plate); this.kaydet(); return SV.plate; }, yika() { this.C.yika(); this.say('yikama'); },
  // ---------- kazanç: görev, yarış, beceri ----------
  isCarpan(is, sev) { return isCarpan(is, sev, this.C?.MAP); }, yukCarpan(sev) { return yukCarpan(sev, this.var('tir')); },
  isBitti(id, n, sev) { this.say('is'); this.say('is.' + id); yay('is', { id, n, sev }); },
  yarisBitti(ev, sira, rekor, ag, od) { const tur = ev.type, n = od ?? yarisOdul(ev.P.n * ev.P.step / 1000, tur, sira); this.kazan(n, 'Yarış'); this.say('yaris'); if (tur === 'time' ? sira === 0 : sira === 1 && !ag) this.say('birinci'); yay('yaris', { ev: ev.id, tur, sira, rekor: !!rekor, n }); return ', +' + tl(n); },
  beceri(puan) { const t = Date.now(); this._b = this._b.filter(q => t - q[0] < 6e4); const n = onluk(min(beceriOdul(puan), BECERI_DK - this._b.reduce((a, q) => a + q[1], 0))); if (n >= 10) { this._b.push([t, n]); this.kazan(n, 'Sürüş becerisi'); } },
  radar(y) { if (y) this.kazan(radarOdul(y), 'Radar rekoru'); }, pano() { this.kazan(PANO, 'XP panosu'); this.say('pano'); },
  // ---------- sayaç, depo, olay, kayıt noktaları ----------
  say(ad, n = 1) { K.c[ad] = min(EN, (K.c[ad] || 0) + n); this.kaydet(); return K.c[ad]; }, sayac(ad) { return K.c[ad] || 0; },
  depo(ad, dog) { if (!AD.test(ad)) return {}; if (dog) { DOG.set(ad, dog); let o; try { o = dog(nes(K.x[ad])); } catch (e) { console.warn('depo ' + ad, e); o = dog({}); } K.x[ad] = nes(o); } return K.x[ad] ||= {}; },
  on(ne, f) { if (!DIN.has(ne)) DIN.set(ne, new Set()); DIN.get(ne).add(f); return () => DIN.get(ne).delete(f); }, yay,
  kanca(ad, f) { KAN[ad].push(f); return () => { const i = KAN[ad].indexOf(f); if (i >= 0) KAN[ad].splice(i, 1); }; },
  koy(ad, o) { KOY.set(ad, o); this.menu(); }, al(ad) { return KOY.get(ad); },
  get basladi() { return !!K.b; }, basla() { if (K.b) return; K.b = 1; this.simdiYaz(); yay('basladi', {}); },
  get hedef() { return this._hedef; }, set hedef(h) { this._hedef = h; this.menu(); },
  // ---------- main.js kancaları ----------
  panel(id, p) { PAN.set(id, p); if (this.C && !this.C.PS.includes(id)) this.C.PS.push(id); }, ac(id, o) { this._o = o; this.C.open(id); },
  acildi(id) { const e = this._p; if (e && e !== id) this._kap(); const p = PAN.get(id), o = this._o; this._o = undefined; if (!p) return; this._p = id; try { p.ac?.(o); } catch (x) { console.error('panel ' + id, x); this.C.play(); } }, kapandi() { this._kap(); },
  _kap() { const e = this._p; this._p = ''; if (e) try { PAN.get(e)?.kapat?.(); } catch (x) { console.error('panel ' + e, x); } },
  tus(k, e) { if (kancala('tus', k, e)) return true; const p = k === 'Escape' && PAN.get(this._p); if (!p?.esc) return false; try { p.esc(); } catch (x) { console.error(x); this.C.play(); } return true; }, girdi(inp, dt) { return !!KAN.girdi.length && !!kancala('girdi', inp, dt); }, kam(dt, panel) { return !!KAN.kamera.length && !!kancala('kamera', dt, panel); }, saat(h) { if (!KAN.saat.length) return h; return kancala('saat', h) || h; },
  kare(dt) {
    const C = this.C; if (!C) return; if (C.mode() === 'play') { if (!C.yaya()?.on && (this._m += C.P.speed * dt) > 1000) { const km = this._m / 1000; this._m = 0; this.say('km', km); if (this.var(SV.car)) K.a[SV.car].km += km; } this._geri(dt); this._gost(dt); }
    for (let i = KAN.kare.length - 1; i >= 0; i--) { const f = KAN.kare[i]; try { f(dt); } catch (x) { console.error('kare kancası', x); if ((f.kotu = (f.kotu || 0) + 1) > 3) KAN.kare.splice(i, 1); } }
  },
  // ---------- ekran: nakit ----------
  _gost(dt) {
    const E = this.E; if (!E) return; const p = this.para; if (E.g !== p) { const f = p - E.g; E.g = abs(f) < 3 ? p : E.g + f * (1 - exp(-dt * 5)); const s = tl(E.g); if (s !== E.s) E.b.textContent = E.s = s; }
    if (E.t > 0 && (E.t -= dt) <= 0) { E.e.className = ''; E.top = 0; }
  },
  _para(n) { const E = this.E; if (!E) return; if (!E.top || E.top > 0 !== n > 0) E.top = 0; E.top += n; E.t = 3; E.i.textContent = (E.top > 0 ? '+' : '−') + tl(abs(E.top)); E.e.className = E.top > 0 ? 'art' : 'eks'; },
  // ---------- ana menü ----------
  menu() {
    const C = this.C, k = typeof document === 'undefined' ? null : document.getElementById('kim'); if (!C || !k) return; const { el } = C; k.textContent = ''; const u = el('div', 'ku'), a = el('div'); a.append(el('small', '', 'Sürücü'), el('b', '', SV.nick || 'Adsız')); const b = el('div', 'kp'); b.append(el('small', '', 'Nakit'), el('b', '', tl(this.para))); u.append(a, b); k.append(u);
    const s = C.P.s, d = el('div', 'ka'); d.append(el('small', '', this.od ? 'Ödünç araç' : `Araban${this.arabalar.length > 1 ? ` (${this.arabalar.length} arabandan biri)` : ''}`), el('b', '', s.name), el('span', '', s.desc)); k.append(d); const h = this._hedef; if (h?.ad) { const q = el('div', 'kh'), i = el('i'); i.style.setProperty('--v', clamp(h.oran || 0, 0, 1) * 100 + '%'); q.append(el('small', '', 'Sıradaki hedef'), el('b', '', h.ad)); if (h.alt) q.append(el('span', '', h.alt)); if (h.oran !== undefined) q.append(i); k.append(q); }
    const t = document.getElementById('toTel'); if (t) t.hidden = !KOY.has('telefon');
  },
  // ---------- ilerlemeyi taşı ----------
  async kodYap() { this.simdiYaz(); const o = {}; for (const k of TASI) o[k] = SV[k]; const s = new TextEncoder().encode(JSON.stringify(o)); let tip = 'd', b = s; if (typeof CompressionStream !== 'undefined') try { b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); tip = 'z'; } catch { b = s; } const v = b64(b); return `UFUK1:${tip}:${v}:${ozet(tip + v)}`; },
  // kodu okur: { ok, neden } ya da { ok, veri, ozet: { ad, para, araba, seviye } }; hiçbir şeyi değiştirmez
  async kodOku(t) {
    const m = /UFUK1:([zd]):([\w-]{8,200000}):([0-9a-z]{7})/.exec(String(t || '').slice(0, 300000).replace(/\s+/g, '')); if (!m) return { ok: false, neden: 'Bu bir ilerleme kodu değil ya da eksik kopyalanmış' }; if (ozet(m[1] + m[2]) !== m[3]) return { ok: false, neden: 'Kod eksik ya da bozuk, yeniden kopyala' };
    try {
      let b = b64oku(m[2]); if (m[1] === 'z') { const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), P = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > 600000) { r.cancel(); throw new Error('büyük'); } P.push(value); } b = new Uint8Array(n); n = 0; for (const p of P) { b.set(p, n); n += p.length; } }
      const h = JSON.parse(new TextDecoder().decode(b)); if (!nes(nes(h).kar).v) throw new Error('kariyer yok'); const v = suz(h, D0); if (!this.C?.LED[v.led]) v.led = 0;
      return { ok: true, veri: v, ozet: { ad: v.nick || 'Adsız', para: v.yuk.p, araba: Object.keys(v.kar.a).filter(var_).length, seviye: (v.xp / 2000 | 0) + 1 } };
    } catch (e) { console.warn('ilerleme kodu', e?.message); return { ok: false, neden: 'Kod okunamadı' }; }
  },
  kodYukle(v) { const e = {}; for (const k of TASI) { e[k] = SV[k]; } try { localStorage.setItem('ufukGeri', JSON.stringify({ ...e, _t: Date.now(), _ad: 'Bu cihazdaki' })); } catch { } return this._koyYukle(v); },
  _koyYukle(v) { for (const k of TASI) if (v[k] !== undefined) SV[k] = v[k]; K = SV.kar; SV.car = K.i; if (!this.simdiYaz()) { this.C.toast('Bu cihaz kaydı tutamıyor', 4); return false; } location.reload(); return true; },
  // ---------- kuruluş ----------
  hazir: typeof document === 'undefined' ? Promise.resolve() : Promise.all(MODUL.map(ad => import(`./${ad}.js`).then(m => { YUKLU.push([ad, m]); }, e => { console.warn('ek dosya ' + ad + ': ' + e?.message); }))),
  kur(C) {
    this.C = C; const { el } = C, D = document, st = el('style'); st.textContent = CSS; D.head.append(st); const e = el('div'), b = el('b', '', tl(this.para)), i = el('i'); e.id = 'para'; e.append(b, i); D.getElementById('lit').after(e); this.E = { e, b, i, g: this.para, s: '', t: 0, top: 0 }; this.on('para', q => this._para(q.n));
    for (const id of PAN.keys()) if (!C.PS.includes(id)) C.PS.push(id); const t = D.getElementById('toTel'); if (t) t.onclick = () => { C.snd.click(); KOY.get('telefon')?.ac?.(); }; this._tasi(); addEventListener('pagehide', () => this._birak()); document.addEventListener('visibilitychange', () => { if (document.hidden) this._birak(); else this.bak_(); }); addEventListener('storage', q => { if (q.key === 'ufuk1n' && !document.hidden) this.bak_(); }); addEventListener('pageshow', q => { if (q.persisted) this.bak_(); }); C.save();
    YUKLU.sort((x, y) => MODUL.indexOf(x[0]) - MODUL.indexOf(y[0])); for (const [ad, m] of YUKLU) try { m.default?.(this, C); } catch (x) { console.error('ek dosya ' + ad, x); } this.menu();
  },
  _tasi() { // Ayarlar: ilerlemeyi başka cihaza taşı
    const { el, snd } = this.C, S = document.getElementById('set'), k = el('div'); k.id = 'tasi'; const r = document.getElementById('fs')?.parentNode; r ? r.after(k) : S.append(k); const ciz = (...a) => { k.textContent = ''; k.append(el('h3', '', 'İlerlemeyi taşı'), ...a); }, dug = (t, f, c = 'btn g') => { const b = el('button', c, t); b.onclick = () => { snd.click(); f(b); }; return b; }, sat = (...a) => { const d = el('div', 'row'); d.append(...a); return d; }, alan = (v, ro) => { const t = el('textarea'); t.value = v; t.readOnly = !!ro; t.rows = 3; t.spellcheck = false; t.setAttribute('aria-label', 'İlerleme kodu'); t.onfocus = () => ro && t.select(); return t; };
    const ana = (not) => { let g = null; try { g = JSON.parse(localStorage.getItem('ufukGeri') || 'null'); } catch { } ciz(el('p', '', not || 'Paran, arabaların ve görevlerin bir kodla telefondan bilgisayara ya da tersine geçer.'), sat(dug('Kodu al', al), dug('Kod gir', gir))); if (KOY.get('hesap')) k.insertBefore(dug('Hesabım: telefonda ve bilgisayarda aynı', () => this.ac('hesap'), 'btn sea'), k.children[1]); if (g?.kar) k.append(dug('Önceki ilerlemeye dön', () => { try { localStorage.removeItem('ufukGeri'); } catch { } this._koyYukle(g); }, 'btn')); };
    const al = async () => { const c = await this.kodYap(), t = alan(c, 1); let n = 'Bu kodu kopyala, öbür cihazda Ayarlar, Kod gir bölümüne yapıştır.'; try { await navigator.clipboard.writeText(c); n = 'Kod kopyalandı. Öbür cihazda Ayarlar, Kod gir bölümüne yapıştır.'; } catch { } ciz(el('p', '', n), t, sat(dug('Tamam', () => ana()))); };
    const gir = () => { const t = alan(''), p = el('p', '', 'Kodu buraya yapıştır.'); ciz(p, t, sat(dug('Kontrol et', async () => { const q = await this.kodOku(t.value); if (!q.ok) { p.textContent = q.neden + '.'; return; } const o = q.ozet; ciz(el('p', '', `${o.ad}, ${tl(o.para)}, ${o.araba} araba, seviye ${o.seviye}. Bu cihazdaki ilerlemenin yerine geçer.`), sat(dug('Yükle', () => this.deneme ? ana('Deneme sayfasında yüklenmez.') : this.kodYukle(q.veri), 'btn hot g'), dug('Vazgeç', () => ana()))); }), dug('Vazgeç', () => ana()))); t.focus(); };
    ana();
  }
};
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, b64oku = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const ozet = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
const CSS = `#para{position:absolute;right:calc(14px + var(--sr));top:calc(66px + var(--st));display:flex;flex-direction:row-reverse;gap:8px;align-items:baseline;font:italic 800 27px/1 var(--cond);color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.85),0 0 14px rgba(0,0,0,.45);white-space:nowrap}#para b{font:inherit}#para i{font:700 20px/1 var(--cond);opacity:0;transform:translateX(8px);transition:opacity .25s,transform .25s}#para.art i{color:#7fe08a;opacity:1;transform:none}#para.eks i{color:#ff9a9f;opacity:1;transform:none}#para.art b{color:#d9ffdf}#lit:not([hidden])~#para{display:none}
#hud #odaB{top:calc(100px + var(--st))}
@media(orientation:portrait) and (max-width:520px){#para{right:calc(70px + var(--sr));top:calc(130px + var(--st))}#hud #odaB{top:calc(182px + var(--st))}}
#kim{display:grid;gap:10px}#kim small{display:block;font:600 14px/1.2 var(--cond);color:var(--mute)}#kim b{display:block;font:italic 800 27px/1.05 var(--cond);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#kim span{font-size:14px;line-height:1.3;color:var(--mute);display:block}#kim .ku{display:flex;gap:12px;justify-content:space-between}#kim .kp{text-align:right}#kim .kp b{color:var(--sun)}#kim .ka,#kim .kh{background:rgba(255,255,255,.07);border-radius:12px;padding:9px 13px 10px}#kim .kh b{font-size:22px;white-space:normal}#kim .kh i{display:block;height:6px;border-radius:3px;margin-top:7px;background:linear-gradient(90deg,var(--sea) var(--v),rgba(255,255,255,.16) var(--v))}
#tasi{display:grid;gap:10px}#tasi h3{margin:0}#tasi textarea{width:100%;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.1);color:inherit;padding:8px 10px;font:500 13px/1.35 monospace;resize:none;word-break:break-all;-webkit-user-select:text;user-select:text;touch-action:auto}`;
