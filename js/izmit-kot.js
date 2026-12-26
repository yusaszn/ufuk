// İzmit yol kotları: kavşak sahanlığı, sokaklarda düşey kurp, parça ucu eğimi (izmit.js build içinden çağrılır)
import { clamp } from './util.js';
import { olcu } from './izmit-yol.js';
const ST = 8;

// Yan sokak ana yola eğimle girince asfaltı ana yolun şeridine kama gibi taşıyordu: ana yolun kenarına kadar düz sahanlık (en çok %4), eğim ondan sonra başlar.
// Veri okunur okunmaz çalışır: yeni düğüm ekler; çizim, fizik, arazi ve trafik aynı düğümleri kullanır. d.sh[düğüm] = 1 sahanlık
export function sahanlik(d) {
  const { ways, ref, X, Z, Y } = d, N = X.length, M = ref.length, dg = new Uint8Array(N), yer = new Uint32Array(N + 1), wy = new Uint32Array(M);
  for (const w of ways) for (let k = 0; k < w.n; k++) { wy[w.a + k] = w.i; if (w.c < 8 && !w.tn) { dg[ref[w.a + k]] += (k > 0) + (k < w.n - 1); yer[ref[w.a + k] + 1]++; } }
  for (let i = 0; i < N; i++) yer[i + 1] += yer[i]; const L0 = new Uint32Array(yer[N]), p = yer.slice(); for (const w of ways) if (w.c < 8 && !w.tn) for (let k = 0; k < w.n; k++) L0[p[ref[w.a + k]]++] = w.a + k;
  const is = new Map(), sh = [], koy = []; let say = 0;
  for (let n = 0; n < N; n++) { if (dg[n] < 3) continue; const A = []; for (let e = yer[n]; e < yer[n + 1]; e++) { const q = L0[e], w = ways[wy[q]]; for (const s of [-1, 1]) { const k = q - w.a + s; if (k < 0 || k >= w.n) continue; const m = ref[q + s], x = X[m] - X[n], z = Z[m] - Z[n], l = Math.hypot(x, z); if (l > .5) A.push({ w, q, s, m, l, x: x / l, z: z / l, g: (Y[m] - Y[n]) / l, hw: olcu(w) }); } }
    let P = null, bs = 99; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const c = A[i].x * A[j].x + A[i].z * A[j].z; if (c > -.82) continue; const v = Math.max(A[i].w.c, A[j].w.c) + (1 + c) * 2 + (A[i].w === A[j].w ? 0 : .3); if (v < bs) { bs = v; P = [A[i], A[j]]; } }
    if (!P) continue; const an = P[0], hM = Math.max(P[0].hw, P[1].hw), cM = Math.max(P[0].w.c, P[1].w.c);
    for (const a of A) { if (a === P[0] || a === P[1] || a.w.c < 4 || a.w.c < cM || a.w.br || a.w.link || Math.abs(a.g) < .045) continue; const sn = Math.abs(a.x * an.z - a.z * an.x), cs = Math.abs(a.x * an.x + a.z * an.z); if (sn < .4) continue;
      const D = clamp((hM + a.hw * cs) / sn + 2.3, 4.5, 13), q = a.s > 0 ? a.q : a.q - 1, o = is.get(q) || is.set(q, [null, null]).get(q); o[a.s > 0 ? 0 : 1] = { D, a, n }; } }
  const ek = new Map(), YX = [], YZ = [], YY = [], SH = [];
  for (const [q, [A, B]] of is) { const a = ref[q], b = ref[q + 1], L = Math.hypot(X[b] - X[a], Z[b] - Z[a]), dA = A ? A.D : 0, dB = B ? B.D : 0, R = []; if (A && B && L < dA + dB + 5) continue;
    const g = (Y[b] - Y[a]) / L; let ga = Math.sign(g) * Math.min(.035, Math.abs(g)), r = L - dA - dB;
    if (r < 4) { const S = A || B, m = A ? b : a, u = A ? a : b; if (dg[m] === 2 && L > 3 && !koy[m]) { const y = Y[u] + clamp(Y[m] - Y[u], -.045 * L, .045 * L); Y[m] += clamp(y - Y[m], -.9, .9); koy[m] = 1; SH.push(m); say++; } continue; }
    const kal = ga => (Y[b] - Y[a] - ga * (dA + dB)) / r; let gr = kal(ga); if (Math.abs(gr) > .23) { ga = Math.sign(g) * Math.min(Math.abs(g), Math.max(.035, (Math.abs(Y[b] - Y[a]) - .23 * r) / (dA + dB))); gr = kal(ga); }
    const nk = (s, y, f) => { const t = s / L; YX.push(X[a] + (X[b] - X[a]) * t); YZ.push(Z[a] + (Z[b] - Z[a]) * t); YY.push(y); R.push(N + YX.length - 1); if (f) SH.push(N + YX.length - 1); }, iki = Math.abs(gr - ga) > .07, e = Math.min(5.5, (r - 2) / (A && B ? 3 : 2)); // eğim iki adımda artar
    const eg = iki && e > 2.5 ? (gr * r) / (r - e * ((A ? .5 : 0) + (B ? .5 : 0)) || 1) : gr; let yA = Y[a] + ga * dA, yB = Y[b] - ga * dB;
    if (A) { nk(dA, yA, 1); if (iki && e > 2.5) nk(dA + e, yA + (ga * .0 + eg * .5) * e, 0); } if (B) { if (iki && e > 2.5) nk(L - dB - e, yB - eg * .5 * e, 0); nk(L - dB, yB, 1); } ek.set(q, R); say++; }
  if (YX.length) { const birles = (T, E) => { const r = new T.constructor(T.length + E.length); r.set(T); r.set(E, T.length); return r; }; d.X = birles(X, YX); d.Z = birles(Z, YZ); d.Y = birles(Y, YY); const nr = new Uint32Array(M + YX.length); let o = 0; for (const w of ways) { const a = w.a, n = w.n; w.a = o; for (let k = 0; k < n; k++) { nr[o++] = ref[a + k]; const E = k < n - 1 && ek.get(a + k); if (E) for (const i of E) nr[o++] = i; } w.n = o - w.a; } d.ref = nr; }
  const f = d.sh = new Uint8Array(d.X.length); for (const i of SH) f[i] = 1; return [say, YX.length];
}

