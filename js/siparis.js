/* TELEFONDAN MAL SİPARİŞİ: dükkânın malı toptancıdan yola çıkar, gelince kendiliğinden rafa girer. Elle sipariş cepten, otomatik sipariş yalnız o dükkânın kasasından ödenir. Rakamlar js/fiyat.js ISYERI.siparis.
   js/isyeri.js çağırır (kısa kancalar, yama k34-siparis.py): SP.oku kayıt temizliği, SP.canli her saniye, SP.kapali oyun kapalıyken, SP.yazi bildirim, SP.ozet dönüş özeti, SP.kur açılış. Sayfalar js/siparis-ekran.js.
   Dışarıdan: KAR.al('siparis')
     SP.en(id) sığan en çok mal ₺   SP.bedel(n) mal + nakliye   SP.sure(id) sn   SP.ver(id, n) → { ok, neden, n, bedel, sn }   SP.hepsi() → bütün boş raflar   SP.oto(id, açık, eşik)
   Kayıt: dükkânın kaydına (KAR.depo('isyeri').L[id]) iki alan eklenir, kullanılmıyorsa hiç yazılmaz:
     s: [mal ₺, kalan sn, otomatik mi]   kalan 0 ise mal kapıda bekliyordur (raf doluydu), yer açıldıkça girer      o: [açık mı, eşik 0 çeyrek 1 yarı, "kasada para yok" söylendi mi]
   Para: elle siparişte bedel KAR.harca ile çıkar, mal s içinde durur; rafa 1 ₺ mal 5 ₺ satış olarak girer. Dükkân satılırsa yoldaki malın değeri nakliyesiz geri döner. */
import { KAR } from './kariyer.js';
import { IS, E, KAT, TUR } from './isyeri.js';
import { DK } from './dukkan.js';
import { TOPTANCI } from './isyeri-yer.js';
import * as FY from './fiyat.js';
const { min, max, floor, round, hypot, sin, cos, abs } = Math, clamp = (v, a, b) => min(b, max(a, v)), tl = FY.tl, P = FY.ISYERI.siparis, sayi = v => typeof v === 'number' && Number.isFinite(v), yok = neden => ({ ok: false, neden }), SN = new Map();
const OTO_ARA = 180000, KOLI_SN = 20, YAKIN = 90; // otomatik sipariş bildirimi en çok 3 dakikada bir

