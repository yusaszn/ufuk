// Trafik ve park filosu: dolmuş, halk otobüsü, panelvan, kapalı kasa, küçük kamyon, station, taksi, kurye.
// Her tip ve kademe tek örnekli çizim (gövde + cam + lamba + teker + yazı aynı ağda, bkz. trafik-kalip.js); bütün tipler aynı gölgelendiriciyi kullanır.
import { THREE, U, patch, rep, canvas, tex } from './gfx.js';
import { cvEk } from './car-cevre.js'; import { DAMLA } from './islak.js';
import { KALIP, kalip, UV } from './trafik-kalip.js';
const MOB = globalThis.matchMedia?.('(pointer:coarse)').matches || /[?&]mobil/.test(globalThis.location?.search || ''), R01 = Math.random, { min, max, abs, hypot, sin, cos, PI, round } = Math, kis = (v, a, b) => v < a ? a : v > b ? b : v;
let KAR = null; import('./kariyer.js').then(m => { KAR = m.KAR || null; }).catch(() => { });

// ---------- yazı dokusu: yolcu silueti, sürücü, ışıklı hat, firma, plaka ----------
const HAT = ['12 SAHİL', '24 YAHYAKAPTAN', '35 KÖRFEZ RİNG', '7 UMUTTEPE', '41 BAŞİSKELE', '18 ÇARŞI'], DOL = ['SAHİL ÇARŞI', 'YENİŞEHİR', 'UMUTTEPE', 'KULLAR', 'YUVACIK', 'BAHÇECİK', 'GARAJ', 'DERİNCE'], FIR = [null, ['ÇINAR KARGO', '#c8501c', 'kapıdan kapıya'], ['Körfez Tesisat', '#1c5a8c', 'su, doğalgaz, kalorifer'], null, ['YEŞİLÇAM FIRIN', '#3c6b2c', 'her sabah taze'], ['DENİZ NAKLİYAT', '#1d2f5c', 'evden eve']], PLK = ['41 AKC 214', '41 HF 685', '34 VNT 072', '41 T 1907', '41 SBR 33', '54 LK 410', '41 DLM 58', '41 YZ 907'];
let DOK = null; const doku = () => {
  if (DOK) return DOK; const c = canvas(1024, 1024, g => {
    const yaz = (t, x, y, b, f, w = 700, mx, al = 'center') => { g.font = `${w} ${b}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.fillStyle = f; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y, mx); }, kisi = (x, y, r, s, ko, sc) => { g.fillStyle = ko; g.beginPath(); g.ellipse(x, y + r * 2.75, r * 1.75, r * 1.7, 0, 0, 7); g.fill(); g.fillStyle = s; g.beginPath(); g.ellipse(x, y, r * .82, r * 1.02, 0, 0, 7); g.fill(); g.fillStyle = sc; g.beginPath(); g.ellipse(x, y - r * .32, r * .88, r * .78, 0, Math.PI, 7); g.fill(); };
    g.clearRect(0, 0, 1024, 1024); // 160 px = 1 m
    { const z = g.createLinearGradient(0, 0, 0, 128); z.addColorStop(0, '#5b646b'); z.addColorStop(.12, '#8f9ba3'); z.addColorStop(.6, '#7b868d'); z.addColorStop(.72, '#33383c'); z.addColorStop(1, '#1b1e20'); g.fillStyle = z; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#3b4146'; for (let x = 0; x < 1024; x += 256) g.fillRect(x + 118, 0, 9, 128); // karşı camların dikmeleri
      const KT = ['#2c3f58', '#5a2f2c', '#3f4a3a', '#6b6156', '#27292d', '#54455c'], TN = ['#b98d6d', '#c99c7c', '#a47a5c'], SC = ['#1b1714', '#3a2a1e', '#77706a', '#241d1a']; for (let i = 0; i < 8; i++) { const x = 64 + i * 128, d = i !== 2 && i !== 6; if (d) kisi(x - 6, 46 + (i * 7 % 5) * 2, 15, TN[i % 3], KT[i * 5 % 6], SC[i * 3 % 4]); g.fillStyle = '#23384f'; g.beginPath(); g.roundRect(x + 8, 40, 26, 90, 9); g.fill(); g.fillStyle = '#d0a024'; g.fillRect(x + 14, 32, 14, 5); } g.fillStyle = '#c9a02a'; for (const x of [192, 704]) g.fillRect(x, 0, 5, 128); }
    const zem = (x0) => { const z = g.createLinearGradient(0, 128, 0, 256); z.addColorStop(0, '#4d555b'); z.addColorStop(.15, '#7f8a91'); z.addColorStop(.62, '#6c767d'); z.addColorStop(.75, '#24282b'); z.addColorStop(1, '#131517'); g.fillStyle = z; g.fillRect(x0, 128, 256, 128); }, koltuk = (x, w) => { g.fillStyle = '#1a1c1f'; g.beginPath(); g.roundRect(x - w / 2, 186, w, 74, 12); g.fill(); g.beginPath(); g.roundRect(x - w * .3, 162, w * .6, 22, 7); g.fill(); };
    zem(0); koltuk(100, 40); kisi(128, 172, 14, '#c09373', '#34465c', '#241d1a'); g.strokeStyle = '#0e0f10'; g.lineWidth = 7; g.beginPath(); g.moveTo(186, 205); g.lineTo(202, 238); g.stroke(); g.strokeStyle = '#34465c'; g.lineWidth = 11; g.beginPath(); g.moveTo(134, 206); g.lineTo(162, 224); g.lineTo(190, 214); g.stroke(); // yandan sürücü (ön sağda)
    zem(256); koltuk(256 + 82, 46); koltuk(256 + 174, 46); kisi(256 + 174, 170, 15, '#c09373', '#34465c', '#241d1a'); g.strokeStyle = '#0e0f10'; g.lineWidth = 6; g.beginPath(); g.ellipse(256 + 174, 236, 24, 17, 0, 0, 7); g.stroke(); g.fillStyle = '#0c0d0e'; g.fillRect(256, 242, 256, 14); g.fillRect(256 + 118, 128, 22, 12); // önden, sürücülü
    zem(512); koltuk(512 + 82, 46); koltuk(512 + 174, 46); g.fillStyle = '#0c0d0e'; g.fillRect(512, 242, 256, 14); g.strokeStyle = '#0e0f10'; g.lineWidth = 6; g.beginPath(); g.ellipse(512 + 174, 236, 24, 17, 0, 0, 7); g.stroke(); g.fillRect(512 + 118, 128, 22, 12); zem(768); koltuk(768 + 100, 40);
    // ışıklı hat yazısı: 2 sütun x 3 satır, 512x48; nokta nokta
    HAT.forEach((t, i) => { const x = (i % 2) * 512, y = 256 + (i / 2 | 0) * 48; g.fillStyle = '#070605'; g.fillRect(x, y, 512, 48); yaz(t, x + 256, y + 26, 44, '#ffa31c', 700, 480); }); g.fillStyle = 'rgba(4,3,2,.5)'; for (let y = 256; y < 400; y += 4) g.fillRect(0, y, 1024, 1); for (let x = 0; x < 1024; x += 4) g.fillRect(x, 256, 1, 144);
    DOL.forEach((t, i) => { const x = (i % 4) * 256, y = 400 + (i / 4 | 0) * 64; g.fillStyle = ['#0f3f86', '#8e1a1c', '#1d5b34', '#0f3f86'][i % 4]; g.fillRect(x, y, 256, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + 5, y + 5, 246, 2); g.fillRect(x + 5, y + 57, 246, 2); yaz(t, x + 128, y + 34, 44, '#fff', 700, 236); });
    FIR.forEach((f, i) => { if (!f) return; const x = (i % 2) * 512, y = 560 + (i / 2 | 0) * 96; g.fillStyle = f[1]; g.beginPath(); g.moveTo(x + 14, y + 70); g.lineTo(x + 40, y + 18); g.lineTo(x + 66, y + 70); g.fill(); g.beginPath(); g.arc(x + 74, y + 46, 20, 0, 7); g.fill(); yaz(f[0], x + 108, y + 38, 56, f[1], 700, 392, 'left'); yaz(f[2], x + 110, y + 78, 26, '#3b4045', 600, 380, 'left'); });
    PLK.forEach((t, i) => { const x = i * 128, y = 912; g.fillStyle = '#f1f2ec'; g.fillRect(x, y, 128, 32); g.fillStyle = '#1546a8'; g.fillRect(x, y, 13, 32); yaz(t, x + 71, y + 17, 29, '#14161a', 700, 106); });
    g.fillStyle = '#ffd25a'; g.fillRect(0, 944, 256, 48); yaz('TAKSİ', 128, 970, 46, '#171310', 700); yaz('TAKSİ', 384, 970, 48, '#15161a', 700); g.fillStyle = '#f7f7f4'; g.fillRect(512, 944, 256, 48); yaz('YOLDA KURYE', 640, 970, 38, '#c22a1c', 700, 236); for (let i = 0; i < 48; i++) for (let j = 0; j < 2; j++) { g.fillStyle = i + j & 1 ? '#15161a' : '#f4f2ea'; g.fillRect(i * 16, 992 + j * 12, 16, 12); }
  }); DOK = tex(c, { clamp: 1, an: MOB ? 2 : 8 }); return DOK;
};
// ---------- malzeme ----------
const mal = B => { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .5, clearcoat: 1, clearcoatRoughness: .03, side: THREE.FrontSide, shadowSide: THREE.DoubleSide });
  return patch(m, sh => {
    Object.assign(sh.uniforms, { uTk: { value: doku() }, uKm: { value: new THREE.Vector4(B.R || 0, B.r, B.zf, B.zr) }, uKx: { value: B.R ? B.tr - B.rw / 2 - .1 : 9 }, uTr: { value: B.tr }, uSo: { value: new THREE.Vector4(B.sur || 0, B.oty || 1.05, 0, 0) } });
    rep(sh, 'vertexShader', '#include <common>', `#include <common>
attribute vec4 aC,aS,hsA;attribute vec2 aK;varying vec4 vC,vS;varying vec3 vO,vN,vD;varying vec2 vK,vTu;uniform float uTr;
vec3 hsF(vec3 q){vec4 a=hsA;vec2 b=vec2(sin(a.w),cos(a.w));vec3 e=q-vec3(a.x,.72,a.y);float t=e.z*b.x-e.x*b.y,m=(1.-smoothstep(.42,.9,abs(t)))*(1.-smoothstep(.4,.95,abs(e.y))),d=e.x*b.x+e.z*b.y,g=1.-smoothstep(-.02,.3+2.6*a.z,d);if(m*g<=0.)return vec3(0.);float s=a.x*7.+a.y*3.,k=abs(sin(t*10.+s+sin(e.y*6.+s)*1.3))*.55+abs(sin(e.y*12.+t*4.+d*5.+s*2.))*.45;vec3 r=vec3(b.x,0.,b.y)*(a.z*m*g*(.72+.46*k));r.y-=a.z*.14*m*g*sin(t*6.5+s);return r;} // göçük
vec3 tkD(vec3 v){float c=cos(aS.x),s=sin(aS.x);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);if(aK.x>7.5){c=cos(aS.y);s=sin(aS.y);v=vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}return v;}`);
    rep(sh, 'vertexShader', '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nbool tek=aK.x>6.5&&aK.x<8.5;if(tek)objectNormal=tkD(objectNormal);\nvec3 hsR=vec3(0.);if(!tek&&hsA.z>0.){hsR=hsF(position);if(dot(hsR,hsR)>1e-7){const float e=.02;vec3 a=vec3(1.,0.,0.)+(hsF(position+vec3(e,0.,0.))-hsR)/e,b=vec3(0.,1.,0.)+(hsF(position+vec3(0.,e,0.))-hsR)/e,c=vec3(0.,0.,1.)+(hsF(position+vec3(0.,0.,e))-hsR)/e,m=cross(b,c)*objectNormal.x+cross(c,a)*objectNormal.y+cross(a,b)*objectNormal.z;float l=length(m);if(l>1e-4){m/=l;objectNormal=dot(m,objectNormal)<-.1?normalize(objectNormal+m*.6):m;}}}');
    rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nif(tek){vec3 mr=vec3(sign(position.x)*uTr,uv.y,uv.x);transformed=mr+tkD(position-mr);}vO=transformed;vN=objectNormal;transformed+=hsR;vC=vec4(aC.rgb,1.-min(1.,length(hsR)*7.));vS=aS;vK=aK;vTu=uv;{mat4 im=modelMatrix*instanceMatrix;vD=transformed-(cameraPosition-im[3].xyz)*mat3(im);}');
    rep(sh, 'vertexShader', '#include <project_vertex>', '#include <project_vertex>\nif(!tek&&abs(aK.x-1.)>.5){float l=length(mvPosition.xyz)+.001;mvPosition.xyz*=1.-min(.006+l*.0008,.06)/l;gl_Position=projectionMatrix*mvPosition;}'); // cam, ızgara, yazı gövdenin üstünde kalsın (yalnız derinlik kayar)
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>
uniform sampler2D uTk,uNoise;uniform float uNight,uWet,uYag,uTime,uKx;uniform vec4 uKm,uSo;varying vec4 vC,vS;varying vec3 vO,vN,vD;varying vec2 vK,vTu;
#ifndef USE_ENVMAP
uniform vec3 uHor,uSunCol;
#endif
#define KM(c) (abs(vO.z-c)<uKm.x&&(vO.y<uKm.y||distance(vO.zy,vec2(c,uKm.y))<uKm.x))`);
    rep(sh, 'fragmentShader', '#include <map_fragment>', `float kd=floor(vK.x+.5),ro=vK.y,mt=0.,vr=0.,gAo=1.;vec3 is=vec3(0.);if(ro>1.){ro-=1.;mt=1.;}if((kd==1.||kd==11.||kd==13.)&&abs(vO.x)>uKx&&(KM(uKm.z)||KM(uKm.w)))discard;
int bf=int(vS.z+.5);bool yk=(bf&8)!=0;vec3 bz=vC.rgb*vC.rgb;
#ifdef USE_COLOR
if(kd==1.)bz*=vColor.rgb;
#endif
if(kd==1.||kd==13.)vr=1.;
else if(kd==2.){vr=1.;bz=vec3(.004,.005,.006);vec3 d=normalize(vD),vi=vec3(0.);float ic=floor(vTu.x+.5);bool yn=abs(vN.x)>.6;
if(ic<2.5){vec3 p=vO+d*((yn?.55:.75)/max(yn?abs(d.x):abs(d.z),.3));float v=clamp((p.y-uSo.y)*1.25,.02,.98),lo=clamp(log2(length(fwidth(vO))*170.),0.,5.);vec2 t;
if(yn&&ic<.5)t=vec2(p.z/6.4+floor(vS.w+.5)*.125,.875+v*.125);else if(yn)t=vec2((yk?0.:.75)+.002+clamp((p.z-uSo.x)/1.6+.5,0.,1.)*.246,.75+v*.125);else t=vec2((yk&&vN.z>0.?.25:.5)+.002+clamp(p.x/2.2+.5,0.,1.)*.246,.75+v*.125);
vi=textureLod(uTk,t,lo).rgb;float ia=vTu.y>.5&&yk?1.:0.;vi=vi*(uHor*.34+uSunCol*.05)*(1.-uNight*.85)+vi*vec3(1.,.9,.72)*(ia*uNight*.55);}is=vi*.62;}
else if(kd==3.){float a=vTu.x;mt=1.-a;ro=.08;bz=mix(vec3(.55,.58,.6),vec3(.75),a);is=yk?vec3(1.,.95,.84)*(uNight+.35*uWet)*mix(.7,7.,a):vec3(0.);vr=.6;}
else if(kd==4.){vr=.8;is=vec3(1.,.025,.015)*((bf&1)!=0?5.5:yk?.9*max(uNight,uWet*.5):0.)+vec3(.05,.001,.001);}
else if(kd==5.||kd==6.){vr=.8;is=vec3(1.,.32,.02)*((bf&(kd==5.?2:4))!=0?7.:.03);}
else if(kd==9.||kd==10.){float n=floor(vC.r*255.+.5),ko=max(1.,floor(vC.g*255.+.5)),i=mod(floor(vS.w+.5),max(n,1.));vec4 q=texture2D(uTk,vTu+vec2(mod(i,ko)/ko,-floor(i/ko+.001)*floor(vC.b*255.+.5)*.00390625));if(q.a<.45)discard;bz=q.rgb;if(kd==9.)vr=.4;else{is=bz*(yk?mix(1.1,1.5,uNight):.03);bz*=.12;vr=.7;}}
else if(kd==12.){vr=.6;is=yk?vec3(.95,1.,1.1)*1.6:vec3(.05);}
if(vC.a<.97&&kd!=2.&&(kd<7.||kd>8.)){float hz=1.-vC.a,hn=texture2D(uNoise,vec2(vO.z+vO.x*.7,vO.y*2.3)*1.9+vS.w*.31).r,cz=smoothstep(.66,.74,hn+hz*.16)*smoothstep(.15,.7,hz);bz=mix(bz*(1.-.22*hz),vec3(.12,.118,.115),cz*.55);is*=1.-hz*.8;ro=mix(ro,.62,max(cz,hz*.35));vr*=1.-cz;}\nif(kd!=2.){float y=vO.y,gz=texture2D(uNoise,vec2(vO.z*.37+vS.w*.17,vO.y*.8+vO.x*.4)).r,k=smoothstep(1.15,.2,y)*(.25+.75*gz)*.6+max(vN.y,0.)*.1*gz;if(kd<7.||kd>8.){bz=mix(bz,vec3(.19,.165,.13),k*(is.r+is.g>.4?.15:.55));vr*=1.-k*.7;ro=mix(ro,.85,k*.6);}gAo=mix(.4,1.,smoothstep(.12,.8,y))*mix(.42,1.,smoothstep(-.95,.05,vN.y));}`);
    rep(sh, 'fragmentShader', '#include <color_fragment>', 'diffuseColor.rgb=bz*(.5+.5*gAo);');
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro,.04,1.);'); rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor=mt;');
    rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=is;'); if (!MOB) rep(sh, 'fragmentShader', '#include <clearcoat_normal_fragment_begin>', DAMLA.replace('if(uWet>.04){', 'if(uWet>.04&&vr>.5){') + 'vec3 clearcoatNormal=normal;');
    rep(sh, 'fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=vr;material.clearcoatF0=vec3(kd==2.?.07:.045);if(ro>.93)material.specularColor*=.12;');
    rep(sh, 'fragmentShader', '#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=gAo;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=mix(gAo,1.,.3);\n#endif');
    rep(sh, 'fragmentShader', '#include <opaque_fragment>', '{vec3 oL=max(outgoingLight-totalEmissiveRadiance,vec3(0.));outgoingLight=totalEmissiveRadiance+oL*min(1.,mix(1.9,.62,uNight)/max(max(oL.r,oL.g),max(oL.b,.001)));}\n#include <opaque_fragment>'); cvEk(sh, 'vernik');
  }, 'filo'); };
