// Biriken kar: bütün ışık alan malzemelerde yukarı bakan yüzler, tek uniform (uKar) ile. gece-isik.js/giEk çağırır.
// uKar: x örtü 0..1, y deniz kıyısındaki pay, z yolların temizliği 0..1 (teker izi, çiğnenmiş yaya yolu), w tazelik (1 yeni yağmış, 0 erimekte)
// Yeni doku ve varying yok (telefonda sınır 16/15): gürültü hesapla üretilir. Kar yokken tek karşılaştırma. Araba: uKa (araç başına pay), gürültü arabanın kendi uzayında.
import * as THREE from '../lib/three.module.min.js';
export const KU = { uKar: { value: new THREE.Vector4(0, .5, .8, 1) } };
// kar tutmayan malzemeler: insan, dükkân ve ev içi, kabin, tekerlek, elde taşınan
const YOK = /^(cam|kisi|insan|gece|barlar|silah|cabin|ickam|trim|tkr|plaka|mkIc|mkYer|mkMeyve|mkCam|mkTabela|iyIc|iyLos|iyYer|iyKisi|iyKoli|iyCam|iyTabela|glIc|glYer|glGeri|glCam|mdIc|mdYer|mdNeon|mdCam|br|slhHedef|slhTahta|dv|an|py|esya|carsikus|dogakus|dogahay|heli|bagaj|kabin|kokpit|yb)/;
// telefonda gürültü az hesaplanır: ince katman yalnız yakında, yol lekeleri öteki iki değerden türer
const MOB = !!globalThis.matchMedia?.('(pointer:coarse)').matches || /[?&]mobil/.test(globalThis.location?.search || '');
const FON = `uniform vec4 uKar;float iKar=0.;
float karH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float karN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(karH(i),karH(i+vec2(1.,0.)),f.x),mix(karH(i+vec2(0.,1.)),karH(i+1.),f.x),f.y);}
`;
const ANA = (agac, arazi, filo) => `if(uKar.x>.002){vec3 kW=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,kn=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);float kd=length(vViewPosition),ka=uKar.x*mix(uKar.y,1.12,smoothstep(8.,150.,kW.y)),kn1=.5,kn2=.5,ku,kh,kr=0.,sl=0.,kk;
#ifdef KIR_
ka=uKar.x*uKa;{vec2 p=vO.xz;kh=karN(p*3.1)*.55+karN(p*11.)*.45;}ku=smoothstep(.5,.84,kn.y);if(!gl_FrontFacing)ku=0.;
#else
{vec2 p=kW.xz;${MOB ? 'kn1=karN(p*.31);kn2=karN(p*1.7);kh=kn1*.46+kn2*.34+.1;if(kd<16.)kh+=(karN(p*8.3)*.2-.1)*(1.-smoothstep(10.,16.,kd));' : 'kh=karN(p*.31)*.46+karN(p*1.7)*.34;kh+=kd<70.?karN(p*8.3)*.2:.1;'}}ku=${agac ? 'smoothstep(-.05,.95,kn.y)' : 'smoothstep(.36,.74,kn.y)'};${filo ? 'ka=uKar.x*.85;{vec2 p=vO.xz+vS.w;kh=karN(p*3.1)*.55+karN(p*11.)*.45;}ku=smoothstep(.5,.84,kn.y)*(vK.x>1.5&&vK.x<8.5?0.:1.);' : ''}
#endif
kk=ka*1.28-kh*.62-(1.-ku)*1.3;
#ifdef ISL_
float ky=min(iEn*1.6,1.);if(ky>.01){float g=1.-iKe;if(iKv>.5)g=.6;kk-=ky*uKar.z*mix(iTk*.92+.4*g,.3+1.05*${MOB ? 'kn1' : 'karN(kW.xz*.33+5.)'},iKv)*min(1.,.4+ka*.8)*(.72+.5*${MOB ? 'kn1' : 'karN(kW.xz*.22+3.)'});sl=ky*uKar.z;kr=ky*uKar.z*(.18+.62*${MOB ? 'kn2' : 'karN(kW.xz*.8+9.)'}*g+.25*iTk);float is=ky*smoothstep(.04,.3,ka);diffuseColor.rgb*=1.-.4*is*(1.-iW);roughnessFactor=mix(roughnessFactor,.46,is*.8);}
#endif
iKar=smoothstep(0.,.3,kk)*step(.001,ku);${agac ? 'iKar*=.16+.8*smoothstep(.34,.62,karN(kW.xz*1.9+kW.y*vec2(1.3,-2.1))*.6+' + (MOB ? 'kn2*.4' : 'karN(kW.xz*5.3-kW.y*vec2(4.1,2.7))*.4') + ');' : ''}${arazi ? 'iKar*=mix(.42,1.,smoothstep(.012,.06,dot(diffuseColor.rgb,vec3(.33))));' : ''}
float kb=iKar*(.05+.035*kh),kx=dFdx(kb),kz=dFdy(kb);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
if(iKar>.004){vec3 c=mix(vec3(.66,.7,.77),vec3(.8,.83,.87),kh+.25)*mix(.84,1.,uKar.w);c=mix(c,vec3(.25,.24,.23)*(.8+.5*kh),min(kr+sl*.75*(1.-smoothstep(.25,1.,iKar)),.9));
diffuseColor.rgb=mix(diffuseColor.rgb,c,iKar);roughnessFactor=mix(roughnessFactor,mix(.9,.55,min(kr+.5*(1.-uKar.w),1.)),iKar);metalnessFactor*=1.-iKar;totalEmissiveRadiance*=1.-iKar*.94;
${agac ? '' : `if(kd<${MOB ? 24 : 55}.){vec3 nb=normalize(mix(normal,nonPerturbedNormal,iKar*.8)),r1=cross(sy,nb),r2=cross(nb,sx);float dt=dot(sx,r1),s=sign(dt)*(1.-kd/${MOB ? 24 : 55}.);normal=normalize((abs(dt)+1e-9)*nb-s*(clamp(kx/max(length(sx),1e-5),-.7,.7)*length(sx)*r1+clamp(kz/max(length(sy),1e-5),-.7,.7)*length(sy)*r2));}`}
#ifdef ISL_
iW*=1.-iKar;iP*=1.-iKar;
#endif
}}
#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=1.-iKar;
#endif`;
// f: parça gölgelendirici metni (giEk içinde), key: patch anahtarı ya da 'agac', m: { skinning, transparent }
export function karEk(f, key, skin) {
  if (skin || key && YOK.test(key) || f.includes('uKar') || !f.includes('#include <lights_physical_fragment>') || !f.includes('#include <normal_fragment_begin>')) return f;
  return f.replace('#include <lights_pars_begin>', FON + '#include <lights_pars_begin>').replace('#include <lights_physical_fragment>', ANA(key === 'agac', /^izarz[12]/.test(key || ''), key === 'filo'));
}
