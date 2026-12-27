// ARABA HASARI, çizim yanı: göçük, buruşma, çizik, cam çatlağı, kırık far, sarkan tampon. car.js buradan okur, oyun mantığı hasar.js'te.
// Göçükler arabaya özel sayılardır (en çok 8), gövde köşe gölgelendiricisinde ezilir: işlemcide ağ kopyalanmaz, kapı, bagaj, dış parça ve gölge kendiliğinden uyar.
import { THREE, rep, std } from './gfx.js';
const V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d); export const HN = 8; const SIF = Array.from({ length: HN }, () => V4());
/* uHn: göçük sayısı, parça kipi (1 ön tampon, 2 arka tampon tek başına), -, - | uHa: temas x y z, derinlik (eksi: yalnız çizik) | uHb: içe yön x z (0,0: tavan), yarı en, yarı boy
   uHk: kaput y, ön cam dibi z, arka cam dibi z, bel y | uHr: tampon bölgesi ön z y, arka z y | uHt: ön tampon açısı (9: düştü), sarkan yan, arka açı, yan
   uHc: ön cam 0..2, sol, sağ, arka cam gitti | uHm: çatlak ortası x y, tohum | uHf: kırık lamba ön sol, ön sağ, arka sol, arka sağ | uHp: plaka açısı ön arka, y ön arka */
