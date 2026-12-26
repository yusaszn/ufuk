/* ARABA GALERİLERİ: satılık arabalar, özellikleri, satın alma, satma, deneme sürüşü. Bina, vitrin ve döner sahne js/galeri-ciz.js (tembel).
   Araba listesi yazılmaz: fiyat.js satilik() ve SPECS'ten gelir, yeni araba kendiliğinden görünür.

   import { GALERI } from './galeri.js';      (KAR.al('galeri') aynı nesne)
     GALERI.liste()               → ucuzdan pahalıya [{ id, ad, sinif, tanit, fiyat, teslimat, renkler: [[ad, '#hex']], renk, var, yeter, eksik, cekis, agirlik kg, guc bg, veri }]
                                    veri: { hiz km/sa, yuz (0-100, sn) } ya da null (ölçülmedi); ölçmek için:
     GALERI.olc(id)               → Promise { hiz, yuz }: oyunun kendi sürüşüyle ölçer, kare başına en çok 4 ms harcar, bir kez
     GALERI.satinAl(id, renk, o)  → { ok, neden, n }   parayı alır, arabayı garaja koyar, hemen kaydeder. o = { teslimat: true } telefondan (%2 fazlası)
     GALERI.renkler(id)           → [[ad, '#hex']]
     GALERI.deneme                → deneme sürüşü sürüyorsa { id, t: kalan sn } ya da null;  GALERI.denemeBitir() galeriye dönmeden bitirir */
import { DUKKAN, DK } from './dukkan.js';
import { KAR } from './kariyer.js';
import { SPECS, Vehicle } from './physics.js';
import { SURF_ROLL } from './world.js';
import { bilgi } from './arabalar.js';
import { fiyat, teslimat, satis, satilik, tl, var_ } from './fiyat.js';
const { min, max, round, floor, sin, cos, PI, hypot } = Math, clamp = (v, a, b) => min(b, max(a, v)), RENK = /^#[0-9a-f]{6}$/i, SURE = 120;
// ---------- hangi araba hangi galeride durur: kurala göre, listeye göre değil ----------
const ISLIK = ['Kamyonet', 'Panelvan', 'Çekici'], STOK = {
  ucuz: (f, b, s) => f < 16e4, // Körfez: ilk arabalar
  aile: (f, b, s) => f >= 9e4 && f < 45e4 && !['Coupe', 'Spor'].includes(b.sinif) || ISLIK.includes(b.sinif) || !!s.crawl, // Sahil: aile, iş ve arazi
  spor: (f, b, s) => f >= 36e4 && !ISLIK.includes(b.sinif) && !s.elk, // Yıldız: hızlı ve pahalı
  karma: () => true };
