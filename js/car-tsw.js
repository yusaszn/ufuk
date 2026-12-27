// Atmaca Vagon: Atmaca'nın (car-tof.js) steyşını. Ön yarı ve alt takım oradan süzülerek alınır; B direğinden arkası, uzun yan cam, bagaj kapağı ve dikey lambalar burada
import * as tof from './car-tof.js';
import { istas } from './car-tor.js';
const E = 2.13, ON = 2.015, AR = -2.1, NR = .02, TR = .02, Z0 = -.36, YAT = [[.2, -.06], [.4, -.02], [.56, 0], [.86, 0], [.93, -.022], [1.33, -.245], [1.385, -.275], [1.42, -.295]]; // Z0: buradan arkası yeni kasa; YAT: arka yüzün yüksekliğe göre öne yatışı
const B0 = tof.spec;
export const spec = { ...B0, zn: 44, top: [[-E, 1.376], [-1.5, 1.394], ...B0.top.slice(3)], belt: [[-E, .868], ...B0.belt.slice(1)], rwz: [-1.8, -1.72], win: [[-.93, .05], [-.87, .93], ...B0.win.slice(2)], pill: [-.13, -1.0], tail: { r: TR, c: .035, blend: .9, prof: YAT.map(([y, d]) => [y, d - (AR + E)]) } };
const lin = T => z => { if (z <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (z <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (z - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; };
const WARP = istas(spec, AR + TR, ON - NR, lin([[-E, AR + TR], [-1.9, -1.86], [1.8, 1.77], [E, ON - NR]]), [AR + TR + .008, -2.03, .305, .42, .84, .885, 1.95, ON - NR - .007]), PL = z => 1 - .042 * ((z + .1) / 2.1) ** 2, DUS = lin([[-2.1, -.026], [-1.5, -.007], [-.7, 0]]);
export function shape(z, t, p, o) {
  const r = WARP(z); if (z > Z0) { tof.shape(r, t, p, o); p[2] += r - z + (ON - E - NR) * (o.smooth(E - .3, E, r) - o.smooth(E - .3, E, z)); return; } tof.shape(t <= 1 ? r : -.35, t, p, o); // kabin kesiti sona kadar sürer, tavan hafif iner
  if (t > 1) { p[0] *= PL(r) / PL(-.35); p[1] += DUS(r) * o.smooth(.95, 1.35, p[1]); } p[2] = r - z - (AR + E + TR) * o.smooth(E - .9, E, -z);
}
const W2 = [[-.178, .894], [-.178, 1.308], [-.852, 1.306], [-.93, .894]], W3 = [[-1.062, .894], [-.985, 1.304], [-1.662, 1.294], [-1.868, .894]];
const KEM = [[-.748, .24], ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 1.3; return [-1.15 + Math.cos(a) * .402, .294 + Math.sin(a) * .402]; })], D2 = [[-.15, 1.326], [-.15, .24], ...KEM, [-1.012, .885], [-.912, 1.322]];
const ARC = [[-.6, .928], [-.527, 1.298], [.527, 1.298], [.6, .928]], TL = [.622, .752, .602, .868]; // arka cam; TL: [iç x, dış x, alt y, üst y]
export function paintAtlas(A) {
  const ark = P => Math.max(...P.map(q => q[0])) < -.1, S = Object.create(A); for (const k of ['fill', 'line', 'seam', 'sink', 'glass', 'hole']) S[k] = (r, P, ...a) => { if (r !== 're' && !(r !== 'fr' && ark(P))) A[k](r, P, ...a); }; S.on = (r, f) => { if (r !== 're' && r !== 'top') A.on(r, f); }; tof.paintAtlas(S); // sedanın arka yarısı süzülür
  A.seam('side', D2, { closed: 1, r: .014, w: .0075 }); A.glass('side', W2, { r: .016, frit: .02, op: .52 }); A.glass('side', W3, { r: .022, frit: .022, op: .56 }); A.sink('side', A.rr(.15, .05, .012, -.9, .757), .5);
  A.fill('side', [[-.95, .885], [-.875, 1.318], [-.965, 1.318], [-1.04, .885]], '#0c0d0e', { rough: .45 }); // siyah orta direk
  { const q = (y, d) => -1.93 - d + (y - .95) * .52, P = [[q(.95, 0), .95], [q(1.1, 0), 1.1], [q(1.1, .04), 1.1], [q(.95, .04), .95]]; A.fill('side', P, '#0b0c0d', { rough: .7, r: .006 }); A.sink('side', P, .3); for (let i = 0; i < 6; i++) { const y = .965 + i * .024; A.line('side', [[q(y, .006), y], [q(y, .034), y]], '#2a2c30', .005, { rough: .6 }); } }
  // arka yüz: bagaj kapağı, cam, plaka yuvası, rezistans, yazı
  A.fill('re', [[-.9, .1], [.9, .1], [.9, .345], [-.9, .345]], '#121315', { rough: .75 }); A.seam('re', [[-.603, .59], [-.606, .9], [-.548, 1.336], [.548, 1.336], [.606, .9], [.603, .59]], { closed: 1, r: .02, w: .0075 });
  A.glass('re', ARC, { r: .035, frit: .024, op: .5 }); for (let i = 0; i < 9; i++) A.on('re', (g, k) => { const y = .985 + i * .032, x = .578 - (y - .928) * .2; A.poly(g, A.Pt('re', [[-x, y], [x, y]]), 0, 1); g.lineWidth = 1.4; g.strokeStyle = k ? 'rgba(0,40,255,.6)' : '#17171b'; g.stroke(); });
  A.sink('re', A.rr(.6, .15, .02, 0, .7), .35);
  A.on('re', (g, i) => { g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = 'italic 700 20px "Arial Narrow",Arial'; for (const [t, x, a] of [['A T M A C A', -.57, 'left'], ['Vagon', .57, 'right']]) { g.textAlign = a; g.lineWidth = 3; g.strokeStyle = i ? 'rgb(0,90,0)' : '#3a3e43'; g.strokeText(t, A.fx(1024, x), A.fy(.848)); g.fillStyle = i ? 'rgb(0,45,0)' : '#d3d7db'; g.fillText(t, A.fx(1024, x), A.fy(.848)); } });
}
export function parts(K) {
  const { F, on, plate, rr, dens, strip, box, bucket, both, lod, add, THREE } = K, BK = [0x141517, .62, .05], CH = [0xb9bec4, .26, .9];
  // Atmaca'nın parçalarından önde ya da altta olanlar kalır (tampon, aks, egzoz, çıta)
  const S = Object.create(K), kal = g => { g.computeBoundingBox(); const b = g.boundingBox; return b.max.z > -.12 || b.max.y < .6; }; for (const k of ['add', 'paint', 'tail', 'rf']) S[k] = (g, ...a) => { if (kal(g)) K[k](g, ...a); return g; }; S.sig = (s, g) => { if (kal(g)) K.sig(s, g); }; S.plateR = () => { }; S.mask = 1; for (const _ of tof.parts(S)); /* parts artık adım adım */
  const bar = (a, b, w, h) => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...b), g = new THREE.BoxGeometry(w, h, A.distanceTo(C)); return g.applyMatrix4(new THREE.Matrix4().lookAt(C, A, new THREE.Vector3(0, 1, 0)).setPosition(A.add(C).multiplyScalar(.5))); };
  both(s => { const w = s > 0 ? 'L' : 'R', z = -.9; add(on(w, bucket(dens(rr(.142, .042, .008, z, .757, 2), .08), .012, .004)), 0x0b0c0d, .7, 0); add(on(w, plate(dens(rr(.112, .03, .006, z + .008, .76, 2), .06), .011, .004)), 0x17181a, .42, .1); add(on(w, plate(rr(.018, .018, .006, z - .055, .757, 2), .006, .002)), ...CH);
    add(strip(w, [[-1.045, .88], [-1.5, .88], [-1.93, .88]], .013, .007), 0x0c0d0e, .6, .1); const X = (z, y) => s * (F.sideX(z, y) + .005), Q = [[-.4, 1.338], [-1, 1.337], [-1.5, 1.334], [-1.78, 1.326], [-2.045, .94]]; for (let i = 1; i < Q.length; i++) { const [a, c] = Q[i - 1], [b, d] = Q[i]; add(bar([X(a, c), c, a], [X(b, d), d, b], .013, i === 4 ? .011 : .016), 0x0e0f10, .55, .1); } // oluk arka direğe iner
    // dikey arka lamba: yukarıdan aşağı sinyal, stop, geri vites, arka sis
    const pl = (y0, y1, o = .013, d = 0) => on('re', plate(dens(rr(TL[1] - TL[0] + d * 2, y1 - y0, .006, s * (TL[0] + TL[1]) / 2, (y0 + y1) / 2, 1), .1), o, .003)); add(pl(TL[2] - .008, TL[3] + .008, .007, .008), 0x0c0d0e, .5, .1); K.sig(s, pl(.788, TL[3])); K.tail(pl(.694, .784)); add(pl(.65, .69), 0xcfd4d6, .16, .3); K.rf(pl(TL[2], .646)); for (let i = 1; i < 4; i++) add(on('re', plate([[s * (TL[0] + i * .0325) - .001, TL[2] + .003], [s * (TL[0] + i * .0325) + .001, TL[2] + .003], [s * (TL[0] + i * .0325) + .001, TL[3] - .003], [s * (TL[0] + i * .0325) - .001, TL[3] - .003]], .0145, .0005)), 0x2a0507, .3, .1); });
  K.paint(on('R', plate(rr(.145, .145, .02, -1.72, .69, 2), .0035, .0015)));
  K.plateR(.7); add(on('re', plate(dens(rr(.5, .024, .006, 0, .787, 2), .12), .016, .004)), ...BK); add(on('re', plate(rr(.055, .03, .008, 0, .848, 2), .008, .003)), 0x17181a, .4, .3); // plaka ışığı, kilit
  add(box(1.36, .014, .36, 0, .858, -1.86), 0x1a1a1b, .95, 0); // bagaj örtüsünün arkası
  if (!lod) { const zc = (x, y) => F.face(-1, x, y) - .012; add(bar([.02, .945, zc(.02, .945)], [-.4, .985, zc(-.4, .985)], .008, .012), 0x0a0a0b, .6, 0); add(bar([.1, .912, zc(.1, .912)], [-.16, .966, zc(-.16, .966) - .006], .012, .008), 0x101112, .5, .2); add(K.cyl(.014, .016, .02, 8, .1, .912, zc(.1, .912) + .004, 'z'), 0x101112, .5, .2); } // arka silecek
}
export default {
  id: 'tsw', sinif: 'Vagon', tanit: 'Atmaca\'nın uzun tavanlısı. Bagajı büyük, arkadan itişli, yükü sever.',
  renk: '#e9e8e1', renkler: [['Beyaz', '#e9e8e1'], ['Bej', '#c8b78f'], ['Bordo', '#6b161c'], ['Koyu yeşil', '#23402f'], ['Gri', '#7f868c'], ['Lacivert', '#1a2c4c'], ['Kırmızı', '#a81a1e'], ['Füme', '#33373b']],
  rate: [37, 27, 50, 41],
  spec: { name: 'Atmaca Vagon', cls: 'D', desc: 'Köşeli steyşın, geniş bagaj, arkadan itiş', m: 1090, L: 4.26, W: 1.65, H: 1.4, zf: 1.34, zr: -1.15, tr: .68, r: .29, rw: .172, clr: .14, tq: 110, eng: { idle: 850, red: 6200 }, gears: [3.67, 2.1, 1.36, 1, .84], finalR: 3.9, split: 0, hz: 1.5, zeta: .38, arb: 3600, road: 1.05, off: .99, esp: .4, comY: .52, cda: .9, df: .2, brake: 3900, rest: .38, tcs: 0, lockR: .45, steer: .66 },
  def: { spec, shape, paintAtlas, parts },
  ic: { tip: 'tof', ben: 'tof', renk: { j: 0x4a5a3c }, cfg: { j: 0x4a5a3c } },
  kapi: { hat: [[.735, .24], [.735, .872], [.7, .882], [.272, 1.325], [-.138, 1.326], [-.138, .24]] },
  mod: { tip: { h: [-7, 8], iz: .025, hz: { b: [-6, -6, 7, 6, 4, 5], y: [-4, -4, 10, 8, 5, 4], a: [7, 7, 3, 6, 0, 0] } }, tarz: { sokak: { ac: 'Basık, geniş çelik jant', m: { jt: 8, jr: 1, iz: 1, ka: 0 }, p: { rz: 0, eg: 1 } }, yaris: { ac: 'Basık, tavan kanadı, numara', m: { jt: 2, jr: 4 }, p: { rz: 5, sr: 1, no: 35, cm: 1, kp: 0 } }, mahalle: { ac: 'Yere yakın, sepetli, yazılı', m: { jt: 4, jr: 1, jb: 2 }, p: { rz: 0, ms: 1, nr: 2, np: 0, pb: 1, yz: 'Nazar değmesin', fs: 0 }, s: { e: 4, m: 1, k: 3 } } } },
  kat: { tip: 'hb', var: { pb: [0, 1] }, krom: 1, kaput: [[.9, .665], [1.955, .665], [1.975, .5]], no: [.33, .715, .142] },
  ses: { tur: 'i4k', vol: .88, lo: .3, lp: 4600 }, egzoz: { uc: [.44, .3, .026], ates: [[.44, .3]] },
};