export const hsrU = () => ({ uHn: { value: V4() }, uHa: { value: SIF }, uHb: { value: SIF }, uHk: { value: V4(99, 0, 0, 9) }, uHr: { value: V4(99, 0, -99, 0) }, uHt: { value: V4() }, uHc: { value: V4() }, uHm: { value: V4() }, uHf: { value: V4() }, uHp: { value: V4() } });
const VB = `uniform vec4 uHn,uHa[${HN}],uHb[${HN}],uHk,uHr,uHt;varying vec2 vHs;
#ifdef USE_INSTANCING
attribute vec4 hsA;
#endif
vec3 hsB(vec3 q,vec4 a,vec4 b){if(a.w<=0.)return vec3(0.);vec3 e=q-a.xyz;bool us=abs(b.x)+abs(b.y)<.01;vec3 u=us?vec3(0.,-1.,0.):vec3(b.x,0.,b.y);float t=us?e.x:e.z*b.x-e.x*b.y,y=us?e.z:e.y,m=(1.-smoothstep(b.z,b.z+.36,abs(t)))*(1.-smoothstep(b.w,b.w+.34,abs(y))),c=a.w,d=dot(e,u),g=1.-smoothstep(-.02,.3+2.6*c,d);
vec3 r=vec3(0.);if(m<=0.)return r;float s=a.x*7.+a.z*3.;if(g>0.){float k=abs(sin(t*10.+s+sin(y*6.+s)*1.3))*.55+abs(sin(y*12.+t*4.+d*5.+s*2.))*.45;r=u*c*m*g*(.72+.46*k);r.y-=c*(abs(u.x)>.7?.07:.2)*m*g*sin(t*6.5+s);}
if(!us&&b.y<-.5&&q.z>uHk.y&&c>.05){float L=max(.55,a.z-uHk.y),x=clamp(d/L,0.,1.),f=1.-abs(2.*x-1.);r.y+=min(c*.5,.17)*f*(.8+.2*f)*smoothstep(uHk.x-.12,uHk.x+.03,q.y)*(1.-smoothstep(b.z+.1,b.z+.75,abs(t)));}
if(!us&&b.y>.5&&q.z<uHk.z&&c>.08){float L=max(.4,uHk.z-a.z),x=clamp(d/L,0.,1.),f=1.-abs(2.*x-1.);r.y+=min(c*.4,.12)*f*smoothstep(uHk.x-.1,uHk.x+.05,q.y)*m;}return r;}
vec3 hsT(vec3 q){
#ifdef USE_INSTANCING
return hsB(q,vec4(hsA.x,.6,hsA.y,hsA.z),vec4(sin(hsA.w),cos(hsA.w),.42,.42));
#else
vec3 r=vec3(0.);int n=int(uHn.x+.5);for(int i=0;i<${HN};i++){if(i>=n)break;r+=hsB(q,uHa[i],uHb[i]);}return r*min(1.,.5/max(length(r),.01));
#endif
}
float hsC(vec3 q,vec3 n,vec4 a,vec4 b){vec3 e=q-a.xyz;bool us=abs(b.x)+abs(b.y)<.01;vec3 u=us?vec3(0.,-1.,0.):vec3(b.x,0.,b.y);float c=max(a.w,0.),t=us?e.x:e.z*b.x-e.x*b.y,y=us?e.z:e.y;return (1.-smoothstep(b.z*.7,b.z+.22,abs(t)))*(1.-smoothstep(b.w*.7,b.w+.2,abs(y)))*(1.-smoothstep(.02,.12+c*1.1,dot(e,u)))*mix(.25,1.,smoothstep(-.1,.45,-dot(n,u)))*(a.w<0.?min(1.,-a.w*9.):min(1.,.3+c*3.));}
float hsS(vec3 q,vec3 n){
#ifdef USE_INSTANCING
return hsC(q,n,vec4(hsA.x,.6,hsA.y,hsA.z),vec4(sin(hsA.w),cos(hsA.w),.42,.42));
#else
float s=0.;int k=int(uHn.x+.5);for(int i=0;i<${HN};i++){if(i>=k)break;s=max(s,hsC(q,n,uHa[i],uHb[i]));}return s;
#endif
}
vec3 hsZ(vec3 q,vec2 s,float hy,float w,float on){float hx=-s.y*w*.72,dx=q.x-hx,dy=q.y-hy,c=cos(s.x),k=sin(s.x)*s.y;return vec3(hx+dx*c+dy*k,hy+dy*c-dx*k,q.z+on*abs(dx)*s.x*.55);}
void hasarla(inout vec3 p,inout vec3 n){vHs=vec2(0.);
#ifdef USE_INSTANCING
if(hsA.z<=0.)return;
#else
if(uHn.x+uHn.y+uHt.x+uHt.z<.001)return;
#endif
vec3 q=p,r=hsT(q);vHs.x=hsS(q,n);
#ifndef HSG
if(dot(r,r)>1e-7){const float e=.012;vec3 a=vec3(1.,0.,0.)+(hsT(q+vec3(e,0.,0.))-r)/e,b=vec3(0.,1.,0.)+(hsT(q+vec3(0.,e,0.))-r)/e,c=vec3(0.,0.,1.)+(hsT(q+vec3(0.,0.,e))-r)/e,m=cross(b,c)*n.x+cross(c,a)*n.y+cross(a,b)*n.z;float l=length(m);if(l>1e-4){m/=l;n=dot(m,n)<-.1?normalize(n+m*.6):m;}}
#endif
p+=r;
#ifndef USE_INSTANCING
float on=step(uHr.x,q.z)*step(q.y,uHr.y),ar=step(q.z,uHr.z)*step(q.y,uHr.w);if(uHn.y>.5){if((uHn.y>1.5?ar:on)<.5){vHs.y=1.;p=vec3(0.,.3,0.);}}
else if(on>.5&&uHt.x>0.){vHs.y=1.;p=uHt.x>8.?vec3(0.,.3,0.):hsZ(p,uHt.xy,uHr.y,uHn.z,1.);}
else if(ar>.5&&uHt.z>0.){vHs.y=1.;p=uHt.z>8.?vec3(0.,.3,0.):hsZ(p,uHt.zw,uHr.w,uHn.z,-1.);}
#endif
}
`, PL = `uniform vec4 uHp;void hsPl(inout vec3 p){bool f=p.z>0.;float a=f?uHp.x:uHp.y,hy=(f?uHp.z:uHp.w)+.04;if(a>0.){vec2 e=p.xy-vec2(f?-.2:.2,hy);float s=f?1.:-1.,c=cos(a),k=sin(a)*s;p.xy=vec2(f?-.2:.2,hy)+vec2(e.x*c+e.y*k,e.y*c-e.x*k);p.z+=s*.02;}}\n`;
const KS = '#include <clipping_planes_fragment>', KD = KS + '\nif(vHs.y>.01&&vHs.y<.99)discard;', KK = 'vec2 kk=', RG = 'roughnessFactor=mix(roughnessFactor,.94';
// boya: sıyrık çizgiler, astar ve çıplak sac; koyu parçada açık çizik
const CZF = `
float czL(vec2 q,float f){float r=q.y*f+(texture2D(uNoise,vec2(q.x*.09,.3+f*.01)).r-.5)*f*.09,i=floor(r),a=abs(fract(r)-.5),h=fract(sin(i*12.9898+f)*43758.547),w=fwidth(r),L=smoothstep(.0,.25,sin((q.x+h*7.)*(1.7+h*3.6)+h*20.)-.15-h*.5);return (1.-smoothstep(.1+.24*h,.16+.24*h+w,a))*L*min(1.,1.3/(.6+w));}`;
const CZ = body => `float hK=0.,hs=vHs.x;vec2 hq=vec2(0.);if(hs>.02){vec3 hn=abs(normalize(vN));hq=hn.x>.6?vO.zy:hn.y>.7?vO.zx:vO.xy;float hb=texture2D(uNoise,hq*vec2(.37,.9)+.13).g,hd=smoothstep(.12,.55,hs+(hb-.5)*1.3),h1=max(czL(hq,19.)*.8,czL(hq+.37,53.)),h2=smoothstep(.66,.7,texture2D(uNoise,hq*2.7+.5).r+.16*hs)*smoothstep(.3,.8,hs);${body ? 'float hc=smoothstep(.4,.6,mk.b);hd*=1.-hc;h2*=mk.r*(1.-hc);if(hc>.5&&vHs.x>.12)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.54,.56),smoothstep(.5,.62,texture2D(uNoise,hq*3.7).r)*.7);' : ''}diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.07*vHs.x),vec3(.235,.23,.225),max(h1*hd*.5,h2*.7));hK=max(h1*h1*hd*smoothstep(.35,.75,hs),h2*step(.74,texture2D(uNoise,hq*2.7+.5).r+.16*hs));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.45),hK*.8);}\n`;
const CRK = `float hsCrk(vec3 o){float hC=0.;if(uHc.x>0.){vec2 p=vec2(o.x-uHm.x,(o.y-uHm.y)*1.75);float r=length(p),a=atan(p.y,p.x),n1=texture2D(uNoise,p*.9+uHm.z).r,R=uHc.x>1.5?1.25:.42,fw=fwidth(r)*.62+.0006;
float f=fract(a*2.0690143+(n1-.5)*1.1+uHm.z),l=min(f,1.-f)*.4833*r,q=fract(r*8.+n1*1.7),o=min(q,1.-q)*.125;hC=(1.-smoothstep(fw*.4,fw*1.6,l))*smoothstep(R,R*.45,r+n1*.2);hC=max(hC,(1.-smoothstep(fw*.4,fw*1.5,o))*smoothstep(R*.62,R*.3,r)*step(.42,texture2D(uNoise,p*2.3+.4).g)*.8);hC=max(hC*.72,smoothstep(.055,.012,r)*.9);if(uHc.x>1.5)hC=max(hC,smoothstep(.52,.72,texture2D(uNoise,p*5.).b)*smoothstep(.55,.1,r)*.6);}return hC;}`;
const CAM = `float hC=0.;{float hw=diffuseColor.r<.05&&diffuseColor.r<=diffuseColor.b+.004?1.:0.;if(hw>.5){if(uHc.x+uHc.y+uHc.z+uHc.w>0.){vec3 hn=normalize(vN);if(hn.z>.12&&abs(hn.x)<.7){hC=hsCrk(vO);}
else{float gi=hn.z<-.12&&abs(hn.x)<.7?uHc.w:vO.x>0.?uHc.y:uHc.z;if(gi>.5){if(vO.y>uHk.w+.015+.1*texture2D(uNoise,vec2(vO.z*1.9+vO.x*1.3,.37)).r*step(.55,texture2D(uNoise,vec2(vO.z*.8+vO.x,.71)).g))discard;hC=.35;}}}}
else{float hb=abs(vO.x)>.2?(vO.z>0.?(vO.x>0.?uHf.x:uHf.y):(vO.x>0.?uHf.z:uHf.w)):0.;if(hb>.5){if(texture2D(uNoise,vO.xy*4.3+vO.z*2.).r>.4)discard;hC=.3;}}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.75,.77),hC);}\n`;
const LMB = `float hL=1.;{float hb=vO.z>0.?(vO.x>0.?uHf.x:uHf.y):(vO.x>0.?uHf.z:uHf.w);hL=1.-hb*smoothstep(.12,.26,abs(vO.x));hL*=1.-smoothstep(.16,.4,vHs.x)*(1.-step(.5,uHn.x));diffuseColor.rgb*=mix(.32,1.,hL);}\n`;
const GOV = (sh, pl) => { rep(sh, 'vertexShader', '#include <common>', '#include <common>\n' + VB + (pl ? PL : '')); rep(sh, 'vertexShader', '#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 hsP=position;${pl ? 'hsPl(hsP);' : ''}hasarla(hsP,objectNormal);${pl ? 'if(uHn.x>.5)hsP.z+=sign(position.z)*min(.06,length(hsT(position))*.38);' : ''}`); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\ntransformed=hsP;'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec2 vHs;'); rep(sh, 'fragmentShader', KS, KD); };
const EK = {
  boya(sh, b) { rep(sh, 'fragmentShader', 'void main() {', CZF + '\nvoid main() {'); rep(sh, 'fragmentShader', KK, CZ(b) + KK); rep(sh, 'fragmentShader', RG, 'roughnessFactor=mix(roughnessFactor,.4,hK);metalnessFactor=mix(metalnessFactor,.7,hK);' + RG); rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vHs.x>.05)normal=normalize(normal+(texture2D(uNoise,hq*3.1).rgb-.5)*.13*vHs.x+(texture2D(uNoise,hq*11.).rgb-.5)*.1*vHs.x);'); rep(sh, 'fragmentShader', 'material.clearcoat*=1.-kA;', 'material.clearcoat*=(1.-kA)*(1.-hK);'); },
  cam(sh) { rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nuniform vec4 uHc,uHm,uHf,uHk;'); rep(sh, 'fragmentShader', 'void main() {', CRK + '\nvoid main() {'); rep(sh, 'fragmentShader', KK, CAM + KK); rep(sh, 'fragmentShader', '+kk.y*.8));', '+kk.y*.8));cA=max(cA,hC*.8);'); },
  lamba(sh) { rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nuniform vec4 uHf,uHn;'); rep(sh, 'fragmentShader', KK, LMB + KK); rep(sh, 'fragmentShader', 'totalEmissiveRadiance*=mP*', 'totalEmissiveRadiance*=hL*mP*'); },
};
const sar = (m, f) => { if (!m) return m; const e = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { e.call(this, sh, r); f(sh); }; return m; };
// carMaterials çıkışı: her tür malzemeye aynı kod girer, program anahtarı değişmez
export function hsrMat(m) { sar(m.body, sh => { GOV(sh); EK.boya(sh, 1); }); sar(m.paint, sh => { GOV(sh); EK.boya(sh, 0); }); sar(m.trim, sh => GOV(sh)); sar(m.glass, sh => { GOV(sh); EK.cam(sh); }); for (const l of [m.head, m.tail]) sar(l, sh => { GOV(sh); EK.lamba(sh); }); return m; }
export const hsrDuz = (m, pl) => sar(m, sh => GOV(sh, pl)); // plaka (pl), çıkartma: yalnız ezilir. D (dirtU) malzemede zaten bağlı olmalı
// gölge: ezilen sac kendi eski kabuğunun gölgesinde kalmasın
const golge = D => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, D); rep(sh, 'vertexShader', '#include <common>', '#include <common>\n#define HSG\n' + VB); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n{vec3 hN=vec3(0.,1.,0.);hasarla(transformed,hN);}'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec2 vHs;'); rep(sh, 'fragmentShader', KS, KD); }; m.customProgramCacheKey = () => 'hasargolge'; return m; };
// iç kamerada dış cam gizlenir: ön camdaki çatlak ayrı, ince bir kat olarak çizilir
export function catlak(v) { const M = v.M, g = new THREE.BufferGeometry(); g.index = M.glass.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, M.glass.getAttribute(k)); const m = std({ color: 0xeef4f6, roughness: .7, transparent: true, depthWrite: false, side: THREE.DoubleSide }, sh => { Object.assign(sh.uniforms, v.m.dirt); sh.uniforms.tMask = { value: M.atlas.mask }; GOV(sh); rep(sh, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vO,vN;varying vec2 vUh;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN=normal;vUh=uv;'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vO,vN;varying vec2 vUh;uniform sampler2D tMask,uNoise;uniform vec4 uHc,uHm;' + CRK); rep(sh, 'fragmentShader', '#include <color_fragment>', '#include <color_fragment>\nif(texture2D(tMask,vUh).b<.5||vN.z<.12||abs(vN.x)>.7)discard;diffuseColor.a=hsCrk(vO)*1.15;if(diffuseColor.a<.01)discard;'); }, 'hsrcam'), o = new THREE.Mesh(g, m); o.renderOrder = 3; o.visible = false; return o; }
// CarView kurucusunun sonunda: plaka, gölge
export function hsrGor(v) { hsrDuz(v.pm, 1); if (v.M.lod) return; const g = v.hsG = golge(v.m.dirt), B = v.M; for (const o of v.b.children) if (o.isMesh && o.castShadow && (o.geometry === B.body || o.geometry === B.trim || o.geometry === B.paint)) o.customDepthMaterial = g; }
