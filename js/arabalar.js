// Araba kaydı: sonradan eklenen bütün arabalar buradan oyuna girer. Yeni araba = kendi dosyası (car-<id>.js) + en alttaki TEK satır.
// Ortak dosyalara (physics, car, wheel, cabin, ickam, kapi, modifiye, parca, motorses, audio, main) dokunulmaz: hepsi YENI listesini kendisi okur.
// Araba dosyası yalnız gfx.js, util.js ve kardeş gövde dosyalarını (car-oto, car-amb, car-tof ...) alabilir; car.js, physics.js, cabin.js alınmaz (döngü olur).
// Gövde ancak araba görününce kurulur (car.js getModel); dosya yüklenirken üç boyutlu iş yapma, doku çizme.
/*
export default {
  id: 'ova',                     // küçük harf, en çok 8, değişmez: kayıtta ve ağda bu ad gider
  sinif: 'Sedan',                // Sedan | Hatchback | Vagon | Coupe | Spor | Arazi | Kamyonet | Panelvan | Elektrikli | Klasik
  tanit: 'Dört kapılı aile sedanı, az yakar.',                 // galeri satırı: kısa, düz Türkçe, ünlemsiz, markasız
  renk: '#f1f2f0', renkler: [['Beyaz', '#f1f2f0'], ['Gri', '#8d949c']],   // fabrika rengi ve galerideki seçenekler
  rate: [57, 44, 66, 38],        // menü çubukları 0-100: hız, ivme, yol tutuş, arazi

  // sürüş: SPECS satırı. Yazılmayan alan physics.js'teki base'den gelir. L, W, H, zf, zr, tr, r, rw gövdeyle AYNI olmalı
  spec: { name: 'Ova 1.4', cls: 'D', desc: 'Dört kapılı aile sedanı, benzinli, önden çekiş', m: 1230, L: 4.56, W: 1.8, H: 1.47, zf: 1.36, zr: -1.3, tr: .765, r: .318, rw: .208, clr: .15,
    tq: 131, eng: { idle: 800, red: 6400 }, gears: [4.1, 2.3, 1.55, 1.15, .92, .74], finalR: 3.9, split: 1 }, // split: öne giden güç payı (1 önden, 0 arkadan, .4 dört çeker). sound yazma, aşağıdaki ses koyar
    // elektrikli: gears: [1], elk: .38 (tork bu devir payına kadar düz, sonra güç sabit), eng: { idle: 400, red: 10500 } (red en çok 11000; oranı finalR ile ayarla)

  // gövde: car.js DEF satırı. spec B'dir (L, zf, zr, r, tr, rw, top, belt, w, bot, ws, rwz, win, nose, tail, wheelStyle ...); shape, paintAtlas(A), parts(K) öbür arabalardaki gibi
  def: { spec: B, shape, paintAtlas, parts, // isteğe bağlı: ek(view, { dirtMat, mergeG, patch }) yakın modele ek ağ, pl(yazı) plaka yazısı
  },
  // kendi jantın (isteğe bağlı). B.wheelStyle hazır bir ad değilse bu kullanılır: ben: benzediği hazır jant ('sedan','yil','gt','tof'...), k: jant/lastik payı, Rd: disk, face/side/lip/brl/cal: [renk, metal, pürüz], grv, rh: göbek
  jant: { ben: 'sedan', k: .665, face: [0xa9adb2, .75, .36],
    kur: null,                   // (ben yerine) kur({ B2, lod, h, rr, rh, x1, mix, ss }) kolları B2(açı, { n, wd, xf, dp, of, bv, r0, r1 }) ile döşer, göbek yüksekliğini döndürür; örnekler wheel.js'te
    sac: null },                 // (ben yerine) sac(h, rr) → { n, ra, rb, rc, hu, hv, x: q => .. }: delikli çelik jant

  // iç mekân
  ic: {
    tip: 'sedan',                // koltuk ve kabin yerleşimi: gt | rally | suv | mus | yil | kale | sup | ran | tof | sedan | tak | van
    renk: { s: 0x26272a, i: 0x3e4146, d: 0x202225, k: 0x303236, r: 0x8a8880, t: 0x85898e, f: 0x141517, j: 0x3a4a5c }, // s koltuk, i orta kumaş, d torpido, k kapı içi, r tavan, t süs, f zemin, j ceket; dışarıdan görünen kabin
    ben: 'tak',                  // direksiyon başından görünen torpidonun kalıbı: gt | rally | suv | kale | mus | yil | sup | ran | tof | tak | amb (tak burada taksimetresizdir)
    cfg: { max: 220, kad: 'iki', ekr: null }, // kalıptan ayrılan yerler (ickam.js CFG): d a s sd sr m k e j renkler, hu w h hr gösterge, max km/sa, kad 'modern' | 'iki' | 'doksan' | 'klasik' | 'genis' | 'spor', gece, ibre, dir, r direksiyon, isik, duz, ekr [en, boy, x, aşağı] ya da null
    tavan: 0x8a8880, dip: .04,   // tavan kumaşı; cam dibi örtüsü (silecek boşluğundan motor görünürse büyüt, 0: yok)
    kur: null },                 // kur(o): torpidoya kendi parçan; o = { K, S, c, D, om, yz, yuz, kay, hava, yuvHava, topuz, dugme, radyo, ekran, rr, ci, yT, yh, mob } (ickam.js içindeki adlarla)

  // sürücü kapısı [[z, y]...]: ön alttan başlar, dışbükey; y null: bel çizgisi, 'c': camın üst kenarı. Boyadaki derzle aynı olmalı. mil: menteşe z (isteğe bağlı)
  kapi: { hat: [[.735, .255], [.745, .5], [.735, .935], [.055, 1.342], [-.12, 1.372], [-.362, 1.38], [-.362, .255]] },

  // modifiye: tip 'spor' | 'arazi' | 'oto' ya da { h: [en az, en çok cm], iz: m, hz: { b, y, a } }; tarz: hazır görünüşler (modifiye.js TARZ, verilmezse türüne göre); kemer: [yarıçap, y, x] ya da yok (gövdeden bulunur)
  mod: { tip: 'oto', tarz: { sokak: { ac: 'Hafif basık, parlak jant', m: { jt: 1, jr: 1, cy: 1 }, p: { rz: 0, eg: 1 } } } },
  // parça: tip 'spor' | 'sedan' | 'hb' | 'arazi' | 'kamyonet'; var: tek tek düzeltme (null: o parça yok, rz: kanatlar, sr: şerit, no: numara, pb: sepet ...)
  kat: { tip: 'sedan', var: { pb: [0, 1] }, krom: 0, // krom: tavan sepeti Atmaca'nınki gibi krom
    kanat: null,                 // [|x|, y, z]: fabrika kanadı varsa bu kutudaki parçalar kanat değişince sökülür
    kaput: null, no: null, tavan: null, serit: null, yazi: '' }, // kaput [[z, x]..] sac çevresi, no [z, y, boy], tavan [z0, z1], serit [ön, arka en alçak y], yazi 'on': cam yazısı ön cama

  // ses: hazır ad ('i4','i4k','i6','v6','v8','v8b','v8k','v8d','tdi','i4d','v10') ya da { tur: hazır ad, ...audio.js ENG alanları (vol, tu turbo, pop, lp, kb ...) }; { tur: 'elektrik' } sessiz uğultu
  ses: { tur: 'i4k', vol: .74, pop: 0, lo: .1 },
  egzoz: { uc: [-.47, .262, .027], ates: [[-.47, .262]], cift: 0 }, // uc: x, y, yarıçap (K.exhaust ile aynı yer); ates: alev noktaları [x, y, z?, yana mı]; cift: iki yanda. Elektriklide egzoz yazma
};
*/
export const YENI = [];