const stok = tur => satilik().filter(id => { const s = SPECS[id], b = bilgi(id) || {}; return (STOK[tur] || STOK.karma)(fiyat(id), b, s); });
// n arabalık vitrin: stoktan eşit aralıklarla
export const vitrin = (tur, n) => { const L = stok(tur), k = min(n, L.length); return k < 1 ? [] : Array.from({ length: k }, (_, i) => L[k === 1 ? 0 : round(i * (L.length - 1) / (k - 1))]); };
// ---------- özellikler: oyunun kendi sürüşüyle düz yolda ----------
const DUZ = { wet: 0, cells: [], ci: () => 0, waterY: () => -1e4, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, s: 0 }) }, OL = new Map(), SIRA = [];
function* olcum(s) { // motorses.js olc() ile aynı ölçü, parça parça
  const c = new Vehicle(DUZ, s), H = 1 / 120, i = { t: 0 }; c.samples = 1; c.place(0, 0, 0); for (let n = 0; n < 90; n++) { if (n % 15 === 14) yield; c.step(H, { h: 1 }); } let t = 0; for (let n = 1; n <= 3000 && !t; n++) { if (n % 12 === 0) yield; i.t = min(1, i.t + H * 5); c.step(H, i); if (c.vel.z >= 27.78) t = n * H; } yield;
  const G = s.gears.map(g => g * s.finalR), F = v => { let b = 0; for (const g of G) { const x = v / s.r * g * 9.549 / s.eng.red; if (x < .99) b = max(b, s.tq * c.torque(x * s.eng.red) * g * .9 / s.r); } return b; }; let vm = 0; for (let v = 20; v < 140; v += .25) if (F(v) > .6 * s.cda * v * v + (SURF_ROLL[0] || 0) * (s.m * 9.81 + s.df * v * v)) vm = v; else break; return { hiz: round(vm * 3.6), yuz: round(t * 10) / 10 };
}
function olcAdim() { // SIRA'daki ölçümler: karede en çok 4 ms
  const son = performance.now() + 4; while (SIRA.length && performance.now() < son) { const q = SIRA[0]; try { const r = q.it.next(); if (r.done) { SIRA.shift(); q.p.v = r.value; q.bit(r.value); } } catch (e) { SIRA.shift(); console.warn('galeri ölçüm ' + q.id, e); q.p.v = { hiz: 0, yuz: 0 }; q.bit(q.p.v); } }
}
const olc = id => { if (!var_(id)) return Promise.resolve({ hiz: 0, yuz: 0 }); const e = OL.get(id); if (e) { const i = SIRA.findIndex(q => q.id === id); if (i > 1) SIRA.splice(1, 0, ...SIRA.splice(i, 1)); return e.s; } const p = { v: null, s: null }; p.s = new Promise(bit => SIRA.push({ id, it: olcum(SPECS[id]), p, bit })); OL.set(id, p); return p.s; };
const cekis = s => s.split === 1 ? 'Önden' : s.split === 0 ? 'Arkadan' : 'Dört çeker', guc = s => round(s.tq * s.eng.red * (s.elk || .78) / 7024 / 5) * 5;
const renkler = id => { const L = (bilgi(id)?.renkler || []).filter(r => RENK.test(r?.[1])); return L.length ? L : [['Gri', '#8d949c']]; };
export const ozellik = id => { const s = SPECS[id], b = bilgi(id) || {}, f = fiyat(id); return { id, ad: s.name, sinif: b.sinif || 'Araba', tanit: b.tanit || s.desc || '', fiyat: f, teslimat: teslimat(id), renkler: renkler(id), renk: (renkler(id).find(r => r[1].toLowerCase() === b.renk?.toLowerCase()) || renkler(id)[0])[1], var: KAR.var(id), yeter: KAR.para >= f, eksik: max(0, f - KAR.para), cekis: cekis(s), agirlik: s.m, guc: guc(s), veri: OL.get(id)?.v || null }; };
export const GALERI = {
  liste: () => satilik().map(ozellik), renkler, olc, stok, sahne: null, _d: null,
  satinAl(id, renk, o = {}) { if (!RENK.test(renk || '')) renk = ozellikVar(id) ? ozellik(id).renk : ''; const r = KAR.satinAl(id, renk, { teslimat: !!o.teslimat }); return r; },
  get deneme() { return T ? { id: T.id, t: T.t } : null; }, denemeBitir() { if (T) iptal(); }
};
const ozellikVar = id => var_(id) && fiyat(id) > 0;
// ---------- dükkânlar: İzmit'te gerçek galerilerin yanındaki boş arsalar; adlar uydurma ----------
export const STIL = {
  korfez: { ana: '#0f5fae', yan: '#f4f6f8', vurgu: '#ffc531', duvar: '#e9ecef', tur: 'ucuz', ayna: 1, soz: 'Temiz araba, düzgün fiyat' },
  sahil: { ana: '#0d6b6a', yan: '#fdf6e9', vurgu: '#f08a24', duvar: '#ddd3c2', tur: 'aile', ayna: -1, soz: 'Aile, iş ve arazi arabaları' },
  yildiz: { ana: '#15171c', yan: '#f1ece0', vurgu: '#c9a24a', duvar: '#3a3d44', tur: 'spor', ayna: 1, soz: 'Hızlı ve özel arabalar', koyu: 1 },
  ada: { ana: '#d4531f', yan: '#fff6e8', vurgu: '#2a8fb8', duvar: '#efe6d6', tur: 'karma', ayna: 1, soz: 'Ada’nın bütün arabaları burada' } };
