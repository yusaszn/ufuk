/* PERFORMANS: motor, turbo, fren, lastik, hafifletme. Araba başına kademe 0..3 (KAR.sayi(id, 'motor') gibi), modifiyecide satın alınır.
   guclen(id, spec, k): sürüş verisini değiştiren TEK işlev; main.js specOf içinden çağrılır. Bütün kademeler 0 ise aynı nesne döner, sürüş bire bir fabrika kalır.
   Değişenler: m (ağırlık), road / off (lastik tutuşu) ve ay { h: her devirde ek güç payı, g, a, b: turbonun payı ve açıldığı devir aralığı, o: son vites oranı, p: pedal, f: fren torku, fg: frende ek tutuş, r: yarışta rakip payı, t: turbo sesi }.
   Ek güç teker kayınca physics.js içinde hemen kesilir: güçlü araba da sürülebilir kalır. Arkadaşa gönderilmez. */
import { SPECS, Vehicle } from './physics.js'; import { SURF_ROLL } from './world.js'; import { KAR } from './kariyer.js';
import { smooth } from './util.js';
export const ALANLAR = ['motor', 'turbo', 'fren', 'lastik', 'hafif'];
const EK = { motor: [0, .07, .15, .25], turbo: [0, .08, .17, .28], kilo: [1, .97, .935, .89], tutus: [1, 1.025, 1.055, 1.09], toprak: [1, 1.015, 1.035, 1.06], pedal: [1, 1.15, 1.3, 1.45], tork: [1, 1.1, 1.2, 1.3], durus: [0, .035, .07, .11], om: [1, .99, .977, .962], ot: [1, .987, .972, .955] };
const yuzde = v => '%' + Math.round(v * 100);
// panel yazıları: ad, kademe adları, kademe açıklaması
export const PERF = {
  motor: { ad: 'Motor', L: ['Fabrika', 'Yazılım', 'Emme, egzoz', 'Dövme motor'], ne: k => `Her devirde ${yuzde(EK.motor[k])} fazla güç` },
  turbo: { ad: 'Turbo', L: ['Fabrika', 'Küçük', 'Büyük', 'Çift turbo'], ne: k => `Yüksek devirde ${yuzde(EK.turbo[k])} fazla güç, turbo sesi` },
  fren: { ad: 'Fren', L: ['Fabrika', 'Spor balata', 'Delikli disk', 'Altı piston'], ne: k => `Fren mesafesi yaklaşık ${yuzde(1 - 1 / (1 + EK.durus[k]))} kısalır` },
  lastik: { ad: 'Lastik', L: ['Fabrika', 'Spor', 'Yumuşak', 'Yarış'], ne: k => `Asfaltta ${yuzde(EK.tutus[k] - 1)}, toprakta ${yuzde(EK.toprak[k] - 1)} fazla tutuş` },
  hafif: { ad: 'Hafifletme', L: ['Fabrika', 'Boş bagaj', 'İnce cam', 'Karbon'], ne: k => `Ağırlık ${yuzde(1 - EK.kilo[k])} azalır` } };
