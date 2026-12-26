// Yolculuk: arkadaşının arabasına yolcu olarak binmek. Koltuklar, oturan kişiler, kapılar, yolcunun kamerası, sürücünün yolcu listesi
// Ağ: ko [sürücünün numarası (u), koltuk, inmek istiyor 0/1] yalnız yolcuyken; ki 0 herkes binebilir | 1 kimse binemez | [bir süre alınmayanların u numaraları]
// Herkes yalnız kendi yerini yollar. Yolcunun kendi oyunu sürücünün ki alanına uyar; gelen hiçbir veri başka oyuncuyu oynatamaz, yalnız çizimi değiştirir.
// API: YOLCU.binili() -> null | { id, ad, koltuk, araba }   YOLCU.yolcular() -> arabandakiler [{ id, ad, koltuk, ist }]   YOLCU.indir(id) yolcuyu indirir (5 dk binemez)
//      YOLCU.araba: bindiğin arabanın Vehicle'ı ya da null   KOL(arabaKodu) -> koltuklar [{ x, y, z, on, yan, ad }] (yolcu yerleri, sürücü yok; y: kalça)
import { THREE } from './gfx.js';
import { clamp, lerp, damp, smooth, wrapA } from './util.js';
import { KAB } from './cabin.js';
import { yeni } from './arabalar.js';
const { sin, cos, PI, hypot, abs, min, max, sign, sqrt, atan2, exp, round } = Math, V3 = THREE.Vector3, QT = THREE.Quaternion;
const aci = (a, b, t) => a + wrapA(b - a) * t, simdi = () => performance.now() / 1000, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

// ---------- ağ alanlarını doğrula (net.js kullanır) ----------
const tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, UEN = 1000000001;
export const koOku = k => Array.isArray(k) && k.length === 3 && tam(k[0], 1, UEN) && tam(k[1], 0, 7) && tam(k[2], 0, 1) ? k : null;
export const kiOku = k => k === 0 || k === 1 ? k : Array.isArray(k) && k.length > 0 && k.length <= 8 && k.every(u => tam(u, 1, UEN)) ? k : undefined; // bilinmiyorsa (eski sürüm) binilmez

// ---------- koltuklar ----------
// Kabin çiziminden (cabin.js) çıkar: ön yolcu sürücünün aynası, arka sıra dört kapılıda 3, 2+2'de 2 kişi. Araba nesnesinde 'koltuk: [[x, y, z]..]' varsa o geçerli.
const KL = {}, TEKKAPI = { suv: 1, mus: 1, yil: 1, sup: 1, brn: 1 }; let arkaKapi = () => false;
export function KOL(id) {
  if (KL[id]) return KL[id]; const D = KAB[id]?.D; if (!D) return null; const E = D.E, K = D.K, h = D.hip, L = [], n2 = K === 'mus' || K === 'yil', tav = (x, z) => { const q = E.H(z - .1, abs(x)); return q > 0 ? q : 9; };
  const koy = (x, y, z, on) => { const yan = x > .05 ? 1 : -1, pay = tav(x, z) - y; L.push({ x, y, z, on, yan, pay, eg: on ? (D.th || .4) - .07 : (n2 ? .47 : D.bx ? .244 : .42) - .09, orta: abs(x) < .1 && !on, tir: K === 'tir', ad: on ? 'ön koltuk' : abs(x) < .1 ? 'arka orta' : x > 0 ? 'arka sol' : 'arka sağ' }); };
  const oz = yeni(id)?.koltuk; if (Array.isArray(oz) && oz.length) for (const [x, y, z] of oz.slice(0, 6)) koy(x, y, z, z > h[2] - .4);
  else { koy(-h[0], h[1] + .02, h[2], true); if (K !== 'gt' && K !== 'rally' && K !== 'van' && K !== 'tir') { const z = h[2] - (n2 ? .74 : .84), y = clamp(h[1] - (n2 ? .02 : -.02), D.floor + .22, 9) + .01, xw = min(n2 ? .56 : .66, E.W(z, y) - .05), x = n2 ? xw * .5 : min(.4, xw - .22); if (K === 'sup') { koy(-.32, y - .035, z + .07); koy(.32, y - .035, z + .07); } else { koy(-x, y, z); koy(x, y, z); } if (!n2 && K !== 'sup') koy(0, y + .02, z + .07); } }
  for (const s of L) { s.taban = D.floor; s.diz = s.on ? 9 : h[2] - s.z; s.kap = s.on || TEKKAPI[id] || !arkaKapi(id) ? 0 : 1; /* 1: arka kapıdan */ s.kz = s.kap ? s.z : h[2]; s.gizli = s.orta || !s.on && !s.kap; /* ortaya ve iki kapılının arkasına geçerken bir an çizilmez */ } return KL[id] = L;
}

