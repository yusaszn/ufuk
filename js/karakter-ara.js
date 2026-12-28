/* KARAKTER ARAMALARI: serbest gezerken tanıdıklar telefonla arar, iş söyler. Saatçi Kenan soygunları kurar, galerici yeni gelen arabayı, Dayı sıradaki hikâye bölümünü haber verir.
   Arama ekranı js/arama.js: KAR.al('arama').npc({ ad, renk, sozler, kabul, red, evet, hayir, sure }). O modül yoksa bu dosya sessizce bekler.
   Kayıt: KAR.depo('arayan') = { v, k: 1 kapalı, t: serbest geçen süre sn, h: sıradaki aramanın süresi sn, l: son iki iş, n: kaç kez arandı }
   KAR.al('arayan'): ara(zorla) → true / false, ayar(0|1) */
import { DK } from './dukkan.js';
import { satilik, fiyat } from './fiyat.js';
import { SPECS } from './physics.js';
const { random, round, floor, min, max } = Math, D = document, sec = L => L[floor(random() * L.length)], tl = n => n.toLocaleString('tr') + ' ₺';
const ILK = 300, ARA = () => 720 + random() * 780, RED = () => 2700 + random() * 900; // ilk arama 5 dk, sonra 12-25 dk, hayır denince 45-60 dk
const USTA = { ad: 'Saatçi Kenan', renk: '#e5483a' }, GAL = { ad: 'Galerici Nevzat', renk: '#2f7fd6' }, DAYI = { ad: 'Dayı', renk: '#c98a2b' };
// işe göre konuşma; {o} ödül, {a} iş adı, {y} alt yazı
const SOZ = {
  banka: [['Kenan ben. Bankayı üç gündür izliyorum.', 'Kasa dairesi {o} dolu, nöbet değişimi de bizden yana.', 'Ekibini topla, ben yolu çizeyim.'], ['Selam, Kenan. Büyük iş hazır.', 'Banka bugün en sakin gününde. Ganimet {o}.', 'Tek başına da olur ama ekiple daha rahat.']],
  emanet: [['Kenan ben. Emanet deposunun saatini çözdüm.', 'Bekçi saat başı çay molasına çıkıyor. İçeride {o} var.', 'Var mısın?'], ['Alo, ben saatçi. Emanet işi olgunlaştı.', 'Ödül {o}. Sessiz girersen kimse duymaz.']],
  hazir: [['Kenan ben. Emanet işi için bir eksiğimiz var.', 'Önce şunu halledelim: {h}.', 'Kısa iş, parası da cebine.'], ['Selam, ben Kenan. Büyük işten önce hazırlık şart.', 'Sırada {h} var. Yapar mısın?']],
  kuyumcu: [['Kenan ben. Bizim caddedeki kuyumcu vitrini yeniledi.', 'Camlar kalın ama kapı eski. İçeride {o} mal var.', 'İlgilenir misin?']],
  zirh: [['Kenan ben. Para taşıyan araç yola çıktı.', 'Arka kapısı zayıf, içinde {o} para var.', 'Yakalarsan pay senin. Gidiyor musun?']],
  market: [['Kenan ben. Küçük ama hızlı bir iş var.', 'Marketin kasası bu saatte dolu, {o} para var.', 'Gir, al, çık. Olur mu?']],
  cete: [['Kenan ben. {y} yine para saydı.', 'Baskın yaparsan ganimet senin olur.', 'Yolu çizeyim mi?']],
  dugun: [['Kenan ben, bu kez iş temiz.', 'Bir düğün telaşı var, araba lazım, ekip lazım. Ödül {o}.', 'Yardım eder misin?']],
  is: [['Kenan ben. Sana göre bir iş buldum: {a}.', 'Ödül {o}. {y}.', 'Var mısın?']],
  galeri: [['Nevzat ben, galeriden. Elime temiz bir araba geçti.', '{a}. Fiyatı {o}, sana yakışır.', 'Gelip bir bakar mısın?'], ['Selam, ben Nevzat. {a} sorup duruyordun ya.', 'Galeride duruyor, {o}. Başkası almadan uğra.']],
  dayi: [['Yeğenim, benim. Kırlangıç için yeni bir iz var.', '{y} tarafına gel, yüz yüze konuşalım.'], ['Alo yeğenim. İşin bittiyse bana uğra.', '{y} tarafındayım, anlatacaklarım var.']]
};
export const AK = {
  KAR: null, C: null, tk: 0, son: 0,
  d() { return this.KAR.depo('arayan'); }, ayar(v) { if (v !== undefined) { this.d().k = v ? 0 : 1; this.KAR.kaydet(); } return this.d().k ? 0 : 1; },
  serbest() { const { KAR, C } = this, I = KAR.isl; return C.mode() === 'play' && !C.race.on && !KAR.icSahne && !KAR.ev?.ic && !KAR.ortak?.R && !KAR.ortak?.sonK && !(KAR.aranma?.S?.y > 0) && !KAR.al('telefon')?.acik && !(I ? I.dolu() : KAR.mesgul()) && !D.body.classList.contains('foto'); },
  // teklifler: [{ k, w ağırlık, kim, soz, o, a, y, h, evet }]
  teklif() {
    const { KAR, C } = this, L = [], I = KAR.isl; for (const q of I?.satirlar() || []) {
      if (q.bek > 0) continue; const e = q.hz.find(h => !h.ok && h.kal <= 0); if (q.eksik) { if (e) L.push({ k: 'hazir', w: 2, kim: USTA, h: e.ad.replace(/^Hazırlık:?\s*/, ''), o: tl(e.d.odul || 0), a: q.ad, y: q.alt, evet: () => this.gitya(null, () => I.lobi(e.d)) }); continue; } if (q.neden) continue;
      const od = typeof q.odul === 'number' ? tl(q.odul) : / - /.test(q.odul) ? q.odul.split(' - ').pop() + ' kadar' : String(q.odul || 'iyi para'), t = /zirh|zırh/i.test(q.tur + q.ad) ? 'zirh' : /kuyum/i.test(q.tur + q.ad) ? 'kuyumcu' : /market|bakkal/i.test(q.tur + q.ad) ? 'market' : SOZ[q.tur] ? q.tur : 'is'; L.push({ k: t === 'is' ? q.k : t, w: t === 'banka' ? 5 : t === 'cete' || t === 'dugun' ? 1.5 : 3, kim: USTA, o: od, a: q.ad, y: t === 'cete' ? q.alt.split(',')[0] : q.alt, evet: () => q.k.startsWith('sk:') ? q.basla(() => { }) : this.gitya(q, () => q.basla(() => { })) });
    }
    const b = KAR.hik?.sira?.(); if (b) L.push({ k: 'dayi', w: 3, kim: DAYI, a: b.ad, y: b.yer, o: '', evet: () => KAR.hik.rota() });
    try { const g = DK.en_yakin('galeri'), p = KAR.para, A = satilik().filter(i => !KAR.var(i) && fiyat(i) <= p && SPECS[i]).slice(-6), id = sec(A); if (g && id) L.push({ k: 'galeri', w: 1.5, kim: GAL, a: SPECS[id].name, o: tl(fiyat(id)), y: '', evet: () => { DK.rota(g.d); C.toast('Yol çizildi: ' + g.d.ad, 2.6); } }); } catch { }
    return L;
  },
  // kabul: yürüyen ya da duran oyuncuya ekip ekranı, süren oyuncuya yol
  gitya(q, ac) { const { C } = this, I = this.KAR.isl, y = C.yaya?.()?.on, dur = y || C.P.speed < 2; if (q?.yer) I.yol(q); if (ac && dur) setTimeout(() => { if (C.mode() === 'play' && this.serbest()) ac(); }, 700); else if (!q?.yer) C.toast('Durunca telefonda Soygunlar uygulamasını aç', 4); else setTimeout(() => C.toast('Varınca telefonda Soygunlar uygulamasını aç', 3.4), 2800); },
  ara(zorla, tur) {
    const { KAR } = this, A = KAR.al('arama'), d = this.d(); KAR.isl?.yukle(); if (!A?.npc || A.mesgul) return false; let L = this.teklif(); if (tur) L = L.filter(q => q.k === tur); if (!L.length) return false; const eski = d.l || []; let U = L.filter(q => !eski.includes(q.k)); if (!U.length) U = L.filter(q => q.k !== eski[0]); if (!U.length) { if (!zorla) return false; U = L; }
    let r = random() * U.reduce((a, q) => a + q.w, 0), t = U[0]; for (const q of U) if ((r -= q.w) <= 0) { t = q; break; } const S = sec(SOZ[t.k] || SOZ.is).map(s => s.replace(/\{(\w)\}/g, (_, k) => t[k] || '').replace(/\s+\./g, '.').replace(/\.\s*\.$/, '.')); let bit = 0;
    const ok = A.npc({ ad: t.kim.ad, renk: t.kim.renk, sozler: S, kabul: t.k === 'galeri' || t.k === 'dayi' ? 'Geliyorum' : 'Varım', red: 'Şimdi olmaz', sure: 20, evet: () => { if (bit++) return; try { t.evet(); } catch (e) { console.error('karakter araması', e); } }, hayir: ne => { if (bit++ || ne && ne !== 'red' && ne !== 'hayir') return; /* yalnız hayır denince uzun ara verilir, cevapsız çağrı sayılmaz */ const e = this.d(); e.h = round(RED()); e.t = 0; KAR.kaydet(); } }); if (ok === false) return false;
    d.t = 0; d.h = round(ARA()); d.l = [t.k, ...eski].slice(0, 2); d.n = min(9999, (d.n || 0) + 1); KAR.kaydet(); return true;
  },
  kare(dt) { if ((this.tk += dt) < 1) return; const s = this.tk; this.tk = 0; const d = this.d(); if (d.k || !this.KAR.al('arama')?.npc) return; if (!this.serbest() || this.KAR.al('arama').mesgul) { this.son = 0; return; } d.t = (d.t || 0) + min(s, 2); if ((this.son += s) < 25) return; /* işten yeni çıkana hemen telefon gelmez */ if (d.t < (d.h || ILK)) { if (d.t > (d.h || ILK) - 30) this.KAR.isl?.yukle(); return; } if (!this.ara()) d.t = max(0, (d.h || ILK) - 60); }
};
export default (KAR, C) => {
  if (!C.W?.izmit) return; AK.KAR = KAR; AK.C = C; KAR.koy('arayan', AK); const sy = (v, b) => Number.isFinite(v) ? max(0, min(b, floor(v))) : 0;
  KAR.depo('arayan', o => ({ v: 1, k: o.k ? 1 : 0, t: sy(o.t, 7200), h: sy(o.h, 7200), l: (Array.isArray(o.l) ? o.l : []).filter(x => typeof x === 'string' && /^[\w:.-]{2,40}$/.test(x)).slice(0, 2), n: sy(o.n, 9999) }));
  KAR.kanca('kare', dt => AK.kare(dt));
  const S = D.getElementById('set'), y = D.getElementById('sHs')?.closest('label') || D.getElementById('sR')?.closest('label'); if (S) { const l = C.el('label', 'set'), q = C.el('select'); q.id = 'sKa'; ['Açık', 'Kapalı'].forEach((a, i) => { const o = C.el('option', '', a); o.value = i ? 0 : 1; q.append(o); }); l.append(C.el('span', '', 'Karakterler arasın'), q); y ? y.before(l) : S.append(l); const oku = () => { q.value = AK.ayar(); }; new MutationObserver(oku).observe(S, { attributes: true, attributeFilter: ['hidden'] }); q.onchange = () => AK.ayar(+q.value); }
  (KAR.DENE ||= []).push({ bolum: 'Telefon', ad: 'Karakter araması', f: () => { if (C.mode() !== 'play') C.play(); setTimeout(() => { if (!AK.ara(1)) C.toast('Şu an arayan yok', 3); }, 400); } });
};
