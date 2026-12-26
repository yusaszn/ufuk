// DİREKSİYON: ekrandaki simit, kaydırma, düğmeler, telefonu eğme; tek dokunuşla nitro; USB direksiyon setleri (Gamepad API, mapping '').
// main.js yalnız DIR.kur, DIR.oku (her kare, ham girişler) ve DIR.nit (sürüş gerçekten arabadaysa) çağırır. Kayıt: SV.dir = { t: tür, n: nitro süresi, i: ipucu, k: { aygıt: ayar } }
const D = typeof document === 'undefined' ? null : document, $ = i => D.getElementById(i), { abs, hypot, atan2, sin, cos, asin, min, max, round, sign, PI } = Math, DR = 180 / PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const KIR = 130; // simitte tam kırma, derece
const TUR = ['simit', 'kaydir', 'dugme', 'egim'], NS = [2, 3, 5, 0], EGIM = 26; // telefonda tam kırma için eğim, derece

// ---------- simidin eli: konumlar simit yarıçapı cinsinden (x sağ, y aşağı). Çemberi izleyen parmak simidi birebir döndürür; dümdüz yana giden parmak da çevirir ----------
export class Simit {
  constructor() { this.a = 0; this.on = false; this.f = this.r0 = this.o = 0; this.yan = false; }
  // ortadan ya da alttan tutan parmak için sağ hep sağdır (kaydırma); kenardan tutan gerçek simit gibi çevirir
  bas(x, y) { this.on = true; this.r0 = hypot(x, y); this.f = atan2(x, -y) * DR; this.yan = this.r0 < .45 || abs(this.f) > 128; this.o = this.a - this.ham(x); }
  ham(x) { return this.yan ? 100 * x : this.f + 120 * (x - this.r0 * sin(this.f / DR)); }
  oynat(x, y) {
    if (!this.on) return; if (!this.yan) { if (hypot(x, y) < .35) { const h = this.o + this.ham(x); this.yan = true; this.o = h - 100 * x; } else { const d = atan2(x, -y) * DR - this.f; this.f += d - 360 * round(d / 360); } }
    let h = this.o + this.ham(x); const f = abs(h) - KIR - 40; if (f > 0) { this.o -= sign(h) * f; h -= sign(h) * f; } this.a = clamp(h, -KIR, KIR); // sona dayanınca fazlası birikmez: geri dönünce hemen açılır
  }
  birak() { this.on = false; }
  adim(dt) { if (!this.on && this.a) { this.a *= Math.exp(-dt * 11); if (abs(this.a) < .4) this.a = 0; } }
  // -1 (sağ) .. 1 (sol): ortada ince, hızlıyken daha sakin
  deger(hiz) { const v = abs(this.a) / KIR; return v ? -sign(this.a) * v ** (1.1 + .3 * smooth(14, 50, hiz)) : 0; }
}

// ---------- USB direksiyon: kaynak a < 100 eksen, a >= 100 düğme; [a, boşta, sonda]. Direksiyon [a, sol, sağ, orta] ----------
const DU = 100, BIL = [ // bilinen setlerde eksen yerleri (tahmin): direksiyon hep 0; [gaz, fren]
  [/c24f|c26[67]|c29b|c299|\bG2[579]\b/i, 2, 5], [/c262|c26[de]|\bG92[03]\b/i, 1, 2], [/b66|b67|\bT(150|300|248|128)|\bTMX/i, 5, 1]];
const SIMITMI = /wheel|racing|driving|direksiyon|\bG(2[579]|92[03])\b|c24f|c26[2-7de]|c29[89ab]|\bT(150|300|248|128|500|818)|\bTMX|fanatec|0eb7|moza|simagic|cammus|simucube/i;
const dizi = (q, n) => Array.isArray(q) && q.length >= n && q.slice(0, n).every(v => typeof v === 'number' && Number.isFinite(v) && abs(v) < 400);
export const ayarOku = o => { // kayıttan: bozuk olan atılır
  const R = {}; if (!o || typeof o !== 'object') return R; if (dizi(o.s, 4) && abs(o.s[1] - o.s[2]) > .3) R.s = o.s.slice(0, 4); for (const k of ['g', 'b', 'h', 'n', 'c', 'l', 'y']) if (dizi(o[k], 3) && abs(o[k][1] - o[k][2]) > .3) R[k] = o[k].slice(0, 3);
  R.d = clamp(+o.d || 180, 60, 450); R.D = [270, 360, 540, 900, 1080].includes(o.D) ? o.D : 900; return R; };
