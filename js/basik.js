/* BASIK ARABA: sekme, yere sürtme, havalı süspansiyon.
   Sekme bir GÖRÜNÜŞ katmanıdır: tekerler ve sürüş (physics.js) hiç değişmez, yalnız gövde (view.b) tekerlerin üstünde oynar. Fabrika yüksekliğinde ve yüksek arabada katman hiç çalışmaz.
     sekOran(m, h0)      ayardan (okuMod) sekme gücü 0..1; h0: o arabanın en alçak ayarı (cm)
     sekEk(m, h0)        modSpec'e eklenen { sk: { q, f, z } } ya da null
     BSK.kur(C)          main.js bir kez; BSK.kare(dt) kendi arabası, BSK.konuk(view, v, dt, p) arkadaş arabası, BSK.goz(cam, kam) kamera
     BSK.ag              ağda giden küçük sayı (yalnız havalı süspansiyon takılıysa): (sayaç 0..63 * 3 + yer) * 3 + seviye + 1
   Havalı süspansiyon: parça kodu 'hav:1' (kariyer parça kaydı), takılı mı: KAR.sayi(id, 'hav'). Zıplama da yalnız görünüştür: duvara tırmanılmaz, uçulmaz. */
import { clamp, lerp, smooth, damp } from './util.js';
const { abs, min, max, hypot, exp, ceil, random, sqrt } = Math;

// ---------- ayardan sekme gücü ----------
const sert = m => m.sr < 5 ? lerp(.15, .45, m.sr / 5) : lerp(.45, 1, (m.sr - 5) / 5);
export function sekOran(m, h0) { if (!m) return 0; const d = -(m.hf + m.hr - 20) / 2, L = max(1, -h0), q = smooth(.4, 1, d / L) * min(1, .45 + L * .11) * sert(m) * lerp(1.15, .82, m.am / 10); return q < .03 ? 0 : min(1, q); }
export const sekEk = (m, h0) => { const q = sekOran(m, h0), d = -(m.hf + m.hr - 20) / 200; return d > .015 ? { sk: { q, f: 2.9 + 1.2 * sert(m), z: lerp(.07, .15, m.am / 10), d } } : null; };
export const sekSoz = (q, m) => q > .3 ? m.sr > 5 ? 'Alçak ve sert: araba seker' : 'Alçak: araba seker, sert yayda artar' : q > .08 ? 'Alçak: araba bozuk yolda hafif seker' : '';

// ---------- yolun küçük pürüzleri: [adım, ek adım, güç, ek güç] zemin türüne göre ----------
const ZEM = [[1.6, 2.2, .03, .05], [.9, .9, .12, .2], [.8, 1.2, .2, .34], [.9, 1.2, .22, .34], [1.5, 1.5, .1, .15], [.6, .9, .34, .42], [2, 2, .06, .1], [.7, .1, .2, .06]];
const BOY = .076, TAVAN = .088, YER = -.016, N = 24, G = 12.4; // bir vuruşun en çok yükselttiği (m), üst ve alt sınır; G: zıplamada düşüş ivmesi

// kilit parke sokak (yalnız İzmit): izmit-cizim.js'teki seçimin aynısı, zemin sorgusu bunu düz asfalt sayar
const kar = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; return (Math.imul(h, 0x5bd1e995) >>> 0) / 4294967296; }, PARKE = { 5: .16, 6: .5, 7: .14 };
export const parkeMi = w => !!PARKE[w?.c] && kar(w.name || 'y' + w.i) < PARKE[w.c];
let pkW = null, pkV = 0, pkT = 0; function parke(W, P, dt) { if ((pkT -= dt) > 0) return pkV; pkT = .5; if (!W.d?.ways || !W.nearestRoad || P.speed < 1) return pkV; const r = W.nearestRoad(P.pos.x, P.pos.z), w = r && r.d < (r.way?.hw || 3) + 1 ? r.way : null; if (w !== pkW) { pkW = w; pkV = parkeMi(w) ? 1 : 0; } return pkV; }

