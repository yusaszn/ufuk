// Deniz ve göl yüzeyi, ufuktaki dağlar, karşı kıyının gece ışıkları. izmit-cizim.js/suKur çağırır.
import { THREE, U, SKY } from './gfx.js';
import { rng, clamp, lerp, smooth, Noise } from './util.js';
import { SU, DALGA } from './su-dalga.js';

U.uRuz ??= { value: 1 };
// Dalga dokusu (döşenir): RG eğim, B yükseklik, A köpük dantelı. Rüzgâr yönünde yoğunlaşan 54 dalganın toplamı; sinüs tablodan okunur
export function dalgaDoku(S, yar) { // yar: 16 bit (bilgisayar), yansıma basamaklanmasın
  const r = rng(41), T = new Float32Array(S); for (let i = 0; i < S; i++) T[i] = Math.sin(i / S * 6.28318); const M = S - 1, H = new Float32Array(S * S), X = new Float32Array(S * S), Y = new Float32Array(S * S);
  for (let q = 0; q < 54; q++) { const f = 2 + 25 * (q / 53) ** 1.6, a = .5 + (r() + r() - 1) * 1.5, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), k = Math.hypot(kx, ky) || 1, A = 1 / k ** 1.72, p0 = r() * S | 0, c = S >> 2; for (let y = 0, o = 0; y < S; y++) { let p = p0 + ky * y; for (let x = 0; x < S; x++, o++, p += kx) { const s = T[p & M], d = T[p + c & M] * A; H[o] += s * A; X[o] += d * kx; Y[o] += d * ky; } } }
  let e = 0, h = 0; for (let i = 0; i < S * S; i++) { e += X[i] * X[i] + Y[i] * Y[i]; h += H[i] * H[i]; } e = .19 / Math.sqrt(e / S / S / 2); h = .2 / Math.sqrt(h / S / S);
  const G = 12, N = Array.from({ length: G * G }, () => [r(), r()]), hf = THREE.DataUtils.toHalfFloat, D = yar ? new Uint16Array(S * S * 4) : new Uint8Array(S * S * 4), kd = v => yar ? hf(clamp(v, 0, 1)) : clamp(v, 0, 1) * 255; for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { const i = o >> 2, wx = x / S * G + H[i] * h * .8, wy = y / S * G + X[i] * e * .5, cx = Math.floor(wx), cy = Math.floor(wy); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const n = N[((cy + v + G) % G) * G + (cx + u + G) % G], d = Math.hypot(cx + u + n[0] - wx, cy + v + n[1] - wy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } D[o] = kd(X[i] * e + .5); D[o + 1] = kd(Y[i] * e + .5); D[o + 2] = kd(H[i] * h + .5); D[o + 3] = kd(1 - (b - a) * 2.6); }
  const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat, yar ? THREE.HalfFloatType : THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// ---------- gece ışık halkası: kameradan bakınca hangi yönde ne kadar kıyı ışığı var (1024 yön). Sudaki titrek ışık sütunları bunu okur ----------
const ISIK_ = { P: null, C: null }, IY = 1024, isD = new Uint8Array(IY * 4), isT = new THREE.DataTexture(isD, IY, 1); isT.wrapS = THREE.RepeatWrapping; isT.magFilter = isT.minFilter = THREE.LinearFilter; isT.needsUpdate = true;
const isA = new Float32Array(IY * 3); let isI = 0;
function isikHalka(c, mob) { // her karede birkaç yüz ışık; tur bitince doku yenilenir
  const { P, C } = ISIK_; if (!P || U.uNight.value < .2) return; const n = P.length / 3, son = Math.min(n, isI + (mob ? 260 : 700)); for (; isI < son; isI++) { const i = isI * 3, dx = P[i] - c.x, dz = P[i + 2] - c.z, d = Math.hypot(dx, dz); if (d < 260) continue; const u = (Math.atan2(dx, dz) / 6.28318 + 1) % 1 * IY, k = Math.min(2, 900 / d) * Math.exp(-d * .00016) * (mob ? 1.7 : 1), a = u | 0, f = u - a, w = 1 + 140 / d; for (let q = -1; q < 3; q++) { const b = ((a + q + IY) % IY) * 3, g = Math.max(0, 1 - Math.abs(q - f) / w) * k; isA[b] += C[i] * g; isA[b + 1] += C[i + 1] * g; isA[b + 2] += C[i + 2] * g; } }
  if (isI < n) return; isI = 0; for (let i = 0; i < IY; i++) for (let q = 0; q < 3; q++) { const v = isA[i * 3 + q]; isD[i * 4 + q] = 255 * v / (v + 1.6); } isA.fill(0); isT.needsUpdate = true;
}