// ---------- oturan kişi ----------
let M_ = null, MP = null, MT = -99; const modul = () => MP || (MP = Promise.all([import('./insan.js'), import('./hareket.js'), import('./kapi.js')]).then(([I, H, K]) => { arkaKapi = K.arkaKapi; for (const k in KL) delete KL[k]; return M_ = { I, H: H.Hareket, K: K.Kapi }; }).catch(e => { MP = null; MT = simdi(); throw e; }));
const a1 = new V3(), a2 = new V3(), a3 = new V3(), a4 = new V3(), a5 = new V3(), q1 = new QT(), q2 = new QT(), q3 = new QT(), X_ = new V3(1, 0, 0), Y_ = new V3(0, 1, 0), m1 = new THREE.Matrix4();
const dq = (b, q) => b.matrixWorld.decompose(a5, q, a4) && q; // kemiğin duruşu
// iki kemikli uzanma: b[i] kökünden b[i + 2] ucu hedefe; kutup: dirsek ya da dizin baktığı yön. Uç kemiğin duruşu uq olur
const uzan = (b, i, hedef, kutup, uq) => {
  const A = b[i], C = b[i + 1], E = b[i + 2], l1 = C.position.length(), l2 = E.position.length(); A.parent.updateWorldMatrix(true, false); A.updateMatrixWorld(true); const o = a1.setFromMatrixPosition(A.matrixWorld), d = a2.subVectors(hedef, o), L = clamp(d.length(), abs(l1 - l2) + .04, (l1 + l2) * .995); d.normalize();
  const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), n = a3.copy(kutup).addScaledVector(d, -kutup.dot(d)).normalize(), ks = sqrt(1 - ca * ca), dz = new V3().copy(o).addScaledVector(d, ca * l1).addScaledVector(n, ks * l1), uc = new V3().copy(o).addScaledVector(d, L);
  const cevir = (K, uz, y) => { A.updateMatrixWorld(true); const q = dq(K, q1).clone(), v = new V3().copy(uz.position).normalize().applyQuaternion(q); q2.setFromUnitVectors(v, y); q.premultiply(q2); K.quaternion.copy(dq(K.parent, q3).invert().multiply(q)); K.updateMatrixWorld(true); };
  cevir(A, C, new V3().subVectors(dz, o).normalize()); cevir(C, E, new V3().subVectors(uc, dz).normalize()); if (uq) { E.quaternion.copy(dq(C, q3).invert().multiply(uq)); E.updateMatrixWorld(true); }
};
// elin kendi uzayında parmak ve başparmak yönü (deriden bir kez ölçülür): [F, T, F x T] tabanının tersi
const EL = {}, elTaban = (B, i) => {
  if (EL[i]) return EL[i]; const g = B.g, A = g.geometry.attributes, S = g.skeleton, no = S.bones.indexOf(B.b[i]), I = S.boneInverses[no], P = [], v = new V3(); for (let k = 0; k < A.position.count; k++) { let w = 0; for (let j = 0; j < 4; j++) if (A.skinIndex.getComponent(k, j) === no) w += A.skinWeight.getComponent(k, j); if (w > .6) P.push(v.fromBufferAttribute(A.position, k).applyMatrix4(I).clone()); }
  const F = new V3(); for (const p of P) F.add(p); F.normalize(); const X = new V3(abs(F.x) < .8 ? 1 : 0, abs(F.x) < .8 ? 0 : 1, 0).cross(F).normalize(), Y = new V3().crossVectors(F, X), L = P.map(p => [p.dot(X), p.dot(Y)]), n = L.length || 1, mx = L.reduce((a, q) => a + q[0], 0) / n, my = L.reduce((a, q) => a + q[1], 0) / n; let a = 0, b = 0, c = 0; for (const q of L) { const x = q[0] - mx, y = q[1] - my; a += x * x; b += x * y; c += y * y; }
  const t = .5 * atan2(2 * b, a - c), T = X.multiplyScalar(cos(t)).addScaledVector(Y, sin(t)); let e = 0; for (const p of P) e += (p.dot(T) - mx * cos(t) - my * sin(t)) ** 3; if (e < 0) T.negate(); /* başparmak dağılımı o yana çarpıtır */ return EL[i] = { q: new QT().setFromRotationMatrix(m1.makeBasis(F, T, new V3().crossVectors(F, T))).invert(), n: P.length };
};
class Kisi {
  constructor(sur) { this.sur = sur; this.no = 0; this.t = ''; this.kt = 1; this.V = this.s = this.B = null; this.ct = Math.random() * 60; this.f = Math.random() * 9; this.yat = this.on = this.vf = 0; this.kir = 1; this.p0 = { x: 0, y: 0, z: 0, a: 0 }; this.p1 = { x: 0, y: 0, z: 0, a: 0 }; this.G = { v: 0, on: 1, vy: 0, don: 0, st: 0, iv: 0, vx: 0, vz: 0, bx: 0, by: 0, yan: 1, kip: 'bin', kt: 0, yuk: 0 }; }
  giy(kod, sv) { if (this.kod === kod && this.sv === sv || !M_ && MT > simdi() - 8) return; this.kod = kod; this.sv = sv; const no = ++this.no; this.giy_(kod, sv, no).catch(e => { console.warn('yolcu: ' + (e?.message || e)); }); }
  async giy_(kod, sv, no) {
    const { I, H } = await modul(), k = I.gorYaz(I.gorOku(kod || I.VARSAY)); await I.yukle(k, sv); if (no !== this.no || this.bitti) return; if (this.B) { await this.B.set(k, sv); if (no === this.no && !this.bitti) { this.H = new H(this.B); this.Qo = null; } return; }
    const B = new I.Beden(null, k, sv), g = B.g; g.visible = false; const iyi = await B.soz; if (iyi === false || no !== this.no || this.bitti) { B.sil(); return; }
    // kemikler arabanın değil kişinin uzayında tutulur: uzak yerlerde sayı hatası yüzünden titreme olmaz, duruş değişmedikçe yeniden hesaplanmaz
    this.kok = new THREE.Object3D(); this.kok.add(B.b[0]); g.bindMode = THREE.DetachedBindMode; g.bindMatrix.identity(); g.bindMatrixInverse.identity(); g.castShadow = false; const S = g.skeleton, up = S.update; S.update = () => { if (this.kir) { this.kir = 0; up.call(S); } };
    // iç kamera kokpiti derinliğin ilk binde üçünde çizer (ickam.js): içerideyken kişi de aynı dilime, aynı ölçekle girer
    g.onBeforeRender = (r, s, c) => { if (!YOLCU.icte(this.V)) return; const gl = r.getContext(); gl.depthRange(max(0, .0030303 - .000242424 / c.near), .0030303); this.dr = 1; }; g.onAfterRender = r => { if (this.dr) { this.dr = 0; r.getContext().depthRange(0, 1); } };
    try { await YOLCU.C.derle?.(g); } catch { } if (no !== this.no || this.bitti) { B.sil(); return; } this.B = B; this.H = new H(B); this.Qo = null;
  }
  get hazir() { return !!this.B; }
  // koltuktaki duruş: hareket.js'in oturuşu, sonra arkaya yaslanma, ayaklar tabana, eller dizlere (sürücüde direksiyona)
  durus() {
    const B = this.B, b = B.b, s = this.s, kS = (B.kisi.boy || 1.79) / 1.79, H = new M_.H(B), h = s.y - s.taban, G = { ...this.G, kip: 'otur', kt: 1, yuk: h - .1 }; B.g.position.set(0, 0, 0); B.g.rotation.set(0, 0, 0); for (let i = 0; i < 14; i++) H.poz(.1, G, null); const R = this.kok; R.updateMatrixWorld(true);
    const ayak = [22, 26].map(i => dq(b[i], new QT()).clone()), elq = [9, 16].map(i => dq(b[i], new QT()).clone()), fz = clamp(.83 * kS + .02 - s.pay, 0, .3), y0 = b[0].position.y - min(fz * .6, .07), eg = min(s.eg + fz * .9, .62) - .12; this.dus = b[0].position.y - y0; // tavanı alçak yerde biraz aşağı kayar ve yatar
    b[0].quaternion.premultiply(q1.setFromAxisAngle(X_, -eg)); for (const [i, w] of [[1, -.18], [4, .5], [5, .5]]) b[i].quaternion.premultiply(q1.setFromAxisAngle(X_, eg * w)); R.updateMatrixWorld(true);
    const bas = b[0].position, tb = .085 * kS, v = bas.y - .04 - tb, uz = sqrt(max(.02, (s.on ? .71 : .63) ** 2 * kS * kS - v * v)), z = bas.z + min(uz, s.on ? .7 : s.diz - .36), dar = s.orta ? .06 : .1, kap = this.sur ? 0 : (this.f * 7 | 0) % 3; const P = [];
    for (let k = 0; k < 2; k++) { const i = k ? -1 : 1; uzan(b, 20 + 4 * k, new V3(bas.x + i * dar * (this.sur ? 1.35 : 1.1), tb, z - (k && kap === 1 ? .07 : 0) - (this.sur && !k ? .06 : 0)), new V3(i * (s.orta ? .02 : .13), 1, .35), ayak[k]); P.push([new V3().setFromMatrixPosition(b[20 + 4 * k].matrixWorld), new V3().setFromMatrixPosition(b[21 + 4 * k].matrixWorld)]); }
    for (let k = 0; k < 2; k++) { const i = k ? -1 : 1, t = new V3().lerpVectors(P[k][0], P[k][1], kap === 2 && k ? .5 : .68); t.y += .088; t.x -= i * (kap === 2 ? .05 : .01); t.z -= .02; q2.setFromAxisAngle(X_, -.25); uzan(b, 7 + 7 * k, t, new V3(i * (s.orta ? .3 : .55), -.6, -.6), elq[k].clone().premultiply(q2)); }
    this.Qo = b.map(q => q.quaternion.clone()); this.Po = b[0].position.clone(); this.Po.y = y0; this.elq = elq; this.kir = 1;
  }
  bagla(V) { if (this.V === V && this.B.g.parent === V.b) return; this.V = V; V.b.add(this.B.g); }
  // t: 'bin' p0'dan koltuğa, 'in' koltuktan p1'e, 'otur'
  basla(t) { this.t = t; this.kt = 0; this.kap = 0; this.ses = 0; this.H = new M_.H(this.B); this.T = this.s.tir ? t === 'bin' ? 2.7 : 2.4 : t === 'bin' ? 1.85 : 1.65; this.B.g.castShadow = true; this.B.g.visible = true; }
  oturt() { this.t = 'otur'; this.kt = 1; this.kap = 0; if (!this.B) return; if (!this.Qo) this.durus(); const b = this.B.b, g = this.B.g; b.forEach((q, i) => q.quaternion.copy(this.Qo[i])); b[0].position.copy(this.Po); g.castShadow = false; g.rotation.set(0, 0, 0); g.position.set(this.s.x - this.Po.x, this.s.y - this.dus - this.Po.y, this.s.z - this.Po.z); this.kok.updateMatrixWorld(true); this.kir = 1; g.visible = true; this.ts = 0; }
  yerles() { const g = this.B.g; g.position.set(this.s.x - this.Po.x, this.s.y - this.dus - this.Po.y, this.s.z - this.Po.z); }
  // kapı sahnesi, arabanın çerçevesinde (yaya.js islem'in aynısı): kapı önünden koltuğa ya da tersi
  sahne(dt) {
    if (!this.Qo) this.durus(); const s = this.s, b = this.t === 'bin', T = s.tir, yan = this.yan, g = this.B.g, B = this.B.b; this.kt = min(1, this.kt + dt / this.T); const kt = this.kt; let k = kt, c = 0; if (T) { if (b) { k = kt < .22 ? kt / .22 * .36 : kt < .55 ? .36 : .36 + (kt - .55) / .45 * .64; c = clamp((kt - .22) / .33, 0, 1); } else { k = kt < .45 ? kt / .45 * .7 : kt < .8 ? .7 : .7 + (kt - .8) / .2 * .3; c = 1 - clamp((kt - .45) / .35, 0, 1); } }
    const u = b ? smooth(.45, .84, k) : 1 - smooth(.2, .58, k), uy = b ? smooth(.42, .74, k) : 1 - smooth(.33, .68, k), geri = b ? smooth(.14, .34, k) * (1 - smooth(.38, .58, k)) * .16 : 0, tr = T && c > 0 && c < 1, p = b ? this.p0 : this.p1; this.kap = b ? smooth(.15, .4, k) * (1 - smooth(.85, .98, k)) : smooth(.03, .24, k) * (1 - smooth(.78, .97, k));
    const yon = b ? aci(aci(p.a, -yan * 1.35, smooth(0, .2, k)), 0, smooth(.38, .78, k)) : aci(aci(0, yan * 1.15, smooth(.14, .46, k)), p.a, smooth(.64, 1, k)), S = this.G; S.kip = tr ? undefined : this.t; S.kt = k; S.yan = yan; S.v = S.vz = tr ? .85 : 0; S.yuk = s.y; this.H.poz(dt, S, null);
    const w = b ? smooth(.62, 1, k) : 1 - smooth(0, .34, k); if (w > 0) B.forEach((q, i) => q.quaternion.slerp(this.Qo[i], w)); const st = (smooth(0, .45, c) + smooth(.5, .95, c)) / 2, bx = lerp(p.x, yan * (this.hx + .16), c * .9) + yan * geri, bz = lerp(p.z, s.z - .05, c * .9), by = p.y + st * .86, h = B[0].position, cs = cos(yon), sn = sin(yon);
    g.position.set(lerp(bx, s.x - (h.x * cs + h.z * sn), u), lerp(by, s.y - this.dus * w - h.y, uy), lerp(bz, s.z - (h.z * cs - h.x * sn), u)); g.rotation.set(0, yon, 0); this.kok.updateMatrixWorld(true); this.kir = 1; g.visible = !(s.gizli && u > .3 && u < .97); return kt >= 1;
  }
  // otururken: nefes, etrafa bakış, virajda ve frende hafif yatma. v: { don: dönüş ivmesi, iv: ileri ivme }
  canli(dt, yan, iv, sik) {
    if (!this.Qo) { this.oturt(); return; } this.ts -= dt; this.yat = damp(this.yat, clamp(yan * .012, -.1, .1), 4, dt); this.on = damp(this.on, clamp(-iv * .008, -.06, .09), 5, dt); this.ct += dt; if (this.ts > 0) return; this.ts = sik ? 0 : .12; const b = this.B.b, t = this.ct, f = this.f, Q = this.Qo, ek = (i, x, y, z) => { b[i].quaternion.copy(Q[i]); if (z) b[i].quaternion.premultiply(q1.setFromAxisAngle(a1.set(0, 0, 1), z)); if (y) b[i].quaternion.premultiply(q1.setFromAxisAngle(Y_, y)); if (x) b[i].quaternion.premultiply(q1.setFromAxisAngle(X_, x)); };
    const n = sin(t * 1.55 + f) * .008, bk = this.sur ? .06 * sin(t * .4) : (.42 * sin(t * .31 + f) + .2 * sin(t * .83 + f * 2)) * (sin(t * .13 + f) > -.2 ? 1 : .25), by = .07 * sin(t * .47 + f * 3); ek(1, this.on * .5 + n, 0, this.yat * .6); ek(2, n, 0, this.yat * .4); ek(4, 0, bk * .35, -this.yat * .5); ek(5, by - this.on * .5, bk * .65, -this.yat * .3); if (this.sur) this.direksiyon?.(b); this.kok.updateMatrixWorld(true); this.kir = 1;
  }
  sil() { this.bitti = 1; this.no++; this.B?.sil(); this.B = null; this.V = null; this.t = ''; }
}

