// İzmit dünyasının çizimi: arazi karoları, yollar, köprüler, raylar, su ve ufka kadar uzak arazi
import { BAS, BAS2, NORM, ISIK, ISIK2, ALFA } from './islak.js';
import { THREE, U, SKY, std, rep, canvas, tex, heightToNormal, fillNoise, wrapAt, groundTextures } from './gfx.js';
import { clamp, rng, smooth, Noise } from './util.js';
import { refujCiz, kamaCiz, yonLevha, darAra } from './izmit-yol.js';
import { dokuEk, YF, YUV, YAS, YBOY, YKAL, YBAN, YKAS, YNOR, kasisKur, kasisCiz } from './yol-doku.js';
import { Cim } from './doga-cim.js'; import { dalgaDoku, denizMat, ufuk, uzakIsik, denizGeo, denizBagla } from './doga-su.js'; import { SU } from './su-dalga.js';
const { kurBina } = await import('./izmit-bina.js').catch(e => (console.warn('izmit-bina.js yok: ' + e.message), {}));

const KARO = 256, NTX = 56, NTZ = 70, SEG = 64, V = SEG + 1, nz = new Noise(8), kar = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; return (Math.imul(h, 0x5bd1e995) >>> 0) / 4294967296; };

// ================= ortak ön hesap: yol ağı dizinleri, yapı yoğunluğu, arazi örtüsü =================
function ozet(W) {
  if (W._cz) return W._cz; const d = W.d, M = d.META, { x0, z0, nx, nz: nZ } = M, nq = d.ref.length, X = d.X, Z = d.Z, ref = d.ref;
  const way = new Uint16Array(nq), S = new Float32Array(nq); for (const w of d.ways) { let s = 0; for (let k = 0; k < w.n; k++) { const q = w.a + k; way[q] = w.i; if (k) s += Math.hypot(X[ref[q]] - X[ref[q - 1]], Z[ref[q]] - Z[ref[q - 1]]); S[q] = s; } }
  // düğüm → yol noktaları (sıkışık dizi)
  const nS = new Uint32Array(X.length + 1), nQ = new Uint32Array(nq); for (let q = 0; q < nq; q++) nS[ref[q] + 1]++; for (let i = 0; i < X.length; i++) nS[i + 1] += nS[i]; { const f = nS.slice(); for (let q = 0; q < nq; q++) nQ[f[ref[q]]++] = q; }
  const kol = new Uint8Array(X.length); for (const w of d.ways) if (w.c <= 7) for (let k = 0; k < w.n; k++) kol[ref[w.a + k]] += (k > 0) + (k < w.n - 1);
  const tn = (x, z) => clamp(Math.floor((x - x0) / KARO), 0, NTX - 1) + NTX * clamp(Math.floor((z - z0) / KARO), 0, NTZ - 1), grp = (n, f) => { const s = new Uint32Array(NTX * NTZ + 1), t = new Int32Array(n); let c = 0; for (let i = 0; i < n; i++) { t[i] = f(i); if (t[i] >= 0) { s[t[i] + 1]++; c++; } } for (let i = 0; i < NTX * NTZ; i++) s[i + 1] += s[i]; const p = s.slice(), o = new Uint32Array(c); for (let i = 0; i < n; i++) if (t[i] >= 0) o[p[t[i]]++] = i; return { s, o }; };
  const seg = grp(nq, q => { const w = d.ways[way[q]]; if (q >= w.a + w.n - 1) return -1; const a = ref[q], b = ref[q + 1]; return tn((X[a] + X[b]) / 2, (Z[a] + Z[b]) / 2); }), kav = grp(X.length, i => kol[i] >= 3 ? tn(X[i], Z[i]) : -1);
  // yapı yoğunluğu (16 m ızgara)
  const yog = new Float32Array(nx * nZ), KE = []; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) KE.push(.3 * Math.exp(-(u * u + v * v) / 5)); for (const b of d.blds) { const i = Math.round((b.p[0] - x0) / 16), j = Math.round((b.p[1] - z0) / 16); for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const a = i + u, c = j + v; if (a >= 0 && c >= 0 && a < nx && c < nZ) yog[c * nx + a] += KE[(v + 3) * 7 + u + 3]; } }
  const ii = (x, z) => clamp(Math.round((z - z0) / 16), 0, nZ - 1) * nx + clamp(Math.round((x - x0) / 16), 0, nx - 1), sehir = (x, z) => { const k = ii(x, z), l = d.LC[k]; return l === 3 || yog[k] > .3; };
  // örtü: R yerleşim, G orman, B tarla, A çimen/park
  const O = new Uint8Array(nx * nZ * 4), H = d.H; for (let j = 0, k = 0; j < nZ; j++) for (let i = 0; i < nx; i++, k++) { const l = d.LC[k], h = H[k], sl = Math.hypot(H[k + (i < nx - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)], H[k + (j < nZ - 1 ? nx : 0)] - H[k - (j ? nx : 0)]) / 32, o = k * 4; if (l === 1 || l === 8) continue; const y = Math.min(1, yog[k] * .55); O[o] = Math.max(l === 3 ? 170 : l === 4 ? 225 : 0, y * 230);
    if (l === 2) O[o + 1] = 255; else if (l === 0) { const n = nz.fbm(i * .045, j * .045, 3), f = smooth(110, 260, h) * .55 + smooth(.14, .42, sl) * .75 + n * 1.3 - .28 - y; O[o + 1] = clamp(f * 2.2, 0, 1) * 235; } if (l === 5) O[o + 2] = 255; else if (l === 6) { O[o + 2] = 120; O[o + 1] = 90; } if (l === 7) O[o + 3] = 255; }
  // yüzey tipi: aynı adlı sokaklar aynı kaplama
  const tip = new Uint8Array(d.ways.length), ton = new Uint8Array(d.ways.length); for (const w of d.ways) { const r = kar(w.name || 'y' + w.i), c = w.c; { const k = kar('t' + (w.name || w.i)); ton[w.i] = c <= 1 ? 118 + k * 40 : c <= 3 ? w.name ? 88 + k * 92 : 124 + k * 36 : c === 4 ? 84 + k * 120 : 60 + k * 180; } tip[w.i] = c <= 1 ? w.one ? 1 : 3 : c <= 3 ? w.one ? 2 : 3 : c === 4 ? 4 : c === 5 ? r < .16 ? 5 : 0 : c === 6 ? r < .5 ? 5 : 0 : c === 7 ? r < .14 ? 5 : 0 : c === 8 ? 6 : c === 9 ? 7 : c === 10 ? 9 : c === 11 ? 10 : 11; }
  const kal = new Uint8Array(d.ways.length); for (const w of d.ways) if (w.c >= 2 && w.c <= 6 && w.hw >= 1.8 && !w.link) { let c = 0; for (let k = 0; k < w.n; k++) c += sehir(X[ref[w.a + k]], Z[ref[w.a + k]]); kal[w.i] = c > w.n * .35 || w.c === 2 && w.one && w.name && !w.tn ? 1 : 0; }
  for (const w of d.ways) ton[w.i] = ton[w.i] & 254 | kal[w.i];
  W._cz = { kal, d, M, X, Z, Y: d.Y, ref, way, S, nS, nQ, kol, seg, kav, yog, sehir, O, tip, ton }; kasisKur(W, W._cz, kar); return W._cz;
}

// ================= harita resmi =================
const YER = { cim: [94, 101, 57], sehir: [122, 116, 105], orman: [44, 58, 32], tarla: [128, 118, 76], park: [80, 100, 46], deniz: [26, 52, 58], gol: [44, 74, 76] };
const HRT = { cim: [104, 116, 78], sehir: [132, 130, 124], orman: [58, 82, 50], tarla: [142, 138, 96], park: [90, 122, 66], deniz: [38, 84, 112], gol: [48, 100, 128] };
let GUR = null; // kum dokusu: 64 bin sayılık tablo, her noktada sinüs hesabı yerine
export function haritaResmi(W, size = 2048, yer = 0) {
  GUR ||= Float64Array.from({ length: 65536 }, (_, q) => (Math.sin(q * 12.9898) * 43758.5453 % 1) * 5);
  const z = ozet(W), { d, M, X, Z, ref } = z, { x0, z0, nx, nz: nZ } = M, k = size / ((nx - 1) * 16), sx = Math.round(size), sz = Math.round((nZ - 1) * 16 * k), R = yer ? YER : HRT, H = d.H, O = z.O;
  const T = [0, 0, 0], m = (t, w) => { if (w) { w /= 255; T[0] += (t[0] - T[0]) * w; T[1] += (t[1] - T[1]) * w; T[2] += (t[2] - T[2]) * w; } }, taban = canvas(nx, nZ, g => { const im = g.createImageData(nx, nZ), D = im.data; for (let j = 0, q = 0; j < nZ; j++) for (let i = 0; i < nx; i++, q++) { const l = d.LC[q], o = q * 4; let c; if (l === 1) c = R.deniz; else if (l === 8) c = R.gol; else { c = T; T[0] = R.cim[0]; T[1] = R.cim[1]; T[2] = R.cim[2]; m(R.park, O[o + 3]); m(R.tarla, O[o + 2]); m(R.orman, O[o + 1]); m(R.sehir, O[o]); }
      let s = 1; if (!yer) { const e = i < nx - 1 ? 1 : 0, w = i ? 1 : 0, b = j < nZ - 1 ? nx : 0, t = j ? nx : 0; if (l !== 1) s = clamp(1.02 + ((H[q + e] - H[q - w]) + (H[q + b] - H[q - t])) * -.017 * -1, .5, 1.5); if (l === 1) s = clamp(1.08 + H[q] * .014, .84, 1.08); } const n = GUR[q & 65535]; D[o] = c[0] * s + n; D[o + 1] = c[1] * s + n; D[o + 2] = c[2] * s + n; D[o + 3] = 255; } g.putImageData(im, 0, 0); });
  const c = document.createElement('canvas'); c.width = sx; c.height = sz; { const g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(taban, -8 * k, -8 * k, nx * 16 * k, nZ * 16 * k); g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = `rgb(${R.gol})`; for (const w of M.water) { g.beginPath(); w.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); }
    const P = {}, sy = {}, yol = w => { const h = w.c + (w.link ? .5 : 0), L = P[h] ||= []; sy[h] = (sy[h] || 0) + w.n; if (!L.length || sy[h] > 260) { L.push(new Path2D()); sy[h] = 0; } const p = L[L.length - 1]; for (let i = 0; i < w.n; i++) { const n = ref[w.a + i]; i ? p.lineTo(X[n], Z[n]) : p.moveTo(X[n], Z[n]); } }; for (const w of d.ways) if (!(w.tn && yer)) yol(w);
    const ciz = (q, st, w, dash) => { if (!P[q]) return; g.setLineDash(dash || []); g.strokeStyle = st; g.lineWidth = w; for (const p of P[q]) g.stroke(p); }, px = 1 / k;
    ciz(12, `rgb(${R.gol})`, Math.max(8, px * 1.2));
    // çatılar
    const ct = yer ? ['#a4583c', '#8c4a34', '#b0a698', '#93908a', '#7f3f2c', '#c2bdb2'] : ['rgba(70,66,62,.42)'], bp = ct.map(() => []); d.blds.forEach((b, i) => { const L = bp[yer ? b.t === 1 || b.t === 5 ? 2 + (i % 2) * 3 : (i * 7) % 5 : 0], a = b.p; if (!L.length || ++L.n > 90) { L.push(new Path2D()); L.n = 0; } const p = L[L.length - 1]; p.moveTo(a[0], a[1]); for (let q = 2; q < a.length; q += 2) p.lineTo(a[q], a[q + 1]); p.closePath(); }); bp.forEach((L, i) => { g.fillStyle = ct[i]; for (const p of L) g.fill(p); });
    if (yer) { const as = 'rgb(88,88,90)'; ciz(8, 'rgba(140,116,84,.75)', 4); ciz(9, 'rgba(150,146,138,.6)', 4); ciz(10, 'rgb(104,98,92)', 6); for (const [q, w] of [[7, 5], [6, 5.5], [5, 7.5], [4, 8], [3, 9], [2, 9.5], [1, 11], [0, 14]]) { ciz(q + .5, as, 8); ciz(q, q > 4 ? 'rgb(100,99,98)' : as, w); } }
    else { const L = [[8, 'rgba(170,146,110,.8)', .6, 0], [9, 'rgba(220,214,200,.45)', .5, 0], [7, 'rgba(236,236,232,.55)', .55, 0], [6, 'rgba(240,240,236,.75)', .7, 0], [5, 'rgba(246,246,242,.9)', .9, 0], [4, '#fdfcf4', 1.4, 1], [3, '#fff3c4', 1.7, 1], [2, '#ffe08a', 2, 1], [1, '#ffbe4d', 2.5, 1], [0, '#ff8f3a', 3, 1]], m = clamp(sx / 2048, .55, 2.2), hw = [15, 13, 10, 9, 8, 6.5, 5, 4, 3.5, 3]; g.setLineDash([]); ciz(10, 'rgba(40,40,46,.85)', px * 1.1 * m); ciz(10, 'rgba(230,230,230,.8)', px * .6 * m, [px * 3, px * 3]); ciz(11, 'rgba(196,70,120,.9)', px * .9 * m);
      for (const [q, , w, cs] of L) if (cs) for (const e of [.5, 0]) ciz(q + e, 'rgba(48,44,40,.75)', Math.max(hw[q], px * w * m) + px * 1.3); for (const [q, st, w] of L) for (const e of [.5, 0]) ciz(q + e, st, Math.max(hw[q] * .85, px * w * m * (e ? .75 : 1))); }
  }
  return { c, sx, sz, k };
}

