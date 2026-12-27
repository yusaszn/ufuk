// Trafik kalıplarını ana iş parçacığını durdurmadan kurar (bkz. trafik-kasa.js)
import { kalip } from './trafik-kalip.js';
onmessage = e => { const { k } = e.data; try { const K = kalip(k.slice(0, 3), +k[3]); postMessage({ k, K }, [K.p.buffer, K.n.buffer, K.c.buffer, K.k.buffer, K.u.buffer, K.i.buffer]); } catch (h) { postMessage({ k, hata: h.message }); } };
