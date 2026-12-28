/* ELDE TELEFON: telefon ekranı açıkken yürüyen kişi telefona bakar, aramadayken kulağına götürür. Arabada direksiyondaki kişinin sağ eli kulağında durur, içeriden bakınca telefon orta konsolda ışıklı durur.
   Durum: 0 yok, 1 bakıyor, 2 aramada. Ağda tek küçük alan: te (yalnız 1 ya da 2 iken gider; net.state eski değeri sakladığı için boşken undefined yazılır), arkadaşın bedeni aynı duruşu alır.
   Duruş, yürüyüş hesaplandıktan sonra yalnız sağ kola (bakarken boyna da) eklenir; adımlara dokunmaz. El doluysa (silah, eşya), otururken, düşerken uygulanmaz.
   Model kodla: tek geometri, tek malzeme, kişi başına tek çizim. KAR.al('eldetelefon') → { durum, zorla(0|1|2|null) } */
import { THREE, std } from './gfx.js'; import { YOLCU, KOL } from './yolcu.js'; import { kolIK, KP } from './can.js';
const { min, max, exp, hypot, atan2, PI } = Math, V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const G_ = new Array(6).fill(null); let MAL = null, C = null, KAR = null, SIL = null;
// ---------- model: kalınlık x (ekran +x), boy y (üst ucu -y, parmak yönü), en z ----------
const kareG = g => (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// orta sütun: arama ekranı; arayanın adı ve rengi yazılır
function arama(g, ad, renk, alt) {
  const kare = kareG(g), b = g.createLinearGradient(0, 0, 0, 128); b.addColorStop(0, '#16463c'); b.addColorStop(1, '#0a1a18'); g.fillStyle = b; g.fillRect(64, 0, 64, 128); g.fillStyle = renk; g.beginPath(); g.arc(96, 36, 15, 0, 7); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 19px "Barlow Condensed",Arial'; g.fillText((ad[0] || '?').toLocaleUpperCase('tr'), 96, 37);
  let p = 12; do g.font = `700 ${p}px "Barlow Condensed",Arial`; while (g.measureText(ad).width > 50 && --p > 7); g.fillText(ad, 96, 63, 54); g.fillStyle = '#57d68d'; g.font = '600 8.5px "Barlow Condensed",Arial'; g.fillText(alt, 96, 75, 60); g.fillStyle = '#e5483a'; g.beginPath(); g.arc(96, 105, 9, 0, 7); g.fill(); kare(91, 103.4, 10, 3.2, 1.5, '#fff'); g.fillStyle = 'rgba(255,255,255,.3)'; for (const x of [76, 116]) { g.beginPath(); g.arc(x, 105, 6, 0, 7); g.fill(); }
}
function doku() { // üç sütun: ana ekran, arama, kapalı
  const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#000'; g.fillRect(0, 0, 192, 128); const kare = kareG(g);
  { const a = g.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, '#274a78'); a.addColorStop(1, '#101c30'); g.fillStyle = a; g.fillRect(0, 0, 64, 128); kare(6, 7, 26, 7, 2, '#fff'); kare(6, 18, 52, 20, 4, 'rgba(255,255,255,.22)'); ['#e5483a', '#2f7fd6', '#ffb540', '#1fa391', '#8b5fd0', '#ff7d5c', '#57d68d', '#59626f', '#c98a2b', '#22cdb6', '#d92bff', '#7db4ff'].forEach((r, i) => kare(6 + i % 4 * 13.5, 46 + (i / 4 | 0) * 18, 11, 11, 3, r)); kare(6, 110, 52, 13, 5, 'rgba(255,255,255,.2)');
    arama(g, 'Arkadaş', '#ffb540', 'Aramada'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.anisotropy = 4; t.userData.g = g; return t;
}
function geo(s, kol) { // s: ekran sütunu
  if (G_[s + (kol ? 3 : 0)]) return G_[s + (kol ? 3 : 0)]; const P = [], N = [], U = [], K = [], I = [], W = .0365, H = .0765, R = .0115, D = .0043, cev = (w, h, r) => { const L = []; for (const [cx, cy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 5; i++) { const t = (a + i / 4) * PI / 2; L.push([cx * (w - r) + Math.cos(t) * r, cy * (h - r) + Math.sin(t) * r]); } return L; };
  const ko = (x, z, y, n, u, k) => { P.push(x, y, z); N.push(...n); U.push(...u); K.push(...k); return P.length / 3 - 1; }, KOR = [(2.5) / 3, .5], govde = [.018, .02, .026], metal = [.11, .12, .14], halka = [[-D, W - .0018, H - .0018, [-1, 0], govde], [-D + .0014, W, H, [-.35, 1], metal], [D - .0014, W, H, [.35, 1], metal], [D, W - .0012, H - .0012, [1, 0], govde]], S = halka.map(([x, w, h, [nx, yn], k]) => cev(w, h, R).map(([z, y]) => { const l = hypot(z / W, y / H) || 1; return ko(x, z, y, [nx, yn * y / H / l, yn * z / W / l], KOR, k); }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 20; i++) { const a = S[j][i], b = S[j][(i + 1) % 20], c = S[j + 1][i], d = S[j + 1][(i + 1) % 20]; I.push(a, c, b, b, c, d); } for (let i = 1; i < 19; i++) { I.push(S[0][0], S[0][i], S[0][i + 1]); I.push(S[3][0], S[3][i + 1], S[3][i]); }
  const E = cev(W - .0032, H - .0036, R - .003).map(([z, y]) => ko(D + .0003, z, y, [1, 0, 0], [(s + .02 + (z / W * .5 + .5) * .96) / 3, .5 + y / H * -.49], [.012, .013, .016])); for (let i = 1; i < 19; i++) I.push(E[0], E[i + 1], E[i]); // ekranın üstü -y'de: v yukarı doğru artar
  const kutu = (x, y, z, a, b, c, k) => { for (const [i, j] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const n = [0, 0, 0]; n[i] = j; const e = [a, b, c], u = (i + 1) % 3, v = (i + 2) % 3, q = []; for (const [f, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [x, y, z]; p[i] += j * e[i]; p[u] += f * e[u]; p[v] += g * e[v]; q.push(ko(p[0], p[2], p[1], n, KOR, k)); } j > 0 ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[0], q[2], q[1], q[0], q[3], q[2]); } };
  kutu(-D - .0012, -H + .017, W - .015, .0012, .0095, .0095, [.03, .032, .04]); kutu(-D - .0026, -H + .0135, W - .0115, .0006, .003, .003, [.004, .004, .005]); kutu(-D - .0026, -H + .0205, W - .0185, .0006, .003, .003, [.004, .004, .005]); // kamera çıkıntısı
  if (kol) { kutu(-.009, .012, 0, .004, .026, .024, [.02, .02, .022]); for (const z of [-1, 1]) kutu(-.001, .012, z * (W + .003), .008, .018, .0022, [.02, .02, .022]); kutu(-.062, .03, 0, .05, .0055, .0055, [.02, .02, .022]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere(); g.userData.ortak = 1; return G_[s + (kol ? 3 : 0)] = g;
}
const malz = () => MAL || (MAL = std({ vertexColors: true, roughness: .34, metalness: .25, emissive: 0xffffff, emissiveMap: doku(), emissiveIntensity: .85, side: THREE.DoubleSide }), MAL.name = 'eldeTelefon', MAL.userData.ortak = 1, MAL);
const yap = (s, kol) => { const m = new THREE.Mesh(geo(s, kol), malz()); m.name = 'telefon'; m.castShadow = false; return m; };
// ---------- ortak: hedefler baş ve göğüs kemiğine göre, kişi nereye bakarsa el oraya gider ----------
const F = new V3(), A = new V3(), E = new V3(), F1 = new V3(), A1 = new V3(), E1 = new V3(), Q0 = new THREE.Quaternion(), EU = new THREE.Euler(), OP = [[.030, -.098, .024], [.026, -.075, .012]], OE = [[0, 0, .1], [.12, 0, .1]];
const kulak = b => { const m = b[5].matrixWorld; F.set(.06, .80, -.42).normalize().transformDirection(m); A.set(1, .04, -.10).normalize().transformDirection(m); E.set(-.080, .045, .012).applyMatrix4(m).addScaledVector(A, -.044).addScaledVector(F, -.112); };
const goz = b => { const m = b[3].matrixWorld; F1.set(.22, .78, .52).normalize().transformDirection(m); A1.set(.18, .52, -.80).normalize().transformDirection(m); E1.set(-.05, -.215, .335).transformDirection(m).multiplyScalar(hypot(.05, .215, .335)).add(E.setFromMatrixPosition(b[4].matrixWorld)).addScaledVector(A1, -.03).addScaledVector(F1, -.098); };
// kulakta dirsek öne ve aşağı düşer (varsayılan kutup bu kadar bükük kolda dirseği yana kaldırıyor); k: 0 bakış, 1 kulak
const kol = (b, ry, k, w, x, z) => { const a = KP[0], c = KP[1]; KP[0] = lerp(a, x, k); KP[1] = lerp(c, z, k); try { kolIK(b, -1, E, F, A, ry, w); } finally { KP[0] = a; KP[1] = c; } };
// ---------- yürüyen kişi ----------
function dur(H, dt, s) {
  const t = H.te_, b = H.b, el = b[16]; dt = min(dt || 0, .05); const olur = t > 0 && !s.kip && !(H.kw > .05) && !(t === 1 && (s.v > 3 || s.on === false || s.on === 0)); H.teW = damp(H.teW || 0, olur ? 1 : 0, olur ? 6 : 9, dt); if (t) H.teP = t; H.teK = H.teW < .02 ? H.teP === 2 ? 1 : 0 : damp(H.teK ?? 0, H.teP === 2 ? 1 : 0, 6, dt); let w = H.teW, m = el.telM; if (w < .012) { if (m) m.visible = false; if (!t) H.te_ = undefined; return; }
  const k = H.teK; w *= w * (3 - 2 * w); if (k < .99) { const q = w * (1 - k); b[4].quaternion.slerp(Q0.setFromEuler(EU.set(.16, 0, 0)), q); b[5].quaternion.slerp(Q0.setFromEuler(EU.set(.26, -.05, 0)), q); }
  if (k > .01) { const t = H.teT = (H.teT || 0) + dt, q = w * k; b[5].quaternion.multiply(Q0.setFromEuler(EU.set((.03 + .035 * Math.sin(t * 1.3) * Math.sin(t * .47)) * q, .05 * Math.sin(t * .61) * q, .09 * q))); }
  b[5].updateWorldMatrix(true, false); if (k < .99) goz(b); if (k > .01) kulak(b); if (k <= .01) { E.copy(E1); F.copy(F1); A.copy(A1); } else if (k < .99) { E.lerp(E1, 1 - k); F.lerp(F1, 1 - k).normalize(); A.lerp(A1, 1 - k).normalize(); }
  const e = b[3].matrixWorld.elements; kol(b, atan2(e[8], e[10]), k, w, .3, 1); H.parmak?.(17, 1, lerp(.55, .72, k) * w + .4 * (1 - w)); if (!m) { m = el.telM = yap(0); el.add(m); } m.visible = w > .3; const g = geo(k > .6 ? 2 : k > .25 ? 1 : 0); if (m.geometry !== g) m.geometry = g; m.position.set(lerp(OP[0][0], OP[1][0], k), lerp(OP[0][1], OP[1][1], k), lerp(OP[0][2], OP[1][2], k)); m.rotation.set(lerp(OE[0][0], OE[1][0], k), 0, .1);
}
const sarY = H => { if (H.teS) return; H.teS = 1; const o = H.poz; H.poz = function (dt, s, ...a) { const r = o.call(this, dt, s, ...a); if (this.te_ !== undefined) try { dur(this, dt, s); } catch (e) { if (!ET.h1) { ET.h1 = 1; console.error('elde telefon', e); } } return r; }; };
// ---------- arabada oturan kişi: kulaktaki sağ el ----------
let ofs = null;
function otur(k, dt) {
  const B = k.B; if (!B) return; const h = k.teE === 2 && !k.ats && k.t === 'otur'; k.teW = damp(k.teW || 0, h ? 1 : 0, 5, min(dt, .05)); let m = B.telO; if (k.teW < .012) { if (m) m.visible = false; if (k.teG) { k.teG = 0; if (!k.sur && k.Qo) { for (let i = 14; i < 20; i++) B.b[i].quaternion.copy(k.Qo[i]); k.kok.updateMatrixWorld(true); k.kir = 1; } } return; }
  k.teG = 1; const b = B.b; if (!k.sur && k.Qo) for (let i = 14; i < 17; i++) b[i].quaternion.copy(k.Qo[i]); k.kok.updateMatrixWorld(true); const w = k.teW * k.teW * (3 - 2 * k.teW); kulak(b);
  kol(b, 0, 1, w, .5, .7); k.H?.parmak?.(17, 1, .72); k.kok.updateMatrixWorld(true); k.kir = 1;
  if (!m) { m = B.telO = yap(2); m.matrixAutoUpdate = false; B.g.add(m); if (!ofs) ofs = new THREE.Matrix4().compose(new V3(.026, -.075, .012), new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, 0, .1)), new V3(1, 1, 1)); } m.visible = w > .3; m.matrix.multiplyMatrices(b[16].matrixWorld, ofs); m.matrixWorldNeedsUpdate = true;
}
const sar = k => { if (k.teS) return; k.teS = 1; const o = k.canli; k.canli = function (dt, ...a) { const r = o.call(this, dt, ...a); if (this.teE || this.teW) try { otur(this, dt); } catch (e) { if (!ET.h2) { ET.h2 = 1; console.error('arabada telefon', e); } } return r; }; };
// ---------- iç kamera: konsoldaki tutucu ----------
function konsol(ic) {
  let m = ET.ks; if (!ic) { if (m) m.visible = false; return; } const k = C.ick, W = k.I?.fW, r = k.I?.c?.r; if (!W || !k.root) return; if (!m) { m = ET.ks = yap(1, 1); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1; m.onBeforeRender = (R, s, c) => { const gl = R.getContext(); gl.depthRange(max(0, .0030303 - .000242424 / c.near), .0030303); ET.dr = 1; }; m.onAfterRender = R => { if (ET.dr) { ET.dr = 0; R.getContext().depthRange(0, 1); } }; }
  if (m.parent !== k.root) { k.root.add(m); const O = new V3(...W.O), Un = new V3(0, 1, 0), N = new V3(...W.N); if (N.z > 0) N.negate(); const yn = O.x > 0 ? -1 : 1, X = new V3(yn, 0, 0), ns = new V3(-yn * .42, .22, -1).normalize(), up = Un.addScaledVector(ns, -Un.dot(ns)).normalize(), z = new V3().crossVectors(up, ns); const p = O.clone().addScaledVector(X, r + .088).addScaledVector(up, .135); p.z += .10; m.matrix.makeBasis(ns, up.clone().negate(), z).setPosition(p); m.matrixWorldNeedsUpdate = true; }
  m.visible = true;
}
export const ET = {
  z: null, durum: 0, zr: new Map(), ks: null, h: 0,
  zorla(v) { this.z = v; },
  // kendi durumum
  bul() {
    if (this.z !== null) return this.z; if (C.mode() !== 'play' || C.race.on) return 0; const A = KAR.al('arama'), Y = C.yaya?.(), ara = !!A?.mesgul && A.durum !== 'caliyor'; if (Y?.on) { if (SIL?.elde || KAR.es?.tas || KAR.es?.o || Y.nis || Y.yum_ || Y.tr_ || Y.ds > 0) return 0; return ara ? 2 : A?.mesgul || KAR.al('telefon')?.acik ? 1 : 0; } return ara ? 2 : 0;
  },
  kare(dt) {
    const Y = C.yaya?.(), d = this.durum = this.bul(), P = C.net?.peers; if (Y) { if (Y.har && (d || Y.har.te_ !== undefined)) { sarY(Y.har); Y.har.te_ = Y.on ? d : 0; } if (C.ghosts.size && Y.konuklar) for (const [id, g] of C.ghosts) { const k = Y.konuklar.get(g); if (!k?.h) continue; const t = P?.get(id)?.te || 0; if (t || k.h.te_ !== undefined) { sarY(k.h); k.h.te_ = t; } } }
    if (!this.zs) { this.zs = 1; const z0 = YOLCU.zorla; YOLCU.zorla = D => { z0?.call(YOLCU, D); try { this.zorSur(D); } catch { } }; } // direksiyondaki kişi gerçek beden olur
    const S = YOLCU.S_; if (S) for (const [hs, k] of S) { const t = hs === 'ben' ? Y?.on ? 0 : d : P?.get(hs)?.te || 0; k.teE = t; if (t) sar(k); } for (const [id, k] of YOLCU.K) { const t = P?.get(id)?.te || 0; k.teE = t; if (t) sar(k); } const b = YOLCU.b?.k; if (b) { b.teE = d; if (d) sar(b); }
    if (d === 2 && (this.yT = (this.yT || 0) - dt) < 0) { this.yT = .5; this.ekran(); }
    this.temiz(S); { const m = !d && Y?.har?.te_ === undefined && Y?.ben?.b?.[16]?.telM; if (m?.visible) m.visible = false; }
    konsol(d === 2 && !Y?.on && !!C.ick?.on && C.ick.view === C.view());
  },
  // arama ekranındaki ad, konuşulan değişince bir kez yeniden yazılır
  ekran() { const L = KAR.al('arama')?.uyeler || [], ad = L.length > 1 ? L.length + 1 + ' kişi' : String(L[0]?.ad || 'Arkadaş').slice(0, 18), renk = L.length > 1 ? '#1fa391' : /^#[0-9a-f]{6}$/i.test(L[0]?.renk) ? L[0].renk : '#ffb540', k = ad + renk; if (this.yk === k) return; this.yk = k; const t = malz().emissiveMap; arama(t.userData.g, ad, renk, 'Aramada'); t.needsUpdate = true; },
  temiz(S) { const f = k => { const m = k.B?.telO; if (m && k.t !== 'otur' && m.visible) { m.visible = false; k.teW = 0; } }; if (S) for (const k of S.values()) f(k); for (const k of YOLCU.K.values()) f(k); }, // arabadan inerken elde kalmasın
  zorSur(D) {
    const ek = (hs, id) => { let L = D.get(hs); if (!L) { L = this.zr.get(hs); const n = KOL(id)?.length || 1; if (!L || L.length !== n) this.zr.set(hs, L = new Array(n).fill(null)); D.set(hs, L); } L.zor = 1; }, Y = C.yaya?.(); if (this.durum === 2 && !Y?.on && !C.ick?.on) ek('ben', YOLCU.car()); const P = C.net?.peers, c = C.cam.position; if (P?.size) for (const [id, g] of C.ghosts) { const p = P.get(id); if (p?.te === 2 && !p.y && !p.ko && g.v && hypot(g.v.pos.x - c.x, g.v.pos.z - c.z) < (C.mob ? 30 : 60)) ek(id, g.id); }
  }
};
export default (K, C_) => {
  C = C_; KAR = K; KAR.koy('eldetelefon', ET); import('./silah.js').then(m => { SIL = m.SILAH; }, () => { });
  const N = C.net; if (N) { const e0 = N.ek, a0 = N.ekAg; N.ek = function (p, q) { const r = e0?.call(this, p, q); p.te = q.te === 1 || q.te === 2 ? q.te : 0; return r; }; N.ekAg = function (...a) { const x = a0?.apply(this, a) || {}; return { ...x, te: ET.durum || undefined }; }; }
  KAR.kanca('kare', dt => { try { ET.kare(dt); } catch (e) { if (ET.h++ < 2) console.error('elde telefon', e); } }); setTimeout(() => { try { const g = new THREE.Group(); g.add(yap(0)); C.derle?.(g); } catch { } }, 9000);
  (KAR.DENE ||= []).push({ bolum: 'Telefon', ad: 'Telefon kulakta', f: () => { ET.zorla(ET.z === 2 ? null : 2); if (C.mode() !== 'play') C.play(); } }, { bolum: 'Telefon', ad: 'Telefona bak', f: () => { ET.zorla(ET.z === 1 ? null : 1); if (C.mode() !== 'play') C.play(); } });
};
