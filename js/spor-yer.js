/* SPOR SALONLARININ YERİ VE PLANI (yalnız veri, THREE yok; js/spor-ciz.js, js/spor-ic.js ve antrenman okur). Kimlik ve sıra DEĞİŞMEZ: kayıt ve ağ bunlarla gider.
   İç plan YEREL metre: x sağ, z ön (kapı duvarı z = +DZ), orta (0, 0), zemin y = 0. Salonun dünya yeri: (x, z) arsanın ortası, yaw ön cephenin baktığı yön.
   noktalar(no) → [{ id, tur, x, y, z, yaw, bolge, yuk, kip, yak: { x, z }, ad }] DÜNYA metresi.
     x, y, z: çalışan kişinin KÖK noktası (ayak düzlemi; koşu bandında bandın üstü). Oturan, yatan ve yaslananda kök kalçanın tam altıdır, yuk = oturma yüzünün yerden boyu.
     yaw: yüzünün baktığı yön, Y.yon ile aynı. Yatanda ayakların yönü (baş arkaya gelir).   bolge: gogus (göğüs, omuz, kol) | sirt | bacak | karin | kondisyon
     kip: yat | yaslan | otur | ayak | asil | kos | pedal   yak: yaklaşınca düğmenin çıktığı yer */
const { sin, cos, PI } = Math, yv = v => +v.toFixed(3);
export const DX = 8.5, DZ = 6, YUK = 4.1; // yarım en, yarım derinlik, tavan
export const SALON = [
  { id: 'spor1', no: 0, ad: 'Demir Çarşı', semt: 'İzmit Çarşı', x: -750, z: -1310, yaw: .014, ayna: 'arka', cam: 'on', yon: 1, tema: { ana: '#d8202c', koyu: '#17181b', duvar: '#4a3630', serit: '#ff3a2e', ahsap: '#6b4a30', doseme: 'tugla' } },
  { id: 'spor2', no: 1, ad: 'Kaptan Fitness', semt: 'Yahyakaptan', x: 3418, z: -1952, yaw: -1.93, ayna: 'arka', cam: 'on', yon: -1, tema: { ana: '#f2b705', koyu: '#1b1d22', duvar: '#4a4f58', serit: '#ffc21a', ahsap: '#8a6a48', doseme: 'beton' } },
  { id: 'spor3', no: 2, ad: 'Sahil Spor', semt: 'Başiskele sahili', x: -1604, z: 3996, yaw: -.18, ayna: 'on', cam: 'arka', yon: 1, tema: { ana: '#12a5b8', koyu: '#22282d', duvar: '#a3adb0', serit: '#28d9f0', ahsap: '#b98f62', doseme: 'panel' } },
];
// alet türleri: ad, bölge, kip, oturma boyu, yaklaşma uzaklığı (yüzünün baktığı yönün tersine), çarpışma kutuları [x, z, yarım en, yarım derinlik, y0, y1] (aletin kendi ekseni: +z kişinin baktığı yön, orijin kök)
export const ALET = {
  sehpa: { ad: 'Halter sehpası', bolge: 'gogus', kip: 'yat', yuk: .45, yak: [.95, .1], kutu: [[0, -.35, .2, .75, 0, .5], [0, -.82, 1.1, .16, 0, 1.3]] },
  egimli: { ad: 'Eğimli sehpa', bolge: 'gogus', kip: 'yaslan', yuk: .45, yak: [.8, .1], kutu: [[0, -.3, .3, .6, 0, 1]] },
  squat: { ad: 'Squat askısı', bolge: 'bacak', kip: 'ayak', yuk: 0, yak: [0, -.75], kutu: [[-.62, .15, .1, .75, 0, 2.3], [.62, .15, .1, .75, 0, 2.3], [0, .85, .7, .08, 0, 2.3]] },
  press: { ad: 'Bacak presi', bolge: 'bacak', kip: 'yaslan', yuk: .42, yak: [.95, 0], kutu: [[0, .35, .55, 1.25, 0, 1.2]] },
  barfiks: { ad: 'Barfiks', bolge: 'sirt', kip: 'asil', yuk: 2.3, yak: [0, -.55], kutu: [[-.6, .4, .1, .5, 0, 2.4], [.6, .4, .1, .5, 0, 2.4], [0, .72, .6, .08, 0, 2.4]] },
  lat: { ad: 'Lat çekiş', bolge: 'sirt', kip: 'otur', yuk: .5, yak: [.75, -.1], kutu: [[0, .1, .3, .35, 0, .6], [0, .82, .45, .3, 0, 2.3]] },
  kablo: { ad: 'Kablo istasyonu', bolge: 'gogus', kip: 'ayak', yuk: 0, yak: [0, .3], kutu: [[0, -1.15, .95, .32, 0, 2.3]] },
  dambil: { ad: 'Dambıl rafı', bolge: 'gogus', kip: 'ayak', yuk: 0, yak: [0, 0], kutu: [[0, 1.08, 1.1, .34, 0, 1.05]] },
  mekik: { ad: 'Mekik minderi', bolge: 'karin', kip: 'yat', yuk: .04, yak: [.6, 0], kutu: [] },
  kosu: { ad: 'Koşu bandı', bolge: 'kondisyon', kip: 'kos', yuk: .19, yak: [0, -1.25], kutu: [[0, .1, .44, .95, 0, .3], [0, .88, .44, .16, 0, 1.4]] },
  bisiklet: { ad: 'Kondisyon bisikleti', bolge: 'kondisyon', kip: 'pedal', yuk: .92, yak: [.65, 0], kutu: [[0, .2, .27, .62, 0, 1.15]] },
};
// ana plan (salon 1). [tür, x, z, yaw]; ayna duvarı arkada (z = -DZ), koşu bantları ön camda. Öbür salonlar bundan türer
const PLAN = [
  ['sehpa', .2, -1.55, PI], ['sehpa', 3, -1.55, PI], ['egimli', 5.45, -1.7, PI], ['squat', 6.75, -4.05, PI], ['press', -7.35, -1.35, 0], ['barfiks', -2.1, -4.75, PI], ['lat', 7.05, 2.05, PI / 2], ['kablo', 6.65, -.25, -PI / 2],
  ['dambil', 1.15, -4.4, PI], ['dambil', 3.55, -4.4, PI], ['mekik', -3.5, -1.7, PI / 2], ['mekik', -3.5, -.2, PI / 2], ['kosu', 1.1, 3.95, 0], ['kosu', 2.75, 3.95, 0], ['kosu', 4.4, 3.95, 0], ['bisiklet', 6.15, 4.3, 0], ['bisiklet', 7.45, 4.3, 0] ];
