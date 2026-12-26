// Karaboğa 440: altmışların sonu, uzun gövdeli Amerikan kası. Bel çukuru ve geniş arka omuz, arkaya uzayan C direkleri arasında gömük arka cam, boydan ızgara (farlar kapakların ardında), iki uzun stop
import { THREE } from './gfx.js';
import { egri, lin, otur, sup, tampon, cub, kutu, ys, lerp, abs, min, max, hypot } from './car-guc.js';
const E = 2.64, ON = 2.6, AR = -2.6, NR = .024, TR = .022, YM = .6, RC = .028; // ON/AR: sacın ön ve arka ucu; tamponlar L içinde. YM: en geniş yer
const W = egri([[-2.58, .9], [-2.2, .94], [-1.7, .968], [-1.3, .974], [-.9, .953], [-.5, .919], [0, .902], [.5, .906], [.9, .921], [1.3, .945], [1.7, .957], [2.1, .95], [2.4, .93], [2.58, .905]]);
const WB = egri([[-2.58, .858], [-2.2, .894], [-1.7, .918], [-1.3, .918], [-.9, .891], [-.5, .857], [0, .843], [.5, .849], [.9, .868], [1.3, .892], [1.7, .903], [2.1, .897], [2.4, .882], [2.58, .862]]); // omuz çizgisi: plan ve yükseklik
const SH = egri([[-2.58, .925], [-2.2, .948], [-1.8, .966], [-1.4, .972], [-1, .959], [-.6, .931], [-.2, .913], [.3, .908], [.8, .913], [1.2, .92], [1.6, .915], [2, .892], [2.4, .848], [2.58, .82]]);
const BT = egri([[-2.58, .43], [-2.2, .34], [-1.75, .262], [-1.6, .238], [-.9, .207], [1.2, .207], [2.1, .232], [2.4, .27], [2.58, .305]]);
const TOP = lin([[-2.58, .957], [-2.52, .967], [-2.35, .958], [-2, .962], [-1.5, .972], [-1.32, .984], [-.8, 1.311], [-.65, 1.328], [-.45, 1.342], [-.2, 1.348], [.05, 1.341], [.2, 1.323], [.28, 1.302], [.4, 1.224], [.58, 1.092], [.76, .954], [.8, .944], [.85, .962], [1, .962], [1.5, .946], [2, .919], [2.4, .874], [2.53, .845], [2.58, .824]]); // orta hat: arka cam ve bagaj, tavan, ön cam, kaput
const KN = egri([[-2.58, .945], [-2.5, .955], [-2.35, .95], [-2.15, .961], [-2, .98], [-1.8, 1.017], [-1.6, 1.063], [-1.4, 1.115], [-1.2, 1.17], [-1, 1.221], [-.8, 1.262], [-.6, 1.281], [-.3, 1.291], [.05, 1.289], [.2, 1.277], [.28, 1.262]]); // tavan oluğu ve arkaya inen direğin sırtı
const G0 = lin([[-2.58, .795], [-1.4, .805], [-.4, .8], [.3, .803], [.8, .8]]), XG = (r, y) => { const h = max(0, y - .93); return G0(r) - .42 * h - .52 * h * h; }, BY = lin([[-.3, 0], [.28, .06], [.76, .15], [.86, .15], [1.7, 0]]); // yan cam düzlemi; ön cam bombesi
export const spec = { L: 5.28, zf: 1.685, zr: -1.287, r: .345, tr: .79, rw: .26, zn: 58, gap: .046, arch: 0, flare: 0, crown: 0, roof: .6, ws: [.33, .9], rwz: [-1.32, -.82], win: [[-.88, .07], [-.6, .93], [.28, .93], [.72, .07]], pill: [-.5], doors: [[.8, -.5]], wheelStyle: 'cha', oto: { side: 0, top: 0, fr: 0, re: 0 },
  top: [[-2.64, .957], [-1.5, .972], [-1.32, .984], [-.8, 1.311], [-.2, 1.348], [.28, 1.302], [.76, .954], [1, .962], [2, .919], [2.64, .824]], belt: [[-2.64, .925], [-1.4, .972], [-.2, .913], [1.2, .92], [2.64, .82]], w: [[-2.64, .9], [-1.3, .974], [0, .902], [1.7, .957], [2.64, .905]], bot: [[-2.64, .43], [-1.6, .238], [-.9, .207], [1.2, .207], [2.64, .305]],
  nose: { r: NR, c: .05, blend: .3, prof: [[.3, -.13], [.42, -.075], [.56, -.055], [.6, -.045], [.76, -.04], [.82, -.044]] }, tail: { r: TR, c: .04, blend: .3, prof: [[.42, -.13], [.5, -.09], [.63, -.075], [.655, -.092], [.89, -.072], [.915, -.042], [.955, -.04]] } };
