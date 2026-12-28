// Kişi malzemeleri: ten, göz, saç, kumaş gölgelendiricileri ve karakterin kendi ışığı (yakın gölge, gök kapanması, sokak lambası, ayak altı).
// API: malzeme(tur, doku, secenek) → THREE.MeshStandardMaterial. tur: 'ten' (göz de bunun içinde) | 'goz' | 'sac' | 'kumas' | 'deri' | 'metal' | 'tek' | 'cam'
//   doku: { map, normalMap }, secenek: { sv: -1 | 0 | 1 | 2, u: degiskenler() } ; aynı kişinin bütün malzemeleri aynı 'u'yu paylaşır
//   u: uBakis (göz kayması, -1..1), uBebek (göz bebeği .7..1.5), uKapak (kapak kapalılığı 0..1), uTer (0..1), uSoguk (0..1), uIslak (0..1), uAdale
//   köşe öznitelikleri: aDet (uv, metre; saçta kartın kendi uv'si, v 0 kök .. 1 uç), aKt (ten: eğrilik, incelik, saç dibi/yağ, kızarma | kumaş: tür1/255, tür2/255, uç serbestliği, - | saç: -, -, uç serbestliği 'aUc', -)
//   KANCA.kose: [{ ad, uni, on, govde }] köşe gölgelendiricisine ek (yüz canlılığı, kumaş sallanması): on = '#include <common>' sonrası, govde = '#include <begin_vertex>' sonrası (transformed)
import * as THREE from '../lib/three.module.min.js';
import { U, GI, std, rep } from './gfx.js'; import { uret, bosDizi, sacilma, TABLO, KUMAS, GOZENEK, INCE, KIRIS, DAMLA, kumasNo } from './kisi-doku.js';
export { KUMAS, kumasNo }; export const KANCA = { kose: [] };
const C = THREE.ShaderChunk, V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), kis = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, yum = (x, a, b) => { x = kis((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// ---------- ortak dokular ----------
const tDet = { value: bosDizi() }, tSss = { value: null }, tKg = { value: null }, tKs = { value: null }, uKmA = { value: TABLO.map(a => V4(a[0], a[1], a[2], a[3])) }, uKmB = { value: TABLO.map(a => V4(a[4], a[5], a[6], a[7])) }, uYer = { value: V4(.2, .2, .18, 0) };
export const golgeDokulari = (d, g) => { tKg.value = d; tKs.value = g; };
let kur1 = 0; export function hazirla(mob) { if (kur1) return; kur1 = 1; if (!mob) tSss.value = sacilma(); const g = uret(mob ? 128 : 256), ad = () => { const r = g.next(); if (r.done) { const e = tDet.value; tDet.value = r.value; e.dispose(); } else setTimeout(ad, mob ? 14 : 2); }; ad(); }
export const degiskenler = () => ({ uBakis: { value: new THREE.Vector2() }, uBebek: { value: 1 }, uKapak: { value: 0 }, uTer: { value: 0 }, uSoguk: { value: 0 }, uIslak: { value: 0 }, uAdale: { value: 0 }, uKgM: { value: new THREE.Matrix4() }, uKsM: { value: new THREE.Matrix4() }, uKgY: { value: V4(0, 0, 1, -1) }, uKgK: { value: V4() }, uKsY: { value: V4() } });

// ---------- gölgelendirici ----------
const KOSE = `attribute vec2 aDet;attribute vec4 aKt;varying vec2 vDet;varying vec4 vKt;
#define aUc aKt.z
`;
const ORTAK = T => `varying vec2 vDet;varying vec4 vKt;uniform sampler2DArray tDet;uniform sampler2D tKs;uniform sampler2DShadow tKg;uniform mat4 uKgM,uKsM;uniform vec4 uKgY,uKgK,uKsY;uniform float uNight,uIslak,uTer,uSoguk;
float kS=1.,kGl=1.,kAo=1.,kKar=0.,kLid=1.,kGz=0.,kIr=0.,kCv=.3,kIn=0.,kDis=2.;vec3 kNg,kNi,kWp,kNw,kUp,kSc=vec3(0.),kT,kHr;vec4 kTb=vec4(0.);
// karakterin kendi dar gölge haritası: uKgY = karo (x, y, boy) + ışık türü (0 güneş, 1 lamba, 2 far, eksi: yok), uKgK = güç, gök kapanması, yarı gölge, kaydırma
float kKendi(vec3 w,vec3 n,float ek){if(uKgY.w<-.5||uKgK.x<.004)return 1.;vec4 q=uKgM*vec4(w+n*uKgK.w,1.);vec3 a=abs(q.xyz-.5);float kn=smoothstep(.498,.43,max(a.x,a.y));if(kn<=0.||q.z>.999)return 1.;vec2 u=uKgY.xy+q.xy*uKgY.z;float z=q.z-ek,p=uKgK.z*uKgY.z,s;
${T ? `float e=p*.72;s=texture(tKg,vec3(u,z))*2.+texture(tKg,vec3(u+vec2(p,0.),z))+texture(tKg,vec3(u-vec2(p,0.),z))+texture(tKg,vec3(u+vec2(0.,p),z))+texture(tKg,vec3(u-vec2(0.,p),z))+texture(tKg,vec3(u+vec2(e,e),z))+texture(tKg,vec3(u-vec2(e,e),z))+texture(tKg,vec3(u+vec2(e,-e),z))+texture(tKg,vec3(u-vec2(e,-e),z));s*=.1;` : 's=(texture(tKg,vec3(u+vec2(p,p*.4),z))+texture(tKg,vec3(u-vec2(p,p*.4),z))+texture(tKg,vec3(u+vec2(-p*.4,p),z))+texture(tKg,vec3(u-vec2(-p*.4,p),z)))*.25;'}
return mix(1.,s,kn*uKgK.x);}
// göğün ne kadarı görünüyor: üstten bakan derinlik haritasının bulanık okunuşu (çene altı, koltuk altı, bacak arası, şapka altı)
float kGok(vec3 w,vec3 n){if(uKsY.w<.5)return 1.;vec4 q=uKsM*vec4(w+n*.022,1.);vec3 a=abs(q.xyz-.5);float kn=smoothstep(.495,.42,max(a.x,a.y));if(kn<=0.)return 1.;vec2 u=uKsY.xy+q.xy*uKsY.z,o=vec2(.015,.036)*uKsY.z;vec2 m=${T ? '(textureLod(tKs,u+o,3.0).rg+textureLod(tKs,u-o,3.0).rg+textureLod(tKs,u+vec2(-o.y,o.x),3.0).rg+textureLod(tKs,u+vec2(o.y,-o.x),3.0).rg)*.25' : 'textureLod(tKs,u,3.2).rg'};float t=q.z-.004-m.x;if(t<=0.)return 1.;float v=max(m.y-m.x*m.x,3e-5),p=clamp((v/(v+t*t)-.12)/.88,0.,1.);return mix(1.,mix(p,1.,smoothstep(.10,.42,t)*.55),kn);}
mat3 getTangentFrame2(vec3 p,vec3 N,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 a=dFdx(uv),b=dFdy(uv);vec3 q1p=cross(q1,N),q0p=cross(N,q0),T=q1p*a.x+q0p*b.x,B=q1p*a.y+q0p*b.y;float d=max(dot(T,T),dot(B,B));return mat3(T*inversesqrt(d+1e-20),B*inversesqrt(d+1e-20),N);}
void kOrtak(){kWp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;kUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);kDis=length(vViewPosition);}
`;
// ışık döngüsü: kendi gölgesi + ana gölge haritasının kendi bedenini saymaması (uKsY.w > 1.5: açık havada ayakta)
const DONGU = () => { const L = C.lights_fragment_begin, i = L.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), j = L.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )'), k = L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); const cag = 'RE_Direct( directLight,'; return L.slice(0, j) + L.slice(j, i).replace(cag, 'kS=uKgY.w>1.5?kGl:1.;' + cag) + L.slice(i, k).replace(cag, 'kS=uKgY.w>-.5&&uKgY.w<.5?kGl:1.;' + cag).replace('vDirectionalShadowCoord[ i ] )', 'vDirectionalShadowCoord[ i ]-vec4(0.,0.,uKsY.w>1.5?.00068:0.,0.) )') + 'kS=1.;\n' + L.slice(k); };
const FIZ = (govde) => { const P = C.lights_physical_pars_fragment, a = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', b = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', d = 'void RE_Direct_Physical('; if (!P.includes(a) || !P.includes(b)) console.warn('kişi ışığı: parça yok'); return P.replace(a, 'kDirekt(directLight,geometryNormal,geometryViewDir,material,reflectedLight);').replace(b, '').replace(d, govde + '\n' + d); };
// gece-isik.js'in eklediği satırlar: lamba payı yönlü (kendi gölgesiyle), gerisi yumuşak
const GECE = (sh, yay) => { const f = sh.fragmentShader, a = 'reflectedLight.directDiffuse+=giIsik(gw,gn)*material.diffuseColor;', b = 'reflectedLight.directSpecular+=min(gi_S*nl*'; if (!f.includes(a)) { console.warn('kişi gece ışığı: satır yok'); return; } sh.fragmentShader = f.replace(a, `vec3 kG=giIsik(gw,gn);{float n_=dot(gn,gi_L),s_=uKgY.w>.5&&uKgY.w<1.5?kGl:1.;vec3 d_=gi_S*max(n_,0.),i_=max(kG-d_,vec3(0.));reflectedLight.directDiffuse+=(gi_S*${yay}*s_+i_*mix(1.,kAo,.85))*material.diffuseColor;}`).replace(b, 'reflectedLight.directSpecular+=min((uKgY.w>.5&&uKgY.w<1.5?kGl:1.)*kLid*gi_S*nl*'); };
const CEVRE = `
{float ko=kAo;vec3 kc=vec3(ko);kc=mix(kc,pow(vec3(max(ko,.02)),vec3(.93,.99,1.01)),kKar);iblIrradiance*=kc;irradiance*=kc;if(!(radiance.r+radiance.g+radiance.b<7.))radiance=vec3(2.2);if(kGz>.5)radiance=min(radiance,vec3(mix(1.1,.35,smoothstep(.8,4.,kDis))));radiance*=mix(ko,1.,.15)*kLid;
// gece sokağın dağınık ışığı
irradiance+=vec3(1.,.8,.56)*(uNight*.36*(.55+.45*dot(geometryNormal,kUp)))*kc;}`;
const GI_KARIS = 'float kGa=kGok(kWp,kNw);float kUy=dot(kNw,vec3(0.,1.,0.));kAo*=mix(1.,kGa,uKgK.y*mix(.50,.68,smoothstep(-.3,.6,kUy)));kGl=kKendi(kWp,kNw,0.);';

// son süzgeç: sayı olmayan ya da sonsuz tek piksel, ışıma geçişinde beyaz leke olup yayılıyordu
const SUZ = en => `{float t_=outgoingLight.r+outgoingLight.g+outgoingLight.b;if(isnan(t_)||isinf(t_))outgoingLight=diffuseColor.rgb*.3;outgoingLight=clamp(outgoingLight,vec3(0.),vec3(${en}));}
#include <opaque_fragment>`;

// ----- ten + göz -----
const TEN = T => FIZ(`uniform sampler2D tSss;uniform vec2 uBakis;uniform float uBebek,uKapak;
void kDirekt(const in IncidentLight L,const in vec3 N,const in vec3 V,const in PhysicalMaterial m,inout ReflectedLight r){vec3 l=L.direction,c=L.color;
if(kGz>.5){float nl=dot(N,l),w=saturate((dot(kNg,l)+.3)/1.3),q=saturate(dot(kNi,l));q=q*.62+.75*q*q*q*q;c*=mix(kS,1.,.12)*kLid;r.directDiffuse+=c*mix(w*vec3(1.,.95,.93),vec3(q),kIr)*BRDF_Lambert(m.diffuseColor);PhysicalMaterial p=m;p.roughness=mix(.15,.34,smoothstep(1.,5.,kDis));r.directSpecular+=min(saturate(nl)*c*kS*BRDF_GGX(l,V,N,p),vec3(mix(1.8,.7,smoothstep(1.,5.,kDis))));return;}
float g=dot(kNg,l),n=dot(N,l);vec3 a=mix(vec3(n),vec3(g),vec3(.82,.52,.26)),s;
${T ? 's=vec3(texture2D(tSss,vec2(a.r*.5+.5,kCv)).r,texture2D(tSss,vec2(a.g*.5+.5,kCv)).g,texture2D(tSss,vec2(a.b*.5+.5,kCv)).b);' : 'vec3 w=vec3(.34,.13,.07)*(.25+kCv);s=clamp((a+w)/(1.+w),0.,1.);s*=s*.25+.75;'}
vec3 gs=mix(vec3(pow(kS+.0001,.92),pow(kS+.0001,.98),kS),vec3(1.,.97,.93),.12);
vec3 gec=vec3(1.,.34,.19)*(kIn*(.34*saturate(.35-g)+.62*pow(saturate(dot(V,-normalize(l+N*.35))),4.)))*max(kS,kIn*.8);
r.directDiffuse+=c*(s*gs+gec)*BRDF_Lambert(m.diffuseColor);
float nl=saturate(n);if(nl>0.){PhysicalMaterial p=m;${T ? 'p.roughness=max(m.roughness*.70,.12);vec3 y=BRDF_GGX(l,V,N,p)*.42;p.roughness=min(m.roughness*1.35,1.);y+=BRDF_GGX(l,V,N,p)*.58;' : 'vec3 y=BRDF_GGX(l,V,N,p);'}r.directSpecular+=y*(nl*kS)*c;}}`);
const GOZ_UV = en => `if(vMapUv.x>${(.27710 * en).toFixed(5)}&&vMapUv.x<${(.49740 * en).toFixed(5)}&&vMapUv.y<.4378){kGz=1.;vec3 gn=normalize(vNormal),gv=normalize(vViewPosition);mat3 gt=getTangentFrame2(-vViewPosition,gn,vMapUv);vec3 gT=normalize(gt[0]),gB=normalize(gt[1]);vec2 e=(vMapUv-vec2(${(568 / 2048 * en).toFixed(5)},0.))/vec2(${(448 / 2048 * en).toFixed(5)},.4375),c=e-.5-uBakis*.12;float r=length(c)*5.,ic=1.-smoothstep(.96,1.06,r);
vec2 vt=vec2(dot(gv,gT),dot(gv,gB));float d=.62*max(1.-r*r,0.)*ic;c-=vt/1.376/sqrt(max(1.-dot(vt,vt)/1.9,.2))*d*.2;float r2=length(c)*5.,pe=.42*uBebek,rt=r2<pe?r2/pe*.42:.42+(r2-pe)/(1.-pe)*.58;if(r2<1.)c*=rt/max(r2,1e-4);kIr=ic;
kUv=vec2(${(568 / 2048 * en).toFixed(5)},0.)+clamp(c+.5,.01,.99)*vec2(${(448 / 2048 * en).toFixed(5)},.4375);
kNi=normalize(gn-(gT*c.x+gB*c.y)*5.*.55);kNg=normalize(gn+(gT*(e.x-.5-uBakis.x*.12)+gB*(e.y-.5-uBakis.y*.12))*5.*.34*(1.-smoothstep(.85,1.2,r)));
float ly=(e.y-.5)*5.,lx=abs(e.x-.5)*5.;kLid=mix(.30,1.,smoothstep(-1.02,-.18,ly-uKapak*1.5+.10*lx*lx))*mix(.72,1.,smoothstep(1.25,.65,ly))*mix(.62,1.,smoothstep(2.1,1.2,lx));}
`;
const tenK = (T, en) => sh => {
  rep(sh, 'fragmentShader', '#include <common>', '#include <common>\n' + ORTAK(T)); rep(sh, 'fragmentShader', '#include <lights_physical_pars_fragment>', TEN(T));
  rep(sh, 'fragmentShader', '#include <map_fragment>', `kOrtak();
#ifdef USE_NORMALMAP_TANGENTSPACE
vec4 kN4=texture2D(normalMap,vNormalMapUv);
#else
vec4 kN4=vec4(.5,.5,1.,1.);
#endif
float kSa=0.;float kVo=step(kN4.a,.95),kAg=step(.2773,vMapUv.x)*step(vMapUv.x,.4961)*step(.4385,vMapUv.y)*step(vMapUv.y,.5469);vec2 kUv=vMapUv;kCv=clamp(vKt.x,.03,.97);kIn=vKt.y;kKar=1.;
${GOZ_UV(en)}vec4 kD=texture2D(map,kUv);float kYa=smoothstep(${T ? '3.6,.9' : '1.8,.8'},kDis)*(1.-kAg);vec4 kP=vec4(.5);float kT1=0.;
if(kGz<.5){float bas=vMapUv.x<${(562 / 2048 * en).toFixed(5)}?1.:0.;if(kYa>.01){kP=texture(tDet,vec3(vDet/${T ? '.031' : '.034'},bas>.5?${GOZENEK}.:${INCE}.));${T ? `vec4 k2=texture(tDet,vec3(vDet.yx/.0137+.37,${INCE}.));kP=mix(kP,k2,.32);` : ''}kP=mix(vec4(.5),kP,kYa);}
kD.rgb*=.56+.88*kP.b;vec3 kz=vec3(1.06,.80,.77);kD.rgb*=mix(vec3(1.),kz,vKt.w*(.42+.58*uSoguk));${T ? 'if(kYa>.01){float kl=texture(tDet,vec3(vDet/.13+.21,5.)).r+texture(tDet,vec3(vDet.yx/.057,5.)).g-1.;kD.rgb*=1.+kl*kYa*vec3(.05,.17,.20);}' : ''}kT1=uTer*(.45+.75*vKt.z);kSc.x=max(uIslak*.58,kT1);kD.rgb*=1.-.10*uIslak;
kSa=(1.-smoothstep(.012,.05,dot(kD.rgb,vec3(.3,.55,.15))))*bas;kD.rgb*=1.-.35*kSa;
kSc.y=vKt.z*(1.-kSa);}else{kD.rgb=mix(kD.rgb,vec3(dot(kD.rgb,vec3(.3,.55,.15))),kIr*.52);kD.rgb*=mix(mix(.86,.62,smoothstep(.8,4.,kDis)),.86,kIr);}diffuseColor*=kD;`);
  rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=kGz>.5?mix(.16,.09,kIr)+.12*smoothstep(1.,5.,kDis):clamp(mix(mix(mix(.53,.43,kSc.y),kN4.b,kVo),.24,kAg)+(kP.a-.5)*.42,.2,.9);if(kGz<.5)roughnessFactor=mix(mix(roughnessFactor,.27,kSc.x*.85),.95,kSa);');
  rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', `if(kGz>.5){normal=kNg;kNg=normalize(vNormal);}else{vec2 kd=(kP.rg*2.-1.)*(1.1*kYa);
${T ? `if(kSc.x>.02&&kDis<2.6){vec4 da=texture(tDet,vec3(vDet/.038+vec2(0.,uIslak>.05?uTime*.015:0.),${DAMLA}.));float db=smoothstep(.02,.35,da.a)*smoothstep(1.-kSc.x,1.02-kSc.x*.55,texture(tDet,vec3(vDet/.31,${KIRIS}.)).r*.9+.1)*smoothstep(2.6,1.2,kDis);kd=mix(kd,(da.rg*2.-1.)*1.0,db);roughnessFactor=mix(roughnessFactor,.12,db);}` : ''}
#ifdef USE_NORMALMAP_TANGENTSPACE
vec3 mapN;mapN.xy=(kN4.xy*2.-1.)*normalScale;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));kAo*=mix(1.,min(kN4.a/.9,1.),kVo*.75);kNg=normalize(tbn*vec3(mapN.xy*.55,mapN.z));normal=normalize(tbn*mapN);
#else
kNg=normal;
#endif
if(dot(kd,kd)>1e-5){mat3 td=getTangentFrame2(-vViewPosition,normal,vDet);normal=normalize(normal+td[0]*kd.x+td[1]*kd.y);}
}kNw=normalize((vec4(kNg,0.)*viewMatrix).xyz);`);
  rep(sh, 'fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif(kGz<.5){material.specularColor=vec3(.030)*(.55+.9*kP.b)*(1.-.85*kSa);material.specularF90=.85*(1.-.9*kSa);}else{material.specularColor=vec3(.030);material.specularF90=mix(.6,.18,smoothstep(.8,4.,kDis));material.roughness=max(roughnessFactor,.09);}');
  rep(sh, 'fragmentShader', '#include <lights_fragment_begin>', GI_KARIS + '\n' + DONGU());
  rep(sh, 'fragmentShader', '#include <lights_fragment_maps>', C.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )', 'getIBLIrradiance( kGz>.5?geometryNormal:normalize(mix(geometryNormal,kNg,.6)) )') + CEVRE);
  GECE(sh, 'mix(vec3(max(n_,0.)),clamp((vec3(n_)+vec3(.20,.12,.08))/vec3(1.20,1.12,1.08),0.,1.),1.-kGz)');
  rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{float g_=max(dot(outgoingLight,vec3(.3,.5,.2)),1e-4),e_=mix(.55,1.06,smoothstep(.03,.80,g_))*(1.+.62*smoothstep(.24,.62,dot(diffuseColor.rgb,vec3(.3,.5,.2)))*(1.-kGz))*(1.-.35*kAg),h_=max(g_-.42,0.);vec3 o_=pow(max(outgoingLight,vec3(1e-5))/g_,vec3(e_))*mix(vec3(1.),vec3(1.01,.955,1.06),smoothstep(.08,.6,g_)*(1.-kGz));g_=min(g_,.42)+h_/(1.+h_*.85);if(kGz<.5){float s_=1.-min(o_.r,min(o_.g,o_.b))/max(o_.r,max(o_.g,o_.b)),q_=max(s_-.46,0.);o_=mix(vec3(dot(o_,vec3(.3,.5,.2))),o_,(min(s_,.46)+.20*(1.-exp(-q_/.20)))/max(s_,1e-3));}outgoingLight=o_*g_;}\n' + SUZ('kGz>.5?2.4:9.'));
};
// ----- kumaş, deri, metal: hepsi tek çizim; tür köşeden gelir -----
const KUM = FIZ(`void kDirekt(const in IncidentLight L,const in vec3 N,const in vec3 V,const in PhysicalMaterial m,inout ReflectedLight r){vec3 l=L.direction,c=L.color*kS;float n=dot(N,l),nl=saturate(n),w=kTb.w,h=1.-saturate(dot(N,V));vec3 sc=mix(vec3(.5),m.diffuseColor/max(max3(m.diffuseColor),.08),.65);
r.directDiffuse+=c*(saturate((n+w)/(1.+w))/(1.+w*.5))*BRDF_Lambert(m.diffuseColor);r.directSpecular+=c*nl*BRDF_GGX(l,V,N,m)*kTb.y;r.directDiffuse+=c*(kTb.x*pow(h,2.6)*saturate(n*.75+.25)*.34)*sc*(.25+max3(m.diffuseColor));}`);
const kumK = T => sh => {
  rep(sh, 'fragmentShader', '#include <common>', '#include <common>\n' + ORTAK(T) + 'uniform vec4 uKmA[10],uKmB[10];'); rep(sh, 'fragmentShader', '#include <lights_physical_pars_fragment>', KUM);
  rep(sh, 'fragmentShader', '#include <map_fragment>', `kOrtak();vec4 kD=texture2D(map,vMapUv),kN=texture2D(normalMap,vNormalMapUv);float kMt=smoothstep(.52,.95,kN.a),kB2=kN.a>.52?0.:smoothstep(.12,.30,kN.a);int kI=int((kB2>.5?vKt.y:vKt.x)*255.+.5);kI=clamp(kI,0,9);vec4 kA=uKmA[kI],kB=uKmB[kI];
