/* MODİFİYECİLER VE OTO YIKAMA. Garaj paneli (modifiye.js) burada sepetli çalışır.
   Dene: panel açılınca kaydın bir taslağı (T) yapılır, garaj taslağı değiştirir. Taslak kayda yazılmaz, arkadaşlara gitmez; panel nasıl kapanırsa kapansın araba kayıttaki hâline döner.
   Öde: taslakta takılı olup senin olmayan parçalar sepettir. Para, parça kaydı ve arabanın kodları tek işlemde (KAR.islem) yazılır.
   Parça kaydı (KAR.parcaVar(id, kod)): 'jt:3', 'par.rz:2', 'ses.e:1', 'boya:#d01018', 'far:1', 'plaka:34 UFK 26', 'hf:1' (yükseklik kiti), 'sr:1' (sertlik), 'kf:1' (kamber), 'motor:2'
   Dışarıya: KAR.al('modifiyeci') → { ac(), sepet(), acik }   Olay: KAR.on('mod', { id, kodlar, n })   Fiyatlar: fiyat.js secFiyat, modFiyat, KUCUK.yikama */
import { DUKKAN, DK } from './dukkan.js'; import { modFiyat, secFiyat, KUCUK, tl } from './fiyat.js'; import { SPECS } from './physics.js'; import { cleanPlate } from './car.js';
import { fabrika, okuMod, yazMod, parAc, parKod, tarzKod, giydir, modAd } from './modifiye.js'; import { parFabrika, parAd, temizYazi } from './parca.js'; import { EGZOZ, KORNA, alan as SALAN, onizle } from './motorses.js';
import { BSK } from './basik.js'; import { ALANLAR, perfAd, kademe, elektrik, olc } from './performans.js'; import { clamp, lerp, smooth } from './util.js';
const { min, max, sin, cos, PI, round, random, hypot } = Math, nefes = () => performance.now();
// ---------- yerler ----------
let MC = null; const MODEL = new Map(), cizim = () => MC || (cizim.p ||= import('./modifiyeci-ciz.js').then(m => MC = m, e => { console.warn('modifiyeci çizimi: ' + e.message); cizim.p = null; }));
const kurucu = (ne, stil) => function* (yer) { cizim(); const t = nefes(); while (!MC && nefes() - t < 25000) yield; if (!MC) return null; const m = yield* MC[ne](yer, stil), s = m.sil; m.sil = () => { MODEL.delete(yer.d.id); s?.(); }; MODEL.set(yer.d.id, m); return m; };
const AT = { tip: 'modifiye', en: 14, derin: 18, gir: 'ikisi', dur: { x: -.6, z: -2.1, a: PI }, kapi: { x: 4.2, z: 5 }, ac: o => ac(o) }, YI = { tip: 'yikama', en: 9, derin: 15, gir: 'araba', dur: { x: 0, z: -1, a: PI }, kapi: { x: 0, z: 5 }, ac: o => yika(o) };
// adada çim 4 m'lik ızgaradan okunur: arsanın çevresi de çimsiz olmalı, yoksa döşemeden ot çıkar
const cimsiz = (h, a, b) => h === 'ada' ? { alan: [[-a, -b, a, b]] } : null, atolye = (id, ad, harita, x, z, yaw, stil) => ({ ...AT, id, ad, harita, x, z, yaw, ...cimsiz(harita, 9.4, 11.4), kur: kurucu('atolyeKur', stil) }), yikama = (id, ad, harita, x, z, yaw, vurgu) => ({ ...YI, id, ad, harita, x, z, yaw, ...(cimsiz(harita, 6.9, 9.9) || { alan: [[-2.4, 0, 2.4, 11.4]] }), kur: kurucu('yikamaKur', { vurgu }) });
DUKKAN.push(
  atolye('mod1', 'Merkez Garaj', 'izmit', -914, -1130, -1.729, { no: 1, vurgu: '#e8323c', neon: '#2fe0c8', duvar: '#3b4149', tabela: '#11151b' }),
  atolye('mod2', 'Usta Garaj', 'izmit', 1290, 274, -2.052, { no: 2, vurgu: '#f0a01c', neon: '#ff5a2a', duvar: '#5a2a24', tabela: '#1c1210' }),
  atolye('mod3', 'Sanayi Performans', 'izmit', 1094, 314, -2.971, { no: 3, vurgu: '#1f7fe0', neon: '#4aa8ff', duvar: '#2c3a4c', tabela: '#0c1626' }),
  atolye('mod4', 'Körfez Garaj', 'izmit', -1412, 3992, -1.031, { no: 4, vurgu: '#22b573', neon: '#5dff9a', duvar: '#2e4038', tabela: '#0e1a14' }),
  atolye('mod5', 'Sahil Garaj', 'ada', 268, 1146, 3.142, { no: 5, vurgu: '#e8323c', neon: '#ff4fa0', duvar: '#39424c', tabela: '#141019' }),
  yikama('yik1', 'Merkez Oto Yıkama', 'izmit', -126, -1158, 1.567, '#0b5fae'), yikama('yik2', 'Turan Oto Yıkama', 'izmit', 1918, -1464, -.166, '#0e8f8a'), yikama('yik3', 'Mahmutpaşa Oto Yıkama', 'izmit', 1795, 2185, 1.646, '#0b5fae'),
  yikama('yik4', 'Seymen Oto Yıkama', 'izmit', -2789, 4340, -2.723, '#1f9d55'), yikama('yik5', 'Kartepe Oto Yıkama', 'izmit', 6925, 1055, -2.398, '#d0641a'), yikama('yik6', 'Ada Oto Yıkama', 'ada', 392, 1142, 3.142, '#0b5fae'));

