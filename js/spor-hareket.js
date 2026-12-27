/* SPOR HAREKETLERİ: Hareket.EK ek pozu (js/hareket.js) ve eldeki halter, dambıl. Kendi oyuncun ve arkadaşların aynı tabloyu kullanır.
   const q = SH.durum()                         bir kişinin çalışma durumu; S.sp = q (hareket.js'in s nesnesi)
   SH.sec(q, nokta, kg) / SH.sec(q, null)       alete geç / bırak. nokta: spor-yer.js kaydı { tur, yuk }
   SH.kare(q, dt)                               geçiş ağırlığı. q.p tekrar evresi: 0 üstte (kol açık, ayakta, çene barda), 1 altta; q.hz koşu hızı m/sn, q.pt pedal turu
   SH.sar(H, () => q)                           Hareket nesnesini bir kez sarar: ek poz + eldeki ağırlık + koşu bandı
   Yerler gövde ekseninde metre: +x kişinin SOLU, +z önü. Kişi aletin GIRIS kadar önünde durur, kalça geriye oturur; böylece ayak kaymaz. */
import * as THREE from '../lib/three.module.min.js';
const { sin, cos, PI, min, max, abs, exp, hypot, round } = Math, kar = (a, b, t) => a + (b - a) * t, yum = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const GIRIS = { sehpa: .47, egimli: .4, press: .4, lat: .38, mekik: .42, bisiklet: 0 }; // kalça noktasının bu kadar önünde durulur
export const HAREKET = { sehpa: 'Göğüs presi', egimli: 'Eğimli pres', squat: 'Squat', press: 'Bacak presi', barfiks: 'Barfiks', lat: 'Sırta çekiş', kablo: 'Kablo çapraz', dambil: 'Dambıl kol', mekik: 'Mekik', kosu: 'Koşu bandı', bisiklet: 'Bisiklet' };
const TUT = .088; // bilekten avuç ortasına
const T3 = { x: 0, y: 0, z: 0 }; const cevir = (q, v) => { const { x, y, z, w } = q, a = 2 * (y * v.z - z * v.y), b = 2 * (z * v.x - x * v.z), c = 2 * (x * v.y - y * v.x), X = v.x + w * a + y * c - z * b, Y = v.y + w * b + z * a - x * c, Z = v.z + w * c + x * b - y * a; v.x = X; v.y = Y; v.z = Z; };
const govdede = (b, n, x, y, z) => { T3.x = x; T3.y = y; T3.z = z; for (let i = n; i > 0; i--) { cevir(b[i].quaternion, T3); T3.x += b[i].position.x; T3.y += b[i].position.y; T3.z += b[i].position.z; } cevir(b[0].quaternion, T3); T3.x += b[0].position.x; T3.y += b[0].position.y; T3.z += b[0].position.z; return T3; }; // 0..5 zincirindeki kemiğe bağlı nokta (geçen karenin duruşu)
const KOL = [[9, 8, 7, 6, 3, 2, 1], [16, 15, 14, 13, 3, 2, 1]], elNok = (b, i, y) => { T3.x = 0; T3.y = y; T3.z = 0; for (const n of KOL[i]) { cevir(b[n].quaternion, T3); T3.x += b[n].position.x; T3.y += b[n].position.y; T3.z += b[n].position.z; } cevir(b[0].quaternion, T3); T3.x += b[0].position.x; T3.y += b[0].position.y; T3.z += b[0].position.z; return T3; };
// aletin oynayan parçası (salon: R.hareket(id, u)). Sırta çekişte çubuk elin yetiştiği yerden göğse iner
const latP = u => 1 - .58 * u;
// ---------- poz ----------
export function sporPoz(H, s, dt, X) {
  const q = s.sp; if (!q || !(q.w > .002) || !q.tur) return; const w = q.w, tur = q.tur, k = X.kS || 1, O = H.o, ol = q.ol || 1, yb = q.yuk / ol, p = q.p, e = X.ekle, on = GIRIS[tur] || 0, g1 = on ? yum(0, .62, w) : yum(0, 1, w), g2 = on ? yum(.3, 1, w) : g1;
  if (tur === 'kosu') { X.hiz = 1.4; X.w0 *= 1 - w; X.w1 *= 1 - w; return; } // koşu: hareket.js'in kendi koşusu, yer kaymaz (sar içinde)
  const sy = O[4] + O[7] + O[10] + O[19] + O[22], sx = O[18] + O[21], AL = H.LK[0][0] + H.LK[0][1], A1 = H.LK[0][0], A2 = H.LK[0][1], nf = q.nf, tit = q.tit || 0, ti = tit ? sin(nf * 47) * .006 * tit : 0;
  X.kp = max(X.kp || 0, g1); X.ref = kar(X.ref, 1, g1); X.hiz = kar(.32, 2.2, q.otu); const D = q.yon; let cub = 0; // cub: el çubuğu avucun ortasında tutar (bilek payı geçen karenin el yönünden)
  let hy = .955 * k, hz = 0, eg = 0, bl = 0, gs = 0, bs = 0, kaf = 0, x0 = .24, y0 = .95, z0 = .1, dx = .6, dy = -.75, dz = -.3, kur = .92, wE = g2, ax = .15 * k, ay = 0, az = 0, aa = .2, at = 0, ax1 = 0, tek = 0, z1 = 0, y1 = 0; // el (sol) aynalanır
  if (tur === 'sehpa' || tur === 'egimli') {
    const E = tur === 'egimli' ? -.92 : -PI / 2, sE = sin(E), cE = cos(E); hy = yb + (tur === 'egimli' ? .1 : .115) * k; hz = -on; eg = E; bl = tur === 'egimli' ? 0 : -.04; const sz = .02, oy = hy + sy * cE - sz * sE, oz = hz + sy * sE + sz * cE; // omuz eklemi
    const ust = AL * .955 + TUT, gy = oy + ust, gz = oz + .02, ay_ = oy + (tur === 'egimli' ? .13 : .15) * k, az_ = oz + (tur === 'egimli' ? .19 : .15) * k, u = p; // alt: çubuk göğse değer
    q.by = kar(gy, ay_, u) + ti; q.bz = kar(gz, az_, yum(0, 1, u)); const r = 1 - q.al; if (r > .001) { q.by = kar(q.by, tur === 'egimli' ? gy - .02 : yb + .72, r); q.bz = kar(q.bz, -on - (tur === 'egimli' ? .52 : .55), r); } q.bx = 0;
    x0 = sx + .17 * k; y0 = q.by; z0 = q.bz; cub = 1; dx = .55; dy = -.84; dz = .1; ax = .25 * k; az = -on + .42 * k; aa = .3; kaf = tur === 'egimli' ? .12 : -.06;
  } else if (tur === 'squat') {
    const u = p; hy = kar(.95, .53, u) * k + ti; hz = kar(-.02, -.19, u) * k; eg = kar(.07, .66, u); bl = kar(.03, -.1, u); gs = kar(0, -.06, u); kaf = kar(-.04, -.38, u); ax = .19 * k; aa = .38; az = .02;
    const v = govdede(H.b, 3, 0, .115 * k, -.09 * k); q.bx = v.x; q.by = v.y; q.bz = v.z; x0 = v.x + .47 * k; y0 = v.y; z0 = v.z; ax1 = v.x - .47 * k; y1 = v.y; z1 = v.z; cub = 1; dx = .3; dy = -.85; dz = -.35; tek = 1; wE = w; // çubuk omuzların arkasında, hep yatay
  } else if (tur === 'barfiks') {
    const u = p, sal = sin(nf * 1.7) * .012, gx = .33 * k, yl = AL * .975, dk = Math.sqrt(max(.01, yl * yl - (gx - sx) ** 2)); hy = kar(yb - .15 * k, yb - TUT - dk, u) - sy + ti; hz = kar(-.13, -.02, u) * k + sal; eg = kar(-.16, -.02, u) + sal; bl = -.05; gs = kar(-.12, 0, u); kaf = kar(-.2, -.12, u); x0 = gx; y0 = yb; z0 = 0; cub = 1; dx = .75; dy = -.6; dz = -.1; ax = .07 * k; ay = hy - .74 * k; az = hz - .3 * k; at = 1.1; aa = 0; kur = 1;
  } else if (tur === 'dambil') {
    const L = H.b, u = p, th = kar(2.36, .14, u) + ti * 2; hy = (.95 - .006 * (1 - u)) * k; eg = kar(-.05, .03, u); bl = kar(-.05, 0, u); hz = 0; const v = govdede(L, 3, sx + .035 * k, O[19] + O[22] - A1 * .985, .05 * k); x0 = v.x; y0 = v.y - cos(th) * A2; z0 = v.z + sin(th) * A2; dx = .05; dy = -.35; dz = -1; ax = .15 * k; aa = .22; kur = .95; wE = w;
  } else if (tur === 'kablo') {
    const u = p, oy = hy + sy; hy = .925 * k; eg = .16; hz = -.03; x0 = kar(.07, .6, u) * k; y0 = kar(oy - .3 * k, oy + .1 * k, u); z0 = kar(.45, .16, u) * k; dx = 1; dy = .1; dz = -.3; ax = .1 * k; az = .16 * k; tek = 2; aa = .1; kur = .95;
  } else if (tur === 'mekik') {
    const u = p; hy = yb + .1 * k; hz = -on; eg = kar(-.55, -1.5, u) + ti; bl = kar(.34, .06, u); gs = kar(.34, .03, u); kaf = kar(.16, .2, u); ax = .13 * k; az = -on + .47 * k; ay = yb; aa = .08; const v = govdede(H.b, 3, -.07 * k, .06 * k, .175 * k); x0 = v.x; y0 = v.y; z0 = v.z; dx = .5; dy = -.8; dz = .5; kur = .35; const v2 = govdede(H.b, 3, .07 * k, .035 * k, .205 * k); ax1 = v2.x; y1 = v2.y; z1 = v2.z; tek = 1;
  } else if (tur === 'lat') {
    const u = p; hy = yb + .1 * k; hz = -on; eg = kar(-.44, -.1, u); x0 = .49 / ol; y0 = (1.76 - .66 * latP(u)) / ol; z0 = -on + .02; dx = .5; dy = -.85; dz = -.2; ax = .2 * k; az = -on + .42 * k; aa = .15; kaf = kar(-.12, -.18, u); kur = 1; q.bx = 0; q.by = y0; q.bz = z0; cub = 1;
  } else if (tur === 'press') {
    const u = p, a = .62, L = (H.L[0][0] + H.L[0][1]); hy = yb + .1 * k; const d = Math.min(.985 * L, (1.657 / ol - hy) / 1.395), g = .22 * u / ol; /* ayak plakanın önünde, onunla birlikte 45 derece iner (spor-ic.js hareket) */ hz = -on; eg = -.95; bl = .1; ax = .15 * k; ay = hy + sin(a) * d - .02 - g; az = -on + cos(a) * d - g; at = -.75; aa = .1; x0 = .3 * k; y0 = yb + .06; z0 = -on + .04; dx = .5; dy = -.4; dz = -.8; kur = .9; kaf = .25;
  } else if (tur === 'bisiklet') {
    const f = q.pt * PI * 2; hy = yb + .1 * k; hz = -.02; eg = .5; bl = .12; gs = .06; kaf = -.42; x0 = .2 * k; y0 = yb + .2; z0 = .58 * k; dx = .5; dy = -.8; dz = -.2; ax = .1; const by = yb - .72 * k, bz = .2; ay = by + .165 * cos(f); az = bz + .165 * sin(f); at = .12 + .25 * sin(f); q.a2y = by - .165 * cos(f); q.a2z = bz - .165 * sin(f); q.a2t = .12 - .25 * sin(f); aa = .03; kur = .9;
  }
  X.kx = kar(X.kx, 0, g1); X.ky = kar(X.ky, hy, g1); X.kz = kar(X.kz, hz, g1); const n = q.nfs || 0; e(0, eg * g2, 0, 0); e(1, bl * g2, 0, 0); e(2, gs * g2 + .018 * n * g2, 0, 0); e(4, kaf * .45 * g2, 0, 0); e(5, kaf * .55 * g2, 0, 0);
  if (tur === 'squat' || tur === 'dambil' || tur === 'kablo') { e(6, 0, 0, .012 * n * g2); e(10, 0, 0, -.012 * n * g2); }
  for (let i = 0; i < 2; i++) { const j = i ? -1 : 1; let Z = az, Y = ay, T = at; if (tek === 2) Z = i ? -az : az; if (tur === 'barfiks' && i) { Z -= .05; Y += .03; } if (tur === 'bisiklet' && i) { Y = q.a2y; Z = q.a2z; T = q.a2t; } X.ayak(i, ax * j, Y, Z, aa * j, T, tur === 'barfiks' ? w : g1); }
  X.w0 = kar(X.w0, 1, wE); X.w1 = kar(X.w1, 1, wE); X.x0 = x0; X.y0 = y0; X.z0 = z0; if (tek === 1) { X.x1 = ax1; X.y1 = y1; X.z1 = z1; } else { X.x1 = -x0; X.y1 = y0; X.z1 = z0; } if (cub) { X.x0 -= D[0]; X.y0 -= D[1]; X.z0 -= D[2]; X.x1 -= D[3]; X.y1 -= D[4]; X.z1 -= D[5]; } X.kur = kar(X.kur, kur, g2); X.kuR = kar(X.kuR, kur, g2);
  X.d0[0] = kar(X.d0[0], dx, g2); X.d0[1] = kar(X.d0[1], dy, g2); X.d0[2] = kar(X.d0[2], dz, g2); X.d1[0] = kar(X.d1[0], -dx, g2); X.d1[1] = kar(X.d1[1], dy, g2); X.d1[2] = kar(X.d1[2], dz, g2);
}
// ---------- eldeki ağırlıklar (salon ajanı R.esya vermezse) ----------
let ML = null; const mal = () => ML ||= { d: new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: .85, roughness: .32 }), p: new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: .1, roughness: .62 }), r: ['#c23a2e', '#2c63b8', '#d8a62a', '#2f8a4d'].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .05, roughness: .6 })) };
const sil = (r, l, m, x = 0, s = 20) => { const g = new THREE.CylinderGeometry(r, r, l, s); g.rotateZ(PI / 2); const o = new THREE.Mesh(g, m); o.position.x = x; o.castShadow = true; return o; };
const halter = kg => { const M = mal(), g = new THREE.Group(); g.add(sil(.014, 2.12, M.d), sil(.025, .4, M.d, .88), sil(.025, .4, M.d, -.88)); let y = max(0, (kg - 20) / 2), x = .7; for (const [a, r, l, i] of [[25, .225, .042, 0], [20, .225, .036, 1], [15, .2, .032, 2], [10, .165, .028, 3], [5, .12, .022, -1], [2.5, .09, .018, -1]]) while (y >= a - .01) { y -= a; for (const j of [1, -1]) g.add(sil(r, l, i < 0 ? M.p : M.r[i], j * (x + l / 2), 28)); x += l + .003; } return g; };
const dambil = kg => { const M = mal(), g = new THREE.Group(), r = .036 + min(kg, 40) * .0012, l = .045 + min(kg, 40) * .0014; g.add(sil(.015, .15, M.d)); for (const j of [1, -1]) g.add(sil(r, l, M.p, j * (.066 + l / 2), 6)); return g; };
const bosalt = o => { o?.removeFromParent(); o?.traverse?.(m => { if (m.isMesh && !m.userData.ortak && o.userData.benim) m.geometry.dispose(); }); };
let KM = null; const KV = new THREE.Vector3(), KU = new THREE.Vector3(0, 1, 0); // kablo: makaradan ele
let YAP = null; // salonun kendi ağırlıkları: (tur, kg) → nesne
function esyaKur(q, B) { // tur ve kiloya göre ele ağırlık ver
  const t = q.tur, ne = t === 'sehpa' || t === 'egimli' || t === 'squat' ? 'halter' : t === 'dambil' ? 'dambil' : t === 'kablo' ? 'kablo' : '', k = ne + q.kg + '|' + t; if (q.ek === k && q.eB === B) return; for (const o of q.E) bosalt(o); q.E = []; q.ek = k; q.eB = B; if (!ne || !B?.b) return;
  const yap = () => { let o = null; try { o = YAP?.(ne, q.kg); } catch { } if (!o) { o = ne === 'halter' ? halter(q.kg) : dambil(q.kg); o.userData.benim = 1; } o.visible = false; return o; };
  if (ne === 'kablo') { KM ||= [new THREE.CylinderGeometry(.005, .005, 1, 5), new THREE.CylinderGeometry(.016, .016, .14, 8), new THREE.MeshBasicMaterial({ color: '#0d0e11' })]; for (const i of [0, 1]) { const m = new THREE.Mesh(KM[0], KM[2]), h = new THREE.Mesh(KM[1], KM[2]); h.rotation.z = PI / 2; h.position.set(0, -TUT, .004); m.userData.ortak = h.userData.ortak = 1; m.visible = h.visible = false; B.g.add(m); B.b[i ? 16 : 9].add(h); q.E.push(m, h); } return; }
  if (ne === 'halter') { const o = yap(); q.E = [o]; B.g.add(o); }
  else for (const [i, j] of [[9, 1], [16, -1]]) { const o = yap(), d = new THREE.Group(); d.userData = o.userData; d.add(o); o.visible = true; o.rotation.y = PI / 2; d.position.set(-j * .03, -TUT - .004, .004); d.visible = false; B.b[i].add(d); q.E.push(d); }
}
export const SH = {
  esyaVer(f) { YAP = f; }, tak(H) { if (H?.EK && !H.EK.includes(sporPoz)) H.EK.push(sporPoz); },
  durum: () => ({ tur: '', yuk: 0, kg: 0, w: 0, ac: 0, p: 0, al: 0, hz: 0, pt: 0, nf: Math.random() * 9, nfs: 0, tit: 0, by: 0, bz: 0, bx: 0, ol: 1, ks: 1, E: [], ek: '', eB: null, otu: 0, yon: new Float64Array([0, TUT, 0, 0, TUT, 0]) }),
  sec(q, n, kg = 0) { if (!n) { q.ac = 0; return; } if (q.tur !== n.tur) q.p = 0; q.tur = n.tur; q.yuk = +n.yuk || 0; q.kg = kg; q.ac = 1; q.al = 0; },
  kare(q, dt) { const h = GIRIS[q.tur] ? .85 : 1.7; q.nf += dt; q.nfs = sin(q.nf * 2.6); q.w = q.ac ? min(1, q.w + dt * h) : max(0, q.w - dt * h * 1.15); const a = q.ac && q.w > .97 && q.ele ? 1 : 0; q.al = a ? min(1, q.al + dt * 1.6) : max(0, q.al - dt * 2.4); if (!q.ac && !q.w && q.tur) this.birak(q); const o = q.ac && q.w > .97 ? 1 : 0; q.otu = o ? min(1, q.otu + dt * 2.2) : max(0, q.otu - dt * 5); },
  parca: q => q.tur === 'lat' ? latP(q.p) * yum(0, 1, q.al) : q.tur === 'press' ? q.p : q.tur === 'kablo' ? 1 - q.p : 0, // kg'li aletlerin oynayan parçası 0..1
  birak(q) { for (const o of q.E) bosalt(o); q.E = []; q.ek = ''; q.eB = null; q.tur = ''; q.w = q.al = q.ac = 0; q.ele = 0; },
  sar(H, al) { // H.poz'u bir kez sarar
    if (!H || H.spS) return; H.spS = 1; const onc = H.poz; H.poz = function (dt, S, z) {
      const q = al(); if (!q || !q.tur || !(q.w > .002)) { if (S.sp) S.sp = null; return onc.call(H, dt, S, z); } S.sp = q; q.ol = H.beden?.g?.scale?.x || 1; q.ks = H.k || 1; S.bx = null; S.by = 0; S.zip = 0; S.on = 1;
      if (q.tur === 'kosu') { const v = q.hz * q.w; H.ger = 0; S.v = v; S.vz = v; S.vx = 0; S.don = 0; S.iv = 0; S.sabit = 0; H.ivs = 0; onc.call(H, dt, S, null); return; }
      S.v = S.vx = S.vz = S.don = S.iv = 0; H.jt = 1; H.jk = 9; H.wh = 0; H.wt = 9; /* saate bakma, ağırlık değiştirme olmasın */ esyaKur(q, H.beden); onc.call(H, dt, S, null); const B = H.beden, t = q.tur, D = q.yon, u = 1 - exp(-dt * 12); for (let i = 0; i < 2; i++) { const a = elNok(B.b, i, 0), x = a.x, y = a.y, z = a.z, c = elNok(B.b, i, -TUT), j = i * 3; D[j] += (c.x - x - D[j]) * u; D[j + 1] += (c.y - y - D[j + 1]) * u; D[j + 2] += (c.z - z - D[j + 2]) * u; }
      if (q.E.length) { const g = t === 'dambil' ? q.w > .6 : q.w > (GIRIS[t] ? .9 : .55); for (const o of q.E) o.visible = g; if (t === 'kablo') { if (g) for (let i = 0; i < 2; i++) { const e = elNok(B.b, i, -TUT), m = q.E[i * 2], ol = q.ol, mx = (i ? -.85 : .85) / ol, my = 1.5 / ol, mz = -.91 / ol; KV.set(e.x - mx, e.y - my, e.z - mz); const L = KV.length() || 1; m.position.set((e.x + mx) / 2, (e.y + my) / 2, (e.z + mz) / 2); m.scale.y = L; m.quaternion.setFromUnitVectors(KU, KV.multiplyScalar(1 / L)); } } else if (g && t !== 'dambil') q.E[0].position.set(q.bx, q.by, q.bz); q.gos = g; } else q.gos = false;
    };
  }
};
