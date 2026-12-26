/* TELEFON: Tab tuşu ya da üstteki telefon düğmesi. Oyun arkada sürer. Bu dosya küçüktür; ekran (telefon-ekran.js), araba resimleri (telefon-resim.js) ve vale (telefon-vale.js) sonra yüklenir.
   Başka dosyalardan:
     KAR.al('telefon').ac('al', { id: 'civ' })     aç (uygulama adı isteğe bağlı): arabalar, al, isler, yerler, cuzdan, hedefler, mesaj, kamera
     KAR.al('telefon').kapat()                      kapat        KAR.al('telefon').acik → true / false
     KAR.al('telefon').uygulama({ id: 'sahil', ad: 'Sahil', renk: '#2aa7c9', ikon: '<path d="…"/>' (24x24, çizgi), rozet: () => sayı, gor: () => true,
         ac(t) { … } })                             ana ekrana simge ekler. ac bir DOM öğesi döndürürse telefonun içinde sayfa olur (t: { el, ust(yazı), git(ad, o), geri(), kapat(), kare(f), sayfa }), döndürmezse telefon kapanır ve kendi ekranınızı açarsınız
     KAR.al('telefon').bildir('mesaj')              simgeye ve düğmeye nokta koyar
     KAR.al('telefon').cagir('civ')                 arabayı vale ile getirtir → Promise { ok, neden }
     KAR.koy('hedefler', { liste: () => [{ ad, alt, oran: 0..1, bitti: true/false, odul: 5000 }] })   Hedefler ekranını doldurur (yoksa yalnız KAR.hedef görünür)
     Araba resmi: telefon-resim.js başındaki açıklama (galeri de kullanabilir). */
import { KAR } from './kariyer.js';
const EK = [], NOKTA = new Set(), IK = '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 5.2h3M11.2 18.6h1.6"/></svg>';
let E = null, soz = null, d = null, yk = 0, bek = null;
const yukle = () => soz ||= import('./telefon-ekran.js').then(m => (E = m.default(KAR, KAR.C, TEL))).catch(e => { soz = null; console.error('telefon', e); throw e; });
const nokta = () => { d?.classList.toggle('yeni', NOKTA.size > 0 && !TEL.acik); E?.rozet?.(); };
export const TEL = {
  EK, NOKTA, get acik() { return !!E?.acik; },
  uygulama(o) { const i = EK.findIndex(q => q.id === o.id); if (i >= 0) EK[i] = o; else EK.push(o); E?.yenile?.(); return o; },
  bildir(id) { NOKTA.add(id); nokta(); }, goruldu(id) { if (NOKTA.delete(id)) nokta(); }, nokta,
  ac(ad, o) { const C = KAR.C; if (!C) return; const olmaz = C.mode() !== 'play' && C.panel() !== 'menu' || document.body.classList.contains('foto'); if (olmaz) return; bek = [ad, o]; const git = () => { if (!bek) return; const [a, q] = bek; bek = null; if (C.mode() !== 'play') C.play(); E.ac(a, q); }; if (E) git(); else { d?.classList.add('bek'); yukle().then(git, () => C.toast('Telefon açılamadı, bağlantını denetle', 3)).finally(() => d?.classList.remove('bek')); } },
  kapat() { bek = null; E?.kapat(); }, async cagir(id) { const m = await import('./telefon-vale.js'); return m.VALE.cagir(id); },
};
export default function (KAR, C) {
  d = C.el('button'); d.id = 'bTel'; d.title = 'Telefon (Tab)'; d.setAttribute('aria-label', 'Telefon'); d.innerHTML = IK; d.onclick = () => { C.snd.click(); TEL.acik ? TEL.kapat() : TEL.ac(); }; const T = document.getElementById('top'), m = document.getElementById('bMenu'); T.insertBefore(d, m?.parentNode === T ? m : null);
  const s = C.el('style'); s.textContent = '#bTel{position:relative}#bTel.yeni::after{content:"";position:absolute;right:7px;top:7px;width:11px;height:11px;border-radius:50%;background:var(--hot);border:2px solid #11151c}#bTel.bek{opacity:.55}@media(orientation:portrait) and (max-width:520px){#top #bTel{order:0}}'; document.head.append(s);
  KAR.koy('telefon', TEL); KAR.kanca('tus', (k, e) => { if (E && E.tus(k, e)) return true; if (k !== 'Tab' || C.mode() !== 'play') return false; e?.preventDefault?.(); TEL.acik ? TEL.kapat() : TEL.ac(); return true; });
  // mesajlar: arkadaşların hızlı mesajları telefonda da kalsın
  const eski = C.net.onChange; TEL.mesaj = []; C.net.onChange = (k, p) => { eski(k, p); if (k === 'emote' && p) { const y = String(p.e).replace(/^\d+:/, '').slice(0, 24); if ([...document.querySelectorAll('#emo button')].some(b => b.textContent === y)) { TEL.mesaj.push({ ad: String(p.name).slice(0, 14), y, t: Date.now(), renk: p.col }); if (TEL.mesaj.length > 40) TEL.mesaj.shift(); E?.mesajGeldi?.() || TEL.bildir('mesaj'); } } };
  // ilk açılış beklemesin: ekran dosyası menüde boşta durulurken ya da oyun başladıktan biraz sonra arkadan gelir
  const f = KAR.kanca('kare', dt => { yk += dt; if (yk > (C.mode() === 'play' ? 6 : 2.5)) { f(); const m = C.mode() !== 'play'; yukle().then(() => m && C.mode() !== 'play' && E.isit()).catch(() => { }); } });
}
