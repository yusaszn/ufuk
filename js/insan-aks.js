// Aksesuarlar: gözlük, güneş gözlüğü, şapka, bere, kasket. insan.js görünüş kodunun 9. hanesi seçince yüklenir.
// Ağ, bağlama duruşunda baş kemiğine (5) yazılır. Renk kanalının alfası parlaklıktır (0 mat, 1 cam gibi).
import { ISK } from './insan-kemik.js';
const { sin, cos, PI, min, max, hypot, abs } = Math, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;
// kod → [göz, baş]: göz 1 numaralı gözlük, 2 güneş gözlüğü; baş 1 şapka, 2 bere, 3 kasket
export const TUR = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [0, 3], [2, 1], [1, 3]];
class Ag {
  constructor() { this.P = []; this.C = []; this.I = []; }
  n(p, c, a = 0) { this.P.push(p); this.C.push([c[0], c[1], c[2], a]); return this.P.length - 1; }
  d(a, b, c, e) { this.I.push(a, b, c, a, c, e); }
  // halkalar arası yüzey: H[i] = nokta listesi (kapalı), c(i, j) renk
  kat(H, c, par = 0, kapali = 1) { const T = H.map((L, i) => L.map((p, j) => this.n(p, c(i, j), par))), n = H[0].length; for (let i = 0; i + 1 < H.length; i++) for (let j = 0; j < n - (kapali ? 0 : 1); j++) { const k = (j + 1) % n; this.d(T[i][j], T[i][k], T[i + 1][k], T[i + 1][j]); } return T; }
  // boru: nokta listesi boyunca, kalınlık a (yan) x b (dik)
  boru(L, a, b, c, par, kapali) { const n = L.length, H = L.map((p, i) => { const q = L[kapali ? (i + n - 1) % n : max(0, i - 1)], r = L[kapali ? (i + 1) % n : min(n - 1, i + 1)], t = [r[0] - q[0], r[1] - q[1], r[2] - q[2]], l = hypot(...t) || 1; t.forEach((v, k) => t[k] = v / l); const u = abs(t[2]) > .8 ? [0, 1, 0] : [0, 0, 1], s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], m = hypot(...s) || 1; s.forEach((v, k) => s[k] = v / m); const w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; return Array.from({ length: 6 }, (_, k) => { const g = k / 6 * TAU, x = cos(g) * a, y = sin(g) * b; return p.map((v, e) => v + s[e] * x + w[e] * y); }); }); if (kapali) H.push(H[0]); this.kat(H, () => c, par); }
  bitir(J, s) { // yumuşak normal, baş kemiği
    const n = this.P.length, P = new Float32Array(n * 3), M = new Float64Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), B = new Uint8Array(n * 4).fill(5), W = new Uint8Array(n * 4), I = new Uint16Array(this.I); this.P.forEach((p, i) => { P[i * 3] = J[0] + p[0] * s; P[i * 3 + 1] = J[1] + p[1] * s; P[i * 3 + 2] = J[2] + p[2] * s; W[i * 4] = 255; this.C[i].forEach((v, k) => C[i * 4 + k] = min(65535, max(0, (k < 3 ? v / 2 : v) * 65535))); });
    const ayni = new Map(); this.P.forEach((p, i) => { const k = p.map(v => Math.round(v * 5e4)).join() + this.C[i].join(); if (!ayni.has(k)) ayni.set(k, i); ayni.set(i, ayni.get(k)); }); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], e = k => [P[b * 3 + k] - P[a * 3 + k], P[c * 3 + k] - P[a * 3 + k]], [x, X] = e(0), [y, Y] = e(1), [z, Z] = e(2), q = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) M[ayni.get(v) * 3 + k] += q[k]; }
    for (let i = 0; i < n; i++) { const o = ayni.get(i) * 3, l = hypot(M[o], M[o + 1], M[o + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 4 + k] = M[o + k] / l * 127; } return { ad: 'aks', m: 'aks', n: [n, n, n], P, N, U: new Float32Array(n * 2), B, W, R: new Uint8Array(n), C, ix: [I, I, I] };
  }
}
const OLC = [{ ey: .0395, ez: .1185, s: 1, yy: 0 }, { ey: .0285, ez: .111, s: .965, yy: -.006 }]; // göz yüksekliği, gözlük düzlemi, şapka ölçeği (erkek, kadın)
function gozluk(A, o, gunes) {
  const c = gunes ? [.018, .016, .016] : [.03, .02, .016], cam = [.012, .013, .017], n = 22, rx = gunes ? .0285 : .0255, ry = gunes ? .0225 : .0195, z = o.ez, eg = .16; // eg: camlar yüzü hafif sarar
  for (const y of [1, -1]) {
    const L = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 3, q = (abs(cos(a)) ** k + abs(sin(a)) ** k) ** (-1 / k), X = cos(a) * q * rx, Y = sin(a) * q * ry * (sin(a) < 0 ? 1 : .92); return [y * .0335 + X, o.ey + Y - .001, z - (.0335 + y * X) * eg]; }); A.boru(y > 0 ? L : L.slice().reverse(), .0022, .0026, c, .75, 1);
    if (gunes) { const m = A.n([y * .0335, o.ey, z - .0335 * eg + .0025], cam, 1), T = L.map(p => A.n([p[0], p[1], p[2]], cam, 1)); for (let i = 0; i < n; i++) { const k = (i + 1) % n; A.I.push(m, T[i], T[k]); } }
    // sap: menteşeden kulağa, sonra aşağı
    const m = [y * (.0335 + rx), o.ey + .006, z - (.0335 + rx) * eg]; A.boru([m, [y * .0715, o.ey + .0065, z - .019], [y * .0785, o.ey + .007, .055], [y * .0815, o.ey + .007, .012], [y * .0815, o.ey - .004, -.006], [y * .079, o.ey - .022, -.014]], .0016, .0026, c, .75, 0);
  }
  A.boru([[-.0085, o.ey + .004, z - .001], [-.004, o.ey + .0068, z + .003], [.004, o.ey + .0068, z + .003], [.0085, o.ey + .004, z - .001]], .0019, .0021, c, .75, 0); // burun köprüsü
}
// baş çevresi: a = 0 öne; r ile büyür
const cevre = (a, rx, zo, za, y, zk = .004) => [sin(a) * rx, y, zk + cos(a) * (cos(a) > 0 ? zo : za)];
function sapka(A, o, g) { // beyzbol tipi şapka, düz renk
  const n = 32, m = 9, y0 = .083 + o.yy, H = [], kenar = a => y0 - .024 * (1 - cos(a)) / 2; for (let i = 0; i <= m; i++) { const f = i / m * PI / 2, r = cos(f) ** .62, h = sin(f) ** .95; H.push(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, p = cevre(a, .0885 * r, .1165 * r, .108 * r, 0); p[1] = lerp(kenar(a), .1865 + o.yy, h); return p; })); }
  const dik = j => j % 4 === 0 ? .8 : 1; A.kat(H, (i, j) => g.map(v => v * dik(j) * (i ? 1 : .8))); A.kat([H[0].map(p => [p[0] * .96, p[1] + .004, p[2] * .96]), H[0]], () => g.map(v => v * .4)); const t = [0, .1885 + o.yy, .004]; A.boru([[-.004, t[1], t[2]], [.004, t[1], t[2]]], .005, .003, g.map(v => v * .8), 0, 0);
  // siper: öne doğru, kenarları aşağı kıvrık
  const S = [], k = 14; for (const [ust, d] of [[0, 1], [-.0028, -1]]) { const L = []; for (let i = 0; i <= 4; i++) L.push(Array.from({ length: k + 1 }, (_, j) => { const a = (j / k - .5) * 2.3, u = i / 4, b = cevre(a, .0885, .1165, .108, 0), uz = .069 * cos(a * .72) ** .75 * u, x = b[0] * (1 + .04 * u); return [x, kenar(a) + .002 - .0065 * u - (x / .08) ** 2 * .017 * (.35 + u * .65) + ust, b[2] + uz]; })); if (d < 0) L.reverse(); S.push(L); A.kat(L, () => g.map(v => v * (d > 0 ? .92 : .45)), 0, 0); }
  const u = S[0][4], a = S[1][0]; A.kat([u, a], () => g.map(v => v * .7), 0, 0);
}
function bere(A, o, g) {
  const n = 40, y0 = .062 + o.yy, m = 9, H = [], k = g.map(v => v * .62 + .012); for (let i = 0; i <= m; i++) { const f = i / m * PI / 2, r = cos(f) ** .7, h = sin(f); H.push(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, e = j % 2 ? 1 : .975, p = cevre(a, .0895 * r * e, .117 * r * e, .112 * r * e, 0); p[1] = lerp(y0 + .02 - .03 * (1 - cos(a)) / 2, .191 + o.yy, h) + .004 * sin(a * 3) * h * (1 - h); return p; })); }
  A.kat(H, (i, j) => k.map(v => v * (j % 2 ? 1.12 : .7))); const B = (r, y) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, e = r * (j % 2 ? 1 : .982), p = cevre(a, .0895 * e, .117 * e, .112 * e, 0); p[1] = y0 + y - .03 * (1 - cos(a)) / 2; return p; }); A.kat([B(.97, -.003), B(1.03, -.005), B(1.055, .004), B(1.055, .029), B(1.03, .037), B(.98, .036)], (i, j) => k.map(v => v * (j % 2 ? 1.22 : .78)));
}
function kasket(A, o) { // yassı kumaş kasket
  const n = 36, k = [.135, .118, .098], y0 = .083 + o.yy, ek = a => -.02 * (1 - cos(a)) / 2, R = (rx, zo, za, y, zk) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, p = cevre(a, rx, zo, za, 0, zk); const t = min(1, rx / .07); p[1] = y0 + y + ek(a) * (y < .04 ? 1 : .55 * t) + (cos(a) > 0 ? -.016 * cos(a) * min(1, y / .035) * t : 0); return p; });
  const H = [R(.0875, .1155, .107, -.002, .004), R(.0915, .121, .111, .016, .005), R(.103, .139, .117, .035, .008), R(.1035, .141, .116, .05, .009), R(.093, .126, .104, .066, .008), R(.07, .094, .079, .077, .006), R(.038, .05, .044, .078, .005), R(.004, .005, .005, .078, .004)]; const s = (i, j) => { const q = (j * 7 + i * 13) % 5 * .045 + .9, p = j % 9 === 0 ? .82 : 1; return k.map(v => v * q * p); }; A.kat(H, s); A.kat([H[0].map(p => [p[0] * .96, p[1] + .004, p[2] * .96]), H[0]], () => k.map(v => v * .4));
  const w = 14; for (const d of [1, -1]) { const L = []; for (let i = 0; i <= 3; i++) L.push(Array.from({ length: w + 1 }, (_, j) => { const a = (j / w - .5) * 2, u = i / 3, b = cevre(a, .0885, .117, .108, 0); return [b[0] * (1 + .03 * u), y0 - .001 - .011 * u - (b[0] / .08) ** 2 * .012 * u + (d > 0 ? .001 : -.0025), b[2] + .043 * cos(a * .8) * u]; })); if (d < 0) L.reverse(); A.kat(L, () => k.map(v => v * (d > 0 ? .9 : .4)), 0, 0); }
}
export default {
  yap(o, giysi) { const [z, b] = TUR[o.aks] || TUR[0], c = o.cins ? 1 : 0, q = OLC[c], T = ISK[c ? 'k' : 'm'].b[5], A = new Ag(), g = giysi.map(v => min(.62, v * .9 + .006)); if (z) gozluk(A, q, z === 2); if (b === 1) sapka(A, q, g); else if (b === 2) bere(A, q, g); else if (b === 3) kasket(A, q); return A.P.length ? A.bitir([-T[3], -T[7], -T[11]], q.s) : null; },
  // şapkanın altında kalan saç içeri çekilir: P dizisinde v'den başlayan k köşe
  altina(P, v, k, o) { const b = TUR[o.aks]?.[1]; if (!b) return; const c = o.cins ? 1 : 0, q = OLC[c], T = ISK[c ? 'k' : 'm'].b[5], J = [-T[3], -T[7], -T[11]], y0 = ([, .083, .062, .083][b] + q.yy) * q.s, eg = [, .024, .03, .02][b]; for (let i = v * 3; i < (v + k) * 3; i += 3) { const x = P[i] - J[0], y = P[i + 1] - J[1], z = P[i + 2] - J[2], d = hypot(x, z) || 1, a = z / d, alt = y0 - eg * (1 - a) / 2 - .012; if (y < alt) { if (y > alt - .05) { const r = 1 / hypot(x / .084, (z - .004) / (z > .004 ? .112 : .103)); if (r < 1) { const u = 1 - (alt - y) / .05, e = lerp(1, r, u); P[i] = J[0] + x * e; P[i + 2] = J[2] + z * e; } } continue; } const h = min(1, (y - alt) / .105), R = Math.sqrt(max(0, 1 - h * h)) * .93 * q.s, r = hypot(x / (.0885 * R + .001), (z - .004) / ((z > .004 ? .1165 : .108) * R + .001)); if (r > 1) { P[i] = J[0] + x / r; P[i + 2] = J[2] + .004 + (z - .004) / r; } P[i + 1] = J[1] + min(y, alt + (y - alt) * .86); } }
};