// ---------- parçalar: bir durumda takılı olan her şey ----------
let KAR = null, C = null, MD = null, SV = null, S = null, ASIL = null; // S: açık panel; ASIL: garajın gerçek kayda bağlı hâli
const GRUP = { hf: 'hf', hr: 'hf', sr: 'sr', am: 'sr', kf: 'kf', kr: 'kf' }, KIT = { hf: ['Yükseklik kiti', ['hf', 'hr']], sr: ['Sertlik kiti', ['sr', 'am']], kf: ['Kamber kiti', ['kf', 'kr']] }, F0 = fabrika(), P0 = parFabrika(), BEDAVA = ['sc', 'np', 'yr', 'yz'];
const kodYazi = s => String(s).replace(/İ/g, 'i').replace(/[^\wçğıöşüÇĞÖŞÜ. -]/g, '_').slice(0, 30), sesOku = s => SALAN.ses.oku(s), sesYaz = v => SALAN.ses.yaz({ ...v, m: 0, f: 0 });
const farNo = id => clamp(KAR.sayi(id, 'far') | 0, 0, C.LED.length - 1), gercek = id => ({ mod: SV.mod[id] || '', par: SV.par[id] || '', ses: SV.ses[id] || '', col: SV.col[id], led: farNo(id), plaka: SV.plate, k: kademe(id) });
const taslak = () => { const T = S.T, id = S.id; return { mod: T.mod[id] || '', par: T.par[id] || '', ses: T.ses[id] || '', col: T.col[id], led: T.led, plaka: T.plate, k: T.k }; };
function takili(id, D) { // [{ a: yuva, kod, ad, sec }]
  const L = [], ek = (a, kod, ad, sec) => L.push({ a, kod, ad, sec }), m = okuMod(id, D.mod) || F0, p = parAc(id, D.par), s = sesOku(D.ses); if (D.col) ek('boya', 'boya:' + D.col.toLowerCase(), 'Boya', '');
  for (const k in KIT) if (KIT[k][1].some(f => m[f] !== F0[f])) ek(k, k + ':1', KIT[k][0], ''); for (const k of ['cy', 'co', 'cr', 'jt', 'jr', 'jb', 'iz', 'ka', 'by']) if (m[k] && (k !== 'cr' || m.cy || m.co)) ek(k, k + ':' + m[k], ...modAd(k, m[k]));
  for (const k in P0) if (!BEDAVA.includes(k) && p[k] !== P0[k]) ek('par.' + k, `par.${k}:${p[k]}`, ...parAd(k, p[k])); if (p.yz) ek('par.yz', 'par.yz:' + kodYazi(p.yz), 'Cam yazısı', p.yz);
  if (s.e) ek('ses.e', 'ses.e:' + s.e, 'Egzoz sesi', EGZOZ[s.e]); if (s.k) ek('ses.k', 'ses.k:' + s.k, 'Korna', KORNA[s.k]); if (D.led) ek('far', 'far:' + D.led, 'Far ampulü', C.LED[D.led][0]); ek('plaka', 'plaka:' + kodYazi(D.plaka), 'Plaka', D.plaka);
  for (const k of ALANLAR) if (D.k[k]) { const q = perfAd(id, k); ek(k, k + ':' + D.k[k], q.ad, q.L[D.k[k]]); } return L;
}
const enUst = (id, k) => { let n = kademe(id)[k]; for (let i = 3; i > n; i--) if (KAR.parcaVar(id, k + ':' + i)) n = i; return n; };
const benim = (id, kod) => { if (KAR.parcaVar(id, kod)) return true; const [a, v] = kod.split(':'); return ALANLAR.includes(a) && +v <= enUst(id, a); };
function ucret(id, kod) { // kademede sahip olduğun kademenin fiyatı düşülür; eski tarzındaki parçalar yarı fiyat
  if (benim(id, kod)) return 0; const [a, v] = kod.split(':'); let n = ALANLAR.includes(a) ? modFiyat(id, a, +v) - (enUst(id, a) ? modFiyat(id, a, enUst(id, a)) : 0) : secFiyat(id, kod); if (eskiKod(id).has(kod)) n = round(n / 100) * 50; return max(0, n);
}
const sepet = (D = taslak(), id = S.id) => takili(id, D).filter(q => !benim(id, q.kod)).map(q => ({ ...q, n: ucret(id, q.kod) })), topla = L => L.reduce((a, q) => a + q.n, 0);
const ayni = (a, b) => a.mod === b.mod && a.par === b.par && a.ses === b.ses && a.col === b.col && a.led === b.led && a.plaka === b.plaka && ALANLAR.every(k => a.k[k] === b.k[k]);
// ---------- eski tarzın: kariyerden önce bedava yapılanlar ----------
const ESKI = new Map(); function eskiDurum(id) {
  if (ESKI.has(id)) return ESKI.get(id); const e = KAR.eski; let D = null; if (e && (e.mod[id] || e.par[id] || e.ses[id] || e.col[id])) { const s = sesOku(e.ses[id]), k = { motor: s.m ? 1 : 0, turbo: s.m > 1 ? 1 : 0, fren: s.f ? 1 : 0, lastik: 0, hafif: 0 }; D = { mod: okuMod(id, e.mod[id]) ? e.mod[id] : '', par: parKod(parAc(id, e.par[id])), ses: sesYaz(s), col: e.col[id] || SV.col[id], led: C.LED[e.led] ? e.led : 0, plaka: SV.plate, k }; } ESKI.set(id, D); return D;
}
const EKOD = new Map(), eskiKod = id => { if (!EKOD.has(id)) { const D = eskiDurum(id); EKOD.set(id, new Set(D ? takili(id, D).map(q => q.kod).filter(k => !k.startsWith('plaka:')) : [])); } return EKOD.get(id); };
// takılı olan her şey senindir (araba yeni alınınca rengi, hediye parça, eski kayıt)
function sahiplen(id) { const q = KAR.kayit(id); if (!q) return; const L = takili(id, gercek(id)).map(q => q.kod).filter(k => !q.p.includes(k)); if (L.length) { q.p.push(...L); KAR.kaydet(); } }

