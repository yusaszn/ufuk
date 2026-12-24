// İzmit · Başiskele: gerçek harita dünyası (çizimden bağımsız mantık). Veri: kocaeli-veri.js
// --- Çizim tarafı için notlar ---
// Yol parçaları: segs(tx,tz) → {w,k,a,b,id,kind}; kind 0 = zeminde yol, 1 = köprü (tabliye), 2 = derin tünel (tüp; arazi üstünden geçer, çökmez).
//   w.br yerine kind kullanın: tünel yarması üstünden geçen sokaklar da kind 1 olur. Sığ tüneller (örtü < 7.5 m) açık yarmadır, kind 0.
// portals: [{x,z,y,dx,dz,hw,w}] derin tünel ağızları; (dx,dz) tünelin İÇİNE doğru. tile().ho: Uint8Array(64*64) = 1 olan arazi hücresini çizmeyin (ağız deliği) ya da null.
// tile().h üçgenleme: köşegen (i+1,j)–(i,j+1), PlaneGeometry ile aynı. tile().ra = her tür yola/raya/köprüye uzaklık.
// inTunnel(x,z,y) → araç/kamera derin tünelde mi (kamera orada araziye göre yükseltilmemeli; ground(x,z,yRef) kullanın).
// rails: [{x,z,y,yaw,len,dy,kind}] çarpışma korkulukları (döşeme çarpışması kurulunca dolar): kind 1 köprü kenarı, 2 tünel duvarı, 0 zemindeki yönlendirme/kademe bariyeri (çizilmesi iyi olur).
// d.X, d.Z, d.Y build() içinde hafifçe düzeltilir (düşey kurp ±0.6 m, üst üste binen rampalar ≤1.7 m yana): düğümleri build() bittikten sonra okuyun.
// Köprü altında/üstünde doğru katı bulmak için ground(), place() ve spots için y verin (spots, spawn, nearestRoad y döndürür).
import { clamp, lerp, smooth, rng, Noise } from './util.js';
import { yukle } from './kocaeli-veri.js';
import { EK } from './izmit-ek.js';
import { uydu } from './izmit-uydu.js';
import { genislik, suDuzelt, suKopru, kopruBasi, donati, karoCarp, karoZemin, seritte } from './izmit-yol.js';

const TS = 256, L4 = 4, N1 = 65, NT = N1 * N1, CG = 16, HG = 32, ST = 8, EDGE = 2, COVER = 7.5;
const S_ = { ASPHALT: 0, WALK: 1, DIRT: 2, GRASS: 3, SAND: 4, ROCK: 5, SNOW: 6, WOOD: 7 }, BUMP = [0, 0, .028, .045, .03, .075, .03, 0];
const IMP = [3, 3, 2.5, 2, 1.6, 1, 1, .7, .5, 1, 1, 1, 1]; // karışımda ana yol baskın
const CSURF = [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 2, 0, 3], CNAME = ['Otoyol', 'Devlet yolu', 'Ana cadde', 'Cadde', 'Cadde', 'Sokak', 'Sokak', 'Servis yolu', 'Toprak yol', 'Yaya yolu', 'Demiryolu', 'Akçaray', 'Dere'];
export const HIZ = [120, 90, 70, 60, 50, 40, 25, 20, 25]; // sınıfa göre hız (km/sa)
const tc = s => s.toLocaleLowerCase('tr').replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toLocaleUpperCase('tr')), adC = new Map();
const ad = n => { let r = adC.get(n); if (r) return r; let m; r = (m = /^D ?-?130(?:-1)? ?(.*)$/.exec(n)) ? 'D-130' + (/YOLU$/.test(m[1]) && !/DEVLET/.test(m[1]) ? ' ' + tc(m[1]) : '') : /^D ?-?(100|605)$/.test(n) ? n.replace(/^D ?-?/, 'D-') : n === 'SAKARYA YOLU' || n === 'KOCAELİ YOLU' ? 'D-100 ' + tc(n) : n.replace('Dervişoğllu', 'Dervişoğlu'); adC.set(n, r); return r; };
const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

