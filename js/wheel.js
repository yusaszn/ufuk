// Tekerlek: lastik (omuz, yanak, diş), jant (stile göre), hava kanallı disk, kaliper, bijon, supap. Aks x ekseni, dış yüz +x.
// uv = (metal, pürüz); kaliperde metal + 2 → wheelMaterial onu dönmeden sabit tutar. Malzeme sarılmazsa da çalışır, yalnızca kaliper tekerle döner.
import { THREE } from './gfx.js'; import { dagit } from './arabalar.js';
const TAU = Math.PI * 2, { cos, sin, hypot, abs, max, min, PI } = Math, mix = (a, b, t) => a + (b - a) * t, ss = t => t * t * (3 - 2 * t);
// malzemeler: [renk, metal, pürüz]
const TREAD = [0x232322, 0, .93], SIDE = [0x1a1a1b, 0, .74], RELIEF = [0x262627, 0, .62], WHITE = [0xc9c6bb, 0, .8], DARK = [0x0c0c0d, .1, .85], STEEL = [0x96999d, .85, .34], NUT = [0xb4b8bd, .9, .28], HAT = [0x3a3c3f, .5, .6], CAP = [0x141517, .3, .3], RUB = [0x101011, 0, .8];
// k: jant/teker yarıçap oranı, Rd: disk yarıçapı, face/side: kol yüzü ve yanı, lip: jant ağzı, brl: iç namlu, cal: kaliper
const ST = {
  gt: { k: .768, Rd: .197, face: [0x4b4d52, .8, .34], side: [0x303236, .75, .42], lip: [0x55585d, .8, .32], brl: [0x232427, .6, .5], cal: [0xb3161a, .1, .32], drill: 1, grv: 3 },
  rally: { k: .715, Rd: .166, face: [0x8f7648, .78, .36], side: [0x5e4c2c, .7, .44], lip: [0x9c8253, .8, .3], brl: [0x3d3423, .6, .5], cal: [0x24262a, .2, .4], grv: 4 },
  suv: { k: .53, Rd: .16, face: [0x5d6064, .55, .48], side: [0x3a3c3f, .5, .55], lip: [0xa4a8ac, .8, .36], brl: [0x2b2c2e, .5, .55], cal: [0x2a2c30, .3, .5], at: 1, txt: 1 },
  mus: { k: .665, Rd: .148, face: [0x74777b, .75, .36], side: [0x3c3e42, .65, .46], lip: [0xd2d5d8, .95, .15], brl: [0xa9adb1, .9, .24], cal: [0x2a2c30, .3, .5], grv: 3, txt: 1 },
  sup: { k: .735, Rd: .172, face: [0xb4b8bc, .85, .3], side: [0x6f7377, .75, .4], lip: [0xc2c6ca, .9, .22], brl: [0x3a3c3f, .6, .45], cal: [0x24262a, .3, .45], grv: 3 },
  yil: { k: .752, Rd: .188, face: [0xb9bdc2, .9, .25], side: [0x1e1f22, .45, .4], lip: [0xa9adb2, .9, .25], brl: [0x1d1e20, .4, .5], cal: [0xa81a18, .1, .34], drill: 1, grv: 3 },
  kale: { k: .69, Rd: .19, face: [0xc6cacf, .93, .2], side: [0x8b8f94, .85, .3], lip: [0xd0d4d8, .95, .17], brl: [0x4b4e52, .8, .36], cal: [0x9ba0a5, .7, .35], grv: 4 },
  ran: { k: .575, Rd: .168, face: [0x26282b, .6, .42], side: [0x1b1c1e, .5, .5], lip: [0x3a3d41, .75, .34], brl: [0x1d1e20, .4, .55], cal: [0x2a2c30, .3, .5], at: 1, txt: 1 },
  truck: { k: .6, Rd: .2, face: [0xb3b7bb, .55, .42], side: [0x7c8084, .5, .5], lip: [0xb9bdc1, .6, .4], brl: [0x7e8286, .5, .5], cal: [0x25272a, .3, .6], grv: 4, seg: 32 },
  tof: { k: .6, Rd: .112, face: [0xb2b5b8, .55, .42], side: [0x5b5d60, .4, .55], lip: [0xbcbfc2, .6, .38], brl: [0x4b4d50, .5, .55], cal: [0x44474b, .5, .5], grv: 3 }, // çelik jant, krom göbek kapağı
  sedan: { k: .665, Rd: .138, face: [0xa9adb2, .75, .36], side: [0x6e7277, .7, .42], lip: [0xb0b4b9, .75, .34], brl: [0x4a4c50, .6, .5], cal: [0x44474b, .5, .5], grv: 3 },
  van: { k: .6, Rd: .138, face: [0x8f9397, .55, .46], side: [0x55585c, .5, .5], lip: [0x9a9ea2, .6, .42], brl: [0x3c3e41, .5, .55], cal: [0x44474b, .5, .5], grv: 3 },
};
dagit(ST, a => a.jant && { ...ST[a.jant.ben || 'sedan'], ...a.jant }); // arabaların kendi jantı: { ben } ya da { kur } ya da { sac }
export const jantST = ST, styleOf = B => ST[B.wheelStyle] ? B.wheelStyle : B.truck ? 'truck' : B.lux ? 'kale' : B.box ? 'suv' : B.spokes === 8 ? 'rally' : B.spokes === 10 ? 'gt' : B.spokes === 5 ? (B.black ? 'mus' : 'yil') : B.spokes === 6 ? 'van' : 'sedan';
// harf çizgileri (birim kutu): U F K
const GL = { U: [[0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .52, .8, .52]], K: [[0, 0, 0, 1], [0, .42, 1, 1], [.28, .55, 1, 0]] };

