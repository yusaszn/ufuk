// Gerçekçi insanlar: MakeHuman (CC0) gövde, giysi, saç ve tenleri. Veri js/insan-*.js içinde, oyun açılırken yüklenmez; parça parça istenir.
import * as THREE from '../lib/three.module.min.js';
import { std, rep, canvas } from './gfx.js';
import { KEMIK, ISK } from './insan-kemik.js';
export { KEMIK };
export const INSAN_KAYNAK = 'İnsan modelleri, giysiler, saçlar ve ten dokuları: MakeHuman projesi (CC0).';
const Y = { // dinamik içe aktarmalar (paketleyici görebilsin diye tek tek)
  'm': () => import('./insan-m.js'), 'mb': () => import('./insan-mb.js'), 'k': () => import('./insan-k.js'), 'kb': () => import('./insan-kb.js'), 't-m0': () => import('./insan-t-m0.js'), 't-m0b': () => import('./insan-t-m0b.js'),
  't-m1': () => import('./insan-t-m1.js'), 't-m1b': () => import('./insan-t-m1b.js'), 't-m2': () => import('./insan-t-m2.js'), 't-m2b': () => import('./insan-t-m2b.js'), 't-k0': () => import('./insan-t-k0.js'), 't-k0b': () => import('./insan-t-k0b.js'),
  't-k1': () => import('./insan-t-k1.js'), 't-k1b': () => import('./insan-t-k1b.js'), 'm-c0': () => import('./insan-m-c0.js'), 'm-c0b': () => import('./insan-m-c0b.js'), 'm-c1': () => import('./insan-m-c1.js'), 'm-c1b': () => import('./insan-m-c1b.js'),
  'm-c2': () => import('./insan-m-c2.js'), 'm-c2b': () => import('./insan-m-c2b.js'), 'm-c3': () => import('./insan-m-c3.js'), 'm-c3b': () => import('./insan-m-c3b.js'), 'k-c0': () => import('./insan-k-c0.js'), 'k-c0b': () => import('./insan-k-c0b.js'),
  'k-c1': () => import('./insan-k-c1.js'), 'k-c1b': () => import('./insan-k-c1b.js'), 'k-c2': () => import('./insan-k-c2.js'), 'k-c2b': () => import('./insan-k-c2b.js'), 'm-h1': () => import('./insan-m-h1.js'), 'm-h1b': () => import('./insan-m-h1b.js'),
  'm-h2': () => import('./insan-m-h2.js'), 'm-h2b': () => import('./insan-m-h2b.js'), 'm-h3': () => import('./insan-m-h3.js'), 'm-h3b': () => import('./insan-m-h3b.js'), 'k-h1': () => import('./insan-k-h1.js'), 'k-h1b': () => import('./insan-k-h1b.js'),
  'k-h2': () => import('./insan-k-h2.js'), 'k-h2b': () => import('./insan-k-h2b.js'), 'k-h3': () => import('./insan-k-h3.js'), 'k-h3b': () => import('./insan-k-h3b.js'), 'm-a0': () => import('./insan-m-a0.js'), 'm-a0b': () => import('./insan-m-a0b.js'),
  'm-a1': () => import('./insan-m-a1.js'), 'm-a1b': () => import('./insan-m-a1b.js'), 'm-a2': () => import('./insan-m-a2.js'), 'm-a2b': () => import('./insan-m-a2b.js'), 'k-a0': () => import('./insan-k-a0.js'), 'k-a0b': () => import('./insan-k-a0b.js'),
  'k-a1': () => import('./insan-k-a1.js'), 'k-a1b': () => import('./insan-k-a1b.js'), 'k-a2': () => import('./insan-k-a2.js'), 'k-a2b': () => import('./insan-k-a2b.js'), 'm-h0': () => import('./insan-m-h0.js'), 'k-h0': () => import('./insan-k-h0.js'),
  'a1': () => import('./insan-a1.js'), 'a2': () => import('./insan-a2.js'), 'a3': () => import('./insan-a3.js'), 'a4': () => import('./insan-a4.js'),
};
// ---------- görünüş seçenekleri ----------
const sc = (...L) => o => L[o?.cins ? 1 : 0];
export const SECENEK = { // [ad, '#renk'] listeleri; cinsiyete bağlı olanlar işlev: o => liste (o = gorOku nesnesi)
  cins: [['Erkek'], ['Kadın']],
  ten: sc([['Açık', '#e6bd9d'], ['Buğday', '#cfa580'], ['Olgun', '#d8b090'], ['Esmer', '#a87c58']], [['Açık', '#efcab0'], ['Olgun', '#dcb595'], ['Buğday', '#cda27c'], ['Esmer', '#a87c58']]),
  sac: sc([['Sıfır'], ['Kısa'], ['Dağınık'], ['Arkaya taralı']], [['Sıfır'], ['At kuyruğu'], ['Küt'], ['Uzun']]),
  sacRenk: [['Siyah', '#17130f'], ['Koyu kahve', '#33231a'], ['Kahve', '#50392b'], ['Kumral', '#75593f'], ['Sarı', '#ab8c69'], ['Kır', '#8b8883']],
  kiyafet: sc([['Mont ve kot'], ['Gömlek ve kot'], ['Tişört ve kot'], ['Takım elbise']], [['Tişört ve kot'], ['Spor'], ['Bluz ve etek']]),
  kiyafetRenk: [['Siyah', '#1d1e21'], ['Lacivert', '#1f2c48'], ['Haki', '#4b5039'], ['Bordo', '#5e1f28'], ['Gri', '#7b7f85'], ['Beyaz', '#dedcd6'], ['Hardal', '#a87a2c'], ['Petrol', '#1f5a60'], ['Kahve', '#4f3a2b'], ['Mavi', '#4a6f98']],
  ayakkabi: [['Kahve deri'], ['Siyah deri'], ['Beyaz spor'], ['Mavi spor']],
  yuz: sc([['Tıraşlı'], ['Kirli sakal'], ['Sakal']], [['Sade']]),
};
const VR = [[2, 9, 5, 0], [7, 3, 4]], VA = [[0, 0, 2, 1], [3, 2, 1]], ALAN = ['cins', 'ten', 'sac', 'sacRenk', 'kiyafet', 'kiyafetRenk', 'ayakkabi', 'yuz'];
export const VARSAY = '011102000';
const secenek = (alan, cins) => { const s = SECENEK[alan]; return typeof s === 'function' ? s({ cins }) : s; };
// kod → doğrulanmış görünüş; bozuk ya da eksik hane varsayılana döner
export function gorOku(k) {
  const s = typeof k === 'string' && /^[0-9a-z]{6,12}$/.test(k) ? k : VARSAY, o = {}; for (let i = 0; i < ALAN.length; i++) { const v = parseInt(s[i] ?? '0', 36), n = i ? secenek(ALAN[i], o.cins).length : 2; o[ALAN[i]] = v < n ? v : i === 5 ? VR[o.cins][o.kiyafet] : i === 6 ? VA[o.cins][o.kiyafet] : i === 2 ? 1 : 0; } return o;
}
export const gorYaz = o => ALAN.map(a => (o[a] | 0).toString(36)).join('') + '0';
export const giysiRengi = (cins, giysi) => VR[cins]?.[giysi] ?? 0; // giysiye en yakışan renk (panel ilk seçimde kullanır)
export function rastgeleGor(r = Math.random) { const o = { cins: r() < .5 ? 0 : 1 }; for (let i = 1; i < ALAN.length; i++) o[ALAN[i]] = Math.floor(r() * secenek(ALAN[i], o.cins).length); if (!o.sac && (o.cins || r() < .6)) o.sac = 1 + Math.floor(r() * 3); if (o.sacRenk > 3 && r() < .6) o.sacRenk = Math.floor(r() * 3); if (r() < .4) o.kiyafetRenk = VR[o.cins][o.kiyafet]; if (o.kiyafet === (o.cins ? 2 : 3)) o.ayakkabi = r() < .5 ? 0 : 1; return gorYaz(o); }
export const iskelet = cins => ISK[cins ? 'k' : 'm'].z;