// ================= dokular =================
function dokuDizi(S) {
  const r = rng(11), f = (u, v, p, o = 4) => nz.fbm(u * p, v * p, o, p), px = S / 512;
  const L = [
    canvas(S, S, g => { fillNoise(g, S, S, (u, v) => { const a = f(u, v, 4) * 13, n = (r() - .5) * 34, b = 74 + a + n; return [b, b * 1.003, b * 1.02]; }); g.strokeStyle = 'rgba(22,22,24,.42)'; for (let i = 0; i < 4; i++) { let x = r() * S, y = r() * S; g.lineWidth = r.r(.7, 1.6) * px; for (let q = 0; q < 12; q++) { const X = x + r.r(-16, 16) * px, Y = y + r.r(2, 22) * px; wrapAt(S, x, y, 40, (a, b) => { g.beginPath(); g.moveTo(a, b); g.lineTo(a + X - x, b + Y - y); g.stroke(); }); x = (X + S) % S; y = Y % S; } } }),
    canvas(S, S, g => { const n = 20, h = S / n, w = h * 2; g.fillStyle = '#4c4944'; g.fillRect(0, 0, S, S); for (let j = 0; j < n; j++) for (let i = -1; i <= n / 2; i++) { const q = kar('p' + ((i + n / 2) % (n / 2)) + '_' + j), b = 118 + q * 38, x = i * w + (j % 2 ? h : 0); g.fillStyle = q > .93 ? `rgb(${b + 6 | 0},${b * .84 | 0},${b * .74 | 0})` : `rgb(${b | 0},${b * .975 | 0},${b * .93 | 0})`; g.fillRect(x + .8 * px, j * h + .8 * px, w - 1.6 * px, h - 1.6 * px); } const im = g.getImageData(0, 0, S, S); for (let q = 0; q < im.data.length; q += 4) { const n2 = (r() - .5) * 22; im.data[q] += n2; im.data[q + 1] += n2; im.data[q + 2] += n2; } g.putImageData(im, 0, 0); }),
    canvas(S, S, g => { const n = 5, h = S / n; g.fillStyle = '#57534d'; g.fillRect(0, 0, S, S); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const b = 146 + kar('k' + i + '_' + j) * 22; g.fillStyle = `rgb(${b | 0},${b * .97 | 0},${b * .91 | 0})`; g.fillRect(i * h + 1.3 * px, j * h + 1.3 * px, h - 2.6 * px, h - 2.6 * px); } const im = g.getImageData(0, 0, S, S); for (let q = 0, p = 0; q < im.data.length; q += 4, p++) { const n2 = (r() - .5) * 20 + f((p % S) / S, (p / S | 0) / S, 5) * 26; im.data[q] += n2; im.data[q + 1] += n2; im.data[q + 2] += n2; } g.putImageData(im, 0, 0); }),
    canvas(S, S, g => { g.fillStyle = '#4f4a43'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5200; i++) { const x = r() * S, y = r() * S, R = r.r(3, 7.5) * px, b = r.r(74, 156), a = r() * 3; wrapAt(S, x, y, R * 1.4, (X, Y) => { g.fillStyle = `rgb(${b | 0},${b * .96 | 0},${b * .89 | 0})`; g.beginPath(); g.ellipse(X, Y, R, R * .7, a, 0, 7); g.fill(); }); } }),
    canvas(S, S, g => fillNoise(g, S, S, (u, v) => { const a = f(u, v, 5, 5) * .5 + .5, n = (r() - .5) * 26, s = r() < .02 ? 22 : 0; return [116 + a * 40 + n + s, 94 + a * 34 + n + s, 68 + a * 26 + n + s]; })),
    canvas(S, S, g => fillNoise(g, S, S, (u, v) => { const a = f(u, v, 3, 5) * 26 + f(u, v * .25, 16, 2) * 9, n = (r() - .5) * 12; return [148 + a + n, 146 + a + n, 140 + a + n]; })),
  ].concat(dokuEk(S)), n = L.length, A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n), ks = [1.3, 1.8, 1.4, 3, 2, .8];
  L.forEach((c, i) => { if (c.ham) { A.set(c.ham, i * S * S * 4); B.set(heightToNormal(c.y, c.k).getContext('2d').getImageData(0, 0, S, S).data, i * S * S * 4); return; } A.set(c.getContext('2d').getImageData(0, 0, S, S).data, i * S * S * 4); B.set(heightToNormal(c, ks[i]).getContext('2d').getImageData(0, 0, S, S).data, i * S * S * 4); });
  const mk = (D, cs) => { const t = new THREE.DataArrayTexture(D, S, S, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = cs; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: mk(A, THREE.SRGBColorSpace), nrm: mk(B, THREE.NoColorSpace) };
}

// Yüzey tipleri: 0 düz asfalt 1 otoyol 2 tek yön cadde 3 iki yön ana yol 4 cadde 5 kilit parke 6 toprak 7 yaya taşı 8 kaldırım 9 balast/ray 10 tramvay 11 dere 12 banket 13 yaya geçidi 14 çelik 15 beton 16 tünel içi 17 düz çizgi
const YOLFS = `
float cz(float x,float w,float a){return clamp((w-abs(x))/a+.5,0.,1.)*min(1.,2.5*w/a);}
float ks(float s,float p,float l,float a){float x=mod(s,p);x=min(x,p-x);return mix(clamp((l*.5-x)/a+.5,0.,1.),l/p,smoothstep(p*.25,p*.7,a));}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}` + YF;
function yolMat(D, tM, uLift) {
  return std({ roughness: .9, metalness: 0 }, sh => {
    Object.assign(sh.uniforms, { tY: { value: D.map }, tYN: { value: D.nrm }, tM: { value: tM }, uLift });
    rep(sh, 'vertexShader', '#include <common>', '#include <common>\nattribute vec2 aU;attribute vec4 aP;varying vec3 vWP;varying vec2 vU;varying vec4 vPa;uniform sampler2D tM;uniform float uLift;');
    rep(sh, 'vertexShader', '#include <begin_vertex>', `vec3 transformed=position;vWP=(modelMatrix*vec4(position,1.)).xyz;vU=aU;float tl=floor(aP.x/32.);vPa=vec4(aP.x-tl*32.,tl,aP.y*.1,aP.z/255.);
float dc=distance(vWP.xz,cameraPosition.xz);transformed.y+=min(dc,2500.)*uLift*(aP.w>3.5?.35:1.);
if(aP.w<3.5){vec2 o=(modelMatrix[3].xz+vec2(7168.,8896.))/256.;ivec2 t=ivec2(floor(o+.5))+ivec2(int(mod(aP.w,2.)),int(aP.w/2.));if(texelFetch(tM,t,0).r>.9)transformed=vec3(0.,-900.,0.);}`);
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>\nvarying vec3 vWP;varying vec2 vU;varying vec4 vPa;uniform sampler2DArray tY,tYN;uniform sampler2D uNoise;uniform float uWet,uTime,uNight;vec2 gB;float gR,gWl;vec3 gE;${BAS}${YOLFS}`);
    rep(sh, 'fragmentShader', '#include <map_fragment>', `{float ty=floor(vPa.x+.5),ke=1.,ku=0.;if(ty>22.5){ty-=23.;ku=1.;}else if(ty>19.5){ty-=19.;ke=0.;}float n=floor(vPa.y+.5),hw=vPa.z,to=vPa.w,u=vU.x,s=vU.y,au=fwidth(u)+1e-4,as=fwidth(s)+1e-4;vec2 P=vWP.xz;vec4 nA=texture2D(uNoise,P*.013),nB=texture2D(uNoise,P*.11);float dist=length(vWP-cameraPosition),yk=1.-smoothstep(30.,140.,dist);gE=vec3(0.);
vec3 uv=vec3(P*.24,0.);bool as0=ty<4.5||ty==13.||ty==17.;if(ty==5.||ty==7.||ty==8.)uv=vec3(vU*.5,ty==5.?1.:2.);else if(ty==9.||ty==12.)uv=vec3(P*.6,3.);else if(ty==6.)uv=vec3(P*.3,4.);else if(ty==10.||ty>13.5&&ty<16.5)uv=vec3(vU*.3,5.);
${YUV}vec3 c=texture(tY,uv).rgb;gB=(texture(tYN,uv).xy*2.-1.)*(.25+.75*yk);gR=.92;float mk=0.,sr=0.;
if(as0){c=mix(c,texture(tY,vec3(P.yx*.057,0.)).rgb,.35);c*=.72+.5*to;float nn=max(n,1.),lw=min(3.6,(2.*hw-.6)/nn);if(ty<.5||ty>4.5)lw=2.*hw/nn;float ex=2.*hw-lw*nn,uL=-hw+ex*(ty==1.?.3:.5),l=(u-uL)/lw,uR=uL+lw*nn;
if(n>.5){float f=fract(l),w=(abs(f-.5)-.25)/.09;iTk=exp(-w*w);if(l>0.&&l<nn)c*=1.-(ty>.5?.2:.13)*exp(-w*w)*(1.-smoothstep(200.,600.,dist)*.5);
if(ty<.5||ty==4.){vec2 q=vec2(s/9.,(u+hw)/hw),id=floor(q);float hh=h1(id+floor(to*97.));vec2 r=abs(fract(q)-.5);if(hh>.86)c*=mix(1.,hh>.93?.84:1.13,step(r.x,.12+.3*h1(id+3.))*step(r.y,.38));}
if(ty>.5&&ty<4.5){float i=floor(l+.5),x=(l-i)*lw,ic=(i>.5&&i<nn-.5)?1.:0.;
if(ty==1.){mk=ic*cz(x,.075,au)*ks(s,18.,6.,as);float a=cz(u-uL+.02,.09,au);sr=a;mk=max(mk,ke*max(a,cz(u-uR,.09,au)));}
else if(ty==2.){mk=max(ic*cz(x,.065,au)*ks(s,9.,3.,as),ke*max(cz(u-uL,.06,au),cz(u-uR,.06,au))*.9);}
else if(ty==3.){float m=abs(i-floor(nn*.5))<.5?1.:0.;float e=nn>3.5?max(cz(x-.12,.06,au),cz(x+.12,.06,au)):cz(x,.065,au)*ks(s,9.,4.5,as);mk=max(ic*mix(cz(x,.06,au)*ks(s,9.,3.,as),e,m),ke*max(cz(u-uL,.06,au),cz(u-uR,.06,au))*.85);}
else mk=ic*cz(x,.055,au)*ks(s,9.,3.,as)*.85;}}
if(ty==13.){float x=mod(u+hw,1.);mk=mix(clamp((.25-abs(x-.5))/au+.5,0.,1.),.5,smoothstep(.4,1.,au));}if(ty==17.)mk=1.;${YAS(D.map.image.width > 300)}
if(n>.5&&ty==1.)c=mix(c,vec3(.25,.24,.222)*(.6+.6*nB.r),smoothstep(hw-.4,hw+.05,abs(u))*(.1+.45*nB.g*nB.g)*(ty==1.||ty==2.?.4:1.)*ke);
c=mix(c,mix(vec3(.7),vec3(.68,.45,.09),sr)*(.8+.3*nB.r),mk*.92);${YBOY}}
else if(ty==5.)c*=(.62+.42*to)*(.86+.3*nB.g);
else if(ty==6.){float e=abs(u)/hw,r=(e-.55)/.2;c*=1.12-.25*exp(-r*r);if(e+nB.g*.75>1.42)discard;c=mix(c,vec3(.11,.13,.05),(1.-smoothstep(.0,.3,e))*smoothstep(.4,.6,nB.r)*.7);gR=1.;}
else if(ty==7.)c*=.85+.25*to;
else if(ty==8.){${YKAL}}
else if(ty==9.){float a=abs(u);c*=.92;float tr=step(a,1.28)*ks(s,.6,.26,as);c=mix(c,vec3(.33,.31,.28)*(.8+.4*nB.r),tr*.85*(1.-.6*smoothstep(.08,.3,as)));float r=cz(a-.7175,.036,au);c=mix(c,vec3(.5,.42,.36),r);gR=mix(.95,.35,r);}
else if(ty==10.){float a=abs(u);c*=.78;c*=1.-.5*cz(mod(s,6.)-3.,.012,as);float r=cz(a-.7175,.036,au),o=cz(a-.655,.028,au);c=mix(mix(c,vec3(.04),o),vec3(.52,.5,.48),r);gR=mix(.88,.3,r);}
else if(ty==11.){float e=smoothstep(hw-1.5,hw-.9,abs(u)+nB.g*.5);vec2 q=texture2D(uNoise,P*.05+vec2(uTime*.02,0.)).xy-.5;c=mix(vec3(.035,.06,.05),vec3(.2,.17,.12)*(.7+.6*nB.r),e);gB=q*.35;gR=mix(.08,.95,e);}
else if(ty==18.){c=mix(vec3(.072,.1,.026),vec3(.15,.165,.05),nB.r*.7+nA.g*.3)*(.72+.5*texture2D(uNoise,P*.9).r);c=mix(c,vec3(.13,.1,.065),smoothstep(.8,1.,u)*(.35+.5*nB.g));gR=1.;}
else if(ty==12.){c=mix(c*vec3(.96,.96,.97),texture(tY,vec3(P*.3,4.)).rgb,.14)*(.74+.3*nB.g);${YBAN}if(u*.8+nB.b*.7>1.08)discard;gR=1.;}${YKAS}
else if(ty==14.){c=vec3(.42,.43,.44)*(.8+.3*nB.r);gR=.42;}
else if(ty==15.){float st=smoothstep(.5,.75,texture2D(uNoise,vec2(s*.09,u*.012+s*.01)).g);c*=(.86+.2*nA.r)*(1.-.28*st);}
else if(ty==16.){c*=u<1.1?vec3(.95,.93,.85):u>4.3?vec3(.35):vec3(.8);float L=step(4.5,u)*step(u,4.72)*step(mod(s,9.),6.);gE=vec3(1.,.86,.62)*(L*5.+c*.42*(1.-.45*step(4.8,u)));gR=.7;}
${YNOR}if(ty<13.5){c*=.86+.28*nA.r;}gWl=ty<13.5&&ty!=11.?1.:.35;iKv=ty<.5&&n<.5?1.:0.;islan(vWP,as0&&ke>.5?smoothstep(hw-1.3,hw-.1,abs(u)):0.,iKv>.5?.32:iTk,ty==11.||ty==16.||ty==18.||ku>.5?0.:gWl,c,gR);diffuseColor.rgb=c;}`);
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;'); rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gB.x*.55,0.,-gB.y*.55,0.)).xyz);' + NORM); rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;' + ISIK); rep(sh, 'fragmentShader', '#include <dithering_fragment>', '#include <dithering_fragment>\n' + ALFA);
  }, 'izyol' + (uLift.k || ''));
}

// ================= arazi malzemesi: yakın (doku katmanlı) ve uzak (resim) =================
const ORTAK = `varying vec3 vWP,vWN;uniform sampler2D tMap,tO,tM,tGr,uNoise;uniform float uWet;
#define DU(P) (((P)+vec2(7168.,8896.))/16.+.5)/vec2(897.,1113.)
float hsh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
vec3 tarla(vec2 P,out float cz){vec2 q=mat2(.94,.34,-.34,.94)*P/vec2(64.,118.);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=abs(fract(q)-.5);float h=hsh(id);cz=smoothstep(.47,.5,max(f.x,f.y));vec3 t=h<.3?vec3(.86,.72,.55):h<.62?vec3(.62,.92,.42):h<.85?vec3(1.28,1.12,.62):vec3(.78,.98,.55);return mix(t,vec3(.45,.55,.32),cz);}
vec3 uzak(vec2 P,vec4 lc,vec4 nA){vec3 c=texture2D(tMap,DU(P)).rgb;float z;vec4 n1=texture2D(uNoise,P*.0105),n2=texture2D(uNoise,P*.041);c*=mix(vec3(1.),tarla(P,z),lc.b*.85);c*=mix(vec3(.84+.32*nA.r),vec3(.52+.62*n1.g+.42*n2.b),lc.g);return c*(.9+.2*n1.r);}`;
function araziMat(G, tMap, tO, tM, tGr, uzakMi, av) { // av: {t: avlu maskesi, y: yol dokuları}
  return std({ roughness: .96, metalness: 0 }, sh => {
    Object.assign(sh.uniforms, { tG: { value: G.map }, tGN: { value: G.nrm }, tMap: { value: tMap }, tO: { value: tO }, tM: { value: tM }, tGr: { value: tGr }, tY: { value: av.y }, tAv: { value: av.t } });
    rep(sh, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vWP,vWN;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;');
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>\n${ORTAK}uniform sampler2DArray tG,tGN,tY;uniform sampler2D tAv;vec3 gN;float gR;float iv=0.;uniform float uTime;${uzakMi === 0 ? BAS2 : ''}
#define TG(t,p,sc,L) textureGrad(t,vec3((p)*(sc),L),dFdx(p)*(sc),dFdy(p)*(sc))`);
    rep(sh, 'fragmentShader', '#include <map_fragment>', `{vec2 P=vWP.xz;ivec2 kr=ivec2(floor((P+vec2(7168.,8896.))/256.));float mm=(kr.x>=0&&kr.y>=0&&kr.x<56&&kr.y<70)?texelFetch(tM,kr,0).r:0.;
${uzakMi === 2 ? 'if(mm>.3)discard;' : uzakMi === 1 ? 'if(mm>.9)discard;' : ''}
float dist=length(vWP-cameraPosition);vec4 nA=texture2D(uNoise,P*.0047),nB=texture2D(uNoise,P*.029);vec4 lc=texture2D(tO,DU(P+(nB.rg-.5)*22.));float uz=${uzakMi === 2 ? '1.' : 'smoothstep(420.,1050.,dist)'};vec3 cu=uz>0.?uzak(P,lc,nA):vec3(0.);vec2 gr=(texture2D(tGr,DU(P)).rg*2.-1.)*1.5;gN=vec3(0.);gR=.97;
${uzakMi === 2 ? 'vWNo=normalize(vec3(-gr.x,1.,-gr.y));diffuseColor.rgb=cu*(1.-.3*uWet);' : `
if(uz<1.){float sl=1.-normalize(vWN).y,near=1.-smoothstep(40.,190.,dist);vec2 p2=P.yx*.27+.4;
#define LAY(L,sc) mix(TG(tG,P,sc,L),TG(tG,p2,sc,L),.4)
#define BL(L,sc,w,tint) if(w>.01){vec4 q=LAY(L,sc);q.rgb*=tint;float k=smoothstep(.28,.72,w+(q.a-c.a)*.38);c=mix(c,q,k);n=mix(n,TG(tGN,P,sc,L).xyz,k);}
vec4 c=LAY(0.,.23);float cz;vec3 tt=tarla(P,cz);c.rgb*=mix(vec3(1.),vec3(.62,.66,.52),lc.g);c.rgb*=mix(vec3(1.),vec3(.84,.97,.7),lc.a);c.rgb*=mix(vec3(1.),tt*1.12,lc.b);c.rgb=mix(c.rgb,dot(c.rgb,vec3(.33))*vec3(1.3,1.2,.74),(.25+.75*(1.-lc.a)*(1.-lc.g))*smoothstep(.38,.72,nA.r*.7+nB.g*.3)*.7);
c.rgb*=mix(vec3(.74,.83,.7),vec3(1.07,1.03,.95),smoothstep(.34,.66,nB.b*.55+nA.g*.45));c.rgb=mix(vec3(dot(c.rgb,vec3(.35,.5,.15))),c.rgb,.8)*vec3(.98,.97,.98);vec3 n=TG(tGN,P,.23,0.).xyz;float urb=lc.r,wd=clamp(smoothstep(.3,1.05,urb*.9+(nB.b-.5)*.9)*.85+lc.b*step(tt.y,.8)*(1.-cz)*.9+smoothstep(.6,.95,nA.b*.6+nB.r*.4)*.4+lc.g*.3,0.,1.),wr=smoothstep(.24,.4,sl+(nB.r-.5)*.12),wa=smoothstep(.7,.1,vWP.y+(nB.g-.5)*.8);
vec3 ut=mix(vec3(.86,.88,.84),vec3(.92,1.06,1.3),max(urb,.35));BL(1.,.31,wd,ut)BL(3.,.2,wa,vec3(.8,.82,.84))BL(2.,.085,wr,vec3(.95,.92,.86))
c.rgb*=(.76+.48*nA.r)*(.86+.28*nB.g);{vec2 bm=${uzakMi === 0 ? 'texture2D(tAv,(P+vec2(7168.,8896.))/2048.).rg' : 'vec2(0.,.3)'};float pv=max(bm.r,smoothstep(.7,.86,urb)*.85*(1.-lc.a))+(nB.b-.5)*.5+(nA.g-.5)*.3;pv=smoothstep(.36,.56,pv)*step(.7,vWP.y)*(1.-wr);if(pv>.01){vec3 pc=mix(textureGrad(tY,vec3(P*.19,5.),dFdx(P)*.19,dFdy(P)*.19).rgb*vec3(.8,.78,.74),textureGrad(tY,vec3(P*.36,1.),dFdx(P)*.36,dFdy(P)*.36).rgb*vec3(.86,.84,.8),smoothstep(.42,.58,bm.g));pc*=.72+.4*nB.r+.22*(nA.b-.5);c.rgb=mix(c.rgb,pc/((.76+.48*nA.r)*(.86+.28*nB.g)),pv);n=mix(n,vec3(.5,.5,1.),pv*.8);iv=pv;}}
float ikm=smoothstep(.34,.1,vWP.y+(nB.g-.5)*.16-.05*sin(uTime*.92+P.x*.047+P.y*.039))*step(-8.,vWP.y),wt=uWet*.6+smoothstep(.9,.0,vWP.y)*.3+ikm*.55;c.rgb*=1.-.42*min(wt,1.);gR=mix(mix(.95,.45,min(wt,1.)*.7),.2,ikm*.8);${uzakMi === 0 ? 'if(iv>.05){c.rgb/=1.-.3*min(wt,1.);islan(vWP,0.,0.,iv*(1.-uz),c.rgb,gR);}' : ''}diffuseColor.rgb=mix(c.rgb,cu*(1.-.3*uWet),uz);gN=vec3((n.xy*2.-1.)*(.25+.75*near)*1.15*(1.-uz),0.);}else diffuseColor.rgb=cu*(1.-.3*uWet);`}}`);
    if (uzakMi === 2) rep(sh, 'fragmentShader', 'vec3 gN;float gR;', 'vec3 gN,vWNo;float gR;');
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;'); rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', uzakMi === 2 ? 'normal=normalize((viewMatrix*vec4(vWNo,0.)).xyz);' : 'normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,-gN.y,0.)).xyz);' + (uzakMi === 0 ? NORM : '')); if (uzakMi === 0) { rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + ISIK2); rep(sh, 'fragmentShader', '#include <dithering_fragment>', '#include <dithering_fragment>\n' + ALFA); }
  }, 'izarz' + (uzakMi || 0));
}