float kYa=smoothstep(${T ? '9.,1.6' : '4.5,1.5'},kDis)*(1.-kMt);vec4 kP=vec4(.5);if(kYa>.01)kP=mix(kP,texture(tDet,vec3(vDet/kA.x,float(kI))),kYa);
diffuseColor.rgb*=kD.rgb*mix(vec3(1.),vec3(kP.b*2.),kB.x*(1.-kMt)*(kI==0?1.:.85));if(kI==0)diffuseColor.rgb+=vec3(.30,.33,.36)*smoothstep(.62,.95,kP.b)*kYa*.30*kD.a;
kTb=vec4(kA.z*(1.-kMt),mix(kB.z,1.,kMt),0.,kB.y*(1.-kMt));kAo=mix(1.,mix(kD.a,1.,vKt.w*.8),.62);`);
  rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(kN.b+(kA.w*(kN.b>.42?1.:.25)+(kP.a-.5)*.5)*(1.-kMt),.06,1.);');
  rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor=kMt;');
  rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', `vec3 mN;mN.xy=(kN.rg*2.-1.)*normalScale*(1.-.82*vKt.w);mN.z=sqrt(max(.02,1.-dot(mN.xy,mN.xy)));kNg=normalize(tbn*vec3(mN.xy*.8,mN.z));vec2 kd=(kP.rg*2.-1.)*(kA.y*.62);
