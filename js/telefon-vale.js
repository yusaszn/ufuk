/* VALE: telefondan çağrılan araba yoldan gelir, kaldırıma yanaşır, vale iner; eski arabanı garaja o götürür.
     import { VALE } from './telefon-vale.js';
     VALE.cagir('civ') → { ok: 1, sn }  yola çıktı   { ok: 1, uzak }  yol uzakta, araba oraya kondu   { ok: 0, neden }  olmadı (yakin: 1 → araban zaten yanında)
     VALE.id  yoldaki araba ya da ''      VALE.birak()  vazgeç, araba garajda kalır      VALE.kalan  yola çıkan arabanın sana uzaklığı (m)
   Kayıt hiç yarım kalmaz: araba ancak vale indikten sonra KAR.cagir ile el değiştirir; o ana kadar gelen araba yalnız görüntüdür. */
import { THREE } from './gfx.js';
import { CarView, modelHazir } from './car.js';
import { Vehicle, SPECS, carVsCar } from './physics.js';
import { CITY } from './world.js';
import { giydir, modSpec } from './modifiye.js';
import { KAR } from './kariyer.js';
import { clamp, lerp, damp, smooth, wrapA } from './util.js';
const { sin, cos, abs, min, max, hypot, atan2, atan, sqrt, round, PI } = Math, ST = 8, uz = (a, b) => hypot(a.x - b.x, a.z - b.z);
const V3 = () => new THREE.Vector3(), M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), A1 = V3(), A2 = V3(), A3 = V3();

