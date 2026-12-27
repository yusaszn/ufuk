/* MÜZİK: bütün oyuncular aynı anda aynı parçanın aynı yerini duyar (yer Date.now()'dan). Sesler kodla üretilir: muzik-motor.js, muzik-parca.js; çizim işçide (muzik-isci.js).
   import { MUZIK } from './muzik.js';
   k = MUZIK.kaynak({ x, y, z,        yer (m)
                      liste: ['gece', 'liman'],  parça adları (MUZIK.parcalar: [{ id, ad, tur, bpm }]); 'house' gibi tür adı da olur; boşsa hepsi
                      ses: .8, r: 60,  tam yanındaki ses 0..1, duyulduğu uzaklık (m)
                      oda: 'kulup',    kapalı mekân adı. Oyuncu içindeyken MUZIK.oda = 'kulup' yazın (çıkınca ''). Dışarıdan boğuk duyulur; kapi: { x, z } verilirse kapının önünde açılır
                      kay: 0,          aynı listeyi çalan mekânlar farklı yerden başlasın (sn); verilmezse yerden türetilir
                      yakin: 6 })      bu uzaklığa kadar tam ses
   k.ayar({ ses, filtre: -1..1, yanki: 0..1, x, y, z, duvar: 0..1, acik })   filtre eksi: boğuk (alçak geçiren), artı: ince (yüksek geçiren), 0 kapalı. duvar ek boğukluk. acik: false susturur (kepenk kapalı)
   k.parca(i, t0, yer)  i: listedeki sıra ya da parça adı. t0: Date.now() saatinde gireceği an; verilmezse çalan parçanın 4 ölçülük sonraki başı. yer: parçanın kaçıncı saniyesinden ('ana': en canlı bölümünden; DJ için iyi).
                     Dönen { i, t0, yer } ağdan yollanır, öbürleri k.parca(q.i, q.t0, q.yer) der.
                     Eski parça vuruşta sönerek çıkar. k.parca(null) listeye döner. t0 geçmişteyse parça ortasından girilir; bitince yinelenir
   k.vurus() → { v: vuruş no, f: 0..1 vuruş içi, bar: ölçü no, b: ölçü içi vuruş, vs: ölçüdeki vuruş, enerji: 0..1, bpm, id, ad }   her karede çağrılabilir (aynı nesne döner); ses kapalıyken de çalışır
   k.sil()
   MUZIK.ses (0..1), MUZIK.kapali: Ayarlar'daki "Müzik sesi". MUZIK.oda: oyuncunun içinde olduğu kapalı mekân. Biri konuşurken müzik kendiliğinden %42'ye iner.
   En çok iki kaynak (telefonda bir) tam çalar, öbürleri önceden çizilmiş 8 ölçülük döngüdür. Dinleyici yeri ve kare işi burada, siz bir şey çağırmayın. */