export class Izmit {
  constructor() {
    this.izmit = true; this.wet = 0; this.roads = []; this.ramps = []; this.domes = []; this.rails = []; this.radars = []; this.boards = []; this.props = []; this.jets = []; this.trees = []; this.rocks = []; this.buildings = []; this.lamps = []; this.portals = []; this.spots = [];
    this.g = { y: 0, nx: 0, ny: 1, nz: 0, s: 0 }; this.nz1 = new Noise(41); this.cd = new Float64Array(6 * 24);
  }
  async build(prog = async () => { }) {
    await prog(.05, 'İzmit haritası açılıyor'); const d = this.d = await yukle(), M = d.META; this.x0 = M.x0; this.z0 = M.z0; this.x1 = M.x0 + (M.nx - 1) * M.cell; this.z1 = M.z0 + (M.nz - 1) * M.cell; this.signals = M.signals; this.places = M.places;
    for (const w of d.ways) if (w.name) w.name = ad(w.name); this.yolIst = genislik(d); suDuzelt(d);
    this.TX = Math.ceil((this.x1 - this.x0) / TS); this.TZ = Math.ceil((this.z1 - this.z0) / TS); this.HX = Math.ceil((this.x1 - this.x0) / HG) + 1; this.HZ = Math.ceil((this.z1 - this.z0) / HG) + 1;
    this.cells = new Array(this.HX * this.HZ); const nt = this.TX * this.TZ; this.T = new Array(nt).fill(null); this.Tn = []; this.tu = 0; this.carpT = new Uint8Array(nt); this.decoT = new Array(nt); this.segT = new Array(nt); this.lastT = null; this.lastI = -1;
    await prog(.3, 'Yollar bağlanıyor'); this.nSu = suKopru(this); this.kBas = kopruBasi(this); this.relax(); this.mkSegs(); this.itele(); this.mkSegs(); this.tramvay(); this.catal(); this.mkSegs(); await prog(.5, 'Köprüler ve tüneller'); this.mkGrid(); this.mkOver(); this.dik(); this.don = donati(this); for (const w of M.water) { const p = w.p.flat(); for (let q = 0; q < this.ns; q++) if (this.C[q] < 9 && this.K[q] !== 2) for (const t of [0, .5, 1]) { const o = q * ST, S = this.S, y = S[o + 5] + t * S[o + 6] - .9; if (y < w.y && y > w.y - 3 && inPoly(p, S[o] + t * S[o + 2], S[o + 1] + t * S[o + 3])) w.y = y; } } this.mkGraph();
    await prog(.7, 'Binalar yerleşiyor'); this.mkBld(); await prog(.9, 'Semtler işaretleniyor'); this.mkSpots(); this.mkRadar(); await prog(1, 'Hazır');
  }
  // Düşey kurp: hızlı yollarda düğümlerdeki eğim kırıklarını yumuşat (düğüm başına en çok ±0.6 m; köprü altı açıklığı korunur)
  relax() {
    const { ways, ref, X, Z, Y } = this.d, n = X.length, Y0 = Y.slice(), tol = [.006, .008, .014, .018, .03, .05, .07], W = [8, 6, 4, 3, 2, 1, .6], T = [], len = (a, b) => Math.max(1, Math.hypot(X[a] - X[b], Z[a] - Z[b])), ends = new Map();
    const tri = (a, b, c, k) => T.push([a, b, c, 1 / len(a, b), 1 / len(b, c), tol[k], W[k]]);
    for (const w of ways) { if (w.c > 6) continue; for (let k = 1; k < w.n - 1; k++) tri(ref[w.a + k - 1], ref[w.a + k], ref[w.a + k + 1], w.c); for (const [e, m] of [[ref[w.a], ref[w.a + 1]], [ref[w.a + w.n - 1], ref[w.a + w.n - 2]]]) { let l = ends.get(e); if (!l) ends.set(e, l = []); l.push([m, w.c]); } }
    for (const [e, l] of ends) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i][0], b = l[j][0], la = len(a, e), lb = len(b, e); if (((X[a] - X[e]) * (X[b] - X[e]) + (Z[a] - Z[e]) * (Z[b] - Z[e])) / (la * lb) < -.9) tri(a, e, b, Math.max(l[i][1], l[j][1])); }
    // alt/üst geçit açıklığı: tabliye en çok 15 cm iner, altındaki yol en çok 15 cm çıkar
    const lo = new Float32Array(n), hi = new Float32Array(n), cx = this.TX * 16 + 1, br = new Map(), ck = (x, z) => ((z - this.z0) / 16 | 0) * cx + ((x - this.x0) / 16 | 0); for (let i = 0; i < n; i++) { const g = this.kBas && this.kBas[i] ? 1.4 : .6; lo[i] = Y0[i] - g; hi[i] = Y0[i] + g; }
    for (const w of ways) if (w.br && w.c < 12) for (let k = 0; k < w.n; k++) { const a = ref[w.a + k], b = ref[w.a + Math.min(k + 1, w.n - 1)]; lo[a] = Y0[a] - .15; for (let e = 0; e < 3; e++) { const x = lerp(X[a], X[b], e / 3), z = lerp(Z[a], Z[b], e / 3), y = lerp(Y0[a], Y0[b], e / 3); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const c = ck(x + u * 16, z + v * 16), o = br.get(c); if (o === undefined || o > y) br.set(c, y); } } }
    for (let i = 0; i < n; i++) { const y = br.get(ck(X[i], Z[i])); if (y !== undefined && y > Y0[i] + 3) hi[i] = Y0[i] + .15; }
    const m = T.length, I = new Uint32Array(m * 3), P = new Float32Array(m * 4), D = new Float32Array(n), Wt = new Float32Array(n), L = []; T.forEach((t, i) => { I[i * 3] = t[0]; I[i * 3 + 1] = t[1]; I[i * 3 + 2] = t[2]; P[i * 4] = t[3]; P[i * 4 + 1] = t[4]; P[i * 4 + 2] = t[5]; P[i * 4 + 3] = t[6]; Wt[t[0]] += t[6] * .3; Wt[t[1]] += t[6]; Wt[t[2]] += t[6] * .3; }); for (let i = 0; i < n; i++) if (Wt[i]) L.push(i); const N = Uint32Array.from(L);
    for (let it = 0; it < 80; it++) { D.fill(0); for (let i = 0, a = 0, b = 0; i < m; i++, a += 3, b += 4) { const p = I[a], q = I[a + 1], r = I[a + 2], k = (Y[r] - Y[q]) * P[b + 1] - (Y[q] - Y[p]) * P[b], e = P[b + 2]; if (k <= e && k >= -e) continue; const d = (k > 0 ? k - e : k + e) / (P[b] + P[b + 1]) * P[b + 3]; D[q] += d * .7; D[p] -= d * .2; D[r] -= d * .2; } for (let j = 0; j < N.length; j++) { const i = N[j], d = D[i]; if (d) { const y = Y[i] + d / Wt[i]; Y[i] = y < lo[i] ? lo[i] : y > hi[i] ? hi[i] : y; } } }
  }
  // Verideki şerit genişlikleri yüzünden üst üste binen, yüksekliği farklı komşu yolları (rampa ayrımları) yana it: düğüm başına en çok 1.7 m
  itele() {
    const { X, Z } = this.d, { S, C, K, sa, sb, sw, ns } = this, n = X.length, gx = Math.ceil((this.x1 - this.x0) / CG), gz = Math.ceil((this.z1 - this.z0) / CG), [cs, ce] = this.csr(gx, gz, CG, 9, q => C[q] < 5 && K[q] < 2), dx = new Float32Array(n), dz = new Float32Array(n), px = new Float32Array(n), pz = new Float32Array(n), mk = new Uint8Array(n), {ways} = this.d; this.nItele = 0;
    for (let q = 0; q < ns; q++) { if (C[q] > 4 || K[q] === 2) continue; const o = q * ST, l = Math.sqrt(1 / S[o + 4]), ux = S[o + 2] / l, uz = S[o + 3] / l, m = Math.max(1, Math.round(l / 8));
      for (let e = 0; e <= m; e++) { const f = e / m, x = S[o] + S[o + 2] * f, z = S[o + 1] + S[o + 3] * f, y = S[o + 5] + S[o + 6] * f, c = clamp((z - this.z0) / CG | 0, 0, gz - 1) * gx + clamp((x - this.x0) / CG | 0, 0, gx - 1);
        for (let p = cs[c]; p < cs[c + 1]; p++) { const j = ce[p]; if (sw[j] === sw[q]) continue; const b = j * ST, t = clamp(((x - S[b]) * S[b + 2] + (z - S[b + 1]) * S[b + 3]) * S[b + 4], 0, 1), ex = x - S[b] - t * S[b + 2], ez = z - S[b + 1] - t * S[b + 3], D = Math.hypot(ex, ez), need = S[o + 7] + S[b + 7] + .35 - D; if (need <= 0 || D < 1.5) continue; const dy = Math.abs(y - S[b + 5] - t * S[b + 6]); if (dy < .4 || dy > 4 || Math.abs(ux * S[b + 2] + uz * S[b + 3]) * Math.sqrt(S[b + 4]) < .9) continue;
          const g = Math.min(1.7, need * .5) * Math.min(1, (dy - .3) / .4); for (const [nd, w] of [[sa[q], 1 - f], [sb[q], f]]) { const v = g * Math.min(1, w * 2), h = Math.hypot(dx[nd], dz[nd]); if (v > h) { dx[nd] = ex / D * v; dz[nd] = ez / D * v; } } } } }
    for (let i = 0; i < n; i++) if (dx[i] || dz[i]) { mk[i] = 1; this.nItele++; } for (let it = 0; it < 2; it++) { px.set(dx); pz.set(dz); for (let q = 0; q < ns; q++) { if (C[q] > 7) continue; for (const [a, b] of [[sa[q], sb[q]], [sb[q], sa[q]]]) if (!mk[a] && Math.hypot(px[b], pz[b]) * .45 > Math.hypot(dx[a], dz[a])) { dx[a] = px[b] * .45; dz[a] = pz[b] * .45; } } }
    for (let i = 0; i < n; i++) { X[i] += dx[i]; Z[i] += dz[i]; }
  }
  // Yolla yan yana/iç içe giden tramvay hattı yol seviyesine çekilir (yoksa levha asfalttan taşar, araba gömülür)
  tramvay() {
    const { X, Z, Y, ways, ref } = this.d, { S, C, K } = this, gx = Math.ceil((this.x1 - this.x0) / CG), gz = Math.ceil((this.z1 - this.z0) / CG), [cs, ce] = this.csr(gx, gz, CG, 8, q => C[q] < 7 && !K[q]), yol = new Uint8Array(X.length), nw = new Map(); for (const w of ways) if (w.c < 8) for (let k = 0; k < w.n; k++) yol[ref[w.a + k]] = 1;
    for (const w of ways) { if (w.c !== 11 || w.br || w.tn) continue; for (let k = 0; k < w.n; k++) { const n = ref[w.a + k]; if (yol[n] || nw.has(n)) continue; const c = clamp((Z[n] - this.z0) / CG | 0, 0, gz - 1) * gx + clamp((X[n] - this.x0) / CG | 0, 0, gx - 1); let bd = 9, by = 0; for (let p = cs[c]; p < cs[c + 1]; p++) { const o = ce[p] * ST, t = clamp(((X[n] - S[o]) * S[o + 2] + (Z[n] - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1), D = Math.hypot(X[n] - S[o] - t * S[o + 2], Z[n] - S[o + 1] - t * S[o + 3]) - S[o + 7] - w.hw, y = S[o + 5] + t * S[o + 6]; if (D < bd && Math.abs(y - Y[n]) < 2) { bd = D; by = y; } } if (bd < 4) nw.set(n, lerp(by, Y[n], smooth(.6, 4, bd))); } }
    for (const [n, y] of nw) Y[n] = y; this.nTram = nw.size;
  }
  // Aynı düğümden çıkan ana yol/rampa ile sokak iç içeyken kot farkı açılmasın: sokak ayrılana kadar yukarıdaki yolla gider, sonra yumuşakça iner
  catal() {
    const { X, Z, Y, ways, ref } = this.d, us = new Map(), at = new Map(); this.nCatal = 0; for (const w of ways) if (w.c < 5 && !w.tn) for (let k = 0; k < w.n; k++) { const n = ref[w.a + k]; if (!us.has(n)) us.set(n, []); us.get(n).push(w); }
    for (const w of ways) if (w.c < 8 && w.c > 4) for (let k = 0; k < w.n; k++) { const n = ref[w.a + k]; if (!at.has(n)) at.set(n, []); at.get(n).push([w, k]); }
    const ust = (U, x, z, pay) => { let bd = 1e9, by = 0; for (let e = 0; e < U.n - 1; e++) { const a = ref[U.a + e], b = ref[U.a + e + 1], dx = X[b] - X[a], dz = Z[b] - Z[a], t = clamp(((x - X[a]) * dx + (z - Z[a]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - X[a] - t * dx, z - Z[a] - t * dz); if (d < bd) { bd = d; by = Y[a] + (Y[b] - Y[a]) * t; } } return bd < U.hw + pay ? by : -1e9; };
    const yay = (n, f, it) => { if (it > 30 || f < .04 || us.has(n) || sab.has(n) && it || (up.get(n) || 0) >= f) return; up.set(n, f); for (const [w, k] of at.get(n) || []) for (const s of [-1, 1]) { const j = k + s; if (j < 0 || j >= w.n) continue; const m = ref[w.a + j]; yay(m, f - .08 * Math.hypot(X[m] - X[n], Z[m] - Z[n]), it + 1); } }, up = new Map(), sab = new Map();
    for (const w of ways) { if (w.c < 5 || w.c > 7 || w.br || w.tn) continue; for (let k = 0; k < w.n; k++) { const L = us.get(ref[w.a + k]); if (L) for (const U of L) for (const s of [-1, 1]) for (let j = k + s; j >= 0 && j < w.n; j += s) {
      const n = ref[w.a + j], p = ref[w.a + j - s]; if (us.has(n)) break; let hit = 0; for (let e = 1; e < 5; e++) { const f = ust(U, lerp(X[p], X[n], e / 4), lerp(Z[p], Z[n], e / 4), 0) - lerp(Y[p], Y[n], e / 4); if (f > 1 && f < 3.2) hit = 1; } // sokağın ekseni üstteki yolun altında kalıyor mu
      const f = ust(U, X[n], Z[n], w.hw * .5) - Y[n]; if (f < 0 || f > 3.4) break; if (hit) for (let i = j; i !== k; i -= s) { const m = ref[w.a + i], g = ust(U, X[m], Z[m], w.hw * .5) - Y[m]; if (g > .1 && g < 3.4) sab.set(m, g); } } } }
    for (const [n, f] of sab) yay(n, f, 0); for (const [n, f] of up) Y[n] += f; this.nCatal = up.size;
  }
  // Kaba yükseklik verisinin ara sokaklarda ürettiği aşırı dik kısa parçalar ~%19'a çekilir; ana yol, köprü, tünel, rampa düğümleri ve onlara bitişik olanlar sabit
  dik() {
    const { X, Z, Y, ways } = this.d, { S, K, C, G, sa, sb, sw, cs, ce, ns } = this, n = X.length, sb0 = new Uint8Array(n), A = [], Y0 = Y.slice(); this.nDik = 0;
    for (let q = 0; q < ns; q++) if (C[q] < 12 && (C[q] < 5 || C[q] > 9 || K[q] || ways[sw[q]].br || ways[sw[q]].tn || ways[sw[q]].link)) sb0[sa[q]] = sb0[sb[q]] = 1;
    const kd = new Map(), ek = (a, b) => { const l = kd.get(a); if (l) l.push(b); else kd.set(a, [b]); }; for (let q = 0; q < ns; q++) if (C[q] < 10) { ek(sa[q], sb[q]); ek(sb[q], sa[q]); }
    const kom = (i, j) => (kd.get(i) || []).some(m => m === sa[j] || m === sb[j]); // komşu düğümle bağlı mı
    const yakin = (i, hw) => { const c = clamp((Z[i] - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((X[i] - this.x0) / CG | 0, 0, this.gx - 1); for (let p = cs[c]; p < cs[c + 1]; p++) { const j = ce[p], o = j * ST; if ((C[j] < 5 || K[j] || C[j] > 9) && segD(X[i], Z[i], S[o], S[o + 1], S[o] + S[o + 2], S[o + 1] + S[o + 3]) < S[o + 7] + hw + 1.5) return 1; if (C[j] < 8 && sa[j] !== i && sb[j] !== i && Math.abs(S[o + 5] + S[o + 6] / 2 - Y[i]) < 6 && !kom(i, j) && segD(X[i], Z[i], S[o], S[o + 1], S[o] + S[o + 2], S[o + 1] + S[o + 3]) < S[o + 7] + hw + 2) return 1; } return 0; };
    for (let q = 0; q < ns; q++) { if (C[q] < 5 || C[q] > 9) continue; const a = sa[q], b = sb[q], hw = S[q * ST + 7]; if (!sb0[a] && yakin(a, hw)) sb0[a] = 1; if (!sb0[b] && yakin(b, hw)) sb0[b] = 1; const l = Math.sqrt(1 / S[q * ST + 4]), e = Math.abs(S[q * ST + 6]) / l; A.push([a, b, (C[q] < 8 ? .19 : Math.max(e, .24)) * l, Math.max(e, .2) * l]); }
    for (let it = 0; it < 200; it++) { let d = 0; for (const [a, b, m1, m2] of A) { const m = it < 80 ? m1 : m2, y = Y[b] - Y[a], e = y > m ? y - m : y < -m ? y + m : 0; if (!e || sb0[a] && sb0[b]) continue; const f = sb0[a] ? 0 : sb0[b] ? 1 : .5; Y[a] = clamp(Y[a] + e * f, Y0[a] - 2.5, Y0[a] + 2.5); Y[b] = clamp(Y[b] - e * (1 - f), Y0[b] - 2.5, Y0[b] + 2.5); d = Math.max(d, Math.abs(e)); } if (d < .004) { if (it >= 80) break; it = 79; } } // son turlar: hiçbir parça eskisinden dik olmasın
    for (let i = 0; i < n; i++) if (Y[i] !== Y0[i]) this.nDik++;
    for (let q = 0; q < ns; q++) { const a = sa[q], b = sb[q], o = q * ST; if (Y[a] === Y0[a] && Y[b] === Y0[b]) continue; const l = Math.sqrt(1 / S[o + 4]), dy = Y[b] - Y[a]; S[o + 5] = Y[a]; S[o + 6] = dy; G[q * 2] = clamp(dy / l, -.2, .2) * l; G[q * 2 + 1] = dy * S[o + 4]; }
  }
  // ---------- yol parçaları ----------
  mkSegs() {
    const { ways, ref, X, Z, Y } = this.d; let n = 0; for (const w of ways) n += w.n - 1; this.ns = n;
    this.portals = []; this._pn = null; const S = this.S = new Float32Array(n * ST), K = this.K = new Uint8Array(n), C = this.C = new Uint8Array(n), sw = this.sw = new Uint32Array(n), sa = this.sa = new Uint32Array(n), sb = this.sb = new Uint32Array(n), G = this.G = new Float32Array(n * 2), pf = this.pf = new Uint8Array(n); this.sc = new Float32Array(n); let q = 0;
    for (const w of ways) {
      w.s0 = q; let cum = 0; for (let k = 0; k < w.n - 1; k++, q++) {
        const a = ref[w.a + k], b = ref[w.a + k + 1], dx = X[b] - X[a], dz = Z[b] - Z[a], l2 = Math.max(dx * dx + dz * dz, 1e-4), l = Math.sqrt(l2), dy = Y[b] - Y[a], o = q * ST;
        S[o] = X[a]; S[o + 1] = Z[a]; S[o + 2] = dx; S[o + 3] = dz; S[o + 4] = 1 / l2; S[o + 5] = Y[a]; S[o + 6] = dy; S[o + 7] = w.hw; const ge = clamp(dy / l, -.2, .2); G[q * 2] = ge * l; G[q * 2 + 1] = dy / l2;
        sw[q] = w.i; sa[q] = a; sb[q] = b; C[q] = w.c; this.sc[q] = cum; cum += l; K[q] = w.br ? 1 : 0;
        if (w.tn && w.c < 12 && this.base(X[a], Z[a]) - Y[a] > COVER && this.base(X[b], Z[b]) - Y[b] > COVER) K[q] = 2;
      } w.len = cum;
      if (w.tn && w.c < 12) for (let i = w.s0; i < q; i++) if (K[i] === 2) for (const e of [0, 1]) { // tünel ağızları
        const j = e ? i + 1 : i - 1, nd = e ? sb[i] : sa[i]; if (j >= w.s0 && j < q) { if (K[j] === 2) continue; pf[j] |= e ? 1 : 2; } this._pn ||= []; this._pn.push([i, e, nd, j >= w.s0 && j < q]);
      }
    }
    for (const [i, e, nd, own] of this._pn || []) { // way ucundaysa komşu way de tünel tüpü mü?
      if (!own) { let deep = 0; for (let j = 0; j < n; j++) if (j !== i && (sa[j] === nd || sb[j] === nd)) { if (K[j] === 2) deep = 1; else if (!deep) pf[j] |= sa[j] === nd ? 1 : 2; } if (deep || X[nd] < this.x0 + 40 || X[nd] > this.x1 - 40 || Z[nd] < this.z0 + 40 || Z[nd] > this.z1 - 40) continue; }
      const o = i * ST, l = Math.sqrt(1 / S[o + 4]), s = e ? -1 : 1; this.portals.push({ x: X[nd], z: Z[nd], y: Y[nd], dx: s * S[o + 2] / l, dz: s * S[o + 3] / l, hw: S[o + 7], w: ways[sw[i]] });
    }
  }
  csr(gx, gz, cell, pad, ok, loose) { // parça → ızgara hücreleri
    const S = this.S, cs = new Uint32Array(gx * gz + 1), x0 = this.x0, z0 = this.z0; let ce;
    for (let pass = 0; pass < 2; pass++) {
      for (let q = 0; q < this.ns; q++) {
        if (!ok(q)) continue; const o = q * ST, ax = S[o], az = S[o + 1], bx = ax + S[o + 2], bz = az + S[o + 3], R = S[o + 7] + pad, i0 = clamp((Math.min(ax, bx) - R - x0) / cell | 0, 0, gx - 1), i1 = clamp((Math.max(ax, bx) + R - x0) / cell | 0, 0, gx - 1), j0 = clamp((Math.min(az, bz) - R - z0) / cell | 0, 0, gz - 1), j1 = clamp((Math.max(az, bz) + R - z0) / cell | 0, 0, gz - 1), D = R + cell * .7072;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (!loose && (i1 > i0 && j1 > j0) && segD(x0 + (i + .5) * cell, z0 + (j + .5) * cell, ax, az, bx, bz) > D) continue; const c = j * gx + i; if (pass) ce[--cs[c]] = q; else cs[c]++; }
      }
      if (!pass) { let s = 0; for (let i = 0; i <= gx * gz; i++) { s += cs[i]; cs[i] = s; } ce = new Uint32Array(s); }
    } return [cs, ce];
  }
  mkGrid() {
    this.gx = Math.ceil((this.x1 - this.x0) / CG); this.gz = Math.ceil((this.z1 - this.z0) / CG);
    [this.cs, this.ce] = this.csr(this.gx, this.gz, CG, EDGE, q => this.C[q] < 12); [this.ts, this.te] = this.csr(this.TX, this.TZ, TS, 27, () => true, true);
  }
  // Köprü işareti olmadan yarma/yol üstünden geçen parçalar → tabliye
  mkOver() {
    const { S, K, sa, sb, sw, cs, ce, C } = this, seen = new Set(), up = []; this.nOver = 0;
    for (let c = 0; c < this.gx * this.gz; c++) for (let p = cs[c]; p < cs[c + 1]; p++) for (let r = p + 1; r < cs[c + 1]; r++) {
      const i = ce[p], j = ce[r]; if (K[i] || K[j] || sw[i] === sw[j] || sa[i] === sa[j] || sa[i] === sb[j] || sb[i] === sa[j] || sb[i] === sb[j]) continue;
      const a = i * ST, b = j * ST, D = S[a + 2] * S[b + 3] - S[a + 3] * S[b + 2]; if (Math.abs(D) < 1e-3) continue; const ex = S[b] - S[a], ez = S[b + 1] - S[a + 1], t = (ex * S[b + 3] - ez * S[b + 2]) / D, u = (ex * S[a + 3] - ez * S[a + 2]) / D; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const dy = S[a + 5] + t * S[a + 6] - S[b + 5] - u * S[b + 6]; if (Math.abs(dy) < 2.5) continue; const hi = dy > 0 ? i : j, lo = dy > 0 ? j : i, k = hi * 2e5 + lo; if (seen.has(k)) continue; seen.add(k); up.push([hi, lo]);
    }
    for (const [hi, lo] of up) { const w = this.d.ways[sw[hi]], L = lo * ST, near = q => { const o = q * ST, m = e => segD(S[o] + e * S[o + 2], S[o + 1] + e * S[o + 3], S[L], S[L + 1], S[L] + S[L + 2], S[L + 1] + S[L + 3]); return Math.min(m(0), m(1)) < S[L + 7] + 3 && S[o + 5] > S[L + 5] + 2; }; K[hi] = 1; this.nOver++; for (let q = hi - 1; q >= w.s0 && near(q) && !K[q]; q--) K[q] = 1; for (let q = hi + 1; q < w.s0 + w.n - 1 && near(q) && !K[q]; q++) K[q] = 1; }
    this.overs = up;
    // köprü başı alttaki yola taşıyorsa (seviye farkı > 2.2 m) dolgu yerine tabliye uzar
    const at = new Map(), add = (n, q) => { const l = at.get(n); if (l) l.push(q); else at.set(n, [q]); }, Q = []; for (let q = 0; q < this.ns; q++) if (K[q] === 1) { Q.push([q, 0]); add(sa[q], -1); add(sb[q], -1); }
    for (let q = 0; q < this.ns; q++) if (!K[q] && C[q] < 12) { if (at.has(sa[q])) add(sa[q], q); if (at.has(sb[q])) add(sb[q], q); }
    const { ways, ref } = this.d, near = (q, j) => { const u = ways[sw[q]], v = ways[sw[j]], a = q - u.s0, b = j - v.s0; for (let e = Math.max(0, a - 3); e <= Math.min(u.n - 1, a + 4); e++) for (let g = Math.max(0, b - 3); g <= Math.min(v.n - 1, b + 4); g++) if (ref[u.a + e] === ref[v.a + g]) return true; return false; };
    const [cs2, ce2] = this.csr(this.gx, this.gz, CG, 9, q => C[q] < 12), low = (q, mg = 1.5, md = 2.2) => { const o = q * ST, l = Math.sqrt(1 / S[o + 4]), n = Math.max(1, Math.ceil(l / 3)); for (let e = 0; e <= n; e++) { const x = S[o] + S[o + 2] * e / n, z = S[o + 1] + S[o + 3] * e / n, y = S[o + 5] + S[o + 6] * e / n, c = clamp((z - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((x - this.x0) / CG | 0, 0, this.gx - 1); for (let p = cs2[c]; p < cs2[c + 1]; p++) { const j = ce2[p]; if (j === q || K[j]) continue; const b = j * ST, t = clamp(((x - S[b]) * S[b + 2] + (z - S[b + 1]) * S[b + 3]) * S[b + 4], 0, 1); if (y - S[b + 5] - t * S[b + 6] > md && Math.hypot(x - S[b] - t * S[b + 2], z - S[b + 1] - t * S[b + 3]) < S[o + 7] + S[b + 7] + mg && (mg > 0 || !near(q, j))) return true; } } return false; };
    this.nLow = 0; for (let q = 0; q < this.ns; q++) if (!K[q] && C[q] < 12 && low(q, -.6, 2.8)) { K[q] = 1; this.nLow++; } // işaretsiz çakışma: üstteki yol tabliye olur
    this.nExt = 0; for (let h = 0; h < Q.length; h++) { const [q, dep] = Q[h]; if (dep > 5) continue; for (const nd of [sa[q], sb[q]]) for (const j of at.get(nd) || []) if (j >= 0 && !K[j] && low(j)) { K[j] = 1; this.nExt++; Q.push([j, dep + 1]); for (const m of [sa[j], sb[j]]) if (!at.has(m)) { const L = []; const c = clamp((this.d.Z[m] - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((this.d.X[m] - this.x0) / CG | 0, 0, this.gx - 1); for (let p = cs[c]; p < cs[c + 1]; p++) { const e = ce[p]; if (sa[e] === m || sb[e] === m) L.push(e); } at.set(m, L); } } }
  }
  segs(tx, tz) {
    if (tx < 0 || tz < 0 || tx >= this.TX || tz >= this.TZ) return []; const id = tz * this.TX + tx; let L = this.segT[id]; if (L) return L; L = this.segT[id] = []; const { ways } = this.d, S = this.S, ax = this.x0 + tx * TS, az = this.z0 + tz * TS;
    for (let p = this.ts[id + 1] - 1; p >= this.ts[id]; p--) { const q = this.te[p], o = q * ST, R = S[o + 7]; if (Math.max(S[o], S[o] + S[o + 2]) + R < ax || Math.min(S[o], S[o] + S[o + 2]) - R > ax + TS || Math.max(S[o + 1], S[o + 1] + S[o + 3]) + R < az || Math.min(S[o + 1], S[o + 1] + S[o + 3]) - R > az + TS) continue; const w = ways[this.sw[q]]; L.push({ w, k: q - w.s0, a: this.sa[q], b: this.sb[q], id: q, kind: this.K[q] }); } return L;
  }
  // ---------- arazi ----------
  base(x, z) { // ham yükseklik (16 m ızgara, çift doğrusal)
    const { H, META: { nx, nz } } = this.d, u = clamp((x - this.x0) / 16, 0, nx - 1.001), v = clamp((z - this.z0) / 16, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b;
  }
  lc(x, z) { const { LC, META: { nx, nz } } = this.d; return LC[clamp(Math.round((z - this.z0) / 16), 0, nz - 1) * nx + clamp(Math.round((x - this.x0) / 16), 0, nx - 1)]; }
  tile(tx, tz) {
    tx = tx < 0 ? 0 : tx >= this.TX ? this.TX - 1 : tx; tz = tz < 0 ? 0 : tz >= this.TZ ? this.TZ - 1 : tz; const id = tz * this.TX + tx; let T = this.T[id]; if (T) { T.u = ++this.tu; return T; }
    if (this.Tn.length > 219) { let m = 0; for (let i = 1; i < this.Tn.length; i++) if (this.Tn[i].u < this.Tn[m].u) m = i; const o = this.Tn[m]; this.T[o.id] = null; if (this.lastT === o) this.lastI = -1; T = o; } else { T = { h: new Float32Array(NT), rd: new Float32Array(NT), ra: new Float32Array(NT) }; this.Tn.push(T); if (this.Tn.length > 1) T = this.Tn[this.Tn.length - 1]; }
    // tahliye edilen döşemenin dizileri dışarıda kullanılabilir: yenilerini ayır
    if (T.id !== undefined) { const i = this.Tn.indexOf(T); T = this.Tn[i] = { h: new Float32Array(NT), rd: new Float32Array(NT), ra: new Float32Array(NT) }; }
    T.id = id; T.tx = tx; T.tz = tz; T.ho = null; T.u = ++this.tu; this.fill(T); this.T[id] = T; return T;
  }
  fill(T) {
    const { H, LC, META: { nx, nz } } = this.d, { S, K, C, G, pf } = this, X0 = this.x0 + T.tx * TS, Z0 = this.z0 + T.tz * TS, h = T.h, i0 = T.tx * 16, j0 = T.tz * 16;
    const W = this._w ||= { mw: new Float32Array(NT), my: new Float32Array(NT), mt: new Float32Array(NT), nw: new Float32Array(NT), ny: new Float32Array(NT), nt: new Float32Array(NT), r: new Float32Array(20 * N1), wt: [0, .25, .5, .75].map(t => [(-t + 2 * t * t - t * t * t) / 2, (2 - 5 * t * t + 3 * t * t * t) / 2, (t + 4 * t * t - 3 * t * t * t) / 2, (t * t * t - t * t) / 2]) };
    // Catmull-Rom ile 16 m → 4 m
    for (let j = 0; j < 20; j++) { const r = clamp(j0 + j - 1, 0, nz - 1) * nx; for (let i = 0; i < N1; i++) { const a = i >> 2, w = W.wt[i & 3], c = i0 + a; W.r[j * N1 + i] = H[r + clamp(c - 1, 0, nx - 1)] * w[0] + H[r + Math.min(c, nx - 1)] * w[1] + H[r + Math.min(c + 1, nx - 1)] * w[2] + H[r + Math.min(c + 2, nx - 1)] * w[3]; } }
    const am = [.5, 0, .7, .06, 0, .22, .25, .12, 0], N = this.nz1;
    for (let j = 0; j < N1; j++) { const a = j >> 2, w = W.wt[j & 3], R = W.r, o = a * N1, zz = Z0 + j * L4; for (let i = 0; i < N1; i++) { const k = j * N1 + i; let y = R[o + i] * w[0] + R[o + N1 + i] * w[1] + R[o + 2 * N1 + i] * w[2] + R[o + 3 * N1 + i] * w[3]; const A = am[LC[Math.min(j0 + (j + 2 >> 2), nz - 1) * nx + Math.min(i0 + (i + 2 >> 2), nx - 1)]]; if (A && y > 1.6) { const xx = X0 + i * L4; y += A * (N.n(xx * .041 + 99.3, zz * .041 + 77.1) + .45 * N.n(xx * .11 + 31.7, zz * .11 + 12.9)) * Math.min(1, y - 1.6); } h[k] = y; } }
    const { mw, my, mt, nw, ny, nt } = W, rd = T.rd, ra = T.ra; mw.fill(0); my.fill(0); mt.fill(1); nw.fill(0); ny.fill(0); nt.fill(1); rd.fill(40); ra.fill(40); const ml = W.ml ||= new Float32Array(NT), mk = W.mk ||= new Float32Array(NT); ml.fill(1e9); mk.fill(1e9);
    const e0 = this.ts[T.id], e1 = this.ts[T.id + 1]; let dk = 0, ps = 0;
    for (let p = e0; p < e1; p++) {
      const q = this.te[p], kd = K[q], c = C[q]; if (kd === 2) { ps = 1; continue; } if (kd === 1) dk = 1; const o = q * ST, ax = S[o], az = S[o + 1], dx = S[o + 2], dz = S[o + 3], iL = S[o + 4], ya = S[o + 5], dy = S[o + 6], hw = S[o + 7], gl = G[q * 2], L = Math.sqrt(1 / iL), maj = c < 9, RM = hw + 26, RR = (hw + EDGE) * (hw + EDGE), eg = 5 / L, f = pf[q];
      const xa = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - RM - X0) / 4)), xb = Math.min(64, Math.floor((Math.max(ax, ax + dx) + RM - X0) / 4)), za = Math.max(0, Math.ceil((Math.min(az, az + dz) - RM - Z0) / 4)), zb = Math.min(64, Math.floor((Math.max(az, az + dz) + RM - Z0) / 4));
      for (let j = za; j <= zb; j++) { const pz = Z0 + j * 4 - az; for (let i = xa; i <= xb; i++) {
        const px = X0 + i * 4 - ax, tu = (px * dx + pz * dz) * iL, t = tu < 0 ? 0 : tu > 1 ? 1 : tu, ex = px - t * dx, ez = pz - t * dz, d2 = ex * ex + ez * ez; if (d2 > RM * RM) continue; const D = Math.sqrt(d2); let sd = D - hw; const k = j * N1 + i;
        if (c === 12) { if (sd < 3 && nt[k] > .5) { const cv = 1.3 * (1 - smooth(-1, 3, sd)); if (h[k] > .4) h[k] -= Math.min(cv, h[k] - .3) * .34; } continue; }
        if (sd < ra[k]) ra[k] = sd;
        if (kd) { if (c < 10 && tu > 0 && tu < 1 && sd < 5.66) { const r = 4 * Math.max(Math.abs(ex), Math.abs(ez), Math.abs(ex - ez)) / (D || 1), sp = sd > 0 ? sd : 0; if (sp < r - .05) { const v = ya + t * dy + .25 + .25 * sp / (r - sp); if (v < mk[k]) mk[k] = v; } } continue; } // üst yolun şevi tabliye korkuluğunu gömmesin
        if (c < 10 && sd < rd[k]) rd[k] = sd; const y = ya + t * dy + clamp(tu - t, -eg, eg) * gl;
        if (f) { if ((f & 1) && tu < 0) sd += -tu * L * 4; if ((f & 2) && tu > 1) sd += (tu - 1) * L * 4; }
        const df = Math.abs(h[k] - y), F = 9 + Math.min(14, df * .8); if (sd > 3 + F) continue; const T1 = sd <= 3 ? 0 : (sd - 3) / F, sT = T1 * T1 * (3 - 2 * T1), sp = sd > 0 ? sd : 0; let w = 1e-3 / ((1 + sp * sp) * (1 + sp * sp)); if (d2 < RR) { const u = 1 - d2 / RR; w += u * u; } w *= IMP[c];
        if (maj && sd < 4) { const v = y + .1 + sp * .4; if (v < ml[k]) ml[k] = v; }
        if (maj && sd < 5.66) { const r = 4 * Math.max(Math.abs(ex), Math.abs(ez), Math.abs(ex - ez)) / (D || 1); if (sp < r - .05) { const v = y - .03 + .06 * sp / (r - sp); if (v < mk[k]) mk[k] = v; } } // komşu üçgen asfaltın kenarını kesmesin (r = ızgara kenarının yola dik izdüşümü)
        if (maj) { mw[k] += w; my[k] += w * y; if (sT < mt[k]) mt[k] = sT; } else { nw[k] += w; ny[k] += w * y; if (sT < nt[k]) nt[k] = sT; }
      } }
    }
    const deck = after => { for (let p = e0; p < e1; p++) { // köprü altı arazi tabliyenin altında kalır
      const q = this.te[p]; if (K[q] !== 1) continue; const o = q * ST, ax = S[o], az = S[o + 1], dx = S[o + 2], dz = S[o + 3], iL = S[o + 4], hw = S[o + 7], RM = hw + 9;
      const xa = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - RM - X0) / 4)), xb = Math.min(64, Math.floor((Math.max(ax, ax + dx) + RM - X0) / 4)), za = Math.max(0, Math.ceil((Math.min(az, az + dz) - RM - Z0) / 4)), zb = Math.min(64, Math.floor((Math.max(az, az + dz) + RM - Z0) / 4));
      for (let j = za; j <= zb; j++) for (let i = xa; i <= xb; i++) { const k = j * N1 + i; if (after && mt[k] < 1 && rd[k] < .6) continue; const px = X0 + i * 4 - ax, pz = Z0 + j * 4 - az, t = clamp((px * dx + pz * dz) * iL, 0, 1), D = Math.hypot(px - t * dx, pz - t * dz) - hw; if (D > 9) continue; const y = S[o + 5] + t * S[o + 6] - (after ? .4 : .9) + Math.max(0, D - 3) * 1.1; if (h[k] > y) h[k] = y; }
    } }; if (dk) deck(0);
    for (let k = 0; k < NT; k++) { if (nw[k] > 0 && nt[k] < 1) h[k] = lerp(ny[k] / nw[k], h[k], nt[k]); if (mw[k] > 0 && mt[k] < 1) h[k] = lerp(my[k] / mw[k], h[k], mt[k]); }
    for (let k = 0; k < NT; k++) { if (h[k] > ml[k]) h[k] = ml[k]; if (rd[k] < .5) h[k] -= .07; } // asfaltın altında kalsın
    if (dk) deck(1);
    if (ps) for (let p = e0; p < e1; p++) { // derin tünelin üstü: arazi tüpün içine girmesin, en az 6.2 m örtü
      const q = this.te[p]; if (K[q] !== 2) continue; const o = q * ST, ax = S[o], az = S[o + 1], dx = S[o + 2], dz = S[o + 3], iL = S[o + 4], hw = S[o + 7], RM = hw + 11, xa = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - RM - X0) / 4)), xb = Math.min(64, Math.floor((Math.max(ax, ax + dx) + RM - X0) / 4)), za = Math.max(0, Math.ceil((Math.min(az, az + dz) - RM - Z0) / 4)), zb = Math.min(64, Math.floor((Math.max(az, az + dz) + RM - Z0) / 4));
      for (let j = za; j <= zb; j++) for (let i = xa; i <= xb; i++) { const k = j * N1 + i, x = X0 + i * 4, z = Z0 + j * 4, t = clamp(((x - ax) * dx + (z - az) * dz) * iL, 0, 1), D = Math.hypot(x - ax - t * dx, z - az - t * dz) - hw; if (D < 2.5) { T.ho ||= new Uint8Array(4096); T.ho[Math.min(j, 63) * 64 + Math.min(i, 63)] ||= 2; T.ho[Math.max(j - 1, 0) * 64 + Math.max(i - 1, 0)] ||= 2; } if (D > 11 || rd[k] < 3) continue; const y = S[o + 5] + t * S[o + 6] + 6.2 - Math.max(0, D - 4) * .9; if (h[k] >= y) continue; let on = 0; for (const P of this.portals) { const u = (x - P.x) * P.dx + (z - P.z) * P.dz; if (u < 1 && u > -60 && Math.abs((x - P.x) * P.dz - (z - P.z) * P.dx) < P.hw + 12 && Math.abs(P.y - S[o + 5]) < 25) { on = 1; break; } } if (!on) h[k] = y; }
    }
    karoZemin(this, T, X0, Z0, N1);
    for (let k = 0; k < NT; k++) if (h[k] > mk[k]) h[k] = mk[k]; // yol kenarında arazi asfaltın üstüne taşmaz (kot farkını çizimdeki istinat duvarı kapatır)
    if (ps) for (const P of this.portals) { if (P.x < X0 - 30 || P.x > X0 + TS + 30 || P.z < Z0 - 30 || P.z > Z0 + TS + 30) continue; T.ho ||= new Uint8Array(4096); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { let hit = 0; for (let e = 0; e < 5; e++) { const px = X0 + (i + (e < 4 ? (e & 1) : .5)) * 4 - P.x, pz = Z0 + (j + (e < 4 ? (e >> 1) : .5)) * 4 - P.z, u = px * P.dx + pz * P.dz, v = Math.abs(px * P.dz - pz * P.dx); if (u > -1 && u < 14 && v < P.hw + .8) hit = 1; } if (hit) { const k = j * N1 + i, m = Math.max(h[k], h[k + 1], h[k + N1], h[k + N1 + 1]), n = Math.min(h[k], h[k + 1], h[k + N1], h[k + N1 + 1]); if (m > P.y + .5 && n < P.y + 5.7) T.ho[j * 64 + i] = 1; } } }
  }
  at(x, z) { const a = (x - this.x0) / TS, b = (z - this.z0) / TS, tx = a < 0 ? 0 : a >= this.TX ? this.TX - 1 : a | 0, tz = b < 0 ? 0 : b >= this.TZ ? this.TZ - 1 : b | 0, id = tz * this.TX + tx; if (id === this.lastI) return this.lastT; this.lastI = id; return this.lastT = this.tile(tx, tz); }
  h(x, z) { const T = this.at(x, z), H = T.h, u = clamp((x - this.x0 - T.tx * TS) * .25, 0, 63.999), v = clamp((z - this.z0 - T.tz * TS) * .25, 0, 63.999), i = u | 0, j = v | 0, f = u - i, q = v - j, k = j * N1 + i; return f + q < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + N1] - H[k]) * q : H[k + N1 + 1] - (H[k + N1 + 1] - H[k + N1]) * (1 - f) - (H[k + N1 + 1] - H[k + 1]) * (1 - q); }
  // Fizik zemin sorgusu → this.g (yol: düğüm yüksekliklerinden çözümlemeli; köprüde yRef altındaki en üst tabliye; derin tünelde tüpün tabanı)
  ground(x, z, yRef = 1e9) {
    const g = this.g, S = this.S, K = this.K, C = this.C, G = this.G, cd = this.cd; let i = (x - this.x0) / CG | 0, j = (z - this.z0) / CG | 0; i = i < 0 ? 0 : i >= this.gx ? this.gx - 1 : i; j = j < 0 ? 0 : j >= this.gz ? this.gz - 1 : j;
    let mw = 0, my = 0, mx = 0, mz = 0, ms = 99, mc = 0, mq = 0, mt = 0, nw = 0, ny = 0, nx = 0, nz = 0, ns = 99, nc = 0, n = 0, top = -1e9, bore = 0, full = 0;
    for (let c = j * this.gx + i, p = this.cs[c], e = this.cs[c + 1]; p < e; p++) {
      const q = this.ce[p], o = q * ST, px = x - S[o], pz = z - S[o + 1], dx = S[o + 2], dz = S[o + 3], hw = S[o + 7], kd = K[q], tu = (px * dx + pz * dz) * S[o + 4], t = tu < 0 ? 0 : tu > 1 ? 1 : tu, ex = px - t * dx, ez = pz - t * dz, d2 = ex * ex + ez * ez, R = kd === 1 ? hw + .3 : hw + EDGE; if (d2 >= R * R) continue;
      const y = S[o + 5] + t * S[o + 6] + (tu - t) * G[q * 2], sl = G[q * 2 + 1]; let w = 1 - d2 / (R * R); w *= w * IMP[C[q]]; w += 1e-6;
      if (kd) { if (kd === 2) { if (yRef > y + 6.5 || yRef < y - 5) continue; bore = full = 1; if (y > top) top = y; } else { const e = y - yRef - .55; if (e > .6) continue; if (e > 0) w *= 1 - e / .6; else full = 1; if (y > top) top = y; } if (n < 24) { const m = n++ * 6; cd[m] = y; cd[m + 1] = w; cd[m + 2] = dx * sl; cd[m + 3] = dz * sl; cd[m + 4] = C[q]; cd[m + 5] = kd; } continue; }
      const sd = Math.sqrt(d2) - hw; if (C[q] < 9) { mw += w; my += w * y; mx += w * dx * sl; mz += w * dz * sl; if (sd < ms) { ms = sd; mc = C[q]; mq = q; mt = t; } } else { nw += w; ny += w * y; nx += w * dx * sl; nz += w * dz * sl; if (sd < ns) { ns = sd; nc = C[q]; } }
    }
    let y, hx, hz, s, sm = 99; if (mw > 0) { my /= mw; mx /= mw; mz /= mw; }
    if (!(ms <= 0)) { // arazi
      const T = this.at(x, z), H = T.h, u = clamp((x - this.x0 - T.tx * TS) * .25, 0, 63.999), v = clamp((z - this.z0 - T.tz * TS) * .25, 0, 63.999), a = u | 0, b = v | 0, f = u - a, q = v - b, k = b * N1 + a, A = H[k], B = H[k + 1], D = H[k + N1], E = H[k + N1 + 1];
      if (f + q < 1) { hx = B - A; hz = D - A; y = A + hx * f + hz * q; } else { hx = E - D; hz = E - B; y = E - hx * (1 - f) - hz * (1 - q); } hx *= .25; hz *= .25;
      const M = this.d, lc = M.LC[Math.min((z - this.z0) / 16 + .5 | 0, M.META.nz - 1) * M.META.nx + Math.min((x - this.x0) / 16 + .5 | 0, M.META.nx - 1)], rd = T.rd[(v + .5 | 0) * N1 + (u + .5 | 0)];
      s = hx * hx + hz * hz > .56 && rd > 4 ? 5 : lc === 1 || (y < 1.1 && lc !== 3 && lc !== 4) ? 4 : lc === 4 ? 0 : lc === 3 ? (rd < 2.6 ? 1 : 3) : lc === 5 || lc === 6 ? 2 : 3;
      const bm = BUMP[s], cv = Math.min(ms, ns); if (bm && cv > 0) { const w = Math.sin(x * 1.7 + Math.sin(z * .9) * 1.6) * Math.sin(z * 1.9 + Math.sin(x * .7) * 1.4) + .5 * Math.sin(x * 4.1 + z * 2.3); y += w * bm * (cv < EDGE ? cv / EDGE : 1); }
      if (nw > 0) { const t = ns <= 0 ? 0 : ns * ns * (3 * EDGE - 2 * ns) / (EDGE * EDGE * EDGE); ny /= nw; nx /= nw; nz /= nw; y = ny + (y - ny) * t; hx = nx + (hx - nx) * t; hz = nz + (hz - nz) * t; if (ns < .1) s = CSURF[nc]; }
      if (mw > 0) { const t = ms * ms * (3 * EDGE - 2 * ms) / (EDGE * EDGE * EDGE); y = my + (y - my) * t; hx = mx + (hx - mx) * t; hz = mz + (hz - mz) * t; if (ms < .12) s = CSURF[mc]; else if (this.rfm && this.rfm[mq] >> (mt * 16 > 15 ? 15 : mt * 16 | 0) & 1 && (x - S[mq * ST]) * S[mq * ST + 3] > (z - S[mq * ST + 1]) * S[mq * ST + 2]) { y += .14 * smooth(.1, .42, ms) + .08 * smooth(.42, 2, ms); s = ms < .3 ? 1 : 3; } else if (this.kal && this.kal[this.sw[mq]]) { const L = Math.sqrt(1 / S[mq * ST + 4]), kg = mc < 5 ? 2.3 : mc === 5 ? 1.7 : 1.2; let k = smooth(.05, .3, ms) * (1 - smooth(kg, kg + .35, ms)); if (k > 0 && this.kol) { if (this.kol[this.sa[mq]] > 2) k *= smooth(6, 9, mt * L); if (this.kol[this.sb[mq]] > 2) k *= smooth(6, 9, (1 - mt) * L); } y += .095 * k; if (k > .3) s = 1; } }
    } else { y = my; hx = mx; hz = mz; s = CSURF[mc]; }
    if (n && (full || mw > 0)) { // tabliye / tünel tabanı; uçtaki yolla yumuşak karışır
      let W = 0, Y = 0, a = 0, b = 0, cc = 9, bw = 0; for (let k = 0; k < n; k++) { const m = k * 6, e = top - cd[m]; if (e > 1.5) continue; const w = cd[m + 1] * (e < .7 ? 1 : (1.5 - e) / .8); W += w; Y += w * cd[m]; a += w * cd[m + 2]; b += w * cd[m + 3]; if (w > bw) { bw = w; cc = cd[m + 4]; } }
      if (mw > 0) { const e = Math.abs(top - my); if (e < 1.5) { const w = mw * (e < .7 ? 1 : (1.5 - e) / .8); W += w; Y += w * my; a += w * mx; b += w * mz; } }
      if (W > 0 && !(ms < 0 && my > Y / W + .9 && my <= yRef + .55 && !bore)) { y = Y / W; hx = a / W; hz = b / W; s = CSURF[cc]; }
    }
    const l = 1 / Math.sqrt(hx * hx + 1 + hz * hz); g.nx = -hx * l; g.ny = l; g.nz = -hz * l; g.y = y; g.s = s; return g;
  }
  inTunnel(x, z, y) { const c = clamp((z - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((x - this.x0) / CG | 0, 0, this.gx - 1), S = this.S; for (let p = this.cs[c]; p < this.cs[c + 1]; p++) { const q = this.ce[p]; if (this.K[q] !== 2) continue; const o = q * ST, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1); if (Math.hypot(x - S[o] - t * S[o + 2], z - S[o + 1] - t * S[o + 3]) < S[o + 7] + 2 && Math.abs(y - S[o + 5] - t * S[o + 6] - 2) < 5) return true; } return false; }
  waterY(x, z) {
    const { LC, META: M } = this.d, i = clamp((x - this.x0) / 16 | 0, 0, M.nx - 2), j = clamp((z - this.z0) / 16 | 0, 0, M.nz - 2), k = j * M.nx + i, a = LC[k], b = LC[k + 1], c = LC[k + M.nx], d = LC[k + M.nx + 1];
    if (a === 1 || b === 1 || c === 1 || d === 1) return 0; if (a !== 8 && b !== 8 && c !== 8 && d !== 8) return -1e3;
    if (!this.lak) this.lak = M.water.map(w => { const p = w.p.flat(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return { y: w.y, p, a, b, c, d }; });
    for (const w of this.lak) if (x > w.a && x < w.b && z > w.c && z < w.d && inPoly(w.p, x, z)) return w.y; return -1e3;
  }
  inCity() { return false; } dry() { return 0; } bil() { return 99; } kept() { return false; }
  // ---------- çarpışma ----------
  ci(x, z) { // çarpışma hücresi; 40 m içindeki döşemelerin çarpışmaları hazır olsun
    const a = x - this.x0, b = z - this.z0, t0 = (a - 40) / TS | 0, t1 = (a + 40) / TS | 0, u0 = (b - 40) / TS | 0, u1 = (b + 40) / TS | 0; for (let j = u0; j <= u1; j++) for (let i = t0; i <= t1; i++) if (i >= 0 && j >= 0 && i < this.TX && j < this.TZ && !this.carpT[j * this.TX + i]) this.carp(i, j);
    return clamp(b / HG | 0, 0, this.HZ - 1) * this.HX + clamp(a / HG | 0, 0, this.HX - 1); }
  put(grid, x, z, r, o) { const X = this.HX, a = clamp((x - r - this.x0) / HG | 0, 0, X - 1), b = clamp((x + r - this.x0) / HG | 0, 0, X - 1), c = clamp((z - r - this.z0) / HG | 0, 0, this.HZ - 1), d = clamp((z + r - this.z0) / HG | 0, 0, this.HZ - 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) (grid[j * X + i] ||= []).push(o); }
  addBox(x, z, hx, hz, yaw, y0, y1, extra) { const o = { t: 0, x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y0, y1, ...extra }; this.put(this.cells, x, z, Math.hypot(hx, hz) + 3.2, o); return o; }
  addCyl(x, z, r, y0, y1, extra) { const o = { t: 1, x, z, r, y0, y1, ...extra }; this.put(this.cells, x, z, r + 3.2, o); return o; }
  // Parçanın yanında (s=±1) yan yana gelen başka yol var mı → korkuluk konmaz
  openSide(x, z, y, own, own2 = -1) { const c = clamp((z - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((x - this.x0) / CG | 0, 0, this.gx - 1), S = this.S; for (let p = this.cs[c]; p < this.cs[c + 1]; p++) { const q = this.ce[p]; if (q === own || q === own2 || this.C[q] > 9 || (Math.abs(q - own) < 4 && this.sw[q] === this.sw[own])) continue; const o = q * ST, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1), D = Math.hypot(x - S[o] - t * S[o + 2], z - S[o + 1] - t * S[o + 3]); if (D < S[o + 7] + .1 && Math.abs(S[o + 5] + t * S[o + 6] - y) < 2.2) return true; } return false; }
  carp(tx, tz) { // bina ve köprü/tünel kenarı çarpışmaları (döşeme başına bir kez)
    const id = tz * this.TX + tx; if (this.carpT[id]) return; this.carpT[id] = 1; const S = this.S, X0 = this.x0 + tx * TS, Z0 = this.z0 + tz * TS; karoCarp(this, id);
    for (const i of this.bld(tx, tz)) { const B = this.B[i], O = B.obb, y0 = B.y - 1, y1 = B.top; if (B.gone || this.d.blds[i].t === 7) continue; if (O.fill > .8 && !B.edge && (1 - O.fill) * O.hx * O.hz * 4 < 30) { this.addBox(O.x, O.z, O.hx, O.hz, O.yaw, y0, y1, { b: i }); continue; } const p = this.d.blds[i].p, n = p.length / 2; for (let a = 0; a < n; a++) { const b = (a + 1) % n, dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dz); if (l < .4) continue; const m = B.edge ? Math.ceil(l / 2.5) : 1; for (let e = 0; e < m; e++) { const f = (e + .5) / m, mx = p[a * 2] + dx * f, mz = p[a * 2 + 1] + dz * f; if (B.edge && (this.roadDist(mx, mz) < .1 || this.roadDist(p[a * 2] + dx * e / m, p[a * 2 + 1] + dz * e / m) < .1 || this.roadDist(p[a * 2] + dx * (e + 1) / m, p[a * 2 + 1] + dz * (e + 1) / m) < .1)) continue; this.addBox(mx, mz, .3, l / m / 2, Math.atan2(dx, dz), y0, y1, { b: i }); } } }
    for (let p = this.ts[id]; p < this.ts[id + 1]; p++) {
      const q = this.te[p], kd = this.K[q]; if (!kd && this.C[q] < 5) this.kademe(q, X0, Z0); if (!kd || this.C[q] > 11) continue; const o = q * ST, mx = S[o] + S[o + 2] / 2, mz = S[o + 1] + S[o + 3] / 2; if (mx < X0 || mx >= X0 + TS || mz < Z0 || mz >= Z0 + TS) continue;
      const l = Math.sqrt(1 / S[o + 4]), n = Math.max(1, Math.round(l / 3)), ux = S[o + 2] / l, uz = S[o + 3] / l, off = S[o + 7] + (kd === 2 ? .5 : .15), yaw = Math.atan2(ux, uz);
      const jn = nd => { let m = 0, g = 0; const c = clamp((this.d.Z[nd] - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((this.d.X[nd] - this.x0) / CG | 0, 0, this.gx - 1); for (let r = this.cs[c]; r < this.cs[c + 1]; r++) { const j = this.ce[r]; if (this.sa[j] === nd || this.sb[j] === nd) { m++; if (!this.K[j]) g++; } } return m > 2 && g > 0; }, ja = l > 6 && jn(this.sa[q]), jb = l > 6 && jn(this.sb[q]), w = this.d.ways[this.sw[q]], pr = q > w.s0 ? q - 1 : -1, nx = q < w.s0 + w.n - 2 ? q + 1 : -1; // komşu parçayla açı: dış kenarda korkuluk uzar, içte kısalır
      const bend = (a, b) => { const A = a * ST, B = b * ST, D = Math.sqrt(S[A + 4] * S[B + 4]), c = (S[A + 2] * S[B + 2] + S[A + 3] * S[B + 3]) * D, sn = (S[A + 2] * S[B + 3] - S[A + 3] * S[B + 2]) * D; return clamp(-sn / Math.max(1 + c, .3), -.8, .8); }, ba = pr >= 0 ? bend(pr, q) : 0, bb = nx >= 0 ? bend(q, nx) : 0, uc = (nd, j) => { if (kd !== 1) return 0; if (j >= 0) return !this.K[j]; const c = clamp((this.d.Z[nd] - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((this.d.X[nd] - this.x0) / CG | 0, 0, this.gx - 1); for (let r = this.cs[c]; r < this.cs[c + 1]; r++) { const e = this.ce[r]; if (e !== q && this.K[e] && (this.sa[e] === nd || this.sb[e] === nd)) return 0; } return 1; }, fa = uc(this.sa[q], pr), fb = uc(this.sb[q], nx);
      // kavşaklı köprü başında ilk parça boş
      if (kd === 1 && this.C[q] < 8) for (const e of [0, 1]) { // yol köprüde daralıyorsa yönlendirme bariyeri (huni)
        const nd = e ? this.sb[q] : this.sa[q], px = S[o] + e * S[o + 2], pz = S[o + 1] + e * S[o + 3], py = S[o + 5] + e * S[o + 6], c = clamp((pz - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((px - this.x0) / CG | 0, 0, this.gx - 1); for (let r = this.cs[c]; r < this.cs[c + 1]; r++) { const j = this.ce[r], b = j * ST; if (j === q || this.K[j] || this.C[j] > 7 || (this.sa[j] !== nd && this.sb[j] !== nd) || S[b + 7] < S[o + 7] + .6) continue; const L2 = Math.sqrt(1 / S[b + 4]), g = this.sa[j] === nd ? 1 : -1, vx = S[b + 2] / L2 * g, vz = S[b + 3] / L2 * g, F = Math.min(14, L2); if ((vx * ux + vz * uz) * (e ? 1 : -1) < .93) continue; let dg = 0; for (let r2 = this.cs[c]; r2 < this.cs[c + 1]; r2++) { const i2 = this.ce[r2]; if (this.sa[i2] === nd || this.sb[i2] === nd) dg++; } if (dg > 2) continue;
          for (const s of [-1, 1]) { const ax = px - uz * s * off, az = pz + ux * s * off, sg = e ? s : -s, bx = px + vx * F - vz * sg * (S[b + 7] + .1) * 1, bz = pz + vz * F + vx * sg * (S[b + 7] + .1), dx = bx - ax, dz = bz - az, l3 = Math.hypot(dx, dz), y = py + S[b + 6] * g * F / L2; if (this.openSide(ax + dx * .2, az + dz * .2, py, q, j) || this.openSide(ax + dx * .55, az + dz * .55, py, q, j) || this.openSide(ax + dx * .95, az + dz * .95, y, q, j)) continue; this.rails.push({ x: (ax + bx) / 2, z: (az + bz) / 2, y: (py + y) / 2, yaw: Math.atan2(dx, dz), len: l3, dy: y - py, kind: 0 }); this.addBox((ax + bx) / 2, (az + bz) / 2, .16, l3 / 2, Math.atan2(dx, dz), Math.min(py, y) - .4, Math.max(py, y) + .95, { rail: 1 }); } } }
      for (const s of [-1, 1]) { let st = -1, rs = 0; for (let k = 0; k <= n; k++) { const t = (k + .5) / n, x = S[o] + S[o + 2] * t - uz * s * off, z = S[o + 1] + S[o + 3] * t + ux * s * off, y = S[o + 5] + S[o + 6] * t, ok = k < n && !(k === 0 && ja || k === n - 1 && jb) && !this.openSide(x, z, y, q) && !(kd === 1 && (this.openSide(x - ux * l / n * .5, z - uz * l / n * .5, y, q) || this.openSide(x + ux * l / n * .5, z + uz * l / n * .5, y, q))); if (ok && st < 0) { st = k; rs = kd === 1 && (k > 0 || fa); } if (st >= 0 && (!ok || k - st >= 4)) { const e = k, ya = S[o + 5] + S[o + 6] * st / n, yb = S[o + 5] + S[o + 6] * e / n, d0 = st * l / n - (st ? .05 : ba * s * off + .06), d1 = e * l / n + (e < n ? .05 : bb * s * off + .06), o0 = off + (rs ? .7 : 0), o1 = off + (kd === 1 && !ok && (e < n || fb) ? .7 : 0); rs = 0;
        const x0 = S[o] + ux * d0 - uz * s * o0, z0 = S[o + 1] + uz * d0 + ux * s * o0, x1 = S[o] + ux * d1 - uz * s * o1, z1 = S[o + 1] + uz * d1 + ux * s * o1, L = Math.hypot(x1 - x0, z1 - z0), bx = (x0 + x1) / 2, bz = (z0 + z1) / 2, yw = Math.atan2(x1 - x0, z1 - z0); if (L < .4 || kd === 1 && seritte(this, x0, z0, ya, x1, z1, yb)) { st = ok ? k : -1; continue; } this.rails.push({ x: bx, z: bz, y: (ya + yb) / 2, yaw: yw, len: L, dy: yb - ya, kind: kd }); this.addBox(bx, bz, .16, L / 2, yw, Math.min(ya, yb) - .4, Math.max(ya, yb) + (kd === 2 ? 5 : .95), { rail: 1 }); st = ok ? k : -1; } } }
    }
  }
  // Yan yana giden iki yol kademeliyse (rampa ayrımı gibi) yüksek olanın kenarına bariyer
  kadOk(q, s, k, n) { // q parçasının s yanında k. örnekte komşu yol daha alçak ve bitişik mi
    const S = this.S, o = q * ST, l = Math.sqrt(1 / S[o + 4]), ux = S[o + 2] / l, uz = S[o + 3] / l, hw = S[o + 7], t = (k + .5) / n, x = S[o] + S[o + 2] * t - uz * s * hw, z = S[o + 1] + S[o + 3] * t + ux * s * hw, y = S[o + 5] + S[o + 6] * t, c = clamp((z - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((x - this.x0) / CG | 0, 0, this.gx - 1); let ok = 0;
    for (let p = this.cs[c]; p < this.cs[c + 1]; p++) { const j = this.ce[p]; if (j === q || this.C[j] > 6 || this.K[j]) continue; const b = j * ST, u = clamp(((x - S[b]) * S[b + 2] + (z - S[b + 1]) * S[b + 3]) * S[b + 4], 0, 1), D = Math.hypot(x - S[b] - u * S[b + 2], z - S[b + 1] - u * S[b + 3]); if (D > S[b + 7] + 1.5) continue; const h = S[b + 5] + u * S[b + 6], pr = Math.abs(ux * S[b + 2] + uz * S[b + 3]) * Math.sqrt(S[b + 4]); if (y - h > .5 && pr > .9 && D > S[b + 7] - .35 && D < S[b + 7] + .8) ok = 1; else return 0; } return ok;
  }
  kademe(q, X0, Z0) {
    const S = this.S, o = q * ST, mx = S[o] + S[o + 2] / 2, mz = S[o + 1] + S[o + 3] / 2; if (mx < X0 || mx >= X0 + TS || mz < Z0 || mz >= Z0 + TS) return; const l = Math.sqrt(1 / S[o + 4]), n = Math.max(1, Math.round(l / 3)), ux = S[o + 2] / l, uz = S[o + 3] / l, hw = S[o + 7], yaw = Math.atan2(ux, uz);
    const uzan = (s, k, d) => { // koşunun parça dışına (aynı yolda) süren boyu
      let L = 0, j = q, m = n, e = l; for (let g = 0; g < 30 && L < 9; g++) { if (k < 0 || k >= m) { j += d; if (j < 0 || j >= this.ns || this.sw[j] !== this.sw[q] || this.K[j]) break; e = Math.sqrt(1 / S[j * ST + 4]); m = Math.max(1, Math.round(e / 3)); k = d > 0 ? 0 : m - 1; } if (!this.kadOk(j, s, k, m)) break; L += e / m; k += d; } return L; };
    for (const s of [-1, 1]) { let st = -1; for (let k = 0; k <= n; k++) { const ok = k < n ? this.kadOk(q, s, k, n) : 0;
      if (ok && st < 0) st = k; if (st >= 0 && (!ok || k - st >= 4)) { const e = k, tm = (st + e) / 2 / n, ya = S[o + 5] + S[o + 6] * st / n, yb = S[o + 5] + S[o + 6] * e / n, L = (e - st) * l / n, off = hw + .1, bx = S[o] + S[o + 2] * tm - uz * s * off, bz = S[o + 1] + S[o + 3] * tm + ux * s * off;
        if ((L > 8.5 || L + uzan(s, st - 1, -1) + uzan(s, e, 1) > 8.5) && !seritte(this, bx - ux * L / 2, bz - uz * L / 2, ya, bx + ux * L / 2, bz + uz * L / 2, yb)) { this.rails.push({ x: bx, z: bz, y: (ya + yb) / 2, yaw, len: L, dy: yb - ya, kind: 0 }); this.addBox(bx, bz, .14, L / 2 + .05, yaw, Math.min(ya, yb) - 2, Math.max(ya, yb) + .9, { rail: 1 }); } st = ok ? k : -1; } } } // tek başına duran kısa bariyer parçası konmaz
  }
  roadDist(x, z) { const c = clamp((z - this.z0) / CG | 0, 0, this.gz - 1) * this.gx + clamp((x - this.x0) / CG | 0, 0, this.gx - 1), S = this.S; let b = 99; for (let p = this.cs[c]; p < this.cs[c + 1]; p++) { const q = this.ce[p]; if (this.C[q] > 7 || this.K[q]) continue; const o = q * ST, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1); b = Math.min(b, Math.hypot(x - S[o] - t * S[o + 2], z - S[o + 1] - t * S[o + 3]) - S[o + 7]); } return b; }
  // ---------- binalar ----------
  mkBld() {
    const { blds } = this.d, nt = this.TX * this.TZ; if (!blds.ek) { blds.ek = 1; for (const [t, lv, g, p] of EK) blds.push({ p: Float32Array.from(p, v => v / 10), lv, t, gizli: g }); for (const b of uydu()) { b.uy = 1; blds.push(b); } } this.B = new Array(blds.length); this.bt = new Array(nt); this.nGone = 0; const S = this.S;
    const shape = (p, B) => { // ağırlık merkezi + en küçük alanlı dikdörtgen
      const n = p.length / 2, X = p[0], Z = p[1]; let A = 0, cx = 0, cz = 0; for (let a = 0, b = n - 1; a < n; b = a++) { const bx = p[b * 2] - X, bz = p[b * 2 + 1] - Z, ax = p[a * 2] - X, az = p[a * 2 + 1] - Z, f = bx * az - ax * bz; A += f; cx += (ax + bx) * f; cz += (az + bz) * f; } A /= 2; if (Math.abs(A) < .5) { cx = cz = 0; } else { cx /= 6 * A; cz /= 6 * A; }
      let best = 1e18, O = null; for (let a = 0, b = n - 1; a < n; b = a++) { let ux = p[a * 2] - p[b * 2], uz = p[a * 2 + 1] - p[b * 2 + 1]; const l = Math.hypot(ux, uz); if (l < .3) continue; ux /= l; uz /= l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let c = 0; c < n; c++) { const u = p[c * 2] * ux + p[c * 2 + 1] * uz, v = p[c * 2] * uz - p[c * 2 + 1] * ux; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; } const ar = (u1 - u0) * (v1 - v0); if (ar < best) { best = ar; const u = (u0 + u1) / 2, v = (v0 + v1) / 2; O = { x: u * ux + v * uz, z: u * uz - v * ux, hx: (v1 - v0) / 2, hz: (u1 - u0) / 2, yaw: Math.atan2(ux, uz), fill: 0 }; } }
      B.x = X + cx; B.z = Z + cz; B.area = Math.abs(A); B.obb = O || { x: X, z: Z, hx: .5, hz: .5, yaw: 0, fill: 1 }; if (O) O.fill = B.area / Math.max(best, .1); return A;
    };
    for (let i = 0; i < blds.length; i++) {
      const p = blds[i].p, n = p.length / 2, B = this.B[i] = { x: 0, z: 0, y: null, top: null, area: 0, obb: null, gone: 0, edge: 0 }, A0 = shape(p, B), O = B.obb;
      const tx = clamp((B.x - this.x0) / TS | 0, 0, this.TX - 1), tz = clamp((B.z - this.z0) / TS | 0, 0, this.TZ - 1); (this.bt[tz * this.TX + tx] ||= []).push(i);
      // yol üstünde mi? (eksen binadan geçiyorsa kaldır, kenarı taşıyorsa köşeleri yol dışına it)
      const R = Math.hypot(O.hx, O.hz), c0 = clamp((O.x - R - this.x0) / CG | 0, 0, this.gx - 1), c1 = clamp((O.x + R - this.x0) / CG | 0, 0, this.gx - 1), d0 = clamp((O.z - R - this.z0) / CG | 0, 0, this.gz - 1), d1 = clamp((O.z + R - this.z0) / CG | 0, 0, this.gz - 1); let mv = 0; const thru = new Set();
      out: for (let j = d0; j <= d1; j++) for (let k = c0; k <= c1; k++) for (let q = this.cs[j * this.gx + k], e = this.cs[j * this.gx + k + 1]; q < e; q++) {
        const s = this.ce[q]; if (this.K[s] && !(this.K[s] === 1 && blds[i].uy) || this.C[s] > 7) continue; const o = s * ST, ax = S[o], az = S[o + 1], dx = S[o + 2], dz = S[o + 3], l = Math.sqrt(1 / S[o + 4]), m = Math.max(1, Math.ceil(l / 2)); let hit = 0; const kw = this.K[s] ? [0, -.6, .6] : [0]; for (let a = 0; a <= m && !hit; a++) for (const w of kw) if (inPoly(p, ax + dx * a / m - dz / l * S[o + 7] * w, az + dz * a / m + dx / l * S[o + 7] * w)) { hit = 1; break; }
        if (hit && !(this.C[s] === 7 && B.area > 1200)) { B.gone = 1; this.nGone++; break out; } if (hit) { B.edge = 1; thru.add(s); }
      }
      if (B.gone) continue;
      for (let it = 0; it < 2; it++) for (let j = d0; j <= d1; j++) for (let k = c0; k <= c1; k++) for (let q = this.cs[j * this.gx + k], e = this.cs[j * this.gx + k + 1]; q < e; q++) {
        const s = this.ce[q]; if (this.K[s] || this.C[s] > 7 || thru.has(s)) continue; const o = s * ST, ax = S[o], az = S[o + 1], dx = S[o + 2], dz = S[o + 3], R = S[o + 7] + (this.C[s] < 5 ? 1.9 : this.C[s] === 5 ? 1.2 : this.C[s] === 6 ? .8 : .25);
        for (let a = 0; a < n; a++) { const px = p[a * 2] - ax, pz = p[a * 2 + 1] - az, t = clamp((px * dx + pz * dz) * S[o + 4], 0, 1), ex = px - t * dx, ez = pz - t * dz, D = Math.hypot(ex, ez); if (D < R - .01 && D > .05) { const g = B.area < 900 && t > 0 && t < 1 && ((B.x - ax) * dz - (B.z - az) * dx) * (px * dz - pz * dx) < 0 ? -R - D : R - D; p[a * 2] += ex / D * g; p[a * 2 + 1] += ez / D * g; mv = 1; } }
      }
      gir: if (mv && B.area < 900) for (let j = d0; j <= d1; j++) for (let k = c0; k <= c1; k++) for (let q = this.cs[j * this.gx + k], e = this.cs[j * this.gx + k + 1]; q < e; q++) { const s = this.ce[q]; if (this.K[s] || this.C[s] > 6) continue; const o = s * ST, dx = S[o + 2], dz = S[o + 3], l = Math.sqrt(1 / S[o + 4]), m = Math.max(1, Math.ceil(l / 1.5)); for (let a = 0; a <= m; a++) { const x = S[o] + dx * a / m, z = S[o + 1] + dz * a / m; if (Math.abs(x - O.x) + Math.abs(z - O.z) > R * 1.5 + 9) continue; for (const w of [0, -.6, .6]) if (inPoly(p, x - dz / l * S[o + 7] * w, z + dx / l * S[o + 7] * w)) { B.gone = 1; this.nGone++; break gir; } } }
      if (B.gone) continue;
      if (!B.edge) { const c = Math.cos(B.obb.yaw), s = Math.sin(B.obb.yaw), Q = B.obb; for (let u = -1; u <= 1 && !B.edge; u++) for (let v = -1; v <= 1; v++) if (this.roadDist(Q.x + u * Q.hx * c + v * Q.hz * s, Q.z - u * Q.hx * s + v * Q.hz * c) < .1) { B.edge = 1; break; } }
      if (mv) { this.nPush = (this.nPush || 0) + 1; const A = shape(p, B); if (A * A0 < 0 || B.area < 12 || B.area < Math.abs(A0) * .3) { B.gone = 1; this.nGone++; } }
      // tünel ağzının içine/önüne denk gelen bina kalkar (temeli yolu kapatıyordu)
      if (!B.gone) for (const P of this.portals) { const Q = B.obb, R2 = Math.hypot(Q.hx, Q.hz); if (Math.abs(Q.x - P.x) > R2 + 50 || Math.abs(Q.z - P.z) > R2 + 50) continue; const c = Math.cos(Q.yaw), s = Math.sin(Q.yaw); for (let a = 0; a < 49 && !B.gone; a++) { const u = (a % 7 / 3 - 1) * Q.hx, v = ((a / 7 | 0) / 3 - 1) * Q.hz, x = Q.x + u * c + v * s - P.x, z = Q.z - u * s + v * c - P.z, l = x * P.dx + z * P.dz; if (l > -32 && l < 14 && Math.abs(x * P.dz - z * P.dx) < P.hw + 2) { B.gone = 1; this.nGone++; } } }
    }
  }
  bld(tx, tz) {
    if (tx < 0 || tz < 0 || tx >= this.TX || tz >= this.TZ) return []; const id = tz * this.TX + tx, L = this.bt[id] ||= []; if (L.y) return L; L.y = 1; const T = this.tile(tx, tz), X0 = this.x0 + tx * TS, Z0 = this.z0 + tz * TS, hh = (x, z) => { const u = clamp((x - X0) / 4, 0, 63.999), v = clamp((z - Z0) / 4, 0, 63.999), i = u | 0, j = v | 0, f = u - i, q = v - j, k = j * N1 + i; return (T.h[k] * (1 - f) + T.h[k + 1] * f) * (1 - q) + (T.h[k + N1] * (1 - f) + T.h[k + N1 + 1] * f) * q; };
    for (const i of L) { const B = this.B[i], b = this.d.blds[i], p = b.p; let lo = hh(B.x, B.z), hi = lo; for (let a = 0; a < p.length; a += 2) { const y = hh(p[a], p[a + 1]); if (y < lo) lo = y; if (y > hi) hi = y; } const lv = Math.max(1, b.lv); B.y = lo - .3; B.hi = hi; B.top = (lo * .35 + hi * .65) + (b.t === 1 ? 4 + lv * 3 : b.t === 2 ? 4 : b.t === 3 ? 6 + lv * 3 : b.t === 5 ? .8 + lv * 3.6 : b.t === 4 ? .6 + lv * 3.4 : b.t === 7 ? 4.8 : .4 + lv * 3); }
    return L;
  }
  // ---------- süs: ağaç ve lambalar ----------
  deco(tx, tz) {
    if (tx < 0 || tz < 0 || tx >= this.TX || tz >= this.TZ) return { trees: [], lamps: [] }; const id = tz * this.TX + tx; let D = this.decoT[id]; if (D) return D; D = this.decoT[id] = { trees: [], lamps: [] }; const T = this.tile(tx, tz), X0 = this.x0 + tx * TS, Z0 = this.z0 + tz * TS, r = rng(id * 7919 + 13), S = this.S, N = this.nz1, oc = new Uint8Array(64 * 64);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const L = tx + a >= 0 && tx + a < this.TX && this.bt[(tz + b) * this.TX + tx + a]; if (L) for (const i of L) { const B = this.B[i]; if (B.gone) continue; const O = B.obb, R = Math.hypot(O.hx, O.hz) + 2.5, c = Math.cos(O.yaw), s = Math.sin(O.yaw); for (let j = Math.max(0, (O.z - R - Z0) / 4 | 0); j <= Math.min(63, (O.z + R - Z0) / 4 | 0); j++) for (let k = Math.max(0, (O.x - R - X0) / 4 | 0); k <= Math.min(63, (O.x + R - X0) / 4 | 0); k++) { const dx = X0 + k * 4 + 2 - O.x, dz = Z0 + j * 4 + 2 - O.z; if (Math.abs(dx * c - dz * s) < O.hx + 3.2 && Math.abs(dx * s + dz * c) < O.hz + 3.2) oc[j * 64 + k] = 1; } } }
    const st = 7.5, n = Math.floor(TS / st); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = X0 + (i + r()) * st, z = Z0 + (j + r()) * st, q = r(), e = r(), sz = r(), rot = r() * 6.283, a = Math.min(63, (x - X0) / 4 | 0), b = Math.min(63, (z - Z0) / 4 | 0), k = b * N1 + a; if (oc[b * 64 + a] || T.ho && T.ho[b * 64 + a] === 1) continue; const ra = Math.min(T.ra[k], T.ra[k + 1], T.ra[k + N1], T.ra[k + N1 + 1]); if (ra < 1.6 || T.md && (T.md[k] || T.md[k + 1] || T.md[k + N1] || T.md[k + N1 + 1])) continue; const c = this.lc(x, z); if (c === 1 || c === 8 || T.ho && this.portals.some(P => { const u = (x - P.x) * P.dx + (z - P.z) * P.dz, v = (x - P.x) * P.dz - (z - P.z) * P.dx; return u > -26 && u < 20 && Math.abs(v) < P.hw + 4; })) continue;
      const y = T.h[k], sl = Math.max(Math.abs(T.h[k + 1] - y), Math.abs(T.h[k + N1] - y)) / 4; if (y < 1.2 && c !== 7 && c !== 3) continue; const f = N.n(x * .011 + 50, z * .011 + 50) * .5 + N.n(x * .05 + 9, z * .05 + 9) * .25; let p = 0, kd = 1;
      if (c === 2) { p = .82; kd = e < .25 + clamp((y - 150) / 500, 0, .5) + f * .4 ? 0 : e > .93 ? 4 : 1; } else if (c === 0) { p = clamp(.1 + f * .5 + (y > 180 ? .4 : 0) + clamp((sl - .22) * 2, 0, .45), .02, .8); kd = e < .16 + (y > 220 ? .25 : 0) ? 0 : e > .55 && p < .4 ? 4 : 1; } else if (c === 3) { p = .16; kd = e < .16 ? 0 : e < .3 ? 2 : e < .36 && y < 25 ? 3 : e > .8 ? 4 : 1; } else if (c === 4) { p = .035; kd = e < .3 ? 0 : e < .5 ? 2 : 1; } else if (c === 5) { p = ra < 7 ? .1 : .014; kd = e > .6 ? 4 : 1; } else if (c === 6) { p = (i & 1) ? .75 : 0; kd = 1; } else if (c === 7) { p = .2; kd = e < .25 ? 0 : e < .35 ? 2 : e < .5 && y < 20 ? 3 : e > .85 ? 4 : 1; }
      if (q > p) continue; const s = (kd === 4 ? .6 : c === 6 ? .5 : c === 2 ? .85 : .7) + sz * .5, X = c === 6 ? X0 + (i + .5) * st : x, Zz = c === 6 ? Z0 + (j + .5) * st : z, yy = this.th(T, X, Zz) - .12; D.trees.push({ x: X, y: yy, z: Zz, s, k: kd, r: rot }); if (kd !== 4) this.addCyl(X, Zz, (kd === 2 ? .2 : .28) * s + .08, yy - 1, yy + 6 * s, { tree: 1 });
    }
    const dense = (this.bt[id] || []).length > 24, seen = new Set(); for (let p = this.ts[id]; p < this.ts[id + 1]; p++) {
      const q = this.te[p], c = this.C[q]; if (c > 6 || this.K[q] === 2 || seen.has(q)) continue; seen.add(q); const w = this.d.ways[this.sw[q]], o = q * ST, l = Math.sqrt(1 / S[o + 4]), sp = c < 2 ? 38 : c < 4 ? 34 : 31, c0 = this.sc[q]; if (w.link && c === 0 || this.rfl && this.rfl[q]) continue;
      for (let m = Math.ceil((c0 - sp * .4) / sp); ; m++) { const u = (m * sp + sp * .4 - c0) / l; if (u >= 1) break; if (u < 0) continue; const x = S[o] + S[o + 2] * u, z = S[o + 1] + S[o + 3] * u, lc = this.lc(x, z), city = dense || lc === 3 || lc === 4 || lc === 7; if (!city && c > 1) continue; if (c === 0 && !city) continue; const sd = w.one && c < 3 ? 1 : m & 1 ? 1 : -1, off = S[o + 7] + (this.K[q] ? .35 : .8), X = x - S[o + 3] / l * sd * off, Zz = z + S[o + 2] / l * sd * off; if (X < X0 || X >= X0 + TS || Zz < Z0 || Zz >= Z0 + TS) continue;
        const Y = S[o + 5] + S[o + 6] * u; if (this.openSide(X, Zz, Y, q) || this.roadDist(X, Zz) < .35 && !this.K[q] || oc[((Zz - Z0) / 4 | 0) * 64 + ((X - X0) / 4 | 0)] && this.inBld(X, Zz, tx, tz)) continue; const y = this.K[q] ? Y : this.th(T, X, Zz); D.lamps.push({ x: X, y, z: Zz, yaw: Math.atan2(S[o + 3] / l * sd, -S[o + 2] / l * sd) }); this.addCyl(X, Zz, .13, y - .5, y + 7); }
    } for (const o of this.rfL?.get(id) || []) { for (const e of [0, Math.PI]) D.lamps.push({ x: o.x, y: o.y + o.h, z: o.z, yaw: o.yaw + e }); this.addCyl(o.x, o.z, .14, o.y - .5, o.y + 8); } // orta refüj: çift kollu direk ve bitki
    for (const o of this.rfA?.get(id) || []) { D.trees.push(o); if (o.k !== 4) this.addCyl(o.x, o.z, .16, o.y - 1, o.y + 4, { tree: 1 }); }
    this.carp(tx, tz); return D;
  }
  inBld(x, z, tx, tz) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const L = this.bt[(tz + b) * this.TX + tx + a]; if (L) for (const i of L) { const B = this.B[i]; if (!B.gone && Math.abs(B.x - x) < 90 && Math.abs(B.z - z) < 90 && inPoly(this.d.blds[i].p, x, z)) return true; } } return false; }
  th(T, x, z) { const u = clamp((x - this.x0 - T.tx * TS) * .25, 0, 63.999), v = clamp((z - this.z0 - T.tz * TS) * .25, 0, 63.999), i = u | 0, j = v | 0, f = u - i, q = v - j, k = j * N1 + i, H = T.h; return f + q < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + N1] - H[k]) * q : H[k + N1 + 1] - (H[k + N1 + 1] - H[k + N1]) * (1 - f) - (H[k + N1 + 1] - H[k + 1]) * (1 - q); }
  // ---------- yol ağı ----------
  mkGraph() {
    const { X, ways, ref } = this.d, n = X.length, adj = new Array(n), S = this.S; let ne = 0; const E = [];
    for (const w of ways) if (w.c < 8) for (let k = 0; k < w.n - 1; k++) { const a = ref[w.a + k], b = ref[w.a + k + 1], len = Math.sqrt(1 / S[(w.s0 + k) * ST + 4]), v = HIZ[w.c] * (w.link ? .7 : 1) / 3.6, cost = len / v + (w.c === 7 ? len * .05 : 0); (adj[a] ||= []).push({ to: b, w, len, cost }); ne++; if (!w.one) { (adj[b] ||= []).push({ to: a, w, len, cost }); ne++; } }
    for (let i = 0; i < n; i++) adj[i] ||= []; const st = new Uint32Array(n + 1), to = new Uint32Array(ne), co = new Float32Array(ne); let q = 0; for (let i = 0; i < n; i++) { st[i] = q; for (const e of adj[i]) { to[q] = e.to; co[q++] = e.cost; } } st[n] = q;
    // en büyük güçlü bağlı bileşen (ileri + geri tarama, merkezden)
    const rs = new Uint32Array(n + 1), rt = new Uint32Array(ne); for (let i = 0; i < ne; i++) rs[to[i]]++; { let s = 0; for (let i = 0; i <= n; i++) { s += rs[i]; rs[i] = s; } } for (let i = n - 1; i >= 0; i--) for (let e = st[i]; e < st[i + 1]; e++) rt[--rs[to[e]]] = i;
    const bfs = (s, S, T) => { const f = new Uint8Array(n), Q = [s]; f[s] = 1; while (Q.length) { const u = Q.pop(); for (let e = S[u]; e < S[u + 1]; e++) if (!f[T[e]]) { f[T[e]] = 1; Q.push(T[e]); } } return f; };
    let ok = null, bc = 0; for (const w of ways) if (w.c === 2 && w.n > 6 && !bc) { const f = bfs(ref[w.a], st, to), g = bfs(ref[w.a], rs, rt); let c = 0; for (let i = 0; i < n; i++) if (f[i] &= g[i]) c++; if (c > 20000) { ok = f; bc = c; } }
    this.ok = ok || new Uint8Array(n).fill(1); this.nOk = bc; this.graph = { adj, ok: this.ok, st, to, co }; this.ag = new Float32Array(n); this.af = new Int32Array(n); this.av = new Uint32Array(n); this.ad = new Uint8Array(n); this.ak = 0;
  }
  nearSeg(x, z, f, max = 3000) { // en yakın uygun yol parçası
    const { S, C, K, cs, ce, gx, gz } = this, ci = clamp((x - this.x0) / CG | 0, 0, gx - 1), cj = clamp((z - this.z0) / CG | 0, 0, gz - 1); let bd = 1e18, bi = -1, bt = 0; const M = Math.ceil(max / CG);
    for (let r = 0; r <= M; r++) { if (bi >= 0 && (r - 1) * CG > bd) break; for (let j = cj - r; j <= cj + r; j++) { if (j < 0 || j >= gz) continue; const full = j === cj - r || j === cj + r; for (let i = ci - r; i <= ci + r; i += full ? 1 : Math.max(1, 2 * r)) { if (i < 0 || i >= gx) continue; for (let c = j * gx + i, p = cs[c]; p < cs[c + 1]; p++) { const q = ce[p]; if (!f(q)) continue; const o = q * ST, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1), d = Math.hypot(x - S[o] - t * S[o + 2], z - S[o + 1] - t * S[o + 3]); if (d < bd) { bd = d; bi = q; bt = t; } } } } }
    return bi < 0 ? null : { q: bi, t: bt, d: bd };
  }
  lane(q, t, sg = 1) { // parçanın sağ şeridinde nokta ve yön
    const S = this.S, o = q * ST, w = this.d.ways[this.sw[q]], l = Math.sqrt(1 / S[o + 4]), ux = S[o + 2] / l * sg, uz = S[o + 3] / l * sg, n = Math.max(1, w.lanes || 1), lw = Math.min(3.6, (2 * w.hw - .6) / n), off = w.one ? w.c <= 1 ? -w.hw + (2 * w.hw - lw * n) * .3 + (n - .5) * lw : (n - 1) / 2 * lw : n < 2 ? Math.min(w.hw - 1, w.hw * .5) : lw * (n / 2 - .5); /* çizilen şerit çizgileriyle aynı ölçü */ return { x: S[o] + S[o + 2] * t - uz * off, z: S[o + 1] + S[o + 3] * t + ux * off, y: S[o + 5] + S[o + 6] * t, yaw: Math.atan2(ux, uz), dx: ux, dz: uz };
  }
  nearestRoad(x, z, f, yaw) { const C = this.C, K = this.K, R = this.nearSeg(x, z, f || (q => C[q] < 8 && K[q] !== 2 && this.ok[this.sa[q]] && this.ok[this.sb[q]])); if (!R) return null; const o = R.q * ST, S = this.S, w = this.d.ways[this.sw[R.q]]; let s = 1; if (!w.one) { s = (x - S[o]) * -S[o + 3] + (z - S[o + 1]) * S[o + 2] >= 0 ? 1 : -1; if (yaw !== undefined) s = Math.sin(yaw) * S[o + 2] + Math.cos(yaw) * S[o + 3] >= 0 ? 1 : -1; } const p = this.lane(R.q, R.t, s); return { ...p, d: R.d, name: w.name || CNAME[w.c], way: w, k: R.q - w.s0, t: R.t, dir: s }; }
  yer(x, z, y) { const C = this.C, S = this.S, f = q => { if (y === undefined) return this.K[q] !== 2; const o = q * ST, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1); return Math.abs(S[o + 5] + t * S[o + 6] - y) < 3.5; }; let R = this.nearSeg(x, z, q => C[q] < 8 && f(q), 48); if (!R || R.d > S[R.q * ST + 7] + 5) { const r = this.nearSeg(x, z, q => C[q] < 10 && f(q), 48); if (r && (!R || r.d < R.d - 3)) R = r; } let yol = ''; if (R) { const w = this.d.ways[this.sw[R.q]]; yol = w.name || (w.link ? 'Bağlantı yolu' : CNAME[w.c]); } let b = 1e18, m = ''; for (const p of this.places) { if (p[3] > 2 || p[3] < 1) continue; const d = (p[1] - x) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; m = p[0]; } } return { yol, mah: m }; }
  route(xa, za, xb, zb) { // A*: düğüm listesi
    const { st, to, co } = this.graph, { X, Z } = this.d, { sa, sb, C, ok, ag, af, av, ad } = this, f = q => C[q] < 8 && ok[sa[q]] && ok[sb[q]], A = this.nearSeg(xa, za, f), B = this.nearSeg(xb, zb, f); if (!A || !B) return [];
    const wa = this.d.ways[this.sw[A.q]], s = wa.one || A.t > .5 ? sb[A.q] : sa[A.q], wb = this.d.ways[this.sw[B.q]], e = wb.one || B.t < .5 ? sa[B.q] : sb[B.q], tx = X[e], tz = Z[e], V = 1 / (105 / 3.6), k = ++this.ak; let hk = this._hk ||= new Float32Array(1 << 18), hn = this._hn ||= new Uint32Array(1 << 18), n = 0;
    const push = (f, u) => { let i = n++; while (i) { const p = i - 1 >> 1; if (hk[p] <= f) break; hk[i] = hk[p]; hn[i] = hn[p]; i = p; } hk[i] = f; hn[i] = u; }, H = u => Math.sqrt((X[u] - tx) ** 2 + (Z[u] - tz) ** 2) * V;
    av[s] = k; ag[s] = 0; af[s] = -1; ad[s] = 0; push(H(s), s); this.nPop = 0;
    while (n) {
      const u = hn[0], F = hk[--n], un = hn[n]; { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= F) break; hk[i] = hk[c]; hn[i] = hn[c]; i = c; } hk[i] = F; hn[i] = un; }
      if (ad[u]) continue; ad[u] = 1; this.nPop++; if (u === e) { const o = []; for (let v = u; v >= 0; v = af[v]) o.push(v); return o.reverse(); }
      for (let q = st[u]; q < st[u + 1]; q++) { const v = to[q], c = ag[u] + co[q]; if (av[v] !== k) { av[v] = k; ad[v] = 0; } else if (ad[v] || c >= ag[v]) continue; ag[v] = c; af[v] = u; if (n < 262143) push(c + H(v), v); }
    } return [];
  }
  // ---------- gerçek yerler ----------
  mkSpots() {
    const C = this.C, ok = (c0, c1, re) => q => C[q] >= c0 && C[q] <= c1 && !this.K[q] && this.ok[this.sa[q]] && this.ok[this.sb[q]] && !this.d.ways[this.sw[q]].link && (!re || re.test(this.d.ways[this.sw[q]].name));
    const L = [['İzmit Merkez', 'Leyla Atakan Caddesi', 2, -1387, 2, 2, /^Leyla/], ['Saat Kulesi', 'Cumhuriyet Bulvarı', -1150, -1400, 2, 2, /^Cumhuriyet B/], ['İzmit Sahili', 'Salim Dervişoğlu Caddesi', -1100, -1215, 3, 3, /Derviş/], ['Seka Park', 'Güneş Caddesi', -3206, -1267, 3, 3, /^Güneş/], ['Umuttepe', 'Üniversite kampüsü', -884, -8198, 1, 2, /Komsuoğlu/], ['Yahya Kaptan', 'Doğu İzmit', 3377, -1923, 2, 5], ['Kocaeli Stadyumu', 'Alikahya', 6845, -2541, 1, 5], ['Başiskele Sahil', 'Körfezin güneyi', -640, 4012, 1, 1, /D-130 Kocaeli/], ['Kullar', 'Kullar Caddesi', 4517, 2654, 3, 3, /^Kullar/], ['Bahçecik', 'Başiskele tepeleri', 57, 7054, 3, 3, /Mahmut/], ['Yuvacık Barajı', 'Dağ yolu', 2731, 7900, 2, 6], ['D-130', 'İzmit Sahil Yolu', 440, 3185, 1, 1, /Sahil ?yolu/i], ['D-100', 'İstanbul yolu', 1700, -1300, 1, 1, /D-100|İstanbul/], ['O-4 Anadolu Otoyolu', 'Otoyol', 2600, -2700, 0, 0, /^Anadolu/]];
    for (const [name, sub, x, z, a, b, re] of L) { const r = this.nearestRoad(x, z, ok(a, b, re)) || this.nearestRoad(x, z, ok(a, b)); if (r) this.spots.push({ name, sub, x: r.x, z: r.z, y: r.y, yaw: r.yaw }); }
    for (const [n, x, z, c, X, Z] of [['Saat Kulesi', -1227, -1382, 2, -1298, -1427], ['Kocaeli Stadyumu', 6786, -2880, 5, 6974, -2794], ['Yuvacık Barajı', 2739, 8087, 4, 2880, 8330]]) { const q = this.spots.find(w => w.name === n), r = this.nearestRoad(x, z, ok(c, c)); if (q && r) Object.assign(q, { x: r.x, z: r.z, y: r.y, yaw: r.yaw + (Math.cos(Math.atan2(X - r.x, Z - r.z) - r.yaw) < 0 ? Math.PI : 0) }); } // yapıya bak
    for (const [n, sub, x, z] of [['Belsa', 'Abdurrahman Yüksel Caddesi', -393, -1573], ['Şehir Hastanesi', 'Tavşantepe', 2334, -3727], ['Turgut Özal Köprüsü', 'D-100 üst geçidi', -23, -1295], ['Yürüyüş Yolu', 'Cumhuriyet Bulvarı', -961, -1406], ['Valilik', 'Rafet Karacan Bulvarı', 712, -1676], ['41 Burda', 'Ömer Türkçakal Bulvarı', 880, -706], ['Otogar', 'Seymen Caddesi', 3240, -2753]]) { const r = this.nearestRoad(x, z); if (r) this.spots.push({ name: n, sub, x: r.x, z: r.z, y: r.y, yaw: r.yaw }); } // bilinen binalar
    const s = this.nearestRoad(-1350, -1230, ok(3, 3, /Derviş/)) || this.spots[0]; this.spawn = { x: s.x, z: s.z, y: s.y, yaw: s.yaw };
  }
  mkRadar() { const C = this.C; for (const [x, z, c, lim] of [[-2600, -1300, 1, 82], [1700, -1300, 1, 82], [4700, -1200, 1, 82], [-2500, 4200, 1, 90], [1600, 2200, 1, 90], [3200, -2900, 0, 120], [-6000, -2600, 0, 120]]) { const r = this.nearSeg(x, z, q => C[q] === c && !this.K[q] && !this.d.ways[this.sw[q]].link && 1 / this.S[q * ST + 4] > 64); if (!r) continue; const p = this.lane(r.q, r.t), o = r.q * ST; this.radars.push({ x: this.S[o] + this.S[o + 2] * r.t, z: this.S[o + 1] + this.S[o + 3] * r.t, y: p.y, dx: p.dx, dz: p.dz, hw: this.S[o + 7], lim, id: this.radars.length }); } }
}