// eski arabaların galeri bilgisi (yeni arabalarınki kendi dosyasında)
const ESKI = {
  tof: ['Klasik', 'Köşeli Türk sedanı, hafif ve arkadan itişli.'], suv: ['Arazi', 'Yüksek ve sağlam, yol bitince de gider.'], ran: ['Kamyonet', 'Açık kasalı, dört çeker iş arabası.'], rally: ['Hatchback', 'Ralliden gelme, toprakta da asfaltta da çevik.'],
  mus: ['Klasik', 'Sekiz silindirli, geniş kaputlu eski Amerikan.'], yil: ['Coupe', 'Uzun kaputlu, sekiz silindirli, uzun yolda rahat.'], sup: ['Spor', 'Doksanlardan altı silindirli turbo efsanesi.'], kale: ['Arazi', 'Lüks, ağır ve çok güçlü arazi aracı.'], gt: ['Spor', 'Ortadan motorlu, oyunun en hızlısı.'], tir: ['Çekici', 'Kendi yükünü taşıyan çekici, dorseyle çalışır.'],
};
const HEP = [['Beyaz', '#f3f3f1'], ['Siyah', '#15171b'], ['Gri', '#8d949c'], ['Kırmızı', '#d01018'], ['Mavi', '#0a4fd0'], ['Yeşil', '#1d5a3a'], ['Sarı', '#f5c400'], ['Turuncu', '#f08010']];
export const yeni = id => YENI.find(a => a.id === id);
// galeri ve telefon için: { sinif, tanit, renkler: [[ad, renk]..], renk? }
export const bilgi = id => { const a = yeni(id); if (a) return { sinif: a.sinif, tanit: a.tanit, renkler: a.renkler || HEP, renk: a.renk }; const e = Object.hasOwn(ESKI, id) ? ESKI[id] : null; return e ? { sinif: e[0], tanit: e[1], renkler: HEP } : null; };

