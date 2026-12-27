// Deniz ve göl yüzeyi, ufuktaki dağlar, karşı kıyının gece ışıkları. izmit-cizim.js/suKur çağırır.
import { THREE, U, SKY } from './gfx.js';
import { rng, clamp, lerp, smooth, Noise } from './util.js';

U.uRuz ??= { value: 1 };
// Dalga dokusu (döşenir): RG eğim, B yükseklik, A köpük dantelı. Rüzgâr yönünde yoğunlaşan 54 dalganın toplamı; sinüs tablodan okunur
export function dalgaDoku(S) {
  const r = rng(41), T = new Float32Array(S); for (let i = 0; i < S; i++) T[i] = Math.sin(i / S * 6.28318); const M = S - 1, H = new Float32Array(S * S), X = new Float32Array(S * S), Y = new Float32Array(S * S);
  for (let q = 0; q < 54; q++) { const f = 2 + 34 * (q / 53) ** 1.7, a = .5 + (r() + r() - 1) * 1.5, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), k = Math.hypot(kx, ky) || 1, A = 1 / k ** 1.28, p0 = r() * S | 0, c = S >> 2; for (let y = 0, o = 0; y < S; y++) { let p = p0 + ky * y; for (let x = 0; x < S; x++, o++, p += kx) { const s = T[p & M], d = T[p + c & M] * A; H[o] += s * A; X[o] += d * kx; Y[o] += d * ky; } } }
  let e = 0, h = 0; for (let i = 0; i < S * S; i++) { e += X[i] * X[i] + Y[i] * Y[i]; h += H[i] * H[i]; } e = .19 / Math.sqrt(e / S / S / 2); h = .2 / Math.sqrt(h / S / S);
  const G = 12, N = Array.from({ length: G * G }, () => [r(), r()]), D = new Uint8Array(S * S * 4); for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { const i = o >> 2, wx = x / S * G + H[i] * h * .8, wy = y / S * G + X[i] * e * .5, cx = Math.floor(wx), cy = Math.floor(wy); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const n = N[((cy + v + G) % G) * G + (cx + u + G) % G], d = Math.hypot(cx + u + n[0] - wx, cy + v + n[1] - wy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } D[o] = clamp(X[i] * e + .5, 0, 1) * 255; D[o + 1] = clamp(Y[i] * e + .5, 0, 1) * 255; D[o + 2] = clamp(H[i] * h + .5, 0, 1) * 255; D[o + 3] = clamp(1 - (b - a) * 2.6, 0, 1) * 255; }
  const t = new THREE.DataTexture(D, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** deniz: 1 körfez, 0 göl. tD: taban yüksekliği dokusu (R her yer, G yalnız deniz). mob: ucuz sürüm */
export function denizMat(tN, tD, deniz, mob) {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, tN: { value: tN }, tD: { value: tD } },
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#define SKYU\n${SKY}\n#include <fog_pars_fragment>\nuniform sampler2D tN,tD;uniform float uWet,uRuz;varying vec3 vW;
void main(){vec2 p=vW.xz;float t=uTime,dist=length(cameraPosition-vW);vec2 hh=texture2D(tD,((p+vec2(7168.,8896.))/16.+.5)/vec2(897.,1113.)).rg;float dep=vW.y-${deniz ? 'hh.g' : 'hh.r'};if(dep<-.25)discard;
vec3 v=(cameraPosition-vW)/dist;float ru=.75+.25*uRuz;
vec4 ng=texture2D(uNoise,p*.00083+vec2(t*.0007,0.));vec2 bu=(ng.rb-.5)*46.;vec4 a=texture2D(tN,(p+bu)*.0131+vec2(t*.0125,t*.0075)),b=texture2D(tN,(vec2(p.x*.83-p.y*.56,p.x*.56+p.y*.83)+bu.yx*.6)*.047+vec2(t*.026,-t*.009));
vec2 q=(a.xy-.5)*.42+(b.xy-.5)*.62;float yk=(a.z-.5)*.9+(b.z-.5)*.5;
${mob ? '' : 'float ya=smoothstep(130.,20.,dist);if(ya>0.){q+=(texture2D(tN,vec2(p.x*.62+p.y*.78,p.y*.62-p.x*.78)*.171+vec2(-t*.05,t*.036)).xy-.5)*.62*ya;}'}
q*=mix(.6,1.25,smoothstep(.32,.68,ng.g)); // rüzgârın gezdiği koyu ve durgun açık lekeler
if(uWet>.05)q+=(texture2D(tN,p*.63+vec2(t*.71,-t*.53)).xy-.5)*uWet*.8*smoothstep(70.,10.,dist);
float at=mix(1.,.3,smoothstep(40.,900.,dist))*${deniz ? 'ru' : '.45'}*smoothstep(-.1,1.1,dep);vec3 n=normalize(vec3(-q.x*1.15*at,1.,-q.y*1.15*at));
float nv=max(dot(normalize(mix(vec3(0.,1.,0.),n,.72)),v),0.),F=.02+.98*pow(1.-nv,5.)*.74/(1.+1.1*at*at);vec3 r=reflect(-v,n);r.y=abs(r.y)*.86+.03;r=normalize(r);
vec3 rc=skyBase(r);{vec2 c=r.xz/(r.y+.14)*.115,w=vec2(t*.0011,t*.0004);float m=texture2D(uNoise,c+w).r*.66+${mob ? '.17' : 'texture2D(uNoise,c*2.7-w*1.4).g*.34'};rc=mix(rc,uHor*.72+uSunCol*.17+uFogSun*pow(max(dot(r,uSunDir),0.),6.)*.4,smoothstep(.62-uCloud*.32,.86-uCloud*.2,m)*.75*smoothstep(.02,.2,r.y));}
{float k=smoothstep(.075,.012,r.y)*smoothstep(.25,.75,abs(r.z))*smoothstep(200.,1200.,dist);rc=mix(rc,uHor*vec3(.5,.6,.66),k*.55);} // karşı kıyının koyu yansıması
rc=mix(vec3(dot(rc,vec3(.25,.55,.2))),rc,.78);
float s=max(dot(r,uSunDir),0.),up=step(-.05,uSunDir.y)*(1.-.85*uWet);float par=${mob ? 'pow(s,420.)*7.' : 'pow(s,1400.)*26.*(.35+1.3*smoothstep(.5,.62,b.z))'}+pow(s,mix(190.,70.,smoothstep(40.,900.,dist)))*1.05+pow(s,14.)*.05;
float dl=dot(uHor,vec3(.3,.5,.2))*1.12+dot(uSunCol,vec3(.055));vec3 body=mix(${deniz ? 'vec3(.088,.182,.166),vec3(.024,.072,.104)' : 'vec3(.09,.17,.12),vec3(.03,.07,.06)'},1.-exp(-max(dep,0.)*.42))*dl;
body+=vec3(.03,.13,.105)*(uSunCol*.16+uHor*.12)*max(yk+.12,0.)*pow(max(dot(-v.xz,normalize(uSunDir.xz+1e-4)),0.)*.6+.4,2.)*2.2; // tepe içinden geçen ışık
vec3 c=mix(body,rc,clamp(F,0.,1.))+uSunCol*par*up;
if(uNight>.1){vec3 md=normalize(vec3(-.45,.55,-.6));c+=uNight*(pow(max(dot(r,md),0.),260.)*.75+pow(max(dot(r,md),0.),30.)*.05)*vec3(.6,.7,.9);
float az=atan(-v.x,-v.z),l=texture2D(uNoise,vec2(az*3.1,.37)).b*.6+texture2D(uNoise,vec2(az*11.,.81)).g*.4;c+=uNight*vec3(1.,.72,.42)*smoothstep(.53,.8,l)*exp(-max(r.y-.02,0.)*13.)*F*.5*smoothstep(.2,.6,abs(v.z))*smoothstep(90.,900.,dist)*(.55+1.1*b.z);}
${deniz ? `float fo=texture2D(uNoise,p*.045+t*.006).g;if(dep<2.4&&dist<900.){float da=texture2D(tN,p*.19+q*.05+vec2(t*.008,-t*.006)).a*.62+texture2D(tN,p.yx*.47-vec2(t*.011,0.)).a*.38,f=fract(t*.115+dep*.78-fo*.9),od=smoothstep(2.1,.35,dep);
float dg=smoothstep(0.,.035,f)*exp(-f*4.6)*od,al=smoothstep(.5+.4*f,.86,da+dg*.55)*dg*1.5,ke=(1.-smoothstep(0.,.34,dep-.12-.13*sin(t*.8+fo*6.+p.x*.05)))*smoothstep(.36,.76,da+.1);
float kp=clamp(al+ke*.85,0.,1.)*(1.-smoothstep(380.,900.,dist));c=mix(c,vec3(.93,.96,.97)*dl*1.02,kp*.92);dep+=kp*.9;}
if(dist<700.&&dep>1.5){float te=smoothstep(.72,.9,a.z*.55+b.z*.52+(uRuz-1.)*.16)*smoothstep(.42,.95,texture2D(tN,p*.23+q*.1).a*.7+texture2D(tN,p.yx*.61).a*.3)*smoothstep(700.,60.,dist)*smoothstep(1.5,4.,dep);c=mix(c,vec3(.9,.94,.96)*dl,te*.5);} // açıkta beyaz tepecikler` : `{float ke=(1.-smoothstep(0.,.22,dep-.05))*smoothstep(.4,.7,texture2D(tN,p*.4).a);c=mix(c,vec3(.9)*dl,ke*.22);}`}
gl_FragColor=vec4(c,clamp(1.-exp(-max(dep,0.)*1.35)+F*.6*smoothstep(-.05,.3,dep),0.,1.)*smoothstep(-.16,.04,dep));
#include <fog_fragment>
}` });
}

// ---------- ufuktaki dağlar: gökyüzünün üstüne boyanan üç katlı silüet (tek çizim, kamerayla gezer) ----------
// Yön: +x doğu, +z güney. Güneyde Samanlı Dağları ve güneydoğuda Kartepe yüksek, kuzeyde alçak sırtlar, batıda körfezin ağzı açık.
const DAG = az => { const g = Math.cos(az), d = Math.sin(az), k = Math.exp(-(((Math.atan2(Math.sin(az - .72), Math.cos(az - .72))) / .34) ** 2)); return .012 + .062 * smooth(-.15, .75, g) + .055 * k + .017 * smooth(.1, .8, -g) + .012 * smooth(.3, .9, d) - .016 * smooth(.72, .98, -d); };
export function ufuk(scene) {
  const n = 288, nz = new Noise(71), P = [], K = [], I = []; for (let l = 0; l < 3; l++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a), b = nz.fbm(c * (2.2 + l * 1.4) + l * 9, s * (2.2 + l * 1.4) + 3, 5), w = 1 - Math.abs(nz.fbm(c * 5 + l * 4, s * 5 + 8, 4)) * 1.7, h = Math.max(.002, DAG(a) * [1, .68, .4][l] * (1 + b * .75) * (.72 + .3 * w)); P.push(s, -.05, c, s, h, c); K.push(l, 0, l, 1); if (i < n) { const o = (l * (n + 1) + i) * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, depthWrite: false, transparent: true, uniforms: U, vertexShader: 'attribute vec2 k;varying vec3 vD;varying vec2 vK;void main(){vD=position;vK=k;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;varying vec2 vK;${SKY}uniform float uWet;void main(){vec3 d=normalize(vD);vec3 h=skyBase(vec3(d.x,max(d.y,0.),d.z));float sf=max(dot(normalize(d.xz),-normalize(uSunDir.xz+1e-4)),0.);
vec4 n=texture2D(uNoise,vec2(atan(d.x,d.z)*1.9,d.y*5.+vK.x*.3));vec3 c=uHor*vec3(.44,.54,.6)+uTop*.16+uSunCol*vec3(.024,.026,.018)*(.35+sf)*(.7+.6*n.r);c=mix(c,h,.74-.17*vK.x+.12*(1.-vK.y));float a=(1.-uWet*.85)*mix(1.,.8,uNight)*smoothstep(-.004,.004,d.y);gl_FragColor=vec4(c,a);}` }));
  m.frustumCulled = false; m.renderOrder = -99; m.matrixAutoUpdate = false; m.name = 'ufuk'; scene.add(m); return m;
}