export const elektrik = id => !!SPECS[id]?.elk;
export const perfAd = (id, ne) => ne === 'turbo' && elektrik(id) ? { ad: 'Batarya', L: ['Fabrika', 'Hızlı akım', 'Büyük paket', 'Yarış paketi'], ne: k => `Yüksek hızda ${yuzde(EK.turbo[k])} fazla güç` } : ne === 'motor' && elektrik(id) ? { ...PERF.motor, L: ['Fabrika', 'Yazılım', 'Sürücü', 'Yarış motoru'] } : PERF[ne];
const duz = v => Number.isInteger(v) ? Math.min(3, Math.max(0, v)) : 0;
export const kademe = id => Object.fromEntries(ALANLAR.map(a => [a, duz(KAR.sayi(id, a))]));
export function guclen(id, B, k = kademe(id)) {
  if (!B || !ALANLAR.some(a => k[a])) return B; const h = EK.motor[k.motor], g = EK.turbo[k.turbo], elk = !!B.elk, bos = SPECS[id]?.m || B.m; // çekicide yalnız çekici hafifler, dorse aynı kalır
  return { ...B, m: B.m - bos * (1 - EK.kilo[k.hafif]), road: B.road * EK.tutus[k.lastik], off: B.off * EK.toprak[k.lastik],
    ay: { h, g, a: elk ? -1 : .02, b: elk ? 0 : .5, o: EK.om[k.motor] * EK.ot[k.turbo], p: EK.pedal[k.fren], f: EK.tork[k.fren], fg: EK.durus[k.fren], r: 1 + .35 * (h + g), t: elk ? 0 : k.turbo } };
}
export const beygir = s => Math.round(s.tq * (1 + (s.ay ? s.ay.h + s.ay.g : 0)) * s.eng.red * (s.elk ? s.elk : .78) / 7024);
// ---------- ölçüm: arabanın kendi sürüşüyle, düz yolda (0-100, 0-200, son hız, 100'den duruş) ----------
const DUZ = { wet: 0, cells: [], ci: () => 0, waterY: () => -1e4, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, s: 0 }) }, OL = new Map(), H = 1 / 120;
const anahtar = s => [s.name, s.m, s.tq, s.hF, s.hR, s.road, s.cda, s.hz, s.zeta, s.gF, s.gR, s.ay?.h, s.ay?.g, s.ay?.fg].map(v => typeof v === 'number' ? +v.toFixed(4) : v).join();
export function sonHiz(s) { let vm = 0; const y = s.ay, n = s.gears.length - 1, gr = s.gears.map((g, i) => g * s.finalR * (1 + ((y?.o || 1) - 1) * i / Math.max(1, n))), c = new Vehicle(DUZ, s), F = v => { let b = 0; for (const g of gr) { const x = v / s.r * g * 9.549 / s.eng.red; if (x < .99) b = Math.max(b, s.tq * c.torque(x * s.eng.red) * (1 + (y ? y.h + y.g * smooth(y.a, y.b, x) : 0)) * g * .9 / s.r); } return b; }; for (let v = 15; v < 140; v += .2) if (F(v) > .6 * s.cda * v * v + (SURF_ROLL[0] || 0) * (s.m * 9.81 + s.df * v * v)) vm = v; else break; return vm * 3.6; }
export function* olcum(s) {
  const k = anahtar(s); if (OL.has(k)) return OL.get(k); const c = new Vehicle(DUZ, s), i = { t: 0 }; c.samples = 1; c.place(0, 0, 0); for (let n = 0; n < 90; n++) c.step(H, { h: 1 }); let n = 0, t = 0, t2 = 0; while (n < 3000 && !t2) { if (n % 40 === 0) yield; i.t = Math.min(1, i.t + H * 5); c.step(H, i); n++; if (!t && c.vel.z >= 27.78) t = n * H; if (c.vel.z >= 55.56) t2 = n * H; if (t && n > 2400) break; }
  yield; const d = new Vehicle(DUZ, s); d.samples = 1; d.place(0, 0, 0); for (let n = 0; n < 60; n++) d.step(H, { h: 1 }); d.vel.z = 27.78; for (const w of d.wh) w.w = 27.78 / s.r; d.gear = Math.min(4, s.gears.length); for (let n = 0; n < 40; n++) d.step(H, { t: .25 }); const v0 = d.vel.z, z0 = d.pos.z; for (let n = 0; n < 2400 && d.vel.z > .3; n++) { if (n % 40 === 0) yield; d.step(H, { b: 1 }); }
  const o = { t, t2, v: sonHiz(s), f: (d.pos.z - z0) * (27.78 / v0) ** 2, bg: beygir(s), kg: Math.round(s.m) }; if (OL.size > 60) OL.clear(); OL.set(k, o); return o;
}
export const olculu = s => OL.get(anahtar(s)) || null;
// takılmadan ölçer: kare başına en çok 5 ms. surer(): sonuç hâlâ isteniyor mu
export function olc(L, surer, bitti) { const R = []; let g = null; const f = () => { if (!surer()) return; const t = performance.now(); while (performance.now() - t < 5) { if (!g) { if (R.length === L.length) return bitti(R); g = olcum(L[R.length]); } const r = g.next(); if (r.done) { R.push(r.value); g = null; } } setTimeout(f, 8); }; if (L.every(olculu)) bitti(L.map(olculu)); else setTimeout(f, 30); }
