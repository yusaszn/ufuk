/* ARABA HASARI: çarpınca sac ezilir, boya sıyrılır, cam çatlar, far söner, tampon sarkar ya da düşer. Çizim yanı js/hasar-gl.js.
   Akış: physics.js CARP.f(araç, x, z, nx, nz, hız, öbürü, y) → sıraya girer → aynı karede vur(): en çok 8 göçük + parça bilgisi → uygula(): arabanın sayıları.
   Kayıt: KAR.depo('hasar') = { s: 0 tam | 1 az | 2 kapalı, a: { araba: kod } }   kod: 4 harf bayrak + göçük başına 4 harf (en çok 36). Ağda p.hs aynı kod.
   KAR.hasar: yuzde(id?)  ucret(id?, k)  onar(id?)  sifir() (yola dön: kaba düzeltme)  dugme(kutu, id, s) (modifiyeci)  vur(x, z, hız, tür) deneme
   Yarışta yalnız görünüş; öbür zamanlarda ağır hasar çekişi en çok %14 düşürür. Araba hiçbir zaman yürüyemez hâle gelmez. */
import { THREE, std } from './gfx.js';
import { KAR } from './kariyer.js';
import { CARP } from './physics.js';
import { HN, catlak } from './hasar-gl.js';
import * as FY from './fiyat.js';
const { sin, cos, abs, min, max, hypot, atan2, round, floor, sqrt, PI, random: R01 } = Math, kis = (v, a, b) => v < a ? a : v > b ? b : v, V4 = () => new THREE.Vector4();
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', KOD = /^(?:[\w-]{4}){1,9}$/, sayi = s => { let n = 0; for (const c of s) n = n * 64 + A64.indexOf(c); return n; }, harf = n => { let s = ''; for (let i = 0; i < 4; i++) { s = A64[n % 64] + s; n = floor(n / 64); } return s; };
let C = null, G0 = null;

// ---------- hasar bilgisi ve kodu ----------
// göçük { a: içe yön (0..63, 5.6 derece), t: yanal yer, k: 0 araba 1 duvar 2 direk 3 tavan, c: derinlik (eksi: çizik), w: yarı en }
// bayrak: L kırık lamba (1 ön sol, 2 ön sağ, 4 arka sol, 8 arka sağ), W ön cam 0..2, S sol cam, T sağ cam, R arka cam, O ön tampon 0..2, o yanı, B arka tampon, b yanı, P ön plaka 0..3, Q arka plaka
const ALAN = [['L', 16], ['W', 3], ['S', 2], ['T', 2], ['R', 2], ['O', 3], ['o', 2], ['B', 3], ['b', 2], ['P', 4], ['Q', 4], ['N', 32]];
export const yeni = () => ({ d: [], L: 0, W: 0, S: 0, T: 0, R: 0, O: 0, o: 0, B: 0, b: 0, P: 0, Q: 0, N: floor(R01() * 32) });
const bos = H => !H || !H.d.length && !H.L && !H.W && !H.O && !H.B && !H.S && !H.T && !H.R;
const cK = c => c < 0 ? kis(round((-c - .03) / .025), 0, 3) : kis(round((c - .02) / .0145), 0, 27) + 4, cA = k => k < 4 ? -(.03 + k * .025) : .02 + (k - 4) * .0145;
export function kodla(H) { if (bos(H)) return ''; let n = 0; for (const [k, m] of ALAN) n = n * m + kis(H[k] | 0, 0, m - 1); let s = harf(n); for (const d of H.d.slice(0, HN)) s += harf(((((d.a & 63) * 128 + kis(round(d.t / .066) + 64, 0, 127)) * 4 + d.k) * 32 + cK(d.c)) * 16 + kis(round((d.w - .06) / .075), 0, 15)); return s; }
export function coz(s) { const H = yeni(); H.N = 0; if (typeof s !== 'string' || !KOD.test(s)) return H; let n = sayi(s.slice(0, 4)); for (let i = ALAN.length - 1; i >= 0; i--) { const [k, m] = ALAN[i]; H[k] = n % m; n = floor(n / m); } for (let i = 4; i < s.length; i += 4) { let q = sayi(s.slice(i, i + 4)); const w = q % 16; q = floor(q / 16); const c = q % 32; q = floor(q / 32); const k = q % 4; q = floor(q / 4); H.d.push({ a: floor(q / 128) & 63, t: (q % 128 - 64) * .066, k, c: cA(c), w: .06 + w * .075 }); } return H; }
export const yuzdeH = H => { if (bos(H)) return 0; let s = 0; for (const d of H.d) s += d.c > 0 ? d.c * (d.k === 2 ? .75 : 1) * 95 : 1.2; let l = 0; for (let i = 0; i < 4; i++) l += H.L >> i & 1; return kis(round(s + l * 4 + H.W * 5 + (H.S + H.T + H.R) * 4 + (H.O + H.B) * 5), 1, 100); };

