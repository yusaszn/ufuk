// Ortak gölgelendirici parçaları, doku üretimi, gökyüzü, ışık ve son-işleme
import * as THREE from '../lib/three.module.min.js';
CanvasRenderingContext2D.prototype.roundRect ||= function (x, y, w, h, r) { const q = Array.isArray(r) ? r : [r, r, r, r]; this.moveTo(x + q[0], y); this.arcTo(x + w, y, x + w, y + h, q[1] ?? q[0]); this.arcTo(x + w, y + h, x, y + h, q[2] ?? q[0]); this.arcTo(x, y + h, x, y, q[3] ?? q[0]); this.arcTo(x, y, x + w, y, q[0]); this.closePath(); }; // eski Safari
import { Noise, rng, clamp, lerp, smooth } from './util.js'; import { AKIS } from './akis.js'; import { GI, GU, giEk, islat } from './gece-isik.js';
export { THREE, GI, giEk };

const v3 = (a, b, c) => new THREE.Vector3(a, b, c);
export const U = { uTime: { value: 0 }, uSunDir: { value: v3(.4, .5, .3) }, uSunCol: { value: v3(1, 1, 1) }, uTop: { value: v3(.1, .3, .6) }, uHor: { value: v3(.6, .7, .9) }, uFogSun: { value: v3(1, .8, .5) }, uNight: { value: 0 }, uWet: { value: 0 }, uNoise: { value: null }, uCloud: { value: .5 }, uDisc: { value: 1 }, uGround: { value: v3(.2, .2, .15) }, uCar: { value: v3(0, 0, 0) } };
 Object.assign(U, GU); // gece ışık haritası bütün malzemelerde
THREE.Material.prototype.onBeforeCompile = function (sh) { for (const n in U) sh.uniforms[n] ??= U[n]; giEk(sh, this.name); }; // patch() görmeyen ham malzemeler de ışık alır

