// Serbest görüş: kamera arabadan ayrılır, haritanın üstünde özgürce uçar; araba el freninde bekler.
// main.js'in kullandıkları: on, sessiz, odk (çevrenin kurulacağı yer), kapat(), cik(), sira(), golge(), sis(), kamera(dt, oyunda), mini(), dur(inp)
import { THREE } from './gfx.js';
import { clamp, lerp, damp, smooth } from './util.js';

const CSS = `
#srb{position:fixed;inset:0;z-index:8;pointer-events:none;font:600 16px/1.2 var(--cond)}#srb button{pointer-events:auto;color:#fff;touch-action:none}
#srbA{position:absolute;left:50%;bottom:calc(20px + var(--sb));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px}
#srbA .btns{display:flex;gap:8px;align-items:stretch}#srbA .btn{background:var(--panel);border:1px solid var(--line);min-height:52px;padding:7px 18px;white-space:nowrap}#srbA .btn.hot{background:var(--hot);border-color:transparent}#srbC{width:216px}#srbC:disabled{opacity:1;color:rgba(255,255,255,.5)}#srbA .btn small{display:block;font:600 14px/1.15 var(--cond);color:#d8dade;max-width:210px;overflow:hidden;text-overflow:ellipsis}
#srbB{background:var(--panel);border-radius:10px;padding:4px 13px;font:600 17px/1.25 var(--cond);white-space:nowrap}
#srbN{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;opacity:.75;transition:opacity .2s}#srbN::before,#srbN::after{content:"";position:absolute;background:#fff;box-shadow:0 0 3px rgba(0,0,0,.8)}#srbN::before{left:12px;top:0;width:2px;height:26px;-webkit-mask:linear-gradient(#000 7px,transparent 7px,transparent 19px,#000 19px);mask:linear-gradient(#000 7px,transparent 7px,transparent 19px,#000 19px)}#srbN::after{top:12px;left:0;height:2px;width:26px;-webkit-mask:linear-gradient(90deg,#000 7px,transparent 7px,transparent 19px,#000 19px);mask:linear-gradient(90deg,#000 7px,transparent 7px,transparent 19px,#000 19px)}
#srbG{position:absolute;right:calc(14px + var(--sr));top:calc(66px + var(--st))}
#srbK{position:absolute;width:132px;height:132px;margin:-66px;border-radius:50%;background:rgba(17,21,28,.34);border:2px solid rgba(255,255,255,.32)}#srbK i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 2px 12px rgba(0,0,0,.4)}#srbK.bos{left:calc(100px + var(--sl));bottom:calc(30px + var(--sb));margin:0 0 0 -66px;opacity:.7}
#srb .ud{position:absolute;right:calc(20px + var(--sr));width:70px;height:70px;display:grid;place-items:center}#srb .ud svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}#srbU{bottom:calc(102px + var(--sb))}#srbD{bottom:calc(22px + var(--sb))}#srbH{position:absolute;right:calc(104px + var(--sr));bottom:calc(22px + var(--sb));width:84px;height:54px;font-size:18px}
body.srb #spd,body.srb #touch>*,body.srb #bLit,body.srb #lit,body.srb #bRes,body.srb #rot,body.srb #yB{display:none!important}body.srb #act{bottom:calc(150px + var(--sb))}
body.srbg #hud,body.srbg #touch,body.srbg #srb{visibility:hidden}body.srbg #srbY{visibility:visible}#srbY{position:absolute;left:50%;bottom:calc(20px + var(--sb));transform:translateX(-50%);background:var(--panel);border-radius:10px;padding:6px 14px;opacity:0;transition:opacity .5s;white-space:nowrap}
body.t #srbA{bottom:calc(14px + var(--sb))}body.t #srbA .btn{font-size:18px;padding:5px 14px;min-height:48px}body.t #srbC{width:176px}
@media(orientation:portrait) and (max-width:820px){body.t #srbA{left:12px;right:12px;transform:none}body.t #srbA .btns{align-self:stretch}body.t #srbA .btn{flex:1 1 0;padding:5px 8px;width:auto}body.t #srbU{bottom:calc(196px + var(--sb))}body.t #srbD{bottom:calc(116px + var(--sb))}body.t #srbH{bottom:calc(116px + var(--sb))}body.t #srbK.bos{bottom:calc(124px + var(--sb))}body.srb.t #act{bottom:calc(280px + var(--sb))}body.srb.t #toast{top:calc(186px + var(--st));max-width:88vw;width:max-content}}
@media(orientation:portrait) and (max-width:520px){#srbG{top:calc(120px + var(--st))}}`;
const YUK = 900, VIT = [.4, 1, 2.6], VAD = ['Yavaş', 'Normal', 'Hızlı'];
// sürüş tuşları: serbest görüşte arabaya gitmez
const TUT = /^(Key[WASDEQRLGFJVZXBH]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Page(Up|Down))$/, UCUS = /^(Key[WASDEQ]|Arrow|Space|Shift|Page)/;
const $ = id => document.getElementById(id), el = (h, i, c, x) => { const e = document.createElement(h); if (i) e.id = i; if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

export class Serbest {
  // o: { W, P, cam, scene, sky, D, IZ, mob, yaya, ben(), kam(), mod(), dok(), yarista(), toast, tik, bosalt(), sifir(), isinla }
  constructor(o) {
    Object.assign(this, o); this.on = false; this.gizli = false; this.sessiz = false; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.d = new THREE.Vector3(0, 0, 1); this.sg = new THREE.Vector3(); this.odk = { x: 0, y: 0, z: 0 }; this.gl = new THREE.Vector3(); this.yaw = this.pit = this.ty = this.tp = 0; this.fov = this.tf = 62; this.hiz = 30; this.vt = 1; this.k = {}; this.pt = new Map(); this.st = null; this.zy = 0; this.kes = 1; this.hed = null; this.ht = 0; this.bt = 0; this.kt = 0; this.eb = 1; this.sah = { pos: { x: 0, y: 0, z: 0 }, vel: this.v, yaw: 0, speed: 0 }; this.gor = {}; this.yak = this.cam.near;
    const W = this.W, m = 45; this.sx0 = (W.x0 ?? -2020) + m; this.sx1 = (W.x1 ?? 2020) - m; this.sz0 = (W.z0 ?? -2020) + m; this.sz1 = (W.z1 ?? 2020) - m; this.kur(); this.dinle();
  }
  // ---------- arayüz ----------
  kur() {
    document.head.append(el('style', '', '', CSS)); const R = this.R = el('div', 'srb'); R.hidden = true; const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const dug = (e, fn) => { e.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); ev.stopPropagation(); fn(); }); e.onclick = ev => { if (!ev.detail) fn(); }; return e; }; // öbür parmak basılıyken 'click' oluşmaz
    const A = el('div', 'srbA'); this.bB = el('div', 'srbB'); const b = el('div', '', 'btns'); this.bD = dug(el('button', 'srbR', 'btn hot', 'Arabaya dön'), () => { this.tik(); this.kapat(); }); this.bG = el('button', 'srbC', 'btn'); this.bG.append('Arabayı buraya getir', el('small')); dug(this.bG, () => this.getir()); this.bG.disabled = true; b.append(this.bD, this.bG); A.append(this.bB, b);
    this.bN = el('div', 'srbN'); this.bH = dug(el('button', 'srbG', 'tb'), () => this.gizle(true)); this.bH.setAttribute('aria-label', 'Göstergeleri gizle'); this.bH.title = 'Göstergeleri gizle (H)'; this.bH.innerHTML = S('M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM4 3l16 18');
    this.kol = el('div', 'srbK', 'bos'); this.kol.append(el('i')); this.kol.style.pointerEvents = 'none'; const yon = (i, d, k, ad) => { const e = el('button', i, 'ped ud'); e.innerHTML = S(d); e.setAttribute('aria-label', ad); const f = v => ev => { ev.preventDefault(); ev.stopPropagation(); if (v) try { e.setPointerCapture(ev.pointerId); } catch { } this.k[k] = v; e.classList.toggle('on', !!v); }; e.addEventListener('pointerdown', f(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, f(0)); return e; };
    this.bV = dug(el('button', 'srbH', 'ped', VAD[1]), () => { this.vt = (this.vt + 1) % 3; this.bV.textContent = VAD[this.vt]; this.tik(); }); this.bV.setAttribute('aria-label', 'Uçuş hızı'); this.T = [this.kol, yon('srbU', 'M5 15l7-7 7 7', 'yk', 'Yüksel'), yon('srbD', 'M5 9l7 7 7-7', 'as', 'Alçal'), this.bV];
    this.bY = el('div', 'srbY'); R.append(this.bN, A, this.bH, ...this.T, this.bY); document.body.append(R);
    const h = this.hal = new THREE.Mesh(new THREE.RingGeometry(.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb540, transparent: true, opacity: .9, depthTest: false, depthWrite: false, fog: false, side: 2 })); h.visible = false; h.renderOrder = 9; this.scene.add(h);
  }
  gizle(v) { if (v === this.gizli) return; this.gizli = v; document.body.classList.toggle('srbg', v); this.tik(); if (v) { this.bY.textContent = this.dok() ? 'Geri getirmek için ekrana dokun' : 'Geri getirmek için H'; this.bY.style.opacity = 1; clearTimeout(this.yz); this.yz = setTimeout(() => { this.bY.style.opacity = 0; }, 1800); } }
  ipucu() { const t = this.dok(), a = 'ufukSrb' + (t ? 'T' : 'K'); if (this.gor[a]) return; this.gor[a] = 1; try { if (localStorage.getItem(a)) return; localStorage.setItem(a, 1); } catch { } this.ipb = performance.now() + 9000; this.toast(t ? 'Solda kaydır: uç. Sağda kaydır: etrafa bak. İki parmakla sağda yakınlaş.' : 'W A S D ile uç, fareyle sürükleyip bak. E yüksel, Q alçal, Shift hızlan, tekerlek hızı ayarlar.', 9); }
  // ---------- giriş ----------
  get akt() { return this.on && this.mod() === 'play'; }
  dinle() {
    const C = this.C = $('c'), k = this.k, yaz = () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    addEventListener('keydown', e => {
      if (yaz() || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (c === 'KeyU' && this.mod() === 'play' && !e.repeat) { e.stopPropagation(); this.tik(); if (this.on) this.kapat(); else if (!this.ac()) this.toast('Serbest görüş yarışta kapalı'); return; } if (c === 'KeyC' && this.mod() === 'play' && !e.repeat && this.sira()) { e.stopPropagation(); return; } if (!this.akt) return; if (this.gizli && !UCUS.test(c)) { this.gizle(false); e.preventDefault(); e.stopPropagation(); return; } if (!TUT.test(c)) return;
      e.preventDefault(); e.stopPropagation(); k[c] = 1; if (e.repeat) return; if (c === 'KeyH') this.gizle(true); else if (c === 'KeyB') this.getir();
    }, true);
    addEventListener('click', e => { if (e.target.closest?.('#bCam') && this.mod() === 'play' && this.sira()) e.stopPropagation(); }, true);
    addEventListener('keyup', e => { k[e.code] = 0; }, true); addEventListener('blur', () => this.birak());
    // Tuval: fare ve ekranın sağı bakış, solda parmak = uçuş kolu. Olay arabanın kamera sürüklemesine gitmez.
    addEventListener('pointerdown', e => {
      if (!this.akt || e.target !== C || e.button > 2) return; e.preventDefault(); e.stopPropagation(); C.focus({ preventScroll: true }); try { C.setPointerCapture(e.pointerId); } catch { } const q = { x: e.clientX, y: e.clientY, m: 0, t: performance.now(), b: 0 };
      if (e.pointerType === 'touch' && !this.st && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .3 && ![...this.pt.values()].some(o => !o.kol && performance.now() - o.t < 90)) { q.kol = 1; this.st = { id: e.pointerId, x: q.x, y: q.y, sx: 0, sy: 0 }; const s = this.kol; s.classList.remove('bos'); s.style.left = q.x + 'px'; s.style.top = q.y + 'px'; } this.pt.set(e.pointerId, q);
    }, true);
    addEventListener('pointermove', e => {
      const q = this.pt.get(e.pointerId); if (!q) return; e.stopPropagation(); const dx = e.clientX - q.x, dy = e.clientY - q.y;
      if (q.kol) { q.m = Math.max(q.m, Math.hypot(dx, dy)); const s = this.st, l = Math.hypot(dx, dy), R = 58, n = l > R ? R / l : 1; s.sx = dx * n / R; s.sy = dy * n / R; this.kol.firstChild.style.transform = `translate(${dx * n}px,${dy * n}px)`; return; }
      q.m += Math.abs(dx) + Math.abs(dy); let o = null; for (const [i, r] of this.pt) if (i !== e.pointerId && !r.kol) o = r; let a = 1; if (o) { const l0 = Math.hypot(q.x - o.x, q.y - o.y), l1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (l0 > 12 && l1 > 12) this.tf = clamp(this.tf * l0 / l1, 18, 78); o.m += 9; a = .5; }
      q.x = e.clientX; q.y = e.clientY; const s = (e.pointerType === 'touch' ? .0056 : .0036) * this.fov / 62 * a; this.ty -= dx * s; this.tp = clamp(this.tp - dy * s, -1.5, 1.5);
    }, true);
    const son = e => { const q = this.pt.get(e.pointerId); if (!q) return; this.pt.delete(e.pointerId); if (q.kol) this.kolBos(); if (this.gizli && e.type === 'pointerup' && q.m < 9 && performance.now() - q.t < 400) this.gizle(false); }; addEventListener('pointerup', son, true); addEventListener('pointercancel', son, true);
    C.addEventListener('wheel', e => { if (!this.akt) return; e.preventDefault(); this.hiz = clamp(this.hiz * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0016), 3, 90); this.bt = 0; }, { passive: false });
    for (const i of ['cols', 'leds', 'yika', 'trl', 'plate']) $(i)?.addEventListener('pointerdown', () => { if (this.on) this.kapat(); }, true); // araba boyanırken görünsün
  }
  kolBos() { this.st = null; const s = this.kol; s.classList.add('bos'); s.style.left = s.style.top = ''; s.firstChild.style.transform = ''; }
  birak() { for (const c in this.k) this.k[c] = 0; this.pt.clear(); if (this.st) this.kolBos(); this.R.querySelectorAll('.on').forEach(e => e.classList.remove('on')); }
  // ---------- aç / kapat ----------
  vol(V) { this.vq = V.Q; this.ry = V.Ry; this.ro = V.Ro; this.bu = V.butce; }
  uygun() { return !this.yarista(); }
  sira() { // kamera düğmesi: son görünümden sonra serbest görüş, sonra yine araba
    if (this.on) this.kapat(); else if (this.kam() !== 3 || !this.ac()) return false; this.tik(); return true;
  }
  ac() {
    if (this.on || !this.uygun()) return false; const P = this.ben(), yy = P !== this.P, V = this.D.v; this.bosalt(); this.sifir(); this.on = true; const y = P.yaw, u = yy ? 3.6 : 5 + P.s.L * .8, x = P.pos.x - Math.sin(y) * u, z = P.pos.z - Math.cos(y) * u, h = P.s.H + (yy ? .7 : 1.4); this.bD.textContent = yy ? 'Geri dön' : 'Arabaya dön'; this.p.set(x, P.pos.y + h, z); const a = this.altY(x, z, this.p.y) + .8; if (this.p.y < a) this.p.y = a;
    this.v.set(-Math.sin(y) * 5, 4.5, -Math.cos(y) * 5); this.yaw = this.ty = y; this.pit = this.tp = -.16; this.fov = this.tf = 62; this.kes = 1; this.il = { x: 0, z: 0 }; this.hed = null; this.ht = .4; this.bt = 0; this.eb = 1; this.ext = this.sky.ext; this.nb = this.sky.sun.shadow.normalBias; if (V) { this.vol(V); }
    this.birak(); this.p0 = null; document.body.classList.add('srb'); for (const e of this.T) e.hidden = !this.dok(); this.R.hidden = false; this.ipucu(); this.kamera(.001, true); return true;
  }
  cik() { // yalnız görüşü kapatır; çevrenin kurulu olduğu yeri verir
    if (!this.on) return this.ben().pos; const o = { ...this.odk }, V = this.D.v, S = this.sky, q = S.sun.shadow; this.on = false; this.sessiz = false; if (performance.now() < this.ipb && this.toast.t > 0) this.toast.t = .01; this.gizle(false); this.birak(); document.body.classList.remove('srb'); this.R.hidden = true; this.hal.visible = false; this.hed = null; this.cam.near = this.yak; this.cam.updateProjectionMatrix(); this.golgeAyar(1); q.normalBias = this.nb; if (V) { if (V.Q === this.vq) { V.Ry = this.ry; V.Ro = this.ro; V.butce = this.bu; } V.key = null; } this.sifir(); return o;
  }
  async kapat() { // arabaya döner; araba uzaktaysa çevresi kısa bir perdenin arkasında kurulur
    if (!this.on) return; const o = this.cik(), P = this.ben(); if (!this.IZ || Math.hypot(P.pos.x - o.x, P.pos.z - o.z) < 300) return; const g = $('gec'); g.firstElementChild.textContent = P === this.P ? 'Arabaya dönülüyor' : 'Geri dönülüyor'; g.hidden = false; await new Promise(r => setTimeout(r, 60)); try { await this.D.warm(this.ben().pos, null, 1); } catch (e) { console.error(e); } g.hidden = true;
  }
  getir() { const h = this.hed; if (!h || !this.akt) return; this.tik(); this.isinla(h.x, h.z, h.yaw ?? this.yaw, h.y, h.ad); }
  // ---------- main.js'in sorduğu yerler ----------
  golge() { return this.gl; }
  sis() { if (this.on) this.scene.fog.density *= lerp(1, 1.8, smooth(180, 800, this.H)); } // yüksekte ufuk puslanır, kurulmamış uzak çevre göze batmaz
  mini() { const s = this.sah, p = this.p; s.pos.x = p.x; s.pos.y = this.zy; s.pos.z = p.z; s.yaw = this.yaw; s.speed = Math.min(60, Math.hypot(this.v.x, this.v.z) * .6 + (p.y - this.zy) * .25); return s; }
  dur(inp) { if (!this.on) return false; const P = this.P; inp.t = inp.s = inp.n = 0; inp.h = 1; inp.b = P.speed > 1 && P.fw.x * P.vel.x + P.fw.z * P.vel.z > 0 ? .8 : 0; P.revT = 0; const y = this.yaya; if (y) y.mx = y.mz = y.kos = 0; return true; }
  // ---------- zemin ----------
  // Kurulmamış karoyu sırf yükseklik için kurdurmaz: orada 16 m'lik ızgara yeter.
  arazi(x, z) { const W = this.W; if (!this.IZ) return W.h(x, z); const a = (x - W.x0) / 256 | 0, b = (z - W.z0) / 256 | 0; if (W.T[b * W.TX + a]) return W.h(x, z); const { H, META: M } = W.d, u = clamp((x - M.x0) / M.cell, 0, M.nx - 1.001), v = clamp((z - M.z0) / M.cell, 0, M.nz - 1.001), i = u | 0, j = v | 0, k = j * M.nx + i, f = u - i, q = v - j; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - q) + (H[k + M.nx] * (1 - f) + H[k + M.nx + 1] * f) * q + 2; }
  altY(x, z, y) { const W = this.W; let h = Math.max(this.arazi(x, z), W.waterY(x, z)); if (y - h < 30 && (!this.IZ || W.T[((z - W.z0) / 256 | 0) * W.TX + ((x - W.x0) / 256 | 0)])) h = Math.max(h, W.ground(x, z, y + .6).y); return h; }
  duvar(p, dt) { // binaların içine girmesin: kutunun en yakın yüzüne it; hızlı gelince cepheden yukarı kayıp çatıyı aşar
    const W = this.W, L = W.cells[W.ci(p.x, p.z)]; if (this.IZ) { // çok köşeli binanın yalnız duvarları kutudur: içine düşeni çatıya kaldır
      const tx = (p.x - W.x0) / 256 | 0, tz = (p.z - W.z0) / 256 | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const T = W.bt[(tz + b) * W.TX + tx + a]; if (T) for (const i of T) { const B = W.B[i], O = B.obb; if (B.gone || !(p.y < B.top + .5) || p.y < B.y || Math.abs(p.x - O.x) + Math.abs(p.z - O.z) > (O.hx + O.hz) * 1.5 || W.d.blds[i].t === 7) continue; const q = W.d.blds[i].p; let k = 0; for (let e = 0, f = q.length - 2; e < q.length; f = e, e += 2) if (q[e + 1] > p.z !== q[f + 1] > p.z && p.x < (q[f] - q[e]) * (p.z - q[e + 1]) / (q[f + 1] - q[e + 1]) + q[e]) k ^= 1; if (k) { p.y = Math.min(B.top + .5, p.y + Math.max(70 * dt, B.top - p.y < 1 ? 2 : 0)); if (this.v.y < 0) this.v.y = 0; } } }
    }
    if (!L) return; for (const o of L) { if (o.t !== 0 || o.rail || p.y > o.y1 + .5 || p.y < o.y0) continue; const dx = p.x - o.x, dz = p.z - o.z, a = dx * o.c - dz * o.s, b = dx * o.s + dz * o.c, u = o.hx + .5 - Math.abs(a), v = o.hz + .5 - Math.abs(b); if (u <= 0 || v <= 0) continue; const t = o.y1 + .5 - p.y; if (t < u && t < v) { p.y = o.y1 + .5; if (this.v.y < 0) this.v.y = 0; continue; } const na = u < v ? Math.sign(a) || 1 : 0, nb = u < v ? 0 : Math.sign(b) || 1, k = Math.min(u, v), nx = na * o.c + nb * o.s, nz = -na * o.s + nb * o.c; p.x += nx * k; p.z += nz * k; const w = this.v.x * nx + this.v.z * nz; if (w < 0) { this.v.x -= nx * w; this.v.z -= nz * w; if (w < -6 && o.y1 - p.y < 60) this.v.y = Math.max(this.v.y, Math.min(-w * .8, 45)); } }
  }
  // ---------- kare ----------
  kamera(dt, oyun) {
    const c = this.cam, p = this.p, v = this.v, k = this.k, d = this.d; if (c.view) c.clearViewOffset(); if (this.R.hidden === oyun) this.R.hidden = !oyun; if (!oyun) { if (this.st || this.pt.size) this.birak(); for (const i in k) k[i] = 0; }
    if (this.yarista()) { this.cik(); return; }
    let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), u = (k.KeyE || k.Space || k.PageUp || k.yk ? 1 : 0) - (k.KeyQ || k.PageDown || k.as ? 1 : 0), hz = k.ShiftLeft || k.ShiftRight ? 3.2 : 1; if (this.st) { const l = Math.hypot(this.st.sx, this.st.sy), g = l < .1 ? 0 : ((l - .1) / .9) ** 1.5 / l; f = -this.st.sy * g; r = this.st.sx * g; } if (this.dok()) hz *= VIT[this.vt];
    if (oyun) { let G = null; try { G = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.mapping === 'standard'); } catch { } if (G) { const e = i => { const a = G.axes[i] || 0; return Math.abs(a) < .12 ? 0 : (a - Math.sign(a) * .12) / .88; }, b = i => G.buttons[i]?.value || 0; if (e(0) || e(1)) { r = e(0); f = -e(1); } u += b(7) - b(6); this.ty -= e(2) * Math.abs(e(2)) * dt * 2.4; this.tp = clamp(this.tp - e(3) * Math.abs(e(3)) * dt * 1.8, -1.5, 1.5); if (b(5)) hz *= 3.2; } }
    this.yaw = damp(this.yaw, this.ty, 22, dt); this.pit = damp(this.pit, this.tp, 22, dt); this.fov = damp(this.fov, this.tf, 10, dt); const cy = Math.cos(this.pit), sy = Math.sin(this.yaw), ky = Math.cos(this.yaw); d.set(sy * cy, Math.sin(this.pit), ky * cy);
    // hız: yükseldikçe artar; çevre yetişemiyorsa kendiliğinden azalır
    const ag = p.y - this.zy, V = this.D.v; this.eb = damp(this.eb, V ? 1 - smooth(7, 24, V.is.length) * .62 : 1, 3, dt); const tav = (this.mob ? lerp(55, 105, smooth(20, 160, ag)) : lerp(75, 165, smooth(20, 180, ag))) * this.eb, h = Math.min(this.hiz * hz * (1 + clamp(ag / 140, 0, 2.5)), tav), l = Math.max(1, Math.hypot(f, r, u)); const tx = (d.x * f - ky * r) / l * h, tz = (d.z * f + sy * r) / l * h, tY = (d.y * f * (d.y * f < 0 && u >= 0 ? smooth(.8, 13, ag) : 1) + u * .8) / l * h, kk = f || r || u ? 3.4 : 4.6; v.x = damp(v.x, tx, kk, dt); v.y = damp(v.y, tY, kk, dt); v.z = damp(v.z, tz, kk, dt);
    if (oyun) p.addScaledVector(v, dt); else v.multiplyScalar(Math.exp(-6 * dt)); if (p.x < this.sx0 || p.x > this.sx1 || p.z < this.sz0 || p.z > this.sz1) { p.x = clamp(p.x, this.sx0, this.sx1); p.z = clamp(p.z, this.sz0, this.sz1); if ((this.kt -= dt) < 0) { this.kt = 8; this.toast('Haritanın sonu', 1.6); } } if (p.y > YUK) { p.y = YUK; if (v.y > 0) v.y = 0; }
    if (ag < 90) this.duvar(p, dt); this.zy = this.altY(p.x, p.z, p.y); if (p.y < this.zy + .5) { p.y = this.zy + .5; if (v.y < 0) v.y = 0; } const H = p.y - this.zy;
    c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(this.sg.copy(p).add(d)); const port = innerHeight > innerWidth; c.fov = port ? Math.min(this.fov + 12, 85) : this.fov; c.near = clamp(H * .05, .35, 6); c.updateProjectionMatrix();
    // bakılan yer: çevre ve gölge kameranın altına değil baktığı yere doğru kurulur
    const yt = d.y < -.05 ? Math.min(H / -d.y * cy, 1500) : 1500, il = Math.min(yt * .55, lerp(200, 480, smooth(150, 600, H))) * smooth(15, 120, H), n = Math.hypot(d.x, d.z) || 1, o = this.odk, i = this.il; i.x = damp(i.x, d.x / n * il, 1.6, dt); i.z = damp(i.z, d.z / n * il, 1.6, dt); o.x = clamp(p.x + i.x + clamp(v.x * .9, -110, 110), this.sx0, this.sx1); o.z = clamp(p.z + i.z + clamp(v.z * .9, -110, 110), this.sz0, this.sz1); o.y = this.zy; this.H = H;
    const gk = this.golgeAyar(H < 45 ? 1 : H < 130 ? 1.7 : this.mob ? 2 : 2.8), gi = Math.min(yt, this.sky.ext * .45 + H * .9); this.gl.set(p.x + d.x / n * gi, this.zy + 1, p.z + d.z / n * gi); if (gk) this.sky.sun.shadow.normalBias = this.nb * gk;
    if (V) { if (V.Q !== this.vq) this.vol(V); V.Ry = Math.round(this.ry * lerp(1, .62, smooth(130, 420, H))); V.Ro = Math.round(this.ro * lerp(1, this.mob ? 1.15 : 1.35, smooth(150, 500, H))); V.butce = this.bu * (oyun ? 1.6 : 1); }
    const P = this.ben().pos; this.sessiz = Math.hypot(P.x - p.x, P.y - p.y, P.z - p.z) > 70; if (oyun) this.bilgi(dt, H); else this.hal.visible = false;
  }
  golgeAyar(k) { const S = this.sky, e = Math.round(this.ext * k); if (S.ext === e) return k; S.ext = e; const c = S.sun.shadow.camera; c.left = c.bottom = -e; c.right = c.top = e; c.updateProjectionMatrix(); return k; }
  bilgi(dt, H) {
    if ((this.bt -= dt) < 0) { this.bt = .2; const t = !this.dok(); if (t !== this.T[0].hidden) for (const e of this.T) e.hidden = t; const s = `Yükseklik ${H < 10 ? H.toFixed(1).replace('.', ',') : Math.round(H)} m, hız ${Math.round(this.v.length() * 3.6)} km/sa`; if (s !== this.bs) this.bB.textContent = this.bs = s; }
    if ((this.ht -= dt) < 0) { this.ht = .35; this.bak(); } const h = this.hed, m = this.hal; m.visible = !!h && !this.gizli; if (h) { const u = Math.hypot(h.x - this.p.x, h.gy - this.p.y, h.z - this.p.z); m.position.set(h.x, h.gy + .15, h.z); m.scale.setScalar(clamp(u * .03, 1.6, 30)); }
  }
  bak() { // ekranın ortası neresi, oraya araba konur mu
    const p = this.p, d = this.d, W = this.W; let t = 0, hit = false; if (d.y < .1) for (let i = 0; i < 46 && t < 2200; i++) { const a = p.y + d.y * t - Math.max(this.arazi(p.x + d.x * t, p.z + d.z * t), 0); if (a < .6) { hit = true; break; } t += Math.max(1.2, a * (d.y < -.5 ? .8 : .45)); }
    let h = null; if (hit) { const x = p.x + d.x * t, z = p.z + d.z * t; if (x > this.sx0 && x < this.sx1 && z > this.sz0 && z < this.sz1) { const r = W.nearestRoad(x, z, undefined, this.yaw); if (r && r.d < (this.IZ ? 32 : 24)) h = { x: r.x, z: r.z, y: r.y, yaw: this.IZ || Math.cos(r.yaw - this.yaw) >= 0 ? r.yaw : r.yaw + Math.PI, gy: r.y ?? W.ground(r.x, r.z).y, ad: this.IZ && r.name || 'Sarı halkaya' }; else if (t < 600) h = this.acik(x, z); } }
    this.hed = h; this.bG.disabled = !h; this.bN.style.opacity = h ? .9 : .4; const ad = h ? h.ad : 'Ortaya bir yol al'; if (this.had !== ad) this.bG.lastChild.textContent = this.had = ad;
  }
  acik(x, z) { // yol dışı düz, kuru ve boş yer
    const W = this.W; if (this.arazi(x, z) < W.waterY(x, z) + .5) return null; const g = W.ground(x, z), y = g.y; if (g.ny < .9) return null; const L = W.cells[W.ci(x, z)]; if (L) for (const o of L) { if (o.y1 < y + .3 || o.y0 > y + 4) continue; const dx = x - o.x, dz = z - o.z; if (o.t === 0 ? Math.abs(dx * o.c - dz * o.s) < o.hx + 3 && Math.abs(dx * o.s + dz * o.c) < o.hz + 3 : Math.hypot(dx, dz) < o.r + 3) return null; } if (this.IZ && W.inBld?.(x, z, (x - W.x0) / 256 | 0, (z - W.z0) / 256 | 0)) return null; return { x, z, y: undefined, gy: y, ad: 'Sarı halkaya' };
  }
}