// ---------- gövdenin dış hattı: model başına bir kez okunur ----------
const NX = 9, NZ = 33;
function bil(M) {
  if (M._hs) return M._hs; const B = M.B, F = M.F, agir = !!B.truck, y0 = agir ? .45 : .25, y1 = agir ? 1.7 : .82; let W = .5, za = 0, zb = 0; const L = (M.body ? [M.body] : [M.paint, M.trim]).filter(g => g?.getAttribute?.('position')).map(g => g.getAttribute('position'));
  for (const p of L) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0 || y > y1) continue; const x = abs(p.getX(i)), z = p.getZ(i); if (x > W) W = x; if (z > za) za = z; if (z < zb) zb = z; } if (!za) { za = B.L / 2; zb = -B.L / 2; }
  const on = new Float32Array(NX).fill(-99), ar = new Float32Array(NX).fill(99), yn = new Float32Array(NZ), X = i => i / (NX - 1) * W, Z = j => zb + (za - zb) * j / (NZ - 1);
  for (const p of L) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0 || y > y1) continue; const x = abs(p.getX(i)), z = p.getZ(i), a = min(NX - 1, round(x / W * (NX - 1))), b = kis(round((z - zb) / (za - zb) * (NZ - 1)), 0, NZ - 1); if (z > on[a]) on[a] = z; if (z < ar[a]) ar[a] = z; if (x > yn[b]) yn[b] = x; }
  for (let i = 1; i < NX; i++) { if (on[i] < za - 1.1) on[i] = i > NX - 2 ? on[i - 1] - .2 : on[i - 1]; if (ar[i] > zb + 1.1) ar[i] = i > NX - 2 ? ar[i - 1] + .2 : ar[i - 1]; } if (on[0] < za - 1.1) on[0] = za; if (ar[0] > zb + 1.1) ar[0] = zb; for (let j = 0; j < NZ; j++) if (yn[j] < W * .45) yn[j] = max(yn[j - 1] || 0, yn[j + 1] || 0, W * .6);
  const P = []; for (let i = NX - 1; i >= 0; i--) for (const s of i ? [1, -1] : [1]) P.push(s * X(i), on[i], s * X(i), ar[i]); for (let j = 0; j < NZ; j++) P.push(yn[j], Z(j), -yn[j], Z(j));
  const b = M._hs = { P, W, za, zb, agir, zf: B.zf, zr: B.zr, r: B.r || .33, tav: B.H || 1.4 };
  // kaput, bel, tampon bölgesi
  if (F?.top && B.ws && !agir) { const kz = B.ws[1]; b.hk = [min(F.top(kz), F.top(za - .4), F.top(za - .7)) - .03, kz, B.rwz && B.rwz[0] - zb > .35 ? B.rwz[0] : -99, F.belt(0)]; const zo = (F.R || b.r + .06) + .05, y = f => min(.6, f + .37); b.hr = [B.zf + zo, y(F.bot(za - .1)), B.zr - zo, y(F.bot(zb + .1))]; if (za - b.hr[0] < .12) b.hr[0] = za - .12; if (b.hr[2] - zb < .12) b.hr[2] = zb + .12; b.cam = (F.top(B.ws[0]) + F.top(kz)) / 2; b.tav = F.top((B.ws[0] + (B.rwz?.[1] ?? -1)) / 2); }
  else { b.hk = [99, 0, -99, F?.belt ? F.belt(0) : 9]; b.hr = null; b.cam = 1.9; b.tav = agir ? 2.9 : 1.5; }
  // tampon ayrı koyu parçaysa düşen de koyu olur
  b.koyu = [0, 1].map(i => { if (!b.hr || !M.trim) return 0; const p = M.trim.getAttribute('position'); let n = 0; for (let k = 0; k < p.count; k++) { const y = p.getY(k), z = p.getZ(k), x = abs(p.getX(k)); if (y > .34 && y < b.hr[i ? 3 : 1] && x > W * .78 && x < W * .97 && (i ? z < ar[NX - 2] + .05 : z > on[NX - 2] - .05)) n++; } return n > 16 ? 1 : 0; });
  return b;
}
// yöne göre en dıştaki, yanal yeri uyan nokta
function yuzey(b, ux, uz, t) { let e = 1e9, x = 0, z = 0; const P = b.P; for (let i = 0; i < P.length; i += 2) { const q = P[i] * ux + P[i + 1] * uz + .5 * abs(P[i + 1] * ux - P[i] * uz - t); if (q < e) { e = q; x = P[i]; z = P[i + 1]; } } return [x, z]; }

// ---------- arabaya yaz ----------
export function uygula(v, H) { // v: CarView
  const D = v?.m?.dirt; if (!D?.uHn) return; const s = ayar(), b = bil(v.M), az = s === 1, yok = s === 2 || bos(H); v._hsr = H; if (yok && !v._hsA) return;
  const Q = v._hsA ||= [Array.from({ length: HN }, V4), Array.from({ length: HN }, V4)]; D.uHa.value = Q[0]; D.uHb.value = Q[1]; const n = D.uHn.value, F = yok ? yeni() : H; let k = 0;
  if (!yok) for (const d of H.d) { if (k >= HN) break; const a = Q[0][k], c = Q[1][k++], ex = b.agir ? .3 : 0; if (d.k === 3) { a.set((d.a / 63 * 2 - 1) * .7, b.tav + .01, d.t, az ? d.c * .5 : d.c); c.set(0, 0, .45, .5); continue; } const ux = sin(d.a * PI / 32), uz = cos(d.a * PI / 32), [x, z] = yuzey(b, ux, uz, d.t); a.set(x, (d.k ? .58 : .52) + ex, z, az && d.c > 0 ? d.c * .5 : d.c); c.set(ux, uz, d.w, d.k === 2 ? .85 : d.k ? (abs(ux) > .8 ? .3 : .5) : .2 + ex); }
  n.set(k, 0, b.W, 0); D.uHk.value.set(...b.hk); if (b.hr) D.uHr.value.set(...b.hr); const O = az ? 0 : F.O, B = az ? 0 : F.B, ac = (y, h) => min(.15, max(.03, h - .13) / (1.72 * b.W)); D.uHt.value.set(O === 2 ? 9 : O ? ac(0, b.hr?.[1] - .35 || .2) : 0, F.o ? 1 : -1, B === 2 ? 9 : B ? ac(0, b.hr?.[3] - .35 || .2) : 0, F.b ? 1 : -1);
  D.uHc.value.set(az ? min(1, F.W) : F.W, F.S, F.T, F.R); const nn = F.N / 31, on = F.d.find(d => cos(d.a * PI / 32) < -.4); D.uHm.value.set((on ? kis(-on.t * -1, -.5, .5) : (nn - .5) * .8) * .7, b.cam - .04 + .1 * nn, nn * 7.3 + .13, 0); D.uHf.value.set(F.L & 1, F.L >> 1 & 1, F.L >> 2 & 1, F.L >> 3 & 1);
  if (v.M.plate && !v._hsP) { const p = v.M.plate.getAttribute('position'); let f = [0, 0], r = [0, 0]; for (let i = 0; i < p.count; i++) { const q = p.getZ(i) > 0 ? f : r; q[0] += p.getY(i); q[1]++; } v._hsP = [f[1] ? f[0] / f[1] : 9, r[1] ? r[0] / r[1] : 9]; } const PA = [0, .35, .8, 1.25]; D.uHp.value.set(PA[az ? 0 : F.P], PA[az ? 0 : F.Q], ...(v._hsP || [9, 9]));
  { const a = D.uHt.value, c = D.uHp.value; v._hsS = a.x + a.z + c.x + c.y > 0 ? [a.x, a.z, c.x, c.y] : null; } v.hsrFar = [1, .62, .62, .4][F.L & 3]; kiris(v, b, O === 2, B === 2);
}
// düşen tamponun ardındaki çelik kiriş ve radyatör
// sarkan parça yolda titrer
function sallan(g, P) { const S = g._hsS, D = g.m.dirt, k = min(1, P.speed / 14), t = performance.now() / 1000; D.uHt.value.x = S[0] > 1 ? 9 : S[0] * (1 + .3 * k * sin(t * 19)); D.uHt.value.z = S[1] > 1 ? 9 : S[1] * (1 + .3 * k * sin(t * 17 + 2)); D.uHp.value.x = S[2] * (1 + .22 * k * sin(t * 23)); D.uHp.value.y = S[3] * (1 + .22 * k * sin(t * 21 + 1)); }
let mKir = null, gKir = null; const kutuG = L => { const P = [], N = [], K = [], I = []; for (const [x, y, z, a, b, c, r] of L) for (const [u, v, n] of [[[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]]]) { const o = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * (n[0] + u[0] * s + v[0] * t), y + b * (n[1] + u[1] * s + v[1] * t), z + c * (n[2] + u[2] * s + v[2] * t)); N.push(...n); K.push(r, r, r * 1.03); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; };
const kirM = () => mKir ||= std({ vertexColors: true, roughness: .6, metalness: .4 }, null, 'hsrkir');
function kiris(v, b, on, ar) {
  const K = v._hsK ||= [null, null]; [on, ar].forEach((a, i) => { if (!a) { K[i]?.removeFromParent(); K[i] = null; return; } if (K[i]) return; gKir ||= kutuG([[0, .0, 0, .66, .042, .022, .13], [.46, .0, -.1, .04, .04, .1, .09], [-.46, .0, -.1, .04, .04, .1, .09], [0, .03, -.13, .78, .19, .012, .012], [0, -.13, -.08, .6, .016, .05, .03]]); const m = K[i] = new THREE.Mesh(gKir, kirM()), z = i ? b.zb : b.za; const c = (v._hsr?.d || []).reduce((q, d) => cos(d.a * PI / 32) * (i ? 1 : -1) > .4 ? max(q, d.c) : q, 0); m.position.set(0, .43, z + (i ? 1 : -1) * (.2 + c * .75)); m.rotation.y = i ? PI : 0; m.scale.x = b.W; m.receiveShadow = true; v.b.add(m); });
}