// ================= su =================
function suMat(tN, tD, deniz) {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, tN: { value: tN }, tD: { value: tD } },
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#define SKYU\n${SKY}\n#include <fog_pars_fragment>\nuniform sampler2D tN,tD;varying vec3 vW;
void main(){vec2 p=vW.xz;float t=uTime,dist=length(cameraPosition-vW);vec2 hh=texture2D(tD,((p+vec2(7168.,8896.))/16.+.5)/vec2(897.,1113.)).rg;float dep=vW.y-${deniz ? 'hh.g' : 'hh.r'};if(dep<-.2)discard;
vec2 q=texture2D(tN,p*.021+vec2(t*.011,t*.007)).xy+texture2D(tN,p.yx*.053-vec2(t*.017,-t*.012)).xy+texture2D(tN,p*.0063+vec2(-t*.0031,t*.004)).xy*1.2-1.6;
float at=mix(1.,.3,smoothstep(60.,1200.,dist))*${deniz ? '1.' : '.5'};vec3 n=normalize(vec3(q.x*.3*at,1.,q.y*.3*at)),v=normalize(cameraPosition-vW);
float F=.02+.98*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);vec3 rc=skyBase(r);float s=max(dot(r,uSunDir),0.);rc+=uSunCol*(pow(s,900.)*16.+pow(s,120.)*.7)*step(-.05,uSunDir.y);
if(uNight>.1){vec3 md=normalize(vec3(-.45,.55,-.6));rc+=uNight*pow(max(dot(r,md),0.),260.)*vec3(.6,.7,.9);}
float dl=dot(uHor,vec3(.3,.5,.2))*1.15+dot(uSunCol,vec3(.06));vec3 body=mix(vec3(.05,.15,.14),vec3(.014,.058,.078),1.-exp(-max(dep,0.)*.4))*dl;vec3 c=mix(body,rc,clamp(F,0.,1.));
float fo=texture2D(uNoise,p*.06+t*.012).g,w=dep-.22-.2*sin(t*.8+fo*5.+p.x*.03),foam=(1.-smoothstep(0.,.5,w))*smoothstep(.36,.62,fo)*${deniz ? '.6' : '.12'}*(1.-smoothstep(300.,900.,dist));c=mix(c,vec3(.95)*dl*1.1,clamp(foam,0.,1.));
gl_FragColor=vec4(c,clamp(smoothstep(-.02,1.3,dep)*.66+.34*smoothstep(0.,.12,dep)+F*.5,0.,1.)*smoothstep(-.15,.05,dep));
#include <fog_fragment>
}` });
}

// ================= geometri biriktirici =================
class Yig {
  constructor(n = 90000) { this.n = n; this.P = new Float32Array(n * 3); this.N = new Int8Array(n * 4); this.T = new Float32Array(n * 2); this.A = new Uint8Array(n * 4); this.v = 0; this.I = new Uint32Array(n * 2); this.i = 0; }
  buyut() { const b = new Yig(this.n * 2); for (const k of ['P', 'N', 'T', 'A', 'I']) { b[k].set(this[k]); this[k] = b[k]; } this.n *= 2; }
  nok(x, y, z, nx, ny, nz, u, s, a, h, t, o) { const v = this.v++; const i = v * 3, j = v * 4, k = v * 2; this.P[i] = x; this.P[i + 1] = y; this.P[i + 2] = z; this.N[j] = nx * 127; this.N[j + 1] = ny * 127; this.N[j + 2] = nz * 127; this.T[k] = u; this.T[k + 1] = s; this.A[j] = a; this.A[j + 1] = h; this.A[j + 2] = t; this.A[j + 3] = o; return v; }
  dort(a) { const I = this.I; let i = this.i; I[i++] = a; I[i++] = a + 1; I[i++] = a + 3; I[i++] = a; I[i++] = a + 3; I[i++] = a + 2; this.i = i; }
  uc(a, b, c) { const I = this.I; I[this.i++] = a; I[this.i++] = b; I[this.i++] = c; }
  geo() { if (!this.i) return null; const g = new THREE.BufferGeometry(), n = this.v; g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(this.T.slice(0, n * 2), 2)); g.setAttribute('aP', new THREE.BufferAttribute(this.A.slice(0, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, this.i)) : this.I.slice(0, this.i), 1)); g.computeBoundingSphere(); this.v = this.i = 0; return g; }
}
// sınıf yüksekliği: üst sınıf üstte kalır, kavşakta titreme olmaz
const KGEN = c => c <= 4 ? 2.3 : c === 5 ? 1.7 : 1.2; // kaldırım genişliği
const KOT = c => c === 11 ? .034 : c === 10 ? .0 : c >= 12 ? -.04 : c === 8 ? -.03 : c === 9 ? -.022 : .026 - c * .0065;

// ================= yol kenarı otları: oyuncunun çevresinde sarmal ızgara, tek çizim =================
class Ot {
  constructor(W, scene, av) { this.W = W; this.av = av; this.Z = ozet(W); this.scene = scene; this.m = null; }
  kur(Q) {
    if (this.m) { this.scene.remove(this.m); this.m.geometry.dispose(); this.m = null; } const n = Math.round(Math.sqrt((Q.grass || 0) * .6)); if (n < 20) return; this.n = n; this.R = Q.grassR * 1.15; this.sp = 2 * this.R / n; this.cx = this.cz = 1e9;
    if (!this.mat) { const c = canvas(256, 128, (g, w, h) => { const r = rng(21); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = 14 + r() * (w - 28), b = 34 + r() * (h - 42), e = r.r(-22, 22), t = r(); g.strokeStyle = `rgb(${84 + t * 62 | 0},${96 + t * 56 | 0},${46 + t * 34 | 0})`; g.lineWidth = r.r(1.6, 3.6); g.beginPath(); g.moveTo(x, h + 2); g.quadraticCurveTo(x + e * .2, h - b * .6, x + e, h - b); g.stroke(); } }), t = tex(c, { clamp: 1 });
      this.uR = { value: this.R }; this.mat = std({ map: t, alphaTest: .38, side: THREE.DoubleSide, roughness: 1 }, sh => { sh.uniforms.uR = this.uR; rep(sh, 'vertexShader', '#include <common>', '#include <common>\nattribute vec4 aI;uniform float uR,uTime;uniform vec3 uCar;uniform sampler2D uNoise;varying vec3 vC;'); rep(sh, 'vertexShader', '#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
        rep(sh, 'vertexShader', '#include <begin_vertex>', `float a=fract(aI.x*7.13+aI.z*3.71)*6.283,sc=aI.w*(1.-smoothstep(uR*.72,uR*.98,distance(aI.xz,cameraPosition.xz)));sc*=smoothstep(.7,1.7,distance(aI.xz,uCar.xz)+step(3.,abs(aI.y-uCar.y))*9.);vec3 transformed=vec3(position.x*cos(a)-position.z*sin(a),position.y,position.x*sin(a)+position.z*cos(a))*vec3(aI.w,sc,aI.w);