export const SP = {
  P, C: null, ek: null, ot: { n: 0, L: new Set(), t: 0 }, gl: new Map(), yig: [],
  // ---------- kayıt ----------
  oku(b, q, raf) { // isyeri.js temiz(): bozuk değer atılır, olmayan alan yazılmaz
    const s = q.s, o = q.o; if (Array.isArray(s) && sayi(s[0]) && sayi(s[1]) && s[0] >= 1) b.s = [min(raf, floor(s[0])), clamp(s[1], 0, P.sn[3]), s[2] === 1 ? 1 : 0]; if (Array.isArray(o)) { const v = [0, 1, 2].map(i => o[i] === 1 ? 1 : 0); if (v[0] || v[1]) b.o = v; }
  },
  // ---------- rakamlar ----------
  nak(n) { return round(n * P.nak); }, bedel(n) { return n + this.nak(n); }, bos(id, q) { return max(0, floor(IS.boy(id).raf - q.r / KAT)); },
  en(id) { const q = IS.B(id), n = q ? floor(this.bos(id, q) / 100) * 100 : 0; return n >= P.az ? n : 0; }, // sipariş edilebilecek en çok mal, yer azsa 0
  sure(id) { let n = SN.get(id); if (!n) { const y = IS.Y(id), t = TOPTANCI.find(q => q.tur === TUR[y.tur].grup), [a, b, c, d] = P.sn; SN.set(id, n = round(clamp(a + (t ? hypot(t.x - y.x, t.z - y.z) : 1e9) / b, c, d))); } return n; },
  // ---------- elle sipariş (cepten) ----------
  ver(id, n) {
    const q = IS.B(id); n = floor(n); if (!q) return yok('Bu dükkân sende değil'); if (q.s) return yok(q.s[1] > 0 ? 'Bu dükkânın siparişi zaten yolda' : 'Kapıda bekleyen mal var'); const e = this.en(id); if (!e) return yok('Raf dolu'); if (!(n >= P.az)) return yok(`En az ${tl(P.az)} mal`); if (n > e) return yok('Rafta o kadar yer yok'); const b = this.bedel(n); if (KAR.para < b) return yok(`${tl(b - KAR.para)} eksik`);
    const sn = this.sure(id), ok = KAR.islem(() => { const d = IS.B(id); if (!d || d.s || n > this.en(id) || !KAR.harca(b, 'Mal siparişi')) return false; d.s = [n, sn, 0]; if (d.o) d.o[2] = 0; }); if (!ok) return yok('Olmadı, paran sende'); IS.ek?.yenile?.(); return { ok, n, bedel: b, sn };
  },
  hepsiL() { return IS.benim.filter(id => !IS.B(id).s && this.en(id)); }, hepsiN() { let n = 0; for (const id of this.hepsiL()) n += this.en(id); return n; }, hepsiB() { let n = 0; for (const id of this.hepsiL()) n += this.bedel(this.en(id)); return n; },
  hepsi() { // siparişi olmayan bütün dükkânların rafını doldur: ya hepsi ya hiçbiri
    if (!this.hepsiL().length) return yok('Sipariş verilecek boş raf yok'); const b0 = this.hepsiB(); if (KAR.para < b0) return yok(`${tl(b0 - KAR.para)} eksik`); let n = 0, b = 0, k = 0;
    const ok = KAR.islem(() => { n = b = k = 0; for (const id of this.hepsiL()) { const m = this.en(id), d = IS.B(id); b += this.bedel(m); n += m; k++; d.s = [m, this.sure(id), 0]; if (d.o) d.o[2] = 0; } return k > 0 && KAR.harca(b, 'Mal siparişi'); }); if (!ok) return yok('Olmadı, paran sende'); IS.ek?.yenile?.(); return { ok, n, bedel: b, k };
  },
  // ---------- otomatik sipariş (kasadan) ----------
  oto(id, ac, es) { const q = IS.B(id); if (!q) return yok('Bu dükkân sende değil'); const e = es ?? q.o?.[1] ?? 0, ok = KAR.islem(() => { const d = IS.B(id); if (!d) return false; if (ac || e) d.o = [ac ? 1 : 0, e ? 1 : 0, 0]; else delete d.o; }); if (!ok) return yok('Kaydedilemedi'); IS.ek?.yenile?.(); return { ok }; },
  esik(q) { return P.esik[q.o?.[1] || 0]; },
  otoBak(id, q) { // eşiğin altına inince kasa yettiğinde rafı dolduracak kadar ister. Dönen: kasadan ödenen ₺
    const o = q.o; if (!o?.[0] || q.s) return 0; const v = q.r / (IS.boy(id).raf * KAT); if (v > this.esik(q)) return 0; let n = floor(this.bos(id, q) / 100) * 100; if (n < P.az) return 0;
    if (q.k < this.bedel(n)) { n = v < P.dip ? floor(q.k / (1 + P.nak) / 100) * 100 : 0; if (n < P.az) { if (q.r <= 0 && !o[2]) { o[2] = 1; IS.kirli = 2; IS.KL = IS.KL.filter(k => k[0] !== id || k[1] !== 'bos'); IS.haber(id, 'para'); } return 0; } } // raf bitene dek satış biriksin; bitti ve kasa yetmiyorsa bir kez söylenir
    const b = this.bedel(n); q.k -= b; q.s = [n, this.sure(id), 1]; o[2] = 0; IS.kirli = 2; return b;
  },
  // ---------- yol ve raf ----------
  gir(id, q) { const n = min(q.s[0], this.bos(id, q)); if (n > 0) { q.r += n * KAT; q.u = 0; if (q.o) q.o[2] = 0; IS.t[1] += n; if (!(q.s[0] -= n)) delete q.s; } return n; }, // sığdığı kadar; kalan kapıda bekler
  yol(id, q, dt) { const s = q.s; if (!s) return null; const y = s[1] > 0; if (y) { s[1] -= dt; if (s[1] > .001) return null; s[1] = 0; } const m = s[0], n = this.gir(id, q); return y ? [m, n, s[2]] : null; }, // geldiği adımda [mal, rafa giren, otomatik mi]
  canli(id, q, g) { // oyun açık: saniyede bir, satıştan sonra
    if (q.s) { const r = this.yol(id, q, g); if (r) { IS.kirli = 2; if (!r[2]) { this.gl.set(id, r); IS.haber(id, 'geldi'); } this.indi(id, r[0]); } } const b = this.otoBak(id, q); if (b) { this.ot.n += b; this.ot.L.add(id); } if (this.ot.n && performance.now() > this.ot.t) { this.ot.t = performance.now() + OTO_ARA; IS.haber(id, 'oto'); }
  },
  dilim(id, q, t) { // kapalıyken bir sonraki olaya dek kaç sn: malın gelişi, eşik, kasanın yetmesi, reklamın bitişi; sipariş ve otomatik yoksa kalanın hepsi. Böylece 8 saat birkaç adımda hesaplanır
    const s = q.s, y = s?.[1] > 0; if (!s && !q.o?.[0]) return t; if (!(q.r > 0)) return y ? max(.01, s[1]) : s ? .01 : t; const R = IS.boy(id).raf * KAT, h = IS.taban(id) * E.kapali * IS.carpan(q), es = this.esik(q) * R, dip = P.dip * R; let x = q.r;
    if (s) x /= 2; else if (q.r > es) x -= es; else x = q.r > dip ? min(q.r - dip, (this.bedel(floor(this.bos(id, q) / 100) * 100) - q.k) / (1 - (1 + P.nak) / KAT)) : min(q.r, this.bedel(P.az) - q.k);
    const dt = y ? max(.01, s[1]) : max(2, x / h); return q.m[1] > 0 && q.m[1] < dt + 1.01 ? q.m[1] : dt; // reklamdan artan 1 sn'lik parça yanmasın
  },
  kapali(id, q, say, g, h0) { // oyun kapalıyken: satış, eşik, sipariş, yol, raf. say: sayılan süre (en çok 8 saat), g: gerçekte geçen, h0: saat ileri alınmıştı
    if (!q.s && !q.o?.[0]) return IS.kapali(id, q, say, g); // siparişi olmayan dükkânın hesabı eskisiyle aynı
    const o = IS.ozet, v = q.r > 0, sg = o.sg || 0; let t = say, n = 0; const git = dt => { const r = this.yol(id, q, dt); if (r) o.sg = (o.sg || 0) + 1; };
    for (; ;) { const b = this.otoBak(id, q); if (b) o.so = (o.so || 0) + b; if (!(t > 1e-6)) break; const dt = min(t, this.dilim(id, q, t)); t -= dt; if (t < 1e-6) t = 0; n += IS.kapali(id, q, dt, t ? dt : dt + max(0, g - say)); git(dt); }
    if (!h0 && g > say) git(g - say); if (!v && !q.r && o.sg > sg) o.bos.push(id); return n; // sayılan sürenin sonunda yolda olan mal yine gelir; boş rafa gelip biten mal da özette söylenir
  },
  // ---------- bildirimler ----------
  yazi(id, ne, q) { // '' eski yazı, null söyleme
    if (ne === 'bos') return q.s ? `${q.a}: raflar boşaldı, sipariş ${q.s[1] > 0 ? 'yolda' : 'kapıda'}` : ''; if (ne === 'para') return q.s || q.r > 0 || !q.o?.[0] ? null : `${q.a}: raf boş, kasada para yok. Bir kez kendin sipariş ver`;
    if (ne === 'oto') { const { n, L } = this.ot; this.ot.n = 0; this.ot.L = new Set(); return !n ? null : L.size > 1 ? `${L.size} dükkâna otomatik sipariş verildi, kasalardan ${tl(n)} ödendi` : `${IS.B([...L][0])?.a || q.a}: otomatik sipariş verildi, kasadan ${tl(n)} ödendi`; }
    if (ne === 'geldi') { const G = [...this.gl]; this.gl.clear(); if (!G.length) return null; if (G.length > 1) return `${G.length} dükkâna sipariş geldi, mal rafa girdi`; const [i, [m, n]] = G[0], a = IS.B(i)?.a || q.a; return n >= m ? `${a}: sipariş geldi, ${tl(n)} mal rafa girdi` : `${a}: sipariş geldi, ${n ? `${tl(n)} mal rafa girdi, ` : ''}${tl(m - n)} mal kapıda bekliyor`; } return '';
  },
  ozet(o, b) { // "Sen yokken ..." yazısı
    const cok = b.length > 1, B = o.bos.filter(id => IS.B(id)), Y = B.filter(id => IS.B(id).s), L = []; if (o.n) L.push(`${cok ? 'dükkânların' : 'dükkânın'} ${tl(o.n)} sattı`); if (o.sg) L.push(`${o.sg} sipariş geldi`); if (o.so) L.push(`${cok ? 'kasalardan' : 'kasadan'} ${tl(o.so)} ödendi`);
    const y = 'Sen yokken ' + L.join(', ') + (B.length > Y.length ? '. Raflar boşaldı, mal getir' : Y.length ? '. Raflar boşaldı, sipariş yolda' : ''); return o.sg || o.so ? y.replace(/ ₺/g, '\u00a0₺') : y; // satır sonunda ₺ sayıdan ayrılmasın
  },
  // ---------- kapıda koli yığını: yalnız oyuncu yakındaysa, 20 sn ----------
  koliYer(y, h) { // vitrinin dibinde, kapının yanında boş yer (tezgâh, saksı, masa yoksa); müşteri yolu ve yuvarlak daha önde kalır. Yer yoksa null
    const W = this.C.W, S = sin(y.yaw), K = cos(y.yaw), kx = y.kapi.x, D = (a, b) => [y.x + a * K + b * S, y.z - a * S + b * K], bos = (a, b) => { for (const u of [-.55, 0, .55]) { const [x, z] = D(a + u, b), g = W.ground(x, z, h + 1).y; if (abs(g - h) > .45) return false; for (const q of W.cells?.[W.ci(x, z)] || []) { if (q.off || q.y1 < g + .12 || q.y0 > g + 1.2) continue; const dx = x - q.x, dz = z - q.z; if (q.t === 0 ? abs(dx * q.c - dz * q.s) < q.hx + .24 && abs(dx * q.s + dz * q.c) < q.hz + .24 : hypot(dx, dz) < q.r + .24) return false; } } return true; };
    for (const b of [y.on + .5, y.on + .8]) for (const u of [1.7, 1.45, 2.1, 2.6, 3.2]) for (const k of kx > 0 ? [-1, 1] : [1, -1]) { const a = kx + k * u; if (abs(a) < y.gen / 2 - .45 && bos(a, b)) return D(a, b); } return null;
  },
  async indi(id, mal) {
    const C = this.C, s = C && DK.S.find(q => q.d.id === id); if (!s || IS.sessiz || C.mode() !== 'play') return; const p = C.yaya()?.on ? C.yaya().pos : C.P.pos, y = IS.Y(id); if (hypot(p.x - s.kapi.x, p.z - s.kapi.z) > YAKIN) return; C.snd.tone?.(150, 80, .1, .14, 'sine'); C.snd.hiss?.(.08, .09, 900); C.snd.tone?.(150, 80, .1, .1, 'sine', .28);
    try {
      const { CIZ } = await import('./isyeri-ciz.js'), g = CIZ.koli(clamp(round(mal / 3000), 2, 9), C.mob), v = this.koliYer(y, s.kapi.y); if (!v) return; const [x, z] = v; g.position.set(x, C.W.ground(x, z, s.kapi.y + 1).y, z); g.rotation.y = y.yaw; g.traverse(o => { o.frustumCulled = true; }); await C.derle?.(g); C.scene.add(g); this.yig.push({ g, t: KOLI_SN, x, z });
    } catch (e) { console.warn('koli yığını: ' + e.message); }
  },
  kare(dt) { const L = this.yig; for (let i = L.length - 1; i >= 0; i--) { const q = L[i], C = this.C, p = C.yaya()?.on ? C.yaya().pos : C.P.pos; if ((q.t -= dt) <= 0 || hypot(p.x - q.x, p.z - q.z) > YAKIN * 1.4) { q.g.removeFromParent(); L.splice(i, 1); } } },
  // ---------- açılış ----------
  kur(C) {
    this.C = C; KAR.koy('siparis', this); KAR.kanca('kare', dt => { if (this.yig.length) this.kare(dt); }); const T = t => C.toast(t, 3.5), B = 'Dükkân', sor = f => () => IS.benim.length ? f(IS.benim) : T('Önce bir dükkân al');
    (KAR.DENE ||= []).push({ bolum: B, ad: 'Sipariş hemen gelsin', f: sor(L => { const Y = L.filter(id => IS.B(id).s?.[1] > 0); for (const id of Y) IS.B(id).s[1] = .01; T(Y.length ? `${Y.length} sipariş geliyor` : 'Yolda sipariş yok. Telefonda Sipariş uygulamasından ver'); }) },
      { bolum: B, ad: 'Otomatik sipariş aç/kapa', f: sor(L => { const ac = L.some(id => !IS.B(id).o?.[0]); for (const id of L) this.oto(id, ac); T(ac ? 'Bütün dükkânlarda otomatik sipariş açık' : 'Otomatik sipariş kapandı'); }) });
  }
};
