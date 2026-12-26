// 112 Ambulans: yüksek tavanlı panelvan. Sac gövde car.js/surface ile, giydirme ayrı çıkartma ağıyla, çakarlar tek ağla (view.tepe) çizilir
import { THREE, U, std, rep, canvas, tex } from './gfx.js'; import { lerp, smooth } from './util.js';
const E = 2.97, TRM = ['#121315', { rough: .72 }], AL = '#e2391a', MV = '#1450a8', TW = 1024;
export const spec = {
  L: 5.94, zf: 1.97, zr: -1.67, r: .35, tr: .86, rw: .235, zn: 54, spokes: 6, wheelStyle: 'van', arch: 0, light: 'plain', box: 1, gap: .05, flare: .016, flareW: .26, roof: .905,
  top: [[-2.97, 2.49], [-2.93, 2.54], [-2.85, 2.575], [-2.5, 2.602], [-1.2, 2.62], [0, 2.618], [.4, 2.598], [.72, 2.538], [1.02, 2.405], [1.3, 2.2], [1.42, 2.085], [2.05, 1.455], [2.14, 1.405], [2.32, 1.348], [2.56, 1.268], [2.74, 1.19], [2.88, 1.1], [2.97, 1.0]],
  belt: [[-2.97, 1.3], [0, 1.3], [1.3, 1.29], [1.7, 1.255], [2.05, 1.2], [2.32, 1.13], [2.56, 1.055], [2.74, .99], [2.88, .94], [2.97, .885]],
  w: [[-2.97, .955], [-2.87, .985], [-2.4, .998], [0, 1.0], [1.4, 1.0], [1.8, .992], [2.15, .972], [2.45, .935], [2.68, .885], [2.84, .825], [2.97, .755]],
  bot: [[-2.97, .42], [-2.5, .335], [-2.2, .3], [1.0, .28], [2.3, .255], [2.7, .26], [2.97, .31]],
  ws: [1.4, 2.03], rwz: [-2.97, -2.9], win: [[.6, .05], [.6, .57], [1.32, .87], [1.9, .06]], pill: [1.52], doors: [[1.52, .5]], oto: { fr: 0, re: 0, side: 0 },
  nose: { r: .075, c: .15, blend: .5, prof: [[.28, -.045], [.36, .01], [.48, .032], [.64, .026], [.7, .002], [.95, -.028], [1.02, -.06]] },
  tail: { r: .04, c: .012, prof: [[.3, 0], [.42, .045], [.585, .045], [.62, .0], [1.4, -.004], [2.1, -.012], [2.5, -.034]] },
};
export function shape(z, t, p, o) { const s = o.smooth; // etekte ince kat, belde yumuşak omuz, tavan kapağı hafif içeride
  if (t <= 1) p[0] += s(o.e, o.e - .5, Math.abs(z)) * (.012 * s(.36, .5, t) * s(1, .74, t) - .008 * s(.1, .3, t) * s(.5, .38, t)); else if (t < 2) p[0] += .012 * o.k * Math.sin((t - 1) * Math.PI); }