// ---------- kapılar: aynı kapıyı birkaç kişi kullanabilir; en açık isteyen kazanır, istek bitince kendi kapanır ----------
const KAPI = new Map(); // CarView → Map(anahtar → { K, v, h })
const kapiIste = (V, yan, ar, h) => { let m = KAPI.get(V); if (!m) KAPI.set(V, m = new Map()); const a = ar ? yan * 2 : yan; let k = m.get(a); if (!k) { if (h < .001) return; m.set(a, k = { K: null, v: 0, h: 0, a }); } k.h = max(k.h, h); };
const kapiSes = (S, kapat, g) => { if (!S.c || g < .05) return; if (kapat) { S.tone(92, 46, .16, .34 * g, 'sine'); S.hiss(.1, .34 * g, 260); S.hiss(.04, .16 * g, 1500, .012); } else { S.hiss(.035, .14 * g, 2600); S.tone(210, 120, .05, .1 * g, 'square', .02); S.hiss(.12, .06 * g, 700, .06); } };

const CSS = `#yolP{position:absolute;left:calc(18px + var(--sl));top:calc(14px + var(--st));pointer-events:auto;width:max-content;max-width:250px;background:var(--panel);border:1px solid var(--line);border-radius:14px;font:600 17px/1.2 var(--cond);overflow:hidden}#yolP>button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:7px 14px 7px 9px;cursor:pointer;width:100%;min-height:44px}#yolP>button:focus-visible{outline:2px solid var(--sun);outline-offset:-2px;border-radius:13px}#yolP .pl{position:relative;flex:none;width:26px;height:34px;border-radius:8px 8px 6px 6px;border:1.5px solid rgba(255,255,255,.4)}#yolP .pl i{position:absolute;width:6px;height:7px;border-radius:2px;background:rgba(255,255,255,.22)}#yolP .pl i.d{background:#fff}#yolP .pl i.b{background:var(--sun)}#yolP ul{list-style:none;margin:0;padding:0 8px 8px;display:grid;gap:4px}#yolP li{display:flex;align-items:center;gap:10px;min-height:38px;padding:2px 4px 2px 8px;border-radius:9px;background:rgba(255,255,255,.06)}#yolP li.ist{background:rgba(255,181,64,.24)}#yolP li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#yolP li small{display:block;font:600 14px/1.1 var(--cond);color:var(--mute)}#yolP li button{all:unset;cursor:pointer;flex:none;padding:0 12px;min-height:34px;display:grid;place-items:center;border-radius:8px;background:rgba(255,255,255,.14);font:700 16px/1 var(--cond)}#yolP li button:hover{background:rgba(255,75,85,.55)}#yolP li button:focus-visible{outline:2px solid var(--sun)}#yolP[data-k] ul{display:none}#race:not([hidden])~#yolP{display:none}
body.yaya.yolcu #spd{display:block!important}body.yaya.yolcu #yS,body.yaya.yolcu #yK,body.yaya.yolcu #yZ{display:none!important}body.yaya.yolcu:not(.t) #yB{bottom:calc(222px + var(--sb))}body.icg.yolcu.t #spd{display:none!important}body.t #yolP{left:calc(140px + var(--sl));top:calc(10px + var(--st));max-width:210px;font-size:16px}body.t #yolP li button{min-height:42px;padding:0 15px}body.t #yolP li{padding:2px 2px 2px 8px}
@media(orientation:portrait) and (max-width:520px){body.t #yolP{left:calc(12px + var(--sl));top:calc(174px + var(--st))}}`;
const CIK = 1.6, KILIT = 300; // inilebilen hız (m/s), indirilenin bekleme süresi (sn)

