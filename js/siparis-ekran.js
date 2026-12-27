/* SİPARİŞ EKRANLARI: telefonda "Sipariş" uygulaması (dükkân listesi ve dükkânın sipariş sayfası), Dükkânlarım kartındaki durum satırı, kapı panelindeki "Sipariş ver". Kurallar ve para js/siparis.js içinde.
   js/isyeri-ekran.js çağırır ve kendi düğme, renk, yazı yardımcılarını verir: { git(id) sayfayı açar, dug(t, id) kart düğmesi, durum(t, id) kart satırı, kapi(id, G) panel satırı } */
import { SP } from './siparis.js';
import { TUR } from './isyeri.js';
import { tl } from './fiyat.js';
const { max, min, floor, round } = Math;
const IK = '<path d="M2 5.500h12v9.700H10a3.300 3.300 0 0 0-6 0H2z"/><path d="M15.300 8.500h3.600l3.100 3.700v3h-1.300a3.300 3.300 0 0 0-5.400-1z"/><circle cx="7" cy="17" r="2.100"/><circle cx="18" cy="17" r="2.100"/>'.replace(/(\.\d)00/g, '$1');
const CSS = `#tlf .iyu~.cb::before,#tlf .spk .cb::before{background:var(--c,var(--sun))}#tlf header.spu h2{font-size:24px;line-height:1.02;white-space:normal;overflow-wrap:anywhere}#tlf .iyi .btn:last-child:nth-child(odd){grid-column:1/-1}.iyk small.spd,#tlf .kt small.spd{color:var(--sun)}#tlf .spr{display:block;width:100%;text-align:left;background:#1e242d;border-radius:16px;padding:11px 14px 12px;color:#fff;min-height:62px}#tlf button.spr:hover{background:#262d38}#tlf .spr .cb{margin:7px 0 6px}#tlf .spr small,#tlf .spk small{display:block;font:600 15px/1.3 var(--cond);color:var(--mute)}#tlf .spr small.y{color:var(--sun)}
#tlf .spk{display:grid;gap:9px}#tlf .spk b{display:block;font:700 20px/1.15 var(--cond)}#tlf .spk .bu{display:block;font:italic 800 40px/1 var(--cond);color:var(--sun);font-variant-numeric:tabular-nums}#tlf .spk .cb{margin:0}#tlf .spw .iyc{grid-template-columns:repeat(3,minmax(0,1fr))}#tlf .spw .iyc.es{grid-template-columns:1fr 1fr}#tlf .spw .iyc button{min-height:50px}#tlf .spo{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font:600 17px/1.2 var(--cond)}#tlf .spo span{color:var(--mute)}#tlf .spo b{text-align:right;font:700 17px/1.2 var(--cond)}#tlf .spo b.f{font:italic 800 25px/1 var(--cond);color:var(--sun)}#tlf .spa{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center}#tlf .spa .btn{min-width:92px}#tlf .spw p,#tlf .spk p{margin:0}
@media(orientation:landscape) and (max-height:560px){body.t #tlf .li.spw{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start;align-content:start;gap:9px 12px}}#tlf .spw>div.su{display:grid;gap:9px;align-content:start}`;

