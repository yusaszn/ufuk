// Sivil trafik: sedan, van, hb (küçük hatchback), taksi (sarı sedan). Trafikte lod=1 (en çok 4000 üçgen, örnekli çizim)
// lod=1 gövdesi 26 kesitli: cam altı/üstü ve bagaj köşesi gibi kırıklar o kesitlerin z'sine oturtuldu (sedan .938 .247 -.931 -1.717, hb .84 .22 -1.5 -1.9, van 1.001 1.698)
const TRM = ['#121315', { rough: .72 }], KARA = 0x0b0c0e;

// --- yardımcılar ---
// düz çokgen: uzakta tek yüz, yakında pahlı plaka
const lev = (K, w, P, o = .01) => { if (!K.lod) return K.on(w, K.plate(K.dens(P, .06), o, .003)); let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) P = P.slice().reverse(); const V = [], I = []; P.forEach(([u, v]) => V.push(u, v, o)); for (let i = 1; i < P.length - 1; i++) I.push(0, i, i + 1); return K.on(w, K.raw(V, I)); };
const dd = (x, y, w, h, k = 0) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2 + k, y + h / 2], [x - w / 2 + k, y + h / 2]];
// köşeyi dönen bant (far/stop): d 1 ön -1 arka, xi yüzdeki iç uç, ze yandaki uç, lo/hi(q) alt-üst kenar, q 0 iç → 1 yan; q0..q1 parçası çizilir
const kose = (K, s, d, xi, ze, lo, hi) => {
  const { F, e, lerp, smooth } = K, kos = y => { let a = 0, b = 2.3; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; F.S(d * e, m)[1] < y ? a = m : b = m; } return F.S(d * e, a); }, [X0, , Z0] = kos((lo(.4) + hi(.4)) / 2), A = X0 - xi, B = Math.abs(Z0 - ze), T = A + B, c = A / T;
  const pt = (q, y, h) => { const [X, , Z] = kos(y); if (q <= c) { const x = lerp(xi, X, q / c), w = smooth(X - .08, X, x); return [s * (x + h * w), y, F.face(d, x, y) + d * h * (1 - .3 * w)]; } const z = lerp(Z, ze, (q - c) / (1 - c)); return [s * (F.sideX(z, y) + h), y, z + d * h * .7 * smooth(.08, 0, Math.abs(z - Z))]; }; return { pt, c, T };
};
const sar = (K, s, d, xi, ze, lo, hi, o = .012, q0 = 0, q1 = 1) => {
  const { lod } = K, { pt, c, T } = kose(K, s, d, xi, ze, lo, hi), Q = [q0], b = lod ? [c * .45, c - .065 / T, c, c + .07 / T, c + (1 - c) * .55] : Array.from({ length: 23 }, (_, i) => (i + 1) / 24).concat(c - .03 / T, c - .012 / T, c, c + .02 / T); for (const q of b.sort((x, y) => x - y)) if (q > q0 + .01 && q < q1 - .01) Q.push(q); Q.push(q1);
  const P = [], I = [], m = lod ? 3 : 5; if (lod) o += .009; Q.forEach((q, i) => { const l = lo(q), h = hi(q); (lod ? [[l, o - .004], [(l + h) / 2, o], [h, o - .004]] : [[l, -.004], [l + .002, o * .8], [(l + h) / 2, o], [h - .002, o * .8], [h, -.004]]).forEach(([y, f]) => P.push(...pt(q, y, f))); if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j, b = a + m; s * d > 0 ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }); return K.raw(P, I);
};
// far merceği: bandın üstünde yuvarlak (uzakta altıgen) ışık veren göz; q band boyunca, v yükseklikte 0..1
const mercek = (K, s, f, q, v, r) => { const { pt, T } = kose(K, s, 1, f.xi, f.ze, f.lo, f.hi), y = f.lo(q) + (f.hi(q) - f.lo(q)) * v, n = K.lod ? 7 : 22, o = K.lod ? .031 : .018, h = (k, d) => { const P = [...pt(q, y, d + (K.lod ? 0 : .004))], I = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.28318; P.push(...pt(q + Math.cos(a) * r * k / T, y + Math.sin(a) * r * k, d)); const j = (i + 1) % n + 1; if (!K.lod) s > 0 ? I.push(0, i + 1, j) : I.push(0, j, i + 1); else if (i && i < n - 1) s > 0 ? I.push(1, i + 1, j) : I.push(1, j, i + 1); } return K.raw(P, I); }; if (!K.lod) K.add(h(1.22, o - .003), 0x0b0c0e, .3, .3); K.lamp(h(1, o)); };
// atlasta plaka (örnekli trafikte ayrı plaka ağı çizilmez)
const plaka = (A, r, x, y, t) => { if (!A.lod) return; const p = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]]; A.fill(r, p(x - .262, y - .06, x + .262, y + .06), '#1a1c1f', { rough: .5 }); A.fill(r, p(x - .255, y - .053, x + .255, y + .053), '#f1f2ec', { rough: .45 }); const q = r === 're' ? 1 : -1; A.fill(r, p(x + q * .255, y - .053, x + q * .21, y + .053), '#1546a8', { rough: .45 }); A.on(r, (g, i) => { if (i) return; const [[X, Y]] = A.Pt(r, [[x - q * .022, y - .037]]); g.translate(X, Y); g.scale(1, A.ky / 470); g.fillStyle = '#121317'; g.font = '700 50px "Arial Narrow",Arial'; g.textAlign = 'center'; g.fillText(t, 0, 0, 218); }); };
// dış ayna: gövde renkli kabuk, siyah taban, ayna camı
const ayna = (K, z, { w = .098, h = .07, d = .15, dy = .085, out = .13, c } = {}) => K.both(s => {
  const { F, lod } = K, y0 = F.belt(z), x0 = F.sideX(z, y0), x = x0 + out, y = y0 + dy, n = lod ? 8 : 26, R = lod ? [[1, 0], [.98, .5], [.55, 1]] : [[.97, 0], [1, .06], [1.01, .3], [.95, .6], [.8, .84], [.5, .97], [.2, 1]], k = v => Math.sign(v) * Math.abs(v) ** .55, U = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 6.28318, u = k(Math.cos(a)), v = k(Math.sin(a)); return [u * w, v * h * (1 + .1 * u * s) + (v < 0 ? .012 * (1 - u * s) : 0)]; }), P = [], I = [];
  for (const [r, f] of R) for (const [u, v] of U) P.push(s * x + u * r - s * .03 * f, y + v * r, z + f * d); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } for (let i = 1; i < n - 1; i++) { const a = (R.length - 1) * n; I.push(a, a + i, a + i + 1); } const g = K.raw(P, I); c === undefined ? K.paint(g) : K.add(g, c, .6, .1);
  const yuz = (r, f, col, ro, m) => { const V = [], J = []; U.forEach(([u, v]) => V.push(s * x + u * r, y + v * r, z + f)); for (let i = 1; i < n - 1; i++) J.push(0, i + 1, i); K.add(K.raw(V, J), col, ro, m); }; yuz(1, .001, 0x0a0b0c, .6, 0); yuz(.86, -.004, 0x8f9aa4, .04, .95);
  K.add(K.box(out + .02, .03, .07, s * (x0 + out * .42), y0 + .025, z + .04, 0, 0, s * .3), 0x0c0d0e, .6, 0);
});
// yan yüzde aşağı doğru sönen gölge: uzak modelde keskin omuz çizgisi etkisi
const golge = (A, L, h, a) => { for (let k = 1; k <= 6; k++) A.on('side', (g, i) => { if (!i) return; A.poly(g, A.Pt('side', [...L, ...L.slice().reverse().map(([z, y]) => [z, y - h * k / 6])])); g.fillStyle = `rgba(0,90,0,${a / 5})`; g.fill(); }); };
const kollar = (K, c) => { for (const [z, y] of K.A.doors) { const g = K.on('S', K.plate(K.lod ? dd(z, y, .17, .028) : K.dens(K.rr(.17, .026, .012, z, y), .05), .02, .007)); c === undefined ? K.paint(g) : K.add(g, c, .6, .1); } };
// davlumbaz (K.arch) yüzleri tekere bakmalı: ters sarılmışsa çevir (yoksa tek yüzlü uzak malzemede kemer boşluğundan gökyüzü görünür)
const davlumbaz = K => { for (const { g } of K.out.T.slice(0, K.out.T.length)) { const p = g.attributes.position, n = g.attributes.normal, I = g.index; if (!I) continue; let d = 0; const yan = Math.abs(p.getX(0) - p.getX(1)) < 1e-4; for (let i = 0; i < p.count; i++) d += yan ? n.getX(i) * Math.sign(p.getX(i)) : p.getY(i) > K.F.wy + .1 ? -n.getY(i) : 0; if (K.lod && p.count > 12) for (let i = 0; i < p.count; i++) { const y = p.getY(i) - K.F.wy, c = p.getZ(i) > 0 ? K.B.zf : K.B.zr; if (y > 0) p.setXYZ(i, p.getX(i), K.F.wy + y * 1.02, c + (p.getZ(i) - c) * 1.02); } if (d < 0) { const a = I.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; } } };
// tavan anteni (köpekbalığı yüzgeci)
const anten = (K, z) => { const y = K.F.topY(z, 0) - .004; K.paint(K.raw([-.022, y, z + .07, .022, y, z + .07, .02, y, z - .06, -.02, y, z - .06, 0, y + .055, z - .055], [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]).toNonIndexed()); K.out.paint[K.out.paint.length - 1].g.computeVertexNormals(); };