function builder() {
  const P = [], N = [], V = [], C = [], I = [], cl = {}, o = { fl: 0 }, col = h => { if (!cl[h]) { const c = new THREE.Color(h); cl[h] = [c.r, c.g, c.b]; } return cl[h]; };
  const vt = o.v = (x, y, z, nx, ny, nz, m, k = 1) => { const c = col(m[0]); P.push(x, y, z); N.push(nx, ny, nz); V.push(m[1] + o.fl, m[2]); C.push(c[0] * k, c[1] * k, c[2] * k); return P.length / 3 - 1; };
  // aks etrafında döndürme; p: [x, r, parlaklık]; yön -x→+x iken normal dışa bakar. 40°den keskin köşe ayrılır
  o.lathe = (p, m, seg) => {
    const n = p.length - 1, sn = []; for (let i = 0; i < n; i++) { const dx = p[i + 1][0] - p[i][0], dr = p[i + 1][1] - p[i][1], l = hypot(dx, dr) || 1; sn.push([-dr / l, dx / l]); }
    const ring = (q, a, b) => { let x = a[0] + (b ? b[0] : 0), y = a[1] + (b ? b[1] : 0); const l = hypot(x, y) || 1, s = P.length / 3; x /= l; y /= l; for (let j = 0; j < seg; j++) { const t = j / seg * TAU, c = cos(t), d = sin(t); vt(q[0], q[1] * c, q[1] * d, x, y * c, y * d, m, q[2]); } return s; }, sm = i => i > 0 && i < n && sn[i - 1][0] * sn[i][0] + sn[i - 1][1] * sn[i][1] > .76;
    let e = 0; for (let i = 0; i < n; i++) { const a = sm(i) ? e : ring(p[i], sn[i]), b = e = ring(p[i + 1], sn[i], sm(i + 1) && sn[i + 1]); for (let j = 0; j < seg; j++) { const g = (j + 1) % seg; if (p[i][1] > 1e-5) I.push(a + j, a + g, b + j); if (p[i + 1][1] > 1e-5) I.push(a + g, b + g, b + j); } }
  };
  // kesit süpürme: R[i][f] = [x,y,z,k]; f boyunca keskin, i boyunca yumuşak
  o.sweep = (R, mt) => {
    const n = R.length, F = R[0].length - 1; for (let f = 0; f < F; f++) { const m = mt(f); let b = 0; for (let i = 0; i < n; i++) { const p = R[i][f], q = R[i][f + 1], u = R[max(0, i - 1)], w = R[min(n - 1, i + 1)], ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], tx = w[f][0] + w[f + 1][0] - u[f][0] - u[f + 1][0], ty = w[f][1] + w[f + 1][1] - u[f][1] - u[f + 1][1], tz = w[f][2] + w[f + 1][2] - u[f][2] - u[f + 1][2]; let x = ty * ez - tz * ey, y = tz * ex - tx * ez, z = tx * ey - ty * ex; const l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const a = vt(p[0], p[1], p[2], x, y, z, m, p[3]); vt(q[0], q[1], q[2], x, y, z, m, q[3]); if (i) I.push(b, a, b + 1, a, a + 1, b + 1); b = a; } }
  };
  // çokgen yüz (düz normal), c noktasından dışa çevrilir
  o.poly = (L, m, c, k) => { const [a, b, d] = [L[0], L[1], L[L.length - 1]], x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]; let x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; const l = hypot(x, y, z) || 1, s = x * (a[0] - c[0]) + y * (a[1] - c[1]) + z * (a[2] - c[2]) < 0 ? -1 : 1; x *= s / l; y *= s / l; z *= s / l; const v0 = P.length / 3; L.forEach((p, i) => vt(p[0], p[1], p[2], x, y, z, m, Array.isArray(k) ? k[i] : k)); for (let i = 1; i < L.length - 1; i++) s > 0 ? I.push(v0, v0 + i, v0 + i + 1) : I.push(v0, v0 + i + 1, v0 + i); };
  // A taban, B kapak halkası: yan yüzler + kapak
  o.prism = (A, B, m, ka = .6, kb = 1) => { const n = A.length, c = [0, 0, 0]; for (const L of [A, B]) for (const p of L) for (let i = 0; i < 3; i++) c[i] += p[i] / n / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; o.poly([A[i], A[j], B[j], B[i]], m, c, [ka, ka, kb, kb]); } o.poly(B, m, c, kb); };
  o.idx = L => { for (const i of L) I.push(i); };
  o.done = () => { const g = new THREE.BufferGeometry(), s = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); s('position', P, 3); s('normal', N, 3); s('uv', V, 2); s('color', C, 3); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return g; };
  return o;
}
// (x, yarıçap, teğet kayma, açı) → nokta
const pt = (x, r, s, a, k) => [x, r * cos(a) - s * sin(a), r * sin(a) + s * cos(a), k];
const stud = (o, x0, x1, R, a, q, n, m, tp = .86) => { const L = (x, w) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU + .3; return pt(x, R + cos(t) * w, sin(t) * w, a); }); o.prism(L(x0, q), L(x1, q * tp), m, .55, 1); };

