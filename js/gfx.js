// Ortak gölgelendirici parçaları, doku üretimi, gökyüzü, ışık ve son-işleme
import * as THREE from '../lib/three.module.min.js';
CanvasRenderingContext2D.prototype.roundRect ||= function (x, y, w, h, r) { const q = Array.isArray(r) ? r : [r, r, r, r]; this.moveTo(x + q[0], y); this.arcTo(x + w, y, x + w, y + h, q[1] ?? q[0]); this.arcTo(x + w, y + h, x, y + h, q[2] ?? q[0]); this.arcTo(x, y + h, x, y, q[3] ?? q[0]); this.arcTo(x, y, x + w, y, q[0]); this.closePath(); }; // eski Safari
import { Noise, rng, clamp, lerp, smooth } from './util.js'; import { AKIS } from './akis.js'; import { GI, GU, giEk, islat } from './gece-isik.js'; import { SKYG, SISF, GOLG, GOKU, GOK, HV } from './gok.js';
import { ISK } from './isik.js';
export { THREE, GI, giEk };

const v3 = (a, b, c) => new THREE.Vector3(a, b, c);
export const U = { uTime: { value: 0 }, uSunDir: { value: v3(.4, .5, .3) }, uSunCol: { value: v3(1, 1, 1) }, uTop: { value: v3(.1, .3, .6) }, uHor: { value: v3(.6, .7, .9) }, uFogSun: { value: v3(1, .8, .5) }, uNight: { value: 0 }, uWet: { value: 0 }, uNoise: { value: null }, uCloud: { value: .5 }, uDisc: { value: 1 }, uGround: { value: v3(.2, .2, .15) }, uCar: { value: v3(0, 0, 0) } };
 Object.assign(U, GOKU); Object.assign(U, GU); // gece ışık haritası bütün malzemelerde
THREE.Material.prototype.onBeforeCompile = function (sh) { for (const n in U) sh.uniforms[n] ??= U[n]; giEk(sh, this.name); }; // patch() görmeyen ham malzemeler de ışık alır

