// Günümüz dört kapılı sedanı (kompakt aile arabası sınıfı): Sarı Taksi (tak) ve Devriye (pol). Kesit burada yazılır (shape), API: car.js/kit
import { THREE, U, canvas, tex, std } from './gfx.js';
import { clamp, lerp, smooth } from './util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math;
const E = 2.28, ZN = 54, GAP = .037, R0 = .318, ZF = 1.36, ZR = -1.3; // yarı boy, istasyon, kemer payı, teker, dingiller
// car.js'teki crv ile aynı: monoton kübik ara değer
const crv = T => { const n = T.length, m = []; for (let i = 0; i < n; i++) { const d0 = i ? (T[i][1] - T[i - 1][1]) / (T[i][0] - T[i - 1][0]) : 0, d1 = i < n - 1 ? (T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]) : 0; m[i] = !i ? d1 : i === n - 1 ? d0 : d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); } return z => { if (z <= T[0][0]) return T[0][1]; if (z >= T[n - 1][0]) return T[n - 1][1]; let i = 0; while (z > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (z - T[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * T[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
const lin = T => z => { if (z <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (z <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (z - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; };
// ---------- hatlar (z: arka(-) → ön(+)) ----------
const TW = [[-2.28, .752], [-2.2, .79], [-2.1, .82], [-2, .841], [-1.85, .863], [-1.6, .885], [-1.3, .898], [-1, .897], [-.5, .892], [.2, .89], [.9, .892], [1.36, .893], [1.6, .886], [1.8, .868], [1.9, .855], [2, .838], [2.1, .812], [2.2, .775], [2.28, .735]]; // yarı genişlik (omuz çizgisi)
const TB = [[-2.28, .985], [-2.2, 1.005], [-2, 1.018], [-1.66, 1.018], [-1.3, 1.006], [-.8, .986], [0, .962], [.6, .941], [.85, .925], [1.1, .9], [1.36, .872], [1.6, .845], [1.8, .82], [2, .785], [2.1, .762], [2.2, .732], [2.28, .702]]; // bel
const TA = [[-2.28, .27], [-2.1, .235], [-1.75, .215], [-1.62, .2], [-.9, .176], [.9, .173], [1.68, .18], [1.9, .174], [2.28, .195]]; // alt kenar
const WS = [.03, .8], RW = [-1.66, -1.12], YWS = [1.405, .985], YRW = [1.122, 1.412]; // cam kenarları (yan görünüş) ve yükseklikleri
const NOSE = { r: .035, c: .24, blend: .75, prof: [[.2, -.075], [.26, -.02], [.34, 0], [.5, 0], [.57, -.012], [.64, -.035], [.7, -.065], [.738, -.105]] }, TAIL = { r: .035, c: .13, blend: .55, prof: [[.27, -.1], [.36, -.028], [.45, 0], [.6, 0], [.655, -.012], [.7, -.045], [.78, -.055], [.9, -.054], [1, -.03], [1.045, -.03]] };
export const SPEC = {
  L: E * 2, zf: ZF, zr: ZR, r: R0, tr: .765, rw: .208, zn: ZN, gap: GAP, archY: .004, arch: 0, flare: 0, crown: 0, roof: .6, cik: 1, spokes: 7, wheelStyle: 'sedan', crease: [.3, .8], oto: { side: 0, top: 0, fr: 0, re: 0 }, doors: [[.72, -.355], [-.355, -1.08]],
  w: TW, belt: TB, bot: TA, ws: [.04, .83], rwz: RW, win: [[-1.4, .03], [-1.05, .9], [-.02, .93], [.64, .04]], pill: [-.355, -1.08], nose: NOSE, tail: TAIL,
  top: [[-2.28, 1.045], [-2.23, 1.088], [-2.17, 1.108], [-1.8, 1.11], [-1.7, 1.12], [-1.15, 1.412], [-.9, 1.444], [-.65, 1.463], [-.4, 1.468], [-.2, 1.458], [.06, 1.41], [.88, .982], [1.1, .962], [1.4, .932], [1.7, .894], [1.9, .861], [2, .844], [2.1, .827], [2.2, .801], [2.28, .742]],
};
const wF = crv(TW), yB = crv(TB), yA = crv(TA), yC = crv([[-2.28, .9], [-2, .905], [-1.6, .897], [-1, .878], [0, .85], [.8, .826], [1.36, .805], [1.7, .782], [1.9, .757], [2.1, .715], [2.28, .655]]), yL = crv([[-2.28, .47], [-1.7, .445], [-1, .415], [.9, .395], [1.7, .42], [2.28, .44]]);
const TAVAN = crv([[-1.12, 1.412], [-.9, 1.444], [-.65, 1.463], [-.4, 1.468], [-.2, 1.458], [-.05, 1.432], [.03, 1.405]]), KAPUT = crv([[.8, .985], [.86, .979], [1.1, .962], [1.4, .932], [1.7, .894], [1.9, .861], [2, .844], [2.1, .827], [2.15, .816], [2.2, .801], [2.24, .781], [2.28, .742]]), BAGAJ = crv([[-2.28, 1.05], [-2.24, 1.088], [-2.19, 1.109], [-2.13, 1.112], [-2, 1.105], [-1.8, 1.108], [-1.66, 1.122]]);
const xK = crv([[.8, .718], [1.2, .702], [1.7, .665], [2.1, .6], [2.28, .55]]), dK = crv([[.8, .04], [1.4, .044], [2.1, .03], [2.28, .018]]), xG = crv([[-2.28, .63], [-2, .67], [-1.66, .69]]), pN = crv(NOSE.prof), pT = crv(TAIL.prof), W0 = [wF(E), wF(-E)];
const T0 = r => r > WS[1] ? KAPUT(r) : r > WS[0] ? (u => lerp(YWS[0], YWS[1], u) + .1 * u * (1 - u))((r - WS[0]) / (WS[1] - WS[0])) : r > RW[1] ? TAVAN(r) : r > RW[0] ? (u => lerp(YRW[0], YRW[1], u) + .075 * u * (1 - u))((r - RW[0]) / (RW[1] - RW[0])) : BAGAJ(r);
// cam ve kaput bombesi: ortası öne/arkaya çıkar
const bomb = r => r > -.4 ? (r > WS[1] ? .13 * smooth(1.4, .84, r) : r > WS[0] ? lerp(.055, .13, (r - WS[0]) / (WS[1] - WS[0])) : .055 * smooth(-.35, .03, r)) : -(r < RW[0] ? .1 * smooth(-2.08, -1.66, r) : r < RW[1] ? lerp(.1, .035, (r - RW[0]) / (RW[1] - RW[0])) : .035 * smooth(-.75, -1.12, r));
// istasyonları (car.js'teki sıklıkla aynı hesap) kırıkların tam üstüne oturtur; istasyon dışı sorguda z gerçek z'dir
const WARP = (() => {
  const n = ZN, N = 400, W = [0], R = R0 + GAP, zs = []; for (let i = 0; i < N; i++) { const z = ((i + .5) / N * 2 - 1) * E, q = E - abs(z); W.push(W[i] + 1 + 1.6 * (Math.exp(-(((abs(z - ZF) - R * .8) / .22) ** 2)) + Math.exp(-(((abs(z - ZR) - R * .8) / .22) ** 2))) + 2.2 * Math.exp(-q / .14)); } let j = 0; for (let i = 0; i <= n; i++) { const t = W[N] * i / n; while (j < N - 1 && W[j + 1] < t) j++; zs.push(((j + (t - W[j]) / (W[j + 1] - W[j])) / N * 2 - 1) * E); }
  const K = [[-E, -E]]; let k = 1, m = 6; for (const key of [-1.72, RW[0] + .001, RW[1] - .001, WS[0] + .001, WS[1] - .001, .845]) { let b = k; m--; for (let i = k; i < n - m; i++) if (abs(zs[i] - key) < abs(zs[b] - key)) b = i; K.push([zs[b], key]); k = b + 1; } K.push([E, E]); const f = lin(K), Q = new Map(zs.map(z => [Math.round(z * 1e5), f(z)])); return z => Q.get(Math.round(z * 1e5)) ?? clamp(z, -E, E);
})();
const mem = new Map(), sek = r => { // istasyonun sabitleri
  const k = Math.round(r * 1e5); let s = mem.get(k); if (s) return s; const w = wF(r), yb = yB(r), T = T0(r), cab = r > RW[0] && r < WS[1]; s = { w, yb, T, cab, a: yA(r), yl: yL(r), yc: yC(r), dip: .005 + .017 * smooth(1.8, 1.2, r) * smooth(-1.8, -1.25, r), b: bomb(r), xb: w - .045 };
  if (cab) { const q = smooth(.1, -.18, r) * smooth(-1.26, -.98, r); s.ye = T - lerp(.022, .066, q); s.d = lerp(.016, .056, q); s.c = .024 * q; const h = s.ye - yb; s.xg = s.xb - .02; s.xe = s.xg - .3 * h - .42 * h * h; } else { const f = r > 0; s.xh = f ? xK(r) : xG(r); s.yh = T - (f ? dK(r) : .024); s.f = f; }
  if (mem.size > 4000) mem.clear(); mem.set(k, s); return s;
};
export function shape(z, t, p) {
  const r = WARP(z), s = sek(r); let x, y;
  if (t <= .3) { const u = t / .3; y = lerp(s.a, s.yl, u); x = s.w - .004 - .052 * (1 - u) ** 2.4; } else if (t <= .8) { const u = (t - .3) / .5; y = lerp(s.yl, s.yc, u); x = s.w - .004 * (1 - u) - s.dip * 4 * u * (1 - u); } else if (t <= 1) { const u = (t - .8) / .2; y = lerp(s.yc, s.yb, u); x = s.w - .045 * (.5 * u + .5 * u * u); }
  else if (s.cab) {
    if (t <= 1.1) { const u = (t - 1) * 10; x = lerp(s.xb, s.xg, u); y = s.yb + .008 * u; } else if (t <= 2) { y = lerp(s.yb + .008, s.ye, (t - 1.1) / .9); const h = y - s.yb; x = s.xg - .3 * h - .42 * h * h; }
    else { const u = t - 2, a = min(u / .22, 1) * PI / 2, v = max(0, (u - .22) / .78); x = u < .22 ? s.xe - s.d * (1 - cos(a)) : (s.xe - s.d) * (1 - v); y = s.ye + (s.T - s.c - s.ye) * sin(a) + s.c * (1 - (1 - v) ** 2); }
  } else if (t <= 2) { const u = t - 1; x = lerp(s.xb, s.xh, u); y = s.yb + (s.yh - s.yb) * (1 - (1 - u) ** 2.2); }
  else { const v = t - 2; x = s.xh * (1 - v); y = s.yh + (s.T - s.yh) * (1 - (1 - v) ** 2.2) + (s.f ? .011 * smooth(.2, .33, v) * smooth(2.2, 1.95, r) * smooth(.84, 1.02, r) : 0); }
  if (t < .8) { const dy = y < R0 + .004 ? (y - R0 - .004) * .55 : y - R0 - .004, d = min(hypot(r - ZF, dy), hypot(r - ZR, dy)); x += .011 * smooth(R0 + GAP + .1, R0 + GAP + .01, d); } // çamurluk dudağı
  p[0] = x; p[1] = y; let dz = r - z; if (t > 1.9 && s.b) dz += s.b * max(0, 1 - (x / .74) ** 2) * smooth(1.9, 2.1, t);
  const az = abs(r), i = r < 0 ? 1 : 0, C = i ? TAIL : NOSE; if (az > E - C.blend) { const g = i ? -1 : 1, pr = (i ? pT : pN)(y), pl = C.c * (x / W0[i]) ** 2, v = (az - E + C.blend) / C.blend; dz += g * (pr * smooth(E - (i ? .36 : .5), E, az) - pl * v * v - C.r * smooth(E - (i ? .3 : .4), E, az) - (pr - pl - C.r) * smooth(E - C.blend, E, abs(z))); }
  p[2] = dz;
}

// ---------- ön ve arka köşeyi dönen yüzey: q = yatayda ortadan dışa yüzey boyu (m), y yükseklik; o dışa ----------
const CV = new WeakMap();
function cevre(F, d) {
  let H = CV.get(F); if (!H) CV.set(F, H = {}); if (H[d]) return H[d];
  const Y0 = .2, DY = .025, NY = d > 0 ? 28 : 35, NA = 76, DA = PI / 2 * 1.04 / NA, OZ = d * (E - .95), T = new Float32Array((NY + 1) * (NA + 1)), bul = (z, y) => { let a = 0, b = 3; if (y <= F.S(z, 0)[1]) return F.S(z, 0); for (let i = 0; i < 12; i++) { const m = (a + b) / 2; F.S(z, m)[1] < y ? a = m : b = m; } return F.S(z, (a + b) / 2); };
  for (let j = 0; j <= NY; j++) { const y = Y0 + j * DY, L = [], ek = (x, z) => { const X = x, Z = (z - OZ) * d, a = atan2(X, Z); if (!L.length || a > L[L.length - 1][0] + 1e-5) L.push([a, hypot(X, Z)]); }; if (F.S(d * E, 3)[1] > y) { const xe = bul(d * E, y)[0]; for (let i = 0; i <= 12; i++) { const x = xe * (1 - (1 - i / 12) ** 2); ek(x, F.face(d, x, y)); } } for (let i = 0; i <= 22; i++) { const z = d * (E - 1 * (i / 22) ** 1.5); if (F.S(z, 3)[1] < y) continue; const p = bul(z, y); ek(p[0], p[2]); }
    for (let i = 0, k = 0; i <= NA; i++) { const a = i * DA; while (k < L.length - 2 && L[k + 1][0] < a) k++; const u = L[k + 1] ? clamp((a - L[k][0]) / (L[k + 1][0] - L[k][0]), 0, 1) : 0; T[j * (NA + 1) + i] = L[k + 1] ? lerp(L[k][1], L[k + 1][1], u) : L[k][1]; } }
  const ro = (a, y) => { const u = clamp(a / DA, 0, NA - .001), v = clamp((y - Y0) / DY, 0, NY - .001), i = u | 0, j = v | 0, n = NA + 1, s = u - i, t = v - j; return lerp(lerp(T[j * n + i], T[j * n + i + 1], s), lerp(T[(j + 1) * n + i], T[(j + 1) * n + i + 1], s), t); };
  const yr = d > 0 ? .66 : .88, Q = [0]; for (let i = 1; i <= NA; i++) { const a = i * DA, b = a - DA, r1 = ro(a, yr), r0 = ro(b, yr); Q.push(Q[i - 1] + hypot(r1 * sin(a) - r0 * sin(b), r1 * cos(a) - r0 * cos(b))); } const aq = q => { let i = 0; while (i < NA - 1 && Q[i + 1] < q) i++; return (i + clamp((q - Q[i]) / (Q[i + 1] - Q[i]), 0, 1)) * DA; };
  const pt = (q, y, o = 0) => { const a = aq(q), h = .012, r = ro(a, y), ra = ro(a + h, y), rb = ro(max(0, a - h), y), h0 = a > h ? 2 * h : h + a, tx = (ra * sin(a + h) - rb * sin(max(0, a - h))) / h0, tz = (ra * cos(a + h) - rb * cos(max(0, a - h))) / h0, l = hypot(tx, tz) || 1; return [r * sin(a) - tz / l * o, y, OZ + d * (r * cos(a) + tx / l * o)]; };
  return H[d] = { pt, nor: (q, y) => { const a = pt(q, y), b = pt(q, y, 1); return [b[0] - a[0], 0, b[2] - a[2]]; } };
}
// far ve stop hattı: [q, y] alt ve üst kenar
const FAR = { q0: .395, q1: 1.115, lo: lin([[.395, .618], [.6, .628], [.8, .662], [.92, .7], [1.03, .748], [1.115, .79]]), hi: lin([[.395, .682], [.43, .694], [.6, .708], [.8, .737], [.95, .766], [1.115, .8]]) };
const STP = { q0: .335, q1: 1.1, lo: lin([[.335, .835], [.4, .812], [.56, .806], [.78, .818], [.95, .85], [1.1, .892]]), hi: lin([[.335, .925], [.56, .946], [.78, .952], [.95, .944], [1.1, .912]]) };
const hat = (cv, L, n = 26) => { const P = []; for (let i = 0; i <= n; i++) { const q = lerp(L.q0, L.q1, i / n); P.push(cv.pt(q, L.lo(q))); } for (let i = n; i >= 0; i--) { const q = lerp(L.q0, L.q1, i / n); P.push(cv.pt(q, L.hi(q))); } return P; };

// ---------- camlar, kapılar ----------
const W1 = [[.655, .962], [.012, 1.338], [-.12, 1.36], [-.322, 1.372], [-.322, .982]], W2 = [[-.39, .984], [-.39, 1.374], [-.62, 1.372], [-.86, 1.352], [-1.055, 1.312], [-1.075, 1.28], [-1.06, 1.004]], W3 = [[-1.1, 1.006], [-1.108, 1.285], [-1.2, 1.232], [-1.4, 1.066], [-1.425, 1.022], [-1.4, 1.014]];
const KEM = Array.from({ length: 12 }, (_, i) => { const a = .06 + i / 11 * 1.22; return [ZR + cos(a) * .405, .322 + sin(a) * .405]; });
const D1 = [[.735, .93], [.745, .5], [.72, .3], [.69, .255], [-.355, .255], [-.355, 1.386], [-.12, 1.376], [.02, 1.352], [.705, .955]], D2 = [[-.37, 1.386], [-.37, .255], [-.86, .255], ...KEM, [-1.13, .98], [-1.12, 1.295], [-1.06, 1.33], [-.86, 1.366], [-.62, 1.386]];
const mirZ = P => [...P, ...P.slice().reverse().map(([z, x]) => [z, -x])], mirX = P => [...P, ...P.slice().reverse().map(([x, y]) => [-x, y])], yay = (f, r, x0, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 * (1 - 2 * i / n); return [r + f * max(0, 1 - (x / .74) ** 2), x]; });
// ön ızgara, alt ızgara, sis yuvası [x, y]
const IZ = mirX([[0, .578], [.3, .582], [.372, .612], [.372, .66], [.352, .676], [0, .684]].map(([x, y]) => [x, y]).reverse()), AL = mirX([[0, .405], [.44, .4], [.5, .372], [.535, .262], [.5, .236], [0, .232]]), SIS = [[.6, .255], [.7, .285], [.705, .47], [.672, .505], [.655, .5], [.625, .4], [.585, .3]];
const YAZI = '"Arial Black","Helvetica Neue",Arial,sans-serif';
// atlasın boş üst bandına çıkartma: [x, y, w, h] piksel. Yalnız çizilen yer görünür
export const cikartma = (A, [X, Y, W, H], renk, ciz, ro = 60) => A.on('side', (g, i) => { g.fillStyle = i ? 'rgb(0,60,0)' : renk; g.fillRect(X, Y, W, H); if (!i) return; g.save(); g.beginPath(); g.rect(X + 2, Y + 2, W - 4, H - 4); g.clip(); g.translate(X, Y); g.fillStyle = g.strokeStyle = `rgb(0,${ro},255)`; ciz(g, W, H); g.restore(); });
export const yaziSig = (g, t, W, H, o = {}) => { let f = H * 1.18; do { g.font = `${o.w || 900} ${f}px ${o.f || YAZI}`; f -= 2; } while (g.measureText(t).width > W - 10 && f > 10); const m = g.measureText(t), a = m.actualBoundingBoxAscent, b = m.actualBoundingBoxDescent, k = (H - 10) / (a + b); g.save(); g.translate(W / 2, 5 + a * k); g.scale(min(1.35, (W - 10) / m.width), k); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, 0, 0); g.restore(); };
// gövdeye oturan çıkartma parçası; w 'L' | 'R', sol taraf öne bakar
export const yapis = (K, w, z0, z1, y0, y1, [X, Y, W, H], o = .0045, n = 12, m = 5) => { const P = [], V = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m; P.push(lerp(z0, z1, u), lerp(y0, y1, v), K.lod ? .02 : o); V.push((X + 1 + (w === 'L' ? 1 - u : u) * (W - 2)) / 2048, 1 - (Y + 1 + (1 - v) * (H - 2)) / 2048); if (i && j) { const a = (i - 1) * (m + 1) + j - 1, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } } const g = K.raw(P, I); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); K.glass(K.on(w, g)); };
const ustYazi = (A, t, z, h, w, onden, renk, ro = .3) => A.on('top', (g, i) => { const [cx, cy] = A.T(z, 0), kz = 2048 / (E * 2), kx = A.V; g.save(); onden ? g.transform(0, -kx / 200, kz / 200, 0, cx, cy) : g.transform(0, kx / 200, -kz / 200, 0, cx, cy); g.translate(-w * 100, -h * 100); g.fillStyle = i ? `rgb(0,${ro * 255 | 0},0)` : renk; yaziSig(g, t, w * 200, h * 200); g.restore(); });

const bitirA = it => { while (!it.next().done); }, gomlek = (A, o) => bitirA(gomlekA(A, o)), parcalar = (K, o) => bitirA(parcalarA(K, o));
function* gomlekA(A, o) { // iki arabada ortak: camlar, kapılar, tamponlar, birleşimler
  const { F } = A, ln = (f, z0, z1, d = 0, n = 16) => Array.from({ length: n }, (_, i) => { const z = lerp(z0, z1, i / (n - 1)); return [z, f(z) + d]; }), fr = cevre(F, 1), re = cevre(F, -1);
  // eşik altı ve tampon altları siyah plastik
  A.fill('side', [[-2.4, .05], [2.4, .05], [2.4, .24], [1.72, .24], [1.7, .232], [.99, .232], [-.93, .232], [-1.66, .3], [-1.75, .345], [-2.4, .37]], '#131416', { rough: .72 });
  yield; o.boya?.(); yield; // giydirme önce, kapı ve tampon çizgileri üstüne
  A.seam('side', D1, { closed: 1, r: .02, w: .0072 }); A.seam('side', D2, { closed: 1, r: .02, w: .0072 });
  // yan camlar: siyah çerçeve, orta direk parlak siyah
  A.fill('side', [[.7, .95], [.02, 1.352], [-.12, 1.374], [-.355, 1.386], [-.62, 1.386], [-.86, 1.366], [-1.07, 1.327], [-1.2, 1.25], [-1.42, 1.075], [-1.46, 1.012], [-1.06, .99], [-.355, .97], [.6, .945]], '#0b0c0d', { rough: .3, r: .012 });
  for (const w of [W1, W2, W3]) A.glass('side', w, { r: .016, frit: .008, op: .56 }); A.seam('side', [[-.362, 1.38], [-.362, .975]], { w: .005 }); A.seam('side', [[-1.082, 1.3], [-1.082, 1]], { w: .005 });
  A.line('side', [...ln(yB, .7, -1.44, .012)], o.bel || '#1a1b1d', .013, { rough: .4 });
  for (const [z, y] of KOL) A.sink('side', A.rr(.14, .05, .02, z + .012, y - .002), .45, { r: .02 });
  yield; // tampon birleşimleri
  A.seam('side', [[1.735, .55], [1.79, .66], [1.86, .72]]); A.seam('side', [[-1.72, .58], [-1.8, .68], [-1.95, .79], [-2.05, .8]]);
  // camlar
  for (const [f, a, b, xa, xb, op] of [[.13, WS[1] - .028, WS[0] + .05, .665, .535, .4], [-.1, RW[0] + .025, RW[1] - .035, .655, .545, .5]]) { const fb = f > 0 ? .06 : -.038, P = [...yay(f, a, xa), ...yay(fb, b, -xb)]; A.line('top', P, '#060708', .055, { closed: 1, rough: .16 }); A.glass('top', P, { r: .03, frit: .03, op }); }
  for (let i = 0; i < 10; i++) A.on('top', (g, k) => { A.poly(g, A.Pt('top', yay(-lerp(.044, .09, i / 9), RW[1] - .09 - i * .041, .57 + i * .008)), 0, 1); g.lineWidth = 1.3; g.strokeStyle = k ? 'rgba(0,40,255,.6)' : '#17171b'; g.stroke(); });
  A.fill('top', mirZ([[1.035, 0], [1.02, .3], [.985, .52], [.93, .7], [.86, .74], [.8, .74], [.8, .69], [.86, .5], [.92, .2], [.93, 0]].map(([z, x]) => [z, x])), '#0c0d0e', { rough: .72 }); // silecek dibi
  yield; // kaput: kapak çizgisi, bagaj
  for (const k of [1, -1]) A.seam('top', [[1, .69], [1.1, .712], [1.35, .72], [1.6, .711], [1.8, .69], [1.93, .665], [2.01, .635]].map(([z, x]) => [z, x * k]), { r: .03, w: .0068 }); A.seam('fr', [[-.44, .716], [-.36, .703], [-.2, .699], [0, .698], [.2, .699], [.36, .703], [.44, .716]], { w: .0066 });
  for (const k of [1, -1]) A.seam('top', [[-1.8, 0], [-1.79, .4], [-1.745, .668], [-1.95, .684], [-2.1, .668], [-2.2, .65], [-2.4, .645]].map(([z, x]) => [z, x * k]), { r: .03, w: .0068 });
  for (const s of [1, -1]) A.seam('top', Array.from({ length: 12 }, (_, i) => { const r = lerp(-.02, -1.08, i / 11), q = sek(r); return [r + q.b * .3, s * (q.xe - q.d * .8)]; }), { w: .012 }); // tavan oluğu
  yield; // ön yüz
  A.fill('fr', [[-.95, .1], [.95, .1], [.95, .228], [.55, .222], [-.55, .222], [-.95, .228]], '#121315', { rough: .72 }); A.fill('fr', IZ.map(([x, y]) => [x * 1.045, .63 + (y - .63) * 1.16]), '#0a0b0c', { rough: .28, r: .012 }); A.hole('fr', IZ, { r: .01, edge: .004 }); A.fill('fr', AL.map(([x, y]) => [x * 1.02, .32 + (y - .32) * 1.08]), '#0c0d0e', { rough: .5, r: .02 }); A.hole('fr', AL, { r: .018, edge: .004 });
  for (const s of [1, -1]) { const P = SIS.map(([x, y]) => [x * s, y]); A.fill('fr', P, '#0b0c0d', { rough: .5, r: .012 }); A.sink('fr', P, .55, { r: .012 }); }
  // far ve stop camı: gövde kesilir, arkasında gerçek yuva var
  { const P = hat(fr, FAR), Q = hat(re, STP); for (const s of [1, -1]) { A.glass('fr', P.map(([x, y]) => [x * s, y]), { op: .1, col: '#dfe5ea', frit: .004 }); A.glass('re', Q.map(([x, y]) => [x * s, y]), { op: .36, col: '#7a0a10', frit: .004 }); } A.glass('side', P.map(p => [p[2], p[1]]), { op: .1, col: '#dfe5ea', frit: .004 }); A.glass('side', Q.map(p => [p[2], p[1]]), { op: .36, col: '#7a0a10', frit: .004 }); }
  // arka yüz: bagaj kapağı, plaka yuvası, tampon altı
  A.seam('re', [[-.64, 1.1], [-.6, .98], [-.572, .93], [-.565, .79], [-.545, .698], [-.5, .68], [.5, .68], [.545, .698], [.565, .79], [.572, .93], [.6, .98], [.64, 1.1]], { r: .02, w: .0068 }); A.sink('re', A.rr(.585, .148, .02, 0, .765), .42, { r: .02 }); A.fill('re', [[-.95, .1], [.95, .1], [.95, .36], [.62, .368], [.5, .4], [-.5, .4], [-.62, .368], [-.95, .36]], '#121315', { rough: .7 }); A.seam('re', [[-.8, .665], [-.55, .66], [.55, .66], [.8, .665]], { w: .006 });
  // yakıt kapağı sağda parça olarak durur; yan sinyal ve ray izi yok
}
const KOL = [[-.2, .802], [-.955, .828]];

function* parcalarA(K, o) {
  const { F, on, plate, rr, dens, strip, box, cyl, lathe, add, both, raw, rings, bucket } = K, BK = [0x121315, .6, .05], TX = [0x16171a, .78, .03], VO = [0x040405, .95, 0], CH = [0xb9bec4, .22, .92], fr = cevre(F, 1), re = cevre(F, -1);
  // yüzey şeridi: satırlar rows(q) = [[y, o]..], sütunlar qs
  const ag = (cv, d, s, qs, rows) => { const P = [], I = []; let m = 0; qs.forEach((q, i) => { const R = rows(q, i); m = R.length; for (const [y, f] of R) { const p = cv.pt(q, y, f); P.push(s * p[0], p[1], p[2]); } if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j, b = a + m; s * d > 0 ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }); return raw(P, I); };
  const say = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  // ince ışık çubuğu: L hattı içinde k0..k1 yükseklik payında, yüzeyin o kadar gerisinde
  const cubuk = (cv, d, s, L, q0, q1, k0, k1, f, n = 10) => ag(cv, d, s, say(q0, q1, n), q => { const l = L.lo(q), h = L.hi(q), a = lerp(l, h, k0), b = lerp(l, h, k1); return [[a, f - .006], [a + (b - a) * .15, f], [b - (b - a) * .15, f], [b, f - .006]]; });
  const yuva = (cv, d, s, L, der, c, r, m) => add(ag(cv, d, s, [L.q0 - .002, L.q0 + .01, ...say(L.q0 + .03, L.q1 - .03, 11), L.q1 - .008, L.q1 + .002], (q, i) => { const Q = clamp(q, L.q0, L.q1), l = L.lo(Q) - .003, h = L.hi(Q) + .003, k = i === 0 || i === 15 ? 0 : 1, D = -der * k * smooth(.004, .045, h - l), e = (h - l) * .1; return [[l, .001], [l + e, D * .55], [l + e * 2.2, D], [(l + h) / 2, D * 1.05], [h - e * 2.2, D], [h - e, D * .55], [h, .001]]; }), c, r, m);
  // mercek: q, y noktasında öne bakan göz
  const goz = (cv, d, s, q, y, r, ger) => { const p = cv.pt(q, y, -ger), n = cv.nor(q, y), v = new THREE.Vector3(s * n[0] * .45, 0, n[2] * .45 + d * .55).normalize(), M = new THREE.Matrix4().lookAt(v, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(s * p[0], p[1], p[2]), k = g => g.applyMatrix4(M); add(k(lathe([[r * 1.0, -.03], [r * 1.05, .004], [r * 1.2, .012], [r * 1.3, .006], [r * 1.32, -.03]].reverse(), 18, 'z')), 0xa3a9ae, .16, .95); add(k(lathe([[r * 1.6, -.026], [r * 1.62, -.012], [r * 1.3, -.016]].reverse(), 18, 'z')), 0x2a2d31, .3, .6); K.lamp(k(lathe([[r * 1.0, -.004], [r * .86, .006], [r * .55, .013], [.0001, .016]], 16, 'z'))); };
  both(s => {
    // farlar: koyu yuva, iki mercek, alttan dolanan gündüz ledi, üstte sinyal
    yuva(fr, 1, s, FAR, .062, 0x0c0d10, .28, .3); goz(fr, 1, s, .52, .663, .0245, .022); goz(fr, 1, s, .69, .686, .0265, .022); for (let i = 0; i < 4; i++) add(cubuk(fr, 1, s, FAR, .8 + i * .055, .84 + i * .055, .3, .78, -.03, 2), 0x5c6167, .2, .9);
    K.led(cubuk(fr, 1, s, FAR, .408, 1.03, .045, .17, -.006, 16)); K.led(cubuk(fr, 1, s, FAR, 1.03, 1.05, .1, .86, -.006, 3)); K.sig(s, cubuk(fr, 1, s, FAR, .8, 1.02, .84, .95, -.007, 5)); add(cubuk(fr, 1, s, FAR, .41, .79, .86, .95, -.012, 6), 0x7d848b, .18, .92);
    // stoplar: içte yuva, dolanan led çerçeve, orta blok, sinyal, geri
    yuva(re, -1, s, STP, .05, 0x1a0406, .35, .2); K.tail(cubuk(re, -1, s, STP, .35, 1.06, .84, .95, -.006, 14)); K.tail(cubuk(re, -1, s, STP, .35, .368, .16, .9, -.006, 2)); K.tail(cubuk(re, -1, s, STP, .35, .8, .06, .17, -.006, 7)); K.tail(cubuk(re, -1, s, STP, .6, .84, .28, .52, -.012, 4)); K.sig(s, cubuk(re, -1, s, STP, .6, .98, .6, .75, -.01, 7)); add(cubuk(re, -1, s, STP, .39, .545, .32, .52, -.01, 2), 0xd3d7da, .16, .35); add(cubuk(re, -1, s, STP, .39, .545, .6, .75, -.01, 2), 0x8a1016, .16, .35); for (let i = 0; i < 5; i++) add(cubuk(re, -1, s, STP, .86 + i * .034, .884 + i * .034, .26, .54, -.02, 1), 0x6d1015, .2, .5);
    // sis yuvası: far, ince krom kenar; arka sis ve reflektör
    const fz = F.face(1, .655, .335); add(on('fr', plate(dens(rr(.095, .06, .012, s * .648, .34, 2), .05), .008, .003)), 0x1a1b1d, .3, .3); K.ff(on('fr', plate(dens(rr(.075, .034, .012, s * .648, .34, 2), .05), .0125, .004))); add(on('fr', plate(dens([[.586, .3], [.594, .295], [.668, .492], [.661, .5]].map(([x, y]) => [x * s, y]), .04), .012, .003)), o.krom ? CH[0] : 0x26282b, .25, o.krom ? .9 : .4);
    K.rf(on('re', plate(dens(rr(.15, .034, .01, s * .62, .432, 2), .05), .008, .003))); add(on('re', plate(dens(rr(.17, .052, .014, s * .62, .432, 2), .05), .004, .002)), 0x0c0d0e, .5, .1);
  });
  yield; // ızgara: yatay çıtalar, krom alt kenar, nötr amblem; alt ızgara petek çıta
  K.grille('fr', IZ, { n: 0, d: .055 }); K.grille('fr', AL, { n: 0, d: .075 }); const cita = (y, x, h, o, d, c, r, m) => { const P = [], I = [], n = 8; for (let i = 0; i <= n; i++) { const X = lerp(-x, x, i / n); P.push(X, y - h, o - d, X, y - h * .6, o, X, y + h * .6, o, X, y + h, o - d); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = a + 4; I.push(a, b, a + 1, b, b + 1, a + 1); } } add(on('fr', raw(P, I)), c, r, m); };
  for (const [y, x] of [[.593, .345], [.615, .366], [.637, .366], [.659, .366]]) cita(y, x, .0048, -.006, .02, 0x26292d, .25, .5); for (const [y, x] of [[.254, .52], [.281, .524], [.308, .514], [.335, .504], [.362, .492], [.388, .455]]) cita(y, x, .0045, -.012, .025, 0x17181a, .5, .1); add(strip('fr', [[-.4, .614], [-.34, .584], [-.2, .575], [0, .573], [.2, .575], [.34, .584], [.4, .614]], .011, .009, .002), ...(o.krom ? CH : [0x8d9297, .25, .85]));
  const amb = (w, y, r) => { const f = (g, z) => w === 'fr' ? g.translate(0, y, F.face(1, 0, y) + z) : g.rotateY(PI).translate(0, y, F.face(-1, 0, y) - z), e = P => P.map(([a, b]) => [a * 1.35, b]); add(f(plate(e(K.circ(r, 0, 0, 16)), .012, .004), -.004), ...CH); add(f(plate(e(K.circ(r * .84, 0, 0, 16)), .0135, .002), -.004), 0x11161f, .22, .3); add(f(plate([[-r * .85, r * .12], [0, -r * .42], [r * .85, r * .12], [r * .62, r * .34], [0, -r * .05], [-r * .62, r * .34]], .0155, .001), -.004), ...CH); }; amb('fr', .634, .031); amb('re', .895, .028);
  for (const x of [-.45, .45]) add(box(.006, .1, .01, x, .318, F.face(1, .45, .318) - .05), 0x0d0e0f, .6, .1);
  add(on('fr', plate(dens(rr(.96, .02, .008, 0, .206, 2), .08), .02, .006)), 0x17181a, .5, .1); // ön dudak
  add(on('fr', plate(dens(rr(.54, .125, .01, 0, .462, 2), .08), .007, .003)), ...BK); K.plateF(.462, F.face(1, 0, .462) + .009); { const zp = min(F.face(-1, 0, .706), F.face(-1, .26, .706), F.face(-1, .26, .822)); K.plateR(.765, zp - .008); const f = plate(rr(.55, .142, .012, 0, .765, 3), .006, .003); f.rotateY(PI).translate(0, 0, zp + .001); add(f, ...BK); } add(on('re', plate(dens(rr(.6, .016, .006, 0, .848, 2), .08), .014, .005)), ...(o.krom ? CH : BK)); both(s => add(box(.05, .008, .02, s * .13, .842, F.face(-1, .13, .84) - .012), 0xe9ecef, .3, .1));
  yield; // arka difüzör, egzoz
  for (const x of [-.27, -.09, .09, .27]) add(box(.012, .075, .1, x, .315, F.face(-1, x, .33) + .03, -.35), 0x0e0f10, .7, .1); K.exhaust(-.47, .262, .027, { len: .3, z: -E + .2, c: 0x6d7074 }); add(cyl(.022, .022, .7, 8, -.47, .265, -1.75, 'z'), 0x2b2725, .8, .3); add(box(.5, .11, .24, -.35, .28, -1.86), 0x24262a, .75, .35);
  yield; // yanlar: kollar, ayna, cam fitili, eşik
  both(s => { const w = s > 0 ? 'L' : 'R'; for (const [z, y] of KOL) { const g = on(w, plate(dens(rr(.165, .024, .011, z, y, 3), .04), .026, .008)); o.kol ? add(g, o.kol, .35, .3) : K.paint(g); add(on(w, plate(rr(.02, .016, .006, z - .095, y, 2), .008, .003)), 0x2a2c2f, .4, .4); }
    // dış ayna: boya kabuk, siyah alt, sinyal çizgisi, ayna camı
    const n = 18, mx = .985, my = 1.03, mz = .565, k = v => Math.sign(v) * abs(v) ** .52, U0 = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * PI, u = k(cos(a)), v = k(sin(a)); return [u * .1, v * .066 * (1 + .1 * u) + (v < 0 ? .014 * (1 - u) : 0)]; }), hal = [[.965, 0], [1, .006], [1.015, .035], [.985, .075], [.87, .108], [.62, .13], [.25, .137]], kabuk = (f, bir) => { const P = [], I = []; for (const [r, q] of hal) for (const [u, v] of U0) P.push(s * (mx + u * r - .035 * q / .137 * (1 + u * 3)), my + v * r + .004 * q / .137, mz + q); for (let j = 0; j < hal.length - 1; j++) for (let i = 0; i < n; i++) { if (f(U0[i][1], U0[(i + 1) % n][1]) !== bir) continue; const a = j * n + i, b = j * n + (i + 1) % n; s > 0 ? I.push(a, b, a + n, b, b + n, a + n) : I.push(a, a + n, b, b, a + n, b + n); } if (bir) for (let i = 1; i < n - 1; i++) { const a = (hal.length - 1) * n; s > 0 ? I.push(a, a + i, a + i + 1) : I.push(a, a + i + 1, a + i); } return raw(P, I); }, ust = (a, b) => (a + b) / 2 > -.03; K.paint(kabuk(ust, true)); add(kabuk(ust, false), 0x121315, .55, .05);
    const yz = (r, f, c, ro, m) => { const P = [], I = []; U0.forEach(([u, v]) => P.push(s * (mx + u * r), my + v * r, mz + f)); for (let i = 1; i < n - 1; i++) s > 0 ? I.push(0, i + 1, i) : I.push(0, i, i + 1); add(raw(P, I), c, ro, m); }; yz(.965, .002, 0x0a0b0c, .6, 0); yz(.88, -.002, 0x9aa5af, .03, .95); K.sig(s, box(.1, .009, .006, s * (mx - .01), my - .004, mz + .117, 0, s * -.12)); add(K.ex([[mz - .005, .968], [mz + .075, .955], [mz + .085, .985], [mz + .02, 1.005]], .125, .012).translate(s * .865, 0, 0), 0x121315, .55, .05);
    { const P = [], I = [], n = 11; for (let i = 0; i <= n; i++) { const z = lerp(.63, -1.41, i / n), y = yB(z) + .013; P.push(z, y + .007, -.002, z, y + .005, .006, z, y - .005, .006, z, y - .007, -.002); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = a + 4; I.push(a, b, a + 1, b, b + 1, a + 1); } } add(on(w, raw(P, I)), 0x0d0e0f, .5, .2); } // cam altı fitili
    add(box(.035, .05, 1.62, s * .826, .2, .03), 0x0b0c0d, .85, 0); });
  { const P = rr(.165, .15, .03, -1.44, .815, 3); add(strip('R', [...P, P[0]], .0045, .001, 0), 0x17181a, .6, 0); } // yakıt kapağı çizgisi
  yield; // silecekler, yağmur algılayıcı, köpekbalığı anten
  { const sc = (x, u, d) => { const r = lerp(WS[1], WS[0], u), q = sek(r), y = q.T + d * .86; return [x, y, r + q.b * max(0, 1 - (x / .74) ** 2) + d * .5]; }, bar = (a, b, w, h) => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...b), g = new THREE.BoxGeometry(w, h, A.distanceTo(C)); return g.applyMatrix4(new THREE.Matrix4().lookAt(C, A, new THREE.Vector3(0, 1, 0)).setPosition(A.add(C).multiplyScalar(.5))); }; for (const [x, l] of [[.5, .62], [-.14, .48]]) { const N = 5; for (let i = 0; i < N; i++) add(bar(sc(x - l * i / N, .035 + .03 * i / N, .016), sc(x - l * (i + 1) / N, .035 + .03 * (i + 1) / N, .016), .009, .015), 0x0a0a0b, .6, 0); add(bar(sc(x + .05, -.03, .012), sc(x - l * .45, .05, .03), .016, .01), 0x101112, .5, .2); add(cyl(.016, .02, .03, 10, x + .05, .99, .955 - x * .02), 0x101112, .5, .2); } }
  if (o.anten !== 0) { const z = o.anten ?? -.98, y = T0(z) - .004; K.paint((g => { g.computeVertexNormals(); return g; })(raw([-.024, y, z + .085, .024, y, z + .085, .022, y, z - .06, -.022, y, z - .06, .004, y + .058, z - .05, -.004, y + .058, z - .05], [0, 1, 4, 0, 4, 5, 1, 2, 4, 2, 3, 5, 2, 5, 4, 3, 0, 5]).toNonIndexed())); }
  // iç perdeler: motor bölmesi, bagaj
  add(box(1.4, .5, .012, 0, .62, .9), ...VO); add(box(1.4, .2, .012, 0, .55, E - .3), ...VO); add(cyl(.03, .03, 1.44, 8, 0, .29, ZR, 'x'), 0x0f1011, .7, .3); o.ek?.(K, { add, on, plate, dens, rr, box, cyl, lathe, raw });
}