export function buildWheel(B, lod) {
  const sid = styleOf(B), S = B.jant ? { ...ST[sid], ...B.jant } : ST[sid], id = S.kur || S.sac ? sid : S.ben || sid, r = B.r, h = B.rw / 2, rr = r * S.k, o = builder(), face = B.rimCol !== undefined ? [B.rimCol, S.face[1], S.face[2]] : S.face, side = S.side;
  // jant kolları: [açı, a(t), en(t), xf(t), derinlik(t)] ; t 0 göbek → 1 ağız
  const x1 = h * .84, rh = { gt: .066, rally: .078, mus: .072, yil: .07, kale: .078, sedan: .066 }[id] || S.rh || .07, blades = [], B2 = (a, f) => blades.push({ a, r0: rh * .72, r1: rr - .011, n: 3, bv: .004, ...f }); let xh = h * .42;
  if (id === 'gt') { xh = h * .36; const X = t => mix(xh, x1, t ** 1.55), Rk = .4; for (let i = 0; i < 10; i++) { const a = (i + (i % 2 ? -.13 : .13)) / 10 * TAU; if (lod) { B2(a, { n: 1, wd: t => mix(.013, .016, t), xf: X, dp: () => .03 }); continue; } B2(a, { r1: mix(rh * .72, rr - .011, Rk + .03), n: 2, wd: t => mix(.0125, .0098, t), xf: t => X(t * (Rk + .03)) - .001 * t, dp: () => .034 }); for (const s of [-1, 1]) B2(a, { r0: mix(rh * .72, rr - .011, Rk), of: t => s * (.03 + .096 * t ** .9), wd: t => .0062 + .003 * t * t, xf: t => X(Rk + (1 - Rk) * t) - .0008, dp: t => mix(.032, .024, t) }); } }
  if (id === 'rally') { xh = h * .34; for (let i = 0; i < 8; i++) B2(i / 8 * TAU, { n: lod ? 1 : 4, wd: t => .0135 + .0095 * (2 * t - 1) ** 2 + .004 * t, xf: t => mix(xh, x1 - .004, ss(t) * .75 + t * .25), dp: () => .036, bv: .006 }); }
  if (id === 'mus') { xh = h * .5; for (let i = 0; i < 5; i++) B2(i / 5 * TAU, { n: lod ? 1 : 5, r1: rr - .028, wd: t => mix(.031, .0215, t) + .006 * max(0, t - .8) * 5, xf: t => mix(xh, h * .28, t ** 1.5) + .01 * sin(t * PI), dp: t => mix(.045, .03, t), bv: .009 }); }
  if (id === 'sup') { xh = h * .42; for (let i = 0; i < 5; i++) B2(i / 5 * TAU, { n: lod ? 1 : 5, r1: rr - .026, wd: t => mix(.03, .034, t) + .03 * max(0, t - .72), xf: t => mix(xh, x1, t ** 1.6), dp: t => mix(.045, .03, t), bv: .007 }); }
  if (id === 'ran') { xh = h * .5; for (let i = 0; i < 6; i++) for (const s of lod ? [0] : [-1, 1]) B2(i / 6 * TAU + s * .13, { n: lod ? 1 : 3, r1: rr - .024, wd: t => (lod ? 2.1 : 1) * mix(.0165, .02, t), xf: t => mix(xh, x1, t ** 1.7), dp: t => mix(.05, .034, t), bv: .005 }); }
  if (id === 'yil') { xh = h * .38; for (let i = 0; i < 5; i++) for (const s of lod ? [0] : [-1, 1]) B2(i / 5 * TAU, { n: lod ? 1 : 4, of: t => s * (.165 - .015 * t + .02 * t * t), wd: t => (lod ? .032 : .0115) + .004 * (2 * t - 1) ** 2, xf: t => mix(xh, x1, t ** 1.7), dp: t => mix(.04, .028, t), bv: .003 }); }
  if (id === 'kale') { xh = h * .5; const n = lod ? 11 : 22; for (let i = 0; i < n; i++) B2((lod ? i : i + (i % 2 ? -.2 : .2)) / n * TAU, { n: lod ? 1 : 3, wd: t => (lod ? 1.5 : 1) * (mix(.0072, .0085, t) + .004 * t ** 4), xf: t => mix(xh, x1, t ** 1.9) + .004 * sin(t * PI), dp: t => mix(.036, .024, t), bv: .003 }); }
  if (id === 'sedan') { xh = h * .5; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B2(i / 5 * TAU, { n: lod ? 1 : 3, of: t => s * mix(.2, .15, t), wd: t => mix(.0125, .0145, t), xf: t => mix(xh, x1, t ** 1.5) + .004 * sin(t * PI), dp: () => .028, bv: .004 }); }
  xh = S.kur?.({ B2, lod, h, rr, rh, x1, mix, ss, TAU }) ?? xh;
  for (const b of blades) { const R = []; for (let i = 0; i <= b.n; i++) { const t = i / b.n, q = mix(b.r0, b.r1, t), a = b.a + (b.of ? b.of(t) : 0), w = b.wd(t), x = b.xf(t), d = b.dp(t), v = b.bv; R.push(lod ? [pt(x - d, q, -w * 1.1, a, .35), pt(x, q, -w, a), pt(x, q, w, a), pt(x - d, q, w * 1.1, a, .35)] : [pt(x - d, q, -w * 1.12, a, .3), pt(x - v, q, -w, a, .85), pt(x, q, -w + v, a), pt(x, q, w - v, a), pt(x - v, q, w, a, .85), pt(x - d, q, w * 1.12, a, .3)]); } o.sweep(R, f => f === (lod ? 1 : 2) ? face : side); }
  const plate = id === 'suv' ? { n: 6, ra: .086, rb: rr - .045, rc: .147, hu: .031, hv: .024, x: q => h * .4 - .05 * max(0, (q - .1) / .1) ** 2 * .5, xr: h * .4 } : id === 'tof' ? { n: 8, ra: .076, rb: rr - .024, rc: .119, hu: .0165, hv: .0105, x: q => h * .5 + .012 * sin(min(1, max(0, (q - .072) / .075)) * PI) - .012 * max(0, (q - .125) / .03) } : id === 'truck' ? { n: 10, ra: .186, rb: rr - .034, rc: .226, hu: .025, hv: .022, x: q => h * .36 - max(0, q - .19) * .72 } : id === 'van' ? { n: 9, ra: .062, rb: rr - .03, rc: .135, hu: .026, hv: .019, x: q => h * .44 + .02 * sin(min(1, max(0, (q - .06) / .11)) * PI) } : S.sac ? S.sac(h, rr) : null;

  if (lod) { // uzak model
    const s = 16, m = (r + rr) / 2; o.lathe([[-h * .3, 0, .5], [-h * .3, rr - .03, .5], [-h * .86, rr, .8]], DARK, s); o.lathe([[-h * .86, rr], [-h, m], [-h * .8, r], [h * .8, r], [h, m], [h * .88, rr]], [0x1b1b1c, 0, .85], s); o.lathe([[h * .88, rr], [h * .84, rr - .014], [h * .1, rr - .03, .35]], S.lip, s);
    if (plate) { const c = plate.x(plate.rc); o.lathe([[h * .1, rr - .02, .7], [plate.x(plate.rb), plate.rb, .9], [plate.x(.07), .07], [plate.x(.07) + .02, .05], [plate.x(.07) + .02, 0]], face, s); for (let i = 0; i < plate.n; i++) { const a = (i + .5) / plate.n * TAU; o.poly([[-1, -.6], [0, -1], [1, -.6], [1, .6], [0, 1], [-1, .6]].map(([u, v]) => { const q = plate.rc + v * plate.hv; return pt(plate.x(q) + .004, q, u * plate.hu, a); }), DARK, [-9, 0, 0], .6); } if (id === 'truck') o.lathe([[c, .13, .6], [h * .95, .115], [h * .95, 0]], S.lip, 10); }
    else { o.lathe([[h * .1, rr - .028, .5], [h * .1, 0, .5]], DARK, s); o.lathe([[xh - .02, rh, .6], [xh + .004, rh * .9], [xh + .006, 0]], face, 10); }
    return o.done();
  }

  // ---- lastik (xb: disk yüzü, xk: arka kapak)
  const xb = (plate ? plate.x(plate.rb) - .02 : xh) - (id === 'truck' ? .07 : .068), xk = max(-h * .84, min(-h * .45, xb - .044));
  const sg = S.seg || (S.at ? 40 : 44), rt = S.at ? r - .015 : r, crown = x => rt - .006 * (x / (h * .78)) ** 2, mid = (q => rr + (r - rr) * q), prot = S.at || id === 'truck' ? 0 : 1;
  const sw = [[h * .9, crown(h * .9) - .006], [h * .965, mid(.8)], [h * .995, mid(.6)], [h * .985, mid(.42)], ...(prot ? [[h * .955, rr + .021], [h * .968, rr + .015], [h * .945, rr + .006, .8]] : [[h * .94, mid(.2)], [h * .88, rr + .006, .8]])], xs = q => { for (let i = 1; i < sw.length; i++) if (q >= sw[i][1]) return mix(sw[i][0], sw[i - 1][0], min(1, (q - sw[i][1]) / (sw[i - 1][1] - sw[i][1]))); return sw[sw.length - 1][0]; };
  const tr = [[-h * .78, crown(h * .78)]]; if (S.grv) { const n = S.grv, gw = h * (n > 3 ? .032 : .042) + .002; for (let i = 0; i < n; i++) { const g = ((i + .5) / n * 2 - 1) * h * .68 * (n > 3 ? 1.02 : .92), c = crown(g); tr.push([g - gw, c], [g, c - .012, .18], [g + gw, c]); } } else tr.push([0, crown(0), .6]); tr.push([h * .78, crown(h * .78)]);
  o.lathe([[xk, 0, .5], [xk, rr - .034, .5], [-h * .87, rr - .012], [-h * .9, rr + .006]], DARK, sg); o.lathe([[-h * .88, rr + .004], [-h * .99, mid(.5)], [-h * .9, crown(h * .9) - .006], tr[0]], SIDE, sg); o.lathe(tr, S.at ? RUB : TREAD, sg); o.lathe([tr[tr.length - 1], ...sw], SIDE, sg);
  if (S.at) for (let i = 0; i < 20; i++) for (const s of [-1, 1]) { // arazi dişleri: ortada iki sıra, omuzda yanağa sarkan bloklar
    const st = TAU / 20, a = (i + (s > 0 ? 0 : .5)) * st, f = i % 2 ? .06 : 0, bx = (xa, xb, a0, a1, sk, rb0, rb1, xo) => { const T = [[xa, a0], [xb, a0 + sk], [xb, a1 + sk], [xa, a1]]; o.prism(T.map(([x, q], j) => pt(s * (j === 1 || j === 2 ? xo : x - .004), j === 1 || j === 2 ? rb1 : rb0, 0, a + s * q + (j < 2 ? -.008 : .008) * s)), T.map(([x, q]) => pt(s * x, r - .007 * (x / h) ** 2, 0, a + s * q)), TREAD, .45, 1); };
    bx(h * .05, h * (.42 - f), 0, st * .62, st * .2, r - .018, r - .018, h * .45); bx(h * .53, h * (.93 - f), st * .1, st * .72, -st * .06, r - .02, r - .046, h * 1.0);
  } else for (let i = 0; i < sg; i++) for (const s of [-1, 1]) { const a = i / sg * TAU, w = id === 'truck' ? .0055 : .0032, L = [[h * .62, crown(h * .62) + .0007, 0], [h * .8, crown(h * .8) + .0004, .012], [h * .915, crown(h * .9) - .0078, .02]].map(([x, q, d]) => [pt(s * x, q, -w * s, a + d * s, .16), pt(s * x, q, w * s, a + d * s, .16)]); o.sweep(L, () => TREAD); }
  { const q0 = mid(prot ? .52 : S.at ? .5 : .42), q1 = mid(prot ? .75 : S.at ? .69 : .66), m = S.txt ? WHITE : RELIEF, T = 'UFUK', w = (q1 - q0) * .82, sp = w * 1.5, th = (q1 - q0) * (S.txt ? .1 : .075); for (const b of [0, PI]) for (let c = 0; c < 4; c++) for (const [u0, v0, u1, v1] of GL[T[c]]) { const a = b - (c - 1.5) * sp / mid(.6), l = hypot((u1 - u0) * w, (v1 - v0) * (q1 - q0)), nx = -(v1 - v0) * (q1 - q0) / l * th, ny = (u1 - u0) * w / l * th; o.poly([[u0, v0, 1], [u1, v1, 1], [u1, v1, -1], [u0, v0, -1]].map(([u, v, s]) => { const q = mix(q0, q1, v) + ny * s; return pt(xs(q) + .0028, q, -((u - .5) * w + nx * s), a); }), m, [-9, 0, 0], 1); } }

  // ---- jant ağzı + namlu
  const dish = id === 'mus' ? h * .24 : id === 'truck' ? h * .1 : 0;
  if (id === 'suv') { o.lathe([[h * .86, rr + .013, .5], [h * .985, rr + .012], [h * 1.0, rr + .006], [h * 1.0, rr - .024], [h * .975, rr - .03], [h * .8, rr - .034, .5]], S.lip, sg); for (let i = 0; i < 18; i++) stud(o, h * .995, h * 1.0 + .006, rr - .009, (i + .5) / 18 * TAU, .0068, 5, CAP); }
  else { const a = id === 'mus' || id === 'truck' ? 1 : .8; o.lathe([[h * .9, rr + .007, .7], [h * .925, rr + .004], [h * .92, rr - .004], [h * .87, rr - .011, a], [dish || h * .7, rr - (dish ? .026 : .016), dish ? .75 : .6]], S.lip, sg); }
  o.lathe([[id === 'suv' ? h * .8 : dish || h * .7, rr - (id === 'suv' ? .034 : dish ? .026 : .016), .7], [xk, rr - .036, .22]], S.brl, sg); o.lathe([[xk + .003, rr - .034, .5], [xk + .003, 0, .4]], DARK, 20);
  { const a = .31, q = rr - .016, x = dish ? h * .8 : h * .66; stud(o, x - .012, x + .01, q - .008, a, .0055, 5, HAT); stud(o, x + .01, x + .022, q - .008, a, .0038, 5, RUB); } // supap

  // ---- delikli tabla
  let xc = xh; if (plate) {
    const { n, ra, rb, rc, hu, hv, x } = plate, e = n > 9 ? 3 : n > 6 ? 4 : 5, U = PI / n, sq = []; for (let s = 0; s < 4; s++) for (let i = 0; i < e; i++) { const t = i / e * 2 - 1; sq.push(s === 0 ? [t, -1] : s === 1 ? [1, t] : s === 2 ? [-t, 1] : [-1, -t]); }
    const nr = q => { const d = (x(q + .001) - x(q - .001)) / .002, l = hypot(1, d); return [1 / l, -d / l]; }, V3 = (X, q, a, k, m = face) => { const [nx, ny] = nr(q); return o.v(X, q * cos(a), q * sin(a), nx, ny * cos(a), ny * sin(a), m, k); };
    const I = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, id0 = [], wall = []; for (const [u, v] of sq) { const q = v < 0 ? mix(rc, ra, -v) : mix(rc, rb, v), l = hypot(u, v), qh = rc + v / l * hv, ah = a + u / l * hu / qh; id0.push(V3(x(q), q, a + u * U, 1), V3(x(qh), qh, ah, 1)); wall.push([qh, ah, u / l, v / l]); } const c = sq.length; for (let j = 0; j < c; j++) { const g = (j + 1) % c; I.push(id0[j * 2], id0[j * 2 + 1], id0[g * 2], id0[g * 2], id0[j * 2 + 1], id0[g * 2 + 1]); }
      const W = wall.map(([q, s, u, v]) => { const ny = -v * cos(s) + u * sin(s), nz = -v * sin(s) - u * cos(s); return [o.v(x(q), q * cos(s), q * sin(s), 0, ny, nz, side, .9), o.v(x(q) - .014, q * cos(s), q * sin(s), 0, ny, nz, side, .4)]; }); for (let j = 0; j < c; j++) { const g = (j + 1) % c; I.push(W[j][0], W[j][1], W[g][0], W[g][0], W[j][1], W[g][1]); } }
    o.idx(I); o.lathe([[(id === 'suv' ? -h * .02 : dish || h * .45) - .004, rr - .02, .55], [x(rb), rb, .95], [x(rb), rb - .0005]], face, sg); xc = x(ra); if (id !== 'truck') o.lathe([[xc - .0005, ra + .002], [xc, ra - .004], [xc, .03]], face, 24); else o.lathe([[xc, ra + .002], [xc, .12]], face, 40);
  }

  // ---- göbek, bijon, kapak
  if (id === 'truck') { o.lathe([[xc - .004, .142, .6], [xc + .016, .14], [xc + .02, .134], [xc + .024, .122, .8], [h * .84, .112, .9], [h * .92, .106], [h * .93, .09], [h * .9, .086, .6], [h * .9, .05, .8], [h * .96, .046], [h * .97, 0]], [0x8d9195, .55, .42], 24); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; stud(o, xc, xc + .03, .1675, a, .0165, 6, NUT, .8); } }
  else if (id === 'tof') { o.lathe([[xc - .004, .078, .5], [xc + .007, .0775, .8], [xc + .012, .074], [xc + .013, .069, .75], [xc + .0125, .0655, .6], [xc + .019, .056], [xc + .0235, .038], [xc + .0255, .018], [xc + .026, 0]], [0xc6cace, .92, .17], 32); }
  else {
    const lock = id === 'gt', np = id === 'suv' || id === 'ran' ? 6 : 5, pr = id === 'suv' ? .066 : id === 'kale' ? .058 : .053, cr = id === 'mus' ? .034 : id === 'suv' ? .043 : .031; if (!plate) o.lathe([[xh - .045, rh * 1.02, .3], [xh - .007, rh, .85], [xh, rh * .94], [xh + .001, rh * .8], [xh - .003, cr + .002, .8]], face, 30); else if (id === 'van') xc += .002;
    if (lock) { o.lathe([[xh - .004, .047, .4], [xh + .006, .045], [xh + .008, .036]], NUT, 24); const L = (x, w) => Array.from({ length: 12 }, (_, i) => pt(x, i % 2 ? w : w * .88, 0, i / 12 * TAU)); o.prism(L(xh + .004, .031), L(xh + .022, .029), [0x7c1416, .8, .3], .6, 1); o.lathe([[xh + .0235, .019, .8], [xh + .0225, .017, .5], [xh + .0225, 0, .9]], CAP, 14); }
    else { for (let i = 0; i < np; i++) { const a = (i + .5) / np * TAU; if (!plate) { const L = []; for (let j = 0; j < 8; j++) L.push(pt(xc + .0022, pr + cos(j / 8 * TAU) * .0125, sin(j / 8 * TAU) * .0125, a)); o.poly(L, side, [-9, 0, 0], .3); } stud(o, xc - .002, xc + (plate ? .02 : .011), pr, a, .0088, 6, NUT, .82); }
      const cx = xc + (id === 'suv' ? .042 : id === 'mus' ? .02 : .007); o.lathe([[xc - .005, cr + .001, .5], [cx - .004, cr], [cx, cr - .004]], id === 'mus' ? S.lip : id === 'suv' ? HAT : side, 20); o.lathe([[cx, cr - .004], [cx + .0015, cr * .5], [cx + .002, 0]], id === 'mus' ? S.lip : CAP, 20); if (id !== 'mus' && id !== 'suv') o.lathe([[cx + .003, cr * .56], [cx + .003, cr * .4]], NUT, 18); }
  }

  // ---- fren: kanallı disk + kaliper (malzeme sabit tutar)
  const Rd = min(S.Rd, rr - .052), ri = max(.06, Rd * .56); o.lathe([[xb - .03, Rd - .001, .8], [xb - .021, Rd], [xb - .015, Rd - .003, .15], [xb - .009, Rd], [xb, Rd - .001, .9], [xb, ri, .8]], STEEL, id === 'truck' ? 20 : 36); o.lathe([[xb, ri, .4], [xb + .012, ri - .008], [xb + .014, 0, .6]], HAT, 20);
  if (S.drill) for (let i = 0; i < 30; i++) { const q = mix(ri + .012, Rd - .01, (i % 3 + .5) / 3), a = i / 30 * TAU + (i % 3) * .05, w = .0032; o.poly([[1, 0], [0, 1], [-1, 0], [0, -1]].map(([u, v]) => pt(xb + .0015, q + u * w, v * w, a)), DARK, [-9, 0, 0], .5); }
  o.fl = 2; { const c = B.calCol !== undefined ? [B.calCol, S.cal[1], S.cal[2]] : S.cal, R = [], ac = .62, aw = .4, xo = xb + (id === 'truck' ? .035 : .03), n = 6, sec = (a, z) => [[xb - .036, Rd * .78, .5], [xb - .036, Rd + .009, .6], [xo - .01, Rd + .01, .9], [xo, Rd + .001], [xo + .001, Rd * .8 * z], [xo - .007, Rd * .66 * z, .8], [xb + .003, Rd * .66 * z, .4]].map(([x, q, k]) => pt(x, q, 0, a, k)); for (let i = 0; i <= n; i++) R.push(sec(ac - aw + i / n * aw * 2, i % n ? 1 : 1.06)); o.sweep(R, () => c); for (const L of [R[0], R[n]]) o.poly(L, c, R[n / 2][3], .7); for (const s of [-.17, .17]) stud(o, xo - .004, xo + .004, Rd * .84, ac + s, .013, 6, HAT); }
  return o.done();
}