import { PARCA, TUM } from './muzik-parca.js';
const { min, max, floor, abs, hypot, round } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const DIL = .5, ON = 2.6; // dilim boyu (sn), öne hazırlanan
export const SURE = {}; for (const k of TUM) { const p = PARCA[k]; let n = 0; let ana = 0; const w = (p.vs || 4) * 60 / p.bpm; p.kur(new Proxy({ bolum(a, o) { if (o.don) ana = n; n += a; } }, { get: (o, q) => o[q] || (() => 0) })); SURE[k] = { olcu: n, sn: n * w, ana: ana * w }; } // ana: en canlı bölümün başladığı yer (sn)
// enerji eğrisi için bölümler (ses üretmeden)
const BOL = new Map(), bolumler = id => { let L = BOL.get(id); if (!L) { L = []; let b = 0; PARCA[id].kur(new Proxy({ bolum(n, o) { L.push([b, n, o.e || [.5, .5]]); b += n; } }, { get: (o, q) => o[q] || (() => 0) })); BOL.set(id, L); } return L; };
let W = null, IS = null, wOk = 0, c = null, cik = null, lim = null, yk = null, gn = 0, kareT = 0, KAR = null, C = null, sonK = 0; const KY = [], GV = new Map(), DN = new Map(), DNS = new Set(), SIRA = [];
const isle = m => {
  if (m.t === 'hazir') wOk = 1; else if (m.t === 'hata') console.warn('müzik', m.m); else if (m.t === 'n') { DNS.delete(m.s); if (!c) return; const b = c.createBuffer(1, m.x.length, m.sr); b.copyToChannel(m.x, 0); DN.set(m.s, { b, don: m.don, sn: m.x.length / m.sr }); if (DN.size > 7) for (const k of DN.keys()) if (!KY.some(q => q.dg?.s === k)) { DN.delete(k); break; } }
  else { const g = GV.get(m.id); if (!g) return; if (m.t === 'a') g.ac(m.f); else if (m.t === 'd') g.al(m); }
};
function isci() { // işçi yoksa (tarayıcı engeli) aynı kod ana dilimde, karede en çok 3 ms
  if (W || IS) return; const yerel = () => { if (IS) return; try { W?.terminate(); } catch { } W = null; IS = 1; import('./muzik-isci.js').then(m => { IS = m.kur(isle, 16e6); IS({ t: 'kur', sr: c.sampleRate }); MUZIK.yerel = MUZIK.yari = 1; for (const g of [...new Set(GV.values())]) g.bastan(); DNS.clear(); }); };
  try { W = new Worker(new URL('./muzik-isci.js', import.meta.url), { type: 'module' }); W.onmessage = e => isle(e.data); W.onerror = () => { if (!wOk) yerel(); }; setTimeout(() => { if (!wOk && !IS) yerel(); }, 6000); W.postMessage({ t: 'kur', sr: c.sampleRate, bel: MUZIK.mob ? 26e6 : 48e6 }); } catch { yerel(); }
}
const yolla = m => { if (W) W.postMessage(m); else if (typeof IS === 'function') SIRA.push({ m }); }, yerelIs = () => { const t = performance.now(); while (SIRA.length && performance.now() - t < 3) { const q = SIRA[0]; q.g ??= IS(q.m); if (!q.g || q.g.next().done) SIRA.shift(); } };
// ---------- güverte: bir parçanın akan sesi ----------
class Guverte {
  constructor(id, b0, ck, y0 = 0) { this.y0 = y0; /* parçanın bu yerinden (sn) önce ses çıkmaz */ this.no = ++gn; this.id = id; this.b0 = b0; /* parçanın başladığı an (Date.now) */ this.g = c.createGain(); this.g.gain.value = 0; this.g.connect(ck); this.S = []; this.bastan(); GV.set(this.kod, this); }
  bastan() { // sr: çizim hızı (yavaş telefonda yarısı)
    const now = c.currentTime; for (const s of this.S) try { s.stop(now + .05); } catch { } this.g.gain.cancelScheduledValues(now); this.g.gain.setTargetAtTime(0, now, .015); const sr = this.sr = MUZIK.yari ? c.sampleRate / 2 : c.sampleRate, p = max(this.y0, this.yer() + (MUZIK.gec || .35)); /* birazdan başlayacaksa önden hazırlanır */ this.n = round(DIL * sr / 256) * 256; this.sn = this.n / sr; this.S = []; this.hz = 0; this.ist = 0; this.son = 0; this.t0 = 0; this.ac_ = 0; this.nes = (this.nes || 0) + 1;
    yolla({ t: 'sil', id: this.kod }); GV.delete(this.kod); this.kod = this.no + this.nes / 1000; if (this.nes > 1) GV.set(this.kod, this); yolla({ t: 'ac', id: this.kod, s: this.id, f: round(max(0, p) * sr), n: this.n, r: sr }); this.iste();
  }
  yer() { return (Date.now() - this.b0) / 1000; }
  iste() { this.ist++; yolla({ t: 'ver', id: this.kod }); }
  ac(f) { this.ac_ = 1; }
  al(m) { // dilim geldi: tam yerine koy
    this.ist--; const sr = this.sr, now = c.currentTime, p = this.yer(), OV = 256; MUZIK.yuk = MUZIK.yuk * .9 + m.ms / this.sn / 10 * .1; if (this.hz) { if (MUZIK.yuk > 30 && m.ms > 150) this.agir = (this.agir || 0) + 1; else this.agir = 0; if (this.agir > 8 && !MUZIK.yari) MUZIK.yari = 1; /* sıradaki parçadan başlayarak yarım hız */ }
    if (!this.hz) { this.t0 = now - p; this.hz = 1; this.g.gain.cancelScheduledValues(now); m.f / sr - this.y0 > .02 ? this.g.gain.setTargetAtTime(1, now + max(0, this.t0 + m.f / sr - now), .06) : this.g.gain.setTargetAtTime(1, max(now, this.t0 + this.y0 - .05), .004); } // t0: parçanın sıfır anı (ses saatinde)
    const fark = now - p - this.t0; if (abs(fark) > .3) { MUZIK.sek = (MUZIK.sek || 0) + 1; return this.bastan(); } if (abs(fark) > .004) this.t0 += cl(fark, -6e-5, 6e-5); // saat kayması: dilim başına en çok 3 örnek
    let t = this.t0 + (m.f - OV) / sr, o = 0; if (t < now) { o = now - t + .003; t = now + .003; if (this.S.length) MUZIK.gecik = (MUZIK.gecik || 0) + 1; } else t = round(t * c.sampleRate) / c.sampleRate; const b = c.createBuffer(2, m.l.length, sr); b.copyToChannel(m.l, 0); b.copyToChannel(m.r, 1); if (o < b.duration) { const s = c.createBufferSource(); s.buffer = b; s.connect(this.g); s.start(t, o); this.S.push(s); s.onended = () => { const i = this.S.indexOf(s); if (i >= 0) this.S.splice(i, 1); }; } this.son = this.t0 + (m.f + this.n) / sr; if (!this.bit) this.kare();
  }
  kare() { const now = c.currentTime, b = this.hz ? this.son - now : 0; if (this.hz && b < -.4 && !this.ist) return this.bastan(); if (this.ist < 2 && b + this.ist * this.sn < ON) this.iste(); }
  kapat(s = .15, ek) { if (this.bit) return; this.bit = 1; const now = c.currentTime; if (ek) { const e = c.createGain(); e.gain.value = ek; e.gain.setTargetAtTime(0, now + .3, .12); this.g.connect(e); e.connect(yk); setTimeout(() => e.disconnect(), 1500); } /* ek: yankıyla çıkış */ this.g.gain.cancelScheduledValues(now); this.g.gain.setTargetAtTime(0, now, s / 3); this.zt = setTimeout(() => this.dur_(1), s * 1000 + 80); }
  dur_(z) { if (z) { yolla({ t: 'sil', id: this.kod }); GV.delete(this.kod); GV.delete(this.no); for (const s of this.S) try { s.stop(); } catch { } this.S = []; this.g.disconnect(); } }
}
// ---------- kaynak ----------
const tur = s => PARCA[s] ? [s] : TUM.filter(k => PARCA[k].tur.toLocaleLowerCase('tr').includes(String(s).toLocaleLowerCase('tr')));
class Kaynak {
  constructor(o) { this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.ses = o.ses ?? 1; this.r = o.r || 60; this.yk = o.yakin ?? 6; this.oda = o.oda || ''; this.kapi = o.kapi || null; this.duvar = o.duvar || 0; this.acik = o.acik ?? true; this.fil = 0; this.yan = 0; this.liste_(o.liste); this.kay = o.kay ?? (abs(round(this.x * 7 + this.z * 13)) % 997); this.el = null; this.V = { v: 0, f: 0, bar: 0, b: 0, vs: 4, enerji: 0, bpm: 120, id: '', ad: '' }; this.h = 0; this.gv = this.gs = null; this.dg = null; this.ck = null; this._ = { s: '', p: 0 }; KY.push(this); }
  liste_(l) { l = (Array.isArray(l) ? l : l ? [l] : TUM).flatMap(tur); this.liste = l.length ? [...new Set(l)] : TUM; this.top = this.liste.reduce((a, k) => a + SURE[k].sn, 0); }
  // şu an çalan parça ve yeri (ortak saat). _ aynı nesne
  simdi(ms = Date.now()) { const q = this._; const e = this.el; if (e && ms >= e.t0) { q.s = e.s; q.p = (ms - e.b0) / 1000 % SURE[e.s].sn; q.b = ms - q.p * 1000; return q; } if (e?.o && ms < e.t0) { q.s = e.o; q.p = (ms - e.ob) / 1000 % SURE[e.o].sn; q.b = ms - q.p * 1000; return q; } let t = (ms / 1000 + this.kay) % this.top; for (const k of this.liste) { if (t < SURE[k].sn) { q.s = k; q.p = t; break; } t -= SURE[k].sn; } q.b = ms - q.p * 1000; return q; }
  ayar(o) { for (const k of ['ses', 'x', 'y', 'z', 'r', 'duvar', 'acik', 'oda', 'kapi']) if (o[k] !== undefined) this[k] = o[k]; if (o.filtre !== undefined) this.fil = cl(+o.filtre || 0, -1, 1); if (o.yanki !== undefined || o['yankı'] !== undefined) this.yan = cl(+(o.yanki ?? o['yankı']) || 0, 0, 1); if (o.liste) this.liste_(o.liste); this.kirli = 1; return this; }
  parca(i, t0, yer = 0) { if (i === null || i === undefined) { this.el = null; return null; } const s = typeof i === 'number' ? this.liste[((i | 0) % this.liste.length + this.liste.length) % this.liste.length] : PARCA[i] ? i : this.liste[0], n = Date.now(), q = this.simdi(n), o = q.s, ob = q.b; if (!(t0 > 1e12 && t0 < n + 60000)) { const p = PARCA[o], w = 4 * (p.vs || 4) * 60 / p.bpm; let k = Math.ceil((q.p + .6) / w) * w; t0 = round(ob + min(k, SURE[o].sn) * 1000); } yer = yer === 'ana' ? SURE[s].ana : cl(+yer || 0, 0, SURE[s].sn - 5); this.el = { s, t0, o, ob, yer, b0: t0 - yer * 1000 }; return { i: s, t0, yer: +yer.toFixed(4) }; }
  vurus() { const V = this.V, q = this.simdi(Date.now() - (MUZIK.gecikme || 0)), p = PARCA[q.s], v = q.p * p.bpm / 60, vs = p.vs || 4, b = v / vs, vl = p.vl; V.bar = floor(b); if (vl) { let u = v - V.bar * vs, i = 0; while (i < vl.length - 1 && u >= vl[i]) u -= vl[i++]; V.b = i; V.f = min(.9999, u / vl[i]); V.v = V.bar * vl.length + i; V.vs = vl.length; V.bpm = p.bpm * vl.length / vs; } else { V.v = floor(v); V.f = v - V.v; V.b = V.v - V.bar * vs; V.vs = vs; V.bpm = p.bpm; } V.id = q.s; V.ad = p.ad; const L = bolumler(q.s); let e = .5; for (const s of L) if (b >= s[0] && b < s[0] + s[1]) { e = s[2][0] + (s[2][1] - s[2][0]) * (b - s[0]) / s[1]; break; } V.enerji = e; return V; }
  sil() { const i = KY.indexOf(this); if (i >= 0) KY.splice(i, 1); this.sus(); if (this.ck) { const k = this.ck; this.ck = null; setTimeout(() => { for (const n of Object.values(k)) n.disconnect(); }, 400); } }
  sus() { this.gv?.kapat(); this.gs?.kapat(.05); this.gv = this.gs = null; this.donSus(); }
  donSus() { const d = this.dg; if (!d) return; this.dg = null; const n = c.currentTime; d.g.gain.setTargetAtTime(0, n, .12); d.n.stop(n + .7); }
  zincir() { if (this.ck) return this.ck; const F = (t, f) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = .6; return b; }, k = this.ck = { gir: c.createGain(), hp: F('highpass', 10), lp: F('lowpass', 20000), g: c.createGain(), ya: c.createGain(), pan: c.createStereoPanner ? c.createStereoPanner() : c.createGain() }; k.g.gain.value = 0; k.ya.gain.value = 0; k.gir.connect(k.hp); k.hp.connect(k.lp); k.lp.connect(k.g); k.g.connect(k.pan); k.pan.connect(cik); k.g.connect(k.ya); k.ya.connect(yk); return k; }
  // dinleyiciye göre ses, boğukluk, yön
  olc(L) {
    const dx = this.x - L.x, dz = this.z - L.z, d = hypot(dx, (this.y - L.y) * 1.5, dz), ic = this.oda && MUZIK.oda === this.oda, bas_ = MUZIK.oda && !ic; let h = ic ? 1 : d >= this.r ? 0 : d <= this.yk ? 1 : (1 - (d - this.yk) / (this.r - this.yk)) ** 2.2, f = 19000, pn = 0; if (!this.acik) h = 0;
    if (h && !ic) { if (this.oda) { let kp = 0; if (this.kapi) kp = max(0, 1 - hypot(this.kapi.x - L.x, this.kapi.z - L.z) / 9) ** 1.5; f = (260 + 520 * h) * (1 + kp * 7); h *= .55 + .45 * kp; } else f = 1800 + 17000 * h; if (bas_) { f = min(f, 420); h *= .5; } pn = cl((dx * L.a + dz * L.b) / max(d, 5), -1, 1) * .65; } if (this.duvar) { f *= 1 - .93 * this.duvar; h *= 1 - .35 * this.duvar; } this.h = h * this.ses; this.f = f; this.pn = pn; this.d = d;
  }
  kare(tam) {
    const k = this.zincir(), q = this.simdi(), now = c.currentTime, S = (p, v, t = .09) => { if (abs((p._v ?? 1e9) - v) > abs(v) * .015 + 1e-4) { p._v = v; p.setTargetAtTime(v, now, t); } };
    if (tam) { const qs = q.s, qb = q.b, ayni = (g, s, b) => g && g.id === s && abs(g.b0 - b) < 400, el = this.el, y0 = b => el && abs(el.b0 - b) < 400 ? el.yer : 0; if (this.gv && !ayni(this.gv, qs, qb)) { const dj = el && abs(el.b0 - qb) < 400; this.gv.kapat(dj ? .3 : 2, dj ? this.h * .8 : 0); this.gv = null; } if (!this.gv) { if (this.gs && !ayni(this.gs, qs, qb)) this.gs.kapat(.05), this.gs = null; this.gv = this.gs || new Guverte(qs, qb, k.gir, y0(qb)); this.gs = null; }
      { const g = this.simdi(Date.now() + 2600); if (!ayni(this.gv, g.s, g.b) && !ayni(this.gs, g.s, g.b)) { this.gs?.kapat(.05); this.gs = new Guverte(g.s, g.b, k.gir, y0(g.b)); } else if (this.gs && ayni(this.gv, g.s, g.b)) { this.gs.kapat(.05); this.gs = null; } this.simdi(); } // sıradaki parça önden hazırlanır, tam vuruşta girer
      this.gv.kare(); this.gs?.kare(); if (this.gv.hz && this.dg) this.donSus(); } else if (this.gs) { this.gs.kapat(.05); this.gs = null; }
    if (!tam || !this.gv?.hz) { const d = DN.get(q.s); if (!d) { if (!DNS.has(q.s) && DNS.size < 2) { DNS.add(q.s); yolla({ t: 'don', s: q.s }); } } else if (!this.dg || this.dg.s !== q.s) { this.donSus(); const n = c.createBufferSource(), g = c.createGain(); n.buffer = d.b; n.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, now, .15); n.connect(g); g.connect(k.gir); n.start(now + .02, (((q.p + .02 - d.don) % d.sn) + d.sn) % d.sn); this.dg = { s: q.s, n, g }; } if (!tam && this.gv && this.dg) { this.gv.kapat(.6); this.gv = null; } }
    const fi = this.fil; S(k.lp.frequency, min(this.f, fi < 0 ? 19000 * .012 ** (-fi) : 19000), .05); S(k.hp.frequency, fi > 0 ? 20 * 170 ** fi : 10, .05); S(k.g.gain, this.h * (1 + abs(fi) * .1)); S(k.ya.gain, this.yan * .7); if (k.pan.pan) S(k.pan.pan, this.pn);
  }
}
const L = { x: 0, y: 0, z: 0, a: 1, b: 0 };
export const MUZIK = {
  oda: '', ses: .8, kapali: false, yuk: 0, yari: 0, mob: false, gecikme: 0, parcalar: TUM.map(id => { const p = PARCA[id]; return { id, ad: p.ad, tur: p.tur, bpm: p.vl ? round(p.bpm * p.vl.length / p.vs) : p.bpm, vs: p.vl ? p.vl.length : p.vs || 4, sn: SURE[id].sn }; }), SURE,
  kaynak: o => new Kaynak(o), get kaynaklar() { return KY; },
  // ses bağlamı: js/audio.js'inki (yenisi açılmaz). Deneme için dışarıdan da verilebilir
  bagla(x) { if (c || !x) return !!c; c = x; cik = c.createGain(); cik.gain.value = 0; lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.knee.value = 4; lim.attack.value = .003; lim.release.value = .16; cik.connect(lim); lim.connect(c.destination); yk = c.createDelay(1); yk.delayTime.value = .36; const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = .5; f.type = 'lowpass'; f.frequency.value = 2600; yk.connect(f); f.connect(g); g.connect(yk); g.connect(cik); isci(); return true; },
  dinle(x, y, z, a, b) { L.x = x; L.y = y; L.z = z; L.a = a; L.b = b; },
  kare() { // her karede; iş saniyede 12 kez
    const t = performance.now(); if (SIRA.length && typeof IS === 'function') yerelIs(); if (t - kareT < 80) return; kareT = t; if (C) { const y = C.yaya?.(), p = y?.on ? y.pos : C.P.pos, e = C.cam.matrixWorld.elements; this.dinle(p.x, p.y, p.z, e[0], e[2]); }
    if (!KY.length || (c && c.state === 'closed')) return; if (!c) { const s = C?.snd?.c; if (!s) return; this.bagla(s); } if (c.state !== 'running') return; this.gecikme = min(300, ((c.outputLatency || c.baseLatency || 0) + .02) * 1000);
    const on = !this.kapali && this.ses > .01 && (C ? C.SV.snd : true), dk = C?.kon?.()?.dk ?? 1, sv = on ? this.ses ** 1.4 * 1.05 * dk * (C?.snd?.gv ?? 1) : 0; if (sv !== this._s) { this._s = sv; cik.gain.setTargetAtTime(sv, c.currentTime, dk < 1 ? .08 : .25); }
    let a = null, b = null; for (const k of KY) { k.olc(L); if (!on) k.h = 0; if (k.h <= .004) { if (k.gv || k.dg) k.sus(); if (k.ck) k.kapanir(); continue; } const w = k.h * (k.gv ? 1.25 : 1); k.w = w; if (!a || w > a.w) { b = a; a = k; } else if (!b || w > b.w) b = k; }
    for (const k of KY) if (k.h > .004) k.kare(k === a && k.h > .06 || k === b && !this.mob && k.h > .12); for (const g of GV.values()) if (!g.bit && g.ist === 0) g.kare();
  },
  get durum() { return { ctx: c?.state, isci: W ? wOk ? 'işçi' : 'bekliyor' : IS ? 'yerel' : 'yok', kaynak: KY.length, guverte: GV.size, dongu: [...DN.keys()], sek: this.sek || 0, yuk: +this.yuk.toFixed(1), yari: this.yari, gecik: this.gecik || 0, L: KY.map(k => [k._.s, +k.h.toFixed(3), k.f | 0, k.gv ? (k.gv.hz ? 'tam ' + (k.gv.son - c.currentTime).toFixed(1) : 'açılıyor') : k.dg ? 'döngü' : '-']) }; },
};
Kaynak.prototype.kapanir = function () { const g = this.ck.g.gain; if (g._v !== 0) { g._v = 0; g.setTargetAtTime(0, c.currentTime, .1); } };
// Ayarlar: ses kaydırıcısı ve kapatma. Kayıt: KAR.depo('muzik')
export default function (K, C_) {
  KAR = K; C = C_; MUZIK.mob = !!C.mob; MUZIK.yari = matchMedia('(pointer:coarse)').matches ? 1 : 0; /* dokunmatik telefonda 24 kHz çizim: yük yarı yarıya */ const oku = () => K.depo('muzik', o => ({ s: Number.isFinite(o.s) ? cl(o.s, 0, 1) : .8, k: o.k ? 1 : 0 })), al = () => { const d = oku(); MUZIK.ses = d.s; MUZIK.kapali = !!d.k; }; al(); const yaz = o => { Object.assign(K.depo('muzik'), o); al(); K.kaydet(); };
  const s = document.getElementById('sMz'), k = document.getElementById('sMk'), goster = () => { al(); if (s) s.value = MUZIK.ses; if (k) k.checked = !MUZIK.kapali; }; if (s) { goster(); s.oninput = () => { yaz({ s: +s.value, k: 0 }); if (k) k.checked = true; }; k.onchange = () => yaz({ k: k.checked ? 0 : 1 }); s.closest('section')?.addEventListener('pointerenter', goster); }
  K.kanca('kare', () => MUZIK.kare()); if (typeof window !== 'undefined' && window.__ufuk) window.__ufuk.MUZIK = MUZIK; K.MUZIK = MUZIK;
  // yönetici denemesi: parçaları olduğun yerde sırayla dinle ('ana': en canlı bölümünden başlar)
  let dk = null, di = -1; const dene = (ad, f) => (K.DENE ||= []).push({ bolum: 'Müzik', ad, f }), cal = n => { const y = C.yaya?.(), p = y?.on ? y.pos : C.P.pos; di = (di + n + TUM.length) % TUM.length; const id = TUM[di], q = PARCA[id]; dk?.sil(); dk = MUZIK.kaynak({ x: p.x, y: p.y, z: p.z, liste: TUM, ses: 1, r: 80, oda: MUZIK.oda || '' }); dk.parca(id, Date.now() + 1200, 'ana'); C.toast?.(`${q.ad} (${q.tur}), ${di + 1} / ${TUM.length}`, 4); };
  dene('Sıradaki parçayı burada çal', () => cal(1)); dene('Önceki parçayı burada çal', () => cal(-1)); dene('Deneme müziğini durdur', () => { dk?.sil(); dk = null; });
}