// ---------- hatlar (metre). yan: [z, y], ön/arka: [x, y]
const KW = [[.6, 1.345], [.6, 1.965], [1.315, 1.965], [1.475, 1.805], [1.475, 1.345]], KQ = [[1.535, 1.35], [1.535, 1.735], [1.9, 1.352]]; // kapı camı, sabit üçgen cam
const D1 = [[1.33, 2.005], [1.505, 1.835], [1.515, 1.2], [1.505, .42], [.5, .42], [.5, 2.005]], SK = [[.4, 2.27], [.4, .37], [-.93, .37], [-.93, 2.27]]; // sürücü kapısı, sürgülü kapı (yalnız sağ)
const PEN = [[.2, 1.47], [.2, 2.03], [-.73, 2.03], [-.73, 1.47]], RP = s => [[s * .07, 1.42], [s * .76, 1.42], [s * .735, 2.06], [s * .07, 2.06]]; // buzlu camlar
const VIZ = [[-.42, .735], [.42, .735], [.455, .935], [-.455, .935]], VAL = [[-.52, .325], [.52, .325], [.6, .475], [-.6, .475]], F1 = { xi: .485, ze: 2.4, lo: q => .75 + .1 * q ** 1.5, hi: q => .945 + .14 * q ** 1.1 }, ST = { xi: .805, ze: -2.885, lo: () => .98, hi: () => 1.62 };
const dd = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
export function paintAtlas(A, sade = 0) {
  const { F } = A, ln = (z0, z1, y) => Array.from({ length: 16 }, (_, i) => { const z = z0 + (z1 - z0) * i / 15; return [z, typeof y === 'function' ? y(z) : y]; }), iz = z => Math.max(0, z - 1.7);
  // kuşak: turuncu kırmızı, altında ince mavi; önde kaputa doğru incelir
  const y0 = z => .9 - iz(z) * .02, y1 = z => 1.185 - iz(z) ** 1.3 * .17; if (!sade) A.fill('side', [...ln(-3, 2.58, y0), [2.66, 1.0], ...ln(2.58, -3, y1)], AL, { rough: .3 }); if (!sade) A.fill('side', [...ln(-3, 2.44, .835), ...ln(2.44, -3, .868)], MV, { rough: .3 });
  A.fill('side', [[-3, .1], [3, .1], [3, .36], [-3, .36]], ...TRM); A.fill('side', [[3, .1], [2.36, .1], [2.36, .47], [3, .5]], ...TRM); A.fill('side', [[-3, .1], [-2.13, .1], [-2.13, .5], [-2.86, .62], [-3, .62]], ...TRM);
  // camlar
  A.glass('side', KW, { r: .05, frit: .022, op: .6 }); A.glass('side', KQ, { r: .03, frit: .02, op: .6 }); A.fill('side', [[1.478, 1.32], [1.478, 1.81], [1.533, 1.75], [1.533, 1.32]], '#0a0b0c', { rough: .4 }); if (!sade) A.fill('side', PEN, '#0a0b0c', { rough: .5, r: .06, });
  // derzler, sac kalıpları
  A.seam('side', D1, { closed: 1, r: .03, w: .008 }); A.seam('side', [[.36, 2.31], [-2.94, 2.31]], { w: .007 }); A.sink('side', [[.36, 2.3], [-2.94, 2.3], [-2.94, 2.322], [.36, 2.322]], .22);
  const P = [[-1.08, 1.4], [-1.08, 2.24], [-2.78, 2.24], [-2.78, 1.4]]; A.sink('side', P, .14, { r: .08 }); A.on('side', (g, i) => { if (!i) return; A.poly(g, A.Pt('side', P), 22); g.strokeStyle = 'rgba(0,90,0,.3)'; g.lineWidth = 6; g.stroke(); });
  A.sink('side', A.rr(.2, .07, .02, .665, 1.09), .4); A.seam('side', [[2.16, 1.16], [2.2, .9], [2.36, .56]], { w: .007 }); A.seam('side', [[-2.13, .5], [-2.9, .64]], { w: .007 });
  for (const z of [spec.zf, spec.zr]) A.line('side', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [z + Math.cos(a) * F.R, F.wy + Math.sin(a) * F.R]; }), '#0a0b0c', .034, { rough: .8 });
  // tavan: yağmur olukları, kaburgalar
  for (const s of [1, -1]) A.seam('top', [[.5, s * .77], [-2.86, s * .77]], { w: .014 }); for (const z of [-.15, -.9, -1.65, -2.35]) A.on('top', (g, i) => { if (i) { A.poly(g, A.Pt('top', A.rr(.1, 1.2, .05, z, 0))); g.strokeStyle = 'rgba(0,90,0,.22)'; g.lineWidth = 6; g.stroke(); } });
  // ön yüz
  A.fill('fr', [[-1, .1], [1, .1], [1, .33], [-1, .33]], ...TRM); A.fill('fr', [[-.66, .3], [.66, .3], [.7, .5], [-.7, .5]], '#0d0e10', { rough: .6, r: .03 }); for (const s of [1, -1]) A.fill('fr', [[s * .56, .3], [s * .9, .34], [s * .9, .5], [s * .7, .52]], '#0d0e10', { rough: .6, r: .02 });
  if (sade) { const { pt, c } = kose({ F, e: E, lerp, smooth }, 1, 1, F1), P = (a, b) => [F1.lo, F1.hi].flatMap((f, k) => Array.from({ length: 11 }, (_, i) => { const q = a + (b - a) * (k ? 10 - i : i) / 10; return pt(q, f(q) + k * .008, 0); })); for (const s of [1, -1]) A.fill('fr', P(0, c).map(p => [p[0] * s, p[1]]), '#15171a', { rough: .3 }); A.fill('side', P(c, 1).map(p => [p[2], p[1]]), '#15171a', { rough: .3 }); } // farın altı koyu: kıvrımda gövde rengi sızmasın
  A.hole('fr', VIZ, { r: .018 }); A.hole('fr', VAL, { r: .02 }); A.seam('fr', [[-.95, .668], [-.45, .68], [.45, .68], [.95, .668]], { w: .007 }); A.seam('fr', [[-.6, .972], [.6, .972]], { w: .008 });
  // arka yüz: iki kanat kapı, kuşak, buzlu cam, kara basamaklı tampon
  if (!sade) A.fill('re', [[-1, .9], [1, .9], [1, 1.185], [-1, 1.185]], AL, { rough: .3 }); if (!sade) A.fill('re', [[-1, .835], [1, .835], [1, .868], [-1, .868]], MV, { rough: .3 }); A.fill('re', [[-1, .1], [1, .1], [1, .615], [-1, .615]], ...TRM);
  for (const s of [1, -1]) { A.fill('re', RP(s), '#0a0b0c', { rough: sade ? .06 : .5, r: .05 }); A.seam('re', [[s * .795, .63], [s * .795, 1.6], [s * .775, 2.4], [0, 2.41]], { r: .06, w: .009 }); }
  A.seam('re', [[0, .63], [0, 2.41]], { w: .012 }); A.sink('re', A.rr(.6, .17, .03, .4, .745), .4, { r: .02 });
}
// ---------- köşeyi dönen far/stop bandı (car-sivil.js'teki yöntemin aynısı)
const kose = (K, s, d, f) => { const { F, e, lerp, smooth } = K, kos = y => { let a = 0, b = 2.3; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; F.S(d * e, m)[1] < y ? a = m : b = m; } return F.S(d * e, a); }, [X0, , Z0] = kos((f.lo(.4) + f.hi(.4)) / 2), A = X0 - f.xi, T = A + Math.abs(Z0 - f.ze), c = A / T;
  return { c, T, pt: (q, y, h) => { const [X, , Z] = kos(y); if (q <= c) { const x = lerp(f.xi, X, q / c), w = smooth(X - .08, X, x); return [s * (x + h * w), y, F.face(d, x, y) + d * h * (1 - .3 * w)]; } const z = lerp(Z, f.ze, (q - c) / (1 - c)); return [s * (F.sideX(z, y) + h), y, z + d * h * .7 * smooth(.08, 0, Math.abs(z - Z))]; } }; };