// ---------- çarpma ----------
const D_ = () => KAR.depo('hasar'), ayar = () => D_()?.s | 0, GEC = new Map(), kimlik = () => C.view()?.M.B.id;
const oku = id => { let H = GEC.get(id); if (!H) GEC.set(id, H = coz(D_()?.a?.[id])); return H; };
const yazK = (id, H) => { GEC.set(id, H); if (!KAR.var(id)) return; const o = D_(), k = kodla(H); if (k) o.a[id] = k; else delete o.a[id]; KAR.kaydet(); };
// H'ye yeni göçük işler; döner: { cam, lamba, tampon } bu vuruşta kırılanlar
function vur(H, b, o) { // o: { ux, uz, t, k, j (m/sn), kk }
  const K = { cam: 0, lamba: 0, tampon: 0 }, on = o.uz < -.55, ar = o.uz > .55, yan = abs(o.ux) > .8, sur = [0, 0]; let c = (o.j - 2.2) * .0215 * o.kk; if (b.agir) c *= .45;
  if (o.k === 3) { c = min(.13, c * .55); if (c < .02) return K; const e = H.d.find(d => d.k === 3); if (e) e.c = min(.15, hypot(e.c, c)); else H.d.push({ a: kis(round((kis(o.x / .7, -1, 1) + 1) * 31.5), 0, 63), t: kis(o.z, -1, .6), k: 3, c, w: .5 }); if (c > .045 && !H.W) { H.W = 1; K.cam = 1; } if (c > .08) { if (H.W < 2) K.cam = 1; H.W = 2; if (!H.S && R01() < .5) H.S = K.cam = 1; else if (!H.T) H.T = K.cam = 1; } return K; }
  const p = yuzey(b, o.ux, o.uz, o.t), tek = !on && !ar && min(abs(p[1] - b.zf), abs(p[1] - b.zr)) < b.r + .12, enc = on || ar ? min(.42, (on ? b.za - b.zf - b.r : b.zr - b.r - b.zb) * .92) : yan ? (tek ? .09 : o.k === 2 ? .24 : .17) : .26; c = min(c, enc); if (c < .02) c = -kis(.02 + (o.j - 1) * .035, .03, .105);
  // yakın göçükle birleş
  const a = ((round(atan2(o.ux, o.uz) * 32 / PI) % 64) + 64) % 64, da = (x, y) => { const q = abs(x - y); return min(q, 64 - q); }; let e = null, eu = 1e9; for (const d of H.d) if (d.k !== 3 && da(d.a, a) < 7) { const u = abs(d.t - o.t) + (d.c < 0) * .1; if (u < eu) { eu = u; e = d; } }
  if (e && eu < (o.k === 2 ? .2 : .42)) { if (c > 0) { const m = e.c > 0 ? e.c : 0; if (c > m * .8) { e.t = (e.t * m + o.t * c) / (m + c); e.k = max(e.k, o.k) === 2 && e.k !== o.k ? 1 : max(e.k, o.k); e.w = max(e.w, o.w); } e.c = min(enc, max(m, hypot(m, c * .85))); } else if (e.c < 0) e.c = max(-.105, e.c - .02); }
  else { if (H.d.length >= HN) { let i = 0; H.d.forEach((d, j) => { if (d.c < H.d[i].c) i = j; }); if (H.d[i].c < c) H.d.splice(i, 1); else if (e) e.c = min(enc, max(e.c, hypot(max(0, e.c), max(0, c) * .6))); } if (H.d.length < HN) H.d.push({ a, t: o.t, k: o.k, c, w: o.w }); }
  if (c < .02) return K; const T = c * (b.agir ? 2 : 1);
  // farlar ve stoplar: temasın yanal penceresine giriyorsa kırılır
  if (T > .05) for (let i = 0; i < 4; i++) { if (H.L >> i & 1) continue; const s = i & 1 ? -1 : 1, z = i < 2 ? b.za - .12 : b.zb + .1; if (i < 2 ? o.uz > .3 : o.uz < -.3) continue; const lt = z * o.ux - s * b.W * .74 * o.uz, d = s * b.W * .74 * o.ux + z * o.uz - p[0] * o.ux - p[1] * o.uz; if (abs(lt - o.t) < o.w + .26 && d < .25 + c) { H.L |= 1 << i; K.lamba |= 1 << i; } }
  if (on) { let q = 0; for (const d of H.d) if (d.c > 0 && cos(d.a * PI / 32) < -.4) q = max(q, d.c); if (q > .17 && H.W < 1) { H.W = 1; K.cam = 1; } if (q > .33 && H.W < 2) { H.W = 2; K.cam = 1; } }
  if (ar && c > .2 && !H.R) H.R = K.cam = 1; if (!on && !ar && c > (o.k === 2 ? .09 : .1) && abs(p[1]) < b.za * .62) { const q = o.ux < 0 ? 'S' : 'T'; if (!H[q]) H[q] = K.cam = 1; }
  if (b.hr && (on || ar)) { const f = on ? 'O' : 'B', g = on ? 'o' : 'b', yb = -o.t * (on ? 1 : -1), es = H[f]; if (c > .26 || es && c > .12) { H[f] = 2; if (es < 2) K.tampon = on ? 1 : 2; } else if (c > .11 && !es) { H[f] = 1; H[g] = p[0] > 0 ? 1 : 0; } if (c > .07 && R01() < .75) { const q = on ? 'P' : 'Q'; H[q] = max(H[q], 1 + floor(R01() * 3)); } }
  return K;
}