// ---------- panel ----------
const el = (...a) => C.el(...a), gor = () => C.view(), dunya = (y, lx, lz, a = 0) => ({ ...y.n(lx, lz), yaw: y.yaw + a });
function taslakAc() {
  const id = SV.car; if (!KAR.var(id)) return false; sahiplen(id); const T = { car: id, mod: { ...SV.mod }, par: { ...SV.par }, ses: { ...SV.ses }, col: { ...SV.col }, led: farNo(id), plate: SV.plate, k: kademe(id) }; S.id = id; S.T = T; S.sor = 0; MD.once = null;
  Object.assign(MD.C, { SV: T, save: () => tazele(), spec: q => ASIL.spec(q, T.mod[q] || '', T.k), renk: c => { T.col[id] = c; gor().setColor(c); tazele(); }, sekme: perfSekme, sonra, cik }); return true;
}
// araba kayıttaki hâline döner
function geriKoy() { const id = SV.car, D = SV; Object.assign(MD.C, ASIL); MD.once = null; const v = gor(); v.setColor(D.col[id]); v.setPlate(SV.plate); v.setLed(C.LED[SV.led][1]); MD.surus(); giydir(v, id, D.mod[id], D.par[id], D.ses[id]); C.setTrl(); }
function giyin() { const v = gor(), T = S.T, id = S.id; v.setColor(T.col[id]); v.setPlate(T.plate); v.setLed(C.LED[T.led][1]); MD.surus(); giydir(v, id, T.mod[id], T.par[id], T.ses[id]); }
function yukle(D) { const T = S.T, id = S.id; T.led = D.led; T.plate = D.plaka; T.k = { ...D.k }; MD.yukle(D); giyin(); }
// tırın dorsesi atölyeye ve yıkamaya sığmaz: çıkarılır, oyuncu menüden geri takar
function dorsesiz() { if (SV.car !== 'tir' || !SV.trl) return false; SV.trl = false; C.setTrl(); C.MD().surus(); C.save(); return true; }
async function ac(o) { // dükkâna girildi
  if (S) return; const id = KAR.binili, m = KAR.mesgul(); if (m) return C.toast(m, 2.6); const y = dunya(o.yer, AT.dur.x, AT.dur.z); y.y = o.yer.dur.y; if (!o.araba) { const r = await KAR.cagir(KAR.var(id) ? id : KAR.simdi, y); if (!r.ok) return C.toast(r.neden, 2.8); } else C.koy(y.x, y.z, y.yaw, y.y); KAR.ac('mod', o);
}
function acildi(o) { // KAR.panel('mod'): panel ekrana geldi
  if (!KAR.var(SV.car)) { setTimeout(() => { C.toast('Ödünç araca işlem yapılmaz', 2.6); C.play(); }); S = null; return; }
  S = { yer: o?.yer || null, d: o?.d || null, is: null, lst: 0, h: 0, kaldi: null }; MD = C.MD(); ASIL ||= { SV: MD.C.SV, save: MD.C.save, spec: MD.C.spec, renk: MD.C.renk, sekme: null, sonra: null, cik: null }; S.dorse = dorsesiz(); taslakAc();
  S.m = S.d && MODEL.get(S.d.id); S.m?.panel(1); stil(); S.sp = MD.sec.querySelector('.sp') || MD.sec.appendChild(el('div', 'sp')); S.goz = new MutationObserver(etiketle); MD.taze = 1; MD.h = C.hour(); MD.sekme(MD.tab === 'cam' ? 'tarz' : MD.tab); S.goz.observe(MD.ic, { childList: true, subtree: true }); etiketle(); tazele();
}
function kapandi() { const s = S; if (!s) return; if (s.is) bitir(); S = null; s.goz.disconnect(); geriKoy(); s.m?.kaldir(0); s.m?.panel(0); if (MC) MC.uKis.value = 1; if (s.yer) { const y = dunya(s.yer, AT.dur.x, 5.4); C.koy(y.x, y.z, y.yaw, undefined); } if (s.dorse) C.toast('Dorse çıkarıldı, menüden geri takabilirsin', 3); }
function cik() { if (!S || S.is) return; C.snd.click(); if (sepet().length && !S.sor) { S.sor = 1; tazele(); return; } C.play(); }

