// Orta motorlu V10 sınıfı süper otomobil: tek yay siluet, kama burun, geniş arka omuz. Veri + parçalar (API: car.js/kit)
export const spec = { L: 4.55, zf: 1.32, zr: -1.3, r: .345, tr: .84, rw: .3, zn: 56, oto: { re: 0, hood: 0 },
  top: [[-2.275, .905], [-2.12, .915], [-1.75, .945], [-1.25, 1.035], [-.8, 1.125], [-.4, 1.182], [-.08, 1.197], [.18, 1.175], [.5, 1.075], [1.02, .865], [1.4, .765], [1.75, .675], [2.05, .575], [2.275, .485]],
  belt: [[-2.275, .868], [-2.1, .888], [-1.7, .915], [-1.3, .925], [-.8, .895], [-.3, .85], [.4, .81], [.95, .79], [1.35, .755], [1.75, .645], [2.05, .54], [2.275, .45]],
  w: [[-2.275, .85], [-2.1, .915], [-1.75, .962], [-1.35, .99], [-1.0, .972], [-.72, .912], [-.2, .896], [.5, .9], [.95, .93], [1.35, .958], [1.75, .93], [2.05, .875], [2.275, .8]],
  bot: [[-2.275, .3], [-2.1, .275], [-1.9, .21], [-1.7, .148], [-1.2, .13], [1.7, .125], [2.05, .135], [2.275, .15]],
  roof: .535, ws: [.2, 1.03], rwz: [-.98, -.5], win: [[-.6, .02], [-.34, 1], [.16, 1], [1.0, .03]], doors: [[.86, -.52]],
  spokes: 10, gap: .032, flare: .034, flareW: .26, crown: .03, crease: [.3, .7],
  nose: { r: .045, c: .23, blend: .62, prof: [[.13, .012], [.18, .006], [.27, -.028], [.38, -.012], [.43, 0], [.5, -.004]] },
  tail: { r: .04, c: .11, blend: .5, prof: [[.3, -.05], [.44, -.034], [.52, -.008], [.62, 0], [.7, -.012], [.85, -.006], [.88, .022], [.93, .03]] } };
