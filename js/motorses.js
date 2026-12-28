// Modifiye garajı, motor ve ses: egzoz, motor ayarı, fren, korna. Kayıt m.ses = { e, m, f, k }; 0 hep fabrika, orada ses ve sürüş bire bir aynıdır.
import { clamp, smooth } from './util.js';
import { Vehicle } from './physics.js';
import { SURF_ROLL } from './world.js'; import { dagit } from './arabalar.js';

// ---------- seçenekler ----------
export const EGZOZ = ['Fabrika', 'Sessiz', 'Spor', 'Yarış', 'Varil'], MOTOR = ['Fabrika', 'Yazılım', 'Turbo'], FREN = ['Fabrika', 'Spor'], KORNA = ['Fabrika', 'Çift ton', 'Havalı', 'Melodili'];
const SIRA = [1, 0, 2, 3, 4], EN = { e: 4, m: 2, f: 1, k: 3 }, AN = Object.keys(EN), sifir = () => ({ e: 0, m: 0, f: 0, k: 0 });
export const gecerli = v => { const o = sifir(); if (v && typeof v === 'object') for (const k of AN) if (Number.isInteger(v[k]) && v[k] > 0 && v[k] <= EN[k]) o[k] = v[k]; return o; };
const yaz = v => { const q = gecerli(v); return AN.some(k => q[k]) ? AN.map(k => q[k]).join('') : ''; }, oku = s => { const o = {}; if (typeof s === 'string' && /^\d{4}$/.test(s)) AN.forEach((k, i) => { o[k] = +s[i]; }); return gecerli(o); };
export const alan = { ses: { v0: sifir(), gecerli, yaz, oku } };
export const kisa = m => MOTOR[gecerli(m?.ses).m].replace('Fabrika', ''); // adın yanında gösterilebilecek motor ayarı

// ---------- sürüş ----------
// g: ek tork (a-b devir oranları arasında açılır), o: son vites oranı (son hız da büyür), p: pedal payı, f: fren torku, r: tek başına yarışta rakiplerin gücü
const MT = [{ g: 0, a: 0, b: 1, o: 1, r: 1 }, { g: .08, a: -1, b: 0, o: 1 / 1.02, r: 1.03 }, { g: .18, a: -.1, b: .45, o: 1 / 1.045, r: 1.06 }], FR = [{ p: 1, f: 1 }, { p: 1.45, f: 1.2 }];
export const surus = v => { const q = gecerli(v); return q.m || q.f ? { ...MT[q.m], ...FR[q.f] } : null; };

// ---------- egzoz ----------
// v: ses düzeyi (ölçülerek ayarlandı) · ri: rölantideki payı · gi, dr: giriş ve doygunluk (tırmık) · as: çift uyum payı · eq: [tür, Hz, dB, Q], Hz motorun gövde tınısına göre ölçeklenir · d, fb: boru yankısı (ms, geri besleme) · lp: üst sınır · am: rölantide vuruş, ay: devirde kalan payı · hs: tam gazda hışırtı
// pop: en az çıtırtı, pk: çarpanı, pv, pr: patlama gücü ve perdesi · lo: rölanti aksaması · cr: yüksek devirde çatlama
const EG = [null,
  { v: 1, ri: 1, gi: 1, dr: 0, eq: [['peaking', 300, -2, .8], ['highshelf', 1500, -7]], lp: 1250, am: 0, ay: 0, hs: 0, pop: 0, pk: 0, pv: 1, pr: 1, lo: -.06, cr: 0, E: .5 },
  { v: .54, ri: .85, gi: 1.5, dr: 1.5, as: .12, eq: [['peaking', 300, 5, 1.1], ['peaking', 1150, 3, 1]], d: 4.4, fb: -.3, lp: 8000, am: .07, ay: .2, hs: .05, pop: .7, pk: 1.35, pv: 1.25, pr: .95, lo: .03, cr: 0, E: 1.2 },
  { v: .46, ri: .8, gi: 1.5, dr: 3.2, as: .2, eq: [['highpass', 85, 0, .7], ['peaking', 620, 5, 1], ['peaking', 1900, 5, .8]], d: 3.3, fb: -.36, lp: 7000, am: .12, ay: .25, hs: .16, pop: 1.25, pk: 1.7, pv: 1.7, pr: 1.05, lo: .08, cr: 1, E: 1.6 },
  { v: .44, ri: .6, gi: 3, dr: 2.6, as: .34, eq: [['highpass', 42, 0, .7], ['lowshelf', 150, 3], ['peaking', 125, 5, 1.2], ['peaking', 460, 6, 1.1]], d: 6.4, fb: -.5, lp: 3000, am: .42, ay: .22, hs: .03, pop: 1.1, pk: 1.5, pv: 1.9, pr: .62, lo: .2, cr: .4, E: 1 }];
