// Araç dinamiği, çarpışmalar ve devrilebilir nesneler
import { clamp, lerp, smooth, wrapA } from './util.js';
import { SURF_MU, SURF_ROLL } from './world.js'; import { surusEk } from './arabalar.js';

const G = 9.81;
export const rotV = (q, x, y, z, o) => { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); o.x = x + q.w * tx + q.y * tz - q.z * ty; o.y = y + q.w * ty + q.z * tx - q.x * tz; o.z = z + q.w * tz + q.x * ty - q.y * tx; return o; };
const invV = (q, x, y, z, o) => rotV({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, x, y, z, o);
export const qYaw = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const qInt = (q, w, dt) => { const x = w.x * dt / 2, y = w.y * dt / 2, z = w.z * dt / 2, a = q.x, b = q.y, c = q.z, d = q.w; q.x += x * d + y * c - z * b; q.y += y * d + z * a - x * c; q.z += z * d + x * b - y * a; q.w += -x * a - y * b - z * c; const l = 1 / Math.hypot(q.x, q.y, q.z, q.w); q.x *= l; q.y *= l; q.z *= l; q.w *= l; };
const V = () => ({ x: 0, y: 0, z: 0 });

// Araç özellikleri
const base = { rest: .3, steer: .62, eng: { idle: 900, red: 7200 }, finalR: 3.6, gears: [3.6, 2.3, 1.65, 1.25, 1, .82], rev: 3.4, cda: .62, df: 1.1, brake: 5200, bias: .6, hz: 2, zeta: .42, arb: 9000, comY: .48, lockR: .25, lockF: .1, lockC: .15, tcs: 1, esp: 1, lim: .98, off: 1, road: 1, sound: 'v6' }; // esp: savrulmayı toplama gücü, lim: tam direksiyonda istenen tutuş payı
export const TIR_YUK = { m: 14500, brake: 34000, yuk: 1 }; // dorse takılıyken
export const SPECS = {
  gt: { ...base, name: 'Şimşek GT', cls: 'S1', desc: 'Süper spor · 4 çeker · asfaltın kralı', m: 1420, L: 4.55, W: 1.98, H: 1.2, zf: 1.32, zr: -1.3, tr: .84, r: .345, rw: .3, clr: .13, tq: 720, red: 8400, eng: { idle: 1000, red: 8400 }, gears: [3.4, 2.4, 1.8, 1.42, 1.14, .92], finalR: 3.7, split: .32, hz: 2.5, df: 2.4, road: 1.27, off: .93, comY: .42, sound: 'v10', rest: .2 },
  rally: { ...base, name: 'Poyraz RS', cls: 'A', desc: 'Ralli hatchback · her zeminde çevik', m: 1230, L: 4.15, W: 1.86, H: 1.46, zf: 1.28, zr: -1.26, tr: .78, r: .33, rw: .24, clr: .19, tq: 520, eng: { idle: 950, red: 7600 }, gears: [3.4, 2.25, 1.65, 1.27, 1.02, .84], finalR: 4, split: .5, hz: 1.9, road: 1.13, off: 1.28, esp: .8, comY: .46, sound: 'i4', rest: .32, lockC: .3 },
  suv: { ...base, name: 'Bozkır 4x4', cls: 'D', desc: 'Arazi canavarı · arazi vitesi ve kilitli diferansiyel', m: 1950, L: 4.35, W: 1.96, H: 1.98, zf: 1.32, zr: -1.32, tr: .82, r: .46, rw: .32, clr: .36, tq: 560, eng: { idle: 750, red: 5200 }, gears: [4.2, 2.6, 1.7, 1.25, 1, .8], finalR: 4.1, split: .5, hz: 1.55, road: .97, off: 1.43, brake: 8200, comY: .66, cda: 1.05, df: .3, sound: 'v8d', rest: .52, zeta: .5, arb: 5000, lockC: .5, lockR: .5, lockF: .3, crawl: 1 },
  mus: { ...base, name: 'Kartal V8', cls: 'A', desc: 'Kaslı coupé · arkadan itiş · drift ustası', m: 1610, L: 4.8, W: 1.95, H: 1.36, zf: 1.42, zr: -1.4, tr: .82, r: .355, rw: .29, clr: .16, tq: 740, eng: { idle: 800, red: 6800 }, gears: [3.3, 2.2, 1.6, 1.22, 1, .8], finalR: 3.5, split: 0, hz: 2, road: 1.14, off: .95, esp: .42, comY: .47, sound: 'v8', tcs: .72, lockR: .5 },
  yil: { ...base, name: 'Yılkı 5.0', cls: 'A', desc: 'Uzun kaputlu fastback, V8 kükremesi', m: 1720, L: 4.8, W: 1.94, H: 1.38, zf: 1.4, zr: -1.36, tr: .82, r: .36, rw: .3, clr: .15, tq: 700, eng: { idle: 750, red: 7200 }, gears: [3.4, 2.3, 1.68, 1.28, 1, .78], finalR: 3.7, split: 0, hz: 2.1, road: 1.17, off: .93, esp: .65, comY: .46, sound: 'v8', tcs: .85, lockR: .45 },
  kale: { ...base, name: 'Kale V8', cls: 'B', desc: 'Lüks arazi aracı, güçlü V8, arazi vitesi', m: 2480, L: 4.6, W: 1.95, H: 1.97, zf: 1.4, zr: -1.42, tr: .82, r: .44, rw: .32, clr: .32, tq: 860, eng: { idle: 700, red: 6200 }, gears: [3.9, 2.5, 1.7, 1.28, 1, .78], finalR: 3.9, split: .45, hz: 1.7, road: 1.03, off: 1.33, comY: .68, cda: 1, df: .4, brake: 9800, sound: 'v8', rest: .46, zeta: .52, arb: 12000, lockC: .5, lockR: .45, lockF: .25, crawl: 1 },
  sup: { ...base, name: 'Sungur Turbo', cls: 'A', desc: 'Doksanların efsane çizgisi, sıralı altı ve turbo', m: 1510, L: 4.52, W: 1.84, H: 1.28, zf: 1.28, zr: -1.27, tr: .775, r: .325, rw: .27, clr: .14, tq: 680, eng: { idle: 850, red: 7600 }, gears: [3.5, 2.35, 1.7, 1.31, 1.04, .82], finalR: 3.7, split: 0, hz: 2.2, road: 1.2, off: .93, esp: .65, comY: .44, df: .9, sound: 'i6', tcs: .8, lockR: .5 },
  ran: { ...base, name: 'Korucu 4x4', cls: 'C', desc: 'Çift kabin kamyonet, dizel tork, arazi vitesi', m: 2320, L: 5.36, W: 2.0, H: 1.9, zf: 1.62, zr: -1.65, tr: .83, r: .415, rw: .29, clr: .29, tq: 780, eng: { idle: 750, red: 4800 }, gears: [4.4, 2.8, 1.85, 1.35, 1, .78], finalR: 3.7, split: .42, hz: 1.65, road: 1.02, off: 1.37, comY: .64, cda: .95, df: .3, brake: 9000, sound: 'v8d', rest: .46, zeta: .52, arb: 9000, lockC: .5, lockR: .5, lockF: .15, crawl: 1 },
  tof: { ...base, name: 'Atmaca 1.6', cls: 'D', desc: 'Doksanların köşeli sedanı, arkadan itiş', m: 1010, L: 4.26, W: 1.65, H: 1.4, zf: 1.34, zr: -1.15, tr: .68, r: .29, rw: .172, clr: .14, tq: 108, eng: { idle: 850, red: 6300 }, gears: [3.67, 2.1, 1.36, 1, .84], finalR: 3.9, split: 0, hz: 1.45, zeta: .36, arb: 3200, road: 1.07, off: .98, esp: .34, comY: .5, cda: .84, df: .2, brake: 3700, sound: 'i4k', rest: .38, tcs: 0, lockR: .45, steer: .66 },
  tir: { ...base, name: 'Anadolu 500', cls: 'TIR', desc: 'Ağır çekici, dorse takılabilir', m: 7600, L: 5.96, W: 2.5, H: 3.66, zf: 1.55, zr: -2.15, tr: 1.03, r: .5, rw: .34, clr: .4, tq: 2300, rev: 5, eng: { idle: 600, red: 2600 }, gears: [5.2, 3.9, 2.9, 2.2, 1.68, 1.3, 1.02], finalR: 3.1, split: 0, hz: 1.55, road: .94, off: 1.1, lim: .78, comY: .92, cda: 3.4, df: .2, brake: 30000, sound: 'v8d', rest: .3, zeta: .55, arb: 90000, lockR: .5, steer: .7, iw: 60, eye: [2.35, 3.15] },
};
Object.assign(SPECS, { tak: { ...base, name: 'Sarı Taksi', cls: 'D', desc: 'Dört kapılı aile sedanı, dizel, önden çekiş', m: 1340, L: 4.56, W: 1.8, H: 1.47, zf: 1.36, zr: -1.3, tr: .765, r: .318, rw: .208, clr: .15, tq: 290, eng: { idle: 800, red: 4900 }, gears: [3.9, 2.2, 1.45, 1.05, .82, .66], finalR: 3.7, split: 1, hz: 1.6, zeta: .4, arb: 6200, road: 1.05, off: .98, comY: .5, cda: .68, df: .4, brake: 4900, sound: 'v8d', rest: .34, lockC: 0, lockF: .15 },
  pol: { ...base, name: 'Devriye', cls: 'C', desc: 'Polis devriye sedanı, turbo motor, sert yay', m: 1420, L: 4.56, W: 1.8, H: 1.47, zf: 1.36, zr: -1.3, tr: .765, r: .318, rw: .208, clr: .15, tq: 420, eng: { idle: 850, red: 6700 }, gears: [3.6, 2.25, 1.6, 1.22, .98, .8], finalR: 3.9, split: 1, hz: 1.85, zeta: .44, arb: 8200, road: 1.14, off: 1.02, comY: .48, cda: .66, df: .9, brake: 5900, sound: 'i4', rest: .31, lockC: 0, lockF: .3 } }); // taksi, devriye

Object.assign(SPECS, { amb: { ...base, name: '112 Ambulans', cls: 'D', desc: 'Yüksek tavanlı ambulans, dizel, arkadan itiş', m: 3250, L: 5.94, W: 2.02, H: 2.72, zf: 1.97, zr: -1.67, tr: .86, r: .35, rw: .235, clr: .22, tq: 690, eng: { idle: 780, red: 4300 }, gears: [4.3, 2.6, 1.75, 1.28, 1, .82], finalR: 3.75, split: 0, hz: 1.45, zeta: .52, arb: 9000, road: .93, off: 1.02, comY: .74, cda: 1.7, df: .25, brake: 10500, sound: 'v8d', rest: .4, lockR: .3, steer: .66 } });
Object.assign(SPECS, { itf: { ...base, name: 'Arazöz', cls: 'İtfaiye', desc: 'Su tankı, ekip kabini ve tavanda su topu', agir: 1, m: 14000, L: 8, W: 2.5, H: 3.3, zf: 2.6, zr: -1.85, tr: 1.03, r: .5, rw: .34, clr: .4, tq: 1600, rev: 5, eng: { idle: 600, red: 2600 }, gears: [5.6, 4.0, 2.9, 2.15, 1.62, 1.25, 1.0], finalR: 4.1, split: 0, hz: 1.45, road: .94, off: 1.1, lim: .78, comY: 1.0, cda: 5.2, df: .2, brake: 56000, sound: 'v8d', rest: .3, zeta: .52, arb: 90000, lockR: .5, steer: .72, iw: 80, eye: [2.32, 4.12] } });
surusEk(SPECS, base); // sonradan eklenen arabalar (arabalar.js)
const tut = (s, f, wet) => SURF_MU[f] * (f < 2 ? s.road * (1 - .19 * wet) : s.off); // zeminin bu araçtaki tutuşu
let Q = 0, A = 0; const AY0 = { g: 0, a: 0, b: 1, o: 1, p: 1, f: 1 }; // this.ay: motor ve fren ayarı (motorses.js)
export const CARP = { f: null }; // js/hasar.js: f(araç, x, z, nx, nz, hız, öbürü, y)
export class Vehicle {
  constructor(world, spec) {
    this.w = world; this.pos = V(); this.q = qYaw(0); this.vel = V(); this.av = V(); this.pp = V(); this.pq = qYaw(0);
    this.fw = V(); this.up = V(); this.lf = V(); this.f = V(); this.tq = V(); this.events = []; this.samples = 5; this.setSpec(spec); this.nitro = 1;
  }
  setSpec(s) {
    this.s = s; const m = s.m; this.I = { x: m * (s.L * s.L + s.H * s.H) / 12 * .95, y: m * (s.L * s.L + s.W * s.W) / 12 * .95, z: m * (s.W * s.W + s.H * s.H) / 12 * 1.15 };
    this.k = m / 4 * (s.hz * 6.283) ** 2; this.c = 2 * s.zeta * Math.sqrt(this.k * m / 4); this.sag = m * G / 4 / this.k; this.L0 = Math.max(s.rest, this.sag + .05);
    this.hy = s.r + this.L0 - this.sag - s.comY; // askı üst noktası (kütle merkezine göre)
    this.wh = [0, 1, 2, 3].map(i => ({ x: (i % 2 ? -1 : 1) * s.tr, z: i < 2 ? s.zf : s.zr, f: i < 2, len: this.L0, cmp: 0, w: 0, ang: 0, N: 0, on: false, slip: 0, sr: 0, sa: 0, surf: 0, cx: 0, cy: 0, cz: 0, b: 0, mN: 0, Iw: s.iw || 1.1 + s.r * 1.4, hy: this.hy - ((i < 2 ? s.hF : s.hR) || 0), Lb: Math.max(this.sag + .03, this.L0 + ((i < 2 ? s.bF : s.bR) || 0)), gm: (i < 2 ? s.gF : s.gR) || 1 })); // hF/hR: ayarlı askı yüksekliği (m), Lb: takoz başlangıcı, gm: kamber tutuş payı (modifiye.js)
    this.gear = 1; this.rpm = s.eng.idle; this.shiftT = 0; this.steer = 0; this.low = false; this.flip = 0; this.air = 0; this.hb = 0; this.thr = 0; this.brk = 0; this.load = 0; this.sf = 0; this.dm = 0; this.yum = 0; this.mA = SURF_MU[0] * s.road;
  }
  place(x, z, yaw, y) { const g = this.w.ground(x, z, y ?? 1e9); this.pos.x = x; this.pos.z = z; this.pos.y = g.y + this.s.comY + .12; this.q = qYaw(yaw); if (y === undefined) { const n = g, f = { x: Math.sin(yaw), z: Math.cos(yaw) }, p = Math.atan2(-(f.x * n.nx + f.z * n.nz), n.ny), c = Math.cos(-p / 2), s = Math.sin(-p / 2), q = this.q; this.q = { x: q.w * s, y: q.y * c, z: -q.y * s, w: q.w * c }; } Object.assign(this.vel, V()); Object.assign(this.av, V()); for (const w of this.wh) { w.w = 0; w.len = this.L0 - this.sag; w.cmp = this.sag; } this.gear = 1; this.flip = 0; this.sync(); this.axes(); }
  sync() { Object.assign(this.pp, this.pos); Object.assign(this.pq, this.q); }
  axes() { rotV(this.q, 0, 0, 1, this.fw); rotV(this.q, 0, 1, 0, this.up); rotV(this.q, 1, 0, 0, this.lf); }
  get yaw() { return Math.atan2(this.fw.x, this.fw.z); }
  get speed() { return Math.hypot(this.vel.x, this.vel.y, this.vel.z); }
  force(fx, fy, fz, px, py, pz) { const f = this.f, t = this.tq; f.x += fx; f.y += fy; f.z += fz; t.x += py * fz - pz * fy; t.y += pz * fx - px * fz; t.z += px * fy - py * fx; }
  impulse(jx, jy, jz, px, py, pz) { const s = this.s.m; this.vel.x += jx / s; this.vel.y += jy / s; this.vel.z += jz / s; this.addAng(py * jz - pz * jy, pz * jx - px * jz, px * jy - py * jx); }
  addAng(tx, ty, tz) { const l = invV(this.q, tx, ty, tz, this._t || (this._t = V())); rotV(this.q, l.x / this.I.x, l.y / this.I.y, l.z / this.I.z, l); this.av.x += l.x; this.av.y += l.y; this.av.z += l.z; }
  torque(rpm) { const x = rpm / this.s.eng.red; if (this.s.elk) return x > 1 ? 0 : Math.min(1, this.s.elk / Math.max(x, .001)) * smooth(1.005, .985, x); return x > 1 ? 0 : clamp(.62 + 1.05 * x - .78 * x * x, 0, 1) * smooth(1.005, .985, x); }

  step(dt, inp) {
    const s = this.s, W = this.w, v = this.vel, av = this.av, p = this.pos, ay = this.ay || s.ay || AY0; this.axes(); const { fw, up, lf } = this;
    this.f.x = this.f.z = this.tq.x = this.tq.y = this.tq.z = 0; this.f.y = -s.m * G;
    const vf = v.x * fw.x + v.y * fw.y + v.z * fw.z, vl = v.x * lf.x + v.y * lf.y + v.z * lf.z, spd = this.speed, wet = W.wet || 0;
    // --- vites / pedal mantığı
    let thr = clamp(inp.t || 0, 0, 1), brk = clamp(inp.b || 0, 0, 1); const hb = inp.h ? 1 : 0; this.hb = hb;
    if (this.gear >= 0) { if (brk > .05 && thr < .05 && vf < .7) { this.gear = -1; } }
    else if (thr > .05) { if (vf > -.7) this.gear = 1; else { brk = thr; thr = 0; } }
    if (this.gear === -1 && brk > .05 && (inp.t || 0) < .05) { thr = brk * .8; brk = 0; } brk = Math.min(1, brk * ay.p);
    // patinaj: dururken gazla birlikte fren ya da el freni. İtiş tekerleri boşa döner, öbür dingil arabayı tutar; bırakınca hızla dönen tekerle kalkar
    const on2 = s.split > .6; if (this.pat) { if (!inp.pt || thr < .25 || !(brk > .15 || hb) || spd > 7 || this.gear < 1) this.pat = 0; } else if (inp.pt && thr > .35 && (brk > .3 || hb) && spd < 2.6 && this.gear > 0 && !this.low && this.nOn > 2) { this.pat = 1; this.pg = 0; } const pat = this.pat; if (pat) this.pg = Math.min(1, this.pg + dt * 1.7);
    const low = this.low && s.crawl, gr = (this.gear < 0 ? -s.rev : s.gears[this.gear - 1]) * s.finalR * (low ? 2.4 : 1) * (1 + (ay.o - 1) * Math.max(0, this.gear - 1) / Math.max(1, s.gears.length - 1));
    // --- direksiyon: tam basış lastiğin tutuş sınırına denk gelir; tuşa geçiş hızla yavaşlar; kayınca ters direksiyon desteği
    const wb = s.zf - s.zr, beta = spd > 4 ? Math.atan2(vl, Math.abs(vf)) : 0, st = clamp(inp.s || 0, -1, 1), wh = this.wh;
    this.mA += ((tut(s, wh[0].surf, wet) + tut(s, wh[1].surf, wet) + tut(s, wh[2].surf, wet) + tut(s, wh[3].surf, wet)) / 4 - this.mA) * Math.min(1, dt * 7); // dört tekerin ortalaması: bir teker banketteyken direksiyon sıçramaz
    let yum = 0; for (const w of wh) if (w.surf > 1) yum += .25; yum = this.yum += (yum - this.yum) * Math.min(1, dt * 7);
    const aw = this.mA * (G + s.df * vf * vf / s.m) * s.lim, pay = .05 + .05 * yum, kU = this.kU = pay / aw, dMax = this.dMax = Math.min(s.steer, Math.atan(wb * aw / Math.max(vf * vf, 1)) + pay);
    const hz = smooth(8, 36, spd), dS = (this.sf += (st - this.sf) * Math.min(1, dt * (inp.analog ? lerp(46, 34, hz) : lerp(36, 22, hz)) * (1 - .4 * smooth(36, 72, spd)))) * dMax;
    let tgt = dS; if (vf > 5) tgt += clamp(beta * .72, -.45, .45) * smooth(5, 12, spd) * (1 - .35 * Math.abs(st)); tgt = clamp(tgt, -s.steer, s.steer); const rate = (inp.analog ? 5.6 : 4.2) * dt; this.steer += clamp(tgt - this.steer, -rate, rate);
    // bilerek kaydırma: el freni açar, gazla sürer; yoksa denge desteği tam çalışır
    const ab = Math.abs(beta); if (hb && spd > 5) this.dm = 1; else if (!(ab > .13 && thr > .3 && spd > 5)) this.dm = Math.max(0, this.dm - dt * 1.7); const esp = s.esp * (1 - .85 * this.dm) * (wh[2].surf < 2 ? 1 : .55), bL = .1 + .1 * (1 - s.esp);
    // --- askı
    let nOn = 0; const ns = this.samples; let drv = 0, dn = 0; const sN = wh[0].N + wh[1].N + wh[2].N + wh[3].N; // arazi vitesi: kilitli diferansiyel, güç yüke göre dağılır
    for (let i = 0; i < 4; i++) {
      const w = wh[i], hx = w.x, hz = w.z, r = rotV(this.q, hx, w.hy, hz, w._r || (w._r = V())), px = p.x + r.x, py = p.y + r.y, pz = p.z + r.z, uy = Math.max(up.y, .25);
      const d = w.f ? this.steer * (1 + (hx * this.steer < 0 ? -.06 : .06)) : 0, cs = Math.cos(d), sn = Math.sin(d); w.sd = d;
      const wx = fw.x * cs + lf.x * sn, wy = fw.y * cs + lf.y * sn, wz = fw.z * cs + lf.z * sn; let best = this.L0; w.on = false;
      if (up.y > .15) for (let q = 0; q < ns; q++) {
        const a = ns === 1 ? 0 : (q - (ns - 1) / 2) * (ns === 5 ? .5 : .62), c = Math.cos(a) * s.r, e = Math.sin(a) * s.r;
        const ox = px - up.x * c + wx * e, oy = py - up.y * c + wy * e, oz = pz - up.z * c + wz * e, g0 = W.ground(ox - up.x * w.len, oz - up.z * w.len, oy - up.y * w.len + s.r * .35), len = (oy - g0.y) / uy;
        if (len < best - (q === (ns - 1) / 2 ? 0 : .002)) { best = len; w.on = true; w.nx = g0.nx; w.ny = g0.ny; w.nz = g0.nz; w.surf = g0.s; w.cx = ox - up.x * len; w.cy = g0.y; w.cz = oz - up.z * len; }
      }
      const cmp = this.L0 - best, cv = clamp((cmp - w.cmp) / dt, -6, 6); w.pc = w.cmp; w.cmp = cmp; w.len = Math.max(best, 0); w.cv = cv; w.wx = wx; w.wy = wy; w.wz = wz; if (w.on) nOn++;
      const drive = w.f ? s.split : 1 - s.split; w.drv = low ? sN > 1 ? w.N / sN : .25 : drive / 2; if (w.drv > 0) { drv += w.w; dn++; }
    }
    this.nOn = nOn; drv /= dn || 1;
    // --- motor
    const red = s.eng.red, rpmW = Math.abs(drv * gr) * 9.549, rpmV = Math.abs(vf / s.r * gr) * 9.549; this.shiftT -= dt;
    const launch = s.eng.idle + thr * (s.elk ? 0 : low ? 1200 : 2600); let rpm = Math.max(rpmW, this.gear <= 1 ? Math.min(launch, red * .75) : s.eng.idle); if (rpm > red) rpm = red * (1 + Math.min(.015, (rpm - red) / red));
    if (pat) rpm = lerp(s.eng.idle, red * (.8 + .035 * Math.sin(this.ptt = (this.ptt || 0) + dt * 31)), this.pg * Math.min(1, .35 + thr * .65)); this.rpm = lerp(this.rpm, rpm, 1 - Math.exp(-dt * 22));
    if (this.shiftT <= 0 && this.gear > 0 && nOn > 1) { const top = low ? 3 : s.gears.length; if (rpmV > red * (.9 + .06 * thr) && this.gear < top) { this.gear++; this.shiftT = .16; this.events.push(['shift', 1]); } else if (this.gear > 1 && rpmV * s.gears[this.gear - 2] / s.gears[this.gear - 1] < red * (.5 + .22 * thr)) { this.gear--; this.shiftT = .12; } }
    let boost = 0; if (inp.n && this.nitro > 0 && thr > .1 && this.gear > 0) { boost = 1; this.nitro = Math.max(0, this.nitro - dt * .2); } this.boost = boost;
    let T = this.shiftT > 0 ? 0 : thr * s.tq * this.torque(rpm) * (1 + boost * .55) * (s.pw || 1) * (this.hg ?? 1); if (rpm >= red) T = 0;
    T -= (1 - thr) * s.tq * .11 * Math.min(1, rpm / red + .05) * Math.sign(drv * gr || 0) * (Math.abs(drv) > 1 ? 1 : 0) * (low ? 1.8 : 1); this.load = thr;
    let Tw = T * gr * .9;
    // çekiş kontrolü
    const asph = wh[2].surf < 2; if (thr > 0 && (s.tcs || ay.g || ay.h)) { let m = 0; for (const w of wh) if (w.drv > 0 && w.on) m = low ? m + w.sr * w.drv : Math.max(m, w.sr); const lim = asph ? .125 - .04 * esp * Math.min(1, Math.max(Math.abs(wh[2].b), Math.abs(wh[3].b))) : .34; if ((ay.g || ay.h) && T > 0) { this.ek = Math.min(1 - smooth(lim * .75, lim * 1.25, m), (this.ek || 0) + dt * 3); Tw *= 1 + ((ay.h || 0) + ay.g * smooth(ay.a, ay.b, rpm / red)) * this.ek; } /* ek güç teker kayınca hemen kesilir, yavaşça döner */ if (m > lim) Tw *= 1 - s.tcs * smooth(lim, lim * 3, m) * .85; }
    if (nOn > 1 && spd > 8 && Tw * vf > 0) Tw *= 1 - .75 * esp * smooth(bL, bL * 2.4, ab); // savrulurken gazı kısar
    const hold = thr < .03 && spd < .9 && nOn > 1; // yokuşta durma
    const patW = pat ? (4 + lerp(5, 12, smooth(1.2, 5, s.tq * s.gears[0] * s.finalR / s.m)) * this.pg * thr) / s.r : 0; if (pat) Tw = 0;
    // --- lastik
    let slipMax = 0, drift = 0;
    for (let i = 0; i < 4; i++) {
      const w = wh[i], o = wh[i ^ 1], r = s.r; let Tb = brk * s.brake * ay.f * (w.f ? s.bias : 1 - s.bias) / 2 * 1.6; if (hb && !w.f) Tb += 3800 * Math.max(1, s.m / 2400); const pk = pat && w.f === on2; if (pk) Tb = 0; else if (pat) Tb += 3600 * Math.max(1, s.m / 1600); if (hold) Tb = 6000; else if (!(hb && !w.f) && spd > 2 && w.on) { const l = w.mN * r * (w.f ? 1 : .92) * Math.sqrt(Math.max(w.f ? .16 : .06, 1 - w.b * w.b)) * (1 - .7 * smooth(.95, 2, -w.sr / (w.surf < 2 ? .115 : .24))) - Math.max(0, -Tw * w.drv * Math.sign(vf)); if (Tb > l) Tb = Math.max(l, 0); } // ABS: teker kilitlenmez, viraj payı kalır
      const Iw = w.Iw + (w.drv > 0 && thr > 0 ? .02 * gr * gr / 4 : 0); let om = w.w + Tw * w.drv / Iw * dt; const db = Tb / Iw * dt; const oP = om; om = Math.abs(om) <= db ? 0 : om - Math.sign(om) * db;
      w.N = 0; w.slip = 0; w.sr = 0; w.sa = 0; w.b = 0;
      if (w.on) {
        let Fs = this.k * Math.min(w.cmp, w.Lb) + this.c * w.cv * (w.cv > 0 ? .8 : 1.25) + (o.on ? s.arb : s.arb * .4) * (w.cmp - o.cmp); if (w.cmp > w.Lb) { const e = w.cmp - w.Lb; Fs += e * this.k * 5 + Math.max(w.cv, 0) * this.c * 2; }
        Fs = clamp(Fs, 0, s.m * G * 4.5); const nx = w.nx, ny = w.ny, nz = w.nz, N = Fs * clamp(up.x * nx + up.y * ny + up.z * nz, .35, 1); w.N = N;
        const rx = w.cx - p.x, ry = w.cy - p.y, rz = w.cz - p.z; this.force(nx * N, ny * N, nz * N, rx, ry, rz);
        let fx = w.wx, fy = w.wy, fz = w.wz; const dn2 = fx * nx + fy * ny + fz * nz; fx -= nx * dn2; fy -= ny * dn2; fz -= nz * dn2; const fl = 1 / (Math.hypot(fx, fy, fz) || 1); fx *= fl; fy *= fl; fz *= fl;
        const sx = ny * fz - nz * fy, sy = nz * fx - nx * fz, sz = nx * fy - ny * fx, cvx = v.x + av.y * rz - av.z * ry, cvy = v.y + av.z * rx - av.x * rz, cvz = v.z + av.x * ry - av.y * rx;
        const vx = cvx * fx + cvy * fy + cvz * fz, vy = cvx * sx + cvy * sy + cvz * sz, soft = w.surf >= 2, srp = soft ? .24 : .115, sap = soft ? .24 : .135;
        const N0 = s.m * G / 4; let m = tut(s, w.surf, wet) * (1 - .06 * clamp(N / N0 - 1, -1, 3)) * w.gm * (ay.fg ? 1 + ay.fg * brk : 1); if (low && soft) m *= 1.12; if (pk) m *= .42; w.mN = m * N;
        // teker hızı örtük çözülür (motor ve fren torku lastik kuvvetiyle aynı anda dengelenir): sahte kayma olmaz, yanal tutuş frende ve gazda erimez
        const sa = Math.atan2(vy, Math.max(Math.abs(vx), .6)), b = sa / sap * (hb && !w.f ? .75 : 1), mN = m * N, sad = Math.max(Math.abs(vx), 2.6), dc = soft ? .08 : .13, kw = dt * r / Iw; w.b = b;
        const Fq = o => { const a = (o * r - vx) / Math.max(sad, Math.abs(o * r) * .6) / srp, q = Math.hypot(a, b) + 1e-6; Q = q; A = a; return mN * (q < 1 ? 2 - q : (1 - dc * smooth(1, 5, q)) / q); };
        const sg = Math.sign(oP) || Math.sign(vx); om = oP - sg * db; { let lo = om, hi = vx / r; const up = hi > lo; for (let n = 0; n < 11; n++) { const c = (lo + hi) / 2, k = Fq(c); if ((c - om + kw * k * A > 0) === up) hi = c; else lo = c; } om = (lo + hi) / 2; } if (db && om * sg <= 0) om = 0; // fren tekeri ancak lastiği yenerse kilitler
        if (pk) om = oP + clamp(patW - oP, -120 * dt, 90 * dt);
        const k = Fq(om), a = A, q = Q, vs = om * r - vx, sr = vs / Math.max(sad, Math.abs(om * r) * .6), mE = s.m / Math.max(nOn, 2) * .85, cx = Math.abs(vs) * mE / dt, cy = Math.abs(vy) * mE / dt, Fx = clamp(k * a, -cx, cx), Fy = clamp(-k * b * (hb && !w.f ? .62 : 1), -cy, cy);
        const roll = SURF_ROLL[w.surf] * N * clamp(vx * 2, -1, 1), X = Fx - roll, h = .35; // yatış momentini yumuşat
        this.force(fx * X + sx * Fy, fy * X + sy * Fy, fz * X + sz * Fy, rx - up.x * ry * h * -1, ry * (1 - h * .55), rz);
        w.sr = sr; w.sa = sa; w.vs = Math.hypot(vs, vy); w.slip = clamp((q - .95) / 2, 0, 1) * smooth(1.5, 5, w.vs); slipMax = Math.max(slipMax, w.slip); if (!w.f) drift += Math.abs(sa) / 2;
      } else om *= 1 - .3 * dt;
      w.w = clamp(om, -400, 400);
    }
    // diferansiyel kilitleri
    const lk = (a, b, k) => { const m = (a.w + b.w) / 2; a.w = lerp(a.w, m, k); b.w = lerp(b.w, m, k); }; if (s.split < 1 && !hb) lk(wh[2], wh[3], low ? .9 : s.lockR); if (s.split > 0) { lk(wh[0], wh[1], low ? .9 : s.lockF); if (!hb && !pat) { const m = (wh[0].w + wh[1].w) / 2, n = (wh[2].w + wh[3].w) / 2, d = (m - n) / 2 * (low ? .8 : s.lockC); wh[0].w -= d; wh[1].w -= d; wh[2].w += d; wh[3].w += d; } }
    for (const w of wh) w.ang += w.w * dt;
    this.slip = slipMax; this.drift = drift; this.beta = beta;
    // --- hava, denge yardımı, nitro
    const dr = .6 * s.cda * spd; this.f.x -= v.x * dr; this.f.y -= v.y * dr; this.f.z -= v.z * dr; const D = s.df * vf * vf * (nOn ? 1 : 0); this.f.x -= up.x * D; this.f.y -= up.y * D; this.f.z -= up.z * D;
    if (boost) { const B = s.m * 5.5; this.f.x += fw.x * B; this.f.y += fw.y * B; this.f.z += fw.z * B; }
    if (pat && nOn > 2) { const yr = av.x * up.x + av.y * up.y + av.z * up.z, t = clamp(st * 1.5 * this.pg - yr, -1.5, 1.5) * 7 * this.I.y; this.tq.x += up.x * t; this.tq.y += up.y * t; this.tq.z += up.z * t; } // direksiyonla arka savrulur
    if (nOn > 1 && spd > 3 && !pat) {
      const yr = av.x * up.x + av.y * up.y + av.z * up.z, lY = aw / spd, des = clamp(vf * Math.tan(dS) / (wb + kU * vf * vf), -lY, lY), e = clamp(des - yr, -1.2, 1.2), g = hb ? .25 : e * yr < 0 ? lerp(1.6, 5.5, esp) : lerp(1.8, 4, esp);
      let t = e * g; if (!hb && ab > bL && vf > 5) t += (beta - Math.sign(beta) * bL) * 14 * esp; t *= this.I.y; this.tq.x += up.x * t; this.tq.y += up.y * t; this.tq.z += up.z * t;
      if (hb && spd > 7) { const t2 = st * this.I.y * 1.5; this.tq.x += up.x * t2; this.tq.y += up.y * t2; this.tq.z += up.z * t2; }
    }
    if (nOn === 0) { this.air += dt; const kx = up.z * 1, l = 3.4; this.tq.x += (-(up.z) * l - av.x * 1.3) * this.I.z; this.tq.z += (up.x * l - av.z * 1.3) * this.I.z; this.tq.x += lf.x * 0 * kx; } else { if (this.air > .35) this.events.push(['land', this.air, -v.y]); this.air = 0; }
    // su
    const wy = W.waterY(p.x, p.z), dep = wy - (p.y - s.comY); this.water = dep; if (dep > .1) { const d = clamp(dep, 0, 1.6), k = s.m * d * .9; this.f.x -= v.x * k; this.f.y += s.m * G * clamp(d / 1.7, 0, .8) - v.y * k; this.f.z -= v.z * k; av.x *= 1 - dt * d; av.z *= 1 - dt * d; }
    // --- entegrasyon
    v.x += this.f.x / s.m * dt; v.y += this.f.y / s.m * dt; v.z += this.f.z / s.m * dt; this.addAng(this.tq.x * dt, this.tq.y * dt, this.tq.z * dt);
    const ad = 1 - dt * (nOn ? .55 : .15); av.x *= ad; av.y *= ad; av.z *= ad; const al = Math.hypot(av.x, av.y, av.z); if (al > 9) { av.x *= 9 / al; av.y *= 9 / al; av.z *= 9 / al; }
    if (hold && spd < .25 && up.y > .8 && nOn > 2) { v.x *= .9; v.z *= .9; av.x *= .95; av.y *= .9; av.z *= .95; }
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; qInt(this.q, av, dt);
    this.bodyGround(); this.statics();
    if (up.y < .35 && this.speed < 2.5) { this.flip += dt; if (this.flip > 1.8) { const y = this.yaw, g = W.ground(p.x, p.z, p.y + .5).y; this.place(p.x, p.z, y, Math.abs(W.ground(p.x, p.z).y - g) > 2 ? g + .4 : undefined); this.events.push(['flip']); } } else this.flip = 0;
  }
  bodyGround() {
    const s = this.s, W = this.w, p = this.pos, hx = s.W * .45, y0 = s.clr - s.comY, y1 = s.H - s.comY; this.scrape = 0; if (!this._c) this._c = V();
    for (let i = 0; i < 10; i++) {
      const top = i >= 4 && i < 8, mid = i >= 8, x = mid ? 0 : (i & 1 ? hx : -hx) * (top ? .72 : 1), z = mid ? (i === 8 ? s.zf * .4 : s.zr * .4) : (i & 2 ? s.L * .46 : -s.L * .46) * (top ? .5 : 1), r = rotV(this.q, x, top ? y1 : y0, z, this._c), g = W.ground(p.x + r.x, p.z + r.z, p.y + r.y + .1), d = g.y - (p.y + r.y);
      if (d <= 0 || d > 2.5) continue; const { nx, ny, nz } = g, v = this.vel, a = this.av, rx = r.x, ry = r.y, rz = r.z, vx = v.x + a.y * rz - a.z * ry, vy = v.y + a.z * rx - a.x * rz, vz = v.z + a.x * ry - a.y * rx, vn = vx * nx + vy * ny + vz * nz;
      p.x += nx * d * .22; p.y += ny * d * .22; p.z += nz * d * .22; if (vn < 0) {
        const j = -vn * 1.12 * s.m * .3; this.impulse(nx * j, ny * j, nz * j, rx, ry, rz); const tx = vx - nx * vn, ty = vy - ny * vn, tz = vz - nz * vn, tl = Math.hypot(tx, ty, tz); if (tl > .1) { const f = Math.min(j * (top ? .42 : .22), tl * s.m * .2) / tl; this.impulse(-tx * f, -ty * f, -tz * f, rx, ry, rz); this.scrape = Math.max(this.scrape, tl); this.sx = p.x + rx; this.sy = p.y + ry; this.sz = p.z + rz; }
        if (vn < -2.5) { this.events.push(['hit', -vn * .6, p.x + rx, p.y + ry, p.z + rz]); if (top) CARP.f?.(this, p.x + rx, p.z + rz, 0, 0, -vn, null, p.y + ry); }
      }
    }
  }
  statics() {
    const L = this.w.cells[this.w.ci(this.pos.x, this.pos.z)]; if (!L) return; this.sn = (this.sn || 9) + 1; const p = this.pos, s = this.s, y0 = p.y - s.comY + .25, y1 = p.y - s.comY + s.H;
    let c = this.fw.x, d = this.fw.z; const l = Math.hypot(c, d) || 1; const A = this._A || (this._A = {}); A.x = p.x; A.z = p.z; A.hx = s.W / 2; A.hz = s.L / 2 * .98; A.s = c / l; A.c = d / l;
    for (const o of L) {
      if (y1 < o.y0 || y0 > o.y1) continue; const h = o.t ? rectCirc(A, o) : rectRect(A, o); if (!h) continue; if (o.rail && !o.t) yanKay(h, A, o); if (o.off) continue; if (o.tx !== undefined && ((p.x - o.x) * o.tx + (p.z - o.z) * o.tz < 0 || this.sn - this.rg < 4)) { this.rg = this.sn; continue; } // korkuluğun arkasında kalan araç yola geri çıkabilir
      p.x += h.nx * h.d; p.z += h.nz * h.d; A.x = p.x; A.z = p.z; const j = this.hit2D(h.px, h.pz, h.nx, h.nz, V0, 0, o.rail ? .08 : .22, o.rail ? .12 : .3);
      if (j > 1.2) { this.events.push(['hit', j, h.px, p.y, h.pz, o]); CARP.f?.(this, h.px, h.pz, h.nx, h.nz, j, o); } else if (this.speed > 4) { this.scrape = this.speed; this.sx = h.px; this.sy = p.y - .1; this.sz = h.pz; }
    }
  }
  // 2B temas impulsu; karşı cisim hızı ov, ters kütlesi oim. Normal hız döner
  hit2D(px, pz, nx, nz, ov, oim, e, mu, or = 0) {
    const rx = px - this.pos.x, rz = pz - this.pos.z, a = this.av, v = this.vel, vx = v.x + a.y * rz - ov.x, vz = v.z - a.y * rx - ov.z, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const im = 1 / this.s.m, iI = 1 / this.I.y, cn = rz * nx - rx * nz, j = -(1 + e) * vn / (im + oim + cn * cn * iI + or), tx = -nz, tz = nx, vt = vx * tx + vz * tz, ct = rz * tx - rx * tz, jt = clamp(-vt / (im + oim + ct * ct * iI), -mu * j, mu * j), X = nx * j + tx * jt, Z = nz * j + tz * jt;
    v.x += X * im; v.z += Z * im; a.y += (rz * X - rx * Z) * iI; this.J = { x: X, z: Z }; return -vn;
  }
}
// Korkuluk ucuna sığ sürtme: araç alın yüzeyine takılıp durmaz, yana kayar
function yanKay(h, A, B) { if (Math.abs(A.s * B.s + A.c * B.c) < .85 || Math.abs(h.nx * B.c - h.nz * B.s) > .9) return; const dx = A.x - B.x, dz = A.z - B.z, D = dx * B.c - dz * B.s, o = Math.abs(A.c * B.c + A.s * B.s) * A.hx + Math.abs(A.s * B.c - A.c * B.s) * A.hz + B.hx - Math.abs(D), e = dx * B.s + dz * B.c > 0 ? B.hz : -B.hz, t = (dx - B.s * e) * A.c - (dz - B.c * e) * A.s, u = A.hx + B.hx - Math.abs(t); if (u > 0 && u < .8 && u < o) { const s = t < 0 ? -1 : 1; h.nx = A.c * s; h.nz = -A.s * s; h.d = Math.min(u, .05); } else if (o > 0 && o < .8) { const s = D < 0 ? -1 : 1; h.nx = B.c * s; h.nz = -B.s * s; h.d = Math.min(o, .05); } }
const V0 = V(), HR = { nx: 0, nz: 0, d: 0, px: 0, pz: 0 };
export function rectCirc(A, o) {
  const dx = o.x - A.x, dz = o.z - A.z, lx = dx * A.c - dz * A.s, lz = dx * A.s + dz * A.c, cx = clamp(lx, -A.hx, A.hx), cz = clamp(lz, -A.hz, A.hz); let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez); if (d > o.r) return null;
  if (d < 1e-4) { if (A.hx - Math.abs(lx) < A.hz - Math.abs(lz)) { ex = Math.sign(lx) || 1; ez = 0; d = -(A.hx - Math.abs(lx)); } else { ex = 0; ez = Math.sign(lz) || 1; d = -(A.hz - Math.abs(lz)); } } else { ex /= d; ez /= d; }
  HR.nx = -(ex * A.c + ez * A.s); HR.nz = -(-ex * A.s + ez * A.c); HR.d = o.r - d; HR.px = A.x + cx * A.c + cz * A.s; HR.pz = A.z - cx * A.s + cz * A.c; return HR;
}
export function rectRect(A, B) {
  const dx = A.x - B.x, dz = A.z - B.z; let best = 1e9, nx = 0, nz = 0, own = 0;
  for (let k = 0; k < 4; k++) {
    const R = k < 2 ? A : B, ax = k & 1 ? R.s : R.c, az = k & 1 ? R.c : -R.s; const pr = Q => Math.abs(Q.c * ax - Q.s * az) * Q.hx + Math.abs(Q.s * ax + Q.c * az) * Q.hz, D = dx * ax + dz * az, o = pr(A) + pr(B) - Math.abs(D); if (o <= 0) return null;
    if (o < best - .01) { best = o; const s = D < 0 ? -1 : 1; nx = ax * s; nz = az * s; own = k < 2; }
  }
  // temas noktası: derin köşelerin ağırlıklı ortalaması
  const pts = (Q, P, sx) => { let X = 0, Z = 0, W = 0; for (let i = 0; i < 4; i++) { const a = i & 1 ? Q.hx : -Q.hx, b = i & 2 ? Q.hz : -Q.hz, x = Q.x + a * Q.c + b * Q.s, z = Q.z - a * Q.s + b * Q.c, ex = x - P.x, ez = z - P.z, lx = ex * P.c - ez * P.s, lz = ex * P.s + ez * P.c; if (Math.abs(lx) < P.hx + .05 && Math.abs(lz) < P.hz + .05) { const w = 1; X += x * w; Z += z * w; W += w; } } return W ? [X / W, Z / W] : null; };
  const c = own ? pts(B, A) || pts(A, B) : pts(A, B) || pts(B, A); HR.nx = nx; HR.nz = nz; HR.d = best; HR.px = c ? c[0] : (A.x + B.x) / 2; HR.pz = c ? c[1] : (A.z + B.z) / 2; return HR;
}
export function carVsCar(a, b) {
  const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z; if (dx * dx + dz * dz > 36 || Math.abs(a.pos.y - b.pos.y) > 1.7) return 0;
  const R = c => { const l = Math.hypot(c.fw.x, c.fw.z) || 1; return { x: c.pos.x, z: c.pos.z, hx: c.s.W / 2, hz: c.s.L / 2, s: c.fw.x / l, c: c.fw.z / l }; }, h = rectRect(R(a), R(b)); if (!h) return 0;
  const { nx, nz, d, px, pz } = h, k = b.s.m / (a.s.m + b.s.m); a.pos.x += nx * d * k; a.pos.z += nz * d * k; b.pos.x -= nx * d * (1 - k); b.pos.z -= nz * d * (1 - k);
  const rx = px - b.pos.x, rz = pz - b.pos.z, bv = { x: b.vel.x + b.av.y * rz, z: b.vel.z - b.av.y * rx }, cn = rz * nx - rx * nz, q = a.hit2D(px, pz, nx, nz, bv, 1 / b.s.m, .25, .25, cn * cn / b.I.y);
  if (q > 0) { const J = a.J; b.vel.x -= J.x / b.s.m; b.vel.z -= J.z / b.s.m; b.av.y -= (rz * J.x - rx * J.z) / b.I.y; if (q > 1.2 && CARP.f) { CARP.f(a, px, pz, nx, nz, q, b); CARP.f(b, px, pz, -nx, -nz, q, a); } } h.hit = q; return q;
}

