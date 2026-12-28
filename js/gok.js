/* GÖK VE HAVA DURUMU: pişen hacimli bulut, gök gölgelendiricisi, ay evresi, yıldız, bulut gölgesi, yer sisi, rüzgâr.
   Bulut her karede çizilmez: gök kubbesi küçük bir dokuya (bilgisayar 1024, telefon 512) şerit şerit pişer; iki pişim arasında yumuşak geçilir, rüzgâr kayması gölgelendiricide yürür.
   HV        hava durumu (örtü, tür, fırtına, yağmurun şiddeti, rüzgâr); ortak saatten hesaplanır, aynı sunucudaki herkes aynısını görür
   GOKU      ortak uniform'lar (gfx.js U'ya katılır): uRzg, uBul, uSm, uSs ... adları S/ky/DURUM.md'de
   GOK.pisir gfx.js/Sky.set içinden her karede; GOK.hava(sky, e, U) aynı yerde renkleri ve uniform'ları yazar */
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, damp, smooth } from './util.js'; import { GI } from './gece-isik.js';
const { sin, cos, min, max, floor, hypot } = Math, V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c);
const bos = new THREE.DataTexture(new Uint8Array(4), 1, 1); bos.needsUpdate = true;
// uBulM: x geçiş (A'dan B'ye), y A'nın kayması, z B'nin kayması (km), w bulut var | uBulI: buluta vuran ışık rengi, uBulG: alttan ve üstten ortam payı | uAy: x evre (0 yeni, .5 dolunay), y parlaklık, z pus, w ince üst bulut
export const GOKU = { uBulA: { value: bos }, uBulB: { value: bos }, uBulM: { value: V4() }, uBulI: { value: V3(1, 1, 1) }, uBulG: { value: V3(1, 1, 1) }, uAy: { value: V4(.4, 1, 0, .3) }, uRzg: { value: V4(.86, .5, 2, 0) }, uBul: { value: V4() }, uSm: { value: V4(0, .3, 1, 0) }, uSs: { value: V4(0, 0, 4, 0) }, uSk: { value: V4() } };

