/* SOKAK SOYGUNLARI: lobi kurmadan, gezerken yapılan işler. Bu dosya küçüktür (açılışta iner); işin kendisi, kuyumcu binası ve zırhlı araç js/sokak-is.js içindedir, ilk gerektiğinde yüklenir. Yalnız İzmit'te.
     market   kasiyere silah doğrult, E basılı: kasayı boşaltır. Kimi direnir, kimi gizlice alarma basar.                1.500 - 6.000 ₺, 1-2 yıldız, aynı market 15 dk
     kuyumcu  Sarnıç Kuyum: vitrinleri kır (silah, sopa ya da E), E basılı: topla. Mal, telefondaki Alıcı'da paraya döner.   25.000 - 45.000 ₺, 20 dk
     zirhli   Sağlam Nakit aracı: lastiğini patlat ya da önünü kes, arka kapıyı aç, torbaları al. Bekçiler ateş eder.       30.000 - 60.000 ₺, 25 dk
   KAR.al('sokaksoygun') → { liste() → [{ id, tur, ad, alt, odul, kisi, sure, bekle, yer, renk, neden }], basla(id) → '' ya da neden olmadığı, birak(), alici(), hal() }
   Para: işte toplanan "çalıntı"dır; polis peşini bırakınca bir kez cebe girer. Yakalanan ya da ölen yalnız o işin parasını yitirir. Kendi dükkânlar (iy..) soyulmaz, marketin kasası oyunundur.
   Ağ (sk, yalnız iş sürerken): işi başlatan hesaplar [1, iş no, tür, yer, faz, toplanan, kişi, kırık, ilerleme, x, z, yön, hız, bekçiler, el]; yanına gelen arkadaş kendiliğinden katılır [2, sahibin u, iş no, sıra, ne, hangisi, isabet].
     Pay: toplanan / kişi. Her cihaz kendi payını bir kez yazar (son 24 iş no'su saklanır), tür başına üst sınırla. Gelen her alan denetlenir, eski sürüm alanı yok sayar. */
import { DUKKAN, DK, TIP } from './dukkan.js';
import { SILAH } from './silah.js';
const { hypot, min, max, round, floor, random: R01 } = Math, tl = n => round(n).toLocaleString('tr') + ' ₺', saat = () => floor(Date.now() / 1000), tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const SURE = [900, 1200, 1500], LIMIT = [6000, 45000, 60000], AD = ['Market soygunu', 'Kuyumcu soygunu', 'Zırhlı araç'];
TIP.kuyumcu ||= { ad: 'Kuyumcu', renk: '#e8c15a', gir: 'Kuyumcu', ikon: 'M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11-3-5z' };
let KAR, C, IS = null, yuk = null, t = 0, tik = 0, basT = 0, tutu = 0;
const yukle = () => yuk ||= import('./sokak-is.js').then(async m => { await m.kur(SK, KAR, C); IS = m; return m; }).catch(e => { console.warn('sokak soygunu', e?.message); yuk = null; return null; });
function* kuyumcu(yer) { yukle(); const son = performance.now() + 20000; while (!IS && performance.now() < son) yield 'bekle'; return IS ? yield* IS.kuyumcuKur(yer) : null; }
DUKKAN.push({ id: 'kuy1', tip: 'kuyumcu', ad: 'Sarnıç Kuyum', harita: 'izmit', x: -619, z: -1467, yaw: -2.936, en: 12, derin: 11, kapi: { x: .3, z: 3.9 }, gir: 'yaya', yazi: 'Kuyumcu', halka: false, stil: ['altin', 2], kur: kuyumcu, ac() { C.toast('Kapı açık, içeri yürüyebilirsin', 2.4); } });
// kayıt: mk market no → son soygun, k kuyumcu, z zırhlı (saat, sn), mal elde kalan mücevherin değeri, id ödenmiş işler, n kaç iş
const temiz = o => { const s = saat(), z = v => tam(v, 0, 4e9) ? min(v, s) : 0, mk = {}; for (let i = 1; i < 10; i++) if (z(o.mk?.[i])) mk[i] = z(o.mk[i]); return { mk, k: z(o.k), z: z(o.z), mal: tam(o.mal, 0, 90000) ? o.mal : 0, id: Array.isArray(o.id) ? o.id.filter(q => typeof q === 'string' && /^\d{1,10}:\d{1,7}$/.test(q)).slice(-24) : [], n: tam(o.n, 0, 1e6) ? o.n : 0 }; };
const D = () => KAR.depo('sokak');
const marketler = () => DUKKAN.filter(d => /^mkt[1-9]$/.test(d.id)), no = d => +d.id.slice(3), ben = () => { const y = C.yaya(); return y?.on ? y.pos : C.P.pos; };
const kalan = (tur, i) => max(0, (tur ? tur === 1 ? D().k : D().z : D().mk[i] || 0) + SURE[tur] - saat());