// ---------- devrilebilir nesneler ----------
export const PT = { // yarı ölçüler, kütle, y ofseti
  cone: { hx: .2, hy: .36, hz: .2, m: 4 }, crate: { hx: .58, hy: .58, hz: .58, m: 45 }, barrel: { hx: .32, hy: .45, hz: .32, m: 40 }, bin: { hx: .32, hy: .5, hz: .32, m: 30 }, hydrant: { hx: .2, hy: .42, hz: .2, m: 60, fix: 3, fx: 'water' },
  bench: { hx: .9, hy: .42, hz: .3, m: 60 }, lamp: { hx: .14, hy: 3.6, hz: .14, m: 160, fix: 6, fx: 'spark' }, sign: { hx: .5, hy: .95, hz: .06, m: 18 }, fence: { hx: .07, hy: .55, hz: 1.48, m: 22 }, board: { hx: 1.5, hy: 1.5, hz: .1, m: 40, fx: 'board' },
};
export class Props {
  constructor(world, list) {
    this.w = world; this.cells = new Map(); this.act = []; this.items = []; this.ev = [];
    for (const p of list) { const d = PT[p.t], y = (world.inCity(p.x, p.z) ? this.cy(world, p.x, p.z) : world.h(p.x, p.z)) + d.hy + (p.up || 0), o = { t: p.t, d, id: p.id, h: { x: p.x, y, z: p.z, yaw: p.yaw || 0 }, pos: { x: p.x, y, z: p.z }, q: qYaw(p.yaw || 0), vel: V(), av: V(), R: Math.hypot(d.hx, d.hz) + .02, dyn: false, slp: 0, gone: false, dirty: true }; this.items.push(o); const k = this.key(p.x, p.z); let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); c.push(o); }
  }
  cy(w, x, z) { return w.ground(x, z).y; }
  key(x, z) { return ((x + 4096) >> 4) * 1024 + ((z + 4096) >> 4); }
  wake(o) { if (!o.dyn) { o.dyn = true; o.slp = 0; this.act.push(o); const c = this.cells.get(this.key(o.h.x, o.h.z)); if (c) for (const n of c) if (n !== o && !n.dyn && n.h.y > o.h.y + .3 && Math.hypot(n.h.x - o.h.x, n.h.z - o.h.z) < 1.3) this.wake(n); } }
  near(x, z, cb) { const i = (x + 4096) >> 4, j = (z + 4096) >> 4; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = this.cells.get((i + a) * 1024 + j + b); if (c) for (const o of c) if (!o.dyn && !o.gone) cb(o); } }
  hitCar(car, o, isPlayer) {
    const p = car.pos, s = car.s, dx = o.pos.x - p.x, dy = o.pos.y - p.y, dz = o.pos.z - p.z; if (dx * dx + dz * dz > 20 || Math.abs(dy) > 5) return; const l = invV(car.q, dx, dy, dz, this._l || (this._l = V()));
    const hx = s.W / 2, hz = s.L / 2, cx = clamp(l.x, -hx, hx), cz = clamp(l.z, -hz, hz), y0 = s.clr - s.comY, y1 = s.H - s.comY, hh = o.dyn ? Math.max(o.d.hx, .3) : o.d.hy; if (l.y - hh > y1 || l.y + hh < y0) return; let ex = l.x - cx, ez = l.z - cz, d = Math.hypot(ex, ez); const R = o.t === 'fence' && !o.dyn ? .75 : Math.min(o.R, .85); if (d > R) return;
    if (d < .001) { ex = 0; ez = Math.sign(l.z) || 1; d = 0; } else { ex /= d; ez /= d; } const n = rotV(car.q, ex, 0, ez, this._n || (this._n = V())), rx = o.pos.x - p.x, rz = o.pos.z - p.z, vx = car.vel.x + car.av.y * rz - o.vel.x, vz = car.vel.z - car.av.y * rx - o.vel.z, vn = vx * n.x + vz * n.z;
    if (!o.dyn && Math.abs(vn) < (o.d.fix || .4)) { if (o.d.fix) { p.x -= n.x * (R - d); p.z -= n.z * (R - d); car.hit2D(o.pos.x, o.pos.z, -n.x, -n.z, V0, 0, .1, .2); } return; }
    const fresh = !o.dyn; this.wake(o); o.slp = 0; o.pos.x += n.x * (R - d); o.pos.z += n.z * (R - d); if (vn > 0) {
      const m = o.d.m, j = vn * 1.25 / (1 / m + 1 / s.m); o.vel.x += n.x * j / m + vx * .12; o.vel.z += n.z * j / m + vz * .12; o.vel.y += Math.min(vn * .22, 5) * (o.t === 'lamp' ? .1 : 1); const k = Math.min(vn, 25) / (o.d.hy * 1.6 + .5); o.av.x += n.z * k * (Math.random() * .6 + .4) * (o.t === 'lamp' ? -.25 : 1); o.av.z += -n.x * k * (Math.random() * .6 + .4) * (o.t === 'lamp' ? -.25 : 1); o.av.y += (Math.random() - .5) * k;
      car.vel.x -= n.x * j / s.m; car.vel.z -= n.z * j / s.m; if (fresh || vn > 3) this.ev.push([o.t, vn, o.pos.x, o.pos.y, o.pos.z, fresh, isPlayer, o]); if (fresh && isPlayer) CARP.f?.(car, o.pos.x, o.pos.z, -n.x, -n.z, vn, o);
      if (o.t === 'board' && fresh) { o.gone = true; o.dyn = false; this.act.splice(this.act.indexOf(o), 1); o.dirty = true; }
    }
  }
  step(dt, cars) {
    const W = this.w; for (const c of cars) { this.near(c.pos.x, c.pos.z, o => this.hitCar(c, o, c.player)); for (const o of this.act) this.hitCar(c, o, c.player); }
    const c = this._c || (this._c = V()), P = cars[0].pos;
    for (let i = this.act.length - 1; i >= 0; i--) {
      const o = this.act[i], { pos: p, vel: v, av: a, d } = o; if ((p.x - P.x) ** 2 + (p.z - P.z) ** 2 > 260 * 260) { this.reset(o); this.act.splice(i, 1); continue; } if (o.slp > 1) continue; o.dirty = true;
      v.y -= G * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; qInt(o.q, a, dt); a.x *= 1 - dt * .4; a.y *= 1 - dt * .4; a.z *= 1 - dt * .4; const I = d.m * (d.hx * d.hx + d.hy * d.hy + d.hz * d.hz) / 2.2 + .05 * d.m; let hit = 0;
      for (let k = 0; k < 8; k++) {
        const r = rotV(o.q, k & 1 ? d.hx : -d.hx, k & 2 ? d.hy : -d.hy, k & 4 ? d.hz : -d.hz, c), wy = p.y + r.y; if (wy - p.y > .01 && hit) continue; const g = W.ground(p.x + r.x, p.z + r.z, wy + .4), e = g.y - wy; if (e <= 0) continue; hit++; p.y += Math.min(e, .3) * .5;
        const rx = r.x, ry = r.y, rz = r.z, vx = v.x + a.y * rz - a.z * ry, vy = v.y + a.z * rx - a.x * rz, vz = v.z + a.x * ry - a.y * rx; if (vy > 0) continue; const j = -vy * (vy < -1.5 ? 1.3 : 1) / (1 / d.m + (rx * rx + rz * rz) / I), tl = Math.hypot(vx, vz) + 1e-5, f = Math.min(j * .55, tl / (1 / d.m + (ry * ry + rx * rx + rz * rz) / I)) / tl, jx = -vx * f, jz = -vz * f; v.x += jx / d.m; v.y += j / d.m; v.z += jz / d.m; a.x += (ry * jz - rz * j) / I; a.y += (rz * jx - rx * jz) / I; a.z += (rx * j - ry * jx) / I;
      }
      const L = W.cells[W.ci(p.x, p.z)]; if (L) for (const s of L) { if (p.y > s.y1 || p.y < s.y0) continue; if (s.t) { const dx = p.x - s.x, dz = p.z - s.z, q = Math.hypot(dx, dz), R = s.r + d.hx; if (q < R && q > .001) { p.x += dx / q * (R - q); p.z += dz / q * (R - q); v.x *= -.3; v.z *= -.3; } } else { const dx = p.x - s.x, dz = p.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, ox = s.hx + d.hx - Math.abs(lx), oz = s.hz + d.hx - Math.abs(lz); if (ox > 0 && oz > 0) { let nx, nz; if (ox < oz) { const g = Math.sign(lx) || 1; nx = g * s.c; nz = -g * s.s; p.x += nx * ox; p.z += nz * ox; } else { const g = Math.sign(lz) || 1; nx = g * s.s; nz = g * s.c; p.x += nx * oz; p.z += nz * oz; } const vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn * 1.4; v.z -= nz * vn * 1.4; } } } }
      for (let k = 0; k < i; k++) { const b = this.act[k], dx = p.x - b.pos.x, dy = p.y - b.pos.y, dz = p.z - b.pos.z, R = Math.min(o.R + b.R, 1.25) * .82, q = dx * dx + dy * dy + dz * dz; if (q >= R * R || q < 1e-6) continue; const l = Math.sqrt(q), nx = dx / l, ny = dy / l, nz = dz / l, e = (R - l) * .4, m1 = b.d.m / (d.m + b.d.m); p.x += nx * e * m1; p.y += ny * e * m1; p.z += nz * e * m1; b.pos.x -= nx * e * (1 - m1); b.pos.y -= ny * e * (1 - m1); b.pos.z -= nz * e * (1 - m1); const vn = (v.x - b.vel.x) * nx + (v.y - b.vel.y) * ny + (v.z - b.vel.z) * nz; if (vn < 0) { const j = -vn * 1.1; v.x += nx * j * m1; v.y += ny * j * m1; v.z += nz * j * m1; b.vel.x -= nx * j * (1 - m1); b.vel.y -= ny * j * (1 - m1); b.vel.z -= nz * j * (1 - m1); if (j > .5) b.slp = 0; } }
      const en = v.x * v.x + v.y * v.y + v.z * v.z + (a.x * a.x + a.y * a.y + a.z * a.z) * .3; if (hit && en < .12) { o.slp += dt; const k = 1 - dt * 4; a.x *= k; a.y *= k; a.z *= k; v.x *= k; v.z *= k; } else o.slp = 0;
    }
  }
  reset(o) { o.dyn = false; o.gone = false; o.slp = 0; Object.assign(o.pos, { x: o.h.x, y: o.h.y, z: o.h.z }); o.q = qYaw(o.h.yaw); Object.assign(o.vel, V()); Object.assign(o.av, V()); o.dirty = true; }
}