${T ? `if(kB.w>.01&&kMt<.5){vec2 kr=texture(tDet,vec3(vDet/.43,${KIRIS}.)).rg*2.-1.;kd+=kr*(kB.w*.34);}` : ''}mN.xy+=kd*sign(normalScale.x);normal=normalize(tbn*mN);kNw=normalize((vec4(kNg,0.)*viewMatrix).xyz);
{float is=uIslak*smoothstep(-.35,.65,kNw.y)*(1.-kMt);is=clamp(is*1.15,0.,1.);bool su=kI==5||kI==8;diffuseColor.rgb*=1.-(su?.10:.46)*is;roughnessFactor=mix(roughnessFactor,su?.16:.40,is*(su?.85:.7));kTb.x*=1.-is;
${T ? `if(su&&is>.05&&kDis<4.){vec4 da=texture(tDet,vec3(vDet/.09,${DAMLA}.));float db=smoothstep(.02,.3,da.a)*is;normal=normalize(normal+tbn*vec3((da.rg*2.-1.)*db*1.3,0.));roughnessFactor=mix(roughnessFactor,.08,db);}` : ''}}`);
  rep(sh, 'fragmentShader', '#include <lights_fragment_begin>', GI_KARIS + '\n' + DONGU());
  rep(sh, 'fragmentShader', '#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + CEVRE + '\n{float h=1.-saturate(dot(geometryNormal,geometryViewDir));iblIrradiance*=1.+kTb.x*(1.3*h*h*h)*(.35+max3(material.diffuseColor))/(.12+max3(material.diffuseColor));radiance*=kTb.y;}');
  GECE(sh, '(saturate((n_+kTb.w)/(1.+kTb.w))/(1.+kTb.w*.5))'); rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{float g_=max(dot(outgoingLight,vec3(.3,.5,.2)),1e-4);outgoingLight=g_*pow(max(outgoingLight,vec3(1e-5))/g_,vec3(mix(.60,1.,smoothstep(.02,.45,g_))));float h_=max(g_-.5,0.);outgoingLight*=(min(g_,.5)+h_/(1.+h_*.75))/g_;}\n' + SUZ('12.', 1));
};
// ----- saç: iki tepeli, tel yönünde uzayan parlama, arkadan geçen ışık, kökten uca renk -----
const SAC = FIZ(`void kDirekt(const in IncidentLight L,const in vec3 N,const in vec3 V,const in PhysicalMaterial m,inout ReflectedLight r){vec3 l=L.direction,c=L.color,H=normalize(l+V);float n=dot(N,l),tl=dot(kT,l),st=sqrt(max(1.-tl*tl,0.));
vec3 t1=normalize(kT+N*(-.10+kHr.x)),t2=normalize(kT+N*(.13+kHr.x*1.5));float a=dot(t1,H),b=dot(t2,H),s1=pow(max(1.-a*a,0.),90.),s2=pow(max(1.-b*b,0.),16.),yn=smoothstep(-.35,.55,n);
vec3 rk=m.diffuseColor/max(max3(m.diffuseColor),.04);float fr=.045+.35*pow(1.-saturate(dot(V,H)),5.);
r.directDiffuse+=c*mix(kS,1.,.10)*(mix(saturate((n+.45)/1.45),st*smoothstep(-.8,.7,n),.35)*.92)*BRDF_Lambert(m.diffuseColor);
r.directSpecular+=c*kS*yn*st*(s1*fr*.42*(.6+.8*kHr.y)+s2*sqrt(m.diffuseColor)*rk*.085*(.5+kHr.y))*kHr.z;
float g=pow(saturate(dot(-V,l)),5.);r.directDiffuse+=c*(g*.55*st*mix(kS,1.,.25)*kHr.z)*sqrt(m.diffuseColor)*rk*.30;}`);
const sacK = T => sh => {
  rep(sh, 'fragmentShader', '#include <common>', '#include <common>\n' + ORTAK(T)); rep(sh, 'fragmentShader', '#include <lights_physical_pars_fragment>', SAC);
  rep(sh, 'fragmentShader', '#include <map_fragment>', `kOrtak();vec4 kD=texture2D(map,vMapUv);{vec2 q=vMapUv*vec2(textureSize(map,0)),a=dFdx(q),b=dFdy(q);kD.a*=1.+.24*max(0.,.5*log2(max(dot(a,a),dot(b,b))+1e-6));}