export class Sek {
  constructor() {
    this.y = new Float64Array(2); this.v = new Float64Array(2); this.r = this.rv = 0; // ön ve arka uç, yana yatma
    this.zy = new Float64Array(2); this.zv = new Float64Array(2); this.sv = new Float64Array(2); this.hd = 0; // havalı: zıplama yayı, seviye, hedef seviye (-1, 0, 1)
    this.len = new Float64Array(4).fill(-1); this.kD = new Float64Array(N); this.kA = new Float64Array(N); this.kb = this.ks = 0; // arka tekere sırası gelecek vuruşlar
    this.s = 0; this.nx = 2; this.jx = 14 + random() * 20; this.sp = 0; this.iv = 0; this.fr = 0; this.ft = 0; this.g = 1; this.vur = 0; this.vt = 0; this.ic = 0; this.oy = this.op = this.or = 0; this.uyku = 1; this.al = 0; this.n = -1; this.zt = 0; this.tas = 0;
  }
  it(e, a, f) { const y = this.y[e]; this.v[e] = max(this.v[e], min(this.v[e] + a * f, f * sqrt(max(0, TAVAN * TAVAN - y * y)))); this.uyku = 0; } // a: tepe yüksekliği (m), f: açısal hız
  // yol, fren, vites: gövdeyi uçlarından iter
  yol(P, K, w, dt, uzak) {
    const s = P.s, q = K.q, wb = s.zf - s.zr, sp = hypot(P.vel.x, P.vel.z), A = BOY * q; let on = 0, sur = 0; for (const t of P.wh) if (t.on) { on++; if (t.surf > sur) sur = t.surf; } if (!sur && this.tas) sur = 1;
    if (sp < .4 || !on) { this.sp = sp; for (let i = 0; i < 4; i++) this.len[i] = on ? P.wh[i].len : -1; if (this.iv < -3 && on) { this.it(0, A * .5, w); this.it(1, A * .25, w); } this.iv = 0; return; }
    const hz = smooth(.6, 9, sp) * (1 + .25 * smooth(14, 32, sp)); this.s += sp * dt;
    for (let k = 0; k < 6 && this.s >= this.nx; k++) { // küçük pürüz; arada bir yol eki
      const z = ZEM[sur] || ZEM[0]; let a = z[2] + z[3] * random(); if (sur < 2 && this.nx > this.jx) { a = .42 + .4 * random(); this.jx = this.nx + 15 + random() * 36; } a *= A * hz; this.it(0, a, w); this.rv += (random() - .5) * a * 9; this.kD[(this.kb + this.ks) % N] = this.nx + wb; this.kA[(this.kb + this.ks) % N] = a; if (this.ks < N) this.ks++; else this.kb = (this.kb + 1) % N; this.nx += z[0] + z[1] * random();
    } if (this.s >= this.nx) this.nx = this.s + 1;
    while (this.ks && this.kD[this.kb] <= this.s) { if (this.s - this.kD[this.kb] < 6) this.it(1, this.kA[this.kb], w); this.kb = (this.kb + 1) % N; this.ks--; }
    if (this.s > 1e4) { this.s -= 1e4; this.nx -= 1e4; this.jx -= 1e4; for (let i = 0; i < N; i++) this.kD[i] -= 1e4; }
    for (let i = 0; i < 4; i++) { const t = P.wh[i], l = t.on ? t.len : -1, o = this.len[i]; this.len[i] = l; if (l < 0 || o < 0) continue; const d = o - l - .32 * dt; if (d > 0 && d < .25) { const a = min(d * (uzak ? 1.1 : 1.9), .06) * q; this.it(i < 2 ? 0 : 1, a, w); this.rv += (i % 2 ? -1 : 1) * a * 5; } } // kaldırım, kasis, çukur: tekerin gerçek hareketi
    const iv = dt > 0 ? (sp - this.sp) / dt : 0; this.sp = sp; if (abs(iv) < 40) this.iv += (iv - this.iv) * min(1, dt * 9);
    if (this.iv < -5.2 && sp > 2) { this.fr = min(1, this.fr + dt * 2); if ((this.ft -= dt) < 0) { this.ft = .17; this.it(0, A * (.2 + .16 * random()), w); this.it(1, A * .1, w); } } else if (this.fr > .3 && this.iv > -2) { this.it(0, A * .45, w); this.it(1, A * .22, w); this.fr = 0; } else this.fr = max(0, this.fr - dt); // sert fren ve fren bırakma
    if (P.gear !== this.g) { if (P.gear > this.g && this.g > 0 && P.load > .5 && sp > 3) { const k = P.gear < 4 ? .55 : .35; this.it(1, A * k, w); this.it(0, A * k * .45, w); } this.g = P.gear; }
  }
  // tip 0 ön, 1 bütün, 2 arka; ritmi tutturan daha yükseğe çıkar
  sektir(tip) { let r = 0; for (let e = 0; e < 2; e++) { if (tip === 0 && e || tip === 2 && !e) continue; const yak = this.zy[e] < .05 && this.zv[e] < .7; if (this.zy[e] > .09) continue; const son = this.zt < .95 ? this['t' + e] || 0 : 0, h = yak && son ? min(.25, son + .05) : .1; this['t' + e] = h; this.zv[e] = sqrt(2 * G * max(.03, h - this.zy[e])); r = max(r, h); } if (r) this.zt = 0; this.uyku = 0; return r; }
  hesap(P, dt, uzak) {
    const s = P.s, K = s.sk, w = K ? K.f * 6.283 : 22; this.vur = 0; this.vt -= dt; this.zt += dt; if (K && K.q) this.yol(P, K, w, dt, uzak);
    const hiz = hypot(P.vel.x, P.vel.z); if (hiz > 4.5) this.hd = 0; const h = K ? K.d : -(((s.hF || 0) + (s.hR || 0)) / 2), al = min(0, h - (s.clr > .3 ? .05 : .07)) * (K ? 1 : .55), yuk = .075; this.al = al;
    for (let e = 0; e < 2; e++) { const t = this.hd < 0 ? max(al, -.6 * s.clr) : this.hd > 0 ? yuk : 0, d = t - this.sv[e]; if (d) { this.sv[e] += clamp(d, -dt * .11, dt * .13) * (e && abs(this.sv[0] - t) > .03 ? .35 : 1); this.uyku = 0; } }
    if (this.uyku) return false; let en = 0; const z = K ? K.z : .12, n = min(24, ceil(dt * 240)), d = dt / n;
    for (let i = 0; i < n; i++) {
      for (let e = 0; e < 2; e++) {
        this.v[e] += (-w * w * this.y[e] - 2 * z * w * this.v[e]) * d; this.y[e] += this.v[e] * d; if (this.y[e] < YER) { this.y[e] = YER; if (this.v[e] < 0) { if (-this.v[e] > this.vur) this.vur = -this.v[e]; this.v[e] *= -.5; } } // takoza oturunca geri seker
        if (this.zy[e] > 0 || this.zv[e] > 0) { this.zv[e] -= G * d; this.zy[e] += this.zv[e] * d; if (this.zy[e] <= 0) { this.zy[e] = 0; const c = -this.zv[e]; if (c > .4) this.vur = max(this.vur, c * .9); this.zv[e] = c > .5 ? c * .3 : 0; } }
      }
      this.rv += (-w * w * this.r - .3 * w * this.rv) * d; this.r += this.rv * d; if (abs(this.r) > .014) { this.r = clamp(this.r, -.014, .014); this.rv *= -.3; }
    }
    for (let e = 0; e < 2; e++) en = max(en, abs(this.y[e]), abs(this.v[e]) / w, this.zy[e], abs(this.zv[e]) * .1); if (en < 2e-4 && abs(this.r) < 1e-4 && hiz < .4) { this.y.fill(0); this.v.fill(0); this.r = this.rv = 0; this.uyku = 1; } return true;
  }
  // gövdeyi yerleştirir; tekerler yolda kalır, yalnız büyük zıplamada askı bitince kalkar
  giy(view, P, ic) {
    const s = P.s, b = view.b, k = this.ic += ((ic ? .5 : 1) - this.ic) * .2, wb = s.zf - s.zr, f = this.y[0] * k + this.zy[0] * (ic ? .6 : 1) + this.sv[0], a = this.y[1] * k + this.zy[1] * (ic ? .6 : 1) + this.sv[1]; this.oy = (a * s.zf - f * s.zr) / wb; this.op = (f - a) / wb; this.or = this.r * k;
    b.position.y = this.oy - s.comY; b.rotation.x = -this.op; b.rotation.z = this.or; for (let i = 0; i < 4; i++) { const u = this.zy[i < 2 ? 0 : 1] - .13; if (u > 0) view.wh[i].position.y += u; }
  }
}