// Sokaklarda düşey kurp ve kot birliği: eğimi birden değişen yerler komşularıyla yumuşatılır, asfaltı iç içe geçen yollar aynı kota çekilir (ana yol, köprü ve ray yerinde kalır)
export function kurp(W) {
  const { S, C, K, G, sa, sb, sw, ns, cs, ce, d } = W, { X, Z, Y, ways } = d, N = X.length, Y0 = Y.slice(), ilk = new Int32Array(N).fill(-1), iki = new Int32Array(N).fill(-1), dg = new Uint8Array(N), sert = new Uint8Array(N), len = q => Math.sqrt(1 / S[q * ST + 4]);
  for (let q = 0; q < ns; q++) { const c = C[q]; if (c < 12 && (c < 5 || c > 9 || K[q] || ways[sw[q]].br || ways[sw[q]].tn || ways[sw[q]].link)) sert[sa[q]] = sert[sb[q]] = 1; if (c < 8 && !K[q]) { const a = sa[q], b = sb[q]; dg[a]++; dg[b]++; if (ilk[a] < 0) ilk[a] = q; else iki[a] = q; if (ilk[b] < 0) ilk[b] = q; else iki[b] = q; } }
  // bir-iki metrelik parçada kalmış kot basamağı: iki ucu ortada buluşturulur
  for (let g = 0; g < 6; g++) for (let q = 0; q < ns; q++) { if (C[q] > 7 || K[q]) continue; const l = len(q); if (l > (C[q] < 5 ? 14 : 5)) continue; const a = sa[q], b = sb[q], y = Y[b] - Y[a], m = (C[q] < 5 ? l < 5 ? .08 : .12 : .15) * l, e = y > m ? y - m : y < -m ? y + m : 0; if (Math.abs(e) < .02 || Math.abs(y) > 2) continue; Y[a] += e / 2; Y[b] -= e / 2; }
  const LIM = [0, 0, 0, 0, 0, .05, .06, .08], akt = new Uint8Array(N), S0 = [], T = [], U = [], P = [], ek = n => { if (!akt[n]) { akt[n] = 1; S0.push(n); } }, kar = (n, q) => sa[q] === n ? sb[q] : sa[q];
  for (let n = 0; n < N; n++) { if (dg[n] !== 2 || Math.max(C[ilk[n]], C[iki[n]]) < 5) continue; const p = ilk[n], q = iki[n], v = (Y[kar(n, q)] - Y[n]) / len(q) - (Y[n] - Y[kar(n, p)]) / len(p); if (v > LIM[Math.max(C[p], C[q])] || -v > LIM[Math.max(C[p], C[q])]) ek(n); }
  // iç içe geçen yollar: eksenler arası uzaklığa göre izin verilen kot farkı
  for (let n = 0; n < N; n++) { const p = ilk[n]; if (p < 0 || sert[n] && C[p] > 4) continue; const ana = C[p] < 5; const x = X[n], z = Z[n], o = p * ST, r = iki[n] >= 0 && dg[n] === 2 ? iki[n] : p, l = 1 / len(p), h = S[o + 7], ux = S[o + 2] * l, uz = S[o + 3] * l, c = clamp((z - W.z0) / 16 | 0, 0, W.gz - 1) * W.gx + clamp((x - W.x0) / 16 | 0, 0, W.gx - 1), lr = 1 / len(r), vx = S[r * ST + 2] * lr, vz = S[r * ST + 3] * lr;
    for (let e = cs[c]; e < cs[c + 1]; e++) { const j = ce[e]; if (sa[j] === n || sb[j] === n || ana && (C[j] < 5 || K[j] || C[j] > 7)) continue; if (K[j] || C[j] > 9) { const b = j * ST, t = clamp(((x - S[b]) * S[b + 2] + (z - S[b + 1]) * S[b + 3]) * S[b + 4], 0, 1); if (Math.hypot(x - S[b] - t * S[b + 2], z - S[b + 1] - t * S[b + 3]) < S[b + 7] + h + 1.5) sert[n] = 1; continue; } if (C[j] > 7) continue;
      const b = j * ST, t = clamp(((x - S[b]) * S[b + 2] + (z - S[b + 1]) * S[b + 3]) * S[b + 4], 0, 1), ex = x - S[b] - t * S[b + 2], ez = z - S[b + 1] - t * S[b + 3], D = Math.sqrt(ex * ex + ez * ez), H = h + S[b + 7]; if (D >= H || D < .3) continue; if (Math.abs(ex * ux + ez * uz) > .55 * D || Math.abs(ex * vx + ez * vz) > .55 * D) continue; const dy = Y[n] - S[b + 5] - t * S[b + 6], m = .03 + .11 * Math.max(0, D - .35 * H); if (Math.abs(dy) > 2.6) { if (!ana) sert[n] = 1; continue; } P.push(n, sa[j], sb[j], t, m); if (Math.abs(dy) > m) { ek(n); ek(sa[j]); ek(sb[j]); } } }
  if (!S0.length) return 0; for (let h = 0, i0 = 0; h < 3; h++) { const i1 = S0.length; for (; i0 < i1; i0++) for (const q of [ilk[S0[i0]], iki[S0[i0]]]) if (q >= 0) ek(kar(S0[i0], q)); }
  const gr = new Uint8Array(ns); for (const n of S0) { if (dg[n] === 2) { const p = ilk[n], q = iki[n], lp = len(p), lq = len(q), e = LIM[Math.max(C[p], C[q])]; if (e && lp > .8 && lq > .8) T.push(kar(n, p), n, kar(n, q), 1 / lp, 1 / lq, e); } for (const q of [ilk[n], iki[n]]) if (q >= 0 && !gr[q] && C[q] > 4) { gr[q] = 1; const l = len(q); U.push(sa[q], sb[q], Math.max(.175, Math.min(.23, Math.abs(S[q * ST + 6]) / l)) * l); } }
  const Q = []; for (let i = 0; i < P.length; i += 5) if (akt[P[i]] || akt[P[i + 1]] || akt[P[i + 2]]) Q.push(P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4]);
  const ts = Float64Array.from(T), us = Float64Array.from(U), ps = Float64Array.from(Q), ag = new Float32Array(N), lm = new Float32Array(N), sh = d.sh; for (const n of S0) { ag[n] = sert[n] ? 0 : sh && sh[n] ? .2 : 1; lm[n] = sh && sh[n] ? .5 : 1.8; } const it = (n, v) => { if (ag[n]) { const y = Y[n] + v * ag[n], a = Y0[n] - lm[n], b = Y0[n] + lm[n]; Y[n] = y < a ? a : y > b ? b : y; } };
  for (let k = 0; k < 60; k++) {
    for (let i = 0; i < ts.length; i += 6) { const a = ts[i], n = ts[i + 1], b = ts[i + 2], p = ts[i + 3], r = ts[i + 4], v = (Y[b] - Y[n]) * r - (Y[n] - Y[a]) * p, e = ts[i + 5]; if (v <= e && v >= -e) continue; const h = p + r, w = ag[a] * p * p + ag[b] * r * r + ag[n] * h * h; if (!w) continue; const y = (v > 0 ? v - e : v + e) / w; it(n, y * h); it(a, -y * p); it(b, -y * r); }
    for (let i = 0; i < ps.length; i += 5) { const n = ps[i], a = ps[i + 1], b = ps[i + 2], t = ps[i + 3], u = 1 - t, v = Y[n] - Y[a] * u - Y[b] * t, m = ps[i + 4]; if (v <= m && v >= -m) continue; const w = ag[n] + ag[a] * u * u + ag[b] * t * t; if (w < 1e-3) continue; const y = (v > 0 ? v - m : v + m) / w * .8; it(n, -y); it(a, y * u); it(b, y * t); }
    for (let i = 0; i < us.length; i += 3) { const a = us[i], b = us[i + 1], m = us[i + 2], y = Y[b] - Y[a], e = y > m ? y - m : y < -m ? y + m : 0; if (e) { const g = ag[a] + ag[b]; if (!g) continue; const s = e / g; it(a, s); it(b, -s); } } }
  let nd = 0; for (const n of S0) if (Math.abs(Y[n] - Y0[n]) > .005) nd++; for (let q = 0; q < ns; q++) { const a = sa[q], b = sb[q], o = q * ST; if (Y[a] === Y0[a] && Y[b] === Y0[b]) continue; const l = len(q), dy = Y[b] - Y[a]; S[o + 5] = Y[a]; S[o + 6] = dy; G[q * 2] = clamp(dy / l, -.2, .2) * l; G[q * 2 + 1] = dy * S[o + 4]; } return [S0.length, nd, P.length / 5];
}