const WR = otur(spec, ON - NR, AR + TR, [-2.5, -2.15, -1.32, -.8, -.6, .28, .76, .8, .85, 2.4]);
const HX = [.745, .73, .712, .694, .6, .51, .45, .3, .235, .12, 0], TT = [2, 2.045, 2.09, 2.14, 2.22, 2.32, 2.46, 2.6, 2.74, 2.88, 3], al = (T, t) => { let i = 1; while (i < 10 && t > TT[i]) i++; return lerp(T[i - 1], T[i], max(0, min(1, (t - TT[i - 1]) / (TT[i] - TT[i - 1])))); };
const DX = [0, .01, .03, .052, .072, .15, 0, 0, 0, 0, 0], DY = [0, .013, .018, .014, 0, 0, 0, 0, 0, 0, 0]; // direk sırtı: içe pay, yükselme
const ALIN = (r, x) => { const b = WB(r) - RC, h = TOP(r), s = SH(r); return h - (h - s) * min(1, x / b) ** 2.3; }; // kaput ve çamurluk üstü tek yüzey
export function shape(z, t, p) {
  const r = WR(z), sh = SH(r), k = max(0, min(1, (r + 2.9) / .3)); let x, y, b = 0;
  if (t <= .92) { y = lerp(BT(r), sh - RC, t / .92); const w = W(r); x = y < YM ? w - .085 * ((YM - y) / (YM - BT(r))) ** 2.3 : w - (w - WB(r)) * ((y - YM) / (sh - RC - YM)) ** 1.8; }
  else if (t <= 1.1) { const a = (t <= 1 ? (t - .92) / .08 * 60 : 60 + (t - 1) * 300) * Math.PI / 180; x = WB(r) - RC * (1 - Math.cos(a)); y = sh - RC + RC * Math.sin(a); }
  else if (r > .84) { x = t <= 2 ? lerp(WB(r) - RC, HX[0], (t - 1.1) / .9) : al(HX, t); y = ALIN(r, x); if (t > 2.2) y -= .013 * ys(.52, .44, x) * ys(.225, .3, x) * ys(1, 1.12, r) * ys(2.3, 1.9, r); }
  else { const on = r > .279, tv = r > -.801, T = TOP(r), ye = on ? T - .012 : KN(r), y0 = sh + .008;
    if (t <= 2) { y = t < 1.25 ? lerp(sh, y0, (t - 1.1) / .15) : t < 1.93 ? lerp(y0, ye - .008, (t - 1.25) / .68) : lerp(ye - .008, ye, (t - 1.93) / .07); x = t < 1.25 ? lerp(WB(r) - RC, XG(r, y0), (t - 1.1) / .15) : XG(r, y); }
    else { const xe = XG(r, ye); if (tv) { const u = t - 2, d = on ? .012 : .045, a = min(u / .22, 1) * Math.PI / 2, v = max(0, (u - .22) / .78), c = on ? 0 : .03; x = u < .22 ? xe - d * (1 - Math.cos(a)) : (xe - d) * (1 - v); y = ye + (T - c - ye) * Math.sin(a) + c * (1 - (1 - v) ** 2); }
      else { const h = max(0, ye - T), f = min(1, h / .05); if (t <= 2.22) { x = xe - al(DX, t); y = ye + al(DY, t) * (.35 + .65 * f); if (t > 2.14) y = lerp(ye + DY[3] * (.35 + .65 * f), max(T, ye - .004 * f), (t - 2.14) / .08); } else { const x1 = xe - .072 - .03 * f; x = t < 2.32 ? lerp(xe - .072, x1, (t - 2.22) / .1) : x1 * (1 - (t - 2.32) / .68); y = t < 2.32 ? lerp(max(T, ye - .004 * f), T, (t - 2.22) / .1) : T; } } } }
  if (t > 1.9) b = BY(r) * (1 - min(1, (x / .74) ** 2)) * ys(1.9, 2.1, t); if (z < -2) b += .0;
  const q = ys(E - .3, E, abs(z)); p[0] = x; p[1] = y; p[2] = r - z - (z > 0 ? ON - E - NR : -(-(AR + E) - TR)) * q + b;
}
// hatlar (metre)
const IZ = [[-.79, .586], [.79, .586], [.805, .752], [-.805, .752]], PAN = [[-.8, .66], [.8, .66], [.812, .888], [-.812, .888]], KY = .669, LX = [.465, .662], LR = .066; // ızgara ağzı, arka pano, kapaklı far
const on1 = (z, x) => z + BY(z) * (1 - (x / .74) ** 2), yayX = (z, x0, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 * (1 - 2 * i / n); return [on1(z, x), x]; });
const dz = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const z = lerp(a, b, i / n); return [z, f(z)]; });
const CAM = [...dz(z => SH(z) + .02, .715, -.885, 10), [-.87, 1.0], [-.79, 1.12], [-.7, 1.212], [-.6, KN(-.6) - .02], ...dz(z => KN(z) - .016, -.45, .28, 5), ...dz(z => TOP(z) - .03, .36, .66, 3)];
const SR = [-2.03, -2.16, -2.2, -2.33]; // kuyruk şeridi
export function paintAtlas(A) {
  A.fill('side', [[-3, 0], [3, 0], [3, .224], [-3, .224]], '#0e0f10', { rough: .7 });
  // yan cam: kapı camı ve kelebek, arada ince direk
  A.glass('side', CAM, { r: .02, frit: .012, op: .46 }); A.fill('side', [[-.5, .9], [-.512, .9], [-.512, 1.3], [-.5, 1.3]].map(([z, y]) => [z, min(KN(z) - .016, max(SH(z) + .02, y))]), '#0a0b0c', { rough: .4 });
  A.seam('side', [[.775, SH(.775) - .002], [.79, .7], [.775, .3], [.72, .245], [-.45, .245], [-.5, .3], [-.515, .7], [-.505, SH(-.5) - .002]], { r: .03, w: .008 }); A.sink('side', A.rr(.17, .05, .02, -.375, .822), .3);
  // kapı başında iki dikey ezik
  for (const z of [.62, .4]) { const O = w => [[z, .775], [z, .46], [z - w, .46 + w * .28], [z - w, .775 - w * .1]]; for (const w of [.17, .115, .06]) A.sink('side', O(w), .15); // kapı oyukları: önü keskin, arkaya doğru söner
    A.on('side', (g, k) => { const P = A.Pt('side', O(.17)); A.poly(g, P); if (k) { A.st(g, k, '', 'rgba(255,64,0,0)'); return; } const c = g.createLinearGradient(P[0][0], 0, P[2][0], 0); c.addColorStop(0, 'rgba(0,0,0,.4)'); c.addColorStop(.35, 'rgba(0,0,0,.2)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fill(); }); }
  A.seam('side', [[1.02, .235], [1.03, .3], [1.3, .3]], { w: .005 });
  // kuyruk şeridi: bir kalın bir ince değil, iki eş bant
  const S = '#e9e6dc'; for (const [a, b] of [[SR[0], SR[1]], [SR[2], SR[3]]]) { A.fill('side', [[a, .2], [b, .2], [b, 1.2], [a, 1.2]], S, { rough: .2 }); A.fill('top', [[a, -1], [b, -1], [b, 1], [a, 1]], S, { rough: .2 }); }
  // ön ve arka cam, cam dipleri
  A.glass('top', [...yayX(.735, .7), ...yayX(.295, .565).reverse().map(([z, x]) => [z, x])], { r: .03, frit: .02, op: .42 }); A.glass('top', [[-.845, .5], [-1.275, .55], [-1.275, -.55], [-.845, -.5]], { r: .05, frit: .02, op: .45 });
  for (let i = 0; i < 9; i++) A.line('top', [[-.89 - i * .04, -.49 - i * .004], [-.89 - i * .04, .49 + i * .004]], '#17171b', .003, { rough: .3 });
  A.fill('top', [...yayX(.77, .76), ...yayX(.845, .76).reverse()], '#0c0d0e', { rough: .75 });
  // kaput: dikiş, iki uzun oluk ve ucundaki siyah menfez
  A.seam('top', [...yayX(.87, .694), [2.4, -.675], [2.5, -.62], [2.515, -.4], [2.52, 0], [2.515, .4], [2.5, .62], [2.4, .675]], { closed: 1, w: .008 });
  for (const s of [1, -1]) { const P = [[1.17, s * .45], [1.17, s * .3], [1.4, s * .305], [1.4, s * .445]]; A.fill('top', P, '#0d0e0f', { rough: .6, r: .015 }); A.sink('top', P, .4); for (let i = 0; i < 6; i++) A.line('top', [[1.2 + i * .035, s * .315], [1.2 + i * .035, s * .435]], '#2a2c30', .007); A.sink('top', [[1.42, s * .455], [1.42, s * .295], [2.05, s * .315], [2.12, s * .37], [2.05, s * .43]], .18, { r: .03 }); }
  // bagaj kapağı
  A.seam('top', [[-2.55, .66], [-1.84, .655], [-1.8, .6], [-1.795, 0], [-1.8, -.6], [-1.84, -.655], [-2.55, -.66]], { r: .03, w: .008 });
  // ön yüz: ızgara ağzı, tampon altı
  A.hole('fr', IZ, { r: .03 }); A.fill('fr', [[-.95, .2], [.95, .2], [.95, .325], [-.95, .325]], '#0c0d0e', { rough: .75 }); A.fill('fr', A.rr(.8, .05, .015, 0, .335), '#070808', { rough: .8 });
  // arka yüz: siyah pano, alt etek
  A.fill('re', PAN, '#0b0c0d', { rough: .38, r: .03 }); A.sink('re', PAN, .3, { r: .03 }); A.fill('re', [[-1, .2], [1, .2], [1, .45], [-1, .45]], '#0c0d0e', { rough: .7 });
}
let KAP = null; // açılan far kapakları (ek ağ)
const kapakYer = F => [KY, F.face(1, .58, KY) - .135];
export function* parts(K) { // yield: kurulum karelere bölünür
  const { F, lod, on, plate, rr, circ, dens, rings, lathe, bucket, box, cyl, add, both, strip, raw, mergeG } = K, KR = [0xc9cdd2, .11, .95], krom = (g, r = .11) => add(g, 0xc9cdd2, r, .95), kara = (g, r = .45) => add(g, 0x0d0e10, r, .1), az = P => lod ? P.filter((_, i) => i % 2 === 0 || i === P.length - 1) : P, L = s => s > 0 ? 'L' : 'R';
  const serit = (wh, p, w, d, o0 = 0) => strip(wh, p, w, d, o0);
  // --- ızgara: derin yuva, yatay ince çıtalar, ortada direk; dış üçte birlerde çıtalı kapak
  add(on('fr', bucket(dens(IZ, .1), .2, .004)), 0x050506, .9, 0); krom(on('fr', rings(dens(IZ, .12), [[-.012, -.004], [-.011, .007], [-.004, .01], [.003, .005], [.005, -.03]], 0)));
  const cita = (x0, x1, o) => { const P = [], I = [], n = lod ? 5 : 8, m = 4; for (let k = 0; k < n; k++) { const y = .586 + (k + .5) * .166 / n, c = P.length / 3; for (let i = 0; i <= m; i++) { const x = lerp(x0, x1, i / m); P.push(x, y - .0045, o - .014, x, y - .0035, o, x, y + .0035, o, x, y + .0045, o - .014); if (i) for (let q = 0; q < 3; q++) { const a = c + (i - 1) * 4 + q; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } } return on('fr', raw(P, I).toNonIndexed()); };
  add(cita(-.345, .345, -.045), 0x2b2d30, .35, .6); for (const x of [-.352, .352]) krom(on('fr', plate(dens(rr(.01, .158, .002, x, KY, 1), .1), .012, .003).translate(0, 0, -.052)), .2);
  krom(on('fr', plate(dens(rr(.05, .162, .006, 0, KY, 2), .1), .016, .005).translate(0, 0, -.034)), .16); kara(on('fr', plate(rr(.032, .146, .004, 0, KY, 1), .003, .001).translate(0, 0, -.018)), .4); { const b = [[-.05, .02], [-.034, .012], [-.02, -.006], [0, -.018], [.02, -.006], [.034, .012], [.05, .02], [.03, -.012], [0, -.034], [-.03, -.012]].map(([x, y]) => [x * .3, y * .55 + KY + .02]); krom(on('fr', plate(b, .004, .001).translate(0, 0, -.015)), .15); } // boynuz
  { const G = []; both(s => { const x0 = s * .358, x1 = s * .8, g = cita(min(x0, x1), max(x0, x1), -.036); G.push({ g, c: 0x2b2d30, m: .6, r: .35 }, { g: on('fr', plate(dens(rr(.436, .16, .006, s * .579, KY, 1), .12), .006, .002).translate(0, 0, -.05)), c: 0x08090a, m: .1, r: .5 }); }); if (!lod) { const [y, z] = kapakYer(F); KAP = mergeG(G); KAP.translate(0, -y, -z); } }
  both(s => { for (const x of LX) { const z = F.face(1, x, KY) - .07; if (!lod) krom(lathe([[LR - .004, -.02], [LR - .003, .002], [LR + .003, .006], [LR + .008, .002], [LR + .009, -.03]], lod ? 10 : 16, 'z').translate(s * x, KY, z)); if (!lod) add(lathe([[0, -.05], [.03, -.045], [.052, -.03], [LR - .004, -.006]], lod ? 8 : 16, 'z').translate(s * x, KY, z), 0xb9bdc2, .16, .95); K.lamp(new THREE.SphereGeometry(LR * 2.2, lod ? 8 : 16, lod ? 1 : 3, 0, 6.2832, 0, .455).rotateX(Math.PI / 2).translate(s * x, KY, z - LR * 1.98)); } });
  yield; // --- tamponlar: krom, köşeyi dönüp yana uzanır
  const D = (y, h, d) => [[-.035, y - h * .44], [d * .35, y - h * .5], [d * .8, y - h * .33], [d, y - h * .04], [d * .88, y + h * .24], [d * .4, y + h * .48], [-.035, y + h * .5]];
  krom(sup(K, az(tampon(F, 1, .515, 2.06, 2.43, .76, .02)), D(.515, .1, .036))); krom(sup(K, az(tampon(F, -1, .565, 2.0, 2.4, .77, .016)), D(.565, .12, .035)));
  both(s => { const zb = F.face(-1, .3, .565) - .062; krom(kutu(.04, .15, .035, s * .345, .565, zb, .01, lod), .13); const zo = F.face(1, .3, .515) + .06; krom(kutu(.04, .125, .032, s * .345, .515, zo, .01, lod), .13); });
  yield; // --- tampon altı: sinyal, yuvarlak sis, plaka
  both(s => { if (!lod) krom(on('fr', rings(rr(.19, .058, .016, s * .655, .405, 2), [[0, -.004], [0, .008], [.004, .01], [.008, .004]])), .14); K.sig(s, on('fr', plate(rr(.168, .038, .01, s * .655, .405, 2), .015, .005))); const z = F.face(1, .43, .385) + .028; if (!lod) kara(lathe([[.02, -.09], [.044, -.035], [.049, 0]], 14, 'z').translate(s * .43, .385, z)); if (!lod) krom(lathe([[.041, 0], [.044, .008], [.05, .003], [.05, -.012]], 18, 'z').translate(s * .43, .385, z)); K.ff(new THREE.SphereGeometry(.11, 12, 2, 0, 6.2832, 0, .4).rotateX(Math.PI / 2).translate(s * .43, .385, z - .1)); });
  K.plateF(.395, F.face(1, 0, .395) + .03); kara(box(.53, .125, .012, 0, .395, F.face(1, 0, .395) + .022));
  yield; // --- arka pano: iki uzun stop, krom çerçeve, ortada yazı yeri
  both(s => { const P = rr(.625, .128, .014, s * .447, .778, 2); krom(on('re', rings(dens(P, .16), [[-.008, -.004], [-.008, .012], [-.002, .016], [.003, .012], [.004, .004]], 0)), .14); K.tail(on('re', plate(dens(rr(.4, .12, .01, s * .55, .778, 1), .21), .012, .004))); K.rf(on('re', plate(dens(rr(.204, .12, .01, s * .24, .778, 1), .14), .0118, .004))); if (!lod) for (let i = 1; i < 5; i++) add(on('re', rings(dens(rr(.6, .0022, .001, s * .447, .714 + i * .0256, 1), .2), [[0, .008], [0, .0135]], 2)), 0x26060a, .3, .2); });
  if (!lod) krom(on('re', plate(rr(.17, .034, .006, 0, .778, 2), .01, .003)), .2);
  { const z = F.face(-1, 0, .46) - .03; K.plateR(.433, z - .007); kara(box(.54, .135, .012, 0, .435, z + .001)); both(s => { add(on('re', plate(rr(.09, .042, .01, s * .43, .468, 2), .014, .004)), 0xcfd3d6, .15, .3); K.sig(s, on('re', plate(rr(.13, .042, .01, s * .56, .468, 2), .014, .004))); }); }
  yield; // --- çift egzoz: geniş yassı krom uç
  both(s => { add(lathe([[.034, .11], [.041, .11], [.041, -.12]].reverse(), 14, 'z').scale(1.45, 1, 1).rotateY(Math.PI).translate(s * .56, .352, -2.49), ...KR); add(cyl(.034, .034, .01, 12, 0, 0, 0, 'z').scale(1.45, 1, 1).translate(s * .56, .352, -2.54), 0x030303, .95, 0); if (!lod) { kara(cyl(.028, .028, .75, 8, s * .55, .345, -2.1, 'z'), .75); kara(cyl(.1, .1, .55, 12, s * .45, .27, -.55, 'z').scale(1, 1, 1), .8); } });
  yield; // --- cam çıtaları, oluk, bel çıtası
  if (!lod) { krom(serit('S', dz(z => SH(z) - .003, .72, -.9, 10), .012, .006), .13); krom(serit('S', [...dz(z => TOP(z) - .018, .7, .3, 4), ...dz(z => KN(z) - .003, .2, -.78, 6), [-.9, KN(-.9) - .008]], .016, .012), .12);
    krom(serit('top', yayX(.752, .72), .014, .008), .13); krom(serit('top', yayX(.278, .56), .014, .008), .13); krom(serit('top', [[-.83, .5], [-.83, 0], [-.83, -.5]], .012, .006), .13); krom(serit('top', [[-1.29, .56], [-1.29, 0], [-1.29, -.56]], .012, .006), .13); }
  yield; // --- kol, ayna, yan lambalar, depo kapağı, yakıt yazısı yerine sade plaka
  both(s => { const w = L(s); krom(on(w, plate(rr(.15, .024, .01, -.375, .835, 2), .026, .008)), .14); krom(on(w, plate(rr(.022, .022, .01, -.44, .79, 2), .01, .003)), .2);
    for (const [z, y, c] of [[2.27, .665, 0xc46a10], [-2.44, .665, 0x6a080a]]) { if (!lod) krom(on(w, rings(rr(.125, .046, .008, z, y, 2), [[0, -.003], [0, .006], [.003, .008], [.006, .003]])), .15); add(on(w, plate(rr(.112, .034, .005, z, y, 1), .008, .003)), c, .2, .1); }
    krom(on(w, plate(rr(.1, .022, .004, 1.12, .845, 1), .006, .002)), .2);
    const mz = .54, mx = F.sideX(mz, SH(mz)) + .06, my = 1.0; krom(lathe([[.0, .052], [.03, .046], [.05, .028], [.058, 0], [.056, -.012]].reverse(), lod ? 8 : 16, 'z').translate(s * mx, my, mz)); add(cyl(.053, .053, .004, lod ? 8 : 16, s * mx, my, mz - .012, 'z'), 0x9aa4ad, .03, .95); krom(cub([s * (mx - .015), my - .045, mz + .005], [s * (mx - .07), SH(mz) - .002, mz + .03], .03, .014), .14); });
  { const z = -1.62, x = .862, y = F.sideX ? SH(z) + .012 : 0, g = lathe([[0, .024], [.03, .023], [.034, .018], [.05, .016], [.056, .01], [.058, -.012]].reverse(), lod ? 8 : 20); krom(g.rotateZ(-.28).translate(x, y, z), .13); }
  yield; // --- silecek, anten, cam dibi ve bölmeler
  if (!lod) { const cam = (x, u) => { const r = lerp(.76, .28, u); return [x, TOP(r) + .02, on1(r, x) + .012]; }; for (const x of [.42, -.2]) { kara(cub(cam(x + .2, .06), cam(x - .3, .1), .008, .012), .6); krom(cub(cam(x + .12, -.05), cam(x - .05, .09), .011, .007), .25); } add(cub([-.8, .9, 1.35], [-.79, 1.62, 1.1], .0035, .0035), 0x8d9196, .3, .9); krom(cyl(.013, .017, .024, 8, -.8, SH(1.35) + .008, 1.35), .2); }
  add(box(1.5, .66, .012, 0, .58, .94), 0x040405, .95, 0); add(box(1.5, .3, .012, 0, .66, 2.33), 0x040405, .95, 0); add(box(1.5, .4, .012, 0, .72, -2.42), 0x040405, .95, 0);
  add(cyl(.045, .045, 1.4, 10, 0, .345, -1.287, 'x'), 0x0f1011, .75, .2); add(new THREE.SphereGeometry(.14, lod ? 5 : 10, lod ? 4 : 7).translate(0, .345, -1.287), 0x101112, .7, .2); add(cyl(.035, .035, 1.7, 8, 0, .27, -.35, 'z'), 0x0f1011, .7, .3); both(s => add(box(.07, .05, 1.5, s * .52, .245, -1.35), 0x0b0c0d, .8, .1)); add(box(.9, .1, .3, 0, .25, 1.68), 0x0c0d0e, .8, .1);
}
export const kapakAg = F => { const [y, z] = kapakYer(F); return KAP.clone().translate(0, y, z); };
// far kapakları: ışık yanınca yukarı döner
export function ek(view) {
  if (!KAP) return; const F = view.M.F, [y, z] = kapakYer(F), m = new THREE.Mesh(KAP, view.m.trim), U = view.m.lights; m.castShadow = false; m.receiveShadow = true; m.position.set(0, y, z); let k = -1, t0 = 0;
  m.onBeforeRender = () => { const t = performance.now(), h = U.uHd.value > .25 || U.uFl.value > .5 ? 1 : 0; if (k < 0) k = h; else k += max(-1, min(1, (h - k) * 60)) * min(.05, (t - t0) / 1000) * 2.6; k = max(0, min(1, k)); t0 = t; m.rotation.x = -1.62 * (k * k * (3 - 2 * k)); }; view.b.add(m); view.kapak = m;
}
export default {
  id: 'cha', sinif: 'Klasik', tanit: 'Yedi litrelik sekiz silindirli, uzun gövdeli Amerikan klasiği. Düz yolda uçar, virajda sabır ister.',
  renk: '#17181b', renkler: [['Siyah', '#17181b'], ['Kırmızı', '#a01219'], ['Turuncu', '#d9520c'], ['Koyu yeşil', '#1c3a2a'], ['Mavi', '#17489a'], ['Altın', '#8a6f33'], ['Mor', '#4a1c5c'], ['Beyaz', '#ebeae4']],
  rate: [62, 60, 58, 20],
  spec: { name: 'Karaboğa 440', cls: 'A', desc: 'Uzun kaputlu V8 klasik, arkadan itiş, bol tork', m: 1740, L: 5.28, W: 1.95, H: 1.35, zf: 1.685, zr: -1.287, tr: .79, r: .345, rw: .26, clr: .16, tq: 440, eng: { idle: 700, red: 5600 }, gears: [2.45, 1.75, 1.3, 1], finalR: 3.23, split: 0, hz: 1.5, zeta: .38, arb: 4600, road: 1.06, off: .92, esp: .4, comY: .53, cda: .94, df: .3, brake: 5300, rest: .36, tcs: .5, lockR: .5, steer: .64 },
  def: { spec, shape, paintAtlas, parts, ek },
  jant: { ben: 'mus', k: .655, face: [0xb7bbc0, .88, .24], side: [0x1f2123, .5, .5] },
  ic: { tip: 'mus', ben: 'mus', renk: { s: 0x1b1a1a, i: 0x2c2a29, d: 0x181818, k: 0x262423, r: 0x35332f, t: 0x9a9da1, f: 0x121212, j: 0x2b2f38 }, cfg: { d: 0x181818, a: 0x1f1d1c, s: 0x4a2a16, k: 0x3a3836, max: 260, gece: '#c9f0d0', ibre: '#ff6a1c', isik: [.6, 1, .7], j: 0x2b2f38 }, tavan: 0x35332f, dip: .05 },
  kapi: { hat: [[.72, .245], [.782, .36], [.782, null], [.27, 'c'], [-.505, 'c'], [-.505, .3], [-.45, .245]] },
  koltuk: [[-.34, .463, .23], [.28, .443, -.51], [-.28, .443, -.51]], // yolcu yerleri: ön sağ, arka sol, arka sağ
  mod: { tip: 'spor', tarz: { sokak: { ac: 'Hafif basık, derin jant', m: { jt: 1, jr: 0 }, p: { rz: 0, kp: 1, ms: 0 } }, yaris: { ac: 'Kaput kepçesi, şerit, numara', m: { jt: 3, jr: 3 }, p: { rz: 0, no: 71, kp: 3 } }, mahalle: { m: { jt: 3 }, p: { rz: 0, nr: 7 } } } },
  kat: { tip: 'spor', var: { df: null }, kaput: [[.94, .68], [2.4, .67], [2.5, .6], [2.52, .3]], no: [.06, .58, .19] },
  ses: { tur: 'v8k', red: 5600, vol: 1.12, pop: .55 }, egzoz: { uc: [.56, .352, .045], ates: [[.56, .352]], cift: 1 },
};