// --- binek ortak: o = { far:{xi,ze,lo,hi}, stop:{..}, iz üst ızgara, alt alt ızgara, .. } ---
const binek = o => ({
  paintAtlas(A) {
    const { F, lod } = A, e = A.B.L / 2, bel = (z0, z1, dy = 0) => Array.from({ length: 13 }, (_, i) => { const z = z0 + (z1 - z0) * i / 12; return [z, F.belt(z) + dy]; });
    // yan: omuz çizgisi gölgesi, alt kapı kırığı, bel çıtası, yakıt kapağı, tampon birleşimi
    golge(A, bel(-e + .32, e - .5, -.125), .085, .34); golge(A, [[A.B.zf - .42, .40], [A.B.zr + .42, .43]], .1, .3);
    const W = A.B.win; A.line('side', bel(W[0][0] - .02, W[3][0] + .02, .012), o.krom ? '#aeb4ba' : '#0c0d0e', .016, { rough: .22 });
    A.seam('side', A.rr(.17, .15, .03, A.B.zr - .06, F.belt(A.B.zr) - .115), { r: .02, closed: 1 }); A.seam('side', o.sf); A.seam('side', o.sr);
    // teker kemerinde ince siyah dudak (uzakta davlumbaz boşluğu açık renk görünmesin)
    for (const z of [A.B.zf, A.B.zr]) A.line('side', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [z + Math.cos(a) * F.R, F.wy + Math.sin(a) * F.R]; }), '#0a0b0c', .02, { rough: .8 });
    // kaput
    { const h0 = A.B.ws[1] + .05, h1 = e - .24, P = []; for (let i = 0; i <= 10; i++) { const z = h0 + (h1 - h0) * i / 10; P.push([z, F.S(z, 2.1)[0] * (.93 - .06 * i / 10)]); } A.seam('top', [...P, [h1 + .05, P[10][1] * .6], [h1 + .07, 0], [h1 + .05, -P[10][1] * .6], ...P.slice().reverse().map(([z, x]) => [z, -x])], { w: lod ? .012 : .0075 }); A.line('top', [[h0 - .03, -.7], [h0 + .01, -.35], [h0 + .02, 0], [h0 + .01, .35], [h0 - .03, .7]], '#0b0c0d', .035, { rough: .7 }); }
    // tavan olukları
    for (const s of [1, -1]) A.seam('top', Array.from({ length: 9 }, (_, i) => { const z = A.B.ws[0] - .02 + (A.B.rwz[1] + .03 - A.B.ws[0]) * i / 8; return [z, s * F.S(z, 2.12)[0]]; }), { w: .012 });
    // ön yüz
    A.fill('fr', [[-.8, .1], [.8, .1], [.8, F.bot(e) + .045], [-.8, F.bot(e) + .045]], ...TRM);
    for (const [P, n] of [[o.iz, o.izn ?? 2], [o.alt, o.altn ?? 4]]) { A.hole('fr', P, { r: .012, edge: .006 }); if (lod) { const ys = P.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys), x = Math.min(...P.filter(p => p[0] > 0).map(p => p[0])); for (let i = 0; i < n; i++) { const y = a + (b - a) * (i + .5) / n; A.line('fr', [[-x + .02, y], [x - .02, y]], '#2a2c2f', .009, { rough: .35 }); } } }
    for (const s of [1, -1]) A.fill('fr', o.sis.map(([x, y]) => [x * s, y]), '#0c0d0f', { rough: .6, r: .01 });
    A.seam('fr', [[-.95, o.kap], [.95, o.kap]], { w: .006 });
    // arka yüz: bagaj kapağı, plaka yuvası, alt difüzör
    A.seam('re', o.bag, { r: .03 }); A.sink('re', A.rr(.62, .17, .03, 0, o.pl), .45, { r: .03 }); A.fill('re', o.dif, ...TRM); A.seam('re', [[-.95, o.tmp], [.95, o.tmp]], { w: .006 });
    plaka(A, 'fr', 0, o.pf, o.no || '41 KC 264'); plaka(A, 're', 0, o.pl, o.no || '41 KC 264'); o.boya?.(A);
  },
  parts(K) {
    davlumbaz(K); const { lod, F } = K, f = o.far, t = o.stop, ara = (g, a, b) => [q => g.lo(q) + (g.hi(q) - g.lo(q)) * a, q => g.lo(q) + (g.hi(q) - g.lo(q)) * b];
    K.both(s => {
      // far: koyu parlak yuva, içinde krom mercekler, ince gündüz ledi
      K.add(sar(K, s, 1, f.xi, f.ze, f.lo, f.hi, .006), 0x15181b, .07, .25);
      for (const [a, b, c, d] of f.mer) K.add(sar(K, s, 1, f.xi, f.ze, ...ara(f, c, d), .012, a, b), 0x7d858d, .16, .92); for (const m of f.goz) mercek(K, s, f, ...m); K.led(sar(K, s, 1, f.xi, f.ze, ...ara(f, ...f.led), .016, .03, f.lq || .9));
      K.sig(s, sar(K, s, 1, f.xi, f.ze, ...ara(f, .3, .7), .013, .84, .95));
      // stop: koyu kırmızı cam, led çerçeve, sinyal, geri vites
      K.add(sar(K, s, -1, t.xi, t.ze, t.lo, t.hi, .008), 0x3c0508, .08, .1);
      for (const [a, b, c, d] of t.led) K.tail(sar(K, s, -1, t.xi, t.ze, ...ara(t, c, d), .017, a, b)); K.sig(s, sar(K, s, -1, t.xi, t.ze, ...ara(t, ...t.sin.slice(2)), .017, t.sin[0], t.sin[1])); K.add(sar(K, s, -1, t.xi, t.ze, ...ara(t, ...t.ger.slice(2)), .016, t.ger[0], t.ger[1]), 0xc4c9cc, .15, .3);
      const [sx, sy, sw = .1] = o.sisL; K.ff(lev(K, 'fr', dd(s * sx, sy, sw, .036), .012)); K.rf(lev(K, 're', dd(s * o.rf[0], o.rf[1], .17, .032), .012));
    });
    // ızgara çıtası ve nötr amblem
    const [x, y] = o.cita; K.add(K.strip('fr', [[-x, y], [x, y]], .014, .01, .003), 0xb4bac0, .2, .9); for (const w of ['fr', 're']) K.add(K.on(w, K.plate(K.circ(.036, 0, w === 'fr' ? o.amb[0] : o.amb[1], lod ? 6 : 24), .014)), 0xc0c5ca, .18, .95);
    if (!lod) { K.grille('fr', o.iz, { n: 3, d: .05, w: .008 }); K.grille('fr', o.alt, { n: 5, d: .07, w: .008 }); K.wipers(); K.exhaust(-.48, F.bot(-K.e) - .03, .024, { len: .34, z: -K.e + .24, c: 0x55585c }); }
    if (o.ust) K.tail(K.strip('top', [[o.ust, -.13], [o.ust, .13]], .022, .012, .004)); ayna(K, K.B.ws[1] - .22); kollar(K); anten(K, K.B.rwz[1] + .16); K.plateF(o.pf); K.plateR(o.pl);
    o.ek?.(K);
  },
});

