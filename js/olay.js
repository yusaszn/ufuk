/* CANLI DÜNYA: sokak olayları, insan tepkileri, araba radyosu, sinema kamerası. Bu dosya küçüktür; ağır parçalar ilk gerektiğinde yüklenir.
     KAR.olay = { tus, bas(), mini(pt), harita(dot), dene(tur), kisi }      tus / bas main.js'teki E düğmesine bağlıdır, başka her şey ondan önce gelir
     olay-sokak.js olaylar      olay-tepki.js yayaların tepkisi      radyo.js istasyonlar ve haber bandı      sinema.js otomatik açılar ve fotoğraf süzgeçleri
   Kayıt: SV.olay 0 kapalı, SV.olN { tür: kaç kez }. KAR.yay('olay', { tur, son: 'iyi' | 'kayip', yazi }) radyo haberlerine gider.
   Kural: iş, görev, yarış, çete, iç mekân ve helikopter sırasında olay başlamaz; başlamışsa sessizce çekilir. */
const $ = id => document.getElementById(id), { hypot, max, random: R01 } = Math, ara = (a, b) => a + R01() * (b - a);
const KISI = ['kapkac', 'kapkac', 'kedi', 'kedi', 'yolda', 'dugun'], ARABA = ['yolda', 'yolda', 'dugun', 'dugun', 'kapkac', 'kedi'];
let KAR, C, TP = null, tpY = 0, tpT = 5, RD = null, ekY = 0, ekT = 3, S = null, yuk = null, akt = null, tur = '', t = 0, bek = 80, tik = 0, isikT = 40, son = [], dn = 0;
const acik = () => C.SV.olay !== 0;
export const engel = () => { const y = C.yaya(); return C.mode() !== 'play' ? 'menü' : C.race.on ? 'yarış' : KAR.mesgul() || C.ms()?.on || C.gorev()?.on ? 'iş' : KAR.cete?.on || KAR.sokak?.J || KAR.al?.('soygun')?.on ? 'çete' : KAR.disko?.ic || KAR.salon?.ic || KAR.ev?.ic || C.panel() ? 'iç' : C.FR()?.on || C.heli?.ic || KAR.al?.('heli')?.ic || y?.yl ? 'başka' : (KAR.aranma?.y || 0) > 0 ? 'aranma' : document.body.classList.contains('foto') ? 'foto' : ''; };
const yukle = () => yuk ||= import('./olay-sokak.js').then(m => m.kur(C, OL)).then(x => { S = x; }, e => { console.warn('sokak olayları', e?.message); yuk = null; bek = 300; });
function bitir() { const o = akt; if (!o) return; akt = null; try { o.sil(); } catch (e) { console.warn('olay', e?.message); } bek = o.alindi ? ara(110, 200) : ara(70, 150); if (o.gorul) { son.push(tur); if (son.length > 2) son.shift(); } }
function baslat(k) { try { const o = S[k].sec(); if (o) { akt = o; tur = k; } return !!o; } catch (e) { console.warn('olay ' + k, e); akt = null; return false; } }
const OL = {
  kisi: 0,
  get akt() { return akt; }, get tur() { return akt ? tur : ''; },
  get tus() { return akt && !engel() ? akt.tus : null; },
  bas() { if (!akt || engel() || !akt.tus) return false; akt.bas(); return true; },
  mini(pt) { if (akt?.gorul) pt(akt.x, akt.z, akt.renk, akt.gen || 11); },
  harita(dot) { if (akt?.gorul) dot(akt.x, akt.z, akt.renk, akt.gen ? 15 : 8, akt.ad, 1); },
  odul(o, n, yazi, xp) { KAR.kazan(n, 'Sokak'); C.addXP(xp); C.toast(`${yazi}, +${n.toLocaleString('tr')} ₺`, 4.2); C.snd.ding(); this.sonuc(o, 'iyi', yazi); },
  sonuc(o, sn, yazi = '') { const N = C.SV.olN ||= {}; if (sn === 'iyi') { N[tur] = (N[tur] || 0) + 1; C.save(); } KAR.yay('olay', { tur, son: sn, yazi, isim: o.isim }); },
  dene(k) { bitir(); bek = 1e9; dn = 0; const g = async () => { await yukle(); for (let i = 0; i < 30 && !akt; i++) { if (S && !baslat(k)) await new Promise(r => setTimeout(r, 400)); } bek = 200; if (!akt) C.toast('Buraya uygun yer yok, biraz ilerle', 2.6); return akt ? k : ''; }; return g(); },
  bitir, engel,
  tepkiKare(dt) { // yayaların tepkisi: halk yüklendikten birkaç saniye sonra gelir
    if (TP) { TP.kare(dt); return; } if (tpY || !acik() || !C.halk()?.yk || !C.halk().L.length || (tpT -= dt) > 0) return; tpY = 1; import('./olay-tepki.js').then(m => { TP = m.kur(C, OL, KAR); }).catch(e => console.warn('tepki', e?.message));
  },
  ekKare(dt) { // radyo ve sinema: oyuna girildikten birkaç saniye sonra
    if (RD) { RD.kare(dt); KAR.sinema?.kare(dt); return; } if (ekY || (ekT -= dt) > 0) return; ekY = 1; import('./sinema.js').then(m => m.kur(KAR, C)).catch(e => console.warn('sinema', e?.message)); import('./radyo.js').then(m => { RD = m.kur(KAR, C); }).catch(e => console.warn('radyo', e?.message));
  },
  kare(dt) {
    if (akt) { const e = engel(); if (e && e !== 'menü') { dn += dt; if (dn > (e === 'iç' || e === 'foto' ? 25 : .5)) { if (akt.alindi && akt.hal < 4) C.toast('Sokak olayı yarım kaldı', 2); bitir(); } else if (e === 'iç') return; } else dn = 0; if (akt) { if (e === 'menü') return; try { akt.kare(dt); } catch (x) { console.warn('olay ' + tur, x); akt.bitti = 1; } if (akt.bitti || !acik()) bitir(); } return; }
    if (!acik() || !C.W.izmit || engel()) return; bek -= dt; isikT -= dt; if ((tik -= dt) > 0) return; tik = .8; if (bek < 25 || isikT < 10) yukle(); if (!S) return;
    if (isikT < 0 && !C.yaya()?.on && C.P.speed < .8) { if (baslat('isik')) { isikT = ara(150, 260); return; } }
    if (bek > 0 || (C.SV.kar?.c?.km ?? 9) < 1.5) return; const h = C.hour(), L = (C.yaya()?.on ? KISI : ARABA).filter(k => !son.includes(k) && (k !== 'dugun' || h > 11 && h < 23.5) && (k !== 'kedi' || h > 6.5 && h < 22.5)), k = L[R01() * L.length | 0]; if (k && !baslat(k)) bek = 2.5;
  },
};
function satir(id, ad, once, oku, yaz) { const o = $(once)?.closest('label'); if (!o || $(id)) return; const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'); l.className = 'set'; s.textContent = ad; i.type = 'checkbox'; i.id = id; i.onchange = () => { yaz(i.checked); C.save(); }; l.append(s, i); o.after(l); const g = () => { i.checked = oku(); }; g(); o.closest('section')?.addEventListener('pointerenter', g); return i; }
export default function (K, c) {
  KAR = K; C = c; KAR.olay = OL; if (C.snd) C.snd.radio = false; /* eski tek döngülük radyo yerine radyo.js */ OL.satir = satir; satir('sOl', 'Sokak olayları', 'sY', acik, v => { C.SV.olay = v ? 1 : 0; });
  KAR.kanca('kare', dt => { if (C.mode() === 'play') OL.tepkiKare(dt); if (ekY || C.mode() === 'play') OL.ekKare(dt); OL.kare(dt); });
  const D = { yolda: 'Yolda kalmış sürücü', kapkac: 'Kapkaççı', isik: 'Işıkta yarış', kedi: 'Kayıp kedi', dugun: 'Düğün konvoyu' }; for (const k in D) (KAR.DENE ||= []).push({ bolum: 'Sokak olayları', ad: D[k], f: () => { OL.dene(k); } });
}
