// Baron ve Paşa'nın ortak gövde yardımcıları: eğriler, kesit üretici, köşeyi dönen şerit, ayna, amblem. Araba verisi değildir (car-brn.js, car-pas.js)
export const L_ = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// [z, değer] tablosu, monoton kübik (car.js/crv ile aynı) ve düz
export const crv = T => { const n = T.length, m = []; for (let i = 0; i < n; i++) { const d0 = i ? (T[i][1] - T[i - 1][1]) / (T[i][0] - T[i - 1][0]) : 0, d1 = i < n - 1 ? (T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]) : 0; m[i] = !i ? d1 : i === n - 1 ? d0 : d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); } return z => { if (z <= T[0][0]) return T[0][1]; if (z >= T[n - 1][0]) return T[n - 1][1]; let i = 0; while (z > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (z - T[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * T[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
// istasyonları (car.js'teki sıklıkla aynı hesap) kırıkların tam üstüne oturtur; istasyon dışı sorguda z gerçek z'dir
export function warp(B, a, b, keys) {
  const E = B.L / 2, n = B.zn, N = 400, W = [0], R = B.r + B.gap, zs = []; for (let i = 0; i < N; i++) { const z = ((i + .5) / N * 2 - 1) * E, q = E - Math.abs(z); W.push(W[i] + 1 + 1.6 * (Math.exp(-(((Math.abs(z - B.zf) - R * .8) / .22) ** 2)) + Math.exp(-(((Math.abs(z - B.zr) - R * .8) / .22) ** 2))) + 2.2 * Math.exp(-q / .14)); }
  let j = 0; for (let i = 0; i <= n; i++) { const t = W[N] * i / n; while (j < N - 1 && W[j + 1] < t) j++; zs.push(((j + (t - W[j]) / (W[j + 1] - W[j])) / N * 2 - 1) * E); } zs[0] = -E; zs[n] = E;
  const f0 = z => L_(a, b, (z + E) / (2 * E)), K = [[-E, a]]; let k = 1, m = keys.length; for (const key of keys) { let q = k; m--; for (let i = k; i < n - m; i++) if (Math.abs(f0(zs[i]) - key) < Math.abs(f0(zs[q]) - key)) q = i; K.push([zs[q], key]); k = q + 1; } K.push([E, b]);
  const f = z => { let i = 0; while (i < K.length - 2 && z > K[i + 1][0]) i++; return L_(K[i][1], K[i + 1][1], (z - K[i][0]) / (K[i + 1][0] - K[i][0])); }, Q = new Map(zs.map(z => [Math.round(z * 1e5), f(z)])); return z => Q.get(Math.round(z * 1e5)) ?? Math.min(b, Math.max(a, z));
}
/* Kesit üretici. V: yb/ys/yl/yh alt, omuz, bel, kaput kenarı yüksekliği; xw/xs/xl/xh yarı enler (xs: omuzun içe payı); T orta siluet; ts omuzun t'si; yan: [[0..1, içe pay]] yan kavis;
   g: [a, b] yan cam eğimi; kab: [arka, ön] kabin; tv: [[z, z] arka, [z, z] ön] tavan kenarı geçişleri, ed: [direk, tavan] kenar düşüşü, d, c: kenar ve tavan bombesi; fl: kemer kabarması; yay(r): orta çizginin öne payı; kap(x, r): kaput, bagaj kabartısı */
export function govde(B, V) {
  const E = B.L / 2, NR = B.nose.r, TR = B.tail.r, bn = B.nose.blend, bt = B.tail.blend, C = { z: NaN }, F = {}, R = B.r + B.gap, wy = B.r + (B.archY || 0); for (const k of ['yb', 'ys', 'yl', 'yh', 'xw', 'xs', 'xl', 'xh', 'T']) F[k] = crv(V[k]); const yan = crv(V.yan), ts = V.ts, [ga, gb] = V.g, [oa, ob] = V.om; let W = null;
  const kes = z => { if (z === C.z) return C; W ??= warp(B, -E + TR, E - NR, V.keys); C.z = z; const r = C.r = W(z); for (const k in F) C[k] = F[k](r); C.on = r > 0; C.cam = r < V.kab[1]; C.k = !C.cam ? 0 : sm(V.dus ?? .0, .14, C.T - C.yl - .02); const q = V.tv, rf = sm(q[0][0], q[0][1], r) * sm(q[1][1], q[1][0], r); C.dE = L_(V.ed[0], V.ed[1], rf); C.d = L_(.012, V.d, rf); C.c = V.c * rf; C.ye = Math.max(C.yl + .012, C.T - C.dE); C.b = V.yay(r); C.q = z > E - bn ? sm(E - bn, E, z) * NR : z < bt - E ? -sm(E - bt, E, -z) * TR : 0; return C; };
  return (z, t, p) => {
    const c = kes(z), r = c.r; let x, y;
    if (t <= ts) { const u = t / ts; y = L_(c.yb, c.ys, u); x = c.xw - yan(u) - (u > .8 ? c.xs * sm(.8, 1, u) : 0); }
    else if (t <= 1) { const v = (t - ts) / (1 - ts), X = c.xw - yan(1) - c.xs; x = X - (X - c.xl) * v * (oa + (1 - oa) * v); y = c.ys + (c.yl - c.ys) * v * (ob + (1 - ob) * v); }
    else {
      const u = Math.min(t, 2) - 1, w = Math.max(0, t - 2), xt = V.xT || 0; let X = 0, Y = 0, A = 0, H = 0;
      if (c.k < 1) { A = c.xh * (1 - w); H = c.yh; if (t <= 2) { A = L_(c.xl, c.xh, u); H = L_(c.yl, c.yh, 1 - (1 - u) ** 1.6); } else H = c.yh + (c.T - c.yh) * (1 - (1 - w) ** 2) + V.kap(A, r); }
      if (c.k > 0) { // kabin: bel basamağı, kavisli yan cam, tavan kenarı
        const x0 = c.xl - .01, G = h => x0 - ga * h - gb * h * h; if (t <= 2) { Y = u < .1 ? c.yl + .003 * u / .1 : L_(c.yl + .003, c.ye, (u - .1) / .9); X = u < .1 ? L_(c.xl, x0, u / .1) : G(Y - c.yl); }
        else { const xe = G(c.ye - c.yl), a = Math.min(w / .22, 1) * Math.PI / 2, v = Math.max(0, (w - .22) / .78), yt = c.T - c.c; X = w < .22 ? xe - c.d * (1 - Math.cos(a)) : (xe - c.d) * (1 - v); Y = c.ye + (yt - c.ye) * Math.sin(a) + c.c * (1 - (1 - v) ** 2); } }
      x = L_(A, X, c.k); y = L_(H, Y, c.k);
    }
    if (V.fl && t <= 1) for (const w of [B.zf, B.zr]) { const e = Math.hypot(r - w, y < wy ? (y - wy) * .7 : y - wy); if (e < R + V.fw) x += V.fl * sm(R + V.fw, R + .015, e); }
    p[0] = x; p[1] = y; p[2] = r - z + c.q + (t > 1.9 ? c.b * (1 - Math.min(1, x / .73) ** 2) * sm(1.9, 2.1, t) : 0); // q: çekirdeğin uç payı geri alınır
  };
}
// ---------- parça yardımcıları (K: car.js/kit) ----------
export const yay = (f, x0, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 * (1 - 2 * i / n); return [f(x), x]; });
export const mirX = P => [...P, ...P.slice().reverse().map(([x, y]) => [-x, y])];
export function alet(K) {
  const { F, THREE, raw, rings, rr, plate, add, box } = K, E = K.e, V3 = THREE.Vector3;
  const bar = (a, b, w, h) => { const A = new V3(...a), C = new V3(...b), g = new THREE.BoxGeometry(w, h, A.distanceTo(C)); return g.applyMatrix4(new THREE.Matrix4().lookAt(C, A, new V3(0, 1, 0)).setPosition(A.add(C).multiplyScalar(.5))); };
  const uc = (f, y) => { let a = 0, b = 2.2; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; F.S(f * E, m)[1] < y ? a = m : b = m; } return F.S(f * E, (a + b) / 2); }; // uç yüzün y yüksekliğindeki kenarı
  // gövde çevresi: önde (f=1) ya da arkada (-1) x0'dan köşeyi dönüp yanda z1'e; dönüş [x, z, nx, nz]
  const HZ = new Map(), cevre = (f, y, x0, z1, m = 1) => { // iki yan ve aynı yükseklikteki satırlar bir kez hesaplanır
    const an = f + '|' + y + '|' + x0 + '|' + z1 + '|' + m, hz = HZ.get(an); if (hz) return hz; const [xe, , ze] = uc(f, y), L = []; if (x0 < xe) for (const u of K.lod ? [0, .7, 1] : m > 1 ? [0, .2, .4, .57, .7, .8, .87, .93, .97, 1] : [0, .3, .55, .74, .86, .94, 1]) { const x = L_(x0, xe, u); L.push([x, u === 1 ? ze : F.face(f, x, y)]); }
    for (const u of K.lod ? [.3, 1] : [.08, .2, .38, .65, 1]) { const z = L_(ze, z1, u); L.push([F.sideX(z, y), z]); }
    const o = L.map(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return !i && !x0 ? [x, z, 0, f] : [x, z, -f * dz / l, f * dx / l]; }); HZ.set(an, o); return o;
  };
  // arch: tekerlek kemerinin y yüksekliğindeki kenarı
  const kem = (f, R) => y => (f > 0 ? K.B.zf : K.B.zr) + f * Math.sqrt(Math.max(.01, R * R - Math.max(0, y - K.B.r) ** 2));
  // şerit: satırlar [y, dışa pay, yükseklik (çevrenin alındığı)]; x0, z1 y'ye bağlı olabilir; uçları içe kapanır
  const serit = (s, f, Rw, x0, z1, m, kr = 1) => { // kr: payın yandaki oranı
    const P = [], I = []; let n = 0; for (const [y, o, yr = y] of Rw) { const L = cevre(f, yr, typeof x0 === 'function' ? x0(y) : x0, typeof z1 === 'function' ? z1(y) : z1, m), q = (e, D) => { const d = D > 0 ? D * L_(kr, 1, e[3] * e[3]) : D; P.push(s * (e[0] + e[2] * d), y, e[1] + e[3] * d); }, a = L[0], b = L[L.length - 1]; q(a, a[0] ? Math.min(o, -.008) : o); for (const e of L) q(e, o); q(b, Math.min(o, -.008)); n = L.length + 2; }
    for (let k = 1; k < Rw.length; k++) for (let i = 1; i < n; i++) { const a = (k - 1) * n + i - 1, b = a + n; s * f > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } return raw(P, I);
  };
  const kat = (y0, y1, o, b = .003) => [[y0, -.008], [y0 + b * .4, o - b], [y0 + b, o], [y1 - b, o], [y1 - b * .4, o - b], [y1, -.008]]; // düz lens ya da çıta kesiti
  // yanda düz pano: z0 > z1, satırlar [y, pay]; uç payları içe kapanır
  const pano = (s, zf, Rw, yr) => { const P = [], I = []; let n = 0; for (const [y, o] of Rw) { const zz = typeof zf === 'function' ? zf(y) : zf; n = zz.length + 2; const q = (z, d) => P.push(s * (F.sideX(z, yr ?? y) + d), y, z); q(zz[0], -.006); for (const z of zz) q(z, o); q(zz[zz.length - 1], -.006); } for (let k = 1; k < Rw.length; k++) for (let i = 1; i < n; i++) { const a = (k - 1) * n + i - 1, b = a + n; s > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } return raw(P, I); };
  // ayna gövdesi: köşeli elips; arkası düz
  const ayna = (x, y, z, w, h, d, k = .6, t = .1) => { const q = new THREE.SphereGeometry(1, K.lod ? 8 : 16, K.lod ? 5 : 10), p = q.attributes.position, g = v => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), f = p.getZ(i); p.setXYZ(i, g(a) * w * (1 - t * Math.max(0, f)), g(b) * h * .94 * (1 - t * Math.max(0, f)), f < 0 ? Math.max(f, -.3) * d : f * d); } q.computeVertexNormals(); return q.translate(x, y, z); };
  const back = (g, x, y, z) => g.rotateY(Math.PI).translate(x, y, z);
  const CH = [0xb9bec4, .22, .92], amblem = (r, put) => { add(put(plate(rr(r * 2, r * 1.4, r * .34, 0, 0, 3), .008, .003)), ...CH); add(put(plate(rr(r * 1.7, r * 1.1, r * .24, 0, 0, 2), .0092, .0015)), 0x15181d, .3, .3); add(put(plate([[-r * .6, -r * .3], [-r * .1, -r * .3], [r * .6, r * .3], [r * .1, r * .3]], .0108, .001)), ...CH); }; // nötr amblem: çerçevede eğik çubuk
  return { bar, uc, cevre, serit, kat, pano, ayna, back, amblem, kem, CH, lens: (s, f, x0, z1, y0, y1, o = .008) => serit(s, f, kat(y0, y1, o), x0, z1) };
}