export { gomlek, parcalar, cevre, KOL, T0, yB, yC }; // Ova 1.4 (car-ova.js) aynı gövdeyi kullanır
// ---------- Taksi ----------
const T_YAZI = [16, 12, 560, 150], T_ALT = [600, 12, 560, 120];
const damali = (A, z0, z1, yf, h, n, sat = 2) => A.on('side', (g, k) => { for (const s of [0, 1]) { g.beginPath(); for (let r = 0; r < sat; r++) for (let i = 0; i < n; i++) { if ((i + r) % 2 !== s) continue; const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), y = z => yf(z) - r * h; [[a, y(a)], [b, y(b)], [b, y(b) - h], [a, y(a) - h]].forEach((q, m) => { const e = A.Pt('side', [q])[0]; m ? g.lineTo(...e) : g.moveTo(...e); }); g.closePath(); } g.fillStyle = k ? 'rgb(0,87,0)' : s ? '#e9e8e2' : '#0d0e0f'; g.fill(); } });
export const tak = {
  spec: { ...SPEC }, shape,
  *paintAtlas(A) { yield* gomlekA(A, { bel: '#1a1b1d', boya: () => { const y = z => yC(z) - .118; damali(A, 1.62, -1.62, y, .034, 96); for (const [d, k] of [[.004, 0], [-.072, 0]]) A.line('side', Array.from({ length: 20 }, (_, i) => { const z = lerp(1.62, -1.62, i / 19); return [z, y(z) + d]; }), '#0d0e0f', .006, { rough: .34 }); cikartma(A, T_YAZI, '#0d0e0f', (g, W, H) => yaziSig(g, 'TAKSİ', W, H)); cikartma(A, T_ALT, '#0d0e0f', (g, W, H) => yaziSig(g, 'İZMİT DURAĞI', W, H, { w: 700, f: 'Arial,sans-serif' })); } }); },
  *parts(K) { yield* parcalarA(K, { anten: -1.02 }); yield; for (const w of ['L', 'R']) { yapis(K, w, -.02, .46, .445, .575, T_YAZI, .0045, 9, 4); yapis(K, w, -.86, -.42, .475, .56, T_ALT, .0045, 8, 3); } K.add(K.box(.46, .024, .17, 0, T0(-.3) + .012, -.3), 0x101113, .6, .1); if (K.lod) K.add(K.box(.4, .125, .11, 0, T0(-.3) + .085, -.3), 0xffdf80, .4, 0); },
  ek: (v, g) => tabela(v, g),
};
// tavan tabelası: iki yüzü yazılı, gece içten aydınlık (tepe.bos(0): müşteri varken söner)
let TBT = null;
function tabela(view, { mergeG }) {
  TBT ||= tex(canvas(512, 192, (g, w, h) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe48a'; g.fillRect(0, 0, w, h * .72); for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { g.fillStyle = (i + r) % 2 ? '#fff3c4' : '#111'; g.fillRect(i * w / 24, h * .76 + r * h * .11, w / 24 + 1, h * .11 + 1); } g.fillStyle = '#101010'; yaziSig(g, 'TAKSİ', w, h * .72); }), { clamp: 1 });
  const z = -.3, y = T0(z), P = [], V = [], I = [], N = [], w = .205, kes = [[-.07, .022], [-.05, .15], [.05, .15], [.07, .022]], yuz = (a, b, c, d, uv) => { const o = P.length / 3; for (const q of [a, b, c, d]) P.push(...q); V.push(...uv); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, C = (x, [dz, dy]) => [x * (dy > .1 ? .94 : 1), y + dy, z + dz], bos = [.02, .9, .02, .9, .02, .9, .02, .9];
  yuz(C(-w, kes[3]), C(w, kes[3]), C(w, kes[2]), C(-w, kes[2]), [0, 0, 1, 0, 1, 1, 0, 1]); yuz(C(w, kes[0]), C(-w, kes[0]), C(-w, kes[1]), C(w, kes[1]), [0, 0, 1, 0, 1, 1, 0, 1]); yuz(C(-w, kes[2]), C(w, kes[2]), C(w, kes[1]), C(-w, kes[1]), bos); yuz(C(w, kes[3]), C(w, kes[0]), C(w, kes[1]), C(w, kes[2]), bos); yuz(C(-w, kes[0]), C(-w, kes[3]), C(-w, kes[2]), C(-w, kes[1]), bos);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); const m = std({ map: TBT, emissiveMap: TBT, emissive: 0xffffff, emissiveIntensity: 0, roughness: .32 }), q = new THREE.Mesh(g, m); q.castShadow = true; q.receiveShadow = true; let on = 1; q.onBeforeRender = () => { m.emissiveIntensity = on * (.1 + 1.25 * U.uNight.value); }; view.b.add(q);
  view.tepe = { g: q, yak() { } /* çakar yok */, bos(v) { on = v ? 1 : .08; }, sil() { g.dispose(); m.dispose(); } };
}

// ---------- Devriye ----------
const P_YAZI = [16, 12, 640, 150], P_NO = [680, 12, 260, 110], LCV = '#1238a0', LAC = '#0f2f8c', CAM = [2000, 20];
export const pol = {
  spec: { ...SPEC }, shape,
  *paintAtlas(A) {
    yield* gomlekA(A, { bel: '#1a1b1d', boya: () => { const y = z => yC(z) - .055, ser = (z0, z1, a, b, c, e = 0, n = 24) => { const U1 = [], L1 = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); U1.push([z + e * a, y(z) - a]); L1.push([z + e * b, y(z) - b]); } A.fill('side', [...U1, ...L1.reverse()], c, { rough: .3 }); };
    // mavi kuşak: önde incelir, kapı yazısının iki yanında eğik biter; altında açık mavi çizgi
    ser(2.05, .78, .045, .205, LCV, .55); ser(.735, .7, .045, .205, LCV, .55, 3); ser(.655, .632, .045, .205, LCV, .55, 3); ser(-.42, -2.1, .045, .205, LCV, .55); ser(-.36, -.385, .045, .205, LCV, .55, 3); ser(-.3, -.315, .045, .205, LCV, .55, 3);
    ser(2.05, .7, .225, .25, '#4aa3df', .55); ser(-.39, -2.1, .225, .25, '#4aa3df', .55);
    cikartma(A, P_YAZI, LAC, (g, W, H) => yaziSig(g, 'POLİS', W, H)); cikartma(A, P_NO, '#f2f5f8', (g, W, H) => yaziSig(g, '112', W, H)); A.on('side', (g, i) => { g.fillStyle = i ? 'rgb(214,10,255)' : '#9fb0c4'; g.fillRect(CAM[0] - 20, CAM[1] - 18, 46, 46); });
    ustYazi(A, 'POLİS', 1.56, .2, .86, 1, LAC); ustYazi(A, 'POLİS', -.84, .2, .8, 0, LAC);
    A.on('re', (g, i) => { g.save(); g.translate(A.fx(1024, -.25), A.fy(1.035)); g.fillStyle = i ? 'rgb(0,76,0)' : LAC; yaziSig(g, 'POLİS', A.fx(1024, .25) - A.fx(1024, -.25), A.fy(.94) - A.fy(1.035)); g.restore(); }); } });
  },
  *parts(K) { yield* parcalarA(K, { anten: -1.02 }); yield; for (const w of ['L', 'R']) { yapis(K, w, -.145, .605, .59, .772, P_YAZI, .0045, 12, 5); yapis(K, w, -.82, -.56, .635, .755, P_NO, .0045, 5, 4); } cakarGovde(K); },
  ek: (v, g) => cakar(v, g),
};
// alçak tepe lambası: siyah taban, saydam kubbe (car.js cam malzemesi), içinde led gözler (ayrı ağ, yak ile yanar)
const CK = { z: -.3, w: .56, h: .058 }, ckY = () => T0(CK.z) + .03;
const ckHat = u => { const a = abs(u); return { d: lerp(.132, .085, a ** 3), k: -.05 * a * a }; }; // yarı derinlik, uçta geriye süpürme
function cakarGovde(K) {
  const { add, raw, box } = K, y0 = ckY(), n = 16, kat = (P, c) => { const V = [], I = [], m = P.length; for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n, { d, k } = ckHat(u), e = min(1, (1 - abs(u)) * 16 + .0); for (const [dz, dy] of P) V.push(u * CK.w, y0 + dy * 1.28 * lerp(.8, 1, e), CK.z + k + dz * d); if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } } for (const [o, f] of [[0, 1], [n * m, 0]]) for (let j = 1; j < m - 1; j++) f ? I.push(o, o + j + 1, o + j) : I.push(o, o + j, o + j + 1); const g = raw(V, I); if (c) add(g.toNonIndexed(), ...c); return g; };
  kat([[-1.02, 0], [1.02, 0], [1.02, .013], [-1.02, .013]], [0x0d0e10, .5, .2]).computeVertexNormals(); kat([[-.8, .05], [.8, .05], [.7, .062], [-.7, .062]], [0x111214, .4, .2]); for (const { g } of K.out.T.slice(-2)) g.computeVertexNormals();
  const c = kat([[-.98, .012], [.98, .012], [.9, .05], [.72, .063], [-.72, .063], [-.9, .05]]), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, CAM[0] / 2048, 1 - CAM[1] / 2048); K.glass(c); for (const s of [1, -1]) { if (K.lod) add(box(.48, .036, .2, s * .27, y0 + .04, CK.z - .01), s > 0 ? 0xb00d10 : 0x1030c0, .3, 0); add(box(.05, .03, .12, s * .47, y0 - .014, CK.z - .035), 0x0b0c0d, .6, .1); add(box(.012, .05, .05, s * .575, y0 - .03, CK.z - .035, 0, 0, s * .5), 0x15161a, .5, .3); }
}
const LG = { g: null, h: null, y: null }; // ortak geometri: bütün devriyeler paylaşır
function cakarGeo() {
  if (LG.g) return LG; const P = [], C = [], V = [], G = [], I = [], y0 = ckY(), goz = (x, z, w, h, ry, c, gr) => { const a = cos(ry), b = sin(ry), o = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * u * w, y0 + .04 + v * h, z - b * u * w); C.push(...c); V.push(u * 1.5 + 1.5, v + 1); G.push(gr); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, KR = [1, .02, .015], MV = [.02, .1, 1], BY = [.85, .92, 1];
  for (const d of [1, -1]) for (let i = 0; i < 12; i++) { const u = (i - 5.5) / 6.1, { d: D, k } = ckHat(u), s = u > 0 ? 1 : 0, or = i === 5 || i === 6; goz(u * CK.w, CK.z + k + d * (D - .02), .037, .021, (d > 0 ? 0 : PI) + u * abs(u) * .35 * d, or ? BY : s ? KR : MV, or ? 4 : s ? (i > 8 ? 0 : 1) : (i < 3 ? 3 : 2)); } for (const s of [1, -1]) goz(s * (CK.w - .02), CK.z + ckHat(.97).k, .05, .021, s * PI / 2, s > 0 ? KR : MV, s > 0 ? 0 : 3);
  const g = LG.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rk', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('gr', new THREE.Float32BufferAttribute(G, 1)); g.setIndex(I);
  const h = LG.h = new THREE.BufferGeometry(), hp = [], hc = []; for (const s of [1, -1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hp.push(s * .36, y0 + .035, CK.z - .02); hc.push(u, v, s); } h.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); h.setAttribute('q', new THREE.Float32BufferAttribute(hc, 3)); h.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y0, CK.z), 1.4);
  LG.y = new THREE.PlaneGeometry(17, 17).rotateX(-PI / 2); return LG;
}
function cakar(view) {
  const { g, h, y } = cakarGeo(), I = { value: [0, 0, 0, 0, 0] }, S = { value: new THREE.Vector2() }, ek = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uI: I, uNight: U.uNight }, vertexShader: 'attribute vec3 rk;attribute float gr;varying vec3 c;varying vec2 v;varying float k;uniform float uI[5];void main(){c=rk;v=uv;k=uI[int(gr+.5)];gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;varying vec2 v;varying float k;uniform float uNight;void main(){vec2 p=fract(v)-.5;float d=dot(p,p),n=exp(-d*26.);vec3 s=c*(.16+.22*n)*(1.-.8*uNight)+vec3(.03)*(1.-uNight);gl_FragColor=vec4(s+k*(c*(3.2+3.*n)+vec3(1.6)*n),1.);}' });
  const hm = new THREE.ShaderMaterial({ ...ek, uniforms: { uS: S, uNight: U.uNight }, vertexShader: 'attribute vec3 q;varying vec2 v;varying float s,f;void main(){v=q.xy;s=q.z;vec4 p=modelViewMatrix*vec4(position,1.);f=clamp(-p.z*.02,0.,1.);p.xy+=q.xy*(.62+.02*max(0.,-p.z));p.z+=.25;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying float s,f;uniform vec2 uS;uniform float uNight;void main(){float r=max(0.,1.-length(v)),a=r*r*r*(.5+1.5*r*r);vec3 c=s>0.?vec3(1.,.05,.03)*uS.x:vec3(.04,.16,1.)*uS.y;gl_FragColor=vec4(c*a*mix(.35,1.1,uNight),1.);}' });
  const ym = new THREE.ShaderMaterial({ ...ek, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uS: S, uNight: U.uNight, uWet: U.uWet, uN: U.uNoise }, vertexShader: 'varying vec2 v,w;varying float d;void main(){v=position.xz;w=(modelMatrix*vec4(position,1.)).xz;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;gl_Position.z-=.05;}', fragmentShader: 'varying vec2 v,w;varying float d;uniform vec2 uS;uniform float uNight,uWet;uniform sampler2D uN;void main(){float e=smoothstep(8.4,2.4,length(v)),n=.7+.6*texture2D(uN,w*.31).g;vec2 a=v-vec2(2.3,0.),b=v-vec2(-2.3,0.);float l=exp(-dot(a,a)*.12),r=exp(-dot(b,b)*.12),al=smoothstep(.2,1.4,max(abs(v.x)-.75,abs(v.y)-2.1));vec3 c=vec3(1.,.04,.02)*l*uS.x+vec3(.03,.12,.85)*r*uS.y;gl_FragColor=vec4(c*e*n*al*(.012+.24*uNight)*(1.+.7*uWet)*smoothstep(150.,60.,d),1.);}' });
  const G = new THREE.Group(), a = new THREE.Mesh(g, m), hl = new THREE.Mesh(h, hm), yr = new THREE.Mesh(y, ym); hl.renderOrder = 4; yr.renderOrder = 1.4; yr.position.y = .006; hl.visible = yr.visible = false; G.add(a, hl); view.b.add(G); view.sh.add(yr); let on = 0, sk = 0;
  view.tepe = { g: G, yak(v, t) { // iki çakım kırmızı, iki çakım mavi; yerdeki ışık yumuşak izler
    if (!v) { if (on) { on = 0; I.value.fill(0); S.value.set(0, 0); hl.visible = yr.visible = false; } return; } if (!on) { on = 1; hl.visible = yr.visible = true; } const p = (t % 1) * 2, y = p | 0, f = p - y, c = f < .22 || f > .36 && f < .58 ? 1 : 0, i = I.value; i[0] = y ? 0 : c; i[1] = y ? 0 : f < .62 ? 1 : 0; i[3] = y ? c : 0; i[2] = y ? f < .62 ? 1 : 0 : 0; i[4] = 0;
    S.value.x += ((y ? 0 : f < .62 ? 1 : 0) - S.value.x) * .4; S.value.y += ((y ? f < .62 ? 1 : 0 : 0) - S.value.y) * .4; },
    sil() { yr.removeFromParent(); m.dispose(); hm.dispose(); ym.dispose(); } };
}
// plaka: taksi ve devriyede il 41, harf T ya da A; oyuncunun yazdığı 41 T / 41 A plakası olduğu gibi kalır
const plk = h => t => { if (new RegExp('^41 ' + h + ' ').test(t)) return t; let k = 7; for (const c of t) k = (k * 31 + c.charCodeAt(0)) % 9000; return `41 ${h} ${1000 + k}`; };
tak.pl = plk('T'); pol.pl = plk('A');
