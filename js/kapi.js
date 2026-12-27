// Sürücü kapısı: gövde ağları kapı çizgisinden kesilir, kesilen parça menteşesinde döner. Yalnız inip binerken kurulur, sonra asıl ağ geri konur
import { THREE, std } from './gfx.js';
import { clamp, lerp, smooth } from './util.js';
import { KAB } from './cabin.js'; import { dagit } from './arabalar.js';
const { abs, min, max } = Math;
// kapı çevresi [z, y] (ön alttan saat yönünün tersine, dışbükey); y null: bel çizgisi, 'c': cam üst kenarı
const CEV = {
  gt: [[.8, .28], [.89, .47], [.87, null], [.2, 'c'], [-.36, 'c'], [-.54, null], [-.54, .5], [-.44, .28]],
  rally: [[.74, .34], [.83, .54], [.8, null], [.33, 'c'], [-.46, 'c'], [-.5, null], [-.5, .6], [-.4, .34]],
  mus: [[.64, .3], [.71, .4], [.71, null], [.15, 'c'], [-.5, 'c'], [-.59, null], [-.59, .37], [-.56, .3]],
  yil: [[.62, .3], [.71, .48], [.68, null], [-.05, 'c'], [-.66, 'c'], [-.72, null], [-.72, .5], [-.62, .3]],
  sup: [[.575, .215], [.685, .39], [.64, null], [.12, 'c'], [-.58, 'c'], [-.64, null], [-.645, .5], [-.5, .24]],
  tof: [[.735, .24], [.735, .872], [.7, .882], [.272, 1.325], [-.138, 1.326], [-.138, .24]],
  suv: [[.585, .59], [.6, .7], [.66, 1.24], [.405, 1.862], [-.505, 1.862], [-.505, .59]],
  kale: [[.735, .49], [.735, 1.2], [.5, 1.852], [-.335, 1.852], [-.335, .49]],
  ran: [[.907, .54], [.907, 1.06], [.86, null], [.26, 'c'], [-.122, 'c'], [-.122, .54]],
  tak: [[.735, .255], [.745, .5], [.735, .935], [.055, 1.342], [-.12, 1.372], [-.362, 1.38], [-.362, .255]],
  pol: [[.735, .255], [.745, .5], [.735, .935], [.055, 1.342], [-.12, 1.372], [-.362, 1.38], [-.362, .255]],
  amb: [[1.505, .42], [1.515, 1.2], [1.505, 1.83], [1.33, 2.0], [.5, 2.0], [.5, .42]],
  tir: [[2.32, .95], [2.32, 1.93], [2.2, 3.0], [1.32, 3.0], [1.32, .95]],
};
CEV.itf = [[3.62, 1.123], [3.62, 1.9], [3.62, 2.792], [2.61, 2.792], [2.61, 1.123]]; const MERK = { tir: 2.32, itf: 3.6 }; dagit(CEV, a => a.kapi?.hat); dagit(MERK, a => a.kapi?.mil); // arabalar.js
const CEVA = { // arka kapılar [z, y] (yolcu.js): boyadaki derzle aynı, dışbükey; kemerde köşe eğik geçer. Yeni arabalarda kapi.arka
  tof: [[-.15, .24], [-.15, 1.326], [-.915, 1.316], [-1.075, .885], [-1.073, .689], [-.748, .24]], tsw: [[-.15, .24], [-.15, 1.326], [-.912, 1.322], [-1.012, .885], [-1.042, .681], [-.748, .24]],
  tor: [[-.183, .25], [-.183, 1.374], [-.865, 1.342], [-1.03, .905], [-.981, .699], [-.642, .25]], pas: [[-.166, .216], [-.172, 'c'], [-.86, 'c'], [-1.115, .975], [-1.225, .72], [-.885, .216]],
  tak: [[-.37, .255], [-.37, 1.386], [-.62, 1.386], [-1.12, 1.295], [-1.13, .98], [-1.184, .71], [-.87, .255]], kale: [[-.352, .49], [-.352, 1.852], [-1.225, 1.852], [-1.225, 1.13], [-.78, .49]],
  ran: [[-.13, .54], [-.13, 'c'], [-1.0, 'c'], [-1.028, null], [-1.028, .74], [-.965, .54]],
  mel: [[-.34, .262], [-.34, 1.372], [-1.08, 1.34], [-1.292, 1.01], [-1.24, .7], [-.96, .262]], avc: [[-.235, .255], [-.235, 1.389], [-1.088, 1.366], [-1.132, 1.02], [-1.11, .71], [-.92, .255]], jip: [[-.215, .6], [-.215, 1.775], [-1.045, 1.775], [-1.04, .93], [-.9, .6]],
}; CEVA.pol = CEVA.ova = CEVA.tak; dagit(CEVA, a => a.kapi?.arka); export const arkaKapi = id => Object.hasOwn(CEVA, id);
let ICM = null, KEN = null; const icM = () => ICM || (ICM = std({ color: 0x24262a, roughness: .9, metalness: 0, side: THREE.BackSide })), kenM = () => KEN || (KEN = std({ color: 0x1b1d20, roughness: .85, metalness: 0, side: THREE.DoubleSide })); export const kapiMal = () => [icM(), kenM()]; // önceden derlensin diye
const HAZ = new WeakMap(); // ağ -> kesilmiş ağlar
function kes(G, P, en, yan, kn = yan) { // P: [z, y] dışbükey çevre; en(z, y): gövde yarı eni. Döner: { kal, kap } aynı köşe havuzunu paylaşır
  const an = HAZ.get(G) || {}; if (an[kn]) return an[kn]; HAZ.set(G, an); const A = Object.entries(G.attributes).map(([k, a]) => ({ k, n: a.itemSize, s: a.array, e: [], norm: a.normalized, T: a.array.constructor })), pos = G.attributes.position.array, nv = G.attributes.position.count, ix = G.index ? G.index.array : null, nt = (ix ? ix.length : nv) / 3, kal = [], kap = []; let v = nv;
  let z0 = 9, z1 = -9, y0 = 9, y1 = -9; for (const [z, y] of P) { z0 = min(z0, z); z1 = max(z1, z); y0 = min(y0, y); y1 = max(y1, y); } const K = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p[0], p[1], -(q[1] - p[1]), q[0] - p[0]]; }), or = [(z0 + z1) / 2, (y0 + y1) / 2]; for (const k of K) if ((or[0] - k[0]) * k[2] + (or[1] - k[1]) * k[3] < 0) { k[2] *= -1; k[3] *= -1; }
  const al = (i, a, c) => i < nv ? a.s[i * a.n + c] : a.e[(i - nv) * a.n + c], ara = (i, j, t) => { for (const a of A) for (let c = 0; c < a.n; c++) a.e.push(lerp(al(i, a, c), al(j, a, c), t)); return v++; }, PZ = A.find(a => a.k === 'position'), zy = (i, k) => (al(i, PZ, 2) - k[0]) * k[2] + (al(i, PZ, 1) - k[1]) * k[3], yelp = (p, o) => { for (let i = 1; i < p.length - 1; i++) o.push(p[0], p[i], p[i + 1]); };
  for (let t = 0; t < nt; t++) { const a = ix ? ix[t * 3] : t * 3, b = ix ? ix[t * 3 + 1] : t * 3 + 1, c = ix ? ix[t * 3 + 2] : t * 3 + 2, X = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3 * yan, Y = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3, Z = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const Zn = min(pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2]), Zx = max(pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2]), Yn = min(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]), Yx = max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]); if (X < .4 || Zx <= z0 || Zn >= z1 + .3 || Yx <= y0 || Yn >= y1) { kal.push(a, b, c); continue; } const w = en(clamp(Z, z0, z1), clamp(Y, y0, y1)); if (X < w - .15 || abs(kn) > 1 && min(pos[a * 3] * yan, pos[b * 3] * yan, pos[c * 3] * yan) < w - .19) { kal.push(a, b, c); continue; } /* arka kapıda içeri uzanan taban üçgenleri arabada kalır */
    if (X > w + .035 && Y > y0 + .3 && Z > z0) { (Z > z1 + .16 ? kal : kap).push(a, b, c); continue; } // ayna, kol: bütün kalır
    let p = [a, b, c]; for (const k of K) { const ic = [], ds = []; for (let i = 0; i < p.length; i++) { const u = p[i], q = p[(i + 1) % p.length], du = zy(u, k), dq = zy(q, k); (du >= 0 ? ic : ds).push(u); if (du >= 0 !== dq >= 0) { const m = ara(u, q, du / (du - dq)); ic.push(m); ds.push(m); } } if (ds.length > 2) yelp(ds, kal); p = ic; if (p.length < 3) break; } if (p.length > 2) yelp(p, kap); }
  const R = {}, at = A.map(a => { const s = new a.T(a.s.length + a.e.length); s.set(a.s); s.set(a.e, a.s.length); return [a.k, new THREE.BufferAttribute(s, a.n, a.norm)]; }), IT = v > 65535 ? Uint32Array : Uint16Array; for (const [k, l] of [['kal', kal], ['kap', kap]]) { const g = R[k] = new THREE.BufferGeometry(); for (const [n, b] of at) g.setAttribute(n, b); g.setIndex(new THREE.BufferAttribute(new IT(l), 1)); g.boundingSphere = G.boundingSphere || (G.computeBoundingSphere(), G.boundingSphere); } return an[kn] = R;
}
function kenar(P, en, yan, d) { // kapı boşluğunun ve kapının kalınlığı: çevre boyunca şerit
  const p = [], n = [], I = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], S = 5; for (let j = 0; j < S; j++) { const o = p.length / 3; for (const t of [j / S, (j + 1) / S]) { const z = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), w = en(z, y) - .004; p.push(w * yan, y, z, (w - d) * yan, y, z); n.push(0, 1, 0, 0, 1, 0); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const bilinen = M => [M.body, M.paint, M.suruc0 || M.trim, M.trim, M.glass, M.glass2, M.head, ...(M.ek || [])].filter(Boolean);
const olcu = (M, ar) => { // kapı çevresi (gerçek ölçü) ve gövde yarı eni; ar: arka kapı
    if (ar) { if (M.kapA !== undefined) return M.kapA; const o = olcu(M), C = o && CEVA[o.id]; return M.kapA = C ? { ...o, P: C.map(([z, y]) => [z, y === null ? o.bel(z) : y === 'c' ? o.cu(z) : y]) } : null; }
    if (M.kapO !== undefined) return M.kapO; const id = String(M.id).slice(0, -1), D = KAB[id]?.D, C = CEV[id]; if (!D || !C) return M.kapO = null; const E = D.E, F = M.F, tir = id === 'tir', S = E.S || F?.S, bel = z => E.belt(z);
    const cu = z => { if (!S) return 1; let q = S(z, 1.93); return q[1] - .01; }, P = C.map(([z, y]) => [z, y === null ? bel(z) : y === 'c' ? cu(z) : y]);
    const en = (z, y) => { if (D.en) return D.en(z, y); if (tir) return y < 1.2 ? 1.2 : 1.2 - max(0, y - 1.95) * .06; let o = null; for (let q = 0; q <= 20; q++) { const s = S(z, q / 10); if (o && s[1] >= y && o[1] < y) return lerp(o[0], s[0], (y - o[1]) / (s[1] - o[1])); o = s; if (!q && y <= s[1]) return s[0]; } return o[0]; };
    return M.kapO = { id, P, en, bel, cu };
};
// Aynı arabada birkaç kapı birden açılabilir: her ağın aslı burada durur, açık kapıların kesikleri sırayla uygulanır
const KES = new WeakMap(), yenile = S => { for (const [m, G] of S.B) { let g = G; for (const c of S.L) g = c.kes(m, g); m.geometry = g; } };
export class Kapi {
  // bir ağı önceden kes; bitince false
  static hazirla(M, yan, ar) { const o = olcu(M, ar), kn = ar ? yan * 2 : yan; if (o) for (const G of bilinen(M)) if (G !== M.trim || G === M.suruc0) if (!HAZ.get(G)?.[kn]) { kes(G, o.P, o.en, yan, kn); return true; } return false; }
  // kapı açıkken sürücülü / sürücüsüz iç ağı değiştir
  static degis(V, m, a, b) { const S = KES.get(V); if (S?.B.get(m) === a) { S.B.set(m, b); yenile(S); } }
  // V: CarView, yan: +1 sol, -1 sağ
  constructor(V, yan, ar) { // ar: arka kapı
    const kn = ar ? yan * 2 : yan, asil = m => KES.get(V)?.B.get(m) || m.geometry; this.V = V; this.yan = yan; this.L = []; const M = V.M, o = olcu(M, ar); if (!o) return; const { id, P, en, bel } = o, g = this.g = new THREE.Group(), zm = (ar ? undefined : MERK[id]) ?? max(...P.map(p => p[0])), xm = (en(zm - .05, bel(zm - .05)) - .05) * yan; g.position.set(xm, 0, zm); const bl = bilinen(M);
    for (const m of [...V.b.children]) { if (!m.isMesh || !bl.includes(asil(m))) continue; const G = asil(m), k = kes(G, P, en, yan, kn); if (!k.kap.index.count) continue; this.L.push([m, G, k.kal]); const ek = (mt, ro) => { const q = new THREE.Mesh(k.kap, mt); q.position.set(-xm, 0, -zm); q.castShadow = m.castShadow && mt === m.material; q.receiveShadow = true; q.renderOrder = ro; q.frustumCulled = false; g.add(q); }; ek(m.material, m.renderOrder); if (G === M.body || G === M.paint) ek(icM(), 0); }
    if (!this.L.length) return; const an = M.kapK || (M.kapK = {}), kg = an[kn] || (an[kn] = [kenar(P, en, yan, .13), kenar(P, en, yan, .07)]); this.ks = new THREE.Mesh(kg[0], kenM()); this.ks.receiveShadow = true; const kd = new THREE.Mesh(kg[1], kenM()); kd.position.set(-xm, 0, -zm); g.add(kd); const Mm = new Set(this.L.map(q => q[0])); this.kesik = { kes: (m, g) => Mm.has(m) ? kes(g, P, en, yan, kn).kal : g }; this.tak(true);
  }
  tak(v) { if (this.tk === v) return; this.tk = v; let S = KES.get(this.V); if (v) { if (!S) KES.set(this.V, S = { B: new Map(), L: [] }); for (const [m, G] of this.L) if (!S.B.has(m)) S.B.set(m, G); S.L.push(this.kesik); yenile(S); } else if (S) { S.L = S.L.filter(c => c !== this.kesik); yenile(S); if (!S.L.length) KES.delete(this.V); } if (v) this.V.b.add(this.g, this.ks); else { this.g.removeFromParent(); this.ks?.removeFromParent(); } }
  ac(k) { if (!this.L.length) return; this.g.rotation.y = -this.yan * 1.12 * k; }
  sil() { if (this.L.length) this.tak(false); this.L = []; }
}
export const KAPI_IC = { olcu, kes, KES, yenile }; // cam açma: arac-ates.js
