/* ŞEHİR SESİ: yere, saate ve havaya göre ortam; ayak, kapı, anahtar, cam; geçen araçlar (Doppler, yön, engel arkası); tünel, dar sokak ve kapalı yerde yankı; araba ve bina içinde boğukluk.
   kariyer.js açılışta yükler (MODUL). Parçalar ortam-uret.js'te işçide üretilir, ilk gerektiğinde istenir; açılışta iş yoktur.
   Yollar (audio.js init): snd.m genel · snd.mb motor, lastik, rüzgâr · snd.ob dışarının ortamı (içerideyken boğulur, başka dosyalar da buraya bağlanabilir) · snd.oa ortam düzeyi · snd.gn genel düzey
   BAŞKA DOSYALAR İÇİN   C.snd.cal?.('cam', { x, y, z }, .8)   → çaldıysa true. Yer verilmezse oyuncunun yanında çalar. Adlar: aşağıdaki SES.
                         C.snd.kis?.(.6, .8)                   → .8 sn boyunca ortamı %60 kısar (patlama, silah gibi güçlü seslerde)
   Ayarlar: Genel ses, Ortam sesi, Motor sesi (KAR.depo('ses')). Telefonda aynı anda en çok 4 yatak, 3 geçen araç, 8 tek ses; bilgisayarda 7, 6, 18. */
import { clamp, lerp, smooth } from './util.js';
const { sin, cos, abs, hypot, min, max, exp, PI, random: R } = Math, TAU = 2 * PI;
// tek sesler: [parça, dilimler, düzey, duyulma (m), öncelik (büyük kazanır), yol: 1 dışarının ortamı]
const SES = {
  kapiac: ['kapi', [0], .55, 40, 6], kapi: ['kapi', [1], .85, 60, 6], evac: ['kapi', [2], .6, 30, 6], evkapi: ['kapi', [3], .8, 40, 6], anahtar: ['kapi', [4], .4, 14, 5], mars: ['kapi', [5], .5, 50, 7], cam: ['kapi', [6], .9, 90, 8], cammotor: ['kapi', [7], .3, 12, 4], sac: ['kapi', [8], .9, 90, 8], kilit: ['kapi', [9], .5, 16, 5], amort: ['kapi', [10, 11], .5, 20, 4],
  cay: ['kahve', [0, 1], .24, 26, 2, 1], tabak: ['kahve', [2, 3], .3, 32, 2, 1], catal: ['kahve', [4, 5], .24, 28, 2, 1], bardak: ['kahve', [6], .2, 26, 2, 1], sandalye: ['kahve', [7], .26, 34, 2, 1],
  serce: ['kus', [0, 1, 2], .2, 90, 1, 1], karatavuk: ['kus', [3, 4], .2, 130, 1, 1], bastankara: ['kus', [5], .16, 110, 1, 1], kumru: ['kus', [6], .22, 120, 1, 1], karga: ['kus', [7], .24, 190, 1, 1], ebabil: ['kus', [8], .1, 150, 1, 1], ishak: ['kus', [9], .15, 190, 1, 1], vapur: ['kus', [10], .34, 1500, 3, 1],
  kopek: ['kopek', [0, 1, 2], .34, 260, 2, 1], korna: ['korna', [0, 0, 1, 2, 3], .26, 300, 2, 1],
};
// zemin (world.js SURF) → adım takımı: 0 asfalt 1 taş 2 toprak 3 çim 4 kum 5 ahşap 6 ıslak
const ADIM = [0, 1, 2, 3, 4, 1, 4, 5];
// yatak → [parça, düzey, geçiş sn]
const YATAK = { sehir: ['uzak', .18, 1.6], yol: ['uzak', .44, 1.4], mirilti: ['mirilti', .3, 1.2], yaprak: ['yaprak', .17, 1.6], circir: ['circir', .3, 2.2], kiyi: ['kiyi', .22, .9], yagmur: ['yagmur', .33, .5], tavan: ['tavan', .42, .3], kumas: ['kumas', .36, .35] };
// kalabalık yerler [x, z, yarıçap, gündüz, akşam]: Yürüyüş Yolu ve Fethiye, Cumhuriyet, Belsa yanı, fuar ve marina, Seymen, halk plajı
const YER = [[-548, -1483, 240, 1, .8], [-860, -1560, 190, .8, .7], [-1040, -1440, 170, .55, .5], [-1225, -1080, 130, .45, .7], [-2312, 4000, 120, .5, .6], [-1650, 3890, 150, .5, .4]];
// kafe, lokanta, çay bahçesi: masaların önü (bolge-izsahil.js, sehir-kafe.js)
const KAFE = [-1267, -1000, -1261, -1054, -1260, -1041, -1258, -1073, -1253, -1095, -1251, -1109, -1247, -1134, -1225, -1147, -1214, -1045, -1208, -1086, -1180, -1080, -1173, -1094, -1933, -1097, -1938, -1166, -2012, -1134, -2118, -1102, -450, -1179, -418, -1183, -392, -1176, -368, -1159, -2313, 3977, -2321, 3997, -2309, 3998, -2311, 4040, -2087, 3911, -1859, 3891, -1841, 3867, -1788, 3950, -1812, 3850, -1413, 3844, -1219, 3694, -1159, 3693, -800, 3768, -680, 3585, -3734, 3930, 859, 4341, -540, -1478, -600, -1494, -872, -1552];
const ayar = (p, v, t, k) => { if (abs(v - (p._v ?? 1e9)) < abs(v) * .01 + 1e-5) return; p._v = v; p.setTargetAtTime(v, t, k); };