const C = THREE.ShaderChunk; ISK.bagla(U, C);
// coneCos arabanın yatışını, penumbraCos sis farı payını (eksi işaret: selektör) taşır; ikisini main.js/aimHead yazar.
// Far: yuvarlak koni yerine yeni nesil LED huzmesi. Keskin üst çizgi, geniş yatay bant, sağda hafif basamak.
C.lights_pars_begin = C.lights_pars_begin.replace('void getSpotLightInfo(', `float ledBeam(vec3 p,vec3 d,float ro,float pk){
vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,r0=normalize(cross(d,up)),u0=cross(r0,d);float z=dot(p,d);if(z<.3)return 0.;if(pk<-.97){vec3 q0=p-d*z;return pow(smoothstep(.62,0.,length(q0)/z),1.4);}
float cr=cos(ro),sr=sin(ro);vec3 u=u0*cr+r0*sr,r=r0*cr-u0*sr;float X=dot(p,r),ax=abs(X),x=X/z,y=dot(p,u)/z,w=(abs(pk)-.05)/.9,near=smoothstep(.72,.86,z);
float q=-y,on=smoothstep(-.005,.005,q),k=max(q,0.);
float edge=smoothstep(0.,.25+.27*z,.9+.45*z-ax)*near,flat_=min(z/9.,1.);
float line=exp(-k/.03),bar=.8*smoothstep(.095,.135,-y)*smoothstep(.2,.15,-y)+.5*smoothstep(.24,.32,-y)*smoothstep(.45,.35,-y);
float hi=(1.-on)*(.09*exp(min(q,0.)/.045)+.035*smoothstep(-.26,0.,q)),h2=(y-.03)/.09;
float full=step(pk,0.)*1.3*near*exp(-x*x/.05-h2*h2);
float fogl=smoothstep(0.,.15+.15*z,1.1+.8*z-ax)*near*smoothstep(-.035,-.06,y)*smoothstep(16.,6.,z)*.55*min(z/5.,1.);
return z/sqrt(z*z+49.)*mix(edge*(on*(line+(.3*exp(-k/.6)+.34*bar)*flat_)+hi)+full,fogl,w);}
void getSpotLightInfo(`).replace('float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );', 'float spotAttenuation = ledBeam( -lVector, -spotLight.direction, spotLight.coneCos * 3.20571, spotLight.penumbraCos );');
{ const a = 'getSpotLightInfo( spotLight, geometryPosition, directLight );'; if (C.lights_fragment_begin.includes(a)) C.lights_fragment_begin = C.lights_fragment_begin.replace(a, a + 'directLight.color/=1.+.03*directLight.color.g*max(dot(geometryNormal,directLight.direction),0.);'); }
{ const a = 'getDirectionalLightInfo( directionalLight, directLight );'; if (C.lights_fragment_begin.includes(a)) { C.lights_pars_begin += '\n' + GOLG + '\n'; C.lights_fragment_begin = C.lights_fragment_begin.replace(a, a + '\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color*=bulGol((vec4(geometryPosition,0.)*viewMatrix).xyz+cameraPosition);\n#endif\n'); } } // bulut gölgesi
C.fog_pars_vertex = `#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif`;
C.fog_vertex = `#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vFogV;uniform vec3 fogColor;uniform float fogDensity;uniform vec4 uSs,uSk;
#ifndef SKYU
uniform vec3 uFogSun;uniform vec3 uSunDir;
#endif
vec3 applyFog(vec3 c){float fd=length(vFogV);vec3 fw=(vec4(vFogV,0.)*viewMatrix).xyz/max(fd,.01);float k=fw.y*fd*.0032;float hf=exp(-max(cameraPosition.y,0.)*.0032)*(abs(k)>.001?(1.-exp(-k))/k:1.);
vec3 f3=1.-exp(-pow(fogDensity*(fd<1400.?fd:1400.+(fd-1400.)*mix(.3,1.,smoothstep(.0005,.001,fogDensity)))*min(hf,1.6),1.3)*vec3(.84,1.,1.24));vec3 fc=mix(fogColor,uFogSun,pow(max(dot(fw,uSunDir),0.),5.)*.7);c=mix(c,fc,clamp(f3,0.,1.));${SISF}return c;}\n#endif`;
C.fog_fragment = `#ifdef USE_FOG\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb);\n#endif`;

let pid = 0;
export function patch(m, fn, key) { m.userData.patched = 1; const k = 'p' + (key || (fn ? ++pid : 0)); m.onBeforeCompile = sh => { for (const n in U) sh.uniforms[n] = U[n]; giEk(sh, key || (m.transparent ? 'cam' : '')); if (fn) fn(sh); if (key) islat(sh, key, m.transparent); }; m.customProgramCacheKey = () => k; return m; }
export const std = (o, fn, key) => patch(new THREE.MeshStandardMaterial(o), fn, key);
export const rep = (sh, w, a, b) => { if (!sh[w].includes(a)) console.warn('shader parçası yok:', a); sh[w] = sh[w].replace(a, b); };

