// Ortak matematik yardımcıları
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };

export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}

// 2B gradyan gürültü (period verilirse döşenebilir)
export class Noise {
  constructor(seed = 1) {
    const r = rng(seed), p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint8Array(512); this.gx = new Float32Array(256); this.gy = new Float32Array(256);
    for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
    for (let i = 0; i < 256; i++) { const a = i / 256 * TAU; this.gx[i] = Math.cos(a); this.gy[i] = Math.sin(a); }
  }
  n(x, y, per = 256) {
    const xf = Math.floor(x), yf = Math.floor(y), u = x - xf, v = y - yf;
    let x0 = xf | 0, y0 = yf | 0, x1 = x0 + 1, y1 = y0 + 1; if (per & 255) { const q = per | 0; x0 %= q; if (x0 < 0) x0 += q; x1 = x0 + 1 === q ? 0 : x0 + 1; y0 %= q; if (y0 < 0) y0 += q; y1 = y0 + 1 === q ? 0 : y0 + 1; } x0 &= 255; x1 &= 255; y0 &= 255; y1 &= 255; const p = this.p, gx = this.gx, gy = this.gy;
    const a = p[p[x0] + y0], b = p[p[x1] + y0], c = p[p[x0] + y1], d = p[p[x1] + y1];
    const su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10);
    const l0 = gx[a] * u + gy[a] * v, l1 = gx[b] * (u - 1) + gy[b] * v;
    const l2 = gx[c] * u + gy[c] * (v - 1), l3 = gx[d] * (u - 1) + gy[d] * (v - 1);
    return ((l0 + (l1 - l0) * su) * (1 - sv) + (l2 + (l3 - l2) * su) * sv) * 1.5;
  }
  fbm(x, y, o = 4, per = 256) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * this.n(x * f, y * f, per * f); a *= .5; f *= 2; } return s; }
  ridge(x, y, o = 4) { let s = 0, a = .5, f = 1, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(this.n(x * f, y * f)); v *= v * w; w = clamp(v * 1.6, 0, 1); s += v * a; a *= .5; f *= 2.05; } return s; }
}

// Kontrol noktalarından yay uzunluğuna göre eşit örneklenmiş yol
export function makePath(pts, closed, step = 3) {
  const n = pts.length, raw = [], g = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, q = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3);
      raw.push([q(0), q(1)]);
    }
  }
  raw.push(closed ? raw[0].slice() : pts[n - 1].slice(0, 2));
  return resample(raw, closed, step);
}
export function resample(raw, closed, step = 3) {
  const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len = cum[cum.length - 1], m = Math.max(2, Math.round(len / step)), cnt = closed ? m : m + 1;
  const P = { n: cnt, len, step: len / m, closed, x: new Float32Array(cnt), z: new Float32Array(cnt), y: new Float32Array(cnt), dx: new Float32Array(cnt), dz: new Float32Array(cnt), k: new Float32Array(cnt) };
  let j = 0;
  for (let i = 0; i < cnt; i++) {
    const s = i * P.step; while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const t = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    P.x[i] = lerp(raw[j][0], raw[j + 1][0], t); P.z[i] = lerp(raw[j][1], raw[j + 1][1], t);
  }
  const ix = i => closed ? (i + cnt) % cnt : clamp(i, 0, cnt - 1);
  for (let i = 0; i < cnt; i++) { const a = ix(i - 1), b = ix(i + 1), dx = P.x[b] - P.x[a], dz = P.z[b] - P.z[a], l = Math.hypot(dx, dz) || 1; P.dx[i] = dx / l; P.dz[i] = dz / l; }
  for (let i = 0; i < cnt; i++) { const a = ix(i - 2), b = ix(i + 2); let c = P.dx[a] * P.dz[b] - P.dz[a] * P.dx[b]; P.k[i] = c / (4 * P.step); }
  P.ix = ix; return P;
}
// (x,z)'ye en yakın yol örneği; hint ile yerel arama
export function nearest(P, x, z, hint = -1, win = 30) {
  let bi = 0, bd = 1e18;
  if (hint >= 0) { for (let k = -win; k <= win; k++) { const i = P.ix(hint + k), d = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } }
  else for (let i = 0; i < P.n; i++) { const d = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  return { i: bi, d: Math.sqrt(bd) };
}