export class Ortam {
  constructor(snd, o = {}) {
    this.snd = snd; this.mob = !!o.mob; this.cev = o.cev || 0; this.B = new Map(); this.Y = {}; for (const k in YATAK) this.Y[k] = { k, h: 0, lp: 9000, hz: 1, n: null, ic: 0 }; this.LY = Object.values(this.Y); this.S = []; this.A = []; this.EY = this.mob ? 4 : 7; this.EA = this.mob ? 3 : 6; this.ES = this.mob ? 8 : 18; this.t = this.tk = this.tc = this.te = 0; this.sr = 1; this.adN = 0; this.sonD = -1; this.arL = []; this.kisiL = null; this.kd = 0; this.ks = 0; this.say = { tek: 0, red: 0, kisa: 0 };
    // dünyanın o anki hâli: oku() doldurur, deneme dışarıdan verebilir
    this.D = { x: 0, y: 0, z: 0, a: 1, b: 0, vx: 0, vz: 0, hiz: 0, yaya: 0, icte: 0, cam: 0, bina: '', tun: 0, ust: 0, dar: 0, gece: 0, saat: 12, yag: 0, ruz: 1, islak: 0, yog: 0, yesil: 0, oto: 0, otop: 0, deniz: 999, dp: 0, kal: 0, yer: 0, kafe: 999, kx: 0, kz: 0, bar: 0, kisik: 0, su: 0, ick: 0 };
    snd.cal = (ad, p, v) => this.cal(ad, p, v); snd.kis = (v, sn) => { this.kd = max(this.kd, clamp(v, 0, 1)); this.ks = max(this.ks, sn || .4); };
    snd.adim = (z, v) => this.adim(z, v); snd.kapi = (kapat, at, g = 1) => this.cal(kapat ? 'kapi' : 'kapiac', null, g, at); snd.gok = d => this.gok(d);
  }
  hazir() { const s = this.snd; return !!(s.c && s.ob && s.on && (this.cev || s.c.state === 'running')); }
  // ---------- parçalar ----------
  al(ad) { const q = this.B.get(ad); if (q) { q.t = this.sure || 0; return q.b ? q : null; } this.B.set(ad, { t: this.sure || 0 }); this.yolla(ad); return null; }
  koy(ad, m) { const q = this.B.get(ad), c = this.snd.c; if (!q || !c) return; if (m.hata) { console.warn('ortam sesi', ad, m.hata); return; } const b = c.createBuffer(m.k.length, m.k[0].length, m.sr); m.k.forEach((d, i) => b.copyToChannel(d, i)); q.b = b; q.d = m.d; }
  yolla(ad) {
    const m = { ad, sr: /^y[A-Z]/.test(ad) ? this.snd.c.sampleRate : undefined, mob: this.mob }, yerel = () => { this.W = 0; if (!this.SR) { this.SR = this.bek_ || []; import('./ortam-uret.js').then(u => { this.U = u; this.isle(); }).catch(() => { }); } };
    if (this.W === undefined && !this.cev) { this.bek_ = []; try { const w = this.W = new Worker(new URL('./ortam-uret.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.hazir) { this.wOk = 1; for (const q of this.bek_ || []) w.postMessage(q); this.bek_ = null; } else this.koy(e.data.ad, e.data); }; w.onerror = () => { if (!this.wOk) yerel(); }; setTimeout(() => { if (!this.wOk) { try { w.terminate(); } catch { } yerel(); } }, 6000); } catch { yerel(); } }
    if (this.W && this.wOk) this.W.postMessage(m); else if (this.W) this.bek_.push(m); else { yerel(); this.SR.push(m); if (this.U) this.isle(); }
  }
  isle() { // işçi yoksa: ana dilimde, bir seferde en çok 4 ms
    if (this.isT) return; const f = () => { this.isT = 0; const t = performance.now(); while (this.SR.length && performance.now() - t < 4) { const m = this.SR[0]; try { m.g ??= this.U.URET[m.ad](m); const q = m.g.next(); if (!q.done) continue; this.koy(m.ad, q.value); } catch (e) { console.warn('ortam sesi', m.ad, e?.message); } this.SR.shift(); } if (this.SR.length) this.isT = setTimeout(f, 30); }; this.isT = setTimeout(f, 30);
  }
  // ---------- tek sesler: öncelik ve sayı sınırı ----------
  yuva(pr, sn) { // boş yer ya da en önemsiz sesin yeri
    const n = this.snd.c.currentTime, S = this.S; for (let i = S.length - 1; i >= 0; i--) if (S[i].son < n) S.splice(i, 1); if (S.length < this.ES) return true; let k = null; for (const q of S) if (q.pr < pr && (!k || q.pr < k.pr || q.pr === k.pr && q.v < k.v)) k = q; if (!k) { this.say.red++; return false; } this.say.kisa++; k.g.gain.cancelScheduledValues(n); k.g.gain.setTargetAtTime(0, n, .008); try { k.s.stop(n + .06); } catch { } S.splice(S.indexOf(k), 1); return true;
  }
  at(ad, i, v, o) { // parça, dilim, düzey; o: { pr, hz, pan, lp, dis, at }
    const q = this.al(ad), s0 = this.snd, c = s0.c; if (!q || v < .0012) return false; if (!this.yuva(o.pr, 0)) return false; const [t0, L] = q.d[i], t = c.currentTime + .004 + (o.at || 0), hz = o.hz || 1, s = c.createBufferSource(), g = c.createGain(); s.buffer = q.b; s.playbackRate.value = hz; g.gain.value = v; let u = s; if (o.lp && o.lp < 11000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = o.lp; u.connect(f); u = f; } u.connect(g); u = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -.9, .9); u.connect(p); u = p; }
    u.connect(o.dis ? s0.ob : s0.m); s.start(t, t0, L); s.onended = () => { try { u.disconnect(); } catch { } }; this.S.push({ s, g, pr: o.pr, v, son: t + L / hz }); this.say.tek++; return true;
  }
  cal(ad, p, v = 1, at = 0) {
    const T = SES[ad]; if (!T || !this.hazir()) return false; const D = this.D, i = T[1][R() * T[1].length | 0]; let g = T[2] * clamp(v, 0, 1.5), pan = 0, lp = 0; if (p) { const dx = p.x - D.x, dy = (p.y ?? D.y) - D.y, dz = p.z - D.z, d = hypot(dx, dy, dz); if (d >= T[3]) return false; g *= (1 - d / T[3]) / (1 + (d / (6 + T[3] * .06)) ** 1.35); pan = clamp((dx * D.a + dz * D.b) / max(d, 3), -1, 1) * .8 * min(1, d / 4); lp = 15000 / (1 + d / 38); if (d > 12 && p.engel !== 0 && this.engel?.(D.x, D.y, D.z, p.x, p.z)) { lp *= .32; g *= .55; } }
    return this.at(T[0], i, g, { pr: T[4], hz: (p?.hz || 1) * (.95 + R() * .1), pan, lp, dis: T[5], at });
  }
  adim(z, v) { // z: zemin türü (world.js SURF), v: hız (3: yere iniş)
    if (!this.hazir()) return false; const q = this.al('adim'); if (!q) return false; const D = this.D, ic = D.bina; let k = ic ? (ic === 'ev' ? 5 : 1) : D.iskele && z !== 0 ? 5 : ADIM[z] ?? 1; if (!ic && (D.su || !D.ust && D.islak > .35 && k < 2)) k = 6;
    let i = R() * 5 | 0; if (i === this.sonD) i = (i + 1 + (R() * 3 | 0)) % 5; this.sonD = i; this.adN ^= 1; const kos = smooth(2.1, 5.2, v), g = lerp(.18, .44, smooth(.4, 2, v) * .55 + kos * .45) * [1, 1, 1.05, .8, .8, 1, 1.05][k] * (.88 + R() * .24); return this.at('adim', k * 5 + i, g, { pr: 5, hz: (.95 + R() * .1) * (1 + .08 * kos), pan: this.adN ? .07 : -.07, lp: 0 });
  }
  gok(d) { if (!this.hazir()) return false; const D = this.D, i = d < 1300 ? 0 : d < 2600 ? 1 : 2, v = clamp(1.3 - d / 4200, .28, 1) * .95; return this.at('gok', i, v, { pr: 7, hz: .92 + R() * .16, pan: (R() - .5) * .8, lp: 0, dis: 1 }); }
  // ---------- yataklar (döngüler) ----------
  yataklar(dt) {
    const c = this.snd.c, t = c.currentTime, L = this.LY; let n = 0; if (L.length > 1) L.sort((x, y) => (y.n ? 1.25 : 1) * y.h * YATAK[y.k][1] - (x.n ? 1.25 : 1) * x.h * YATAK[x.k][1]);
    for (const y of L) { const [ad, dz, gc] = YATAK[y.k], ac = y.h > (y.n ? .02 : .035) && n < this.EY; if (ac) n++; let q = y.n;
      if (ac && !q) { const b = this.al(ad); if (!b) continue; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b.b; s.loop = true; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = f.frequency._v = y.lp; g.gain.value = 0; s.connect(f); f.connect(g); const p = c.createStereoPanner?.(); if (p) { g.connect(p); p.pan.value = p.pan._v = y.pan || 0; p.connect(y.ic ? this.snd.oa : this.snd.ob); } else g.connect(y.ic ? this.snd.oa : this.snd.ob); s.start(t + .01, R() * b.b.duration); q = y.n = { s, f, g, p, t: 0, b: b.b }; if (y.k === 'yol') s.playbackRate.value = 1.22; }
      if (!q) continue; if (ac) { q.t = 0; ayar(q.g.gain, y.h * dz, t, gc / 3); ayar(q.f.frequency, y.lp, t, .25); if (q.p) ayar(q.p.pan, y.pan || 0, t, .4); if (y.hz !== 1) ayar(q.s.playbackRate, y.hz, t, .2); } else { ayar(q.g.gain, 0, t, gc / 3); if ((q.t += dt) > gc * 2 + .6) { try { q.s.stop(); } catch { } q.g.disconnect(); q.p?.disconnect(); y.n = null; } } } this.yn = n;
  }
  // ---------- geçen araçlar ----------
  yuvaKur() { const c = this.snd.c, G = v => { const g = c.createGain(); g.gain.value = v; return g; }, f = c.createBiquadFilter(), p = c.createStereoPanner?.(), q = { c: null, gt: G(0), gm: G(0), f, g: G(0), p, st: null, sm: null, bos: 0, w: 0, v0: 0, iv: 0, eng: 0, et: 0, hal: 0 }; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = 6000; q.gt.connect(f); q.gm.connect(f); f.connect(q.g); if (p) { q.g.connect(p); p.connect(this.snd.ob); } else q.g.connect(this.snd.ob); return q; }
  araclar(dt) {
    const c = this.snd.c, t = c.currentTime, D = this.D, L = this.arL, A = this.A; let yk = 0; if (D.bina === 'kulup' || !this.al('tekerlek')) L.length = 0; else { this.al('benzin'); this.al('dizel'); }
    for (const o of L) { const dx = o.pos.x - D.x, dz = o.pos.z - D.z, d2 = dx * dx + dz * dz; o._sw = 0; if (d2 > 10000) continue; const v = hypot(o.vel.x, o.vel.z), d = Math.sqrt(d2); o._sw = (.05 + min(1.5, v / 13) ** 1.4) / (1 + (d / 9) ** 1.7); if (o._sw > .004) yk++; }
    for (const q of A) if (q.c && (!q.c._sw || q.hal || !L.includes(q.c))) { if (!q.hal) { q.hal = 1; q.hb = t + .28; ayar(q.g.gain, 0, t, .06); } if (t > q.hb) { q.c._sy = 0; q.c = null; q.hal = 0; } }
    if (yk) for (let i = 0; i < this.EA; i++) { let q = A[i]; if (q?.c) continue; let e = null; for (const o of L) if (o._sw > .004 && !o._sy && (!e || o._sw > e._sw)) e = o; if (!e) break; if (!q) A.push(q = this.yuvaKur()); q.c = e; e._sy = 1; q.ilk = 1; q.v0 = hypot(e.vel.x, e.vel.z); q.bos = 0; q.dz = e.ty === 'van' || e.ty === 'jip' || e.s?.m > 1750 ? 1 : 0; q.hzk = .93 + R() * .14; q.et = 0; const mb = this.al(q.dz ? 'dizel' : 'benzin'); if (q.sm) { try { q.sm.stop(); } catch { } q.sm.disconnect(); q.sm = null; } if (!q.st) { q.st = c.createBufferSource(); q.st.buffer = this.al('tekerlek').b; q.st.loop = true; q.st.connect(q.gt); q.st.start(t, R() * 3); } if (mb) { q.sm = c.createBufferSource(); q.sm.buffer = mb.b; q.sm.loop = true; q.sm.connect(q.gm); q.sm.start(t, R() * 2); } }
    // yer kapma: çok daha gürültülü bir araç sırada bekliyorsa en zayıf yuva boşalır
    { let e = null, z = null; for (const o of L) if (o._sw > .02 && !o._sy && (!e || o._sw > e._sw)) e = o; if (e) { for (const q of A) if (q.c && !q.hal && (!z || q.c._sw < z.c._sw)) z = q; if (z && e._sw > z.c._sw * 1.7) { z.hal = 1; z.hb = t + .16; ayar(z.g.gain, 0, t, .035); } } }
    let top = 0; for (const q of A) {
      const o = q.c; if (!o) { if (q.st && (q.bos += dt) > 2.5) { for (const k of ['st', 'sm']) if (q[k]) { try { q[k].stop(); } catch { } q[k].disconnect(); q[k] = null; } } continue; } if (q.hal) continue;
      const dx = o.pos.x - D.x, dy = o.pos.y - D.y, dz = o.pos.z - D.z, d = max(1.5, hypot(dx, dy, dz)), v = hypot(o.vel.x, o.vel.z), iv = (v - q.v0) / max(dt, .02); q.v0 = v; q.iv += (clamp(iv, -4, 4) - q.iv) * min(1, dt * 5); const vr = (dx * (o.vel.x - D.vx) + dz * (o.vel.z - D.vz)) / d, dop = clamp(343 / (343 + vr), .78, 1.3), ts = q.ilk ? .004 : .07;
      if ((q.et -= dt) < 0) { q.et = .3 + R() * .1; q.eng = d > 9 && this.engel?.(D.x, D.y, D.z, o.pos.x, o.pos.z) ? 1 : 0; } const isl = D.islak, vs = v < 4.5 ? 4.5 : v < 9 ? 9 : v < 15 ? 15 : v < 23 ? 23 : 36, dev = 850 + (v / vs) * (q.dz ? 1500 : 2150) * (v > 1 ? 1 : 0) + max(0, q.iv) * 160, uz = 1 / (1 + (d / 6.5) ** 1.45) * (1 - smooth(75, 100, d));
      const gt = min(1.25, v / 15) ** 1.35 * (1 + .35 * isl) * .62, gm = (.2 + .34 * min(1, v / 14) + .16 * clamp(q.iv / 2.5, 0, 1)) * (q.dz ? 1.15 : .8), g = uz * (q.eng ? .45 : 1) * (q.ilk ? .5 : 1);
      if (q.st) ayar(q.st.playbackRate, (.72 + min(v, 40) * .016 + isl * .16) * dop * q.hzk, t, ts); if (q.sm) ayar(q.sm.playbackRate, dev / 2000 * dop * q.hzk, t, q.ilk ? .004 : .1); ayar(q.gt.gain, gt, t, .09); ayar(q.gm.gain, gm, t, .1); ayar(q.g.gain, g, t, q.ilk ? .12 : .07); ayar(q.f.frequency, clamp(13500 / (1 + d / 24) * (q.eng ? .3 : 1), 350, 13000), t, .09); if (q.p) ayar(q.p.pan, clamp((dx * D.a + dz * D.b) / max(d, 3.5), -1, 1) * .85, t, .06); q.ilk = 0; top++;
    } this.an = top;
  }
  // ---------- yankı ----------
  yanki(dt) {
    const s = this.snd, c = s.c, t = c.currentTime, D = this.D, tur = D.bina ? '' : D.tun ? 'yTunel' : D.ust && D.dar > .35 ? 'yKapali' : D.ust > .6 ? 'yKapali' : D.dar > .3 ? 'ySokak' : '', v = tur === 'yTunel' ? .62 : tur === 'yKapali' ? .2 + .3 * D.dar : tur ? .34 * smooth(.3, .95, D.dar) : 0, ic = D.icte && !D.cam ? .3 : 1; let Y = this.YK;
    if (!Y) { if (!tur) return; const b = this.al(tur); if (!b) return; const g = c.createGain(), k = c.createGain(); g.gain.value = 0; k.gain.value = 1; if (this.mob) { k.channelCount = 1; k.channelCountMode = 'explicit'; } /* telefonda tek kanal: yarı yük */ Y = this.YK = { g, k, n: null, tur: '', t: 0 }; g.connect(s.gn); s.m.connect(k); }
    if (Y.tur && (!tur || tur !== Y.tur)) { ayar(Y.g.gain, 0, t, .12); if ((Y.t += dt) > .55) { try { Y.k.disconnect(Y.n); } catch { } Y.n.disconnect(); Y.n = null; Y.tur = ''; Y.t = 0; } return; }
    if (!tur) return; if (!Y.tur) { const b = this.al(tur); if (!b) return; const n = Y.n = c.createConvolver(); n.buffer = b.b; Y.k.connect(n); n.connect(Y.g); Y.tur = tur; } Y.t = 0; ayar(Y.g.gain, v * ic, t, .25);
  }
  // ---------- içerisi, dışarısı ve kısma ----------
  bogma(dt) {
    const s = this.snd, c = s.c, t = c.currentTime, D = this.D; if (!this.dg) { this.dl = c.createBiquadFilter(); this.dl.type = 'lowpass'; this.dl.Q.value = .5; this.dl.frequency.value = 20000; this.dg = c.createGain(); s.ob.disconnect(); s.ob.connect(this.dl); this.dl.connect(this.dg); this.dg.connect(s.oa); s.fxOut ??= s.ob; }
    const [f, g] = D.bina === 'kulup' ? [170, .05] : D.bina === 'ev' ? [620, .34] : D.bina ? [480, .24] : D.icte ? D.cam ? [9500, .85] : [820, .46] : [20000, 1]; if (this.ks > 0) this.ks -= dt; else if (this.kd > 0) this.kd = max(0, this.kd - dt * 1.4); // kısma: güçlü sesten sonra yavaşça geri gelir
    const mt = clamp((s.yuk || 0) * 2.1, 0, .5), v = g * (1 - this.kd * .75) * (1 - mt * (D.yaya ? 0 : 1)) * (1 - .5 * D.kisik); ayar(this.dl.frequency, f, t, .11); ayar(this.dg.gain, v, t, this.kd > .1 && this.ks > 0 ? .03 : .16);
  }
  // ---------- ara sıra gelen sesler ----------
  olaylar(dt) {
    const D = this.D; if (D.kisik || D.bina === 'kulup' || D.hiz > 24) return; const o = h => R() < h * dt, g = D.gece, gun = 1 - g, sk = 1 - .85 * min(1, D.yag * 1.6), yak = (r0, r1, y = 1.5) => { const a = R() * TAU, r = r0 + R() * (r1 - r0), p = this.P_ ||= { x: 0, y: 0, z: 0, engel: 0 }; p.x = D.x + sin(a) * r; p.z = D.z + cos(a) * r; p.y = D.y + y; p.hz = 1; p.engel = 0; return p; };
    if (D.kafe < 42) { const h = (D.saat > 7.5 && D.saat < 23.6 ? 1 : .05) * (1 - .55 * D.yag); if (o(1.5 * h * (1 - D.kafe / 60))) { const p = this.P_ ||= { x: 0, y: 0, z: 0 }; p.x = D.kx + (R() - .5) * 9; p.z = D.kz + (R() - .5) * 9; p.y = D.y; p.hz = 1; p.engel = 0; const q = R(); this.cal(q < .3 ? 'cay' : q < .56 ? 'catal' : q < .8 ? 'tabak' : q < .88 ? 'bardak' : 'sandalye', p, .7 + R() * .5); } }
    else if (D.yer > .25 && o(.16 * D.yer * gun)) this.cal(R() < .5 ? 'tabak' : 'cay', yak(10, 22), .8);
    if (o((.01 + .045 * D.yog * max(D.yer, .35) + .03 * D.oto) * (gun * .85 + .15) * (D.saat > 1 && D.saat < 6 ? .3 : 1))) this.cal('korna', yak(70, 190), .75 + R() * .5);
    const mah = D.yog * (1 - .8 * D.yer), ys = max(D.yesil, .3 * min(1, D.yog * 2)); if (g > .35 ? o(.022 * mah + .012 * D.yesil * (D.yog > .02 ? 1 : 0)) : o(.016 * mah)) this.cal('kopek', yak(45, 170), .8 + R() * .4);
    if (sk > .4 && g < .55 && o(.24 * ys * sk * (D.saat > 5 && D.saat < 9.5 ? 1.8 : 1))) { const q = R(), h = D.saat; this.cal(h > 16.5 && h < 20 && q < .3 ? 'ebabil' : D.yesil > .45 ? (q < .4 ? 'karatavuk' : q < .62 ? 'bastankara' : q < .8 ? 'karga' : 'serce') : q < .34 ? 'kumru' : q < .72 ? 'serce' : q < .88 ? 'karga' : 'karatavuk', yak(9, 55, 6), .7 + R() * .6); }
    // ishak kuşu: gece ağaçlık yerde aynı daldan, 2,8 saniyede bir tek ıslık
    if (this.is) { const q = this.is; if ((q.t -= dt) < 0) { q.t = 2.7 + R() * .25; if (--q.n < 0 || g < .5 || D.yag > .2) this.is = null; else this.cal('ishak', q, 1); } } else if (g > .6 && D.yag < .1 && o(.03 * D.yesil)) { const p = yak(30, 95, 8); this.is = { x: p.x, y: p.y, z: p.z, engel: 0, hz: .95 + R() * .1, n: 6 + R() * 9 | 0, t: 0 }; }
    if (D.deniz < 500 && o(.0045 * (1 - .6 * g))) { const p = yak(220, 600, 4); this.cal('vapur', p, 1); }
  }
  hedefler() {
    const D = this.D, Y = this.Y, m = 1 - .8 * smooth(11, 30, D.hiz), g = D.gece, sus = D.bina === 'kulup' ? 0 : 1, gec = D.saat > 0.5 && D.saat < 5.5 ? .45 : 1, y = D.yag * (1 - .97 * D.tun);
    Y.sehir.h = sus * m * clamp(D.yog * .95 + D.yer * .3 + .06, 0, 1) * (1 - .42 * g) * gec; Y.sehir.lp = 420 + 900 * D.yog; Y.yol.h = sus * m * D.oto * (1 - .4 * g) * gec; Y.yol.lp = 500 + 2600 * D.oto; Y.yol.pan = D.otop; Y.yol.hz = 1.22;
    const in_ = min(1, D.kal / 3.2) * (1 - .8 * D.bar), k = max(in_, .55 * D.yer * (1 - D.bar)); Y.mirilti.h = sus * m * clamp(k, 0, 1) * (1 - .55 * D.yag); Y.mirilti.lp = 1100 + 4200 * in_;
    Y.yaprak.h = sus * m * (.1 + .9 * D.yesil) * clamp(D.ruz - .35, .1, 1.5) * (1 - .6 * D.yer) * (D.tun ? 0 : 1); Y.yaprak.lp = 5200; Y.circir.h = sus * m * (1 - min(1, (globalThis.KIS?.soguk || 0) * 1.6)) * smooth(.45, .85, g) * clamp(D.yesil * 1.25 - .15 * D.yer + .12 * (1 - D.yer), 0, 1) * (1 - min(1, D.yag * 2.5)) * (D.tun ? 0 : 1); Y.circir.lp = 9000;
    Y.kiyi.h = sus * m * (1 - smooth(4, 30, D.deniz)) * clamp(D.ruz, .6, 1.6); Y.kiyi.lp = 6500; Y.kiyi.pan = D.dp;
    const ick = D.icte, ar = D.yaya ? 0 : 1; Y.yagmur.h = sus * y * (ar ? .78 : D.ust ? .5 : 1); Y.yagmur.lp = D.ust ? 4200 : 10500; Y.tavan.h = sus * y * (ick ? 1 : ar ? .16 : D.bina === 'ev' ? .16 : 0); Y.tavan.lp = ick ? 5200 : D.bina ? 700 : 2400; Y.tavan.ic = 1; Y.tavan.hz = 1 + min(D.hiz, 40) * .004; Y.kumas.h = sus * y * (ar || D.bina || D.tun ? 0 : max(D.ust ? .75 : 0, D.sem || 0)); Y.kumas.ic = 1; Y.kumas.lp = 5200;
  }
  kapat() { const L = this.LY; for (const y of L) if (y.n) { try { y.n.s.stop(); } catch { } y.n.g.disconnect(); y.n.p?.disconnect(); y.n = null; } for (const q of this.A) { for (const k of ['st', 'sm']) if (q[k]) { try { q[k].stop(); } catch { } q[k].disconnect(); q[k] = null; } if (q.c) { q.c._sy = 0; q.c = null; } q.hal = 0; q.g.gain.value = 0; q.g.gain._v = 0; } } // Ses kapatılınca çalan hiçbir döngü kalmaz
  kare(dt) {
    if (!this.hazir()) { if (this.acik && !this.snd.on) { this.acik = 0; this.kapat(); } return; } this.acik = 1; if (this.C && !this.bas) { if (this.C.mode() !== 'play') return; this.bas = 1; } /* açılışta ve menüde iş yok */ dt = min(dt, .25); this.sure = (this.sure || 0) + dt; this.t += dt; if (this.C) this.oku(dt); if (this.t < .05) return; const h = this.t; this.t = 0; this.bogma(h); this.araclar(h);
    if ((this.tk += h) >= .1) { const u = this.tk; this.tk = 0; this.al('adim'); if (this.D.yag > .25) this.al('gok'); this.hedefler(); this.yataklar(u); this.yanki(u); this.olaylar(u); this.adimlar?.(); if ((this.tz = (this.tz || 0) + u) > 40) { this.tz = 0; for (const [ad, q] of this.B) if (q.b && this.sure - q.t > 150 && !this.kullan(ad)) this.B.delete(ad); } }
  }
  kullan(ad) { if (ad === 'adim' || ad === 'kapi' || this.YK?.tur === ad) return true; for (const y of this.LY) if (y.n && YATAK[y.k][0] === ad) return true; return this.A.some(q => q.c) && (ad === 'tekerlek' || ad === 'benzin' || ad === 'dizel'); }
}

// ---------- oyuna bağlantı ----------
export default function (KAR, C) {
  const W = C.W, snd = C.snd, O = new Ortam(snd, { mob: C.mob || C.touch?.() }), D = O.D; O.C = C; let U = null, ISL = null, ATES = null; KAR.ses = O; import('./gfx.js').then(m => { U = m.U; }); import('./islak.js').then(m => { ISL = m.ISL; }).catch(() => { }); import('./arac-ates.js').then(m => { ATES = m.ATES; }).catch(() => { });
  // engel: iki nokta arasında bina var mı (halk.js ortuk ile aynı kutular)
  const kutuda = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return abs(dx * b.c - dz * b.s) < b.hx && abs(dx * b.s + dz * b.c) < b.hz; }, bina = (x, z, y) => { const L = W.cells?.[W.ci(x, z)]; if (L) for (const b of L) if (!b.t && !b.rail && !b.tree && !b.off && b.y1 > y + 2.6 && b.y0 < y + 1.5 && (b.b !== undefined || b.hx * b.hz > 2 || b.hx + b.hz > 3) && kutuda(b, x, z)) return true; return false; };
  O.engel = W.ci ? (x, y, z, x1, z1) => { const d = hypot(x1 - x, z1 - z), n = min(10, d / 4 | 0); for (let i = 1; i <= n; i++) { const t = i / (n + 1); if (bina(lerp(x, x1, t), lerp(z, z1, t), y - 1)) return true; } return false; } : null;
  const RR = [2, 4, 6.5, 9.5, 13, 17], rd = new Float32Array(8); let no = 0, tc = 0, bitenYaya = null, vs = 0, at = 0;
  const cevre = () => { // dar sokak: karşılıklı iki yanda yakın duvar; üstü kapalı mı
    let n = 0; for (let k = 0; k < 8; k++) { rd[k] = 99; const a = k * PI / 4, s = sin(a), c = cos(a); for (const r of RR) if (bina(D.x + s * r, D.z + c * r, D.y - 1)) { rd[k] = r; n++; break; } } let dar = 0; for (let k = 0; k < 4; k++) { const g = rd[k] + rd[k + 4]; if (g < 26) dar = max(dar, 1 - smooth(7, 26, g)); } D.dar = max(dar, n > 5 ? .5 + (n - 5) * .1 : 0);
    let u = 0; if (!D.bina) { const L = W.cells?.[W.ci?.(D.x, D.z)]; if (L) for (const b of L) if (!b.t && !b.tree && !b.off && b.y0 > D.y + .9 && b.y0 < D.y + 6 && b.hx * b.hz > .6 && kutuda(b, D.x, D.z)) { u = 1; break; } if (!u && W.sacak) for (const q of W.sacak) if (D.y < q.y && D.y > q.y - 9 && q.ic(D.x, D.z)) { u = .5; break; } if (!u && W.izmit) { const g = W.ground(D.x, D.z).y; if (g > D.y + 3) u = 1; } } D.ust = u;
  };
  const lcY = l => l === 2 ? 1 : l === 7 ? .85 : l === 0 ? .7 : l === 5 || l === 6 ? .6 : l === 8 ? .5 : 0;
  const uzakBak = () => { // yeşillik, kıyı, ana yol, yapı yoğunluğu, kafe, kalabalık yer: saniyede bir
    const x = D.x, z = D.z; if (W.lc) { let y = lcY(W.lc(x, z)) * 2, n = 2, s = 999, sx = 0, sz = 0; for (let k = 0; k < 10; k++) { const a = k * PI / 5, dx = sin(a), dz = cos(a); y += lcY(W.lc(x + dx * 45, z + dz * 45)); n++; for (const r of [0, 9, 18, 30, 60, 130, 260, 480]) if (r < s && W.lc(x + dx * r, z + dz * r) === 1 && (r > 60 || W.waterY(x + dx * r, z + dz * r) > W.h(x + dx * r, z + dz * r))) { s = r; sx = dx; sz = dz; break; } } D.deniz = s; D.dp = s < 999 ? clamp(sx * D.a + sz * D.b, -1, 1) * .5 : 0; const M = W.d?.META, c = W._cz; D.yog = c?.yog && M ? min(1, c.yog[clamp(Math.round((z - M.z0) / 16), 0, M.nz - 1) * M.nx + clamp(Math.round((x - M.x0) / 16), 0, M.nx - 1)] * .9) : W.lc(x, z) === 3 ? .5 : .05; D.yesil = y / n * (1 - .72 * D.yog); } else { D.yog = .15; D.yesil = .6; D.deniz = 999; }
    D.oto = 0; if (W.cs && W.C && W.S) { let e = 1e9, ex = 0, ez = 0; for (const r of [0, 22, 48, 80, 120, 170, 230]) { for (let k = 0; k < (r ? 12 : 1); k++) { const X = x + sin(k * PI / 6) * r, Z = z + cos(k * PI / 6) * r, i = clamp((Z - W.z0) / 16 | 0, 0, W.gz - 1) * W.gx + clamp((X - W.x0) / 16 | 0, 0, W.gx - 1); for (let p = W.cs[i]; p < W.cs[i + 1]; p++) { const q = W.ce[p]; if (W.C[q] > 1 || W.K[q] === 2) continue; const o = q * 8, S = W.S, t = clamp(((x - S[o]) * S[o + 2] + (z - S[o + 1]) * S[o + 3]) * S[o + 4], 0, 1), qx = S[o] + t * S[o + 2] - x, qz = S[o + 1] + t * S[o + 3] - z, d = hypot(qx, qz) * (W.C[q] ? 1.35 : 1); if (d < e) { e = d; ex = qx; ez = qz; } } } if (e < r) break; } if (e < 300) { D.oto = (1 - e / 300) ** 1.6; const l = hypot(ex, ez) || 1; D.otop = clamp((ex * D.a + ez * D.b) / l, -1, 1) * .6 * smooth(12, 60, e); } }
    D.kafe = 999; if (W.izmit) { for (let i = 0; i < KAFE.length; i += 2) { const d = hypot(KAFE[i] - x, KAFE[i + 1] - z); if (d < D.kafe) { D.kafe = d; D.kx = KAFE[i]; D.kz = KAFE[i + 1]; } } let y = 0; const h = D.saat, gu = smooth(7.5, 10, h) * (1 - smooth(19.5, 21.5, h)), ak = smooth(18.5, 20, h) * (1 - smooth(22.8, 24, h)); for (const q of YER) { const d = hypot(q[0] - x, q[1] - z); if (d < q[2]) y = max(y, (1 - (d / q[2]) ** 2) * max(q[3] * gu, q[4] * ak)); } D.yer = y; } const b = W.barlar; D.bar = b && b.uz < 95 && (b.ac || 0) > .45 ? 1 - b.uz / 95 : 0;
    { const wy = D.yaya && W.h ? W.waterY(x, z) : -1e4, de = wy > W.h?.(x, z) + .25, ay = D.y - 1.5; D.iskele = de && W.izmit && ay > wy + .3 && abs(ay - 1.75) > .004 && W.roadDist?.(x, z) > 1 ? 1 : 0; D.su = de && ay < wy - .03 ? 1 : 0; } // su üstünde tahta (1,75 m: marinanın taş rıhtımı), suyun içinde ıslak adım
  };
  O.cevre = cevre; O.uzakBak = uzakBak; O.bina = bina; O.oku = dt => {
    const Y = C.yaya?.(), yol = !!Y?.on && !!Y.yl, yy = Y?.on && !yol, P = C.P, me = Y?.on ? Y.pos : P.pos, v = yy ? Y.vel : P.vel, e = C.cam.matrixWorld.elements; D.x = me.x; D.y = me.y + (yy ? 1.5 : .4); D.z = me.z; D.a = e[0]; D.b = e[2]; D.vx = v?.x || 0; D.vz = v?.z || 0; D.yaya = yy ? 1 : 0; D.hiz = yy ? 0 : hypot(D.vx, D.vz); D.kisik = C.mode() === 'play' ? 0 : 1; D.icte = !yy && (snd.cab || 0) > .5 && !D.kisik ? 1 : 0; D.cam = ATES?.on ? 1 : 0; D.bina = KAR.disko?.ic ? 'kulup' : KAR.salon?.ic ? 'salon' : KAR.ev?.ic ? 'ev' : ''; if (U) { D.gece = U.uNight.value; D.ruz = U.uRuz?.value ?? 1; D.islak = U.uWet.value; } const st = ISL?.ST; D.yag = st ? st.yag : 0; D.saat = C.hour();
    if (!yy && !yol && P.nOn > 0 && dt > 0) { vs += (P.vel.y - vs) * min(1, dt * 9); const d = abs(P.vel.y - vs); if ((at -= dt) < 0 && d > .32 && D.hiz > 1.5 && !D.kisik) { at = .24; O.al('kapi'); O.cal('amort', null, smooth(.2, 1.7, d) * (D.icte ? 1.15 : .85)); } } else vs = P.vel.y; // kasis, çukur: amortisör
    if (snd.mrs > snd.c.currentTime + .1 && D.hiz > 1.2) snd.mrs = snd.c.currentTime; // hemen basıp gidene marş beklenmez
    if ((tc -= dt) > 0) return; tc = .12; no++; if (D.bina) { O.arL.length = 0; D.kal = D.sem = D.dar = D.ust = D.tun = D.iskele = 0; D.kafe = 999; if (yy) O.al('kapi'); return; } /* ayrı iç sahne: dışarısı son hâliyle, boğuk duyulur */ D.tun = W.inTunnel?.(D.x, D.z, me.y) ? 1 : 0;
    if (no % 4 === 0) cevre(); if (no % 8 === 1) uzakBak();
    const A = O.arL; A.length = 0; for (const c of C.traffic.L) if (abs(c.pos.x - D.x) < 100 && abs(c.pos.z - D.z) < 100) A.push(c); for (const [, g] of C.ghosts) if (g.v?.pos && g.v.vel && g.view?.g?.visible !== false && abs(g.v.pos.x - D.x) < 100 && abs(g.v.pos.z - D.z) < 100 && !(yol && hypot(g.v.pos.x - D.x, g.v.pos.z - D.z) < 3)) A.push(g.v); for (const b of C.race?.bots || []) if (b.v && abs(b.v.pos.x - D.x) < 100 && abs(b.v.pos.z - D.z) < 100) A.push(b.v);
    { let k = 0, sm = 0; const H = C.halk?.()?.L; if (H) for (const w of H) { const d2 = (w.x - D.x) ** 2 + (w.z - D.z) ** 2; if (d2 < 2025) { k += 1 / (1 + d2 / 81); if (D.yag > .1 && w.sm > .4 && d2 < 16) sm = max(sm, .5 * (1 - d2 / 16)); } } D.kal = k; D.sem = sm; }
    // arabaya binince anahtar ve marş; motor sesi marştan sonra gelir
    if (bitenYaya === 1 && !Y?.on && D.hiz < 3 && !D.kisik) { const e = snd.e?.E; if (e && !e.sn && O.B.get('kapi')?.b) { O.cal('anahtar', null, .8, .05); O.cal('mars', null, snd.trk ? 1.1 : .9, .32); snd.mrs = snd.c.currentTime + 1.12; } } if (yy) O.al('kapi'); bitenYaya = Y?.on ? 1 : 0;
  };
  // yakından yürüyenlerin adımı (adım başına yol alarak)
  O.adimlar = () => { if (!D.yaya || D.bina) return; const H = C.halk?.()?.L; if (!H) return; let n = 0; for (const w of H) { const dx = w.x - D.x, dz = w.z - D.z, d2 = dx * dx + dz * dz; if (d2 > 80) { w._ax = undefined; continue; } if (w._ax === undefined) { w._ax = w.x; w._az = w.z; continue; } const s = hypot(w.x - w._ax, w.z - w._az); if (s < .7) continue; w._ax = w.x; w._az = w.z; if (s > 2.5 || n++ > 1) continue; const d = Math.sqrt(d2); O.at('adim', (D.islak > .35 ? 30 : 5) + (R() * 5 | 0), .13 / (1 + (d / 2.4) ** 1.6), { pr: 1, hz: .92 + R() * .2, pan: clamp((dx * D.a + dz * D.b) / max(d, 1.5), -1, 1) * .7, lp: 9000 / (1 + d / 8) }); } };
  { const h0 = snd.hit; snd.hit = v => { if (v > 5) snd.kis(clamp(v / 16, 0, .8), .25); return h0.call(snd, v); }; } // sert çarpmada ortam kısılır
  // ayarlar
  const oku = () => KAR.depo('ses', o => { const n = (v, d) => Number.isFinite(v) ? clamp(v, 0, 1) : d; return { g: n(o.g, 1), o: n(o.o, 1), m: n(o.m, 1) }; }), uygula = () => { const d = oku(); snd.duzey?.(d.g, d.o, d.m); }; oku(); uygula();
  { const ref = (document.getElementById('sS') || document.getElementById('sMz'))?.closest('label'); if (ref) { let son = ref; for (const [k, ad] of [['g', 'Genel ses'], ['o', 'Ortam sesi'], ['m', 'Motor sesi']]) { const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'); l.className = 'set'; s.textContent = ad; i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.id = 'sS' + k; i.value = oku()[k]; i.oninput = () => { KAR.depo('ses')[k] = clamp(+i.value, 0, 1); uygula(); KAR.kaydet(); }; l.append(s, i); son.after(l); son = l; } ref.closest('section')?.addEventListener('pointerenter', () => { for (const k of ['g', 'o', 'm']) { const i = document.getElementById('sS' + k); if (i) i.value = oku()[k]; } uygula(); }); } }
  KAR.kanca('kare', dt => { try { O.kare(dt); } catch (e) { if (!O.hata) console.error('ortam sesi', O.hata = e); } });
  for (const [ad, k] of [['Uzaktan köpek', 'kopek'], ['Cam kırığı', 'cam'], ['Sac ezilmesi', 'sac'], ['Çay kaşığı', 'cay'], ['Kumru', 'kumru'], ['Karatavuk', 'karatavuk'], ['Marş', 'mars']]) (KAR.DENE ||= []).push({ bolum: 'Ses', ad, f: () => { O.al(SES[k][0]); setTimeout(() => O.cal(k, null, 1), O.B.get(SES[k][0])?.b ? 0 : 900); } });
  if (typeof window !== 'undefined' && window.__ufuk) window.__ufuk.SES = O;
}
