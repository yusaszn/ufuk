/* DAVET KATMANI: bir oyuncunun başka bir oyuncuya sorduğu her şey (yarış, yanıma gel, eve misafir) buradan geçer.
   import { DVT } from './davet.js'
     DVT.tur('ev', { kart(p, v) → { baslik, alt, kabul: 'Kabul et', red: 'Reddet' }, dogru(v) → temiz değer ya da null, kabul(p, v), red(p, v), cevap(p, v, ok) })
         dogru güvenilmez veriyi süzer. kabul, davet edilenin oyununda kabulden sonra çalışır. cevap gönderenin oyununda bir kez çalışır: ok true kabul, false red, null yanıt gelmedi ya da kişi ayrıldı
         p her yerde DVT.kisiler() kaydıdır (kişi ayrıldıysa son hâli)
     DVT.yolla(p.id, 'ev', v) → true ya da neden (Türkçe yazı)     v: en çok 200 karakterlik JSON. 30 saniye geçerli, kişi ve tür başına tek açık davet
     DVT.iptal(p.id, 'ev')    DVT.acik(p.id, 'ev') → kalan saniye ya da 0
     DVT.kisiler() → [{ id, u, ad, renk, araba, x, y, z, m, durum, yazi, yeni, dnd, q }]  odadakiler; aynı dizi ve kayıtlar yerinde güncellenir, saklamayın, değiştirmeyin
         durum: 'araba' | 'yaya' | 'yolcu' | 'yaris' | 'ara' ya da DVT.durum ile eklenen; yazi: ekrana yazılacak hâli; yeni: davet alabilen sürüm; q: net.peers kaydı
     DVT.durum.push(p => yazı ya da '')      kendi durumunuz ('Evinde')
     DVT.eylem.push({ ad: 'Eve çağır', simge: '<path .../>' (24x24), uygun(p) → true/false, yap(p) })   haritadaki ve arkadaş listesindeki kişi kartına düğme
     DVT.alan('ev', { ver(simdi) → değer ya da undefined, oku(x, q) → temiz değer ya da undefined })     küçük ağ alanı; gelen değer q.dx.ev olur, gelmeyen alan son hâliyle kalır
     DVT.sor({ baslik, alt, kabul, red, sure }, tamam => {})      aynı kartla kendi oyuncunuza soru; tamam: true, false, null (süre doldu)
     tür nesnesinde soru(p, v) → { baslik, alt, kabul, red } ya da null: kabule basınca, yanıt gitmeden önce sorulur (süren işin bırakılacak gibi)
     DVT.kapali.push(tür => neden ya da '')      dolu yazı dönerse oyuncu o an bu türde davet kabul edemez ve yanına çağıramaz (baygın gibi)
   Ağ: ds 1 (bu katman var) + 2 (rahatsız edilmesin) + 4 (yarışta)    dv [[no, tür, kalan sn, değer, [u, ...]], ...]    da [[soranın u numarası, no, yanıt 0/1], ...]
       Durum iletileri kaybolabilir ya da iki kez gelebilir: açık davet ve yanıt her iletide yinelenir, no ile bir kez işlenir. */