// ---------- doku üretimi ----------
export function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); fn && fn(g, w, h); return c; }
export function tex(c, o = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = o.lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = o.an ?? 8; t.needsUpdate = true; return t; }
export function heightToNormal(c, k = 2, wrap = true) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = canvas(w, h), g = o.getContext('2d'), im = g.createImageData(w, h), d = im.data, L = (x, y) => { if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1); } const i = (y * w + x) * 4; return (s[i] * .3 + s[i + 1] * .59 + s[i + 2] * .11) / 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (L(x - 1, y) - L(x + 1, y)) * k, dy = (L(x, y + 1) - L(x, y - 1)) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4; d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return o;
}
export function fillNoise(g, S, H, fn) { const im = g.createImageData(S, H), d = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const c = fn(x / S, y / H, x, y), i = (y * S + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] ?? 255; } g.putImageData(im, 0, 0); }
export function wrapAt(S, x, y, r, fn) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox + r > 0 && x + ox - r < S && y + oy + r > 0 && y + oy - r < S) fn(x + ox, y + oy); }
const nz = new Noise(5);
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function groundTextures(S) {
  const r = rng(3), f = (u, v, p, o = 5) => nz.fbm(u * p, v * p, o, p) * .5 + .5, k = S / 512;
  const layers = [
    canvas(S, S, g => { fillNoise(g, S, S, (u, v) => mixc([70, 80, 40], [108, 114, 60], clamp(f(u, v, 6) * 1.2 - .1, 0, 1))); g.lineCap = 'round'; for (let i = 0; i < 15000 * k; i++) { const x = r() * S, y = r() * S, a = r() * 6.28, l = r.r(4, 13) * k, t = r(); g.strokeStyle = `rgba(${56 + t * 92 | 0},${66 + t * 86 | 0},${30 + t * 46 | 0},${.3 + r() * .5})`; g.lineWidth = r.r(.7, 1.8) * k; wrapAt(S, x, y, l, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }); } }),
    canvas(S, S, g => { fillNoise(g, S, S, (u, v, x, y) => { const q = f(u, v, 5), n = (r() - .5) * 16; const c = mixc([98, 74, 50], [146, 114, 80], q); return [c[0] + n, c[1] + n, c[2] + n]; }); for (let i = 0; i < 1100; i++) { const x = r() * S, y = r() * S, R = (r() ** 3 * 9 + 1.2) * k, t = r.r(.6, 1.15); wrapAt(S, x, y, R * 1.5, (X, Y) => { g.fillStyle = 'rgba(40,28,18,.4)'; g.beginPath(); g.ellipse(X + R * .3, Y + R * .35, R, R * .8, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${142 * t | 0},${122 * t | 0},${98 * t | 0})`; g.beginPath(); g.ellipse(X, Y, R, R * .8, i, 0, 7); g.fill(); }); } }),
    canvas(S, S, g => fillNoise(g, S, S, (u, v) => { const a = f(u, v, 4, 6), b = nz.fbm(u * 6, v * 24 + a * 1.5, 5, 6) * .5 + .5, c = f(u, v, 20, 4); const t = clamp((a * .4 + b * .38 + c * .22 - .5) * 1.9 + .5, 0, 1); return mixc([62, 58, 54], [156, 148, 136], t); })),
    canvas(S, S, g => fillNoise(g, S, S, (u, v) => { const a = f(u, v, 8), w = Math.sin((v * 22 + nz.fbm(u * 4, v * 4, 3, 4) * 1.6) * 6.283) * .5 + .5, n = (r() - .5) * 12, c = mixc([186, 160, 116], [226, 204, 160], a * .7 + w * .3); return [c[0] + n, c[1] + n, c[2] + n]; })),
    canvas(S, S, g => fillNoise(g, S, S, (u, v) => { const a = f(u, v, 5), n = r() < .006 ? 14 : 0; return [214 + a * 34 + n, 224 + a * 26 + n, 236 + a * 18 + n]; })),
  ];
  const n = layers.length, A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n), ks = [2.2, 2.6, 3.6, 2.2, 1.6];
  layers.forEach((c, i) => { const a = c.getContext('2d').getImageData(0, 0, S, S).data, b = heightToNormal(c, ks[i]).getContext('2d').getImageData(0, 0, S, S).data; let mn = 255, mx = 0; for (let q = 0; q < a.length; q += 4) { const l = a[q] * .3 + a[q + 1] * .59 + a[q + 2] * .11; mn = Math.min(mn, l); mx = Math.max(mx, l); } for (let q = 0; q < a.length; q += 4) a[q + 3] = clamp(((a[q] * .3 + a[q + 1] * .59 + a[q + 2] * .11) - mn) / (mx - mn) * 255, 1, 255); A.set(a, i * S * S * 4); B.set(b, i * S * S * 4); });
  const mk = (d, cs) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = cs; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { map: mk(A, THREE.SRGBColorSpace), nrm: mk(B, THREE.NoColorSpace) };
}
export function noiseTexture() { const S = 256, n2 = new Noise(91), d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, i = (y * S + x) * 4; d[i] = clamp(n2.fbm(u * 4, v * 4, 6, 4) * .62 + .5, 0, 1) * 255; d[i + 1] = clamp(n2.fbm(u * 8 + 3, v * 8, 5, 8) * .62 + .5, 0, 1) * 255; d[i + 2] = clamp(n2.fbm(u * 16, v * 16 + 5, 4, 16) * .62 + .5, 0, 1) * 255; d[i + 3] = Math.random() * 255; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

// ---------- gökyüzü ----------
export const SKY = SKYG; // js/gok.js
const KEYS = [ // güneş yüksekliği, tepe, ufuk, güneş rengi, sis-güneş
  [-.38, [.0034, .0060, .0155], [.0135, .0180, .0310], [.11, .15, .26], [.018, .022, .036]],
  [-.24, [.0090, .0190, .0620], [.0340, .0480, .0980], [.07, .09, .17], [.10, .07, .085]],
  [-.15, [.0150, .0470, .1450], [.085, .140, .215], [.03, .03, .05], [.56, .30, .16]],
  [-.07, [.0290, .0900, .2350], [.255, .285, .31], [.30, .12, .07], [1.04, .52, .23]],
  [.00, [.050, .140, .325], [.49, .445, .40], [1.5, .58, .22], [1.45, .72, .30]],
  [.07, [.072, .190, .425], [.65, .59, .50], [2.95, 1.5, .60], [1.45, .90, .47]],
  [.20, [.085, .235, .520], [.66, .68, .66], [3.75, 2.5, 1.38], [1.2, .90, .60]],
  [.42, [.085, .25, .6], [.55, .70, .86], [4.0, 3.55, 2.95], [.85, .86, .84]],
  [1.1, [.07, .24, .62], [.52, .69, .88], [4.2, 3.95, 3.5], [.72, .78, .86]]];

// Yansıma ortamı: kaputta ve kapılarda okunan şey gökyüzü + ufuktaki koyu silüet + güneş alan zemin. Güneş ayrı ışık olduğu için burada yok.
const ENVF = `varying vec3 vD;${SKY}
void main(){vec3 d=normalize(vD),W=vec3(.3,.55,.15);float up=max(uSunDir.y,0.);vec3 c=skyFull(vec3(d.x,max(d.y,0.),d.z));
c-=uFogSun*(pow(max(dot(d,uSunDir),0.),400.)*.8+pow(max(dot(d,uSunDir),0.),48.)*.2)*step(-.12,uSunDir.y)*step(0.,d.y);c=mix(vec3(dot(c,W)),c,mix(.34,.5,smoothstep(.1,.5,uSunDir.y))*.72)*vec3(1.03,1.,.95);
vec3 hz=mix(vec3(dot(uHor,W)),uHor,.6),ir=hz*.55+uTop*.3+uSunCol*up*.3;vec2 a=normalize(d.xz+1e-5);float az=atan(a.y,a.x)/6.2831853+.5,sf=.5-.5*dot(a,normalize(uSunDir.xz));
vec4 n=textureLod(uNoise,vec2(az*2.,.37),0.);float n2=textureLod(uNoise,vec2(az*5.,.71),0.).g;float h=.012+.13*smoothstep(.38,.72,n.r)+.045*n2;
vec3 bn=ir*mix(vec3(.075,.085,.062),vec3(.17,.16,.145),smoothstep(.45,.6,n.g))*(.55+.75*sf*min(up*3.,1.));bn=mix(bn,hz,.16);c=mix(bn,c,smoothstep(h-.012,h+.014,d.y));
if(d.y<0.){vec2 p=d.xz/max(-d.y,.02);float g=textureLod(uNoise,p*.045+.2,0.).r;vec3 gr=ir*(uGround*.35+.078)*(.8+.4*g)*mix(1.,.5,smoothstep(.25,.95,-d.y));c=mix(bn*.9,gr,smoothstep(.0,.045,-d.y));}
gl_FragColor=vec4(max(c,0.),1.);}`;

export class Sky {
  constructor(R, scene, Q) {
    this.mob = !!Q.mobile || Q.shadow < 2048; this.R = R; this.scene = scene; U.uNoise.value = noiseTexture();
    const mk = fs => new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U, vertexShader: `varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}`, fragmentShader: fs || `varying vec3 vD;${SKY}void main(){vec3 d=normalize(vD);gl_FragColor=vec4(d.y<0.?uHor:skyFull(d),1.);}` }));
    this.dome = mk(); this.dome.frustumCulled = false; this.dome.renderOrder = -100; this.dome.onBeforeRender = () => { }; scene.add(this.dome);
    this.envScene = new THREE.Scene(); const e = mk(ENVF); e.frustumCulled = false; this.envScene.add(e); this.pm = new THREE.PMREMGenerator(R);
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.setScalar(Q.shadow); L.shadow.bias = -.0004; L.shadow.normalBias = .06; L.shadow.radius = Q.shadow >= 4096 ? 2.1 : Q.shadow >= 2048 ? 1.6 : 1.15; const c = L.shadow.camera; this.ext = Q.shadowR; c.left = c.bottom = -this.ext; c.right = c.top = this.ext; c.near = 1; c.far = 900; scene.add(L, L.target); this.Q0 = Q; ISK.kur(this); /* gölge kademeleri isik.js'te */
    scene.fog = new THREE.FogExp2(0xffffff, .00033); this.lastE = -9; this.cloud = .45; this.rain = 0;
  }
  resize(Q) { this.ext = Q.shadowR; ISK.boy(Q); }
  // saat: 0..24
  set(hour, focus, fwd) {
    const a = (hour - 6.1) / 12.2 * Math.PI, el = Math.sin(a) + .085, d = U.uSunDir.value.set(Math.cos(a) * .82, el * .92 - .02, .5).normalize(), e = d.y; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++; const A = KEYS[i], B = KEYS[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1), g = (k, o) => o.set(lerp(A[k][0], B[k][0], t), lerp(A[k][1], B[k][1], t), lerp(A[k][2], B[k][2], t));
    g(1, U.uTop.value); g(2, U.uHor.value); ISK.gunes(e, U.uSunCol.value); g(4, U.uFogSun.value); const n = U.uNight.value = smooth(-.01, -.21, e), rn = this.rain;
    GOK.hava(this, e, rn, U, hour); const day = smooth(-.1, .3, e); U.uGround.value.set(.115, .12, .085).multiplyScalar(day * 1.3 + .02);
    this.icte = !!(GI.icte || GI.ev); this.kis?.(this, e); GOK.sis(this, e, focus.y, U); const L = this.sun, sc = U.uSunCol.value, m = Math.max(sc.x, sc.y, sc.z); L.color.setRGB(sc.x / m, sc.y / m, sc.z / m); L.intensity = m * ISK.guc(e, sc, d); // uSunCol'a dokunmadan güneş payı
    this.scene.fog.color.setRGB(U.uHor.value.x, U.uHor.value.y, U.uHor.value.z); this.scene.fog.density = (lerp(.00027, .0009, rn) + .0016 * HV.sid * rn + .00016 * GOK.ka) * (1 + .5 * smooth(.3, 0, e)) + (this.sisY || 0);
    const ld = this._l || (this._l = new THREE.Vector3()); if (e > -.055) ld.copy(d); else ld.set(-.45, .55, -.6).normalize(); ld.y = Math.max(ld.y, .075); ld.normalize();
    // gölge kamerasını metin ızgarasına oturt
    ISK.yer(this, ld, focus, fwd);
    if (this.kisE || Math.abs(e - this.lastE) > .018 || Math.abs(rn - (this.lastR || 0)) > .15) { this.lastE = e; this.lastR = rn; this.kisE = 0; U.uDisc.value = 0; this.env = AKIS.cevre(this.pm, this.envScene, this.env); if (this.scene.environment !== this.env.texture) this.scene.environment = this.env.texture; U.uDisc.value = 1; }
    this.scene.environmentIntensity = lerp(.9, 1.5, smooth(.16, -.06, e)) + .16 * smooth(-.06, .16, e) + 1.1 * U.uSk.value.w + .3 * rn * (1 - n) + (2.3 - .7 * GI.parlak) * n * n;
  }
}

// ---------- son işleme: isik-son.js ----------
export { Post } from './isik-son.js';