// ---------- gök ----------
export const SKYG = `uniform vec3 uTop,uHor,uFogSun,uSunCol,uSunDir,uGround,uBulI,uBulG;uniform float uNight,uTime,uCloud,uDisc;uniform sampler2D uNoise,uBulA,uBulB;uniform vec4 uBulM,uAy,uSm,uRzg;
float skTw(){return smoothstep(.36,.04,uSunDir.y)*smoothstep(-.32,-.06,uSunDir.y);}float skAz(vec3 d){return .5+.5*dot(d.xz,uSunDir.xz)/(length(d.xz)*length(uSunDir.xz)+1e-4);}
vec3 skyBase(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSunDir),0.),tw=skTw(),az=skAz(d);vec3 c=mix(uHor,uTop,1.-pow(1.-y,3.2));c=mix(c,uFogSun,tw*az*az*az*exp(-y*mix(12.,4.2,smoothstep(-.2,.04,uSunDir.y)))*.86);float vb=(y-.17)/.11;c+=vec3(.05,.022,.026)*(tw*(1.-az)*exp(-vb*vb)*smoothstep(-.2,-.02,uSunDir.y));c=mix(c,uFogSun,pow(s,5.)*.75*pow(1.-y,4.)*(1.-.5*tw));c+=uFogSun*(pow(s,48.)*.35+pow(s,400.)*.8)*step(-.12,uSunDir.y);
c+=uSm.w*vec3(.30,.36,.5)*(.12+.9*pow(max(dot(d,uSm.xyz),0.),6.));return c;}
vec2 bulUv(vec3 d,float k){vec2 p=d.xz/(d.y+.16)*1.35-uRzg.xy*k;vec2 q=p/1.35;float l=length(q),L=min(l,6.2),y=(-.16*L*L+sqrt(max(L*L*(1.-.0256)+1.,0.)))/(1.+L*L);y=max(y,0.);vec2 h=l>1e-5?q/l*sqrt(max(1.-y*y,0.)):vec2(0.);return h/(1.+y)*.5+.5;}
// bulut: rgb önden çarpılmış renk, a örtü. d.y>0
vec4 bulOku(vec3 d){if(uBulM.w<.5||d.y<.004)return vec4(0.);vec4 k=mix(texture2D(uBulA,bulUv(d,uBulM.y)),texture2D(uBulB,bulUv(d,uBulM.z)),uBulM.x);if(k.a<.004)return vec4(0.);{vec2 p=d.xz/(d.y+.16);float n=texture2D(uNoise,p*.62-uRzg.xy*uBulM.y*.46).b*.6+texture2D(uNoise,p*1.7).g*.4-.5,a=clamp(k.a+n*1.5*k.a*(1.-k.a)*2.2,0.,1.);a=mix(a,smoothstep(.04,.93,a),.7);float q=a/k.a;k*=q;k.r*=1.+n*.3;k.g*=1.+n*mix(.22,.62,uAy.z);}
float s=max(dot(d,uSunDir),0.),u=clamp(k.b/k.a,0.,1.),tw=skTw(),az=skAz(d);vec3 am=mix(uHor,uTop,.42)*uBulG.x*(.55+.6*u)+uHor*uBulG.y*(1.-u);am=mix(am,vec3(dot(am,vec3(.3,.55,.15))),.35);
vec3 c=uBulI*k.r+am*k.g+uNight*vec3(.017,.0135,.0115)*k.a*(1.3-.9*u)*uBulG.z;
c+=uSm.w*vec3(.62,.72,1.)*k.g*(.10+1.5*pow(max(dot(d,uSm.xyz),0.),9.));
float hz=exp(-d.y*mix(15.,7.5,uAy.z));c=mix(c,skyBase(d)*k.a,hz*.86);return vec4(c,k.a)*smoothstep(.004,.03,d.y);}
vec3 ayCiz(vec3 d,vec3 c,float ort){vec3 md=normalize(vec3(-.45,.55,-.6));float m=dot(d,md);if(m<.9)return c;float gl=pow(m,300.)*.8+pow(m,60.)*.1;c+=uNight*uAy.y*gl*vec3(.13,.16,.22)*(1.-.5*ort);if(m<.9997)return c;
vec3 r=normalize(cross(vec3(0.,1.,0.),md)),u=cross(md,r);vec2 q=vec2(dot(d,r),dot(d,u))/.0205;float l=dot(q,q);if(l>1.)return c;vec3 n=vec3(q,sqrt(1.-l));float a=uAy.x*6.2831853;vec3 L=vec3(sin(a),0.,-cos(a));float li=smoothstep(-.03,.22,dot(n,L));
vec4 t=texture2D(uNoise,q*.11+.37);float mr=mix(1.,.52,smoothstep(.46,.62,t.r))*(.86+.3*t.b);return mix(c,vec3(2.3,2.35,2.45)*mr*li+vec3(.03,.035,.05),uNight*smoothstep(1.,.93,l)*(1.-ort));}
vec3 skyFull(vec3 d){vec3 c=skyBase(d);float s=dot(d,uSunDir);if(d.y<=0.)return c;vec4 b=bulOku(d);
float nd=smoothstep(.55,1.,uNight);if(nd>.01){vec3 q=d*250.;vec3 id=floor(q);float h=fract(sin(dot(id,vec3(12.9,78.2,37.7)))*43758.5),h2=fract(h*917.);vec3 f=fract(q)-.5;float st=step(.9966,h)*smoothstep(.2+.26*h2*h2,.0,length(f))*(.35+2.6*h2*h2*h2)*(1.+.35*sin(uTime*(1.5+3.*h2)+h*900.));
float g=dot(d,normalize(vec3(.35,.42,.84))),sy=exp(-g*g*26.);vec4 nn=texture2D(uNoise,d.xz/(d.y+.5)*.6);sy*=smoothstep(.3,.75,nn.r)*(.6+.6*nn.g);vec3 q2=d*430.;float s2=step(.982,fract(sin(dot(floor(q2),vec3(39.3,11.1,83.2)))*24634.6))*smoothstep(.5,.1,length(fract(q2)-.5))*sy*.3;
c+=nd*(1.-uAy.z)*(1.-b.a)*smoothstep(.0,.3,d.y)*(st*mix(vec3(1.,.82,.66),vec3(.75,.86,1.1),h2)+s2*vec3(.8,.85,1.)+sy*vec3(.010,.0115,.018));}
if(uNight>.02)c=ayCiz(d,c,b.a);
{float w=uAy.w*(1.-b.a);if(w>.01){vec2 p=d.xz/(d.y+.12)*.05+uTime*vec2(.00022,.0001);vec2 e=vec2(p.x*.8+p.y*.35,p.y*1.9-p.x*.5);float n=texture2D(uNoise,e).r*.62+texture2D(uNoise,e*vec2(2.1,4.3)+.3).g*.38;float a=smoothstep(.5,.82,n)*w*smoothstep(.02,.22,d.y)*.72;c=mix(c,mix(uHor,uTop,.12)*.72+uBulI*(.09+.5*pow(max(s,0.),18.))+uFogSun*(.12+.34*skAz(d))*skTw(),a);}}
{float k=smoothstep(.99982,.99992,s),lm=1.-smoothstep(1.,.99987,s)*.35;c+=uSunCol*uDisc*(k*22.*lm+pow(max(s,0.),2600.)*1.6)*(1.-min(b.a*1.25,1.))*(1.-uAy.z);}
return c*(1.-b.a)+b.rgb;}`;

