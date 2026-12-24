// Arazi yüzeyi, yol şeritleri, şehir zemini, su
import { THREE, U, SKY, std, patch, rep, canvas, tex, heightToNormal, fillNoise, groundTextures } from './gfx.js';
import { N, CELL, HALF, CITY, LAKE } from './world.js';
import { clamp, rng, smooth, Noise } from './util.js';

const SEG = 64, CH = (N - 1) / SEG;
export const HGLSL = `uniform sampler2D tH;float hAt(vec2 p){vec2 g=clamp((p+${HALF}.)/${CELL}.,vec2(0.),vec2(${N - 1}.-.002));ivec2 i=ivec2(g);vec2 f=g-vec2(i);float b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r;float r_;if(f.x+f.y<1.){float a=texelFetch(tH,i,0).r;r_=a+(b-a)*f.x+(c-a)*f.y;}else{float d=texelFetch(tH,i+1,0).r;r_=d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}return r_;}`;
export const DUV = `((P+${HALF}.)/${CELL}.+.5)/${N}.`;

export function buildTerrain(W, scene, Q) {
  const G = groundTextures(Q.gtex), tD = new THREE.DataTexture(W.data, N, N); tD.minFilter = tD.magFilter = THREE.LinearFilter; tD.needsUpdate = true;
  const tH = new THREE.DataTexture(W.H, N, N, THREE.RedFormat, THREE.FloatType); tH.needsUpdate = true;
  const mat = std({ roughness: .96, metalness: 0 }, sh => {
    Object.assign(sh.uniforms, { tG: { value: G.map }, tGN: { value: G.nrm }, tData: { value: tD } });
    rep(sh, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vWP,vWN;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;vWN=normal;');
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>
varying vec3 vWP,vWN;uniform sampler2DArray tG,tGN;uniform sampler2D tData,uNoise;uniform float uWet;vec3 gN;float gR;
#define TG(t,p,sc,L) textureGrad(t,vec3((p)*(sc),L),dFdx(p)*(sc),dFdy(p)*(sc))`);
    rep(sh, 'fragmentShader', '#include <map_fragment>', `{vec3 wn=normalize(vWN);vec2 P=vWP.xz;vec4 dt=texture2D(tData,${DUV});vec4 nA=texture2D(uNoise,P*.0047),nB=texture2D(uNoise,P*.029);float sl=1.-wn.y,dist=length(vWP-cameraPosition),near=1.-smoothstep(40.,190.,dist);
float dry=smoothstep(560.,1080.,P.x+(nA.r-.5)*260.)*smoothstep(-720.,-250.,P.y)*smoothstep(1260.,900.,P.y);
float wr=smoothstep(.1,.22,sl+(nB.r-.5)*.12),ws=smoothstep(255.,292.,vWP.y+(nA.g-.5)*55.+(nB.g-.5)*22.)*(1.-smoothstep(.2,.36,sl)),wa=smoothstep(.25,.7,dt.b+(nB.g-.5)*.4),wd=clamp(smoothstep(.12,.75,dt.r+(nB.b-.5)*.55)+smoothstep(.66,.86,nA.b*.75+nB.r*.25+dry*.1)*.55+dt.g*.16,0.,1.);
vec2 p2=P.yx*.27+.4;
#define LAY(L,sc) mix(TG(tG,P,sc,L),TG(tG,p2,sc,L),.4)
vec4 c=LAY(0.,.23);c.rgb*=mix(vec3(1.),vec3(.7,.74,.62),dt.g);c.rgb=mix(c.rgb,dot(c.rgb,vec3(.33))*vec3(1.95,1.5,.78),clamp(dry*.95+smoothstep(.55,.8,nA.r)*.3,0.,1.));
vec3 n=TG(tGN,P,.23,0.).xyz;float R=.95;
#define BL(L,sc,w) if(w>.01){vec4 q=LAY(L,sc);float k=smoothstep(.28,.72,w+(q.a-c.a)*.38);c=mix(c,q,k);n=mix(n,TG(tGN,P,sc,L).xyz,k);R=mix(R,L>3.5?.62:.93,k);}
BL(1.,.31,wd)BL(3.,.2,wa)
if(wr>.01){vec2 sp=abs(wn.x)>abs(wn.z)?vWP.zy:vWP.xy;vec2 gx=dFdx(sp),gy=dFdy(sp);float st=smoothstep(.78,.6,wn.y);vec4 q=mix(LAY(2.,.085),mix(textureGrad(tG,vec3(sp*.085,2.),dFdx(vWP.xy)*.085,dFdy(vWP.zy)*.085),textureGrad(tG,vec3(sp*.021,2.),dFdx(vWP.xy)*.021,dFdy(vWP.zy)*.021),.45),st);float k=smoothstep(.3,.7,wr+(q.a-c.a)*.3);q.rgb*=mix(vec3(1.),vec3(1.28,.98,.74),dry);c=mix(c,q,k);n=mix(n,mix(TG(tGN,P,.085,2.).xyz,textureGrad(tGN,vec3(sp*.085,2.),dFdx(vWP.xy)*.085,dFdy(vWP.zy)*.085).xyz,st),k);R=mix(R,.86,k);}
BL(4.,.13,ws)
c.rgb*=(.74+.52*nA.r)*(.86+.28*nB.g);float wt=uWet*.6+smoothstep(1.1,.1,vWP.y)*.6;c.rgb*=1.-.42*min(wt,1.);R=mix(R,.45,min(wt,1.)*.7);
diffuseColor.rgb=c.rgb;gR=R;gN=vec3((n.xy*2.-1.)*(.25+.75*near)*1.15,0.);}`);
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;'); rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,-gN.y,0.)).xyz);');
  }, 'terrain');
  // LOD indeksleri
  const V = SEG + 1, idx = [0, 1, 2, 3].map(l => { const s = 1 << l, a = []; for (let j = 0; j < SEG; j += s) for (let i = 0; i < SEG; i += s) { const p = j * V + i, q = p + s, r = p + s * V, t = r + s; a.push(p, r, q, q, r, t); } const base = V * V; for (let e = 0; e < 4; e++) for (let i = 0; i < SEG; i += s) { const f = k => e === 0 ? k : e === 1 ? SEG * V + k : e === 2 ? k * V : k * V + SEG, A = f(i), B = f(i + s), c = base + e * V + i, d = c + s; a.push(A, B, c, B, d, c, A, c, B, B, c, d); } return new THREE.BufferAttribute(new Uint16Array(a), 1); });
  const chunks = [], g = new THREE.Group(); scene.add(g);
  const ry = (i, j) => { const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF; let y = W.H[k]; const rd = W.roadD[k]; if (rd < -.2) y -= .32 * (1 - smooth(-2.4, -.2, rd)); if (W.inCity(x, z, 4)) y -= .6; return y; };
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
    const nv = V * V + 4 * V, P = new Float32Array(nv * 3), Nn = new Int8Array(nv * 4); let mn = 1e9, mx = -1e9;
    const setN = (o, i, j) => { const H = W.H, a = H[j * N + Math.max(i - 1, 0)], b = H[j * N + Math.min(i + 1, N - 1)], c = H[Math.max(j - 1, 0) * N + i], d = H[Math.min(j + 1, N - 1) * N + i]; let x = (a - b) / 8, z = (c - d) / 8, l = 127 / Math.hypot(x, 1, z); Nn[o * 4] = x * l; Nn[o * 4 + 1] = l; Nn[o * 4 + 2] = z * l; };
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const o = j * V + i, gi = ci * SEG + i, gj = cj * SEG + j, y = ry(gi, gj); P[o * 3] = gi * CELL - HALF; P[o * 3 + 1] = y; P[o * 3 + 2] = gj * CELL - HALF; mn = Math.min(mn, y); mx = Math.max(mx, y); setN(o, gi, gj); }
    if (mx < -4) continue;
    for (let e = 0; e < 4; e++) for (let k = 0; k < V; k++) { const s = e === 0 ? k : e === 1 ? SEG * V + k : e === 2 ? k * V : k * V + SEG, o = V * V + e * V + k; P[o * 3] = P[s * 3]; P[o * 3 + 1] = P[s * 3 + 1] - 9; P[o * 3 + 2] = P[s * 3 + 2]; for (let q = 0; q < 3; q++) Nn[o * 4 + q] = Nn[s * 4 + q]; }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(Nn, 4, true), cx = (ci + .5) * SEG * CELL - HALF, cz = (cj + .5) * SEG * CELL - HALF, bs = new THREE.Sphere(new THREE.Vector3(cx, (mn + mx) / 2, cz), Math.hypot(181, (mx - mn) / 2 + 5));
    const geo = idx.map(ix => { const q = new THREE.BufferGeometry(); q.setAttribute('position', pa); q.setAttribute('normal', na); q.setIndex(ix); q.boundingSphere = bs; return q; }), m = new THREE.Mesh(geo[3], mat); m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); chunks.push({ m, geo, cx, cz, l: 3 });
  }
  return { mat, tH, tD, G, update(p, k) { for (const c of chunks) { const d = Math.max(Math.abs(c.cx - p.x), Math.abs(c.cz - p.z)) - 128, l = d < 190 * k ? 0 : d < 520 * k ? 1 : d < 1150 * k ? 2 : 3; if (l !== c.l) { c.l = l; c.m.geometry = c.geo[l]; } c.m.castShadow = d < 130; c.m.visible = d < Q.far; } } };
}

