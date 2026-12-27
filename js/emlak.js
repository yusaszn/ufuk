/* EMLAK: telefonda satılık ev ve dükkân ilanları. kariyer.js açılışta yükler (MODUL listesi). Satın alma yine kapıda olur; "Yol tarifi" oraya götürür, kapıdaki ekran ilandaki kat ve büyüklükle açılır.
   Haritada satılabilir bina çok (68 bin yapı); ilanlar bina numarasından türetilir, herkeste aynıdır, telefon açıkken karede en çok 4 ms hesaplanır. */
import { KAR } from './kariyer.js';
import { EV, TIP, KATAD, ENCOK } from './ev.js';
import { IS, TUR, KAT } from './isyeri.js';
import { DK } from './dukkan.js';
import { tl } from './fiyat.js';
const { max, min, round, floor, hypot } = Math, ORAN = .05, SAYFA = 12, AZ = 2;
const HS = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const uzakYaz = m => m < 995 ? `${max(10, round(m / 10) * 10)} m` : (m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',') + ' km', sadeSemt = s => (s || 'İzmit').replace(/ (Merkez|Mah\.)$/, '');
const IK = '<path d="M12 3 2.500 11h2.700v9h5.300v-5.500h3V20h5.300v-9h2.700zM17 3.500h2.500v3.700L17 5.100z"/>';
const CSS = `#tlf .emsek,#tlf .emf{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}#tlf .emf{grid-auto-columns:auto}#tlf .emsek button,#tlf .emf button{min-height:44px;padding:4px 6px;border-radius:12px;background:#262d38;color:#fff;font:700 18px/1.05 var(--cond);border:2px solid transparent}#tlf .emf button{font-size:16.5px;padding:4px 5px}#tlf .emsek button[aria-pressed=true],#tlf .emf button[aria-pressed=true]{border-color:var(--sea);background:rgba(34,205,182,.2)}#tlf .emy{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:46px;padding:6px 14px;border-radius:12px;background:#262d38;color:#fff;font:700 18px/1.1 var(--cond);text-align:left;width:100%}#tlf .emy small{font:600 15px/1 var(--cond);color:var(--mute)}
#tlf .emk{display:grid;grid-template-columns:92px minmax(0,1fr);gap:0 12px;align-items:center;background:#1e242d;border-radius:16px;padding:8px 12px 8px 8px;color:#fff;text-align:left;width:100%}#tlf .emk svg{width:92px;height:92px;border-radius:11px;display:block}#tlf .emk em{display:block;font:italic 800 24px/1 var(--cond);color:var(--sun)}#tlf .emk em.az{color:#e8edf2}#tlf .emk b{display:block;font:700 18px/1.15 var(--cond);margin-top:5px}#tlf .emk small{display:block;font:600 15px/1.25 var(--cond);color:var(--mute);margin-top:2px}#tlf .emk u,#tlf .emd u{display:inline-block;text-decoration:none;font:700 14px/1 var(--cond);padding:4px 7px;border-radius:7px;background:#17606e;color:#d5f6ff;margin:5px 5px 0 0}#tlf .emk u.s,#tlf .emd u.s{background:#1c6f4c;color:#d8ffe9}
#tlf .emd svg{width:100%;height:auto;border-radius:16px;display:block}#tlf .emo{display:grid;grid-template-columns:auto 1fr;gap:7px 14px;font:600 17px/1.2 var(--cond)}#tlf .emo span{color:var(--mute)}#tlf .emo b{text-align:right;font-weight:700}#tlf .emo b.f{font:italic 800 25px/1 var(--cond);color:var(--sun)}#tlf .emz{display:grid;gap:7px}@media(orientation:landscape) and (max-height:520px){#tlf .emz{grid-template-columns:1fr 1.15fr 1fr}#tlf .emsek button,#tlf .emf button,#tlf .emy{min-height:40px}#tlf .li.emw{display:grid;grid-template-columns:minmax(0,40%) minmax(0,1fr);align-content:start;align-items:start;gap:9px 14px}#tlf .li.emw>*{grid-column:2}#tlf .li.emw>.emd{grid-column:1;grid-row:1/span 3}}#tlf .emt{text-align:center;padding:10px 4px;color:var(--mute);font:600 16px/1.25 var(--cond)}`;