float kKk=clamp(vDet.y,0.,1.),kSs=vKt.w;${T ? `if(kSs>.5&&vKt.x<.5&&vKt.y<.5){vec2 g=vec2(dFdx(vDet.y),dFdy(vDet.y));float l2=dot(g,g);if(l2>1e-12){vec3 dP=(dFdx(vViewPosition)*g.x+dFdy(vViewPosition)*g.y)/l2;kD.a*=smoothstep(0.,0.0008+.0036*fract(sin(floor(vDet.x*420.)*12.9898)*43758.5),kKk*length(dP));}vec3 kn_=cross(dFdx(vViewPosition),dFdy(vViewPosition));float ky_=smoothstep(.15,.4,kKk);kD.a*=smoothstep(mix(.03,.10,ky_),mix(.18,.45,ky_),abs(dot(normalize(kn_+1e-12),normalize(vViewPosition))));}` : ''}kHr=vec3(0.,.5,mix(1.,.25+.75*smoothstep(.0,.30,kKk),kSs));diffuseColor*=kD;diffuseColor.rgb*=mix(1.,mix(.52,1.14,smoothstep(0.,.62,kKk)),kSs);if(vKt.x>.5){diffuseColor.rgb=diffuseColor.rgb*.10+.002;kHr.z=.06;}if(vKt.y>.5){kHr.z*=.10;diffuseColor.rgb*=.80;}`);
  rep(sh, 'fragmentShader', '#include <normal_fragment_maps>', `mat3 kF=getTangentFrame2(-vViewPosition,normal,vMapUv);kT=normalize(kF[1]);{vec3 dn=-kUp;dn-=normal*dot(dn,normal);float ld=length(dn);kT*=dot(kT,dn)<0.?-1.:1.;kT=normalize(mix(kT,dn/max(ld,.05),(vKt.w>.5?.15:.45)*smoothstep(.1,.5,ld)));}kNg=normal;float kId=fract(dot(kD.rgb,vec3(7.13,5.71,3.37))+floor(vDet.x*24.)*.371);