export function shape(z, t, p, o) {
  const S = o.smooth;
  if (t <= 1) { // omuz çizgisi (.7), kapı içbükeyi, yan giriş oyuğu
    const c = t < .7 ? Math.max(0, (t - .4) / .3) : 1 - (t - .7) / .3, d = S(.98, .7, z) * S(-1, -.8, z);
    p[0] += .015 * c * (.45 + .55 * d) - d * (.034 * S(.08, .3, t) * S(.62, .34, t)) - .046 * S(-.12, -.74, z) * S(-.98, -.8, z) * S(.1, .3, t) * S(.86, .68, t);
  } else if (t > 2) {
    const x = Math.abs(p[0]);
    if (z < -.5) p[1] -= .032 * S(.52, .4, x) * S(-.55, -.8, z) * S(-1.92, -1.66, z); // motor kapağı kaburgalar arasında çukur
    if (z > .95) p[1] += (.02 * S(.37, .28, x) - .016 * S(.36, .44, x) * S(.66, .56, x)) * S(1.13, 1.46, z) * S(2.2, 1.9, z); // kaput ortası kabarık, iki yanı kanal
  }
}
// hatlar (metre): yan [z,y], ön/arka [x,y], üst [z,x]
const m2 = P => P.map(([x, y]) => [-x, y]), mz = P => P.map(([z, x]) => [z, -x]);
const GIR = [[.17, .172], [.67, .172], [.725, .235], [.715, .4], [.61, .425], [.42, .345], [.285, .265]]; // ön büyük girişler
const ORT = [[-.155, .172], [.155, .172], [.255, .25], [-.255, .25]], DIF = [[-.56, .318], [.56, .318], [.505, .452], [-.505, .452]];
const FAR = [[2.085, .43], [2.03, .6], [1.945, .75], [1.86, .86], [1.6, .86], [1.66, .775], [1.83, .62], [1.98, .44]];
const YAN = [[-.56, .3], [-.868, .296], [-.88, .55], [-.858, .755], [-.735, .79], [-.64, .56]];
const HAV = [[1.6, .3], [1.525, .285], [1.44, .53], [1.52, .57]], ETK = [[.93, .1], [.93, .178], [.2, .196], [-.4, .222], [-.62, .3], [-.92, .3], [-.92, .1]]; // kaput ızgarası, karbon etek
const OMZ = [[-.67, .925], [-1.0, .958], [-.98, .985], [-.67, 1.045]];
const BND = [[-.775, .745], [-.72, .712], [.72, .712], [.775, .745], [.785, .82], [.755, .842], [-.755, .842], [-.785, .82]];
const KOS = [[.55, .475], [.755, .475], [.775, .59], [.745, .635], [.64, .6]];
const KPK = [[-.56, -.36], [-1.2, -.455], [-1.5, -.44], [-1.74, -.3], [-1.74, .3], [-1.5, .44], [-1.2, .455], [-.56, .36]];
export function paintAtlas(A) {
  { // cam altı: camın alt kenarından kaputa kadar tek siyah pano, ön kenarı düzgün yay; kaput derzi aynı yaydan başlar
    const X = z => A.F.S(z, 2.1)[0], on = [], cam = [], x0 = X(1.09) * .985; for (let i = 0; i <= 28; i++) { const x = x0 * (i / 14 - 1), u = 1 - (x / x0) ** 2; on.push([1.058 + .034 * u, x]); cam.unshift([1.015, x]); }
    A.fill('top', [...on, ...cam], '#0a0b0c', { rough: .55 }); const C = []; for (let i = 0; i <= 14; i++) { const z = 1.1 + .875 * i / 14; C.push([z, X(z) * (.9 - .12 * i / 14)]); } const xs = C[14][1], L = [...C]; for (let i = 1; i < 14; i++) { const u = 1 - i / 7; L.push([1.975 + .09 * (1 - u * u), xs * u]); } A.seam('top', [...L, ...C.slice().reverse().map(([z, x]) => [z, -x])]); }
  for (const P of [GIR, m2(GIR), ORT]) A.hole('fr', P, { r: .015, edge: .01 });
  { const Y = [[-.33, .404], [.33, .404], [.285, .43], [-.285, .43]]; A.fill('fr', Y, '#070809', { rough: .6, r: .008 }); A.sink('fr', Y, .8, { r: .008 }); } // burun yarığı
  for (const P of [FAR, mz(FAR)]) A.glass('top', P, { op: .1, col: '#cfd6dc', frit: .012, r: .012 });
  { const L = [], U = []; for (let z = 1.66; z < 2.3; z += .05) { const a = A.F.S(z, .985), b = A.F.S(z, 2); L.push([a[2], a[1]]); U.unshift([b[2], b[1] + .02]); } A.fill('side', [...L, ...U].filter(p => p[0] < 1.985), '#07080a', { rough: .04 }); } // farın yana dönen koyu camı
  { const alt = z => Math.min(1, Math.max(0, (.98 - z) / .3)), a = [], b = [], c = [], d = []; // alt: direk dibinde yan izdüşüm sönümlenir (sığ eğimde testere dişi yapıyor), orayı üst izdüşüm boyar
    for (let i = 0; i <= 16; i++) { const z = .0 + i / 16 * 1.04, u = Math.min(1, i / 4), p = A.F.S(z, 2 - .14 * u * alt(z)), q = A.F.S(z, 2.05)[0]; a.push([z, p[1]]); b.unshift([z, p[1] + .2]); c.push([z, q * (1.01 - .075 * u)]); d.unshift([z, q * 1.15]); } const P = ['#0a0b0c', { rough: .42 }]; A.fill('side', [...a, ...b], ...P); A.fill('top', [...c, ...d], ...P); A.fill('top', mz([...c, ...d]), ...P); } // siyah A direği
  A.fill('side', ETK, '#0c0d0f', { rough: .42 }); A.sink('side', [[.9, .187], [.2, .205], [-.4, .231], [-.6, .3]].concat([[-.6, .29], [-.4, .222], [.2, .196], [.9, .178]]), .3, {});
  for (const P of [HAV, mz(HAV)]) { A.fill('top', P, '#070809', { rough: .6, r: .014 }); A.sink('top', P, .8, { r: .014 }); }
  A.hole('side', YAN, { r: .02, edge: .008 }); A.hole('side', OMZ, { r: .012, edge: .01 });
  A.hole('re', BND, { r: .015, edge: .012 }); for (const P of [KOS, m2(KOS)]) A.hole('re', P, { r: .012 });
  A.fill('re', [[-.82, .2], [-.8, .36], [-.56, .478], [-.42, .655], [.42, .655], [.56, .478], [.8, .36], [.82, .2]], '#0b0c0d', { rough: .55 }); A.hole('re', DIF, { r: .02 }); A.sink('re', A.rr(.6, .16, .03, 0, .57), .35, { r: .03 }); A.fill('top', KPK, '#08090a', { rough: .5, r: .05 }); A.sink('top', KPK, .6, { r: .05 });
  A.seam('side', A.circ(.054, -1.8, .8, 20), { closed: 1, w: .004 }); A.seam('re', [[-.8, .69], [-.5, .675], [.5, .675], [.8, .69]]); A.seam('top', [[-2.0, -.86], [-1.93, -.5], [-1.93, .5], [-2.0, .86]]);
  for (const s of [-1, 1]) A.seam('top', [[-.56, s * .47], [-1.2, s * .54], [-1.6, s * .56], [-1.93, s * .5]]);
}
export function parts(K) {
  const { F, e, on, plate, rr, circ, dens, strip, bucket, raw, lerp } = K, M = K.both, C = 0x0c0d0f;
  // ucuz şerit (3 yüz) ve ızgara: üçgen bütçesi için
  const bar = (wh, path, w, d, o) => { const P = [], I = [], n = path.length; path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; P.push(p[0] - x, p[1] - y, o - .006, p[0] - x, p[1] - y, o + d, p[0] + x, p[1] + y, o + d, p[0] + x, p[1] + y, o - .006); if (i) for (let q = 0; q < 3; q++) { const a = (i - 1) * 4 + q, b = a + 4; I.push(a, b, a + 1, a + 1, b, b + 1); } }); return on(wh, raw(P, I)); };
  const izg = (wh, Q, n, w, d) => { K.add(on(wh, bucket(dens(Q, .15), d)), 0x050506, .95, 0); if (K.lod) return; const h = n > 0 ? 1 : 0, N = Math.abs(n), V = Q.map(p => p[h]), v0 = Math.min(...V), v1 = Math.max(...V); for (let i = 0; i < N; i++) { const v = lerp(v0, v1, (i + .5) / N), X = []; Q.forEach((a, j) => { const b = Q[(j + 1) % Q.length]; if ((a[h] - v) * (b[h] - v) < 0) X.push(lerp(a[1 - h], b[1 - h], (v - a[h]) / (b[h] - a[h]))); }); if (X.length < 2) continue; const a = Math.min(...X), b = Math.max(...X); K.add(bar(wh, dens(h ? [[a, v], [b, v]] : [[v, a], [v, b]], .16, 1), w, .016, -.034), 0x18191c, .4, .3); } };
  const kat = (pr, w, x, z, c, r) => K.add(new K.THREE.ExtrudeGeometry(new K.THREE.Shape(pr.map(p => new K.THREE.Vector2(...p))), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2).translate(x, 0, z), c, r, .1);
  // far: koyu yuva, krom mercekler, ince gündüz ledi
  M(s => {
    const sx = P => P.map(([z, x]) => [z, x * s]); K.add(on('top', bucket(dens(sx(FAR), .07), .055)), 0x08090b, .35, .4);
    for (const [z, x] of [[1.965, .575], [1.885, .675], [1.8, .765]]) { K.add(on('top', plate(rr(.062, .07, .014, z, s * x, 1), .012).translate(0, 0, -.036)), 0x34373c, .18, .9); K.lamp(on('top', plate(rr(.036, .044, .01, z, s * x, 1), .016).translate(0, 0, -.034))); }
    K.led(strip('top', sx([[2.045, .455], [1.99, .6], [1.905, .745], [1.835, .84]]), .012, .01, -.016)); K.led(strip('top', sx([[1.905, .745], [1.72, .775]]), .01, .01, -.016));
    K.sig(s, strip('top', sx([[1.83, .835], [1.62, .835]]), .022, .01, -.02));
    // ön giriş: boyalı kanat + çıta + sis
    const G = s > 0 ? GIR : m2(GIR), mx = P => P.map(([x, y]) => [s * x, y]); izg('fr', G, 6, .007, .09); K.add(strip('fr', mx([[.29, .235], [.47, .288], [.705, .262]]), .034, .024, -.022), 0x17181b, .14, .3); K.add(strip('fr', mx([[.47, .288], [.64, .395]]), .026, .024, -.024), 0x17181b, .14, .3); K.ff(strip('fr', mx([[.5, .208], [.665, .208]]), .02, .012, -.02));
    // arka lamba: ince uçtan uca hat + ok ucu
    K.add(on('re', plate(dens(rr(.33, .1, .02, s * .625, .778, 2), .08), .006)).translate(0, 0, .03), 0x0d0708, .08, .1); K.tail(strip('re', mx([[.77, .797], [.6, .797], [.47, .738]]), .034, .014, -.012)); K.tail(strip('re', mx([[.6, .797], [.49, .829]]), .022, .014, -.012)); K.tail(strip('re', mx([[.56, .797], [0, .797]]), .016, .01, -.012)); K.sig(s, strip('re', mx([[.61, .747], [.75, .747]]), .02, .012, -.014));
    izg('re', s > 0 ? KOS : m2(KOS), 5, .008, .06); K.rf(strip('re', mx([[.6, .5], [.745, .5]]), .022, .012, -.014));
    for (const q of [.16, .28]) { const r = .053, z = -e + .068; K.add(K.lathe([[r * .84, -.07], [r * .84, .06], [r * .92, .07], [r, .064], [r, -.07]], 16, 'z').rotateY(Math.PI).translate(s * q, .384, z), 0x6d7076, .25, .9); K.add(K.cyl(r * .86, r * .86, .01, 10, s * q, .384, z - .01, 'z'), 0x030303, .95, 0); }
  });
  izg('fr', ORT, 3, .007, .07); izg('re', DIF, 0, .008, .09); if (!K.lod) for (const y of [.345, .385, .425]) for (const [a, b] of [[-.095, .095], [.348, .51], [-.51, -.348]]) K.add(bar('re', dens([[a, y], [b, y]], .1, 1), .008, .016, -.03), 0x18191c, .4, .3); // egzozun arasındaki çıtalar
  izg('re', BND, -26, .007, .07);
  izg('S', YAN, -4, .012, .1); izg('S', OMZ, 3, .008, .05);
  // motor kapağı: eğimli panjur + orta omurga
  for (let i = 0; i < 7; i++) { const z = -.79 - i * .138, w = [.37, .39, .415, .42, .42, .38, .31][i], P = [], I = [], n = 6; for (let j = 0; j <= n; j++) { const x = (j / n * 2 - 1) * w; for (const [u, o] of [[.055, -.004], [-.045, .03], [-.05, .022], [.04, -.02]]) P.push(z + u, x, o); if (j) for (let q = 0; q < 3; q++) { const a = (j - 1) * 4 + q, b = a + 4; I.push(a, b, a + 1, a + 1, b, b + 1); } } K.add(on('top', raw(P, I)), 0x0a0b0c, .88, 0); }
  if (!K.lod) M(s => { for (const u of [.3, .68]) K.add(bar('top', [.04, .5, .96].map(v => [lerp(lerp(1.6, 1.525, u), lerp(1.52, 1.44, u), v), s * lerp(lerp(.3, .285, u), lerp(.57, .53, u), v)]), .014, .012, .004), 0x141517, .5, .2); });
  K.add(strip('S', [[-.572, .31], [-.65, .56], [-.742, .782]], .022, .03, -.012), C, .3, .2); // giriş önündeki karbon bıçak
  K.paint(strip('top', [[-.76, 0], [-1.78, 0]], .06, .012, .03));
  // arka difüzör: kuyruk yayını izleyen eğimli taban + kanatçıklar
  const dz = x => .11 * (x / .85) ** 2, loft = (pr, xs, c, r) => { const P = [], I = [], n = pr.length; xs.forEach((x, j) => { for (const [z, y] of pr) P.push(x, y, z + dz(x) * K.smooth(-1.8, -2.15, z)); if (j) for (let q = 0; q < n - 1; q++) { const a = (j - 1) * n + q, b = a + n; I.push(a, b, a + 1, a + 1, b, b + 1); } }); K.add(raw(P, I).toNonIndexed(), c, r, .1).computeVertexNormals(); };
  const xs = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * .8); loft([[-2.1, .335], [-2.245, .326], [-2.262, .314], [-2.254, .292], [-2.2, .272], [-1.72, .135]], xs, C, .42);
  for (let i = -2; i < 3; i++) { const x = i * .25; kat([[-1.8, .115], [-2.16, .14], [-2.226, .165], [-2.25, .3], [-2.1, .27], [-1.8, .18]], .014, x, dz(x), 0x0a0b0c, .4); }
  M(s => kat([[-1.78, .14], [-2.2, .165], [-2.245, .19], [-2.256, .306], [-2.0, .28], [-1.78, .2]], .12, s * .735, dz(.735), C, .42));
  { const P = []; for (let i = 0; i <= 12; i++) { const x = (i / 6 - 1) * .8; P.push([-2.222 + dz(x), x]); } K.add(bar('top', P, .07, .02, .004), C, .3, .2); } // karbon kuyruk dudağı
  K.add(bar('S', dens([[.9, .152], [.2, .147], [-.88, .152]], .22, 1), .055, .026, 0), C, .4, .1); K.splitter(.028, .014);
  K.add(on('top', plate(rr(.052, .044, .016, 2.1, 0, 2), .006)), 0x8a8f96, .2, .9); // nötr arma
  K.mirrors({ z: .84, w: .112, h: .058, d: .085, out: .14, dy: .05 }); K.wipers(); for (const [z, y] of K.A.doors) K.paint(on('S', plate(rr(.17, .022, .009, z, y, 1), .018, .006))); K.add(K.box(.545, .135, .02, 0, .33, Math.max(F.face(1, 0, .33), F.face(1, 0, .385)) + .002), C, .5, .1); K.plateF(.33, Math.max(F.face(1, 0, .33), F.face(1, 0, .385)) + .016); K.plateR(.57);
}