// ---------- sıraya al (fizik adımında), karede işle ----------
const SIRA = [], uzakMi = v => { for (const [, g] of C.ghosts) if (g.v === v) return true; return false; };
function carp(v, x, z, nx, nz, j, o, y) {
  if (!C || ayar() === 2 || SIRA.length > 24 || v.gitti) return; const f = v.fw; if (!f || !(j > 1.2)) return; const l = hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l, dx = x - v.pos.x, dz = z - v.pos.z, lx = dx * fz - dz * fx, lz = dx * fx + dz * fz; if (nx || nz) { SIRA.push({ v, x, z, y, j, o, ux: nx * fz - nz * fx, uz: nx * fx + nz * fz, lx, lz }); } else SIRA.push({ v, x, z, y, j, o, ux: 0, uz: 0, lx, lz, tav: 1 });
}
function tur(q) { // neye çarptı: [tür, yarı en, katsayı]
  const o = q.o, a = max(abs(q.ux), abs(q.uz)), duz = kis((a - .9) / .09, 0, 1); if (q.tav) return [3, .5, 1]; if (!o) return [1, .5, 1]; if (o.d?.m) return o.d.hy > 1 ? [2, .11, .5] : [0, .3, o.d.m > 55 ? .4 : .22];
  if (o.s?.m) return [0, .3 + .42 * duz, .78 * kis(sqrt(2 * o.s.m / (o.s.m + (q.v.s?.m || 1300))), .8, 1.3)]; if (o.rail) return [0, abs(q.ux) > .8 ? .9 : .34 + .3 * duz, .85]; if (o.t === 1 || o.r) return (o.r || .3) < .7 ? [2, .06 + (o.r || .2) * .7, 1.2] : [1, .4, 1]; return [1, abs(q.ux) > .8 ? .4 + .8 * duz : .3 + .55 * duz, 1];
}
function isle() {
  const t0 = performance.now(), L = SIRA.splice(0), S = new Map(); for (const q of L) { const a = S.get(q.v) || []; S.set(q.v, a); const e = a.find(k => k.tav === q.tav && k.ux * q.ux + k.uz * q.uz > .6); if (!e) a.push(q); else if (q.j > e.j) Object.assign(e, q); }
  for (const [v, a] of S) for (const q of a) {
    if (v._hsT && t0 - v._hsT < 350 && q.j < v._hsJ * 1.15) continue; const [k, w, kk] = tur(q); if (k === 0 && q.o?.tr === undefined && q.o?.d?.m && q.j < 4) continue; v._hsT = t0; v._hsJ = q.j; if (v.tr) { ornek(q, v); continue; }
    const g = v === C.P ? C.view() : v._gv; if (!g?.m || uzakMi(v)) continue; const ben = v === C.P, id = g.M.B.id, H = ben ? oku(id) : g._hsr || yeni(), b = bil(g.M), K = vur(H, b, { ux: q.ux, uz: q.uz, t: q.lz * q.ux - q.lx * q.uz, x: q.lx, z: q.lz, k, w, kk, j: q.j }); uygula(g, H); if (ben) { yazK(id, H); say(H); agT = t0; }
    etki(g, v, q, K, H, b);
  }
  for (const q of L) if (q.v === C.P && q.j > 2.6 && q.o && q.o.t === 0 && !q.o.rail && max(q.o.hx, q.o.hz) < 3.4) PRK = [q, 0]; OL.n++; const dt = performance.now() - t0; OL.son = dt; OL.en = max(OL.en, dt); OL.top += dt;
}
const OL = { n: 0, son: 0, en: 0, top: 0 }; // ölçüm: çarpma işleme süresi (ms)