// ---------- yol malzemesi ----------
const nzz = new Noise(8);
export function asphaltFill(g, w, h, m = 1, tone = 1) { const r = rng(4); fillNoise(g, w, h, (u, v, x, y) => { const a = nzz.fbm(u * 4, v * 4 * m, 4, 4) * 16, n = (r() - .5) * 30, b = (58 + a + n) * tone; return [b, b * 1.005, b * 1.03]; }); g.strokeStyle = 'rgba(18,18,20,.5)'; for (let i = 0; i < 7 * m; i++) { g.lineWidth = r.r(.8, 2); let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += r.r(-14, 14); y += r.r(4, 24); g.lineTo(x, y); } g.stroke(); } }
const line = (g, x, y, w, h, c = '236,236,228') => { const r = rng(x * 7 + y); g.fillStyle = `rgba(${c},.88)`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(60,60,62,.55)'; for (let i = 0; i < w * h / 55; i++) g.fillRect(x + r() * w, y + r() * h, r() * 2.2, r() * 2.6); };
export function wetPatch(o, k) { return std(o, sh => { rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nuniform float uWet;uniform sampler2D uNoise;varying vec3 vWQ;'); rep(sh, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vWQ;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvWQ=(modelMatrix*vec4(position,1.)).xyz;'); rep(sh, 'fragmentShader', '#include <map_fragment>', '#include <map_fragment>\nfloat mv=texture2D(uNoise,vWQ.xz*.013).r;diffuseColor.rgb*=.8+.42*mv;float pud=uWet*smoothstep(.42,.62,mv+uWet*.12);diffuseColor.rgb*=1.-.45*uWet;'); rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,uWet*.8);roughnessFactor=mix(roughnessFactor,.04,pud);'); rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pud*.92));'); }, 'wet' + k); }