const LS = {
  far: { xi: .4, ze: 1.7, lo: q => .565 + .135 * q ** 1.4, hi: q => .662 + .125 * q ** 1.05, mer: [[.06, .6, .3, .92]], goz: [[.17, .6, .032], [.4, .6, .041]], led: [.05, .2], lq: .72 },
  stop: { xi: .37, ze: -1.93, lo: q => .79 + .055 * q ** 2, hi: q => .915 + .045 * q, led: [[.03, .97, .74, .92], [.03, .27, .1, .3], [.36, .97, .1, .3]], sin: [.42, .68, .45, .6], ger: [.06, .26, .42, .64] },
  iz: [[-.33, .553], [.33, .553], [.398, .6], [.388, .672], [-.388, .672], [-.398, .6]], izn: 0, alt: [[-.475, .245], [.475, .245], [.41, .412], [-.41, .412]], altn: 0, sis: [[.535, .25], [.672, .262], [.682, .472], [.645, .465], [.528, .34]], sisL: [.604, .3, .09], kap: .694, cita: [.33, .545], amb: [.615, .965],
  sf: [[1.72, .71], [1.61, .575]], sr: [[-1.94, .79], [-1.86, .66], [-1.63, .57]], bag: [[-.6, 1.02], [-.53, .8], [-.5, .68], [.5, .68], [.53, .8], [.6, 1.02]], dif: [[-.68, .2], [.68, .2], [.56, .47], [-.56, .47]], tmp: .665, rf: [.6, .5], pl: .8, pf: .47, ust: -.965, krom: 1,
  boya(A) { // Egea/Megane sınıfı yüz: petek noktalı ızgara, krom çerçeveli sis yuvası, kaputta iki keskin hat, bagajda krom bıçak
    const nk = (P, dx, dy, r, c) => { const ys = P.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys), w = y => { let m = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) m = Math.max(m, p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); return m; }; for (let y = a + dy * .7, k = 0; y < b - dy * .3; y += dy, k++) { const m = w(y) - .014; for (let x = k % 2 ? dx / 2 : 0; x < m; x += dx) for (const s of x ? [1, -1] : [1]) A.fill('fr', [[s * x - r, y], [s * x, y - r * .7], [s * x + r, y], [s * x, y + r * .7]], c, { rough: .3 }); } };
    if (A.lod) { nk(LS.iz, .036, .02, .0085, '#8d949b'); nk(LS.alt, .046, .028, .011, '#3a3e42'); A.line('fr', LS.iz, '#1a1c1e', .012, { closed: 1, rough: .4 }); }
    for (const s of [1, -1]) { A.line('fr', [[.522, .34], [.64, .474], [.686, .482]].map(([x, y]) => [x * s, y]), '#c3c9ce', .014, { rough: .2 }); A.on('top', (g, i) => { if (i) for (let k = 1; k <= 6; k++) { const L = [[.98, .6], [1.45, .54], [2.0, .4]]; A.poly(g, A.Pt('top', [...L, ...L.slice().reverse().map(([z, x]) => [z, x + .1 * k / 6])].map(([z, x]) => [z, x * s]))); g.fillStyle = 'rgba(0,90,0,.06)'; g.fill(); } }); }
    A.line('re', [[-.35, .925], [.35, .925]], '#b4bac0', .016, { rough: .2 }); for (const s of [1, -1]) A.fill('re', A.rr(.15, .05, .015, s * .46, .27), '#a9afb5', { rough: .22 }); },
};
// omuz ve kapı heykeli: t .7 satırı dışa, .88 içe (uzak modelin satırları), eşik dışa
const yanFn = (a, b) => (z, t, p, o) => { if (t <= 1) { const { smooth: s } = o, k = s(o.e - .05, o.e - .6, Math.abs(z)); p[0] += k * (a * s(.45, .7, t) * s(1, .72, t) - b * s(.2, .45, t) * s(.7, .46, t) + .012 * s(.3, .12, t) * s(0, .1, t)); } else if (t > 2 && o.k < .3 && z > 0) p[1] += .012 * o.smooth(.5, .62, Math.abs(p[0])) * o.smooth(.8, .7, Math.abs(p[0])) * o.smooth(.95, 1.2, z) * o.smooth(2.25, 1.9, z); };
const SPEC = {
  L: 4.6, zf: 1.38, zr: -1.36, r: .32, tr: .76, rw: .21, spokes: 7, arch: 0, light: 'plain', gap: .035, flare: .022, flareW: .3, crown: .014, roof: .665,
  top: [[-2.3, 1.03], [-2.205, 1.125], [-2.06, 1.118], [-1.875, 1.116], [-1.717, 1.13], [-1.58, 1.192], [-1.222, 1.35], [-.931, 1.436], [-.736, 1.462], [-.494, 1.478], [-.247, 1.484], [0, 1.474], [.247, 1.436], [.494, 1.298], [.938, 1.02], [1.085, 1.0], [1.42, .957], [1.726, .902], [1.879, .872], [2.06, .838], [2.205, .796], [2.3, .738]],
  belt: [[-2.3, .95], [-2.205, 1.005], [-1.717, 1.0], [-.931, .982], [0, .958], [.738, .938], [1.085, .922], [1.42, .892], [1.726, .845], [1.879, .82], [2.06, .784], [2.205, .744], [2.3, .702]],
  w: [[-2.3, .755], [-2.205, .815], [-2.06, .85], [-1.717, .876], [-1.2, .885], [0, .888], [1.0, .884], [1.42, .876], [1.726, .858], [1.879, .84], [2.06, .806], [2.205, .76], [2.3, .7]],
  bot: [[-2.3, .34], [-2.06, .25], [-1.72, .2], [1.72, .18], [2.1, .19], [2.3, .225]], ws: [.247, .925], rwz: [-1.68, -.94], win: [[-1.5, .05], [-1.08, .95], [.2, 1], [.86, .04]], pill: [-.38, -1.1], doors: [[.8, -.38], [-.38, -1.0]], oto: { fr: 0, re: 0, hood: 0 },
  nose: { r: .06, c: .15, prof: [[.22, -.03], [.31, .005], [.42, .012], [.53, 0], [.6, -.015], [.7, -.045]] }, tail: { r: .055, c: .1, prof: [[.34, -.05], [.46, .005], [.61, .012], [.67, -.03], [.77, -.05], [.9, -.04], [1.02, 0]] },
};
export const sedan = { spec: SPEC, shape: yanFn(.014, .012), ...binek(LS) };