// ---------- yol izi: bir yol noktasından geriye ve ileriye, gidiş yönünde, metre metre ----------
function koseIzmit(W, a, geri, ileri) { // düğümden düğüme yürür, kavşakta en düz devam eden yolu seçer
  const { S, C, K, sa, sb, sw, d } = W, uy = q => { const o = q * ST, c = (S[o + 2] * a.fx + S[o + 3] * a.fz) * sqrt(S[o + 4]); return C[q] <= 7 && K[q] !== 2 && (d.ways[sw[q]].one ? c > .8 : abs(c) > .8); }, r = W.nearSeg(a.ex, a.ez, uy, 6); if (!r || r.d > 4) return null;
  const q0 = r.q, s0 = S[q0 * ST + 2] * a.fx + S[q0 * ST + 3] * a.fz > 0 ? 1 : -1, kose = (n, q) => ({ x: d.X[n], z: d.Z[n], y: d.Y[n], hw: S[q * ST + 7], tek: d.ways[sw[q]].one ? 1 : 0 });
  const yuru = (yon, m) => {
    const L = []; let q = q0, g = s0, l = 0, px = a.ex, pz = a.ez; for (let k = 0; k < 90 && l < m; k++) {
      const n = g > 0 === yon > 0 ? sb[q] : sa[q], p = kose(n, q); l += hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; L.push(p); const e = sqrt(S[q * ST + 4]) * g, ux = S[q * ST + 2] * e, uz_ = S[q * ST + 3] * e, h = clamp((p.z - W.z0) / 16 | 0, 0, W.gz - 1) * W.gx + clamp((p.x - W.x0) / 16 | 0, 0, W.gx - 1); let en = -1, eg = 1, eb = -.3;
      for (let i = W.cs[h]; i < W.cs[h + 1]; i++) { const b = W.ce[i]; if (b === q || C[b] > 7 || K[b] === 2 || sa[b] !== n && sb[b] !== n) continue; const w = d.ways[sw[b]], bg = yon > 0 === (sa[b] === n) ? 1 : -1; if (w.one && bg < 0 || w.hw < 2) continue; const f = sqrt(S[b * ST + 4]) * bg, c = (S[b * ST + 2] * ux + S[b * ST + 3] * uz_) * f - (w.link ? .15 : 0) - (w.rb ? .3 : 0) + (sw[b] === sw[q] ? .1 : 0); if (c > eb) { eb = c; en = b; eg = bg; } }
      if (en < 0) break; q = en; g = eg;
    } return L;
  };
  const S0 = { ...kose(sa[q0], q0), x: a.ex, z: a.ez, y: a.y }; return [yuru(-1, geri).reverse(), S0, yuru(1, ileri)];
}
function koseAda(W, a, geri, ileri) {
  if (W.inCity(a.ex, a.ez, 30)) { const x1 = CITY.x0 + CITY.nx * CITY.p, z1 = CITY.z0 + CITY.nz * CITY.p, p = m => ({ x: clamp(a.ex + a.fx * m, CITY.x0, x1), z: clamp(a.ez + a.fz * m, CITY.z0, z1), y: CITY.y, hw: CITY.hw, tek: 0 }); return [[p(-geri)], p(0), [p(ileri)]]; }
  let R = null, bi = 0, bd = 400; for (const r of W.roads) if (r.type === 'hw' || r.type === 'road') for (let i = 0; i < r.n; i++) { const d = (r.x[i] - a.ex) ** 2 + (r.z[i] - a.ez) ** 2; if (d < bd) { bd = d; R = r; bi = i; } } if (!R) return null; const s = R.dx[bi] * a.fx + R.dz[bi] * a.fz > 0 ? 1 : -1;
  const yuru = (yon, m) => { const L = [], n = min(R.closed ? R.n - 2 : 1e9, Math.ceil(m / R.step)); for (let k = 1; k <= n; k++) { let i = bi + s * yon * k; if (R.closed) i = (i % R.n + R.n) % R.n; else if (i < 0 || i >= R.n) break; L.push({ x: R.x[i], z: R.z[i], y: R.y[i], hw: R.hw, tek: 0 }); } return L; };
  return [yuru(-1, geri).reverse(), { x: a.ex, z: a.ez, y: a.y, hw: R.hw, tek: 0 }, yuru(1, ileri)];
}
export function yolIzi(W, a, geri, ileri) { // a: { ex, ez yol ekseni, fx, fz yön, y } → { P: [{ x, z, y, dx, dz, hw, tek }], i0 }
  const K = W.izmit ? koseIzmit(W, a, geri, ileri) : koseAda(W, a, geri, ileri); if (!K) return null; const L = [...K[0], K[1], ...K[2]].filter((p, i, T) => !i || p === K[1] || hypot(p.x - T[i - 1].x, p.z - T[i - 1].z) > .3), nb = L.indexOf(K[1]); let P = [], i0 = 0, kal = 0;
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = hypot(q.x - p.x, q.z - p.z); if (i - 1 === nb) i0 = P.length; for (; kal < l; kal++) { const t = kal / l; P.push({ x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t), y: lerp(p.y, q.y, t), hw: q.hw, tek: q.tek }); } kal -= l; } if (nb === L.length - 1) i0 = P.length - 1; if (P.length < 4) return null;
  for (let k = 0; k < 14; k++) { const x = P.map(p => p.x), z = P.map(p => p.z), h = P.map(p => p.hw); for (let i = 1; i < P.length - 1; i++) { P[i].x = (x[i - 1] + 2 * x[i] + x[i + 1]) / 4; P[i].z = (z[i - 1] + 2 * z[i] + z[i + 1]) / 4; P[i].hw = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; } } // köşeler yuvarlanır
  yonler(P); return { P, i0 };
}
const yonler = P => { for (let i = 0; i < P.length; i++) { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1; P[i].dx = (b.x - a.x) / l; P[i].dz = (b.z - a.z) / l; } };
const engelden = (off, pk, W2) => !pk ? off : (i, p) => { const o = off(i, p), k = smooth(pk.i - 17, pk.i - 7, i) * (1 - smooth(pk.i + 5, pk.i + 15, i)); return k ? lerp(o, max(-p.hw + W2 + .3, min(o, pk.o - pk.w - W2 - .6)), k) : o; }; // park etmiş arabanın solundan dolaşır
const parkta = (P, V) => { let bi = -1, bd = 14; P.forEach((p, i) => { const d = hypot(p.x - V.pos.x, p.z - V.pos.z); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) return null; const p = P[bi], o = -(V.pos.x - p.x) * p.dz + (V.pos.z - p.z) * p.dx, c = abs(V.fw.x * p.dx + V.fw.z * p.dz); return abs(o) > p.hw + 2.5 || o < -.5 ? null : { i: bi, o, w: (c * V.s.W + sqrt(max(0, 1 - c * c)) * V.s.L) / 2 }; };
const seritten = p => p.tek ? clamp(p.hw - 2, 0, p.hw * .6) : clamp(p.hw * .5, .9, max(.9, p.hw - 1.15));

// ---------- yolu izleyen araç ----------
class Surus {
  constructor(C, V, view, P, off, hiz, fren = 2.1) { // off(i) → yolun ekseninden sağa kayma
    this.C = C; this.V = V; this.view = view; this.s = 0; this.v = 0; this.bek = 0; this.pt = 0; this.eng = 1e9; const Y = this.Y = P.map((p, i) => { const o = off(i, p); return { x: p.x - p.dz * o, z: p.z + p.dx * o, y: p.y }; }); yonler(Y);
    for (let i = 0; i < Y.length; i++) { const a = Y[max(0, i - 2)], b = Y[min(Y.length - 1, i + 2)]; Y[i].k = (a.dx * b.dz - a.dz * b.dx) / 4; Y[i].v = min(hiz, sqrt(2.6 / max(abs(Y[i].k), 1e-3))); } Y.at(-1).v = 0; for (let i = Y.length - 2; i >= 0; i--) Y[i].v = min(Y[i].v, sqrt(Y[i + 1].v ** 2 + 2 * fren)); this.fr = fren;
  }
  get kalan() { return this.Y.length - 1 - this.s; }
  bas(v) { this.v = min(v, this.Y[0].v); const a = this.Y[0]; this.yaw = atan2(a.dx, a.dz); this.V.pos.y = this.C.W.ground(a.x, a.z, a.y + 1.5).y + this.V.s.comY; this.otur(a.x, a.z, this.yaw, 0, 1); return this; }
  engel(C, D) { // şeritte önümdeki araç, oyuncu, arkadaş: 3,5 m kala dur
    const Y = this.Y, V = this.V, i0 = this.s | 0, son = min(Y.length - 1, i0 + 12 + round(this.v * 3)); let e = 1e9; const bak = (o, L, W, me) => { const dx = o.pos.x - V.pos.x, dz = o.pos.z - V.pos.z; if (dx * dx + dz * dz > 3600 || abs(o.pos.y - V.pos.y) > 3 || dx * V.fw.x + dz * V.fw.z < -1) return; for (let i = i0; i <= son; i++) { const q = Y[i], ex = o.pos.x - q.x, ez = o.pos.z - q.z, al = ex * q.dx + ez * q.dz; if (abs(al) > .8) continue; const f = o.fw ? abs(o.fw.x * q.dx + o.fw.z * q.dz) : 1, hw = (f * W + (1 - f) * L) / 2; if (abs(-ex * q.dz + ez * q.dx) < hw + V.s.W / 2 + (me ? .35 : .15)) e = min(e, i - this.s - V.s.L / 2 - (f * L + (1 - f) * W) / 2 - (me ? 1.6 : 2.4)); return; } };
    for (const c of C.traffic.L) bak(c, c.s?.L || 4.6, c.s?.W || 1.85); for (const g of C.ghosts.values()) bak(g.v, g.v.s.L, g.v.s.W); for (const o of D) if (o !== V) bak(o, o.s.L, o.s.W); const y = C.yaya(); if (y?.on) bak(y, .7, .7, 1); return e;
  }
  kare(dt, D) {
    const Y = this.Y, V = this.V, i = min(this.s | 0, Y.length - 2), t = this.s - i, a = Y[i], b = Y[i + 1]; if ((this.pt -= dt) < 0) { this.pt = .1; this.eng = this.engel(this.C, D); } let w = lerp(a.v, b.v, t); if (i >= Y.length - 2) w = min(w, sqrt(max(0, 2 * this.fr * (1 - t)))); if (this.eng < 1e8) w = min(w, sqrt(max(0, 2 * 3 * this.eng)));
    const ac = clamp(w - this.v, -5 * dt, 2.3 * dt), ak = ac / max(dt, 1e-4); this.v = max(0, this.v + ac); if (this.v < .25 && this.kalan > .12 && this.eng > .2) this.v = .25; this.eng -= this.v * dt; if (this.v < .3 && this.kalan > .3) this.bek += dt; this.s = min(Y.length - 1, this.s + this.v * dt); const yw = atan2(lerp(a.dx, b.dx, t), lerp(a.dz, b.dz, t)); this.yaw += clamp(wrapA(yw - this.yaw), -2 * dt * max(.4, this.v / 4), 2 * dt * max(.4, this.v / 4));
    V.steer = damp(V.steer || 0, clamp(atan(lerp(a.k, b.k, t) * (V.s.zr - V.s.zf)) * 1.15, -.5, .5), 8, dt); V.brkLight = ak < -.8 || this.v < .4; const x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); V.vel.x = sin(this.yaw) * this.v; V.vel.z = cos(this.yaw) * this.v; this.yun = damp(this.yun || 0, clamp(-ak * .006, -.02, .022), 5, dt); this.otur(x, z, this.yaw, dt, 0); return this.kalan < .06 && this.v < .3;
  }
  otur(x, z, yaw, dt, hemen) { // dört tekerin altındaki zemine göre yer, eğim ve askı
    const V = this.V, W = this.C.W, s = V.s, fx = sin(yaw), fz = cos(yaw), yr = V.pos.y - s.comY + 1.1; let on = 0, ar = 0, so = 0, sg = 0, zo = 0, za = 0; for (const w of V.wh) { const g = W.ground(x + fz * w.x + fx * w.z, z - fx * w.x + fz * w.z, yr); w.gy = g.y; w.surf = g.s; if (w.z > 0) { on += g.y / 2; zo = w.z; } else { ar += g.y / 2; za = w.z; } if (w.x > 0) so += g.y / 2; else sg += g.y / 2; }
    const ey = (on - ar) / (zo - za) + (this.yun || 0) * -1, yy = (so - sg) / (2 * s.tr), y0 = (on * -za + ar * zo) / (zo - za) + s.r - V.wh[0].hy + V.L0 - V.sag; if (hemen) { this.e = ey; this.r = yy; V.pos.y = y0; } else { this.e = damp(this.e, ey, 12, dt); this.r = damp(this.r, yy, 12, dt); V.pos.y = damp(V.pos.y, y0, 16, dt); } V.pos.x = x; V.pos.z = z;
    A3.set(fx, this.e, fz).normalize(); A1.set(fz, this.r, -fx).normalize(); A2.crossVectors(A3, A1).normalize(); A1.crossVectors(A2, A3).normalize(); QT.setFromRotationMatrix(M4.makeBasis(A1, A2, A3)); V.q = { x: QT.x, y: QT.y, z: QT.z, w: QT.w }; V.sync(); V.axes();
    for (const w of V.wh) { const h = V.pos.y + V.lf.y * w.x + V.fw.y * w.z + V.up.y * w.hy; w.len = clamp(h - w.gy - s.r, .02, V.L0); w.ang += (this.v || 0) * dt / s.r; w.sd = w.f ? V.steer || 0 : 0; w.on = true; w.slip = 0; }
  }
}

