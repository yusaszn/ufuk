/* FİYATLAR VE KAZANÇ: oyundaki bütün paralar burada, başka dosyada fiyat yazılmaz (₺).
   Arabalar
     fiyat(id)            galeride satış fiyatı; satılık değilse 0          fiyat('civ') → 85000
     teslimat(id)         telefondan alırken (%2 teslimat, 10 ₺'ye yuvarlı) teslimat('civ') → 86700
     satis(id)            geri satınca ele geçen (%60)                      satis('civ') → 51000
     satilik()            oyunda gerçekten bulunan satılık arabalar, ucuzdan pahalıya: ['tor', 'tof', ...]  (listeyi elle yazmayın)
   Modifiye (araba başına; Tofaş'ta 500 ile 9.000 ₺ arası, pahalı arabada orantılı)
     modFiyat(id, 'jt')         tek ayarın fiyatı. Kod: modifiye.js, parca.js ve motorses.js alan adları
                                parca.js alanları 'par.' ile, motorses.js alanları 'ses.' ile başlar: modFiyat('tof', 'par.rz')
     modFiyat(id, 'motor', 2)   performans kademesi: motor, turbo, fren, lastik, hafif (1..3)
     modFiyat(id, 'boya' | 'far' | 'plaka' | 'yazi')
   Küçük işler
     KUCUK.sac | sacrenk | sakal | yuz | kiyafet | ayakkabi | aksesuar | yikama   sabit fiyat
   Market ve hastane
     MARKETF.cips ... MARKETF.cakmak   market fiyatları      HASTANE   bayılınca muayene ücreti (en çok)
   Kazanç (kariyer.js ve görev motoru kullanır)
     isCarpan(is, seviye, harita), yukCarpan(seviye, kendiTiri), yarisOdul(km, tur, sira), beceriOdul(puan), radarOdul(yildiz), PANO
   Yazı
     tl(1250) → '1.250 ₺'   on(1234) → 1230 */
import { SPECS } from './physics.js';
import { BODY } from './car.js';
const { round, max, min } = Math;
export const tl = n => round(n || 0).toLocaleString('tr') + ' ₺', on = n => round(n / 10) * 10;
const yuv = n => { const a = n < 2000 ? 50 : n < 20000 ? 100 : 500; return round(n / a) * a; };
// ---------- arabalar ----------
// Tofaş ilk araba olarak bedava gelir; satılırsa bu fiyata yeniden alınır
export const ARABA = { tor: 28000, tof: 30000, tsw: 38000, civ: 85000, ova: 95000, van: 110000, pas: 140000, mel: 220000, suv: 260000, ran: 300000, jip: 340000, brn: 380000, ank: 420000, tir: 450000, rally: 480000, cha: 520000, mus: 560000, yil: 600000, sup: 750000, r34: 980000, avc: 1150000, kale: 1300000, ruz: 1600000, gt: 2500000 };
export const ISARAC = ['tak', 'pol', 'amb', 'itf']; // görev verir, satılmaz
export const var_ = id => typeof id === 'string' && Object.hasOwn(SPECS, id) && Object.hasOwn(BODY, id), fiyat = id => Object.hasOwn(ARABA, id) ? ARABA[id] : 0;
export const teslimat = id => on(fiyat(id) * 1.02), satis = id => on(fiyat(id) * .6), satilik = () => Object.keys(ARABA).filter(var_).sort((a, b) => ARABA[a] - ARABA[b]);
// ---------- modifiye: [araba fiyatının payı, en az ₺] ----------
const MOD = { // modifiye.js: cam, süspansiyon, tekerlek, boya türü
  hav: [.035, 2600], cy: [.012, 600], co: [.006, 400], cr: [.006, 400], hf: [.02, 900], hr: [.02, 900], sr: [.008, 500], am: [.008, 500], kf: [.006, 500], kr: [.006, 500], jt: [.03, 1200], jr: [.008, 500], jb: [.02, 900], iz: [.008, 500], ka: [.006, 500], by: [.03, 1500],
  // parca.js: dış parçalar, süs, ışık
  'par.rz': [.022, 900], 'par.ms': [.01, 500], 'par.od': [.014, 700], 'par.mr': [.014, 700], 'par.df': [.014, 700], 'par.cm': [.03, 1500], 'par.kp': [.026, 1200], 'par.tv': [.012, 700], 'par.pb': [.01, 600], 'par.ib': [.01, 700], 'par.gn': [.006, 500], 'par.eg': [.01, 600],
  'par.sr': [.006, 400], 'par.sc': [0, 0], 'par.no': [.004, 400], 'par.yz': [.003, 400], 'par.yr': [0, 0], 'par.fr': [.008, 600], 'par.fs': [.006, 500], 'par.nr': [.012, 900], 'par.np': [0, 0], 'par.nm': [.004, 400],
  // motorses.js: egzoz sesi, motor ayarı, fren, korna
  'ses.e': [.02, 900], 'ses.m': [.06, 1500], 'ses.f': [.03, 1100], 'ses.k': [.004, 400],
  boya: [.025, 1200], far: [.006, 500], plaka: [.002, 500], yazi: [.003, 400] };