// ---------- deniz ağı: kameranın çevresinde iç içe dört ızgara (yakında sık), dışı ufka uzanan düz etek. Hücreye oturarak kayar, dalga titremez ----------
const HUC = m => m ? 1.6 : .8, KAT = 4;
export function denizGeo(mob) {
  const c0 = HUC(mob), N = mob ? 48 : 96, h = N / 2, P = [], I = [], M = new Map(), nok = (x, z) => { const k = x.toFixed(2) + '_' + z.toFixed(2); let v = M.get(k); if (v === undefined) { M.set(k, v = P.length / 3); P.push(x, 0, z); } return v; };
  for (let l = 0; l < KAT; l++) { const c = c0 * 2 ** l, q = (i, j) => { if (l < KAT - 1) { if (Math.abs(i) === h && j & 1) j -= 1; if (Math.abs(j) === h && i & 1) i -= 1; } return nok(i * c, j * c); }; // dış kenarda tek köşeler komşu kabaya yapışır: çatlak yok
    for (let j = -h; j < h; j++) for (let i = -h; i < h; i++) { if (l && i >= -h / 2 && i < h / 2 && j >= -h / 2 && j < h / 2) continue; const a = q(i, j), b = q(i + 1, j), d = q(i, j + 1), e = q(i + 1, j + 1); if ((i + j) & 1) { if (a !== d && d !== b && a !== b) I.push(a, d, b); if (b !== d && d !== e && b !== e) I.push(b, d, e); } else { if (a !== d && d !== e && a !== e) I.push(a, d, e); if (a !== e && e !== b && a !== b) I.push(a, e, b); } } }
  const H = h * c0 * 2 ** (KAT - 1), E = [H, 700, 1600, 4200, 16000]; for (let r = 0; r < 4; r++) { const a = E[r], b = E[r + 1], n = 8, kn = [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]]; for (const [x, z, u, v] of kn) for (let i = 0; i < n; i++) { const s = i / n * 2, t = (i + 1) / n * 2, A = nok(a * (x + u * s), a * (z + v * s)), B = nok(a * (x + u * t), a * (z + v * t)), C = nok(b * (x + u * s), b * (z + v * s)), D = nok(b * (x + u * t), b * (z + v * t)); I.push(A, B, C, B, D, C); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}

/** deniz: 1 körfez, 0 göl. tD: taban yüksekliği dokusu (R her yer, G yalnız deniz). mob: ucuz sürüm (yansıma yalnız gök ve pişmiş kıyı ışığı) */
export function denizMat(tN, tD, deniz, mob) {
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, defines: mob ? {} : { YANSI: 1 }, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, tN: { value: tN }, tD: { value: tD }, tI: { value: isT }, uMrk: { value: new THREE.Vector2() }, tP: { value: null }, tZ: { value: null }, uOV: { value: new THREE.Matrix4() }, uYa: { value: new THREE.Vector4() } },
    vertexShader: `varying vec3 vW;varying vec3 vP;\n#include <fog_pars_vertex>\n${DALGA(mob ? 4 : 6)}\nuniform sampler2D tD;uniform vec2 uMrk;uniform float uTime;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=vec3(w.xz,0.);${deniz ? `w.xz+=uMrk;vP.xy=w.xz;float d=distance(w.xz,cameraPosition.xz);if(d<300.){float dep=-texture2D(tD,((w.xz+vec2(7168.,8896.))/16.+.5)/vec2(897.,1113.)).g,sg=smoothstep(.05,2.6,dep);vec4 o=dzT(w.xz,uTime,d);o.y*=sg;w.xyz+=vec3(o.x*sg,o.y+dzK(w.xz,uTime,dep)*(1.-smoothstep(90.,200.,d))*step(-3.,dep),o.z*sg);vP.z=o.w*sg;}` : ''}
vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `#define SKYU\n${SKY}\n#include <fog_pars_fragment>\n${DALGA(mob ? 4 : 6)}\nuniform sampler2D tN,tD,tI;uniform float uWet;varying vec3 vW,vP;
#ifdef YANSI
uniform sampler2D tP;uniform highp sampler2D tZ;uniform mat4 uOV;uniform vec4 uYa; // önceki karenin rengi ve derinliği; uYa: x 0 yok 1 yalnız renk 2 derinlik de, y yakın, z uzak, w renk tavanı
float lz(vec2 u){return uYa.y*uYa.z/(uYa.z-(uYa.z-uYa.y)*texture2D(tZ,u).x);}
float kn(vec2 u){vec2 k=smoothstep(vec2(0.),vec2(.07,.1),u)*smoothstep(vec2(0.),vec2(.07,.16),1.-u);return k.x*k.y;}
vec4 yansi(vec3 o,vec3 r,float dist,float sg,float j){vec4 A=uOV*vec4(o,1.),B=uOV*vec4(r,0.),c;vec2 u;
if(uYa.x>1.95&&dist<420.){float s=max(.45,dist*.022);for(int i=0;i<11;i++){c=A+B*s;if(c.w<.2)break;u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float k=c.w-lz(u);if(k>0.&&k<s*.8+.9){float a=s*.56,b=s;for(int q=0;q<5;q++){float m=(a+b)*.5;c=A+B*m;u=c.xy/c.w*.5+.5;if(c.w>lz(u))b=m;else a=m;}c=A+B*b;u=c.xy/c.w*.5+.5;vec3 T=vec3(0.);float W=0.,hv=clamp(b*sg*.9/c.w,.0015,.06);for(int q=0;q<4;q++){vec2 e=u+vec2(0.,(float(q)-1.5+(j-.5)*.8)*hv*1.3);float w=step(e.y,1.)*step(dist*.96,lz(e));T+=min(texture2D(tP,e).rgb,vec3(uYa.w))*w;W+=w;}if(W>0.)return vec4(T/W,kn(u)*min(W*.3,1.));break;}s*=1.72;}}
vec3 T=vec3(0.);float W=0.;for(int i=0;i<4;i++){c=uOV*vec4(normalize(r+vec3(0.,sg*(float(i)-1.1+j)*.55,0.)),0.);if(c.w<=.01)continue;u=c.xy/c.w*.5+.5;float w=smoothstep(-.12,.06,u.x)*smoothstep(1.12,.94,u.x)*smoothstep(0.,.1,u.y)*smoothstep(1.45,.9,u.y);if(w<=0.)continue;u=clamp(u,vec2(.004),vec2(.996,.985));if(uYa.x>1.5)w*=smoothstep(dist*1.05,dist*1.4,lz(u));else w*=.85*smoothstep(30.,120.,dist);T+=min(texture2D(tP,u).rgb,vec3(uYa.w))*w;W+=w;}
return W>0.?vec4(T/W,min(W*.27,1.)):vec4(0.);}
#endif
vec2 hlk(vec2 p,float t){vec2 c=floor(p),f=fract(p)-.5;vec3 h=fract(sin(vec3(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1)),dot(c,vec2(73.1,52.2))))*43758.5);float a=fract(t+h.x);vec2 d=f-(h.yz-.5)*.7;float l=length(d)+1e-3,x=(l-a*.42)*26.;return d/l*sin(x)*exp(-x*x*.09)*(1.-a)*(1.-a)*step(l,.5);}
void main(){vec2 p=vP.xy;float t=uTime;vec3 dv=cameraPosition-vW;float dist=length(dv);vec3 v=dv/dist;float S=uDz.x;
vec2 hh=texture2D(tD,((vW.xz+vec2(7168.,8896.))/16.+.5)/vec2(897.,1113.)).rg;float dep=vW.y-${deniz ? 'hh.g' : 'hh.r'};if(dep<-.3)discard;float fw=length(fwidth(p)),dt=9.,op=dep;
#ifdef YANSI
if(uYa.x>1.5&&dist<260.){vec4 c=uOV*vec4(vW,1.);vec2 u=c.xy/c.w*.5+.5;if(c.w>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){dt=max(lz(u)-c.w,0.);float k=smoothstep(150.,260.,dist),m=min(dep,dt*max(v.y,.04)),s=smoothstep(.25,.65,dep);op=mix(mix(m,min(dep,dt*.7),s),dep,k);dep=mix(mix(m,dep,s),dep,k);}} // gerçek su kalınlığı: iskele ayağı, kaya, tekne ve kum çizgisi
#endif
vec4 ng=texture2D(uNoise,p*.00083+vec2(t*.0007,0.));vec2 bu=(ng.rb-.5)*46.;float gk=mix(.4,1.3,smoothstep(.3,.7,ng.g))*(.42+.52*S); // rüzgârın gezdiği koyu ve durgun açık lekeler
vec4 a=texture2D(tN,(p+bu)*.0131+vec2(t*.0125,t*.0075)),b=texture2D(tN,(vec2(p.x*.83-p.y*.56,p.x*.56+p.y*.83)+bu.yx*.6)*.047+vec2(t*.026,-t*.009));
vec2 q=(a.xy-.5)*.36+(b.xy-.5)*.6;
${mob ? 'float ya=smoothstep(60.,10.,dist);if(ya>0.)q+=(texture2D(tN,vec2(p.x*.62+p.y*.78,p.y*.62-p.x*.78)*.171+vec2(-t*.05,t*.036)).xy-.5)*.55*ya;' : `float ya=smoothstep(130.,20.,dist);if(ya>0.){vec2 e=vec2(p.x*.62+p.y*.78,p.y*.62-p.x*.78);q+=(texture2D(tN,e*.171+vec2(-t*.05,t*.036)).xy-.5)*.66*ya;ya=smoothstep(26.,4.,dist);if(ya>0.)q+=(texture2D(tN,e.yx*.63+vec2(t*.11,t*.09)).xy-.5)*.5*ya;}`}
float sg=${deniz ? 'smoothstep(-.05,2.,dep)' : '.6*smoothstep(-.05,.9,dep)'};q*=gk*mix(.45,1.,sg)*${deniz ? '1.' : '.55'};${deniz ? 'vec4 bd=dzS(p,t,fw)*vec4(sg,sg,sg,sg*sg);q+=bd.xy;' : 'vec4 bd=vec4(0.);'}
if(uDz.y>.05&&dist<46.){float k=uDz.y*smoothstep(46.,8.,dist);q+=(hlk(p*1.9,t*1.3)+hlk(p.yx*3.1+7.,t*1.7)${mob ? '' : '+hlk(p*1.17+3.,t*1.1)'})*.55*k;}
float vr=.0011+bd.w+.024*gk*gk*smoothstep(.03,3.5,fw),sm=sqrt(vr);vec3 n=normalize(vec3(-q.x,1.,-q.y));
float nv=max(dot(n,v),0.);nv=sqrt(nv*nv+vr*.35);float F=.02+.98*pow(1.-min(nv,1.),5.*exp(-2.69*sm))/(1.+22.7*pow(sm,1.5));
vec3 r=reflect(-v,n);r.y=sqrt(r.y*r.y+.0012*smoothstep(260.,30.,dist))+sm*.55*(1.-nv)+.012;r=normalize(r);
vec3 rc=skyBase(r);${SKY.includes('vec4 bulOku(') ? 'vec4 bk=bulOku(r);rc=rc*(1.-bk.a)+bk.rgb;' : `{vec2 c=r.xz/(r.y+.14)*.115,w=vec2(t*.0011,t*.0004);float m=texture2D(uNoise,c+w).r*.66+${mob ? '.17' : 'texture2D(uNoise,c*2.7-w*1.4).g*.34'};rc=mix(rc,uHor*.72+uSunCol*.17+uFogSun*pow(max(dot(r,uSunDir),0.),6.)*.4,smoothstep(.62-uCloud*.32,.86-uCloud*.2,m)*.75*smoothstep(.02,.2,r.y));}`}
${deniz ? '{float k=smoothstep(.07,.015,r.y)*smoothstep(.25,.75,abs(r.z))*smoothstep(200.,1200.,dist);rc=mix(rc,uHor*vec3(.5,.6,.66),k*.55);}' : ''} // karşı kıyının koyu yansıması
rc=mix(vec3(dot(rc,vec3(.25,.55,.2))),rc,.64);float ek=1.;
#ifdef YANSI
if(uYa.x>.5&&F>.03){vec2 q2=q*mix(.33,.2,smoothstep(15.,140.,dist));vec3 r2=reflect(-v,normalize(vec3(-q2.x,1.,-q2.y)));r2.y=sqrt(r2.y*r2.y+.0042*smoothstep(220.,25.,dist))+sm*.4*(1.-nv)+.006;vec4 y=yansi(vW,normalize(r2),dist,sm+.012,b.z);y.a*=smoothstep(.028,.075,F)*.85;rc=mix(rc,y.rgb,y.a);ek=1.-y.a;}
#endif
float up=step(-.05,uSunDir.y)*(1.-.85*uWet),dl=dot(uHor,vec3(.3,.5,.2))*1.12+dot(uSunCol,vec3(.055));
// su gövdesi: kırmızı önce söner; sığda yeşilimsi, derinde koyu
vec3 body=mix(${deniz ? 'vec3(.088,.138,.104),vec3(.015,.038,.042)' : 'vec3(.075,.13,.09),vec3(.022,.05,.043)'},1.-exp(-max(dep,0.)*vec3(.95,.6,.56)))*dl;
float yk=bd.z/(.12+.16*S)+(a.z-.5)*.7+(b.z-.5)*.5;body+=vec3(.026,.085,.07)*(uSunCol*.16+uHor*.12)*max(yk*.8+.1,0.)*pow(max(dot(-v.xz,normalize(uSunDir.xz+1e-4)),0.)*.6+.4,2.)*2.; // tepe içinden geçen ışık
vec3 c=mix(body,rc,clamp(F,0.,1.));
// güneş yolu: dalga eğimlerinin dağılımı güneşi göze yansıtan eğime ne kadar yakınsa o kadar parlar
{vec3 h=normalize(v+uSunDir);vec2 z=-h.xz/max(h.y,.08)-q;float vs=vr*1.15+.0009,P=exp(-dot(z,z)/(2.*vs))/(6.283*vs),fh=.02+.98*pow(1.-max(dot(v,h),0.),5.),pr=P*fh/(4.*max(h.y*h.y*h.y*h.y,.02)*max(nv,.12));
float pl=smoothstep(.5,.66,b.z)*${mob ? '1.' : 'smoothstep(.42,.62,texture2D(tN,p*.29+vec2(t*.07,-t*.05)).z)*1.7'};c+=uSunCol*min(pr*.62,15.)*mix(.25+1.5*pl,.55+.9*pl,smoothstep(60.,500.,dist))*up*smoothstep(-.05,.02,uSunDir.y);}
if(uNight>.1){vec3 md=normalize(vec3(-.45,.55,-.6)),h=normalize(v+md);vec2 z=-h.xz/max(h.y,.08)-q;float vs=vr*1.3+.002;c+=uNight*vec3(.6,.7,.9)*min(exp(-dot(z,z)/(2.*vs))/(6.283*vs)*.0022/max(nv,.1),.9)*(1.-uCloud*.6);
vec3 L=texture2D(tI,vec2(atan(-v.x,-v.z)/6.28318+n.x*.006,.5)).rgb;L=L*1.6/(1.02-L);c+=uNight*L*exp(-max(r.y-.02,0.)*mix(13.,17.,smoothstep(60.,700.,dist)))*F*(.3+1.5*smoothstep(.42,.66,b.z*.6+a.z*.4))*.42*mix(.18,1.,ek);}
${deniz ? `float fo=texture2D(uNoise,p*.045+t*.006).g;if(dist<900.){float da=texture2D(tN,p*.27+q*.05+vec2(t*.008,-t*.006)).a*.6+texture2D(tN,p.yx*.71-vec2(t*.011,0.)).a*.4,kp=0.;
if(dep<1.7){float f=fract(t*.115+dep*.72-fo*.9),od=smoothstep(1.05,.3,dep)*(.55+.45*S),dg=smoothstep(0.,.035,f)*exp(-f*4.4)*od;kp=smoothstep(.5+.4*f,.86,da+dg*.55)*dg*1.5;
float su=.5+.5*sin(t*.92+dot(dzE(p),vec2(.047,.039)));kp+=smoothstep(.3+.12*su,.02,dep-.05)*smoothstep(.3,.72,da+.16)*.95;kp+=smoothstep(.85,.1,dep)*smoothstep(.52,.95,da+.12*su)*.5*(1.-su*.5);} // çekilen suyun bıraktığı dantel
{float cs=.5+.5*sin(t*1.7+p.x*.9+p.y*.7);kp+=smoothstep(.22+.3*cs,.0,dt)*smoothstep(.9,1.4,-hh.g)*smoothstep(.36,.78,da+.16*cs)*.7;} // iskele ayağı, kaya ve tekne dibinde çırpıntı
kp*=1.-smoothstep(380.,900.,dist);
if(dep>1.2){float te=smoothstep(.95,1.7,yk*.6+vP.z*1.6+(S-1.)*.66)*smoothstep(.25,.7,da+.12)+smoothstep(.72,.9,a.z*.55+b.z*.52+(S-1.)*.13)*smoothstep(.45,.95,da)*.7;te+=smoothstep(1.5,2.6,S)*smoothstep(.56,.8,texture2D(uNoise,vec2(p.x*.86+p.y*.5,(p.y*.86-p.x*.5)*5.)*.012+t*.002).g+.12*da)*.5;kp+=te*smoothstep(.75,1.5,S)*smoothstep(900.,60.,dist)*smoothstep(1.,2.4,dep)*.85;} // açıkta kırılan beyaz tepeler
kp=clamp(kp,0.,1.);c=mix(c,vec3(.93,.96,.97)*dl*mix(.6,1.,smoothstep(-.02,.35,uSunDir.y))*(1.+2.6*uNight),kp*.9);/* gece köpük kumdan koyu, benek benek duruyordu */op=max(op,0.)+kp*.9;}` : `{float da=texture2D(tN,p*.4).a,ke=(1.-smoothstep(0.,.22,dep-.05))*smoothstep(.4,.7,da);c=mix(c,vec3(.9)*dl,ke*.22);}`}
gl_FragColor=vec4(c,clamp(1.-exp(-max(op,0.)*1.55)+F*.75*smoothstep(-.02,.16,op),0.,1.)*smoothstep(-.02,.05,op));
#include <fog_fragment>
}` });
  m.name = deniz ? 'deniz' : 'göl'; return m;
}

// ---------- kare başına: ağı kameraya oturtur, önceki karenin rengini ve derinliğini yansıma için bağlar ----------
const PV = new THREE.Matrix4(), OV = new THREE.Matrix4(); let oRt = null, oFr = -9;
export function denizBagla(s, g, mob) {
  const M = [s.material, g.material], a = HUC(mob) * 2 ** (KAT - 1);
  const f = function (R, sc, cam) { const kare = R.info.render.frame, rt = R.getRenderTarget(), u = this.material.uniforms, c = cam.matrixWorld.elements; u.uMrk.value.set(Math.round(c[12] / a) * a, Math.round(c[14] / a) * a);
    if (!mob) { const ana = rt && rt.samples > 0 && rt.texture && !rt.isWebGLCubeRenderTarget && cam.isPerspectiveCamera; if (ana && f.kare !== kare) { f.kare = kare; OV.copy(PV); f.var = oRt === rt && kare - oFr < 60 && SU.yansi !== 0; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); oRt = rt; oFr = kare; f.w = rt.width; }
      const z = rt?.depthTexture && rt.resolveDepthBuffer !== false ? rt.depthTexture : null; u.uYa.value.set(ana && f.var ? z ? (globalThis.__ufuk?.post.Q.shadow ?? 4096) >= 4096 ? 2 : 1.9 : 1 : 0,/* 1.9: orta ayar, ışın yürütülmez */ cam.near, cam.far, U.uNight.value > .4 ? 3.4 : 2.6); u.tP.value = ana && f.var ? rt.texture : null; u.tZ.value = ana && f.var ? z : null; u.uOV.value.copy(OV); }
    this.material.uniformsNeedUpdate = true; };
  s.onBeforeRender = f; g.onBeforeRender = f; SU.isik = c => isikHalka(c, mob); SU.mat = M; return s;
}

// ---------- ufuktaki dağlar: gökyüzünün üstüne boyanan üç katlı silüet (tek çizim, kamerayla gezer) ----------
// Yön: +x doğu, +z güney. Güneyde Samanlı Dağları ve güneydoğuda Kartepe yüksek, kuzeyde alçak sırtlar, batıda körfezin ağzı açık.
const DAG = az => { const g = Math.cos(az), d = Math.sin(az), k = Math.exp(-(((Math.atan2(Math.sin(az - .72), Math.cos(az - .72))) / .34) ** 2)); return .012 + .062 * smooth(-.15, .75, g) + .055 * k + .017 * smooth(.1, .8, -g) + .012 * smooth(.3, .9, d) - .016 * smooth(.72, .98, -d); };
export function ufuk(scene) {
  const n = 288, nz = new Noise(71), P = [], K = [], I = []; for (let l = 0; l < 3; l++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a), b = nz.fbm(c * (2.2 + l * 1.4) + l * 9, s * (2.2 + l * 1.4) + 3, 5), w = 1 - Math.abs(nz.fbm(c * 5 + l * 4, s * 5 + 8, 4)) * 1.7, h = Math.max(.002, DAG(a) * [1, .68, .4][l] * (1 + b * .75) * (.72 + .3 * w)); P.push(s, -.05, c, s, h, c); K.push(l, 0, l, 1); if (i < n) { const o = (l * (n + 1) + i) * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, depthWrite: false, transparent: true, uniforms: U, vertexShader: 'attribute vec2 k;varying vec3 vD;varying vec2 vK;void main(){vD=position;vK=k;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;varying vec2 vK;${SKY}uniform float uWet;void main(){vec3 d=normalize(vD);vec3 h=skyBase(vec3(d.x,max(d.y,0.),d.z));float sf=max(dot(normalize(d.xz),-normalize(uSunDir.xz+1e-4)),0.);
vec4 n=texture2D(uNoise,vec2(atan(d.x,d.z)*1.9,d.y*5.+vK.x*.3));vec3 c=uHor*vec3(.44,.54,.6)+uTop*.16+uSunCol*vec3(.024,.026,.018)*(.35+sf)*(.7+.6*n.r);c=mix(c,h,.74-.17*vK.x+.12*(1.-vK.y));c=mix(c,vec3(dot(h,vec3(.3,.55,.15))),.9*uAy.z);float a=(1.-max(uWet*.85,uAy.z*.7))*mix(1.,.8,uNight)*smoothstep(-.004,.004,d.y);gl_FragColor=vec4(c,a);}` }));
  m.frustumCulled = false; m.renderOrder = -99; m.matrixAutoUpdate = false; m.name = 'ufuk'; scene.add(m); return m;
}