// ---------- kalıp önbelleği ----------
const GEO = {}, MAL = {}, SURZ = { pnv: [1.05, 1.05], kms: [1.3, 1.05], dlm: [1.45, 1.1], kmy: [2.35, 1.1], hlk: [4.35, 1.2], stw: [.35, .8], tks: [.35, .8], mop: [0, 1] };
const koyGeo = (k, K) => { const id = k.slice(0, 3), G = new THREE.BufferGeometry(), a = (n, d, s, b) => G.setAttribute(n, new THREE.BufferAttribute(d, s, b)); a('position', K.p, 3); a('normal', K.n, 3); a('uv', K.u, 2); a('aC', K.c, 4, true); a('aK', K.k, 2); G.setIndex(new THREE.BufferAttribute(K.i, 1)); K.B.sur = SURZ[id][0]; K.B.oty = SURZ[id][1]; G.userData = { B: K.B, uc: K.i.length / 3 }; return GEO[k] = G; };
let ISC = null, bekK = '', bekT = 0; const SIRA = []; // kalıplar işçide sırayla kurulur; işçi açılamıyorsa burada, seyrek
const isci = () => { if (ISC !== null) return ISC; try { ISC = new Worker(new URL('./trafik-isci.js', import.meta.url), { type: 'module' }); ISC.onmessage = e => { const { k, K, hata } = e.data; if (K) koyGeo(k, K); else console.warn('kalıp', k, hata); if (bekK === k) bekK = ''; }; ISC.onerror = () => { ISC = 0; if (bekK) SIRA.unshift(bekK); bekK = ''; }; } catch { ISC = 0; } return ISC; };
export const FTY = Object.fromEntries(Object.entries(KALIP).map(([k, s]) => [k, { ...s, fl: 1 }]));
// trafikteki uzun araçlarda konum iki dingilden okunur (yarım dingil arası, 2 m örnek biriminde)
FTY.hlk.db = 1.36; FTY.kmy.db = .97; FTY.dlm.db = .96; FTY.pnv.db = .84; FTY.kms.db = .87;