// ---------- veri çözme ----------
const ikili = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
function ac(s) { // gzip açıcı (DecompressionStream olmayan eski tarayıcılar için)
  let p = 10, bb = 0, bn = 0, o = 0; const n = s.length, out = new Uint8Array(s[n - 4] | s[n - 3] << 8 | s[n - 2] << 16 | s[n - 1] << 24), bit = k => { while (bn < k) { bb |= s[p++] << bn; bn += 8; } const v = bb & (1 << k) - 1; bb >>>= k; bn -= k; return v; };
  const agac = L => { const c = new Uint16Array(16), of = new Uint16Array(16), sy = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) of[i] = of[i - 1] + c[i - 1]; for (let i = 0; i < L.length; i++) if (L[i]) sy[of[L[i]]++] = i; return { c, sy }; }, oku = h => { let kod = 0, ilk = 0, ix = 0; for (let l = 1; l < 16; l++) { kod |= bit(1); const c = h.c[l]; if (kod - c < ilk) return h.sy[ix + kod - ilk]; ix += c; ilk = ilk + c << 1; kod <<= 1; } throw 0; };
  for (let son = 0; !son;) { son = bit(1); const t = bit(2); if (!t) { bb = bn = 0; const l = s[p] | s[p + 1] << 8; p += 4; out.set(s.subarray(p, p + l), o); o += l; p += l; continue; } let hl, hd; if (t === 1) { const L = new Uint8Array(288).fill(8); L.fill(9, 144, 256); L.fill(7, 256, 280); hl = agac(L); hd = agac(new Uint8Array(30).fill(5)); } else { const a = bit(5) + 257, b = bit(5) + 1, c = bit(4) + 4, K = new Uint8Array(19); for (let i = 0; i < c; i++) K[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bit(3); const hk = agac(K), L = new Uint8Array(a + b); for (let i = 0; i < a + b;) { const y = oku(hk); if (y < 16) L[i++] = y; else { const v = y === 16 ? L[i - 1] : 0; let r = y === 16 ? 3 + bit(2) : y === 17 ? 3 + bit(3) : 11 + bit(7); while (r--) L[i++] = v; } } hl = agac(L.subarray(0, a)); hd = agac(L.subarray(a)); }
    for (; ;) { let y = oku(hl); if (y < 256) out[o++] = y; else if (y === 256) break; else { y -= 257; const l = LB[y] + bit(LE[y]), d = oku(hd), u = DB[d] + bit(DE[d]); for (let i = 0; i < l; i++, o++) out[o] = out[o - u]; } } }
  return out;
}
const coz = async s => { const u = ikili(s); if (globalThis.DecompressionStream) try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { } return ac(u); };
const resim = async s => { const u = ikili(s), b = new Blob([u], { type: 'image/webp' }); if (globalThis.createImageBitmap) try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { try { return await createImageBitmap(b); } catch { } } const i = new Image(); i.src = 'data:image/webp;base64,' + s; await i.decode(); return i; };
function agOku(h, U, uz, onceki) { // uz: 0 → A parçası (telefon ve uzak), 1 → B parçası (yalnız yakın ayrıntı)
  let p = 0; const u16 = (n, f) => { let v = 0; for (let i = 0; i < n; i++) { const z = U[p + i] | U[p + n + i] << 8; v += z & 1 ? -(z + 1 >> 1) : z >> 1; f(i, v); } p += 2 * n; }, i8 = (n, f) => { let v = 0; for (let i = 0; i < n; i++) { v = v + U[p + i] << 24 >> 24; f(i, v); } p += n; };
  return h.map((s, k) => {
    const a = uz ? s.n[1] : 0, n = (uz ? s.n[0] : s.n[1]) - a, o = uz ? onceki[k] : { ad: s.ad, m: s.m, n: s.n, P: new Float32Array(s.n[0] * 3), N: new Int8Array(s.n[0] * 4), U: new Float32Array(s.n[0] * 2), B: new Uint8Array(s.n[0] * 4), W: new Uint8Array(s.n[0] * 4), R: new Uint8Array(s.n[0]), ix: [] };
    for (let c = 0; c < 3; c++) u16(n, (i, v) => o.P[(a + i) * 3 + c] = v * s.p[3] + s.p[c]); for (let c = 0; c < 2; c++) u16(n, (i, v) => o.U[(a + i) * 2 + c] = v * s.u[2 + c] + s.u[c]); const ox = new Int8Array(n), oy = new Int8Array(n); i8(n, (i, v) => ox[i] = v); i8(n, (i, v) => oy[i] = v);
    for (let i = 0; i < n; i++) { let x = ox[i] / 127, y = oy[i] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = 127 / Math.hypot(x, y, z), j = (a + i) * 4; o.N[j] = x * l; o.N[j + 1] = y * l; o.N[j + 2] = z * l; }
    for (let c = 0; c < 4; c++) for (let i = 0; i < n; i++) o.B[(a + i) * 4 + c] = U[p++]; for (let c = 1; c < 4; c++) for (let i = 0; i < n; i++) o.W[(a + i) * 4 + c] = U[p++]; for (let i = a * 4; i < (a + n) * 4; i += 4) o.W[i] = 255 - o.W[i + 1] - o.W[i + 2] - o.W[i + 3]; for (let i = 0; i < n; i++) o.R[a + i] = U[p++];
    const idx = c => { const q = new Uint16Array(c); if (c) u16(c, (i, v) => q[i] = v); return q; }; if (uz) o.ix[0] = idx(s.i[0]); else { o.ix[2] = idx(s.i[2]); o.ix[1] = idx(s.i[1]); } return o;
  });
}
// ana iş parçacığını tutmamak için: 6 ms dolunca sıradaki işe kadar soluk verir (işler tek sıradan geçer)
let zinc = Promise.resolve(), dolu = 0; const sirada = f => zinc = zinc.catch(() => { }).then(async () => { if (performance.now() - dolu > 5) { await new Promise(r => setTimeout(r, 4)); dolu = performance.now(); } return f(); });
// parça deposu: ad → { ag, d (512), n, D (1024), sakal }
const DEPO = new Map(), BEK = new Map();
const parca = ad => { let b = BEK.get(ad); if (!b) { b = (async () => { const m = (await Y[ad]()).default, uz = ad.endsWith('b'), e = uz && await parca(ad.slice(0, -1)), o = uz ? {} : { ad }; const [g, d, n, s] = await Promise.all([m.g ? coz(m.g) : null, m.d ? resim(m.d) : null, m.n ? resim(m.n) : null, m.sakal ? resim(m.sakal) : null]); if (uz) { if (g) await sirada(() => agOku(e.h, g, 1, e.ag)); if (d) e.D = d; } else { if (g) { o.h = m.h; o.ag = await sirada(() => agOku(m.h, g, 0)); } o.d = d; o.n = n; o.sakal = s; DEPO.set(ad, o); } if (uz) DEPO.set(ad, e); return uz ? e : o; })(); b.catch(() => BEK.delete(ad)); BEK.set(ad, b); } return b; };
const TEND = [[0, 1, 2, 1], [0, 1, 0, 0]], TENK = [[[.76, .77, .82], [.76, .75, .77], [.77, .77, .8], [.45, .41, .4]], [[.77, .78, .83], [.77, .78, .82], [.64, .6, .59], [.43, .385, .37]]], AYG = [0, 1, 2, 2];
const parcalar = (o, sv) => { const c = o.cins ? 'k' : 'm', L = [c, `t-${c}${TEND[o.cins][o.ten]}`, `${c}-c${o.kiyafet}`, `${c}-a${AYG[o.ayakkabi]}`, 'a' + (o.ayakkabi + 1), `${c}-h${o.sac}`]; return sv ? L : L.concat(L.filter(a => Y[a + 'b']).map(a => a + 'b')); };
// yukle: parçalar iner, dokular ekran kartına gider, gölgelendirici derlenir; bitince new Beden / set anında ve takılmadan olur
const HAZ = new Map(), BKL = new Map(), anh = (o, sv) => 'Y' + gorYaz(o) + sv; let RT1;
export function yukle(kod, sv = 0) { const o = gorOku(kod), k = anh(o, sv); if (hazir(kod, sv)) return Promise.resolve(true); let p = BKL.get(k); if (!p) { p = Promise.all(parcalar(o, sv).map(parca)).then(() => hazirla(o, sv, k)).finally(() => BKL.delete(k)); BKL.set(k, p); } return p; }
export const hazir = (kod, sv = 0) => !!ORT.get(anh(gorOku(kod), sv))?.v.userData.tamam;
async function hazirla(o, sv, k) {
  const G = await sirada(() => al(k, () => geo(o, sv))), M = await sirada(() => malzemeler(o, sv)), mt = M.map(m => m[1]), u = globalThis.__ufuk, Rn = u?.R;
  if (Rn?.initTexture) try { for (const m of mt) for (const t of [m.map, m.normalMap]) if (t && !t.userData.yuk) await sirada(() => { t.userData.yuk = 1; Rn.initTexture(t); }); if (mt.some(m => !m.userData.der)) { const g = new THREE.SkinnedMesh(G, mt), e = Rn.getRenderTarget(); g.bind(new THREE.Skeleton([new THREE.Bone()]), new THREE.Matrix4()); g.receiveShadow = true; Rn.setRenderTarget(RT1 ||= new THREE.WebGLRenderTarget(1, 1)); let p; try { p = Rn.compileAsync(g, u.cam, u.scene); } finally { Rn.setRenderTarget(e); } await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); mt.forEach(m => m.userData.der = 1); } } catch (e) { console.warn('insan ön hazırlık', e); }
  G.userData.tamam = 1; HAZ.set(k, [k, ...M.map(m => m[0])]); if (HAZ.size > 5) { const [a, b] = HAZ.entries().next().value; HAZ.delete(a); b.forEach(birak); } return true; // son 5 görünüş elde tutulur
}

