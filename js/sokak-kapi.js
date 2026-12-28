// Yürünerek girilen dükkân kabuğu (marketler ve kuyumcu): duvar, raf ve tavan kutuları, içe doğru açılan otomatik cam kapı. Ölçüler js/market-ciz.js ile aynıdır: x -5.4..5.4, z -5.3..2.2, kapı x -.72..1.32.
import { THREE } from './gfx.js';
const { hypot, sin, cos, min } = Math;
// kat: iç zemin yüksekliği. kuy: kuyumcu düzeni (raf ve dolap kutuları kendi dosyasında)
export function icKutu(yer, kat, kuy) {
  if (yer.d.harita !== 'izmit') { yer.kutu(0, -1.55, 5.4, 3.75, -1.5, 4.2); return; } const y = 4.2, k = yer.kutu, z = kat;
  k(0, kuy ? -5.2 : -5.085, 5.5, kuy ? .3 : .415, -1.5, y); k(kuy ? -5.3 : -5.165, -1.6, kuy ? .3 : .335, 3.8, -1.5, y); k(5.35, -1.6, .3, 3.8, -1.5, y); k(-3.06, 2.13, 2.34, .3, -1.5, y); k(3.36, 2.13, 2.04, .3, -1.5, y); k(.3, 2.13, 1.02, .3, 2.36, y); k(0, -1.55, 5.4, 3.75, 3.12, y); // duvarlar, kapı üstü, tavan
  k(0, -1.55, 5.3, 3.75, -1.5, z + .035); k(.3, 2.45, .95, .3, -1, min(.06, z + .03)); if (kuy) return; k(-2.85, -1.1, .42, 1.65, 0, z + 1); k(4.82, -2.2, .4, 1.56, 0, z + 2.36); k(2.05, -2.13, .43, 1.53, 0, z + 1.72); k(3.6, .9, .3, .24, 0, z + .74); yer.silindir(-3.85, -1, .28, 0, z + 1.8);
}
export function kapiKur(Yap, M, yer, g, kat, cer = [.22, .23, .25]) {
  const L = [], y0 = kat + .05, y1 = 2.29, w = .032; for (const s of [-1, 1]) { const D = new Yap(0), G = new Yap(0), h = .505, ym = (y0 + y1) / 2, yh = (y1 - y0) / 2, q = new THREE.Group(); for (const x of [-h + w, h - w]) D.kut(x, ym, 0, w, yh, .022, cer); for (const y of [y0 + .05, y1 - w]) D.kut(0, y, 0, h, y < 1 ? .05 : w, .022, cer); for (const z of [-.05, .05]) D.kut(-s * (h - .11), kat + 1.1, z, .014, .3, .014, [.78, .79, .8]); G.yuz([-h, y0, .001], [h, y0, .001], [h, y1, .001], [-h, y1, .001]); G.yuz([h, y0, -.001], [-h, y0, -.001], [-h, y1, -.001], [h, y1, -.001]);
    const a = new THREE.Mesh(D.geo(), M.dis), b = new THREE.Mesh(G.geo(), M.cam); a.receiveShadow = true; b.renderOrder = 3; q.add(a, b); q.position.set(.3 + s * .51, 0, 1.93); g.add(q); L.push([q, s]); }
  let ac = 0, hed = 0, t = 0; const { C } = yer, p = yer.n(.3, 2.1), yk = q => q && hypot(q.x - p.x, q.z - p.z) < 2.3; const ic = yer.d.harita === 'izmit';
  return (dt, uz) => { if (uz > 60 || !ic) return; if ((t -= dt) < 0) { t = .12; let v = 0; const Y = C.yaya(); if (Y?.on && !Y.yl && yk(Y.pos)) v = 1; else for (const q of C.ghosts.values()) if (yk(q.yp?.pos)) { v = 1; break; } if (v !== hed) { hed = v; if (uz < 14) C.snd.hiss(.45, .06, 900); } } if (ac === hed) return; ac = hed ? min(1, ac + dt * 2.1) : Math.max(0, ac - dt * 1.5); const k = ac * ac * (3 - 2 * ac); for (const [q, s] of L) { q.position.x = .3 + s * (.51 + .98 * k); q.updateMatrixWorld(true); } };
}
export const yerel = (d, x, z) => { const a = x - d.x, b = z - d.z, c = cos(d.yaw), s = sin(d.yaw); return [a * c - b * s, a * s + b * c]; };
