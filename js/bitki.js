// Saksı bitkisi: kökten çıkıp uca doğru eğilen, ortası oluklu gerçek yapraklar (küp yok). Sokaktaki ve kapı önlerindeki süsler ortak kullanır.
// bitki(nok, x, y, z, { k boy çarpanı, t tohum, n yaprak, r saksı ağzı yarıçapı }): nok(p, n, rgb) her üçgen köşesi için bir kez çağrılır; iki yüzlü malzeme gerekmez
const { sin, cos, hypot } = Math, YE = [[.045, .125, .035], [.07, .18, .045], [.105, .235, .06], [.055, .15, .05]];
export function bitki(nok, x, y, z, { k = 1, t = 1, n = 18, r = .12, seg = 4 } = {}) {
  const R = i => { const a = sin(i * 127.1 + t * 311.7) * 43758.5453; return a - Math.floor(a); };
  const uc = (a, b, c, m) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...q) || 1; for (const s of [1, -1]) { const N = q.map(e => e / l * s * .75); N[1] += .45; const L = hypot(...N); for (const p of s > 0 ? [a, b, c] : [a, c, b]) nok(p, N.map(e => e / L), m); } };
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R(i) * .5, f = i / n, eg = .35 + f * .95 + R(i + 40) * .2, boy = k * (.62 - f * .2 + R(i + 80) * .22), en = k * (.05 + R(i + 120) * .03), c = cos(a), s = sin(a), m0 = YE[i % 4], kok = r * (.15 + f * .6), P = [];
    let u = kok, v = 0, e = 1.45 - eg * .45; for (let j = 0; j <= seg; j++) { const h = j / seg, w = en * Math.max(0, sin(Math.min(1, .16 + h * .92) * 3.1416)) ** .75 * (1 - h * .15); P.push([[x + c * u - s * w, y + v + w * .35, z + s * u + c * w], [x + c * u, y + v, z + s * u], [x + c * u + s * w, y + v + w * .35, z + s * u - c * w]]); u += cos(e) * boy / seg; v += sin(e) * boy / seg; e -= eg * (1.15 / seg) * (.5 + h); }
    for (let j = 0; j < seg; j++) { const g = .72 + .42 * j / seg + R(i * 7 + j) * .08, m = m0.map(q => q * g), A = P[j], B = P[j + 1]; for (const q of [0, 1]) { uc(A[q], A[q + 1], B[q + 1], m); if (j < seg - 1 || 1) uc(A[q], B[q + 1], B[q], m); } }
  }
}