const sar = (K, s, d, f, a = 0, b = 1, o = .012, q0 = 0, q1 = 1) => { const { pt, c, T } = kose(K, s, d, f), Q = [q0], B = K.lod ? [c * .45, c, c + (1 - c) * .55] : Array.from({ length: 21 }, (_, i) => (i + 1) / 22).concat(c - .03 / T, c - .012 / T, c, c + .02 / T); for (const q of B.sort((x, y) => x - y)) if (q > q0 + .01 && q < q1 - .01) Q.push(q); Q.push(q1);
  const P = [], I = [], m = 5; Q.forEach((q, i) => { const L = f.lo(q), H = f.hi(q), l = L + (H - L) * a, h = L + (H - L) * b; [[l, -.004], [l + .002, o * .8], [(l + h) / 2, o], [h - .002, o * .8], [h, -.004]].forEach(([y, k]) => P.push(...pt(q, y, k))); if (i) for (let j = 0; j < m - 1; j++) { const u = (i - 1) * m + j, v = u + m; s * d > 0 ? I.push(u, v, u + 1, v, v + 1, u + 1) : I.push(u, u + 1, v, v, u + 1, v + 1); } }); return K.raw(P, I); };
const mercek = (K, s, f, q, v, r, hal, o = .018) => { const { pt, T } = kose(K, s, 1, f), y = f.lo(q) + (f.hi(q) - f.lo(q)) * v, n = K.lod ? 7 : 20, h = (k, d, u = .004) => { const P = [...pt(q, y, d + u)], I = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.28318; P.push(...pt(q + Math.cos(a) * r * k / T, y + Math.sin(a) * r * k, d)); const j = (i + 1) % n + 1; s > 0 ? I.push(0, i + 1, j) : I.push(0, j, i + 1); } return K.raw(P, I); }; K.add(h(1.24, o - .004), 0xaeb5bb, .16, .92); K.add(h(1.1, o - .002), 0x08090a, .3, .3); K.lamp(h(1, o, .008)); };
// büyük minibüs aynası: üstte düz cam, altta geniş açı
const ayna = K => K.both(s => { const { F, box, rr, rings, plate } = K, z = 1.6, y0 = F.belt(z), x0 = F.sideX(z, y0), x = s * (x0 + .19), y = y0 + .235, C = [0x111214, .55, .08], g = rings(rr(.215, .37, .055, 0, 0, 4), [[.012, -.05], [0, -.036], [0, .03], [.012, .075], [.045, .1]]); K.add(g.rotateY(-s * .1).translate(x, y, z), ...C);
  const cam = (h, dy, c) => K.add(plate(rr(.18, h, .03), .004, .002).rotateY(Math.PI - s * .1).translate(x, y + dy, z - .05), c, .035, .95); cam(.235, .05, 0x9aa7b2); cam(.085, -.128, 0x8b98a4); K.sig(s, box(.16, .013, .012, x + s * .012, y - .06, z + .098, 0, s * -.1));
  for (const d of [-.1, .07]) K.add(box(.2, .035, .06, s * (x0 + .05), y + d, z + .012, 0, 0, s * .06), ...C); K.add(box(.03, .26, .13, s * (x0 - .012), y0 + .19, z + .0), ...C); });

