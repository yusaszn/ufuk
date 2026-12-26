// Ova 1.4: günümüz dört kapılı aile sedanı (kompakt sınıf). Gövde car-oto.js'ten (taksi parçaları olmadan), jant, renk, sürüş ve kabin burada
import { SPEC, shape, gomlek, parcalar } from './car-oto.js';
const B = { ...SPEC, cik: 0, wheelStyle: 'ova' };
export default {
  id: 'ova', sinif: 'Sedan', tanit: 'Dört kapılı aile sedanı. Geniş, sakin, az yakar.',
  renk: '#eceeec', renkler: [['Beyaz', '#eceeec'], ['Gümüş', '#a9afb5'], ['Kurşuni', '#4a4f55'], ['Siyah', '#121316'], ['Lacivert', '#1b3358'], ['Bordo', '#6d1420'], ['Bakır', '#8a4a2c'], ['Buz mavisi', '#8fb0c6']],
  rate: [55, 42, 64, 38],
  spec: { name: 'Ova 1.4', cls: 'D', desc: 'Dört kapılı aile sedanı, benzinli, önden çekiş', m: 1240, L: 4.56, W: 1.8, H: 1.47, zf: 1.36, zr: -1.3, tr: .765, r: .318, rw: .208, clr: .15, tq: 131, eng: { idle: 800, red: 6500 }, gears: [4.0, 2.3, 1.55, 1.16, .94, .78], finalR: 3.95, split: 1, hz: 1.6, zeta: .4, arb: 6200, road: 1.04, off: .98, comY: .5, cda: .71, df: .4, brake: 4900, rest: .34, lockC: 0, lockF: .15 },
  def: { spec: B, shape, paintAtlas(A) { gomlek(A, { bel: '#c3c8cd' }); }, parts(K) { parcalar(K, { anten: -1.02, krom: 1 }); } },
  jant: { k: .67, Rd: .14, rh: .066, face: [0xb4b8bd, .8, .3], side: [0x4b4e53, .6, .42], lip: [0xb8bcc1, .8, .28], brl: [0x3c3e42, .6, .5], cal: [0x44474b, .5, .5], grv: 3, // on ince kollu alaşım jant
    kur({ B2, lod, h, x1, mix }) { const xh = h * .46; for (let i = 0; i < 10; i++) B2(i / 10 * 6.28319, { n: lod ? 1 : 3, of: t => .05 * t * t, wd: t => mix(.0125, .0175, t) - .004 * Math.sin(t * Math.PI), xf: t => mix(xh, x1, t ** 1.6) + .003 * Math.sin(t * Math.PI), dp: t => mix(.034, .024, t), bv: .004 }); return xh; } },
  ic: { tip: 'tak', ben: 'tak', renk: { s: 0x2a2b2e, i: 0x54575c, d: 0x1e1f22, k: 0x35373b, r: 0x9a9890, t: 0x8d9196, f: 0x151618, j: 0x3d4a3a }, cfg: { max: 220, gece: '#ffffff', ibre: '#ff5a2a', isik: [1, .62, .34], j: 0x3d4a3a }, tavan: 0x9a9890 },
  kapi: { hat: [[.735, .255], [.745, .5], [.735, .935], [.055, 1.342], [-.12, 1.372], [-.362, 1.38], [-.362, .255]] },
  mod: { tip: 'oto' }, kat: { tip: 'sedan' },
  ses: { tur: 'i4', tu: 0, bv: 0, pop: .12, lo: .1, lp: 3600, vol: .74, red: 6500 }, egzoz: { uc: [-.47, .262, .027] },
};