// ---------- yer sisi: yere yapışan, yer yer yoğun katman (applyFog içine girer) ----------
export const SISF = `if(uSs.w>.004){float y0=(cameraPosition.y-uSs.y)/uSs.z,k2=clamp(fw.y*fd/uSs.z,-2.2,40.),od=uSs.x*exp(-clamp(y0,-1.1,30.))*fd*(abs(k2)>.01?(1.-exp(-k2))/k2:1.);
vec2 q=(cameraPosition.xz+fw.xz*min(fd*.72,120.))*.021-uSk.xy;q+=.9*sin(q.yx*.71+vec2(.4,1.9));float n=.5+.31*sin(q.x*1.13+q.y*.4)*sin(q.y*.97)+.24*sin(q.x*2.9-q.y*1.7+uSk.z)*sin(q.y*2.3+1.1);
vec3 gc=mix(fc,vec3(dot(fc,vec3(.3,.5,.2))),.55)*1.04;c=mix(c,gc,(1.-exp(-od*mix(1.,n*n*3.3,.9)))*uSs.w);}`;

// ---------- bulutun yere düşen gölgesi (güneş ışığını çarpar; doku istemez) ----------
export const GOLG = `uniform vec4 uBul;float bulGol(vec3 w){if(uBul.z<.01)return 1.;vec2 p=(w.xz-uBul.xy)*.0041;p+=1.05*sin(p.yx*1.31+vec2(.7,2.1));float n=sin(p.x)*sin(p.y*1.1)+.5*sin(p.x*2.3+1.7+p.y*.6)*sin(p.y*2.1)+.2*sin(p.x*4.7+p.y*1.9)*sin(p.y*5.3-p.x),e=mix(.8,-.35,uBul.w);return 1.-uBul.z*smoothstep(e-.13,e+.17,n);}`;

// ---------- üç boyutlu gürültü (ekran kartında bir kez üretilir, 64^3) ----------
const N3 = `precision highp float;varying vec2 vUv;uniform float uZ;
vec3 h3(vec3 p,float n){p=mod(p,n);p=fract(p*vec3(.1031,.1030,.0973)+.013);p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),r=o+h3(i+o,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float g(vec3 i,vec3 f,vec3 o,float n){return dot(h3(i+o,n)*2.-1.,f-o);}
float pe(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0.,1.);return mix(mix(mix(g(i,f,e.xxx,n),g(i,f,e.yxx,n),u.x),mix(g(i,f,e.xyx,n),g(i,f,e.yyx,n),u.x),u.y),mix(mix(g(i,f,e.xxy,n),g(i,f,e.yxy,n),u.x),mix(g(i,f,e.xyy,n),g(i,f,e.yyy,n),u.x),u.y),u.z);}
void main(){vec3 p=vec3(vUv,uZ);float a=pe(p,4.)+.5*pe(p,8.)+.25*pe(p,16.),w=wo(p,4.)*.625+wo(p,8.)*.25+wo(p,16.)*.125,e=wo(p,8.)*.6+wo(p,16.)*.27+wo(p,26.)*.13;a=clamp(a*.72+.5,0.,1.);float b=clamp((a-(w-1.)*.75)/(1.-(w-1.)*.75)*1.,0.,1.);gl_FragColor=vec4(clamp(b*1.25-.25,0.,1.),w,e,a);}`;