// ---------- vale: yürür, arabaya biner ----------
const KIYAFET = '011107010'; let IM = null; const insanYukle = () => IM ||= Promise.all([import('./insan.js'), import('./hareket.js'), import('./kapi.js').catch(() => null)]).then(([a, h, k]) => ({ Beden: a.Beden, H: h.Hareket, Kapi: k?.Kapi }));
class Sofor {
  constructor(C, I, kod) { this.C = C; const B = this.B = new I.Beden(C.scene, kod, 2); this.H = new I.H(B); B.gor(false); this.yol = []; this.x = this.z = this.y = this.a = 0; this.v = 0; this.S = { v: 0, on: 1, vy: 0, don: 0, st: 0, iv: 0, vx: 0, vz: 0, kt: 0, bx: 0, by: 0, yuk: .13 }; this.hazir = 0; const ok = () => { this.hazir = 1; }; this.soz = Promise.resolve(B.soz).then(() => C.halk()?.derle?.(B.g)).then(ok, ok); this.zem = (lx, lz) => { const c = cos(this.a), s = sin(this.a); return this.zemin(this.x + lx * c + lz * s, this.z - lx * s + lz * c) - this.yy; }; }
  zemin(x, z) { return this.C.W.ground(x, z, this.y + .8).y; }
  koy(x, z, a, y) { this.x = x; this.z = z; this.a = a; this.y = y; this.y = this.yy = this.zemin(x, z); this.v = 0; this.H.sifirla?.(); this.gor = 1; }
  git(yol, hiz, son) { this.yol = yol; this.hiz = hiz; this.son = son; }
  gizle() { this.gor = 0; this.B.gor(false); this.yol = []; }
  sil() { this.gizle(); this.soz.then(() => this.B.sil()); } // gölgelendirici derlenirken silinen malzeme hata verir: bitmesini bekler
  kare(dt) {
    if (!this.gor || !this.hazir) return; const S = this.S, x0 = this.x, z0 = this.z, a0 = this.a, h = this.yol[0]; if (h) { const dx = h.x - this.x, dz = h.z - this.z, d = hypot(dx, dz), f = wrapA(atan2(dx, dz) - this.a); this.a += clamp(f, -5 * dt, 5 * dt); const st = min(d, this.hiz * min(1, max(.12, cos(f)) * 1.1) * dt); if (d > .02) { this.x += dx / d * st; this.z += dz / d * st; } if (d < st + (this.yol.length > 1 ? .25 : .05)) { this.yol.shift(); if (!this.yol.length) { const s = this.son; this.son = null; s?.(); if (!this.gor) return; } } } else if (this.bak) { const f = wrapA(atan2(this.bak.x - this.x, this.bak.z - this.z) - this.a); if (abs(f) > .3) this.a += clamp(f, -2.4 * dt, 2.4 * dt); }
    const g = this.B.g; if (!g.visible) this.B.gor(true); const vx = (this.x - x0) / dt, vz = (this.z - z0) / dt, v = min(4, hypot(vx, vz)), c = cos(this.a), s = sin(this.a); this.y = this.zemin(this.x, this.z); this.yy = damp(this.yy, this.y, 14, dt); g.position.set(this.x, this.yy, this.z); g.rotation.y = this.a; S.iv = damp(S.iv, clamp((v - S.v) / max(dt, .004), -4, 4), 6, dt); S.v = v; S.don = wrapA(this.a - a0) / dt; S.vx = vx * c - vz * s; S.vz = vx * s + vz * c; const p = this.C.cam.position, d = hypot(p.x - this.x, p.z - this.z); this.H.basit = d > 16 ? 1 : 0; this.H.poz(dt, S, d < 16 ? this.zem : null); g.castShadow = d < 40;
  }
}
const yerel = (V, u, v) => ({ x: V.pos.x + V.fw.x * u + V.fw.z * v, z: V.pos.z + V.fw.z * u - V.fw.x * v }); // u ileri, v sola
const icte = (V, p) => { const dx = p.x - V.pos.x, dz = p.z - V.pos.z, l = hypot(V.fw.x, V.fw.z) || 1, fx = V.fw.x / l, fz = V.fw.z / l; return [dx * fx + dz * fz, dx * fz - dz * fx]; };
function dolan(yol, L) { // arabaların içinden geçmeden: gerekirse burnundan ya da arkasından
  for (const V of L) { const u = V.s.L / 2 + .45, v = V.s.W / 2 + .4; for (let i = 0; i < yol.length - 1; i++) { const a = icte(V, yol[i]), b = icte(V, yol[i + 1]); let t0 = 0, t1 = 1; for (const [k, h] of [[0, u - .06], [1, v - .06]]) { const d = b[k] - a[k]; if (abs(d) < 1e-6) { if (abs(a[k]) > h) t1 = -1; continue; } let p = (-h - a[k]) / d, q = (h - a[k]) / d; if (p > q) [p, q] = [q, p]; t0 = max(t0, p); t1 = min(t1, q); } if (t0 >= t1 || t1 <= 0 || t0 >= 1) continue; const e = abs(u - a[0]) + abs(u - b[0]) < abs(u + a[0]) + abs(u + b[0]) ? u : -u, sa = a[1] >= 0 ? v : -v, sb = b[1] >= 0 ? v : -v, ek = []; if (abs(a[0]) < u - .02) ek.push(yerel(V, e, sa)); if (sa !== sb || abs(a[0]) >= u - .02) ek.push(yerel(V, e, sb)); yol.splice(i + 1, 0, ...ek); i += ek.length; } } return yol;
}