// Tekerlek malzemesi: parça başına metal/pürüz (uv) ve dönmeyen kaliper. car.js: wheelMaterial(std({vertexColors:true,roughness:.55,metalness:.3}, ...)); kir vb. eklemeler önce/sonra yapılabilir
export function wheelMaterial(m) {
  const f = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m), put = (sh, w, t, c) => { if (sh[w].includes(t)) sh[w] = sh[w].replace(t, t + '\n' + c); };
  m.onBeforeCompile = (sh, R) => {
    put(sh, 'vertexShader', '#include <common>', 'varying vec4 vWm;vec2 wCs;'); put(sh, 'vertexShader', '#include <beginnormal_vertex>', `vWm=vec4(uv.x>1.5?uv.x-2.:uv.x,uv.y,0.,position.x);wCs=vec2(1.,0.);{vec3 wP=vec3(0.,position.yz);
#ifdef USE_INSTANCING
wP=mat3(instanceMatrix)*wP;
#endif
vWm.z=(mat3(modelMatrix)*wP).y;}
if(uv.x>1.5){mat3 wM=mat3(modelMatrix);
#ifdef USE_INSTANCING
wM=wM*mat3(instanceMatrix);
#endif
vec3 wU=vec3(0.,1.,0.)*wM;wCs=normalize(wU.yz+vec2(1e-5,0.));objectNormal.yz=vec2(objectNormal.y*wCs.x-objectNormal.z*wCs.y,objectNormal.y*wCs.y+objectNormal.z*wCs.x);}`);
    put(sh, 'vertexShader', '#include <begin_vertex>', 'transformed.yz=vec2(transformed.y*wCs.x-transformed.z*wCs.y,transformed.y*wCs.y+transformed.z*wCs.x);');
    put(sh, 'fragmentShader', '#include <common>', 'varying vec4 vWm;'); put(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'roughnessFactor=vWm.y;'); put(sh, 'fragmentShader', '#include <metalnessmap_fragment>', 'metalnessFactor=vWm.x;'); put(sh, 'fragmentShader', '#include <aomap_fragment>', '{float wA=mix(1.,.38,smoothstep(.02,.26,vWm.z))*mix(.4,1.,smoothstep(-.02,.09,vWm.w));reflectedLight.indirectDiffuse*=wA;reflectedLight.indirectSpecular*=mix(1.,wA,.8);reflectedLight.directDiffuse*=mix(1.,wA,.35);}'); /* çamurluk içi ve jant arkası göğü görmez */ f?.call(m, sh, R);
  }; m.customProgramCacheKey = () => (k ? k() : '') + '|teker'; return m;
}