function strip(R, W, a, b) { // yol parçası geometrisi
  const dirt = R.T >= 3, cols = dirt ? [-1, -.5, 0, .5, 1] : [-1.045, -1, -.5, 0, .5, 1, 1.045], nc = cols.length, P = [], Nn = [], Uv = [], I = []; let row = 0;
  for (let i = a; i <= b; i++) { const k = R.ix(i), s = i * R.step; for (let c = 0; c < nc; c++) { const t = cols[c], o = -t * R.hw, x = R.x[k] + R.dz[k] * o, z = R.z[k] - R.dx[k] * o, sk = Math.abs(t) > 1, y = W.h(x, z) + (sk ? -.4 : .055); P.push(x, y, z); Nn.push(0, 1, 0); Uv.push(clamp(t * .5 + .5, 0, 1), s / 24); } if (i > a && !(R.hide[k] || R.hide[R.ix(i - 1)])) for (let c = 0; c < nc - 1; c++) { const p = (row - 1) * nc + c, q = p + nc; I.push(p, p + 1, q, p + 1, q + 1, q); } row++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function buildRoads(W, scene, Q) {
  const h = Q.mobile ? .5 : 1, mk = (w, H, fn, extra = {}) => { const c = canvas(w * h, H * h, g => { g.save(); fn(g, w * h, H * h, h); g.restore(); }); return wetPatch({ map: tex(c, { an: 16 }), normalMap: tex(heightToNormal(c, 1.1), { lin: 1 }), normalScale: new THREE.Vector2(.5, .5), roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra }, 'r'); };
  const wear = (g, w, H, xs, ww) => { for (const x of xs) { const G = g.createLinearGradient(x - ww, 0, x + ww, 0); G.addColorStop(0, 'rgba(20,20,22,0)'); G.addColorStop(.5, 'rgba(20,20,22,.32)'); G.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = G; g.fillRect(x - ww, 0, ww * 2, H); } };
  const M = {
    1: mk(512, 1024, (g, w, H) => { asphaltFill(g, w, H, 2); const m = w / 16; wear(g, w, H, [1.6, 3.2, 5.2, 6.8, 9.2, 10.8, 12.8, 14.4].map(x => x * m), m * .5); line(g, .35 * m, 0, .16 * m, H); line(g, 15.5 * m, 0, .16 * m, H); line(g, 7.76 * m, 0, .15 * m, H, '240,196,70'); line(g, 8.09 * m, 0, .15 * m, H, '240,196,70'); for (const x of [4.1, 11.74]) for (const y of [0, .5]) line(g, x * m, (y + .05) * H, .15 * m, H * .2); }),
    2: mk(512, 1024, (g, w, H) => { asphaltFill(g, w, H, 2, .92); const m = w / 9.2; wear(g, w, H, [1.6, 3.4, 5.8, 7.6].map(x => x * m), m * .5); line(g, .3 * m, 0, .14 * m, H); line(g, 8.76 * m, 0, .14 * m, H); for (const y of [0, .5]) line(g, 4.53 * m, (y + .06) * H, .14 * m, H * .22); }),
    3: null, 4: null,
  };
  const dirt = (al) => { const c = canvas(256, 1024, (g, w, H) => { const r = rng(6); fillNoise(g, w, H, (u, v) => { const a = nzz.fbm(u * 3, v * 12, 5, 12) * .5 + .5, n = (r() - .5) * 26, rut = Math.exp(-(((Math.abs(u - .5) - .24) / .085) ** 2)), e = Math.abs(u - .5) * 2 + nzz.fbm(u * 5, v * 20, 4, 20) * .55, mid = Math.exp(-(((u - .5) / .09) ** 2)); const b = .78 + a * .42 - rut * .2; return [138 * b + n, 108 * b + n, 74 * b + n, clamp((1 - smooth(.62, 1, e)) * (1 - mid * (.55 + a * .5) * .8) * al, 0, 1) * 255]; }); }); const t = tex(c, { an: 8 }); return std({ map: t, normalMap: tex(heightToNormal(c, 1.6), { lin: 1 }), roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, null); }; M[3] = dirt(1); M[4] = dirt(.82);
  for (const R of W.roads) for (let a = 0, e = R.closed ? R.n : R.n - 1; a < e; a += 90) { const g = strip(R, W, a, Math.min(a + 90, e)); if (!g.index.count) continue; const m = new THREE.Mesh(g, M[R.T]); m.receiveShadow = true; m.matrixAutoUpdate = false; if (R.T >= 3) m.renderOrder = 1; scene.add(m); }
  // --- şehir zemini
  const { x0, z0, p, nx, nz, y, x1, z1 } = CITY, B = { st: [[], [], []], ix: [[], [], []], wk: [[], [], []], pk: [[], [], []] };
  const quad = (b, a, n, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) { b[0].push(...a[i]); b[1].push(...n); b[2].push(...uv[i]); } }, up = [0, 1, 0], flat = (b, xa, za, xb, zb, yy, uv) => quad(b, [[xa, yy, za], [xa, yy, zb], [xb, yy, zb], [xb, yy, za]], up, uv);
  const mu = (xa, za, xb, zb, s) => [[xa / s, za / s], [xa / s, zb / s], [xb / s, zb / s], [xb / s, za / s]];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + i * p, z = z0 + j * p; flat(B.ix, x - 7, z - 7, x + 7, z + 7, y, mu(x - 7, z - 7, x + 7, z + 7, 10)); if (j < nz) flat(B.st, x - 7, z + 7, x + 7, z + p - 7, y, [[0, 0], [0, 1], [1, 1], [1, 0]]); if (i < nx) flat(B.st, x + 7, z - 7, x + p - 7, z + 7, y, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  for (const b of W.blocks) {
    const a = b.x - 45, c = b.x + 45, d = b.z - 45, e = b.z + 45, t = y + .15, K = b.kind === 'park' ? B.pk : b.kind === 'lot' ? B.ix : B.wk; const s = 3, k = 4;
    flat(B.wk, a, d, c, d + k, t, mu(a, d, c, d + k, s)); flat(B.wk, a, e - k, c, e, t, mu(a, e - k, c, e, s)); flat(B.wk, a, d + k, a + k, e - k, t, mu(a, d + k, a + k, e - k, s)); flat(B.wk, c - k, d + k, c, e - k, t, mu(c - k, d + k, c, e - k, s));
    if (b.kind === 'park') { const q = 3, m1 = b.x, m2 = b.z; flat(B.wk, m1 - q, d + k, m1 + q, e - k, t + .012, mu(m1 - q, d + k, m1 + q, e - k, s)); flat(B.wk, a + k, m2 - q, m1 - q, m2 + q, t + .012, mu(a + k, m2 - q, m1 - q, m2 + q, s)); flat(B.wk, m1 + q, m2 - q, c - k, m2 + q, t + .012, mu(m1 + q, m2 - q, c - k, m2 + q, s)); }
    flat(K, a + k, d + k, c - k, e - k, t, mu(a + k, d + k, c - k, e - k, b.kind === 'park' ? 5 : b.kind === 'lot' ? 10 : 3));
    const side = (A, C, n) => quad(B.wk, [[A[0], y, A[1]], [C[0], y, C[1]], [C[0], t, C[1]], [A[0], t, A[1]]], n, [[0, 0], [30, 0], [30, .1], [0, .1]]); side([a, e], [c, e], [0, 0, 1]); side([c, d], [a, d], [0, 0, -1]); side([a, d], [a, e], [-1, 0, 0]); side([c, e], [c, d], [1, 0, 0]);
  }
  const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b[0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b[1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b[2], 2)); return g; };
  const add = (b, m) => { const q = new THREE.Mesh(geo(b), m); q.receiveShadow = true; scene.add(q); }; const o0 = { polygonOffset: false };
  add(B.st, mk(256, 2048, (g, w, H) => { asphaltFill(g, w, H, 4, .92); const m = w / 14, n = H / 90; wear(g, w, H, [1, 2.6, 4.4, 6, 8, 9.6, 11.4, 13].map(x => x * m), m * .5); line(g, 6.8 * m, 7 * n, .13 * m, H - 14 * n, '240,196,70'); line(g, 7.07 * m, 7 * n, .13 * m, H - 14 * n, '240,196,70'); for (let q = 0; q < 9; q++) for (const x of [3.45, 10.45]) line(g, x * m, (9 + q * 8.3) * n, .13 * m, 3.4 * n); for (const e of [1.2, 85.8]) for (let q = 0; q < 14; q++) line(g, (.3 + q) * m, e * n, .5 * m, 3 * n); line(g, .2 * m, 5.6 * n, 6.4 * m, .45 * n); line(g, 7.3 * m, H - 6 * n, 6.4 * m, .45 * n); }, o0));
  add(B.ix, mk(512, 512, (g, w, H) => asphaltFill(g, w, H, 1, .92), o0));
  add(B.wk, mk(256, 256, (g, w, H) => { const r = rng(2); fillNoise(g, w, H, (u, v) => { const n = (r() - .5) * 16 + nzz.fbm(u * 4, v * 4, 4, 4) * 22, t = ((u * 3 | 0) + (v * 3 | 0)) % 2 * 7; return [136 + n + t, 132 + n + t, 125 + n + t]; }); g.strokeStyle = 'rgba(60,58,54,.75)'; g.lineWidth = 2; for (let i = 0; i <= 3; i++) { g.strokeRect(i * w / 3, -5, 0, H + 10); g.strokeRect(-5, i * H / 3, w + 10, 0); } }, o0));
  add(B.pk, std({ map: tex(canvas(256, 256, (g, w, H) => { const r = rng(7); fillNoise(g, w, H, (u, v) => { const a = nzz.fbm(u * 6, v * 6, 4, 6) * 20, n = (r() - .5) * 26; return [68 + a + n, 104 + a + n, 38 + a * .6 + n * .7]; }); })), roughness: 1 }));
}

// ---------- su ----------
export function buildWater(W, scene, tH, Q) {
  const n = canvas(256, 256, g => { const z = new Noise(33); fillNoise(g, 256, 256, (u, v) => { const a = (1 - Math.abs(z.fbm(u * 5, v * 5, 5, 5)) * 1.7) * 200; return [a, a, a]; }); }), tN = tex(heightToNormal(n, 3.4), { lin: 1 });
  const mat = new THREE.ShaderMaterial({
    transparent: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, tH: { value: tH }, tN: { value: tN }, uLv: { value: 0 } },
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#define SKYU\n${SKY}\n#include <fog_pars_fragment>\n${HGLSL}uniform sampler2D tN;uniform float uLv;varying vec3 vW;` + `
void main(){vec2 p=vW.xz;float t=uTime;float dist=length(cameraPosition-vW);vec2 q=texture2D(tN,p*.021+vec2(t*.011,t*.007)).xy+texture2D(tN,p.yx*.053-vec2(t*.017,-t*.012)).xy+texture2D(tN,p*.0063+vec2(-t*.0031,t*.004)).xy*1.2-1.6;
float at=mix(1.,.35,smoothstep(60.,900.,dist));vec3 n=normalize(vec3(q.x*.34*at,1.,q.y*.34*at));vec3 v=normalize(cameraPosition-vW);float dep=(abs(p.x)<2040.&&abs(p.y)<2040.)?vW.y-hAt(p):30.;
float F=.02+.98*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);vec3 rc=skyBase(r);float s=max(dot(r,uSunDir),0.);rc+=uSunCol*(pow(s,900.)*16.+pow(s,120.)*.7)*step(-.05,uSunDir.y);
if(uNight>.1){vec3 md=normalize(vec3(-.45,.55,-.6));rc+=uNight*pow(max(dot(r,md),0.),260.)*vec3(.6,.7,.9);}
float dl=dot(uHor,vec3(.3,.5,.2))*1.15+dot(uSunCol,vec3(.06));vec3 body=mix(vec3(.05,.34,.33),vec3(.006,.055,.1),1.-exp(-max(dep,0.)*.34))*dl;vec3 c=mix(body,rc,clamp(F,0.,1.));
float fo=texture2D(uNoise,p*.06+t*.012).g;float w=dep-.28-.26*sin(t*.8+fo*5.+p.x*.03);float foam=(1.-smoothstep(0.,.5,w))*smoothstep(.36,.62,fo)*.9+smoothstep(.16,.0,abs(dep-.75-.3*sin(t*.5+fo*3.)))*smoothstep(.45,.6,fo)*.5;c=mix(c,vec3(.95)*dl*1.1,clamp(foam,0.,1.)*step(vW.y,1.+uLv*0.+30.));
gl_FragColor=vec4(c,clamp(smoothstep(-.02,1.5,dep)*.62+.34*smoothstep(0.,.12,dep)+F*.5,0.,1.)*smoothstep(-.05,.1,dep));
#include <fog_fragment>
}` });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(18000, 18000, 24, 24).rotateX(-Math.PI / 2), mat); sea.renderOrder = 2; scene.add(sea); const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r * 1.5, 48).rotateX(-Math.PI / 2), mat); lake.position.set(LAKE.x, LAKE.y, LAKE.z); lake.renderOrder = 2; scene.add(lake); return { sea, lake };
}