// ---------- trafikteki ve park etmiş araçlar: örneklenmiş ağda araç başına bir göçük ----------
const TUR_ = /^(pcar1|ptrim|pboya1|phl|ptl)$/, ORN = []; let AGLAR = null, agZ = 0, PRK = null;
const aglar = () => { const t = performance.now(); if (AGLAR && t - agZ < 4000) return AGLAR; agZ = t; AGLAR = []; C.scene.traverse(o => { if (o.isInstancedMesh && !Array.isArray(o.material) && TUR_.test(o.material.customProgramCacheKey?.() || '')) AGLAR.push(o); }); return AGLAR; };
function bagla(m) { const G = m.geometry; if (G._hsA?.sahip === m) return G._hsA; if (!G.getAttribute('position')) return null; const g = new THREE.BufferGeometry(); g.index = G.index; for (const k in G.attributes) if (k !== 'hsA') g.setAttribute(k, G.attributes[k]); g.boundingSphere = G.boundingSphere; if (!G.boundingBox) G.computeBoundingBox(); g.boundingBox = G.boundingBox; const a = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hsA', a); a.sahip = m; g._hsA = a; g.userData = G.userData; m.geometry = g; return a; }
const bul = (m, x, z, r = .3) => { const a = m.instanceMatrix.array, e = m.matrixWorld.elements, n = min(m.count, m.instanceMatrix.count); let b = -1, d0 = r * r; for (let i = 0; i < n; i++) { const o = i * 16, X = a[o + 12] + e[12] - x, Z = a[o + 14] + e[14] - z, d = X * X + Z * Z; if (d < d0 && a[o] * a[o] + a[o + 2] * a[o + 2] > .01) { d0 = d; b = i; } } return b; };
function ekle(r) { const k = ORN.find(q => r.c ? q.c === r.c : !q.c && hypot(q.x - r.x, q.z - r.z) < .4); if (k) { if (r.p[2] > k.p[2]) k.p = r.p; k.t = r.t; k.yz = 1; return k; } ORN.push(r); if (ORN.length > (C.mob ? 6 : 12)) sil(ORN.shift()); return r; }
const sil = r => { for (const [m, i] of r.y || []) if (m.geometry._hsA && i >= 0) { m.geometry._hsA.array.fill(0, i * 4, i * 4 + 4); m.geometry._hsA.needsUpdate = true; } r.y = null; };
const derin = (j, kk = .8) => { const c = (j - 2) * .021 * kk; return ayar() === 1 ? c * .5 : c; };
function ornek(q, v) { const [, , kk] = tur(q), c = min(.3, derin(q.j, kk * 1.05)); if (c < .015) return; const L = v.s.L / 2, W = v.s.W / 2, u = abs(q.uz) >= abs(q.ux), x = u ? kis(q.lx, -W * .8, W * .8) : -Math.sign(q.ux) * W * .97, z = u ? -Math.sign(q.uz) * L * .985 : kis(q.lz, -L * .8, L * .8); { const p = [x, z, u ? c : min(c, .16), atan2(q.ux, q.uz)]; if (v.s.fl) { if (!v.s.moto && !(v.hsr?.[2] > p[2])) v.hsr = p; } /* trafik-kasa.js çizer */ else ekle({ c: v, p, t: performance.now(), y: null, yz: 1 }); } if (q.j > 5) kir(q, null, 6, 1); }
function park(q) { // duran kutuya çarpıldı: yanında park etmiş gerçek araç var mı
  const m4 = new THREE.Matrix4(); for (const m of aglar()) { if (m.material.customProgramCacheKey() !== 'pcar1' || !m.visible || !m.count) continue; const a = m.instanceMatrix.array, e = m.matrixWorld.elements, bb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox), n = min(m.count, m.instanceMatrix.count);
    for (let i = 0; i < n; i++) { const o = i * 16, X = a[o + 12] + e[12], Z = a[o + 14] + e[14], dx = q.x - X, dz = q.z - Z; if (dx * dx + dz * dz > 12) continue; const l = hypot(a[o + 8], a[o + 10]) || 1, s = a[o + 8] / l, c = a[o + 10] / l, lx = (dx * c - dz * s) / l, lz = (dx * s + dz * c) / l; if (abs(lx) > bb.max.x + .35 || abs(lz) > bb.max.z + .45) continue; const f = q.v.fw, wx = -(q.ux * f.z + q.uz * f.x), wz = -(q.uz * f.z - q.ux * f.x), ux = wx * c - wz * s, uz = wx * s + wz * c, u = abs(uz) >= abs(ux), d = min(.28, derin(q.j, .8)); if (d < .015) return; ekle({ x: X, z: Z, p: [u ? kis(lx, bb.min.x * .8, bb.max.x * .8) : -Math.sign(ux) * bb.max.x * .97, u ? -Math.sign(uz) * bb.max.z * .985 : kis(lz, bb.min.z * .8, bb.max.z * .8), u ? d : min(d, .16), atan2(ux, uz)], t: performance.now(), y: null, yz: 1 }); if (q.j > 5) kir(q, null, 6, 1); return; } }
}
function ornekKare() { // hangi sırada çiziliyorsa göçük onunla gider
  if (!ORN.length) return; const p = C.odak?.()?.pos || C.P.pos, T = C.traffic?.L, A = aglar(); for (let k = ORN.length - 1; k >= 0; k--) { const r = ORN[k], x = r.c ? r.c.pos.x : r.x, z = r.c ? r.c.pos.z : r.z; if (r.c && T && !T.includes(r.c) || hypot(x - p.x, z - p.z) > 170) { sil(r); ORN.splice(k, 1); continue; }
    const y = []; let ay = !!r.y && !r.yz; for (const m of A) { if (!m.count || !m.parent) continue; const i = bul(m, x, z); if (i < 0) continue; y.push([m, i]); if (ay && !r.y.some(q => q[0] === m && q[1] === i)) ay = false; } if (ay && y.length === r.y.length) continue; sil(r); r.y = y; r.yz = 0; for (const q of ORN) if (q !== r && q.y) q.yz = 1; for (const [m, i] of y) { const a = bagla(m); if (!a) continue; a.array.set(r.p, i * 4); a.needsUpdate = true; } }
}

