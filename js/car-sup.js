// Sungur Turbo: doksanlar Japon gran turismosu (uzun kaput, kabarcık kabin, geniş arka omuz, yüksek kemer kanat)
import { clamp, lerp, smooth } from './util.js';
const Z0 = 2.26, W0f = .75, W0r = .79;
// gövde istasyonları: z, sonra t = TK için (x,y); 0..1 yan, 1..2 cam bandı/omuz, 2..3 tavan/kaput
const TK = [0, .12, .3, .5, .7, .86, 1, 1.3, 1.65, 2, 2.22, 2.55, 3];
const KS = [
  [-2.26, .74, .25, .79, .30, .835, .40, .85, .53, .845, .68, .83, .80, .80, .885, .745, .925, .66, .938, .56, .944, .43, .948, .24, .952, 0, .954],
  [-2.05, .765, .235, .815, .285, .857, .385, .875, .53, .872, .68, .857, .815, .815, .905, .745, .942, .65, .952, .55, .957, .43, .961, .24, .965, 0, .967],
  [-1.8, .79, .21, .842, .26, .886, .37, .904, .52, .903, .68, .888, .82, .84, .912, .755, .95, .65, .965, .54, .976, .43, .987, .24, .998, 0, 1.003],
  [-1.45, .815, .18, .864, .23, .905, .35, .921, .51, .921, .67, .909, .81, .861, .905, .77, .952, .665, .99, .545, 1.033, .44, 1.066, .25, 1.093, 0, 1.103],
  [-1.1, .81, .165, .855, .22, .893, .34, .908, .50, .909, .655, .897, .787, .853, .876, .777, .928, .681, 1.006, .57, 1.10, .47, 1.15, .26, 1.187, 0, 1.198],
  [-.75, .785, .155, .83, .205, .861, .33, .875, .49, .88, .64, .87, .768, .829, .853, .765, .908, .688, 1.022, .584, 1.148, .492, 1.21, .28, 1.248, 0, 1.259],
  [-.4, .772, .15, .82, .20, .846, .32, .858, .48, .861, .63, .851, .755, .814, .839, .76, .896, .690, 1.02, .59, 1.162, .50, 1.226, .29, 1.264, 0, 1.276],
  [-.1, .77, .15, .818, .20, .844, .32, .856, .48, .859, .63, .849, .75, .81, .833, .76, .888, .695, 1.006, .602, 1.145, .515, 1.207, .30, 1.246, 0, 1.258],
  [.1, .77, .15, .818, .20, .845, .32, .858, .48, .86, .63, .849, .747, .811, .829, .763, .88, .703, .984, .624, 1.105, .538, 1.165, .32, 1.207, 0, 1.219],
  [.35, .77, .15, .82, .20, .853, .32, .868, .48, .868, .63, .856, .744, .814, .823, .771, .866, .718, .938, .653, 1.015, .56, 1.068, .33, 1.106, 0, 1.117],
  [.6, .77, .15, .822, .20, .857, .32, .872, .48, .87, .63, .857, .741, .82, .816, .784, .844, .745, .869, .697, .899, .57, .955, .33, .991, 0, 1.002],
  [.8, .772, .15, .825, .20, .861, .32, .876, .48, .873, .632, .86, .74, .825, .81, .791, .832, .756, .846, .712, .856, .56, .88, .31, .902, 0, .909],
  [1, .775, .15, .83, .20, .868, .325, .884, .485, .88, .632, .866, .738, .832, .803, .797, .824, .76, .836, .717, .843, .56, .86, .30, .88, 0, .886],
  [1.35, .78, .155, .84, .20, .882, .34, .896, .50, .892, .625, .879, .722, .853, .77, .826, .792, .79, .806, .742, .81, .60, .818, .36, .836, 0, .845],
  [1.75, .765, .16, .835, .20, .877, .32, .89, .455, .885, .555, .876, .625, .861, .665, .853, .68, .843, .695, .828, .709, .755, .734, .45, .763, 0, .776],
  [2.05, .74, .155, .815, .195, .86, .31, .872, .43, .868, .505, .857, .56, .843, .593, .834, .607, .822, .62, .806, .632, .735, .655, .45, .682, 0, .692],
  [2.26, .71, .15, .78, .185, .825, .30, .838, .41, .833, .472, .823, .515, .81, .543, .802, .553, .79, .563, .775, .573, .71, .592, .44, .616, 0, .625]];