const C = THREE.ShaderChunk;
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
C.fog_pars_vertex = `#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif`;
C.fog_vertex = `#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vFogV;uniform vec3 fogColor;uniform float fogDensity;
#ifndef SKYU
uniform vec3 uFogSun;uniform vec3 uSunDir;
#endif
vec3 applyFog(vec3 c){float fd=length(vFogV);vec3 fw=(vec4(vFogV,0.)*viewMatrix).xyz/max(fd,.01);float k=fw.y*fd*.0032;float hf=exp(-max(cameraPosition.y,0.)*.0032)*(abs(k)>.001?(1.-exp(-k))/k:1.);
vec3 f3=1.-exp(-pow(fogDensity*(fd<1400.?fd:1400.+(fd-1400.)*mix(.3,1.,smoothstep(.0005,.001,fogDensity)))*min(hf,1.6),1.3)*vec3(.84,1.,1.24));vec3 fc=mix(fogColor,uFogSun,pow(max(dot(fw,uSunDir),0.),5.)*.7);return mix(c,fc,clamp(f3,0.,1.));}\n#endif`;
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
export const SKY = `uniform vec3 uTop,uHor,uFogSun,uSunCol,uSunDir,uGround;uniform float uNight,uTime,uCloud,uDisc;uniform sampler2D uNoise;
float skTw(){return smoothstep(.36,.04,uSunDir.y)*smoothstep(-.32,-.06,uSunDir.y);}float skAz(vec3 d){return .5+.5*dot(d.xz,uSunDir.xz)/(length(d.xz)*length(uSunDir.xz)+1e-4);}
vec3 skyBase(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSunDir),0.),tw=skTw(),az=skAz(d);vec3 c=mix(uHor,uTop,1.-pow(1.-y,3.2));c=mix(c,uFogSun,tw*az*az*az*exp(-y*mix(12.,5.,smoothstep(-.2,.04,uSunDir.y)))*.8);float vb=(y-.17)/.11;c+=vec3(.05,.022,.026)*(tw*(1.-az)*exp(-vb*vb)*smoothstep(-.2,-.02,uSunDir.y));c=mix(c,uFogSun,pow(s,5.)*.75*pow(1.-y,4.)*(1.-.5*tw));c+=uFogSun*(pow(s,48.)*.35+pow(s,400.)*.8)*step(-.12,uSunDir.y);return c;}
vec3 skyFull(vec3 d){vec3 c=skyBase(d);float s=dot(d,uSunDir);
float nd=smoothstep(.6,1.,uNight);if(nd>.01&&d.y>0.){vec3 q=d*190.;vec3 id=floor(q);float h=fract(sin(dot(id,vec3(12.9,78.2,37.7)))*43758.5);vec3 f=fract(q)-.5;c+=nd*smoothstep(.95,.5,uCloud)*step(.9965,h)*smoothstep(.45,.0,length(f))*(1.4+sin(uTime*2.+h*900.))*.9*smoothstep(0.,.25,d.y);
vec3 md=normalize(vec3(-.45,.55,-.6));float m=dot(d,md);c+=uNight*(smoothstep(.99965,.9998,m)*vec3(2.2,2.3,2.5)+pow(max(m,0.),300.)*vec3(.12,.15,.22));}
if(d.y>.015){vec2 p=d.xz/(d.y+.14)*.115;vec2 w=vec2(uTime*.0011,uTime*.0004);float n=texture2D(uNoise,p+w).r*.66+texture2D(uNoise,p*2.7-w*1.4).g*.34;float n2=texture2D(uNoise,p+w+uSunDir.xz*.022).r*.66+texture2D(uNoise,p*2.7-w*1.4+uSunDir.xz*.03).g*.34;
float dn=smoothstep(.62-uCloud*.32,.86-uCloud*.2,n);float li=clamp(.55+(n-n2)*5.,0.,1.);vec3 sh=mix(uHor*.62,uTop,.35)*.95;vec3 lt=uHor*.7+uSunCol*.24+uFogSun*pow(max(s,0.),6.)*.8;{float tw=skTw(),az=skAz(d),al=smoothstep(-.17,-.03,uSunDir.y);lt=mix(lt,mix(uTop*.7+uHor*.42,uFogSun*(.26+.6*az*az)+uHor*.34,al),tw*.85);sh=mix(sh,uTop*.62+uHor*.28,tw*.7);li=mix(li,clamp(.42+(n-n2)*7.,0.,1.),tw);vec3 sg=vec3(.0125,.0105,.0095)*uNight;sh+=sg;lt+=sg*1.5;}c=mix(c,mix(sh,lt,li),dn*smoothstep(.015,.16,d.y)*.93);c+=uSunCol*uDisc*smoothstep(.99985,.99994,s)*22.*(1.-dn);}
else c+=uSunCol*uDisc*smoothstep(.99985,.99994,s)*22.*step(0.,d.y);
return c;}`;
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
c-=uFogSun*(pow(max(dot(d,uSunDir),0.),400.)*.8+pow(max(dot(d,uSunDir),0.),48.)*.2)*step(-.12,uSunDir.y)*step(0.,d.y);c=mix(vec3(dot(c,W)),c,.52);
vec3 hz=mix(vec3(dot(uHor,W)),uHor,.6),ir=hz*.55+uTop*.3+uSunCol*up*.3;vec2 a=normalize(d.xz+1e-5);float az=atan(a.y,a.x)/6.2831853+.5,sf=.5-.5*dot(a,normalize(uSunDir.xz));
vec4 n=textureLod(uNoise,vec2(az*2.,.37),0.);float n2=textureLod(uNoise,vec2(az*5.,.71),0.).g;float h=.012+.13*smoothstep(.38,.72,n.r)+.045*n2;
vec3 bn=ir*mix(vec3(.075,.085,.062),vec3(.17,.16,.145),smoothstep(.45,.6,n.g))*(.55+.75*sf*min(up*3.,1.));bn=mix(bn,hz,.16);c=mix(bn,c,smoothstep(h-.012,h+.014,d.y));
if(d.y<0.){vec2 p=d.xz/max(-d.y,.02);float g=textureLod(uNoise,p*.045+.2,0.).r;vec3 gr=ir*(uGround*.35+.078)*(.8+.4*g)*mix(1.,.5,smoothstep(.25,.95,-d.y));c=mix(bn*.9,gr,smoothstep(.0,.045,-d.y));}
gl_FragColor=vec4(max(c,0.),1.);}`;

export class Sky {
  constructor(R, scene, Q) {
    this.R = R; this.scene = scene; U.uNoise.value = noiseTexture();
    const mk = fs => new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U, vertexShader: `varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}`, fragmentShader: fs || `varying vec3 vD;${SKY}void main(){vec3 d=normalize(vD);gl_FragColor=vec4(d.y<0.?uHor:skyFull(d),1.);}` }));
    this.dome = mk(); this.dome.frustumCulled = false; this.dome.renderOrder = -100; this.dome.onBeforeRender = () => { }; scene.add(this.dome);
    this.envScene = new THREE.Scene(); const e = mk(ENVF); e.frustumCulled = false; this.envScene.add(e); this.pm = new THREE.PMREMGenerator(R);
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.setScalar(Q.shadow); L.shadow.bias = -.0004; L.shadow.normalBias = .06; L.shadow.radius = Q.shadow >= 4096 ? 2.1 : Q.shadow >= 2048 ? 1.6 : 1.15; const c = L.shadow.camera; this.ext = Q.shadowR; c.left = c.bottom = -this.ext; c.right = c.top = this.ext; c.near = 1; c.far = 900; scene.add(L, L.target);
    scene.fog = new THREE.FogExp2(0xffffff, .00033); this.lastE = -9; this.cloud = .45; this.rain = 0;
  }
  resize(Q) { const L = this.sun; if (L.shadow.mapSize.x !== Q.shadow) { L.shadow.mapSize.setScalar(Q.shadow); L.shadow.map?.dispose(); L.shadow.map = null; } this.ext = Q.shadowR; const c = L.shadow.camera; c.left = c.bottom = -this.ext; c.right = c.top = this.ext; c.updateProjectionMatrix(); L.castShadow = Q.shadow > 0; L.shadow.radius = Q.shadow >= 4096 ? 2.1 : Q.shadow >= 2048 ? 1.6 : 1.15; }
  // saat: 0..24
  set(hour, focus, fwd) {
    const a = (hour - 6) / 12 * Math.PI, el = Math.sin(a), d = U.uSunDir.value.set(Math.cos(a) * .82, el * .92 - .02, .5).normalize(), e = d.y; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++; const A = KEYS[i], B = KEYS[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1), g = (k, o) => o.set(lerp(A[k][0], B[k][0], t), lerp(A[k][1], B[k][1], t), lerp(A[k][2], B[k][2], t));
    g(1, U.uTop.value); g(2, U.uHor.value); g(3, U.uSunCol.value); g(4, U.uFogSun.value); const n = U.uNight.value = smooth(-.01, -.21, e), rn = this.rain;
    if (rn > 0) { const gr = (o, k, m) => { const l = (o.x * .3 + o.y * .5 + o.z * .2) * m; o.lerp(new THREE.Vector3(l * .95, l, l * 1.08), k * rn); }; gr(U.uTop.value, .8, .95); gr(U.uHor.value, .75, .62); gr(U.uFogSun.value, .8, .6); U.uSunCol.value.multiplyScalar(1 - rn * .72); }
    U.uCloud.value = lerp(this.cloud, 1.25, rn); const day = smooth(-.1, .3, e); U.uGround.value.set(.115, .12, .085).multiplyScalar(day * 1.3 + .02);
    this.kis?.(this, e); const L = this.sun, sc = U.uSunCol.value, m = Math.max(sc.x, sc.y, sc.z); L.color.setRGB(sc.x / m, sc.y / m, sc.z / m); const gk = e > -.055 ? smooth(-.05, .02, e) * 1.25 : smooth(-.07, -.22, e) * 1.8; L.intensity = m * gk; // uSunCol'a dokunmadan güneş payı
    this.scene.fog.color.setRGB(U.uHor.value.x, U.uHor.value.y, U.uHor.value.z); this.scene.fog.density = lerp(.00027, .0011, rn) * (1 + .5 * smooth(.3, 0, e)) + (this.sisY || 0);
    const ld = this._l || (this._l = new THREE.Vector3()); if (e > -.055) ld.copy(d); else ld.set(-.45, .55, -.6).normalize(); ld.y = Math.max(ld.y, .075); ld.normalize();
    // gölge kamerasını metin ızgarasına oturt
    const T = L.target.position, x = this.ext * 2 / Math.max(L.shadow.mapSize.x, 1); T.set(focus.x + fwd.x * this.ext * .45, focus.y, focus.z + fwd.z * this.ext * .45); const m4 = this._m || (this._m = new THREE.Matrix4()), v = this._v || (this._v = new THREE.Vector3()); m4.lookAt(ld, v.set(0, 0, 0), THREE.Object3D.DEFAULT_UP); const inv = this._i || (this._i = new THREE.Matrix4()); inv.copy(m4).invert(); T.applyMatrix4(inv); T.x = Math.round(T.x / x) * x; T.y = Math.round(T.y / x) * x; T.applyMatrix4(m4); L.position.copy(T).addScaledVector(ld, 480); L.target.updateMatrixWorld();
    if (this.kisE || Math.abs(e - this.lastE) > .018 || Math.abs(rn - (this.lastR || 0)) > .15) { this.lastE = e; this.lastR = rn; this.kisE = 0; U.uDisc.value = 0; this.env = AKIS.cevre(this.pm, this.envScene, this.env); if (this.scene.environment !== this.env.texture) this.scene.environment = this.env.texture; U.uDisc.value = 1; }
    this.scene.environmentIntensity = lerp(1.12, 1.5, smooth(.1, -.06, e)) + (2.3 - .7 * GI.parlak) * n * n;
  }
}

// ---------- son işleme ----------
// Ortam kapanması (SAO türü): yarı çözünürlükte doğrusal derinlik -> 12 örnek sarmal -> 4x4 derinlik duyarlı bulanıklık -> son geçişte derinliğe göre büyütme
const AON = 12, LINF = `varying vec2 vUv;uniform sampler2D t;uniform vec2 nf;void main(){ivec2 z=textureSize(t,0);int k=int(float(z.y)*vUv.y/gl_FragCoord.y+.5);gl_FragColor=vec4(nf.x*nf.y/(nf.y-(nf.y-nf.x)*texelFetch(t,min(ivec2(gl_FragCoord.xy)*k,z-1),0).x));}`;
const AOF = `varying vec2 vUv;uniform sampler2D t;uniform vec2 tn,px;
vec3 P(vec2 u){float d=textureLod(t,u,0.).x;return vec3((u*2.-1.)*tn*d,-d);}
void main(){vec3 p=P(vUv);float d=-p.z;if(d>170.){gl_FragColor=vec4(1.,d,0.,1.);return;}
vec3 l=p-P(vUv-vec2(px.x,0.)),r=P(vUv+vec2(px.x,0.))-p,b=p-P(vUv-vec2(0.,px.y)),u=P(vUv+vec2(0.,px.y))-p;
vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(u.z)?b:u));
float R=.6+.035*d,R2=R*R,s=min(R/(2.*tn.y*d),.16);ivec2 q=ivec2(gl_FragCoord.xy)&3;float k=float((q.x*5+q.y*((q.x&1)==0?7:11)+q.y/2)&15)/16.,k2=float((q.x*4+q.y)&15)/16.,A=0.;
vec2 as=vec2(tn.y/tn.x,1.)*s;for(int i=0;i<${AON};i++){float a=(float(i)+.25+.75*k2)/${AON}.,an=float(i)*2.39996+k*6.28318;vec3 v=P(vUv+vec2(cos(an),sin(an))*a*as)-p;float vv=dot(v,v),vn=dot(v,n),f=max(R2-vv,0.)/R2;A+=f*f*f*max((vn-.012-.0022*d)/(vv+.012*R2),0.);}
A=max(1.-A*R*${(4.2 / AON).toFixed(4)},0.);gl_FragColor=vec4(mix(A,1.,smoothstep(70.,165.,d)),d,0.,1.);}`;
const AOB = `varying vec2 vUv;uniform sampler2D t;void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;float z=texelFetch(t,c,0).y,a=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=texelFetch(t,clamp(c+ivec2(x,y),ivec2(0),m),0).xy;float k=max(.002,1.-abs(q.y-z)/(.05*z+.06));a+=q.x*k;w+=k;}gl_FragColor=vec4(a/w,z,0.,1.);}`;
const FSV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Post {
  constructor(R, Q) {
    this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return min(c,vec3(24.));}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c/=8.;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.4,l);}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb;c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb);gl_FragColor=vec4(c/12.*k,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.lin = M(LINF, { t: { value: null }, nf: { value: new THREE.Vector2() } }); this.aom = M(AOF, { t: { value: null }, tn: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }); this.aob = M(AOB, { t: { value: null } });
    this.fin = M(`varying vec2 vUv;uniform sampler2D t,b,ao,dp;uniform float bl,sp,ex,nt,pk,tm,fl,ca,sh,ak;uniform vec2 ctr,nf;
