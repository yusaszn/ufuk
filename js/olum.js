/* ÖLÜM: vurulan ve ezilen kişi yere yığılır, az kan, yerde alınabilir para. kariyer.js açılışta yükler (MODUL); halk.js, dusman.js, silah-is.js çağırır.
   OLUM.kan(p, n, k)          isabet yerinde birkaç damla (k: damla sayısı, 0 yok)            OLUM.leke(x, y, z, r)   yerde yavaş büyüyen küçük leke
   OLUM.para(x, y, z, n)      yerde para; yürüyerek üstüne gelen alır                        OLUM.vur(w, s, p)       sivile silah isabeti (s: SILAH kaydı); gücü biterse ölür
   OLUM.sivil(w, nasil, ben)  sivil ölür: 'araba' | 'silah'                                  OLUM.oldu({ tur, nasil, ben, x, y, z, sessiz })   herkes için ortak son; KAR olayı 'oldu' yayar
   Parçalanma ve yakın plan yara yok. Siviller her cihazda ayrıdır, ağdan geçmez. */
import * as THREE from '../lib/three.module.min.js';
import { KAR } from './kariyer.js';
const { sin, cos, min, max, hypot, PI, random: R01, atan2, round } = Math, ara = (a, b) => a + R01() * (b - a);
const LN = 14, PN = 10, GUC = 100, SINIR = 3000, SURE = 6e5; let C = null, lm = null, pm = null, li = 0; const L = [], P = [], V = [], m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UST = new THREE.Vector3(0, 1, 0);
function doku(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function lekeKur() {
  const t = doku(128, 128, g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI, r = 44 + 7 * sin(a * 3 + 1) + 4 * sin(a * 7) + 3 * sin(a * 11 + 2); g.lineTo(64 + cos(a) * r, 64 + sin(a) * r); } g.fill(); for (const [x, y, r] of [[14, 40, 4], [112, 92, 5], [104, 18, 3], [30, 116, 3.5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  const m = new THREE.MeshStandardMaterial({ color: 0x4a0606, alphaMap: t, map: null, transparent: true, depthWrite: false, roughness: .28, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.alphaMap.colorSpace = THREE.NoColorSpace;
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); lm = new THREE.InstancedMesh(g, m, LN); lm.frustumCulled = false; lm.receiveShadow = true; lm.renderOrder = 1; m4.makeScale(0, 0, 0); for (let i = 0; i < LN; i++) lm.setMatrixAt(i, m4); lm.visible = false; C.scene.add(lm);
}
function paraKur() {
  const t = doku(128, 64, g => { g.fillStyle = '#7fae74'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#2f5a35'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 52); g.fillStyle = '#2f5a35'; g.beginPath(); g.arc(64, 32, 17, 0, 7); g.fill(); g.fillStyle = '#d9ecc9'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₺', 64, 34); });
  const g = new THREE.BoxGeometry(.3, .045, .15), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22, roughness: .8 }); pm = new THREE.InstancedMesh(g, m, PN); pm.frustumCulled = false; pm.castShadow = true; m4.makeScale(0, 0, 0); for (let i = 0; i < PN; i++) pm.setMatrixAt(i, m4); pm.visible = false; C.scene.add(pm);
}
const yer = (x, z, y) => C.W.ground(x, z, y + .6);
function paraVar() { const t = Date.now(); while (V.length && t - V[0][0] > SURE) V.shift(); return V.reduce((a, q) => a + q[1], 0) < SINIR; }
export const OLUM = {
  kan(p, n, k) { const f = C?.fx; if (!f || !(k > 0)) return; f.add(p.x, p.y, p.z, n.x * .5, n.y * .3 + .1, n.z * .5, .32, .05, .5, .3, .015, .015, .4, .6, 2.4); for (let i = 0; i < k; i++) { const v = ara(.5, 1.9); f.add(p.x, p.y, p.z, n.x * v + ara(-.7, .7), n.y * v + ara(.1, 1.3), n.z * v + ara(-.7, .7), ara(.35, .6), ara(.014, .03), 0, .24, .008, .008, .95, 9, .4); } },
  leke(x, y, z, r = .42) { if (!C) return; if (!lm) lekeKur(); const g = yer(x, z, y), e = .3, a = yer(x + e, z, g.y).y - yer(x - e, z, g.y).y, b = yer(x, z + e, g.y).y - yer(x, z - e, g.y).y; if (Math.abs(a) > .5 || Math.abs(b) > .5) return; L[li] = { x, y: g.y + .012, z, r: r * ara(.85, 1.15), t: 0, d: R01() * 6.28, n: v1.set(-a / (2 * e), 1, -b / (2 * e)).normalize().clone() }; li = (li + 1) % LN; lm.visible = true; },
  para(x, y, z, n) { if (!C || !(n > 0)) return; if (!pm) paraKur(); let i = 0; for (let k = 0; k < PN; k++) { if (!P[k]) { i = k; break; } if (P[k].t > P[i].t) i = k; } const a = R01() * 6.28, X = x + sin(a) * .75, Z = z + cos(a) * .75; P[i] = { x: X, y: yer(X, Z, y).y, z: Z, n: round(n), t: 0, d: a }; pm.visible = true; },
  vur(w, s, p) { if (w.olu || w.gizli || !s) return; const h = p.y - w.yy, k = s.id === 'sopa' ? 1.6 : w.kip === 'dus' && w.kt > .12 ? 7 : h > 1.45 ? 14 : h > .8 ? 7 : 3; w.cn = (w.cn || 0) + s.hasar * k; if (w.cn >= GUC) this.sivil(w, 'silah', 1); },
  sivil(w, nasil, ben) {
    if (w.olu || w.gizli) return; w.olu = .01; if (w.kip !== 'dus') { if (w.kip === 'otur') w.ot = 0; w.kip = 'dus'; w.kt = 0; w.zy = w.vy = 0; } w.kr = 0; w.cf = null; w.ha = undefined;
    const h = C?.halk?.(); if (h?.L && ben) { let n = 0; const q = C.odak().pos, k = { pos: { x: q.x, y: q.y, z: q.z }, vel: { x: 0, z: 0 }, _hv: 0, s: { W: 1.8, L: 4 } }; for (const o of h.L) if (o !== w && !o.gizli && o.kip !== 'dus' && hypot(o.x - w.x, o.z - w.z) < 20) { h.kac(o, k, ara(6, 11)); if (n++ < 2) h.soyle?.(o, 'kork', .5); } }
    this.oldu({ tur: 'sivil', nasil, ben: ben ? 1 : 0, x: w.x, y: w.yy, z: w.z, w });
  },
  oldu(o) { // iz ve para gövde yere değince gelir
    if (!C) return; const g = o.w || o, t = o.nasil === 'araba' ? 900 : 700; setTimeout(() => { if (!o.sessiz) this.leke(g.x + sin(g.a || 0) * .5, g.yy ?? o.y, g.z + cos(g.a || 0) * .5); if (o.ben && R01() < (o.tur === 'sivil' ? .55 : .7) && paraVar()) { const n = round(o.tur === 'sivil' ? ara(4, 28) : ara(12, 52)) * 5; this.para(g.x, g.yy ?? o.y, g.z, n); } }, t);
    const { w, ...e } = o; KAR.yay('oldu', e);
  }
};
function kare(dt) {
  if (lm?.visible) { let n = 0; for (let i = 0; i < LN; i++) { const k = L[i]; if (!k) continue; k.t += dt; if (k.t > 80) { L[i] = null; m4.makeScale(0, 0, 0); } else { n++; const b = k.r * min(1, .25 + .75 * (1 - Math.exp(-k.t * .7))) * (k.t > 70 ? max(0, (80 - k.t) / 10) : 1); q1.setFromUnitVectors(UST, k.n).multiply(new THREE.Quaternion().setFromAxisAngle(UST, k.d)); m4.compose(v1.set(k.x, k.y, k.z), q1, v2.set(b, 1, b)); } lm.setMatrixAt(i, m4); } lm.instanceMatrix.needsUpdate = true; lm.visible = n > 0; }
  if (pm?.visible) { const Y = C.yaya(), b = Y?.on && !Y.yl && !Y.is ? Y.pos : null; let n = 0; for (let i = 0; i < PN; i++) { const k = P[i]; if (!k) continue; k.t += dt; if (b && k.t > .3 && hypot(b.x - k.x, b.z - k.z) < 1.15 && Math.abs(b.y - k.y) < 1.6) { V.push([Date.now(), k.n]); KAR.kazan(k.n, 'Yerden alınan'); C.snd.ding?.(); k.t = 99; } if (k.t > 60) { P[i] = null; m4.makeScale(0, 0, 0); } else { n++; const s = min(1, k.t * 4) * (k.t > 55 ? max(0, (60 - k.t) / 5) : 1); q1.setFromAxisAngle(UST, k.d + k.t * 1.3); m4.compose(v1.set(k.x, k.y + .16 + .03 * sin(k.t * 2.6), k.z), q1, v2.setScalar(s)); } pm.setMatrixAt(i, m4); } pm.instanceMatrix.needsUpdate = true; pm.visible = n > 0; }
}
export default function (K, c) { C = c; K.kanca('kare', kare); K.koy('olum', OLUM); }
export const _dene = { L, P, get V() { return V; } };