// ---------- sepet çubuğu ----------
let bek = 0; function tazele() { if (bek || !S) return; bek = 1; queueMicrotask(() => { bek = 0; if (S) { cubuk(); etiketle(); } }); }
function cubuk() { if (S.sk !== MD.tab) { S.sk = MD.tab; S.lst = 0; } // sekme değişince liste kapanır
 
  const q = S.sp, para = KAR.para; if (S.is) { if (!q.querySelector('.sis')) { q.textContent = ''; const d = el('div', 'sis'); d.append(el('b', '', S.is.ad), el('i')); q.append(d); } return; } const L = sepet(), n = topla(L), degisti = !ayni(taslak(), gercek(S.id)); q.textContent = '';
  const dg = (c, t, f, k) => { const b = el('button', 'btn' + c); b.append(t); if (k) b.append(el('small', '', k)); b.onclick = f; return b; };
  if (S.sor) { const a = el('div', 'sk'); a.append(dg('', 'Takmadan çık', () => { C.snd.click(); C.play(); }), dg(' sea', 'Devam et', () => { C.snd.click(); S.sor = 0; cubuk(); })); q.append(el('div', 'sy', `Sepetteki ${L.length} parça takılmadı.`), a); return; }
  const u = el('div', 'su'), s = el('button', 'sb'); s.append('Sepet ', el('b', '', String(L.length)), el('span', 'ok' + (S.lst ? ' ac' : ''))); s.disabled = !L.length; s.setAttribute('aria-expanded', !!S.lst); s.onclick = () => { C.snd.click(); S.lst = !S.lst; cubuk(); }; u.append(s, el('span', 'sn', 'Nakit ' + tl(para))); q.append(u);
  if (S.lst && L.length) { const d = el('div', 'sl2'); for (const k of L) { const r = el('div'), x = el('button', '', '×'); x.setAttribute('aria-label', k.ad + ' çıkar'); x.onclick = () => { C.snd.click(); cikar(k.a); }; const a = el('span', '', k.ad + (k.sec ? ', ' + k.sec : '')); if (k.a === 'boya') { const i = el('i'); i.style.background = S.T.col[S.id]; a.prepend(i); } r.append(a, el('b', '', tl(k.n)), x); d.append(r); } q.append(d); } else S.lst = 0;
  const a = el('div', 'sk'), v = dg('', 'Vazgeç', vazgec), o = L.length ? dg(' ana', 'Öde ve taktır', ode, para < n ? `${tl(n)}, ${tl(n - para)} eksik` : tl(n)) : dg(degisti ? ' ana' : '', degisti ? 'Taktır' : 'Sepet boş', ode, degisti ? 'Senin parçaların, ücretsiz' : 'Denemek ücretsiz'); v.disabled = !degisti; o.disabled = !degisti || para < n; o.id = 'mode'; v.id = 'mvaz'; a.append(v, o); q.append(a); KAR.hasar?.dugme(q, S.id, S);
}
function vazgec() { C.snd.click(); yukle(gercek(S.id)); S.lst = 0; MD.ciz(); tazele(); }
function cikar(a) { // sepetten çıkarılan yuva kayıttaki hâline döner
  const id = S.id, G = gercek(id), D = taslak(); if (a === 'boya') D.col = G.col; else if (a === 'far') D.led = G.led; else if (a === 'plaka') D.plaka = G.plaka; else if (ALANLAR.includes(a)) D.k = { ...D.k, [a]: G.k[a] }; else if (a.startsWith('par.')) { const k = a.slice(4), p = parAc(id, D.par), g = parAc(id, G.par); p[k] = g[k]; if (k === 'sr') p.sc = g.sc; if (k === 'yz') p.yr = g.yr; D.par = parKod(p); } else if (a.startsWith('ses.')) { const k = a.slice(4); D.ses = sesYaz({ ...sesOku(D.ses), [k]: sesOku(G.ses)[k] }); }
  else { const m = okuMod(id, D.mod) || { ...F0 }, g = okuMod(id, G.mod) || F0; for (const f of KIT[a]?.[1] || [a]) m[f] = g[f]; D.mod = yazMod(m); } yukle(D); MD.ciz(); tazele();
}
function ode() {
  if (!S || S.is) return; const id = S.id, D = taslak(), L = sepet(), n = topla(L), kod = L.map(q => q.kod); if (ayni(D, gercek(id))) return; if (KAR.para < n) { C.snd.click(); C.toast(tl(n - KAR.para) + ' eksik', 2.6); return; }
  const ok = KAR.islem(() => { if (L.length && !KAR.parcaAl(id, kod, n, 'Modifiye')) return false; for (const k of ['mod', 'par', 'ses']) if (D[k]) SV[k][id] = D[k]; else delete SV[k][id]; SV.col[id] = D.col; SV.plate = D.plaka; SV.led = D.led; KAR.sayiYaz(id, 'far', D.led); for (const k of ALANLAR) KAR.sayiYaz(id, k, D.k[k]); }); // para, parça ve görünüm birlikte yazılır; yarıda kapanırsa ya hepsi vardır ya hiçbiri
  if (!ok) { C.toast('İşlem yapılamadı, paran duruyor', 3); return; } S.lst = S.sor = 0; const boya = kod.some(k => /^(boya|by):/.test(k)), yalniz = kod.every(k => /^(boya|by|plaka|par\.(sr|no|yz)):/.test(k)); S.is = { t: 0, T: L.length ? 3.4 : 1.6, son: 0, boya, usta: !(boya && yalniz), n, ad: boya && yalniz ? 'Boyanıyor' : L.length ? 'Usta takıyor' : 'Takılıyor' }; MD.sec.classList.add('mes'); C.snd.tone(660, 990, .16, .14); cubuk();
}
function bitir() { const i = S.is; S.is = null; MD.sec.classList.remove('mes'); S.h = 0; S.m?.kaldir(0); if (i.n) C.toast('Takıldı, güle güle kullan', 2.6); C.snd.ding(); MD.ciz(); tazele(); }
// ---------- fiyat etiketleri ----------
function etiket(b, kod) {
  const id = S.id, on = b.classList.contains('on'), n = ucret(id, kod), t = n ? tl(n) : 'Senin'; const e = el('em', 'fy' + (n ? n > KAR.para ? ' az' : '' : ' var'), t); if (on && !n) e.textContent = takili(id, gercek(id)).some(q => q.kod === kod) ? 'Takılı' : 'Senin'; b.append(e);
}
function etiketle() {
  if (!S) return; const id = S.id, para = KAR.para; for (const b of MD.ic.querySelectorAll('[data-k],[data-t],[data-f]')) { const im = para + '|' + b.className + '|' + (b.dataset.k || b.dataset.t || b.dataset.f); if (b.fy === im) continue; b.fy = im; for (const e of b.querySelectorAll('.fy')) e.remove();
    if (b.dataset.t) { if (b.dataset.t === 'fab') continue; const o = tarzKod(id, b.dataset.t, S.T.col[id], parAc(id, S.T.par[id]).yz), D = { ...gercek(id), col: SV.col[id], ...o }, n = topla(sepet(D)); b.append(el('em', 'fy' + (n > para ? ' az' : n ? '' : ' var'), n ? tl(n) : 'Senin')); continue; }
    if (b.dataset.f) { const n = secFiyat(id, b.dataset.f + ':1'); b.append(el('em', 'fy', `Her yenisi ${tl(n)}`)); continue; }
    const [a, v] = b.dataset.k.split(':'), p = a.startsWith('par.') ? a.slice(4) : ''; if (p ? +v === P0[p] || BEDAVA.includes(p) : v === '0') { if (ALANLAR.includes(a) || a === 'far') b.append(el('em', 'fy var', 'Ücretsiz')); continue; } etiket(b, b.dataset.k); }
}
// ---------- sekmelere eklenenler ----------
const bas = (I, t, ...q) => { const d = el('div'); d.append(el('h3', '', t), ...q); I.append(d); return d; };
function sonra(k, I) {
  const id = S.id, T = S.T, v = gor();
  if (k === 'tarz') {
    const L = KAR.arabalar; if (L.length > 1) { const s = el('select', 'sar'); s.setAttribute('aria-label', 'Araban'); for (const q of L) { const o = el('option', '', SPECS[q].name); o.value = q; o.selected = q === id; s.append(o); } s.onchange = () => arabaSec(s.value, s); const d = el('div'); d.append(el('h3', '', 'Araban'), s); I.prepend(d); }
    const D = eskiDurum(id); if (D && !ayni(D, gercek(id))) { const n = topla(sepet(D)), b = el('button', 'eski'); b.append(el('b', '', 'Eski tarzın'), el('small', '', n ? 'Önceki hâli, yarı fiyatına' : 'Önceki hâli, hepsi senin')); if (n) b.append(el('em', 'fy' + (n > KAR.para ? ' az' : ''), tl(n))); if (ayni(D, taslak())) b.classList.add('on'); b.onclick = () => { C.snd.click(); yukle(D); MD.ciz(); tazele(); }; const h = I.querySelector('.tz')?.parentNode; h ? h.before(b) : I.append(b); }
  }
  if (k === 'boya') { const s = el('label', 'orc'), i = el('input'); i.type = 'color'; i.value = T.col[id]; i.setAttribute('aria-label', 'Özel renk'); i.oninput = () => { T.col[id] = i.value; v.setColor(i.value); tazele(); }; i.onchange = () => { MD.ciz(); }; s.append(i, el('span', '', 'Kendi rengini seç'), el('b', '', benim(id, 'boya:' + T.col[id].toLowerCase()) ? 'Senin' : tl(ucret(id, 'boya:' + T.col[id].toLowerCase())))); const e = I.lastElementChild; e ? e.before(s) : I.append(s); }
  if (k === 'isik') { const d = el('div', 'sw'); C.LED.forEach(([n, c], i) => { const b = el('button', T.led === i ? 'on' : ''), q = el('i'); q.style.setProperty('--c', c); b.append(q, n); b.dataset.k = 'far:' + i; b.setAttribute('aria-pressed', T.led === i); b.onclick = () => { C.snd.click(); T.led = i; const p = parAc(id, T.par[id]); if (p.fr) { p.fr = 0; const s = parKod(p); if (s) T.par[id] = s; else delete T.par[id]; } giyin(); MD.bakis('fr'); MD.ciz(); tazele(); }; d.append(b); }); const q = el('div'); q.append(el('h3', '', 'Far ampulü'), d); I.prepend(q); }
  if (k === 'suz') { const i = el('input', 'pla'); i.type = 'text'; i.maxLength = 10; i.value = T.plate; i.setAttribute('aria-label', 'Plaka'); i.autocomplete = 'off'; i.spellcheck = false; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }; i.onchange = () => { T.plate = cleanPlate(i.value); i.value = T.plate; v.setPlate(T.plate); MD.bakis('yz'); tazele(); }; const q = el('div'); q.dataset.f = 'plaka'; q.append(el('h3', '', 'Plaka'), i); I.prepend(q); }
  if (k === 'sus') { const d = el('div', 'kit'); for (const a in KIT) { const r = el('div'), n = ucret(id, a + ':1'); r.append(el('span', '', KIT[a][0]), el('b', n ? '' : 'var', n ? tl(n) : 'Senin')); d.append(r); } I.prepend(d); BSK.kart(I, id, modFiyat(id, 'hav'), tl, () => { MD.ciz(); tazele(); }); }
}
function arabaSec(id, s) { if (id === S.id) return; if (sepet().length) { s.value = S.id; S.sor = 0; C.toast('Önce sepeti öde ya da boşalt', 2.8); return; } const m = KAR.mesgul(); if (m) { s.value = S.id; C.toast(m, 2.6); return; } C.snd.click(); geriKoy(); const y = S.yer && dunya(S.yer, AT.dur.x, AT.dur.z); if (y) y.y = S.yer.dur.y; KAR.cagir(id, y || undefined).then(r => { if (!S) return; if (!r.ok) C.toast(r.neden, 2.6); if (!taslakAc()) return C.play(); if (S.yer && SV.car === 'tir' && SV.trl) { SV.trl = false; C.setTrl(); SV.trl = true; } MD.taze = 1; MD.ciz(); tazele(); }); }
// ---------- Performans sekmesi ----------
const vir = (x, n = 1) => x.toFixed(n).replace('.', ',');
function perfSekme(k, I) {
  if (k !== 'perf') return false; const id = S.id, T = S.T, kutu = el('div', 'olc'); I.append(kutu); const s1 = ASIL.spec(id, SV.mod[id] || '', kademe(id)), s2 = MD.C.spec(id), fark = s1 !== s2 && !ALANLAR.every(a => T.k[a] === kademe(id)[a]);
  const yaz = (a, b) => { kutu.textContent = ''; const sat = (ad, f, x, y, iyi) => { const d = el('div'), o = el('b', '', f(y || x)); if (y && x && f(x) !== f(y)) { o.className = (y - x) * iyi > 0 ? 'art' : 'eks'; d.append(el('small', '', ad), el('i', '', f(x).replace(/ .*/, '')), o); } else d.append(el('small', '', ad), o); kutu.append(d); }; const sn = v => v ? vir(v) + ' sn' : 'yok'; sat('0-100', sn, a?.t, b?.t, -1); sat('Son hız', v => v ? round(v) + ' km/sa' : '…', a?.v, b?.v, 1); sat('100-0 fren', v => v ? round(v) + ' m' : '…', a?.f, b?.f, -1); sat('Güç', v => v ? v + ' bg' : '…', a?.bg, b?.bg, 1); sat('Ağırlık', v => v ? (v / 1000).toFixed(2).replace('.', ',') + ' ton' : '…', a?.kg, b?.kg, -1); if (a?.t2 || b?.t2) sat('0-200', sn, a?.t2, b?.t2, -1); };
  yaz(S.o1?.id === id && S.o1.o, S.o1?.id === id && S.o1.o); olc(fark ? [s1, s2] : [s1], () => kutu.isConnected, r => { S && (S.o1 = { id, o: r[0] }); yaz(r[0], r[1] || r[0]); });
  for (const a of ALANLAR) { const q = perfAd(id, a), g = el('div', 'sg'), v = T.k[a]; g.setAttribute('role', 'group'); g.setAttribute('aria-label', q.ad); q.L.forEach((n, i) => { const b = el('button', v === i ? 'on' : '', n); b.dataset.k = a + ':' + i; b.setAttribute('aria-pressed', v === i); b.onclick = () => { C.snd.click(); if (T.k[a] === i) return; T.k = { ...T.k, [a]: i }; MD.surus(); if (a === 'turbo' || a === 'motor') { giyin(); onizle('e'); } if (a === 'fren' || a === 'lastik') MD.bakis('ka'); else MD.bakis(''); MD.ciz(); tazele(); }; g.append(b); }); bas(I, q.ad, g).append(el('p', 'ne', v ? q.ne(v) : 'Fabrika ayarı')); }
  const f = el('button', 'btn', 'Fabrika ayarı'); f.onclick = () => { C.snd.click(); T.k = { motor: 0, turbo: 0, fren: 0, lastik: 0, hafif: 0 }; giyin(); MD.ciz(); tazele(); }; I.append(f); return true;
}
// ---------- görünüm ----------
let stl = 0; function stil() {
  if (stl) return; stl = 1; const s = el('style'); s.textContent = `#mod{padding-bottom:0}#mod .sp{position:sticky;bottom:0;z-index:3;margin:auto -22px 0 calc(-22px - var(--sl));padding:10px 14px calc(12px + var(--sb)) calc(14px + var(--sl));background:#141820;border-top:1px solid rgba(255,255,255,.14);display:grid;gap:8px}
#mod .su{display:flex;justify-content:space-between;align-items:center;gap:10px}#mod .sb{min-height:36px;padding:2px 10px;border-radius:9px;background:rgba(255,255,255,.1);font:700 18px/1 var(--cond);display:flex;align-items:center;gap:7px}#mod .sb:disabled{opacity:.6}#mod .sb b{min-width:22px;padding:2px 5px;border-radius:7px;background:var(--sun);color:#1b1408;text-align:center}#mod .sb .ok{width:9px;height:9px;border:solid currentColor;border-width:0 2.5px 2.5px 0;transform:translateY(2px) rotate(-135deg)}#mod .sb .ok.ac{transform:translateY(-2px) rotate(45deg)}#mod .sb:disabled .ok{display:none}#mod .sn{font:700 19px/1 var(--cond);color:#8ee6a8;white-space:nowrap}
#mod .sk{display:grid;grid-template-columns:auto 1fr;gap:8px}#mod .sk .btn{min-height:50px;padding:6px 14px;line-height:1.05}#mod .sk small{display:block;margin-top:2px;font:600 15px/1.1 Barlow,Arial;opacity:.85}#mod .btn.ana{background:var(--sun);color:#1b1408}#mod .btn.ana:hover{background:#ffc873}#mod .sy{font:600 18px/1.2 var(--cond)}
#mod .sl2{max-height:min(26vh,210px);overflow-y:auto;overscroll-behavior:contain;display:grid;gap:4px}#mod .sl2 div{display:grid;grid-template-columns:1fr auto 40px;align-items:center;gap:8px;padding-left:10px;border-radius:9px;background:rgba(255,255,255,.07);font:600 16px/1.15 var(--cond)}#mod .sl2 b{white-space:nowrap}#mod .sl2 button{height:38px;border-radius:9px;background:none;font:700 24px/1 Arial;color:var(--mute)}#mod .sl2 i{display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:7px;vertical-align:-2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}
#mod .fy{display:block;margin-top:3px;font:700 14px/1 var(--cond);font-style:normal;color:var(--sun);white-space:nowrap}#mod .fy.var{color:#8ee6a8}#mod .fy.az{color:#ff9a9f}#mod .tz .fy{font-size:17px;margin-top:5px}
#mod .eski{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 10px;padding:10px 12px;border-radius:12px;border:2px solid rgba(255,180,44,.55);background:rgba(255,180,44,.12);text-align:left;width:100%}#mod .eski b{font:700 22px/1.05 var(--cond)}#mod .eski small{grid-row:2;color:var(--mute);font:500 14px/1.2 Barlow,Arial}#mod .eski .fy{grid-row:1/3;grid-column:2;font-size:19px;margin:0}#mod .eski.on{border-color:#fff}
#mod .sar,#mod .pla{width:100%;min-height:46px;box-sizing:border-box;border-radius:10px;border:2px solid rgba(255,255,255,.2);background:#1d232d;color:inherit;font:700 20px var(--cond);padding:6px 12px}#mod .pla{text-transform:uppercase;letter-spacing:.06em}#mod .orc{display:grid;grid-template-columns:58px 1fr auto;align-items:center;gap:12px;padding:6px 12px 6px 6px;border-radius:12px;background:rgba(255,255,255,.1);font:700 18px/1.1 var(--cond);cursor:pointer}#mod .orc input{width:58px;height:42px;padding:0;border:0;border-radius:8px;background:none}#mod .orc b{color:var(--sun)}
#mod .kit{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#mod .kit div{padding:8px 9px;border-radius:10px;background:rgba(255,255,255,.08);font:600 15px/1.1 var(--cond)}#mod .kit b{display:block;margin-top:4px;color:var(--sun);font-size:17px}#mod .kit .var{color:#8ee6a8}#mod .ne{margin:5px 0 0;color:var(--mute);font:500 14px/1.25 Barlow,Arial}
@media(min-height:461px) and (min-width:821px),(min-height:461px) and (orientation:landscape){#mod .mt{position:sticky}#mod .mk{grid-template-columns:repeat(4,1fr)}#mod .mt .mk button{font-size:17px;padding:4px 1px;min-height:40px}#mod .mt .ger{position:absolute;right:14px;bottom:8px;width:calc(50% - 17px);min-height:40px}}
#mod .olc{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#mod .olc div{padding:7px 8px;border-radius:10px;background:rgba(255,255,255,.08);min-height:54px}#mod .olc small{display:block;color:var(--mute);font:500 13px/1.1 Barlow,Arial}#mod .olc b{font:700 19px/1.15 var(--cond);white-space:nowrap}#mod .olc i{font:600 14px/1 var(--cond);font-style:normal;opacity:.6;margin-right:6px;text-decoration:line-through;white-space:nowrap}#mod .olc .art{color:#8ee6a8}#mod .olc .eks{color:#ff9a9f}
#mod .sis{display:grid;gap:9px;padding:6px 0}#mod .sis b{font:700 22px/1 var(--cond)}#mod .sis i{height:10px;border-radius:5px;background:linear-gradient(90deg,var(--sun) var(--v,0%),rgba(255,255,255,.16) var(--v,0%))}#mod.mes>.mt,#mod.mes>div:not(.sp){pointer-events:none;opacity:.45}
@media(max-height:460px){#mod .sp{margin:auto -14px 0 calc(-14px - var(--sl));padding:6px 10px calc(7px + var(--sb)) calc(10px + var(--sl));gap:5px}#mod .sb{min-height:30px;font-size:16px}#mod .sn{font-size:17px}#mod .sk .btn{min-height:42px;font-size:18px;padding:4px 10px}#mod .sk small{font-size:13px;margin:0}#mod .olc b{font-size:17px}}@media(orientation:portrait) and (max-width:820px){#mod{max-height:50vh}#mod .sp{padding-top:7px;gap:6px}#mod .sb{min-height:32px}#mod .sk .btn{min-height:44px;font-size:19px;padding:4px 12px}#mod .sk small{margin:0;font-size:14px}}`; document.head.append(s);
}
// ---------- her kare: usta çalışıyor, duvarlar, gece ----------
function kare(dt) {
  const s = S; if (!s) return; const P = C.P, v = gor(), g = v.g.position; s.m?.kamera(C.cam); if (MC) MC.uKis.value += ((MD.gece !== !!MD.gc ? .34 : 1) - MC.uKis.value) * min(1, dt * 6);
  if (s.m) { g.y += s.m.yuk; v.sh.position.y += s.m.golge; } const i = s.is; if (!i) return; i.t += dt; const f = i.t / i.T, yk = i.usta && s.m ? .78 * smooth(0, .22, f) * (1 - smooth(.78, .98, f)) : 0; s.m?.kaldir(yk); g.y += yk; const b = s.sp.querySelector('.sis i'); if (b) b.style.setProperty('--v', min(100, f * 100) + '%');
  if (f > .16 && f < .8 && i.t - i.son > (i.boya && !i.usta ? .1 : .27)) { i.son = i.t; const B = P.s, w = (random() * 4) | 0, sy = w % 2 ? 1 : -1, on = w < 2 ? B.zf : B.zr, c = cos(P.yaw), n = sin(P.yaw), kx = lx => lz => [g.x + lx * c + lz * n, g.z - lx * n + lz * c], y0 = g.y - B.comY;
    if (i.boya) { const q = parseInt(s.T.col[s.id].slice(1), 16), k = [q >> 16, q >> 8 & 255, q & 255].map(x => (x / 255) ** 2.2 * 1.1 + .02); for (let j = 0; j < 5; j++) { const lz = lerp(B.zr, B.zf, random()), [x, z] = kx(sy * (B.W / 2 + .35))(lz); C.fx.add(x, y0 + .4 + random() * .8, z, -sy * c * .8, .2, sy * n * .8, .7, .25, 1.2, ...k, .3, -.1); } C.snd.hiss(.16, .05, 3600 + random() * 900); }
    if (i.usta) { const [x, z] = kx(sy * (B.tr + .16))(on); C.fx.burst(x, y0 + B.r, z, 9, 4.4); for (let k = 0; k < 3; k++) C.snd.tone(150 + random() * 50, 95, .045, .1, 'sawtooth', k * .052); C.snd.hiss(.14, .1, 2600 + random() * 900); if (random() < .4) C.snd.hit(2); } }
  if (f >= 1) bitir();
}

