// Kişi: kendi görünüş kodum (kayıt), arkadaşlara gönderme ve alma. Küçük; oyun açılırken yüklenir, geri kalanı (kisi.js) gerekince.
import { KAR } from './kariyer.js';
const RE = /^K1[0-9a-z]{1,80}(-[0-9a-z]{5,50})?$/; let kurulu = 0;
// kayıt: k yeni kod, g onu yazarken SV.gor'un değeri (eski panel ya da eski sürüm görünüşü sonradan değiştirdiyse yeni kod geçersiz sayılır), kb: kombinler (panel)
const temiz = o => ({ ...o, k: typeof o.k === 'string' && RE.test(o.k) ? o.k : '', g: typeof o.g === 'string' ? o.g.slice(0, 12) : '' }), depo = () => { if (!kurulu) { KAR.depo('kisi', temiz); kurulu = 1; } return KAR.depo('kisi'); };
export const GEC = { f: null }; // kisi.js inince: eski 9 haneli kod → yeni kod
// kas (spor salonu): bölge değerleri kendi koduma işlenir; ben de arkadaşlar da aynı görünüşü çizer. Kaydı js/spor.js tutar, açılışta ve her setten sonra kasVer çağırır (değişmediyse iş yapmaz)
const KS = { d: null, L: null, k: '', y: '' }, kasli = k => { if (!KS.d || !KS.L || k[0] !== 'K') return k; if (KS.k !== k) { KS.y = KS.L.kasKoy(k, KS.d); KS.k = k; } return KS.y; };
export function kasVer(d) { // [göğüs-omuz-kol, sırt, bacak, karın] ya da { gogus, sirt, bacak, karin }, 0..1; görünüş değiştiyse true
  const q = (Array.isArray(d) ? d : [d?.gogus, d?.sirt, d?.bacak, d?.karin]).slice(0, 4).map(v => Math.round(Math.max(0, Math.min(1, +v || 0)) * 15)); if (q.length < 4 || KS.d?.join() === q.join()) return false; const ilk = !KS.d; KS.d = q; KS.k = ''; if (ilk && !q.some(v => v) && !(depo().k?.length > 70)) return false; /* kas yok, kayıtlı kodda da yok: liste boşuna inmesin */
  Promise.resolve(KS.L || import('./kisi-liste.js')).then(L => { KS.L = L; KS.k = ''; const C = KAR.C, y = C?.yaya?.(); if (y?.ben) return y.gorKoy?.(C.SV.gor); }).catch(e => console.warn('kas görünüşü', e?.message)); return true; }
export const MAS = { f: null }, mas = k => MAS.f && !KAR.C?.panel?.() ? MAS.f(k) : k; // görevde takılan maske ve çanta (js/banka-gorev.js); karakter ekranında görünmez
export const kisiKod = SV => { try { const d = depo(); if (GEC.f && !(d.k && d.g === SV.gor) && /^[0-9a-z]{9}$/.test(SV.gor || '')) { const y = GEC.f(SV.gor); if (RE.test(y)) { d.k = y; d.g = SV.gor; KAR.kaydet?.(); } } return d.k && d.g === SV.gor ? mas(kasli(d.k)) : SV.gor; } catch { return SV.gor; } }; // çizilecek kod: K1... ya da eski 9 hane
export function kisiYaz(SV, k, eski) { const d = depo(); if (!RE.test(k)) return false; if (eski) SV.gor = eski; d.k = k; d.g = SV.gor; KAR.kaydet?.(); return true; } // eski: IN.eskiKod(k) (js/insan.js), eski sürümdeki arkadaşlar bunu görür
// kgr: yalnız değişince, odaya biri girince ve 4 saniyede bir kısa süre gider; gelmeyince alan taraf sonuncusunu korur ('' = yeni görünüş yok)
const AG = { k: null, n: 0, t: -9, o: { kgr: undefined } };
export function ykAg(SV, sn, n) { const k = kisiKod(SV), y = k[0] === 'K' ? k : ''; if (AG.k !== y || n > AG.n) { AG.k = y; AG.t = sn; } AG.n = n; AG.o.kgr = sn - AG.t < 1.2 || sn % 4 < .3 ? y : undefined; return AG.o; }
export const ykOku = (q, son) => typeof q !== 'string' ? son || '' : RE.test(q) ? q : '';
export function ykGel(p, yg) { if (p.kgrh !== p.kgr) { const t = performance.now(); if (!(t - p.kgrt < 400)) { p.kgrt = t; p.kgrh = p.kgr; } } return p.kgrh || yg; } // en çok 0,4 saniyede bir değişir