// ---------- bulut pişirme ----------
const BF = ad => `precision highp float;precision highp sampler3D;varying vec2 vUv;uniform sampler3D uN;uniform sampler2D uNo;uniform vec3 uL;uniform vec4 uK,uH;uniform vec2 uOf;uniform float uJ;
// uK: örtü 0..1, tür (0 küme, 1 örtü bulutu), koyuluk, fırtına | uH: taban, tavan (km), ışık adımı, gürültü boyu
const float R=1100.;
float ort(vec2 q){float n=textureLod(uNo,q*.0192+.17,0.).r*.6+textureLod(uNo,q*.055+.5,0.).g*.4;n=clamp((n-.29)/.42,0.,1.);return clamp((n-(1.-uK.x*1.12))/max(.16,mix(.42,.3,uK.x))+uK.x*uK.x*.35*uK.y,0.,1.);}
float den(vec3 p,float ince){float h=(p.y-uH.x)/(uH.y-uH.x);if(h<=0.||h>=1.)return 0.;vec2 q=p.xz+uOf;float c=ort(q);if(c<=.001)return 0.;float us=mix(mix(.28,.95,c*c),1.,uK.y),pr=smoothstep(0.,.09,h)*smoothstep(us,us*.45,h);if(pr<=0.)return 0.;
vec3 s=vec3(q.x,p.y*1.15,q.y)*uH.w;vec4 n=textureLod(uN,s.xzy,0.);float b=n.r*.75+n.g*.35;float d=clamp((b*pr-(1.-c)*.82)/(1.-(1.-c)*.82),0.,1.);if(d<=0.)return 0.;
if(ince>.5){vec4 e=textureLod(uN,(s*4.3+vec3(uJ,0.,.3)).xzy,0.);d=clamp(d-(1.-d)*(1.-d)*mix(1.-e.b,e.b,clamp(h*4.,0.,1.))*mix(.62,.26,uK.y),0.,1.);}
return d*mix(1.,.62,uK.y);}
float hg(float m,float g){float k=1.+g*g-2.*g*m;return (1.-g*g)/(k*sqrt(k));}
void main(){vec2 q=(vUv-.5)*2.;float l=dot(q,q);if(l>1.04){gl_FragColor=vec4(0.);return;}l=min(l,.9995);vec3 d=vec3(2.*q.x,1.-l,2.*q.y)/(1.+l);float y=max(d.y,.0025),ry=R*y,t0=sqrt(ry*ry+2.*R*uH.x)-ry,t1=min(sqrt(ry*ry+2.*R*uH.y)-ry,t0+mix(9.,uH.y-uH.x,smoothstep(0.,.5,y))/mix(1.,y,smoothstep(.2,.6,y)));if(t0>46.){gl_FragColor=vec4(0.);return;}
const int N=${ad};float dt=(t1-t0)/float(N),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+uJ*.37));float t=t0+dt*(.25+.5*j),T=1.,S=0.,A=0.,Y=0.;float mu=dot(d,uL),ph=mix(hg(mu,.62)*.42+hg(mu,.9)*.05,1.,.42)*(.9+.1*mu),gu=smoothstep(-.12,.05,uL.y);
float sg=mix(13.,17.,uK.w);for(int i=0;i<N;i++){vec3 p=d*t;p.y+=(p.x*p.x+p.z*p.z)/(2.*R);float e=den(p,1.);if(e>.004){float h=(p.y-uH.x)/(uH.y-uH.x),o=0.,z=uH.z;vec3 a=p;for(int k=0;k<4;k++){a+=uL*z;o+=den(a,0.)*z;z*=1.75;}o*=sg*.8;
float bt=exp(-o)+.24*exp(-o*.25)+.07*exp(-o*.07),pw=1.-.55*exp(-e*sg*.35);float en=bt*pw*gu,x=exp(-e*sg*dt),w=T*(1.-x);S+=w*en*ph;A+=w*mix(.46,1.2,smoothstep(0.,.8,h))*mix(1.12,.6,e);Y+=w*h;T*=x;if(T<.012){T=0.;break;}}t+=dt;}
float a=1.-T;a*=smoothstep(46.,30.,t0);float g=a/max(1.-T,1e-4);gl_FragColor=vec4(S*g,A*g*(1.-uK.z*.55),Y*g,a);}`;
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