const egri = {}; const kiv = (dr, as) => egri[dr] ||= (() => { const n = 1025, c = new Float32Array(n), t0 = Math.tanh(as * dr), k = 1 / Math.tanh(dr); for (let i = 0; i < n; i++) c[i] = (Math.tanh((i / 512 - 1 + as) * dr) - t0) * k; return c; })();
// motor başına düzeltme (dB, ölçüldü): tam gazda Sessiz -4, Spor +3, Yarış +4.5, Varil +5
const DB = { v10: [-3.7, -.6, -.5, -2.9], i4d: [-2, 3.4, 4.7, .8], v8: [0, 0, 0, -1.5], v8b: [-3, -1, -1.2, -2.5], v8k: [-1.2, 0, -1.2, 0], i6: [-1, 0, -.8, 0], tdi: [-.8, 1.4, 0, 0], tir: [-2.3, -.6, .6, -1.1] }; dagit(DB, a => DB[a.ses?.tur]);
const olcek = E => clamp((E.pk[0][0] / 430) ** .3, .66, 1.35); // büyük motorun borusu kalın ve uzundur
const S = { v: sifir(), id: '', key: -1, lf: 0, lt: 0, on: null, h: null, al: 0, alT: 0, e: null, ft: 0, pn: 0 }; let C = null, son = null;
const guc = () => S.v.m === 2 || !!C?.P.s.ay?.t, secim = () => S.v.e * 2 + guc(), git = (p, v, t, k) => { if (Math.abs(v - (p._v ?? 9)) < .004) return; p._v = v; p.setTargetAtTime(v, t, k); };
const MO = {
  // mount: motor satırı seçime göre değişir (fabrikada aynı nesne döner)
  tur(E) {
    const X = EG[S.v.e]; if (!X && !guc()) return null; const o = { ...E }, dz = E.dz || !E.pop; if (X) { o.lp = E.lp * X.E; o.lo = Math.max(.03, E.lo + X.lo); o.pop = Math.max(E.pop * X.pk, X.pop * (dz ? .45 : 1)); o.pv = X.pv; o.pr1 = X.pr * (dz ? .8 : 1); }
    if (guc()) { o.tu = clamp(E.tu * 2.6, 1.9, 2.6); o.bv = clamp(E.bv * 1.25, .95, 1.25); } return o;
  },
  // mount: egzoz borusu, motorun çıkışı (lg) ile ses düzeyi (eg) arasına girer
  tak(snd, e) {
    if (S.e?.dis) S.e.dis(); S.e = e; e.sk = secim(); const X = EG[S.v.e]; if (!X) return; const c = snd.c, z = olcek(e.E), N = [], F = (ty, f, q, g) => { const b = c.createBiquadFilter(); b.type = ty; b.frequency.value = Math.min(f, c.sampleRate * .45); b.Q.value = q; b.gain.value = g; N.push(b); return b; }, G = v => { const g = c.createGain(); g.gain.value = v; N.push(g); return g; };
    e.lg.disconnect(e.eg); let u = e.lg; const bag = n => { u.connect(n); u = n; };
    if (X.dr) { bag(G(X.gi)); const w = c.createWaveShaper(); w.curve = kiv(X.dr, X.as); w.oversample = '2x'; N.push(w); bag(w); }
    if (X.fb) { const t = G(1), d = c.createDelay(.05), l = F('lowpass', 1700 * z, .5, 0), b = G(X.fb); d.delayTime.value = Math.max(.003, X.d / z / 1000); N.push(d); bag(t); t.connect(d); d.connect(l); l.connect(b); b.connect(t); }
    for (const [ty, f, g, q = .7] of X.eq) bag(F(ty, f * z, q, g)); if (X.lp < 9000) { bag(F('lowpass', X.lp * z, .6, 0)); e.ulp = u; }
    e.duz = X.v * 10 ** ((DB[snd.ek]?.[S.v.e - 1] || 0) / 20); e.cik = G(e.duz); bag(e.cik); u.connect(e.eg);
    if (X.am) { const o = c.createOscillator(), k = G(1 / 120); e.am = G(0); o.frequency.value = 0; e.rg.connect(k); k.connect(o.frequency); o.connect(e.am); e.am.connect(e.cik.gain); e.src.push(o); } // her çevrimde bir vuruş
    if (X.hs) { const b = F('bandpass', 2100 * z, .9, 0); e.hs = G(0); snd.n1.connect(b); b.connect(e.hs); e.hs.connect(e.eg); e.hb = b; }
    e.dis = () => { e.dis = null; setTimeout(() => { for (const n of N) try { n.disconnect(); } catch { } if (e.hb) try { snd.n1.disconnect(e.hb); } catch { } }, 450); };
  },
  // her karede: seçim izlenir, deneme sesi, rölanti vuruşu, alev
  kare(snd, o) {
    { const n = performance.now(); S.ft = clamp((n - (S.pn || n)) / 1000, 0, .1); S.pn = n; }
    if (C) { const id = C.SV.car; if (S.id !== id) { const r = oku(C.SV.ses?.[id]), k = r ? (r.e | 0) * 1000 + (r.m | 0) * 100 + (r.f | 0) * 10 + (r.k | 0) : 0; if (k !== S.key) { S.key = k; koy(gecerli(r)); } } }
    if (C && !o.mute) buhar(o, S.ft, snd.trk); const c = snd.c; if (!c) return null; const t = c.currentTime, dt = clamp(t - S.lt, 0, .1); S.lt = t; let r = null; if (S.on) r = deneme(snd, o, t); if (r) o = r; if (snd.e && snd.e.sk !== secim() && !snd.job && !snd.nw) snd.mount(snd.e.k); // takılı ses seçimle aynı değilse yeniden kur
    const e = snd.e, X = EG[S.v.e]; if (!e || !X || !e.cik) return r;
    const L = clamp(o.load || 0, 0, 1), red = o.red || snd.red || e.E.red, u = clamp((o.rpm - e.E.R[0]) / (red - e.E.R[0]), 0, 1), ses = !o.mute;
    const du = e.duz * (X.ri + (1 - X.ri) * smooth(0, .4, Math.max(L, u))); git(e.cik.gain, du, t, .06); if (e.am) git(e.am.gain, du * X.am * (X.ay + (1 - X.ay) * (1 - smooth(.02, .45, u))) * (1 - .35 * L), t, .08); if (e.hs) git(e.hs.gain, ses ? X.hs * L * smooth(.45, .95, u) : 0, t, .05);
    const lift = L < .22 && S.lf > .5; S.lf = lift ? 0 : S.lf + (L - S.lf) * Math.min(1, dt * 7); if (!ses) return r;
    if (lift && u > .38 && S.v.e > 2) { S.al = .3 + .3 * u; if (snd.trk) for (let i = 0, n = 14, a = .08, p = 40 / Math.max(o.rpm, 900); i < n; i++, a += p * (1 + i * .03)) snd.pop(.34 * (1 - i / n * .75), a); } // çekicide motor freni tıkırtısı
    if (X.cr && L > .7 && u > .72 && Math.random() < dt * 5 * X.cr) snd.pop(.1 + Math.random() * .16); if (S.al > 0) alev(dt, u); return r;
  },
  korna(snd, on) {
    const c = snd.c; if (!on) { if (!S.h) return false; const h = S.h, t = c.currentTime; S.h = null; const b = h.T ? Math.max(t, h.t0 + Math.ceil((t - h.t0) / h.T) * h.T - .02) : t; h.g.gain.cancelScheduledValues(b); h.g.gain.setTargetAtTime(0, b, h.sn); for (const s of h.o) s.stop(b + .35); return true; }
    if (!S.v.k) return false; if (!c || S.h) return true; S.h = boru(snd, S.v.k); return true;
  },
};
// ---------- korna ----------
const nota = m => 440 * 2 ** ((m - 69) / 12), EZGI = [[67, 1], [70, 1], [74, 2], [72, 1], [77, 1], [75, 1], [74, 3]], VUR = .118; // kendi kısa ezgimiz: [nota, vuruş]
function boru(snd, k) {
  const c = snd.c, t = c.currentTime + .01, T = snd.trk, o = [], g = c.createGain(), lp = c.createBiquadFilter(), p1 = c.createBiquadFilter(), p2 = c.createBiquadFilter(), v = [0, .058, T ? .07 : .062, .07][k]; p1.type = p2.type = 'peaking'; lp.type = 'lowpass'; lp.Q.value = .5;
  const [a, b, fc] = k === 1 ? [2100, 3000, 5200] : k === 2 ? [T ? 520 : 900, 1900, T ? 3000 : 3600] : [1050, 2300, 4200]; p1.frequency.value = a; p1.Q.value = 1; p1.gain.value = 8; p2.frequency.value = b; p2.Q.value = 1.4; p2.gain.value = 4; p1.connect(p2); p2.connect(lp); lp.connect(g); g.connect(snd.mb || snd.m); g.gain.setValueAtTime(0, t);
  const tel = (f, de, G = p1) => { for (const q of [1, 1 + de]) { const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f * q; s.connect(G); s.start(t); o.push(s); } }, son = o; let L = 0;
  if (k === 1) { lp.frequency.value = fc; g.gain.linearRampToValueAtTime(v, t + .015); const w = [[349, 0, .17], [523, .17, 99], [415, .17, 99]]; for (const [f, x, y] of w) { const q = c.createGain(); q.gain.setValueAtTime(x ? 0 : 1, t); if (x) q.gain.linearRampToValueAtTime(1, t + x + .02); else { q.gain.setValueAtTime(1, t + y); q.gain.linearRampToValueAtTime(0, t + y + .02); } q.connect(p1); tel(f, .0035, q); } } // önce kalın, hemen ardından ince ses
  else {
    lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(fc, t + (k === 2 ? .11 : .04)); const n = c.createBufferSource(), ng = c.createGain(); n.buffer = snd.nb; n.loop = true; ng.gain.value = .16; n.connect(ng); ng.connect(p2); n.start(t); o.push(n); // hava sesi
    if (k === 2) { g.gain.linearRampToValueAtTime(v, t + .06); for (const f of T ? [139, 175, 208, 262, 349] : [277, 349, 415]) tel(f, .004); for (const s of o) if (s.frequency) { const f = s.frequency.value; s.frequency.setValueAtTime(f * .9, t); s.frequency.linearRampToValueAtTime(f, t + .1); } }
    else { tel(200, .0045); tel(400, .003); L = EZGI.reduce((x, e) => x + e[1], 1) * VUR; for (let r = 0, x = t; r < 8; r++, x = t + r * L) for (const [m, d] of EZGI) { const f = nota(m); o.forEach((s, i) => { if (s.frequency) s.frequency.setValueAtTime(f * [1, 1.0045, 2, 2.006][i - 1], x); }); g.gain.setTargetAtTime(v, x, .008); g.gain.setTargetAtTime(0, x + d * VUR - .03, .009); x += d * VUR; } for (const s of o) s.stop(t + 8 * L); }
  }
  return { o: son, g, T: L, t0: t, sn: k === 2 ? .05 : .018 };
}