let CZ = null; const cizim = () => CZ || (cizim.p ||= import('./galeri-ciz.js').then(m => CZ = m, e => { console.warn('galeri çizimi: ' + e.message); cizim.p = null; }));
function* kur(yer) { cizim(); const son = performance.now() + 15000; while (!CZ && performance.now() < son) yield; return CZ ? yield* CZ.galeriKur(yer, STIL[yer.d.stil], vitrin) : null; }
const G = (id, ad, harita, x, z, yaw, stil, en = 40, derin = 28) => { const m = STIL[stil].ayna; return { id, tip: 'galeri', ad, harita, x, z, yaw, en, derin, stil, kapi: { x: -m * (en / 2 - 12.6 * en / 40), z: derin / 2 - 11.7 }, dur: { x: m * 1.2, z: derin / 2 - 6, a: PI }, gir: 'ikisi', kur, yaninda: (p, yur, yer) => CZ?.yaninda(yer.d.id, p, yur) || null, ac(o) { KAR.ac('gal', o); } }; };
DUKKAN.push(
  G('galeri1', 'Körfez Oto Galeri', 'izmit', 1312, -524, 1.227, 'korfez'), G('galeri2', 'Sahil Otomotiv', 'izmit', 476, 2636, -1.905, 'sahil'), G('galeri3', 'Yıldız Motors', 'izmit', 2162, -1404, -.072, 'yildiz'),
  G('galeri9', 'Ada Oto Galeri', 'ada', -92, 992, 1.571, 'ada', 34, 24));