// ---------- OTO YIKAMA ----------
let Y = null; function yika(o) {
  if (Y) return; const P = C.P, n = KUCUK.yikama; if (P.dirt + P.dust < .03) return C.toast('Araban zaten temiz', 2.6); if (C.gorev()?.tr) return C.toast('Önce yükü teslim et', 2.6); if (KAR.para < n) return C.toast(`Yıkama ${tl(n)}, paran yetmiyor`, 2.8); const id = SV.car; if (!KAR.islem(() => { if (!KAR.harca(n, 'Oto yıkama')) return false; SV.kir[id] = [0, 0]; })) return;
  const dorse = dorsesiz(), q = o.yer; C.koy(q.dur.x, q.dur.z, q.dur.yaw, q.dur.y); Y = { t: 0, id, dorse, yer: q, m: MODEL.get(o.d.id), k0: P.dirt, t0: P.dust, son: 0, ses: 0, sok: [KAR.kanca('girdi', i => { i.t = i.b = i.s = i.n = C.P.revT = 0; i.h = 1; return true; }), KAR.kanca('kamera', yikaKam)] }; const s = Y.s = DK.S.find(s => s.d === o.d); if (s) { s.dur = null; for (const m of s.h) m.visible = false; } /* yıkanırken düğme ve yer çizgisi görünmez */ C.toast('Oto yıkama, ' + tl(n), 2);
}
const YT = 7; function yikaBit(tamam) { const y = Y; if (!y) return; Y = null; for (const f of y.sok) f(); if (y.s) { y.s.dur = y.yer.dur; for (const m of y.s.h) m.visible = true; } SV.kir[y.id] = [0, 0]; y.m?.dinlen(); if (SV.car === y.id) KAR.yika(); if (tamam) { const p = dunya(y.yer, 0, 3.4); C.koy(p.x, p.z, p.yaw, undefined); C.toast(y.dorse ? 'Pırıl pırıl oldu. Dorseyi menüden geri tak' : 'Pırıl pırıl oldu', 2.8); C.snd.ding(); } C.sifir(); }
function yikaKare(dt) {
  const y = Y; if (!y) return; const P = C.P, q = y.yer.dur, B = P.s; if (C.mode() !== 'play' || SV.car !== y.id || hypot(P.pos.x - q.x, P.pos.z - q.z) > 6 || C.yaya()?.on) return yikaBit(0); y.t += dt; const t = y.t, uc = B.L / 2 + .5, a = -1; let z = uc + .6, su = 0, kop = 0, ruz = 0;
  if (t < 3) { z = lerp(uc + .6, -uc, smooth(.3, 3, t)); kop = t > .3 ? 1 : 0; su = .5; } else if (t < 5.6) { z = lerp(-uc, uc, smooth(3, 5.6, t)); su = 1; } else { z = lerp(uc, uc + .6, smooth(5.6, 6.2, t)); ruz = 1; }
  y.m?.kopru(a + z, dt * (t < 5.6 ? 9 : 2), B.W / 2, t < 5.6 ? B.H : 3.4); const tz = smooth(1, 4.8, t); P.dirt = y.k0 * (1 - tz); P.dust = y.t0 * (1 - tz); const c = cos(y.yer.yaw), s = sin(y.yer.yaw), d = (lx, lz) => [y.yer.x + lx * c + lz * s, y.yer.z - lx * s + lz * c], y0 = y.yer.y + (y.m?.zb || 0), zk = a + z;
  y.son += dt * (C.mob ? 90 : 190); while (y.son > 1) { y.son--; const sy = random() < .5 ? -1 : 1, ust = random() < .4, lx = ust ? (random() - .5) * B.W : sy * (B.W / 2 + .55), ly = ust ? B.H + .7 : .3 + random() * B.H, [x, zz] = d(lx, zk + (random() - .5) * .9), hx = ust ? 0 : -sy * 2.2, hz = (random() - .5) * 1.4, vx = hx * c + hz * s, vz = -hx * s + hz * c;
    if (kop && random() < .55) C.fx.add(x, y0 + ly, zz, vx * .35, .2, vz * .35, 1.1 + random() * .7, .07 + random() * .08, .16, .95, .97, 1, .6, 1.3, 1.8); else if (su && random() < su) C.fx.add(x, y0 + ly, zz, vx, ust ? -2 : 1 + random(), vz, .5 + random() * .4, .16, .8, .8, .92, 1.05, .28, 5, .6); else if (ruz && random() < .25) C.fx.add(x, y0 + ly, zz, vx * 1.6, .6, vz * 1.6, .35, .1, .7, .85, .95, 1.05, .16, 0, .5); }
  if (t > y.ses) { y.ses = t + .24; C.snd.hiss(.36, ruz ? .1 : .13, ruz ? 620 : 1500 + sin(t * 5) * 500); } if (t >= YT) yikaBit(1);
}
function yikaKam() { const y = Y; if (!y || C.mode() !== 'play') return false; const cam = C.cam, u = y.t / YT, a = lerp(.62, -.5, smooth(0, 1, u)), port = innerHeight > innerWidth, R = (port ? 9.4 : 7.6) + max(0, C.P.s.L - 5), q = y.yer, p = q.n(sin(a) * R * .74, -1 + cos(a) * R), h = q.n(0, -.8); cam.up.set(0, 1, 0); cam.position.set(p.x, q.y + lerp(1.5, 2.5, u), p.z); cam.lookAt(h.x, q.y + 1.25, h.z); cam.fov = port ? 66 : 50; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); return true; }