const eg = (X, Y) => X.map((_, i) => { const n = X.length - 1, a = i ? (Y[i] - Y[i - 1]) / (X[i] - X[i - 1]) : 0, b = i < n ? (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) : 0; return !i ? b : i === n ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b); });
const her = (X, Y, M, x) => { const n = X.length - 1; if (x <= X[0]) return Y[0]; if (x >= X[n]) return Y[n]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t * (3 - 2 * t); return Y[i] * (1 - a) + Y[i + 1] * a + h * t * (1 - t) * (M[i] * (1 - t) - M[i + 1] * t); };
const KZ = KS.map(k => k[0]), KC = KS[0].slice(1).map((_, j) => KS.map(k => k[j + 1])), KM = KC.map(c => eg(KZ, c)), mem = new Map();
const sec = z => { let s = mem.get(z); if (s) return s; const X = [], Y = []; KC.forEach((c, j) => (j & 1 ? Y : X).push(her(KZ, c, KM[j], z))); if (mem.size > 3000) mem.clear(); mem.set(z, s = [X, eg(TK, X), Y, eg(TK, Y)]); return s; };
const crv = T => { const X = T.map(q => q[0]), Y = T.map(q => q[1]), M = eg(X, Y); return x => her(X, Y, M, x); };
// burun/kuyruk: prof = yan profil (y→z), c = plan kavsi, R = köşe yuvarlaması
const NOSE = { r: 0, c: .265, blend: .95, prof: [[.15, -.045], [.2, -.008], [.3, -.004], [.4, .006], [.47, .002], [.52, -.02], [.56, -.042], [.6, -.066]] }, TAIL = { r: 0, c: .20, blend: .8, prof: [[.24, -.12], [.34, -.03], [.45, 0], [.58, -.004], [.66, -.03], [.72, -.045], [.86, -.055], [.92, -.03], [.95, -.02]] };
const UC = [{ ...NOSE, p: crv(NOSE.prof), kp: .3, W: W0f, R: .13, y: .42, h: .205, up: .6 }, { ...TAIL, p: crv(TAIL.prof), kp: .22, W: W0r, R: .085, y: .6, h: .33, up: .35 }];
export function shape(z, t, p) { // kesiti tablodan yaz, uçları yuvarla, temelin kıvırmasını kendi eğrimizle değiştir
  const s = sec(z), C = UC[z < 0 ? 1 : 0], az = Math.abs(z), sg = z < 0 ? -1 : 1, q = az - Z0 + C.R; p[0] = her(TK, s[0], s[1], t); p[1] = her(TK, s[2], s[3], t);
  if (q > 0) { const d = C.R * .8 * (1 - Math.sqrt(1 - Math.min(.998, q / C.R) ** 2)); p[0] -= d * Math.min(1, p[0] / .45); p[1] = p[1] > C.y ? Math.max(C.y, p[1] - d * C.up * (p[1] - C.y) / C.h) : p[1] + d * .55 * (C.y - p[1]) / C.y; }
  if (t > 2 && z > .7) { const x = p[0], a = lerp(.52, .36, smooth(.8, 2, z)); p[1] += .014 * smooth(a + .03, a - .03, x) * smooth(.8, 1.1, z) * smooth(2.1, 1.6, z); }
  p[2] = 0; if (az > Z0 - C.blend) { const pr = C.p(p[1]), pl = C.c * (p[0] / C.W) ** 2; p[2] = sg * (pr * smooth(Z0 - C.kp, Z0, az) - pl * ((az - Z0 + C.blend) / C.blend) ** 2 - (pr - pl) * smooth(Z0 - C.blend, Z0, az)); }
}
const row = (j, z = 0) => KS.map(k => [k[0], k[1 + j] + z]);
export const spec = {
  L: 4.52, zf: 1.28, zr: -1.27, r: .325, tr: .775, rw: .27, gap: .035, flare: 0, crown: 0, top: row(25, .005), belt: row(13), bot: row(1), roof: .59, nose: NOSE, tail: TAIL,
  w: KS.map(k => [k[0], k[0] > 2.2 ? W0f : k[0] < -2.2 ? W0r : k[7]]), ws: [-.06, .8], rwz: [-1.76, -.76], win: [[-1.33, .1], [-.8, .95], [.1, 1], [.52, .04]],
  light: 'sup', spokes: 5, zn: 52, black: 0, arch: 0, wheelStyle: 'sup', oto: { side: 0, top: 0, fr: 0, re: 0 },
};
// kapalı hattı yumuşat (Catmull-Rom)
const yum = (P, m = 4) => P.flatMap((b, i) => { const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], d = P[(i + 2) % n]; return Array.from({ length: m }, (_, k) => { const t = k / m; return [0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); }); });
const acik = (P, m = 4) => { const n = P.length, u = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]]; return yum([u(P[0], P[1]), ...P, u(P[n - 1], P[n - 2])], m).slice(m, m * n + 1); }; // açık hat
// hatlar (metre): üst [z,x], ön/arka [x,y], yan [z,y]
const FAR = yum([[2.09, .372], [2.128, .45], [2.11, .555], [2.055, .65], [1.97, .728], [1.87, .782], [1.77, .81], [1.68, .826], [1.625, .808], [1.665, .74], [1.77, .62], [1.88, .475], [1.98, .378]], 4), AGIZ = [[-.44, .44], [.44, .44], [.475, .38], [.515, .23], [-.515, .23], [-.475, .38]], YAN = yum([[.525, .375], [.60, .408], [.72, .41], [.745, .335], [.715, .255], [.65, .23], [.57, .23]], 3), STOP = yum([[.288, .835], [.40, .866], [.58, .872], [.72, .862], [.752, .80], [.725, .727], [.58, .706], [.40, .706], [.305, .725]], 3), EGZ = [[-.375, .10], [-.375, .345], [-.41, .375], [-.55, .375], [-.585, .345], [-.585, .10]], DELIK = [[.679, .787], [.567, .787], [.455, .787], [.348, .787]];
const mir = P => P.map(([a, b]) => [a, -b]), mix = P => P.map(([a, b]) => [-a, b]);
export function paintAtlas(A) {
  const cam = (w, P, o) => { A.glass(w, P, o); A.on(w, (g, i) => { A.poly(g, A.Pt(w, P), (o.r || 0) * (w === 'side' || w === 'top' ? A.V : 500)); A.st(g, i, '#050607', 'rgb(0,5,255)', 5); }); };
  const F = A.F, yt = (z, t) => F.S(z, t)[1], xt = (z, t) => F.S(z, t)[0], seq = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(a, b, i / n)));
  // yan camlar + B direği
  const y0 = yt(-.72, 1.82), CAM = [...seq(-1.27, .5, 18, z => [z, yt(z, 1.17)]), ...seq(.465, -.72, 16, z => [z, yt(z, 1.82)]), ...seq(-.8, -1.265, 9, z => [z, lerp(y0, yt(-1.28, 1.22), ((-.72 - z) / .56) ** 1.6)])];
  cam('side', CAM, { frit: .02, op: .62 }); { const a = yt(-.6, 1.15), b = yt(-.655, 1.84); A.fill('side', [[-.575, a], [-.625, a], [-.685, b], [-.64, b]], '#060708', { rough: .12 }); }
  // kapı, etek, tampon ayrımları
  A.seam('side', [...acik([[.615, yt(.615, 1.02)], [.645, .74], [.675, .64], [.692, .52], [.69, .39], [.662, .275], [.575, .215]]), ...acik([[-.40, .215], [-.515, .255], [-.605, .36], [-.648, .50], [-.65, .64], [-.625, .77], [-.59, yt(-.59, 1.12)]])]); A.seam('side', [[1.65, .69], [1.63, .59], [1.60, .50]]); A.seam('side', [[-1.61, .47], [-1.645, .575], [-1.72, .635], [-1.84, .662], [-2.3, .665]]); A.fill('side', [[-3, .185], [3, .185], [3, -.2], [-3, -.2]], '#0d0e0f', { rough: .7 });
  A.fill('side', A.rr(.10, .028, .012, 1.77, .535), '#ff8a1e', { rough: .15 }); A.fill('side', A.rr(.10, .028, .012, -1.93, .52), '#8a0d0d', { rough: .15 });
  // ön cam, arka cam, siperlik altı
  const OC = [...seq(.735, -.02, 12, z => [z, xt(z, 2.02) - .03]), ...seq(.42, 0, 4, x => [-.03 - (.42 - x) * .08, x])], OY = [[.76, .55], [.80, .3], [.815, 0]], AC = [...seq(-.80, -1.68, 12, z => [z, xt(z, 2.02) - lerp(.05, .075, (-z - .8) / .88)]), [-1.755, .36], [-1.775, 0]], sim = P => [...P, ...mir(P).reverse()];
  A.fill('top', sim([[.70, .74], [.80, .70], [.86, .5], [.895, .25], [.905, 0]]), '#0b0c0d', { rough: .75, r: .02 }); cam('top', [...OY.slice().reverse(), ...OC, ...mir(OC).reverse(), ...mir(OY)], { frit: .03, op: .55 }); cam('top', sim([[-.775, 0], [-.785, .42], ...AC]), { frit: .035, op: .72 });
  // kaput, bagaj kapağı
  A.seam('top', sim([...acik([[2.15, 0], [2.146, .10], [2.13, .20], [2.09, .29], [2.03, .345], [1.96, .376]], 3), [1.87, .463], [1.76, .61], [1.655, .745], [1.45, .742], [1.1, .735], [.86, .71]])); A.seam('top', sim([[-.735, 0], [-.74, .5], [-.82, .60], [-1.3, .60], [-1.72, .60], [-1.98, .64], [-2.2, .66]]));
  // farlar: gövde yüzeyi saydam mercek
  for (const P of [FAR, mir(FAR)]) cam('top', P, { frit: .004, op: .06, col: '#d5dde2' });
  // ön ağız ve yan girişler, arka lamba kutuları, plaka yuvası, alt difüzör
  A.hole('fr', AGIZ, { r: .045 }); for (const P of [YAN, mix(YAN)]) A.hole('fr', P); A.fill('fr', [[-1, .172], [1, .172], [1, 0], [-1, 0]], '#0d0e0f', { rough: .7 }); 
  for (const P of [STOP, mix(STOP)]) cam('re', P, { frit: .012, op: .42, col: '#1a0608' }); A.seam('re', [[-.8, .665], [.8, .665]]); A.fill('re', A.rr(.60, .17, .03, 0, .575), '#0c0d0e', { rough: .5 }); A.sink('re', A.rr(.60, .17, .03, 0, .575), .55); A.fill('re', [[-.62, .30], [.62, .30], [.70, .1], [-.70, .1]], '#0d0e0f', { rough: .7, r: .03 }); A.hole('re', EGZ, { r: .05 }); A.line('re', [[-.30, .905], [.30, .905]], 'rgba(5,5,6,.5)', .004);
}
export function parts(K) {
  const { THREE, F, e, on, plate, rr, circ, dens, strip, bucket, lod } = K, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // yuvarlak lamba gövdesi: krom çanak + halka + ampul; d yönüne bakar
  const goz = (x, y, z, r, d, kind, s, dep = .035) => { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...d).normalize()), put = g => g.applyQuaternion(q).translate(x, y, z), n = lod ? 8 : kind === 'far' || kind === 'park' ? 16 : 12; if (lod) { y += d[1] * .085; z += d[2] * .04; } // uzak modelde mercek opak: gözler yüzeye çıkar
   
    K.add(put(K.lathe([[r * 1.1, -dep], [r * 1.12, -.006], [r * 1.09, .003], [r, .003], [r * .95, -.004], [r * .72, -dep * .72], [r * .3, -dep], [.001, -dep]], n, 'z')), kind === 'dark' ? 0x25272a : 0xc3c8cd, .12, .95);
    const L = put(new THREE.SphereGeometry(r * (kind === 'far' ? .72 : kind === 'park' ? .56 : .9), n, 3, 0, 6.2832, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, kind === 'far' ? .42 : .22).translate(0, 0, kind === 'far' ? -dep * .42 : -dep * .5)); kind === 'far' ? K.lamp(L) : kind === 'park' ? K.led(L) : kind === 'sig' ? K.sig(s, L) : kind === 'rev' ? K.add(L, 0xd6dadd, .1, .5) : kind === 'ff' ? K.ff(L) : K.tail(L); };
  K.both(s => {
    // far kutusu: yüzeyin altında koyu çanak, içinde üç göz
    K.add(on('top', bucket((s > 0 ? FAR : mir(FAR)), .115, .02)), 0x666b71, .25, .8);
    for (const [z, x, r, k] of [[1.858, .708, .071, 'far'], [1.957, .577, .063, 'far'], [2.032, .456, .048, 'park']]) goz(s * x, F.topY(z, x) - r * .68, z, r, [s * .12, .62, 1], k, s); // bombeli mercek öteki yandan da görünür
    // yan giriş: sinyal üstte, sis farı altta
    K.add(on('fr', bucket((s > 0 ? YAN : mix(YAN)), .08)), 0x060607, .9, 0); K.sig(s, on('fr', plate(dens(rr(.15, .038, .017, s * .637, .374), .05), .014)).translate(0, 0, lod ? .012 : -.022)); goz(s * .632, .291, F.face(1, .632, .291) - .014, .04, [s * .1, 0, 1], 'ff', s);
    // arka lambalar: dört yuvarlak
    K.add(on('re', bucket((s > 0 ? STOP : mix(STOP)), .06, .01)), 0x101113, .4, .3); DELIK.forEach(([x, y], i) => goz(s * x, y, F.face(-1, x, y) + .022, .051, [s * .1, .05, -1], ['tail', 'tail', 'sig', 'rev'][i], s, .03));
    K.rf(on('re', plate(dens(rr(.13, .034, .014, s * .60, .385), .05), .01))); K.add(on('re', plate(dens(rr(.15, .054, .02, s * .60, .385), .05), .004)), 0x0b0c0d, .4, .1);
    // kapı kolu
    K.paint(on(s > 0 ? 'L' : 'R', plate(dens(rr(.16, .032, .015, -.47, .79), .05), .02, .008)));
  });
  K.grille('fr', dens(AGIZ, .08), { d: .14, n: 4, w: .006, bar: 0x101113, r: .55 });
  // kemer kanat: tek parça halka, kesit kanat profili
  { const H = [[.755, .90, -1.90, .30], [.782, .985, -1.94, .275], [.785, 1.045, -1.975, .255], [.762, 1.115, -2.015, .24], [.695, 1.162, -2.045, .24], [.54, 1.185, -2.06, .245], [.26, 1.194, -2.07, .25], [0, 1.197, -2.073, .25]], full = [...H, ...H.slice(0, -1).reverse().map(([x, ...r]) => [-x, ...r])], cv = new THREE.CatmullRomCurve3(full.map(h => V(h[0], h[1], h[2])), false, 'centripetal'), n = lod ? 22 : 38, prof = [[.5, 0], [.42, .6], [.2, 1], [-.1, .9], [-.38, .42], [-.5, .1], [-.5, -.1], [-.36, -.3], [-.1, -.62], [.2, -.75], [.42, -.55]], P = [], I = [], m = prof.length;
    for (let i = 0; i <= n; i++) { const c = cv.getPoint(i / n), T = cv.getTangent(i / n), l = Math.hypot(T.x, T.y) || 1, nx = T.y / l, ny = -T.x / l, k = smooth(.35, .75, Math.abs(c.x)), ch = kiris(H, c), th = lerp(.028, .024, k); for (const [a, b] of prof) P.push(c.x + nx * b * th, c.y + ny * b * th + a * ch * -.09 * (1 - k), c.z + a * ch); if (i) for (let q = 0; q < m; q++) { const a = (i - 1) * m + q, b = (i - 1) * m + (q + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } }
    K.paint(K.raw(P, I)); K.tail(K.box(.30, .014, .01, 0, 1.204, -2.197)); }
  // ön dudak: alt kenarı izleyen ince siyah şerit (temel ayraç köşede kırılıyordu)
  const dudak = () => { const Q = [], P = [], I = []; for (let i = 0; i <= 8; i++) { const [x, y, z] = F.S(lerp(e - .5, e, i / 8), 0), k = smooth(0, 6, i); Q.push([x + .02 * k, y, z + .022 * (i / 8) ** 3]); } const [xe, ye] = F.S(e, 0); for (let i = 1; i <= 7; i++) { const x = xe * (1 - i / 7); Q.push([x + .02 * (1 - i / 7), ye, F.face(1, x, ye + .03) + .024]); }
    const A = [...Q, ...Q.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]; for (const [x, y, z] of A) { const xi = x * .85, zi = Math.min(z, e - .3); P.push(x, y + .008, z, x, y - .014, z, xi, y + .008, zi, xi, y - .014, zi); } for (let i = 1; i < A.length; i++) { const a = i * 4 - 4, b = i * 4; I.push(a, b, a + 1, a + 1, b, b + 1, a, a + 2, b, a + 2, b + 2, b, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3); } K.add(K.raw(P, I), 0x0b0c0d, .5, .1); };
  K.mirrors({ z: .47, w: .105, h: .07, d: .085, out: .14 }); K.wipers(); dudak(); K.exhaust(-.48, .293, .058, { len: .26, z: -e + .15 }); K.add(on('re', bucket(dens(EGZ.map(([x, y]) => [x, Math.max(y, .235)]), .06), .12)), 0x070808, .95, 0);
  K.plateF(.472); K.plateR(.575); K.add(on('fr', K.rings(rr(.078, .046, .022, 0, .553, 5), [[0, 0], [.002, .006], [.006, .006], [.008, .001]], 0)), 0xb4b9be, .15, .95); K.add(on('fr', plate(rr(.058, .026, .012, 0, .553, 5), .004, .001)), 0x6d747b, .25, .8);
}
const kiris = (H, c) => { const y = c.y, x = Math.abs(c.x); for (let i = 1; i < H.length; i++) { const [a, b, , d] = H[i - 1], [p, q, , r] = H[i], L = (p - a) ** 2 + (q - b) ** 2, t = ((x - a) * (p - a) + (y - b) * (q - b)) / L; if (t < 1 || i === H.length - 1) return lerp(d, r, clamp(t, 0, 1)); } }; // yola göre kiriş boyu