// ---------- deneme sürüşü ----------
let T = null, C = null, HD = null; // T: { id, t, renk, col, yer, d, son }
function denemeBasla(d, yer, id, renk) {
  const m = KAR.mesgul(); if (m) { C.toast(m, 2.6); return false; } if (T) iptal(1); const { SV, P } = C, k = yer?.dur; if (!k) return false; T = { id, t: SURE, renk, col: SV.col[id], d, yer, son: 99, x: k.x, z: k.z }; const bu = T; T.gec = 1;
  C.play(); if (!KAR.var(id) && RENK.test(renk)) SV.col[id] = renk; delete SV.kir[id]; try { KAR.surus(id, 'deneme', C.setCar); } catch (e) { console.error('deneme sürüşü', e); iptal(1); return false; } if (T !== bu) return false; T.gec = 0; C.koy(k.x, k.z, d.yaw, k.y); C.orbit.y = C.orbit.p = 0; hud(1); if (!C.mob) C.toast(`${SPECS[id].name}: iki dakika senin. Süre bitince galeriye dönersin`, 4.5); KAR.say('deneme'); return true;
}
const temizle = t => { const { SV } = C; if (!KAR.var(t.id)) { if (t.col) SV.col[t.id] = t.col; else delete SV.col[t.id]; delete SV.kir[t.id]; } hud(0); };
// kendi arabana olduğun yerde dönersin (görev, yarış, telefonla çağırma, menüden bitirme)
function iptal(sessiz) { const t = T; if (!t) return; T = null; temizle(t); if (C.SV.car === t.id && !KAR.var(t.id)) C.setCar(KAR.simdi, C.yaya()?.on ? { yaya: 1 } : undefined); if (!sessiz) C.toast(`Deneme sürüşü bitti, ${SPECS[C.SV.car].name} sende`, 3); }
function bitir() { // süre doldu ya da "Bitir": galeriye, kendi arabana ve aynı arabanın sayfasına dönersin
  const t = T; if (!t) return; T = null; const benim = KAR.var(t.id), k = t.yer.dur, o = C.yaya()?.on ? C.yaya().pos : C.P.pos, uzak = hypot(o.x - k.x, o.z - k.z) > 420; temizle(t); C.snd.click();
  const is = () => { C.setCar(benim ? t.id : KAR.simdi); C.koy(k.x, k.z, t.d.yaw + PI, k.y); }, son = () => { if (C.mode() === 'play' && !KAR.mesgul()) KAR.ac('gal', { d: t.d, yer: t.yer, id: t.id, renk: t.renk, dondu: 1 }); };
  if (!uzak) { is(); son(); return; } const n = C.isinla(k.x, k.z, t.d.yaw + PI, k.y, t.d.ad); if (C.SV.car !== KAR.simdi || !benim) C.setCar(benim ? t.id : KAR.simdi); Promise.resolve(n).then(() => { C.koy(k.x, k.z, t.d.yaw + PI, k.y); son(); }, son);
}
const sure = t => { const s = max(0, Math.ceil(t)); return `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function hud(v) { if (!HD) return; HD.e.hidden = !v; HD.s = ''; }
function denemeKare(dt) {
  if (!T || T.gec) return; const oyun = C.mode() === 'play'; HD.e.hidden = !oyun; if (C.race.on || C.ms()?.on || C.gorev()?.on) return iptal(1); if (C.SV.car !== T.id) { const t = T; T = null; temizle(t); return; } if (KAR.var(T.id)) { const t = T; T = null; temizle(t); C.toast(`${SPECS[t.id].name} artık senin`, 3); return; }
  if (!oyun) return; T.t -= dt; const s = sure(T.t); if (s !== HD.s) { HD.b.textContent = HD.s = s; const n = Math.ceil(T.t); if (n <= 10 && n < T.son && n >= 0) { T.son = n; C.snd.tone?.(880, 880, .06, .06); } HD.e.classList.toggle('az', n <= 10); } if (T.t <= 0) bitir();
}
// ---------- panel ----------
const CSS = `#gal{gap:12px;padding-top:0;padding-bottom:0}#gal .gu{position:sticky;top:0;z-index:3;margin:0 -22px 0 calc(-22px - var(--sl));padding:calc(12px + var(--st)) 16px 8px calc(22px + var(--sl));background:#141820;display:grid;grid-template-columns:1fr auto;gap:8px 10px;align-items:center}#gal .gu h2{font-size:29px;line-height:.95}#gal .gu small{display:block;font:600 16px/1.1 var(--cond);color:var(--sun);margin-top:3px}#gal .gu .btn{min-height:44px;padding:4px 16px;font-size:19px}
#gal .gs{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px}#gal .gs button{min-height:42px;border-radius:10px;background:rgba(255,255,255,.1);font:700 19px/1 var(--cond)}#gal .gs .on{background:var(--sun);color:#1b1408}
#gal .sc{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;text-align:center}#gal .sc button{height:56px;border-radius:12px;background:rgba(255,255,255,.12);font:800 34px/1 var(--cond)}#gal .sc b{display:block;font:italic 800 34px/1 var(--cond)}#gal .sc small{font:600 16px/1.2 var(--cond);color:var(--mute)}
#gal .fy{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font:italic 800 36px/1 var(--cond);color:var(--sun)}#gal .fy i{font:700 18px/1.1 var(--cond);color:#ffb19f;text-align:right}#gal .fy i.v{color:#8df0a4}#gal p{margin:0;font-size:16px;line-height:1.35;color:#d3d0c8}
#gal{scrollbar-width:thin}#gal .vr{display:grid;grid-template-columns:repeat(3,1fr);gap:9px 12px}#gal .vr div{font:600 15px/1.1 var(--cond);color:var(--mute)}#gal .vr b{display:block;font:700 21px/1.1 var(--cond);color:#fff;white-space:nowrap}#gal .vr i{display:block;position:relative;height:6px;border-radius:3px;background:rgba(255,255,255,.16);margin:4px 0 3px}#gal .vr i::before{content:"";position:absolute;inset:0;border-radius:3px;width:var(--v);background:var(--sea);transition:width .35s}#gal .vr i::after{content:"";position:absolute;top:-3px;bottom:-3px;width:3px;left:calc(var(--b) - 1.5px);border-radius:2px;background:#fff}#gal .vr i.y::after{display:none}
#gal .rk{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:7px}#gal .rk button{border-radius:10px;border:2px solid transparent;background:rgba(255,255,255,.08);padding:4px 2px;font:600 14px/1.05 var(--cond);min-height:54px;height:auto;align-content:start}#gal .rk .on{border-color:#fff}#gal .rk i{display:block;height:26px;border-radius:7px;margin-bottom:3px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 9px 10px -6px rgba(255,255,255,.5)}
#gal h3{margin:2px 0 -4px}#gal .li{display:grid;gap:6px}#gal .li button{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 10px;text-align:left;min-height:54px;padding:6px 12px;border-radius:11px;border:2px solid transparent;background:rgba(255,255,255,.08);font:700 20px/1.05 var(--cond)}#gal .li button.on{border-color:var(--sun)}#gal .li small{display:block;font:600 15px/1.1 var(--cond);color:var(--mute);margin-top:2px}#gal .li em{font-style:normal;color:var(--sun)}#gal .li em.v{color:#8df0a4}#gal .li em.n{color:var(--mute)}
#gal .gf{position:sticky;bottom:0;z-index:3;margin:auto -22px 0 calc(-22px - var(--sl));padding:10px 16px calc(12px + var(--sb)) calc(22px + var(--sl));background:#141820;display:grid;grid-template-columns:1fr 1fr;gap:8px}#gal .gf .btn{min-height:54px;padding:5px 8px;font-size:21px;line-height:1.05}#gal .gf .tk{grid-column:1/-1}#gal .gf small{display:block;font:600 15px/1.1 var(--cond);opacity:.85}#gal .gf p{grid-column:1/-1;font:600 18px/1.25 var(--cond);color:#fff}#gal .gf .btn:disabled{opacity:.55}
@media(max-height:460px) and (orientation:landscape){#gal{width:min(350px,52vw);gap:9px;padding-right:14px;padding-left:calc(14px + var(--sl))}#gal .gu{margin:0 -14px 0 calc(-14px - var(--sl));padding:calc(7px + var(--st)) 10px 6px calc(14px + var(--sl));gap:5px 8px}#gal .gu h2{font-size:23px}#gal .gu .btn{min-height:40px}#gal .gs button{min-height:36px;font-size:17px}#gal .gf{margin:auto -14px 0 calc(-14px - var(--sl));padding:7px 10px calc(7px + var(--sb)) calc(14px + var(--sl))}#gal .gf .btn{min-height:46px;font-size:19px}#gal .sc b{font-size:28px}#gal .sc button{height:48px}#gal .fy{font-size:29px}}
@media(orientation:portrait) and (max-width:820px){#gal{max-height:54vh}#gal .gu{border-radius:22px 22px 0 0;padding-top:12px}}
#gden{position:absolute;left:calc(18px + var(--sl));top:calc(14px + var(--st));background:var(--panel);border-radius:14px;padding:9px 16px 10px;min-width:150px;font:700 18px/1.15 var(--cond);pointer-events:auto}#gden b{display:block;font:italic 800 46px/.95 var(--cond)}#gden small{font:600 15px/1.1 var(--cond);color:var(--mute)}#gden.az b{color:#ff9a9f}#gden button{display:none;margin-top:6px;min-height:44px;width:100%;border-radius:10px;background:rgba(255,255,255,.16);font:700 19px/1 var(--cond)}body.t #gden{left:calc(140px + var(--sl));top:calc(10px + var(--st));padding:7px 12px;min-width:118px}body.t #gden b{font-size:34px}body.t #gden small{display:none}body.t #gden button{display:block}@media(orientation:portrait) and (max-width:520px){body.t #gden{left:calc(12px + var(--sl));top:calc(174px + var(--st))}}`;
export default function (KAR_, C_) {
  C = C_; const { el, snd } = C, D = document, st = el('style'); st.textContent = CSS; D.head.append(st); KAR.koy('galeri', GALERI);
  const S = el('section', 'panel'); S.id = 'gal'; S.hidden = true; S.setAttribute('aria-label', 'Araba galerisi'); D.body.append(S);
  { const e = el('div'), b = el('b', '', sure(SURE)), n = el('small', '', 'Bitirmek için Backspace'), q = el('button', '', 'Bitir'); e.id = 'gden'; e.hidden = true; e.append(el('span', '', 'Deneme sürüşü'), b, n, q); q.onclick = () => bitir(); D.getElementById('hud').append(e); HD = { e, b, s: '' }; }
  KAR.kanca('tus', k => { if (k !== 'Backspace' || !T || C.mode() !== 'play') return false; bitir(); return true; }); KAR.kanca('kare', dt => { denemeKare(dt); if (SIRA.length) olcAdim(); });
  { const ham = KAR.yarisAraba; KAR.yarisAraba = function (ev, f) { iptal(1); return ham.call(this, ev, f); }; } // yarışa deneme arabasıyla girilmez
  let A = null, tab = 'al', sec = '', renk = '', soru = '', hazir = null, L = [], U1 = {}; // A: { d, yer }; soru: onay bekleyen iş; hazir: yeni alınan
  const dug = (t, f, c = 'btn') => { const b = el('button', c, t); b.onclick = () => { snd.click(); f(b); }; return b; }, sahne = () => CZ?.sahne?.(A?.d.id), ust = () => { S.scrollTop = 0; };
  const goster = () => { const s = sahne(); if (!s) return; if (KAR.var(sec)) { const id = sec, V = C.SV; s.goster(id, V.col[id], { mod: V.mod[id], par: V.par[id], ses: V.ses[id] }); } else s.goster(sec, renk, null); };
  const secA = (id, r) => { sec = id; const o = ozellik(id); renk = r && RENK.test(r) ? r : o.renk; soru = ''; hazir = null; goster(); ciz(); ust(); };
  const don = y => { if (!L.length) return; const i = L.indexOf(sec); secA(L[(i + y + L.length) % L.length]); };
  const sira = tur => { const s = stok(tur); return [...s, ...satilik().filter(id => !s.includes(id))]; };
  function ciz() {
    if (!A) return; const y = S.scrollTop; S.textContent = ''; const u = el('div', 'gu'), ad = el('div'); ad.append(el('h2', '', A.d.ad), U1.para = el('small', '', 'Nakit ' + tl(KAR.para))); const sk = el('div', 'gs'); for (const [k, n] of [['al', 'Araba al'], ['sat', 'Arabanı sat']]) { const b = dug(n, () => { if (tab === k) return; tab = k; soru = ''; hazir = null; if (k === 'sat') { sec = KAR.simdi; } else sec = L[0]; if (k === 'al') renk = ozellik(sec).renk; goster(); ciz(); ust(); }, tab === k ? 'on' : ''); b.setAttribute('aria-pressed', tab === k); sk.append(b); } u.append(ad, dug('Çık', () => C.play()), sk); S.append(u);
    if (tab === 'al') alCiz(); else satCiz(); S.scrollTop = y;
  }
  const hucre = (ad, v, b, i, oran, benO) => { const d = el('div', '', ad); d.append(el('b', '', v)); if (oran !== undefined) { const q = el('i', benO === undefined ? 'y' : ''); q.style.setProperty('--v', clamp(oran * 100, 3, 100) + '%'); if (benO !== undefined) q.style.setProperty('--b', clamp(benO * 100, 1, 99) + '%'); d.append(q); } if (b) d.append(b); return d; };
  function alCiz() {
    const o = ozellik(sec), bn = KAR.simdi, k = bn && bn !== sec && var_(bn) ? ozellik(bn) : null, sr = sira(STIL[A.d.stil].tur), nS = stok(STIL[A.d.stil].tur).length; L = sr;
    const s = el('div', 'sc'), g = dug('‹', () => don(-1), ''), i = dug('›', () => don(1), ''), q = el('div'); g.setAttribute('aria-label', 'Önceki araba'); i.setAttribute('aria-label', 'Sonraki araba'); q.append(el('b', '', o.ad), el('small', '', o.sinif)); s.append(g, q, i); S.append(s);
    const f = el('div', 'fy', tl(o.fiyat)); f.append(el('i', o.var ? 'v' : '', o.var ? 'Bu araba sende' : o.yeter ? '' : tl(o.eksik) + ' eksik')); S.append(f, el('p', '', o.tanit));
    const v = el('div', 'vr'), vv = (n, bir, on = 0) => n ? String(on ? n.toFixed(1).replace('.', ',') : n) + bir : '…', sen = (t) => k ? el('small', '', 'Seninki ' + t) : null, a = o.veri, b = k?.veri;
    v.append(hucre('Son hız', vv(a?.hiz, ' km/sa'), b ? sen(b.hiz) : null, 0, (a?.hiz || 0) / 340, b ? b.hiz / 340 : undefined), hucre('0-100 km/sa', a && !a.yuz ? 'Çıkamaz' : vv(a?.yuz, ' sn', 1), b ? sen(b.yuz ? b.yuz.toFixed(1).replace('.', ',') : 'çıkamaz') : null, 0, a?.yuz ? 1 - (a.yuz - 2) / 14 : 0, b?.yuz ? 1 - (b.yuz - 2) / 14 : b ? 0 : undefined), hucre('Güç', o.guc + ' bg', k ? sen(k.guc) : null, 0, o.guc / 700, k ? k.guc / 700 : undefined), hucre('Ağırlık', o.agirlik.toLocaleString('tr') + ' kg', k ? sen(k.agirlik.toLocaleString('tr')) : null, 0, o.agirlik / 3000, k ? k.agirlik / 3000 : undefined), hucre('Çekiş', o.cekis), hucre('Sınıf', SPECS[sec].cls === 'TIR' ? 'Çekici' : SPECS[sec].cls)); S.append(v); if (!a) GALERI.olc(sec).then(() => tazele(o.id)); if (k && !b) GALERI.olc(k.id).then(() => tazele(o.id));
    if (!o.var && !hazir) { const r = el('div', 'rk'); for (const [n, c] of o.renkler) { const b = dug('', () => { renk = c; soru = ''; sahne()?.boya(c); for (const q of r.children) q.classList.toggle('on', q === b); }, c.toLowerCase() === renk.toLowerCase() ? 'on' : ''), i = el('i'); i.style.setProperty('--c', c); b.append(i, n); r.append(b); } S.append(el('h3', '', 'Renk'), r); }
    const lis = (ad, M) => { if (!M.length) return; const d = el('div', 'li'); for (const id of M) { const q = ozellik(id), b = dug('', () => secA(id), id === sec ? 'on' : ''), t = el('span', '', q.ad); t.append(el('small', '', q.sinif)); b.append(t, el('em', q.var ? 'v' : q.yeter ? '' : 'n', q.var ? 'Sende' : tl(q.fiyat))); d.append(b); } S.append(el('h3', '', ad), d); }; lis('Bu galeride', sr.slice(0, nS)); lis('Sipariş arabaları, aynı fiyat', sr.slice(nS)); alt(o);
  }
  const tazele = id => { if (A && tab === 'al' && sec === id && !S.hidden) { const y = S.scrollTop; ciz(); S.scrollTop = y; } };
  function alt(o) {
    const f = el('div', 'gf'); if (hazir === o.id) { f.append(el('p', '', `Hayırlı olsun. ${o.ad} artık senin, kapının önünde duruyor.`), dug('Galeride kal', () => { hazir = null; ciz(); }), dug('Bin ve sür', () => binSur(), 'btn hot')); S.append(f); return; }
    if (o.var) { const b = dug(KAR.binili === o.id ? 'Altındaki araba' : 'Buraya getir', async () => { const r = await getir(o.id); if (!r.ok) C.toast(r.neden, 3); else { C.toast(o.ad + ' kapının önünde', 3); ciz(); } }, 'btn tk'); b.disabled = KAR.binili === o.id; f.append(b); S.append(f); return; }
    if (soru === 'al') { f.append(el('p', '', `${o.ad} için ${tl(o.fiyat)} ödensin mi? Sende ${tl(KAR.para - o.fiyat)} kalır.`), dug('Vazgeç', () => { soru = ''; ciz(); }), dug('Öde ve al', al, 'btn hot')); S.append(f); return; }
    const s = dug('Satın al', () => { if (!ozellik(sec).yeter) { snd.tone?.(220, 180, .12, .12); C.toast(tl(ozellik(sec).eksik) + ' eksik. Görev yaparak kazanabilirsin', 3); return; } soru = 'al'; ciz(); }, 'btn hot'); s.append(el('small', '', o.yeter ? tl(o.fiyat) : tl(o.eksik) + ' eksik')); if (!o.yeter) s.style.opacity = .6; const t = dug('Deneme sürüşü', () => { const { d, yer } = A, id = sec, r = renk; denemeBasla(d, yer, id, r); }); t.append(el('small', '', 'İki dakika, ücretsiz')); f.append(t, s); S.append(f);
  }
  const getir = async id => { const k = A?.yer?.dur; return KAR.cagir(id, k ? { x: k.x, z: k.z, yaw: k.yaw, y: k.y } : undefined); };
  async function al() { const id = sec, r = GALERI.satinAl(id, renk); soru = ''; if (!r.ok) { C.toast(r.neden || 'Araba alınamadı', 3); ciz(); return; } snd.ding?.(); hazir = id; goster(); const c = await getir(id); if (!c.ok) C.toast(c.neden + '. Araban garajında', 3); if (A) { ciz(); ust(); } }
  function binSur() { const k = A?.yer?.dur, d = A?.d, y = C.yaya(); if (y?.on) y.bin(); if (KAR.binili !== hazir && KAR.var(hazir)) C.setCar(hazir); if (k) C.koy(k.x, k.z, d.yaw, k.y); C.play(); }
  // ---------- sat ----------
  function satCiz() {
    const L2 = KAR.arabalar.sort((a, b) => fiyat(b) - fiyat(a)); if (!KAR.var(sec)) sec = KAR.simdi; S.append(el('p', '', 'Galeri arabanı fiyatının yüzde altmışına alır. Taktırdığın parçalar arabayla gider.')); const d = el('div', 'li'); for (const id of L2) { const km = KAR.kayit(id)?.km || 0, b = dug('', () => { sec = id; soru = ''; goster(); ciz(); }, id === sec ? 'on' : ''), t = el('span', '', SPECS[id].name); t.append(el('small', '', `${id === KAR.binili ? 'Altındaki araba, ' : ''}${round(km).toLocaleString('tr')} km`)); b.append(t, el('em', '', tl(satis(id)))); d.append(b); } S.append(d);
    const f = el('div', 'gf'), n = satis(sec), ad = SPECS[sec].name; if (L2.length < 2) { const b = dug('Son araban satılmaz', () => { }, 'btn tk'); b.disabled = true; f.append(b); } else if (soru === 'sat') f.append(el('p', '', `${ad} ${tl(n)} karşılığında satılsın mı?`), dug('Vazgeç', () => { soru = ''; ciz(); }), dug('Sat', () => { const r = KAR.sat(sec); soru = ''; if (!r.ok) C.toast(r.neden, 3); else { snd.ding?.(); C.toast(`${ad} satıldı, ${tl(r.n)} aldın`, 3.4); sec = KAR.simdi; const k = A.yer?.dur; if (k && !C.yaya()?.on) C.koy(k.x, k.z, k.yaw, k.y); goster(); } ciz(); }, 'btn hot')); else { const b = dug(`${ad} sat`, () => { soru = 'sat'; ciz(); }, 'btn hot tk'); b.append(el('small', '', tl(n))); f.append(b); } S.append(f);
  }
  KAR.on('para', () => { if (A && U1.para) U1.para.textContent = 'Nakit ' + tl(KAR.para); });
  // ---------- aç, kapat ----------
  KAR.panel('gal', {
    ac(o) { if (T) { C.play(); return bitir(); } const d = o?.d || DK.yakin || DK.en_yakin('galeri')?.d; if (!d) return C.play(); const yer = o?.yer || DK.kurulu(d.id)?.yer; A = { d, yer }; tab = 'al'; soru = ''; hazir = null; L = sira(STIL[d.stil].tur); const st0 = stok(STIL[d.stil].tur), id = o?.id && var_(o.id) ? o.id : [...st0].reverse().find(q => !KAR.var(q) && fiyat(q) <= KAR.para) || st0.find(q => !KAR.var(q)) || L[0]; sec = id; renk = o?.renk && RENK.test(o.renk) ? o.renk : ozellik(id).renk; for (const q of st0.slice(0, 12)) olc(q); C.orbit.y = C.orbit.p = 0; const ac = m => { if (!A || A.d !== d || S.hidden) return; m?.girdi?.(d.id, o?.dondu); goster(); }; CZ ? ac(CZ) : cizim()?.then(ac); ciz(); ust(); if (o?.dondu) C.toast('Nasıl buldun? Beğendiysen satın alabilirsin', 3.4); },
    kapat() { A = null; soru = ''; hazir = null; try { CZ?.cikti?.(); } catch (e) { console.error(e); } const c = C.cam; if (c.view) c.clearViewOffset(); },
    esc() { if (soru) { soru = ''; ciz(); return; } C.play(); }
  });
  KAR.kanca('kamera', (dt, p) => p === 'gal' && A && CZ ? CZ.kamera(dt, A.d.id, C, S) : false);
  GALERI.ac = o => KAR.ac('gal', o);
}