// Taksi: aynı sedan, sarı boya (traffic rengi verir), yanda damalı bant, tavanda ışıklı tabela
const HRF = { T: [7, 2, 2, 2, 2], A: [2, 5, 7, 5, 5], K: [5, 6, 4, 6, 5], S: [7, 4, 7, 1, 7], I: [2, 2, 2, 2, 2] };
export const taksi = { spec: { ...SPEC }, shape: sedan.shape, ...binek({ ...LS, krom: 0, no: '41 T 2607',
  boya(A) { LS.boya(A); const F = A.F, h = .036, n = 46, z0 = A.B.zf - .5, z1 = A.B.zr + .5; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) if ((i + r) % 2 === 0) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, y = z => F.belt(z) - .25 - r * h; A.fill('side', [[a, y(a)], [b, y(b)], [b, y(b) - h], [a, y(a) - h]], '#0b0c0d', { rough: .4 }); } },
  ek(K) { const y = K.F.topY(-.2, 0) + .062, z = -.2; K.add(K.box(.46, .02, .16, 0, y - .062, z), 0x121315, .6, 0); K.add(K.ex([[z - .075, y - .055], [z + .075, y - .055], [z + .05, y + .07], [z - .05, y + .07]], .42, .012), 0xf3dc8a, 2.4, .42); // pürüz > 1.5: kendinden ışıklı (car.js trim)
   
    const u = .0165, P = [], I = []; [...'TAKSI'].forEach((c, i) => [...HRF[c], c === 'I' ? 2 : 0].forEach((m, r) => { if (r === 5) r = -1.35; let a = -1; for (let q = 0; q <= 3; q++) { const on = q < 3 && m >> (2 - q) & 1; if (on && a < 0) a = q; if (!on && a >= 0) { for (const s of [1, -1]) { const x0 = ((i - 2) * 4 - 1.5 + a) * u * 1.12, x1 = ((i - 2) * 4 - 1.5 + q) * u * 1.12, y1 = y + .037 - r * u, y0 = y1 - u * (r < 0 ? .7 : 1), zz = Y => z + s * (.0775 - (Y - y + .055) * .2), k = P.length / 3; P.push(s * x0, y0, zz(y0), s * x1, y0, zz(y0), s * x1, y1, zz(y1), s * x0, y1, zz(y1)); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } a = -1; } } })); K.add(K.raw(P, I), 0x0a0a0b, .6, 0); } }) };