export const YOLCU = {
  C: null, b: null, yr: null, tus: null, kam_: 0, K: new Map(), at: new Map(), kapali: false, D: new Map(), hata: 0, ic: 0,
  // ---------- dışarıya ----------
  get araba() { const b = this.b; return b && (b.t === 'otur' || b.t === 'bin' && b.k.kt > .8) ? b.g.v : null; },
  get gorunus() { const b = this.b; return b?.t === 'otur' ? b.g.view : null; },
  get inilir() { return this.b?.t === 'otur'; },
  binili() { const b = this.b; return b ? { id: b.id, ad: b.ad, koltuk: b.s, araba: b.g.v } : null; },
  yolcular() { const L = this.D.get('ben'), k = KOL(this.car()) || []; return L ? L.map((q, i) => q && { id: q.id, u: q.u, ad: q.ad, koltuk: i, yer: k[i]?.ad || '', ist: q.w }).filter(Boolean) : []; },
  indir(id) { const p = this.C.net.peers.get(id), n = simdi(); if (!p) return false; for (const [u, t] of this.at) if (t < n) this.at.delete(u); while (this.at.size >= 8) this.at.delete(this.at.keys().next().value); this.at.set(p.u, n + KILIT); this.C.toast(`${p.name} indirildi, 5 dakika binemez`, 3); this.pan = null; return true; },
  car() { return String(this.C.view()?.M?.id || '').slice(0, -1); },
  icte(V) { const i = this.C?.ick; return !!i?.on && i.view === V; },
  kur(C) {
    this.C = C; const y = C.yaya; y.yol = this; y.yl = 0; try { this.kapali = JSON.parse(localStorage.getItem('ufukYolcu') || '{}').kimse === 1; } catch { } modulBekle(); const st = el('style'); st.textContent = CSS; document.head.append(st); this.arayuz(); if (C.KAR) { const f = () => { this.yr = null; if (this.b) this.birak(''); }; C.KAR.on?.('bayil', f); import('./can.js').then(m => m.CAN?.on?.('bayil', f)).catch(() => { }); } // bayılınca yolculuk biter
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || C.mode() !== 'play' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'checkbox') return; if (e.code === 'KeyP') { if (this.D.get('ben')?.some(Boolean)) { this.acik = this.acik ? 0 : 8; this.pan = null; C.snd.click(); } else C.toast(this.b ? 'Yolcusun' : 'Arabanda yolcu yok', 1.8); } });
  },
  // ---------- ağ ----------
  ag() { if (!this.C) return {}; const b = this.b, n = simdi(); let ki = this.kapali || this.C.mesgul() ? 1 : 0; if (!ki && this.at.size) { const L = []; for (const [u, t] of this.at) if (t > n) L.push(u); else this.at.delete(u); if (L.length) ki = L; } return { ki, ko: b && b.t !== 'in' ? [b.u, b.s, b.w] : undefined }; },
  agYer() { const b = this.b; if (b?.t !== 'in') return null; const r = x => round(x * 100) / 100; return [r(b.cy.x), r(b.cy.y), r(b.cy.z), r(wrapA(b.cy.a)), 0]; }, // inerken varacağı yer gider
  // konus.js: yolcunun sesi bindiği arabadan gelir; benimle aynı arabadaysa mesafe sıfır
  sesYeri(id) { const C = this.C, b = this.b, p = C?.net.peers.get(id); if (!p) return null; const k = this.K.get(id), ben = b ? b.id : 'ben', r = v => [v.pos.x, v.pos.y, v.pos.z]; if (b ? id === b.id && !p.y || p.ko?.[0] === b.u : p.ko?.[0] === C.UID) return r(b ? { pos: C.yaya.pos } : C.P); if (p.ko && k?.var && k.hs !== ben) { const g = C.ghosts.get(k.hs); if (g) return r(g.v); } return null; },
  // arkadaşın yürüyen figürü: otururken yok; oturan figürü hazırlanırken son yerinde bekler (ne boşluk ne çift görüntü olur)
  yer(p) { const k = this.K.get(p.id); if (!k) return p.y; if (k.t && k.t !== 'bekle') return null; if (p.y) return k.son = p.y; return p.ko && !k.t ? k.son || null : null; },
  // ---------- kim nerede: arabaların koltuk tablosu ----------
  tablo() {
    const C = this.C, D = this.D, G = C.ghosts, N = C.net.peers, T = this.T || (this.T = []); D.clear(); T.length = 0; for (const p of N.values()) if (p.ko && p.map === C.MAP && G.has(p.id) && p.u !== p.ko[0]) T.push({ p, id: p.id, u: p.u, ad: p.name, h: p.ko[0], s: p.ko[1], w: p.ko[2] }); const b = this.b; if (b && b.t !== 'in') T.push({ p: null, id: '', u: C.UID, ad: 'Sen', h: b.u, s: b.s, w: b.w, sabit: b.id });
    T.sort((a, q) => a.u - q.u || (a.id < q.id ? -1 : 1)); for (const q of T) { let hs = '', car = ''; if (q.h === C.UID && q.p) { if (this.C.mesgul() || this.kapali || this.at.get(q.u) > simdi()) continue; hs = 'ben'; car = this.car(); } else for (const h of N.values()) if (q.sabit ? h.id === q.sabit : h.u === q.h) { const g = G.get(h.id); if (!g || h.map !== C.MAP || !this.alir(h, q.u)) break; hs = h.id; car = g.id; break; } if (!hs) continue; const L = KOL(car); if (!L || q.s >= L.length) continue; let k = D.get(hs); if (!k) D.set(hs, k = new Array(L.length).fill(null)); if (k[q.s]) { if (!q.p) q.dolu = 1; continue; } k[q.s] = q; q.kol = L[q.s]; q.hs = hs; } return T;
  },
  alir(h, u) { return (h.ki === 0 || Array.isArray(h.ki) && !h.ki.includes(u)) && !h.race && !h.sr; },
  bos(hs, car) { const L = KOL(car) || [], d = this.D.get(hs), R = []; for (let i = 0; i < L.length; i++) if (!d?.[i]) R.push(i); return R; },
  // ---------- dünya ve araba çerçevesi ----------
  yerel(v, x, y, z, o) { const p = v.pos, a = v.lf, u = v.up, f = v.fw, X = x - p.x, Y = y - p.y, Z = z - p.z; o.x = X * a.x + Y * a.y + Z * a.z; o.y = X * u.x + Y * u.y + Z * u.z + v.s.comY; o.z = X * f.x + Y * f.y + Z * f.z; return o; },
  dunya(v, lx, ly, lz, o) { const p = v.pos, a = v.lf, u = v.up, f = v.fw, y = ly - v.s.comY; o.x = p.x + a.x * lx + u.x * y + f.x * lz; o.y = p.y + a.y * lx + u.y * y + f.y * lz; o.z = p.z + a.z * lx + u.z * y + f.z * lz; return o; },
  yer_(x, z, y, ust, o) { // burada durulur mu: zemin, su, duvar, araç
    const C = this.C, Y = C.yaya, W = C.W, g = Y.zemin(x, z, y + .35, o); if (abs(g.y - y) > ust || g.ny < .6 || W.waterY(x, z) > g.y + .3 || !Y.bos(x, z, g.y)) return false; const s = W.x0 === undefined; if (s ? abs(x) > 2020 || abs(z) > 2020 : x < W.x0 + 20 || x > W.x1 - 20 || z < W.z0 + 20 || z > W.z1 - 20) return false;
    const ic = c => { const q = Y.kutu(c), dx = x - q.x, dz = z - q.z; return abs(dx * q.c - dz * q.s) < q.hx + .3 && abs(dx * q.s + dz * q.c) < q.hz + .3 && abs(c.pos.y - c.s.comY - g.y) < 2.5; }; if (ic(C.P)) return false; for (const [, q] of C.ghosts) if (ic(q.v)) return false; return true;
  },
  kapiOnu(v, k, yan, o) { const Y = this.C.yaya, q = { ...Y.kutu(v) }, tb = v.pos.y - v.s.comY, g = {}; for (const [e, dz] of k.tir ? [[.62, -.1], [.5, -.3], [.8, -.1]] : k.kap ? [[.6, -.12], [.5, -.05], [.6, -.35], [.85, -.1]] : [[.62, -.28], [.5, -.35], [.62, -.65], [.9, -.3]]) { const lx = yan * (q.hx + e), lz = k.kz + dz, x = q.x + lx * q.c + lz * q.s, z = q.z - lx * q.s + lz * q.c; if (!this.yer_(x, z, tb, 1.1, g) || !Y.araAcik(q, lx, lz, tb)) continue; o.x = x; o.y = g.y; o.z = z; o.lx = lx; o.lz = lz; return true; } return false; },
  // yolcuyu bırakacak sağlam yer: kapı önleri, çevredeki halkalar, son sağlam yer, en yakın yol
  saglam(v, k, P, o) {
    const W = this.C.W, g = {}; if (v && k) for (const y of [k.yan, -k.yan]) if (this.kapiOnu(v, k, y, o)) return true;
    for (const p of P) { if (!p) continue; for (const r of [0, 2.2, 3.2, 4.5, 6, 8, 11, 15, 20, 27]) for (let i = 0, n = r ? 12 : 1; i < n; i++) { const a = i / n * PI * 2 + r, x = p.x + sin(a) * r, z = p.z + cos(a) * r; if (this.yer_(x, z, p.y, 1.5 + r * .22, g)) { o.x = x; o.y = g.y; o.z = z; return true; } } }
    const p = P.find(Boolean); try { const r = p && W.nearestRoad(p.x, p.z); if (r && hypot(r.x - p.x, r.z - p.z) < 1500) { const y = r.y ?? W.ground(r.x, r.z, 1e4).y; for (const e of [5, 4, 6.5, 3, 0]) for (const s of [1, -1]) { const x = r.x + cos(r.yaw || 0) * e * s, z = r.z - sin(r.yaw || 0) * e * s; if (this.yer_(x, z, y, 1.5, g) || !e) { o.x = x; o.y = e ? g.y : W.ground(x, z, y + .5).y; o.z = z; return true; } } } } catch { } return false;
  },
  // ---------- aday: yanındaki arabada boş yer ----------
  aday() {
    const C = this.C, Y = C.yaya, G = C.ghosts; if (!Y.on || Y.is || this.b || this.yr || Y.ds > 0 || Y.speed > 7 || C.mode() !== 'play' || C.FR()?.on) return null; let en = null, ep = 1e9; const l = this.l_ || (this.l_ = {}), P = Y.pos;
    for (const p of C.net.peers.values()) { const g = G.get(p.id); if (!g || p.map !== C.MAP) continue; const v = g.v; if (abs(v.pos.x - P.x) > 6 || abs(v.pos.z - P.z) > 6 || abs(v.pos.y - v.s.comY - P.y) > 1.6 || v.speed > 1.4 || v.up.y < .6 || !this.alir(p, C.UID) || C.W.waterY(v.pos.x, v.pos.z) > v.pos.y + .3) continue; const L = KOL(g.id); if (!L) continue; this.yerel(v, P.x, P.y, P.z, l); const hx = v.s.W / 2, hz = v.s.L / 2, u = abs(l.x) - hx; if (u < -.1 || u > 1.9 || abs(l.z) > hz * .72) continue;
      for (const i of this.bos(p.id, g.id)) { const k = L[i], yan = k.orta ? sign(l.x) || -1 : k.yan, d = hypot(l.x - yan * (hx + .5), l.z - k.kz + .2) + (yan * l.x < 0 ? 2.5 : 0) + (k.orta ? 1.2 : 0) + (k.on ? 0 : .35); if (d < ep) { ep = d; en = { g, p, i, k, yan }; } } } return en;
  },
  bas() { // E: bin ya da in; true: iş görüldü
    const C = this.C; if (!C) return false; if (this.b) { if (this.b.t === 'otur') this.in(); return true; } if (this.yr) { this.vazgec(); return true; } if (!this.tus || C.ms()?.tus) return false; const a = this.aday(); if (!a) return false; const m = C.mesgul(); C.snd.click(); if (m) { C.toast(m, 2.4); return true; } this.git(a); return true;
  },
  // ---------- kapıya yürü ----------
  git(a) {
    const C = this.C, Y = C.yaya, v = a.g.v, q = Y.kutu(v), T = {}; this.benKisi(); if (!this.kapiOnu(v, a.k, a.yan, T)) { this.perdeBin(a); return; } const yan = a.yan, l = this.yerel(v, Y.pos.x, Y.pos.y, Y.pos.z, {}), lx = l.x * yan, lz = l.z, kx = q.hx + .5, kz = q.hz + .5, W = [];
    if (lx < q.hx + .1) { const on = abs(lz - q.hz) + abs(T.lz - q.hz) < abs(lz + q.hz) + abs(T.lz + q.hz) ? 1 : -1; if (abs(lz) < q.hz + .2) W.push([-kx * yan, on * kz]); if (lx < 0 || abs(lz) < q.hz + .2) W.push([0, on * (kz + .1)]); W.push([kx * yan, on * kz]); } W.push([T.lx, T.lz]); this.yr = { ...a, W, i: 0, t: 0, en: 1e9, te: 0 };
  },
  vazgec() { this.yr = null; },
  yuru() { // girdi sonunda: yönü kapıya çevir (yaya.js kendi çarpışmasıyla yürütür)
    const r = this.yr, C = this.C, Y = C.yaya; if (!r) return; if (!Y.on || Y.yl || Y.is || Y.ds > 0 || C.mode() !== 'play') { this.yr = null; return; } const dt = min(.05, C.ft() / 1000 || .016); r.t += dt; if (r.t > .3 && (hypot(Y.mx, Y.mz) > .3 || Y.zip > 0)) { this.yr = null; return; }
    const g = C.ghosts.get(r.p.id), p = C.net.peers.get(r.p.id); if (!g || g !== r.g || !p || !this.alir(p, C.UID) || g.v.speed > 2.2) { this.yr = null; C.toast(g && p ? g.v.speed > 2.2 ? 'Araba hareket etti' : 'Bu arabaya binilmiyor' : 'Araba gitti', 2); return; }
    const l = this.yerel(g.v, Y.pos.x, Y.pos.y, Y.pos.z, this.l_ || (this.l_ = {})); let w = r.W[r.i], son = r.i === r.W.length - 1, d = hypot(w[0] - l.x, w[1] - l.z); if (!son && d < .5) { w = r.W[++r.i]; son = r.i === r.W.length - 1; d = hypot(w[0] - l.x, w[1] - l.z); r.en = 1e9; } if (d < r.en - .04) { r.en = d; r.te = 0; } else r.te += dt;
    if (son && (d < .2 || d < .5 && r.te > .15)) { Y.mx = Y.mz = 0; this.yr = null; this.bin(r, 0); return; } if (r.t > 4.5 || r.te > .8) { this.yr = null; if (d < 3) this.perdeBin(r); else C.toast('Kapıya giden yol kapalı', 2); return; }
    const a = w[0] - l.x, b = w[1] - l.z, D = atan2(g.v.lf.x * a + g.v.fw.x * b, g.v.lf.z * a + g.v.fw.z * b) - Y.cy, h = son ? clamp(d * 1.6, .35, 1) : 1; Y.mx = -sin(D) * h; Y.mz = cos(D) * h; Y.kos = r.W.length > 2 && !son ? 1 : 0; Y.ct = 0;
  },
  benKisi() { const Y = this.C.yaya; if (!this.ben) this.ben = new Kisi(); const kod = Y.gor?.() || '', sv = Y.sev(); this.ben.giy(kod, sv); return this.ben; },
  perdeBin(a) { const C = this.C; C.yaya.perde(() => { if (C.yaya.on && !this.b && C.ghosts.get(a.p.id) === a.g && this.alir(a.p, C.UID)) this.bin(a, 1); }, () => this.ben?.hazir); },
  // ---------- binme ----------
  bin(a, hizli) {
    const C = this.C, Y = C.yaya, g = a.g, p = a.p, L = KOL(g.id); let i = a.i; if (!this.bos(p.id, g.id).includes(i)) { i = this.bos(p.id, g.id)[0]; if (i === undefined) { C.toast('Arabada yer kalmadı', 2.2); return; } } const s = L[i], yan = s.orta ? a.yan : s.yan, k = this.benKisi(); if (!hizli && !k.hazir) { this.perdeBin(a); return; }
    this.b = { id: p.id, u: p.u, ad: p.name, g, V: g.view, car: g.id, s: i, kol: s, yan, k, t: 'bin', w: 0, su: 0, bos: 0, st: 0, son: { ...Y.pos }, h: { x: g.v.pos.x, y: g.v.pos.y, z: g.v.pos.z, t: 0 }, cy: { ...Y.pos, a: Y.yon } }; Y.yl = 1; Y.is = { t: 'yl', kt: 0 }; Y.vel.x = Y.vel.y = Y.vel.z = 0; Y.stkSifir(); Y.kosD = 0; Y.gorunsun(false); document.body.classList.add('yolcu');
    k.s = s; k.yan = yan; k.hx = g.v.s.W / 2; k.Qo = null; if (k.hazir) k.bagla(g.view); this.oy = 0; if (hizli) { this.yerlesti(); return; } this.yerel(g.v, Y.pos.x, Y.pos.y, Y.pos.z, k.p0); k.p0.a = wrapA(Y.yon - atan2(g.v.fw.x, g.v.fw.z)); k.basla('bin'); this.kare_(0);
  },
  yerlesti() { const b = this.b, C = this.C, Y = C.yaya, o = C.orbit; b.t = 'otur'; b.k.oturt(); o.y = o.p = 0; this.cYaw = undefined; this.bosta = 9; if (Y.near0) C.cam.near = Y.near0; const s = b.g.v.s; if (s.sound) C.snd.engine(s.sound, s); b.mt = { g: 1, v: b.g.v.speed, a: 0, r: 0 }; if (!this.anlat) { this.anlat = 1; C.toast(C.dok() ? 'Ekranı sürükleyip çevreye bak. İn düğmesi araba yavaşken indirir.' : 'E ya da F in, C kamera, fareyle çevreye bak', 4.5); } if (this.kam_ === 2) this.ic = 1; },
  // ---------- inme ----------
  taze(p) { return p && simdi() - p.seen < 1.2; },
  in() {
    const b = this.b, C = this.C; if (b?.t !== 'otur' || C.yaya.gec) return; const v = b.g.v; if (this.taze(C.net.peers.get(b.id)) && v.speed > CIK) { b.w = b.w ? 0 : 1; b.st = 0; C.snd.click(); C.toast(b.w ? `${b.ad} haber aldı, araba durunca ineceksin` : 'Vazgeçtin', 2.4); return; } this.cik();
  },
  cik() {
    const b = this.b, C = this.C, v = b.g.v, T = {}, k = b.k; let yan = 0; if (v.up.y > .5) for (const y of [b.yan, -b.yan]) if (this.kapiOnu(v, b.kol, y, T)) { yan = y; break; } if (!yan || !k.hazir) { C.yaya.perde(() => { if (this.b === b) this.birak(''); }); return; }
    const ic = this.icte(b.V), git = () => { if (this.b !== b || b.t !== 'otur') return; const a = atan2(v.fw.x, v.fw.z), Y = C.yaya; b.t = 'in'; b.w = 0; b.cy = { x: T.x, y: T.y, z: T.z, a: a + yan * .2 }; k.yan = yan; this.yerel(v, T.x, T.y, T.z, k.p1); k.p1.a = yan * .2; k.basla('in'); Y.is = { t: 'yl', kt: 0 }; Y.cy = a - yan * .45; Y.cp = .1; Y.ct = 9; Y.kk = 1; Y.uz = Y.uz === 3 ? 3 : 1; this.sesGeri(); C.orbit.y = C.orbit.p = 0; const c = C.cam, K = Y.k0; K.p.copy(c.position); K.q.copy(c.quaternion); K.f = c.fov; K.t = ic ? 9 : 0; c.near = .2; this.kare_(0); }; ic ? C.yaya.perde(git) : git();
  },
  adAc() { if (this.hyg?.yp === this.hy) this.hyg.yp = null; this.hyg = null; }, // sürücünün adı yine görünür
  sesGeri() { this.adAc(); const s = this.C.P.s; if (s.sound) this.C.snd.engine(s.sound, s); },
  // yolculuk biter, kişi (x, y, z)'de ayakta kalır
  ayakta(x, y, z, a) {
    const b = this.b, C = this.C, Y = C.yaya; if (!b) return; this.b = null; this.icKapat(b); if (b.t === 'otur') this.sesGeri(); this.kisiKaldir(b); Y.yl = 0; Y.is = null; document.body.classList.remove('yolcu'); const p = Y.pos; p.x = x; p.y = y; p.z = z; Y.vel.x = Y.vel.y = Y.vel.z = 0; Y.yer = 1; Y.st = Y.ds = Y.zh = Y.kosT = 0; Y.ys = y; Y.yon = a; Object.assign(Y.son, { x, y, z, t: 0 }); Y.sabitle(); Y.r.x = x; Y.r.y = y; Y.r.z = z; Y.pay = 0; Y.har?.sifirla?.(); Y.gv = null; Y.gorunsun(true); C.cam.near = .2;
  },
  kisiKaldir(b) { const k = b.k; if (k.B) { k.B.g.visible = false; k.B.g.removeFromParent(); } k.V = null; k.t = ''; },
  icKapat(b) { const i = this.C.ick; if (i?.view && i.view === b.V) i.sil(); },
  birak(msg) { // sahnesiz: güvenli yere konur; hiçbir yer bulunmazsa kendi arabasına döner
    const b = this.b, C = this.C, Y = C.yaya, o = {}; if (!b) return; const v = b.g.v, H = b.h; if (msg) C.toast(msg, 3); const a = atan2(v.fw.x, v.fw.z); let ok = false; try { ok = this.saglam(b.zipla || b.su > .5 ? null : v, b.kol, b.zipla ? [b.son, H] : b.su > .5 ? [b.son, v.pos] : [{ x: v.pos.x, y: v.pos.y - v.s.comY, z: v.pos.z }, b.son], o); } catch (e) { console.warn('yolcu yeri: ' + e.message); }
    if (!ok) { Y.bin(); C.toast(msg || 'Arabana döndün', 3); return; } this.ayakta(o.x, o.y, o.z, a); Y.cy = a; Y.cp = .1; Y.uz = Y.uz === 3 ? 3 : 1; Y.k0.t = 9; Y.kk = 1; C.orbit.y = C.orbit.p = 0;
  },
  bitti() { const b = this.b; this.yr = null; if (!b) return; this.b = null; this.icKapat(b); this.kisiKaldir(b); this.C.yaya.yl = 0; this.C.yaya.gv = null; document.body.classList.remove('yolcu'); if (b.t === 'otur') this.sesGeri(); }, // yaya.bin(): ışınlanma, yarış, araba değişimi kendi arabasına döndürür
  // ---------- kare ----------
  kare(dt) { if (!this.C) return; try { this.kare_(dt); } catch (e) { if (this.hata++ < 3) console.error('yolcu', e); if (this.b) try { this.C.yaya.bin(); } catch { } } },
  kare_(dt) {
    const C = this.C, Y = C.yaya, now = simdi(), T = this.tablo(); this.benKare(dt, T, now); this.otekiler(dt, T, now); this.suruculer(dt); this.kapilar(dt); if (dt) this.panel(dt, now);
    const a = this.b || this.yr ? null : C.dok() || (this.at_ = (this.at_ || 0) + 1) % 2 === 0 || !this.tus ? this.aday() : undefined; if (a !== undefined) this.tus = a ? ['Arabaya bin', `${C.dok() ? '' : 'E ile bin. '}${a.p.name}, ${a.k.ad}`, a.p.id.slice(0, 4) + a.i] : null; if (a && !this.ben) this.benKisi();
    if (a && M_ && !this.icte(a.g.view) && a.g.view.M && this.hz !== a.g.view.M.id + a.yan + a.k.kap) { if (!a.g.view.M.suruc0) Y.surucuG(a.g.view.M); else if (!M_.K.hazirla(a.g.view.M, a.yan, a.k.kap)) this.hz = a.g.view.M.id + a.yan + a.k.kap; } // kapı ağı binmeden önce parça parça kesilir
  },
  benKare(dt, T, now) {
    const b = this.b, C = this.C, Y = C.yaya; if (!b) return; const g = C.ghosts.get(b.id), p = C.net.peers.get(b.id), ad = b.ad; if (!g || !p) return this.birak(`${ad} gitti, arabadan indin`); if (!dt) dt = 0; const v = g.v; b.g = g;
    if (b.t !== 'in') { if (!this.alir(p, C.UID)) { const at = Array.isArray(p.ki); return this.birak(at ? `${ad} seni indirdi` : p.race ? `${ad} yarışa girdi, arabadan indin` : p.sr ? `${ad} göreve çıktı, arabadan indin` : `${ad} şu an yolcu almıyor`); } if (b.t === 'otur' && C.mesgul()) return this.birak(''); if (now - p.seen > 6) return this.birak(`${ad} ile bağlantı koptu, arabadan indin`); }
    if (g.view !== b.V) { this.icKapat(b); b.V = g.view; if (g.id !== b.car) { b.car = g.id; const L = KOL(g.id), i = b.s < L.length ? b.s : this.bos(b.id, g.id)[0]; if (i === undefined || b.t === 'in') return this.birak('Yeni arabada yer yok'); b.s = i; b.kol = L[i]; b.k.s = b.kol; b.k.Qo = null; b.k.hx = v.s.W / 2; b.t = 'otur'; if (b.k.hazir) b.k.oturt(); if (v.s.sound) C.snd.engine(v.s.sound, v.s); b.mt ||= { g: 1, v: 0, a: 0, r: 0 }; } }
    const H = b.h, d = hypot(v.pos.x - H.x, v.pos.z - H.z); H.t += dt; if (d > 60 + v.speed * (H.t + .3) * 2) { b.zipla = 1; return this.birak(`${ad} başka yere gitti, arabadan indin`); } if (H.t > .5) { H.t = 0; H.x = v.pos.x; H.y = v.pos.y - v.s.comY; H.z = v.pos.z; }
    const me = T.find(q => !q.p); if (me?.dolu) { const i = this.bos(b.id, g.id)[0]; if (i === undefined) return this.birak('Arabada yer kalmadı'); b.s = i; b.kol = KOL(g.id)[i]; b.yan = b.kol.yan; b.k.s = b.kol; b.k.Qo = null; if (b.t === 'otur' && b.k.hazir) b.k.oturt(); }
    const wy = C.W.waterY(v.pos.x, v.pos.z), tb = v.pos.y - v.s.comY; if (wy > tb + .75) { if ((b.su += dt) > 1.3) return this.birak('Araba suya girdi, kıyıya çıktın'); } else { b.su = max(0, b.su - dt); if (v.up.y > .7 && wy < tb && v.wh.some(w => w.on) && (b.sk = (b.sk || 0) + dt) > .7) { b.sk = 0; b.son.x = v.pos.x; b.son.y = tb; b.son.z = v.pos.z; } }
    const k = b.k; if (k.hazir) { k.bagla(g.view); if (!k.Qo && b.t === 'otur') k.oturt(); } const P = Y.pos; if (b.t === 'otur') { P.x = v.pos.x; P.y = tb; P.z = v.pos.z; Y.vel.x = v.vel.x; Y.vel.y = v.vel.y; Y.vel.z = v.vel.z; Y.yon = atan2(v.fw.x, v.fw.z); Y.ys = P.y; Object.assign(Y.r, { x: P.x, y: P.y, z: P.z, a: Y.yon }); Y.sabitle(); v.nitro = 0; const hy = this.hy || (this.hy = { pos: {} }); hy.pos.x = v.pos.x; hy.pos.y = -1e6; hy.pos.z = v.pos.z; if (this.hyg !== g) this.adAc(); this.hyg = g; if (!p.y) g.yp = hy; this.motor(b, v, dt); k.canli(dt, b.mt.ya || 0, b.mt.a, 1); if (k.B) { k.B.g.visible = !this.icte(g.view); } if (b.w && v.speed < CIK) { if ((b.st += dt) > .35) { b.w = 0; this.cik(); } } else b.st = 0; return; }
    // sahne: kendi figürüm; yaya kamerası bu yeri izler
    if (C.mode() !== 'play') dt = 0; const bit = k.sahne(dt), G = k.B.g.position; Y.is.kt = k.kt; kapiIste(g.view, k.yan, b.kol.kap, k.kap); const o = this.dunya(v, G.x, G.y, G.z, this.o_ || (this.o_ = {})); if (b.t === 'bin' && !b.pr && k.kt > .8 && this.kam_ === 2) { b.pr = 1; Y.perde(() => { if (this.b === b && b.t === 'bin') { this.yerlesti(); } }); }
    Y.r.x = lerp(P.x, o.x, .6); Y.r.y = lerp(P.y, o.y, .6); Y.r.z = lerp(P.z, o.z, .6); if (b.t === 'in') { P.x = b.cy.x; P.y = b.cy.y; P.z = b.cy.z; } Y.ys = P.y; if (!bit) return; if (b.t === 'bin') { if (!b.pr) this.yerlesti(); } else { const q = b.cy; this.ayakta(q.x, q.y, q.z, q.a); }
  },
  // ağdan yalnız hız gelir: vites, devir ve gaz ondan çıkarılır (ses ve göstergeler için)
  motor(b, v, dt) {
    const m = b.mt || (b.mt = { g: 1, v: 0, a: 0, r: 0 }), s = v.s, vf = v.vel.x * v.fw.x + v.vel.y * v.fw.y + v.vel.z * v.fw.z, G = s.gears || [1], red = s.eng.red; if (dt > 0) { m.a = damp(m.a, clamp((vf - m.v) / dt, -14, 14), 7, dt); m.v = vf; const y = atan2(v.fw.x, v.fw.z); m.ya = damp(m.ya || 0, clamp(wrapA(y - (m.y ?? y)) / dt, -2, 2) * vf, 6, dt); m.y = y; }
    const yuk = v.brkLight ? 0 : clamp(.18 + m.a / 3.2 + abs(vf) * .006, 0, 1); m.L = damp(m.L || 0, yuk, 9, dt); m.w = max(0, (m.w || 0) - dt); const dv = g => abs(vf) / s.r * G[g - 1] * s.finalR * 9.549; if (!m.w) { if (m.g < G.length && dv(m.g) > red * lerp(.45, .92, m.L)) { m.g++; m.w = .35; if (m.L > .3) this.C.snd.shift?.(); } else if (m.g > 1 && dv(m.g) < red * lerp(.22, .4, m.L)) { m.g--; m.w = .35; } } m.g = clamp(m.g, 1, G.length); const rp = clamp(dv(m.g), s.eng.idle + (abs(vf) < 5 && m.a > .6 ? (s.elk ? 0 : 900) : 0), red); m.r = damp(m.r || rp, rp, 14, dt); v.rpm = m.r; v.gear = vf < -.6 ? -1 : m.g; v.load = m.L;
  },
  ses(o) { const b = this.b; if (b?.t !== 'otur' || this.C.mode() !== 'play' || this.C.FR()?.on) return o; const v = b.g.v; o.rpm = v.rpm; o.load = v.load; o.speed = v.speed; o.slip = o.soft = o.scrape = 0; o.nos = v.boost; o.cab = this.icte(b.V) ? .8 : .25; o.mute = false; return o; },
  // yolcu taşıyan arabada direksiyonda da gerçek kişi oturur (gövdedeki kaba sürücü gizlenir); kokpitten bakarken elleri kokpitin direksiyonunda
  suruculer(dt) {
    const C = this.C, Y = C.yaya, S = this.S_ || (this.S_ = new Map()), cam = C.cam.position; for (const k of S.values()) k.var = 0;
    for (const [hs, L] of this.D) {
      if (!L.some(Boolean)) continue; const ben = hs === 'ben', g = ben ? null : C.ghosts.get(hs), p = ben ? null : C.net.peers.get(hs), V = ben ? C.view() : g?.view, v = ben ? C.P : g?.v, id = ben ? this.car() : g?.id, D = KAB[id]?.D, ayni = ben || this.b?.id === hs; if (!V || !D?.wheel || (ben ? Y.on : p.y || p.ko) || !ayni && (C.mob || hypot(v.pos.x - cam.x, v.pos.z - cam.z) > 16)) continue;
      let k = S.get(hs); if (!k) S.set(hs, k = new Kisi(1)); k.var = 1; k.giy((ben ? Y.gor?.() : p.ygk) || '', C.mob ? 2 : 1); if (!k.hazir) continue; const ic = this.icte(V); if (k.V !== V) { k.birak?.(); k.Qo = null; } if (k.car !== id || !k.Qo) { k.car = id; k.s = { x: D.hip[0], y: D.hip[1] + .02, z: D.hip[2], on: true, yan: 1, taban: D.floor, eg: (D.th || .4) - .07, diz: 9, pay: max(.7, D.E.H(D.hip[2] - .1, D.hip[0]) - D.hip[1] - .02 || 9), tir: D.K === 'tir' }; k.Qo = null; }
      if (ic && ben) { k.B.g.visible = false; continue; } k.bagla(V); if (k.t !== 'otur' || !k.Qo) k.oturt(); const I = ic ? C.ick : null, w = D.wheel, m = ben ? this.benMt(v, dt) : ayni ? this.b.mt : null;
      if (!ic) { if (k.sr?.V !== V) k.sr = Y.surKoy(V); else if (k.sr.o.geometry === V.M.trim && V.M.suruc0) k.sr.o.geometry = V.M.suruc0; } k.birak = () => { if (k.sr) { if (this.icte(k.sr.V)) C.ick.kapat(); Y.surAl(k.sr); } k.sr = null; };
      k.direksiyon = B => { // avuçlar simidin dış yanında, parmaklar arkasına uzanır
        const g = k.B.g.position, R = a3.set(1, 0, 0), U = new V3(0, cos(w.tilt), sin(w.tilt)), N = new V3(0, sin(w.tilt), -cos(w.tilt)), O = new V3(w.x, w.y, w.z); let r = w.r, sa = 0; if (I) { I.wg.updateMatrix(); const q = I.wg.quaternion; R.set(1, 0, 0).applyQuaternion(q); U.set(0, 1, 0).applyQuaternion(q); N.set(0, 0, 1).applyQuaternion(q); if (N.z > 0) N.negate(); O.copy(I.wg.position).add(I.root.position); r = I.I.c.r; sa = clamp(I.sa || 0, -1, 1) * .8 * (R.x < 0 ? -1 : 1); } if (R.x < 0) R.negate(); const Rx = R.clone();
        for (let o = 0; o < 2; o++) { const e = o ? -1 : 1, a = (e > 0 ? .22 : PI - .22) + sa, c = new V3().addScaledVector(Rx, cos(a)).addScaledVector(U, sin(a)), F = new V3().addScaledVector(N, -.78).addScaledVector(c, -.42).addScaledVector(U, .3).normalize(), T = U.clone().addScaledVector(F, -U.dot(F)).normalize(), Z = new V3().crossVectors(F, T), t = c.clone().multiplyScalar(r + .022).add(O).addScaledVector(F, -.082).addScaledVector(N, .012).sub(g); uzan(B, 7 + 7 * o, t, new V3(e * .6, -.8, -.2), new QT().setFromRotationMatrix(m1.makeBasis(F, T, Z)).multiply(elTaban(k.B, 9 + 7 * o).q)); }
      };
      k.canli(dt, m?.ya || 0, m?.a || 0, ayni); k.B.g.visible = true;
    }
    for (const [h, k] of S) if (!k.var) { k.birak?.(); k.sil(); S.delete(h); }
  },
  // ---------- öteki yolcular ----------
  otekiler(dt, T, now) {
    const C = this.C, Y = C.yaya, G = C.ghosts, cam = C.cam.position; for (const [id, k] of this.K) k.var = 0;
    for (const q of T) {
      if (!q.p) continue; const p = q.p, gp = G.get(p.id); let k = this.K.get(p.id); if (!q.kol) continue; const ben = q.hs === 'ben', gh = ben ? null : G.get(q.hs), V = ben ? C.view() : gh.view, v = ben ? C.P : gh.v; if (!V) continue; if (!k) { this.K.set(p.id, k = new Kisi()); const y = Y.konuklar.get(gp); if (y) { k.ky = { x: y.x, y: y.y, z: y.z, a: y.a }; k.son = [y.x, y.y, y.z, y.a, 0]; } } /* figürü hazır olana dek kapının önünde bekler */ k.var = 1; k.gp = gp; k.p = p;
      if (!p.y) { if (k.sr?.V !== gp.view) { Y.surAl(k.sr); k.sr = Y.surKoy(gp.view); } else if (k.sr.o.geometry === gp.view.M.trim && gp.view.M.suruc0) k.sr.o.geometry = gp.view.M.suruc0; } // park ettiği arabasında sürücü görünmesin
      const d = hypot(v.pos.x - cam.x, v.pos.z - cam.z), bn = this.b && this.b.id === q.hs, ayni = ben || bn, yak = ayni || d < 12; k.u = q.u; if (d < 110 || ayni) k.giy(p.ygk || '', yak && !(C.mob && !ayni) ? 1 : 2);
      const yp = gp.yp || (gp.yp = { pos: {} }); yp.pos.x = v.pos.x; yp.pos.z = v.pos.z; yp.pos.y = ayni ? -1e6 : v.pos.y + (1 + T.filter(z => z.hs === q.hs && z.s < q.s).length) * 34 * max(d, 3) * 2 * Math.tan(C.cam.fov * PI / 360) / innerHeight; // ad, sürücününkinin üstünde; aynı arabadaysak gizli
      const yeni_ = k.hs !== q.hs || k.si !== q.s || k.V && k.V !== V && k.car !== (ben ? this.car() : gh.id); if (!k.hazir) { k.hs = undefined; if (k.ky && M_ && V.M && !this.icte(V)) { if (!V.M.suruc0) Y.surucuG(V.M); else M_.K.hazirla(V.M, q.kol.yan, q.kol.kap); } /* kapı ağı bu arada parça parça kesilir */ continue; } k.bagla(V); k.hx = v.s.W / 2;
      if (yeni_) { const ilk = k.hs === undefined && !k.t, s = q.kol; k.hs = q.hs; k.si = q.s; k.car = ben ? this.car() : gh.id; k.s = s; k.Qo = null; k.yan = s.yan; const ky = k.ky, l = k.p0; let sah = 0; if (ilk && ky && d < 70 && v.speed < 3 && now - (k.sT || -9) > 1.2) { this.yerel(v, ky.x, ky.y, ky.z, l); l.a = wrapA(ky.a - atan2(v.fw.x, v.fw.z)); if (s.orta) k.yan = sign(l.x) || -1; if (abs(l.x) < k.hx + 2.4 && abs(l.z - s.kz) < 2.2 && l.x * k.yan > 0) sah = 1; } k.ky = null; if (sah) { k.sT = now; k.basla('bin'); } else k.oturt(); }
      const g = k.B.g; if (k.t === 'bin') { if (k.sahne(dt)) k.oturt(); kapiIste(V, k.yan, k.s.kap, k.kap); k.ses_ = d; } else { const m = ben ? this.benMt(v, dt) : bn ? this.b.mt : null; if (d < 60 || ayni) k.canli(dt, m?.ya || 0, m?.a || 0, ayni); else if (!k.Qo) k.oturt(); if (k.t === 'otur') g.visible = d < 110 || ayni; }
    }
    for (const [id, k] of this.K) {
      if (k.var) continue; const p = C.net.peers.get(id), gp = G.get(id), at = () => { if (k.sr) Y.surAl(k.sr); if (gp && !Y.konuklar.has(gp)) gp.yp = null; k.sil(); this.K.delete(id); }; if (!k.hazir || !p || !gp || !k.V?.b.parent || k.V.g.parent === null || k.V !== (k.hs === 'ben' ? C.view() : G.get(k.hs)?.view)) { at(); continue; }
      const v = k.hs === 'ben' ? C.P : G.get(k.hs).v; if (k.t === 'otur' || k.t === 'bin') { if (p.ko || !p.y) { if ((k.yok = (k.yok || 0) + dt) > .5) at(); else k.B.g.visible = false; continue; } const l = this.yerel(v, p.y[0], p.y[1], p.y[2], k.p1); if (hypot(v.pos.x - cam.x, v.pos.z - cam.z) > 70 || abs(l.x) > k.hx + 1.6 || abs(l.z - k.s.kz) > 1.6 || abs(l.y) > 1.4 || v.speed > 3) { at(); continue; } l.a = wrapA(p.y[3] - atan2(v.fw.x, v.fw.z)); k.yan = sign(l.x) || k.s.yan; k.basla('in'); k.bekT = 0; }
      if (k.t === 'in') { const b = k.sahne(dt); kapiIste(k.V, k.yan, k.s.kap, k.kap); const q = gp.yp || (gp.yp = { pos: {} }); q.pos.x = p.y ? p.y[0] : v.pos.x; q.pos.y = (p.y ? p.y[1] : v.pos.y) + .3; q.pos.z = p.y ? p.y[2] : v.pos.z; if (b) k.t = 'bekle'; }
      if (k.t === 'bekle') { const y = Y.konuklar.get(gp); if ((k.bekT += dt) > 1.6 || y?.i) at(); } // yürüyen figürü hazır olunca yerini ona bırakır
    }
  },
  benMt(v, dt) { const m = this.bm || (this.bm = { v: 0, a: 0, ya: 0, k: 0 }), n = performance.now(); if (m.k === n || n - m.k < 4) return m; m.k = n; const vf = v.vel.x * v.fw.x + v.vel.y * v.fw.y + v.vel.z * v.fw.z; if (dt > 0) { m.a = damp(m.a, clamp((vf - m.v) / dt, -14, 14), 7, dt); m.v = vf; m.ya = damp(m.ya, clamp(v.av.y, -2, 2) * vf, 6, dt); } return m; },
  kapiSus(V) { const m = KAPI.get(V); if (m) { for (const k of m.values()) k.K?.sil(); KAPI.delete(V); } },
  kapilar(dt) {
    const C = this.C, S = C.snd, cam = C.cam.position; for (const [V, m] of KAPI) { const yok = !V.g.parent, ic = this.icte(V) || V === C.view() && C.kam() === 4 && !C.yaya.on, ses = yok ? 0 : clamp(1.15 - V.g.position.distanceTo(cam) / 26, 0, 1); for (const [a, k] of m) { const h0 = k.v; k.v = k.h > 0 ? k.h : max(0, k.v - dt * 2.4); k.h = 0; if (!k.acik && k.v > .001) { k.acik = 1; kapiSes(S, 0, ses); } if (!k.K && !ic && !yok && M_ && k.v > .001) try { const M = V.M; if (!M.suruc0) { C.yaya.surucuG(M); continue; } if (M_.K.hazirla(M, sign(a), abs(a) > 1)) continue; k.K = new M_.K(V, sign(a), abs(a) > 1); } catch (e) { console.warn('kapı: ' + e.message); m.delete(a); continue; } if (k.K && (ic || yok)) { k.K.sil(); k.K = null; } k.K?.ac(k.v); if (k.v <= .001 && h0 > .001 || yok) { k.K?.sil(); m.delete(a); if (!yok) kapiSes(S, 1, ses); } } if (!m.size) KAPI.delete(V); }
  },
  // ---------- yolcunun kamerası: yakın, uzak, koltuktan ----------
  girdi(dt) { const o = this.C.orbit, Y = this.C.yaya; Y.mx = Y.mz = Y.zip = 0; if (abs(o.y - (this.o0 || 0)) + abs(o.p - (this.p0 || 0)) > .0005) this.bosta = 0; else this.bosta = (this.bosta || 0) + dt; },
  kamSec() { const b = this.b, Y = this.C.yaya; if (b?.t !== 'otur' || Y.gec) return; this.C.snd.click(); const y = (this.kam_ + 1) % 3, o = this.C.orbit; if (y === 2) { this.kam_ = 2; Y.perde(() => { o.y = o.p = 0; this.ic = 1; }); } else if (this.kam_ === 2) { Y.perde(() => { this.kam_ = y; this.ic = 0; this.cYaw = undefined; o.y = o.p = 0; }); } else this.kam_ = y; },
  goz(dt) { // iç kamera arkadaşın kokpitiyle, yolcunun gözünden; true: kamera kondu
    const b = this.b, C = this.C; if (b?.t !== 'otur' || !this.ic || this.kam_ !== 2 || C.mode() !== 'play' || C.FR()?.on || C.ms()?.kam) return false; if (C.kar?.(dt)) { if (C.ick.on) C.ick.kapat(); this.ib = null; return true; } const O = this.O_ || (this.O_ = {}), o = C.orbit, s = b.kol, cam = C.cam, I = C.ick; if (cam.view) cam.clearViewOffset(); if (C.yaya.near0) cam.near = C.yaya.near0; o.t = 1; o.p = clamp(o.p, -.6, .8);
    const D = KAB[b.car]?.D; if (this.ib !== b.V) this.kapiSus(b.V); O.ac = true; O.id = b.car; O.mob = C.dok(); O.keys = C.keys; O.saat = C.saat(); O.bas = this.ib !== b.V; O.sars = 0; O.port = innerHeight > innerWidth; O.ft = C.ft(); O.elf = 0; O.yer = i => { const e = i.goz, h = D.hip; return s.on ? [-e[0], e[1], e[2]] : [s.x * .5, min(e[1] - h[1] + s.y + .03, s.y + s.pay - .11), s.z + (e[2] - h[2]) + .08]; };
    if (!I.kare(dt, cam, b.V, b.g.v, o, O)) { this.ib = null; return false; } this.ib = b.V; if (I.wh) { I.wh.visible = false; for (const q of I.kol) q.visible = false; } this.o0 = o.y; this.p0 = o.p; return true;
  },
  kamera(dt) {
    const b = this.b, C = this.C, Y = C.yaya, c = C.cam; if (!b) return; if (b.t !== 'otur') { Y.kamera_(dt); if (b.t === 'bin' && this.kam_ < 2) { const w = smooth(.52, 1, b.k.kt); if (w > 0) { const p = a1.copy(c.position).clone(), q = new QT().copy(c.quaternion), f = c.fov; this.cYaw = undefined; this.takip(0); c.position.lerpVectors(p, c.position.clone(), w); c.quaternion.slerpQuaternions(q, c.quaternion.clone(), w); c.fov = lerp(f, c.fov, w); c.updateProjectionMatrix(); } } return; } this.takip(dt);
  },
  takip(dt) { // arabanın arkasından (main.js ile aynı ölçüler); sürüklenen bakış, dokunulmadıkça yavaşça toparlanır
    const b = this.b, C = this.C, c = C.cam, W = C.W, v = b.g.v, s = v.s, g = b.V.g.position, o = C.orbit, f = v.fw, sp = v.speed, uzak = this.kam_ === 1; if (c.view) c.clearViewOffset(); if (dt && this.bosta > 4 && sp > 3) { o.y = damp(wrapA(o.y), 0, 1.6, dt); o.p = damp(o.p, 0, 1.6, dt); } o.p = clamp(o.p, -.35, 1.15); const bak = C.keys.KeyQ ? PI : 0;
    const a0 = atan2(f.x, f.z), vy = sp > 5 && v.vel.x * f.x + v.vel.z * f.z > 0 ? atan2(v.vel.x, v.vel.z) : a0, ty = a0 + wrapA(vy - a0) * .55, ilk = this.cYaw === undefined; if (ilk) this.cYaw = ty; this.cYaw += wrapA(ty - this.cYaw) * (1 - exp(-dt * 5.5)); const trl = !!b.g.trl, D = (uzak ? 8.2 : 5.7) + s.H * .55 + smooth(0, 70, sp) * (uzak ? 1.6 : .9) + (s.L > 5.5 ? trl ? 13 : 3 : 0), H = (uzak ? 2.6 : 1.55) + s.H * .35 + (trl ? 5.4 : s.L > 5.5 ? 1.2 : 0), y = this.cYaw + o.y + bak, pt = o.p;
    const cx = g.x - sin(y) * D * cos(pt), cz = g.z - cos(y) * D * cos(pt), cy = g.y - s.comY + H + sin(pt) * D - clamp(f.y, -.6, .6) * D * .5; let k = 1; const L = W.cells[W.ci(cx, cz)]; if (L) for (let q = 1; q <= 6 && k === 1; q++) { const t = q / 6, x = lerp(g.x, cx, t), z = lerp(g.z, cz, t); for (const e of L) { if (e.rail || e.tree || cy > e.y1 || e.t !== 0) continue; const dx = x - e.x, dz = z - e.z; if (abs(dx * e.c - dz * e.s) < e.hx + .4 && abs(dx * e.s + dz * e.c) < e.hz + .4) { k = max(.25, t - .2); break; } } }
    this.kk = ilk ? k : damp(this.kk ?? 1, k, k < (this.kk ?? 1) ? 30 : 3, dt); const p = a2.set(lerp(g.x, cx, this.kk), cy, lerp(g.z, cz, this.kk)), gz = W.ground(p.x, p.z, min(p.y + 2, g.y + 2.6)).y, gy = max(gz, W.waterY(p.x, p.z)) + .7; p.y = max(p.y, gy); C.yaya.tavan?.(p, gz, g.y); this.py = ilk || !dt ? p.y : max(gy, damp(this.py ?? p.y, p.y, 9, dt)); p.y = this.py; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(g.x + f.x * 1.2, g.y + s.H * .42 + .25, g.z + f.z * 1.2); const tf = 63 + clamp(sp / 80, 0, 1) * 17; this.fv = ilk ? tf : damp(this.fv ?? tf, tf, 4, dt); c.fov = this.fv + (innerHeight > innerWidth ? 14 : 0); c.updateProjectionMatrix(); this.o0 = o.y; this.p0 = o.p;
  },
  // ---------- arayüz ----------
  arayuz() {
    const C = this.C, P = this.P_ = el('div'), B = this.B_ = el('button'), pl = el('span', 'pl'), U = this.U_ = el('ul'); P.id = 'yolP'; P.hidden = true; B.type = 'button'; this.pl = pl; this.say = el('span'); B.append(pl, this.say); P.append(B, U); (document.getElementById('hud') || document.body).append(P); for (const n of ['pointerdown', 'mousedown', 'touchstart']) P.addEventListener(n, e => e.stopPropagation(), { passive: true }); B.onclick = () => { this.acik = this.acik ? 0 : 8; this.pan = null; }; this.acik = 0;
    const fs = document.getElementById('fs')?.parentElement; if (!fs) return; const l = el('label', 'set'), i = el('select'); l.append(el('span', '', 'Arabama binebilenler'), i); for (const [v, t] of [['0', 'Herkes'], ['1', 'Kimse']]) { const o = el('option', '', t); o.value = v; i.append(o); } i.id = 's_yolcu'; i.value = this.kapali ? '1' : '0'; i.onchange = () => { this.kapali = i.value === '1'; try { localStorage.setItem('ufukYolcu', JSON.stringify({ kimse: this.kapali ? 1 : 0 })); } catch { } }; fs.parentElement.insertBefore(l, fs);
  },
  panel(dt) {
    const C = this.C, hs = this.b ? this.b.id : 'ben', car = this.b ? this.b.car : this.car(), D = this.D.get(hs), L = D && D.some(Boolean) ? D : null, k = L ? hs + car + D.map(q => q ? q.u + q.ad + q.w : '-').join() + !!this.acik : ''; if (this.acik && !(this.b) && (this.acik -= dt) <= 0) { this.acik = 0; this.pan = null; }
    if (hs === 'ben') { const G = this.gel || (this.gel = new Map()); for (const q of D || []) if (q) { const o = G.get(q.u); if (!o) { G.set(q.u, { w: 0, ad: q.ad }); C.toast(`${q.ad} arabana bindi`, 2.2); this.acik = 6; this.pan = null; } else if (q.w && !o.w) { C.toast(`${q.ad} inmek istiyor`, 3.5); C.snd.ding(); this.acik = 9; this.pan = null; } const e = G.get(q.u); e.w = q.w; e.y = 0; } for (const [u, e] of G) if (!(D || []).some(q => q?.u === u) && (e.y = (e.y || 0) + dt) > .8) { G.delete(u); if (C.net.peers.size && !this.C.mesgul()) C.toast(`${e.ad} indi`, 1.8); } }
    if (this.pan === k) return; this.pan = k; const P = this.P_; P.hidden = !L; if (!L) return; const kl = KOL(car) || [], n = D.filter(Boolean).length; P.toggleAttribute('data-k', !this.acik); this.B_.setAttribute('aria-expanded', !!this.acik); this.say.textContent = this.b ? `${this.b.ad} sürüyor` : n + ' yolcu'; this.pl.textContent = ''; const nk = (x, on, c) => { const i = el('i', c); i.style.left = 8.5 + x * 7.5 + 'px'; i.style.top = on ? '9px' : '20px'; this.pl.append(i); }; nk(-1, 1, 'd'); kl.forEach((s, i) => nk(s.orta ? 0 : -sign(s.x), s.on, D[i] ? D[i].p ? 'd' : 'b' : '')); const U = this.U_; U.textContent = '';
    kl.forEach((s, i) => { const q = D[i]; if (!q) return; const l = el('li', q.w ? 'ist' : ''), t = el('span'); t.append(q.ad, el('small', '', q.w ? 'inmek istiyor' : s.ad)); l.append(t); if (!this.b) { const x = el('button', '', 'İndir'); x.type = 'button'; x.setAttribute('aria-label', q.ad + ' insin'); x.onclick = () => this.indir(q.id); l.append(x); } U.append(l); });
  },
};
const modulBekle = () => { const bak = () => { if (M_) return; if (document.hidden || YOLCU.C.mode() !== 'play' || !YOLCU.C.net.peers.size) { setTimeout(bak, 3000); return; } modul().catch(() => setTimeout(bak, 9000)); }; setTimeout(bak, 7000); }; // odada biri varken arka planda