// ---------- örnekli çizim kümesi ----------
let HZR = 0; // gölgelendirici arka planda derlenir; bitmeden hiçbir araç yeni kasayla gösterilmez
const derle = F => { if (HZR || !KAR?.C) return; const k = Object.keys(GEO)[0]; if (!k) return; HZR = 1; let t = 0; const bit = () => { if (!t) { t = 1; HZR = 2; } }; try { const h = F.al(k.slice(0, 3), +k[3]); h.m.count = 1; Promise.resolve(KAR.C.derle ? KAR.C.derle(h.m) : 0).then(bit, bit); setTimeout(bit, 12000); } catch { bit(); } };
export class Filo {
  constructor(scene, { ad = 'filo', kap = [8, 16, 24], golge = true } = {}) { this.scene = scene; this.M = {}; this.kap = kap; this.ad = ad; this.golge = golge; this.O = new THREE.Vector3(); this.kuy = []; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); }
  // hazır değilse null döner ve sıraya alır; kare başına en çok bir kalıp kurulur (Filo.kur)
  al(id, lod) { const k = id + lod, h = this.M[k]; if (h) return h; if (!GEO[k]) { if (!SIRA.includes(k)) SIRA.push(k); return null; } const G0 = GEO[k], G = new THREE.BufferGeometry(), n = this.kap[lod]; for (const a in G0.attributes) G.setAttribute(a, G0.attributes[a]); G.setIndex(G0.index); const s = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); s.setUsage(THREE.DynamicDrawUsage); G.setAttribute('aS', s); const hs = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); hs.setUsage(THREE.DynamicDrawUsage); G.setAttribute('hsA', hs); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); const m = new THREE.InstancedMesh(G, MAL[id] ||= mal(G0.userData.B), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, this.c.set(0xffffff)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = this.golge && lod < 2; m.receiveShadow = lod < 2; m.count = 0; m.visible = false; m.matrixAutoUpdate = false; m.name = this.ad + '-' + k; m.userData.filo = 1; this.scene.add(m); return this.M[k] = { m, s, hs, hd: 0, n, i: 0, B: G0.userData.B, uc: G0.userData.uc, is: G0.userData.is }; }
  bas() { for (const k in this.M) this.M[k].i = 0; }
  // V: 16'lık dizi (sütun), i başlangıç; r g b boya; dön/dir teker; bay: 1 fren 2 sol 4 sağ 8 çalışıyor; t çeşit no
  koy(id, lod, V, i, r, g, b, don = 0, dir = 0, bay = 0, t = 0, hs = null) { if (HZR < 2) { derle(this); return false; } let h = this.al(id, lod); if (!h) for (const l of [1, 2, 0]) if (this.M[id + l] || GEO[id + l]) { h = this.al(id, l); break; } if (!h || h.i >= h.n) return false; const o = h.i * 16, q = h.i * 4, M = h.m.instanceMatrix.array, C = h.m.instanceColor.array, S = h.s.array; for (let j = 0; j < 16; j++) M[o + j] = V[i + j]; M[o + 12] -= this.O.x; M[o + 13] -= this.O.y; M[o + 14] -= this.O.z; C[h.i * 3] = r; C[h.i * 3 + 1] = g; C[h.i * 3 + 2] = b; S[q] = don; S[q + 1] = dir; S[q + 2] = bay; S[q + 3] = t; if (hs || h.hd) { const H = h.hs.array; H[q + 2] = 0; hs ? H[q] = hs[0] : 0; if (hs) { H[q + 1] = hs[1]; H[q + 2] = hs[2]; H[q + 3] = hs[3]; h.hd = 2; } } h.i++; return true; }
  bit() { let c = 0, u = 0; for (const k in this.M) { const { m, s, i, uc, hs, hd } = this.M[k]; m.count = i; m.visible = i > 0; if (!i) continue; if (hd) { this.M[k].hd--; hs.needsUpdate = true; } c++; u += uc * i; m.position.copy(this.O); m.updateMatrix(); m.updateMatrixWorld(true); for (const [a, z] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [s, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, i * z); a.needsUpdate = true; } } this.cizim = c; this.ucgen = u; }
  static kur() { if (bekK) { if (performance.now() - bekT > 9000) { ISC = 0; SIRA.unshift(bekK); bekK = ''; } return; } const k = SIRA[0]; if (!k) return; const W = isci(); if (W) { SIRA.shift(); if (GEO[k]) return; bekK = k; bekT = performance.now(); W.postMessage({ k }); } else if (performance.now() - bekT > 700) { bekT = performance.now(); SIRA.shift(); try { koyGeo(k, kalip(k.slice(0, 3), +k[3])); } catch (e) { console.warn('kalıp', k, e.message); } } }
  static iste(L) { for (const k of L) if (!GEO[k] && !SIRA.includes(k)) SIRA.push(k); }
}