const karma = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; }, dalga = (t, T, s) => { const k = t / T, i = floor(k), f = k - i, u = f * f * (3 - 2 * f); return lerp(karma(i + s), karma(i + 1 + s), u); };
const DILIM = 840;
// ay evresi: gerçek takvim (29,53 gün); oyunda ay ışığı yetsin diye yeni ay ince hilalde kalır
export const ayEvre = (t = Date.now()) => ((t / 864e5 - 10962.76) / 29.530588 % 1 + 1) % 1;

export const HV = { ortu: .3, tur: 0, koyu: 0, firt: 0, sid: 1, ruz: 2, ac: 0, sis: 0, dt: 0, t: 0, ilk: 1, sec: 0, z: null, el: 0, bugu: 0, kes: 0, seh: 0 };
export const GOK = {
  K: 24, n: 0, u: null, of: 0, oa: 0, ob: 0, ox: Date.now() / 1e3 * .004 % 400, oy: Date.now() / 1e3 * .0023 % 400,
  kur(R, mob, U) {
    this.R = R; this.mob = mob; const g = R.getContext(); if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) { this.yok = 1; return; }
    this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const N = this.N = mob ? 512 : 1024; this.K = mob ? 40 : 26; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }; this.L = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(N, N, o));
    const G = 64, t3 = new THREE.WebGL3DRenderTarget(G, G, G, { depthBuffer: false }); const x = t3.texture; x.format = THREE.RGBAFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.generateMipmaps = false; this.t3 = t3;
    const m = new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: N3, uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false }); this.ciz(m, r => { for (let i = 0; i < G; i++) { m.uniforms.uZ.value = (i + .5) / G; R.setRenderTarget(t3, i); R.render(this.sc, this.cam); } }); m.dispose();
    this.u = { uN: { value: x }, uNo: U.uNoise, uL: { value: V3(0, 1, 0) }, uK: { value: V4() }, uH: { value: V4(1.15, 2.7, .09, .2) }, uOf: { value: new THREE.Vector2() }, uJ: { value: 0 } };
    this.m = new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: BF(mob ? 22 : 44), uniforms: this.u, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  },
  ciz(m, f) { const R = this.R, T = R.getRenderTarget(), ac = R.autoClear, sh = R.shadowMap.autoUpdate; this.q.material = m; R.autoClear = false; try { f(R); } finally { R.setRenderTarget(T); R.autoClear = ac; R.shadowMap.autoUpdate = sh; } },
  serit(L, i, K) { const N = this.N, a = floor(N * i / K), b = floor(N * (i + 1) / K); L.scissorTest = true; L.scissor.set(0, a, N, b - a); this.ciz(this.m, R => { R.setRenderTarget(L); R.render(this.sc, this.cam); }); },
  anlik(U) { // pişimin değişmezleri: bir tur boyunca sabit
    const u = this.u, d = U.uSunDir.value, h = HV; u.uL.value.copy(d); if (d.y < -.13) u.uL.value.set(-.45, .55, -.6).normalize(); else if (d.y < .02) { u.uL.value.y = max(d.y, -.05) * .6 + .02; u.uL.value.normalize(); }
    u.uK.value.set(h.ortu, h.tur, h.koyu, h.firt); u.uH.value.set(lerp(1.15, .75, max(h.tur, h.firt)), lerp(lerp(2.75, 1.65, h.tur), 3.4, h.firt), .09, lerp(.2, .16, h.tur)); u.uOf.value.set(-this.ox, -this.oy); u.uJ.value = (u.uJ.value + .618) % 1; this.oc = this.of;
  },
  pisir(U, dt) {
    if (this.yok || !this.u) return; const M = GOKU.uBulM.value; const ad = dt * HV.ruz * .0035 * (1 + HV.firt), rz = GOKU.uRzg.value; this.of += ad; this.ox += ad * rz.x; this.oy += ad * rz.y; const [A, B, D] = this.L;
    if (!M.w || HV.kes) { HV.kes = 0; this.anlik(U); for (let i = 0; i < 4; i++) this.serit(A, i, 4); this.oa = this.ob = this.of; this.anlik(U); for (let i = 0; i < 4; i++) this.serit(B, i, 4); GOKU.uBulA.value = A.texture; GOKU.uBulB.value = B.texture; M.w = 1; this.n = 0; }
    else { if (this.n === 0) this.anlik(U); this.serit(D, this.n, this.K); if (++this.n >= this.K) { this.n = 0; this.L = [B, D, A]; this.oa = this.ob; this.ob = this.oc; GOKU.uBulA.value = B.texture; GOKU.uBulB.value = D.texture; } }
    M.x = this.n / this.K; M.y = this.of - this.oa; M.z = this.of - this.ob;
  },
  // hava durumunun yavaş değişen değerleri. KIS: kis.js, yag: görünen yağış
  durum(dt, e, saat, U) {
    const H = HV, K = globalThis.KIS, s = Date.now() / 1e3, d = floor(s / DILIM), oto = !K || H.sec < 0, t = K?.simdi ?? 0, kal = DILIM - (s - d * DILIM); H.t += dt;
    let or, tu = 0, ko = 0, fi = 0, hz = oto ? .022 : 1.1; const v = karma(d * 31 + 7), acil = H.sec === 6 ? .5 : null;
    if (t === 0) or = oto ? .14 + .2 * v : .25; else if (t === 1) { const kp = acil === null && (oto ? v > .5 : true); or = kp ? 1.02 : .56; tu = kp ? .8 : .1; ko = kp ? .22 : 0; } else if (t === 2) { or = 1; tu = .85; ko = .6; fi = H.sec === 5 || oto && karma(d * 97 + 3) < .36 ? 1 : 0; if (fi) { tu = .55; ko = .95; } } else if (t === 3) { or = 1; tu = 1; ko = .15; } else { or = .3; tu = .6; }
    if (oto && K?.dilim && kal < 170 && t < 2) { const n = K.dilim(d + 1); if (n === 2 || n === 3) { const k = smooth(170, 25, kal); or = lerp(or, 1, k); tu = lerp(tu, .85, k); ko = lerp(ko, .45, k); } } // yağış gelmeden bulut toplanır
    if (H.z) ({ or = or, tu = tu, ko = ko, fi = fi } = H.z); if (H.ilk || H.sec !== H.el) { if (H.ilk || H.kes === 2) hz = 99; H.el = H.sec; } if (H.t < 2) hz = 99; H.ilk = 0;
    H.ortu = damp(H.ortu, or, hz, dt); H.tur = damp(H.tur, tu, hz, dt); H.koyu = damp(H.koyu, ko, hz, dt); H.firt = damp(H.firt, fi, hz, dt); H.oto = oto;
    const w = dalga(s, 80, 501) * .7 + dalga(s, 23, 77) * .3; H.sid = damp(H.sid, fi ? .86 + .14 * w : oto ? .24 + .76 * smooth(.2, .8, w) : .6 + .4 * w, hz > 1 ? 9 : .3, dt); // çiseden sağanağa
    const y = U.uYag?.value || 0, sg = .5 + .5 * sin(H.t * .43) * sin(H.t * .17 + 1.3), r0 = 1.6 + 1.6 * dalga(s, 140, 900) + 3 * y + 2.2 * (K?.ST.kar || 0), hiz = r0 * (.72 + .56 * sg) + H.firt * (6 + 5.5 * sg * sg); H.ruz = damp(H.ruz, hiz, .8, dt); const a = .52 + .5 * sin(s / 700) , R = GOKU.uRzg.value; R.x = cos(a); R.y = sin(a); R.z = H.ruz; R.w = H.firt * y; const k = GOKU.uSk.value; k.x = (k.x + R.x * H.ruz * .009 * dt) % 6283.1853; k.y = (k.y + R.y * H.ruz * .009 * dt) % 6283.1853; k.z = (k.z + dt * .05) % 6283.1853;
  },
  // Sky.set: anahtar renklerden sonra; e güneş yüksekliği, rn yağış
  hava(sky, e, rn, U, saat) {
    this.saat = saat; const now = performance.now(), dt = clamp((now - (this.son || now)) / 1000, 0, .1); this.son = now; if (!this.u && !this.yok) this.kur(sky.R, sky.mob, U); this.durum(dt, e, saat, U); const H = HV, T = U.uTop.value, Z = U.uHor.value, F = U.uFogSun.value, C = U.uSunCol.value, n = U.uNight.value, g = GOKU, gun = smooth(-.12, .12, e);
    g.uBulI.value.copy(C).multiplyScalar(lerp(.52, .34, n)); const gr = (o, k, m) => { const l = (o.x * .3 + o.y * .5 + o.z * .2) * m; o.x = lerp(o.x, l * .96, k); o.y = lerp(o.y, l, k); o.z = lerp(o.z, l * 1.07, k); };
    const kp = smooth(.62, .97, H.ortu) * max(H.tur, H.firt, .4), ka = max(kp, rn); if (ka > .002) { const s = lerp(1, .74, rn) * lerp(1, .62, H.firt * max(rn, .5)); gr(T, ka, lerp(1, 1.12, gun) * s); gr(Z, ka * .94, lerp(1, .84, ka) * s); gr(F, ka * .95, lerp(1, .55, ka) * s); C.multiplyScalar(1 - ka * lerp(.72, .93, max(rn, H.firt))); }
    U.uCloud.value = lerp(.12, 1.25, H.ortu); g.uBulG.value.set(lerp(1.28, 1.02, kp) * lerp(1, .8, H.koyu), lerp(.62, .34, H.koyu), 1); const ss = globalThis.KIS?.ST.sis || 0; g.uAy.value.z = clamp(max(ka * 1.05, ss), 0, 1); g.uBulI.value.multiplyScalar(1 - .8 * ss); g.uAy.value.w = lerp(.55, .0, smooth(.5, .9, H.ortu));
    const ev = ayEvre(), dl = .5 - .5 * cos(ev * 2 * Math.PI); g.uAy.value.x = clamp(ev, .09, .91); g.uAy.value.y = .35 + .65 * dl;
    const B = g.uBul.value, K = globalThis.KIS, s = K?.ST.sis || 0; B.x = (B.x + g.uRzg.value.x * H.ruz * 2.6 * dt) % 1e6; B.y = (B.y + g.uRzg.value.y * H.ruz * 2.6 * dt) % 1e6; B.w = H.ortu; B.z = .74 * smooth(.02, .16, H.ortu) * (1 - ka) * (1 - s) * smooth(-.02, .16, e) * lerp(.35, 1, smooth(.12, .5, e)) * (sky.icte ? 0 : 1); this.gun = gun; this.e = e; this.ka = ka;
    this.pisir(U, dt); const q = H.ortu + H.koyu * .5 + H.firt * .5; if (Math.abs(q - (this.eq ?? q)) > .12) { this.eq = q; sky.kisE = 1; } this.eq ??= q;
  },
  // Sky.set: KIS.gok'tan sonra; yer sisi. y0: bakılan yerin yüksekliği
  sis(sky, e, y0, U) {
    if ((this.yn = (this.yn || 0) + 1) % 12 === 1) { const f = sky.sun?.target?.position; HV.seh += (clamp((f && GI.yerIsik ? GI.yerIsik(f.x, f.z) : 0) * 1.1, 0, 1) - HV.seh) * .2; } /* çevrede ne kadar lamba var: gece sisinin rengi */ const S = GOKU.uSs.value, K = globalThis.KIS, s = K?.ST.sis || 0, dt = .016, y = U.uYag?.value || 0, w = U.uWet.value; this.y0 = this.y0 === undefined || Math.abs(this.y0 - y0) > 40 ? y0 : this.y0 + (y0 - this.y0) * .02; const vadi = smooth(70, 6, this.y0), sabah = smooth(-.16, -.02, e) * smooth(.26, .07, e) * (1 - this.ka) * (this.saat > 12 ? .13 : .5) * vadi, bg = HV.bugu = max(0, w - y * 1.6 - .12) * smooth(-.05, .2, e) * .55, gu = 1 - .45 * smooth(.2, .55, e);
    const a = s * gu, b = max(sabah, bg), gg = max(a, b, y * .3); S.w = clamp(gg * 1.6, 0, 1) * (sky.icte ? 0 : 1); S.z = a > b ? lerp(3, 7.5, vadi) : bg > sabah ? .9 : 2.4; S.x = a > b ? .02 * lerp(.55, 1, vadi) : bg > sabah ? .0085 : .008 + y * .003; S.y = this.y0 - .4;
  },
};
if (typeof window !== 'undefined') { window.HV = HV; window.GOK = GOK; }