// ---------- karşı kıyının ve yamaçların gece ışıkları: evlerden seyrek örnek, yalnız uzakta görünür (tek çizim) ----------
export function uzakIsik(W, scene, mob) {
  const B = W.d.blds, r = rng(19), n0 = mob ? 2600 : 7000, ad = Math.max(1, B.length / n0), P = [], C = []; for (let q = 0; q < B.length; q += ad) { const b = B[q | 0], x = b.p[0], z = b.p[1], y = W.d.H[clamp(Math.round((z - W.z0) / 16), 0, W.d.META.nz - 1) * W.d.META.nx + clamp(Math.round((x - W.x0) / 16), 0, W.d.META.nx - 1)], u = r(), k = .5 + r() * .9; P.push(x, y + 3 + r() * Math.min(b.lv, 9) * 3, z); C.push(...(u < .5 ? [1.2, .82, .46] : u < .84 ? [1.1, 1, .8] : u < .97 ? [.8, .95, 1.15] : [1.3, .25, .15]).map(v => v * k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rk', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: 'attribute vec3 rk;varying vec3 c;uniform float uTime,uWet;void main(){vec4 m=viewMatrix*vec4(position,1.);float d=length(m.xyz),h=fract(position.x*.37+position.z*.71);c=rk*(.82+.18*sin(uTime*(1.5+h*3.)+h*40.))*smoothstep(850.,1500.,d)*exp(-d*(.00011+.0006*uWet))*.85;gl_PointSize=clamp(5200./d,1.3,3.2);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 c;uniform float uNight;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(c*max(1.-dot(p,p),0.)*smoothstep(.25,.8,uNight),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; m.visible = false; m.name = 'uzak ışık'; scene.add(m); ISIK_.P = P; ISIK_.C = C; return m;
}