// ---------- alev ----------
const BORU = { amb: [[-.62, .3, -2.9]], tof: [[.44, .3]], gt: [[.16, .384], [.28, .384]], mus: [[.5, .334], [.585, .334]], yil: [[.555, .365], [.675, .365]], rally: [[.225, .335]], sup: [[-.48, .293]], suv: [[-.62, .535]], ran: [[-.78, .4, -2.42]], kale: [[.95, .386, -.6, 1], [.95, .386, -.715, 1]], tir: [[-1.2, .45, -1.1, 1]], itf: [[-1.2, .4, -1.12, 1]] }, CIFT = { gt: 1, mus: 1, yil: 1, kale: 1 }; // [x, y, z, yana mı]
Object.assign(BORU, { tak: [[-.47, .262]], pol: [[-.47, .262]] }); dagit(BORU, a => a.egzoz?.ates || (a.egzoz?.uc ? [a.egzoz.uc.slice(0, 2)] : [])); dagit(CIFT, a => a.egzoz?.cift || null); // arabalar.js
// rölantide ince buhar, gaza yüklenince kısa duman; hızlanınca seçilmez
function buhar(o, dt, trk) {
  const F = C.fx, P = C.P; if (!F?.add || !P || P.speed > 24 || !dt) return; const L = clamp(o.load || 0, 0, 1), y = Math.max(0, L - (S.bl || 0)); S.bl = (S.bl || 0) + (L - (S.bl || 0)) * Math.min(1, dt * 1.6); if (Math.random() > dt * (5 + 34 * y) * (F.N > 500 ? 1 : .55)) return;
  const s = P.s, id = C.SV.car, E = C.view()?.g?.userData.egzoz, T = E || BORU[id] || [[-s.W * .3, s.clr + .14]], k0 = 0; if (!T.length) return; /* elektrikli: egzoz yok */ const [x0, y0, z0 = -s.L / 2 - .05, yn] = T[Math.random() * T.length | 0], x = x0 * (CIFT[id] && !E && Math.random() < .5 ? -1 : 1), h = y0 - s.comY, { lf, fw, up, vel: v } = P, vp = C.view()?.g?.position || P.pos, yan = !E && yn ? Math.sign(x) : 0, kr = trk || id === 'tof' ? .42 : .92, k = 1.1 + 1.8 * L, R = () => (Math.random() - .5) * .35;
  F.add(vp.x + lf.x * x + up.x * h + fw.x * z0, vp.y + lf.y * x + up.y * h + fw.y * z0, vp.z + lf.z * x + up.z * h + fw.z * z0, v.x * .5 + (lf.x * yan - (yan ? 0 : fw.x)) * k + R(), .12 + Math.random() * .2, v.z * .5 + (lf.z * yan - (yan ? 0 : fw.z)) * k + R(), .9 + Math.random() * .8, .1, .6 + .6 * y, kr, kr, kr * 1.03, (.17 + .3 * y) * (1 + .5 * (F.wet || 0)), -.25, 1.6);
}
function alev(dt, u) {
  S.al -= dt; if (!C?.fx || (S.alT -= dt) > 0) return; S.alT = .035 + Math.random() * .075; const P = C.P, s = P.s, id = C.SV.car, E = C.view()?.g?.userData.egzoz /* seçilen egzoz ucu (parca.js) */, L = E || BORU[id] || [[-s.W * .3, s.clr + .14]], { lf, fw, up, vel: v } = P, b = .7 + .5 * u, vp = C.view()?.g?.position || P.pos, p = { x: vp.x - v.x * S.ft, y: vp.y - v.y * S.ft, z: vp.z - v.z * S.ft }; // parçacık bu karede arabayla ilerleyecek
  for (const [x0, y0, z0 = -s.L / 2 - .05, yn] of L) for (const q of CIFT[id] && !E ? [1, -1] : [1]) { const yan = !E && yn; if (Math.random() < .3) continue; const x = x0 * q, y = y0 - s.comY, d = yan ? Math.sign(x) : 0, X = lf.x * d - (yan ? 0 : fw.x), Y = lf.y * d - (yan ? 0 : fw.y), Z = lf.z * d - (yan ? 0 : fw.z);
    if (C.fx.egzoz) { C.fx.egzoz(p.x + lf.x * x + up.x * y + fw.x * z0, p.y + lf.y * x + up.y * y + fw.y * z0, p.z + lf.z * x + up.z * y + fw.z * z0, { x: X, y: Y, z: Z }, v, b); continue; }
    for (let i = 0; i < 5; i++) { const h = .3 + i * .9 + Math.random() * .6, r = .03 + .055 * i; C.fx.add(p.x + lf.x * x + up.x * y + fw.x * z0 + X * r, p.y + lf.y * x + up.y * y + fw.y * z0 + Y * r, p.z + lf.z * x + up.z * y + fw.z * z0 + Z * r, v.x + X * h, v.y + Y * h + .25, v.z + Z * h, .05 + Math.random() * .06, (.27 - .036 * i) * b, .4, ...(i ? [5.2 - .7 * i, 2.1 - .35 * i, .4] : [1.7, 1.8, 3.2]), -1, 0, 0); } }
}