// ---------- çakar ve çıkartma ağları (parts kurar, takim araca takar)
let SUS = null;
export function parts(K, sade = 0) {
  const { F, add, both, box, cyl, on, plate, rr, dens, strip, lod, raw, bucket, } = K, KB = [0x101113, .62, .08], TX = [0x17181a, .8, .04], VO = [0x040405, .95, 0], CR = [0xb4babf, .22, .9], lev = (w, P, o = .01) => on(w, plate(dens(P, .06), o, .003));
  for (const { g } of K.out.T.slice()) { const p = g.attributes.position, n = g.attributes.normal, I = g.index; if (!I) continue; let d = 0; const yan = Math.abs(p.getX(0) - p.getX(1)) < 1e-4; for (let i = 0; i < p.count; i++) d += yan ? n.getX(i) * Math.sign(p.getX(i)) : p.getY(i) > F.wy + .1 ? -n.getY(i) : 0; if (d < 0) { const a = I.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; } } // davlumbaz yüzleri tekere baksın
  const cita = (w, a, b, h, d, n = 4) => { if (w === 'S') return K.mergeG([{ g: cita('L', a, b, h, d, n) }, { g: cita('R', a, b, h, d, n) }]); if (lod) n = 1; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * h / 2, ny = (b[0] - a[0]) / l * h / 2, C = d < .004 ? [[-1, d], [1, d]] : [[-1, -.003], [-.86, d], [.86, d], [1, -.003]], m = C.length, P = [], I = []; for (let i = 0; i <= n; i++) for (const [k, o] of C) P.push(...K.at[w](a[0] + (b[0] - a[0]) * i / n + nx * k, a[1] + (b[1] - a[1]) * i / n + ny * k, o)); for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; I.push(q, q + m, q + 1, q + m, q + m + 1, q + 1); }
    const c = (m >> 1) - 1, A = K.at[w](a[0], a[1], 0), B = K.at[w](a[0], a[1], .02), yon = g => { const N = g.attributes.normal; return N.getX(c) * (B[0] - A[0]) + N.getY(c) * (B[1] - A[1]) + N.getZ(c) * (B[2] - A[2]); }; let g = raw(P, I); if (yon(g) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g = raw(P, I); } return g; };
  // --- ön: ızgara, farlar, tampon
  K.grille('fr', VIZ, { n: 0, d: .07 }); K.grille('fr', VAL, { n: 0, d: .08 }); for (let i = 0; i < 4; i++) { const y = .765 + i * .046, w = .405 + i * .009; add(strip('fr', [[-w, y], [w, y]], .016, .016, -.02), 0x15171a, .4, .3); } add(strip('fr', [[-.43, .943], [.43, .943]], .014, .012, .002), ...CR); add(strip('fr', [[-.4, .9], [.4, .9]], .008, .02, -.02), ...CR); for (const y of [.36, .4, .44]) add(strip('fr', [[-.53, y], [.53, y]], .011, .016, -.03), 0x1a1c1f, .5, .2);
  both(s => { const h = sade * .006; add(sar(K, s, 1, F1, 0, 1, .006 + h), 0x15171a, .07, .25); add(sar(K, s, 1, F1, .16, .95, .01 + h * .8, .05, .8), 0x4b5259, .22, .85); mercek(K, s, F1, .24, .56, .058, 0, .018 + h * 1.8); mercek(K, s, F1, .5, .57, .066, 0, .018 + h * 1.8); K.led(sar(K, s, 1, F1, .03, .12, .017 + h, .02, .97)); K.sig(s, sar(K, s, 1, F1, .2, .92, .014 + h, .82, .95));
    const sx = sade ? .662 : .735, sw = sade ? .7 : 1; add(on('fr', bucket(dens(rr(.2 * sw, .075, .02, s * sx, .425), .05), .02)), 0x050506, .7, 0); K.ff(on('fr', plate(dens(rr(.15 * sw, sade ? .044 : .036, .012, s * (sade ? sx : .73), .425), .05), .008))); });
  add(strip('fr', [[-.8, .515], [-.45, .505], [.45, .505], [.8, .515]], .022, .012, .002), 0x0d0e10, .6, .05); K.plateF(.598);
  // --- yan: koruma çıtaları, kollar, ayna, basamak
  for (const [a, b] of [[1.495, .515], [.385, -.915], [-.945, -1.2], [-2.16, -2.84]]) add(cita('S', [a, .655], [b, .655], .092, .016, 3), 0x141517, .7, .04);
  add(on('S', bucket(dens(rr(.17, .058, .018, .665, 1.09), .05), .012)), 0x070809, .6, .1); add(on('S', plate(dens(rr(.18, .026, .012, .665, 1.098), .05), .026, .008)), 0x111214, .45, .1); ayna(K);
  if (!lod) K.wipers({ l: .78 }); both(s => add(box(.12, .035, .82, s * .93, .335, 1.0), ...TX));
  // sürgülü kapı (sağ): derz, ray, kol; solda depo kapağı
  SK.forEach((p, i) => add(cita('R', p, SK[(i + 1) % 4], .0085, .0016, i % 2 ? 4 : 10), 0x070708, .85, 0)); add(cita('R', [-.95, 1.285], [-2.5, 1.285], .034, .006), 0x0b0c0d, .5, .3); add(cita('R', [-.96, 1.285], [-2.48, 1.285], .01, .012), 0x5a5f64, .3, .8); add(on('R', plate(dens(rr(.05, .2, .014, .3, 1.12), .05), .03, .008)), 0x111214, .45, .1); { const q = rr(.17, .17, .02, .25, 1.1, 1); q.forEach((p, i) => add(cita('L', p, q[(i + 1) % q.length], .006, sade ? .0032 : .0016, sade ? 5 : 1), 0x1a0806, .8, 0)); }
  // --- arka: stoplar, menteşeler, kol, basamak, üçüncü stop
  both(s => { add(sar(K, s, -1, ST, 0, 1, .01), 0x33060a, .12, .1); const p = (a, b, o = .02) => sar(K, s, -1, { ...ST, xi: ST.xi + .012, ze: ST.ze - .01, lo: () => a, hi: () => b }, 0, 1, o); K.sig(s, p(1.47, 1.605)); K.tail(p(1.225, 1.45)); add(p(1.1, 1.205), 0xc6cbcf, .15, .3); K.rf(p(.995, 1.08));
    for (const y of [.78, 1.5, 2.2]) { add(cyl(.013, .013, .1, 8, s * .805, y, F.face(-1, .8, y) - .012), 0x15171a, .5, .3); add(lev('re', dd(s * .745, y, .12, .045), .012), 0x1a1c1f, .5, .3); }
    add(lev('re', dd(s * .55, .54, .2, .05), .012), 0x7c0a0c, .25, .2); });
  add(lev('re', rr(.05, .24, .012, -.055, 1.04), .024), 0x111214, .45, .1); add(box(1.2, .02, .13, 0, .612, -2.985), 0x1d1f22, .85, .1); for (let i = 0; i < 4 && !lod; i++) add(box(1.12, .006, .012, 0, .624, -2.945 - i * .03), 0x3a3d41, .6, .5); K.tail(lev('re', rr(.34, .026, .008, 0, 2.448), .014)); K.plateR(.745, undefined, .4);
  // --- tavan: klima kutusu, anten, alt takım
  if (!sade) { const y = F.topY(-1.45, 0); K.paint(K.ex([[-1.86, y - .03], [-1.05, y - .03], [-1.1, y + .06], [-1.2, y + .105], [-1.72, y + .105], [-1.84, y + .07]], .82, .02)); if (!lod) { for (let i = 0; i < 6; i++) add(box(.6, .008, .024, 0, y + .106, -1.27 - i * .055), 0x0d0e10, .7, .1); add(cyl(.02, .028, .05, 8, .5, F.topY(.0, .5) + .02, .0), 0x101113, .6, .1); add(cyl(.004, .006, .62, 5, .5, F.topY(0, .5) + .34, -.02), 0x101113, .5, .2); } }
  add(box(1.5, .1, 4.3, 0, .4, .2), 0x070808, .9, .05); if (!lod) { K.exhaust(-.62, .3, .03, { len: .3, z: -2.72, c: 0x55585c }); for (const z of [spec.zf, spec.zr]) add(cyl(.05, .05, 1.35, 8, 0, .34, z, 'x'), 0x0a0b0c, .8, .2); }
  if (lod || sade) return;

  // ===== çakarlar: L {g, c, f (öbek), m, r}. f: 1 sol öbek, 2 sağ öbek, 5 buzlu cam (gece içeriden ışık), 0 sönük parça; + .5 yakın LED
  const L = [], koy = (g, c, f = 0, m = 0, r = .16) => L.push({ g, c, f, m, r }), BL = 0x0a2f9e, KR = 0x9c0c10, LB = 0x9fc4ff, LK = 0xffb0a4;
  const pr = (P, w, b) => new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }).translate(0, 0, b - w / 2).rotateY(-Math.PI / 2);
  const bar = (z, w, der, y0, mod) => { const y = F.topY(z, 0) + y0, k = der / .3, kes = (a, b) => [[z - .13 * k, y], [z + .13 * k, y], [z + .155 * k, y + .03], [z + .12 * k, y + .072], [z - .12 * k, y + .072], [z - .155 * k, y + .03]].map(([p, q]) => [z + (p - z) * a, y + (q - y) * b]);
    koy(pr(kes(.94, .3), w - .02, .006), 0x141618, 0, .2, .5); for (const e of [1, -1]) { koy(pr(kes(1, 1), .05, .012).translate(e * (w / 2 - .025), 0, 0), 0x1a1c1f, 0, .1, .4); koy(box(.07, y0 + .03, .1 * k, e * w * .34, y - y0 / 2 - .012, z), 0x141618, 0, .2, .5); }
    const n = mod.length, a = w - .1, s = a / n; mod.forEach(([mv, f], i) => { const x = a / 2 - s * (i + .5); if (mv === null) { koy(pr(kes(.98, 1), s - .006, .01).translate(x, 0, 0), 0xe9ebea, 0, 0, .35); return; } koy(pr(kes(1, 1), s - .008, .014).translate(x, 0, 0), mv ? BL : KR, f, .1, .08); for (const e of [1, -1]) for (let j = 0; j < 3; j++) koy(box(s * .22, .022, .006, x + (j - 1) * s * .29, y + .04, z + e * .1465 * k, e * .55), mv ? LB : LK, f + .5, .2, .2); }); };
  bar(.5, 1.5, .3, .035, [[1, 1], [1, 1], [0, 2], [null], [1, 1], [0, 2], [0, 2]]); bar(-2.66, 1.34, .24, .03, [[1, 1], [0, 2], [null], [null], [1, 1], [0, 2]]);
  // ızgara içi ve yan çakarlar
  for (const s of [1, -1]) { const q = (w, x, y, a, b, mv, f) => { koy(on(w, plate(rr(a + .03, b + .024, .014, x, y, 1), .012, .003)), 0x101113, 0, .1, .4); koy(on(w, plate(rr(a, b, .009, x, y, 1), .02, .005)), mv ? BL : KR, f, .1, .1); for (let j = -1; j < 2; j++) koy(cita(w, [x + j * a * .3 - a * .12, y], [x + j * a * .3 + a * .12, y], b * .4, .0225, 1), mv ? LB : LK, f + .5, .2, .2); };
    q('fr', s * .27, .858, .13, .032, 1, s > 0 ? 1 : 2); const w = s > 0 ? 'L' : 'R', f = s > 0 ? 1 : 2; q(w, .12, 2.4, .17, .045, 1, f); q(w, -2.5, 2.4, .17, .045, 0, 3 - f);
    // buzlu camlar
    koy(on(w, plate(dens(rr(.89, .52, .05, -.265, 1.75, 2), .3), .003, .001)), 0xb7c4c9, 5, 0, .34); for (let j = 0; j < 3; j++) koy(cita(w, [-.685, 1.575 + j * .03], [.155, 1.575 + j * .03], .009, .0038, 3), 0x7f98a4, 5, 0, .3); const Q = RP(s).map(([x, y]) => [x + (s * .415 - x) * .06, y + (1.74 - y) * .06]); koy(on('re', plate(dens(Q, .35), .003, .001)), 0xb7c4c9, 5, 0, .34); }
  const tp = K.mergeG(L), aF = new Float32Array(tp.attributes.position.count); { let i = 0; for (const { g, f } of L) { const n = g.attributes.position.count; aF.fill(f, i, i + n); i += n; } } tp.setAttribute('aF', new THREE.BufferAttribute(aF, 1));

  // ===== çıkartmalar: yazılar (atlas SUSLE'de)
  const G = [], yap = (w, f, [px, py, pw, ph], nu, nv, o = .0045) => { const P = [], T = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu, b = j / nv, [u, v] = f(a, b); P.push(...K.at[w](u, v, o)); T.push((px + a * pw) / TW, 1 - (py + (1 - b) * ph) / TW); if (i && j) { const q = (i - 1) * (nv + 1) + j - 1, r = q + nv + 1; I.push(q, r, q + 1, q + 1, r, r + 1); } }
    const A = f(.5, .5), a = K.at[w](...A, 0), b = K.at[w](...A, .02), g = raw(P, I), n = g.attributes.normal, m = (((nu >> 1) * (nv + 1)) + (nv >> 1)); if (n.getX(m) * (b[0] - a[0]) + n.getY(m) * (b[1] - a[1]) + n.getZ(m) * (b[2] - a[2]) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.push({ g }); };
  const ara = (a, b, t) => a + (b - a) * t, R = { amb: [0, 0, 1024, 168], ambm: [0, 172, 1024, 168], y112: [0, 344, 1024, 330], b112: [520, 680, 500, 150], roz: [0, 768, 256, 256], dam: [264, 830, 490, 190] };
  for (const s of [1, -1]) { const w = s > 0 ? 'L' : 'R', z = (a, b, t) => s > 0 ? ara(a, b, t) : ara(b, a, t); yap(w, (a, b) => [z(-1.14, -2.72, a), ara(1.42, 1.68, b)], R.amb, 8, 2); yap(w, (a, b) => [z(-1.14, -2.72, a), ara(1.72, 2.225, b)], R.y112, 8, 2); yap(w, (a, b) => [z(-.09, -.43, a), ara(.87, 1.21, b)], R.roz, 3, 3, .0055); } // rozet açılan kapıda değil: kapi.js yalnız gövdeyi keser
  yap('top', (a, b) => [ara(2.6, 2.36, b), ara(.62, -.62, a)], R.amb, 12, 5, .005); // kaput: aynadan düz okunur
  yap('top', (a, b) => [ara(1.3, 1.02, b), ara(-.58, .58, a)], R.ambm, 10, 5, .005);
  for (const s of [1, -1]) yap('re', (a, b) => [s * .4 + ara(.3, -.3, a), ara(.95, 1.14, b)], R.b112, 4, 2); yap('re', (a, b) => [ara(.68, -.68, a), ara(2.115, 2.335, b)], R.amb, 8, 2);
  yap('top', (a, b) => [ara(-.72, -.02, b), ara(.75, -.75, a)], R.dam, 8, 4, .006);
  SUS = { tp, ck: K.mergeG(G) };
}
// çıkartma dokusu: bir kez çizilir, bütün ambulanslar paylaşır
let DOKU = null; const doku = () => DOKU || (DOKU = tex(canvas(TW, TW, g => {
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const yaz = (t, x, y, w, h, c, f = '800') => { g.save(); g.font = `${f} 200px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.textAlign = 'left'; const m = g.measureText(t), H = m.actualBoundingBoxAscent, W = m.width; g.translate(x, y + h); g.scale(w / W, h / H); g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
  yaz('AMBULANS', 14, 12, 996, 144, '#d62a14'); yaz('AMBULANS', 14, 184, 996, 144, MV);
  yaz('112', 20, 372, 430, 274, MV, 'italic 800'); g.strokeStyle = '#d62a14'; g.lineWidth = 15; g.beginPath(); [[476, 520], [610, 520], [640, 470], [676, 598], [724, 384], [768, 610], [800, 498], [826, 520], [1004, 520]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); yaz('ACİL', 850, 566, 150, 76, MV, '700');
  yaz('112 ACİL', 536, 700, 468, 112, '#ffffff', '700'); yaz('112', 280, 842, 458, 166, MV);
  const dai = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(128, 896, r, 0, 7); g.fill(); }; dai(125, '#ffffff'); dai(115, MV); dai(98, '#ffffff'); dai(93, MV); yaz('112', 58, 856, 140, 82, '#ffffff');
}), { clamp: 1, an: 8 }));

// ---------- araca takım: çıkartma + çakar + yolda yumuşak ışık. view.tepe = { g, yak(v, t), sil() }
const KEY = 'ambtepe', YP = new THREE.PlaneGeometry(15, 17).rotateX(-Math.PI / 2);
const vur = x => { x -= Math.floor(x); return x < .36 && x % .12 < .066 ? 1 : 0; }, zarf = x => { x -= Math.floor(x); return x < .4 ? Math.sin(Math.min(1, x / .4) * Math.PI) ** .7 : 0; }; // üçlü kısa vuruş; yerdeki ışık tek yumuşak dalga (göz yormasın)
export function ek(view, { dirtMat }) {
  if (!SUS) return; const m = view.m; const cm = dirtMat({ map: doku(), roughness: .32, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, m.dirt, 'cik'), ck = new THREE.Mesh(SUS.ck, cm); ck.renderOrder = 1; ck.receiveShadow = true; view.b.add(ck);
  const uF = { value: new THREE.Vector3() }, tm = std({ vertexColors: true, roughness: .2, metalness: .1 }, sh => { sh.uniforms.uF = uF; rep(sh, 'vertexShader', '#include <common>', '#include <common>\nattribute float aF;varying float vF,vY;varying vec2 vMr;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;vMr=uv;vY=position.y;'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying float vF,vY;varying vec2 vMr;uniform vec3 uF;uniform float uNight;');
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=vMr.y;'); rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor=vMr.x;');
    rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vF>4.5)totalEmissiveRadiance+=vec3(.92,.97,.88)*uNight*(.04+.17*smoothstep(1.42,2.06,vY));else if(vF>.5){float b=floor(vF+.01),n=step(.25,fract(vF)),k=b<1.5?uF.x:uF.y;totalEmissiveRadiance+=vColor.rgb*k*mix(vec3(6.),vec3(9.),n)+vColor.rgb*n*.05;}'); }, KEY), tg = new THREE.Mesh(SUS.tp, tm); tg.castShadow = true; tg.receiveShadow = true; view.b.add(tg);
  // yerdeki ışık: gölge düzlemiyle birlikte yola oturur, yalnız yanarken çizilir
  const ym = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uA: { value: new THREE.Vector2() }, uNight: U.uNight, uWet: U.uWet }, vertexShader: 'varying vec2 p;varying float d;void main(){p=position.xz;vec4 q=modelViewMatrix*vec4(position,1.);d=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 p;varying float d;uniform vec2 uA;uniform float uNight,uWet;float h(vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q)*2.4);}void main(){float e=smoothstep(8.4,5.5,length(p*vec2(1.12,1.))),b=h(vec2(2.6,1.4),vec2(4.6,5.4))+.55*h(vec2(-1.8,-5.),vec2(3.4,3.6)),r=h(vec2(-2.6,1.4),vec2(4.6,5.4))+.55*h(vec2(1.8,-5.),vec2(3.4,3.6));vec3 c=vec3(.05,.16,1.)*b*uA.x+vec3(1.,.05,.03)*r*uA.y;gl_FragColor=vec4(c*e*(.23+.2*uWet)*uNight*smoothstep(220.,110.,d),1.);}' });
  const yg = new THREE.Mesh(YP, ym); yg.position.y = 0; yg.visible = false; yg.renderOrder = 2; view.sh.add(yg);
  view.tepe = { g: tg, on: false, faz: Math.random(), yak(v, t) { if (!v) { if (this.on) { this.on = false; uF.value.set(0, 0, 0); yg.visible = false; } return; } this.on = true; const x = t * 1.08 + this.faz; uF.value.set(vur(x), vur(x + .5), 0); ym.uniforms.uA.value.set(zarf(x), zarf(x + .5)); yg.visible = U.uNight.value > .04; }, sil() { cm.dispose(); tm.dispose(); ym.dispose(); ck.removeFromParent(); tg.removeFromParent(); yg.removeFromParent(); } };
}
