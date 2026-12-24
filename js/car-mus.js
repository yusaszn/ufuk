// Klasik kaslı fastback (60'lar sonu): uzun kaput, kısa kuyruk, kalça, krom tamponlar. Veri + parçalar (API: car.js/kit)
export const spec = {
  L: 4.8, zf: 1.42, zr: -1.4, r: .355, tr: .82, rw: .29, spokes: 5, wheelStyle: 'mus', zn: 50, gap: .035, flare: .034, flareW: .3, crown: .012, crease: [.84], roof: .625, ws: [.13, .82], rwz: [-1.62, -.8],
  top: [[-2.4, .965], [-2.28, .962], [-2.05, .982], [-1.75, 1.058], [-1.3, 1.187], [-.85, 1.295], [-.45, 1.352], [-.12, 1.366], [.04, 1.354], [.17, 1.32], [.45, 1.196], [.82, 1.012], [1.42, .968], [2, .922], [2.3, .89], [2.4, .868]],
  belt: [[-2.4, .9], [-2.1, .945], [-1.5, .99], [-1.15, .98], [-.7, .935], [-.2, .918], [.4, .925], [.82, .938], [1.42, .922], [2, .884], [2.4, .824]],
  w: [[-2.4, .875], [-2.2, .915], [-1.8, .95], [-1.35, .957], [-.9, .925], [-.4, .902], [.3, .905], [.8, .925], [1.42, .95], [2, .938], [2.25, .915], [2.4, .885]],
  bot: [[-2.4, .37], [-2.05, .27], [-1.6, .2], [1.7, .19], [2.1, .22], [2.4, .27]],
  win: [[-1.16, .04], [-.5, .95], [.13, 1], [.76, .04]], oto: { side: 0, fr: 0, re: 0 },
  nose: { r: .035, c: .07, blend: .5, prof: [[.25, -.17], [.4, -.085], [.5, -.04], [.56, -.05], [.76, .008], [.805, .022], [.85, .008]] },
  tail: { r: .035, c: .06, blend: .5, prof: [[.36, -.07], [.46, -.012], [.56, 0], [.61, -.05], [.73, -.068], [.84, -.045], [.89, .008], [.97, .004]] },
};
const IZ = [[-.6, .548], [.6, .548], [.62, .772], [-.62, .772]], FX = .738, FY = .668, IX = .47, KR = 0xc9cdd2;
export function shape(z, t, p, o) {
  const a = o.smooth(-1.15, -.45, z);
  if (t <= 1) p[0] += a * (t < .84 ? .016 * o.smooth(.35, .84, t) - .01 * Math.exp(-(((t - .55) / .16) ** 2)) : .016 - .1 * (t - .84)) * o.smooth(2.4, 1.9, z); // karakter çizgisi: üstü içe döner, altı hafif oyuk
  else if (t < 2) p[0] -= o.k * .04 * o.smooth(1, 1.09, t) * o.smooth(2, 1.2, t) - a * o.k * .01; // omuz basamağı
  if (t > 1 && z > .8) { const x = Math.abs(p[0]), f = o.smooth(.84, 1.05, z); p[1] += f * (.02 * o.smooth(.58, .44, x) * o.smooth(2.4, 2, z) - .008 * Math.exp(-(((x - .66) / .07) ** 2)) + .006 * o.smooth(.1, 0, x)); }
}
export function paintAtlas(A) {
  const { F, B } = A, N = 7, Y = (z, t) => F.S(z, t)[1], P = [], arka = -1.16, on0 = .74;
  // ön ızgara ağzı, dış far yuvaları
  A.hole('fr', IZ, { r: .02 }); for (const s of [-1, 1]) A.hole('fr', A.circ(.083, s * FX, FY, 32), { edge: .003 });
  A.fill('fr', [[-.44, .3], [.44, .3], [.4, .355], [-.4, .355]], '#070808', { rough: .7, r: .02 }); A.sink('fr', [[-.44, .3], [.44, .3], [.4, .355], [-.4, .355]], .6);
  // arka pano: siyah mat, gömük
  A.fill('re', [[-.835, .6], [.835, .6], [.845, .868], [-.845, .868]], '#0b0c0d', { rough: .34, r: .025 }); A.sink('re', [[-.83, .605], [.83, .605], [.84, .862], [-.84, .862]], .35);
  A.fill('re', [[-1, .2], [1, .2], [1, .392], [-1, .392]], '#0c0d0e', { rough: .6 }); A.seam('re', [[-.9, .478], [.9, .478]]);
  // yan camlar: kapı camı + sivri kelebek
  for (let i = 0; i <= N; i++) { const z = on0 + (arka - on0) * i / N; P.push([z, Y(z, 1.1)]); }
  const top = z => { return Math.min(Y(z, 1.93), z > .06 ? Y(on0, 1.1) + (Y(.06, 1.93) - Y(on0, 1.1)) * (on0 - z) / (on0 - .06) + .012 * Math.sin((on0 - z) / (on0 - .06) * 3.14) : 9, z < -.42 ? Y(arka, 1.12) + (Y(-.42, 1.93) - Y(arka, 1.12)) * Math.pow((z - arka) / (-.42 - arka), .86) : 9); }, T = []; for (let i = 0; i <= 15; i++) { const z = arka + (on0 - arka) * i / 15; T.push([z, top(z)]); }
  A.cam = [...P, ...T.slice(1, -1)]; A.ust = top; A.fill('side', A.cam, '#050607', { rough: .3 }); A.glass('side', A.cam, { op: .62, col: '#0b1013', frit: .012 });
  A.fill('side', [[-.545, .9], [-.515, .9], [-.475, 1.4], [-.505, 1.4]].map(([z, y]) => [z, Math.min(Math.max(y, Y(z, 1.08)), top(z))]), '#060708', { rough: .35 });
  // yan şerit: karakter çizgisini izler, arkaya doğru genişleyip kepçe ağzına girer
  { const U = [], V = [], n = 12, b = -.6, f = 1.98; for (let i = 0; i <= n; i++) { const z = f + (b - f) * i / n, q = i / n; U.push([z, Y(z, .838)]); V.unshift([z, Y(z, .838 - .036 - .05 * q)]); } A.fill('side', [...U, [-.645, .868], [-.7, .87], [-.7, .742], [-.645, .742], ...V], '#0d0e0f', { rough: .42 }); A.sink('side', [[-.645, .862], [-.7, .862], [-.7, .748], [-.645, .748]], .6); }
  // kapı, ön çamurluk, kapı kolu
  A.seam('side', [[.7, Y(.7, 1.05)], [.715, .72], [.7, .36], [.64, .3], [-.56, .3], [-.6, .37], [-.585, .75], [-.56, Y(-.56, 1.05)]], { r: .03 }); A.doors.push([-.44, .862]); A.sink('side', A.rr(.17, .045, .02, -.44, .862), .3);
  A.fill('side', [[-3, 0], [1.1, 0], [1.1, .235], [-3, .235]], '#0c0d0e', { rough: .6 });
  // kaput: mat siyah orta bölüm, bagaj dikişi
  A.fill('top', [[.9, -.53], [2.06, -.47], [2.08, -.3], [2.09, 0], [2.08, .3], [2.06, .47], [.9, .53]], '#0f1011', { rough: .5, r: .02 });
  A.seam('top', [[-2.385, .655], [-1.75, .625], [-1.735, .5], [-1.73, 0], [-1.735, -.5], [-1.75, -.625], [-2.385, -.655]]);
}
export function parts(K) {
  const { F, e, on, plate, rr, circ, dens, smooth, raw, rings, lathe, A } = K, krom = (g, r = .1) => K.add(g, KR, r, .95), kara = (g, r = .4) => K.add(g, 0x0d0e10, r, .1), kapa = p => [...p, p[0]];
  // hafif çıta: 3 yüzlü kesit, nokta başına az üçgen; c: kapalı hat
  const serit = (wh, p, w, d, o0 = 0, c = 0) => { const P = [], I = [], n = p.length, g = i => c ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n + c; i++) { const q = g(i), a = g(i - 1), b = g(i + 1), l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1; let nx = -(q[1] - a[1]) / l1 - (b[1] - q[1]) / l2, ny = (q[0] - a[0]) / l1 + (b[0] - q[0]) / l2; const l = Math.hypot(nx, ny) || 1, m = w / 2 * Math.min(1.5, 2 / l) ; nx *= m / l; ny *= m / l; for (const [k, o] of [[-1, -.003], [-.6, d], [.6, d], [1, -.003]]) P.push(q[0] + nx * k, q[1] + ny * k, o0 + o); if (i) for (let j = 0; j < 3; j++) { const e = (i - 1) * 4 + j; I.push(e, e + 4, e + 1, e + 1, e + 4, e + 5); } } return on(wh, raw(P, I)); };
  // yol boyunca süpürme: yol [x,z], kesit [dışa,y]
  const sup = (yol, kes) => { const P = [], I = [], n = yol.length, m = kes.length; yol.forEach(([x, z], i) => { const a = yol[Math.max(0, i - 1)], b = yol[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; kes.forEach(([o, y], j) => { P.push(x + nx * o, y, z + nz * o); if (i && j) { const q = (i - 1) * m + j - 1; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } }); }); for (let j = 1; j < m - 1; j++) { I.push(0, j + 1, j); const q = (n - 1) * m; I.push(q, q + j, q + j + 1); } return raw(P, I); };
  // tampon hattı: yandan başla, köşeyi dön, yüz boyunca git
  const hat = (s, y, z0, z1, x1, off) => { const nS = 4, nF = 5, Q = [[F.sideX(s * (z0 - .03), y) - .05, s * (z0 - .035)], [F.sideX(s * (z0 - .015), y) - .012, s * (z0 - .02)]]; for (let i = 0; i <= nS; i++) { const z = z0 + (z1 - z0) * i / nS; Q.push([F.sideX(s * z, y) + off * smooth(-.4, .5, i / nS), s * z]); } const a = Q[nS + 2], b = [x1, F.face(s, x1, y) + s * off], c = [a[0] - .012, b[1] - s * .012]; for (let i = 1; i <= 5; i++) { const t = i / 5; Q.push([0, 1].map(k => a[k] * (1 - t) ** 2 + 2 * c[k] * t * (1 - t) + b[k] * t * t)); } for (let i = 1; i <= nF; i++) { const x = x1 * (1 - i / nF); Q.push([x, F.face(s, x, y) + s * off]); } const M = Q.slice(0, -1).reverse().map(([x, z]) => [-x, z]), R = [...Q, ...M]; return s > 0 ? R : R.map(([x, z]) => [-x, z]); };
  const D = (y, h, d) => [[-.03, y - h * .42], [d * .3, y - h * .5], [d * .75, y - h * .34], [d, y - h * .05], [d * .9, y + h * .22], [d * .45, y + h * .46], [-.03, y + h * .5]];
  krom(sup(hat(1, .492, 1.99, 2.24, .78, .018), D(.494, .074, .034))); krom(sup(hat(-1, .533, 1.95, 2.23, .77, .018), D(.533, .084, .036)));
  K.both(s => { for (const x of [.33]) krom(K.box(.036, .1, .03, s * x, .533, F.face(-1, x, .533) - .052, 0, 0, 0)); });
  // ön çene: siyah spoiler dudağı
  { const n = 16, Q = []; for (let i = 0; i <= n; i++) { const u = 1 - 2 * i / n, x = u * .76, a = Math.abs(u); Q.push([x, F.face(1, Math.max(-.6, Math.min(.6, x)), .3) + .012 - .16 * smooth(.76, 1.12, a)]); } const g = sup(Q, [[-.09, .325], [0, .305], [.003, .26], [.012, .213], [.004, .207], [-.014, .235], [-.09, .275]]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = smooth(.76, .5, Math.abs(p.getX(i))); p.setY(i, .305 + (p.getY(i) - .305) * (.35 + .65 * k)); } g.computeVertexNormals(); kara(g, .85); }
  // ızgara + krom çerçeve + nötr amblem
  K.grille('fr', IZ, { d: .1, n: 0 }); { const P = [], I = [], n = 11, m = 8; for (let k = 0; k < n; k++) { const y = .552 + (k + .5) * .216 / n, w = .605 + (y - .56) * .09, c = P.length / 3; for (let i = 0; i <= m; i++) { const x = (i / m * 2 - 1) * w; P.push(x, y - .004, -.058, x, y - .003, -.04, x, y + .003, -.04, x, y + .005, -.062); if (i) for (let q = 0; q < 3; q++) { const a = c + (i - 1) * 4 + q; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } } K.add(on('fr', raw(P, I).toNonIndexed()), 0x2a2c2f, .35, .6); } krom(on('fr', rings(dens(IZ, .16), [[-.008, -.004], [-.008, .008], [-.002, .012], [.004, .008], [.006, -.02]], 0)), .12); krom(on('fr', K.plate(rr(.055, .03, .012, .2, .665, 3, .012), .008, .004).translate(0, 0, -.012)), .15);
  // yuvarlak farlar: çanak, krom halka, oluklu mercek
  const mer = (x, y, z, R) => { const P = [], I = [], n = 11; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const o = P.length / 3; for (let q = 0; q < 2; q++) { const u = (-1 + 2 * (i + (k + q) / 2) / n) * .995, h = Math.sqrt(1 - u * u), rib = (k + q) === 1 ? .0025 : 0; for (let j = 0; j <= 3; j++) { const v = (j / 1.5 - 1) * h; P.push(x + u * R, y + v * R, z + .016 * (1 - u * u - v * v) + rib); } } for (let j = 0; j < 3; j++) { const a = o + j; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } return raw(P, I); };
  K.both(s => {
    const z1 = F.face(1, FX, FY) - .03, z2 = F.face(1, IX, FY) + .004; K.paint(on('fr', K.bucket(circ(.083, s * FX, FY, 22), .06, .012)));
    for (const [x, z, R] of [[FX, z1, .066], [IX, z2, .062]]) { krom(lathe([[R - .003, -.012], [R - .002, .004], [R + .004, .008], [R + .009, .003], [R + .01, -.02]], 24, 'z').translate(s * x, FY, z)); K.lamp(mer(s * x, FY, z - .004, R)); }
    kara(lathe([[.073, .0], [.073, -.06]].reverse(), 20, 'z').translate(s * IX, FY, z2)); K.led(new K.THREE.TorusGeometry(.0655, .0019, 4, 24).translate(s * IX, FY, z2 + .007));
    // valans: sinyal + yuvarlak ön sis
    krom(on('fr', rings(rr(.17, .06, .02, s * .66, .392, 2), [[0, -.004], [0, .008], [.004, .01], [.007, .004]])), .14); K.sig(s, on('fr', plate(rr(.148, .04, .014, s * .66, .392, 2), .014, .005)));
    const zs = F.face(1, .47, .37) + .03; kara(lathe([[.02, -.09], [.046, -.03], [.05, .0]], 14, 'z').translate(s * .455, .372, zs)); krom(lathe([[.043, .0], [.046, .008], [.052, .003], [.051, -.01]], 20, 'z').translate(s * .455, .372, zs)); K.ff(mer(s * .455, .372, zs - .006, .045));
  });
  // yan/kaput kepçesi: önü açık, arkaya eriyen kabuk (u ön→arka)
  const kepce = (w, u0, u1, v0, v1, h, add, yv = 0) => { const P = [], I = [], a = 7, b = 8, H = (i, j) => h * (1 - smooth(.05, 1, i / a)) * smooth(0, .2, j / b) * smooth(1, .8, j / b); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const q = i / a, d = (v1 - v0) * yv * q; P.push(u0 + (u1 - u0) * q, v0 + d * .6 + (v1 - v0 - d) * j / b, H(i, j) + (i === a || j === 0 || j === b ? -.004 : .002)); if (i && j) { const o = (i - 1) * (b + 1) + j - 1, c = o + b + 1; I.push(o, o + 1, c, o + 1, c + 1, c); } } const n = P.length / 3; for (let j = 0; j <= b; j++) { const v = v0 + (v1 - v0) * j / b, q = H(0, j); P.push(u0, v, q + .002, u0, v, Math.max(-.002, q - .007), u0 - .07, v, Math.max(-.002, q - .009)); if (j) { const o = n + (j - 1) * 3; for (const k of [0, 1]) I.push(o + k, o + k + 1, o + k + 3, o + k + 3, o + k + 1, o + k + 4); } } add(on(w, raw(P, I)));
    const Q = [], J = []; for (let j = 0; j <= b; j++) { const v = v0 + (v1 - v0) * j / b; Q.push(u0 - .045, v, .001, u0 - .045, v, Math.max(.002, H(0, j) - .006), u0, v, .003); if (j) { const o = (j - 1) * 3; J.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o, o + 1, o + 3, o + 3, o + 2, o, o + 3, o + 5, o + 2); } } K.add(on(w, raw(Q, J)), 0x030303, .95, 0); };
  kepce('S', -.665, -1.17, .735, .875, .074, K.paint, .3); kepce('top', 1.5, .98, -.2, .2, .058, g => kara(g, .5), .15);
  // cam çıtaları: yan cam çevresi, ön cam, damlalık
  krom(serit('S', A.cam, .013, .007, 0, 1), .12); { const o = [], n = 7, [a, b] = [.12, .83]; for (let i = 0; i <= n; i++) { const z = b + (a - b) * i / n; o.push([z, F.S(z, 2.05)[0] * .945]); } krom(serit('top', [...o, ...[.6, .2, -.2, -.6].map(k => [a, o[n][1] * k]), ...o.slice().reverse().map(([z, x]) => [z, -x])], .015, .008), .12); }
  krom(serit('S', [.96, .6, .2, -.2, -.6, -.96].map(z => [z, .262]), .028, .008), .16);
  // kelebek cam panjuru
  { const P = [], I = []; for (let k = 0; k < 4; k++) { const y = F.S(-.6, 1.1)[1] + .052 + k * .056, zb = z => A.ust(z) - .012 - y; let a = -1.12, b = -.57; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; zb(m) > 0 ? b = m : a = m; } if (b > -.6) break; for (let i = 0; i <= 3; i++) { const z = b + .004 + (-.565 - b) * i / 3, c = P.length / 3; P.push(z, y, .003, z, y - .034, .02, z, y - .034, .015); if (i) for (let q = 0; q < 2; q++) I.push(c - 3 + q + 1, c + q + 1, c - 3 + q, c - 3 + q, c + q + 1, c + q); } } kara(on('S', raw(P, I).toNonIndexed()), .45); }
  // arka cam panjuru: siyah çıtalar, yatay duran kanatlar
  { const [z0, z1] = [-.86, -1.6], n = 7, P = [], I = [], m = 6; for (let k = 0; k < n; k++) { const u = z0 + (z1 - z0) * k / n, u2 = u - .118, w = F.S(u, 2.05)[0] * .8 + .02, c = P.length / 3; for (let i = 0; i <= m; i++) { const x = w * (i / m * 2 - 1); P.push(u, x, .02, u2, x, .054, u2, x, .046, u, x, .013); if (i) for (let q = 0; q < 4; q++) { const a = c + (i - 1) * 4 + q, b = c + (i - 1) * 4 + (q + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); } } } kara(on('top', raw(P, I).toNonIndexed()), .45); K.both(s => { const w = z => s * (F.S(z, 2.05)[0] * .8 + .02); kara(serit('top', [-.82, -1, -1.2, -1.42, -1.66].map(z => [z, w(z)]), .03, .042), .45); }); }
  // bagaj kanadı: alçak, uçları bükük, üç ayaklı
  { const n = 14, W = .72, c = .145, yo = F.topY(-2.27, 0) + .066, kes = [[.5, .1], [.2, .16], [-.2, .12], [-.5, .06], [-.5, 0], [0, -.03], [.42, 0]], P = [], I = [], m = kes.length; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, d = Math.abs(u) ** 6, y = yo - .02 * u * u - .05 * d, x = u * W; for (const [a, b] of kes) P.push(x, y + b * c - a * .02, -2.29 + a * c * (1 - d * .15) + .05 * u * u); if (i) for (let q = 0; q < m; q++) { const o = (i - 1) * m + q, r = (i - 1) * m + (q + 1) % m; I.push(o, o + m, r, r, o + m, r + m); } } for (const [o, f] of [[0, 0], [n * m, 1]]) for (let q = 1; q < m - 1; q++) f ? I.push(o, o + q + 1, o + q) : I.push(o, o + q, o + q + 1); const g = raw(P, I); kara(g, .38); for (const x of [-.5, 0, .5]) kara(K.box(.04, .08, .085, x, yo - .042, -2.265), .4); }
  // arka: üçer dikey stop, krom çerçeve; ortada depo kapağı
  K.both(s => { for (const x of [.505, .632, .759]) { krom(on('re', rings(rr(.108, .212, .02, s * x, .735, 2), [[0, -.004], [0, .014], [.004, .019], [.009, .019], [.012, .006]])), .12); for (const q of [-1, 1]) K.tail(on('re', plate(rr(.083, .09, .008, s * x, .735 + q * .047, 1), .018, .007))); }
    krom(on('re', rings(rr(.19, .062, .016, s * .58, .43, 2), [[0, -.004], [0, .008], [.004, .01], [.007, .004]])), .14); K.sig(s, on('re', plate(rr(.17, .044, .012, s * .58, .43, 2), .014, .005))); K.rf(on('re', plate(rr(.1, .05, .012, s * .39, .43, 2), .016, .005)));
    for (const o of [.5, .585]) { K.exhaust(s * o, .334, .034, { len: .2, z: -e + .115, c: 0xb9bdc2 }); } kara(K.cyl(.03, .03, .5, 10, s * .54, .335, -e + .4, 'z'), .7); kara(K.cyl(.1, .1, .42, 14, s * .5, .31, -e + .5, 'z').scale(1, 1, 1), .8);
    // yan işaret lambaları, ayna, kapı altı
    K.add(on(s > 0 ? 'L' : 'R', plate(rr(.12, .035, .008, 2.1, .64, 2), .009, .003)), 0xb4600c, .25, .1); K.add(on(s > 0 ? 'L' : 'R', plate(rr(.12, .035, .008, -2.12, .7, 2), .009, .003)), 0x5a0608, .25, .1);
    const mz = .52, my = F.belt(mz) + .085, mx = F.sideX(mz, F.belt(mz)) + .085; K.paint(lathe([[.05, -.055], [.054, -.02], [.05, .03], [.036, .07], [.016, .09], [0, .094]], 14, 'z').scale(1.15, .82, 1).translate(s * mx, my, mz)); K.add(lathe([[.05, .0], [0, -.001]].reverse(), 14, 'z').rotateY(Math.PI).scale(1.12, .8, 1).translate(s * mx, my, mz - .052), 0x9aa4ad, .03, .95); K.paint(K.box(.09, .022, .05, s * (mx - .045), my - .05, mz, 0, 0, s * .55));
  });
  krom(lathe([[.062, .0], [.062, .012], [.054, .018], [.05, .013], [.036, .013], [.03, .02], [0, .022]], 16, 'z').rotateY(Math.PI).translate(0, .735, F.face(-1, 0, .735)), .14);
  K.wipers({ l: .5 }); for (const [z, y] of A.doors) krom(on('S', plate(rr(.15, .024, .011, z, y, 2), .024, .008)), .15); K.plateF(.365, F.face(1, 0, .36) + .03); kara(K.box(.53, .125, .012, 0, .365, F.face(1, 0, .36) + .02)); { const z = F.face(-1, 0, .533) - .046; K.plateR(.418, z - .009); kara(K.box(.53, .135, .012, 0, .424, z)); K.both(s => kara(K.box(.03, .03, .1, s * .16, .47, z + .05))); } // plaka tamponun altında, dik görünür
}
