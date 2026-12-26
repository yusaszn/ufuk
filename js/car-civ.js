// Akın 1.6: doksanların üç kapılı küçük Japon hatchback'i. Alçak burun, yatık ön cam, uzun düz tavan, dik bagaj kapağı, yüksek devirli 1.6. Kesit çizgileri: car-yuzey.js
import { clamp, lerp, smooth } from './util.js';
import { egri, kesit, sarma, camRenk, camla } from './car-yuzey.js';
const E = 2.09, C1 = .84, C0 = .15, D1 = -1.56, D0 = -1.86; // cam kırıkları (köşede): ön cam altı ve üstü, tavan sonu, arka cam altı
const BT = egri([[-2.09, .31], [-1.9, .262], [-1.72, .235], [-1.36, .22], [-.96, .178], [.86, .172], [1.26, .2], [1.62, .205], [1.86, .188], [2.09, .205]]);
const SY = egri([[-2.09, .845], [-1.86, .878], [-1.66, .925], [-1.45, .943], [-1.1, .934], [-.4, .914], [.3, .899], [.84, .882], [1.26, .815], [1.6, .735], [1.85, .672], [2.09, .612]]); // bel: camın dibi, önde çamurluk omzu
const RY = egri([[-2.09, .894], [D0, .906], [D1, 1.196], [-1.25, 1.238], [-.85, 1.272], [-.35, 1.294], [-.05, 1.296], [C0, 1.279], [.5, 1.103], [C1, .908], [1.26, .85], [1.6, .782], [1.85, .732], [2.09, .69]], [1, 2, 7, 9]); // cam çerçevesinin üstü, önde kaput kenarı
const RX = egri([[-2.09, .655], [D0, .7], [D1, .585], [-1.2, .582], [-.5, .588], [C0, .588], [.5, .652], [C1, .716], [1.26, .702], [1.6, .672], [1.85, .628], [2.09, .56]], [1, 2, 5, 7]);
const CY = egri([[-2.09, .908], [D0, .914], [D1, 1.268], [-1.2, 1.325], [-.75, 1.36], [-.3, 1.374], [-.02, 1.362], [C0, 1.334], [.5, 1.14], [C1, .926], [1.0, .912], [1.26, .876], [1.55, .826], [1.8, .776], [1.98, .732], [2.09, .702]], [1, 2, 7, 9]); // orta çizgi
const CR = egri([[-2.09, .69], [-1.86, .77], [-1.5, .792], [-.4, .779], [.3, .77], [.84, .754], [1.26, .712], [1.6, .645], [1.85, .592], [2.09, .54]]); // omuz kırığı
const W = [[-2.09, .73], [-1.9, .782], [-1.62, .814], [-1.36, .83], [-.85, .834], [-.2, .837], [.4, .836], [.9, .83], [1.26, .824], [1.55, .802], [1.8, .764], [1.98, .716], [2.09, .672]], WZ = egri(W), GN = .034;
const bow = r => r > C1 ? .13 * smooth(1.55, C1, r) : r > C0 ? lerp(.07, .13, (r - C0) / (C1 - C0)) : r > -.9 ? .07 * smooth(-.55, C0, r) : -.08 * smooth(-1.0, D1, r) * (r < D0 ? (r + E) / (D0 + E) : 1);
const TK = [0, .05, .11, .27, .47, .57, .66, .81, .92, 1, 1.1, 1.45, 1.93, 2, 2.09, 2.22, 2.6, 3], RK = .298 + GN;
function yap(r, X, Y) {
  const b = BT(r), c = CR(r), s = SY(r), ry = RY(r), rx = RX(r), cy = CY(r), w = WZ(r), dz = Math.min(Math.abs(r - 1.26), Math.abs(r + 1.36)), ar = smooth(-1.72, -1.9, r), h = c - b, xb = w - .056, cam = smooth(.03, .12, ry - s) * (r < C1 ? 1 : 0), ta = smooth(-1.6, -1.5, r) * smooth(C0 + .03, C0 - .1, r), dy = cy - ry;
  const F = [0, 0, 0, .28, .54, lerp(.68, (.596 - b) / h, ar), lerp(.8, (.624 - b) / h, ar), 1], O = [.062, .036, .021, .008, .0005, 0, .001, .007], fl = y => .009 * smooth(RK + .17, RK + .01, Math.hypot(dz, y < .3 ? (y - .3) * .5 : y - .3));
  for (let i = 0; i < 8; i++) { Y[i] = i === 1 ? b + .014 : i === 2 ? b + .05 : b + F[i] * h; X[i] = w - O[i] + fl(Y[i]); }
  X[8] = w - .024; Y[8] = c + .52 * (s - c); X[9] = xb; Y[9] = s; const k = lerp;
  X[10] = k(xb - .006, xb - .012, cam); Y[10] = k(s + .16 * (ry - s), s + .008, cam); X[11] = k(k(xb, rx, .45), k(xb - .012, rx, .4) + .014, cam); Y[11] = k(s + .64 * (ry - s), s + .42 * (ry - s), cam); X[12] = k(k(xb, rx, .9), rx + .005, cam); Y[12] = k(s + .965 * (ry - s), ry - .014, cam);
  X[13] = rx; Y[13] = ry; X[14] = rx - k(.02, .011, ta); Y[14] = ry + k(.13, .27, ta) * dy; X[15] = rx - k(.056, .05, ta); Y[15] = ry + k(.32, .58, ta) * dy; X[16] = rx * .56; Y[16] = ry + k(.76, .87, ta) * dy; X[17] = 0; Y[17] = cy;
}
const body = {
  L: 2 * E, zf: 1.26, zr: -1.36, r: .298, tr: .737, rw: .195, zn: 54, gap: GN, archY: .002, flare: 0, crown: 0, roof: .585, spokes: 5, wheelStyle: 'sedan', arch: 0, pill: [-.51], doors: [[.7, -.54]],
  top: [[-2.09, .908], [-1.94, .914], [-1.64, 1.262], [-1.2, 1.325], [-.75, 1.36], [-.3, 1.374], [.22, 1.334], [.96, .926], [1.26, .876], [1.8, .776], [2.09, .702]], belt: [[-2.09, .845], [-1.45, .943], [-.4, .914], [.84, .882], [1.6, .735], [2.09, .612]], w: W, bot: [[-2.09, .31], [-1.72, .235], [-.96, .178], [.86, .172], [1.62, .205], [2.09, .205]],
  ws: [.2, .93], rwz: [-1.895, -1.62], win: [[-1.38, .06], [-1.2, .93], [.12, .93], [.7, .05]], oto: { side: 0, top: 0, fr: 0, re: 0 },
  nose: { r: 0, c: .17, blend: .3, prof: [[.17, -.07], [.215, -.03], [.29, -.012], [.4, 0], [.5, -.002], [.555, -.014], [.6, -.045], [.65, -.092], [.702, -.15]] }, tail: { r: 0, c: .1, blend: .2, prof: [[.25, -.05], [.33, -.014], [.43, 0], [.56, -.004], [.594, -.014], [.622, -.082], [.74, -.1], [.914, -.15]] },
};
const shape = kesit({ B: body, TK, yap, key: [D0, D1, C0, C1], bow, on: { pb: .34, cb: .62, R: .075, k: .8, y: .45, h: .24, up: .22 }, arka: { pb: .23, cb: .6, lin: 1, R: .06, k: .8, y: .6, h: .3, up: .12 } });
// hatlar
const bx = (r, x) => r + bow(r) * (1 - (x / .72) ** 2), seq = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(a, b, i / n))), kav = (r, x) => seq(x, -x, 10, u => [bx(r, u), u]);
const IZ = [[-.27, .607], [.27, .607], [.292, .628], [.275, .65], [-.275, .65], [-.292, .628]], AL = [[-.39, .348], [.39, .348], [.45, .232], [-.45, .232]];
const camUst = z => RY(z) - .034, P1 = [[.725, .905], [.13, 1.24], ...seq(0, -.455, 4, z => [z, camUst(z)]), [-.455, SY(-.455) + .014], [.2, SY(.2) + .014]], P2 = [[-.565, SY(-.565) + .014], ...seq(-.565, -1.1, 5, z => [z, camUst(z)]), [-1.2, 1.196], [-1.262, 1.158], [-1.385, .99], [-1.38, .964], [-1.34, SY(-1.34) + .014]];
const LF = F => { if (F.lf) return F.lf; const G = sarma(F, { s: 1, x0: .28, z1: 1.6, y0: .555, y1: .7, no: 6, yan: 9 }), D = { a0: G.a(.335), a1: G.A[G.A.length - 1] * .955, lo: egri([[0, .602], [.3, .577], [.65, .582], [1, .632]]), hi: egri([[0, .65], [.25, .672], [.6, .686], [1, .706]]), r0: .035, r1: .03 }; return F.lf = { G, D }; };
const LR = F => { if (F.lr) return F.lr; const G = sarma(F, { s: -1, x0: .5, z1: 1.72, y0: .62, y1: .9, no: 5, yan: 9 }), D = { a0: G.a(.545), a1: G.A[G.A.length - 1] * .93, lo: egri([[0, .637], [1, .652]]), hi: egri([[0, .884], [.6, .884], [1, .87]]), r0: .012, r1: .03, sk0: -.05, sk1: .12 }; return F.lr = { G, D }; };
function paintAtlas(A) {
  const F = A.F, sim = P => [...P, ...P.slice().reverse().map(([a, b]) => [a, -b])], ye = f => seq(-2.09, 2.09, 24, z => [z, f(z)]);
  A.fill('side', [...ye(z => BT(z) + .012), [2.2, 0], [-2.2, 0]], '#101113', { rough: .75 }); // marşpiyel altı
  // yan camlar ve direk
  for (const w of [P1, P2]) A.fill('side', w, '#0a0b0c', { rough: .4, r: .02 }); for (const w of [P1, P2]) { A.on('side', (g, i) => { A.poly(g, A.Pt('side', w), .02 * A.V); A.st(g, i, '#0a0b0c', 'rgb(0,90,0)', .03 * A.V); }); A.glass('side', w, { r: .02, frit: .009, op: .55 }); } A.fill('side', [[-.45, .93], [-.45, 1.262], [-.57, 1.258], [-.57, .934]], '#0a0b0c', { rough: .35 });
  // kapı, tampon ve depo çizgileri
  A.seam('side', [[.71, .882], [.715, .55], [.69, .33], [.62, .212], [-.42, .212], [-.5, .3], [-.53, .5], [-.545, .92], [-.538, 1.285], [-.05, 1.29], [.13, 1.275], [.7, .945]], { closed: 1, r: .02, w: .006 }); A.seam('side', [[1.59, .5], [1.66, .55], [1.9, .562], [2.12, .566]], { w: .006 }); A.seam('side', [[-1.69, .5], [-1.77, .585], [-1.86, .607], [-2.12, .609]], { w: .006 }); A.sink('side', A.rr(.17, .055, .02, -.37, .797), .45);
  // ön cam, silecek boşluğu, kaput
  const yan = (r0, r1, n, d) => seq(r0, r1, n, r => [bx(r, RX(r) - d), RX(r) - d]), cm = (r0, r1, d) => { const L = yan(r0, r1, 8, d); return [...L, ...kav(r1, L[8][1]).slice(1, -1), ...L.slice().reverse().map(([z, x]) => [z, -x]), ...kav(r0, L[0][1]).slice(1, -1).reverse()]; };
  A.fill('top', [...kav(.79, .735), ...kav(.905, .725).reverse()], '#0c0d0e', { rough: .8 }); A.glass('top', cm(.805, .185, .035), { r: .02, frit: .026, op: .48 }); A.glass('top', cm(-1.835, -1.6, .04), { r: .025, frit: .026, op: .5 });
  for (let i = 0; i < 8; i++) A.on('top', (g, k) => { const r = -1.63 - i * .024; A.poly(g, A.Pt('top', kav(r, RX(r) - .08)), 0, 1); g.lineWidth = 1.2; g.strokeStyle = k ? 'rgba(0,40,255,.6)' : '#17171b'; g.stroke(); });
  A.seam('top', sim([...seq(0, .655, 5, x => [bx(.92, x), x]), [1.3, .652], [1.6, .62], [1.8, .565], [1.875, .5]]), { w: .0065 }); A.seam('top', [[-1.605, -.55], [-1.655, 0], [-1.605, .55]], { w: .006 }); for (const s of [1, -1]) A.on('top', (g, i) => { if (i) { A.poly(g, A.Pt('top', [[.98, s * .5], [1.4, s * .47], [1.86, s * .36]]), 0, 1); A.st(g, 1, '', 'rgba(0,80,0,.1)', 9); } });
  // ön yüz: ince ızgara, alt giriş, sis farları
  const { G, D } = LF(F); G.del(A, D); A.seam('fr', [[-.36, .664], [-.3, .667], [0, .669], [.3, .667], [.36, .664]], { w: .0065 }); A.hole('fr', IZ, { r: .012, edge: .004 }); A.hole('fr', AL, { r: .025, edge: .004 }); for (const s of [1, -1]) A.hole('fr', A.circ(.052, s * .575, .292), { edge: .003 }); A.fill('fr', [[-1, .222], [1, .222], [1, .05], [-1, .05]], '#121315', { rough: .7 }); A.sink('fr', A.rr(.56, .135, .02, 0, .43), .2);
  // arka yüz: kapak, plaka yuvası, stoplar
  const S = LR(F); S.G.del(A, S.D); A.seam('re', [[-.527, .95], [-.527, .645], [-.505, .618], [.505, .618], [.527, .645], [.527, .95]], { r: .015, w: .0075 }); A.sink('re', A.rr(.6, .165, .025, 0, .485), .5); A.line('re', [[-1, .345], [1, .345]], '#141517', .012, { rough: .7 }); A.fill('re', [[-1, .33], [1, .33], [1, .1], [-1, .1]], '#141517', { rough: .75 });
  A.on('re', (g, i) => { g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '700 22px Arial'; for (const [t, x, a] of [['A K I N', -.47, 'left'], ['1.6', .47, 'right']]) { g.textAlign = a; g.lineWidth = 3; g.strokeStyle = i ? 'rgb(0,90,0)' : '#3a3e43'; g.strokeText(t, A.fx(1024, x), A.fy(.7)); g.fillStyle = i ? 'rgb(0,45,0)' : '#d3d7db'; g.fillText(t, A.fx(1024, x), A.fy(.7)); } });
  camRenk(A, 0, '#dfe6ea', .1);
}
function parts(K) {
  const { THREE, F, on, plate, rr, dens, strip, box, cyl, lathe, add, both, lod, raw, rings, bucket, circ } = K, SY1 = [0x141517, .6, .05], CH = [0xb9bec4, .22, .9], VO = [0x040405, .95, 0], { G, D } = LF(F), S = LR(F);
  // farlar: yansıtıcı çanak, tek büyük ampul, dışta sarı sinyal, oluklu cam
  both(s => {
    const q = G.P(G.a(.505), .628, -.012), kasa = [[-.004, -.001], [.002, -.02], [.006, -.05]];
    add(G.cer(K, s, D, kasa), 0x1b1d20, .5, .3); if (!lod) add(G.ag(K, s, D, -.05, { ic: .004 }), 0x5d6369, .3, .75);
    if (!lod) { add(lathe([[.012, -.042], [.03, -.037], [.046, -.022], [.052, -.006]], 20, 'z').scale(1.55, .92, 1).translate(s * q[0], q[1], q[2]), 0xd3d7da, .12, .95); add(G.ag(K, s, D, -.02, { q0: .02, q1: .2, v0: .1, v1: .9, n: 4 }), 0xb9bfc4, .2, .9); }
    K.lamp(new THREE.CircleGeometry(.034, 18).scale(1.35, 1, 1).translate(s * q[0], q[1], q[2] + (lod ? .03 : -.022))); K.led(G.ag(K, s, D, lod ? .022 : -.012, { q0: .06, q1: .15, v0: .38, v1: .62, n: 2, m: 1 }));
    K.sig(s, G.ag(K, s, D, lod ? .022 : -.007, { q0: .72, q1: .97, v0: .1, v1: .9, n: 6 })); if (lod) add(G.ag(K, s, D, .017, { n: 14, m: 1 }), 0x8d959c, .22, .5); else { camla(K, G.ag(K, s, D, (a, v) => .005 * Math.sin(Math.PI * v) ** .5, { n: 16, m: 4 }), 0); for (let i = 0; i < 9; i++) add(G.ag(K, s, D, -.002, { q0: .2 + i * .056, q1: .203 + i * .056, v0: .06, v1: .94, n: 1, m: 2 }), 0xa6adb3, .3, .5); add(G.cer(K, s, D, [[-.0035, -.006], [-.003, .003], [.0015, .004], [.003, .001]]), 0x141518, .45, .1); }
    // sis farı
    add(on('fr', bucket(dens(circ(.052, s * .575, .292, 20), .1), .045)), 0x0b0c0d, .7, 0); { const z = F.face(1, .575, .292), e = Math.atan2(F.face(1, .54, .292) - F.face(1, .61, .292), .07) * .7 * s; add(lathe([[.012, -.03], [.03, -.024], [.04, -.004], [.041, .002], [.037, .003]], 16, 'z').rotateY(e).translate(s * .575, .292, z - .016), 0xc3c8cc, .14, .95); K.ff(new THREE.CircleGeometry(.033, 16).rotateY(e).translate(s * .575, .292, z - (lod ? -.006 : .02))); }
    // stop: üstte kırmızı, ortada sinyal, altta geri vites ve sis
    const A2 = S.D, B2 = S.G; add(B2.cer(K, s, A2, [[-.004, -.001], [.002, -.012], [.004, -.02]]), 0x17181a, .5, .1); if (!lod) add(B2.ag(K, s, A2, -.02, { ic: .003, m: 2 }), 0x2a0608, .4, .2); const p = (v0, v1, q0 = .015, q1 = .985, o = .001, n = 8) => B2.ag(K, s, A2, lod ? .014 : (a, v) => o + .003 * Math.sin(Math.PI * clamp((v - v0) / (v1 - v0), 0, 1)), { q0, q1, v0, v1, n, m: 2 });
    K.tail(p(.5, .985)); K.sig(s, p(.265, .48)); add(p(.015, .245, .335), 0xd2d7da, .15, .35); K.rf(p(.015, .245, .015, .315, .001, 3)); if (!lod) { for (const v of [.49, .255]) add(B2.ag(K, s, A2, .003, { q0: .01, q1: .99, v0: v - .009, v1: v + .009, n: 8, m: 1 }), 0x1c0709, .4, .1); add(B2.cer(K, s, A2, [[-.0035, -.006], [-.003, .003], [.0015, .004], [.003, .001]]), 0x141518, .45, .1); }
    // çıta, kol, çamurluk sinyali, tampon alt yansıtıcı
    const w = s > 0 ? 'L' : 'R'; for (const [a, b] of [[.885, .728], [.69, -.505], [-.55, -.985]]) { K.paint(strip(w, [[a, .505], [b, .505]], .052, .011)); add(strip(w, [[a - .004, .476], [b + .004, .476]], .008, .0115), ...SY1); }
    add(on(w, bucket(dens(rr(.15, .044, .014, -.37, .797), .08), .012, .004)), 0x0b0c0d, .7, 0); K.paint(on(w, plate(dens(rr(.135, .026, .009, -.37, .802), .06), .012, .005))); K.sig(s, on(w, plate(rr(.05, .024, .008, .86, .705), .007, .003))); add(on(w, plate(rr(.062, .034, .011, .86, .705), .003, .001)), ...SY1);
    add(on(w, plate(rr(.014, .014, .006, -.485, .797), .004, .001)), ...CH);
  });
  // ızgara, amblem, alt giriş
  K.grille('fr', IZ, { n: 2, d: .05, w: .006, bar: 0x1c1d20 }); K.grille('fr', AL, { n: 4, d: .09, w: .007 }); const amb = (g, f) => add(on(f, g), ...CH); amb(plate(rr(.074, .05, .02, 0, .628), .016, .004), 'fr'); add(on('fr', plate(rr(.058, .035, .014, 0, .628), .0175, .002)), 0x12181f, .25, .3); amb(plate([[-.02, .624], [0, .64], [.02, .624], [.012, .62], [0, .63], [-.012, .62]], .0195, .001), 'fr');
  amb(plate(rr(.074, .05, .02, 0, .795), .01, .004), 're'); add(on('re', plate(rr(.058, .035, .014, 0, .795), .0115, .002)), 0x12181f, .25, .3); amb(plate([[-.02, .791], [0, .807], [.02, .791], [.012, .787], [0, .797], [-.012, .787]], .0135, .001), 're'); add(on('re', plate(dens(rr(.3, .022, .008, 0, .655), .1), .008, .003)), ...SY1);
  K.paint(on('L', plate(rr(.14, .14, .02, -1.56, .8), .003, .0015))); // depo kapağı
  K.plateF(.43); K.plateR(.485); K.mirrors({ z: .57, w: .098, h: .064, d: .074, out: .125, dy: .062 }); { const z = .57, b = F.belt(z), x = F.sideX(z, b + .045) + .014; both(s => add(box(.042, .062, .052, s * x, b + .03, z, 0, 0, s * .45), ...SY1)); } // ayna ayağı: kol kapıya değsin (iç kamerada boşta duruyordu)
  // tavan ucu: kısa siperlik ve üstünde üçüncü stop
  { const X = [-.545, -.42, -.22, 0, .22, .42, .545], P = [], I = [], zk = x => -1.56 - .085 * (1 - (x / .72) ** 2); for (const [d, h] of [[.045, .003], [-.035, .004], [-.075, -.004], [-.073, -.02], [-.02, -.026]]) for (const x of X) { const e = 1 - .5 * (Math.abs(x) / .56) ** 6; P.push(x, (d > 0 ? F.topY(zk(x) + d, x) : F.topY(zk(x) + .03, x) + (d - .03) * .19) + h, zk(x) + (d > 0 ? d : d * e)); } for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const a = j * 7 + i, b = a + 7; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = raw(P, I).toNonIndexed(); g.computeVertexNormals(); K.paint(g); K.tail(box(.2, .012, .012, 0, F.topY(-1.715, 0) + .006, -1.715, .8)); }
  // egzoz, alt takım, karanlık perdeler
  add(lathe([[.026, -.1], [.026, .1], [.031, .11], [.032, .1], [.032, -.1]], lod ? 8 : 18, 'z').rotateY(Math.PI).translate(-.47, .258, -1.98), 0xa9aeb3, .28, .85); add(cyl(.026, .026, .01, 12, -.47, .258, -2.02, 'z'), ...VO); add(box(.42, .13, .2, -.4, .27, -1.83), 0x2c2b2a, .7, .4); add(cyl(.024, .024, 2.4, 8, -.12, .2, -.45, 'z'), 0x26221f, .8, .3); add(box(1.2, .06, .12, 0, .25, -1.36), 0x0c0d0e, .8, .1); add(box(1.4, .5, .012, 0, .56, .86), ...VO); add(box(1.2, .3, .012, 0, .42, 1.72), ...VO); add(box(.7, .1, .008, 0, .3, 1.9), 0x15171a, .8, .2);
  // silecekler: önde iki, arkada bir; anten
  if (!lod) { K.wipers({ z0: .955, l: .5 }); const b = (r, x) => [bx(r, x), x]; add(strip('top', [b(-1.845, .02), b(-1.78, -.16), b(-1.735, -.3)], .012, .006, .012), 0x0a0a0b, .6, 0); add(strip('top', [b(-1.845, .02), b(-1.79, -.13)], .018, .008, .016), 0x101112, .5, .2); add(cyl(.02, .024, .03, 10, .02, F.topY(-1.925, .02) + .01, -1.925), 0x101112, .5, .2); add(cyl(.0024, .003, .42, 5, 0, 0, 0).rotateX(-.95).translate(-.5, F.topY(.05, .5) + .12, -.12), 0x15161a, .5, .3); add(cyl(.01, .014, .02, 8, -.5, F.topY(.05, .5) + .006, .05), ...SY1); }
}
export default {
  id: 'civ', sinif: 'Hatchback', tanit: 'Üç kapılı küçük hatchback. Hafif, çevik, devri sever.',
  renk: '#b3121c', renkler: [['Kırmızı', '#b3121c'], ['Beyaz', '#e9eae8'], ['Siyah', '#101114'], ['Mavi', '#1b3f8f'], ['Gümüş', '#a3a8ad'], ['Sarı', '#e0b000'], ['Yeşil', '#1f5a3c'], ['Mor', '#4c3a6b']],
  rate: [54, 52, 72, 42],
  spec: { name: 'Akın 1.6', cls: 'C', desc: 'Üç kapılı küçük hatchback, yüksek devirli 1.6, önden çekiş', m: 1090, L: 4.18, W: 1.69, H: 1.375, zf: 1.26, zr: -1.36, tr: .737, r: .298, rw: .195, clr: .14, tq: 148, eng: { idle: 850, red: 8200 }, gears: [3.23, 1.95, 1.38, 1.05, .83], finalR: 4.3, split: 1, hz: 1.75, zeta: .42, arb: 5200, road: 1.1, off: 1, esp: .7, comY: .47, cda: .71, df: .3, brake: 4300, rest: .32, tcs: .4, lockR: 0, lockC: 0, lockF: .2 },
  def: { spec: body, shape, paintAtlas, parts },
  jant: { ben: 'sedan' },
  ic: { tip: 'tak', ben: 'tof', renk: { s: 0x1f2023, i: 0x4a4e55, d: 0x1c1d1f, k: 0x2b2d31, r: 0x86847d, t: 0x55585c, f: 0x131416, j: 0x5a2226 }, cfg: { d: 0x1c1d1f, a: 0x26272a, s: 0x2a2b2e, sr: .5, m: 0x8d9196, k: 0x5a3034, j: 0x5a2226, max: 220, kad: 'iki', gece: '#ffb060', ibre: '#ff5a1c', dir: 'doksan', r: .18, isik: [1, .6, .24], ekr: null }, tavan: 0x86847d },
  kapi: { hat: [[.62, .215], [.712, .5], [.706, .882], [.13, 1.272], [-.54, 1.282], [-.54, .5], [-.44, .215]] },
  koltuk: [[-.34, .493, .1], [.3, .473, -.7], [-.3, .473, -.7]], // yolcu yerleri: ön sağ, arka sol, arka sağ
  mod: { tip: { h: [-7, 6], iz: .02, hz: { b: [-5, -5, 7, 6, 4, 5], y: [-3, -3, 10, 8, 5, 4], a: [6, 6, 3, 6, 0, 0] } }, tarz: { sokak: { ac: 'Basık, beyaz çift kol jant', m: { jt: 1, jr: 3 }, p: { rz: 0 } }, yaris: { ac: 'Basık, bronz jant, numara', m: { jt: 2, jr: 6 }, p: { no: 16, rz: 3 } }, mahalle: { ac: 'Yere yakın, varil egzoz, neon', m: { jt: 4, jr: 1 }, p: { rz: 5, nr: 4 } } } },
  kat: { tip: 'hb', kanat: [.62, 1.2, -1.5] },
  ses: { tur: 'i4', tu: 0, bv: 0, vol: .86, pop: .3, lo: .12, lp: 5200, red: 8200, R: [900, 2000, 3600, 5600, 7900] }, egzoz: { uc: [-.47, .258, .026] },
};