// ---------- renkler ----------
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BYZ = lin(0xd6d9d7), RNK = { pnv: [BYZ, BYZ, BYZ, lin(0xa3a9ae), lin(0x2d5f93), lin(0x43484e), lin(0xb63a2a)], kms: [BYZ, BYZ, lin(0x2456a0), lin(0xb8302a)], kmy: [lin(0x1f5c8c), BYZ, lin(0xb8302a), lin(0x3f6b4c), lin(0xd2a326)], dlm: [BYZ, BYZ, BYZ, lin(0xd9c79a)], hlk: [lin(0x1f6fa8), lin(0x1f6fa8), lin(0x2c8a5a), lin(0xb8362e)], stw: [BYZ, lin(0x9aa1a8), lin(0x5b6167), lin(0x1c1e22), lin(0x1d3a63), lin(0x7c1d22), lin(0x5f7442), lin(0x6b5a48)], tks: [lin(0xf4b000)], mop: [lin(0xb8302a), lin(0x1c1e22), lin(0xe0701c), lin(0x2456a0), BYZ] };
export const boya = id => { const L = RNK[id]; return L[R01() * L.length | 0]; };

// ---------- trafik bağı (izmit-trafik.js) ----------
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1), _m = new THREE.Matrix4(), BIR = new THREE.Vector3(1, 1, 1), TE = _m.elements;
const KB = {};
const YOL = [0, .7, -.7, 1.3, -1.3, 1.9, -1.9];
export class Trafik { // T: IzmitTraffic
  constructor(T) { this.T = T; this.F = new Filo(T.scene || T.im?.sedan?.b?.[0]?.parent, { /* ada trafiği sahneyi saklamaz: çizilen ağın üstü */ ad: 'trafik', kap: MOB ? [4, 10, 14] : [8, 16, 20] }); this.D = []; this.dt = 0; this.k = 0; this.ya = 0; Filo.iste(['pnv1', 'dlm1', 'hlk1', 'tks1', 'stw1', 'kms1', 'mop1', 'kmy1'].flatMap(k => MOB ? [k] : [k, k.slice(0, 3) + '0', k.slice(0, 3) + '2'])); }
  // w yol, S şerit, sh şehir içi mi → tip adı ya da null (eski tipler)
  tip(w, S, sh, es) {
    const z = R01(), hz = k => HZR > 1 && GEO[k + 1], sayi = k => { let n = 0; for (const c of this.T.L) if (c.ty === k) n++; return n; }, gen = w.hw >= 3 && w.c <= 4 && !w.rb && !w.link, saat = KAR?.C?.hour?.() ?? 12, gece = saat < 6 || saat > 23.5; let t = null;
    if (z < (sh ? .09 : .03)) t = 'tks'; else if (z < (sh ? .17 : .06)) t = gece ? 'tks' : 'dlm'; else if (z < (sh ? .225 : .1)) t = gece ? null : 'hlk'; else if (z < .29) t = 'pnv'; else if (z < .335) t = 'kms'; else if (z < (w.c <= 3 ? .39 : .35)) t = 'kmy'; else if (z < (sh ? .47 : .41)) t = w.c < 2 ? 'stw' : 'mop'; else if (z < .55) t = 'stw';
    if (!t || !hz(t)) { t = es === 'taksi' ? 'tks' : es === 'van' ? sayi('pnv') < 4 ? 'pnv' : 'stw' : null; return t && hz(t) ? t : null; } if (t === 'hlk' && (!gen || sayi(t) >= (MOB ? 1 : 2))) return hz('dlm') && w.hw >= 2 && sayi('dlm') < 3 ? 'dlm' : null; if (t === 'dlm' && (w.c > 5 || w.c < 1 || sayi(t) >= 3)) return 'stw'; if (t === 'kmy' && (w.hw < 2.4 || sayi(t) >= 2)) return 'kms'; if (t === 'kms' && sayi(t) >= 2) t = 'pnv'; if (t === 'pnv' && sayi(t) >= 4) return null; return t;
  }
  tipAda() { const z = R01(), t = z < .22 ? 'pnv' : z < .34 ? 'stw' : z < .45 ? 'kms' : z < .53 ? 'mop' : z < .6 ? 'tks' : z < .65 ? 'dlm' : null; return t && HZR > 1 && GEO[t + 1] ? t : null; }
  yeni(c, S) { const s = c.s, b = boya(c.ty); c.tn = R01() * 48 | 0; c.col = new THREE.Color(b[0], b[1], b[2]); if (s.L > 6) { c.k = min(c.k, .92); c.l = c.lt = 0; } if (s.moto) { c.k += .06; c.mx = .35 + R01() * .25; } c.dsg = 6 + R01() * 14; c.hiz = s.L > 7 ? 15 : s.L > 6.2 ? 19 : 99; }
  // hız isteği: durak, indirme, yaya; dkx sağa yanaşma payı
  sur(c, dt, want, q, d2, bk) {
    const s = c.s; if (s.fl) { want = min(want, c.hiz ?? 99); if (s.yolcu) want = this.durak(c, dt, want, q, d2, bk); if (s.moto) c.dkx = (c.dkx || 0) + kis(min(bk, c.mx || .3) - (c.dkx || 0), -dt * .4, dt * .4); }
    return d2 < 4900 ? this.yaya(c, dt, want) : want;
  }
  // önünden karşıya geçen yayaya yol ver (yaya geçidi ve yola inen kişi)
  yaya(c, dt, want) {
    if ((c.yt = (c.yt || 0) - dt) < 0) { c.yt = .16 + R01() * .08; c.yk = 1e9; const L = KAR?.C?.halk?.()?.L; if (L && c.v < 17) { const f = c.fw, men = 4 + c.v * .7 + c.v * c.v / 7, hw = c.s.W / 2; for (const w of L) { if (w.gizli || w.olu) continue; const dx = w.x - c.pos.x, dz = w.z - c.pos.z, on = dx * f.x + dz * f.z - c.s.L / 2; if (on < .2 || on > men) continue; const yn = dx * f.z - dz * f.x, vy = (w.vx || 0) * f.z - (w.vz || 0) * f.x, t = on / max(c.v, 2.5), g = yn + vy * min(t, 2.2); if (abs(yn) < hw + .35 || yn * g < 0 && abs(yn) < 4.5 || abs(g) < hw + .3 && abs(vy) > .5) { if (abs(w.y - c.pos.y) < 3) c.yk = min(c.yk, on); } } } }
    if (c.yk < 1e8) { c.ykb = (c.ykb || 0) + dt; if (c.ykb < 9) return min(want, c.yk < 1.6 ? 0 : Math.sqrt(5 * (c.yk - 1.5))); if (c.ykb > 12) c.ykb = 0; } else c.ykb = 0; return want;
  }
  duraklar(p) { const D = this.D; D.length = 0; const A = this.T.W.sokak?.AC; if (A) for (const [, t] of A) { const V = t.R?.drk; if (V) for (let i = 0; i < V.length; i += 20) { const x = V[i + 12], z = V[i + 14]; if (abs(x - p.x) < 330 && abs(z - p.z) < 330) D.push(x, z); } } }
  durak(c, dt, want, q, d2, bk) {
    const Q = c.Q; if (c.dw > 0) { // kapılar açık: yolcu iner biner
      c.dw -= dt; want = 0; c.wh = 1; c.sn = c.dw < 1.6 ? 1 : 2; if (d2 < 3600) this.yolcu(c, dt); if (c.dw <= 0) { c.wh = undefined; c.dw = 0; c.dm = undefined; c.dsg = 16 + R01() * 16; c.don = 2; } return want; }
    if (c.don > 0) { c.don -= dt; c.sn = 1; } const m = c.dm; if (m === undefined) { c.dkx = max(0, (c.dkx || 0) - dt * .5); if ((c.dsg -= dt) > 0) return want; c.dsg = .7; if (c.l > .3 || c.dyn) return want; const D = this.D, i0 = (c.u | 0) + 5 + (c.v * c.v / 7 | 0), i1 = min(c.m - 5, i0 + 34); let bi = -1, bd = 9.5; for (let j = 0; j < D.length; j += 2) for (let i = i0; i < i1; i += 2) { const r = Q[i], ex = D[j] - r.x, ez = D[j + 1] - r.z, lt = -ex * r.dz + ez * r.dx, al = ex * r.dx + ez * r.dz; if (abs(al) < 2.2 && lt > r.R && lt < bd) { bd = lt; bi = i; } }
      if (bi < 0 && c.ty === 'dlm' && R01() < .12 && i1 > i0 + 3) { const i = i0 + 2, w = this.T.d.ways[Q[i].wi]; if (w.c > 1 && w.c < 6 && !w.rb) bi = i; } if (bi > 0) { for (let i = bi - 8; i < bi + 5; i++) if (Q[i] && (Q[i].sg >= 0 || Q[i].yd || Q[i].tn)) { bi = -1; break; } } if (bi > 0) c.dm = (bi - c.u) * 2 - c.s.L * .3; return want; }
    c.dm -= c.v * dt; if (m < 34) c.sn = 2; if (m < 26) { c.lt = 0; const h = min(bk, 1.6); c.dkx = (c.dkx || 0) + kis(h - (c.dkx || 0), -dt * .5, dt * min(.7, c.v * .16)); } if (m < .5 && c.v < .4 || m < -3) { c.dw = c.s.L > 7 ? 6 + R01() * 4 : 3.4 + R01() * 2.5; c.bn = 0; c.ini = 0; return 0; } return min(want, m < .3 ? 0 : Math.sqrt(3.6 * (m - .15)));
  }
  // kapı yeri: sağ ön
  kapi(c) { const u = c.s.L > 7 ? c.s.L / 2 - 1 : c.s.L / 2 - 2.7, r = c.s.W / 2 + .25; _v.set(c.pos.x + c.fw.x * u - c.fw.z * r, c.pos.y - c.s.comY, c.pos.z + c.fw.z * u + c.fw.x * r); return _v; }
  yolcu(c, dt) { // durakta bekleyen kapıya yürür ve biner; bir iki kişi iner
    const H = KAR?.C?.halk?.(); if (!H?.L || !H.birak) return; const k = this.kapi(c), kx = k.x, kz = k.z; try { let n = 0; for (const w of H.L) { if (w.gizli || w.kip !== 'dur' || w.olu) continue; const dx = kx - w.x, dz = kz - w.z, d = hypot(dx, dz); if (d > 7.5 || abs(w.y - k.y) > 1.5 || n++ > 2) continue; if (c.dw < 1.2 && d > 1.4) continue; if (d < .72) { H.birak(w); c.bn++; continue; } const v = min(1.35, d * 3), y = Math.atan2(dx, dz); let e = y; for (const o of YOL) { e = y + o; if (!H.HT?.bos || H.HT.bos(w.x + Math.sin(e) * .55, w.z + Math.cos(e) * .55, w.y, .2)) break; } /* durak direğinin çevresinden dolan */ w.ix = Math.sin(e) * v; w.iz = Math.cos(e) * v; w.ha = e; w.t = max(w.t, 4); if (w.cf) w.cf = null; }
      if (!c.ini && c.dw < (c.s.L > 7 ? 5 : 3) && c.dw > 1.5) { c.ini = 1; const E = H.L.some(w => w.gizli) && H.enYakin?.(kx, kz, 7); if (E && R01() < .75) { const w = H.al(kx, kz); if (w) { H.koy(w, E.E, E.s, R01() < .5 ? 1 : -1, .2 + R01() * .6); w.x = kx - c.fw.z * .35; w.z = kz + c.fw.x * .35; w.y = w.yy = this.T.W.ground(w.x, w.z, k.y + .7).y; w.a = c.yaw - PI / 2; } } } } catch (e) { if (!this.hata) { this.hata = 1; console.warn('yolcu', e.message); } }
  }
  bas(dt, p) { this.F.bas(); if ((this.dt -= dt) < 0) { this.dt = 2.2; this.duraklar(p); } if (++this.k % 6 === 0) { Filo.kur(); derle(this.F); } this.p = KAR?.C?.cam?.position || p; }
  kb(ty) { const G = GEO[ty + 1] || GEO[ty + 0]; return G ? KB[ty] ||= { b: [{ geometry: G }] } : null; } // tırmanma haritası için kaba gövde
  ciz(c, dt, gece, yan) { // true: çizildi
    const s = c.s, nn = c._n || (c._n = new THREE.Vector3(c.n.x, c.n.y, c.n.z)); nn.lerp(_n.set(c.n.x, c.n.y, c.n.z), min(1, dt * 9)).normalize(); _q.setFromUnitVectors(_up, nn).multiply(_q2.setFromAxisAngle(_up, c.yaw));
    if (s.moto) { c.yat = (c.yat || 0) + (kis(-(c.sa || 0) * c.v * .13, -.55, .55) - (c.yat || 0)) * min(1, dt * 5); if (c.dyn > 0 && c.agir > 2) c.yat += (1.35 - c.yat) * min(1, dt * 9); _q.multiply(_q3.setFromAxisAngle(_z, c.yat)); } else { const g = (c.vo ?? c.v) - c.v; c.vo = c.v; c.eg = (c.eg || 0) + (kis(g / max(dt, .004) * .0035, -.02, .02) - (c.eg || 0)) * min(1, dt * 4); if (abs(c.eg) > 1e-4) _q.multiply(_q3.setFromAxisAngle(_n.set(1, 0, 0), c.eg)); }
    _m.compose(_v.set(c.pos.x, c.pos.y - s.comY, c.pos.z), _q, BIR); const p = this.p, d = hypot(c.pos.x - p.x, c.pos.z - p.z), l0 = MOB ? 16 : s.L > 7 ? 42 : 34, l1 = MOB ? 60 : 125, lod = d < l0 + (c.ld === 0 ? 3 : 0) ? 0 : d < l1 + (c.ld === 1 ? 6 : 0) || MOB ? 1 : 2; c.ld = lod; const bay = (c.br > 0 ? 1 : 0) | (yan && c.sn === 1 || yan && c.dyn > 0 ? 2 : 0) | (yan && c.sn === 2 || yan && c.dyn > 0 ? 4 : 0) | 8, B = GEO[c.ty + 1]?.userData.B;
    const r = this.F.koy(c.ty, lod, TE, 0, c.col.r, c.col.g, c.col.b, (c.spin * .33 / (B?.r || .33)) % (2 * PI), c.sa || 0, bay, c.tn || 0, c.hsr); const k = s.L / 2 - 2.25; if (k > .1) { TE[12] += TE[8] * k; TE[13] += TE[9] * k; TE[14] += TE[10] * k; } this.fm = _m; return r; // fm: farın yola düşen ışığı burundan başlasın
  }
  bit() { this.F.bit(); }
}