export const SK = {
  tus: null, J: null, W: null, izle: '', od: 0, S: { n: 0, m: 0, t: 0, ih: 0, x: 0, z: 0 }, chip: null, D, kalan, tl, no,
  get IS() { return IS; }, yukle, get t() { return t; },
  basili: () => tutu > 0,
  engel() { const y = C.yaya(); return !C.W?.izmit ? 'Yalnız İzmit’te' : C.race.on ? 'Yarış sürerken olmaz' : KAR.mesgul() || (KAR.cete?.on ? 'Çete görevi sürerken olmaz' : KAR.ortak?.R?.faz === 1 || KAR.al('soygun')?.on ? 'Ekip görevi sürerken olmaz' : KAR.ev?.ic || KAR.disko?.ic || KAR.salon?.ic ? 'İçerideyken olmaz' : ''); },
  bas() { if (!this.tus || C.mode() !== 'play') return false; try { IS?.bas?.(); } catch (e) { console.error('sokak', e); } return true; },
  mini(pt) { const w = this.W; if (w) { const p = ben(); if (this.izle === 'zirhli' || hypot(w.pos.x - p.x, w.pos.z - p.z) < 150) pt(w.pos.x, w.pos.z, '#ffd23c', 11, this.izle === 'zirhli' ? 1 : 0); } const a = IS?.alici?.(); if (a) pt(a.x, a.z, '#e8c15a', 10, 1); },
  harita(dot) { const w = this.W; if (w) { const p = ben(); if (this.izle === 'zirhli' || hypot(w.pos.x - p.x, w.pos.z - p.z) < 150) dot(w.pos.x, w.pos.z, '#ffd23c', 9, 'Zırhlı araç', 1); } const a = IS?.alici?.(); if (a) dot(a.x, a.z, '#e8c15a', 8, 'Alıcı', 1); },
  emanet() { if (SILAH.benim.some(s => s.id !== 'sopa')) return; if (SILAH.odunc('tabanca', 36)) { this.od = 1; this.odT = t; C.toast('Emanet tabanca cebinde, iş bitince geri gider', 3.4); } },
  emanetAl() { if (this.od) { this.od = 0; SILAH.oduncAl(); } },
  // iş bitti: kişi başı pay çalıntı olarak elde; id aynı iş iki kez yazılmasın
  pay(id, tur, toplam, kisi, x, z, ih) {
    const n = min(LIMIT[tur], floor(max(0, toplam) / max(1, kisi) / 10) * 10), d = D(); if (d.id.includes(id)) return 0; d.id.push(id); if (d.id.length > 24) d.id.shift(); d.n++; KAR.kaydet(); if (n <= 0) return 0;
    const s = this.S; if (tur === 1) s.m += n; else s.n += n; s.t = t; s.ih = ih || 0; s.x = x; s.z = z; s.tur = tur; KAR.say('soygun.sokak'); C.toast(`${kisi > 1 ? `Payın ${tl(n)}` : tl(n) + (tur === 1 ? ' değerinde mal' : '') + ' elinde'}, polisten kurtulunca senin`, 4); return n;
  },
  kaybet(neden) { const s = this.S, v = s.n + s.m + D().mal; if (this.J) IS?.birak?.(1); if (s.n || s.m || D().mal) { s.n = s.m = s.ih = 0; if (D().mal) { D().mal = 0; KAR.kaydet(); } IS?.aliciSil?.(); C.toast(`${neden}, ${tl(v)} gitti`, 4.5); } this.emanetAl(); },
  get zor() { const O = KAR.ortak, z = O?.R?.zor ?? O?.zor; return tam(z, 0, 2) ? z : 1; }, // ekip ekranında son seçilen zorluk
  suc(x, z, y) { const k = this.zor === 2 ? y + 1 : this.zor ? y : max(1, y - 1); return KAR.aranma?.suc?.('soygun', x, z, k) || 0; },
};
function temizle() { // polis peşinde değilse çalıntı bir kez cebe
  const s = SK.S, y = KAR.aranma?.y || 0; if (!(s.n || s.m) || SK.J) return; if (s.ih > 0) return; if (y) { s.t = t; s.pol = 1; return; } const p = ben(); if (t - s.t < (s.pol ? 2 : 10) || !s.pol && hypot(p.x - s.x, p.z - s.z) < 60) return;
  const n = s.n, m = s.m; s.n = s.m = s.pol = 0; if (n) { KAR.kazan(n, AD[s.tur] || 'Soygun'); C.snd.ding(); C.toast(`Kimse peşinde değil, ${tl(n)} cebinde`, 4); C.addXP(round(40 + n / 200)); }
  if (m) { D().mal = min(90000, D().mal + m); setTimeout(() => SK.alici(1), 4500); } KAR.simdiYaz(); SK.emanetAl(); }
