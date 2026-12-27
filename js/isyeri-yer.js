/* SATIN ALINAN DÜKKÂNLARIN YERLERİ ve toptancılar (yalnız veri; js/isyeri.js, js/isyeri-ciz.js, js/izmit-bina.js ve bölge dosyaları okur).
   x, z, yaw, en, derin, kapi, dur: dukkan.js DUKKAN kaydındaki anlamda (arsanın ortası; yerel +z ön, metre). Kimlikler ve sıra değişmez, kayıt bunlarla tutulur.
   cep: 'oyuk'  gerçek binanın zemin katı: duvar z = arka'dadır, dükkân duvarın içine doğru uzanır (js/izmit-bina.js orada duvar yerine boşluk bırakır: isyeriKes)
        'cikma' binanın önüne çıkan camlı dükkân (Belsa: modelin duvarına dokunulmaz)      'bina' boş arsada kendi yapısı
   gen: dükkânın eni, ic: iç derinlik, arka: bina duvarının yerel z'si, on: vitrin camının yerel z'si, zem: dükkân döşemesinin deniz seviyesinden yüksekliği, ust: döşemeden boşluğun üstüne
   alan: arsa dışında kalan ama ot, ağaç, çit istemeyen yer (dukkan.js: dükkânın içi, kafenin önü)
   dur: Fethiye Caddesi yayaların; en yakın araba yolu caddenin güney ucunda, Cumhuriyet Bulvarı (kapıya yürüyerek ~120 m).
   Cebimo Premium: kendi sitesindeki tek açık adres Belsa Plaza 3-4 Blok (Abdurrahman Yüksel Caddesi, burada iy1'in yeri). Fethiye Caddesi için kapı numarası bulunamadı;
   iy3 caddenin ortasında, haritada gerçek telefoncuların sıralandığı cephededir. */
