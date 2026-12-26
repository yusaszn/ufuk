// Kervan: uzun, yüksek tavanlı panelvan. Sac gövde car-amb.js'ten (şerit, çakar, klima olmadan); yan kabartmalar, tavan ve arka ayrıntılar burada
import * as amb from './car-amb.js';
const B = { ...amb.spec };
function paintAtlas(A) {
  amb.paintAtlas(A, 1); const { F } = A, KP = [[.29, 1.4], [.29, 2.22], [-.82, 2.22], [-.82, 1.4]], KA = [[-1.08, .74], [-1.08, 1.2], [-1.2, 1.2], [-1.2, .74]]; // sürgülü kapının ve karşısının kabartması
  A.sink('side', KP, .14, { r: .08 }); A.on('side', (g, i) => { if (!i) return; for (const P of [KP]) { A.poly(g, A.Pt('side', P), 22); g.strokeStyle = 'rgba(0,90,0,.3)'; g.lineWidth = 6; g.stroke(); } });
  for (const s of [1, -1]) A.fill('fr', [[s * .62, .44], [s * .9, .44], [s * .9, .512], [s * .62, .508]], '#0d0e10', { rough: .6 }); // tampon üstünde boya üçgeni kalmasın
  for (const y of [1.3, 1.235]) A.seam('side', [[.34, y], [-2.84, y]], { w: .009 }); // yan boy kanalı
  for (const s of [1, -1]) A.line('re', [[s * .07, 1.36], [s * .76, 1.36]], 'rgba(0,0,0,.0)', .001);
}
function parts(K) {
  amb.parts(K, 1); const { add, both, box, cyl, on, plate, rr, dens, F, lod } = K, TX = [0x141517, .78, .04];
  both(s => { add(box(.03, .3, .26, s * .8, .33, -2.32), 0x0b0c0d, .9, 0); // çamurluk paçalığı
    if (!lod) for (const z of [-.95, -2.72]) K.sig(s, on('S', plate(rr(.07, .022, .006, z, .54, 1), .008, .002))); });
  if (!lod) { const z = 1.02, y = F.topY(z, 0); add(cyl(.016, .024, .035, 8, 0, y + .012, z), ...TX); add(cyl(.003, .005, .34, 5, 0, y + .18, z - .07, 'y').rotateX(0), ...TX); }
}
export default {
  id: 'van', sinif: 'Panelvan', tanit: 'Uzun, yüksek tavanlı panelvan. Yük işi için, ağır ama güçlü.',
  renk: '#eef0ee', renkler: [['Beyaz', '#eef0ee'], ['Gümüş', '#a3a9ae'], ['Kurşuni', '#43484e'], ['Lacivert', '#1c3a66'], ['Kırmızı', '#a81a1e'], ['Siyah', '#131417'], ['Kum', '#a8987c']],
  rate: [44, 36, 44, 42],
  spec: { name: 'Kervan', cls: 'D', desc: 'Yüksek tavanlı uzun panelvan, dizel, arkadan itiş', m: 2250, L: 5.94, W: 2.02, H: 2.62, zf: 1.97, zr: -1.67, tr: .86, r: .35, rw: .235, clr: .22, tq: 300, eng: { idle: 780, red: 4200 }, gears: [4.3, 2.4, 1.6, 1.16, .92, .74], finalR: 3.75, split: 0, hz: 1.5, zeta: .5, arb: 9500, road: .95, off: 1.02, lim: .9, comY: .7, cda: 1.7, df: .25, brake: 7800, rest: .38 },
  def: { spec: B, shape: amb.shape, paintAtlas, parts },
  ic: { tip: 'van', ben: 'amb', renk: { s: 0x232528, i: 0x3f444a, d: 0x232528, k: 0x2c2f33, r: 0x8b8c8a, t: 0x5a5e63, f: 0x151618, j: 0x46505c }, cfg: { max: 200, j: 0x46505c, k: 0x55595f }, tavan: 0x8b8c8a },
  kapi: { hat: [[1.505, .42], [1.515, 1.2], [1.505, 1.83], [1.33, 2.0], [.5, 2.0], [.5, .42]] },
  mod: { tip: { h: [-5, 8], iz: .02, hz: { b: [-5, -5, 7, 7, 2, 2], y: [-3, -3, 9, 8, 2, 2], a: [7, 7, 3, 6, 0, 0] } } },
  kat: { tip: 'kamyonet', var: { rz: null, kp: null, cm: null } },
  ses: { tur: 'tdi', vol: .72 }, egzoz: { uc: [-.62, .3, .03], ates: [[-.62, .3, -2.9]] },
};