SK.alici = arar => { // elinde mal varken: alıcı arar ya da sen telefondan açarsın
  const m = D().mal; if (!m) { C.toast('Elinde satacak mal yok', 2.6); return; } const git = () => yukle().then(() => { const a = IS?.aliciKur?.(); if (a) { C.hedef(a.x, a.z, 'Alıcı'); C.toast(`Alıcı ${tl(m)} verecek, yanına git`, 4); } });
  const A = KAR.al('arama'); if (arar && A?.npc && !A.mesgul) { const ok = A.npc({ ad: 'Alıcı Rıfat', renk: '#7a5a1e', sozler: ['Elinde parlak bir şeyler varmış', `Hepsine ${tl(m)} veririm`, 'Yerimi yolluyorum, yalnız gel'], kabul: 'Geliyorum', red: 'Sonra', evet: git, hayir() { C.toast('Alıcı telefonunda, istediğinde ara', 3.4); }, sure: 25 }); if (ok !== false) return; } git(); };

const API = {
  liste() {
    if (!C?.W?.izmit) return []; const p = ben(), M = marketler().map(d => ({ d, b: kalan(0, no(d)), m: hypot(d.x - p.x, d.z - p.z) })).sort((a, b) => (a.b > 0) - (b.b > 0) || (a.b > 0 ? a.b - b.b : a.m - b.m)), m = M[0], k = DK.bul('kuy1'), w = SK.W, n = SK.J ? 'Bir iş sürüyor' : SK.engel(), L = [];
    if (m) L.push({ id: 'market', tur: 'market', ad: AD[0], alt: `${m.d.ad}. Kasiyere silah doğrult, bağır, kasayı boşaltsın`, odul: '1.500 - 6.000 ₺', kisi: [1, 4], sure: '2 dk', bekle: m.b, yer: { x: m.d.x, z: m.d.z }, renk: '#3f8f5a', neden: n });
    if (k) L.push({ id: 'kuyumcu', tur: 'kuyumcu', ad: AD[1], alt: 'Vitrinleri kır, topla, malı Alıcı’ya götür', odul: '25.000 - 45.000 ₺', kisi: [1, 4], sure: '5 dk', bekle: kalan(1), yer: { x: k.x, z: k.z }, renk: '#b88a2a', neden: n });
    L.push({ id: 'zirhli', tur: 'zirhli', ad: AD[2], alt: 'Trafikte bul, durdur, arka kapıyı aç', odul: '30.000 - 60.000 ₺', kisi: [1, 4], sure: '6 dk', bekle: kalan(2), yer: w ? { x: w.pos.x, z: w.pos.z } : null, renk: '#5a6b86', neden: n }); return L;
  },
  basla(id) {
    const e = SK.J ? 'Önce süren işi bitir' : SK.engel(); if (e) return e; const L = this.liste().find(q => q.id === id); if (!L) return 'Bu iş şu an yok'; if (L.bekle > 0) return `Ortalık karışık, ${Math.ceil(L.bekle / 60)} dk sonra`;
    if (C.mode() !== 'play') C.play(); SK.izle = id; SK.izT = t; SK.emanet(); yukle(); SILAH.ac();
    if (id === 'zirhli') { yukle().then(m => { if (!m) return; const w = m.zirhliKoy(1); if (w) { C.hedef(w.pos.x, w.pos.z, 'Zırhlı araç'); C.toast('Zırhlı araç haritada, lastiğini patlat ya da önünü kes', 4.5); } else { SK.izle = ''; C.toast('Zırhlı araç bu bölgede değil, birazdan yeniden dene', 3.4); } }); return ''; }
    const d = id === 'kuyumcu' ? DK.bul('kuy1') : marketler().find(q => q.x === L.yer.x && q.z === L.yer.z); C.hedef(d.x + 6 * Math.sin(d.yaw), d.z + 6 * Math.cos(d.yaw), d.ad); C.toast(id === 'kuyumcu' ? 'Sarnıç Kuyum’a git, vitrini kırdığın an alarm çalar' : `${d.ad}, içeri gir ve kasiyere silah doğrult`, 4.5); return '';
  },
  birak() { if (SK.J) IS?.birak?.(0); SK.izle = ''; SK.emanetAl(); }, alici: () => SK.alici(0),
  hal: () => ({ is: SK.J ? AD[SK.J.tip] : '', faz: SK.J?.faz || 0, calinti: SK.S.n, mal: D().mal + SK.S.m, izle: SK.izle }),
};
// ---------- ağ ----------
const oku = v => { if (!Array.isArray(v)) return null; if (v[0] === 1) return v.length === 15 && tam(v[14], 0, 2) && tam(v[1], 1, 1e6) && tam(v[2], 0, 2) && tam(v[3], 0, 20) && tam(v[4], 0, 9) && tam(v[5], 0, LIMIT[v[2]]) && tam(v[6], 1, 6) && tam(v[7], 0, 255) && typeof v[8] === 'string' && /^[0-9a]{0,8}$/.test(v[8]) && tam(v[9], -100000, 100000) && tam(v[10], -100000, 100000) && tam(v[11], -400, 400) && tam(v[12], 0, 500) && typeof v[13] === 'string' && v[13].length < 420 ? v : null; if (v[0] === 2) return v.length === 7 && tam(v[1], 1, 1000000001) && tam(v[2], 1, 1e6) && tam(v[3], 0, 65535) && tam(v[4], 0, 9) && tam(v[5], 0, 9) && typeof v[6] === 'string' && v[6].length < 100 ? v : null; return null; };
let gonT = -9; function agKur() {
  const N = C.net, a = N.ek, b = N.ekAg; N.ek = function (p, q) { const r = a?.call(this, p, q); if (q.sk !== undefined) { const v = oku(q.sk); if (v) { p.sk = v; p.skT = performance.now() / 1000; } } return r; };
  N.ekAg = function (...x) { const o = b?.apply(this, x) || {}, n = performance.now() / 1000; if (!IS || !C.net.peers.size || n - gonT < .19) return o; const v = IS.ver(); if (!v) return o; gonT = n; return { ...o, sk: v }; };
}
function kare(dt) {
  t += dt; if (tutu === 2 && !basT) tutu = 0; const oy = C.mode() === 'play' && C.W?.izmit; if (SK.S.ih > 0 && oy && (SK.S.ih -= dt) <= 0) { SK.S.ih = 0; SK.suc(SK.S.x, SK.S.z, 1); SK.S.t = t; if (KAR.aranma?.y) C.toast('Kasiyer polisi aradı', 2.6); }
  if (IS) { try { IS.kare(dt, oy); const k = !!(SK.tus || SK.J); if (k !== SK.tk) document.body.classList.toggle('skt', SK.tk = k); } catch (e) { if (!SK.hata) console.error('sokak soygunu', e); SK.hata = (SK.hata || 0) + 1; } } if ((tik -= dt) > 0) return; tik = .25; if (!C.W?.izmit) { SK.tus = null; return; } temizle();
  if (SK.od && !SK.J && !(SK.S.n || SK.S.m) && t - SK.odT > (SK.izle ? 900 : 60)) SK.emanetAl();
  if (IS || !oy) return; const p = ben(), y = C.yaya()?.on; if (D().mal) yukle(); for (const s of DK.S) if (s.d.tip === 'market' && s.m < (y ? 34 : 14)) { yukle(); return; } if ((SK.gzT = (SK.gzT ?? 240) - .25) < 0) { yukle(); return; } for (const q of C.net.peers.values()) if (q.sk?.[0] === 1) { yukle(); return; }
}
const CSS = `#skc{position:absolute;left:50%;top:calc(38px + var(--st));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 13px 6px;border-radius:11px;background:var(--panel);font:700 17px/1.1 var(--cond);color:#fff;pointer-events:none;white-space:nowrap;max-width:min(420px,calc(100vw - 24px));z-index:1}#skc[hidden]{display:none}#skc b{font:italic 800 21px/1 var(--cond);color:#ffe08a}#skc u{display:block;width:150px;height:4px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}#skc u i{display:block;height:100%;width:0;background:#ffd23c}#skc u[hidden]{display:none}body.skc #toast{margin-top:92px}body.skc.arn #toast{margin-top:92px}body.skc #hdf{visibility:hidden}body.skt #dnsB{display:none!important}body.t #skc{font-size:14px;padding:4px 10px 5px;top:calc(34px + var(--st))}body.t #skc b{font-size:17px}body.t #skc u{width:110px}@media(orientation:portrait) and (max-width:520px){body.t #skc{top:calc(174px + var(--st));max-width:calc(100vw - 206px);white-space:normal;text-align:center}body.skc #toast,body.skc.arn #toast{margin-top:0}}`;
export default function (K, c) {
  KAR = K; C = c; KAR.depo('sokak', temiz); KAR.sokak = SK; KAR.koy('sokaksoygun', API); agKur(); const st = C.el('style'); st.textContent = CSS; document.head.append(st); const e = C.el('div'), a = C.el('span'), b = C.el('b'), u = C.el('u'), i = C.el('i'); e.id = 'skc'; e.hidden = true; u.append(i); e.append(a, b, u); document.getElementById('hud').append(e);
  SK.goster = (yazi, para, oran) => { const k = yazi + '|' + para + '|' + (oran === undefined ? '' : round(oran * 50)); if (k === SK.chip) return; SK.chip = k; e.hidden = !yazi && !para; document.body.classList.toggle('skc', !e.hidden); a.textContent = yazi || ''; a.hidden = !yazi; b.textContent = para || ''; b.hidden = !para; u.hidden = oran === undefined; if (oran !== undefined) i.style.width = round(oran * 50) * 2 + '%'; };
  // basılı tutma: E ya da eylem düğmesi
  addEventListener('keydown', q => { if (q.code === 'KeyE') tutu = 1; }, true); addEventListener('keyup', q => { if (q.code === 'KeyE' && tutu === 1) tutu = 0; }, true); addEventListener('blur', () => { tutu = 0; });
  document.getElementById('act')?.addEventListener('pointerdown', () => { tutu = 2; basT = 1; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (tutu === 2) tutu = 0; basT = 0; }, true);
  KAR.kanca('kare', kare); KAR.on('aranma', q => { if (q.neden === 'yakalandin') SK.kaybet('Polis çaldıklarına el koydu'); else if (q.neden === 'suç' && (SK.S.n || SK.S.m)) SK.S.pol = 1; }); KAR.on('bayil', () => SK.kaybet('Çaldıkların yerde kaldı'));
  const T = (n = 0) => { const q = KAR.al('telefon'); if (!q?.uygulama) { if (n < 60) setTimeout(T, 1500, n + 1); return; } q.uygulama({ id: 'alici', ad: 'Alıcı', renk: '#8a6a22', ikon: '<path d="M7 5h10l4 5-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>', rozet: () => D().mal ? 1 : 0, gor: () => D().mal > 0, ac: k => { try { k?.kapat?.(); } catch { } if (C.mode() !== 'play') C.play(); SK.alici(0); } }); }; T();
  const G = (ad, f) => (KAR.DENE ||= []).push({ bolum: 'Sokak soygunları', ad, f }); G('Market soy', () => { D().mk = {}; const r = API.basla('market'); if (r) C.toast(r); }); G('Kuyumcu soy', () => { D().k = 0; const r = API.basla('kuyumcu'); if (r) C.toast(r); }); G('Zırhlı aracı getir', () => { D().z = 0; const r = API.basla('zirhli'); if (r) C.toast(r); });
}