export default function (IS, KAR, C, Y) {
  const { el, snd } = C, { TEL, tb, btn, emin, yz, rnk, say, yuzde, kalan } = Y, st = el('style'); st.textContent = CSS; document.head.append(st); let sec = null;
  const cubuk = (cb, id) => { const v = IS.raf(id); cb.style.setProperty('--v', v * 100 + '%'); cb.style.setProperty('--c', rnk(v)); return v; }, acik = q => !!q.o?.[0], gelis = sn => sn < 60 ? `${sn} saniye` : `${floor(sn / 60)} dk${sn % 60 ? ` ${sn % 60} sn` : ''}`;
  const dugAd = id => IS.B(id).s ? 'Siparişe bak' : 'Sipariş ver';
  const kisa = id => { const q = IS.B(id), s = q.s; return s ? s[1] > 0 ? `Sipariş yolda: ${tl(s[0])} mal, ${say(s[1])}` : `Kapıda ${tl(s[0])} mal bekliyor` : acik(q) ? 'Otomatik sipariş açık' : ''; }; // tek satırlık durum
  const gor_ = () => TEL()?.goruldu?.('siparis'); // bu ekrana bakarken gelen siparişin noktası simgede kalmasın
  KAR.kanca('kare', () => { if (C.touch() && TEL()?.acik) IS.sak = 0; }); // dokunmatikte telefon bütün ekranı kaplar: dükkân bildirimleri kaybolmasın, telefon kapanınca çıksın
  // ---------- dükkânın sipariş sayfası ----------
  const sayfa = (t, id) => {
    const L = el('div', 'li tek spw'), A = el('div', 'su'), B = el('div', 'su'); { const a = IS.B(id).a; t.ust(a, tl(KAR.para)).classList.toggle('spu', a.length > 13); } L.append(A, B); let ne = 'dolu', an = '', F = [], not = '', kor = 0; const erken = () => performance.now() < kor; /* sayfa yeni çizildiyse düğmelerin yeri değişti: yarım saniye basış sayılmaz */
    const mik = () => { const e = SP.en(id); if (!e) return 0; const n = ne === 'dolu' ? e : ne === 'yari' ? floor(e / 200) * 100 : ne; return min(e, max(SP.P.az, n)); };
    const sec_ = () => { const e = SP.en(id), y = floor(e / 200) * 100, S = e ? [['Rafı doldur', 'dolu', e]] : []; if (y >= SP.P.az) S.push(['Yarısı', 'yari', y]); for (const n of [1000, 2500, 5000, 10000, 20000]) if (n < e && S.length < 6 && n !== y) S.push([tl(n), n, 0]); return S; }; // miktar düğmeleri
    const iz = () => { const q = IS.B(id); return q ? [q.s ? q.s[1] > 0 ? 2 : 1 : 0, q.s ? '' : sec_().map(a => a[1]).join(), q.o?.join(), ne].join('|') : 'yok'; }; // değişince sayfa yeniden çizilir; yalnız sayı değişmişse yazılar yerinde yenilenir
    const kutu = (...a) => { const k = el('div', 'kt spk'); k.append(...a); return k; }, ikili = (b, s) => { const d = el('div'), x = el('b', '', b), y = el('small', '', s); d.append(x, y); d.b = x; d.s = y; return d; };
    const ciz = () => {
      const q = IS.B(id); an = iz(); F = []; if (!q) { A.textContent = B.textContent = ''; A.append(el('p', 'bos', 'Bu dükkân artık sende değil.')); return; } const kay = L.scrollTop; A.textContent = ''; B.textContent = '';
      { const r = ikili('', ''), cb = el('i', 'cb'); A.append(kutu(r, cb)); F.push(() => { const v = cubuk(cb, id); yz(r.b, v ? `Raf ${yuzde(v)} dolu` : 'Raf boş'); yz(r.s, IS.B(id).r ? kalan(id) : IS.B(id).s ? 'Mal gelince satış yeniden başlar' : 'Satış durdu'); }); }
      if (q.s) {
        const yol = q.s[1] > 0, b = el('b', 'bu'), s = el('small'), k = kutu(el('b', '', yol ? 'Sipariş yolda' : 'Mal kapıda bekliyor'), b, s); A.append(k); F.push(() => { const o = IS.B(id).s; if (!o) return; yz(b, o[1] > 0 ? say(o[1]) : tl(o[0])); yz(s, o[1] > 0 ? `${tl(o[0])} mal geliyor. Gelince kendiliğinden rafa girer.` : 'Raf dolu. Satış oldukça bu mal da rafa girer.'); });
      } else if (SP.en(id)) {
        const S = sec_(), KU = new Map();
        const c = el('div', 'iyc'); if (!S.some(a => a[1] === ne)) { ne = 'dolu'; an = iz(); } for (const [ad, k, n] of S) { const b = el('button', '', ad); b.type = 'button'; if (n) { const m = el('small', '', tl(n)); b.append(m); KU.set(k, m); } b.setAttribute('aria-pressed', ne === k); b.onclick = () => { if (erken()) return; snd.click(); ne = k; not = ''; ciz(); }; c.append(b); }
        const o = el('div', 'spo'), H = {}; for (const [k, ad, cl] of [['m', 'Mal'], ['n', 'Nakliye'], ['t', 'Toplam', 'f'], ['g', 'Geliş süresi']]) o.append(el('span', '', ad), H[k] = el('b', cl || '', '')); yz(H.g, gelis(SP.sure(id)));
        const ac = el('p'), v = tb('', 'sea', () => { if (erken()) return; const r = SP.ver(id, mik()); not = r.ok ? '' : r.neden; if (r.ok) { snd.ding(); ne = 'dolu'; } ciz(); kor = performance.now() + 450; }); A.append(kutu(el('b', '', 'Ne kadar mal gelsin'), c)); B.append(kutu(o, v, ac)); F.push(() => { const n = mik(), b = SP.bedel(n), ek = b - KAR.para; if (KU.size) for (const [, k, m] of sec_()) if (m && KU.has(k)) yz(KU.get(k), tl(m)); yz(H.m, tl(n)); yz(H.n, tl(SP.nak(n))); yz(H.t, tl(b)); yz(v, ek > 0 ? `${tl(ek)} eksik` : `Sipariş ver, ${tl(b)}`); v.disabled = ek > 0; yz(ac, ek <= 0 ? 'Parası cebinden çıkar. Malı kendin getirirsen nakliye ödemezsin.' : n > SP.P.az && KAR.para >= SP.bedel(SP.P.az) ? 'Paran bu kadarına yetmiyor. Daha az mal seç.' : `Paran yetmiyor.${IS.B(id).k ? ' Dükkânın kasasındaki parayı alabilirsin.' : ''}`); });
      } else A.append(kutu(ikili('Raf dolu', `${tl(SP.P.az)} yer açılınca sipariş verebilirsin.`)));
      if (not) B.append(el('p', 'iyg', not + '.'));
      { // otomatik sipariş
        const on = acik(q), es = q.o?.[1] || 0, d = ikili('Otomatik sipariş', on ? 'Açık' : 'Kapalı'), u = el('div', 'spa'), a = tb(on ? 'Kapat' : 'Aç', on ? '' : 'sea', () => { if (erken()) return; const r = SP.oto(id, !on); not = r.ok ? '' : r.neden; ciz(); }), c = el('div', 'iyc es'), k = el('small'); a.setAttribute('aria-label', on ? 'Otomatik siparişi kapat' : 'Otomatik siparişi aç'); u.append(d, a);
        for (const [i, ad] of [[1, 'Raf yarıya inince'], [0, 'Raf çeyreğe inince']]) { const b = el('button', '', ad); b.type = 'button'; b.setAttribute('aria-pressed', es === i); b.onclick = () => { if (erken()) return; snd.click(); SP.oto(id, on, i); ciz(); }; c.append(b); }
        B.append(kutu(u, c, k, el('p', '', `Raf azalınca dükkân kendisi sipariş verir. Parası yalnız bu dükkânın kasasından çıkar, cebine dokunmaz. Kasada para bırak. Nakliye yine yüzde\u00a0${round(SP.P.nak * 100)}.`)));
        F.push(() => { const o = IS.B(id), b = SP.bedel(floor(SP.bos(id, o) / 100) * 100), bek = on && !o.s && IS.raf(id) <= SP.esik(o) && o.k < b; yz(k, `Kasada ${tl(o.k)} var.${bek ? o.r > 0 ? ` Rafı doldurmak ${tl(b)}, satış biriksin diye bekliyor.` : ' Yetmiyor, bir kez kendin sipariş ver.' : ''}`); k.className = bek ? 'y' : ''; k.style.color = bek ? 'var(--sun)' : ''; });
      }
      for (const f of F) f(); L.scrollTop = kay;
    };
    ciz(); t.kare(() => { t.sag(tl(KAR.para)); gor_(); if (iz() !== an) { ciz(); kor = performance.now() + 450; } else for (const f of F) f(); }); return L;
  };
  // ---------- dükkânların listesi ----------
  const liste = t => {
    const L = el('div', 'li'), be = IS.benim; t.ust('Sipariş', tl(KAR.para)); t.kare(() => { t.sag(tl(KAR.para)); gor_(); }); if (!be.length) { L.append(el('p', 'bos', 'Dükkânın olunca malını buradan sipariş edersin.')); return L; }
    if (be.length > 1) { // tek onayla hepsi
      const k = el('div', 'kt spk'), b = el('b', '', 'Hepsinin rafını doldur'), s = el('small'), v = tb('', 'sea', x => emin(x, `Onayla, ${tl(SP.hepsiB())}`, () => { delete x.dataset.e; x.classList.remove('hot'); const r = SP.hepsi(); if (r.ok) snd.ding(); not = r.ok ? `${r.k} dükkâna ${tl(r.n)} mal yola çıktı.` : r.neden + '.'; notT = performance.now() + 6000; yaz(); })); let not = '', notT = 0; k.append(b, s, v); L.append(k);
      const yaz = () => { const n = SP.hepsiN(), top = SP.hepsiB(), ek = top - KAR.para; if (not && performance.now() > notT) not = ''; yz(s, not || (n ? `${SP.hepsiL().length} dükkâna ${tl(n)} mal, nakliye ${tl(top - n)}` : 'Bütün raflar dolu ya da siparişi yolda')); if (!v.dataset.e) { yz(v, !n ? 'Gerek yok' : ek > 0 ? `${tl(ek)} eksik` : `Hepsini doldur, ${tl(top)}`); v.disabled = !n || ek > 0; } else yz(v, `Onayla, ${tl(top)}`); }; yaz(); t.kare(yaz);
    }
    for (const id of be) {
      const k = el('button', 'spr'), u = el('div', 'iyu'), a = el('b', '', IS.B(id).a), e = el('em'), cb = el('i', 'cb'), s = el('small'); k.type = 'button'; k.onclick = () => { snd.click(); t.git('siparis', id); }; u.append(a, e); k.append(u, cb, s); L.append(k);
      const yaz = () => { const q = IS.B(id); if (!q) return; const v = cubuk(cb, id), n = SP.en(id); yz(e, q.s ? q.s[1] > 0 ? say(q.s[1]) : 'Kapıda' : ''); yz(s, `${v >= .995 && !q.s && !n ? 'Raf dolu' : v ? 'Raf ' + yuzde(v) : 'Raf boş'}${v >= .995 && !q.s && !n ? '' : '. '}${q.s ? q.s[1] > 0 ? `${tl(q.s[0])} mal yolda` : `${tl(q.s[0])} mal kapıda bekliyor` : n ? `${tl(n)} mal sığar` : v >= .995 ? '' : 'Yer açılınca sipariş verilir'}${acik(q) ? '. Otomatik açık' : ''}`); s.className = q.s ? 'y' : ''; }; yaz(); t.kare(yaz);
    }
    L.append(el('p', '', 'Bir dükkâna dokun, miktarını seç. Otomatik siparişi de orada açarsın.')); return L;
  };
  TEL()?.uygulama?.({ id: 'siparis', ad: 'Sipariş', renk: '#5468d4', ikon: IK, gor: () => IS.benim.length > 0, ac(t, o) { const id = IS.B(o) ? o : IS.B(sec) ? sec : null; sec = null; return id ? sayfa(t, id) : liste(t); } });
  return SP.ek = {
    git(id) { sec = id; if (C.mode() !== 'play') C.play(); TEL()?.ac('siparis'); },
    dug(t, id) { const b = tb('', '', () => t.git('siparis', id)), y = () => { if (IS.B(id)) yz(b, dugAd(id)); }; y(); t.kare(y); return b; }, // Dükkânlarım kartındaki düğme
    durum(t, id) { const s = el('small', 'spd'); const y = () => { if (!IS.B(id)) return; const v = kisa(id); yz(s, v); s.hidden = !v; }; y(); t.kare(y); return s; },
    kapi(id, G) { const d = el('div', 's'), x = el('div'), b = el('b', '', 'Sipariş'), s = el('small'); x.append(b, s); const v = btn('', '', () => this.git(id)); d.append(x, v); G.push(() => { if (!IS.B(id)) return; yz(v, dugAd(id)); yz(s, kisa(id) || 'Telefondan ver, mal rafa kendisi gelsin'); }); return d; }
  };
}