// elektrik motoru: devirle yükselen ince uğultu, dişli ve evirici tınısı (audio.js synth yerine). ses.ton: [[mertebe, pay]..] ile değişir
const TON = [[6, .34], [12, .5], [18, .16], [24, .4], [48, .1]];
export function elektrik(E, rpm, sr, cyc, hot) {
  const n = Math.round(sr * 120 / rpm * cyc), y = new Float32Array(n), T = E.ton || TON; let s = 0;
  for (const [m, a] of T) { const f = m * rpm / 60; if (f > sr * .42) continue; const k = a * (hot ? 1 : .8) / (1 + (f / 3600) ** 2), w = Math.PI * 4 * m * cyc / n; for (let i = 0; i < n; i++) y[i] += k * Math.sin(w * i + m * (1 + .02 * Math.sin(Math.PI * 2 * i / n))); }
  for (let i = 0; i < n; i++) s += y[i] * y[i]; const g = .16 / (Math.sqrt(s / n) || 1); for (let i = 0; i < n; i++) y[i] *= g; return y;
}
const ELK = { n: 1, bt: 1, sq: '0', g2: 1, d2: 0, up: .2, dn: 2, hd: 2, hr: .3, pp: 7, pr: .3, df: .6, lp: 5200, pk: [[420, .3, 1], [1800, .3, 1.6]], nz: .2, jt: 0, lo: 0, ck: 0, cf: 3000, sat: 1, R: [420, 1600, 3600, 6500, 9800], red: 10500, vol: .34, pop: 0, tu: 0, bv: 0, hw: 0, kay: '-', sn: elektrik, dz: 1 };

// ---------- ortak dosyaların okuduğu yardımcılar ----------
// audio.js: araba kendi motorunu istemişse ENG'ye eklenir
export const sesEk = ENG => { for (const a of YENI) if (a.ses && typeof a.ses === 'object') { const { tur, ...o } = a.ses, t = tur === 'elektrik' ? ELK : ENG[tur] || ENG.i4; ENG[a.id] = { ...t, kay: t.kay || tur, ...o }; } };
// physics.js: SPECS satırı
export const surusEk = (SPECS, base) => { for (const a of YENI) SPECS[a.id] = { ...base, ...a.spec, sound: typeof a.ses === 'string' ? a.ses : a.ses ? a.id : a.spec.sound || 'i4' }; };
// adı verilen alanı tabloya dağıtır: dagit(KAT, a => a.kat?.tip)
export const dagit = (T, f) => { for (const a of YENI) { const v = f(a, T); if (v !== undefined && v !== null) T[a.id] = v; } };

// ---------- arabalar: her satır bir araba ----------
import ova from './car-ova.js'; YENI.push(ova);
import tor from './car-tor.js'; YENI.push(tor);
import tsw from './car-tsw.js'; YENI.push(tsw);
import van from './car-van.js'; YENI.push(van);
import brn from './car-brn.js'; YENI.push(brn);
import pas from './car-pas.js'; YENI.push(pas);
import civ from './car-civ.js'; YENI.push(civ);
import r34 from './car-r34.js'; YENI.push(r34);
import cha from './car-cha.js'; YENI.push(cha);
import jip from './car-jip.js'; YENI.push(jip);
import mel from './car-mel.js'; YENI.push(mel);
import avc from './car-avc.js'; YENI.push(avc);
import ruz from './car-ruz.js'; YENI.push(ruz);
import ank from './car-ank.js'; YENI.push(ank);