// ---------- yapay zekâ sürücü ----------
export function aiDrive(car, P, st, dt) {
  const p = car.pos, v = car.vel, spd = car.speed; let bi = st.i, bd = 1e18; for (let k = -4; k <= 14; k++) { const i = P.ix(st.i + k), d = (P.x[i] - p.x) ** 2 + (P.z[i] - p.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  if (bi < st.i - P.n / 2) st.lap = (st.lap || 0) + 1; st.i = bi; st.off += clamp((st.want || 0) - st.off, -dt * 1.4, dt * 1.4);
  const la = P.ix(bi + Math.round((5 + spd * .36) / P.step)), tx = P.x[la] + P.dz[la] * st.off - p.x, tz = P.z[la] - P.dx[la] * st.off - p.z, err = wrapA(Math.atan2(tx, tz) - Math.atan2(car.fw.x, car.fw.z));
  let vmax = st.top || 80; const mu = (car.wh[0].surf < 2 ? .95 * car.s.road : .62 * car.s.off) * (st.skill || .85) * (1 - .22 * (car.w.wet || 0)); for (let k = 0; k < 40; k += 2) { const i = P.ix(bi + k), c = Math.abs(P.k[i]), vc = Math.sqrt(Math.min(mu * 9.8 / Math.max(c, .0012), 8.5 / Math.max(P.kv ? P.kv[i] : 0, .0008))), d = k * P.step, a = Math.sqrt(vc * vc + 2 * 7.5 * mu * d); if (a < vmax) vmax = a; }
  const vf = v.x * car.fw.x + v.z * car.fw.z, e = vmax - vf; const inp = st.inp; inp.analog = 1; const Ld = Math.hypot(tx, tz) || 1, kap = 2 * Math.sin(clamp(err, -1.5, 1.5)) / Ld; inp.s = clamp((Math.atan((car.s.zf - car.s.zr) * kap) + kap * spd * spd * (car.kU || .003) * 1.3) / (car.dMax || .5), -1, 1); inp.t = clamp(e * .35, 0, 1) * (st.power || 1); inp.b = e < -1.5 ? clamp(-e * .16, 0, 1) : 0; if (Math.abs(err) > 1 && spd > 6) inp.t *= .4; inp.h = 0; inp.n = st.nitro && car.nitro > .3 && Math.abs(err) < .05 && e > 12;
  if (spd < 1.5 && inp.t > .3) { st.stuck = (st.stuck || 0) + dt; } else st.stuck = Math.max(0, (st.stuck || 0) - dt * 2); return inp;
}