// ---------- park bağı (sehir-sokak.js): ot2 → panelvan, kapalı kasa, station, dolmuş ----------
export class Park {
  constructor(scene) { this.F = new Filo(scene, { ad: 'park', kap: MOB ? [2, 12, 26] : [7, 22, 60], golge: true }); this.R = MOB ? [11, 34] : [26, 74]; Filo.iste(MOB ? ['pnv2', 'pnv1', 'stw2', 'stw1', 'kms2', 'kms1', 'dlm2', 'dlm1'] : ['pnv2', 'pnv1', 'pnv0', 'stw2', 'stw1', 'stw0', 'kms2', 'kms1', 'kms0', 'dlm2', 'dlm1', 'dlm0']); }
  bas(O) { this.F.O.copy(O); this.F.bas(); this.eksik = 0; Filo.kur(); }
  koy(V, i, d2) { const h = abs(Math.imul(round(V[i + 12] * 8) ^ 0x51f3, 73856093) ^ Math.imul(round(V[i + 14] * 8), 19349663)) >>> 0, z = h % 100, id = z < 46 ? 'pnv' : z < 68 ? 'stw' : z < 86 ? 'kms' : 'dlm', lod = d2 < this.R[0] ** 2 ? 0 : d2 < this.R[1] ** 2 ? 1 : 2; if (HZR < 2 || !GEO[id + (MOB && !lod ? 1 : lod)] && !GEO[id + 2]) { derle(this.F); this.eksik = 1; return false; } const L = RNK[id], c = L[(h >> 8) % L.length]; return this.F.koy(id, MOB && !lod ? 1 : lod, V, i, c[0], c[1], c[2], (h >> 4) % 6, ((h >> 6) % 5 - 2) * .06, 0, (h >> 5) % 48); }
  bit() { this.F.bit(); return this.F.cizim || 0; }
}
export { GEO as _GEO, kalip };