// ---------- iş ----------
const KUT = new THREE.Frustum(), KM = new THREE.Matrix4(), KU = new THREE.Sphere(); let J = null, kur = 0;
const goruluyor = (C, x, y, z, r = 3) => { KUT.setFromProjectionMatrix(KM.multiplyMatrices(C.cam.projectionMatrix, C.cam.matrixWorldInverse)); KU.center.set(x, y, z); KU.radius = r; return KUT.intersectsSphere(KU); };
const kmYaz = m => m < 995 ? `${max(10, round(m / 10) * 10)} m` : (m / 1000).toFixed(1).replace('.', ',') + ' km', ben = C => C.yaya()?.on ? C.yaya() : C.P;
const kopya = (C, id) => { const SV = C.SV, v = new CarView(id, SV.col[id], 0, SV.plate); try { giydir(v, id, SV.mod[id], SV.par[id], SV.ses[id]); } catch (e) { console.warn('vale giydirme', e.message); } if (C.LED[SV.led]) v.setLed(C.LED[SV.led][1]); return v; };
const ozellik = (C, id) => { try { return modSpec(id, SPECS[id], C.SV.mod[id]) || SPECS[id]; } catch { return SPECS[id]; } };
function yanas(C, W2, geri) { // oyuncunun yanındaki kaldırım: { P, i } yol izi ve duracağı metre
  const M = C.ms(), p = ben(C).pos, n = M.kenar(p.x, p.z); if (!n) return null; const v = n.hw - 1.28, a = { ex: n.x + n.fz * v, ez: n.z - n.fx * v, fx: n.fx, fz: n.fz, y: n.y }, d = hypot(n.x - p.x, n.z - p.z); if (d > 120) return { uzak: d }; const I = yolIzi(C.W, a, geri, 34); if (!I) return { uzak: d };
  const { P, i0 } = I, W = C.W, yur = C.yaya()?.on, pk = VALE.ayni ? null : parkta(P, C.P); let en = null, eb = 1e9; for (const u of [0, 5, -5, 9, -9, 13, -13, 17, -17, 22, 28]) {
    const i = i0 + u; if (i < 6 || i >= P.length - 1) continue; const q = P[i], o = q.hw - W2 - .34, x = q.x - q.dz * o, z = q.z + q.dx * o, N = { x, z }; let c = uz(N, p) + abs(u) * .2; if (c > eb || uz(N, p) < (yur ? 2.4 : 6.8)) continue; if (uz(N, C.P.pos) < (yur && VALE.ayni ? 0 : 5.6)) continue;
    let bos = 1; for (const k of [-1.7, 0, 1.7]) if (!M.bos(x + q.dx * k, z + q.dz * k, q.y, .95)) bos = 0; if (!bos || C.traffic.L.some(t => t.v < 1 && uz(t.pos, N) < 5.4) || [...C.ghosts.values()].some(g => uz(g.v.pos, N) < 5.4)) continue; if (W.izmit) for (const k of [-3.5, 0, 3.5]) if (W.roadDist(x - q.dz * (W2 + 1) + q.dx * k, z + q.dx * (W2 + 1) + q.dz * k) < 0) c += 7; if (pk && i > pk.i && i < pk.i + 19) c += 14; if (abs(P[min(P.length - 1, i + 4)].dx * q.dz - P[min(P.length - 1, i + 4)].dz * q.dx) > .3) c += 9; if (c < eb) { eb = c; en = { P, i, o, pk }; }
  } return en || { uzak: d, dolu: 1 };
}
function parSar(C) { // trafik gelen arabayı ve valenin sürdüğünü de görsün
  const T = C.traffic, var_ = Object.hasOwn(T, 'update'), u = T.update; T.update = function (dt, p, f, par, ...r) { if (J) for (const o of [J.V, J.E?.V]) o && par.push(o); return u.call(this, dt, p, f, par, ...r); }; return () => { if (var_) T.update = u; else delete T.update; };
}
export const VALE = {
  ayni: 0, get id() { return J && J.hal !== 'git' ? J.id : ''; }, get hal() { return J?.hal || ''; }, get kalan() { return J?.V ? round(uz(J.V.pos, ben(KAR.C).pos)) : 0; },
  cagir(id) {
    const C = KAR.C, y = C.yaya(), yur = !!y?.on; if (!KAR.var(id)) return { ok: 0, neden: 'Bu araba sende yok' }; const m = KAR.mesgul(); if (m) return { ok: 0, neden: m }; if (yur && y.is || !yur && y?.is) return { ok: 0, neden: 'Birazdan yeniden dene' };
    if (J && J.hal !== 'git') return { ok: 0, neden: J.id === id ? 'Vale zaten yolda' : 'Vale şu an başka arabanı getiriyor' }; if (J) this._temizle();
    this.ayni = 0; if (C.SV.car === id) { if (!yur) return { ok: 0, neden: 'Zaten bu arabadasın' }; const d = uz(C.P.pos, y.pos); if (d < 60) return { ok: 0, yakin: 1, neden: d < 12 ? 'Araban yanında' : `Araban ${kmYaz(d)} ötede` }; this.ayni = 1; }
    if (!yur && C.P.speed > 3) return { ok: 0, neden: 'Önce kenara çekip dur' }; const S = ozellik(C, id), Y = yanas(C, S.W / 2, 128);
    if (!Y?.P || Y.i < 24) { if (!yur) return { ok: 0, neden: Y?.dolu ? 'Burada yanaşacak yer yok, biraz ilerle' : 'Yola yaklaşıp yeniden dene' }; const q = Y?.P ? null : KAR.yakinYer(); if (!Y?.P && !q) return { ok: 0, neden: 'Yakında yol yok' }; const r = Y?.P ? (() => { const p = Y.P[Y.i]; return { x: p.x - p.dz * Y.o, z: p.z + p.dx * Y.o, yaw: atan2(p.dx, p.dz), y: p.y + .5 }; })() : q; KAR.cagir(id, r); const u = uz(r, y.pos); if (u > 45) C.hedef(r.x, r.z, SPECS[id].name); return { ok: 1, uzak: u }; }
    J = { id, S, P: Y.P, i: Y.i, o: Y.o, pk: Y.pk, hal: 'hazir', t: 0, yer: { ...y?.pos && yur ? y.pos : C.P.pos }, yur, ayni: this.ayni, D: [C.P], T: [] }; if (!kur) { kur = 1; KAR.kanca('kare', dt => this.kare(dt)); KAR.koy('vale', this); } J.parBit = parSar(C); insanYukle().then(I => { if (J) J.I = I; }, e => { console.warn('vale figürü', e.message); if (J) J.I = {}; }); return { ok: 1, sn: round(min(Y.i, 118) / 9 + 4) };
  },
  birak(not) { if (!J) return; const id = J.id, git = J.hal === 'git'; this._temizle(); if (!git && not !== '') KAR.C.toast(not || `${SPECS[id].name} garajında`, 3); },
  _temizle() { const j = J; J = null; if (!j) return; j.parBit?.(); if (j.gizli) this._gizle(j, 0); j.kp?.sil(); j.view?.dispose(); j.Eg?.v?.dispose(); j.E?.view.dispose(); j.F?.sil(); },
  _gizle(j, v) { const w = KAR.C.view(); if (v) { j.gizli = w; w.g.visible = w.sh.visible = false; } else { if (j.gizli === w) w.g.visible = w.sh.visible = true; j.gizli = null; } }, // aynı araba çağrıldı: eski yerindeki görünmesin
  sonra(sn, f) { J?.T.push([J.t + sn, f]); },
  // ---------- her kare ----------
  kare(dt) {
    const j = J, C = KAR.C; if (!j) return; j.t += dt; dt = min(dt, .1); const y = C.yaya(), yur = !!y?.on, p = ben(C).pos;
    if (j.hal !== 'git') { if (C.race.on || C.ms()?.on || C.gorev()?.on || !KAR.var(j.id)) return this.birak(); if (hypot(p.x - j.yer.x, p.z - j.yer.z) > (yur ? 190 : 140)) return this.birak(`Uzaklaştın, vale ${SPECS[j.id].name} ile garaja döndü`); if (j.t > 150 && j.hal !== 'bekle') return this.birak(); }
    for (let i = j.T.length - 1; i >= 0; i--) if (j.t >= j.T[i][0]) { const f = j.T[i][1]; j.T.splice(i, 1); f(); if (J !== j) return; }
    this['_' + j.hal]?.(j, dt, C); if (J !== j) return; j.F?.kare(dt);
    for (const o of [j.V && j.view?.g.visible ? j : null, j.E]) if (o) { // görüntüdeki arabalar katı: içinden geçilmez
      const V = o.V; o.view.update(V, 1, C.W); if (yur && !y.is) { const [u, v] = icte(V, y.pos), a = V.s.L / 2 + .28 - abs(u), b = V.s.W / 2 + .28 - abs(v); if (a > 0 && b > 0 && abs(y.pos.y - (V.pos.y - V.s.comY)) < 1.6) { const l = b < a ? yerel(V, u, (v < 0 ? -1 : 1) * (V.s.W / 2 + .28)) : yerel(V, (u < 0 ? -1 : 1) * (V.s.L / 2 + .28), v); y.pos.x = l.x; y.pos.z = l.z; } }
      else if (!yur && !(j.gizli)) { const k = { x: V.pos.x, y: V.pos.y, z: V.pos.z }, vx = V.vel.x, vz = V.vel.z; carVsCar(C.P, V); Object.assign(V.pos, k); V.vel.x = vx; V.vel.z = vz; V.av.x = V.av.y = V.av.z = 0; V.sync(); }
    }
  },
  _hazir(j, dt, C) { // model adım adım kurulur, sonra yola çıkar
    if (!modelHazir(j.id, C.R) || !j.I) return; if (!j.view) { j.view = kopya(C, j.id); j.view.g.visible = j.view.sh.visible = false; if (j.I.Beden) try { j.F = new Sofor(C, j.I, C.halk()?.kodlar?.[0] || KIYAFET); } catch (e) { console.warn('vale figürü', e.message); j.F = null; } return; }
    if (j.I.Kapi && !j.kes) { const M = j.view.M; if (!M.suruc0) { C.yaya()?.surucuG?.(M); return; } if (j.I.Kapi.hazirla(M, 1)) return; j.kes = 1; }
    const { P, i } = j; let b = max(0, i - 118); const gor = k => goruluyor(C, P[k].x, P[k].y + 1, P[k].z) && uz(P[k], C.cam.position) < 90; if (gor(b)) for (const k of [i - 60, i - 80, i - 100]) if (k > b && !gor(k)) { b = k; break; } // görüş dışında yola çıksın
    const L = P.slice(b, i + 1), n = L.length - 1, o = j.o, pk = j.pk && { ...j.pk, i: j.pk.i - b }; j.V = new Vehicle(C.W, j.S); C.scene.add(j.view.g, j.view.sh); j.sur = new Surus(C, j.V, j.view, L, engelden((k, p) => lerp(seritten(p), o, smooth(n - 24, n - 7, k)), pk, j.S.W / 2), min(12.5, 6 + L[0].hw * 1.6)).bas(9); j.view.g.visible = j.view.sh.visible = true; if (j.ayni) this._gizle(j, 1); j.hal = 'gel';
  },
  _gel(j, dt, C) {
    const s = j.sur; let son = s.kare(dt, j.D); j.V.lt = s.kalan < 34 ? 8 : 0; const u = uz(j.V.pos, ben(C).pos); if (s.bek > 4.5 && (u < 45 || s.bek > 14)) son = true; /* önü kapalı kaldı: arabayı orada bırakır */ if (son) { j.hal = 'in'; j.t0 = j.t; j.V.lt = 12; s.v = 0; j.V.vel.x = j.V.vel.z = 0; return; }
  },
  _in(j, dt, C) { // kapı açılır, vale iner
    const t = j.t - j.t0, V = j.V, F = j.F; V.brkLight = t < .8; if (t < .6) return; if (!j.kap) { j.kap = 1; C.yaya()?.surKoy?.(j.view); if (j.kes) try { j.kp = new j.I.Kapi(j.view, 1); } catch (e) { console.warn('vale kapısı', e.message); } this._ses(0, V); }
    const a = smooth(.6, 1.15, t), kp = 1 - smooth(2.35, 2.75, t); j.kp?.ac(a * kp); if (t > .95 && !j.indi) { j.indi = 1; const q = yerel(V, .1, V.s.W / 2 + .18), r = yerel(V, -.05, V.s.W / 2 + .95); if (F) { F.koy(q.x, q.z, atan2(r.x - q.x, r.z - q.z), V.pos.y - V.s.comY); F.git([r], 1.15); } }
    if (t > 1.7 && !j.Eg) j.Eg = this._eski(j, C); /* eski arabanın görüntüsü önceden kurulur: el değiştirirken takılma olmasın */ if (t > 2.72 && !j.kapandi) { j.kapandi = 1; this._ses(1, V); j.kp?.sil(); j.kp = null; }
    if (t < 3) return; if (C.yaya()?.on && !C.yaya().is) return this._tak(j, C); j.hal = 'bekle'; j.tb = j.t; if (F) { const k = yerel(V, V.s.L / 2 - .6, -V.s.W / 2 - 1); F.git(dolan([{ x: F.x, z: F.z }, k], [V]).slice(1), 1.4, () => { F.bak = C.P.pos; }); } C.toast(`${SPECS[j.id].name} hazır. İnince anahtar senin`, 4.5); C.snd.ding();
  },
  _bekle(j, dt, C) { const y = C.yaya(); j.V.lt = 12; if (y?.on && !y.is) this._tak(j, C); }, // oyuncu eski arabasından inene kadar
  _tak(j, C) { // el değiştirme: aynı karede görüntü gider, gerçek araba aynı yere gelir
    const V = j.V, P = C.P, es = C.SV.car, y = C.yaya(), yaw = j.sur.yaw, d = uz(P.pos, y.pos); let E = null, G = j.Eg; j.Eg = null; if (G && G.id !== es) { G.v?.dispose(); G = this._eski(j, C); } if (G?.v && d < 170) try { const v = G.v, K = new Vehicle(C.W, P.s); for (const k of ['pos', 'vel']) Object.assign(K[k], P[k]); K.q = { ...P.q }; K.wh.forEach((w, i) => { w.len = P.wh[i].len; w.ang = P.wh[i].ang; }); K.dirt = P.dirt; K.dust = P.dust; K.sync(); K.axes(); v.g.visible = v.sh.visible = true; E = { id: es, V: K, view: v }; } catch (e) { console.warn('vale: eski araba', e.message); E = null; }
    if (j.gizli) this._gizle(j, 0); KAR.cagir(j.id, { x: V.pos.x, z: V.pos.z, yaw, y: V.pos.y - V.s.comY + .5 }).then(r => { if (!r.ok) C.toast(r.neden, 3); }); if (C.SV.car !== j.id) { E?.view.dispose(); return this.birak(''); }
    Object.assign(P.pos, V.pos); P.q = { ...V.q }; P.wh.forEach((w, i) => { w.len = V.wh[i].len; w.cmp = max(0, P.L0 - w.len); w.ang = V.wh[i].ang; }); P.sync(); P.axes(); P.lt = 0; j.view.dispose(); j.view = null; j.V = null; j.E = E; j.hal = 'git'; j.tg = j.t; C.toast(`${SPECS[j.id].name} geldi`, 2.6); C.snd.ding();
    const F = j.F; if (!F) return; F.bak = null; const bas = { x: F.x, z: F.z }, git = () => { const f = P.fw, k = -P.s.W / 2 - 1.3, a = yerel(P, -P.s.L / 2 - 1.2, k); F.git(dolan([bas, a, { x: a.x - f.x * 34, z: a.z - f.z * 34 }], [P]).slice(1), 1.45, () => F.gizle()); };
    if (!E || uz(E.V.pos, bas) > 60) return git(); const I = this._cikis(C, E); if (!I) return git(); E.iz = I; const kp = yerel(E.V, .1, E.V.s.W / 2 + .5), m = uz(kp, bas); F.git(dolan([bas, kp], [P, E.V]).slice(1), m > 14 ? 2.9 : 1.6, () => { F.a = atan2(E.V.pos.x - F.x, E.V.pos.z - F.z); this._ses(0, E.V); this.sonra(.35, () => { F.gizle(); this._ses(1, E.V); }); this.sonra(1, () => { if (!E.iz || J !== j) return; const w = E.view, M = w.M, o = w.b.children.find(q => q.geometry === M.suruc0); if (o && M.suruc0 !== M.trim) o.geometry = M.trim; E.sur = new Surus(C, E.V, w, E.iz.P, E.iz.off, 12).bas(0); }); });
  },
  _eski(j, C) { const id = C.SV.car; if (j.ayni || id === j.id) return { id }; try { const v = kopya(C, id); C.yaya()?.surKoy?.(v); v.g.visible = v.sh.visible = false; C.scene.add(v.g, v.sh); return { id, v }; } catch (e) { console.warn('vale: eski araba', e.message); return { id }; } },
  _cikis(C, E) { // eski arabanın durduğu yerden yola çıkış
    const V = E.V, l = hypot(V.fw.x, V.fw.z) || 1, f = { fx: V.fw.x / l, fz: V.fw.z / l }, M = C.ms(), W = C.W; let a = null; if (W.izmit) { const r = W.nearSeg(V.pos.x, V.pos.z, q => W.C[q] <= 7 && W.K[q] !== 2 && (W.S[q * ST + 2] * f.fx + W.S[q * ST + 3] * f.fz) * sqrt(W.S[q * ST + 4]) * (W.d.ways[W.sw[q]].one ? 1 : Math.sign(W.S[q * ST + 2] * f.fx + W.S[q * ST + 3] * f.fz)) > .86, 24); if (!r) return null; const o = r.q * ST; a = { ex: W.S[o] + W.S[o + 2] * r.t, ez: W.S[o + 1] + W.S[o + 3] * r.t, y: V.pos.y, ...f }; } else { const n = M.kenar(V.pos.x, V.pos.z); if (!n) return null; const v = n.hw - 1.28, s = n.fx * f.fx + n.fz * f.fz; if (abs(s) < .86) return null; a = { ex: n.x + n.fz * v, ez: n.z - n.fx * v, y: n.y, fx: n.fx * Math.sign(s), fz: n.fz * Math.sign(s) }; }
    const I = yolIzi(W, a, 4, 150); if (!I || I.P.length - I.i0 < 45) return null; const P = I.P.slice(I.i0), p = P[0], o0 = -(V.pos.x - p.x) * p.dz + (V.pos.z - p.z) * p.dx; if (abs(o0) > p.hw + 1.6) return null; const pk = parkta(P, C.P); return { P, off: engelden((k, q) => lerp(o0, seritten(q), smooth(2, 20, k)), pk && pk.i > 5 ? pk : null, V.s.W / 2) };
  },
  _git(j, dt, C) { // vale eski arabayı götürür ya da yürür gider; görüş dışında silinir
    const E = j.E, F = j.F, p = ben(C).pos; if (E?.sur) { const b = E.sur.kare(dt, [C.P]); E.V.lt = E.sur.s < 16 ? 4 : 0; const d = uz(E.V.pos, p); if (b || d > 130 || d > 55 && !goruluyor(C, E.V.pos.x, E.V.pos.y, E.V.pos.z) || E.sur.bek > 14) { E.view.dispose(); j.E = null; } }
    else if (E) { const d = uz(E.V.pos, p); if ((!E.iz || j.t - j.tg > 40) && (d > 120 || !goruluyor(C, E.V.pos.x, E.V.pos.y, E.V.pos.z) || j.t - j.tg > 45)) { E.view.dispose(); j.E = null; } }
    if (F?.gor && !E && (uz(F, p) > 70 || j.t - j.tg > 6 && !goruluyor(C, F.x, F.y + 1, F.z, 1.2) || j.t - j.tg > 40)) F.gizle(); if (!j.E && !F?.gor) this._temizle();
  },
  _ses(kapat, V) { const C = KAR.C; if (uz(V.pos, ben(C).pos) < 30) C.ms()?.kapiSes?.(kapat); },
};