// Parça ucundan sonraki eğim: süren yolun eğimi. (Eskiden parça kendi eğimiyle uzuyordu, her kırıkta iki yanda tümsek oluyordu.) W.GU[2q] = baş, [2q+1] = son
export function uzanti(W) {
  const { S, C, K, sa, sb, ns, d } = W, N = d.X.length, U = W.GU = new Float32Array(ns * 2), st = new Uint32Array(N + 2); for (let q = 0; q < ns; q++) if (C[q] < 12) { st[sa[q] + 2]++; st[sb[q] + 2]++; } for (let i = 2; i < N + 2; i++) st[i] += st[i - 1]; const to = new Uint32Array(st[N + 1]); for (let q = 0; q < ns; q++) if (C[q] < 12) { to[st[sa[q] + 1]++] = q; to[st[sb[q] + 1]++] = q; }
  for (let q = 0; q < ns; q++) { if (C[q] > 11) continue; const o = q * ST, il = Math.sqrt(S[o + 4]), l = 1 / il, ux = S[o + 2] * il, uz = S[o + 3] * il, g0 = S[o + 6] * il; for (let e = 0; e < 2; e++) { const n = e ? sb[q] : sa[q]; let b = -2, g = g0, k = 0; for (let i = st[n]; i < st[n + 1]; i++) { const r = to[i]; if (r === q) continue; k++; const p = r * ST, s = (sa[r] === n) === (e === 1) ? 1 : -1, jl = Math.sqrt(S[p + 4]), v = (S[p + 2] * ux + S[p + 3] * uz) * jl * s - Math.max(0, C[r] - C[q]) * .12; if (v > b) { b = v; g = S[p + 6] * jl * s; } }
      if (k && b < .6) g = k > 1 ? 0 : g * Math.max(0, b); U[q * 2 + e] = clamp(g, -.2, .2) * l; } }
}