// ---------- malzemeler ----------
const ORT = new Map(); // anahtar → { v, n }: aynı görünüşü paylaşanlar tek doku / geometri kullanır
const al = (k, f) => { let e = ORT.get(k); if (!e) ORT.set(k, e = { v: f(), n: 0 }); e.n++; return e.v; }, birak = k => { const e = ORT.get(k); if (e && !--e.n) { ORT.delete(k); e.v.map?.dispose(); e.v.normalMap?.dispose(); e.v.dispose(); } };
const dok = (im, lin, an = 4) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
const FIZ = THREE.ShaderChunk.lights_physical_pars_fragment;
const geceK = (sh, k = 1) => { if (!sh.fragmentShader.includes('uniform float uNight;')) sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>\n{float yk=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.8,.56)*uNight*${k > 1 ? .13 : .1}*(.55+.45*yk);}`); if (k > 1) rep(sh, 'fragmentShader', '#include <opaque_fragment>', `{float g=dot(outgoingLight,vec3(.2126,.7152,.0722));outgoingLight=mix(outgoingLight,g*vec3(1.24,.965,.78),mix(.52,.1,smoothstep(.06,.55,g))${k > 2 ? '*step(vMapUv.x,.40625)' : ''});}\n#include <opaque_fragment>`); }; // gece sokak ışığı payı; tende ayrıca koyu yerler turuncuya kaçmaz (film eğrisi doygunlaştırıyor)
const giyK = sh => geceK(sh), tenK = sh => { geceK(sh, 1.3); rep(sh, 'fragmentShader', '#include <lights_physical_pars_fragment>', FIZ.replace('reflectedLight.directDiffuse += irradiance *', 'vec3 sar=vec3(.07,.045,.036);reflectedLight.directDiffuse+=clamp((dot(geometryNormal,directLight.direction)+sar)/(1.+sar),0.,1.)*directLight.color*')); rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vMapUv.x>.5547&&vMapUv.x<.664&&vMapUv.y>.8906){roughnessFactor=.16;float eg=dot(diffuseColor.rgb,vec3(.3,.6,.1)),ed=smoothstep(.12,.45,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001));diffuseColor.rgb=mix(diffuseColor.rgb,eg*vec3(1.5,1.02,.62)*1.25,ed*.75);}'); };
const tenU = sh => geceK(sh, 2.001);
const sacK = sh => { geceK(sh); rep(sh, 'fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.45;material.specularF90=.35;'); rep(sh, 'fragmentShader', '#include <map_fragment>', '#include <map_fragment>\n{vec2 q=vMapUv*vec2(textureSize(map,0));vec2 a=dFdx(q),b=dFdy(q);diffuseColor.a*=1.+.22*max(0.,.5*log2(max(dot(a,a),dot(b,b))+1e-6));}'); };
const mlz = (o, fn, k) => { const m = std({ metalness: 0, vertexColors: true, ...o }, fn, k); m.color.setRGB(2, 2, 2); return m; };
const TBOY = 1024;
function tenRes(o, sv) { const t = DEPO.get(`t-${o.cins ? 'k' : 'm'}${TEND[o.cins][o.ten]}`), im = !sv && t.D || t.d; const s = DEPO.get(o.cins ? 'k' : 'm').sakal, W = im.width, w = W * 560 / TBOY; return canvas(W, W, g => { const c = lin(SECENEK.sacRenk[o.sacRenk][1]).map(v => Math.round(255 * Math.pow(v * .55 + .006, 1 / 2.2))); g.drawImage(im, 0, 0, W, W); const yum = (x, a) => { const k = canvas(280, 512, h => { h.drawImage(s, -x, 0); const d = h.getImageData(0, 0, 280, 512), q = d.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = Math.min(255, q[i] * a * 1.3); q[i] = c[0]; q[i + 1] = c[1]; q[i + 2] = c[2]; } h.putImageData(d, 0, 0); }), kc = canvas(47, 85, h => { h.imageSmoothingQuality = 'high'; h.drawImage(k, 0, 0, 47, 85); }); g.imageSmoothingQuality = 'high'; g.drawImage(kc, 0, 0, w, W); }; const ort = (x, a, m) => g.drawImage(canvas(280, 512, h => { h.drawImage(s, -x, 0); const d = h.getImageData(0, 0, 280, 512), q = d.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = q[i] * a; q[i] = c[0] * m; q[i + 1] = c[1] * m; q[i + 2] = c[2] * m; } h.putImageData(d, 0, 0); }), 0, 0, w, W); if (o.sac) yum(280, .8); ort(280, o.sac ? .85 : .72, 1); if (!o.cins && o.yuz) ort(0, o.yuz === 1 ? .5 : .86, 1); }); }
const lin = h => [1, 3, 5].map(i => { const s = parseInt(h.slice(i, i + 2), 16) / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
const HED = .5, CORAP = lin('#3a3c42'), CORAPK = lin('#26262b');
function boyalar(o) { const g = lin(SECENEK.kiyafetRenk[o.kiyafetRenk][1]).map(v => v / HED), s = lin(SECENEK.sacRenk[o.sacRenk][1]).map(v => v / .38), t = TENK[o.cins][o.ten], etek = o.cins && o.kiyafet === 2; return [[1, 1, 1], g, (etek ? CORAPK : CORAP).map(v => v / .52), CORAPK.map(v => v / .5), t, t, s, [.12, .1, .09], s.map((v, i) => v * .72 + [.16, .1, .07][i])].map(c => c.map(v => Math.min(65535, Math.max(0, v / 2 * 65535)) | 0)); }
// ---------- geometri: parçalar tek ağda, malzeme başına bir grup ----------
const SIRA = ['ten', 'giysi', 'ayakkabi', 'sac'];
function geo(o, sv) {
  const c = o.cins ? 'k' : 'm', L = [c, `${c}-c${o.kiyafet}`, `${c}-a${AYG[o.ayakkabi]}`, `${c}-h${o.sac}`].flatMap(a => DEPO.get(a).ag || []).filter(a => a.ix[sv]?.length), bo = boyalar(o), say = a => a.n[sv]; let n = 0, m = 0; for (const a of L) { n += say(a); m += a.ix[sv].length; }
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), Uv = new Float32Array(n * 2), C = new Uint16Array(n * 4), B = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint16Array(m), G = new THREE.BufferGeometry(); let v = 0, i = 0, mi = 0;
  const yer = sv < 2 ? null : { ten: [0, 0, 208 / 512, 1], giysi: [208 / 512, 0, 240 / 512, 1], ayakkabi: [448 / 512, 0, 64 / 512, .5] };
  for (const g of SIRA) { const i0 = i; for (const a of L) if (a.m === g) { const k = say(a), q = a.ix[sv], y = yer?.[g]; P.set(a.P.subarray(0, k * 3), v * 3); if (sv === 2 && g === 'giysi' && a.ad !== 'ek') for (let j = 0; j < k; j++) for (let c = 0; c < 3; c++) P[(v + j) * 3 + c] += a.N[j * 4 + c] / 127 * .007; /* uzak ağda ten kumaştan taşmasın */ N.set(a.N.subarray(0, k * 4), v * 4); B.set(a.B.subarray(0, k * 4), v * 4); W.set(a.W.subarray(0, k * 4), v * 4); if (y) for (let j = 0; j < k; j++) { Uv[(v + j) * 2] = y[0] + a.U[j * 2] * y[2]; Uv[(v + j) * 2 + 1] = y[1] + a.U[j * 2 + 1] * y[3]; } else Uv.set(a.U.subarray(0, k * 2), v * 2); for (let j = 0; j < k; j++) { const b = bo[a.R[j]], h = (v + j) * 4; C[h] = b[0]; C[h + 1] = b[1]; C[h + 2] = b[2]; C[h + 3] = 65535; } for (let j = 0; j < q.length; j++) I[i++] = q[j] + v; v += k; } if (sv < 2 || g === 'sac' || g === 'ayakkabi') { const b = sv < 2 || g === 'sac' ? i0 : 0; if (i > b) G.addGroup(b, i - b, mi); mi++; } }
  const A = (ad, d, k, z) => G.setAttribute(ad, new THREE.BufferAttribute(d, k, z)); A('position', P, 3); A('normal', N, 4, true); A('uv', Uv, 2); A('color', C, 4, true); A('skinIndex', B, 4); A('skinWeight', W, 4, true); G.setIndex(new THREE.BufferAttribute(I, 1)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7); G.userData.ucgen = m / 3; return G;
}
function malzemeler(o, sv) { // → [[anahtar, malzeme]..]
  const c = o.cins ? 'k' : 'm', tk = `${c}${TEND[o.cins][o.ten]}` + `s${o.yuz}${o.sacRenk}${o.sac ? 1 : 0}`, D = a => DEPO.get(a), L = [], ek = (k, f) => L.push([k + sv, al(k + sv, f)]), an = sv ? 2 : 6, gd = D(`${c}-c${o.kiyafet}`), sd = D(`${c}-h${o.sac}`), ad = D('a' + (o.ayakkabi + 1));
  if (sv === 2) ek('B' + tk + o.kiyafet + o.ayakkabi, () => mlz({ roughness: .78, map: dok(canvas(512, 256, g => { g.imageSmoothingQuality = 'high'; g.drawImage(tenRes(o, 2), 0, 0, 208, 256); g.drawImage(gd.d, 208, 0, 240, 256); g.drawImage(ad.d, 448, 0, 64, 128); }), 0, 1) }, tenU, 'insanUzak'));
  else { ek('T' + tk, () => mlz({ map: dok(tenRes(o, sv), 0, an), roughness: .56 }, tenK, 'insanTen')); ek('G' + c + o.kiyafet, () => mlz({ map: dok(!sv && gd.D || gd.d, 0, an), normalMap: dok(gd.n, 1, an), normalScale: new THREE.Vector2(1, -1), roughness: .86, side: THREE.DoubleSide }, giyK, 'insanGiysi')); ek('A' + o.ayakkabi, () => mlz({ map: dok(ad.d, 0, an), roughness: o.ayakkabi < 2 ? .5 : .72 }, giyK, 'insanGiysi')); }
  ek('S' + c + o.sac, () => mlz({ map: dok(!sv && sd.D || sd.d, 0, an), alphaTest: .42, alphaToCoverage: !sv, side: THREE.DoubleSide, roughness: .68 }, sacK, 'insanSac')); return L;
}
const BOS = new THREE.BufferGeometry(); BOS.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); BOS.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); BOS.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(12), 4, true)); BOS.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7);
export class Beden {
  constructor(scene, kod = VARSAY, seviye = 0) {
    this.sv = seviye; this.b = KEMIK.map(() => new THREE.Bone()); this.g = new THREE.SkinnedMesh(BOS, new THREE.MeshBasicMaterial({ visible: false })); const Z = ISK.m.z; Z.forEach(([a], i) => { if (a >= 0) this.b[a].add(this.b[i]); });
    this.g.add(this.b[0]); this.kisi = {}; this.ters = KEMIK.map(() => new THREE.Matrix4()); this.cins = -1; this.iskeletKur(gorOku(kod).cins); this.g.bind(new THREE.Skeleton(this.b, this.ters), new THREE.Matrix4()); this.g.boundingSphere = BOS.boundingSphere; this.g.castShadow = this.g.receiveShadow = true; this.kul = []; this.no = 0; this.hazir = false; scene?.add(this.g); this.soz = this.set(kod);
  }
  iskeletKur(c) { if (c === this.cins) return; this.cins = c; const D = ISK[c ? 'k' : 'm'], Z = D.z; Z.forEach(([a, x, y, z], i) => { const p = a < 0 ? [0, 0, 0, 0] : Z[a]; this.b[i].position.set(x - p[1], y - p[2], z - p[3]); const t = D.b[i]; this.ters[i].set(...t, 0, 0, 0, 1); }); Object.assign(this.kisi, { cins: c, boy: D.boy, L1: Z[20][2] - Z[21][2], L2: Z[21][2] - Z[22][2], ayakH: Z[22][2], kok: Z[0][2], kalca: Z[0][2] - Z[20][2], ayakX: Z[20][1] }); }
  // görünüşü değiştir; veri yoksa önce yükler (o ana dek eski görünüş kalır)
  set(kod, seviye = this.sv) { const no = ++this.no, o = gorOku(kod), k = gorYaz(o); if (this.hazir && k === this.kod && seviye === this.sv) return Promise.resolve(true); this.kod = k; this.sv = seviye; if (hazir(k, seviye)) { this.kur(o, seviye); return Promise.resolve(true); } return yukle(k, seviye).then(() => { if (no !== this.no || this.bitti) return false; this.kur(o, seviye); return true; }).catch(e => { console.warn('insan verisi yüklenemedi', e); return false; }); }
  kur(o, sv) { const gk = anh(o, sv), G = al(gk, () => geo(o, sv)), M = malzemeler(o, sv), es = this.kul; this.g.geometry = G; this.g.material = M.map(m => m[1]); this.kul = [gk, ...M.map(m => m[0])]; es.forEach(birak); this.iskeletKur(o.cins); this.hazir = true; this.ucgen = G.userData.ucgen; this.degisti?.(this); }
  gor(v) { this.g.visible = !!v; }
  sil() { this.bitti = true; this.kul.forEach(birak); this.kul = []; this.g.removeFromParent(); this.g.skeleton.dispose(); }
}