export class Aygit {
  constructor(q) { this.id = q.id; this.no = q.index; this.ilk = Float32Array.from(q.axes, v => Number.isFinite(v) ? v : 0); this.oy = new Uint8Array(q.axes.length); this.ig = new Float32Array(q.axes.length); this.bos = new Float32Array(q.axes.length).fill(NaN); this.set = SIMITMI.test(q.id); this.K = null; this.tah = false; this.d = { n: 0, c: 0, y: 0 }; }
  ad() { return this.id.replace(/\s*\((STANDARD|Vendor|.*Vendor:).*$/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim().slice(0, 40) || 'Oyun kolu'; }
  // eksen ilk değerinden oynamadıysa yok sayılır: tarayıcı, aygıt konuşana dek 0 gösterir, o da pedal yarı basılı sanılırdı
  bak(q) { const A = q.axes, n = min(A.length, this.ilk.length); for (let i = 0; i < n; i++) { const v = A[i]; if (!Number.isFinite(v)) continue; if (!this.oy[i] && abs(v - this.ilk[i]) > .002) { this.oy[i] = 1; this.ig[i] = v; } if (this.bos[i] !== this.bos[i] && abs(v) > .9 && abs(v) < 1.02) this.bos[i] = sign(v); } }
  ham(q, a) { if (a >= DU) { const b = q.buttons[a - DU]; return b ? b.value || (b.pressed ? 1 : 0) : 0; } return a < this.oy.length && this.oy[a] ? q.axes[a] : NaN; }
  oran(q, k) { if (!k) return 0; const v = (this.ham(q, k[0]) - k[1]) / (k[2] - k[1]); return v > .04 ? min(1, (v - .04) / .94) : 0; } // NaN: 0
  kir(q, K) { const s = K.s, v = this.ham(q, s[0]); if (v !== v) return 0; const yari = (s[2] - s[1]) / 2, x = clamp((v - s[3]) / yari, -1.2, 1.2) * K.D / 2 / K.d; return abs(x) < .006 ? 0 : -clamp(x, -1, 1); }
  tahmin() { if (!this.set) return null; const K = { s: [0, -1, 1, 0], d: 180, D: 900 }, b = BIL.find(b => b[0].test(this.id)); if (b) { K.tg = b[1]; K.tb = b[2]; } return K; }
  tahOran(q, a) { if (a === undefined || !this.oy[a] || this.bos[a] !== this.bos[a]) return 0; const v = abs(q.axes[a] - this.bos[a]) / 2; return v > .06 ? min(1, (v - .06) / .9) : 0; } // boşta durduğu uç görülmeden pedal sayılmaz
}

// ---------- görünüş ----------
const CSS = `:root{--dw:clamp(150px,44vh,200px)}@media(orientation:portrait) and (max-width:820px){:root{--dw:clamp(118px,calc(100vw - 236px),190px)}}
#dirW,#dirG{position:absolute;left:18px;top:18px;width:var(--dw);height:var(--dw);pointer-events:none;display:none}#dirG{border-radius:50%;box-shadow:0 5px 18px rgba(0,0,0,.38);background:radial-gradient(circle,rgba(12,16,22,.5) 26%,rgba(12,16,22,.2) 60%)}#dirW{will-change:transform;overflow:visible}#dirW .k{transition:stroke .15s;stroke:rgba(255,255,255,.42)}#pad.tut #dirW .k{stroke:rgba(255,255,255,.95)}
body.dir-simit #knob,body.dir-egim #knob,body.dir-dugme #knob,body.dir-dugme #pad{display:none}body.dir-simit #dirW,body.dir-simit #dirG,body.dir-egim #dirW,body.dir-egim #dirG{display:block}
body.dir-simit #pad,body.dir-egim #pad{left:calc(2px + var(--sl));bottom:calc(2px + var(--sb));width:calc(var(--dw) + 36px);height:calc(var(--dw) + 36px)}body.dir-egim{--dw:104px}
#nit{--d:100%;display:grid;width:70px;height:70px;border-radius:50%;border:0;font-size:18px;line-height:1;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8);background:linear-gradient(to top,rgba(255,146,30,.78) var(--d),rgba(17,21,28,.62) var(--d));right:auto;transition:none}#nit svg{position:absolute;left:-3px;top:-3px;width:calc(100% + 6px);height:calc(100% + 6px);transform:rotate(-90deg);pointer-events:none}#nit circle{fill:none;stroke:rgba(255,255,255,.4);stroke-width:2.5}#nit .z{stroke:#fff;stroke-width:6;stroke-linecap:butt;display:none}#nit b{position:relative;font:700 18px/1 var(--cond)}#nit.on{background:linear-gradient(to top,#ff4b2e var(--d),rgba(60,16,16,.75) var(--d))}#nit.on .z{display:inline}#nit.on circle:first-child{stroke:rgba(255,255,255,.28);stroke-width:6}#nit.az{opacity:.62}
body.dir-simit #nit{left:calc(var(--dw)*.883 + 17px + var(--sl));bottom:calc(var(--dw)*.8215 + 12px + var(--sb))}body.dir-kaydir #nit{left:calc(26px + min(105px,15vw) - 35px + var(--sl));bottom:calc(108px + var(--sb))}body.dir-dugme #nit{left:calc(83px + var(--sl));bottom:calc(140px + var(--sb))}body.dir-egim #nit{left:calc(var(--dw) + 36px + var(--sl));bottom:calc(38px + var(--sb))}
@media(orientation:landscape) and (max-height:385px){#nit{width:62px;height:62px}body.dir-simit #nit{left:calc(var(--dw) + 26px + var(--sl));bottom:calc(var(--dw)*.6 + var(--sb))}body.dir-dugme #nit{left:calc(87px + var(--sl));bottom:calc(133px + var(--sb))}}
@media(orientation:portrait) and (max-width:820px){body.t #spd{left:calc(6px + var(--sl));bottom:calc(var(--sp,196px) + var(--sb))}body.dir-simit{--sp:calc(var(--dw) + 26px)}body.dir-kaydir{--sp:188px}body.dir-dugme{--sp:216px}body.dir-egim{--sp:138px}body.dir-simit #nit{left:calc(var(--dw) - 22px + var(--sl));bottom:calc(max(var(--dw) + 26px,198px) + var(--sb))}body.dir-egim #nit{left:calc(var(--dw) + 26px + var(--sl))}body.dir-kaydir #nit{left:calc(26px + var(--sl))}body.dir-dugme #nit{left:calc(75px + var(--sl))}#bl,#br{width:84px}#br{left:calc(114px + var(--sl))}
body.t #act{bottom:calc(334px + var(--sb))}body.t.dir-simit #esB,body.t.dir-dugme #esB{bottom:calc(406px + var(--sb))}body.t.esot #act{bottom:calc(92px + var(--sb))}body.t.esot #esB{bottom:calc(30px + var(--sb))}body.t.dirv:not(.yaya) #yB,body.t.dirv.icg:not(.yaya) #yB{left:auto;right:calc(18px + var(--sr));bottom:calc(168px + var(--sb));min-width:88px;height:60px}body.t.dirv.icg #low{left:calc(6px + var(--sl));bottom:calc(var(--sp,196px) + 6px + var(--sb))}body.t.yaya #act{bottom:calc(312px + var(--sb))}}
@media(orientation:portrait) and (max-width:398px){body.dir-simit{--sp:max(calc(var(--dw) + 100px),272px)}body.t.dirv #act{bottom:calc(362px + var(--sb))}body.t.dirv.yaya #act{bottom:calc(312px + var(--sb))}body.t.dirv.esot #act{bottom:calc(92px + var(--sb))}}
@media(orientation:landscape) and (max-height:500px){body.t.dirv:not(.yaya) #yolP:not([data-k]){transform:none!important;background:#15181e;z-index:4}}
@media(orientation:portrait) and (max-width:520px){#rot{bottom:calc(334px + var(--sb))}}
#dsK{border-top:1px solid var(--line);padding-top:14px;display:grid;gap:10px}#dsK h3{margin:0}#dsK .cb{display:grid;grid-template-columns:86px 1fr;gap:7px 12px;align-items:center;font:600 16px var(--cond)}#dsK .cb i{position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}#dsK .cb i::before{content:"";position:absolute;inset:0;border-radius:6px;background:var(--sea);transform:scaleX(var(--v,0));transform-origin:0 50%}#dsK .cb .y::before{left:50%;right:auto;width:8px;margin-left:-4px;background:var(--sun);transform:translateX(var(--v,0px))}#dsK .ad{background:rgba(255,180,64,.14);border:1px solid rgba(255,180,64,.55);border-radius:12px;padding:12px 14px;display:grid;gap:9px}#dsK .ad b{font:700 22px/1.15 var(--cond);color:#fff}#dsK .ad .btn,#dsK .rl .btn{min-height:42px;padding:6px 14px;font-size:18px}#dsK .rl{display:grid;gap:6px}#dsK .rl>div{display:flex;align-items:center;gap:10px;font-weight:600}#dsK .rl span{flex:1}#dsK .rl em{font:600 15px var(--cond);color:var(--mute)}#dirE{display:grid;gap:8px}`;
const SVG = `<defs><linearGradient id="dg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b434f"/><stop offset=".45" stop-color="#1d232c"/><stop offset="1" stop-color="#11151b"/></linearGradient><linearGradient id="dg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7784"/><stop offset="1" stop-color="#333b46"/></linearGradient><radialGradient id="dg3" cy=".32"><stop offset="0" stop-color="#4a5462"/><stop offset="1" stop-color="#171c24"/></radialGradient></defs>
<g fill="url(#dg2)" stroke="rgba(8,10,14,.65)" stroke-width="1.5"><path d="M-22-13Q-52-15-82-9V11Q-54 13-23 14Z"/><path d="M22-13Q52-15 82-9V11Q54 13 23 14Z"/><path d="M-13 20Q-15 52-24 82L24 82Q15 52 13 20Z"/></g><path d="M-6 34Q-7 56-11 74H11Q7 56 6 34Z" fill="rgba(10,14,20,.62)"/><path d="M-34-3H-72M34-3H72" stroke="rgba(255,255,255,.28)" stroke-width="2" stroke-linecap="round"/>
<circle r="86" fill="none" stroke="url(#dg1)" stroke-width="21"/><g fill="none" stroke-width="21" stroke="#0c1015" stroke-opacity=".5"><path d="M-79.5-32.8A86 86 0 0 0-79.5 32.8M79.5-32.8A86 86 0 0 1 79.5 32.8"/></g><path d="M-10.5-85.4A86 86 0 0 1 10.5-85.4" fill="none" stroke="#ffb540" stroke-width="21"/><circle r="77" fill="none" stroke="rgba(255,181,64,.5)" stroke-width="1.6" stroke-dasharray="5 4.6"/><path d="M-68-62A92 92 0 0 1 68-62" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="3.5" stroke-linecap="round"/><circle class="k" r="97" fill="none" stroke-width="2.4"/>
<circle r="29" fill="url(#dg3)" stroke="rgba(255,255,255,.28)" stroke-width="1.6"/><path d="M-13 5A13 13 0 0 1 13 5Z" fill="#ffb540"/><path d="M-18 8.5H18M-11 13.5H11" stroke="#22cdb6" stroke-width="2.6" stroke-linecap="round"/>`;
if (D) { const s = D.createElement('style'); s.textContent = CSS; D.head.append(s); }

const oynadi = (o, v) => { if (abs((o.kv ?? 9) - v) < .02) return false; o.kv = v; return true; };
const ADIM = ['Direksiyonu düz tut, ayaklarını pedallardan çek', 'Sola sonuna kadar çevir ve bekle', 'Sağa sonuna kadar çevir ve bekle', 'Gaza sonuna kadar bas ve bırak', 'Frene sonuna kadar bas ve bırak'], ROL = { h: 'El freni', n: 'Nitro', c: 'Kamera', l: 'Arkaya bak', y: 'Yola dön' };
export const DIR = {
  tur: 'kaydir', S: new Simit(), g: { t: 0, b: 0, s: 0, h: 0, n: 0, an: 0 }, C: null, L: [], nk: 0, nT: 3, nh: 0, gz: 0, bek: 0, ks: 0, ds: 0, kr: null, at: '', eg: { on: 0, v: 0, o: 0, t: 0, izin: 0, ilk: 0, d: 0 },
  // C: { P, SV, save, snd, toast, el, keys, race, orbit, mode(), dok(), kamera(), yola() }
  kur(C) {
    this.C = C; this.kayit(); const p = $('pad'), S = this.S; p.insertAdjacentHTML('beforeend', `<i id="dirG"></i><svg id="dirW" viewBox="-100 -100 200 200" aria-hidden="true">${SVG}</svg>`); this.w = $('dirW'); this.p = p; let R = 85, cx = 0, cy = 0; this.id = null;
    p.addEventListener('pointerdown', e => {
      if (this.tur === 'egim') { e.preventDefault(); C.snd.init(); this.ortala(); return; } if (this.tur !== 'simit' || this.id !== null && (e.timeStamp - this.son < 700 || this.tutuyor())) return; e.preventDefault(); C.snd.init(); const r = $('dirG').getBoundingClientRect(); R = r.width / 2; cx = r.left + R; cy = r.top + R; const x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; if (hypot(x, y) > 1.36) return;
      this.id = e.pointerId; this.son = e.timeStamp; try { p.setPointerCapture(e.pointerId); } catch { } S.bas(x, y); p.classList.add('tut');
    });
    p.addEventListener('pointermove', e => { if (e.pointerId === this.id) { this.son = e.timeStamp; S.oynat((e.clientX - cx) / R, (e.clientY - cy) / R); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(n, e => { if (e.pointerId === this.id) { this.birak(); if (n === 'pointerup' && this.t > 12) this.ipucu(); } }); addEventListener('blur', () => { this.birak(); this.dur(); this.nh = 0; });
    const n = this.nb = $('nit'); n.innerHTML = '<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="34.5"/><circle class="z" cx="38" cy="38" r="34.5" pathLength="100" stroke-dasharray="100 100"/></svg><b>Nitro</b>'; n.setAttribute('role', 'button'); n.setAttribute('aria-label', 'Nitro'); this.nz = n.querySelector('.z');
    n.addEventListener('pointerdown', e => { e.preventDefault(); C.snd.init(); if (this.nT) this.nBas(); else { this.nh = 1; try { n.setPointerCapture(e.pointerId); } catch { } } }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) n.addEventListener(k, () => { this.nh = 0; });
    this.panel(); this.ui(); addEventListener('click', () => { if (this.tur === 'egim' && !this.eg.izin) this.egimAc(1); }, true); if (this.tur === 'egim') this.egimAc(0);
  },
  // ---------- kayıt ----------
  kayit() { const V = this.C.SV; let o = V.dir; if (!o || typeof o !== 'object' || Array.isArray(o)) o = V.dir = {}; this.tur = TUR.includes(o.t) ? o.t : V.steer === 1 ? 'dugme' : 'simit'; this.nT = NS.includes(o.n) ? o.n : 3; const K = {}; if (o.k && typeof o.k === 'object') for (const id of Object.keys(o.k).slice(-8)) K[id.slice(0, 120)] = ayarOku(o.k[id]); o.k = K; },
  yaz() { const o = this.C.SV.dir; if (!TUR.includes(o.t)) delete o.t; this.C.save(); },
  sec(t, geri) { // ayardan tür seçimi
    if (!TUR.includes(t)) return; const o = this.C.SV.dir, once = this.tur; this.birak(); if (t === 'egim' && !geri) this.eg.once = once === 'egim' ? 'simit' : once; this.tur = o.t = t; o.i = 1; this.C.SV.steer = t === 'dugme' ? 1 : 0; this.yaz(); this.ui(); this.ayar(); if (t === 'egim') this.egimAc(1); else this.egimKapa(); },
  ui() { const c = D.body.classList; for (const t of TUR) c.toggle('dir-' + t, t === this.tur); c.add('dirv'); $('knob').hidden = this.tur !== 'kaydir'; $('bl').hidden = $('br').hidden = this.tur !== 'dugme'; },
  yazi() { return { simit: 'Solda direksiyonu çevir, sağda gaz ve fren', kaydir: 'Solda parmağını kaydırarak dön, sağda gaz ve fren', dugme: 'Solda oklarla dön, sağda gaz ve fren', egim: 'Telefonu eğerek dön, sağda gaz ve fren' }[this.tur]; },
  ipucu() { const o = this.C.SV.dir; if (o.i || this.C.mode() !== 'play') return; o.i = 1; this.C.save(); this.C.toast('Direksiyon türünü Ayarlar\'dan değiştirebilirsin', 4); },
  tutuyor() { try { return this.p.hasPointerCapture(this.id); } catch { return false; } }, // kıpırdamadan tutan parmaktan ikinci parmak simidi alamaz
  birak() { this.id = null; this.S.birak(); this.p?.classList.remove('tut'); },
  // ---------- nitro: dokun, süresince kendi çalışır ----------
  nBas() { const P = this.C.P; if (this.nk > 0) return this.dur(); if (!this.sur) return; if (P.nitro < .03) { this.C.toast('Nitro boş, sürdükçe dolar', 1.6); return; } this.nk = this.nS = this.nT || 3; this.gz = 0; try { navigator.vibrate?.(14); } catch { } },
  dur() { this.nk = 0; },
  // sürüş gerçekten arabadayken her kare: n = Shift, kol ya da direksiyon düğmesi (basılı tutulan)
  nit(n, dt) {
    const C = this.C, k = C.keys.ShiftLeft || C.keys.ShiftRight || this.dn; this.bek = 0; this.sur = 1; if (this.nkTus()) { if (k && !this.ks) this.nBas(); if (k) n = 0; } this.ks = k; if (this.nh) n = 1;
    if (this.nk > 0) { this.nk -= dt; this.gz = C.inp.t > .1 ? 0 : this.gz + dt; if (this.nk <= 0 || C.P.nitro < .006 || this.gz > 1) this.dur(); else n = 1; } return n;
  },
  nkTus() { return NS.includes(this.C.SV.dir.n) && this.nT > 0; }, // Shift: süreyi kendisi seçmediyse eskisi gibi basılı tutulur
  // ---------- her kare: ham girişler gelir, karışmış hâli döner ----------
  oku(dt, L, t, b, s, h, n, an) {
    const C = this.C, G = this.g, S = this.S, P = C.P, oyun = C.mode() === 'play', p = P.pos; if (this.bek) { this.dur(); this.nh = 0; this.sur = 0; } this.bek = 1; // geçen kare sürüşe ulaşmadı: menü, yürüyüş, yolcu koltuğu, serbest görüş, geri sayım
    const y = (C.race.on ? 1 : 0) + (C.race.done ? 2 : 0), dx = p.x - this.px, dz = p.z - this.pz, u = P.speed * dt + 9; if (y !== this.yr || C.SV.car !== this.ar || dx * dx + dz * dz > u * u) this.dur(); this.yr = y; this.ar = C.SV.car; this.px = p.x; this.pz = p.z; if (oyun) this.t = (this.t || 0) + dt; else if (S.on) this.birak(); if (oyun && (this.kr || this.at)) { this.kr = null; this.at = ''; this.panelYaz(); }
    S.adim(dt); const tus = s !== 0; if (this.tur === 'simit' && S.a && !tus) { s = S.deger(P.speed); an = 1; } else if (this.tur === 'egim' && this.eg.on && !tus) { s = this.egim(dt); an = 1; }
    if (this.L.length || L.length) { this.G = G; G.t = t; G.b = b; G.s = s; G.h = h; G.n = n; G.an = an; this.setler(L, dt, oyun, tus); } else { G.t = t; G.b = b; G.s = s; G.h = h; G.n = n; G.an = an; this.dn = 0; }
    this.ciz(oyun, dt); return G;
  },
  ciz(oyun, dt) {
    if (!oyun || !this.C.dok()) return; const S = this.S, i = this.C.inp.s; const a = S.on || S.a ? S.a : this.tur === 'egim' ? -this.g.s * KIR : -sign(i) * abs(i) ** .85 * KIR; if (abs(a - (this.ca ?? 999)) > .3) { this.ca = a; this.w.style.transform = `rotate(${a.toFixed(1)}deg)`; }
    const d = round(this.C.P.nitro * 50) * 2, z = this.nk > 0 ? Math.ceil(this.nk / this.nS * 100) : 0, on = z > 0 || this.nh > 0; if (d !== this.cd) { this.cd = d; this.nb.style.setProperty('--d', d + '%'); this.nb.classList.toggle('az', d < 4); } if (z !== this.cz) { this.cz = z; this.nz.setAttribute('stroke-dasharray', z + ' 100'); } if (on !== this.co) { this.co = on; this.nb.classList.toggle('on', on); }
  },
  // ---------- telefonu eğerek ----------
  egimAc(dokunus) {
    const E = this.eg, Y = globalThis.DeviceOrientationEvent; if (!Y) return this.egimYok(); const bas = () => { E.izin = 1; if (!E.f) { E.f = e => this.egOlay(e); addEventListener('deviceorientation', E.f); } E.ilk = 0; E.kal = 1; clearTimeout(E.z); const bak = () => { if (E.on || this.tur !== 'egim') return; if (D.hidden || !dokunus && (this.C.mode() !== 'play' || !(this.t > 2))) E.z = setTimeout(bak, 1500); else this.egimYok(); }; E.z = setTimeout(bak, 1800); };
    if (typeof Y.requestPermission !== 'function') return bas(); if (!dokunus) return; Y.requestPermission().then(r => { if (r === 'granted') bas(); else this.egimYok('Eğim algılayıcıya izin verilmedi'); }, () => { $('dirE').hidden = false; }); // dokunuş sayılmadıysa ayardaki düğme ister
  },
  egimKapa() { const E = this.eg; if (E.f) removeEventListener('deviceorientation', E.f); E.f = null; E.on = E.izin = 0; clearTimeout(E.z); },
  egimYok(y) { this.egimKapa(); this.C.toast(y || 'Bu cihazda eğim algılayıcı yok', 3.4); this.C.SV.dir.t = undefined; this.sec(this.eg.once || 'simit', 1); const n = $('dirN'); if (n) { n.textContent = y || 'Bu cihazda eğim algılayıcı bulunamadı, eski seçime dönüldü.'; n.hidden = false; } },
  egOlay(e) { if (e.beta === null || e.gamma === null || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return; const E = this.eg; E.v = this.egHam(e.beta, e.gamma, screen.orientation?.angle ?? globalThis.orientation ?? 0); if (!E.on) { E.on = 1; clearTimeout(E.z); } if (E.kal) { E.kal = 0; const o = this.C.SV.dir.e; if (E.yeni || !Number.isFinite(o)) { E.yeni = 0; this.ortala(1); } else E.o = clamp(o, -30, 30); E.d = E.v; } },
  // ekranın sağ kenarı ne kadar aşağıda (derece): yerçekimi yönü aygıt ekseninden ekrana çevrilir; yan tutmanın iki yönünde de sağ sağdır
  egHam(beta, gamma, a) { const b = beta / DR, g = gamma / DR, k = a / DR, ux = -cos(b) * sin(g), uy = sin(b); return -asin(clamp(ux * cos(k) - uy * sin(k), -1, 1)) * DR; },
  ortala(sessiz) { const E = this.eg; if (!E.on) { E.yeni = 1; return; } E.o = clamp(E.v, -30, 30); this.C.SV.dir.e = round(E.o * 10) / 10; this.C.save(); if (!sessiz) { this.C.snd.click?.(); this.C.toast('Direksiyon ortalandı', 1.4); } },
  egim(dt) { const E = this.eg; E.d += (E.v - E.d) * min(1, dt * 14); const x = E.d - E.o, v = clamp((abs(x) - 1.2) / (EGIM - 1.2), 0, 1); return v ? -sign(x) * v ** (1.15 + .25 * smooth(14, 50, this.C.P.speed)) : 0; },
  // ---------- USB setleri ----------
  setler(L, dt, oyun, tus) {
    const G = this.G; let dn = 0, ge = 0, gg = 0, gb = 0;
    for (const q of L) {
      if (!q || !q.connected || q.mapping === 'standard' || !q.axes) continue; let A = null; for (const a of this.L) if (a.no === q.index) A = a; if (A && (A.id !== q.id || A.oy.length !== q.axes.length)) { this.L.splice(this.L.indexOf(A), 1); A = null; } if (!A) { A = new Aygit(q); this.L.push(A); this.bagla(A); this.geldi(A); } A.bak(q);
      A.var = 1; const K = A.K; if (!K || this.kr || this.at) continue; if (K.s) { const x = A.kir(q, K); ge = x; if (oyun && !tus) { G.s = x; G.an = 1; } }
      const g = K.tg !== undefined ? A.tahOran(q, K.tg) : A.oran(q, K.g), b = K.tb !== undefined ? A.tahOran(q, K.tb) : A.oran(q, K.b); if (g > gg) gg = g; if (b > gb) gb = b;
      if (oyun) { if (A.oran(q, K.h) > .5) G.h = 1; if (A.oran(q, K.n) > .5) dn = 1; if (A.oran(q, K.l) > .5) { this.C.orbit.y = PI; this.C.orbit.t = .12; } for (const r of ['c', 'y']) { const v = A.oran(q, K[r]) > .5 ? 1 : 0; if (v && !A.d[r]) r === 'c' ? this.C.kamera() : this.C.yola(); A.d[r] = v; } }
    }
    if (gg) G.t = max(G.t, gg); if (gb) G.b = max(G.b, gb); this.dn = dn; if (dn) G.n = 1;
    for (let i = this.L.length - 1; i >= 0; i--) { const A = this.L[i]; if (!A.var) { this.L.splice(i, 1); this.gitti(A); } else A.var = 0; }
    if (this.kr || this.at) this.ogren(L, dt); if (!oyun && this.bar?.offsetParent) this.cubuk(ge, gg, gb);
  },
  bagla(A) { const o = this.C.SV.dir.k[A.id.slice(0, 120)]; A.K = o && (o.s || o.g || o.b || o.h || o.n) ? o : A.tahmin(); A.tah = A.K !== o; },
  geldi(A) { if (this.kap) return; const o = A.K; if (A.set || !A.tah) this.C.toast(o && !A.tah ? 'Direksiyon seti hazır' : 'Direksiyon seti bulundu. Ayarlar\'dan tanıt', 3.6); this.panelYaz(); },
  gitti(A) { if (A.set || !A.tah) this.C.toast('Direksiyon setinin bağlantısı koptu', 3); if (this.kr) this.kurBit('Aygıtın bağlantısı koptu.'); this.at = ''; this.panelYaz(); },
  deg(q, a) { if (a >= DU) { const b = q.buttons[a - DU]; return b ? b.value || (b.pressed ? 1 : 0) : 0; } const v = q.axes[a]; return Number.isFinite(v) ? v : 0; },
  resim(L) { return L.map(q => q && q.connected && q.mapping !== 'standard' ? [...Array.from(q.axes, v => Number.isFinite(v) ? v : 0), ...Array.from(q.buttons, b => b.value || (b.pressed ? 1 : 0))] : null); }, // yalnız kurulumda
  // hangi kaynak başlangıçtan en çok ayrıldı: [aygıt sırası, kaynak, değer, fark]
  enCok(L, B, yalnizEksen, atla) { let R = null; L.forEach((q, i) => { const b = B[i]; if (!q || !b) return; const n = q.axes.length; for (let j = 0; j < b.length; j++) { const e = j < n, a = e ? j : DU + j - n; if (yalnizEksen && !e || e && abs(b[j]) > 1.02 || atla?.(i, a)) continue; const v = this.deg(q, a), f = v - b[j]; if (e && abs(v) > 1.02) continue; if (!R || abs(f) > abs(R[3])) R = [i, a, v, f]; } }); return R; },
  ogren(L, dt) {
    if (this.at) { if (!this.aB) { this.aB = this.resim(L); return; } const r = this.enCok(L, this.aB, false, (i, a) => a < DU && this.L.some(A => A.no === L[i].index && A.K?.s?.[0] === a)); if (r && abs(r[3]) > .5) { const A = this.L.find(A => A.no === L[r[0]].index), K = this.ayri(A); K[this.at] = [r[1], r[2] - r[3], r[1] >= DU ? 1 : sign(r[2]) || 1]; A.d.c = A.d.y = 1; this.at = ''; this.aB = null; this.yaz(); this.bagla(A); this.C.snd.click?.(); this.panelYaz(); } return; }
    const k = this.kr, R = k.n && k.B ? k.n < 3 ? this.enCok(L, k.B, true, k.n === 2 ? (i, a) => i !== k.s[0] || a !== k.s[1] : null) : this.enCok(L, k.B, false, (i, a) => i === k.s[0] && a === k.s[1]) : null; k.t += dt; if (R && this.kb && oynadi(this, abs(R[3]))) this.kb.style.setProperty('--v', min(1, abs(R[3])).toFixed(2));
    if (k.n === 0) { const B = this.resim(L); let f = 0; if (k.B) B.forEach((b, i) => b?.forEach((v, j) => { f = max(f, abs(v - (k.B[i]?.[j] ?? v))); })); if (!k.B || f > .02) { k.B = B; k.t = 0; } if (k.t > 1.3) this.adimla(1); return; }
    if (k.n < 3) { if (!R || abs(R[3]) < .3 || k.n === 2 && sign(R[3]) === sign(k.s[2] - k.s[3])) { k.t = 0; return; } if (abs(R[2] - (k.v ?? 9)) > .012) { k.v = R[2]; k.t = 0; } if (k.t > .8) { if (k.n === 1) { k.s = [R[0], R[1], R[2], R[2] - R[3]]; this.adimla(2); } else { k.r = R[2]; k.B = null; k.bek = 1; this.adimla(3); } } return; }
    if (k.B) L.forEach((q, i) => { const A = q && this.L.find(A => A.no === q.index), b = k.B[i]; if (A && b) for (let j = 0; j < A.oy.length; j++) if (b[j] === 0 && A.oy[j] && abs(A.ig[j]) > .8) b[j] = sign(A.ig[j]); }); // hiç konuşmamış pedal 0 görünüyordu: ilk söylediği uç, boşta durduğu yerdir
    // pedallar: önce durul, sonra en çok oynayan kaynak; bırakınca boşta durduğu yer öğrenilir
    if (!k.B) { if (k.t > .5) { k.B = this.resim(L); k.u = null; k.t = 0; } return; } if (!k.u) { if (R && abs(this.deg(L[R[0]], R[1]) - k.B[R[0]][R[1] >= DU ? R[1] - DU + L[R[0]].axes.length : R[1]]) > .45) { k.u = [R[0], R[1], R[2], R[2] - R[3]]; k.t = 0; } return; }
    const v = this.deg(L[k.u[0]], k.u[1]), y = sign(k.u[2] - k.u[3]); if ((v - k.u[2]) * y > 0) { k.u[2] = v; k.t = 0; } if ((k.u[2] - v) * y < abs(k.u[2] - k.u[3]) * .6) { k.t = 0; k.v = v; return; } if (abs(v - k.v) > .01) { k.v = v; k.t = 0; } if (k.t > .35) { k.p[k.n === 3 ? 'g' : 'b'] = [L[k.u[0]].index, k.u[1], v, k.u[2]]; k.B = null; k.t = 0; k.n === 3 ? this.adimla(4) : this.kurBit(); }
  },
  ayri(A) { const k = this.C.SV.dir.k, id = A.id.slice(0, 120); if (!k[id]) { k[id] = ayarOku({}); if (A.tah && A.K?.s) k[id].s = A.K.s.slice(); } return k[id]; }, // aygıtın kayıtlı ayarı (yoksa açılır)
  basla() { this.kr = { n: 0, t: 0, B: null, p: {} }; this.at = ''; this.panelYaz(); },
  adimla(n) { const k = this.kr; k.n = n; k.t = 0; k.v = undefined; this.C.snd.click?.(); this.panelYaz(); },
  atla() { const k = this.kr; if (!k) return; k.B = null; k.u = null; if (k.n === 3) this.adimla(4); else if (k.n === 4) this.kurBit(); },
  kurBit(h) {
    const k = this.kr; this.kr = null; if (h || !k?.s || k.r === undefined) { this.not = h || ''; return this.panelYaz(); } const S = this.L.find(A => A.no === (navigator.getGamepads()[k.s[0]]?.index ?? k.s[0])) || this.L[0]; if (!S) return this.panelYaz(); const l = k.s[2], r = k.r, K0 = this.C.SV.dir.k[S.id.slice(0, 120)], K = this.C.SV.dir.k[S.id.slice(0, 120)] = ayarOku({ ...K0, s: [k.s[1], l, r, (l + r) / 2], g: null, b: null, D: K0?.D, d: K0?.d });
    for (const p of ['g', 'b']) { const v = k.p[p]; if (!v) continue; const A = this.L.find(A => A.no === v[0]); if (!A) continue; const o = A === S ? K : this.ayri(A); o[p] = v.slice(1); if (A !== S) { delete o.s; } } for (const A of this.L) this.bagla(A); this.yaz(); this.not = 'Hazır. Çubuklara bakarak dene.'; this.C.snd.ding?.(); this.panelYaz();
  },
  // ---------- ayar satırları ----------
  panel() {
    const el = this.C.el, sT = $('sT'), r = sT.closest('.set'); sT.textContent = ''; for (const [v, y] of [['simit', 'Direksiyon simidi'], ['kaydir', 'Kaydırma'], ['dugme', 'Düğmeler'], ['egim', 'Telefonu eğerek']]) { const o = el('option', '', y); o.value = v; sT.append(o); } sT.onchange = e => { $('dirN').hidden = true; this.sec(e.target.value); };
    const E = el('div'); E.id = 'dirE'; E.hidden = true; const eb = el('button', 'btn', 'Düz tut ve ortala'); eb.type = 'button'; eb.onclick = () => { this.eg.yeni = 1; if (!this.eg.on) this.egimAc(1); else this.ortala(); }; E.append(el('p', '', 'Telefonu sürerken tuttuğun gibi tut, sonra dokun. Oyunda soldaki küçük direksiyona dokunmak da ortalar.'), eb); const N = el('p'); N.id = 'dirN'; N.hidden = true; r.after(N, E);
    const n = el('label', 'set'), ns = el('select'); ns.id = 'sN'; for (const [v, y] of [[2, '2 saniye'], [3, '3 saniye'], [5, '5 saniye'], [0, 'Basılı tut']]) { const o = el('option', '', y); o.value = v; ns.append(o); } n.append(el('span', '', 'Nitro süresi'), ns); E.after(n); ns.onchange = e => { this.nT = this.C.SV.dir.n = +e.target.value; this.dur(); this.yaz(); };
    const K = this.kt = el('div'); K.id = 'dsK'; $('fs').closest('.row').before(K); this.panelYaz();
  },
  ayar() { const v = this.C.SV.dir.n; $('sT').value = this.tur; $('sT').closest('.set').firstElementChild.textContent = this.C.dok() ? 'Direksiyon' : 'Direksiyon (dokunmatik)'; $('dirE').hidden = this.tur !== 'egim'; $('sN').value = NS.includes(v) ? v : this.C.dok() ? 3 : 0; this.not = ''; this.panelYaz(); },
  panelYaz() {
    const K = this.kt, el = this.C.el; if (!K) return; K.textContent = ''; const A = this.L.find(a => a.K?.s) || this.L[0], dg = (y, f, c = '') => { const b = el('button', 'btn ' + c, y); b.type = 'button'; b.onclick = () => { this.C.snd.click?.(); f(); }; return b; }; K.append(el('h3', '', 'Direksiyon seti')); this.bar = null;
    if (!A) { K.append(el('p', '', 'USB direksiyon bağlı değil. Takıp bir düğmesine bas, burada görünür.')); return; }
    K.append(el('p', '', this.L.map(a => a.ad()).join(', ') + (this.not ? '. ' + this.not : A.tah ? A.K ? A.K.tg !== undefined ? '. Pedallar tahminle ayarlandı, doğru değilse tanıt.' : '. Pedalları kullanmak için tanıt.' : '. Henüz tanıtılmadı.' : '.')));
    if (this.kr) { const k = this.kr, d = el('div', 'ad'), w = el('div', 'row'); d.append(el('small', '', `Adım ${k.n + 1} / 5`), el('b', '', ADIM[k.n])); if (k.n > 2) w.append(dg('Bu pedal yok', () => this.atla())); w.append(dg('İptal', () => { this.kr = null; this.panelYaz(); })); const c = el('div', 'cb'); c.style.gridTemplateColumns = '1fr'; this.kb = el('i'); c.append(this.kb); d.append(c, w); K.append(d); return; } else { const w = el('div', 'row'); w.append(dg(A.tah ? 'Tanıt' : 'Yeniden tanıt', () => this.basla(), A.tah ? 'hot g' : 'g')); if (!A.tah) w.append(dg('Sil', () => { for (const a of this.L) { delete this.C.SV.dir.k[a.id.slice(0, 120)]; this.bagla(a); } this.yaz(); this.panelYaz(); })); K.append(w); }
    const c = this.bar = el('div', 'cb'); this.bi = ['Direksiyon', 'Gaz', 'Fren'].map((y, i) => { const e = el('i', i ? '' : 'y'); c.append(el('span', '', y), e); return e; }); K.append(c); this.bv = [9, 9, 9];
    if (this.kr || !A.K?.s) return; const k = A.K, sr = el('label', 'set'), rg = el('input'), yz = el('span', '', ''); rg.type = 'range'; rg.min = 60; rg.max = 450; rg.step = 15; rg.value = k.d; const y1 = () => { yz.textContent = `Tam kırma: ${this.ayarK(A).d}° çevirince`; }; y1(); rg.oninput = () => { this.ayarK(A).d = +rg.value; y1(); this.C.save(); }; sr.append(yz, rg);
    const dr = el('label', 'set'), ds = el('select'); for (const v of [270, 360, 540, 900, 1080]) { const o = el('option', '', v + '°'); o.value = v; ds.append(o); } ds.value = k.D; ds.onchange = () => { this.ayarK(A).D = +ds.value; this.C.save(); }; dr.append(el('span', '', 'Uçtan uca dönüşü'), ds); K.append(sr, dr);
    const rl = el('div', 'rl'); for (const r in ROL) { const w = el('div'), a = this.L.find(a => a.K?.[r]), v = a?.K[r]; w.append(el('span', '', ROL[r]), el('em', '', this.at === r ? 'Bir düğmeye bas' : v ? v[0] >= DU ? 'Düğme ' + (v[0] - DU + 1) : 'Pedal ' + (v[0] + 1) : 'Atanmadı'), dg(this.at === r ? 'Vazgeç' : 'Ata', () => { this.at = this.at === r ? '' : r; this.aB = null; this.panelYaz(); })); rl.append(w); } K.append(rl);
  },
  ayarK(A) { const K = this.C.SV.dir.k[A.id.slice(0, 120)]; return K === A.K ? K : A.K; },
  cubuk(s, g, b) { const V = this.bv, B = this.bi, w = B[0].clientWidth / 2 - 4; if (abs(V[0] - s) > .004) { V[0] = s; B[0].style.setProperty('--v', (-s * w).toFixed(1) + 'px'); } if (abs(V[1] - g) > .004) { V[1] = g; B[1].style.setProperty('--v', g.toFixed(3)); } if (abs(V[2] - b) > .004) { V[2] = b; B[2].style.setProperty('--v', b.toFixed(3)); } }
};