const KADEME = { motor: [[.06, 1500], [.13, 3500], [.25, 9000]], turbo: [[.05, 1400], [.11, 3200], [.2, 7500]], fren: [[.03, 900], [.06, 2000], [.1, 4000]], lastik: [[.03, 900], [.06, 2000], [.1, 4000]], hafif: [[.03, 1000], [.07, 2400], [.12, 5000]] }; // performans, kademe 1..3
export const modFiyat = (id, ne, k = 1) => { const q = KADEME[ne] ? KADEME[ne][min(3, max(1, k)) - 1] : MOD[ne]; return q ? yuv(max(q[1], (fiyat(id) || 30000) * q[0])) : 0; };
// seçeneğe göre pay (yazılmayan 1): secFiyat(id, 'jt:5') → jantın fiyatı x 1.2. Kod: alan:seçenek
const PAY = { cy: [0, .6, .8, 1, 1.3], co: [0, .8, 1.2], jt: [0, .9, .95, 1, 1.1, 1.2, 1.1, 1, .6], jr: [0, .9, 1, 1, 1, 1.3, 1.15, 1.1], jb: [0, .85, 1, 1.3], by: [0, .8, 1, 1.3], 'par.rz': [0, .6, .85, 1.4, .4, .8], 'par.ms': [0, .8, 1.8], 'par.od': [0, .8, 1.3], 'par.mr': [0, .8, 1.3], 'par.kp': [0, .8, 1.2, 1.4], 'par.tv': [0, .7, 1.4], 'par.eg': [0, .7, 1, 1.4, 1.1], 'par.sr': [0, 1.2, 1, .8], 'ses.e': [0, .7, 1, 1.5, 1.2], 'ses.k': [0, .8, 1.2, 1.6] };
export const secFiyat = (id, kod) => { const i = String(kod).indexOf(':'), ne = i < 0 ? kod : kod.slice(0, i), q = MOD[ne]; return q?.[1] ? yuv(max(q[1], (fiyat(id) || 30000) * q[0]) * (PAY[ne]?.[kod.slice(i + 1)] ?? 1)) : 0; };
// ---------- küçük işler ----------
export const KUCUK = { sac: 250, sacrenk: 350, sakal: 150, yuz: 600, kiyafet: 900, ayakkabi: 450, aksesuar: 300, yikama: 150 };
// ---------- market ve hastane (js/market.js, js/can.js) ----------
export const MARKETF = { cips: 40, cipsb: 42, cipsp: 45, kuruyemis: 60, biskuvi: 25, cikolata: 35, simit: 20, tost: 120, meyve: 15, su: 15, ayran: 25, gazoz: 35, enerji: 70, sigara: 90, cakmak: 20 };
export const HASTANE = 500; // bayılınca muayene, en çok; elindekinin dörtte birini geçmez
// ---------- silah ve mermi (js/silah.js) ----------
export const SILAH_F = { sopa: 600, tabanca: 9000, pompali: 18000, otomatik: 42000, durbunlu: 60000 };
export const MERMI_F = { tabanca: [24, 120], pompali: [12, 150], otomatik: [60, 360], durbunlu: [10, 220] }; // [paketteki adet, ₺]
// ---------- kamp eşyaları (esya.js) ----------
export const ESYA = { sandalye: 400, masa: 700, semsiye: 900, hasir: 300, buzluk: 650, termos: 450, fener: 500, ates: 350, top: 200 };
// ---------- atış poligonu (js/silahci.js): tur puanı eşikleri, ödülleri, 'sure' saniyede verilecek en çok para ----------
export const HELI_F = { al: 1750000, kira: 2000, sure: 300, cagir: 750 }; // helikopter: satın alma, kiralama (sure saniye), yanına çağırma
export const POLIGON = { esik: [150, 300, 450], odul: [150, 300, 500], en: 1500, sure: 600 };
// ---------- kazanç ----------
// Görev dosyaları kendi küçük sayılarıyla hesaplar (taksi metresi gibi), motor hepsini tek çarpanla büyütür: [çarpan, seviye üssü] (üst seviyede işler kendiliğinden de büyüdüğü için).
// Çarpan = başlangıç hedefi (45.000 ₺/saat) / görevin kendi sayılarıyla saatlik kazancı; seviye eğrisi ustalarda 180.000 ve üstüne çıkarır.
const IS = { taksi: [16.2, .95], polis: [9, .95], ambulans: [8, .88], itfaiye: [7.6, .85], kurye: [10.3, 1.05] }, SEVK = [1, 1.15, 1.35, 1.6, 1.9, 2.2, 2.6, 3, 3.5, 4], YUK = 7.1;
const sevk = s => SEVK[min(SEVK.length, max(1, s | 0)) - 1];
const ADA = { taksi: .7, kurye: .61, ambulans: .62 }; // adada duraklar yakın, iş çabuk biter
export const isCarpan = (is, sev, harita) => { const [k, us] = IS[is] || [6, 1]; return k * sevk(sev) ** us * (harita === 'ada' ? ADA[is] || 1 : 1); }, yukCarpan = (sev, kendi) => YUK * sevk(sev) ** .6 * (kendi ? 1 : .6); // yükte seviye zaten daha uzun, daha iyi işler açar
// yarış: km başına; tur 'race' ise sıra 1..6, 'time' ise derece 0 altın .. 3 bitti
export const yarisOdul = (km, tur, sira) => on(max(100, 380 * km * (tur === 'time' ? [1.4, 1, .7, .4][sira] ?? .4 : [1, .7, .5, .35, .25, .2][sira - 1] ?? .2)));
// yaris.js: km, tur ('race' sıra 1..6, 'time' derece 0..3), zorluk 0..2, bugün kaçıncı kez (0'dan)
export const yarisOdul2 = (km, tur, z, sira, kac = 0) => on(min(15000, max(1250, 900 + 420 * min(km, 9)) * [.8, 1.9, 3.6][z] * (tur === 'time' ? [1, .65, .4, .1][sira] ?? .1 : [1, .6, .4, .2, .12, .08][sira - 1] ?? .08) * ([1, .6, .4][kac] ?? .25)));
export const beceriOdul = p => on(min(150, p / 60)), BECERI_DK = 400, radarOdul = yildiz => yildiz * 50, PANO = 250; // BECERI_DK: drift ve benzeri dakikada en çok
// çete bölgeleri (js/cete.js): kolay, orta, zor. Bir iş 7-13 dakika sürer, bölge sonra 20 dakika sakin kalır. sandik, sessiz: ek pay
export const CETE_F = { temizlik: [6000, 11000, 19000], baskin: [12000, 21000, 34000], sandik: .1, sessiz: .2 };