// ---------- oyunla bağlantı ----------
let C = null, tuT = 0, tuB = 0, kv = 0, ky = 1, krt = 0, dg = null, dgA = 0, sesT = 0;
const ACIL = { pol: 1, amb: 1, itf: 1 }; // görevdeyken sektirilmez, siren kapalı olsa da
export const BSK = {
  sc: 0, say: 0, tip: 1, on: 0, id: '',
  kur(c) { C = c; const st = document.createElement('style'); st.textContent = '#hvb{right:calc(118px + var(--sr));bottom:calc(196px + var(--sb));width:88px;height:58px;font-size:18px;line-height:1.02;text-align:center;touch-action:none}#hvb small{display:block;font:600 12px/1 Barlow,Arial;opacity:.85}@media(orientation:portrait) and (max-width:820px){#hvb{right:calc(18px + var(--sr));bottom:calc(240px + var(--sb))}#low:not([hidden])~#hvb{bottom:calc(308px + var(--sb))}}#mod .hvk{display:grid;gap:8px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08)}#mod .hvk b{font:700 20px/1.1 var(--cond)}#mod .hvk p{margin:0;color:var(--mute);font:500 14px/1.3 Barlow,Arial}#mod .hvk .ik{display:grid;grid-template-columns:1fr 1fr;gap:8px}#mod .sekS{margin:0;padding:8px 12px;border-radius:10px;background:rgba(255,180,44,.16);color:var(--sun);font:700 17px/1.15 var(--cond)}#mod .sekS:empty{display:none}'; document.head.append(st); },
  // ---- takılı mı, kullanılabilir mi
  takili(id = C.SV.car) { const K = C.KAR; return !!(K?.parcaVar(id, 'hav:1') && K.sayi(id, 'hav')); },
  engel() { return C.mode() !== 'play' || C.yuru() || C.race.on || C.ms()?.sr || C.ms()?.J?.job && ACIL[C.SV.car] || C.P?.s.yuk || C.fr() ? 1 : 0; },
  al(view) { return view.sk ||= new Sek(); },
  sektir(tip) { const v = C.view(), P = C.P, k = this.al(v); if (P.speed > 3 || !k.sektir(tip)) return false; this.say = (this.say + 1) & 63; this.tip = tip; C.snd.hiss(.16, .1, 1900); C.snd.tone(150, 62, .1, .1, 'sine'); return true; },
  seviye() { const k = this.al(C.view()); k.hd = k.hd > 0 ? k.al < -.008 ? -1 : 0 : k.hd < 0 ? 0 : 1; k.uyku = 0; C.snd.hiss(k.hd < 0 ? .75 : .5, .12, k.hd < 0 ? 2600 : 1500); C.toast(k.hd > 0 ? 'Süspansiyon yüksek' : k.hd < 0 ? 'Süspansiyon alçak' : 'Süspansiyon sürüş yüksekliğinde', 1.6); },
  // tek tuş ya da tek düğme: kısa bas sektir, basılı tut yüksekliği değiştir
  tus(dt) {
    const v = C.SV.car; if (this.id !== v || (krt -= dt) < 0) { this.id = v; krt = .5; this.on = this.takili(v) ? 1 : 0; } const izin = this.on && !this.engel() && C.P.speed < 3; this.dugme(izin); const bas = izin && C.keys.Digit6 && !C.KAR.imlec ? 1 : 0;
    if (bas) { tuT += dt; if (tuT > .38 && !tuB) { tuB = 1; this.seviye(); } } else { if (tuT > 0 && !tuB && izin) this.sektir(C.keys.KeyA || C.keys.ArrowLeft ? 0 : C.keys.KeyD || C.keys.ArrowRight ? 2 : 1); tuT = tuB = 0; }
  },
  dugme(on) {
    on = on && C.touch() ? 1 : 0; if (on && !dg) { dg = C.el('div', 'ped'); dg.id = 'hvb'; dg.append('Sektir', C.el('small', '', 'tut: yükseklik')); document.getElementById('low').after(dg); let t = 0, y = 0, id = null, z = 0; const son = e => { if (e.pointerId !== id) return; id = null; clearTimeout(z); dg.classList.remove('on'); if (e.type === 'pointerup' && t && !this.engel()) { const d = e.clientY - y; this.sektir(d < -22 ? 0 : d > 22 ? 2 : 1); } t = 0; }; dg.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; t = 1; y = e.clientY; try { dg.setPointerCapture(id); } catch { } dg.classList.add('on'); z = setTimeout(() => { if (t) { t = 0; if (!this.engel() && C.P.speed < 3) this.seviye(); } }, 380); }); for (const n of ['pointerup', 'pointercancel']) dg.addEventListener(n, son); }
    if (dg && dgA !== on) { dgA = on; dg.hidden = !on; dg.style.display = on ? '' : 'none'; }
  },
  // ---- her karede, kendi arabası (view.update'ten hemen sonra)
  kare(dt) {
    const v = C.view(), P = C.P; if (!v) return; this.tus(dt); const s = P.s; if (!s.sk && !v.sk) return; if (C.race.on && !C.race.net && C.mode() !== 'play') dt = 0; /* yarış duraklatıldı: araba donuk, gövde de donar */ const k = this.al(v), ic = C.ick.on && C.ick.view === v; if (s.sk?.q) k.tas = parke(C.W, P, dt); k.hesap(P, dt); if (C.race.on || s.yuk) k.hd = 0; k.giy(v, P, ic); if (k.vur > .3) this.ses(k, k.vur, 1, P.speed); if (C.mode() === 'play' && !C.yuru()) this.surt(v, P, k, dt);
  },
  ses(k, g, u, sp) { if (k.vt > 0 || !C.snd.c) return; k.vt = .1; const a = min(1, g / 1.5) * u; if (a < .04) return; C.snd.tone(92 + 20 * random(), 46, .075, .13 * a, 'sine'); C.snd.hiss(.045, .1 * a, 320); },
  // ---- arkadaş arabası
  konuk(v, c, dt, p) {
    const s = c.s; if (!s.sk && !v.sk && !(p.hv >= 0)) return; const d = hypot(c.pos.x - C.cam.position.x, c.pos.z - C.cam.position.z); if (d > 110) return; const k = this.al(v);
    if (p.hv >= 0) { const n = p.hv / 9 | 0, t = (p.hv / 3 | 0) % 3, l = p.hv % 3 - 1; if (k.n < 0) k.n = n; else if (k.n !== n && k.zt > .16) { k.n = n; if (hypot(c.vel.x, c.vel.z) < 4.5 && k.sektir(t) && d < 30) C.snd.hiss(.14, .05 * (1 - d / 30), 1900); } if (k.hd !== l) { k.hd = l; k.uyku = 0; } }
    k.hesap(c, min(dt, .05), 1); k.giy(v, c, C.ick.on && C.ick.view === v); if (k.vur > .3 && d < 26) this.ses(k, k.vur, .5 * (1 - d / 26), 0);
  },
  // ---- içeriden, kaput ve tampon kamerası: göz gövdeyle birlikte oynar, ufuk az kıpırdar
  goz(cam, kam) {
    const ick = C.ick, v = ick.on ? ick.view : kam === 2 || kam === 3 ? C.view() : null, k = v?.sk; if (!k || k.uyku && !k.sv[0] && !k.sv[1] || !ick.on && (C.mode() !== 'play' || C.yuru() || C.fr() || C.ms()?.kam)) return; const q = cam.position, g = v.g.position, x = q.x - g.x, y = q.y - g.y, z = q.z - g.z;
    const Q = v.g.quaternion, ux = 2 * (Q.x * Q.y - Q.w * Q.z), uy = 1 - 2 * (Q.x * Q.x + Q.z * Q.z), uz = 2 * (Q.y * Q.z + Q.w * Q.x), fx = 2 * (Q.x * Q.z + Q.w * Q.y), fy = 2 * (Q.y * Q.z - Q.w * Q.x), fz = 1 - 2 * (Q.x * Q.x + Q.y * Q.y), dz = x * fx + y * fy + z * fz, h = (k.oy + k.op * dz) * (ick.on ? .9 : 1); q.x += ux * h; q.y += uy * h; q.z += uz * h;
    cam.updateMatrix(); const m = cam.matrix.elements, yon = -(m[8] * fx + m[9] * fy + m[10] * fz); if (abs(yon) > .3) cam.rotateX(k.op * .45 * yon);
  },
  // ---- yere sürtme: yalnız alçaltılmış arabada
  surt(v, P, k, dt) {
    const s = P.s, W = C.W, hF = s.hF || 0, hR = s.hR || 0; if (hF + hR > -.03 && !k.sv[0]) { this.sc = 0; return; } const sp = P.speed; let d = 9, bx = 0, by = 0, bz = 0, sf = 0; if (sp > 1.2 && P.up.y > .5) {
      ky = -ky; const g = v.g.position, F = P.fw, L = P.lf, U = P.up, y0 = s.clr - s.comY + k.oy, X = s.W * .4 * ky; for (let i = 0; i < 3; i++) { const z = i === 0 ? s.L * .45 : i === 1 ? -s.L * .45 : (s.zf + s.zr) / 2, y = y0 + k.op * z, x = g.x + L.x * X + U.x * y + F.x * z, Y = g.y + L.y * X + U.y * y + F.y * z, Z = g.z + L.z * X + U.z * y + F.z * z, q = W.ground(x, Z, Y + .35), a = Y - q.y; if (a < d && a > -.5) { d = a; bx = x; by = q.y; bz = Z; sf = q.s; } }
    }
    const deg = d < .012 || P.scrape > .5 && P.scrape !== this.yz && P.sx !== undefined && P.sy < P.pos.y - s.comY + .3; this.sc = deg ? 1 : max(0, this.sc - dt * 9); if (!this.sc) return; if (deg && d < .05) { this.x = bx; this.y = by; this.z = bz; this.sf = sf; } else if (deg) { this.x = P.sx; this.y = P.sy; this.z = P.sz; this.sf = 0; } const u = this.sc * smooth(1.2, 12, sp);
    if (deg) { const f = 1 - dt * .035; P.vel.x *= f; P.vel.z *= f; } P.scrape = this.yz = max(P.scrape, sp * .55 * this.sc); /* yz: bizim yazdığımız değer; fizik adımı olmayan karede (120 Hz üstü ekran) yeni sürtme sayılmaz */ if (this.sf < 2) P.sx = this.x, P.sy = this.y, P.sz = this.z; // küçücük yavaşlama; sürtme sesini snd.update çalar
    if (deg && (sesT -= dt) < 0) { sesT = .16 + random() * .12; if (this.sf < 2 || this.sf === 7) C.snd.hiss(.1 + .08 * u, .1 * u, 2300 + 900 * random()); C.snd.tone(210, 120, .05, .06 * u, 'triangle'); }
    if (!deg) return; if (this.sf === 2 || this.sf === 3 || this.sf === 4) { if (random() < dt * 14 * u) C.fx.puff(this.x, this.y + .06, this.z, 1, [.55, .47, .36], .8, 1.5); return; }
    kv = min(9, kv + dt * (50 + 130 * u)); while (kv >= 1) { kv--; const y = random() - .5, b = .25 + .45 * random(); C.fx.add(this.x + P.lf.x * y * .5, this.y + .03, this.z + P.lf.z * y * .5, P.vel.x * b + P.lf.x * y * 5, .5 + random() * 2.4, P.vel.z * b + P.lf.z * y * 5, .22 + random() * .42, .045 + random() * .04, 0, 10, 5.2, 1.7, -1, 8, .5); }
  },
  get ag() { if (!this.on) return undefined; const k = C.view()?.sk; return (this.say * 3 + this.tip) * 3 + (k?.hd || 0) + 1; },
  // ---- modifiyeci: ayar yanındaki söz, önizleme ve satış kartı
  dene(a = .8) { const v = C.view(), s = C.P.s; if (!v || !s.sk?.q) return; const k = this.al(v), w = s.sk.f * 6.283; k.it(0, BOY * s.sk.q * a, w); k.it(1, BOY * s.sk.q * a * .55, w); },
  soz(el, m, h0, id) { const q = sekOran(m, h0), t = sekSoz(q, m), e = this.sq; if (el.textContent !== t) el.textContent = t; if (q > .3 && e?.id === id && !(e.q > .3)) setTimeout(() => this.dene(1), 60); this.sq = { id, q }; }, // sekme sınırı geçilince araba bir kez seker
  // I: sekmenin içi, id: araba, n: fiyat, tl: yazıcı, ciz: yeniden çiz
  kart(I, id, n, tl, ciz) {
    const K = C.KAR, el = C.el, var_ = K.parcaVar(id, 'hav:1'), tk = this.takili(id), d = el('div', 'hvk'), ik = el('div', 'ik'), b = (t, f, c = '') => { const q = el('button', 'btn' + c, t); q.onclick = () => { C.snd.click(); f(); }; ik.append(q); return q; };
    d.append(el('b', '', 'Havalı süspansiyon' + (var_ ? tk ? ' (takılı)' : ' (sökülü)' : '')), el('p', '', 'Dururken araba yere iner, yükselir, sektirince zıplar. ' + (C.touch() ? 'Sektir düğmesi: kısa bas sektir, basılı tut yüksekliği değiştir, yukarı ya da aşağı kaydır: ön ya da arka.' : '6 tuşu: kısa bas sektir, basılı tut yüksekliği değiştir. A ile ön, D ile arka.')));
    b('Dene', () => { const k = this.al(C.view()); k.sektir([1, 0, 1, 2][(this.dn = (this.dn | 0) + 1) & 3]); C.snd.hiss(.16, .1, 1900); }); if (var_) b(tk ? 'Sök' : 'Tak', () => { K.sayiYaz(id, 'hav', tk ? 0 : 1); this.id = ''; ciz(); }, tk ? '' : ' sea'); else { const q = b(tl(n) + ' öde', () => { if (K.para < n) { C.toast(tl(n - K.para) + ' eksik', 2.6); return; } if (!K.parcaAl(id, ['hav:1'], n, 'Havalı süspansiyon')) { C.toast('İşlem yapılamadı, paran duruyor', 3); return; } K.sayiYaz(id, 'hav', 1); this.id = ''; C.snd.ding(); C.toast(C.touch() ? 'Havalı süspansiyon takıldı. Dururken Sektir düğmesi çıkar' : 'Havalı süspansiyon takıldı. Dururken 6 tuşu sektirir', 3.4); ciz(); }, ' sea'); q.disabled = K.para < n; q.id = 'hvAl'; }
    d.append(ik); const y = [...I.children].find(e => e.textContent === 'Yaylan'); y ? y.after(d) : I.append(d);
  },
};