const D = document, { min, max, floor, hypot, atan2 } = Math, SURE = 30, sn = () => performance.now() / 1000, tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, UEN = 1000000001, TUR = /^[a-z]{2,8}$/;
let KAR = null, C = null, net = null, no = 1 + (Math.random() * 9e5 | 0), kova = 24, kovaT = 0;
const TURLER = new Map(), GIDEN = new Map(), GELEN = new Map(), YANIT = [], SIRA = [], ALAN = new Map(), REDT = new Map(), KIS = [], KM = new Map(), SUS = new Set();
const CSS = `#dav{position:fixed;z-index:24;left:50%;top:calc(76px + var(--st));transform:translateX(-50%);width:min(400px,calc(100vw - 24px));background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 14px 13px;box-shadow:0 12px 40px rgba(0,0,0,.45);overflow:hidden;font-family:var(--cond);animation:davg .22s ease-out}@keyframes davg{from{opacity:0;transform:translate(-50%,-14px)}}
#dav .u{display:flex;gap:11px;align-items:center}#dav .u>i{flex:none;width:38px;height:38px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;font:800 20px/1 var(--cond);color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}#dav b{display:block;font:700 20px/1.15 var(--cond);overflow-wrap:anywhere}#dav small{display:block;font:600 16px/1.25 var(--cond);color:var(--mute);margin-top:2px;overflow-wrap:anywhere}#dav .d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}#dav .d button{min-height:46px;border-radius:11px;font:700 19px/1.05 var(--cond);background:rgba(255,255,255,.13);color:#fff;touch-action:manipulation}#dav .d .k{background:var(--sea);color:#06231f}#dav kbd{font:700 13px/1 var(--cond);border:1px solid currentColor;border-radius:5px;padding:2px 5px;margin-left:7px;opacity:.75;vertical-align:2px}#dav .s{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--sun);transform-origin:0 50%}#dav .n{position:absolute;right:12px;top:9px;font:600 14px/1 var(--cond);color:var(--mute)}
body.t #dav{width:min(330px,calc(100vw - 24px))}body.t #dav .d button{min-height:52px}body.t #dav kbd{display:none}body.dav #toast{top:calc(var(--davA,200px) + var(--st))!important}
@media(orientation:landscape) and (max-height:460px){#dav{top:calc(64px + var(--st));padding:9px 11px 11px}#dav .d{margin-top:8px}body.t #dav .d button{min-height:46px}#dav .u>i{width:32px;height:32px}}
@media(orientation:portrait) and (max-width:520px){body.t #dav{top:calc(174px + var(--st));width:calc(100vw - 24px)}}`;
const js = v => { try { return JSON.stringify(v); } catch { return ''; } }, benU = () => net?.state.u || 0, guv = (f, ...a) => { try { return f?.(...a); } catch (x) { console.error('davet', x); } };
const depo = () => KAR.depo('davet');
export const DVT = {
  durum: [], eylem: [], kapali: [], SURE, basili: 0, neden(ad) { for (const f of this.kapali) { const s = guv(f, ad); if (s) return s; } return ''; },
  tur(ad, o) { if (TUR.test(ad)) TURLER.set(ad, o); }, alan(ad, o) { if (TUR.test(ad)) ALAN.set(ad, o); },
  kisiler: () => KIS, kisi: id => KM.get(id) || null,
  get dnd() { return !!(KAR && depo().k); }, set dnd(v) { depo().k = v ? 1 : 0; KAR.kaydet(); if (v) for (const g of [...SIRA]) if (g.p) kapat(g, 0); },
  sus(p, v) { if (v === undefined) return SUS.has(p.u); v ? SUS.add(p.u) : SUS.delete(p.u); if (v) for (const g of [...SIRA]) if (g.p?.u === p.u) kapat(g, 0); },
  engel(p, ad) { // davet gönderilemiyorsa neden
    if (!p || !net?.code || !KM.has(p.id)) return 'Oyuncu şu an odada değil'; if (!p.u || !p.yeni) return p.ad + ' eski sürümde, davet ona ulaşmaz'; if (p.m !== C.MAP) return p.ad + ' öbür haritada'; if (p.dnd) return p.ad + ' şu an rahatsız edilmek istemiyor'; if (p.durum === 'ara') return p.ad + ' oyuna ara verdi'; if (ad && REDT.get(p.u + ad) > sn()) return p.ad + ' az önce reddetti, birazdan yeniden dene'; return '';
  },
  yolla(id, ad, v) {
    const p = KM.get(id), T = TURLER.get(ad), t = sn(); if (!T) return 'Davet gönderilemedi'; const e = this.engel(p, ad); if (e) return e; if (this.acik(id, ad)) return p.ad + ' daha yanıt vermedi'; const J = js(v); if (!J || J.length > 200) return 'Davet gönderilemedi';
    kova = min(24, kova + (t - kovaT) / 2.5); kovaT = t; if (kova < 1) return 'Çok sık davet gönderdin, biraz bekle'; let g = null; for (const q of GIDEN.values()) if (q.ad === ad && q.J === J && t - q.t < 1.5 && !q.K.has(p.u) && !q.eski.has(p.u)) g = q;
    if (!g) { if (GIDEN.size >= 6 || js(paket(t)).length + J.length > 760) return 'Önceki davetlerin sonuçlansın'; g = { no: no = no % 1e9 + 1, ad, v: JSON.parse(J), J, t, K: new Map(), eski: new Set() }; GIDEN.set(g.no, g); } kova--; g.K.set(p.u, { p, id }); if (net) net.last = 0; return true;
  },
  iptal(id, ad) { const p = KM.get(id); for (const g of GIDEN.values()) if (!ad || g.ad === ad) for (const [u, k] of g.K) if (k.id === id || p && u === p.u) { g.K.delete(u); g.eski.add(u); } },
  acik(id, ad) { const p = KM.get(id), u = p?.u; for (const g of GIDEN.values()) if (g.ad === ad && u && g.K.has(u)) return max(0, SURE - (sn() - g.t)); return 0; },
  sor(o, f) { const g = { o: { kabul: 'Tamam', red: 'Vazgeç', ...o }, f, son: sn() + (o.sure || 20), bas: sn() }; SIRA.unshift(g); goster(); return () => { const i = SIRA.indexOf(g); if (i >= 0) { SIRA.splice(i, 1); goster(); } }; },
  // ---------- ağ ----------
  ag() { // main.js netTick: gönderilecek alanlar
    const t = sn(), o = { ds: (this.dnd ? 3 : 1) | (C.race.on ? 4 : 0), dv: GIDEN.size ? paket(t) : undefined, da: YANIT.length ? YANIT.map(q => q.v) : undefined }; if (ALAN.size) { let x; for (const [k, a] of ALAN) { const v = guv(a.ver, t); if (v !== undefined) (x ||= {})[k] = v; } o.dx = x; } return o;
  },
  oku(q, m) { // net.got: güvenilmez ileti
    q.ds = tam(m.ds, 1, 7) ? m.ds : 0; if (!q.dx) q.dx = {}; if (m.dx && typeof m.dx === 'object' && !Array.isArray(m.dx)) for (const [k, a] of ALAN) if (Object.hasOwn(m.dx, k)) { const v = guv(a.oku, m.dx[k], q); if (v !== undefined) q.dx[k] = v; }
    const u = tam(m.u, 1, UEN) ? m.u : 0, ben = benU(), t = sn(); if (!u || !ben || u === ben) return;
    if (Array.isArray(m.da)) for (const a of m.da.slice(0, 16)) if (Array.isArray(a) && a[0] === ben && tam(a[1], 1, 1e9)) { const g = GIDEN.get(a[1]), k = g?.K.get(u); if (k) { g.K.delete(u); g.eski.add(u); const ok = a[2] === 1; if (!ok) REDT.set(u + g.ad, t + 8); sonuc(g, k, ok); } }
    const L = Array.isArray(m.dv) ? m.dv : null; if (L) for (const a of L.slice(0, 8)) {
      if (!Array.isArray(a) || !tam(a[0], 1, 1e9) || typeof a[1] !== 'string' || !tam(a[2], 0, SURE) || !Array.isArray(a[4]) || a[4].length > 12 || !a[4].includes(ben)) continue; const k = u + ':' + a[0]; let g = GELEN.get(k); if (g) { g.gor = t; if (g.y) g.y.son = t + 12; continue; }
      const T = TURLER.get(a[1]); if (!T || a[2] < 2 || GELEN.size > 80) continue; const p = kayit(q, m), J = js(a[3]); if (!J || J.length > 200) continue; const v = guv(T.dogru || (x => x), a[3]); g = { p, u, no: a[0], ad: a[1], v, T, gor: t, bas: t, son: t + a[2] - 1 }; GELEN.set(k, g); if (v === null || v === undefined || SUS.has(u)) { g.bit = 1; continue; } if (this.dnd) { yanitla(g, 0); continue; }
      const K = q.dvK ||= []; while (K.length && t - K[0] > 60) K.shift(); if (K.length >= 6 || SIRA.length >= 6 || SIRA.some(s => s.p?.u === u && s.ad === g.ad)) { g.bit = 1; continue; } K.push(t); SIRA.push(g); goster(); // bir kişiden dakikada en çok 6 kart
    }
  },
  kare(dt) { // karede bir; işler saniyede 10
    if (!C || (this._t = (this._t || 0) - dt) > 0) return; this._t = .1; const t = sn(); kisiYaz(t);
    for (const g of GIDEN.values()) { const bit = t - g.t > SURE + 2; for (const [u, k] of g.K) { let var_ = 0; for (const p of KIS) if (p.u === u) { var_ = 1; k.p = p; k.id = p.id; k.yok = 0; } if (!var_) k.yok ||= t; if (bit || k.yok && t - k.yok > 6) { g.K.delete(u); g.eski.add(u); sonuc(g, k, null); } } if (!g.K.size && t - g.t > 1.6) GIDEN.delete(g.no); }
    for (const [k, g] of GELEN) if (t - g.gor > 45) GELEN.delete(k); for (let i = YANIT.length - 1; i >= 0; i--) if (t > YANIT[i].son) YANIT.splice(i, 1); for (const [k, s] of REDT) if (s < t) REDT.delete(k);
    for (const g of [...SIRA]) if (t > g.son || g.p && t - g.gor > 2.5) { g.bit = 1; const i = SIRA.indexOf(g); if (i >= 0) SIRA.splice(i, 1); if (!g.p) guv(g.f, null); goster(); } if (SIRA[0] !== E.g || E.g && E.k.hidden !== !uygunMu()) goster();
  }
};
const paket = t => { const L = []; for (const g of GIDEN.values()) if (g.K.size && t - g.t < SURE) L.push([g.no, g.ad, max(0, floor(SURE - (t - g.t))), g.v, [...g.K.keys()]]); return L; };
const sonuc = (g, k, ok) => { const T = TURLER.get(g.ad); if (T?.cevap) guv(T.cevap, k.p, g.v, ok); else C.toast(k.p.ad + (ok ? ' kabul etti' : ok === false ? ' reddetti' : ' yanıt vermedi'), 2.6); };
const yanitla = (g, ok) => { g.bit = 1; g.y = { v: [g.u, g.no, ok], son: sn() + 14 }; YANIT.push(g.y); if (YANIT.length > 12) YANIT.shift(); net.last = 0; };
const kapat = (g, ok) => { const i = SIRA.indexOf(g); if (i >= 0) SIRA.splice(i, 1); if (g.p) { yanitla(g, ok); goster(); const p = KM.get(g.p.id) || g.p; guv(ok ? g.T.kabul?.bind(g.T) : g.T.red?.bind(g.T), p, g.v); } else { goster(); guv(g.f, !!ok); } };
const bas = (g, ok) => { const n = ok && g.p && DVT.neden(g.ad); if (n) return C.toast(n, 2.8); const q = ok && g.p && !g.q ? guv(g.T.soru?.bind(g.T), g.p, g.v) : null; if (!q) return kapat(g, ok); g.q = q; g.son = min(g.bas + SURE, max(g.son, sn() + 7)); E.g = null; goster(); };
// ---------- odadakiler ----------
const YZ = { araba: 'Arabada', yaya: 'Yürüyor', yolcu: 'Yolcu', yaris: 'Yarışta', ara: 'Ara verdi' };
const kayit = (q, m) => KM.get(q.id) || { id: q.id, u: m?.u || q.u, ad: q.name, renk: q.col, araba: q.car, x: 0, y: 0, z: 0, m: q.map, durum: 'araba', yazi: '', yeni: true, dnd: false, q };
function kisiYaz() {
  KIS.length = 0; const P = net.peers; for (const [id] of KM) if (!P.has(id)) KM.delete(id); if (!net.code) return;
  for (const q of P.values()) { const L = q.buf[q.buf.length - 1]; if (!L) continue; let p = KM.get(q.id); if (!p) KM.set(q.id, p = { id: q.id }); const g = q.map === C.MAP ? C.ghosts.get(q.id) : null, c = g?.name ? g.yp || g.v : null; p.u = q.u; p.ad = q.name; p.renk = q.col; p.araba = q.car; p.x = c ? c.pos.x : L[1]; p.y = c ? c.pos.y : L[2]; p.z = c ? c.pos.z : L[3]; p.m = q.map; p.yeni = !!q.ds; p.dnd = !!(q.ds & 2); p.q = q; let d = q.z ? 'ara' : q.ds & 4 ? 'yaris' : q.ko ? 'yolcu' : q.y ? 'yaya' : 'araba', y = YZ[d]; if (d !== 'ara') for (const f of DVT.durum) { const s = guv(f, p); if (s) { y = s; d = s === YZ.yaris ? 'yaris' : d; } } p.durum = d; p.yazi = y; KIS.push(p); }
}
export const acikRenk = c => { const n = parseInt(String(c).slice(1), 16) || 0; return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 165; }; // üstüne koyu harf yazılır (beyaz arabada beyaz harf okunmaz)
export const harfRenk = (e, c) => { const a = acikRenk(c); e.style.background = c; e.style.color = a ? '#11151c' : ''; e.style.textShadow = a ? 'none' : ''; };
export const yon = (p, o = C.odak().pos) => atan2(p.x - o.x, p.z - o.z), uzaklik = (p, o = C.odak().pos) => hypot(p.x - o.x, p.z - o.z);
// ---------- kart ----------
const E = { k: null, g: null }, uygunMu = () => C.KAR_.basladi && !document.getElementById('gec')?.offsetParent && (C.mode() === 'play' || !['basla', 'kar'].includes(C.panel()));
function goster() {
  const g = SIRA[0]; if (!E.k) return; if (E.g === g && g) { E.k.hidden = !uygunMu(); D.body.classList.toggle('dav', !E.k.hidden); if (E.n) E.n.textContent = SIRA.length > 1 ? '+' + (SIRA.length - 1) : ''; return; } E.g = g || null; const K = E.k; K.textContent = ''; E.n = null; if (!g) { K.hidden = true; D.body.classList.remove('dav'); return; }
  const { el, snd } = C, o = { kabul: 'Kabul et', red: 'Reddet', baslik: '', alt: '', ...(g.q || (g.p ? guv(g.T.kart?.bind(g.T), g.p, g.v) : g.o)) }, u = el('div', 'u'), m = el('div'); if (g.p) { const i = el('i', '', (g.p.ad[0] || '?').toLocaleUpperCase('tr')); harfRenk(i, g.p.renk); u.append(i); } m.append(el('b', '', String(o.baslik).slice(0, 90))); if (o.alt) m.append(el('small', '', String(o.alt).slice(0, 140))); u.append(m);
  const d = el('div', 'd'), dug = (t, c, k, ok) => { const b = el('button', c, t); b.type = 'button'; b.append(el('kbd', '', k)); b.onclick = e => { e.stopPropagation(); if (sn() - E.t < .35) return; snd.click(); bas(g, ok); }; b.addEventListener('pointerdown', e => e.stopPropagation()); d.append(b); }; dug(o.red, '', 'Backspace', 0); dug(o.kabul, 'k', 'Enter', 1);
  const s = el('div', 's'), kal = max(.5, g.son - sn()), n = E.n = el('div', 'n', SIRA.length > 1 ? '+' + (SIRA.length - 1) : ''); K.append(u, d, s, n); K.hidden = !uygunMu(); D.body.classList.toggle('dav', !K.hidden); s.animate?.([{ transform: `scaleX(${min(1, kal / (g.p ? SURE : g.son - g.bas))})` }, { transform: 'scaleX(0)' }], { duration: kal * 1000, fill: 'forwards' }); E.t = sn(); K.style.animation = 'none'; K.offsetWidth; K.style.animation = ''; const r = K.getBoundingClientRect(); D.body.style.setProperty('--davA', Math.round(r.bottom + 8) + 'px'); if (g.p) { snd.tone(587, 587, .22, .07, 'sine'); snd.tone(784, 784, .3, .06, 'sine', .13); }
}
// parmak ya da fare basılıyken paneller yeniden çizilmez, yoksa o anki dokunuş boşa gider
for (const [k, v] of [['pointerdown', 1], ['pointerup', 0], ['pointercancel', 0]]) addEventListener(k, () => { if (v) DVT.basili = sn(); else setTimeout(() => { DVT.basili = 0; }, 60); }, true);
export default function (K_, C_) {
  KAR = K_; C = C_; C.KAR_ = K_; net = C.net; kovaT = sn(); KAR.depo('davet', o => ({ k: o.k === 1 ? 1 : 0 })); const st = C.el('style'); st.textContent = CSS; D.head.append(st); E.k = C.el('div'); E.k.id = 'dav'; E.k.hidden = true; E.k.setAttribute('role', 'alertdialog'); E.k.setAttribute('aria-label', 'Davet'); D.body.append(E.k);
  { const a = net.ek, b = net.ekAg; net.ek = (q, m) => { a?.(q, m); try { DVT.oku(q, m); } catch (x) { console.error('davet', x); } }; net.ekAg = () => ({ ...b?.(), ...guv(() => DVT.ag()) }); } KAR.kanca('kare', dt => { DVT.kare(dt); });
  KAR.kanca('tus', (k, e) => { if (!E.g || E.k.hidden || C.mode() !== 'play' || k !== 'Enter' && k !== 'NumpadEnter' && k !== 'Backspace') return false; e?.preventDefault?.(); if (sn() - E.t < .5) return true; C.snd.click(); bas(E.g, k === 'Backspace' ? 0 : 1); return true; });
}