// ---------- resimler (küçük çizim, dosya yok) ----------
const DUV = ['#d9c7a6', '#c9d2d6', '#d8a98c', '#b9c9b0', '#e4dcc8', '#c4b2c0', '#d6bf78', '#aebfd0'], R = (x, y, w, h, c, e = '') => `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+w.toFixed(1)}" height="${+h.toFixed(1)}" fill="${c}"${e}/>`, P = (d, c) => `<path d="${d}" fill="${c}"/>`;
const cerceve = (g, w, h, ic) => `<svg viewBox="${g ? '0 0 320 170' : '0 0 170 170'}" aria-hidden="true">${ic}</svg>`;
function evCiz(q, t, kat, genis) {
  const W = genis ? 320 : 170, o = W / 2, s = HS(q.i, 31), c = DUV[floor(s * DUV.length)], dz = q.deniz && EV.manzara(q, kat); let g = R(0, 0, W, 170, '#8fc3e8') + R(0, 0, W, 60, '#7ab5e2', ' opacity=".6"') + `<circle cx="${W - 34}" cy="30" r="13" fill="#ffe08a"/>`;
  g += dz ? R(0, 104, W, 40, '#2f86b8') + R(0, 108, W, 2, '#8fd0ee') + R(0, 122, W * .5, 2, '#6fb9dd') : P(`M0 128 L${W * .2} 96 L${W * .42} 122 L${W * .7} 90 L${W} 120 V140 H0z`, '#7fae83'); g += R(0, 138, W, 32, '#6f9a5c') + R(0, 156, W, 14, '#50565f');
  const agac = (x, y, k) => R(x - 2 * k, y - 10 * k, 4 * k, 14 * k, '#6b4c33') + `<circle cx="${x}" cy="${y - 20 * k}" r="${13 * k}" fill="#3f7d46"/><circle cx="${x + 5 * k}" cy="${y - 24 * k}" r="${8 * k}" fill="#569a58"/>`;
  if (t === 3) { const a = o - 46, n = max(1, min(2, q.lv)), y = 152 - n * 32; g += agac(o - 66, 150, 1) + R(a, y, 92, n * 32, c) + P(`M${a - 9} ${y + 1} L${o} ${y - 32} L${a + 101} ${y + 1}z`, '#a8483a') + R(a + 62, y - 28, 9, 20, '#8d5b4a'); for (let k = 0; k < n; k++) for (const x of [10, 62]) g += R(a + x, y + 8 + k * 32, 20, 15, '#ffd873') + R(a + x + 9, y + 8 + k * 32, 2, 15, c); g += R(o - 8, 128, 16, 24, '#6a4630') + agac(o + 64, 152, .75); return cerceve(genis, W, 170, g); }
  const lv = max(2, min(15, q.lv)), kh = min(17, 122 / lv), h = lv * kh, w = lv > 7 ? 74 : 92, a = o - w / 2, y = 154 - h, d = min(5, max(3, round(w / 20))), ka = min(lv - 1, kat); g += agac(a - 18, 152, .8) + R(a, y, w, h, c) + R(a - 3, y - 4, w + 6, 5, '#7d838c') + R(a + w * .62, y - 12, 14, 9, '#9aa1aa');
  for (let k = 0; k < lv; k++) { const yy = 154 - (k + 1) * kh, sec = k === ka; if (sec) g += R(a - 4, yy + .5, w + 8, kh - 1, '#22cdb6'); if (!k && lv > 2) { g += R(a + 4, yy + 2, w - 8, kh - 3, '#39424e'); g += R(o - 6, yy + 1, 12, kh - 1, '#a9743f'); if (!sec) continue; } for (let i = 0; i < d; i++) g += R(a + (i + .5) * w / d - w / d * .3, yy + kh * .24, w / d * .6, kh * .52, sec ? '#fff0b8' : HS(q.i, k * 7 + i) < .3 ? '#ffd873' : '#4d6a85'); if (!sec && k) g += R(a, yy + kh - 1.2, w, 1.2, '#00000022'); }
  return cerceve(genis, W, 170, g + agac(a + w + 17, 153, .65));
}
function dukCiz(y, genis) {
  const W = genis ? 320 : 170, w = [92, 116, 140][y.boy], a = W / 2 - w / 2, r = { telefon: '#2f7dff', market: '#2ea35a', giyim: '#b0487e', kafe: '#c07a2c' }[y.tur] || '#2f7dff'; let g = R(0, 0, W, 170, '#cdb79a') + R(0, 0, W, 52, '#bfa786'); for (let x = 14; x < W - 20; x += 38) g += R(x, 14, 20, 26, '#5b748c') + R(x, 14, 20, 3, '#e9dfcf'); g += R(0, 150, W, 20, '#8a8f96') + R(a, 58, w, 94, '#20252d') + R(a, 58, w, 24, r) + `<text x="${W / 2}" y="76" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="15" fill="#fff">${TUR[y.tur].ad.split(' ')[0].toLocaleUpperCase('tr')}</text>`;
  g += R(a + 5, 86, w - 36, 60, '#ffe9bd') + R(a + w - 27, 86, 21, 66, '#8fb3c9'); for (let j = 0; j < 2; j++) { const yy = 112 + j * 24, n = floor((w - 44) / 13); g += R(a + 8, yy, w - 42, 2.5, '#8d6a43'); for (let i = 0; i < n; i++) { const x = a + 10 + i * 13, k = ['#e5484d', '#2f7de0', '#ffb540', '#22a06b', '#7d59c9'][(i * 3 + j * 2) % 5]; g += y.tur === 'telefon' ? R(x, yy - 14, 8, 14, '#15181e') + R(x + 1, yy - 13, 6, 11, k) : y.tur === 'giyim' ? P(`M${x} ${yy - 15} l3 -2 h4 l3 2 -2 4 h-1 v10 h-5 v-10 h-1z`, k) : y.tur === 'kafe' ? P(`M${x} ${yy - 9} h8 v5 q0 4 -4 4 t-4 -4z`, '#fff') + R(x + 1, yy - 9, 6, 2, '#6b3f22') : R(x, yy - 11, 9, 11, k); } }
  g += `<g transform="rotate(-5 ${W / 2 - 12} 130)">` + R(W / 2 - 48, 118, 72, 21, '#ffd400') + `<text x="${W / 2 - 12}" y="134" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="15" fill="#1a1a1a">SATILIK</text></g>`; return cerceve(genis, W, 170, g);
}