// ---------- kırıklar, düşen tampon, duman ----------
let KI = null, TP = null, dumT = 0; const kiL = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), kR = new THREE.Color();
function kur3() {
  const n = C.mob ? 24 : 56, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.35, .5, 0, -.2, .1, .03, .5, -.35, .02, .3], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); KI = new THREE.InstancedMesh(g, std({ roughness: .22, metalness: .15, side: THREE.DoubleSide }, null, 'hsrkirik'), n); KI.setColorAt(0, kR.set(1, 1, 1)); KI.instanceColor.setUsage(THREE.DynamicDrawUsage); KI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); KI.count = 0; KI.visible = KI.frustumCulled = false; for (let i = 0; i < n; i++) kiL.push({ t: 0 });
  // düşen tampon: kıvrık kabuk, altı siyah dudak
  const P = [], K = [], I = [], NN = 18, H = [[.16, -.1, 1], [.17, -.01, 1], [.07, .045, 1], [.055, .03, .5], [-.02, .045, 1], [-.07, .04, .12], [-.15, .01, .08], [-.17, -.09, .08]]; for (let i = 0; i <= NN; i++) { const s = i / NN * 2 - 1, a = abs(s), k = max(0, a - .62) / .38, x = Math.sign(s) * (a - k * k * .13), z = -.1 * a * a - .5 * k * k; for (const [y, d, r] of H) { P.push(x, y * (1 - .12 * k), z + d * (1 - .6 * k)); K.push(r, r, r); } } for (let i = 0; i < NN; i++) for (let j = 0; j < H.length - 1; j++) { const a = i * H.length + j, b = a + H.length; I.push(a, a + 1, b, b, a + 1, b + 1); } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); t.setIndex(I); t.computeVertexNormals();
  TP = [0, 1].map(() => { const m = new THREE.Mesh(t, std({ vertexColors: true, color: 0xffffff, roughness: .34, metalness: .2, side: THREE.DoubleSide }, null, 'hsrtampon')); m.castShadow = m.receiveShadow = true; m.visible = false; m.s = { t: 0, v: new THREE.Vector3(), a: new THREE.Vector3() }; C.scene.add(m); return m; }); C.scene.add(KI);
  const g2 = new THREE.Group(); const a = new THREE.InstancedMesh(KI.geometry, KI.material, 1); a.setColorAt(0, kR); gKir || kiris({ b: { add() { } } }, { za: 1, zb: -1, W: 1 }, 1, 0); g2.add(a, new THREE.Mesh(t, TP[0].material), new THREE.Mesh(gKir, kirM())); { const v = C.view(); if (v?.M.atlas?.mask && v.M.glass) { const c = catlak(v); c.visible = true; g2.add(c); } } try { C.derle?.(g2)?.catch?.(() => { }); } catch { }
}
const CAMR = [.62, .8, .82], PLR = [.03, .03, .035], TUR3 = [.9, .32, .04];
function kir(q, renk, n, tur_) { // q: temas (dünya x z), renk: gövde
  if (!KI) return; const y = q.y ?? (C.W.ground(q.x, q.z, q.v.pos.y + 1).y + .55), V = q.v.vel || { x: 0, z: 0 }; n = C.mob ? ceil2(n) : n; for (let i = 0; i < n; i++) { let k = kiL.find(k => k.t <= 0); if (!k) k = kiL[floor(R01() * kiL.length)]; const c = tur_ === 0 ? CAMR : R01() < .45 ? CAMR : R01() < .55 ? PLR : renk && R01() < .6 ? renk : TUR3; Object.assign(k, { t: 5 + R01() * 5, x: q.x + (R01() - .5) * .5, y: y + (R01() - .3) * .3, z: q.z + (R01() - .5) * .5, vx: V.x * .35 + (R01() - .5) * 4, vy: 1 + R01() * 2.6, vz: V.z * .35 + (R01() - .5) * 4, r: R01() * 6, s: R01() * 6, w: 5 + R01() * 14, b: tur_ === 0 ? .025 + R01() * .035 : .04 + R01() * .09, c, dur: 0, g: null }); }
}
const ceil2 = n => Math.ceil(n * .5);
function parcaKare(dt) {
  let n = 0; if (KI) { for (const k of kiL) { if (k.t <= 0) continue; k.t -= dt; if (!k.dur) { k.vy -= 9.8 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.r += k.w * dt; if (k.g === null || k.vy < 0) k.g = C.W.ground(k.x, k.z, k.y + .6).y + .012; if (k.y < k.g) { k.y = k.g; if (k.vy < -1.4) { k.vy *= -.3; k.vx *= .55; k.vz *= .55; k.w *= .5; } else { k.dur = 1; k.r = round(k.r / PI) * PI + .06; } } } m4.compose(v3.set(k.x, k.y, k.z), q4.setFromEuler(e3.set(k.r, k.s, 0)), s3.setScalar(k.b * min(1, k.t * 2))); KI.setMatrixAt(n, m4); KI.setColorAt(n++, kR.setRGB(...k.c)); } KI.count = n; KI.visible = n > 0; if (n) { KI.instanceMatrix.needsUpdate = KI.instanceColor.needsUpdate = true; } }
  if (TP) for (const m of TP) { const s = m.s; if (s.t <= 0) continue; s.t -= dt; if (s.t <= 0) { m.visible = false; continue; } if (s.dur) { if (s.t < 1) m.position.y -= dt * .3; continue; } s.v.y -= 9.8 * dt; m.position.addScaledVector(s.v, dt); m.rotation.x += s.a.x * dt; m.rotation.y += s.a.y * dt; m.rotation.z += s.a.z * dt; const g = C.W.ground(m.position.x, m.position.z, m.position.y + .8).y + .1; if (m.position.y < g) { m.position.y = g; s.v.y = abs(s.v.y) * (s.v.y < -1.5 ? .28 : 0); s.v.x *= .8; s.v.z *= .8; s.a.multiplyScalar(.6); m.rotation.x += (s.yat - m.rotation.x) * .35; m.rotation.z *= .7; if (hypot(s.v.x, s.v.z) < .25 && s.v.y < .4) { s.dur = 1; m.rotation.x = s.yat; m.rotation.z = 0; } } }
}
function dusur(g, v, ar) { // tampon yere iner
  const b = bil(g.M), m = TP?.find(m => m.s.t <= 0) || TP?.[ar]; if (!m) return; const f = v.fw, z = ar ? b.zb - .05 : b.za + .05; m.position.set(v.pos.x + f.x * z, v.pos.y - v.s.comY + .42, v.pos.z + f.z * z); m.rotation.order = 'YXZ'; m.rotation.set(0, atan2(f.x, f.z) + (ar ? PI : 0), 0); m.scale.set(b.W, 1, 1); if (b.koyu[ar]) m.material.color.setRGB(.028, .03, .033); else m.material.color.copy(g.m.paint.color); const V = v.vel; m.s.v.set(V.x * .45 + f.x * (ar ? -1.5 : 1.2), 1.2, V.z * .45 + f.z * (ar ? -1.5 : 1.2)); m.s.a.set(1.5 - R01() * 3, (R01() - .5) * 3, (R01() - .5) * 2); m.s.yat = R01() < .5 ? -1.2 : .15; m.s.t = 26; m.s.dur = 0; m.visible = true;
}
function etki(g, v, q, K, H, b) {
  const p = { x: q.x, y: q.y ?? v.pos.y, z: q.z }, r = g.m.paint.color, sd = kis((q.j - 2) / 14, 0, 1), ses = C.snd; if (q.j > 3) try { ses.cal?.('sac', p, sd); } catch { } if (K.cam || K.lamba) { kir(q, null, K.cam ? 16 : 9, 0); try { ses.cal?.('cam', p, K.cam ? .5 + sd * .5 : .35); } catch { } } if (q.j > 6) kir(q, [r.r, r.g, r.b], 5 + sd * 9, 1);
  if (K.tampon) dusur(g, v, K.tampon === 2 ? 1 : 0);
}
let ON = 0, agT = -1e9, agS = 0, son = null; // ON: kaput altı hasarı 0..1
const say = H => { let q = 0; for (const d of H.d) if (d.c > 0 && d.k !== 3 && cos(d.a * PI / 32) < -.4) q += d.c; ON = kis((q - .1) / .55, 0, 1); };
function duman(dt) {
  const g = C.view(); if (!g || ON < .3 || ayar() === 2) return; const p = C.odak?.()?.pos || C.P.pos, P = C.P; if (hypot(p.x - P.pos.x, p.z - P.pos.z) > 60) return; dumT -= dt; if (dumT > 0) return; dumT = (C.mob ? .2 : .11) / (.5 + ON); const b = bil(g.M), f = P.fw, u = P.up || { x: 0, y: 1, z: 0 }, z = b.za - .55, h = (b.hk[0] < 9 ? b.hk[0] + .08 : 1.5) - P.s.comY, yn = (R01() - .5) * .7, l = .32 + .22 * ON; C.fx.add(P.pos.x + f.x * z + u.x * h + f.z * yn, P.pos.y + f.y * z + u.y * h, P.pos.z + f.z * z + u.z * h - f.x * yn, P.vel.x * .75 + (R01() - .5) * .4, .8 + R01() * .7, P.vel.z * .75 + (R01() - .5) * .4, 1.5 + R01() * 1.2, .26, 1.05 + .4 * ON, .68 - .56 * ON, .68 - .56 * ON, .7 - .58 * ON, (l + .15) * (C.race.on ? .5 : 1), -.35, 1.1, 0); if (ON > .72 && C.fx.alev && !C.race.on) { const A = P.pos.x + f.x * z + u.x * h + f.z * yn, B = P.pos.y + f.y * z + u.y * h - .05, D = P.pos.z + f.z * z + u.z * h - f.x * yn; C.fx.alev(A, B, D, .5 + .35 * R01(), P.vel.x * .92, P.vel.z * .92); C.fx.isik(A, B + .4, D, .9, .4, .12, 8, .3, 2, P); }
}

