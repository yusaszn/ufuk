/* BANKA SOYGUNU: Martı Bank çarşı şubesi (uydurma banka). Bu dosya açılışta iner ve küçüktür: haritadaki yer, kapıdaki düğme, görev adları, yönetici düğmeleri.
   Bina js/banka-ic.js (yakınlaşınca), görevin kendisi js/banka-gorev.js (görevler açılınca, ortakgorev.js soygun() ile birlikte) iner. */
import { DUKKAN, TIP } from './dukkan.js';
import { ADLAR, OG, YER } from './ortakgorev.js';
import { Izmit } from './izmit.js';
YER.banka = { x: -504, z: -1319, yaw: .037, en: 20, derin: 17 };
ADLAR[6] = 'Banka Soygunu'; ADLAR[7] = 'Banka Soygunu, keşif'; ADLAR[8] = 'Banka Soygunu, matkap ve kart'; ADLAR[9] = 'Banka Soygunu, kaçış arabası';
// ---------- arsa: arazi arkaya doğru 90 cm yükseliyor, bina düz oturur. Tepe yükseklikleri (4 m ızgara) kaldırım kotuna iner, 5 m'de araziye karışır; içeride zemin döşemenin kotudur ----------
const KOT = 8.15, DOS = .05, ce = Math.cos(YER.banka.yaw), se = Math.sin(YER.banka.yaw), yl = (x, z) => { const a = x - YER.banka.x, b = z - YER.banka.z; return [a * ce - b * se, a * se + b * ce]; };
const duzle = (W, T) => { const X0 = W.x0 + T.tx * 256, Z0 = W.z0 + T.tz * 256; if (YER.banka.x < X0 - 24 || YER.banka.x > X0 + 280 || YER.banka.z < Z0 - 28 || YER.banka.z > Z0 + 284 || T.bnk === T.id) return; T.bnk = T.id; for (let j = 0; j < 65; j++) for (let i = 0; i < 65; i++) { const [a, b] = yl(X0 + i * 4, Z0 + j * 4), u = Math.max(0, Math.abs(a) - 13.2, -12.6 - b, b - 8.6); if (u >= 5) continue; const k = j * 65 + i, v = 1 - u / 5, h = KOT - .03; if (T.h[k] > h || b < 6) T.h[k] += (h - T.h[k]) * v; } };
{ const f0 = Izmit.prototype.fill; if (f0) Izmit.prototype.fill = function (T) { T.bnk = -1; const r = f0.call(this, T); try { duzle(this, T); } catch (e) { console.error('banka arsası', e); } return r; };
  const g0 = Izmit.prototype.ground; if (g0) Izmit.prototype.ground = function (x, z, y) { const g = g0.call(this, x, z, y); if (x > -516 && x < -492 && z > -1330 && z < -1308) { const [a, b] = yl(x, z); if (a > -9.35 && a < 9.35 && b > -8.05 && b < 6.45 && (y === undefined || y > KOT - 1.5)) { g.y = KOT + DOS; g.nx = g.nz = 0; g.ny = 1; g.s = 1; } } return g; }; }
TIP.banka = { ad: 'Banka', renk: '#4f8fe0', gir: 'Soygunu planla', ikon: 'M3 9.500L12 4l9 5.500zM5.500 11v6M10 11v6M14 11v6M18.500 11v6M3.500 20h17'.replace(/(\.\d)00/g, '$1') };
let IC = null, icP = null; export const icYukle = mob => icP ||= import('./banka-ic.js').then(m => (m.yukle(mob).catch(() => { }), IC = m)).catch(e => { icP = null; console.error('banka binası', e); throw e; });
DUKKAN.push({ id: 'banka', tip: 'banka', ad: 'Martı Bank', harita: 'izmit', ...YER.banka, alan: [[-10, 8.5, 10, 10]], kapi: { x: -2.5, z: 7.7 }, gir: 'yaya', yazi: 'Soygunu planla', halka: false,
  *kur(yer) { icYukle(yer.mob).catch(() => { }); const son = performance.now() + 20000; while (!IC && performance.now() < son) yield 'bekle'; return IC ? yield* IC.kurIc(yer) : null; },
  ac() { OG.panoAc(); } });
export default function (KAR, C) {
  if (!C.W.izmit) return; for (const T of C.W.Tn || []) try { duzle(C.W, T); } catch { } KAR.koy('banka', { yer: { x: YER.banka.x, z: YER.banka.z }, ic: () => IC?.BIC, ac() { OG.panoAc(); } });
  (KAR.DENE ||= []).push(...[['Banka soygunu', 'banka'], ['Banka: keşif', 'banka.kesif'], ['Banka: matkap ve kart', 'banka.alet'], ['Banka: kaçış arabası', 'banka.araba']].map(([ad, id]) => ({ bolum: 'Görevler', ad, f: () => OG.dene(id).catch(e => { console.error('banka denemesi', e); C.toast('Görev başlatılamadı', 3); }) })));
}