// ---------- deneme sesi: gaza basıp bırakma ----------
function deneme(snd, o, t) {
  const q = S.on; if (C?.oyunda?.() || performance.now() > q.son) { S.on = null; return null; } if (!snd.e || snd.job || snd.e.k !== snd.ek) return null; q.t0 ??= t + .08; const red = snd.red || snd.e.E.red, i0 = snd.sp0?.eng?.idle || snd.e.E.R[0], k = snd.trk ? 1.3 : 1, x = (t - q.t0) / k; if (x > 1.75) { S.on = null; return null; }
  const a = i0 + (red * .88 - i0) * (x < .72 ? smooth(.02, .74, x) : (1 - smooth(.72, 1.7, x)) ** 1.25); return { rpm: a, load: x > .04 && x < .74 ? 1 : 0, speed: 0, slip: 0, soft: 0, rain: o.rain || 0, nos: 0, scrape: 0, cab: 0, mute: x > 1.68 };
}
export const durum = () => S; // deneme için
export function onizle(ne) { const snd = C?.snd; if (!snd) return; snd.init(); if (ne === 'k') { if (S.v.k || snd.c) { snd.horn(false); snd.horn(true); setTimeout(() => snd.horn(false), S.v.k === 3 ? 300 : 750); } return; } S.on = { t0: null, son: performance.now() + 5000 }; }