// ---------- kurulum (kariyer.js çağırır) ----------
export default function (K, c) {
  KAR = K; C = c; SV = C.SV; MD = C.MD(); KAR.panel('mod', { ac: acildi, kapat: kapandi, esc: cik }); KAR.kanca('kare', dt => { if (S) kare(dt); if (Y) yikaKare(dt); });
  // far ampulü araba başınadır; ilk açılışta kayıttaki tek değer binilen arabaya yazılır
  const far = id => { const q = KAR.kayit(id); if (!q) return; if (q.x.far === undefined) { if (!far.ilk) q.x.far = SV.led; else q.x.far = 0; } far.ilk = 1; const i = farNo(id); if (SV.led !== i) { SV.led = i; gor()?.setLed(C.LED[i][1]); giydir(gor(), id, SV.mod[id], SV.par[id], SV.ses[id]); } }; far(SV.car); KAR.on('araba', e => { if (e.tip === 'degis') far(e.id); ESKI.clear(); EKOD.clear(); });
  KAR.koy('modifiyeci', { ac: () => KAR.ac('mod'), sepet: () => S ? sepet() : [], get acik() { return !!S; }, get yikaniyor() { return !!Y; } });
}
export { yikama as yikamaKaydi, dorsesiz };
export const _dene = { ac: (k, c, md) => { KAR = k; C = c; SV = c.SV; MD = md; ESKI.clear(); EKOD.clear(); }, takili, ucret, gercek, benim, sahiplen, eskiDurum, eskiKod }; // tarayıcısız denetim