// ---------- onarım ----------
const HS = {
  OL, ORN, aglar, kodla, coz, get H() { return oku(kimlik()); }, kod: id => kodla(oku(id || kimlik())), yuzde: id => yuzdeH(oku(id || kimlik())),
  ucret(id, k = 1) { const y = this.yuzde(id); return y ? FY.yuv ? FY.yuv((60 + y * 6.4) * k) : round((60 + y * 6.4) * k / 10) * 10 : 0; },
  onar(id) { id ||= kimlik(); const H = yeni(); yazK(id, H); if (id === kimlik()) { for (const m of TP || []) m.s.t = min(m.s.t, .9); uygula(C.view(), H); say(H); agT = performance.now(); } return true; },
  sifir() { const id = kimlik(); if (!id || !C || C.race?.on) return; const H = oku(id); if (bos(H)) return; H.d = H.d.filter(d => (d.c *= .6) > .03 || d.c < -.07); Object.assign(H, { O: H.O === 1 ? 0 : H.O, B: H.B === 1 ? 0 : H.B, P: 0, Q: 0, W: min(H.W, 1) }); yazK(id, H); uygula(C.view(), H); say(H); agT = performance.now(); },
  vur(x, z, j = 10, o = null) { const P = C.P, f = P.fw, l = hypot(x, z) || 1, X = P.pos.x + f.x * z + f.z * x, Z = P.pos.z + f.z * z - f.x * x, w = (a, b) => [a * f.z + b * f.x, b * f.z - a * f.x], b = bil(C.view().M), yan = abs(x) / b.W > abs(z) / b.za, n = o?.n || (yan ? [-Math.sign(x), 0] : [0, -Math.sign(z)]), N = w(n[0], n[1]); P._hsT = 0; carp(P, X, Z, N[0], N[1], j, o); isle(); },
  dugme(kutu, id, s) { const n = this.ucret(id); if (!n || !KAR.var(id)) return; const b = C.el('button', 'btn'); b.id = 'mhsr'; const kc = C.el('small', '', FY.tl(n)); kc.style.cssText = 'display:block'; b.append('Kaportayı onar', kc); b.disabled = KAR.para < n; b.onclick = () => { C.snd.click(); if (!KAR.islem(() => KAR.harca(n, 'Kaporta onarımı') && HS.onar(id))) return C.toast('İşlem yapılamadı', 2.6); C.snd.ding?.(); C.toast('Kaporta düzeldi, boyası tazelendi', 2.8); b.remove(); }; const a = kutu.querySelector('.sk'); a ? a.before(b) : kutu.append(b); },
  evde() { const E = KAR.ev, p = C.P.pos; if (!E?.L?.length || !E.binaK) return false; for (const h of E.L) { const q = E.binaK(h.b); if (q && hypot(q.x - p.x, q.z - p.z) < 70) return true; } return false; },
};
const YAZI = H => { const L = [], e = (a, b) => a && L.push(b); let on = 0, ar = 0, yn = 0, tv = 0; for (const d of H.d) { if (d.c < 0) continue; if (d.k === 3) tv = 1; else { const z = cos(d.a * PI / 32); if (z < -.4) on = max(on, d.c); else if (z > .4) ar = max(ar, d.c); else yn = max(yn, d.c); } } e(on, on > .2 ? 'Ön taraf ağır ezik' : 'Ön taraf ezik'); e(ar, 'Arka taraf ezik'); e(yn, 'Yan sac ezik'); e(tv, 'Tavan çökük'); e(H.W, H.W > 1 ? 'Ön cam dağılmış' : 'Ön cam çatlak'); e(H.S || H.T || H.R, 'Yan ya da arka cam kırık'); e(H.L & 3, (H.L & 3) === 3 ? 'İki far kırık' : 'Bir far kırık'); e(H.L & 12, 'Stop lambası kırık'); e(H.O > 1, 'Ön tampon düştü'); e(H.O === 1, 'Ön tampon sarkıyor'); e(H.B > 1, 'Arka tampon düştü'); e(H.B === 1, 'Arka tampon sarkıyor'); if (!L.length && H.d.length) L.push('Birkaç çizik'); return L; };
function telefon(T) {
  let is = 0; T.uygulama({ id: 'tamir', ad: 'Tamirci', renk: '#d9822b', ikon: '<path d="M14.5 6.5a4 4 0 0 0-5.4 4.7L4 16.3 7.7 20l5.1-5.1a4 4 0 0 0 4.7-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>', ac(t) {
    t.ust('Tamirci', FY.tl(KAR.para)); const { el } = C, L = el('div', 'li tek'), id = kimlik(), H = oku(id), y = yuzdeH(H), k = el('div', 'kt'); k.style.cssText = 'display:flex;flex-direction:column;gap:7px;align-items:stretch;text-align:left'; const st = (a, b) => { const r = el('div'); r.style.cssText = 'display:flex;justify-content:space-between;gap:10px'; r.append(el('span', '', a), el('b', '', b)); k.append(r); }; st(C.P.s?.name || 'Araban', y ? '%' + y + ' hasarlı' : 'Sağlam'); if (y) k.append(el('small', '', YAZI(H).map((s, i) => i ? s[0].toLocaleLowerCase('tr') + s.slice(1) : s).join(', '))); L.append(k); if (!y) { L.append(el('p', 'bos', 'Arabanda hasar yok.')); return L; }
    const ev = HS.evde(), n = ev || !KAR.var(id) ? 0 : HS.ucret(id, 1.25), b = el('button', 'btn ana', n ? `Usta çağır, ${FY.tl(n)}` : ev ? 'Garajında onar, ücretsiz' : 'Ödünç araç, ücretsiz onar'); b.type = 'button'; b.disabled = n > KAR.para || !!is; b.onclick = () => { C.snd.click(); if (C.race.on) return C.toast('Yarış sürerken olmaz', 2.6); if (C.P.speed > 1.5) return C.toast('Önce arabayı durdur', 2.6); is = 1; b.disabled = true; C.toast('Usta çalışıyor', 2.4); setTimeout(() => { is = 0; if (kimlik() !== id) return; if (n ? KAR.islem(() => KAR.harca(n, 'Kaporta onarımı') && HS.onar(id)) : HS.onar(id)) { C.snd.ding?.(); C.toast('Araban toparlandı', 2.8); t.yenile?.(); } }, 2600); }; L.append(b); L.append(el('p', '', ev ? 'Evinin yakınındasın, alet dolabı bedava.' : 'Modifiyecide biraz daha ucuz, evinin önünde ücretsiz.')); return L;
  } });
}

