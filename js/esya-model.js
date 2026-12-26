// Kamp eşyalarının biçimleri: tek malzeme, tek örgü (bütün eşyalar bir çizimde), hayalet, ışıma ve alev. esya.js ilk gerektiğinde yükler
import { THREE, U, std, rep } from './gfx.js';
const { sin, cos, PI, hypot, max, min, abs } = Math, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;
// ---------- parça toplayıcı. m: 0 düz renk, 1 kumaş (eşyanın rengiyle çarpılır), 2 ışıyan ----------
class Yap {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; }
  ek(g, renk, m = 0) { const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, k = new THREE.Color(renk); for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(k.r, k.g, k.b); this.m.push(m); } if (g.index) for (const i of g.index.array) this.i.push(i + o); else for (let i = 0; i < P.count; i++) this.i.push(i + o); g.dispose(); return this; }
  kutu(x, y, z, a, b, c, renk, o = {}) { const g = new THREE.BoxGeometry(a, b, c); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); g.translate(x, y, z); return this.ek(g, renk, o.m); }
  boru(a, b, r, renk, n = 6, m = 0, r2 = r) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r2, r, l, n, 1); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize())); g.translate(...a); return this.ek(g, renk, m); }
  donel(L, renk, n = 14, o = {}) { const g = new THREE.LatheGeometry(L.map(q => new THREE.Vector2(q[0], q[1])), n); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); g.translate(o.x || 0, o.y || 0, o.z || 0); return this.ek(g, renk, o.m); }
  bez(nu, nv, f, renk, m = 1) { // f(u, v) → [x, y, z, renk çarpanı]
    const o = this.p.length / 3, k = new THREE.Color(renk), g = new THREE.BufferGeometry(), P = [], I = [], C = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); P.push(q[0], q[1], q[2]); C.push(q[3] ?? 1); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < C.length; i++) { this.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(k.r * C[i], k.g * C[i], k.b * C[i]); this.m.push(m); } for (const i of I) this.i.push(i + o); return this;
  }
  son() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c), m: new Uint8Array(this.m), i: new Uint32Array(this.i), v: this.p.length / 3 }; }
}
const BORU = '#3a3f45', ALU = '#a9adb1', KOYU = '#1e2124', AHSAP = '#a87b4d';
// ---------- açık hâller: önü +z, orta nokta yerde ----------
const ACIK = {
  sandalye(Y) {
    const y0 = .415, y1 = .445; for (const s of [1, -1]) {
      Y.boru([s * .275, .012, .27], [s * .272, y0, -.2], .0105, BORU).boru([s * .275, .012, -.29], [s * .272, y1, .245], .0105, BORU); // yandaki çapraz ayaklar
      Y.boru([s * .272, y0, -.2], [s * .285, .92, -.375], .0105, BORU).boru([s * .272, y1, .245], [s * .3, .635, .225], .0105, BORU); // arka direk, kolluk direği
      Y.bez(1, 5, (u, v) => [s * (.265 + u * .07), .642 - .012 * sin(v * PI) - (u - .5) * (u - .5) * .02, lerp(.25, -.285, v), .78], '#ffffff'); // kolluk
      for (const z of [.27, -.29]) Y.kutu(s * .275, .011, z, .036, .022, .036, KOYU);
    }
    Y.boru([-.275, .012, .27], [.272, y1, .245], .0095, BORU).boru([.275, .012, .27], [-.272, y1, .245], .0095, BORU).boru([-.275, .012, -.29], [.272, y0, -.2], .0095, BORU).boru([.275, .012, -.29], [-.272, y0, -.2], .0095, BORU);
    Y.donel([[.03, 0], [.042, .005], [.046, .075], [.05, .078]], '#2b2f33', 10, { x: -.302, y: .585, z: .15 }); // bardaklık
    Y.bez(8, 7, (u, v) => { const x = lerp(-.268, .268, u); return [x, lerp(y1, y0, v) - .052 * sin(u * PI) ** .8 * sin(v * PI) ** .6 + .004, lerp(.25, -.205, v), v < .1 ? .7 : 1]; }, '#ffffff'); // oturak
    Y.bez(8, 8, (u, v) => { const w = lerp(.266, .283, v), x = lerp(-w, w, u), d = sin(u * PI) ** .8; return [x, lerp(.45, .925, v), lerp(-.212, -.377, v) - .055 * d * (1 - .5 * v), v > .87 || v < .06 ? .66 : v > .5 && v < .56 ? .8 : 1]; }, '#ffffff'); // arkalık
  },
  masa(Y) {
    const h = .52; for (let i = 0; i < 6; i++) Y.kutu(0, h - .009, -.235 + i * .094, .8, .018, .086, i % 2 ? '#b78a59' : '#ad7f50'); Y.kutu(0, h - .026, -.18, .74, .018, .03, ALU).kutu(0, h - .026, .18, .74, .018, .03, ALU);
    for (const s of [1, -1]) { Y.boru([s * .36, .01, .24], [s * .3, h - .03, -.2], .011, ALU).boru([s * .36, .01, -.24], [s * .3, h - .03, .2], .011, ALU).boru([s * .36, .02, .24], [s * .36, .02, -.24], .008, ALU); for (const z of [.24, -.24]) Y.kutu(s * .36, .01, z, .03, .02, .03, KOYU); } Y.boru([-.33, h * .5, 0], [.33, h * .5, 0], .008, ALU);
  },
  buzluk(Y) {
    Y.kutu(0, .15, 0, .48, .27, .3, '#2f6d94').kutu(0, .012, 0, .46, .024, .28, '#1f4a66').kutu(0, .3, 0, .5, .035, .32, '#e8e9e6').kutu(0, .332, 0, .46, .03, .28, '#dcdeda').kutu(0, .265, 0, .49, .02, .31, '#e8e9e6'); // gövde, kapak
    for (const s of [1, -1]) { Y.boru([s * .26, .26, 0], [s * .275, .4, 0], .011, '#e8e9e6').kutu(s * .255, .26, 0, .025, .05, .05, '#c9ccc8'); } Y.boru([-.275, .4, 0], [.275, .4, 0], .014, '#e8e9e6', 8).kutu(0, .27, .16, .07, .05, .014, '#c9ccc8').kutu(0, .14, .152, .2, .07, .004, '#7fb2d0');
  },
  semsiye(Y) {
    const ty = 2.12, R = 1.18, dus = .42, N = 8; Y.donel([[0, .07], [.05, .068], [.15, .035], [.19, .0], [.19, -.02]], '#4a4e52', 14).boru([0, .02, 0], [0, ty + .02, 0], .016, '#d9d6cd', 8).donel([[0, .09], [.012, .06], [.02, .02], [.032, 0]], '#f0ede4', 8, { y: ty });
    for (let k = 0; k < N; k++) { const a0 = k / N * TAU, a1 = (k + 1) / N * TAU, tk = k % 2; Y.bez(4, 5, (u, v) => { const a = lerp(a0, a1, u), kr = 1 - .045 * sin(u * PI) * v, r = v * R * kr * cos(PI / N) / cos((u - .5) * TAU / N); return [sin(a) * r, ty - dus * v ** 1.55 - .02 * sin(u * PI) * v, cos(a) * r, 1]; }, tk ? '#ffffff' : '#f3efe4', tk ? 1 : 0); Y.bez(4, 1, (u, v) => { const a = lerp(a0, a1, u), r = R * (1 - .045 * sin(u * PI)) * cos(PI / N) / cos((u - .5) * TAU / N); return [sin(a) * r, ty - dus - .02 * sin(u * PI) - v * (.07 + .05 * sin(u * PI)), cos(a) * r, .92]; }, tk ? '#ffffff' : '#f3efe4', tk ? 1 : 0); const r = R * .985; Y.boru([0, ty - .015, 0], [sin(a0) * r, ty - dus - .012, cos(a0) * r], .0055, '#8b8f92', 4).boru([0, ty - .52, 0], [sin(a0) * r * .5, ty - .155, cos(a0) * r * .5], .0045, '#8b8f92', 4); }
    Y.donel([[.016, -.05], [.03, -.05], [.03, .03], [.016, .03]], '#2b2f33', 8, { y: ty - .52 });
  },
  hasir(Y) { // yere uyar: köşeleri kurarken arazi yüksekliğine oturtulur
    const sr = ['#d9b878', '#d9b878', '#c06a3c', '#e3c88f', '#2e7d80', '#e3c88f', '#c06a3c', '#d9b878', '#d9b878']; sr.forEach((r, i) => Y.bez(2, 9, (u, v) => [lerp(-.95 + i * .2111, -.95 + (i + 1) * .2111, u), .02, lerp(.7, -.7, v), v < .03 || v > .97 ? .7 : 1 - .06 * ((i + (v * 9 | 0)) % 2)], r, 0)); for (const s of [1, -1]) Y.bez(18, 1, (u, v) => [lerp(-.95, .95, u), .017, s * (.7 + v * .05), .85 + .15 * (u * 18 % 2)], '#e9d6a8', 0);
  },
  termos(Y) { // tepside termos ve ince belli bardaklar
    Y.donel([[0, .012], [.17, .012], [.185, .022], [.19, .02], [.18, .003], [0, .002]], '#b9bcbf', 20); Y.donel([[0, 0], [.046, 0], [.048, .01], [.048, .22], [.04, .245], [.034, .25]], '#3c6a5c', 14, { x: -.06, y: .013, z: -.05 }).donel([[.035, 0], [.038, .002], [.038, .055], [.03, .064], [0, .065]], '#c9cccf', 14, { x: -.06, y: .262, z: -.05 }).donel([[.0486, 0], [.0486, .014]], '#c9cccf', 14, { x: -.06, y: .05, z: -.05 }); Y.boru([-.108, .09, -.05], [-.135, .1, -.05], .006, KOYU, 5).boru([-.135, .1, -.05], [-.135, .2, -.05], .006, KOYU, 5).boru([-.135, .2, -.05], [-.106, .21, -.05], .006, KOYU, 5);
    for (const [x, z] of [[.07, -.05], [.085, .055], [-.015, .095]]) { Y.donel([[0, .004], [.03, .004], [.042, .01], [.041, .013], [0, .007]], '#f2efe8', 12, { x, y: .012, z }); bardak(Y, x, .02, z); }
  },
  fener(Y) {
    Y.donel([[0, 0], [.066, 0], [.07, .012], [.066, .05], [.05, .062], [0, .062]], '#37433b', 14).donel([[.047, .062], [.055, .09], [.057, .13], [.052, .17], [.045, .185]], '#ffe3ad', 14, { m: 2 }).donel([[.05, .183], [.062, .187], [.05, .215], [.02, .23], [.018, .245], [0, .247]], '#37433b', 14); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .4; Y.boru([sin(a) * .062, .055, cos(a) * .062], [sin(a) * .06, .19, cos(a) * .06], .0032, '#2a332d', 4); }
    let e = null; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI, q = [cos(a) * .066, .19 + sin(a) * .1, 0]; if (e) Y.boru(e, q, .0035, '#8b8f92', 4); e = q; }
  },
  ates(Y) {
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, g = new THREE.IcosahedronGeometry(.075 + .018 * sin(k * 7.3), 1); g.scale(1, .72, 1.15 - .2 * sin(k * 3)); g.rotateY(a + k); g.translate(sin(a) * .33, .035, cos(a) * .33); Y.ek(g, ['#7d7a74', '#6a6762', '#8c877d'][k % 3]); }
    Y.donel([[0, .03], [.16, .026], [.27, .01]], '#2b2522', 14).donel([[0, .042], [.09, .038], [.15, .02]], '#ff5a14', 12, { m: 2 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, r = .2 + .03 * sin(k * 5); Y.boru([sin(a) * r, .03, cos(a) * r], [-sin(a + .3) * .035, .25 + .03 * cos(k * 3), -cos(a + .3) * .035], .026, k % 2 ? '#4a3424' : '#5b4230', 6, 0, .019); } Y.boru([-.22, .05, .1], [.2, .055, .06], .03, '#4a3424', 6);
  },
  top(Y) { const R = ['#e8453c', '#f5f1e6', '#2f7fc2', '#f5f1e6', '#f2b233', '#f5f1e6'], r = .16; for (let k = 0; k < 6; k++) Y.bez(4, 10, (u, v) => { const a = (k + u) / 6 * TAU, b = v * PI; return [sin(a) * sin(b) * r, cos(b) * r, cos(a) * sin(b) * r]; }, R[k], 0); for (const s of [1, -1]) Y.donel(s > 0 ? [[.02, .1585], [.035, .1565]] : [[.035, -.1565], [.02, -.1585]], '#f5f1e6', 8); }
};
const bardak = (Y, x, y, z) => Y.donel([[0, .002], [.013, .001], [.0135, .008], [.0185, .024], [.0165, .038], [.0195, .058]], '#a5381a', 9, { x, y, z }).donel([[.0196, .058], [.0225, .076]], '#dfe6e6', 9, { x, y, z }).donel([[0, 0], [.019, 0]], '#7d230d', 9, { x, y: y + .057, z });
// ---------- katlı hâller: uzun kenarı x, ortası sıfır noktasında, altı y = 0 ----------
const KATLI = {
  sandalye(Y) { Y.donel([[0, -.43], [.05, -.425], [.078, -.4], [.08, 0], [.078, .37], [.05, .41], [.03, .425], [0, .43]], '#ffffff', 10, { m: 1, y: 0 }); yatir(Y, .08); Y.boru([-.24, .163, 0], [.2, .163, 0], .009, KOYU, 5).boru([-.24, .15, 0], [-.27, .1, .05], .008, KOYU, 4).boru([.2, .15, 0], [.23, .1, .05], .008, KOYU, 4).kutu(-.34, .08, 0, .02, .168, .168, KOYU); },
  masa(Y) { Y.kutu(0, .035, 0, .62, .05, .44, '#b78a59').kutu(0, .035, 0, .64, .03, .46, ALU).boru([-.07, .035, .25], [.07, .035, .25], .01, KOYU, 6).kutu(-.07, .035, .24, .016, .016, .03, KOYU).kutu(.07, .035, .24, .016, .016, .03, KOYU); for (let i = 1; i < 6; i++) Y.kutu(-.31 + i * .103, .061, 0, .006, .002, .43, '#7d5a35'); },
  buzluk: null, termos: null, fener: null, top: null,
  semsiye(Y) { Y.donel([[0, -.62], [.012, -.62], [.013, -.42], [.045, -.4], [.055, -.1], [.045, .3], [.02, .56], [0, .6]], '#ffffff', 10, { m: 1 }); yatir(Y, .056); Y.kutu(-.12, .056, 0, .025, .115, .115, KOYU); },
  hasir(Y) { Y.donel([[0, -.35], [.03, -.35], [.068, -.35], [.07, -.2], [.07, .2], [.068, .35], [.03, .35], [0, .35]], '#d9b878', 12); yatir(Y, .07); for (const [x, r] of [[-.25, '#c06a3c'], [-.1, '#2e7d80'], [.1, '#2e7d80'], [.25, '#c06a3c']]) Y.donel([[.0715, -.02], [.0715, .02]], r, 12, { ry: 0 }), sonYatir(Y, x, .07); },
  ates(Y) { for (const [y, z, r] of [[.045, -.09, .043], [.045, 0, .046], [.045, .09, .043], [.125, -.045, .044], [.125, .045, .046]]) Y.boru([-.22, y, z], [.22, y + .004, z], r, y > .1 ? '#5b4230' : '#6a4c37', 7).boru([.2201, y + .004, z], [.223, y + .004, z], r * .9, '#c79c6b', 7).boru([-.2201, y, z], [-.223, y, z], r * .9, '#c79c6b', 7); for (const x of [-.12, .12]) Y.kutu(x, .085, 0, .018, .178, .275, '#c9b58d'); }
};
const cev = (Y, a, b, x, y) => { for (let i = a; i < b; i++) for (const L of [Y.p, Y.n]) { const X = L[i * 3], T = L[i * 3 + 1]; L[i * 3] = T; L[i * 3 + 1] = -X; if (L === Y.p) { L[i * 3] += x; L[i * 3 + 1] += y; } } }, yatir = (Y, y) => cev(Y, 0, Y.p.length / 3, 0, y), sonYatir = (Y, x, y) => cev(Y, Y.p.length / 3 - 26, Y.p.length / 3, x, y);
const HZ = {}; export const bicim = (id, katli) => { const k = id + (katli && KATLI[id] ? 'k' : ''); if (!HZ[k]) { const Y = new Yap(); (k.length > id.length ? KATLI : ACIK)[id](Y); HZ[k] = Y.son(); } return HZ[k]; };
// ---------- malzeme ----------
let MAL = null; export const malzeme = () => MAL ||= std({ vertexColors: true, roughness: .74, metalness: 0, side: THREE.DoubleSide }, sh => { rep(sh, 'vertexShader', '#include <common>', '#include <common>\nattribute float isi;varying float vIsi;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvIsi=isi;'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying float vIsi;uniform float uNight;'); rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vIsi*(.35+uNight*3.2);'); }, 'esya');
// ---------- toplu örgü: değişince yeniden yazılır, tek çizim ----------
export class Toplu {
  constructor(golge = 1) { this.kv = this.ki = 0; this.m = new THREE.Mesh(new THREE.BufferGeometry(), malzeme()); this.m.castShadow = !!golge; this.m.receiveShadow = true; this.m.visible = false; this.m.userData.ortak = 1; this.o = { x: 0, y: 0, z: 0 }; }
  yer(v, i) { if (v > this.kv || i > this.ki) { this.kv = max(v, this.kv * 1.5 | 0, 4000); this.ki = max(i, this.ki * 1.5 | 0, 9000); const g = new THREE.BufferGeometry(), at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }; at('position', this.P = new Float32Array(this.kv * 3), 3); at('normal', this.N = new Float32Array(this.kv * 3), 3); at('color', this.C = new Float32Array(this.kv * 3), 3); at('isi', this.I = new Float32Array(this.kv), 1); g.setIndex(new THREE.BufferAttribute(this.X = new Uint32Array(this.ki), 1)); this.m.geometry.dispose(); this.m.geometry = g; } }
  // L: [{ id, katli, renk: [r, g, b], M: Matrix4 (yerel), uy(x, z) → y (yalnız hasır) }]
  kur(L, x = 0, y = 0, z = 0) {
    const G = this._g || (this._g = []); G.length = 0; let nv = 0, ni = 0; for (const o of L) { const g = bicim(o.id, o.katli); G.push(g); nv += g.v; ni += g.i.length; } this.m.visible = nv > 0; if (!nv) return; this.yer(nv, ni); const { P, N, C, I, X } = this; let v = 0, q = 0, ex = 1e9, ey = 1e9, ez = 1e9, fx = -1e9, fy = -1e9, fz = -1e9;
    L.forEach((o, k) => {
      const g = G[k], e = o.M.elements, r = o.renk || [1, 1, 1]; for (let i = 0; i < g.v; i++) {
        const a = g.p[i * 3], b = g.p[i * 3 + 1], c = g.p[i * 3 + 2], j = (v + i) * 3; let X_ = e[0] * a + e[4] * b + e[8] * c + e[12], Y_ = e[1] * a + e[5] * b + e[9] * c + e[13], Z_ = e[2] * a + e[6] * b + e[10] * c + e[14]; if (o.uy) Y_ = o.uy(X_ + x, Z_ + z) - y + b; P[j] = X_; P[j + 1] = Y_; P[j + 2] = Z_; ex = min(ex, X_); fx = max(fx, X_); ey = min(ey, Y_); fy = max(fy, Y_); ez = min(ez, Z_); fz = max(fz, Z_);
        const s = g.n[i * 3], t = g.n[i * 3 + 1], u = g.n[i * 3 + 2]; N[j] = e[0] * s + e[4] * t + e[8] * u; N[j + 1] = e[1] * s + e[5] * t + e[9] * u; N[j + 2] = e[2] * s + e[6] * t + e[10] * u; const K = g.m[i] === 1; C[j] = g.c[i * 3] * (K ? r[0] : 1); C[j + 1] = g.c[i * 3 + 1] * (K ? r[1] : 1); C[j + 2] = g.c[i * 3 + 2] * (K ? r[2] : 1); I[v + i] = g.m[i] === 2 ? 1 : this.lamba ? this.lamba * (.45 + .55 * max(0, N[j + 1])) : 0;
      } for (let i = 0; i < g.i.length; i++) X[q + i] = g.i[i] + v; v += g.v; q += g.i.length;
    });
    const g = this.m.geometry; for (const n of ['position', 'normal', 'color', 'isi']) g.attributes[n].needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, ni); this.m.position.set(x, y, z); const S = g.boundingSphere || (g.boundingSphere = new THREE.Sphere()); S.center.set((ex + fx) / 2, (ey + fy) / 2, (ez + fz) / 2); S.radius = hypot(fx - ex, fy - ey, fz - ez) / 2 + .1;
  }
  sil() { this.m.removeFromParent(); this.m.geometry.dispose(); }
}
// tek eşya: elde taşınan, bardak, top
export const tekG = (id, katli, renk = [1, 1, 1]) => { const g = bicim(id, katli), G = new THREE.BufferGeometry(), C = new Float32Array(g.v * 3), I = new Float32Array(g.v); for (let i = 0; i < g.v; i++) { const K = g.m[i] === 1; for (let k = 0; k < 3; k++) C[i * 3 + k] = g.c[i * 3 + k] * (K ? renk[k] : 1); I[i] = g.m[i] === 2 ? 1 : 0; } G.setAttribute('position', new THREE.BufferAttribute(g.p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(g.n, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('isi', new THREE.BufferAttribute(I, 1)); G.setIndex(new THREE.BufferAttribute(g.i, 1)); return G; };
export const bardakG = () => { const Y = new Yap(); bardak(Y, 0, 0, 0); const g = Y.son(), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(g.p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(g.n, 3)); G.setAttribute('color', new THREE.BufferAttribute(g.c, 3)); G.setAttribute('isi', new THREE.BufferAttribute(new Float32Array(g.v), 1)); G.setIndex(new THREE.BufferAttribute(g.i, 1)); return G; };
// ---------- hayalet: konacak yer ----------
export class Hayalet {
  constructor() { this.mt = new THREE.MeshBasicMaterial({ color: 0x39e08b, transparent: true, opacity: .42, depthWrite: true, fog: false }); this.m = new THREE.Mesh(new THREE.BufferGeometry(), this.mt); this.m.renderOrder = 5; this.m.visible = false; const g = new THREE.RingGeometry(.93, 1, 36); g.rotateX(-PI / 2); this.h = new THREE.Mesh(g, this.mt); this.h.position.y = .03; this.m.add(this.h); const o = new THREE.CircleGeometry(.09, 3, PI / 2); o.rotateX(-PI / 2); o.rotateY(PI); this.ok = new THREE.Mesh(o, this.mt); this.m.add(this.ok); }
  sec(id, r) { if (this.id === id) return; this.id = id; this.m.geometry = tekG(id, 0); this.h.scale.setScalar(r); this.ok.position.set(0, .03, r + .13); }
  renk(iyi) { if (this.iyi === iyi) return; this.iyi = iyi; this.mt.color.set(iyi ? 0x39e08b : 0xff4b45); }
}
// ---------- ışıma: fener ve ateşin halesi, yerdeki sıcak ışık, alev. Gerçek ışık değildir, tek çizim ----------
export class Isima {
  constructor() { this.m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 k;attribute vec2 q;varying vec2 vQ;varying vec2 vK;void main(){vQ=q;vK=k.xy;vec4 v;if(k.x<.5||k.x>2.5)v=modelViewMatrix*vec4(position,1.)+vec4(q*k.z,.1,0.);else if(k.x<1.5)v=modelViewMatrix*vec4(position,1.);else{vec3 w=(modelMatrix*vec4(position,1.)).xyz,d=normalize(vec3(cameraPosition.x-w.x,0.,cameraPosition.z-w.z));w+=vec3(d.z,0.,-d.x)*q.x*k.z+vec3(0.,(q.y*.5+.5)*k.w,0.)+d*.05;v=viewMatrix*vec4(w,1.);}gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 vQ;varying vec2 vK;uniform float uTime,uNight;uniform sampler2D uNoise;void main(){float r=length(vQ),t=uTime+vK.y*17.;vec3 c;float a;
if(vK.x<.5){a=pow(max(1.-r,0.),2.6)*uNight*.55;c=vec3(1.,.62,.27);}
else if(vK.x<1.5){a=pow(max(1.-r,0.),1.7)*uNight*(.13+.012*sin(t*9.)+.01*sin(t*23.));c=vec3(1.,.55,.22);}
else if(vK.x<2.5){float y=vQ.y*.5+.5,n=texture2D(uNoise,vec2(vQ.x*.13+vK.y,y*.16-t*.23)).r,m=texture2D(uNoise,vec2(vQ.x*.3-vK.y,y*.3-t*.47)).r,x=vQ.x+(n-.5)*1.3*y+(m-.5)*.7*y;float w=mix(.62,.05,pow(y,.75))*(.75+.5*n);a=smoothstep(w,w*.25,abs(x))*smoothstep(0.,.09,y)*smoothstep(1.,.45,y+(m-.5)*.6);c=mix(vec3(3.2,1.5,.34),vec3(2.2,.42,.05),smoothstep(.1,.75,y+abs(x)*.7));a*=.62;}
else{a=pow(max(1.-r,0.),2.2)*(.05+uNight*.42)*(1.+.14*sin(t*11.)+.1*sin(t*27.));c=vec3(1.,.42,.13);}
gl_FragColor=vec4(c*a,1.);}` })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; }
  // L: [{ id, x, y, z }] dünya; zem(x, z) → yer
  kur(L, zem) {
    const P = [], K = [], Q = [], I = []; if (L.length) this.m.position.set(L[0].x, L[0].y, L[0].z); const O = this.m.position; L.forEach((o, n) => {
      const f = o.id === 'ates', ph = n * .37 % 1, kare = (y, k, w, h) => { const b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o.x - O.x, o.y - O.y + y, o.z - O.z); K.push(k, ph, w, h); Q.push(a, c); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }; kare(f ? .3 : .125, f ? 3 : 0, f ? 1.5 : .42, 0); if (f) { kare(.05, 2, .27, .72); }
      const b = P.length / 3, R = f ? 4.6 : 2.7; for (let j = 0; j < 4; j++) for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = j / 3 * R, X = o.x + sin(a) * r, Z = o.z + cos(a) * r, y = min(zem(X, Z), o.y + .9); P.push(X - O.x, y - O.y + .045, Z - O.z); K.push(1, ph, 0, 0); Q.push(sin(a) * j / 3, cos(a) * j / 3); if (j < 3 && i < 16) { const s = b + j * 17 + i; I.push(s, s + 17, s + 1, s + 1, s + 17, s + 18); } }
    }); this.m.visible = L.length > 0; if (!L.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); this.m.geometry.dispose(); this.m.geometry = g;
  }
}