// ---------- bağlantı ----------
function koy(v) { const e0 = S.v; S.v = v; if (!C) return; C.P.ay = surus(v); S.al = 0; const snd = C.snd; if (S.h && e0.k !== v.k) snd.horn(false); if (snd.c && snd.e && !snd.job && !snd.nw && (snd.e.sk !== secim())) snd.mount(snd.e.k); }
export function sesBagla(o) { C = o; C.snd.mo = MO; if (son) { const q = son; son = null; uygula(...q); } } // o: { P, SV, snd, fx, view(), oyunda() }
// arkadaş arabasında yalnız kayıt tutulur (oyun arkadaşların motorunu çalmaz); kendi arabanda ses ve sürüş değişir
export function uygula(view, id, m) { if (!view) return; const v = gecerli(m?.ses); view.ses = v; if (!C) { son = [view, id, m]; return; } if (C.view() === view) { S.id = id; S.key = -1; koy(v); } }

// ---------- sekme ----------
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, vir = (x, n = 1) => x.toFixed(n).replace('.', ',');
const DUZLUK = { wet: 0, cells: [], ci: () => 0, waterY: () => -1e4, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, s: 0 }) }, OL = new Map();
// 0-100 ve 0-200 oyunun kendi sürüşüyle düz yolda denenir (20 sn'ye kadar), son hız kuvvet dengesinden bulunur
const olcAd = (s, ay) => [s.name, s.m, s.tq, s.hF, s.hR, s.road, s.cda, s.hz, s.zeta, s.gF, s.gR, ay?.g].join();
function* olcum(s, ay) {
  const k = olcAd(s, ay); if (OL.has(k)) return OL.get(k); const c = new Vehicle(DUZLUK, s), i = { t: 0 }, H = 1 / 120; c.ay = ay; c.samples = 1; c.place(0, 0, 0); for (let n = 0; n < 90; n++) c.step(H, { h: 1 }); let n = 0, t = 0, t2 = 0; while (n < 2400 && !t2) { if (n % 40 === 0) yield; i.t = Math.min(1, i.t + H * 5); c.step(H, i); n++; if (!t && c.vel.z >= 27.78) t = n * H; if (c.vel.z >= 55.56) t2 = n * H; }
  let vm = 0; const gr = s.gears.map((g, i) => g * s.finalR * (1 + ((ay?.o || 1) - 1) * i / Math.max(1, s.gears.length - 1))), F = v => { let b = 0; for (const g of gr) { const x = v / s.r * g * 9.549 / s.eng.red; if (x < .99) b = Math.max(b, s.tq * c.torque(x * s.eng.red) * (1 + (ay ? ay.g * smooth(ay.a, ay.b, x) : 0)) * g * .9 / s.r); } return b; }; for (let v = 20; v < 140; v += .2) if (F(v) > .6 * s.cda * v * v + (SURF_ROLL[0] || 0) * (s.m * 9.81 + s.df * v * v)) vm = v; else break; const o = { t, t2, v: vm * 3.6 }; OL.set(k, o); return o;
}
export function olc(s, ay) { const g = olcum(s, ay); let r; while (!(r = g.next()).done); return r.value; }
// telefon takılmasın diye 6 ms'lik parçalarla ölçer; sürer(): kutu hâlâ ekranda mı
export function olcYavas(L, surer, bitti) { const R = []; let g = null; const f = () => { if (!surer()) return; const t = performance.now(); while (performance.now() - t < 6) { if (!g) { if (R.length === L.length) return bitti(...R); g = olcum(...L[R.length]); } const r = g.next(); if (r.done) { R.push(r.value); g = null; } } setTimeout(f, 8); }; if (L.every(q => OL.has(olcAd(...q)))) bitti(...L.map(q => olc(...q))); else setTimeout(f, 30); }
export const sekme = {
  id: 'ses', ad: 'Ses ve motor', sira: 80,
  kur(kap, id, m, degis) {
    kap.textContent = ''; const v = m.ses = gecerli(m.ses), sec = (k, i) => { v[k] = i; degis?.(k); if (C && C.SV.car === id && AN.some(n => S.v[n] !== v[n])) koy({ ...v }); if (k === 'e' || k === 'm') onizle('e'); else if (k === 'k') onizle('k'); else C?.snd.click(); this.kur(kap, id, m, degis); };
    const grup = (ad, k, L, S0 = L.map((_, i) => i), alt) => { const d = el('div'), g = el('div', 'sg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', ad); for (const i of S0) { const b = el('button', v[k] === i ? 'on' : '', L[i]); if (alt?.[i]) { const s = el('small', '', alt[i]); s.style.cssText = 'display:block;font:500 13px/1.1 Barlow,Arial;opacity:.75'; b.append(s); } b.dataset.k = 'ses.' + k + ':' + i; b.setAttribute('aria-pressed', v[k] === i); b.onclick = () => sec(k, i); g.append(b); } d.append(el('h3', '', ad), g); kap.append(d); };
    grup('Egzoz sesi', 'e', EGZOZ, SIRA); grup('Korna', 'k', KORNA);
  },
};
