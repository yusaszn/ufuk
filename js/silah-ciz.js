// Silah modelleri ve elde tutuş. Ağ ya da oyun bilmez: yalnız geometri ve kemik.
// Silah ekseni: +z namlu yönü, +y yukarı, +x kişinin solu; başlangıç noktası sağ avucun ortası (metre). Adlar ve biçimler uydurmadır.
import * as THREE from '../lib/three.module.min.js';
import { std, rep } from './gfx.js';
const { sin, cos, PI, hypot, abs, min, max, sqrt, acos, atan2 } = Math, kis = (x, a, b) => x < a ? a : x > b ? b : x, kar = (a, b, t) => a + (b - a) * t, yum = (a, b, x) => { x = kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// ---------- malzemeler: [renk (doğrusal), metal, pürüz, desen] desen 1 ahşap, 2 pütürlü tutamak, 3 taşlanmış metal ----------
const M = { celik: [[.052, .055, .062], .82, .36, 3], namlu: [[.04, .042, .048], .85, .3, 3], koyu: [[.016, .017, .019], .5, .45, 0], delik: [[.003, .003, .003], 0, .95, 0], pol: [[.03, .031, .033], 0, .58, 0], tut: [[.022, .023, .025], 0, .78, 2], haki: [[.075, .08, .052], 0, .6, 0], hakiT: [[.066, .07, .046], 0, .8, 2], gri: [[.12, .125, .135], .7, .42, 3], ahsap: [[.26, .108, .04], 0, .4, 1], acik: [[.62, .39, .19], 0, .42, 1], lastik: [[.017, .017, .018], 0, .92, 2], pirinc: [[.72, .46, .15], 1, .28, 0], cam: [[.012, .03, .06], .6, .04, 0], beyaz: [[.8, .8, .76], 0, .5, 0], kizil: [[.62, .05, .02], 0, .45, 0], bant: [[.05, .052, .06], 0, .85, 2] };
let MLZ; export const silahMlz = () => MLZ ||= std({ vertexColors: true, metalness: 1, roughness: 1 }, sh => {
  rep(sh, 'vertexShader', '#include <common>', '#include <common>\nattribute vec3 mr;varying vec3 vMR;varying vec3 vOP;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;vOP=position;');
  rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vMR;varying vec3 vOP;float sN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=fract(sin(vec4(dot(i,vec3(127.1,311.7,74.7)))+vec4(0.,127.1,311.7,438.8))*43758.5453),b=fract(sin(vec4(dot(i,vec3(127.1,311.7,74.7)))+vec4(74.7,201.8,386.4,513.5))*43758.5453);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}');
  rep(sh, 'fragmentShader', '#include <map_fragment>', '#include <map_fragment>\nfloat sR=0.;if(vMR.z>.5&&vMR.z<1.5){vec3 q=vOP*vec3(1.,1.,1.);float n=sN(q*vec3(46.,60.,9.)+3.),g=sin((q.y*150.+q.x*90.+n*7.)*(1.+.2*n));float t=sN(q*vec3(700.,700.,46.));diffuseColor.rgb*=.78+.3*n+.12*g-.2*t*t;sR=.12*t;}else if(vMR.z>1.5&&vMR.z<2.5){vec3 q=vOP*620.;float t=sN(q);float s=clamp(1.-fwidth(q.y)*.5,0.,1.);diffuseColor.rgb*=1.+(t-.5)*.9*s;sR=(t-.5)*.2*s;}else if(vMR.z>2.5){float t=sN(vOP*vec3(260.,260.,30.)),w=sN(vOP*34.);diffuseColor.rgb*=.9+.2*t+.12*w;sR=(t-.5)*.1+(w-.5)*.12;}');
  rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMR.y+sR,.03,1.);'); rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;');
}, 'silah1');
// ---------- küçük modelci ----------
class Yap {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; }
  v(x, y, z, a, b, c, m) { this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(...m[0]); this.m.push(m[1], m[2], m[3]); return this.p.length / 3 - 1; }
  u(a, b, c) { this.i.push(a, b, c); } d(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // pahlı kutu: merkez, yarı ölçüler, pah
  kutu(x, y, z, hx, hy, hz, b, m, q) { // q: merkez çevresinde döndürme
    b = min(b, hx * .98, hy * .98, hz * .98); const K = {}, Y = q ? (a => a.applyQuaternion(q)) : a => a, k = (i, j, l, e) => { const s = i + ',' + j + ',' + l + e; if (s in K) return K[s]; const P = Y(new THREE.Vector3(i * (hx - (e === 0 ? 0 : b)), j * (hy - (e === 1 ? 0 : b)), l * (hz - (e === 2 ? 0 : b)))), N = Y(new THREE.Vector3(e === 0 ? i : 0, e === 1 ? j : 0, e === 2 ? l : 0)); return K[s] = this.v(x + P.x, y + P.y, z + P.z, N.x, N.y, N.z, m); };
    const f = (a, b2, c, d, t) => t > 0 ? this.d(a, b2, c, d) : this.d(d, c, b2, a);
    for (const s of [-1, 1]) { f(k(s, -1, -1, 0), k(s, 1, -1, 0), k(s, 1, 1, 0), k(s, -1, 1, 0), s); f(k(-1, s, -1, 1), k(-1, s, 1, 1), k(1, s, 1, 1), k(1, s, -1, 1), s); f(k(-1, -1, s, 2), k(1, -1, s, 2), k(1, 1, s, 2), k(-1, 1, s, 2), s); }
    for (const a of [-1, 1]) for (const c of [-1, 1]) { f(k(a, c, -1, 0), k(a, c, -1, 1), k(a, c, 1, 1), k(a, c, 1, 0), a * c); f(k(-1, a, c, 1), k(-1, a, c, 2), k(1, a, c, 2), k(1, a, c, 1), a * c); f(k(a, -1, c, 2), k(a, -1, c, 0), k(a, 1, c, 0), k(a, 1, c, 2), a * c); for (const e of [-1, 1]) { const A = k(a, c, e, 0), B = k(a, c, e, 1), C = k(a, c, e, 2); a * c * e > 0 ? this.u(A, B, C) : this.u(C, B, A); } }
  }
  // yandan görünüş çokgeni [z, y] (saat yönünün tersi, z sağa y yukarı), x boyunca kalınlık hx, yuvarlak kenar b (r dilim)
  yan(L, hx, b, m, r = 1, x0 = 0) {
    const n = L.length; let al = 0; for (let i = 0; i < n; i++) { const a = L[i], c = L[(i + 1) % n]; al += a[0] * c[1] - c[0] * a[1]; } if (al < 0) L = [...L].reverse();
    const E = L.map((a, i) => { const c = L[(i + 1) % n], x = c[0] - a[0], y = c[1] - a[1], l = hypot(x, y) || 1; return [y / l, -x / l]; }), O = []; // kenar normali dışa
    for (let i = 0; i < n; i++) { const a = E[(i + n - 1) % n], c = E[i], d = a[0] * c[0] + a[1] * c[1], s = [a[0] + c[0], a[1] + c[1]], l = hypot(...s) || 1, u = [s[0] / l, s[1] / l], k = 1 / max(.5, u[0] * c[0] + u[1] * c[1]); O.push(d > .8 ? [[u, u, k]] : [[a, u, k], [c, u, k]]); }
    const halka = (t, sx) => { const st = sin(t), ct = cos(t), X = sx * (hx - b + b * st), g = b * (1 - ct); return O.map((o, i) => o.map(([N, u, k]) => this.v(x0 + X, L[i][1] - u[1] * g * k, L[i][0] - u[0] * g * k, sx * st, N[1] * ct, N[0] * ct, m))); };
    const R = []; for (let j = r; j >= 0; j--) R.push(halka(j / r * PI / 2, 1)); for (let j = 0; j <= r; j++) R.push(halka(j / r * PI / 2, -1));
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = R[j][i].at(-1), c = R[j][(i + 1) % n][0], d = R[j + 1][(i + 1) % n][0], e = R[j + 1][i].at(-1); this.d(a, c, d, e); }
    for (const [H, s] of [[R[0], 1], [R.at(-1), -1]]) { const V = H.map(h => h[0]), T = THREE.ShapeUtils.triangulateShape(V.map(q => new THREE.Vector2(this.p[q * 3 + 2], this.p[q * 3 + 1])), []); for (const [a, c, d] of T) s < 0 ? this.u(V[a], V[c], V[d]) : this.u(V[d], V[c], V[a]); }
  }
  // dönel cisim: L = [[uzunluk boyunca, yarıçap], ...]; eks 'z' ya da 'y'; x, y (ya da z) merkez
  tor(L, x, y, m, s = 14, eks = 'z') {
    const n = L.length, N = []; for (let i = 0; i < n - 1; i++) { const a = L[i], b = L[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
    const H = (i, nn) => { const o = []; for (let k = 0; k <= s; k++) { const t = k / s * PI * 2, c = cos(t), q = sin(t), [u, r] = L[i]; o.push(eks === 'z' ? this.v(x + c * r, y + q * r, u, c * nn[1], q * nn[1], nn[0], m) : eks === 'x' ? this.v(u, x + c * r, y + q * r, nn[0], c * nn[1], q * nn[1], m) : this.v(x + q * r, u, y + c * r, q * nn[1], nn[0], c * nn[1], m)); } return o; };
    const or = (a, b) => { const c = [a[0] + b[0], a[1] + b[1]], l = hypot(...c) || 1; return [c[0] / l, c[1] / l]; }; for (let i = 0; i < n - 1; i++) { const y0 = i > 0 && N[i - 1][0] * N[i][0] + N[i - 1][1] * N[i][1] > .7 ? or(N[i - 1], N[i]) : N[i], y1 = i < n - 2 && N[i + 1][0] * N[i][0] + N[i + 1][1] * N[i][1] > .7 ? or(N[i + 1], N[i]) : N[i], a = H(i, y0), b = H(i + 1, y1); for (let k = 0; k < s; k++) this.d(a[k], a[k + 1], b[k + 1], b[k]); }
  }
  geo() { const g = new THREE.BufferGeometry(), f = (a, d, k) => g.setAttribute(a, new THREE.Float32BufferAttribute(d, k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('mr', this.m, 3); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const boru = (Y, z0, z1, R, r, y, m, s = 16, p = .001, x = 0) => { Y.tor([[z0, r], [z0, R - p], [z0 + p, R], [z1 - p, R], [z1, R - p], [z1, r]], x, y, m, s); Y.tor([[z1, r], [z1 - .02, r * .94], [z1 - .02, 0]], x, y, M.delik, 10); }; // ucu delik namlu
const kavis = (cz, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cz + cos(a) * r, cy + sin(a) * r]; });
const korkuluk = (Y, z0, z1, y0, y1, k, hx, m) => { // tetik korkuluğu: ince şerit, köşeleri yuvarlak
  const r = min((y0 - y1) * .55, (z1 - z0) * .3), D = [[z0, y0], ...kavis(z0 + r, y1 + r, r, PI, PI * 1.5, 4), ...kavis(z1 - r, y1 + r, r, PI * 1.5, PI * 2, 4), [z1, y0]], I = [...D].reverse().map(([z, y]) => [z + (z < (z0 + z1) / 2 ? k : -k), y > y1 + k * 1.5 ? y : y + k]); Y.yan([...D, ...I], hx, .0012, m); };
// ---------- silahlar ----------
const KUR = {
  sopa(Y) {
    Y.tor([[-.074, 0], [-.073, .017], [-.069, .0225], [-.063, .0235], [-.057, .021], [-.05, .015], [-.043, .0132]], 0, 0, M.acik, 18, 'y'); const T = [[-.043, .0142]]; for (let i = 0; i < 17; i++) { const y = -.04 + i * .0165; T.push([y, .0151], [y + .0135, .0149], [y + .015, .0141]); } T.push([.243, .0142], [.245, .013]); Y.tor(T, 0, 0, M.bant, 16, 'y');
    Y.tor([[.243, .0136], [.3, .0145], [.36, .0168], [.42, .0205], [.48, .0252], [.54, .0292], [.6, .0318], [.66, .033], [.72, .0332], [.76, .0322], [.782, .0296], [.794, .0245], [.799, .016], [.8, 0]], 0, 0, M.acik, 22, 'y'); Y.tor([[.40, .0194], [.402, .0199], [.412, .0207], [.414, .0202]], 0, 0, M.kizil, 22, 'y'); Y.tor([[.424, .021], [.426, .0214], [.43, .0217], [.432, .0214]], 0, 0, M.kizil, 22, 'y');
  },
  tabanca(Y, H) {
    // gövde: tutamak ve kızak yatağı
    Y.yan([[-.046, .046], [-.05, .038], [-.041, .03], [-.036, .018], [-.041, -.03], [-.051, -.066], [-.049, -.072], [.004, -.072], [.008, -.066], [.017, -.02], [.02, .008], [.027, .02], [.066, .023], [.118, .026], [.122, .03], [.122, .046]], .0135, .0045, M.pol, 3);
    Y.yan([[-.034, .012], [-.039, -.03], [-.047, -.06], [-.001, -.06], [.01, -.018], [.0125, .004], [-.004, .012]], .0156, .0035, M.tut, 2); // pütürlü yanaklar
    korkuluk(Y, .018, .071, .026, -.003, .0036, .0048, M.pol); Y.yan([[.036, .026], [.0385, .013], [.0445, .004], [.047, .0055], [.0435, .015], [.045, .026]], .0032, .001, M.koyu);
    Y.kutu(0, -.0755, -.0215, .0145, .0045, .031, .002, M.pol); Y.kutu(0, .034, .098, .0145, .0022, .018, .0008, M.pol); Y.kutu(0, .0287, .098, .0145, .0016, .018, .0006, M.pol); // şarjör tabanı, alt ray
    Y.kutu(.0142, .038, .004, .0014, .0035, .014, .0009, M.koyu); Y.kutu(.0142, .0345, -.036, .0016, .004, .006, .0009, M.koyu); Y.tor([[-.0149, 0], [-.0149, .0022], [-.0135, .0024]], .028, .028, M.gri, 10, 'x'); Y.tor([[.0135, .0024], [.0149, .0022], [.0149, 0]], .028, .028, M.gri, 10, 'x');
    // kızak (geri tepen parça)
    H.yan([[-.054, .0415], [-.054, .072], [-.05, .079], [.128, .079], [.134, .074], [.134, .0415]], .0132, .0032, M.celik, 2); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) H.kutu(s * .0133, .063, -.046 + i * .0056, .0007, .0125, .0013, .0004, M.koyu); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) H.kutu(s * .0133, .063, .102 + i * .0056, .0007, .0115, .0013, .0004, M.koyu);
    H.kutu(-.0098, .0725, .033, .0042, .0072, .021, .0012, M.gri); H.kutu(-.0134, .071, .033, .0004, .0052, .019, .0002, M.koyu); boru(H, .124, .1368, .0074, .005, .063, M.namlu, 16); H.tor([[.1345, 0], [.1345, .0038], [.12, .004]], 0, .0505, M.gri, 10);
    H.kutu(0, .0815, .121, .0018, .0032, .0045, .0007, M.koyu); H.kutu(0, .0822, .1162, .001, .001, .0004, .0002, M.beyaz); for (const s of [-1, 1]) { H.kutu(s * .0062, .0815, -.043, .0034, .0034, .005, .0008, M.koyu); H.kutu(s * .006, .0822, -.0483, .001, .001, .0004, .0002, M.beyaz); } H.kutu(0, .0793, -.043, .0098, .0014, .0055, .0005, M.koyu);
  },
  pompali(Y, H) {
    Y.yan([[-.07, .02], [-.075, .066], [-.055, .078], [.125, .078], [.135, .072], [.135, .02], [.12, .014], [-.04, .014]], .0185, .006, M.celik, 3); Y.kutu(-.0186, .058, .05, .0007, .0105, .037, .0005, M.koyu); Y.kutu(-.0178, .058, .05, .0012, .0085, .034, .0008, M.gri); Y.kutu(0, .0138, .045, .0105, .0009, .04, .0004, M.delik); // atma ağzı, doldurma ağzı
    // dipçik: bilek kısmı avuçta
    Y.yan([[-.06, .066], [-.03, .058], [-.004, .034], [.006, .02], [.002, .004], [-.02, -.012], [-.05, -.026], [-.09, -.03], [-.16, -.036], [-.25, -.05], [-.338, -.066], [-.345, .0], [-.348, .052], [-.3, .054], [-.2, .056], [-.13, .05], [-.095, .046], [-.075, .054]], .0195, .0165, M.ahsap, 4);
    Y.yan([[-.345, -.067], [-.349, 0], [-.352, .0525], [-.369, .052], [-.374, 0], [-.369, -.068]], .0198, .008, M.lastik, 3); for (let i = 0; i < 5; i++) Y.kutu(0, -.045 + i * .02, -.358, .0204, .0018, .0055, .001, M.koyu);
    korkuluk(Y, .016, .086, .018, -.016, .0042, .006, M.celik); Y.yan([[.036, .016], [.039, .002], [.046, -.008], [.0495, -.006], [.046, .005], [.048, .016]], .0034, .001, M.gri); Y.tor([[-.021, .0024], [-.0212, .0036], [-.0186, .0036]], .011, .083, M.gri, 10, 'x');
    boru(Y, .13, .63, .0113, .0092, .062, M.namlu, 18); Y.tor([[.12, .0128], [.52, .0128], [.524, .0145], [.545, .0145], [.55, .011], [.553, 0]], 0, .0345, M.namlu, 16); Y.kutu(0, .0485, .533, .0075, .017, .0075, .003, M.namlu); Y.kutu(0, .0742, .618, .0016, .0012, .007, .0006, M.gri); Y.tor([[.6215, 0], [.6195, .002], [.6155, .002], [.6145, 0]], 0, .0765, M.pirinc, 8); Y.kutu(0, .0778, .05, .004, .0009, .062, .0004, M.koyu);
    for (let i = 0; i < 4; i++) { const z = -.04 + i * .024; Y.tor([[z - .019, 0], [z - .019, .0098], [z - .0165, .0098]].map(q => q), .029, .046, M.pirinc, 10); Y.tor([[z - .0165, .0092], [z + .019, .0092], [z + .021, .0075], [z + .021, 0]], .029, .046, M.kizil, 10); if (!i) Y.kutu(.0245, .046, -.004, .0035, .008, .05, .0015, M.lastik); } // yan fişeklik
    // el kundağı (ileri geri)
    const L = [[.2, .013], [.202, .0205], [.21, .0232]]; for (let i = 0; i < 9; i++) { const z = .218 + i * .0165; L.push([z, .0236], [z + .009, .0238], [z + .0115, .0218], [z + .014, .0218]); } L.push([.372, .0232], [.381, .0205], [.384, .013]); H.tor(L, 0, .036, M.ahsap, 20); for (const s of [-1, 1]) H.kutu(s * .0148, .044, .165, .0012, .0032, .045, .0008, M.koyu);
  },
  otomatik(Y, H, S) {
    // alt gövde, tutamak
    Y.yan([[-.066, .034], [-.066, .06], [.168, .06], [.168, .03], [.145, .026], [.142, .006], [.076, .004], [.072, .022], [.02, .024], [-.03, .026], [-.05, .03]], .0165, .004, M.pol, 2); Y.yan([[-.03, .03], [-.036, .014], [-.045, -.03], [-.056, -.072], [-.05, -.078], [-.008, -.078], [-.003, -.07], [.011, -.022], [.0145, .004], [.022, .026]], .0148, .008, M.tut, 3);
    // üst gövde ve ray
    Y.yan([[-.07, .058], [-.07, .086], [-.062, .093], [.16, .093], [.17, .088], [.17, .058]], .0182, .0055, M.haki, 3); Y.kutu(-.0183, .073, .062, .0008, .0095, .032, .0006, M.koyu); Y.kutu(-.0185, .0745, .062, .0012, .0075, .029, .001, M.gri); Y.kutu(-.0215, .0855, .02, .0035, .0035, .0075, .0015, M.koyu); Y.kutu(.019, .047, -.005, .0022, .0045, .012, .0012, M.koyu); Y.kutu(-.0178, .036, .062, .0016, .004, .006, .0012, M.koyu);
    Y.kutu(0, .0955, .155, .0068, .0025, .215, .001, M.koyu); for (let i = 0; i < 30; i++) Y.kutu(0, .0995, -.05 + i * .0142, .0098, .0026, .0034, .0008, M.koyu);
    // ön kundak
    Y.yan([[.168, .034], [.168, .086], [.175, .092], [.362, .092], [.372, .086], [.372, .042], [.362, .034]], .0205, .0075, M.haki, 3); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { Y.kutu(s * .0203, .076, .197 + i * .036, .0008, .0052, .0125, .0007, M.delik); Y.kutu(s * .0203, .049, .197 + i * .036, .0008, .0045, .0125, .0007, M.delik); }
    boru(Y, .37, .515, .0088, .005, .066, M.namlu, 16); Y.tor([[.372, .0135], [.386, .0135], [.39, .0092]], 0, .066, M.celik, 16); Y.kutu(0, .083, .43, .0035, .014, .009, .002, M.koyu); Y.tor([[.418, .0125], [.442, .0125]], 0, .066, M.koyu, 14); boru(Y, .478, .548, .0118, .0062, .066, M.celik, 16, .002); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) Y.kutu(s * .0112, .066, .496 + i * .0165, .0016, .0042, .0042, .0008, M.delik);
    korkuluk(Y, .018, .076, .024, -.006, .004, .0056, M.pol); Y.yan([[.034, .026], [.037, .012], [.0445, .002], [.0475, .004], [.0445, .014], [.046, .026]], .0033, .001, M.koyu);
    // dipçik
    Y.tor([[-.27, 0], [-.268, .0135], [-.07, .0135]], 0, .064, M.koyu, 14); Y.yan([[-.17, .044], [-.165, .076], [-.18, .084], [-.312, .084], [-.318, .078], [-.318, -.028], [-.31, -.032], [-.292, -.026], [-.262, .018], [-.2, .036]], .0165, .007, M.haki, 3); Y.yan([[-.316, .084], [-.316, -.033], [-.329, -.031], [-.334, .02], [-.33, .083]], .0172, .006, M.lastik, 2); Y.kutu(0, .034, -.25, .0168, .004, .03, .003, M.koyu);
    // nokta nişangâh
    Y.kutu(0, .1065, .052, .0125, .0045, .026, .002, M.koyu); Y.yan([[.03, .11], [.03, .142], [.036, .148], [.066, .148], [.074, .14], [.074, .11]], .0172, .005, M.koyu, 2); Y.kutu(0, .1295, .0742, .0132, .0125, .0008, .0004, M.cam); Y.kutu(0, .1295, .0296, .0132, .0125, .0008, .0004, M.cam); Y.kutu(-.0185, .124, .05, .0022, .005, .006, .0016, M.koyu);
    // kurma kolu (geri tepen parça) ve şarjör
    H.kutu(0, .0885, -.072, .0125, .0032, .006, .002, M.koyu); H.kutu(-.0195, .0745, .07, .0008, .006, .012, .0005, M.celik);
    const O = [[.136, .02], [.136, -.03], [.142, -.075], [.153, -.118], [.166, -.153]], A = [[.112, -.17], [.097, -.128], [.086, -.082], [.081, -.034], [.081, .02]]; S.yan([...O, ...A], .0118, .0035, M.koyu, 2); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) S.yan([[.094 + i * .0135, .004], [.0985 + i * .0135, .004], [.1 + i * .0135, -.05], [.108 + i * .0135, -.1], [.1185 + i * .0135, -.142], [.1145 + i * .0135, -.143], [.1035 + i * .0135, -.1], [.0955 + i * .0135, -.05]], .0007, .0004, M.celik, 1, s * .0121);
    const c = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.3); S.kutu(0, -.166, .14, .0135, .0048, .031, .002, M.koyu, c);
  },
  durbunlu(Y, H, S) {
    // tek parça kundak
    Y.yan([[-.045, .044], [-.03, .044], [.2, .046], [.36, .042], [.37, .03], [.365, .018], [.3, .01], [.17, .004], [.02, .006], [.012, -.004], [.004, -.04], [-.004, -.075], [-.012, -.08], [-.044, -.076], [-.05, -.068], [-.043, -.04], [-.04, -.018], [-.055, -.004], [-.09, -.004], [-.12, -.02], [-.18, -.045], [-.3, -.062], [-.345, -.064], [-.352, .0], [-.355, .05], [-.33, .056], [-.27, .058], [-.18, .056], [-.12, .05], [-.09, .036], [-.06, .034]], .0192, .0105, M.ahsap, 4);
    Y.yan([[-.03, .006], [-.037, -.036], [-.044, -.068], [-.014, -.07], [-.004, -.036], [.001, .002]], .0204, .005, M.tut, 2); Y.yan([[-.352, -.065], [-.357, 0], [-.359, .052], [-.374, .051], [-.379, 0], [-.374, -.066]], .0196, .008, M.lastik, 3); Y.yan([[-.145, .052], [-.15, .068], [-.165, .074], [-.29, .076], [-.3, .068], [-.3, .055]], .0165, .0085, M.lastik, 3); // yanak yastığı
    // gövde, namlu
    Y.tor([[-.062, 0], [-.062, .0135], [-.058, .0158], [.155, .0158], [.16, .0135]], 0, .062, M.celik, 20); Y.kutu(-.0128, .066, .062, .0042, .0085, .038, .002, M.koyu); Y.kutu(0, .049, .05, .0135, .006, .1, .003, M.celik); boru(Y, .158, .72, .0098, .0046, .062, M.namlu, 18); Y.tor([[.158, .0145], [.2, .0135], [.27, .0112], [.32, .0099]], 0, .062, M.namlu, 18); boru(Y, .7, .77, .0128, .0055, .062, M.celik, 16, .002); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) Y.kutu(s * .0122, .062, .715 + i * .0155, .0016, .0058, .0038, .0008, M.delik);
    korkuluk(Y, .02, .082, .008, -.022, .004, .0056, M.celik); Y.yan([[.038, .006], [.0405, -.006], [.047, -.015], [.05, -.013], [.0475, -.004], [.049, .006]], .0033, .001, M.gri);
    // dürbün
    const y = .117; Y.tor([[-.084, .0168], [-.0855, .019], [-.081, .0208], [-.05, .0208], [-.044, .0195], [-.034, .0156], [-.022, .0148], [.128, .0148], [.142, .017], [.17, .0246], [.18, .0262], [.236, .0262], [.24, .0248], [.2395, .023], [.234, .0225]], 0, y, M.koyu, 26); Y.tor([[-.083, 0], [-.083, .0172]].reverse(), 0, y, M.cam, 20); Y.tor([[.234, .0228], [.2365, .012], [.2372, 0]], 0, y, M.cam, 22); Y.tor([[-.07, .0214], [-.056, .0214]], 0, y, M.lastik, 26);
    Y.tor([[y + .0135, .0112], [y + .0225, .0112], [y + .0245, .0122], [y + .033, .0122], [y + .0345, .011], [y + .0345, 0]], 0, .052, M.koyu, 18, 'y'); Y.tor([[-.0345, 0], [-.0345, .011], [-.033, .0122], [-.0245, .0122], [-.0135, .0112]], y, .052, M.koyu, 18, 'x'); Y.tor([[.0135, .0128], [.026, .0128], [.028, .0115], [.028, 0]], y, .052, M.koyu, 18, 'x');
    for (const z of [-.002, .104]) { Y.tor([[z - .0085, .0152], [z - .0085, .0182], [z + .0085, .0182], [z + .0085, .0152]], 0, y, M.celik, 20); Y.kutu(0, .09, z, .0092, .013, .0085, .002, M.celik); Y.kutu(0, .0795, z, .0125, .0032, .0095, .0012, M.celik); for (const s of [-1, 1]) Y.tor([[y + .0008, .0026], [y + .0075, .0026], [y + .0075, 0]], s * .0196, z, M.gri, 8, 'y'); }
    // mekanizma kolu ve şarjör
    H.tor([[-.095, 0], [-.095, .0085], [-.091, .0105], [-.062, .0105]], 0, .062, M.gri, 16); H.tor([[-.0135, .0046], [-.04, .0042], [-.044, .0058], [-.051, .0082], [-.058, .0072], [-.0612, 0]].reverse(), .056, -.032, M.gri, 14, 'x');
    S.kutu(0, -.006, .112, .0105, .02, .026, .003, M.koyu); S.kutu(0, -.0275, .112, .0118, .0032, .0275, .0015, M.pol);
  }
};
// ---------- tutuş bilgisi: sol: destek elinin avuç ortası, fx: elin parmak ve avuç yönü, namlu ucu, kovan ağzı, omuz: dipçik ucu (z), nis: göz çizgisi (y) ----------
export const TUT = {
  sopa: { tip: 'sopa', sag: [0, .0, 0], sol: [0, -.0, 0], namlu: [0, .8, 0], hy: 0 },
  tabanca: { tip: 'tabanca', sag: [0, -.018, -.014], egim: .3, sol: [.022, -.03, .002], solE: 'sar', namlu: [0, .063, .137], kovan: [-.015, .072, .03], nis: .084, kr: 1.28, kl: 1.12, hy: -.034, hr: .024 },
  pompali: { tip: 'uzun', sag: [0, .018, -.028], egim: .62, sol: [0, .036, .285], solE: 'alt', solR: .024, namlu: [0, .062, .63], kovan: [-.02, .058, .05], omuz: -.372, nis: .078, kr: 1.12, kl: .95, hy: -.095, hr: .03 },
  otomatik: { tip: 'uzun', sag: [0, -.02, -.018], egim: .3, sol: [0, .062, .27], solE: 'alt', solR: .03, namlu: [0, .066, .548], kovan: [-.02, .073, .062], omuz: -.333, nis: .13, kr: 1.2, kl: .85, hy: -.03, hr: .028 },
  durbunlu: { tip: 'uzun', sag: [0, -.022, -.018], egim: .3, sol: [0, .026, .27], solE: 'alt', solR: .021, namlu: [0, .062, .77], kovan: [-.017, .066, .062], omuz: -.377, nis: .117, kr: 1.2, kl: .95, hy: -.055, hr: .031 },
};
// yandan siluet (HUD ve dükkân simgesi): aynı ölçülerden, ayrı çizim yok
export function simge(id) {
  const P = [], nok = L => P.push(L), T = { kutu: (x, y, z, hx, hy, hz) => { if (hy * hz > 9e-6) nok([[z - hz, y - hy], [z + hz, y - hy], [z + hz, y + hy], [z - hz, y + hy]]); }, yan: L => nok(L.map(q => [q[0], q[1]])), tor: (L, x, y, m, s, e = 'z') => { if (e === 'z') nok([...L.map(([u, r]) => [u, y + r]), ...[...L].reverse().map(([u, r]) => [u, y - r])]); else if (e === 'y' && (id === 'sopa' || L[0][0] > .1)) nok([...L.map(([u, r]) => [y + r, u]), ...[...L].reverse().map(([u, r]) => [y - r, u])]); } }; KUR[id](T, T, T);
  const D = id === 'sopa' ? ([z, y]) => [y * .92 + z * .39, y * .39 - z * .92] : q => q; let a = 1e9, b = -1e9, c = 1e9, e = -1e9; const Q = P.map(L => L.map(D)); for (const L of Q) for (const [x, y] of L) { a = min(a, x); b = max(b, x); c = min(c, y); e = max(e, y); } const k = 100 / (b - a), f = v => +v.toFixed(1); let h = (e - c) * k;
  return `<svg viewBox="0 0 100 ${f(h)}" fill="currentColor" aria-hidden="true"><path d="${Q.map(L => { let s = 0; for (let i = 0; i < L.length; i++) { const u = L[i], v = L[(i + 1) % L.length]; s += u[0] * v[1] - v[0] * u[1]; } return 'M' + (s < 0 ? [...L].reverse() : L).map(([x, y]) => f((x - a) * k) + ' ' + f((e - y) * k)).join('L') + 'z'; }).join('')}"/></svg>`;
}
const GEO = {};
export const silahGeo = id => GEO[id] ||= (() => { const Y = new Yap(), H = new Yap(), S = new Yap(); KUR[id](Y, H, S); return { g: Y.geo(), h: H.i.length ? H.geo() : null, s: S.i.length ? S.geo() : null }; })();
export class SilahModel { // sahnedeki tek silah: ana gövde, h hareketli parça, s şarjör
  constructor(id, golge = true) { const G = silahGeo(id), m = silahMlz(), k = g => { const q = new THREE.Mesh(g, m); q.castShadow = golge; q.receiveShadow = true; this.g.add(q); return q; }; this.id = id; this.T = TUT[id]; this.g = new THREE.Group(); this.a = k(G.g); this.h = G.h && k(G.h); this.s = G.s && k(G.s); }
  get ucgen() { const G = silahGeo(this.id), n = g => g ? g.index.count / 3 : 0; return n(G.g) + n(G.h) + n(G.s); }
  sil() { this.g.removeFromParent(); }
}
// ---------- iskelet üstünde tutuş ----------
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), YY = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const P1 = V(), P3 = V(), P4 = V(), PR = V(), PL = V(), Q0 = Q(), Q1 = Q(), Q2 = Q(), Q3 = Q(), Q4 = Q(), QR = Q(), QL = Q(), qa = Q(), qb = Q(), qc = Q(), qd = Q(), va = V(), vb = V(), vc = V(), vd = V(), ve = V(), vf = V(), m4 = new THREE.Matrix4();
const pw = V(), qw = Q(), ph = V(), qh = Q(), dir = V(), pv = V();
const baz = (q, x, u, z) => { m4.makeBasis(x, u, z); return q.setFromRotationMatrix(m4); }; // sütunlar
const ek = (b, x, y, z) => { if (y) b.quaternion.premultiply(qa.setFromAxisAngle(YY, y)); if (x) b.quaternion.premultiply(qa.setFromAxisAngle(X, x)); if (z) b.quaternion.premultiply(qa.setFromAxisAngle(Z, z)); };
// iki kemikli kol: S omuz yeri, Qp üst kolun atası, hedef bilek + el yönü, dirsek yönü
function kol(b, i, S, Qp, T, qe, dirsek, w) {
  const L1 = abs(b[i + 1].position.y), L2 = abs(b[i + 2].position.y), d = va.subVectors(T, S); let l = d.length(); d.multiplyScalar(1 / (l || 1)); l = kis(l, abs(L1 - L2) + .02, (L1 + L2) * .997); const a = acos(kis((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1)), p = vb.copy(dirsek).addScaledVector(d, -dirsek.dot(d)).normalize(), u = vc.copy(d).multiplyScalar(cos(a)).addScaledVector(p, sin(a)), E = vd.copy(S).addScaledVector(u, L1), f = ve.copy(S).addScaledVector(d, l).sub(E).normalize(), h = vf.crossVectors(f, u); if (h.lengthSq() < 1e-8) h.set(1, 0, 0); h.normalize();
  const qu = baz(qa, h, va.copy(u).negate(), vb.crossVectors(h, va)), qf = baz(qb, h, va.copy(f).negate(), vb.crossVectors(h, va)); qc.copy(qf).invert().multiply(qe); let tw = 2 * atan2(qc.y, qc.w); if (tw > PI) tw -= 2 * PI; if (tw < -PI) tw += 2 * PI; qf.multiply(qc.setFromAxisAngle(YY, tw * .62)); // bilekteki burulmanın çoğunu ön kol alır
  const l1 = qc.copy(Qp).invert().multiply(qu), k = w >= .999; k ? b[i].quaternion.copy(l1) : b[i].quaternion.slerp(l1, w); const l2 = qu.invert().multiply(qf); k ? b[i + 1].quaternion.copy(l2) : b[i + 1].quaternion.slerp(l2, w); const l3 = qf.invert().multiply(qe); k ? b[i + 2].quaternion.copy(l3) : b[i + 2].quaternion.slerp(l3, w);
}
const parmak = (b, i, y, a, w, bas = 1) => { const z = y * a * .75, u = y * a * 1.1; b[i].quaternion.slerp(qa.set(0, 0, sin(z / 2), cos(z / 2)), w); b[i + 1].quaternion.slerp(qa.set(0, 0, sin(u / 2), cos(u / 2)), w); qa.setFromAxisAngle(YY, y * a * .5 * bas); qb.setFromAxisAngle(Z, y * a * .42 * bas); b[i + 2].quaternion.slerp(qa.multiply(qb), w); };
const yon = (q, fx, fy, fz, roll = 0) => { // +z'yi (fx,fy,fz) yönüne çevir, yukarıyı koru, sonra namlu çevresinde yatır
  const l = hypot(fx, fy, fz); vc.set(fx / l, fy / l, fz / l); va.crossVectors(abs(vc.y) > .97 ? Z : YY, vc).normalize(); vb.crossVectors(vc, va); baz(q, va, vb, vc); if (roll) q.multiply(qa.setFromAxisAngle(Z, roll)); return q; };
const izle = (L, t) => { let i = 0; const n = L[0].length; if (t <= L[0][0]) return L[0]; while (i < L.length - 1 && t > L[i + 1][0]) i++; if (i >= L.length - 1) return L.at(-1); const a = L[i], c = L[i + 1], k = yum(a[0], c[0], t), o = IZ; for (let j = 0; j < n; j++) o[j] = kar(a[j], c[j], k); return o; }, IZ = new Float64Array(12);
// şarjör değiştirme: sol elin yeri. [t, ağırlık (1: silahtan ayrı), x, y, z kişi ekseninde (bel), şarjör elde mi]
const DOLDUR = [[0, 0, 0, 0, 0], [.12, 1, 0, 0, 0], [.2, 1, 0, 0, 0], [.4, 1, 1, 0, 0], [.52, 1, 1, 0, 0], [.7, 1, 0, 0, 0], [.78, 1, 0, 0, 0], [.92, 0, 0, 0, 0]];
// sopa savurma: [t, el x, y, z, sopa yönü x, y, z, gövde burulması]
const SOPA = [[0, -.2, -.13, .2, -.22, .62, -.75, 0], [.16, -.26, -.02, .06, -.45, .75, -.5, -.55], [.3, -.12, -.12, .36, -.92, .1, .38, -.1], [.42, .08, -.2, .4, .15, -.12, .98, .35], [.55, .2, -.16, .28, .97, -.1, .2, .6], [.7, .2, -.12, .22, .85, .1, -.5, .45], [1, -.2, -.13, .2, -.22, .62, -.75, 0]];
// D: { nis 0..1 nişan, p yükseliş (yukarı +), kos 0..1, v hız, f adım evresi, geri 0..1 tepme, dold -1 ya da 0..1, tek: fişek fişek doldurma, pomp 0..1 (kundak geri), kolu 0..1 (mekanizma), vur -1 ya da 0..1 (sopa), don dönüş farkı, w 0..1 silahı çekme }
// Beden'in kemikleri Hareket.poz'dan hemen sonra düzeltilir; silah grubu bedenin çocuğudur (aynı eksen)
export function silahPoz(B, W, D) {
  const b = B.b, T = W.T, g = W.g, k = (B.kisi?.boy || 1.79) / 1.79, kd = k < .97 ? .93 : 1, n = D.nis, uzun = T.tip === 'uzun', sopa = T.tip === 'sopa', w = D.w ?? 1, vur = D.vur ?? -1, dold = D.dold ?? -1, geri = D.geri || 0; let burul, wR, wL, sw = null;
  // gövde: nişanda sağ omuz geride, bakışla eğilir
  if (sopa) { sw = vur >= 0 ? izle(SOPA, vur) : null; burul = sw ? sw[7] : 0; } else burul = -(uzun ? .16 + .3 * n : .12 * n) * (1 - .6 * D.kos); burul *= w; const eg = sopa ? 0 : -D.p * .5 * n * w - geri * .05 * n;
  const y0 = burul * .22, y1 = burul * .36, y2 = burul * .42; ek(b[1], eg * .25, y0, 0); ek(b[2], eg * .35, y1, 0); ek(b[3], eg * .4, y2, 0);
  Q0.copy(b[0].quaternion); P1.copy(b[1].position).applyQuaternion(Q0).add(b[0].position); Q1.copy(Q0).multiply(b[1].quaternion); P3.copy(b[2].position).applyQuaternion(Q1).add(P1); Q2.copy(Q1).multiply(b[2].quaternion); P3.add(va.copy(b[3].position).applyQuaternion(Q2)); Q3.copy(Q2).multiply(b[3].quaternion);
  // baş: hedefe bakar, tüfekte yanağını dipçiğe yaslar
  Q4.copy(Q3).multiply(b[4].quaternion); if (n > .01 && !sopa) { ek(b[4], (uzun ? .24 : .1) * n * w, -burul * .4, (uzun ? .1 : 0) * n * w); Q4.copy(Q3).multiply(b[4].quaternion); qd.setFromAxisAngle(X, -D.p + (uzun ? .1 : .02)).multiply(qb.setFromAxisAngle(Z, uzun ? .2 : .05)); b[5].quaternion.slerp(qc.copy(Q4).invert().multiply(qd), n * w); } else if (burul) ek(b[5], 0, -burul * .85, 0);
  // omuzlar
  const oR = b[13], oL = b[6]; if (uzun || n > .02) { ek(oR, 0, .1 * n * w, .05 * n * w); ek(oL, 0, -.22 * n * w, -.05 * n * w); }
  PR.copy(oR.position).applyQuaternion(Q3).add(P3); QR.copy(Q3).multiply(oR.quaternion); PR.add(va.copy(b[14].position).applyQuaternion(QR)); PL.copy(oL.position).applyQuaternion(Q3).add(P3); QL.copy(Q3).multiply(oL.quaternion); PL.add(va.copy(b[7].position).applyQuaternion(QL));
  // silahın istenen yeri (kişi ekseninde)
  const ox = 0, oy = 1.44 * k, my = (PR.y + PL.y) / 2, mz = (PR.z + PL.z) / 2, sal = sin((D.f || 0) * PI * 4) * min(1, (D.v || 0) / 3), sal2 = sin((D.f || 0) * PI * 2) * min(1, (D.v || 0) / 3), t = D.t || 0;
  if (sopa) {
    const s = sw || SOPA[0]; pw.set(s[1] * kd, my + s[2] + .012 * sal, mz + s[3] + .02 * sal2 * (sw ? 0 : 1)); dir.set(s[4], s[5], s[6]).normalize(); /* sopa boyu yerel +y */ va.crossVectors(dir, abs(dir.y) > .95 ? Z : YY).normalize(); // tutuş: avuç sopayı kavrar
    { const s1 = vb.set(PR.x, PR.y, PR.z).sub(pw); vc.crossVectors(dir, s1).normalize(); /* yerel x: avuç yönü */ vd.copy(s1).addScaledVector(dir, -s1.dot(dir)).normalize().negate(); /* yerel z: omuzdan uzağa */ va.crossVectors(dir, vd); baz(qw, va, dir, vd); } wR = 1; wL = sw ? 1 : D.nis; if (!sw) wL = max(wL, 0);
  } else if (uzun) {
    // taşıma: çapraz, namlu sol aşağı; koşarken yukarı; nişan: dipçik omuzda, namlu bakış yönünde
    const kos = D.kos * (1 - n); vd.set(-.17 * kd, my - .3 * kd + .015 * sal, mz + .19 * kd + .012 * sal2); ve.set(-.15 * kd, my - .28 * kd + .03 * sal, mz + .2 * kd); vd.lerp(ve, kos); yon(qw, kar(.62, .7, kos) + sal2 * .05 * kos, kar(-.42, .52, kos) + sal * .03, kar(.72, .42, kos), kar(-.12, .1, kos));
    if (n > 0) { const p = D.p, c = cos(p), s = sin(p), dz = -T.omuz - .012 - geri * .045, hy = -.02 * k + .055 * k; /* omuz çukuru */ const bx = PR.x + .058 * kd, by = my + sal * .004, bz = PR.z + .085 + .0; const lift = .15 * k - T.nis; ve.set(bx - sal2 * .003, by + lift * c + dz * s, bz + dz * c - lift * s); yon(qd, .02 + geri * D.sap || .02, s + geri * .06 * c, c, -.02); vd.lerp(ve, n); qw.slerp(qd, n); } pw.copy(vd); wR = 1; wL = 1;
  } else { // tabanca: koşarken ve yürürken elde aşağıda, nişanda iki elle önde
    const p = D.p, c = cos(p), s = sin(p), uz = (.5 - geri * .05) * kd, ay = .1 * k + .015 - T.nis * .2; pw.set(-.052 * kd + sal2 * .004, my + ay * c + uz * s + sal * .005, mz + uz * c - ay * s + .03); yon(qw, .02, s + geri * .16 * c, c, 0); wR = n; wL = n * n;
    if (dold >= 0) { wR = 1; const r = yum(0, .1, dold) * (1 - yum(.88, 1, dold)), a = max(n, .0); vd.set(-.1 * kd, my - .1, mz + .34 * kd); yon(qd, .35, .42, .85, .5); if (a < .999) { pw.lerp(vd, max(r, 1 - a)); qw.slerp(qd, max(r, 1 - a)); } else { pw.lerp(vd, r * .85); qw.slerp(qd, r * .85); } wR = max(n, r); wL = max(wL, r); }
  }
  if (uzun && dold >= 0) { const r = yum(0, .12, dold) * (1 - yum(.88, 1, dold)); if (n > .3) { vd.set(-.13 * kd, my - .2, mz + .27 * kd); yon(qd, .3, .2, .92, .32); pw.lerp(vd, r * .75); qw.slerp(qd, r * .75); } else { vd.set(-.15 * kd, my - .27, mz + .24 * kd); yon(qd, .4, .12, .9, .3); pw.lerp(vd, r); qw.slerp(qd, r); } }
  if (!sopa && D.sip > .003) { const q = D.sip * (1 - n) * (dold >= 0 ? .25 : 1); vd.set((uzun ? -.12 : -.075) * kd, my - (uzun ? .29 : .15) * kd, mz + (uzun ? .2 : .25) * kd); yon(qd, uzun ? .34 : .1, uzun ? .86 : .9, uzun ? .3 : .4, 0); pw.lerp(vd, q); qw.slerp(qd, q); wR = max(wR, q); wL = max(wL, q); } if (!sopa && D.kr > .003) { const q = D.kr, u = D.krk; pw.x += u[0] * q; pw.y += u[1] * q; pw.z += u[2] * q; } /* siper: silah göğüste hazır, kör atışta uzanır (js/siper.js) */
  wR *= w; wL *= w;
  // sağ el
  if (sopa) qh.copy(qw).multiply(qb.setFromAxisAngle(X, -PI / 2)); else qh.copy(qw).multiply(qb.setFromAxisAngle(X, -PI / 2 + T.egim)).multiply(qa.setFromAxisAngle(Z, .06));
  const hx = sopa ? .031 : T.hr, hy = -.088, hz = .008; ph.fromArray(T.sag); let kolu = D.kolu || 0; if (kolu > 0) { const c = sin(PI * kis(kolu, 0, 1)), z = kolu < .3 ? 0 : kolu < .55 ? -yum(.3, .55, kolu) * .07 : -(1 - yum(.6, .85, kolu)) * .07; ph.x -= .05 * c; ph.y += .055 * c; ph.z += (-.015 + z) * c; W.kz = z; } else W.kz = 0;
  ph.applyQuaternion(qw).add(pw).sub(va.set(hx, hy, hz).applyQuaternion(qh)); if (sopa) pv.set(-.75, -.75, -.1); else if (uzun) pv.set(kar(-.7, -.62, n), -1, kar(-.45, -.1, n)); else pv.set(-.42, -1, -.12);
  if (wR > .002) kol(b, 14, PR, QR, ph, qh, pv.normalize(), min(1, wR)); parmak(b, 17, 1, sopa ? 1.35 : T.kr, w);
  // silah her zaman sağ elde: kolun gerçek sonucundan (kol çekilirken de elden kopmaz)
  if (wR >= .999 && !(D.kolu > 0)) { qa.copy(QR).multiply(b[14].quaternion); va.copy(b[15].position).applyQuaternion(qa).add(PR); qa.multiply(b[15].quaternion); va.add(vb.copy(b[16].position).applyQuaternion(qa)); pw.add(va.sub(ph)); } else if (!(D.kolu > 0)) {
    qa.copy(QR).multiply(b[14].quaternion); va.copy(b[15].position).applyQuaternion(qa).add(PR); qa.multiply(b[15].quaternion); va.add(vb.copy(b[16].position).applyQuaternion(qa)); qa.multiply(b[16].quaternion); /* el */ qw.copy(qa).multiply(qb.setFromAxisAngle(Z, sopa ? 0 : -.06)); qw.multiply(qb.setFromAxisAngle(X, sopa ? PI / 2 : PI / 2 - T.egim)); pw.copy(va).add(vb.set(hx, hy, hz).applyQuaternion(qa)).sub(vb.fromArray(T.sag).applyQuaternion(qw)); }
  g.position.copy(pw); g.quaternion.copy(qw);
  // hareketli parçalar
  const po = D.pomp || 0; if (W.h) W.h.position.z = T.tip === 'tabanca' ? -.027 * min(1, geri * 1.6) - (D.bos ? .024 : 0) * (geri > .3 ? 0 : 1) : W.id === 'pompali' ? -.075 * po : W.id === 'durbunlu' ? W.kz : -.03 * min(1, geri * 1.5);
  let sar = 1; // sol el
  if (wL > .002) {
    if (sopa) { ph.set(0, .092, 0); qh.copy(qw).multiply(qb.setFromAxisAngle(X, -PI / 2)); ph.applyQuaternion(qw).add(pw).sub(va.set(-hx, hy, hz).applyQuaternion(qh)); pv.set(.7, -.8, .1); }
    else {
      ph.fromArray(T.sol); if (W.id === 'pompali') ph.z -= .075 * po; if (T.solE === 'sar') { qh.copy(qw).multiply(qb.setFromAxisAngle(YY, -.42)).multiply(qa.setFromAxisAngle(X, -PI / 2 + .42)); ph.applyQuaternion(qw).add(pw).sub(va.set(-.028, -.086, .004).applyQuaternion(qh)); pv.set(.5, -1, -.1); }
      else { const r = T.solR; va.set(.12, -.985, -.12).normalize(); vb.set(.5, .06, -.86); vb.addScaledVector(va, -va.dot(vb)).normalize(); vc.crossVectors(va, vb); /* avuç yukarı: yerel -x yukarı, -y parmak yönü */ baz(qb, va, vb, vc); qh.copy(qw).multiply(qb); ph.applyQuaternion(qw).add(pw).sub(va.set(-r - .014, -.082, .004).applyQuaternion(qh)); pv.set(.45, -1, kar(.05, -.1, n)); }
      if (dold >= 0) { // el kemere gider, yeni şarjörle döner
        const s = izle(DOLDUR, D.tek ? (dold < .5 ? .3 + dold * .5 : .55 + (dold - .5) * .4) : dold), a = s[1], c = s[2]; vd.copy(ph); qd.copy(qh); if (D.tek) vd.set(.0, -.02, .06); else if (T.tip === 'tabanca') vd.set(.02, -.1, -.03); else if (W.id === 'otomatik') vd.set(0, -.15, .14); else vd.set(0, -.05, .112); vd.applyQuaternion(qw).add(pw); /* şarjör yuvası */ qd.copy(qw).multiply(qb.setFromAxisAngle(Z, -1.25)).multiply(qa.setFromAxisAngle(X, -1.9)); vb.set(-.05, -.08, 0).applyQuaternion(qd); vd.sub(vb); ve.set(.24 * kd, my - .47 * k, mz + .1); /* kemer */ qa.setFromAxisAngle(X, -.35); qd.slerp(qa, c); vd.lerp(ve, c); ph.lerp(vd, a); qh.slerp(qd, a); sar = kar(1, .75, a); if (W.s) { const e = dold > .2 && dold < .74; W.s.visible = !(dold > .4 && dold < .52); if (e) { va.set(-.045, -.085, .02).applyQuaternion(qh).add(ph).sub(pw).applyQuaternion(qb.copy(qw).invert()); if (W.id === 'otomatik') va.sub(vb.set(0, -.15, .14)); else va.sub(vb.set(0, -.03, .112)); W.s.position.copy(va); } else W.s.position.set(0, 0, 0); }
      }
    } kol(b, 7, PL, QL, ph, qh, pv.normalize(), min(1, wL)); parmak(b, 10, -1, (sopa ? 1.35 : T.kl) * sar, w * min(1, wL)); }
  if (W.s && dold < 0) { W.s.visible = true; W.s.position.set(0, 0, 0); }
}
export const TUTUS = { kol, parmak, yon }; // arac-ates.js