float L(vec3 c){return dot(c,vec3(.25,.6,.15));}
float occ(){float z=nf.x*nf.y/(nf.y-(nf.y-nf.x)*texture2D(dp,vUv).x);if(z>165.)return 1.;ivec2 m=textureSize(ao,0)-1;vec2 g=vUv*vec2(m+1)-.5,f=fract(g);ivec2 i=ivec2(floor(g));float a=0.,w=0.;
for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);vec2 q=texelFetch(ao,clamp(i+o,ivec2(0),m),0).xy,e=mix(1.-f,f,vec2(o));float h=(e.x*e.y+.01)/(.02+abs(q.y-z)/z);a+=q.x*h;w+=h;}return a/w;}
void main(){vec2 d=vUv-ctr;float r=length(d*vec2(1.5,1.));vec3 c;float s=sp*smoothstep(.16,.85,r);
if(s>.004){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5);for(int i=0;i<7;i++){float k=(float(i)+j)/7.;c+=min(texture2D(t,vUv-d*s*k*.13).rgb,vec3(12.));}c/=7.;}else{c=texture2D(t,vUv).rgb;
if(sh>0.){vec2 p=1./vec2(textureSize(t,0));float l=L(c),n=.25*(L(min(texture2D(t,vUv+vec2(p.x,0.)).rgb,8.))+L(min(texture2D(t,vUv-vec2(p.x,0.)).rgb,8.))+L(min(texture2D(t,vUv+vec2(0.,p.y)).rgb,8.))+L(min(texture2D(t,vUv-vec2(0.,p.y)).rgb,8.)));c*=clamp(1.+sh*(l-n)/(l+n+.04),.9,1.2);}}
if(ak>0.){float a=occ(),l=L(c);a=1.-(1.-a)*ak*(1.-.3*smoothstep(.2,.7,l))*smoothstep(3.2,1.1,max(c.r,max(c.g,c.b)));c*=mix(vec3(a),vec3(1.),(1.-a)*.45*c/(max(c.r,max(c.g,c.b))+.02));}
c+=texture2D(b,vUv).rgb*bl;c*=ex;
c=max(c,0.);c=c/(c+.27);c=min(pow(c,vec3(mix(1.5,1.36,nt*(1.-pk))))*mix(1.05,1.02,nt*(1.-pk)),1.); // film eğrisi (gece dibi daha açık): yumuşak dip, uzun omuz
float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,mix(1.08,1.02,nt)),0.);c=mix(c,c*c*(3.-2.*c),mix(.3,.05,nt));c.gb*=1.-.5*smoothstep(.55,.85,c.r-max(c.g,c.b)); // kırmızı lambalar turuncuya kaçmasın
c*=1.-.14*smoothstep(.45,1.15,length(vUv-.5)*1.35);c+=fl;
c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(vUv+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.01;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, bl: { value: .5 }, sp: { value: 0 }, ex: { value: 1 }, nt: { value: 0 }, pk: { value: 0 }, tm: { value: 0 }, fl: { value: 0 }, ca: { value: 0 }, ctr: { value: new THREE.Vector2(.5, .46) }, ao: { value: null }, dp: { value: null }, nf: this.lin.uniforms.nf, sh: { value: 0 }, ak: { value: 0 } });
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; this.mips = []; this.set(Q);
  }
  set(Q) { this.Q = Q; this.w = 0; GI.kur(Q); this.useAO = Q.shadow >= 2048 && !Q.mobile && this.R.extensions.has('EXT_color_buffer_float'); }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.rt?.dispose(); this.mips.forEach(m => m.dispose()); this.mips = []; this.ar?.forEach(m => m.dispose()); this.ar = null;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.Q.msaa, depthBuffer: true, resolveDepthBuffer: this.useAO });
    if (this.useAO) { this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const k = h > 1700 ? 3 : 2, a = Math.ceil(w / k), b = Math.ceil(h / k), o = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, g = { ...o, type: THREE.HalfFloatType, format: THREE.RGFormat }; this.ar = [new THREE.WebGLRenderTarget(a, b, { ...o, type: THREE.FloatType, format: THREE.RedFormat }), new THREE.WebGLRenderTarget(a, b, g), new THREE.WebGLRenderTarget(a, b, g)]; }
    if (this.Q.bloom) { let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); a >>= 1; b >>= 1; } }
  }
  pass(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  render(scene, cam, o) {
    GI.ciz(this.R, cam, U.uNight.value, Post.ic); // gece ışık haritası
    const R = this.R, s = R.getDrawingBufferSize(this._s || (this._s = new THREE.Vector2())); this.size(s.x, s.y); R.setRenderTarget(this.rt); R.clear(); R.render(scene, cam); const ac = R.autoClear; R.autoClear = false; const M = this.mips; let src = this.rt; const u = this.fin.uniforms, A = this.ar;
    if (A) { const a = this.aom.uniforms, e = cam.projectionMatrix.elements; this.lin.uniforms.t.value = u.dp.value = this.rt.depthTexture; u.nf.value.set(cam.near, cam.far); this.pass(this.lin, A[0]); a.t.value = A[0].texture; a.tn.value.set(1 / e[0], 1 / e[5]); a.px.value.set(1 / A[0].width, 1 / A[0].height); this.pass(this.aom, A[1]); this.aob.uniforms.t.value = A[1].texture; this.pass(this.aob, A[2]); } else u.dp.value = null; u.ao.value = A ? A[2].texture : this.black; u.ak.value = A ? Post.ic ? .4 : .95 : 0; Post.ic = 0; u.sh.value = this.Q.mobile ? 0 : .9;
    M.forEach((m, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.pass(this.down, m); src = m; }); for (let i = M.length - 1; i > 0; i--) { this.up.uniforms.t.value = M[i].texture; this.up.uniforms.px.value.set(1 / M[i].width, 1 / M[i].height); this.up.uniforms.k.value = .85; this.pass(this.up, M[i - 1]); }
    u.t.value = this.rt.texture; u.b.value = M.length ? M[0].texture : this.black; u.bl.value = lerp(.16, .2, U.uNight.value); u.sp.value = this.Q.blur ? o.speed || 0 : 0; u.ex.value = Math.max(o.exposure || 1, 1 + .2 * smooth(.3, -.02, U.uSunDir.value.y)) * GI.goz; /* alacakaranlıkta göz hafifçe açılır */ u.nt.value = U.uNight.value; u.pk.value = GI.parlak; u.tm.value = (U.uTime.value * 7) % 1; u.fl.value = o.flash || 0; this.pass(this.fin, null); R.autoClear = ac;
  }
}
