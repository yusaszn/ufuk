// Müzik işçisi: parçaları arka planda çizer, hazır dilimleri ana dilime yollar. Ana dilim (muzik.js) istedikçe çalışır, boşta durur.
import { Derle, Calgi, Cal, BLOK } from './muzik-motor.js'; import { PARCA } from './muzik-parca.js';
const OV = 256; // komşu dilimler bu kadar örnek üst üste biner, birinin sesi inerken öbürününki açılır
export function kur(yolla, sinir) {
  let sr = 48000, C = null, C2 = null, bel = 40e6, CS = 0; const calgi = r => CS === r ? C : (CS = r, C = new Calgi(r, bel)), DR = new Map(), G = new Map(), derle = (s, r) => { const k = s + '@' + r; let d = DR.get(k); if (!d) { d = new Derle(r, PARCA[s]); DR.set(k, d); if (DR.size > 8) DR.delete(DR.keys().next().value); } return d; };
  // g: çalan güverte. Her çağrıda bir dilim üretir (üreteç: ana dilimde çalışırken süreye bölünebilsin)
  function* dilim(g, id) {
    const n = g.n, L = new Float32Array(n + OV), R = new Float32Array(n + OV), c = g.c, t0 = performance.now(); L.set(g.kl); R.set(g.kr); for (let i = 0; i < n; i += BLOK) { if (g.son) break; c.blok(); L.set(c.l, OV + i); R.set(c.r, OV + i); yield; }
    g.kl = L.slice(n); g.kr = R.slice(n); for (let i = 0; i < OV; i++) { const a = (i + .5) / OV; L[i] *= a; R[i] *= a; L[n + i] *= 1 - a; R[n + i] *= 1 - a; } const f = g.f; g.f += n; yolla({ t: 'd', id, f, l: L, r: R, ms: performance.now() - t0 }, [L.buffer, R.buffer]);
  }
  // uzaktan duyulan kısa döngü: 8 ölçü, tek kanal, düşük örnek hızı
  function* dongu(s) {
    const r2 = 16000; C2 ||= new Calgi(r2, 12e6); const D = derle(s, r2), o = D.olcu * D.adim, don = D.bol.find(b => b.don)?.b ?? PARCA[s].don ?? 0, bas = Math.round(don * o), n = Math.round(8 * o), on = Math.min(bas, r2 * 1.5 | 0), c = new Cal(C2, D, bas - on), X = new Float32Array(n), k = 800; let i = c.f - bas; while (i < n + k) { c.blok(); for (let j = 0; j < BLOK; j++, i++) { const v = (c.l[j] + c.r[j]) * .5; if (i >= 0 && i < n) X[i] += v * (i < k ? i / k : 1); else if (i >= n && i < n + k) X[i - n] += v * (1 - (i - n) / k); } yield; }
    yolla({ t: 'n', s, sr: r2, don: bas / r2, x: X }, [X.buffer]);
  }
  return function (m) { // → üreteç ya da null
    if (m.t === 'kur') { sr = m.sr; bel = m.bel || sinir || 40e6; return null; }
    if (m.t === 'ac') { const r = m.r || sr, D = derle(m.s, r), f = Math.floor(m.f / BLOK) * BLOK; return (function* () { G.set(m.id, { c: new Cal(calgi(r), D, f), f, n: m.n, kl: new Float32Array(OV), kr: new Float32Array(OV) }); yield; yolla({ t: 'a', id: m.id, f }); })(); }
    if (m.t === 'ver') { const g = G.get(m.id); return g ? dilim(g, m.id) : null; } if (m.t === 'sil') { G.delete(m.id); return null; } if (m.t === 'don') return dongu(m.s);
  };
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const is = kur((m, t) => postMessage(m, t)), Q = []; let cal = 0; // döngü çizimi beklerken yeni dilim isteği öne geçer
  const kos = () => { cal = 0; const t = performance.now(); while (Q.length && performance.now() - t < 12) { let i = Q.findIndex(q => q.o); if (i < 0) i = 0; const q = Q[i]; try { q.g ??= is(q.m); if (!q.g || q.g.next().done) Q.splice(i, 1); } catch (e) { Q.splice(i, 1); postMessage({ t: 'hata', m: String(e?.stack || e).slice(0, 300) }); } } if (Q.length && !cal) { cal = 1; KN.port2.postMessage(0); } }, KN = new MessageChannel(); KN.port1.onmessage = kos;
  onmessage = e => { Q.push({ m: e.data, o: e.data.t !== 'don', g: undefined }); if (!cal) { cal = 1; KN.port2.postMessage(0); } }; postMessage({ t: 'hazir' });
}