const yuv = v => +v.toFixed(2), O = (x, z, yaw, gen, zem, ust, kx) => ({ x: yuv(x + Math.sin(yaw) * 1.3), z: yuv(z + Math.cos(yaw) * 1.3), yaw, en: gen, derin: 2.2, gen, cep: 'oyuk', arka: -1.3, on: -1.12, ic: 5.6, zem, ust, kapi: { x: kx, z: .35 }, alan: [[-gen / 2, -6.9, gen / 2, -1.1]] }); // x, z: duvarın üstündeki orta nokta
const C = (x, z, yaw, gen, zem, kx) => ({ x: yuv(x + Math.sin(yaw) * 2.4), z: yuv(z + Math.cos(yaw) * 2.4), yaw, en: gen, derin: 4.2, gen, cep: 'cikma', arka: -2.4, on: 1.3, ic: 3.66, zem, ust: 3.45, kapi: { x: kx, z: 2.6 } });
export const YERLER = [
  { id: 'iy1', tur: 'telefon', boy: 1, semt: 'Belsa', yer: 'Belsa Plaza doğu girişinin sağı', ad: '', ...C(-436.42, -1678.23, 1.7014, 6.6, 17.36, 0) },
  { id: 'iy2', tur: 'giyim', boy: 1, semt: 'Belsa', yer: 'Belsa Plaza doğu girişinin solu', ad: '', ...C(-433.79, -1658.2, 1.7014, 6.6, 16.46, 0) },
  { id: 'iy3', tur: 'telefon', boy: 2, semt: 'Fethiye Caddesi', yer: 'Fethiye Caddesi ortası', ad: 'Cebimo Premium', ...O(-747.965, -1568.135, 1.7903, 8.88, 15.19, 3.6, 0), dur: { x: -111.21, z: -9.78, a: -.01 }, alan: [[-4.44, -6.9, 4.44, -1.1], [-2.6, 0, 2.6, 4.6]] },
  { id: 'iy4', tur: 'market', boy: 0, semt: 'Fethiye Caddesi', yer: 'Fethiye Caddesi, camiye doğru', ad: '', ...O(-739.2, -1581.92, -1.3353, 4.28, 15.69, 3.6, 1.3), dur: { x: 122.41, z: 20.7, a: 3.115 }, alan: [[-2.14, -6.9, 2.14, -1.1], [-1.8, 0, 2.6, 4.6]] },
  { id: 'iy5', tur: 'giyim', boy: 1, semt: 'Çarşı', yer: 'Alemdar Caddesi', ad: '', ...O(-548.055, -1483.34, 1.7874, 8.64, 16.07, 3.6, 0) },
  { id: 'iy6', tur: 'giyim', boy: 2, semt: 'Yahya Kaptan', yer: 'Yahya Kaptan çarşı girişi', ad: '', ...O(3466.75, -1904.85, .6662, 12.14, 5.57, 2.74, 0) },
  { id: 'iy7', tur: 'kafe', boy: 1, semt: 'Başiskele sahili', yer: 'Liman Caddesi, deniz kıyısı', ad: '', x: -1650, z: 3986, yaw: -.41, en: 10, derin: 9, gen: 8.6, cep: 'bina', arka: -4, on: 1.4, ic: 5.4, zem: 1.94, ust: 3.5, kapi: { x: 0, z: 2.9 }, alan: [[-5, 4.5, 5, 9]] },
  { id: 'iy8', tur: 'market', boy: 2, semt: 'Yeniköy', yer: 'Yeniköy Hürriyet Caddesi', ad: '', ...O(-2623.16, 5433.24, 1.7093, 12.67, 36.86, 3.55, 0) },
  { id: 'iy9', tur: 'kafe', boy: 1, semt: 'Seymen', yer: 'Seymen, apartman altı', ad: '', ...O(-2729.135, 4306.335, -2.8247, 8.77, 7.38, 3.6, 0), alan: [[-4.4, -6.9, 4.4, -1.1], [-5.2, 0, 4.4, 4]] },
  { id: 'iy10', tur: 'telefon', boy: 0, semt: 'Kullar', yer: 'Kullar merkez', ad: '', ...O(4618.2, 2748.1, 1.4695, 3.95, 16.24, 3.45, 1.15) },
];
export const TOPTANCI = [
  { id: 'tpt1', tur: 'gida', ad: 'Körfez Gıda Toptan', semt: 'Gıda Toptancıları Sitesi', x: 619, z: -1234, yaw: 1.92, en: 14, derin: 10, kapi: { x: 0, z: 2.6 } },
  { id: 'tpt2', tur: 'esya', ad: 'Sanayi Toptan', semt: 'İzmit Sanayi Sitesi', x: 1212, z: 282, yaw: -2.041, en: 14, derin: 10, kapi: { x: 0, z: 2.6 } },
];
// ---------- bina duvarındaki boşluk (js/izmit-bina.js zemin katı çizerken sorar) ----------
const KS = YERLER.filter(y => y.cep === 'oyuk').map(y => { const s = Math.sin(y.yaw), c = Math.cos(y.yaw); return { id: y.id, x: y.x + s * y.arka, z: y.z + c * y.arka, nx: s, nz: c, g: y.gen, ic: y.ic, zem: y.zem, ust: y.ust }; });
export const KOT = {}; // çizilen binanın gerçek zemin katı: id → [y0, gh] (deneme için)
// kenar a → b (dünya) dükkânla çakışıyorsa { s0, s1 (a'dan metre), ic, zem, ust, id }, yoksa null
export function isyeriKes(ax, az, bx, bz, nx, nz) {
  for (const k of KS) { const mx = k.x - ax, mz = k.z - az; if (Math.abs(mx) > 90 || Math.abs(mz) > 90 || nx * k.nx + nz * k.nz < .98 || Math.abs(mx * nx + mz * nz) > .4) continue; const L = Math.hypot(bx - ax, bz - az), s = (mx * (bx - ax) + mz * (bz - az)) / L; if (s < 0 || s > L) continue; return { s0: Math.max(0, s - k.g / 2), s1: Math.min(L, s + k.g / 2), ic: k.ic, zem: k.zem, ust: k.ust, id: k.id }; } return null;
}
