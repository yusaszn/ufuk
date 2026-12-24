// Modern coupe: uzun kaput, geride alçak tavan, kalça çizgisi, üç dilimli lambalar (API: ARABA-API notları car.js/kit)
export const spec = {
  L: 4.8, zf: 1.4, zr: -1.36, r: .36, tr: .82, rw: .3, zn: 55, gap: .035,
  top: [[-2.4, 1.02], [-2.33, 1.062], [-2.15, 1.068], [-1.95, 1.075], [-1.72, 1.098], [-1.25, 1.228], [-.82, 1.328], [-.4, 1.38], [-.13, 1.379], [.05, 1.34], [.74, .998], [1.1, .985], [1.5, .96], [2, .911], [2.3, .861], [2.4, .828]],
  belt: [[-2.4, .965], [-2.3, 1.005], [-1.85, 1.03], [-1.36, 1.035], [-.9, .998], [-.4, .965], [.4, .95], [.9, .945], [1.4, .925], [2, .873], [2.3, .824], [2.4, .792]],
  w: [[-2.4, .85], [-2.25, .915], [-1.9, .955], [-1.4, .975], [-.7, .91], [0, .893], [.6, .902], [1.4, .955], [1.9, .943], [2.2, .912], [2.4, .86]],
  bot: [[-2.4, .27], [-2.15, .22], [-1.8, .19], [0, .165], [1.9, .165], [2.4, .185]],
  roof: .56, flare: .042, flareW: .3, crown: .018, crease: [.3, .8],
  nose: { r: .028, c: .16, blend: .56, prof: [[.18, -.018], [.29, 0], [.41, .006], [.495, -.002], [.55, -.036], [.7, -.016], [.775, .006], [.83, .004]] },
  tail: { r: .04, c: .08, prof: [[.27, -.06], [.45, -.025], [.49, .012], [.685, .018], [.72, -.032], [.85, -.05], [.938, -.034], [.97, 0], [1.03, .014]] },
  ws: [0, .74], rwz: [-1.72, -.78], win: [[-1.12, .07], [-.76, .93], [-.07, 1], [.62, .04]], pill: [-.66], doors: [[.68, -.7]], light: 'at', spokes: 5, black: 0, arch: 0, diff: 1, duck: 1, oto: { hood: 0, fr: 0, re: 0 },
};
const mir = P => [...P, ...P.slice().reverse().map(([x, y]) => [-x, y])], neg = P => P.map(([a, b]) => [-a, b]).reverse(), negT = P => P.map(([z, x]) => [z, -x]).reverse();
const IZ = mir([[.44, .505], [.56, .578], [.505, .622], [.478, .745]]), ALT = mir([[.615, .212], [.545, .388]]), KOSE = [[.69, .235], [.805, .262], [.812, .48], [.772, .462], [.655, .335]];
const FAR = [[.535, .608], [.7, .625], [.9, .652], [.9, .766], [.72, .756], [.506, .712], [.502, .665]], FAR2 = [[.54, .614], [.7, .631], [.835, .65], [.835, .757], [.72, .749], [.512, .706], [.508, .667]], YAN = [[2.27, .628], [2.27, .755], [2.1, .794], [1.93, .82], [2.08, .706]];
const PAN = mir([[.793, .728], [.838, .908], [.805, .95]]), DIF = mir([[.38, .285], [.33, .425]]), EGZ = [[.5, .3], [.775, .305], [.785, .37], [.75, .425], [.49, .425], [.46, .37]], VENT = [[1.2, .37], [1.52, .345], [1.47, .44], [1.17, .47]];
const DIL = i => { const x = .468 + i * .113; return [[x, .752], [x + .086, .752], [x + .112, .937], [x + .024, .937]]; };
export function shape(z, t, p, o) {
  const s = o.smooth;
  if (t <= 1) {
    const r = s(-.3, -1.2, z) * s(-2.4, -2.05, z), f = s(.75, 1.35, z), up = .016 + .022 * r, dr = s(1.02, .55, z) * s(-.98, -.45, z);
    if (t > .5) p[1] += (.05 * f + .04 * r) * (t < .8 ? (t - .5) / .3 : (1 - t) / .2);
    if (t < .62) p[1] += (.105 * s(.95, -.95, z) - .05) * dr * (t < .3 ? t / .3 : (.62 - t) / .32);
    if (t >= .8) p[0] += up * (1 - t) / .2; else if (t > .3) { const u = (t - .3) / .5; p[0] += .012 * dr * (1 - u) + up * u - (.042 * dr + .01) * 3 * u * (1 - u) * (.35 + u); } else p[0] += .012 * dr * t / .3;
  } else if (t < 2 && z < -.7) { const u = t - 1; p[0] -= .085 * s(-.7, -1.4, z) * s(-2.2, -1.75, z) * (u < .25 ? u / .25 : (1 - u) / .75); // kalça rafı
  } else if (t > 2.4 && z > .7) { // kaput kubbesi: sütunlar kenara çekilir, kat izi net kalır
    const v = (3 - t) / .78; if (v < 1e-4) { p[1] += .026 * s(.7, .95, z) * s(2.42, 2.1, z); return; } const k = s(.7, .95, z) * s(2.42, 2.1, z), x1 = p[0] / v, xf = .345 - .06 * s(1.2, 2.3, z), x = v > .5128 ? xf + (.6923 * x1 - xf) * (v - .5128) / .1795 : v > .3333 ? xf - .045 + .045 * (v - .3333) / .1795 : (xf - .045) * v / .3333;
    if (v < .6923) p[0] += (x - p[0]) * k; p[1] += .026 * k * (v > .5128 ? 0 : v > .3333 ? (.5128 - v) / .1795 : 1);
  }
}
export function paintAtlas(A) {
  const both = (r, P, f) => { f(r, P); f(r, neg(P)); };
  A.fill('fr', A.rr(1.8, .1, .02, 0, .165), '#0b0c0d', { rough: .55 }); A.hole('fr', IZ, { r: .025, edge: .012 }); A.hole('fr', ALT, { r: .02 }); both('fr', KOSE, (r, P) => A.hole(r, P, { r: .02, edge: .006 }));
  both('fr', FAR, (r, P) => A.glass(r, P, { op: .1, col: '#c4ccd2', frit: .007, r: .012 })); A.glass('side', YAN, { op: .1, col: '#c4ccd2', frit: .007, r: .01 });
  // kaput, bagaj, tampon birleşimleri
  const K = [[.84, .745], [1.4, .765], [1.9, .752], [2.12, .722]]; A.seam('top', [...K, [2.225, .65], [2.29, .4], [2.31, 0], [2.29, -.4], [2.225, -.65], ...K.slice().reverse().map(([z, x]) => [z, -x])]); A.line('top', [[.78, -.7], [.825, -.35], [.835, 0], [.825, .35], [.78, .7]], '#0b0c0d', .04, { rough: .7 });
  A.seam('side', [[1.83, .3], [1.86, .6], [1.97, .785]]); A.seam('top', [[-2.27, .7], [-1.78, .66], [-1.76, 0], [-1.78, -.66], [-2.27, -.7]]); A.seam('side', A.circ(.078, -1.78, .905), { closed: 1 }); A.seam('side', [[-1.78, .605], [-2.06, .632], [-2.27, .715]]);
  for (const P of [VENT, negT(VENT)]) A.hole('top', P, { r: .012, edge: .006 });
  // arka: çukur siyah pano, difüzör
  A.fill('re', PAN, '#050506', { rough: .3, r: .02 }); A.line('re', PAN, '#050506', .012, { closed: 1, r: .02 }); A.sink('re', A.rr(1.5, .18, .02, 0, .84), .25); for (let i = 0; i < 3; i++) both('re', DIL(i), (r, P) => A.glass(r, P, { op: .4, col: '#980510', frit: .005, r: .01 }));
  A.fill('re', mir([[.95, .2], [.95, .41], [.8, .46], [.36, .455], [.32, .475]]), '#0c0d0e', { rough: .5 }); A.sink('re', [[-.34, .52], [.34, .52], [.29, .675], [-.29, .675]], .45, { r: .02 }); A.seam('re', [[-.34, .52], [.34, .52], [.29, .675], [-.29, .675]], { r: .02, closed: 1, w: .005 }); A.seam('re', [[-.8, .706], [.8, .706]]); A.hole('re', DIF, { edge: .005 }); both('re', EGZ, (r, P) => A.hole(r, P, { r: .02, edge: .005 }));
}
export function parts(K) {
  const { F, e, on, plate, bucket, rr, circ, dens, strip } = K, D = (P, a = .1) => dens(P, a);
  // çamurluk içi ters sarılmışsa çevir (teker tarafından bakınca delik görünmesin); ortak kod düzelirse dokunmaz
  for (const { g, c } of K.out.T.slice(0, 8)) { if (c !== 0x060607) continue; const p = g.attributes.position, n = g.attributes.normal; let d = 0, x0 = p.getX(0), fan = 1; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x0) > .01) fan = 0; for (let i = 0; i < p.count; i++) d += fan ? n.getX(i) * Math.sign(x0) : p.getY(i) > F.wy + F.R * .7 ? -n.getY(i) : 0; if (d < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); } }
  K.grille('fr', IZ, { n: 0, d: .043 }); if (!K.lod) K.add(on('fr', petek(K, IZ, .028, .0068, -.03)), 0x1a1b1d, .55, .12); K.add(strip('fr', [...IZ, IZ[0]], .012, .006, -.004), 0x0b0c0d, .25, .2); K.grille('fr', ALT, { n: 4, w: .009 });
  for (const P of [VENT, negT(VENT)]) K.grille('top', P, { n: -4, w: .014, d: .05 });
  K.add(on('S', bucket(D(YAN.slice(1).concat([[2.2, .655]]).map(([z, y]) => [Math.min(z, 2.2), y])), .03)), 0x08090a, .35, .3);
  K.both(s => {
    const m = P => s > 0 ? P : neg(P), q = (P, d, b) => on('fr', plate(D(m(P), .06), d, b));
    // far: koyu kovan, mercek, üç ışık bıçağı
    K.add(on('fr', bucket(D(m(FAR2), .06), .07)), 0x090a0b, .32, .4); K.add(on('fr', rr1(K, m([[.55, .62], [.83, .656], [.83, .664], [.55, .628]]), -.02)), 0x8d949a, .2, .9);
    for (let i = 0; i < 3; i++) { const x = .548 + i * .096, y = .634 + i * .0135; K.led(on('fr', rr1(K, m([[x, y], [x + .024, y + .003], [x + .05, y + .072], [x + .026, y + .069]]), -.016))); K.lamp(on('fr', K.rings(circ(.0205, s * (x + .066), y + .032, 14), [[0, -.045], [0, -.026], [.004, -.02]]))); }
    // köşe girişi: sis + sinyal
    K.add(on('fr', bucket(D(m(KOSE)), .07)), 0x060708, .7, .1); K.add(on('fr', plate(D(m([[.69, .285], [.798, .302], [.798, .345], [.69, .332]])), .0, .002).translate(0, 0, -.034)), 0x17191b, .25, .5); K.ff(on('fr', plate(D(m([[.7, .298], [.788, .311], [.788, .333], [.704, .322]])), .0, .002).translate(0, 0, -.026))); K.sig(s, on('fr', plate(D(m([[.735, .405], [.8, .437], [.8, .46], [.748, .43]])), .0, .002).translate(0, 0, -.008)));
    // arka: üç dilim, kovan + iç ışık
    for (let i = 0; i < 3; i++) { const P = m(DIL(i)), c = .468 + i * .113; K.add(on('re', bucket(D(P), .05)), 0x120203, .4, .3); K.tail(on('re', rr1(K, m([[c + .013, .764], [c + .076, .764], [c + .098, .925], [c + .035, .925]]), -.022))); }
    K.sig(s, on('re', plate(D(rr(.3, .011, .005, s * .625, .738, 1), .09), .007))); K.add(on('re', bucket(D(m(EGZ)), .1)), 0x050506, .9, 0);
    for (const x of [.555, .675]) K.exhaust(s * x, .365, .05, { z: F.face(-1, x, .365) + .064, len: .15 });
  });
  K.grille('re', DIF, { n: -7, w: .012, d: .12 }); K.rf(on('re', plate(D(mir([[.055, .33], [.075, .395]])), .012)));
  // ördek kuyruk
  { const P = [], I = [], n = 20, S = [[.165, -.014], [.14, .003], [.08, .012], [.012, .034], [-.004, .033], [-.008, .022], [.004, -.03]], c = S.length; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * .75, z = F.face(-1, x, .99) + .012, k = K.smooth(.75, .5, Math.abs(x)), y = F.topY(z + .06, x); for (const [a, b] of S) P.push(x, (a > .05 ? F.topY(z + a, x) : y) + (b > 0 ? .005 + b * (.12 + .88 * k) : b), z + a); if (i) for (let j = 0; j < c - 1; j++) { const u = (i - 1) * c + j, v = u + c; I.push(u, v, u + 1, u + 1, v, v + 1); } } K.paint(K.raw(P, I)); }
  // nötr armalar
  K.add(on('fr', K.rings(circ(.036, 0, .628, 20), [[0, -.034], [0, -.016], [.004, -.012]])), 0xb9bec3, .2, .95); K.add(on('fr', K.rings(circ(.026, 0, .628, 16), [[0, -.013], [.002, -.009]])), 0x101418, .2, .3);
  K.add(on('re', K.rings(circ(.046, 0, .85, 22), [[0, 0], [0, .008], [.004, .011]])), 0xb9bec3, .2, .95); K.add(on('re', K.rings(circ(.036, 0, .85, 18), [[0, .009], [.002, .013]])), 0x101418, .2, .3);
  K.mirrors({ w: .112, h: .066, d: .085, out: .105, dy: .035 }); K.wipers(); K.handles(); K.splitter(.03, .018, .55); K.add(strip('S', [[.92, .2], [-.88, .215]], .05, .014), 0x0d0e0f, .5, .1);
  K.plateF(.447); K.plateR(.6);
}
// petek ızgara: hat içine kırpılmış altıgen tel örgü
const petek = (K, Q, a, w, o) => {
  const P = [], I = [], ic = (x, y) => { let c = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [x1, y1] = Q[i], [x2, y2] = Q[j]; if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) c ^= 1; } return c; }, X = Q.map(p => p[0]), Y = Q.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = .866 * a;
  const kenar = (p, q) => { let A = ic(...p), B = ic(...q); if (!A && !B) return; if (!A || !B) { let u = A ? p : q, v = A ? q : p; for (let i = 0; i < 5; i++) { const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; ic(...m) ? u = m : v = m; } A ? q = u : p = u; } const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2, b = P.length / 3; P.push(p[0] - nx, p[1] - ny, o, q[0] - nx, q[1] - ny, o, q[0] + nx, q[1] + ny, o + .003, p[0] + nx, p[1] + ny, o + .003); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let j = 0, cy = y0; cy < y1 + a; cy += k, j++) for (let cx = -Math.ceil(-x0 / (3 * a)) * 3 * a + (j & 1) * 1.5 * a; cx < x1 + a; cx += 3 * a) { const h = i => [cx + a * Math.cos(i * 1.0472), cy + a * Math.sin(i * 1.0472)]; for (let i = 0; i < 6; i++) if (i < 3) kenar(h(i), h(i + 1)); }
  return K.raw(P, I);
};
// ince düz levha: o derinliğinde, pahsız
const rr1 = (K, P, o) => K.rings(K.dens(P, .06), [[0, o - .012], [0, o], [.001, o + .001]], 2);
