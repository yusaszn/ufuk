/* Çete bölgelerinin sahnesi: konteyner, sandık, palet, beton bariyer, varil; aranan sandıklar, defter, işaretler ve peşe takılan arabalar. js/cete.js ilk gerektiğinde yükler. */
import { KAR } from './kariyer.js';
import { SILAH } from './silah.js';
import { THREE, std, canvas, tex } from './gfx.js';
import { CarView, mergeG, modelHazir } from './car.js';
import { Vehicle, SPECS, carVsCar } from './physics.js';
const { sin, cos, PI, hypot, abs, min, max, atan2, sqrt, floor, round } = Math, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), kis = (x, a, b) => x < a ? a : x > b ? b : x, aci = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), A3 = new THREE.Vector3(), ust = new THREE.Vector3(0, 1, 0);
// ---------- siperler ----------
export const TUR = [[1.22, 3.03, 2.6], [.65, 1.3, 1.25], [.6, .6, 1], [.3, 1.5, .95], [.62, .62, .95]]; // yarım en, yarım boy, yükseklik
const kutu = (L, w, h, l, x, y, z, c, a = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (a) g.rotateY(a); g.translate(x, y, z); L.push({ g, c }); };
const KONT = [0x8a3b2c, 0x2f5d7c, 0x3f6b4a, 0xb07a2a];
function parca(t, n) { // yerel eksende tek parça → [{ g, c }]
  const L = [], [hx, hz, h] = TUR[t];
  if (t === 0) { const c = KONT[n % 4], k = new THREE.Color(c).multiplyScalar(.78).getHex(); kutu(L, hx * 2 - .1, h - .16, hz * 2 - .1, 0, h / 2, 0, c); for (const s of [-1, 1]) { for (let i = 0; i < 15; i++) kutu(L, .06, h - .3, .2, s * (hx - .03), h / 2, -hz + .32 + i * (hz * 2 - .64) / 14, k); for (const e of [-1, 1]) { kutu(L, .14, h, .14, s * (hx - .07), h / 2, e * (hz - .07), k); } kutu(L, .14, .14, hz * 2, s * (hx - .07), h - .07, 0, k); kutu(L, .14, .16, hz * 2, s * (hx - .07), .08, 0, k); kutu(L, hx * 2, .14, .14, 0, h - .07, s * (hz - .07), k); for (const e of [-.55, .55]) kutu(L, .05, h - .3, .05, e, h / 2, s * (hz + .01) * (s > 0 ? 1 : .985), 0xb9bdc2); } }
  else if (t === 1) { for (const [x, z, y, a] of [[0, -.62, 0, .04], [0, .62, 0, -.05]]) { kutu(L, 1.18, 1.16, 1.16, x, y + .6, z, 0x9a7347, a); for (const e of [-.5, .5]) { kutu(L, 1.22, .1, .1, x, y + .62 + e, z - .55, 0x74542f, a); kutu(L, 1.22, .1, .1, x, y + .62 + e, z + .55, 0x74542f, a); kutu(L, .1, .1, 1.22, x - .56, y + .62 + e, z, 0x74542f, a); kutu(L, .1, .1, 1.22, x + .56, y + .62 + e, z, 0x74542f, a); } } }
  else if (t === 2) { for (let i = 0; i < 7; i++) { const y = i * .143, a = (i * 37 % 7 - 3) * .012; for (let j = 0; j < 4; j++) kutu(L, .22, .025, 1.18, -.46 + j * .305, y + .128, 0, 0xb08d5e, a); for (let j = -1; j < 2; j++) kutu(L, 1.16, .1, .1, 0, y + .06, j * .52, 0x8f6f45, a); } }
  else if (t === 3) { kutu(L, .58, .24, 3, 0, .12, 0, 0xa9a69e); kutu(L, .36, .5, 3, 0, .46, 0, 0xb4b1a9); kutu(L, .22, .28, 3, 0, .82, 0, 0xb4b1a9); for (const e of [-.9, 0, .9]) kutu(L, .385, .16, .42, 0, .5, e, 0xc8352f); }
  else for (const [x, z, c] of [[-.3, -.3, 0x2f5d7c], [.31, -.27, 0xb0502c], [-.02, .32, 0x4b5a48]]) { const g = new THREE.CylinderGeometry(.285, .285, .9, 12); g.translate(x, .46, z); L.push({ g, c }); for (const y of [.02, .32, .6, .91]) { const r = new THREE.CylinderGeometry(.3, .3, .035, 12); r.translate(x, y, z); L.push({ g: r, c: 0x2c3136 }); } }
  return L;
}
export class Sahne { // bir çete yerinin eşyası; kurulunca çarpışması da var olur
  constructor(C, q) {
    this.C = C; this.q = q; this.B = []; const W = C.W, L = [], ek = (x, z, a, P) => { const y = W.ground(x, z, W.h(x, z) + 2).y; M4.makeRotationY(a); M4.setPosition(x - q.x, y - this.y0(), z - q.z); for (const p of P) { p.g.applyMatrix4(M4); L.push(p); } return y; };
    let n = 0; for (const [t, x, z, a] of q.K) { const X = q.x + x, Z = q.z + z, y = ek(X, Z, a, parca(t, n++)), [hx, hz, h] = TUR[t]; this.B.push(W.addBox(X, Z, hx, hz, a, y - .3, y + h, { cete: 1 })); }
    const g = mergeG(L); for (const p of L) p.g.dispose(); this.m = std({ vertexColors: true, roughness: .82, metalness: .04 }); this.g = new THREE.Mesh(g, this.m); this.g.castShadow = this.g.receiveShadow = true; this.g.position.set(q.x, this.y0(), q.z); this.g.updateMatrixWorld(); C.scene.add(this.g);
  }
  y0() { return this.y_ ??= this.C.W.h(this.q.x, this.q.z); }
  // aranan sandıklar (tur 0) ya da defter (tur 1)
  aranan(tur) { if (this.S) return; this.S = []; const W = this.C.W, q = this.q; this.ms ||= std({ vertexColors: true, roughness: .7 }); for (let i = tur ? 3 : 0; i < (tur ? 4 : 3); i++) { const [x, z] = q.B[i], L = [], X = q.x + x, Z = q.z + z, y = W.ground(X, Z, W.h(X, Z) + 2).y; kutu(L, 1, .6, .62, 0, .32, 0, 0x55603c); kutu(L, 1.04, .07, .66, 0, .64, 0, 0x454f31); for (const e of [-.32, .32]) kutu(L, .07, .66, .68, e, .34, 0, 0x2d3324); kutu(L, .16, .13, .03, 0, .5, .33, 0xd9b44a); if (tur) { kutu(L, .3, .05, .22, .05, .705, 0, 0x8e1f24, .4); kutu(L, .27, .035, .2, .05, .7, .008, 0xf0ead8, .4); } const g = mergeG(L); for (const p of L) p.g.dispose(); const m = new THREE.Mesh(g, this.ms); m.castShadow = true; m.position.set(X, y, Z); m.rotation.y = i * 1.3; this.C.scene.add(m); this.S.push({ i, m, x: X, y, z: Z, acik: 0 }); } }
  acildi(i) { const s = this.S?.find(s => s.i === i); if (!s || s.acik) return; s.acik = 1; const f = this.C.fx; if (f) for (let k = 0; k < 10; k++) f.add(s.x, s.y + .7, s.z, (Math.random() - .5) * 1.6, .6 + Math.random(), (Math.random() - .5) * 1.6, .7, .12, .5, .9, .8, .55, .7, 0, 2); s.m.scale.y = .55; }
  arananSil() { for (const s of this.S || []) { s.m.removeFromParent(); s.m.geometry.dispose(); } this.S = null; }
  sil() { const W = this.C.W; for (const b of this.B) { const r = hypot(b.hx, b.hz) + 12; for (let x = b.x - r; x <= b.x + r; x += 4) for (let z = b.z - r; z <= b.z + r; z += 4) { const c = W.cells[W.ci(x, z)], i = c ? c.indexOf(b) : -1; if (i >= 0) c.splice(i, 1); } } this.B.length = 0; this.arananSil(); this.g.removeFromParent(); this.g.geometry.dispose(); this.m.dispose(); this.ms?.dispose(); }
}
// ---------- işaretler: ışık sütunu ve kişi üstünde ok ----------
export class Isaretler {
  constructor(C) {
    this.C = C; const g = this.G = new THREE.Group(); this.sg = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); this.sg.translate(0, .5, 0); this.st = tex(canvas(4, 64, (x, w, h) => { const d = x.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(.75, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = d; x.fillRect(0, 0, w, h); }), { clamp: 1 });
    this.S = [0, 1, 2].map(() => { const m = new THREE.Mesh(this.sg, new THREE.MeshBasicMaterial({ map: this.st, color: 0xffc04a, transparent: true, opacity: .5, depthWrite: false, side: 2, fog: false })); m.visible = false; g.add(m); return m; });
    this.ot = tex(canvas(64, 64, x => { x.beginPath(); x.moveTo(10, 14); x.lineTo(54, 14); x.lineTo(32, 52); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#11151c'; x.stroke(); x.fillStyle = '#ff4b55'; x.fill(); }), { clamp: 1 }); this.om = new THREE.SpriteMaterial({ map: this.ot, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, fog: false });
    this.O = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(this.om); s.scale.setScalar(.026); s.visible = false; s.renderOrder = 9; g.add(s); return s; }); C.scene.add(g); this.n = this.k = 0;
  }
  bas() { this.n = this.k = 0; }
  sutun(x, y, z, r, h, renk) { const m = this.S[this.n]; if (!m) return; this.n++; m.visible = true; m.position.set(x, y, z); m.scale.set(r, h, r); m.material.color.setHex(renk); }
  ok(x, y, z) { const s = this.O[this.k]; if (!s) return; this.k++; s.visible = true; s.position.set(x, y, z); }
  son() { for (let i = this.n; i < 3; i++) this.S[i].visible = false; for (let i = this.k; i < 14; i++) this.O[i].visible = false; }
  sil() { this.G.removeFromParent(); this.sg.dispose(); this.st.dispose(); for (const m of this.S) m.material.dispose(); this.om.dispose(); this.ot.dispose(); }
}
// ---------- peşe takılan araba: kaçanın geçtiği izin üstünden gider, duvara girmez ----------
const HARF = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', y1 = v => HARF[kis(v | 0, 0, 63)], y3 = v => { v = kis(round(v), 0, 262143); return HARF[v >> 12] + HARF[v >> 6 & 63] + HARF[v & 63]; }, o1 = (s, i) => HARF.indexOf(s[i]), o3 = (s, i) => (o1(s, i) << 12) + (o1(s, i + 1) << 6) + o1(s, i + 2);
const HIZ = [21.5, 25, 29], ARAC = [['pas', '#22262c', '41 KZ 012'], ['suv', '#3b1f22', '41 KZ 013']], ADIM = 1.5, EN = 5400;
export class Iz { // kaçanın izi
  constructor() { this.X = new Float32Array(EN); this.Y = new Float32Array(EN); this.Z = new Float32Array(EN); this.n = 0; }
  ek(x, y, z) { const n = this.n; if (n >= EN) return; if (!n) { this.X[0] = x; this.Y[0] = y; this.Z[0] = z; this.n = 1; return; } const dx = x - this.X[n - 1], dz = z - this.Z[n - 1], d = hypot(dx, dz); if (d > 60) { this.kopuk = 1; return; } let k = this.n; for (let t = ADIM; t <= d && k < EN; t += ADIM) { this.X[k] = this.X[n - 1] + dx * t / d; this.Z[k] = this.Z[n - 1] + dz * t / d; this.Y[k] = y; k++; } this.n = k; }
  get boy() { return (this.n - 1) * ADIM; }
}
export class Takipci {
  constructor(C, i, zor) { this.C = C; this.i = i; this.id = ARAC[i][0] in SPECS ? ARAC[i][0] : 'tof'; this.zor = zor; this.can = [70, 95, 125][zor]; this.kip = 0; this.s = 0; this.v = 0; this.at = 0; this.t = 0; this.ats = 2 + i; this.x = this.z = this.y = this.yaw = 0; this.uzT = 0; this.gv = 0; this.he = { x: 0, y: 0, z: 0, r: 1.15, y0: 0, boy: 1.5, kisi: 1, w: this, vur: e => this.vuruldu(e) }; this.gvd = 0; }
  hazirla() { if (this.view) return true; if (!modelHazir(this.id, this.C.R)) return false; const v = new CarView(this.id, ARAC[this.i][1], 0, ARAC[this.i][2]); v.g.visible = v.sh.visible = false; this.view = v; this.V = new Vehicle(this.C.W, SPECS[this.id]); this.C.scene.add(v.g, v.sh); return true; } // kip: 0 bekliyor, 1 peşinde, 2 bıraktı
  basla(x, y, z, yaw) { this.kip = 1; this.x = x; this.z = z; this.y = y; this.yaw = yaw; this.ilk = 1; }
  // hakim: izi sür. h: kaçanın { x, z, v }
  sur(dt, iz, h) {
    if (this.kip !== 1) { if (this.kip === 2) { this.v = max(0, this.v - 6 * dt); this.ilerle(dt, iz); } return; } const son = iz.boy, bos = son - this.s; let w; const vm = HIZ[this.zor] + this.i * .8, hedef = 8 + this.i * 8.5;
    if (bos < hedef) w = 0; else w = min(vm, h.v + (bos - hedef) * .35); const k = this.egim(iz, this.s + this.v * .9); w = min(w, sqrt(6.2 / max(k, .0016))); this.v = max(0, this.v + kis(w - this.v, -9 * dt, 5 * dt)); this.ilerle(dt, iz); this.t += dt;
    const d = hypot(h.x - this.x, h.z - this.z); this.bos = bos; if (bos > 210 || iz.kopuk) this.uzT += dt; else this.uzT = max(0, this.uzT - dt * 2); if (this.uzT > 4 || this.t > 150 || this.can <= 0) { this.kip = 2; this.neden = this.can <= 0 ? 1 : 0; return; }
    if ((this.ats -= dt) < 0) { this.ats = d < 46 ? 1 + Math.random() * 1.3 : .5; if (d < 46) this.at = this.at + 1 & 63; }
  }
  egim(iz, s) { const i = kis(floor(s / ADIM), 4, iz.n - 5); if (iz.n < 12) return 0; const a = atan2(iz.X[i] - iz.X[i - 4], iz.Z[i] - iz.Z[i - 4]), b = atan2(iz.X[i + 4] - iz.X[i], iz.Z[i + 4] - iz.Z[i]); return abs(aci(b - a)) / (4 * ADIM); }
  ilerle(dt, iz) { this.s = min(this.s + this.v * dt, iz.boy); const f = this.s / ADIM, i = kis(floor(f), 0, max(0, iz.n - 2)), t = kis(f - i, 0, 1), j = min(i + 1, iz.n - 1); const a = max(0, i - 1), b = min(iz.n - 1, i + 3), dx = iz.X[b] - iz.X[a], dz = iz.Z[b] - iz.Z[a], l = hypot(dx, dz); const o = this.i ? .7 : -.7; if (l > .1) { const yw = atan2(dx, dz); this.yaw += aci(yw - this.yaw) * (1 - Math.exp(-dt * (2 + this.v * .4))); } this.x = iz.X[i] + (iz.X[j] - iz.X[i]) * t + cos(this.yaw) * o; this.z = iz.Z[i] + (iz.Z[j] - iz.Z[i]) * t - sin(this.yaw) * o; this.y = iz.Y[i]; }
  // herkes: çiz, çarp, ateş göster
  kare(dt, hakim, hedef, yurur) {
    if (!this.kip || this.kip === 3) return; if (!this.hazirla()) return; const V = this.V, C = this.C; if (!hakim) { const dx = this.nx - this.x, dz = this.nz - this.z; if (this.nx === undefined) return; if (hypot(dx, dz) > 25) { this.x = this.nx; this.z = this.nz; this.yaw = this.nyaw; } else { const f = 1 - Math.exp(-dt * 7); this.x += dx * f + sin(this.nyaw) * this.v * dt * .8; this.z += dz * f + cos(this.nyaw) * this.v * dt * .8; this.yaw += aci(this.nyaw - this.yaw) * (1 - Math.exp(-dt * 8)); } }
    const cx = C.cam.position, uz = hypot(this.x - cx.x, this.z - cx.z), gor = uz < 320; if (this.kip === 2 && uz > 190 || uz > 700) { if (this.kip === 2) this.sil(); else this.gizle(); return; } const g = this.view.g; if (g.visible !== gor) { g.visible = this.view.sh.visible = gor; this.ilk = 1; } if (!gor) { SILAH.HEDEF.delete(this.he); return; }
    this.otur(dt, this.ilk); this.ilk = 0; this.view.update(V, 1, C.W); const he = this.he; he.x = V.pos.x; he.z = V.pos.z; he.y0 = V.pos.y - V.s.comY; he.y = he.y0 + .8; if (this.kip === 1) SILAH.HEDEF.add(he); else SILAH.HEDEF.delete(he);
    if (!yurur && hypot(C.P.pos.x - V.pos.x, C.P.pos.z - V.pos.z) < 8) { const k = V.pos.x, l = V.pos.y, m = V.pos.z, vx = V.vel.x, vz = V.vel.z; carVsCar(C.P, V); V.pos.x = k; V.pos.y = l; V.pos.z = m; V.vel.x = vx; V.vel.z = vz; V.av.x = V.av.y = V.av.z = 0; V.sync(); }
    if (this.kip === 2 && this.can <= 0 && uz < 120 && (this.dm = (this.dm || 0) - dt) < 0 && this.t2 !== 0) { this.dm = .12; C.fx?.add(V.pos.x + V.fw.x * 1.7, V.pos.y + .5, V.pos.z + V.fw.z * 1.7, 0, 1.1, 0, 1.6, .4, 1.4, .5, .5, .5, .35, 0, 1); }
  }
  atisGoster(hx, hy, hz, vur) { const V = this.V; if (!V || !this.view?.g.visible) return; const a = A1.set(V.pos.x + V.fw.z * .95, V.pos.y + .62, V.pos.z - V.fw.x * .95), b = A2.set(hx, hy, hz); if (!vur) { b.x += (Math.random() - .5) * 3; b.y += .3 + Math.random(); b.z += (Math.random() - .5) * 3; b.sub(a).multiplyScalar(1.3).add(a); } SILAH.motor_?.rakipAtis?.('tabanca', a, b, 0, !vur && hypot(hx - a.x, hz - a.z) < 40); }
  otur(dt, hemen) { // dört tekerin altındaki zemine göre
    const V = this.V, W = this.C.W, s = V.s, yaw = this.yaw, fx = sin(yaw), fz = cos(yaw), yr = (hemen ? this.y : V.pos.y - s.comY) + 1.2; let on = 0, ar = 0, so = 0, sg = 0, zo = 0, za = 0; for (const w of V.wh) { const g = W.ground(this.x + fz * w.x + fx * w.z, this.z - fx * w.x + fz * w.z, yr); w.gy = g.y; w.surf = g.s; if (w.z > 0) { on += g.y / 2; zo = w.z; } else { ar += g.y / 2; za = w.z; } if (w.x > 0) so += g.y / 2; else sg += g.y / 2; }
    const ey = (on - ar) / (zo - za), yy = (so - sg) / (2 * s.tr), y0 = (on * -za + ar * zo) / (zo - za) + s.r - V.wh[0].hy + V.L0 - V.sag; if (hemen) { this.e = ey; this.r = yy; V.pos.y = y0; } else { this.e = damp(this.e, ey, 12, dt); this.r = damp(this.r, yy, 12, dt); V.pos.y = damp(V.pos.y, y0, 16, dt); } const st = kis(aci(yaw - (this.yo ?? yaw)) / max(dt, .004) * .12, -.5, .5); this.yo = yaw; V.steer = damp(V.steer || 0, st, 8, dt); V.brkLight = this.v < .4; V.pos.x = this.x; V.pos.z = this.z; V.vel.x = fx * this.v; V.vel.z = fz * this.v;
    A3.set(fx, this.e, fz).normalize(); A1.set(fz, this.r, -fx).normalize(); A2.crossVectors(A3, A1).normalize(); A1.crossVectors(A2, A3).normalize(); QT.setFromRotationMatrix(M4.makeBasis(A1, A2, A3)); V.q.x = QT.x; V.q.y = QT.y; V.q.z = QT.z; V.q.w = QT.w; V.sync(); V.axes(); for (const w of V.wh) { const h = V.pos.y + V.lf.y * w.x + V.fw.y * w.z + V.up.y * w.hy; w.len = kis(h - w.gy - s.r, .02, V.L0); w.ang += this.v * dt / s.r; w.sd = w.f ? V.steer : 0; w.on = true; w.slip = 0; }
  }
  vuruldu(e) { const s = SILAH.bul(e.id); if (!s || this.kip !== 1) return; this.C.snd.hit?.(.7); this.gvd = min(4000, this.gvd + s.hasar); }
  gizle() { if (this.view?.g.visible) { this.view.g.visible = this.view.sh.visible = false; } SILAH.HEDEF.delete(this.he); }
  yaz() { return y3((this.x + 8192) * 16) + y3((this.z + 8192) * 16) + y1((aci(this.yaw) + PI) / (2 * PI) * 63.99) + y1(this.v * 1.6) + y1(this.at) + y1(this.kip + (this.can <= 0 ? 4 : 0)); }
  oku(s) { if (this.kip === 3) return; const x = o3(s, 0) / 16 - 8192, z = o3(s, 3) / 16 - 8192, k = o1(s, 9), at = o1(s, 8); this.nx = x; this.nz = z; this.nyaw = o1(s, 6) / 63.99 * 2 * PI - PI; this.v = o1(s, 7) / 1.6; const kip = k & 3; if (kip > 2) return; if (k & 4) this.can = 0; if (!this.kip && kip) { this.x = x; this.z = z; this.yaw = this.nyaw; this.y = this.C.W.h(x, z); this.ilk = 1; this.at = at; } this.kip = kip; if (at !== this.at) { this.at = at; this.atY = 1; } }
  sil() { SILAH.HEDEF.delete(this.he); if (this.view) { this.view.dispose(); this.view = null; } this.V = null; if (this.kip) this.kip = 3; }
}
