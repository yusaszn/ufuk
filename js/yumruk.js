/* YUMRUK: elde silah yokken yakın dövüş. Sol düz, sağ düz, sağ aparkat; basılı tutunca seri.
   Bilgisayarda (fare kilitliyken) sol tık ya da X, kolda sağ tetik, telefonda "Yumruk" düğmesi (#ymB).
   Kancalar (yama/er2-yumruk.py): yaya.js Y.ymr = bu nesne: poz(dt), konuk(g, k, dt), kol(gp). Vuruş sürerken Y.yum_ = 1; Y.tr_ (tırmanma) varken yumruk başlamaz.
   Ağ alanı ym: [vuruş no 0..65535, tür 0..2, yön x100, isabet: 0 yok, 1 bir şeye değdi, >1 vurulan oyuncunun u numarası]. Eski sürümler bu alanı görmez, bozulmaz.
   Oyuncuya zarar silahtaki yoldan gider (silah-is.js savun): vurulan kendi cihazında denetler, ikisinde de "Silahlı oyun" açık olmalı. */
import * as THREE from '../lib/three.module.min.js';
import { SILAH } from './silah.js';
import { CAN } from './can.js';
const { sin, cos, PI, hypot, abs, min, max, sqrt, acos, atan2, exp, round, random, sign } = Math, kis = (x, a, b) => x < a ? a : x > b ? b : x, kar = (a, b, t) => a + (b - a) * t, yum = (a, b, x) => { x = kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt), aci = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; }, ara = (a, b) => a + random() * (b - a), simdi = () => performance.now() / 1000;
// ---------- vuruşlar ----------
// satır: [t, sol bilek x, y, z, sağ bilek x, y, z, kalça dönüşü, göğüs ek dönüşü, öne eğilme, kalça ileri, kalça yukarı]; x sola +, y ve z omuz hizasından, metre
const DUR = [.13, .02, .27, -.1, .015, .19, -.24, -.2, .05, 0, -.035];
const VUR = [
  { T: .36, an: .36, el: 0, S: [[.13, .13, -.02, .2, -.1, .015, .2, -.12, -.08, .03, -.03, -.045], [.36, .02, .02, .62, -.1, .02, .15, -.46, -.42, .11, .1, -.045], [.48, .02, .015, .6, -.1, .02, .15, -.45, -.4, .11, .1, -.045], [.98, ...DUR]] },
  { T: .39, an: .38, el: 1, S: [[.14, .12, .01, .24, -.17, -.03, .08, -.42, -.32, .03, -.01, -.045], [.38, .13, .025, .14, .0, .025, .63, .5, .46, .14, .12, -.05], [.5, .13, .025, .14, .0, .02, .61, .5, .45, .14, .12, -.05], [.98, ...DUR]] },
  { T: .46, an: .46, el: 1, S: [[.24, .13, .02, .2, -.21, -.33, .1, -.42, -.32, .2, .02, -.15], [.46, .14, .0, .13, -.02, .1, .43, .52, .44, -.02, .12, .015], [.58, .14, .0, .13, -.02, .19, .38, .55, .46, -.06, .12, .025], [.98, ...DUR]] },
];
const HASAR = [7, 8, 9], N = 11;
// D: dövüş durumu (kendim ve her arkadaş için bir tane). w üst gövde payı, bw ayak duruşu payı, t vuruş ilerlemesi (-1: yok), son: son vuruştan beri sn, hy: hedef boyu farkı
const yeniD = () => ({ w: 0, bw: 0, t: -1, tip: 0, son: 99, hy: 0, dur: 0, c: Float64Array.from(DUR), k: Float64Array.from(DUR), nf: random() * 9 });
const baslat = (D, tip) => { D.k.set(D.c); D.tip = tip; D.t = 0; D.son = 0; D.dur = 0; };
function ilerle(D, dt, v, kapali) { // zaman ve o anki el yerleri
  D.nf += dt; if (D.dur > 0) { D.dur -= dt; dt *= .12; } if (D.t >= 0) { const V = VUR[D.tip], S = V.S; D.t += dt / V.T; const t = D.t; let i = 0; while (i < S.length - 1 && t > S[i][0]) i++; const b = S[i], a = i ? S[i - 1] : null, t0 = a ? a[0] : 0; let u = kis((t - t0) / (b[0] - t0), 0, 1); u = i === 1 ? u * u * (2.6 - 1.6 * u) : u * u * (3 - 2 * u); /* uzanırken hızlanır, sonunda çarpar */ for (let j = 0; j < N; j++) D.c[j] = kar(a ? a[j + 1] : D.k[j], b[j + 1], u); if (t >= 1) D.t = -1; } else { D.son += dt; for (let j = 0; j < N; j++) D.c[j] = damp(D.c[j], DUR[j], 9, dt); }
  const ac = !kapali && (D.t >= 0 || D.son < 2.5 && v < 3.2) ? 1 : 0; D.w = damp(D.w, ac, ac ? 26 : kapali ? 14 : 5, dt); if (D.w < .004) D.w = 0; D.bw = damp(D.bw, ac * (1 - yum(.25, 1.1, v)), ac ? 14 : 6, dt); if (D.bw < .004) D.bw = 0;
}
// ---------- iskelete uygulama (Hareket.poz'dan hemen sonra; kemikler her karede yeniden yazıldığı için birikmez) ----------
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = V().set(1, 0, 0), Y1 = V().set(0, 1, 0), Z = V().set(0, 0, 1), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), qk = Q(), qr = Q(), ql = Q(), qa = Q(), qb = Q(), qc = Q(), qe = Q(), va = V(), vb = V(), vc = V(), vd = V(), ve = V(), vf = V(), vh = V(), p0 = V(), pR = V(), pL = V(), hed = V(), dir = V(), avc = V(), m4 = new THREE.Matrix4();
const BAC = [0, 1].map(() => ({ A: V(), qf: Q(), qt: Q(), qs: Q(), u: V(), f: V(), kn: V(), l1: 0, l2: 0 }));
const ek = (b, x, y, z) => { if (y) b.quaternion.premultiply(qa.setFromAxisAngle(Y1, y)); if (x) b.quaternion.premultiply(qa.setFromAxisAngle(X, x)); if (z) b.quaternion.premultiply(qa.setFromAxisAngle(Z, z)); };
const baz = (q, x, y, z) => q.setFromRotationMatrix(m4.makeBasis(x, y, z));
// kol: S omuz, Qp üst kolun atası, T bilek hedefi, dirsek yönü, avuç yönü (yumruk ön kolla aynı doğrultuda)
function kol(b, i, S, Qp, T, dirsek, avuc, w) {
  const L1 = abs(b[i + 1].position.y), L2 = abs(b[i + 2].position.y), d = va.subVectors(T, S); let l = d.length(); d.multiplyScalar(1 / (l || 1)); l = kis(l, abs(L1 - L2) + .02, (L1 + L2) * .985); const a = acos(kis((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1)), p = vb.copy(dirsek).addScaledVector(d, -dirsek.dot(d)).normalize(), u = vc.copy(d).multiplyScalar(cos(a)).addScaledVector(p, sin(a)), E = vd.copy(S).addScaledVector(u, L1), f = ve.copy(S).addScaledVector(d, l).sub(E).normalize(), h = vf.crossVectors(f, u); if (h.lengthSq() < 1e-8) h.set(1, 0, 0); h.normalize();
  vh.copy(avuc).addScaledVector(f, -avuc.dot(f)).normalize(); if (i < 13) vh.negate(); /* solda avuç yerel -x, sağda +x */ baz(qe, vh, va.copy(f).negate(), vb.crossVectors(vh, va));
  const qu = baz(qa, h, va.copy(u).negate(), vb.crossVectors(h, va)), qf = baz(qb, h, va.copy(f).negate(), vb.crossVectors(h, va)); qc.copy(qf).invert().multiply(qe); let tw = 2 * atan2(qc.y, qc.w); if (tw > PI) tw -= 2 * PI; if (tw < -PI) tw += 2 * PI; qf.multiply(qc.setFromAxisAngle(Y1, tw * .62)); // bilekteki burulmanın çoğunu ön kol alır
  b[i].quaternion.slerp(qc.copy(Qp).invert().multiply(qu), w); b[i + 1].quaternion.slerp(qu.invert().multiply(qf), w); b[i + 2].quaternion.slerp(qf.invert().multiply(qe), w);
}
const BPR = [.22, -.82, -.58], RSH = V().set(0, -.95, .316).normalize(); // başparmağın yumrukta uzandığı yön (sağ el; x avuç, -y parmak, z başparmak yanı)
const parmak = (b, i, y, w) => { b[i].quaternion.slerp(qa.set(0, 0, sin(y * .69), cos(y * .69)), w); b[i + 1].quaternion.slerp(qa.set(0, 0, sin(y * .9), cos(y * .9)), w); b[i + 2].quaternion.slerp(qa.setFromUnitVectors(RSH, va.set(BPR[0] * y, BPR[1], BPR[2]).normalize()), w); };
function yumrukPoz(B, D) {
  const b = B.b, w = D.w, bw = D.bw, c = D.c; if (w <= 0 || !b?.[27]) return; const k = (B.kisi?.boy || 1.79) / 1.79, kd = k < .97 ? .93 : 1, t = D.t, sal = sin(D.nf * 5.2), V_ = VUR[D.tip];
  // bacakların o anki yeri: kalça dönüp alçalınca ayaklar yerde kalsın
  p0.copy(b[0].position); q0.copy(b[0].quaternion); for (let i = 0; i < 2; i++) { const o = BAC[i], u = i ? 24 : 20; va.copy(b[u].position).applyQuaternion(q0).add(p0); o.qt.copy(q0).multiply(b[u].quaternion); o.kn.copy(b[u + 1].position).applyQuaternion(o.qt); o.l1 = o.kn.length(); o.u.copy(o.kn).normalize(); o.qs.copy(o.qt).multiply(b[u + 1].quaternion); vb.copy(b[u + 2].position).applyQuaternion(o.qs); o.l2 = vb.length(); o.f.copy(vb).normalize(); o.A.copy(va).add(o.kn).add(vb); o.kn.addScaledVector(vc.copy(o.A).sub(va), -o.kn.dot(vc) / (vc.lengthSq() || 1)); o.qf.copy(o.qs).multiply(b[u + 2].quaternion); }
  // kalça, bel, göğüs
  const kal = c[6] * w, gov = c[7] * w, eg = c[8] * w; b[0].position.z += c[9] * w * k; b[0].position.y += (c[10] * bw + .006 * sal * bw) * k; ek(b[0], eg * .35, kal, 0); ek(b[1], eg * .2, gov * .28, 0); ek(b[2], eg * .25, gov * .36, 0); ek(b[3], eg * .2, gov * .36, 0); ek(b[4], .05 * w, -(kal + gov) * .35, 0); ek(b[5], .06 * w - eg * .5, -(kal + gov) * .6, 0);
  // bacaklar: sol ayak önde, sağ ayak geride ve dışa dönük
  p0.copy(b[0].position); q0.copy(b[0].quaternion); const sag = t >= 0 && V_.el ? max(0, sin(PI * kis((t - .12) / .7, 0, 1))) * w : 0, kalk = .035 * sin(PI * kis(bw, 0, 1));
  for (let i = 0; i < 2; i++) { const o = BAC[i], u = i ? 24 : 20, S = va.copy(b[u].position).applyQuaternion(q0).add(p0), yn = (i ? -.42 * bw + sag * .4 * bw : .06 * bw - kal * .0), tp = i ? (sag * .42 + .06) * bw : 0; hed.copy(o.A); hed.x += (i ? -.035 : .025) * bw * k; hed.z += (i ? -.17 : .15) * bw * k; hed.y += kalk + (i ? tp * .1 : 0) * k;
    const d = vb.subVectors(hed, S); let l = d.length(); d.multiplyScalar(1 / l); const L = o.l1 + o.l2; if (l > L * .997) { l = L * .997; } l = max(l, abs(o.l1 - o.l2) + .05); const a = acos(kis((o.l1 * o.l1 + l * l - o.l2 * o.l2) / (2 * o.l1 * l), -1, 1)); vc.set(sin(kal * .5 + yn * .6), 0, cos(kal * .5 + yn * .6)).multiplyScalar(bw + .001).addScaledVector(o.kn, 6 * (1 - bw) + .5); /* diz yönü */ vc.addScaledVector(d, -vc.dot(d)).normalize();
    const uy = vd.copy(d).multiplyScalar(cos(a)).addScaledVector(vc, sin(a)), kn = ve.copy(S).addScaledVector(uy, o.l1), f = vf.copy(S).addScaledVector(d, l).sub(kn).normalize(); q1.setFromUnitVectors(o.u, uy).multiply(o.qt); q2.setFromUnitVectors(o.f, f).multiply(o.qs); q3.copy(o.qf); if (tp) q3.multiply(qa.setFromAxisAngle(X, tp)); if (yn) q3.premultiply(qa.setFromAxisAngle(Y1, yn));
    b[u].quaternion.copy(q0).invert().multiply(q1); b[u + 1].quaternion.copy(q1).invert().multiply(q2); b[u + 2].quaternion.copy(q2).invert().multiply(q3); if (tp) b[u + 3].quaternion.slerp(qa.setFromAxisAngle(X, -tp), bw); }
  // omuzlar ve kollar
  qk.copy(q0); va.copy(b[1].position).applyQuaternion(qk).add(p0); qk.multiply(b[1].quaternion); va.add(vb.copy(b[2].position).applyQuaternion(qk)); qk.multiply(b[2].quaternion); va.add(vb.copy(b[3].position).applyQuaternion(qk)); qk.multiply(b[3].quaternion); const gx = va.x, gy = va.y, gz = va.z;
  ek(b[6], 0, 0, .1 * w); ek(b[13], 0, 0, -.1 * w); /* omuzlar çeneye doğru */ ql.copy(qk).multiply(b[6].quaternion); pL.copy(b[6].position).applyQuaternion(qk).add(vb.copy(b[7].position).applyQuaternion(ql)); pL.x += gx; pL.y += gy; pL.z += gz; qr.copy(qk).multiply(b[13].quaternion); pR.copy(b[13].position).applyQuaternion(qk).add(vb.copy(b[14].position).applyQuaternion(qr)); pR.x += gx; pR.y += gy; pR.z += gz;
  const mx = (pL.x + pR.x) / 2, my = (pL.y + pR.y) / 2 - .02, mz = (pL.z + pR.z) / 2; for (let i = 0; i < 2; i++) { const j = i * 3, uz = t >= 0 && V_.el === i ? yum(.28, .58, c[j + 2]) : 0, ap = i && D.tip === 2 && t >= 0 ? yum(.1, .3, t) * (1 - yum(.65, .95, t)) : 0; hed.set(mx * .5 + c[j] * kd, my + c[j + 1] * k + D.hy * uz * (1 - ap) + .008 * sal * (1 - uz), mz + c[j + 2] * kd);
    dir.set((i ? -1 : 1) * kar(.3, .62, uz * (1 - ap)), -1, kar(-.1, -.02, uz)).normalize(); if (ap) avc.set(.25, .1, -1); else avc.set((i ? 1 : -1) * (1 - uz), -uz * 1.2 - .12, -.25 * (1 - uz)); kol(b, i ? 14 : 7, i ? pR : pL, i ? qr : ql, hed, dir, avc.normalize(), w); }
  parmak(b, 10, -1, w); parmak(b, 17, 1, w);
}
// ---------- oyun ----------
const CSS = `#ymB{display:none;position:absolute;right:calc(116px + var(--sr));bottom:calc(106px + var(--sb));width:92px;height:92px;border-radius:50%;place-items:center;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;background:rgba(255,84,44,.42);border:2px solid rgba(255,255,255,.34);color:#fff;font:700 20px/1 var(--cond)}#ymB.on{background:rgba(255,84,44,.8)}body.t.yaya:not(.sl) #ymB.v{display:grid}.set>span small.acik{display:block;font-weight:500;font-size:13px;line-height:1.25;opacity:.75;margin-top:2px}@media(orientation:portrait) and (max-width:820px){#ymB{right:calc(18px + var(--sr));bottom:calc(200px + var(--sb))}}`;
const YK = { t: 0, tip: '', o: null, x: 0, y: 0, z: 0, d: 0 }; // bulunan hedef (tek nesne)
export const YUMRUK = {
  D: yeniD(), tut: 0, iste: -9, kombo: 0, komboT: -9, n: random() * 60000 | 0, ym: null, a: 0, hed: null, vz: 0, atim: 0, isb: 0, sen: [], gt: 0, uyT: -99, gor: 0, kp: 0, ks: 0, ipT: 8, konukN: 0, VUR, yumrukPoz, baslat, ilerle, yeniD, BPR,
  kur(KAR, C) {
    this.KAR = KAR; this.C = C; const D = document, st = D.createElement('style'); st.textContent = CSS; D.head.append(st); KAR.depo('yumruk', o => ({ g: Number.isInteger(o.g) ? kis(o.g, 0, 9) : 0 })); KAR.koy?.('yumruk', this);
    KAR.kanca('kare', dt => this.kare(dt)); KAR.kanca('tus', (k, e) => { if (k !== 'KeyX' || C.mode() !== 'play' || !C.yaya()?.on || KAR.imlec || SILAH.elde || KAR.es?.oturuyor || KAR.es?.ikinci) return false; const u = this.neden(); if (u === 1) return true; if (u) { C.toast(u, 2.2); return true; } this.bas(); return true; });
    addEventListener('keyup', e => { if (e.code === 'KeyX') this.birak(); }); addEventListener('blur', () => this.birak()); addEventListener('mouseup', e => { if (e.button === 0) this.birak(); });
    addEventListener('mousedown', e => { if (e.button || C.touch() || SILAH.elde || C.mode() !== 'play' || !C.yaya()?.on || KAR.imlec) return; const f = C.fare(); if (!f?.k || performance.now() - f.t0 < 160 || this.neden()) return; this.bas(); }); // kilit yokken ilk tık fareyi kilitler
    // telefon düğmesi: basılıyken parmak kayarsa bakış döner
    const b = this.b = D.createElement('div'); b.id = 'ymB'; b.className = 'slb'; b.textContent = 'Yumruk'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Yumruk'); D.getElementById('touch')?.append(b); let id = null, x = 0, y = 0; b.addEventListener('pointerdown', v => { if (id !== null) return; v.preventDefault(); v.stopPropagation(); C.snd.init(); id = v.pointerId; x = v.clientX; y = v.clientY; try { b.setPointerCapture(id); } catch { } b.classList.add('on'); const u = this.neden(); if (u) { if (u !== 1) C.toast(u, 2.2); } else this.bas(); }); b.addEventListener('pointermove', v => { if (v.pointerId !== id) return; const o = C.orbit; o.y -= (v.clientX - x) * .0055; o.p += (v.clientY - y) * .004; o.t = 1.6; x = v.clientX; y = v.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, v => { if (v.pointerId !== id) return; id = null; b.classList.remove('on'); this.birak(); });
    // ağ: önceki kancalar zincirde kalır
    const net = C.net, a = net.ek, g = net.ekAg; net.ek = (p, q) => { a?.(p, q); const m = q.ym; p.ym = Array.isArray(m) && m.length === 4 && m.every(Number.isInteger) && m[0] >= 0 && m[0] < 65536 && m[1] >= 0 && m[1] < 3 && abs(m[2]) < 320 && m[3] >= 0 && m[3] < 2e9 ? m : null; }; net.ekAg = () => { const o = g?.(); return this.ym ? { ...o, ym: this.ym } : o || {}; };
    // ayar satırında açıklama ve tuş listesi
    const s = D.getElementById('sSl')?.closest('label')?.querySelector('span'); if (s && !s.querySelector('small')) { const q = D.createElement('small'); q.className = 'acik'; q.textContent = 'Oyuncuların birbirini vurabilmesi için ikinizde de açık olmalı. Kapalıysa vuruşlar can götürmez.'; s.append(q); }
    const ky = D.querySelector('#set .keys'); if (ky && !ky.querySelector('[data-ym]')) { const p = D.createElement('b'), r = D.createElement('span'); p.dataset.ym = 1; p.textContent = 'Sol tık, X'; r.textContent = 'Elin boşken yumruk, basılı tutunca seri'; ky.append(p, r); }
  },
  // '' ise vurabilir; yazı: neden olmadığı; 1: sessizce olmaz (havada, sendelerken, binerken)
  neden() { const C = this.C, Y = C.yaya(); if (!Y?.on || Y.is || Y.gec || Y.yl || Y.tr_ || CAN.baygin || Y.ds > 0 || Y.st > .45) return 1; const u = SILAH.uygun(); return u ? u.replace(/^Silah yalnız yürürken çıkar$/, 'Yumruk yalnız yürürken atılır').replace(/silah çıkmaz$/, 'yumruk atılmaz') : ''; },
  bas() { this.tut = 1; this.iste = simdi(); }, birak() { this.tut = 0; },
  kol(gp) { const v = (gp?.buttons[7]?.value || 0) > .5 ? 1 : 0; if (v === this.ks) return; this.ks = v; if (!v) this.birak(); else if (!SILAH.elde && !this.KAR.imlec && this.C.mode() === 'play' && !this.neden()) this.bas(); }, // oyun kolu: sağ tetik
  // ---------- hedef: a0 yönünde R m içinde, yarı açı ac; kişi önce gelir ----------
  bul(a0, R, ac, esya) {
    const { C } = this, Y = C.yaya(), p = Y.pos, H = YK; let en = 1e9; H.tip = ''; const bak = (tip, o, x, y, z, r, ek_) => { if (abs(y - p.y) > 1.1) return; const dx = x - p.x, dz = z - p.z, l = hypot(dx, dz), d = l - r; if (d > R || l < .02) return; const a = abs(aci(atan2(dx, dz) - a0)); if (a > (l < .75 ? max(ac, 1.25) : ac)) return; const s = d + a * .9 + ek_; if (s < en && !this.duvar(x, z, p.y + 1.2, l - r - .05)) { en = s; H.tip = tip; H.o = o; H.x = x; H.y = y; H.z = z; H.d = l; H.t = l - r; } };
    const hl = C.halk(); if (hl?.L) for (const w of hl.L) if (!w.gizli && w.kip !== 'dus' && abs(w.x - p.x) < 4 && abs(w.z - p.z) < 4) bak('kisi', w, w.x, w.yy, w.z, .2, 0); for (const h of SILAH.HEDEF) if (h.kisi && !(h.boy > 2.2) && abs(h.x - p.x) < 4 && abs(h.z - p.z) < 4) bak('rakip', h, h.x, h.y0, h.z, .2, -.3); for (const [id, g] of C.ghosts) { const q = C.net.peers.get(id), k = g.yp?.pos; if (q?.y && k && abs(k.x - p.x) < 4 && abs(k.z - p.z) < 4) bak('oyuncu', q, k.x, k.y - .3, k.z, .2, 0); }
    if (esya && !H.tip) { this.bakE ||= o => { if (o.gone || o.t === 'board') return; const P_ = this.C.yaya().pos, q = o.pos; if (abs(q.x - P_.x) > 3 || abs(q.z - P_.z) > 3 || q.y + o.d.hy < P_.y + .35) return; this.bakF('esya', o, q.x, P_.y, q.z, min(o.R, .6), .5); }; this.bakF = bak; C.props?.near(p.x, p.z, this.bakE); if (C.props) for (const o of C.props.act) this.bakE(o); }
    return H.tip ? H : null;
  },
  // benimle (x, z) arasında L metre boyunca duvar var mı
  duvar(x, z, y, L) { const W = this.C.W, p = this.C.yaya().pos, dx = x - p.x, dz = z - p.z, l = hypot(dx, dz) || 1; for (let t = .15; t < L; t += .14) if (this.kutuda(p.x + dx / l * t, p.z + dz / l * t, y)) return true; return false; },
  kutuda(x, z, y) { const W = this.C.W, L = W.cells[W.ci(x, z)]; if (L) for (const b of L) { if (b.off || b.y1 < y || b.y0 > y) continue; const X_ = x - b.x, Z_ = z - b.z; if (b.t === 0 ? abs(X_ * b.c - Z_ * b.s) < b.hx && abs(X_ * b.s + Z_ * b.c) < b.hz : X_ * X_ + Z_ * Z_ < b.r * b.r) return b; } return null; },
  // ---------- kare ----------
  kare(dt) {
    const { C, KAR, D } = this, Y = C.yaya(); if (!Y) return; if (Y.ymr !== this) Y.ymr = this; const oy = C.mode() === 'play'; dt = min(dt, .05); this.gt += dt; if (!oy) { this.tut = 0; this.iste = -9; }
    if (Y.on && oy && !SILAH.elde && D.t < 0 && (this.tut || simdi() - this.iste < .25) && Y.yer && !(Y.zh > 0) && !this.neden()) this.vurBasla(Y);
    else if (D.t > .45 && D.t < 1 && this.iste > this.basT) this.sirada = 1; // vuruş sürerken basılan bir sonrakini başlatır
    if (Y.on) this.surdur(dt, Y); else if (D.w) { D.w = D.bw = 0; D.t = -1; Y.yum_ = 0; }
    for (let i = this.sen.length - 1; i >= 0; i--) { const s = this.sen[i], w = s.w; s.t -= dt; if (w.gizli) { this.sen.splice(i, 1); continue; } if (s.t > 0 || w.kip === 'dus') continue; this.sen.splice(i, 1); this.kac(w, ara(7, 11)); } // sendeleyen ya da düşen, toparlanınca kaçar
    if ((this.gz = (this.gz || 0) - dt) < 0) { this.gz = .2; let v = 0; if (Y.on && oy && C.touch() && !SILAH.elde && (SILAH.acik || D.son < 2.5 || this.bul(Y.yon, 3, PI, 0)) && !SILAH.uygun() && !Y.yl) v = 1; else if (!oy && this.gor) v = 1; if (v) this.gorT = 1.5; else if ((this.gorT = (this.gorT || 0) - .2) > 0 && !SILAH.elde && Y.on && !Y.yl) v = 1; if (v !== this.gor) { this.gor = v; this.b.classList.toggle('v', !!v); } }
    if (Y.on && oy && this.ipT > 0 && !SILAH.elde && (this.ipT -= dt) <= 0) { const d = KAR.depo('yumruk'); if (d.g < 2 && !this.neden() && (!C.touch() || this.gor)) { d.g++; KAR.kaydet(); C.toast(C.touch() ? 'Yumruk düğmesiyle vurursun, basılı tutunca seri' : 'Sol tık ya da X: yumruk, basılı tutunca seri', 3.4); } else if (d.g < 2) this.ipT = 6; }
  },
  vurBasla(Y) {
    const { C, D } = this, t = this.gt, tip = t - this.komboT < .75 && this.kombo < 2 ? this.kombo + 1 : 0; this.kombo = tip; this.basT = this.iste; this.atim = 0; this.isb = 0; Y.yum_ = 1; if (Y.uz === 3) { Y.uz = 0; this.fp = 1; } // kendi gözünden bakışta kollar görünmez: dövüşürken omuz kamerası
    // yön: yürüyorsan yürüdüğün, duruyorsan kameranın baktığı yer (yüzünü görecek kadar dönükse gövdenin yönü); yakındaki hedefe hafif döner
    const mv = Y.mx * Y.mx + Y.mz * Y.mz > .05; let a = mv ? atan2(Y.mz * sin(Y.cy) - Y.mx * cos(Y.cy), Y.mz * cos(Y.cy) + Y.mx * sin(Y.cy)) : abs(aci(Y.cy - Y.yon)) > 2.1 ? Y.yon : Y.cy; const h = this.bul(a, 2.2, .87, 1) || this.bul(Y.yon, 2.2, .87, 1); this.vz = mv ? 0 : 1.1; D.hy = 0; if (h) { a = atan2(h.x - Y.pos.x, h.z - Y.pos.z); this.vz = kis((h.t - .72) / (VUR[tip].T * VUR[tip].an), 0, 4.2); if (h.tip === 'esya') D.hy = kis(h.o.pos.y + h.o.d.hy * .5 - Y.pos.y - 1.45, -.5, 0); else if (h.o.kip === 'otur') D.hy = -.35; }
    this.a = a; baslat(D, tip); this.n = (this.n + 1) & 65535; this.ym = [this.n, tip, round(aci(a) * 100), 0]; this.ses(0, 1); const M = SILAH.motor_; M && (M.duy_ = 0);
  },
  surdur(dt, Y) {
    const { D, C } = this, el = !!SILAH.elde, v = Y.speed, oy = C.mode() === 'play'; if (D.t >= 0 && (el || Y.is || Y.yl || Y.tr_ || Y.ds > 0 || CAN.baygin || Y.st > .6)) { D.t = -1; D.son = 9; } const t0 = D.t; if (oy) ilerle(D, dt, v, el || Y.is || Y.yl || Y.tr_ || Y.ds > 0 || !Y.yer && D.t < 0 || KAR_TAS(this.KAR)); if (!el) { if (D.t >= 0) { Y.nis = 1; Y.nisA = this.a; this.nisV = 1; if (Y.mx * Y.mx + Y.mz * Y.mz < .01) Y.yon += aci(this.a - Y.yon) * (1 - exp(-dt * 17)); } else if (this.nisV) { this.nisV = 0; Y.nis = 0; } }
    if (t0 >= 0) { const V_ = VUR[D.tip], t = D.t < 0 ? 1 : D.t; if (t < V_.an && this.vz > .05 && Y.yer && oy) { const s = sin(this.a), c = cos(this.a), u = Y.vel.x * s + Y.vel.z * c; if (u < this.vz) { Y.vel.x += s * (this.vz - u); Y.vel.z += c * (this.vz - u); } } else if (!this.atim && t >= V_.an) { this.atim = 1; if (this.vz) { Y.vel.x *= .25; Y.vel.z *= .25; } this.degdi(Y, D.tip); } if (D.t < 0) { this.komboT = this.gt; Y.yum_ = 0; if (this.sirada && !this.tut) this.iste = simdi(); this.sirada = 0; } }
    if (this.fp && !D.w && !el) { if (Y.uz === 0) Y.uz = 3; this.fp = 0; } if (el) this.fp = 0;
  },
  // ---------- değme anı ----------
  degdi(Y, tip) {
    const { C, D } = this, a = this.a, s = sin(a), c = cos(a), p = Y.pos, S = C.snd, h = this.bul(a, 1.12, .75, 1), M = SILAH.motor_; let ne = 0, x = p.x + s * .82, z = p.z + c * .82, y = p.y + 1.42 + D.hy;
    if (h) {
      x = h.x - s * .2; z = h.z - c * .2; ne = 1; if (h.tip === 'kisi') { this.kisi(h.o, s, c, tip); this.toz(x, y, z, s, c); this.ses(1, 1); this.tanik(p.x, p.z); }
      else if (h.tip === 'rakip') { try { h.o.vur({ id: 'yumruk', x, y: h.y + (tip === 2 ? 1.55 : 1.4), z, uzak: 0 }); } catch (e) { console.warn('rakip', e); } this.toz(x, y, z, s, c); this.ses(1, 1); }
      else if (h.tip === 'oyuncu') { const q = h.o, ben = SILAH.acik, o = q.sl?.[3] === 1; this.toz(x, y, z, s, c); this.ses(1, 1); if (ben && o) { ne = Number.isInteger(q.u) && q.u > 1 ? q.u : 1; const k = this.konukK?.get(q.id); if (k) k.yt = .5; } else if (simdi() - this.uyT > 9) { this.uyT = simdi(); C.toast(ben ? 'Bu oyuncunun silahlı oyunu kapalı' : 'Silahlı oyunun kapalı, Ayarlar’dan açabilirsin', 3); } this.tanik(p.x, p.z); }
      else this.esya(h.o, s, c, tip);
    } else { const ar = this.araba(p, s, c); if (ar) { ne = 1; this.ses(2, 1); if (C.traffic.L.includes(ar) && this.gt - (this.krT || -9) > 3) { this.krT = this.gt; Y.korna?.(ar); } } else { let b = null; for (let t = .35; t < .95 && !b; t += .1) b = this.kutuda(p.x + s * t, p.z + c * t, p.y + 1.3) || this.kutuda(p.x + s * t, p.z + c * t, p.y + 1); if (b) { ne = 1; this.ses(b.t === 1 && b.r < .3 && !b.tree ? 2 : 3, 1); } } }
    if (!ne) return; D.dur = .055; this.isb++; if (M) { M.kp += .006 + .004 * tip; M.ky += tip === 1 ? .004 : -.004; } this.ym = [this.ym[0], tip, this.ym[2], ne]; if (C.touch()) try { navigator.vibrate?.(14); } catch { }
  },
  kisi(w, s, c, tip) { // sokaktaki insan: ilk vuruşlarda sendeler, aparkatta ya da üçüncüde düşer; sonra kaçar
    const h = this.C.halk(); if (this.gt - (w.ymT || -9) > 6) w.ymN = 0; w.ymT = this.gt; w.ymN = (w.ymN || 0) + 1; let k = this.sen.find(q => q.w === w); if (!k) this.sen.push(k = { w, t: 0 }); w.cf = null;
    if (tip === 2 || w.ymN >= 3 || w.kip === 'otur') { if (w.kip === 'otur') w.ot = 0; w.kip = 'dus'; w.kt = 0; w.zy = 0; w.vy = 0; w.ix = s * 2.5; w.iz = c * 2.5; w.a = atan2(s, c); w.kr = 0; w.ha = undefined; k.t = .1; h.soyle?.(w, 'kork', .7); return; }
    w.st = 1; w.ix = s * 1.25; w.iz = c * 1.25; w.kip = 'dur'; w.poz = 0; w.t = 1.6; w.kr = 0; w.v *= .2; w.ha = atan2(-s, -c); w.bak = 2; w.bk = this.C.yaya(); k.t = .85; h.soyle?.(w, 'kork', .5);
  },
  kac(w, sure) { const h = this.C.halk(), p = this.C.yaya()?.pos; if (!h?.kac || w.gizli || w.kip === 'dus' || !p) return; w.ha = undefined; h.kac(w, { pos: { x: p.x, y: p.y, z: p.z }, vel: { x: 0, z: 0 }, _hv: 0, s: { W: 1.8, L: 4 } }, sure); },
  tanik(x, z) { const h = this.C.halk(); if (!h?.L || this.gt < (this.tnT || 0)) return; this.tnT = this.gt + .5; let n = 0; for (const w of h.L) { if (w.gizli || w.kip === 'dus' || w.kr > 2 || this.sen.some(q => q.w === w) || hypot(w.x - x, w.z - z) > 9) continue; if (random() < .7) { this.kac(w, ara(4, 7)); if (n++ < 1) h.soyle?.(w, 'kork', .4); } else { w.bak = 2.5; w.bk = this.C.yaya(); } } }, // görenler uzaklaşır
  esya(o, s, c, tip) { const S = this.C.snd, P = this.C.props, tah = o.t === 'crate' || o.t === 'fence' || o.t === 'bench'; if (tah) { S.hiss(.07, .2, 700); S.tone(180, 90, .07, .22, 'triangle'); } else this.ses(2, 1); if (o.d.fix || o.gone) return; P.wake(o); let g = min((24 + tip * 8) / (o.d.m + 5), 2.6), k = min(g * 2.4, 3.6); const { hx, hy } = o.d; if (hx < hy) { k = max(k, sqrt(14.7 * (hypot(hx, hy) - hy) / (hx * hx + hy * hy)) * (tip === 2 ? 2 : 1.5)); g = max(g, k * hy); } /* ince uzun olan devrilir, sandık yalnız kayar */ o.vel.x += s * g; o.vel.z += c * g; o.vel.y += .4 * g; o.av.x += c * k; o.av.z -= s * k; o.slp = 0; },
  araba(p, s, c) { const x = p.x + s * .8, z = p.z + c * .8, y = p.y + 1.05, C = this.C, bak = v => { if (!v?.pos || abs(v.pos.x - x) > 6 || abs(v.pos.z - z) > 6) return false; const l = hypot(v.fw.x, v.fw.z) || 1, X_ = x - v.pos.x, Z_ = z - v.pos.z, u = (X_ * v.fw.x + Z_ * v.fw.z) / l, q = (X_ * v.fw.z - Z_ * v.fw.x) / l, b = v.pos.y - v.s.comY; return abs(q) < v.s.W / 2 + .12 && abs(u) < v.s.L / 2 + .12 && y > b && y < b + v.s.H + .5; }; if (bak(C.P)) return C.P; for (const v of C.traffic.L) if (bak(v)) return v; for (const [, g] of C.ghosts) if (bak(g.v)) return g.v; return null; },
  toz(x, y, z, s, c) { const f = this.C.fx; for (let i = 0; i < 5; i++) f.add(x, y + ara(-.08, .08), z, s * ara(.2, 1.4) + ara(-.6, .6), ara(-.1, .7), c * ara(.2, 1.4) + ara(-.6, .6), ara(.22, .4), .05, .5, .85, .82, .78, .26, .2, 2.4); },
  ses(k, v) { const S = this.C.snd; if (v < .03) return; if (k === 0) S.hiss(.1, .1 * v, ara(750, 1000)); else if (k === 1) { const f = ara(.92, 1.08); S.tone(165 * f, 62, .1, .36 * v, 'sine'); S.hiss(.045, .26 * v, 800 * f); S.hiss(.02, .1 * v, 2600); } else if (k === 2) { S.tone(130, 78, .12, .2 * v, 'triangle'); S.hiss(.05, .1 * v, 1100); } else { S.tone(110, 60, .07, .24 * v, 'sine'); S.hiss(.05, .16 * v, 1000); } }, // 0 savurma, 1 isabet, 2 saç, 3 duvar
  // ---------- yaya.js kancaları ----------
  poz() { const Y = this.C.yaya(), D = this.D; if (D.w && Y.ben?.b && !Y.is) yumrukPoz(Y.ben, D); }, // kendi duruşum
  konuk(g, k, dt) { // arkadaşın yumruğu: duruş, ses, bana isabet
    let q = k.ym_; if (!q) { q = k.ym_ = { D: yeniD(), n: null, h: 0, id: '', yt: 0, son: [-9, -9, -9], i: 0 }; } const C = this.C; let p = C.net.peers.get(q.id); if (!p || C.ghosts.get(q.id) !== g) { p = null; for (const [id, e] of C.ghosts) if (e === g) { q.id = id; p = C.net.peers.get(id); (this.konukK ||= new Map()).set(id, q); } if (!p) return; } const m = p.ym, D = q.D, uz = hypot(k.x - C.cam.position.x, k.z - C.cam.position.z), v = 1 / (1 + (uz / 9) ** 1.7);
    if (m) { if (q.n === null) { q.n = m[0]; q.h = 1; } else if (m[0] !== q.n) { q.n = m[0]; q.h = 0; if (p.y && !(p.sl?.[0] > 0) && this.gt - (q.bt || -9) > .22) { q.bt = this.gt; baslat(D, m[1]); D.hy = 0; this.ses(0, v); } } if (m[3] && !q.h) { q.h = 1; if (D.t >= 0) D.dur = .055; this.ses(1, v); if (m[3] === C.net.state?.u) this.bana(g, q, p, m); } } else if (q.n === null) q.n = -1;
    ilerle(D, dt, k.v, p.sl?.[0] > 0); if (q.yt > 0) { q.yt -= dt; k.s.st = q.yt > 0 ? .7 : 0; } if (D.w && k.i?.b) yumrukPoz(k.i, D);
  },
  bana(g, q, p, m) { // zarar isteği: silahtaki denetim (ikimizde de ayar açık, uzaklık, yön, duvar) ve saniyede en çok 3
    const M = SILAH.motor_, r = M?.ark?.get(g), Y = this.C.yaya(); if (!r || !SILAH.acik || !Y.on) return; if (this.gt - q.son[q.i] < 1) return; q.son[q.i] = this.gt; q.i = (q.i + 1) % 3; const c = CAN.can; M.savun(g, r, p, SIL[m[1]], [m[0], m[2] / 100, -.3, 1.2, 0], 1); if (CAN.can < c && !CAN.baygin && Y.st < .3) Y.st = .55;
  }
};
const SIL = HASAR.map(h => ({ id: 'yumruk', hasar: h, menzil: 1.5, hiz: 3, sacma: 0 })), KAR_TAS = K => !!(K.es?.tas || K.es?.oturuyor);
export default function (KAR, C) { YUMRUK.kur(KAR, C); }