// ---------- karşı kıyının ve yamaçların gece ışıkları: evlerden seyrek örnek, yalnız uzakta görünür (tek çizim) ----------
export function uzakIsik(W, scene, mob) {
  const B = W.d.blds, r = rng(19), n0 = mob ? 2600 : 7000, ad = Math.max(1, B.length / n0), P = [], C = []; for (let q = 0; q < B.length; q += ad) { const b = B[q | 0], x = b.p[0], z = b.p[1], y = W.d.H[clamp(Math.round((z - W.z0) / 16), 0, W.d.META.nz - 1) * W.d.META.nx + clamp(Math.round((x - W.x0) / 16), 0, W.d.META.nx - 1)], u = r(), k = .5 + r() * .9; P.push(x, y + 3 + r() * Math.min(b.lv, 9) * 3, z); C.push(...(u < .5 ? [1.2, .82, .46] : u < .84 ? [1.1, 1, .8] : u < .97 ? [.8, .95, 1.15] : [1.3, .25, .15]).map(v => v * k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rk', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: 'attribute vec3 rk;varying vec3 c;uniform float uTime,uWet;void main(){vec4 m=viewMatrix*vec4(position,1.);float d=length(m.xyz),h=fract(position.x*.37+position.z*.71);c=rk*(.82+.18*sin(uTime*(1.5+h*3.)+h*40.))*smoothstep(850.,1500.,d)*exp(-d*(.00011+.0006*uWet))*.85;gl_PointSize=clamp(5200./d,1.3,3.2);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 c;uniform float uNight;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(c*max(1.-dot(p,p),0.)*smoothstep(.25,.8,uNight),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.visible = false; m.name = 'uzak ışık'; scene.add(m); return m;
}