// Kavşakta kimin yüzeyi geçer: küçük sayı baskın (sınıf, bağlantı kolu, yan sokak). Yan sokak kavşaktan 14 m'ye kadar süren yola uyar
export function rutbe(W) {
  const { S, C, K, sa, sb, sw, ns, d } = W, N = d.X.length, R = W.rtb = new Uint8Array(ns), st = new Uint32Array(N + 2), ways = d.ways; for (let q = 0; q < ns; q++) { R[q] = C[q] * 4 + (ways[sw[q]].link ? 2 : 0); if (C[q] < 9) { st[sa[q] + 2]++; st[sb[q] + 2]++; } } for (let i = 2; i < N + 2; i++) st[i] += st[i - 1]; const to = new Uint32Array(st[N + 1]); for (let q = 0; q < ns; q++) if (C[q] < 9) { to[st[sa[q] + 1]++] = q; to[st[sb[q] + 1]++] = q; }
  for (let n = 0; n < N; n++) { const e0 = st[n], e1 = st[n + 1]; if (e1 - e0 < 3) continue; let a = -1, b = -1, bs = 99; for (let i = e0; i < e1; i++) for (let j = i + 1; j < e1; j++) { const p = to[i], r = to[j], x = p * ST, y = r * ST, c = (S[x + 2] * S[y + 2] + S[x + 3] * S[y + 3]) * Math.sqrt(S[x + 4] * S[y + 4]) * ((sa[p] === n) === (sa[r] === n) ? 1 : -1); if (c > -.8) continue; const v = Math.max(C[p], C[r]) + (1 + c) * 2 + (sw[p] === sw[r] ? 0 : .3); if (v < bs) { bs = v; a = p; b = r; } }
    if (a < 0) continue; const cm = Math.max(C[a], C[b]); for (let i = e0; i < e1; i++) { let q = to[i], m = n, L = 0; if (q === a || q === b || C[q] < cm) continue; for (let g = 0; g < 5; g++) { R[q] |= 1; L += 1 / Math.sqrt(S[q * ST + 4]); m = sa[q] === m ? sb[q] : sa[q]; if (L > 12 || st[m + 1] - st[m] !== 2) break; q = to[st[m]] === q ? to[st[m] + 1] : to[st[m]]; } } }
}