// Küçük hatchback
export const hb = {
  spec: { L: 4.1, zf: 1.22, zr: -1.36, r: .31, tr: .74, rw: .2, spokes: 7, arch: 0, light: 'plain', gap: .035, flare: .026, flareW: .3, crown: .014, roof: .65,
    top: [[-2.05, .98], [-1.985, 1.03], [-1.875, 1.075], [-1.611, 1.362], [-1.479, 1.395], [-1.1, 1.438], [-.6, 1.468], [-.2, 1.475], [.05, 1.46], [.24, 1.425], [.45, 1.31], [.86, 1.035], [1.0, 1.01], [1.29, .968], [1.55, .915], [1.7, .872], [1.84, .832], [1.96, .79], [2.05, .732]],
    belt: [[-2.05, .93], [-1.97, .98], [-1.7, 1.015], [-1.3, 1.01], [-.8, .985], [0, .955], [.7, .932], [1.0, .915], [1.29, .885], [1.55, .84], [1.7, .802], [1.84, .775], [1.96, .738], [2.05, .696]],
    w: [[-2.05, .75], [-1.96, .806], [-1.84, .835], [-1.5, .856], [-1.0, .864], [0, .866], [.9, .862], [1.29, .853], [1.55, .834], [1.7, .81], [1.84, .775], [1.96, .73], [2.05, .675]],
    bot: [[-2.05, .33], [-1.85, .24], [-1.6, .2], [1.55, .18], [1.85, .19], [2.05, .225]], ws: [.24, .85], rwz: [-1.865, -1.64], win: [[-1.56, .14], [-1.32, .93], [.2, 1], [.78, .04]], pill: [-.42], doors: [[.72, -.42], [-.42, -.98]], oto: { fr: 0, re: 0, hood: 0 },
    nose: { r: .06, c: .16, prof: [[.22, -.03], [.31, .005], [.42, .012], [.53, 0], [.6, -.015], [.7, -.045]] }, tail: { r: .06, c: .11, prof: [[.33, -.05], [.45, .01], [.59, .02], [.66, -.03], [.75, -.045], [.9, -.03], [.98, 0]] } },
  shape: yanFn(.016, .014),
  ...binek({ far: { xi: .38, ze: 1.53, lo: q => .56 + .14 * q ** 1.4, hi: q => .66 + .13 * q, mer: [[.08, .6, .28, .9]], goz: [[.2, .57, .034], [.43, .58, .043]], led: [.05, .19], lq: .7 },
    stop: { xi: .34, ze: -1.72, lo: q => .775 + .07 * q ** 1.6, hi: q => .9 + .07 * q, led: [[.03, .97, .72, .92], [.03, .3, .08, .28], [.38, .8, .08, .28]], sin: [.42, .75, .4, .62], ger: [.06, .28, .4, .62] },
    iz: [[-.36, .578], [.36, .578], [.365, .615], [-.365, .615]], izn: 1, alt: [[-.5, .275], [.5, .275], [.42, .43], [-.42, .43]], sis: [[.53, .3], [.66, .33], [.66, .45], [.52, .44]], sisL: [.6, .375], kap: .685, cita: [.37, .57], amb: [.632, .93],
    sf: [[1.55, .7], [1.45, .57]], sr: [[-1.74, .8], [-1.7, .68], [-1.62, .575]], bag: [[-.62, .98], [-.55, .78], [-.52, .64], [.52, .64], [.55, .78], [.62, .98]], dif: [[-.62, .2], [.62, .2], [.56, .46], [-.56, .46]], tmp: .62, rf: [.58, .5], pl: .8, pf: .49, ust: 0, no: '34 HB 5341',
    boya(A) { A.line('top', [[-1.85, .02], [-1.78, -.32]], '#08090a', .014, { rough: .6 }); },
    // tavan ucu rüzgârlığı, üçüncü stop
    ek(K) { const P = [], I = [], y = x => K.F.topY(-1.6, x); for (const [z, d] of [[-1.54, .006], [-1.72, -.012], [-1.71, -.036], [-1.62, -.03]]) for (const x of [-.53, -.3, 0, .3, .53]) P.push(x, (z > -1.55 ? K.F.topY(z, x) : y(x)) + d, z - .02 * (1 - (x / .53) ** 2) * (z < -1.7 ? 1 : 0)); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i, b = a + 5; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = K.raw(P, I).toNonIndexed(); g.computeVertexNormals(); K.paint(g); K.tail(K.box(.24, .013, .012, 0, y(0) - .023, -1.737)); } }),
};