export default function (KAR_, C_) {
  C = C_; KAR.depo('hasar', o => { GEC.clear(); son = null; const a = {}; if (o?.a && typeof o.a === 'object') for (const k of Object.keys(o.a).slice(0, 40)) if (/^\w{2,8}$/.test(k) && KOD.test(o.a[k])) a[k] = o.a[k]; return { s: [0, 1, 2].includes(o?.s) ? o.s : 0, a }; });
  CARP.f = carp; KAR.hasar = HS; let bek = 0, tel = 0, evK = 0, kur = 0; const P = C.P;
  // ağ: birkaç baytlık kod; değişince iki saniye, sonra üç saniyede bir
  { const N = C.net, e0 = N.ek, a0 = N.ekAg; N.ek = function (p, q) { const r = e0?.call(this, p, q); if (q.hs !== undefined) p.hs = typeof q.hs === 'string' && (q.hs === '' || KOD.test(q.hs)) ? q.hs : ''; return r; }; N.ekAg = function (...a) { const x = a0?.apply(this, a) || {}, t = performance.now(), k = ayar() === 2 ? '' : HS.kod(); if (t - agT < 2000 || (k || agT > 0) && t - agS > 3000) { if (t - agT >= 2000) agS = t; return { ...x, hs: k }; } return x; }; }
  // motor sesi: ağır ön hasarda düzensiz çalışır
  { const s = C.snd, u = s.update; if (u) { let z = 0; s.update = function (o, ...a) { if (ON > .45 && o && !C.race.on) { z += .016; const k = (ON - .45) * 1.8; o = { ...o, rpm: o.rpm * (1 + k * .035 * sin(z * 23) * sin(z * 7.3) - k * .05 * max(0, sin(z * 3.1) - .8) * 5), load: typeof o.load === 'number' ? o.load * (1 - .12 * k * max(0, sin(z * 11))) : o.load }; } return u.call(this, o, ...a); }; } }
  // ayarlar
  { const S = document.getElementById('set'), y = document.getElementById('sR')?.closest('label'); if (S) { const l = C.el('label', 'set'), q = C.el('select'); q.id = 'sHs'; ['Tam', 'Az', 'Kapalı'].forEach((a, i) => { const o = C.el('option', '', a); o.value = i; q.append(o); }); l.append(C.el('span', '', 'Araba hasarı'), q); y ? y.before(l) : S.append(l); const oku_ = () => { q.value = ayar(); }; oku_(); KAR.on('acildi', oku_); new MutationObserver(oku_).observe(S, { attributes: true, attributeFilter: ['hidden'] }); q.onchange = () => { D_().s = +q.value; KAR.kaydet(); son = null; for (const [, g] of C.ghosts) g._hk = null; for (const b of C.race.bots || []) b.view?._hsr && uygula(b.view, b.view._hsr); if (+q.value === 2) { ORN.splice(0).forEach(sil); } }; } }
  KAR.kanca('kare', dt => {
    const vr = SIRA.length; if (vr) isle(); else if (PRK) { if (!PRK[1]++) { agZ = performance.now() - agZ > 1500 ? 0 : agZ; aglar(); } else { const q = PRK[0]; PRK = null; park(q); } } const g = C.view(); if (g && g !== son) { son = g; for (const m of TP || []) m.s.t = min(m.s.t, .9); const H = oku(g.M.B.id); uygula(g, H); say(H); agT = performance.now(); } if (!kur && (bek += dt) > 1.2) { kur = 1; kur3(); }
    if (g && kur === 1 && bek > 2) { kur = 2; bil(g.M); } bek += kur === 1 ? dt : 0; P.hg = ON > .35 && !C.race.on && !KAR.hik?.suren && ayar() === 0 ? 1 - .14 * (ON - .35) / .65 : 1; parcaKare(dt); if (C.mode() === 'play') duman(dt); if (!vr && !PRK) ornekKare(); if (g?._hsS) sallan(g, P); if (g) { const c = !!C.ick?.on && !!g._hsA && g.m.dirt.uHc.value.x > 0 && !!g.M.atlas?.mask && !!g.M.glass; if (c && !g._hsC) g.b.add(g._hsC = catlak(g)); if (g._hsC) g._hsC.visible = c; }
    if (C.ghosts.size) for (const [k, q] of C.ghosts) { const p = C.net.peers.get(k), hs = p?.hs || ''; if (q._hk !== hs || q._hv !== q.view) { const n = q._hv !== undefined && hs.length > (q._hk || '').length; q._hk = hs; q._hv = q.view; if (hs || q.view?._hsA) uygula(q.view, coz(hs)); if (n && q._hz) try { C.snd.cal?.('sac', q.v.pos, .5); } catch { } q._hz = 1; } }
    if (!tel) { const T = KAR.al('telefon'); if (T) { tel = 1; telefon(T); } } if (!evK && KAR.ev?.uyu) { evK = 1; const E = KAR.ev, u = E.uyu; E.uyu = async function (...a) { const ok = !this.gec && this.ic, r = await u.apply(this, a); let n = 0; if (!ok) return r; for (const id of Object.keys(D_().a)) { n++; HS.onar(id); } if (n) C.toast('Sen uyurken araban garajda toparlandı', 3.2); return r; }; }
  });
  KAR.on('araba', () => { son = null; });
  const T = (KAR.DENE ||= []); T.push({ bolum: 'Hasar', ad: 'Önden çarp', f: () => HS.vur(.3, 2, 13) }, { bolum: 'Hasar', ad: 'Yandan çarp', f: () => HS.vur(.9, 0, 9) }, { bolum: 'Hasar', ad: 'Arkadan çarp', f: () => HS.vur(-.3, -2, 13) }, { bolum: 'Hasar', ad: 'Arabayı onar', f: () => HS.onar() });
}