#ifdef USE_NORMALMAP_TANGENTSPACE
vec4 kN=texture2D(normalMap,vNormalMapUv);vec2 kx=(kN.rg*2.-1.)*step(.002,kN.b);normal=normalize(normal+(tbn[0]*kx.x+tbn[1]*-kx.y)*.75);if(kN.b>.002)kId=kN.b;
#endif
kHr.x=(kId-.5)*.17;kHr.y=kId;diffuseColor.rgb*=.84+.32*kId;kNw=normalize((vec4(kNg,0.)*viewMatrix).xyz);`);
  rep(sh, 'fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.016);material.specularF90=.25;material.roughness=mix(.62,.34,uIslak);material.diffuseColor*=1.-.38*uIslak;');
  rep(sh, 'fragmentShader', '#include <lights_fragment_begin>', GI_KARIS + 'kAo*=mix(1.,.42+.58*smoothstep(0.,.45,kKk),kSs);\n' + DONGU());
  rep(sh, 'fragmentShader', '#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + CEVRE + '\n{float a=dot(kT,geometryViewDir);radiance*=sqrt(max(1.-a*a,0.))*.7;}');
  GECE(sh, 'saturate((n_+.45)/1.45)'); rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{float g_=max(dot(outgoingLight,vec3(.3,.5,.2)),1e-4);outgoingLight=g_*pow(max(outgoingLight,vec3(1e-5))/g_,vec3(mix(.72,1.,smoothstep(.02,.45,g_))));}\n' + SUZ('6.', 1));
};
const sar = (f, u, ek) => sh => {
  Object.assign(sh.uniforms, u, { tDet, tSss, tKg, tKs, uKmA, uKmB }); rep(sh, 'vertexShader', '#include <common>', '#include <common>\n' + KOSE + KANCA.kose.map(k => k.on || '').join('\n')); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvDet=aDet;vKt=aKt;\n' + KANCA.kose.map(k => k.govde || '').join('\n')); for (const k of KANCA.kose) Object.assign(sh.uniforms, k.uni);
  sh.fragmentShader = sh.fragmentShader.replace(/^uniform float uNight;\n/m, ''); f(sh); if (!/uniform[^;]*\buTime\b/.test(sh.fragmentShader)) sh.fragmentShader = 'uniform float uTime;\n' + sh.fragmentShader;
};
const cift = THREE.DoubleSide, N2 = (x, y) => new THREE.Vector2(x, y), kk = () => KANCA.kose.map(k => k.ad).join('');
export function malzeme(tur, d = {}, s = {}) {
  const sv = s.sv ?? 0, T = sv < 1 ? 1 : 0, u = s.u || degiskenler(), ek = (T ? 'U' : 'm') + kk(); let m;
  if (tur === 'ten' || tur === 'goz') m = std({ metalness: 0, roughness: .5, map: d.map, normalMap: d.normalMap || null, normalScale: N2(.85, -.85) }, sar(tenK(T, 1), u), 'kisiTen' + ek);
  else if (tur === 'tek') m = std({ metalness: 0, roughness: .8, map: d.map, side: cift }, sh => { const g = `\n{float yk=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.8,.56)*uNight*.12*(.55+.45*yk);}`; if (!sh.fragmentShader.includes('uniform float uNight;')) sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', '#include <lights_fragment_end>', '#include <lights_fragment_end>' + g); rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{float g_=max(dot(outgoingLight,vec3(.3,.5,.2)),1e-4);outgoingLight=g_*pow(max(outgoingLight,vec3(1e-5))/g_,vec3(mix(.58,1.,smoothstep(.02,.45,g_))));}\n#include <opaque_fragment>'); }, 'kisiTek');
  else if (tur === 'sac') m = std({ metalness: 0, map: d.map, normalMap: d.normalMap || null, alphaTest: s.esik ?? (sv === 2 ? .14 : .42), alphaToCoverage: T > 0, side: cift, roughness: .6 }, sar(sacK(T), u), 'kisiSac' + ek);
  else if (tur === 'cam') { m = std({ metalness: s.ayna ? .7 : 0, roughness: .05, color: new THREE.Color(...(s.renk || [.1, .1, .1])), transparent: true, opacity: s.saydam ?? .5, depthWrite: false, side: cift }, sh => rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{float a_=diffuseColor.a,f_=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),4.);vec3 y_=min(totalSpecular,vec3(1.6))*(.55+.45*f_);float A_=clamp(a_+max(y_.r,max(y_.g,y_.b))*.8,a_,1.);outgoingLight=(totalDiffuse*a_+y_)/max(A_,.02);diffuseColor.a=A_;}\n#include <opaque_fragment>'), 'kisiCam2'); }
  else m = std({ metalness: 1, roughness: 1, map: d.map, normalMap: d.normalMap, normalScale: N2(1, -1), side: cift }, sar(kumK(T), u), 'kisiGiysi' + ek); // kumas, deri, metal: tür köşe başına
  Object.defineProperty(m, 'kis', { value: { u, tur }, enumerable: false }); return m;
}