export default function (_, C) {
  const T = KAR.al('telefon'), E = KAR.ev; if (!T?.uygulama || !E || !C) return; const { el, snd } = C, st = el('style'); st.textContent = CSS; document.head.append(st);
  const ben = () => C.yaya()?.on ? C.yaya().pos : C.P.pos, W = () => E.W, S = { sek: 'ev', semt: '', tip: -1, para: 0, deniz: 0 }; let HV = null, SM = null, hedefEv = null;
  const dug = (y, cl, f, yok) => { const b = el('button', cl, y); b.type = 'button'; b.disabled = !!yok; b.onclick = () => { snd.click(); f(b); }; return b; };
  // havuz: binaların yirmide biri. Semt adları ilk gerektiğinde çıkar (~20 ms)
  const havuz = () => { if (HV) return HV; const w = W(); HV = []; for (let i = 0; i < w.B.length; i++) { const B = w.B[i]; if (B && !B.gone && B.area > 43 && B.area < 2600 && HS(i, 913) < ORAN) HV.push(i); } return HV; };
  const semtler = () => { if (SM) return SM; const w = W(); SM = new Map(); for (const i of havuz()) { const s = sadeSemt(w.yer(w.B[i].x, w.B[i].z)?.mah); if (!SM.has(s)) SM.set(s, []); SM.get(s).push(i); } return SM; };
  // binadan ilan: süzgece uyan ilk kat ve büyüklük
  const ilan = i => {
    const q = E.bilgi(i); if (!q || E.L.some(h => h.b === q.k)) return null; const tp = S.tip < 0 ? q.tipler : q.tipler.filter(t => t === S.tip); if (!tp.length) return null;
    for (let d = 0; d < 4; d++) { const t = tp[floor(HS(i, 51 + d) * tp.length)], kat = d === 3 && S.deniz ? q.katlar.at(-1) : q.katlar[floor(HS(i, 71 + d) * q.katlar.length)]; if (S.deniz && !E.manzara(q, kat)) continue; const f = E.fiyat(q, kat, t); if (!f || S.para && f > KAR.para) continue; return { i, q, t, kat, f }; } return null;
  };
  const mt = (x, z) => { const p = ben(); return hypot(x - p.x, z - p.z); }, evAd = o => o.t === 3 ? 'Müstakil ev' : `${TIP[o.t].ad}, ${KATAD(o.kat).toLocaleLowerCase('tr')}`;
  const git = (ad, f) => { T.kapat(); f(); C.toast(`Yol tarifi: ${ad}`, 2.6); };
  const kart = (resim, f, ad, alt, U, ac) => { const b = dug('', 'emk', ac), d = el('div'); b.innerHTML = resim; d.append(el('em', KAR.para < f ? 'az' : '', tl(f)), el('b', '', ad), el('small', '', alt)); for (const [y, c] of U) d.append(el('u', c || '', y)); b.append(d); return b; };
  const evKart = (t, o) => kart(evCiz(o.q, o.t, o.kat), o.f, evAd(o), `${o.q.semt}, ${uzakYaz(mt(o.q.x, o.q.z))}`, E.manzara(o.q, o.kat) ? [['Deniz görür']] : [], () => t.git('emlakev', { i: o.i, t: o.t, kat: o.kat }));
  const evler = (t, L) => {
    const F = el('div', 'tm emz'), d = (o, k, v) => { const b = dug(o, '', () => { S[k] = S[k] === v ? (k === 'tip' ? -1 : 0) : v; for (const x of F.querySelectorAll('[data-k]')) x.setAttribute('aria-pressed', S[x.dataset.k] === +x.dataset.v); basla(); }); b.dataset.k = k; b.dataset.v = v; b.setAttribute('aria-pressed', S[k] === v); return b; };
    const y = dug('', 'emy', () => t.git('emlaksemt')); const ya = el('span'); y.append(ya, el('small', '', 'Semt seç')); let sm = null; const a = el('div', 'emf'), b = el('div', 'emf'); a.append(...TIP.map((q, i) => d(i === 3 ? 'Müstakil' : q.k, 'tip', i))); b.append(d('Param yeten', 'para', 1), d('Deniz gören', 'deniz', 1)); F.append(y, a, b); L.append(F);
    const Q = el('div'), N = el('div', 'emt tm'); Q.style.display = 'contents'; L.append(Q, N); let A = [], n = 0, hed = SAYFA, G = [], bit = 0;
    const son = () => { bit = 1; if (S.semt) { G.sort((p, q) => p.f - q.f); Q.textContent = ''; for (const o of G) Q.append(evKart(t, o)); } N.textContent = ''; if (n < A.length) N.append(dug('Daha fazla göster', 'btn', () => { hed += SAYFA; bit = 0; N.textContent = 'Aranıyor'; })); else N.textContent = G.length ? S.semt ? `${S.semt}: ${G.length} ilan` : 'Hepsi bu kadar' : 'Bu seçime uyan ev çıkmadı. Başka semt ya da büyüklük dene.'; };
    const basla = () => { const w = W(); sm = S.semt; ya.textContent = sm || 'Bana yakın evler'; L.scrollTop = 0; A = S.semt ? semtler().get(S.semt) || [] : havuz().map(i => [i, mt(w.B[i].x, w.B[i].z)]).sort((p, q) => p[1] - q[1]).map(p => p[0]); n = 0; hed = S.semt ? 1e9 : SAYFA; G = []; bit = 0; Q.textContent = ''; N.textContent = 'Aranıyor'; };
    basla(); t.kare(() => { if (sm !== S.semt) basla(); if (bit) return; const s = performance.now() + 4; while (n < A.length && G.length < hed && performance.now() < s) { const o = ilan(A[n++]); if (o) { G.push(o); if (!S.semt) Q.append(evKart(t, o)); } } if (n >= A.length || G.length >= hed) son(); });
  };
  const dukAd = y => y.ad || `${TUR[y.tur].ad}, ${y.semt}`;
  const dukkanlar = (t, L) => {
    const H = IS.YERLER.filter(y => !IS.B(y.id)).sort((a, b) => IS.fiyat(a.id) - IS.fiyat(b.id)); if (!H.length) L.append(el('p', 'bos', 'Bütün dükkânlar senin.'));
    for (const y of H) L.append(kart(dukCiz(y), IS.fiyat(y.id), dukAd(y), `${y.ad ? y.semt + ', ' : ''}${IS.boy(y.id).ad.toLocaleLowerCase('tr')}, ${uzakYaz(mt(y.x, y.z))}`, [[`Dakikada ${tl(IS.taban(y.id) * 60)}`, 's']], () => t.git('emlakduk', y.id)));
  };
  const oz = (L, A) => { const k = el('div', 'kt emo'); for (const [a, b, c] of A) k.append(el('span', '', a), el('b', c || '', b)); L.append(k); };
  T.uygulama({ id: 'emlak', ad: 'Emlak', renk: '#1f9a63', ikon: IK, ac(t) {
    t.ust('Emlak', tl(KAR.para)); t.kare(() => t.sag(tl(KAR.para))); const L = el('div', 'li'), s = el('div', 'emsek tm'), g = el('div'); g.style.display = 'contents'; const B = [['ev', 'Evler'], ['duk', 'Dükkânlar']].map(([k, ad]) => { const b = dug(ad, '', () => { if (S.sek === k) return; S.sek = k; t.yenile(); }); b.setAttribute('aria-pressed', S.sek === k); return b; }); s.append(...B); L.append(s); (S.sek === 'ev' ? evler : dukkanlar)(t, L); return L;
  } });
  T.uygulama({ id: 'emlaksemt', ad: 'Semtler', gor: () => false, ac(t) {
    t.ust('Semt seç'); const L = el('div', 'li'), M = semtler(), sec = s => { S.semt = s; t.geri(); }, p = ben(), w = W(), yk = s => { let m = 1e9; for (const i of M.get(s)) m = min(m, hypot(w.B[i].x - p.x, w.B[i].z - p.z)); return m; }; const y = dug('', 'emy', () => sec('')); y.append(el('span', '', 'Bana yakın evler')); L.append(y);
    for (const s of [...M.keys()].filter(s => M.get(s).length > AZ).sort((a, b) => a.localeCompare(b, 'tr'))) { const b = dug('', 'emy', () => sec(s)); b.append(el('span', '', s), el('small', '', uzakYaz(yk(s)))); L.append(b); } return L;
  } });
  T.uygulama({ id: 'emlakev', ad: 'Ev', gor: () => false, ac(t, o) {
    const q = o && E.bilgi(o.i); if (!q) { t.ust('Ev'); return el('p', 'bos', 'Bu ilan kalkmış.'); } const f = E.fiyat(q, o.kat, o.t), Y = E.yerlesim(q, o.t, o.kat), m = E.manzara(q, o.kat), K = q.kiyi.d; t.ust(o.t === 3 ? 'Müstakil ev' : TIP[o.t].ad, ''); const L = el('div', 'li tek emw'), d = el('div', 'emd'); d.innerHTML = evCiz(q, o.t, o.kat, 1); L.append(d);
    oz(L, [['Fiyat', tl(f), 'f'], ['Paran', KAR.para < f ? `${tl(f - KAR.para)} eksik` : tl(KAR.para)], ['Adres', EV.adres(q)], ...(o.t === 3 ? [] : [['Kat', `${KATAD(o.kat)}, bina ${q.lv} katlı`]]), ['Alan', `${Y.m2} m²`], ['Manzara', m ? 'Deniz' : 'Şehir'], ['Denize', K < 950 ? uzakYaz(K) : K < 2600 ? uzakYaz(K) : 'Uzak'], ['Sana uzaklığı', uzakYaz(mt(q.x, q.z))]]);
    L.append(dug('Yol tarifi', 'btn sea', () => { hedefEv = { k: q.k, t: o.t, kat: o.kat }; git(q.ad, () => C.hedef(q.x, q.z, 'Satılık ev')); })); L.append(el('p', '', E.L.length >= ENCOK ? `En çok ${ENCOK} evin olabilir. Yeni ev için birini sat.` : 'Satın almak için binanın kapısındaki yuvarlağa yürü. Aynı binada başka kat ve büyüklük de seçebilirsin.')); return L;
  } });
  T.uygulama({ id: 'emlakduk', ad: 'Dükkân', gor: () => false, ac(t, id) {
    const y = IS.Y(id); if (!y || IS.B(id)) { t.ust('Dükkân'); return el('p', 'bos', y ? 'Bu dükkân artık senin.' : 'Bu ilan kalkmış.'); } const f = IS.fiyat(id), b = IS.boy(id); t.ust(y.ad || TUR[y.tur].ad, ''); const L = el('div', 'li tek emw'), d = el('div', 'emd'); d.innerHTML = dukCiz(y, 1); L.append(d);
    oz(L, [['Fiyat', tl(f), 'f'], ['Paran', KAR.para < f ? `${tl(f - KAR.para)} eksik` : tl(KAR.para)], ['Yer', y.yer || y.semt], ['Büyüklük', b.ad], ['Raflar', `${tl(b.raf)} mal alır`], ['Dolu raf', `${tl(b.raf * KAT)} satar`], ['Kazancı', `Dakikada ${tl(IS.taban(id) * 60)}`], ['Sana uzaklığı', uzakYaz(mt(y.x, y.z))]]);
    L.append(dug('Yol tarifi', 'btn sea', () => git(dukAd(y), () => DK.rota(id)))); L.append(el('p', '', 'Satın almak için dükkânın kapısına git. Personel ve reklam kazancı artırır.')); return L;
  } });
  // kapıya gelince satın alma ekranı ilandaki kat ve büyüklükle açılsın
  const eski = E.sec; E.sec = function (y) { const h = hedefEv; if (h && y && h.k === y.k && !this.L.some(q => q.b === y.k) && !this.ortak(y.k).length) { hedefEv = null; KAR.ac('evp', { ne: 'al', ...h }); return this.ekran(); } return eski.call(this, y); };
  KAR.koy?.('emlak', { S, havuz, semtler, ilan, get hedef() { return hedefEv; } });
}
