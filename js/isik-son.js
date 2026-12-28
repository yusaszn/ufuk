// Son işleme: ortam kararması (ufuk taramalı, yarı çözünürlük), güneş ışığı huzmesi, göz uyumu, ışık taşması, renk düzeni, kenar yumuşatma.
// Bilgisayarda hepsi; telefonda göz uyumu, taşma ve renk düzeni (derinlik okunmaz). Kapalı mekân sahnelerinde göz uyumu ve huzme durur.
import * as THREE from '../lib/three.module.min.js'; import { clamp, lerp, smooth } from './util.js'; import { GI } from './gece-isik.js'; import { ISK, GOLF } from './isik.js'; import { U } from './gfx.js';
const V2 = (a = 0, b = 0) => new THREE.Vector2(a, b), V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c);
const LINF = `varying vec2 vUv;uniform sampler2D t;uniform vec2 nf;void main(){ivec2 z=textureSize(t,0);int k=int(float(z.y)*vUv.y/gl_FragCoord.y+.5);gl_FragColor=vec4(nf.x*nf.y/(nf.y-(nf.y-nf.x)*texelFetch(t,min(ivec2(gl_FragCoord.xy)*k,z-1),0).x));}`;
// ufuk taramalı ortam kapanması: 3 dilim x 2 yön x 4 adım, yarıçap 2 m (uzakta biraz büyür)
const AOF = `varying vec2 vUv;uniform sampler2D t;uniform vec2 tn,px;
vec3 P(vec2 u){float d=textureLod(t,u,0.).x;return vec3((u*2.-1.)*tn*d,-d);}
void main(){vec3 p=P(vUv);float d=-p.z;if(d>240.){gl_FragColor=vec4(1.,d,0.,1.);return;}
vec3 l=p-P(vUv-vec2(px.x,0.)),r=P(vUv+vec2(px.x,0.))-p,b=p-P(vUv-vec2(0.,px.y)),u=P(vUv+vec2(0.,px.y))-p;
vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(u.z)?b:u)),V=normalize(-p);
float R=1.7+.035*d,s=min(R/(2.*tn.y*d),.3);ivec2 q=ivec2(gl_FragCoord.xy)&3;float k=float((q.x*5+q.y*((q.x&1)==0?7:11)+q.y/2)&15)/16.,k2=float((q.x*4+q.y)&15)/16.,A=0.;p+=n*(.004*d*.35+.004);
if(s<px.y*1.5){gl_FragColor=vec4(1.,d,0.,1.);return;}
for(int i=0;i<3;i++){float fi=(float(i)+k)*1.0471976;vec2 o=vec2(cos(fi),sin(fi));vec3 dv=vec3(o,0.),ov=dv-dot(dv,V)*V,ax=normalize(cross(dv,V)),pn=n-ax*dot(n,ax);float ln=length(pn)+1e-4,cn=clamp(dot(pn,V)/ln,-1.,1.),g=sign(dot(ov,pn))*acos(cn),h0=cos(g-1.5707963),h1=cos(g+1.5707963),lo0=h0,lo1=h1;
for(int j=0;j<4;j++){float a=(float(j)+.15+k2*.85)*.25;vec2 e=o*(a*a*s)*vec2(tn.y/tn.x,1.)+o*px*1.2;
vec3 v=P(vUv+e)-p;float m=length(v),w=clamp(1.6-1.6*m/R,0.,1.);h1=max(h1,mix(lo1,dot(v,V)/m,w));v=P(vUv-e)-p;m=length(v);w=clamp(1.6-1.6*m/R,0.,1.);h0=max(h0,mix(lo0,dot(v,V)/m,w));}
float a0=-acos(clamp(h0,-1.,1.)),a1=acos(clamp(h1,-1.,1.));a0=g+max(a0-g,-1.5707963);a1=g+min(a1-g,1.5707963);
A+=ln*.25*((cn+2.*a0*sin(g)-cos(2.*a0-g))+(cn+2.*a1*sin(g)-cos(2.*a1-g)));}
A=clamp(A/3.,0.,1.);gl_FragColor=vec4(mix(A,1.,smoothstep(120.,235.,d)),d,0.,1.);}`;
// güneş huzmesi: bakış doğrusu boyunca gölge haritası okunur; r birikim (ışığın yönüne bakınca güçlü), g yüzey güneş alıyor mu
const HUF = `varying vec2 vUv;uniform sampler2D t;uniform vec2 tn;uniform mat4 cw;uniform vec3 gd;uniform float mz,ac;${GOLF}
void main(){float d=texelFetch(t,ivec2(gl_FragCoord.xy),0).x;vec3 r=mat3(cw)*vec3((vUv*2.-1.)*tn,-1.),o=cw[3].xyz;float ln=length(r),m=min(d,mz/ln),y=d<220.?golgeDunya(o+r*d+gd*(.02+d*.0015)):1.,a=0.;
if(ac>0.){ivec2 q=ivec2(gl_FragCoord.xy)&3;float j=(float((q.x*5+q.y*((q.x&1)==0?7:11)+q.y/2)&15)+.5)/16.;for(int i=0;i<20;i++){float u=(float(i)+j)/20.,z=m*u*u;a+=golgeDunya(o+r*z)*u*exp(-z*ln/48.);}a*=.1*m*ln/48.;
float c=max(dot(r/ln,gd),0.);a*=.06+.35*pow(c,3.)+1.7*pow(c,11.);}
gl_FragColor=vec4(a,y,0.,1.);}`;
// 4x4 derinliğe duyarlı bulanıklık: rg = kapanma, derinlik; ba = huzme, güneş payı
const AOB = `varying vec2 vUv;uniform sampler2D t,h;void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;float z=texelFetch(t,c,0).y,a=0.,w=0.,ws=0.,y=0.,s=0.;for(int y0=-2;y0<2;y0++)for(int x=-2;x<2;x++){ivec2 e=clamp(c+ivec2(x,y0),ivec2(0),m);vec2 q=texelFetch(t,e,0).xy,g=texelFetch(h,e,0).xy;float k=max(.002,1.-abs(q.y-z)/(.05*z+.06));a+=q.x*k;y+=g.y*k;s+=g.x;ws+=1.;w+=k;}gl_FragColor=vec4(a/w,z,s/ws,y/w);}`;
const FSV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// göz uyumu: 24x14 örnek -> tek nokta; ortası ağır, gök hafif
const GZ1 = `varying vec2 vUv;uniform sampler2D t;void main(){vec2 p=vec2(1./24.,1./14.)*.25;float a=0.;for(int i=0;i<4;i++){vec3 c=min(textureLod(t,vUv+p*vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.),0.).rgb,vec3(6.));a+=log2(dot(c,vec3(.25,.6,.15))+.004);}vec2 q=vUv-vec2(.5,.42);float w=exp(-dot(q*q,vec2(3.5,7.)))+.08;gl_FragColor=vec4(a*.25*w,w,0.,1.);}`;
const GZ2 = `varying vec2 vUv;uniform sampler2D t,e;uniform vec4 k;void main(){vec2 s=vec2(0.);for(int y=0;y<14;y++)for(int x=0;x<24;x++)s+=texelFetch(t,ivec2(x,y),0).xy;float l=s.x/s.y,h=clamp((k.x-l)*k.y,-k.z,k.z*1.5),o=texelFetch(e,ivec2(0),0).x;float v=k.w>=1.?h:mix(o,h,k.w*(h<o?1.8:1.));gl_FragColor=vec4(v,l,0.,1.);}`;
const FIN = `varying vec2 vUv;uniform sampler2D t,b,ao,dp,gz;uniform float bl,sp,ex,nt,pk,tm,fl,sh,ak,hz,sat,kon;uniform vec2 ctr,nf;uniform vec3 hr,gG,gL;
float L(vec3 c){return dot(c,vec3(.25,.6,.15));}
vec4 occ(){float z=nf.x*nf.y/(nf.y-(nf.y-nf.x)*texture2D(dp,vUv).x);ivec2 m=textureSize(ao,0)-1;vec2 g=vUv*vec2(m+1)-.5,f=fract(g);ivec2 i=ivec2(floor(g));vec4 a=vec4(0.);float w=0.;
for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);vec4 q=texelFetch(ao,clamp(i+o,ivec2(0),m),0);vec2 e=mix(1.-f,f,vec2(o));float h=(e.x*e.y+.01)/(.02+abs(q.y-z)/z);a+=q*h;w+=h;}return a/w;}
vec3 T(vec2 u){return min(texture2D(t,u).rgb,vec3(16.));}
void main(){vec2 d=vUv-ctr;float r=length(d*vec2(1.5,1.)),X=ex*exp2(texelFetch(gz,ivec2(0),0).x);vec3 c;float s=sp*smoothstep(.16,.85,r);
if(s>.004){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5);for(int i=0;i<7;i++){float k=(float(i)+j)/7.;c+=min(texture2D(t,vUv-d*s*k*.13).rgb,vec3(12.));}c/=7.;}else{c=texture2D(t,vUv).rgb;
if(sh>0.){vec2 p=1./vec2(textureSize(t,0));vec3 A=T(vUv+p*vec2(-.5,.5)),B=T(vUv+p*.5),C=T(vUv-p*.5),D=T(vUv+p*vec2(.5,-.5));vec4 y=X*vec4(L(A),L(B),L(C),L(D));y/=y+.27;float ym=X*L(c);ym/=ym+.27;float mn=min(ym,min(min(y.x,y.y),min(y.z,y.w))),mx=max(ym,max(max(y.x,y.y),max(y.z,y.w)));
if(mx-mn>max(.07,mx*.2)){vec2 e=vec2(-((y.x+y.y)-(y.z+y.w)),(y.x+y.z)-(y.y+y.w));e=clamp(e/(min(abs(e.x),abs(e.y))+max((y.x+y.y+y.z+y.w)*.03125,.0078)),-6.,6.)*p;vec3 a=.5*(T(vUv-e/6.)+T(vUv+e/6.)),f=a*.5+.25*(T(vUv-e*.5)+T(vUv+e*.5));float yf=X*L(f);yf/=yf+.27;c=yf<mn||yf>mx?a:f;}
else{float l=L(c),n=.25*(L(A)+L(B)+L(C)+L(D));c*=clamp(1.+sh*(l-n)/(l+n+.04),.88,1.2);}}}
if(ak>0.){vec4 q=occ();float l=L(c),mk=max(c.r,max(c.g,c.b)),a=1.-(1.-q.x)*ak*(1.-.5*q.w)*smoothstep(3.6,1.2,mk*(1.-.5*q.w));c*=mix(vec3(a),vec3(1.),(1.-a)*.45*c/(mk+.02));c+=hr*(q.z*hz);}
c+=texture2D(b,vUv).rgb*bl;c*=X;
c=max(c,0.);c=c/(c+.27);float na=nt*(1.-pk);c=min(pow(c,vec3(mix(1.43,1.36,na)))*mix(1.05,1.02,na),1.); // film eğrisi (gece dibi daha açık): yumuşak dip, uzun omuz
float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,sat*mix(mix(.42,1.,smoothstep(.0,.20,l)),1.,nt)),0.);/* koyu tonda film eğrisi renk oranını büyütür: gölgedeki asfalt lacivert olmasın */c=mix(c,c*c*(3.-2.*c),kon);c=mix(c,vec3(l),smoothstep(.015,.2,c.g-max(c.r,c.b))*.28*(1.-nt));/* yaprak yeşili neon durmasın */c=c*mix(vec3(1.),gG,smoothstep(.0,.55,l))+gL*(1.-l)*(1.-l)*smoothstep(0.,.05,l);c.gb*=1.-.5*smoothstep(.55,.85,c.r-max(c.g,c.b)); // kırmızı lambalar turuncuya kaçmasın
c*=1.-.14*smoothstep(.45,1.15,length(vUv-.5)*1.35);c+=fl;
c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(vUv+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.01;gl_FragColor=vec4(c,1.);}`;
export class Post {
  constructor(R, Q) {
    this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), B = () => ({ value: null });
    this.down = M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px,es;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.));return first>.5?c/(1.+.35*max(c.r,max(c.g,c.b))):c;}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c/=8.;if(first>.5){float l=max(c.r,max(c.g,c.b));c/=max(1.-.35*l,.12);l/=max(1.-.35*l,.12);c*=smoothstep(es.x,es.y,l);}gl_FragColor=vec4(c,1.);}`, { t: B(), px: { value: V2() }, es: { value: V2(.95, 2.4) }, first: { value: 0 } });
    this.up = M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb;c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb);gl_FragColor=vec4(c/12.*k,1.);}`, { t: B(), px: { value: V2() }, k: { value: 1 } }); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.lin = M(LINF, { t: B(), nf: { value: V2() } }); this.aom = M(AOF, { t: B(), tn: { value: V2() }, px: { value: V2() } }); this.hum = M(HUF, ISK.bag({ t: B(), tn: this.aom.uniforms.tn, cw: { value: new THREE.Matrix4() }, gd: U.uSunDir, mz: { value: 170 }, ac: { value: 1 } })); this.aob = M(AOB, { t: B(), h: B() });
    this.g1 = M(GZ1, { t: B() }); this.g2 = M(GZ2, { t: B(), e: B(), k: { value: new THREE.Vector4(-1.6, .45, .5, 1) } });
    this.fin = M(FIN, { t: B(), b: B(), ao: B(), dp: B(), gz: B(), bl: { value: .5 }, sp: { value: 0 }, ex: { value: 1 }, nt: { value: 0 }, pk: { value: 0 }, tm: { value: 0 }, fl: { value: 0 }, ctr: { value: V2(.5, .46) }, nf: this.lin.uniforms.nf, sh: { value: 0 }, ak: { value: 0 }, hz: { value: 0 }, sat: { value: 1.08 }, kon: { value: .3 }, hr: U.uSunCol, gG: { value: V3(1, 1, 1) }, gL: { value: V3() } });
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; this.mips = []; this.set(Q);
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.gr = [new THREE.WebGLRenderTarget(24, 14, o), new THREE.WebGLRenderTarget(1, 1, o), new THREE.WebGLRenderTarget(1, 1, o)]; this.gi = 0; this.gt = 0; this.gic = null;
  }
  set(Q) { this.Q = Q; this.w = 0; GI.kur(Q); this.useAO = Q.shadow >= 2048 && !Q.mobile && this.R.extensions.has('EXT_color_buffer_float'); }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.rt?.dispose(); this.mips.forEach(m => m.dispose()); this.mips = []; this.ar?.forEach(m => m.dispose()); this.ar = null;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.Q.msaa, depthBuffer: true, resolveDepthBuffer: this.useAO });
    if (this.useAO) { this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const k = h > 1700 ? 3 : 2, a = Math.ceil(w / k), b = Math.ceil(h / k), o = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, g = { ...o, type: THREE.HalfFloatType, format: THREE.RGFormat }, N = q => new THREE.WebGLRenderTarget(a, b, q); this.ar = [N({ ...o, type: THREE.FloatType, format: THREE.RedFormat }), N(g), N({ ...o, type: THREE.HalfFloatType }), N(g)]; }
    if (this.Q.bloom) { let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); a >>= 1; b >>= 1; } }
  }
  pass(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  // saate göre renk düzeni: öğle temiz, akşam altın, mavi saat, gece derin ama okunur. ic: kapalı mekân (eski hâli)
  renk(u, ic) {
    const n = U.uNight.value, e = U.uSunDir.value.y, y = ISK.sky?.rain || 0, bu = U.uBul?.value.w ?? y, al = ic ? 0 : smooth(-.09, .02, e) * smooth(.42, .1, e) * (1 - .8 * y), mv = ic ? 0 : smooth(.0, -.09, e) * (1 - n) + .35 * n, g = u.gG.value, l = u.gL.value, gun = ic ? 0 : 1 - n;
    g.set(1 + .045 * al - .05 * mv, 1 + .003 * al - .012 * mv, 1 - .09 * al + .05 * mv); l.set(.001 * al, .002 * al + .003 * mv, .008 * al + .011 * mv).multiplyScalar(1 - .5 * n); u.sat.value = lerp(1.08, 1.02, n) + gun * (.07 * (1 - .7 * y) + .06 * al); u.kon.value = lerp(.3, .05, n) + gun * .05 * (1 - .5 * y); return bu;
  }
  render(scene, cam, o) {
    GI.ciz(this.R, cam, U.uNight.value, Post.ic); // gece ışık haritası
    const R = this.R, s = R.getDrawingBufferSize(this._s || (this._s = V2())), n = U.uNight.value, e = U.uSunDir.value.y; this.size(s.x, s.y); R.setRenderTarget(this.rt); R.clear(); R.render(scene, cam); const ac = R.autoClear; R.autoClear = false; const M = this.mips; let src = this.rt; const u = this.fin.uniforms, A = this.ar, dis = scene !== ISK.sky?.scene, ic = Post.ic || dis || GI.ic, bu = this.renk(u, ic);
    if (A) {
      const a = this.aom.uniforms, E = cam.projectionMatrix.elements, h = this.hum.uniforms; this.lin.uniforms.t.value = u.dp.value = this.rt.depthTexture; u.nf.value.set(cam.near, cam.far); this.pass(this.lin, A[0]); a.t.value = h.t.value = A[0].texture; a.tn.value.set(1 / E[0], 1 / E[5]); a.px.value.set(1 / A[0].width, 1 / A[0].height); this.pass(this.aom, A[1]);
      // huzme gücü: alçak güneşte belirgin, öğlen hafif; siste ve yağmur sonrası artar, kapalı gökte söner
      const sis = clamp((ISK.sky?.sisY || 0) / .0095, 0, 1), hz = ic || e < -.05 ? 0 : (lerp(.012, .042, smooth(.5, .06, e)) + .2 * sis) * smooth(-.05, .01, e) * (1 - .85 * smooth(.75, 1.05, bu)); u.hz.value = hz; h.ac.value = hz > .0005 ? 1 : 0; h.cw.value.copy(cam.matrixWorld);
      if (!ic) this.pass(this.hum, A[3]); this.aob.uniforms.t.value = A[1].texture; this.aob.uniforms.h.value = ic ? this.black : A[3].texture; this.pass(this.aob, A[2]);
    } else u.dp.value = null; u.ao.value = A ? A[2].texture : this.black; u.ak.value = A ? ic ? .5 : 1.05 : 0; Post.ic = 0; u.sh.value = this.Q.mobile ? 0 : .9;
    // göz uyumu (her ikinci karede): öğle ortalaması k.x, tünelde açılır, karanlıktan çıkınca kısılır
    if (++this.gi % 2 === 0 || this.gic !== scene) { const k = this.g2.uniforms.k.value, t = performance.now(), dt = Math.min((t - this.gt) / 1000, .5), G = this.gr; this.gt = t; k.set(lerp(lerp(-2.7, -1.9, smooth(.08, .45, e)), -4.6, n), lerp(.36, .22, n), ic ? 0 : lerp(.42, .2, n), this.gic !== scene ? 1 : 1 - Math.exp(-dt * 1.5)); this.gic = scene; this.g1.uniforms.t.value = this.rt.texture; this.pass(this.g1, G[0]); this.g2.uniforms.t.value = G[0].texture; this.g2.uniforms.e.value = G[1].texture; this.pass(this.g2, G[2]); G.push(G.splice(1, 1)[0]); } u.gz.value = this.gr[1].texture;
    const gu = smooth(.0, .25, e) * (1 - n); this.down.uniforms.es.value.set(lerp(.95, 1.7, gu), lerp(2.4, 4.2, gu)); M.forEach((m, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.pass(this.down, m); src = m; }); for (let i = M.length - 1; i > 0; i--) { this.up.uniforms.t.value = M[i].texture; this.up.uniforms.px.value.set(1 / M[i].width, 1 / M[i].height); this.up.uniforms.k.value = .85; this.pass(this.up, M[i - 1]); }
    u.t.value = this.rt.texture; u.b.value = M.length ? M[0].texture : this.black; u.bl.value = lerp(.16, .2, n); u.sp.value = this.Q.blur ? o.speed || 0 : 0; u.ex.value = Math.max(o.exposure || 1, 1 + .2 * smooth(.3, -.02, e)) * GI.goz * (ic ? 1 : lerp(1, .86, smooth(.08, .4, e))); /* alacakaranlıkta göz hafifçe açılır */ u.nt.value = n; u.pk.value = GI.parlak; u.tm.value = (U.uTime.value * 7) % 1; u.fl.value = o.flash || 0; this.pass(this.fin, null); R.autoClear = ac;
  }
}
