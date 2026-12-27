// DÖVMECİ DÜKKÂNLARI ve kişiselleştirme ekranının oyuna bağlanması (kariyer.js açılışta yükler; ağır parçalar gerekince: js/kisi-panel.js ekran, js/dovmeci-ciz.js dükkân modeli)
//   KAR.ac('dovme', { d })  dövmeci      KAR.ac('kisi')  menüdeki Karakter (yalnız sahip oldukların)      KAR.ac('kisi', { ev: 1 })  evdeki giysi dolabı, kapanınca oyuna döner
import { DUKKAN, TIP, DK } from './dukkan.js';
import { KAR } from './kariyer.js';
TIP.dovme = { ad: 'Dövmeci', renk: '#ff7a5c', gir: 'Dövmeciye gir', ikon: 'M14.500 2.500l7 7-2.200 2.200-1.700-.4-7.300 7.300-4.200 1.500-2.700 2.700-1.300-1.300 2.700-2.700 1.500-4.200 7.300-7.300-.4-1.700zM13.600 8.300l-5 5 2.100 2.100 5-5z' };
let PN = null, CZ = null; const panel = () => PN ? Promise.resolve(PN) : panel.p ||= import('./kisi-panel.js').then(m => PN = m, e => { panel.p = null; throw e; });
const cizim = () => CZ || (cizim.p ||= import('./dovmeci-ciz.js').then(m => CZ = m, e => { console.warn('dövmeci çizimi: ' + e.message); cizim.p = null; }));
const kur = function* (yer) { cizim(); const son = performance.now() + 15000; while (!CZ && performance.now() < son) yield 'bekle'; return CZ ? yield* CZ.dovmeciKur(yer) : null; };
const V = (id, ad, x, z, yaw, stil) => ({ id: 'dov' + id, tip: 'dovme', ad, harita: 'izmit', x, z, yaw, stil, en: 8.4, derin: 9.6, alan: [[-6, -7, 6, 5]], kapi: { x: 1.7, z: 3.9 }, gir: 'yaya', kur, ac(o) { KAR.ac('dovme', o); } });
DUKKAN.push(V(1, 'Kara Kalem Dövme', -816, -1403, -1.233, 0), V(2, 'Poyraz Dövme', -1011, 4562, 1.149, 1)); // Barlar Sokağı'nın doğusu, Başiskele Barbaros

export default function (KAR_, C) {
  const { el, snd } = C, P = {}; let X = null; const sec = (id, ad) => { const s = P[id] = el('section', 'panel'); s.id = id; s.hidden = true; s.setAttribute('aria-label', ad); document.body.append(s); }; sec('kisi', 'Karakter'); sec('dovme', 'Dövmeci');
  const pan = (id, f) => KAR.panel(id, { ac(o) { X = null; const s = P[id]; s.className = 'panel'; s.textContent = ''; s.append(el('p', '', 'Yükleniyor')); return panel().then(m => { if (C.mode() === 'menu' && C.panel() === id) X = m[f](C, s, o); }).catch(e => { console.error('kişi paneli', e); C.toast('Şu an açılamadı', 2.6); if (id === 'kisi' && !o?.ev) C.open('menu'); else C.play(); }); }, kapat() { const x = X; X = null; x?.kapat(); }, esc() { if (X?.esc) X.esc(); else C.play(); } });
  pan('kisi', 'dolap'); pan('dovme', 'dovme'); KAR.kanca('kamera', (dt, p) => X && (p === 'kisi' || p === 'dovme') ? X.kamera(dt) : false); KAR.koy('dolap', { ac: o => KAR.ac('kisi', o || {}) });
  // ana menü: Telefon'un yanında Karakter düğmesi (öbür modüller menüye düğmelerini koyduktan sonra)
  setTimeout(() => { const t = document.getElementById('toTel'); if (!t || document.getElementById('kisiB')) return; const r = el('div', 'row'), b = el('button', 'btn g', 'Karakter'); b.id = 'kisiB'; t.classList.add('g'); b.onclick = () => { snd.click(); KAR.ac('kisi'); }; t.before(r); r.append(t, b); }, 0);
  KAR.on('dukkan', e => { if (e.tip === 'dovme' || e.tip === 'berber' || e.tip === 'giyim') panel().catch(() => { }); });
  const D = KAR.DENE ||= []; for (const [ad, t] of [['En yakın dövmeciye git', 'dovme'], ['En yakın giyim mağazasına git', 'giyim'], ['En yakın berbere git', 'berber']]) D.push({ bolum: 'Karakter', ad, f: C => { const q = DK.en_yakin(t); if (!q) return C.toast('Bulunamadı', 2); C.play(); DK.git(q.d); } });
  D.push({ bolum: 'Karakter', ad: 'Dolabı aç', f: () => KAR.ac('kisi') }, { bolum: 'Karakter', ad: 'Bütün kıyafetler benim olsun', f: async C => { const m = await panel(), L = (await import('./insan.js')).LISTELER; for (const b of m.GIYB) for (const p of L.LISTE[b]) m.SAH.ekle(b, p.no); for (let i = 0; i < 64; i++) { m.SAH.ekle('baski', i); if (i < 32) m.SAH.ekle('desen', i); } KAR.kaydet(); C.toast('Dolap doldu', 2.4); } });
}