// salon planı: aletler, sabit eşya ve insanlar. yon: -1 ise sağ-sol ters; ayna 'on' ise serbest ağırlık ile koşu bantları yer değiştirir
export function plan(no) {
  const S = SALON[no], k = S.yon, t = S.ayna === 'on', cev = (x, z, a, sabit) => { if (t && !sabit) { z = -z; a = PI - a; } if (k < 0) { x = -x; a = -a; } return [yv(x), yv(z), yv(Math.atan2(sin(a), cos(a)))]; };
  const A = PLAN.map(([tur, x, z, a], id) => { const [X, Z, Y] = cev(x, z, a, tur === 'press'); return { id, tur, x: X, z: Z, yaw: Y }; }), E = (tur, x, z, a, sabit, kutu) => { const [X, Z, Y] = cev(x, z, a, sabit); return { tur, x: X, z: Z, yaw: Y, kutu }; };
  return { S, A, kapi: { x: -4.4 * k, z: DZ - .95, a: PI }, aynaX: [-3.3 * k, 8.3 * k].sort((a, b) => a - b), aynaZ: t ? DZ : -DZ, camZ: t ? -DZ : DZ, camX: (t ? [-3.7 * k, 8.3 * k] : [-2.9 * k, 8.3 * k]).sort((a, b) => a - b),
    E: [ E('banko', -6.75, 3.2, PI / 2, 1, [0, 0, 1.25, .35, 0, 1.12]), E('raf', -8.25, 3.2, PI / 2, 1, [0, 0, 1.2, .25, 0, 2.2]), E('dolap', -6.45, -5.72, 0, 1, [0, 0, 1.95, .28, 0, 2]), E('sira', -6.45, -4.35, 0, 1, [0, 0, 1, .18, 0, .46]), E('sebil', -3.75, t ? 5.72 : -5.72, t ? PI : 0, 1, [0, 0, .2, .2, 0, 1.3]), E('plaka', 5.2, -5.55, 0, 0, [0, 0, .3, .3, 0, 1.2]), E('girya', -.75, -5.6, 0, 0, [0, 0, .55, .22, 0, .7]), E('torba', -1.2, 1.55, 0, 0, [0, 0, .22, .22, 0, 2]), E('top', -.3, 5.2, 0, 0, [0, 0, .33, .33, 0, .65]), E('kanepe', -8.05, .95, PI / 2, 1, [0, 0, .85, .4, 0, .8]) ],
    // insanlar: yer (alet id'si ya da x, z, yaw), iş
    I: [ { is: 'resepsiyon', c: 1, x: -7.55 * k, z: 3.1, a: PI / 2 * k }, { is: 'kos', c: 0, alet: 13 }, { is: 'sehpa', c: 0, alet: 1 }, { is: 'dambil', c: 1, alet: 9 }, { is: 'pedal', c: 1, alet: 16 }, { is: 'mekik', c: 0, alet: 11 }, { is: 'dur', c: 0, x: -2.15 * k, z: t ? -1.5 : 1.5, a: PI / 2 * k } ] };
}
const NK = [];
export function noktalar(no) {
  if (NK[no]) return NK[no]; const S = SALON[no]; if (!S) return []; const s = sin(S.yaw), c = cos(S.yaw), d = (x, z) => ({ x: yv(S.x + x * c + z * s), z: yv(S.z - x * s + z * c) });
  return NK[no] = plan(no).A.map(q => { const T = ALET[q.tur], a = sin(q.yaw), b = cos(q.yaw), [yx, yz] = T.yak, p = d(q.x, q.z); return { id: q.id, tur: q.tur, x: p.x, y: S.y || 0, z: p.z, yaw: yv(Math.atan2(sin(q.yaw + S.yaw), cos(q.yaw + S.yaw))), bolge: T.bolge, yuk: T.yuk, kip: T.kip, yak: d(q.x + yx * b + yz * a, q.z - yx * a + yz * b), ad: T.ad, yerel: q }; });
}
export const yKoy = (no, y) => { SALON[no].y = y; for (const q of noktalar(no)) q.y = +(y + (q.tur === 'kosu' ? ALET.kosu.yuk : 0)).toFixed(3); }; // zemin yüksekliği salona ilk girişte bilinir
export const enYakin = (no, x, z, r = .9) => { let e = null; for (const q of noktalar(no)) { const m = Math.hypot(q.yak.x - x, q.yak.z - z); if (m < r) { r = m; e = q; } } return e; };