// Panelvan
const VS = { stop: { xi: .765, ze: -2.36, lo: () => .86, hi: () => 1.36 }, far: { xi: .4, ze: 1.98, lo: q => .685 + .06 * q ** 1.6, hi: q => .835 + .13 * q ** 1.1 } };
export const van = {
  spec: { L: 4.9, zf: 1.5, zr: -1.45, r: .34, tr: .8, rw: .22, spokes: 6, wheelStyle: 'van', arch: 0, light: 'plain', box: 1, gap: .04, flare: .012, flareW: .26, roof: .815,
    top: [[-2.45, 1.955], [-2.4, 1.99], [-2.349, 2.02], [-2.192, 2.052], [-1.5, 2.078], [-.5, 2.085], [.518, 2.07], [.776, 2.035], [1.001, 1.915], [1.311, 1.61], [1.698, 1.222], [1.845, 1.152], [2.002, 1.105], [2.193, 1.05], [2.349, .99], [2.45, .915]],
    belt: [[-2.45, 1.12], [0, 1.12], [1.0, 1.105], [1.5, 1.07], [1.698, 1.045], [1.845, 1.01], [2.002, .97], [2.193, .935], [2.349, .9], [2.45, .86]],
    w: [[-2.45, .905], [-2.349, .925], [-1, .932], [1.2, .932], [1.5, .925], [1.698, .913], [1.845, .897], [2.002, .873], [2.193, .832], [2.349, .782], [2.45, .725]],
    bot: [[-2.45, .36], [-2.1, .27], [-1.9, .24], [2.0, .22], [2.25, .235], [2.45, .28]], ws: [1.0, 1.665], rwz: [-2.45, -2.38], win: [[.32, .07], [.32, .8], [.93, .84], [1.56, .04]], pill: [1.12], doors: [[1.33, .25]], oto: { fr: 0, re: 0, side: 1 },
    nose: { r: .06, c: .13, prof: [[.28, -.03], [.38, .012], [.5, .02], [.6, .004], [.7, -.01], [.92, -.055]] }, tail: { r: .04, c: .018, prof: [[.36, 0], [.5, .035], [.55, .03], [.67, -.02], [1.12, -.022], [1.5, -.03], [1.96, -.06]] } },
  shape(z, t, p, o) { const s = o.smooth; if (t <= 1) p[0] += s(o.e, o.e - .5, Math.abs(z)) * (.01 * s(.45, .7, t) * s(1, .8, t) - .01 * s(.2, .45, t) * s(.7, .5, t)); },
  paintAtlas(A) {
    const { F, lod } = A, e = 2.45;
    // yan: sürgülü kapı, ray, preslenmiş panel, plastik çıta, depo kapağı
    A.seam('side', [[.19, 1.93], [.19, .36], [-.95, .36], [-.95, .74], [-1.02, .8], [-1.02, 1.93]], { r: .05, closed: 1 }); A.line('side', [[-1.02, 1.1], [-2.18, 1.1]], '#0d0e0f', .02, { rough: .6 });
    for (const [a, b] of [[.1, -.93], [-1.12, -2.2]]) { const P = [[a, 1.22], [a, 1.84], [b, 1.84], [b, 1.22]]; A.sink('side', P, .16, { r: .07 }); A.on('side', (g, i) => { if (!i) return; A.poly(g, A.Pt('side', P), 24); g.strokeStyle = 'rgba(0,90,0,.3)'; g.lineWidth = 7; g.stroke(); }); }
    A.line('side', [[1.06, .62], [-1.01, .62]], TRM[0], .06, { rough: .72 }); A.line('side', [[-1.9, .62], [-2.4, .62]], TRM[0], .06, { rough: .72 }); golge(A, [[1.9, .98], [1.3, 1.06], [0, 1.075], [-2.4, 1.075]], .08, .25); A.seam('side', A.rr(.17, .17, .03, .48, .85), { r: .02, closed: 1 });
    A.seam('side', [[2.0, .74], [1.86, .62]]); A.line('side', [[2.5, .3], [2.0, .3], [1.86, .42], [2.0, .46], [2.5, .46]], TRM[0], .001); A.fill('side', [[2.5, .1], [1.9, .1], [1.87, .4], [2.5, .4]], ...TRM); A.fill('side', [[-2.5, .1], [-1.86, .1], [-1.84, .56], [-2.5, .56]], ...TRM);
    for (const z of [A.B.zf, A.B.zr]) A.line('side', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * Math.PI; return [z + Math.cos(a) * F.R, F.wy + Math.sin(a) * F.R]; }), '#0a0b0c', .022, { rough: .8 });
    for (const s of [1, -1]) A.seam('top', [[.75, s * .72], [-2.3, s * .72]], { w: .014 }); for (const z of [-.4, -1.1, -1.8]) A.on('top', (g, i) => { if (i) { A.poly(g, A.Pt('top', A.rr(.1, 1.1, .05, z, 0))); g.strokeStyle = 'rgba(0,90,0,.22)'; g.lineWidth = 6; g.stroke(); } });
    // ön yüz
    A.fill('fr', [[-.9, .1], [.9, .1], [.9, .4], [-.9, .4]], ...TRM); A.hole('fr', VIZ, { r: .015 }); A.hole('fr', VAL, { r: .02 }); if (lod) { for (const y of [.7, .74, .78]) A.line('fr', [[-.36, y], [.36, y]], '#303336', .012, { rough: .35 }); for (const y of [.31, .35]) A.line('fr', [[-.44, y], [.44, y]], '#26282a', .01, { rough: .5 }); } A.seam('fr', [[-.9, .6], [-.4, .6], [.4, .6], [.9, .6]], { w: .006 }); A.seam('fr', [[-.55, .875], [.55, .875]], { w: .008 });
    // arka: çift kanat kapı, camlar, menteşe, tampon
    A.fill('re', [[-1, .1], [1, .1], [1, .565], [-1, .565]], ...TRM); for (const s of [1, -1]) { A.glass('re', [[s * .04, 1.25], [s * .7, 1.25], [s * .665, 1.8], [s * .04, 1.8]], { r: .05, frit: .02 }); A.seam('re', [[s * .745, .57], [s * .745, 1.3], [s * .7, 1.89], [0, 1.9]], { r: .06 }); for (const y of [.72, 1.45]) A.fill('re', dd(s * .765, y, .05, .06), '#1a1b1d', { rough: .6 }); } A.seam('re', [[0, .57], [0, 1.9]], { w: .012 }); A.sink('re', A.rr(.6, .16, .03, .38, .74), .4, { r: .02 }); A.fill('re', dd(-.09, 1.02, .05, .14), '#101113', { rough: .6, r: .01 }); plaka(A, 'fr', 0, .5, '41 VN 718'); plaka(A, 're', .38, .74, '41 VN 718');
  },
  parts(K) {
    davlumbaz(K); const { lod, F } = K, f = VS.far, t = VS.stop, ara = (a, b) => [q => f.lo(q) + (f.hi(q) - f.lo(q)) * a, q => f.lo(q) + (f.hi(q) - f.lo(q)) * b];
    K.both(s => {
      K.add(sar(K, s, 1, f.xi, f.ze, f.lo, f.hi, .006), 0x1a1d20, .07, .25); K.add(sar(K, s, 1, f.xi, f.ze, ...ara(.2, .92), .012, .06, .76), 0x7d858d, .16, .92); mercek(K, s, f, .22, .56, .05); mercek(K, s, f, .55, .57, .064); K.led(sar(K, s, 1, f.xi, f.ze, ...ara(.05, .13), .016, .04, .6)); K.sig(s, sar(K, s, 1, f.xi, f.ze, ...ara(.2, .9), .014, .84, .95));
      // dikey stop: üst sinyal, orta stop, alt geri vites + sis
      K.add(sar(K, s, -1, t.xi, t.ze, t.lo, t.hi, .01), 0x3c0508, .1, .1); const p = (a, b) => sar(K, s, -1, t.xi + .012, t.ze + .012 * -1, () => a, () => b, .02); K.sig(s, p(1.25, 1.345)); K.tail(p(1.02, 1.235)); K.add(p(.94, 1.005), 0xc4c9cc, .15, .3); K.rf(p(.875, .925));
      K.ff(lev(K, 'fr', dd(s * .585, .34, .12, .045), .012));
    });
    K.add(K.strip('fr', [[-.39, .826], [.39, .826]], .018, .012, .003), 0xaab0b6, .22, .9); for (const w of ['fr', 're']) K.add(K.on(w, K.plate(K.circ(.045, w === 'fr' ? 0 : .3, w === 'fr' ? .745 : 1.05, lod ? 6 : 24), .016)), 0xc0c5ca, .18, .95);
    if (!lod) { K.grille('fr', VIZ, { n: 4, d: .05, w: .012 }); K.grille('fr', VAL, { n: 3, d: .07, w: .01 }); K.wipers({ l: .7 }); K.exhaust(-.6, .325, .026, { len: .4, z: -2.18, c: 0x55585c }); }
    K.tail(lev(K, 're', dd(0, 1.93, .3, .025), .012)); ayna(K, 1.42, { w: .1, h: .13, d: .13, dy: .17, out: .16, c: 0x141517 }); kollar(K, 0x141517); K.plateF(.5); K.plateR(.74, undefined, .38);
  },
};
const VIZ = [[-.37, .665], [.37, .665], [.39, .815], [-.39, .815]], VAL = [[-.46, .29], [.46, .29], [.5, .37], [-.5, .37]];