float wn=sin(uTime*1.9+aI.x*.35+aI.z*.27)+.5*sin(uTime*4.3+aI.x*1.3);transformed.xz+=vec2(.055,.035)*wn*position.y*position.y*4.*sc;transformed+=aI.xyz;vec4 nA=textureLod(uNoise,aI.xz*.0047,0.),nB=textureLod(uNoise,aI.xz*.029,0.);vC=(.8+.44*nA.r)*mix(vec3(.72,.86,.66),vec3(1.02,.98,.78),smoothstep(.34,.66,nB.b*.55+nA.g*.45))*(.7+.36*position.y/.42);vC=mix(vec3(dot(vC,vec3(.33))),vC,.8);`);
        rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vC;'); rep(sh, 'fragmentShader', '#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vC;'); rep(sh, 'fragmentShader', '#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, 'izot'); }
    this.uR.value = this.R; const P = [], T = [], I = []; for (let k = 0; k < 2; k++) { const a = k * 1.57, x = Math.cos(a) * .42, z = Math.sin(a) * .42, v = P.length / 3; P.push(-x, 0, -z, x, 0, z, x, .42, z, -x, .42, -z); T.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.K = new Int32Array(n * n * 2).fill(1e9); this.bek = 1; g.setAttribute('aI', this.a); g.instanceCount = n * n; const m = this.m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m);
  }
  koy(X, Z, o) { // tek öbek: yol, bina bölgesi, yük sahası ve su dışında
    const W = this.W, A = this.a.array, q = (Math.imul(X, 73856093) ^ Math.imul(Z, 19349663)) >>> 0, r1 = q % 1009 / 1009, r2 = (q >>> 9) % 997 / 997, r3 = (q >>> 17) % 499 / 499, x = (X + r1) * this.sp, z = (Z + r2) * this.sp; A[o] = x; A[o + 1] = -500; A[o + 2] = z; A[o + 3] = 0; if (W.pazarda?.(x, z) || x < W.x0 + 4 || z < W.z0 + 4 || x > W.x1 - 4 || z > W.z1 - 4) return;
    const l = W.lc(x, z), se = this.Z.sehir(x, z); if (l === 1 || l === 8 || l === 4 && r3 < .8 || l === 3 && r3 < .35 || l === 5 && r3 < .5 || this.av[((Math.floor((z - W.z0) / 2) & 1023) * 1024 + (Math.floor((x - W.x0) / 2) & 1023)) * 2] > 70 || W.isAlani?.(x, z) || W.carsi?.ic?.(x, z)) return; const T = W.at(x, z), i = Math.round((x - W.x0 - T.tx * KARO) / 4), j = Math.round((z - W.z0 - T.tz * KARO) / 4), ra = T.ra[j * V + i]; if (ra < 3.1) return; const y = W.th(T, x, z); if (y < .7) return; A[o + 1] = y - .03; A[o + 3] = (.42 + .6 * r3) * (l === 7 || se ? .72 : ra < 6 ? 1.1 : 1);
  }
  update(p) { if (!this.m) return; const n = this.n, h = n >> 1, cx = Math.floor(p.x / this.sp) - h, cz = Math.floor(p.z / this.sp) - h, ox = this.cx, oz = this.cz; if (cx !== ox || cz !== oz) { this.cx = cx; this.cz = cz; this.bek = 1; } if (!this.bek) return; const K = this.K, t0 = performance.now(), M = v => ((v % n) + n) % n; let y = 0; for (let Z = cz; Z < cz + n; Z++) { const b = M(Z) * n; for (let X = cx; X < cx + n; X++) { const k = b + M(X); if (K[k * 2] === X && K[k * 2 + 1] === Z) continue; K[k * 2] = X; K[k * 2 + 1] = Z; this.koy(X, Z, k * 4); if (++y % 16 === 0 && performance.now() - t0 > 2) { this.a.needsUpdate = true; return; } } } this.bek = 0; if (y) this.a.needsUpdate = true; }
}

export class IzmitView {
  constructor(W, scene, Q) {
    this.W = W; this.scene = scene; this.Z = ozet(W); this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; scene.add(this.g); this.yer = new Map(); this.orta = new Map(); this.is = []; this.job = null; this.Yg = new Yig(); this.Yo = new Yig(40000); this.sure = 0; this.maxIs = 0;
  }
  async kurul(Q, ara = async () => { }) { // ağır hazırlık parça parça: ara(0..1) yükleme çubuğunu ilerletir ve sayfaya nefes aldırır
    const W = this.W, scene = this.scene; await ara(.12); const d = W.d, M = d.META, { nx, nz: nZ } = M; this.mob = !!Q.mobile;
    const G = groundTextures(Q.gtex || 512); await ara(.24); const D = dokuDizi(this.mob ? 256 : 512); await ara(.32); const hr = haritaResmi(W, this.mob ? 1024 : 2048, 1); await ara(.4);
    this.tMap = tex(hr.c, { clamp: 1, an: 4 }); this.tMap.flipY = false; const dt = (a, w, h, f, ty, lin) => { const t = new THREE.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t; };
    this.mk = new Uint8Array(NTX * NTZ); this.tM = dt(this.mk, NTX, NTZ, THREE.RedFormat, THREE.UnsignedByteType); this.tM.unpackAlignment = 1; const tO = dt(this.Z.O, nx, nZ, THREE.RGBAFormat, THREE.UnsignedByteType, 1);
    const H = d.H, gr = new Uint8Array(nx * nZ * 2), hf = new Uint16Array(nx * nZ * 2), hF0 = THREE.DataUtils.toHalfFloat, hT = new Uint16Array(32768), hV = new Float32Array(32768), hF = v => { const i = Math.round(v * 10) & 32767; if (hV[i] !== v || !hT[i]) { hV[i] = v; hT[i] = hF0(v); } return hT[i]; }; for (let j = 0, k = 0; j < nZ; j++) for (let i = 0; i < nx; i++, k++) { const a = i ? 1 : 0, b = i < nx - 1 ? 1 : 0, c = j ? nx : 0, e = j < nZ - 1 ? nx : 0; gr[k * 2] = clamp(((H[k + b] - H[k - a]) / 32 / 1.5 * .5 + .5) * 255, 0, 255); gr[k * 2 + 1] = clamp(((H[k + e] - H[k - c]) / 32 / 1.5 * .5 + .5) * 255, 0, 255); let s = 0; if (H[k] < 4) for (let v = -2; v <= 2 && !s; v++) for (let u = -2; u <= 2; u++) { const x = clamp(i + u, 0, nx - 1), z = clamp(j + v, 0, nZ - 1); if (d.LC[z * nx + x] === 1) { s = 1; break; } } hf[k * 2] = hF(clamp(H[k], -500, 2000)); hf[k * 2 + 1] = hF(s ? H[k] : 6); }
    await ara(.44); const tGr = dt(gr, nx, nZ, THREE.RGFormat, THREE.UnsignedByteType, 1); tGr.unpackAlignment = 1; const tD = dt(hf, nx, nZ, THREE.RGFormat, THREE.HalfFloatType, 1);
    this.avD = new Uint8Array(1024 * 1024 * 2); this.tAv = new THREE.DataTexture(this.avD, 1024, 1024, THREE.RGFormat, THREE.UnsignedByteType); this.tAv.wrapS = this.tAv.wrapT = THREE.RepeatWrapping; this.tAv.minFilter = this.tAv.magFilter = THREE.LinearFilter; this.tAv.needsUpdate = true; const av = { t: this.tAv, y: D.map };
    this.mA = araziMat(G, this.tMap, tO, this.tM, tGr, 0, av); this.mO = araziMat(G, this.tMap, tO, this.tM, tGr, 1, av); this.mU = araziMat(G, this.tMap, tO, this.tM, tGr, 2, av); this.mY = yolMat(D, this.tM, { value: .0007 });
    // ızgara indeksleri (4 ayrıntı düzeyi + etek)
    this.idx = [0, 1, 2, 3].map(l => { const s = 1 << l, a = []; for (let j = 0; j < SEG; j += s) for (let i = 0; i < SEG; i += s) { const p = j * V + i, q = p + s, r = p + s * V, t = r + s; a.push(p, r, q, q, r, t); } const base = V * V; for (let e = 0; e < 4; e++) for (let i = 0; i < SEG; i += s) { const f = k => e === 0 ? k : e === 1 ? SEG * V + k : e === 2 ? k * V : k * V + SEG, A = f(i), B = f(i + s), c = base + e * V + i, d2 = c + s; if (e === 0 || e === 3) a.push(A, B, c, B, d2, c); else a.push(A, c, B, B, c, d2); } return new THREE.BufferAttribute(new Uint16Array(a), 1); });
    await ara(.46); this.uzakKur(); this.suKur(tD); await ara(.5); this.bina = kurBina ? await kurBina(W, scene, Q, f => ara(.5 + f * .47)) : null; await ara(.97); this.ot = W.at && W.th && W.lc ? new Cim(W, scene, this.avD, this.Z) : null; W.kal = this.Z.kal; W.kol = this.Z.kol; W.coz = n => this.coz(n); this.levha = yonLevha(W, scene, { THREE, canvas, tex }); this.hiz = 2; this.setQ(Q); import('./doga-canli.js').then(m => { W.martiVar = 1; this.doga = m.kur(W, scene, this.mob); }).catch(e => console.warn('doga-canli.js: ' + e.message)); // kuş, gemi, kedi, köpek, yaprak
  }
  setQ(Q) { this.Q = Q; const m = Q.mobile || Q.lod < .7; this.Ry = Q.mobile ? 200 : Q.lod < .7 ? 260 : Q.lod < .9 ? 340 : 430; this.Ro = Q.mobile ? 780 : m ? 1000 : 1280; this.butce = Q.mobile ? 3 : 3.6; this.key = null; this.ot?.kur(Q); this.bina?.setQ?.(Q); }

  // ---------- uzak arazi: tek kaba ızgara, dünyanın dışına doğru uzatılmış ----------
  uzakKur() {
    const { d, M } = this.Z, H = d.H, { nx, nz: nZ, x0, z0 } = M, st = this.mob ? 8 : 4, ek = [700, 1500, 2600, 4200, 6500], hat = (n, o) => { const a = []; for (const e of [...ek].reverse()) a.push([o - e, 0]); for (let i = 0; i < n - 1; i += st) a.push([o + i * 16, i]); a.push([o + (n - 1) * 16, n - 1]); for (const e of ek) a.push([o + (n - 1) * 16 + e, n - 1]); return a; }, A = hat(nx, x0), B = hat(nZ, z0), na = A.length, nb = B.length, P = new Float32Array(na * nb * 3);
    for (let j = 0, v = 0; j < nb; j++) for (let i = 0; i < na; i++, v += 3) { const x = A[i][0], z = B[j][0], a = A[i][1], b = B[j][1]; let h = H[b * nx + a]; const o = Math.max(Math.abs(x) - 7168, Math.abs(z) - 8896, 0); if (o > 0 && h > 0) h = Math.max(1, h * (1 + nz.fbm(x * .0004, z * .0004, 4) * smooth(0, 3000, o)) + nz.fbm(x * .0011 + 7, z * .0011, 3) * smooth(0, 2500, o) * 90); if (h < .3) h = Math.min(h, -1) * 3 - 5; else if (st > 0 && !o) { h -= 1.2; } P[v] = x; P[v + 1] = h; P[v + 2] = z; }
    const pa = new THREE.BufferAttribute(P, 3), na2 = new Int8Array(na * nb * 4); for (let i = 0; i < na * nb; i++) na2[i * 4 + 1] = 127; const nA = new THREE.BufferAttribute(na2, 4, true), pc = 4, pr = 5; this.uz = new THREE.Group();
    for (let q = 0; q < pr; q++) for (let p = 0; p < pc; p++) { const I = [], i0 = Math.floor((na - 1) * p / pc), i1 = Math.floor((na - 1) * (p + 1) / pc), j0 = Math.floor((nb - 1) * q / pr), j1 = Math.floor((nb - 1) * (q + 1) / pr); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * na + i, b = a + 1, c = a + na, e = c + 1; if (P[a * 3 + 1] < -20 && P[b * 3 + 1] < -20 && P[c * 3 + 1] < -20 && P[e * 3 + 1] < -20) continue; if ((i + j) & 1) I.push(a, c, b, b, c, e); else I.push(a, c, e, a, e, b); } if (!I.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', nA); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); const bx = new THREE.Box3(), v = new THREE.Vector3(); for (const i of I) bx.expandByPoint(v.fromArray(P, i * 3)); g.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, this.mU); m.matrixAutoUpdate = false; m.renderOrder = 1; this.uz.add(m); }
    this.scene.add(this.uz);
  }
  suKur(tD) {
    const tN = dalgaDoku(this.mob ? 128 : 256, !this.mob); ufuk(this.scene); this.ui = uzakIsik(this.W, this.scene, this.mob);
    const s = this.sea = new THREE.Mesh(denizGeo(this.mob), denizMat(tN, tD, 1, this.mob)); s.renderOrder = 3; s.frustumCulled = false; this.scene.add(s);
    const P = [], I = []; for (const w of this.Z.M.water) { const c = w.p.map(p => new THREE.Vector2(p[0], p[1])); if (c.length > 2 && c[0].distanceTo(c[c.length - 1]) < .01) c.pop(); const o = P.length / 3; for (const p of c) P.push(p.x, w.y, p.y); for (const [a, b, e] of THREE.ShapeUtils.triangulateShape(c, [])) { const A = c[a], B = c[b], C = c[e]; (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0 ? I.push(o + a, o + e, o + b) : I.push(o + a, o + b, o + e); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = this.gol = new THREE.Mesh(g, denizMat(tN, tD, 0, this.mob)); m.renderOrder = 3; m.frustumCulled = false; this.scene.add(m); denizBagla(s, m, this.mob); SU.kur(this.W, this.scene, this.mob);
  }

  // ---------- arazi karosu: ad=4 m yakın (256 m), ad=8 m orta (512 m) ----------
  *arazi(ox, oz, ad, al, mat, ho) {
    const nv = V * V + 4 * V, P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), H = new Float32Array((V + 2) * (V + 2)); let mn = 1e9, mx = -1e9;
    for (let j = -1; j <= V; j++) for (let i = -1; i <= V; i++) H[(j + 1) * (V + 2) + i + 1] = al(i, j, 0); yield;
    for (let j = 0; j < V; j++) { if (j % 24 === 23) yield; for (let i = 0; i < V; i++) { const o = j * V + i, k = (j + 1) * (V + 2) + i + 1, y = H[k] - al(i, j, 1), gx = (H[k - 1] - H[k + 1]) / (2 * ad), gz = (H[k - V - 2] - H[k + V + 2]) / (2 * ad), l = 127 / Math.hypot(gx, 1, gz); P[o * 3] = i * ad; P[o * 3 + 1] = y; P[o * 3 + 2] = j * ad; N[o * 4] = gx * l; N[o * 4 + 1] = l; N[o * 4 + 2] = gz * l; if (y < mn) mn = y; if (y > mx) mx = y; } }
    if (mx < -5) return null; yield; const et = ad * 1.6;
    for (let e = 0; e < 4; e++) for (let k = 0; k < V; k++) { const s = e === 0 ? k : e === 1 ? SEG * V + k : e === 2 ? k * V : k * V + SEG, o = V * V + e * V + k; P[o * 3] = P[s * 3]; P[o * 3 + 1] = P[s * 3 + 1] - et; P[o * 3 + 2] = P[s * 3 + 2]; for (let q = 0; q < 3; q++) N[o * 4 + q] = N[s * 4 + q]; }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(N, 4, true), h = SEG * ad / 2, bs = new THREE.Sphere(new THREE.Vector3(h, (mn + mx) / 2, h), Math.hypot(h * 1.415, (mx - mn) / 2 + et)), geo = (ho ? this.delik(ho) : this.idx).map(ix => { const q = new THREE.BufferGeometry(); q.setAttribute('position', pa); q.setAttribute('normal', na); q.setIndex(ix); q.boundingSphere = bs; return q; });
    const m = new THREE.Mesh(geo[1], mat); m.receiveShadow = true; m.position.set(ox, 0, oz); m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.geo = geo; m.userData.l = 1; return m;
  }

  delik(ho) { // tünel ağzı: işaretli hücreler çizilmez
    const kes = l => { const s = 1 << l, a = [], I = this.idx[l].array; for (let i = 0; i < I.length; i += 3) { const m = Math.min(I[i], I[i + 1], I[i + 2]); if (I[i] < V * V && I[i + 1] < V * V && I[i + 2] < V * V) { const x = Math.min(I[i] % V, I[i + 1] % V, I[i + 2] % V), z = m / V | 0; let d = 0; for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) if (ho[(z + v) * 64 + x + u] === 1) d = 1; if (d) continue; } else { let d = 0; for (let q = 0; q < 3; q++) { const w = I[i + q]; if (w >= V * V) continue; const x = w % V, z = w / V | 0; for (let v = -s; v <= s; v++) for (let u = -s; u <= s; u++) if (ho[clamp(z + v, 0, 63) * 64 + clamp(x + u, 0, 63)]) d = 1; } if (d) continue; } a.push(I[i], I[i + 1], I[i + 2]); } return new THREE.BufferAttribute(new Uint16Array(a), 1); }; const a = kes(0), b = kes(1); return [a, b, b, b];
  }

  // ---------- yol kesiti: gönye (mitre) vektörü ----------
  komsu(q, w, yon) { // q noktasının yol boyunca önceki/sonraki düğümü; uçta tek devam yolu varsa ona bakar
    const Z = this.Z, k = q - w.a + yon; if (k >= 0 && k < w.n) return Z.ref[q + yon]; const n = Z.ref[q]; if (Z.ref[w.a] === Z.ref[w.a + w.n - 1] && w.n > 2) return Z.ref[yon > 0 ? w.a + 1 : w.a + w.n - 2];
    let r = -1, c = 0; for (let i = Z.nS[n]; i < Z.nS[n + 1]; i++) { const p = Z.nQ[i]; if (p === q) continue; const v = Z.d.ways[Z.way[p]], j = p - v.a; if ((w.c <= 7) !== (v.c <= 7) || (w.c > 7 && v.c !== w.c)) continue; if (j > 0) { r = Z.ref[p - 1]; c++; } if (j < v.n - 1) { r = Z.ref[p + 1]; c++; } } return c === 1 ? r : -1;
  }
  gonye(q, w, o, yuv) { // o: {x,y,z, mx,mz (sağa birim ofset vektörü), t (s kayması)}
    const { X, Y, Z, ref } = this.Z, n = ref[q], a = this.komsu(q, w, -1), b = this.komsu(q, w, 1), x = X[n], z = Z[n]; let ax = 0, az = 0, bx = 0, bz = 0, la = 0, lb = 0; o.e = 0; if (a >= 0) { ax = x - X[a]; az = z - Z[a]; const l = la = Math.hypot(ax, az) || 1; ax /= l; az /= l; } if (b >= 0) { bx = X[b] - x; bz = Z[b] - z; const l = lb = Math.hypot(bx, bz) || 1; bx /= l; bz /= l; } if (a < 0) { ax = bx; az = bz; } if (b < 0) { bx = ax; bz = az; }
    let tx = ax + bx, tz = az + bz, l = Math.hypot(tx, tz); if (l < .35) { tx = bx; tz = bz; l = 1; } tx /= l; tz /= l; const cs = Math.max(.55, tx * bx + tz * bz); o.x = x; o.y = Y[n]; o.z = z; o.mx = -tz / cs; o.mz = tx / cs; o.ax = ax; o.az = az; o.bx = bx; o.bz = bz;
    if (yuv && a >= 0 && b >= 0 && this.Z.kol[n] < 3) { const c = ax * bx + az * bz; if (c < .9992 && c > -.35) { const k = this.Z.kol, e = Math.min(9, la * (k[a] >= 3 ? .3 : .46), lb * (k[b] >= 3 ? .3 : .46)), c2 = (1 + c) / 2, R = e * c2 / Math.sqrt((1 - c) / 2); if (R > w.hw * 1.05 + .3) { o.e = e; o.fi = Math.acos(c); } } } return o;
  }
  // yerel yol ızgarası: bir nokta başka bir yolun üstünde mi
  yerel(tx, tz) {
    const Z = this.Z, { X, ref, seg } = Z, zz = Z.Z, L = this._L || (this._L = Array.from({ length: 400 }, () => [])); for (const l of L) l.length = 0; const ox = Z.M.x0 + tx * KARO - 32, oz = Z.M.z0 + tz * KARO - 32; this._Lo = [ox, oz];
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = tx + u, b = tz + v; if (a < 0 || b < 0 || a >= NTX || b >= NTZ) continue; const T = b * NTX + a; for (let i = seg.s[T]; i < seg.s[T + 1]; i++) { const q = seg.o[i], w = Z.d.ways[Z.way[q]]; if (w.c > 7) continue; const n = ref[q], m = ref[q + 1], r = w.hw + .4, i0 = Math.max(0, Math.floor((Math.min(X[n], X[m]) - r - ox) / 16)), i1 = Math.min(19, Math.floor((Math.max(X[n], X[m]) + r - ox) / 16)), j0 = Math.max(0, Math.floor((Math.min(zz[n], zz[m]) - r - oz) / 16)), j1 = Math.min(19, Math.floor((Math.max(zz[n], zz[m]) + r - oz) / 16)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) L[j * 20 + k].push(q); } }
  }
  ustunde(x, z, y, w, pay) { const o = this._Lo, i = Math.floor((x - o[0]) / 16), j = Math.floor((z - o[1]) / 16); if (i < 0 || j < 0 || i > 19 || j > 19) return false; const { X, Y, ref, way, d } = this.Z, zz = this.Z.Z; for (const q of this._L[j * 20 + i]) { if (way[q] === w.i) continue; const a = ref[q], b = ref[q + 1], dx = X[b] - X[a], dz = zz[b] - zz[a], t = clamp(((x - X[a]) * dx + (z - zz[a]) * dz) / (dx * dx + dz * dz + 1e-6), 0, 1), h = d.ways[way[q]].hw + pay, u = x - X[a] - dx * t, v = z - zz[a] - dz * t; if (u * u + v * v < h * h && Math.abs(Y[a] + (Y[b] - Y[a]) * t - y) < 2) return true; } return false; }

  // t∈[0,1] için yol çerçevesi: uçlarda dirsek yayı, ortada düz; F: {t,x,y,z,mx,mz (sağ ofset), rx,rz (birim sağ), k (s kayması/ofset)}
  cerceve(A, B, L, t, F) {
    const dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, ta = A.e / L, tb = B.e / L; F.t = t; F.y = A.y + (B.y - A.y) * t; F.k = 0;
    if (ta && t < ta || tb && t > 1 - tb) { const N = t < ta ? A : B, v = t < ta ? .5 + .5 * t / ta : .5 * (t - 1 + tb) / tb, u = 1 - v, e = N.e; F.x = N.x - u * u * e * N.ax + v * v * e * N.bx; F.z = N.z - u * u * e * N.az + v * v * e * N.bz; const tx = u * N.ax + v * N.bx, tz = u * N.az + v * N.bz, l = Math.hypot(tx, tz); F.rx = F.mx = -tz / l; F.rz = F.mz = tx / l; return F; }
    F.x = A.x + (B.x - A.x) * t; F.z = A.z + (B.z - A.z) * t; F.rx = -dz; F.rz = dx; const q = (t - ta) / Math.max(1e-6, 1 - ta - tb), a0 = ta ? -dz : A.mx, a1 = ta ? dx : A.mz, b0 = tb ? -dz : B.mx, b1 = tb ? dx : B.mz; F.mx = a0 + (b0 - a0) * q; F.mz = a1 + (b1 - a1) * q; F.k = F.mx * dx + F.mz * dz; return F;
  }
  parca(A, B, L) { // parçanın kırılma çerçeveleri
    const C = this._C || (this._C = Array.from({ length: 12 }, () => ({}))); let n = 0; const ek = t => this.cerceve(A, B, L, t, C[n++]), ta = A.e / L, tb = B.e / L; ek(0); if (ta) { const m = A.fi > .8 ? 3 : A.fi > .28 ? 2 : 1; for (let i = 1; i <= m; i++) ek(ta * i / m - (i === m ? 0 : 0)); } if (tb) { const m = B.fi > .8 ? 3 : B.fi > .28 ? 2 : 1; for (let i = 0; i < m; i++) { const t = 1 - tb + tb * i / m; if (t > C[n - 1].t + 1e-4) ek(t); } } ek(1); this._Cn = n;
  }
  // bir şerit parçası: enine soldan sağa (o1,y1)→(o2,y2), boyuna t0→t1
  par(E, A, B, L, s0, t0, t1, o1, y1, u1, o2, y2, u2, tip, hw, ton, sah, d1 = 0, d2 = 0) {
    if (E.v + 40 > E.n) E.buyut(); const C = this._C, n = this._Cn, dO = o2 - o1, dY = y2 - y1, g = (B.y - A.y) / L; let ny = dO, nl = -dY, na = -g * dO; const l = Math.hypot(ny, nl, na) || 1; ny /= l; nl /= l; na /= l;
    const sat = F => { const k = (F.t - t0) / (t1 - t0), s = s0 + L * F.t, nx = F.rx * nl + F.rz * na, nz2 = F.rz * nl - F.rx * na, v = E.v; E.nok(F.x + F.mx * o1 - this.ox, F.y + y1 + d1 * k, F.z + F.mz * o1 - this.oz, nx, ny, nz2, u1, s + o1 * F.k, tip, hw, ton, sah); E.nok(F.x + F.mx * o2 - this.ox, F.y + y2 + d2 * k, F.z + F.mz * o2 - this.oz, nx, ny, nz2, u2, s + o2 * F.k, tip, hw, ton, sah); return v; };
    let p = -1; if (t0 === 0 && t1 === 1) { for (let i = 0; i < n; i++) { const v = sat(C[i]); if (p >= 0) E.dort(p); p = v; } return; }
    const T = this._T || (this._T = {}); p = sat(this.cerceve(A, B, L, t0, T)); for (let i = 0; i < n; i++) if (C[i].t > t0 + 1e-3 && C[i].t < t1 - 1e-3) { const v = sat(C[i]); E.dort(p); p = v; } sat(this.cerceve(A, B, L, t1, T)); E.dort(p);
  }
  *yollar(E, tx, tz, orta, sah) {
    this._coz = new Map();     const Zz = this.Z, { d, seg, S, ref, tip, ton, kol } = Zz, T = tz * NTX + tx, A = {}, B = {}, W = this.W; let nv = 0; if (!orta) { this.yerel(tx, tz); yield; }
    for (let i = seg.s[T]; i < seg.s[T + 1]; i++) {
      if (++nv % (orta ? 160 : 60) === 0) { yield; if (!orta && this._Lk !== T) { this.yerel(tx, tz); } } this._Lk = T;
      const q = seg.o[i], w = d.ways[Zz.way[q]], c = w.c, kd = c === 12 ? 0 : W.K ? W.K[w.s0 + q - w.a] : w.br; if (orta && kd === 2) continue; if (orta && (c === 8 || c === 9 || (this.mob && c === 7)) || c === 9 && !kd && W.carsi?.ser?.(w.s0 + q - w.a)) continue; this.gonye(q, w, A, !orta); this.gonye(q + 1, w, B, !orta); const L = Math.hypot(B.x - A.x, B.z - A.z); if (L < .05) continue; this.parca(A, B, L);
      const hw = w.hw, h10 = Math.min(255, Math.round(hw * 10)), ty = tip[w.i], tn = ton[w.i], a = ty + (kd === 2 && ty < 6 ? 23 : 0) + 32 * Math.min(7, w.lanes), s0 = S[q], k0 = orta ? .3 : KOT(c), P = (t0, t1, o1, y1, u1, o2, y2, u2, tp, e1, e2) => this.par(E, A, B, L, s0, t0, t1, o1, y1, u1, o2, y2, u2, tp, h10, tn, sah, e1, e2);
      if (c === 10) { const r = 2.3; if (orta) P(0, 1, -r, k0, -r, r, k0, r, 9); else { P(0, 1, -1.55, .12, -1.55, 1.55, .12, 1.55, 9); if (!kd) { P(0, 1, -2.6, -.4, 2.6, -1.55, .12, 1.55, 9); P(0, 1, 1.55, .12, 1.55, 2.6, -.4, 2.6, 9); } else { P(0, 1, -hw - .9, .1, 0, -1.55, .12, .9, 15); P(0, 1, 1.55, .12, 0, hw + .9, .1, .9, 15); } for (const e of [-.7175, .7175]) { P(0, 1, e - .036, .12, 0, e - .036, .28, .1, 14); P(0, 1, e - .036, .28, 0, e + .036, .28, .1, 14); P(0, 1, e + .036, .28, 0, e + .036, .12, .1, 14); } } }
      else if (c === 12) { if (W.waterY((A.x + B.x) / 2, (A.z + B.z) / 2) > -50) continue; const y = orta ? k0 - .3 : -.42; P(0, 1, -hw, y, -hw, hw, y, hw, a); }
      else if (!orta && kd !== 2 && ty >= 1 && ty <= 3) { // başka yolla iç içe geçen yerde kenar çizgisi kesilir (tip 20-22)
        const n = L > 5 ? Math.min(8, Math.ceil(L / 4)) : 1, ort = i => { const F = this.cerceve(A, B, L, i / n, this._F || (this._F = {})); for (const y of [-1, 1]) if (this.ustunde(F.x + F.mx * hw * y, F.z + F.mz * hw * y, F.y, w, -.3)) return 1; return 0; }; let t0 = 0, p = ort(0), son = -1; for (let i = 1; i <= n; i++) { const c2 = ort(i), g = p || c2 ? 1 : 0; if (son >= 0 && g !== son) { P(t0, (i - 1) / n, -hw, k0, -hw, hw, k0, hw, son ? a + 19 : a); t0 = (i - 1) / n; } son = g; p = c2; } P(t0, 1, -hw, k0, -hw, hw, k0, hw, son ? a + 19 : a); }
      else if (c === 9 && !orta && !kd && this.yaya(E, A, B, L, w, s0, k0, a, h10, tn, sah)) continue;
      else P(0, 1, -hw, k0, -hw, hw, k0, hw, a);
      if (!orta && !kd && W.kas && W.kas[w.s0 + q - w.a] >= 0) kasisCiz(P, W.kas[w.s0 + q - w.a], L, hw, k0);
      if (kd === 1) { this.kopru(E, w, q, A, B, L, P, orta, c === 10 ? hw + .9 : hw); continue; }
      if (kd === 2) { this.tunel(E, w, q, A, B, L, P, orta, hw); continue; }
      if (orta || c >= 10) continue;
      if (c === 8 || c === 9) { if (c === 9) { P(0, 1, -hw - .3, -.3, 1, -hw, k0, .1, 12); P(0, 1, hw, k0, .1, hw + .3, -.3, 1, 12); } continue; }
      this._iq = q; if (c < 5 && !Zz.kal[w.i]) kamaCiz(W, w.s0 + q - w.a, hw, k0, P); this.istinat(A, B, L, P, w, Zz.kal[w.i] ? KGEN(c) + .12 : c <= 1 ? 1.5 : c <= 4 ? 1.1 : .7, Zz.kal[w.i] ? .38 : .32);
      if (!Zz.kal[w.i]) { const g = c <= 1 ? 1.5 : c <= 4 ? 1.1 : .7; const n = L > 9 ? Math.min(7, Math.ceil(L / 4.5)) : 2; // başka yolun üstüne taşan banket parçaları çizilmez
        for (const yn of [-1, 1]) { let bas = -1; const kp = Array.from({ length: n + 1 }, (_, i) => { const F = this.cerceve(A, B, L, i / n, this._F || (this._F = {})), o = yn * (hw + g * .45); return this.ustunde(F.x + F.mx * o, F.z + F.mz * o, F.y, w, g * .4); }); for (let i = 0; i <= n; i++) { const ac = i < n && !kp[i] && !kp[i + 1] && !(yn < 0 && this.refS(w, q, (i + .5) / n)); if (ac && bas < 0) bas = i; if (!ac && bas >= 0) { const t0 = bas / n, t1 = i / n; yn < 0 ? P(t0, t1, -hw - g, -.34, 1, -hw + .02, k0 - .004, 0, 12) : P(t0, t1, hw - .02, k0 - .004, 0, hw + g, -.34, 1, 12); bas = -1; } } } continue; }
      // kaldırım: kavşak ve kesişmelerde asfalt altına iner
      const g = KGEN(c), ky = .1, uA = kol[ref[q]] >= 3, uB = kol[ref[q + 1]] >= 3, ka = uA && this.coz(ref[q])?.K.find(k => k.q === q && k.yon > 0), kb = uB && this.coz(ref[q + 1])?.K.find(k => k.q === q + 1 && k.yon < 0);
      for (const yn of [-1, 1]) { const b0 = ka ? (yn > 0 ? ka.sag : ka.sol) / L : 0, b1 = 1 - (kb ? (yn > 0 ? kb.sol : kb.sag) / L : 0); if (b1 - b0 < .02) continue; const ts = [b0], LL = (b1 - b0) * L, rb = this.W.rfm ? this.W.rfm[w.s0 + q - w.a] : 0, bn = uA || uB || rb && rb < 65535 || this.keser(A, B, L, b0, b1, yn * (hw + g * .5), w) ? Math.min(9, Math.ceil(LL / 2.6)) : LL > 14 ? 2 : 1; for (let k = 1; k <= bn; k++) ts.push(b0 + (b1 - b0) * k / bn); let p = -1; for (let k = 0; k < ts.length; k++) { const t = ts[k], y = A.y + (B.y - A.y) * t, o1 = yn * (hw + .12), o2 = yn * (hw + g), F = this.cerceve(A, B, L, t, this._F || (this._F = {})), i1 = this.ustunde(F.x + F.mx * o1, F.z + F.mz * o1, y, w, .25), i2 = this.ustunde(F.x + F.mx * o2, F.z + F.mz * o2, y, w, .1), r = i1 && i2 ? 2 : i1 || i2 ? 1 : 0;
          if (p >= 0 && !(p === 2 && r === 2) && !(yn < 0 && rb && this.refS(w, q, (t + ts[k - 1]) / 2))) { const h0 = p ? k0 - .02 : ky, h1 = r ? k0 - .02 : ky, D = h1 - h0, t0 = ts[k - 1]; if (yn > 0) { P(t0, t, hw, k0 - .03, .02, hw, h0, 0, 8, 0, D); P(t0, t, hw, h0, 0, hw + g, h0, g, 8, D, D); P(t0, t, hw + g, h0, .5, hw + g + .12, -.4, .9, 8, D, 0); } else { P(t0, t, -hw, h0, 0, -hw, k0 - .03, .02, 8, D, 0); P(t0, t, -hw - g, h0, g, -hw, h0, 0, 8, D, D); P(t0, t, -hw - g - .12, -.4, .9, -hw - g, h0, .5, 8, 0, D); } } p = r; } }
    }
    if (orta) return; const kv = Zz.kav; for (let i = kv.s[T]; i < kv.s[T + 1]; i++) { if (i % 30 === 0) yield; this.kavsak(E, kv.o[i], sah); }
    for (const P of W.portals || []) if (Math.floor((P.x - W.x0) / KARO) === tx && Math.floor((P.z - W.z0) / KARO) === tz) this.agiz(E, P);
  }
  keser(A, B, L, b0, b1, o, w) { const n = Math.min(8, Math.ceil((b1 - b0) * L / 3)); for (let k = 1; k < n; k++) { const t = b0 + (b1 - b0) * k / n, F = this.cerceve(A, B, L, t, this._F || (this._F = {})); if (this.ustunde(F.x + F.mx * o, F.z + F.mz * o, F.y, w, .3)) return true; } return false; } // kaldırım ortada başka yolu kesiyor mu
  refS(w, q, t) { const m = this.W.rfm; return m ? m[w.s0 + q - w.a] >> Math.min(15, t * 16 | 0) & 1 : 0; } // sol kenarda orta refüj var mı
  // Yanındaki yol daha alçaksa arazi kenarda çöker: banket/kaldırım altını araziye inen beton istinat duvarı kapatır
  istinat(A, B, L, P, w, g, u) {
    const W = this.W, n = L > 5 ? Math.min(12, Math.ceil(L / 4)) : 1, hw = w.hw, D = this._iD || (this._iD = new Float32Array(13)); for (const yn of [-1, 1]) {
      let m = 0; for (let i = 0; i <= n; i++) { const F = this.cerceve(A, B, L, i / n, this._F || (this._F = {})), o = yn * (hw + g), x = F.x + F.mx * o, z = F.z + F.mz * o, h = F.y - u - W.h(x, z); D[i] = h > .06 && h < 9 && !(yn < 0 && this.refS(w, this._iq, i / n)) && !this.ustunde(x, z, F.y, w, .1) ? h + .25 : 0; if (D[i]) m++; } if (!m) continue;
      // 40 cm'den alçak ya da 2 m'den kısa parça duvar değil: banket toprağıyla küçük şev (u .3: kenar saçağı delinmez)
      const T = this._iT || (this._iT = new Uint8Array(13)), dis = t => { const F = this.cerceve(A, B, L, t < 0 ? 0 : 1, this._F), o = yn * (hw + g), e = t < 0 ? -2 : 2, x = F.x + F.mx * o + (B.x - A.x) / L * e, z = F.z + F.mz * o + (B.z - A.z) / L * e, y = F.y + (B.y - A.y) / L * e; return y - u - W.h(x, z) > .06; };
      for (let i = 0; i <= n; i++) if (D[i]) { let j = i, mx = 0; while (j <= n && D[j]) mx = Math.max(mx, D[j++]); const al = mx < .65 || (j - i) * L / n < 2 && !(i === 0 && dis(-1)) && !(j > n && dis(2)) ? 1 : 0; for (let k = i; k < j; k++) T[k] = al; i = j; }
      for (let i = 0; i < n; i++) if ((D[i] || D[i + 1]) && T[D[i] ? i : i + 1]) { const a = D[i], b = D[i + 1], o = yn * (hw + g), o2 = o + yn * Math.min(.35, Math.max(a, b) * .6); yn > 0 ? P(i / n, (i + 1) / n, o, -u + .04, .3, o2, -u - a, .3, 12, 0, a - b) : P(i / n, (i + 1) / n, o2, -u - a, .3, o, -u + .04, .3, 12, a - b, 0); }
      else if (D[i] || D[i + 1]) { const a = D[i], b = D[i + 1], o = yn * (hw + g); yn > 0 ? P(i / n, (i + 1) / n, o, -u + .04, 0, o + .03, -u - a, a, 15, 0, a - b) : P(i / n, (i + 1) / n, o - .03, -u - a, a, o, -u + .04, 0, 15, a - b, 0); } }
  }
  // Yaya yolu: farklı kottaki caddeyle iç içeyse caddenin üstüne taşan kısmı kesilir, kesik kenara alçak duvar iner
  yaya(E, A, B, L, w, s0, k0, a, h10, tn, sah) {
    const n = Math.min(24, Math.ceil(L / 1.6)), hw = w.hw, m = Math.max(4, Math.ceil(hw * 2 / .3)), R = []; let kes = 0;
    for (let i = 0; i <= n; i++) { const F = this.cerceve(A, B, L, i / n, {}); let b0 = 0, b1 = 0, st = -1; for (let j = 0; j <= m + 1; j++) { const o = -hw + 2 * hw * j / m, bos = j <= m && !this.ustunde(F.x + F.mx * o, F.z + F.mz * o, F.y, w, .06); if (bos && st < 0) st = j; if (!bos && st >= 0) { if (j - 1 - st > b1 - b0) { b0 = st; b1 = j - 1; } st = -1; } }
      if (b0 > 0 || b1 < m) kes = 1; F.l = -hw + 2 * hw * b0 / m; F.r = -hw + 2 * hw * b1 / m; F.d = b1 - b0 < 1; F.sl = b0 > 0; F.sr = b1 < m; R.push(F); }
    if (!kes) return false; if (E.v + n * 12 + 40 > E.n) E.buyut();
    const nk = (F, o, y, nx, ny, u, tip) => E.nok(F.x + F.mx * o - this.ox, F.y + y, F.z + F.mz * o - this.oz, F.rx * nx, ny, F.rz * nx, u, s0 + L * F.t + o * F.k, tip, h10, tn, sah), cift = (F, G, f) => { const v = E.v; f(F); f(G); E.dort(v); };
    for (let i = 0; i < n; i++) { const F = R[i], G = R[i + 1]; if (F.d || G.d) continue; cift(F, G, K => { nk(K, K.l, k0, 0, 1, K.l, a); nk(K, K.r, k0, 0, 1, K.r, a); });
      if (F.sl || G.sl) cift(F, G, K => { nk(K, K.l - .02, -1.6, -1, 0, 1.6, 15); nk(K, K.l, k0, -1, 0, 0, 15); }); else cift(F, G, K => { nk(K, -hw - .3, -.3, -.7, .7, 1, 12); nk(K, -hw, k0, -.7, .7, .1, 12); });
      if (F.sr || G.sr) cift(F, G, K => { nk(K, K.r, k0, 1, 0, 0, 15); nk(K, K.r + .02, -1.6, 1, 0, 1.6, 15); }); else cift(F, G, K => { nk(K, hw, k0, .7, .7, .1, 12); nk(K, hw + .3, -.3, .7, .7, 1, 12); }); }
    return true;
  }
  // tünel ağzı: beton alın duvarı
  agiz(E, P) {
    const o = P.hw + .7, w = o + 5, H = 5.3, rx = -P.dz, rz = P.dx, y = P.y, DR = 17; let T = 8.4; for (let u = 0; u <= 18; u += 3) for (const v of [-o, -o / 2, 0, o / 2, o]) T = Math.max(T, Math.min(30, this.W.h(P.x + P.dx * u + rx * v, P.z + P.dz * u + rz * v) - y + .5)); if (E.v + 60 > E.n) E.buyut();
    const nk = (u, h, d, nx, ny, nd) => E.nok(P.x + rx * u + P.dx * d - this.ox, y + h, P.z + rz * u + P.dz * d - this.oz, rx * nx + P.dx * nd, ny, rz * nx + P.dz * nd, u, h, 15, 0, 150, 255), cok = (L, d) => { const v = L.map(([u, h]) => nk(u, h, d, 0, 0, -1)); for (let i = 1; i < v.length - 1; i++) E.uc(v[0], v[i], v[i + 1]); };
    cok([[-w, -1.5], [-w, T], [-o, T], [-o, -1.5]].reverse(), -.4); cok([[o, -1.5], [o, T], [w, T], [w, -1.5]].reverse(), -.4); cok([[-o, 4.4], [-o, T], [o, T], [o, 4.4], [o * .7, H], [-o * .7, H]].reverse(), -.4);
    const dq = (a, b, nx, ny, nd) => { const v = E.v; for (const p of [...a, ...b]) nk(p[0], p[1], p[2], nx, ny, nd); E.uc(v, v + 1, v + 3); E.uc(v, v + 3, v + 2); E.uc(v, v + 3, v + 1); E.uc(v, v + 2, v + 3); };
    dq([[-w, T, -.4], [-w, T, DR]], [[w, T, -.4], [w, T, DR]], 0, 1, 0); dq([[-w, -1.5, -.4], [-w, -1.5, DR]], [[-w, T, -.4], [-w, T, DR]], -1, 0, 0); dq([[w, -1.5, -.4], [w, -1.5, DR]], [[w, T, -.4], [w, T, DR]], 1, 0, 0); dq([[-o, 0, -.4], [-o, 0, .6]], [[-o, 4.4, -.4], [-o, 4.4, .6]], 1, 0, 0); dq([[o, 0, -.4], [o, 0, .6]], [[o, 4.4, -.4], [o, 4.4, .6]], -1, 0, 0);
  }
  kopru(E, w, q, A, B, L, P, orta, hw) {
    const W = this.W, T = w.c <= 1 ? 1.25 : w.c >= 9 && w.c !== 10 && w.c !== 11 ? .5 : 1.05, k = .32, h = w.c === 9 ? 1.05 : .88, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, my = (A.y + B.y) / 2;
    if (orta) { P(0, 1, -hw, -T, 0, -hw, .9, 2, 15); P(0, 1, hw, .9, 2, hw, -T, 0, 15); return; }
    const nx = -(B.z - A.z) / L, nzz = (B.x - A.x) / L, id = w.s0 + q - w.a, ac = (x, z) => W.openSide ? W.openSide(x, z, my, id) || darAra(W, x, z, my, id) : this.ustunde(x, z, my, w, 0), S8 = W.S;
    // parapet: yan yolun girdiği yerde açılır (çarpışmayla aynı 3 m'lik parçalar), boştaki ucu yere doğru alçalır
    if (!W.kuc) { const u = W.kuc = new Uint8Array(W.d.X.length); for (let i = 0; i < W.ns; i++) if (W.K[i] === 1 && W.C[i] < 12) { u[W.sa[i]]++; u[W.sb[i]]++; } }
    const n = Math.max(1, Math.round(L / 3)), al = .2, komsu = (j, y, e) => { if (j < w.s0 || j > w.s0 + w.n - 2 || W.K[j] !== 1) return 0; const o = j * 8, f = Math.sqrt(S8[o + 4]) * y * (hw + .15), t = Math.min(.5, 1.5 * Math.sqrt(S8[o + 4])), u = e ? t : 1 - t, x = S8[o] + S8[o + 2] * u - S8[o + 3] * f, z = S8[o + 1] + S8[o + 3] * u + S8[o + 2] * f, yy = S8[o + 5] + S8[o + 6] * u; return W.openSide(x, z, yy, j) || darAra(W, x, z, yy, j) ? 1 : 0; };
    for (const y of [-1, 1]) { const G = (a, b, o1, h1, u1, o2, h2, u2, d1, d2) => y < 0 ? P(a, b, -o1, h1, u1, -o2, h2, u2, 15, d1, d2) : P(a, b, o2, h2, u2, o1, h1, u1, 15, d2, d1), acik = t => ac(A.x + (B.x - A.x) * t + nx * y * (hw + .15), A.z + (B.z - A.z) * t + nzz * y * (hw + .15)); let st = -1, son = 0; // G: dıştan içe
      const kapa = (a, b) => { const t0 = a / n, t1 = b / n, ua = a > 0 || w.c < 9 && (W.kuc[W.sa[id]] < 2 || komsu(id - 1, y, 0)), ub = b < n || w.c < 9 && (W.kuc[W.sb[id]] < 2 || komsu(id + 1, y, 1)), m = Math.min(3.2 / L, (t1 - t0) * (ua && ub ? .45 : .85)); if (t0 > son + 1e-6) G(son, t0, hw, -T, 0, hw, 0, T, 0, 0); son = t1;
        for (const [p, q, s, e] of [ua ? [t0, t0 + m, al, h] : 0, [ua ? t0 + m : t0, ub ? t1 - m : t1, h, h], ub ? [t1 - m, t1, h, al] : 0].filter(Boolean)) { const d = e - s; G(p, q, hw + k, -T, 0, hw + k, s, T + s, 0, d); G(p, q, hw + k, s, 0, hw, s, k, d, d); G(p, q, hw, s, s, hw, 0, 0, d, 0); }
        for (const [on, t, s] of [[ua, t0, -1], [ub, t1, 1]]) if (on) { if (E.v + 40 > E.n) E.buyut(); const F = this.cerceve(A, B, L, t, this._F || (this._F = {})), v = E.v; for (const [o, yy] of [[hw, -.5], [hw + k, -.5], [hw, al], [hw + k, al]]) E.nok(F.x + F.mx * o * y - this.ox, F.y + yy, F.z + F.mz * o * y - this.oz, (B.x - A.x) / L * s, 0, (B.z - A.z) / L * s, o - hw, yy, 15, 0, 128, 255); E.uc(v, v + 1, v + 3); E.uc(v, v + 3, v + 2); E.uc(v, v + 3, v + 1); E.uc(v, v + 2, v + 3); } };
      for (let i = 0; i <= n; i++) { const ok = i < n && !acik((i + .5) / n) && !acik((i + .15) / n) && !acik((i + .85) / n); if (ok && st < 0) st = i; else if (!ok && st >= 0) { kapa(st, i); st = -1; } if (!ok && i < n) { const t = (i + .5) / n, x = A.x + (B.x - A.x) * t + nx * y * (hw + .15), z = A.z + (B.z - A.z) * t + nzz * y * (hw + .15); if (darAra(W, x, z, my, id) && !W.openSide(x, z, my, id)) G(i / n, (i + 1) / n, hw + .38, -.02, 0, hw, -.02, .38, 0, 0); } } if (son < 1 - 1e-6) G(son, 1, hw, -T, 0, hw, 0, T, 0, 0); }
    P(0, 1, hw + k, -T, hw, -hw - k, -T, -hw, 15); // alt yüz
    const s = this.Z.S[q]; if (Math.floor(s / 27) !== Math.floor((s + L) / 27) && w.c !== 9) { const x = mx, z = mz, yb = this.W.h(x, z), ya = my - T; if (ya - yb > 2.2 && !this.ustunde2(x, z, yb, w, Math.max(1.2, hw * .55))) this.ayak(E, x, yb - .6, z, ya, (B.x - A.x) / L, (B.z - A.z) / L, w.c <= 1 ? 1 : .7, Math.max(.8, hw * .55)); }
  }
  ustunde2(x, z, y, w, r) { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (this.ustunde(x + a, z + b, y, w, .6)) return true; return false; }
  ayak(E, x, y0, z, y1, dx, dz, a, b) { // köprü ayağı: dikdörtgen perde + başlık
    const kutu = (a, b, y0, y1) => { if (E.v + 20 > E.n) E.buyut(); const c = [[a, b], [a, -b], [-a, -b], [-a, b]].map(([p, q]) => [x + dx * p - dz * q - this.ox, z + dz * p + dx * q - this.oz]); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * -1, nn = (q[0] - p[0]) / l * -1, v = E.v, sg = nx * ((p[0] + q[0]) / 2 - x + this.ox) + nn * ((p[1] + q[1]) / 2 - z + this.oz) > 0 ? 1 : -1; for (const [r, y] of [[p, y0], [q, y0], [p, y1], [q, y1]]) E.nok(r[0], y, r[1], nx * sg, 0, nn * sg, y - y0, r === p ? 0 : l, 15, 0, 128, 255); E.uc(v, v + 1, v + 3); E.uc(v, v + 3, v + 2); E.uc(v, v + 3, v + 1); E.uc(v, v + 2, v + 3); } };
    kutu(a * .6, b, y0, y1 - .7); kutu(a * .85, b * 1.35, y1 - .8, y1 + .02);
  }
  tunel(E, w, q, A, B, L, P, orta, hw) { const o = hw + .7, H = 5.3; if (orta) return; P(0, 1, -o, 0, 0, -hw, KOT(w.c), .6, 31); P(0, 1, hw, KOT(w.c), .6, o, 0, 0, 31); P(0, 1, -o, 4.4, 4.4, -o, 0, 0, 16); P(0, 1, o, 0, 0, o, 4.4, 4.4, 16); P(0, 1, -o * .7, H, 5.4, -o, 4.4, 4.4, 16); P(0, 1, o * .7, H, 5.4, -o * .7, H, 5.4, 16); P(0, 1, o, 4.4, 4.4, o * .7, H, 5.4, 16); }

  // ---------- kavşak dolgusu: kollar arası köşeler yuvarlatılır, çizgiler örtülür ----------
  coz(n) { let c = this._coz.get(n); if (c === undefined) this._coz.set(n, c = this.coz0(n)); return c; }
  coz0(n) {
    const Zz = this.Z, { X, Y, ref, d, kal } = Zz, zz = Zz.Z, K = [], x = X[n], z = zz[n]; let mc = 9, xc = 0, pk = 1;
    for (let i = Zz.nS[n]; i < Zz.nS[n + 1]; i++) { const q = Zz.nQ[i], w = d.ways[Zz.way[q]], k = q - w.a; if (w.c > 7) continue; for (const y of [-1, 1]) { if (k + y < 0 || k + y >= w.n) continue; const m = ref[q + y], dx = X[m] - x, dz = zz[m] - z, L = Math.hypot(dx, dz); if (L < .3) continue; K.push({ q, yon: y, dx: dx / L, dz: dz / L, L, g: (Y[m] - Y[n]) / L, h: w.hw, w, a: Math.atan2(dz, dx), j: Zz.kol[m] >= 3, t: 0, sag: 0, sol: 0, kal: kal[w.i], gir: y > 0 ? !w.one : true }); mc = Math.min(mc, w.c); xc = Math.max(xc, w.c); if (Zz.tip[w.i] !== 5) pk = 0; } }
    const N = K.length; if (N < 3) return null; K.sort((a, b) => a.a - b.a); if (mc <= 1 && K.some((k, i) => { let t = K[(i + 1) % N].a - k.a; if (t <= 0) t += 6.2832; return t < .42; })) return null;
    const kos = []; for (let i = 0; i < N; i++) { const p = K[i], r = K[(i + 1) % N]; let t = r.a - p.a; if (t <= 0) t += 6.28318; const sn = Math.sin(t), cs = Math.cos(t), mp = Math.min(18, p.L * (p.j ? .5 : .69)), mr = Math.min(18, r.L * (r.j ? .5 : .69)), ck = Math.max(p.w.c, r.w.c); let a, b, f = ck >= 6 ? 2 : ck === 5 ? 3.4 : 6; if (t < .42) { a = b = 12; f = 0; } else if (Math.abs(sn) < .2) { a = b = 0; f = 1; } else { a = (r.h + p.h * cs) / sn; b = (p.h + r.h * cs) / sn; } if (t > 3.3) { f = 0; a = Math.max(a, -p.h * 1.5); b = Math.max(b, -r.h * 1.5); }
      const c = { a: Math.min(a, mp), b: Math.min(b, mr), ta: Math.min(Math.max(a, 0) + f, mp), tb: Math.min(Math.max(b, 0) + f, mr), t }; kos.push(c); p.t = Math.max(p.t, c.ta); r.t = Math.max(r.t, c.tb); if (t >= .42) { p.sag = c.ta; r.sol = c.tb; } }
    return { K, kos, N, mc, xc, pk };
  }
  kavsak(E, n, sah) {
    const C = this.coz(n); if (!C) return; const { K, kos, N, mc, xc, pk } = C, Zz = this.Z, { X, Y } = Zz, zz = Zz.Z, x = X[n], z = zz[n];
    if (E.v + 260 > E.n) E.buyut(); const y0 = Y[n] + KOT(mc) + .008, tp = pk ? 5 : 0, tn = pk ? Zz.ton[K[0].w.i] : Zz.ton[(K.find(k => k.w.c === mc && k.w.name) || K.find(k => k.w.c === mc)).w.i], NR = [0, 1, 0], nr = (a, b, t) => { const x = -a.g * a.dx * (1 - t) - b.g * b.dx * t, z = -a.g * a.dz * (1 - t) - b.g * b.dz * t, l = 1 / Math.sqrt(x * x + 1 + z * z); NR[0] = x * l; NR[1] = l; NR[2] = z * l; }, V0 = [], ek = (px, py, pz) => V0.push(E.nok(px - this.ox, py, pz - this.oz, NR[0], NR[1], NR[2], pk ? px : px - x, pk ? pz : pz - z, tp, 0, tn, sah)), m = (() => { let a = 1e-3, b = 0, c = 1e-3, u = 0, v = 0; for (const k of K) { a += k.dx * k.dx; b += k.dx * k.dz; c += k.dz * k.dz; u += k.dx * k.g; v += k.dz * k.g; } const D = a * c - b * b, gx = Math.abs(D) > .05 ? (u * c - v * b) / D : 0, gz = Math.abs(D) > .05 ? (a * v - b * u) / D : 0, l = 1 / Math.sqrt(gx * gx + 1 + gz * gz); NR[0] = -gx * l; NR[1] = l; NR[2] = -gz * l; return 0; })() || E.nok(x - this.ox, y0, z - this.oz, NR[0], NR[1], NR[2], pk ? x : 0, pk ? z : 0, tp, 0, tn, sah), kp = (k, t, y) => [x + k.dx * t - k.dz * k.h * y, y0 + k.g * t, z + k.dz * t + k.dx * k.h * y], KL = [];
    for (let i = 0; i < N; i++) { const p = K[i], r = K[(i + 1) % N], c = kos[i]; nr(p, p, 0); ek(...kp(p, p.t, -1)); ek(...kp(p, p.t, 1)); const s = kp(p, c.ta, 1), e = kp(r, c.tb, -1), eg = [s]; if (p.t - c.ta > .2) ek(...s); if (c.ta > 0 && c.t < 3.3 && c.t > .42) { const q = kp(p, Math.min(c.a, c.ta), 1), qy = (s[1] + e[1]) / 2, ns = c.t > 2.9 ? 1 : 4; for (let k = 1; k <= ns; k++) { const t = k / (ns + 1), u = 1 - t, P = [u * u * s[0] + 2 * u * t * q[0] + t * t * e[0], u * u * s[1] + 2 * u * t * qy + t * t * e[1], u * u * s[2] + 2 * u * t * q[2] + t * t * e[2]]; nr(p, r, t); ek(...P); eg.push(P); } } else if (c.t >= 3.3) { const q = kp(p, c.a, 1); ek(...q); eg.push(q); } if (r.t - c.tb > .2) { nr(r, r, 0); ek(...e); } eg.push(e); if (p.kal && r.kal && c.t > .42 && !p.w.br && !r.w.br && !(c.t > 2.6 && p.yon < 0 && p.w.zn >= 0 && p.w.zn === r.w.zn && this.refS(p.w, p.q - 1, .5))) KL.push([eg, p, r, c]); }
    for (let i = 0; i < V0.length; i++) E.uc(m, V0[(i + 1) % V0.length], V0[i]);
    // köşe kaldırımı: eğri boyunca bordür + kaplama
    for (const [eg, p, r, c] of KL) { const n1 = eg.length - 1, g0 = KGEN(p.w.c), g1 = KGEN(r.w.c), hy = .1 - KOT(mc) - .008; { const M = eg[n1 >> 1], mx = M[0] - x, mz = M[2] - z, ml = Math.hypot(mx, mz) || 1, bu = { i: -1 }; if (this.ustunde(M[0] + mx / ml * .9, M[2] + mz / ml * .9, M[1], bu, -.15) || this.ustunde(eg[0][0] - p.dz * g0 * .6, eg[0][2] + p.dx * g0 * .6, eg[0][1], bu, -.15) || this.ustunde(eg[n1][0] + r.dz * g1 * .6, eg[n1][2] - r.dx * g1 * .6, eg[n1][1], bu, -.15)) continue; } let S = 0, pv = null; // başka yolun üstüne düşen köşe kaldırımı yapılmaz
      for (let k = 0; k <= n1; k++) { const t = k / n1, P = eg[k], a = eg[Math.max(k - 1, 0)], b = eg[Math.min(k + 1, n1)]; let nx, nn; if (k === 0) { nx = -p.dz; nn = p.dx; } else if (k === n1) { nx = r.dz; nn = -r.dx; } else { nx = -(b[2] - a[2]); nn = b[0] - a[0]; const l = Math.hypot(nx, nn) || 1; nx /= l; nn /= l; if (nx * (-p.dz + r.dz) + nn * (p.dx - r.dx) < 0) { nx = -nx; nn = -nn; } } const g = g0 + (g1 - g0) * t; if (k) S += Math.hypot(P[0] - a[0], P[2] - a[2]);
        const pr = [[0, -.045, .02, -nx, .1, -nn], [0, hy, 0, -nx * .3, .95, -nn * .3], [0, hy, 0, 0, 1, 0], [g, hy, g, 0, 1, 0], [g, hy, .5, nx, .2, nn], [g + .12, -.45, .9, nx, .2, nn]].map(([o, h, u, a, b, c]) => E.nok(P[0] + nx * o - this.ox, P[1] + h, P[2] + nn * o - this.oz, a, b, c, u, S, 8, 0, Zz.ton[p.w.i], sah)); if (pv) for (const j of [0, 2, 4]) { E.uc(pv[j], pr[j + 1], pr[j]); E.uc(pv[j], pv[j + 1], pr[j + 1]); E.uc(pv[j], pr[j], pr[j + 1]); E.uc(pv[j], pr[j + 1], pv[j + 1]); } pv = pr; } }
    // yaya geçidi ve dur çizgisi: şehir içi, ana cadde kavşakları
    if (mc <= 4 && xc <= 5 && Zz.sehir(x, z)) for (const k of K) { if (k.w.c > 5 || k.w.link || k.w.br || k.w.tn || k.L * (k.j ? .6 : .72) < k.t + 3.9 || (k.w.c === 5 && mc > 3)) continue; const sr = (t0, t1, o1, o2, ty) => { if (E.v + 8 > E.n) E.buyut(); const v = E.v, dy = .006; for (const t of [t0, t1]) for (const o of [o1, o2]) E.nok(x + k.dx * t - k.dz * o - this.ox, Y[n] + KOT(mc) + dy + k.g * t, z + k.dz * t + k.dx * o - this.oz, 0, 1, 0, k.yon * o, Zz.S[k.q] + k.yon * t, ty + 32 * Math.min(7, k.w.lanes), Math.round(k.h * 10), Zz.ton[k.w.i], sah); E.dort(v); }; sr(k.t + .3, k.t + 2.9, -k.h + .3, k.h - .3, 13); if (k.gir) k.w.one ? sr(k.t + 3.5, k.t + 3.9, -k.h + .3, k.h - .3, 17) : sr(k.t + 3.5, k.t + 3.9, -k.h + .3, -.1, 17); }
  }

  // ---------- karo işleri ----------
  cukur(T, tx, tz, ox, oz) { // ray, tramvay ve dere yatağı için ek alçaltma (yalnız çizim)
    const { X } = this.Z, zz = this.Z.Z; let c = null; for (const g of this.W.segs(tx, tz)) { const k = g.w.c; if (k < 10 || g.kind) continue; c ||= new Float32Array(V * V); const ax = X[g.a] - ox, az = zz[g.a] - oz, dx = X[g.b] - X[g.a], dz = zz[g.b] - zz[g.a], l2 = dx * dx + dz * dz + 1e-6, R = g.w.hw + 3; const i0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - R) / 4)), i1 = Math.min(SEG, Math.floor((Math.max(ax, ax + dx) + R) / 4)), j0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - R) / 4)), j1 = Math.min(SEG, Math.floor((Math.max(az, az + dz) + R) / 4));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = i * 4 - ax, pz = j * 4 - az, t = clamp((px * dx + pz * dz) / l2, 0, 1), D = Math.hypot(px - t * dx, pz - t * dz) - g.w.hw, y = k === 12 ? 1.1 * (1 - smooth(-1, 1.6, D)) : .34 * (1 - smooth(-.2, 1.8, D)), q = j * V + i; if (y > c[q]) c[q] = y; } } return c; }
  *onHazir(tx, tz) { const W = this.W; if (!W.carpT || W.decoT?.[tz * W.TX + tx]) return; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = tx + a, z = tz + b, k = z * W.TX + x; if (x < 0 || z < 0 || x >= W.TX || z >= W.TZ || W.carpT[k]) continue; W.tile(x, z); yield; if (!W.carpT[k]) W.carp(x, z); yield; } }
  *binaIs(tx, tz, l) { const B = this.bina; if (!B.isle) return B.tile(tx, tz, l); yield* this.onHazir(tx, tz); this.W.deco(tx, tz); yield; const j = B.isle(tx, tz, l); let o; while (!(o = j.adim(this.hiz))) yield; return o; }
  // Bina çevresi: beton/parke avlu. 2 m/piksel, 2048 m'de bir kendini tekrarlayan maske (R kaplama, G tür)
  avlu(tx, tz) {
    const W = this.W, c = this._ac || (this._ac = canvas(136, 136, () => { })), g = this._ag || (this._ag = c.getContext('2d', { willReadFrequently: true })), X = W.x0 + tx * KARO, Z = W.z0 + tz * KARO, d = this.Z.d, yg = this.Z.yog, { nx, nz: nZ } = this.Z.M; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 136, 136); g.setTransform(.5, 0, 0, .5, 4 - X / 2, 4 - Z / 2); g.lineJoin = 'round';
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = tx + u, b = tz + v, L = a >= 0 && b >= 0 && a < NTX && b < NTZ && W.bt[b * W.TX + a]; if (L) for (const i of L) { const B = W.B[i]; if (B.gone) continue; const O = B.obb, R = Math.hypot(O.hx, O.hz) + 12; if (O.x + R < X - 8 || O.x - R > X + KARO + 8 || O.z + R < Z - 8 || O.z - R > Z + KARO + 8) continue; const t = d.blds[i].t, p = d.blds[i].p, h = kar('a' + i), sk = smooth(.7, 1.5, yg[clamp(Math.round((O.z - W.z0) / 16), 0, nZ - 1) * nx + clamp(Math.round((O.x - W.x0) / 16), 0, nx - 1)]), m = t === 2 ? .6 : t === 1 ? 7 : t === 3 || t === 4 ? 6 : t === 5 ? 6 : Math.max(t === 6 ? 1.6 + h * 1.6 : 2.4 + h * 3, sk * 9); g.fillStyle = g.strokeStyle = `rgb(255,${t === 1 ? 20 : t === 3 ? 230 : h < .5 ? 30 + h * 60 : 170 + h * 80 | 0},0)`; g.lineWidth = m * 2; g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); g.fill(); g.stroke(); } }
    const s = g.getImageData(4, 4, 128, 128).data, D = this.avD, x0 = (tx & 7) * 128, z0 = (tz & 7) * 128; for (let j = 0, q = 0; j < 128; j++) { let o = ((z0 + j) * 1024 + x0) * 2; for (let i = 0; i < 128; i++, q += 4) { D[o++] = s[q]; D[o++] = s[q + 1]; } } this.tAv.needsUpdate = true;
  }
  // zemindeki yönlendirme bariyerleri (W.rails, tür 0): çelik otokorkuluk
  bariyer(E, tx, tz) {
    const W = this.W; W.carp?.(tx, tz); const M = this._ry || (this._ry = new Map()); for (this._rn ||= 0; this._rn < W.rails.length; this._rn++) { const r = W.rails[this._rn]; if (r.kind) continue; const k = r.k ?? Math.floor((r.z - W.z0) / KARO) * NTX + Math.floor((r.x - W.x0) / KARO), L = M.get(k); if (L) L.push(r); else M.set(k, [r]); }
    for (const r of M.get(tz * NTX + tx) || []) {
      if (E.v + 90 > E.n) E.buyut(); const ux = Math.sin(r.yaw), uz = Math.cos(r.yaw), h = r.len / 2, yy = s => r.y + r.dy * s / r.len, nk = (s, o, y, nx, ny, nz2, u) => E.nok(r.x + ux * s + uz * o - this.ox, y, r.z + uz * s - ux * o - this.oz, nx, ny, nz2, u, s, 14, 0, 150, 255), dq = v => { E.uc(v, v + 1, v + 3); E.uc(v, v + 3, v + 2); E.uc(v, v + 3, v + 1); E.uc(v, v + 2, v + 3); };
      for (const [o1, y1, o2, y2, ny] of [[.05, .44, .1, .52, -.4], [.1, .52, .04, .6, .5], [.04, .6, .1, .68, -.4], [.1, .68, .05, .77, .5]]) for (const y of [1, -1]) { const v = E.v; for (const s of [-h, h]) { const uc = (s < 0 ? r.u0 : r.u1) ? .62 : 0; nk(s, o1 * y, yy(s) + y1 - uc, uz * y, ny, -ux * y, 0); nk(s, o2 * y, yy(s) + y2 - uc, uz * y, ny, -ux * y, .1); } dq(v); }
      const n = Math.max(1, Math.round(r.len / 2.6)); for (let i = 0; i <= n; i++) { if (E.v + 40 > E.n) E.buyut(); const s = -h + r.len * i / n, y = yy(s); for (const [ax, az, nx, nz2] of [[ux * .05, uz * .05, uz, -ux], [uz * .04, -ux * .04, ux, uz]]) { const v = E.v; for (const y2 of [y - .4, y + .72 - (r.u0 ? .62 * (1 - i / n) : 0) - (r.u1 ? .62 * i / n : 0)]) for (const e of [-1, 1]) E.nok(r.x + ux * s + ax * e - this.ox, y2, r.z + uz * s + az * e - this.oz, nx, 0, nz2, 0, y2 - y, 14, 0, 120, 255); dq(v); } }
    }
  }
  *yakinIs(tx, tz) {
    const W = this.W, ox = W.x0 + tx * KARO, oz = W.z0 + tz * KARO, b = { tx, tz, ox, oz, m: [] }; yield; const T = W.tile(tx, tz); yield; const ck = this.cukur(T, tx, tz, ox, oz);
    const al = (i, j, n) => { if (n) { const y = .2 * (1 - smooth(-.6, 1.4, T.rd[j * V + i])); return ck ? Math.max(y, ck[j * V + i]) : y; } return i < 0 || j < 0 || i > SEG || j > SEG ? W.h(ox + i * 4, oz + j * 4) : T.h[j * V + i]; };
    for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (tx + u >= 0 && tz + v >= 0 && tx + u < NTX && tz + v < NTZ) { W.tile(tx + u, tz + v); yield; }
    b.a = yield* this.arazi(ox, oz, 4, al, this.mA, T.ho); if (b.a) b.m.push(b.a); yield; this.ox = ox; this.oz = oz; const it = this.yollar(this.Yg, tx, tz, 0, 255); while (!it.next().done) { yield; this.ox = ox; this.oz = oz; } this.bariyer(this.Yg, tx, tz); yield; this.ox = ox; this.oz = oz; refujCiz(this, this.Yg, tx, tz); const g = this.Yg.geo(); if (g) { const m = b.y = new THREE.Mesh(g, this.mY); m.position.set(ox, 0, oz); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = true; b.m.push(m); } yield;
    this.avlu(tx, tz); yield; if (this.bina) { b.b = yield* this.binaIs(tx, tz, 0); yield; } for (const m of b.m) this.g.add(m); if (b.b) this.g.add(b.b); this.yer.set(tz * NTX + tx, b); this.maske(tx, tz);
  }
  *ortaIs(bx, bz) {
    const W = this.W, Zz = this.Z, ox = W.x0 + bx * 512, oz = W.z0 + bz * 512, b = { bx, bz, ox, oz, m: [], b: [] }, T = []; for (let k = 0; k < 4; k++) { const tx = bx * 2 + (k & 1), tz = bz * 2 + (k >> 1); T.push(tx < NTX && tz < NTZ ? W.tile(tx, tz) : null); yield; }
    const H = Zz.d.H, nx = Zz.M.nx, nZ = Zz.M.nz, kaba = (x, z) => { const u = clamp((x - W.x0) / 16, 0, nx - 1.001), v = clamp((z - W.z0) / 16, 0, nZ - 1.001), i = u | 0, j = v | 0, k = j * nx + i, a = u - i, c = v - j; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - c) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * c; };
    const al = (i, j, n) => { const dis = i < 0 || j < 0 || i > SEG || j > SEG, t = dis ? null : T[(i > 32 ? 1 : 0) + (j > 32 ? 2 : 0)]; if (!t) return n ? 0 : kaba(ox + i * 8, oz + j * 8); const k = (j > 32 ? j - 32 : j) * 2 * V + (i > 32 ? i - 32 : i) * 2; return n ? .6 * (1 - smooth(0, 5, t.rd[k])) : t.h[k]; };
    b.a = yield* this.arazi(ox, oz, 8, al, this.mO); if (b.a) b.m.push(b.a); yield; for (let k = 0; k < 4; k++) { const tx = bx * 2 + (k & 1), tz = bz * 2 + (k >> 1); if (tx >= NTX || tz >= NTZ) continue; this.ox = ox; this.oz = oz; const it = this.yollar(this.Yo, tx, tz, 1, k); while (!it.next().done) { yield; this.ox = ox; this.oz = oz; } } const g = this.Yo.geo(); if (g) { const m = new THREE.Mesh(g, this.mY); m.position.set(ox, 0, oz); m.updateMatrix(); m.matrixAutoUpdate = false; b.m.push(m); } yield;
    if (this.bina) for (let k = 0; k < 4; k++) { const tx = bx * 2 + (k & 1), tz = bz * 2 + (k >> 1); if (tx >= NTX || tz >= NTZ) continue; const o = yield* this.binaIs(tx, tz, 1); if (o) { b.b.push(o); o.userData.kt = tz * NTX + tx; } yield; } for (const m of b.m) this.g.add(m); for (const o of b.b) { o.visible = !this.yer.has(o.userData.kt); this.g.add(o); } this.orta.set(bz * 28 + bx, b); this.maskeB(bx, bz);
  }
  maske(tx, tz) { const k = tz * NTX + tx, o = this.orta.get((tz >> 1) * 28 + (tx >> 1)), y = this.yer.has(k); this.mk[k] = y ? 255 : o ? 128 : 0; this.tM.needsUpdate = true; if (o) for (const b of o.b) if (b.userData.kt === k) b.visible = !y; }
  maskeB(bx, bz) { for (let k = 0; k < 4; k++) { const tx = bx * 2 + (k & 1), tz = bz * 2 + (k >> 1); if (tx < NTX && tz < NTZ) this.maske(tx, tz); } }
  at(b) { for (const m of b.m) { this.g.remove(m); if (m.userData.geo) for (const g of m.userData.geo) { g.index = null; g.dispose(); } else m.geometry.dispose(); } for (const o of Array.isArray(b.b) ? b.b : b.b ? [b.b] : []) { this.g.remove(o); this.bina.free(o); } }
  // oyuncuya göre hangi karolar gerekli
  plan(p) {
    const W = this.W, Ry = this.Ry, Ro = this.Ro, L = [], uz = (a, b, o, s) => Math.max(o - a, a - o - s, 0), pxz = (ox, oz, s) => Math.hypot(uz(p.x, 0, ox, s), uz(p.z, 0, oz, s));
    for (const [k, b] of this.yer) if (pxz(b.ox, b.oz, 256) > Ry + 70) { this.yer.delete(k); this.maske(b.tx, b.tz); this.at(b); } for (const [k, b] of this.orta) if (pxz(b.ox, b.oz, 512) > Ro + 160) { this.orta.delete(k); this.maskeB(b.bx, b.bz); this.at(b); }
    const f = Math.floor, x = p.x - W.x0, z = p.z - W.z0; for (let j = f((z - Ry) / 256); j <= f((z + Ry) / 256); j++) for (let i = f((x - Ry) / 256); i <= f((x + Ry) / 256); i++) { if (i < 0 || j < 0 || i >= NTX || j >= NTZ || this.yer.has(j * NTX + i)) continue; const u = pxz(W.x0 + i * 256, W.z0 + j * 256, 256); if (u < Ry) L.push({ u: u - (u < 150 ? 1e4 : 0), y: 1, i, j }); }
    for (let j = f((z - Ro) / 512); j <= f((z + Ro) / 512); j++) for (let i = f((x - Ro) / 512); i <= f((x + Ro) / 512); i++) { if (i < 0 || j < 0 || i >= 28 || j >= 35 || this.orta.has(j * 28 + i)) continue; const u = pxz(W.x0 + i * 512, W.z0 + j * 512, 512); if (u < Ro) L.push({ u, y: 0, i, j }); }
    this.is = L.sort((a, b) => b.u - a.u);
  }
  adim(son) { // iş parçalarını süre bitene kadar yürüt; iş kalmadıysa false
    for (; ;) { if (!this.job) { const t = this.is.pop(); if (!t) return false; if (t.y ? this.yer.has(t.j * NTX + t.i) : this.orta.has(t.j * 28 + t.i)) continue; this.job = t.y ? this.yakinIs(t.i, t.j) : this.ortaIs(t.i, t.j); } const a = performance.now(); if (this.job.next().done) this.job = null; const b = performance.now(); if (b - a > this.maxIs) this.maxIs = b - a; if (b + Math.min(1.5, (b - a) * .5) > son) return true; }
  }
  // çevreyi parça parça kurar. yakin: perde arkasında yalnız oyuncunun yakını kurulur, kalanı sürerken kare kare gelir
  async warm(p, prog, yakin) {
    this.hiz = 30; this.plan(p); this.key = Math.floor(p.x / 40) + '_' + Math.floor(p.z / 40); const n = this.is.length || 1, ms = yakin ? 12 : 30, S = this.bina?.simge, ne = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
    const son = () => { const t = this.is[this.is.length - 1]; return this.job || t && (!yakin || t.y || t.u < 420); }; while (son() && this.adim(performance.now() + ms)) { prog && await prog((1 - this.is.length / n) * .8); await ne(); }
    for (let i = 0; S?.siradaki?.(p, yakin ? 700 : 1e9) && i < 90; i++) { prog && await prog(.8 + .15 * Math.min(1, i / 30)); await ne(); }
    for (let i = 0; i < (yakin ? 3 : 5); i++) { this.bina?.update?.(p, yakin ? .016 : 0, 0); await ne(); } for (let i = 0; this.ot?.m && i < 80 && (!i || this.ot.bek); i++) { this.ot.update(p); if (i % 5 === 4) await ne(); } prog && await prog(1); this.maxIs = 0; this.hiz = 2; this.acele = performance.now() + 5000;
  }
  update(p, cam, dt, t) {
    const t0 = performance.now(), k = Math.floor(p.x / 40) + '_' + Math.floor(p.z / 40); if (k !== this.key) { this.key = k; this.plan(p); } this.adim(t0 + this.butce * (t0 < this.acele ? 2 : 1));
    const c = cam || p, md = this.mob ? .6 : 1; for (const b of this.yer.values()) { const d = Math.max(Math.abs(b.ox + 128 - c.x), Math.abs(b.oz + 128 - c.z)) - 128; if (b.a) { const l = d < 210 * md ? 0 : 1; if (l !== b.a.userData.l) { b.a.userData.l = l; b.a.geometry = b.a.userData.geo[l]; } b.a.castShadow = d < 120; } if (b.y) b.y.castShadow = d < 90; }
    for (const b of this.orta.values()) if (b.a) { const d = Math.max(Math.abs(b.ox + 256 - c.x), Math.abs(b.oz + 256 - c.z)) - 256, l = (d < 650 ? 0 : d < 1100 ? 1 : 2) + (this.mob ? 1 : 0); if (l !== b.a.userData.l) { b.a.userData.l = l; b.a.geometry = b.a.userData.geo[l]; } }
    this.ot?.update(cam || p); SU.isik?.(cam || p); this.ui.visible = U.uNight.value > .25; this.doga?.(p, dt, t, cam); this.bina?.update?.(p, dt, t); this.sure = performance.now() - t0;
  }
}
