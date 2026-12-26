// Karakter paneli: oyuncunun kişisi menüde arabanın yanında durur, görünüşü buradan seçilir. Görünüş 9 harflik bir koddur (insan.js); kayıtta SV.gor, ağda yg alanı.
import { THREE, U } from './gfx.js';
import { clamp, lerp, wrapA } from './util.js';
import * as IN from './insan.js';

const { sin, cos, max, min, abs, atan2, atan, hypot, exp, PI } = Math, TAU = PI * 2, V = new THREE.Vector3(), YK = new THREE.Vector3(0, 1, 0), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const { SECENEK, gorOku, gorYaz, yukle, hazir, Beden } = IN, ALAN = ['cins', 'ten', 'sac', 'sacRenk', 'kiyafet', 'kiyafetRenk', 'ayakkabi', 'yuz']; // kodun hane sırası
const duz = k => gorYaz(gorOku(k)), koyH = (k, i, v) => k.slice(0, i) + v + k.slice(i + 1); // geçerli kod; bir haneyi değiştir
// bir alanın bu görünüşte seçilebilenleri: [ad, renk, hane]
const liste = (i, k) => { let L = SECENEK[ALAN[i]]; if (typeof L === 'function') L = L(gorOku(k)); return (L || []).map((e, n) => typeof e === 'string' ? [e, '', n.toString(36)] : [e[0], e[1] || '', e[2] === undefined ? n.toString(36) : typeof e[2] === 'number' ? e[2].toString(36) : String(e[2])]); };

// ---------- ağ ----------
// görünüş yalnız değişince, odaya biri girince ve 4 saniyede bir kısa süre gider; gelmeyince alan taraf sonuncusunu korur
const AG = { k: null, n: 0, t: -9, o: { yg: undefined } };
export function ygAg(SV, sn, n) { if (AG.k !== SV.gor || n > AG.n) { AG.k = SV.gor; AG.t = sn; } AG.n = n; AG.o.yg = sn - AG.t < 1.6 || sn % 4 < .7 ? SV.gor : undefined; return AG.o; }
export const ygOku = (q, son) => typeof q !== 'string' ? son || '' : /^[0-9a-z]{9}$/.test(q) ? q : ''; // net.js: ham değer → biçimi doğru kod ya da ''
// p: arkadaş; doğrulanmış kod ya da '' (en çok 0,4 saniyede bir değişir)
export function ygGel(p) { if (p.ygh !== p.yg) { const t = performance.now(); if (!(t - p.ygt < 400)) { p.ygt = t; p.ygh = p.yg; p.ygk = p.yg ? duz(p.yg) : ''; } } return p.ygk || ''; }

// ---------- panel ----------
const TAB = [['kisi', 'Kişi', [0, 1]], ['sac', 'Saç', [2, 3, 7]], ['kiy', 'Kıyafet', [4, 5]], ['ayk', 'Ayakkabı', [6]]], BAS = ['Karakter', 'Ten', 'Saç', 'Saç rengi', 'Kıyafet', 'Kıyafet rengi', 'Ayakkabı', 'Sakal'];
const BAK = { kisi: [.5, 1.22, 1, 4.3, .05, .3], sac: [.915, .3, .56, 1.75, .03, .42], kiy: [.5, 1.22, 1, 4.3, .05, .3], ayk: [.1, .36, .8, 2.4, .26, .6] }; // bakılan yükseklik ve görünen boy (kişi boyuna oran), görünen en (m), uzaklık, yükseliş açısı, duruş açısı
export class Karakter {
  // C: { W, P, SV, cam, orbit, scene, keys, save, el, snd, PS, open, kucuk, acik(), yaya(), FR(), tavan, derle(nesne), tuval }
  constructor(C) {
    this.C = C; const { SV, el } = C; if (SV.gor) SV.gor = duz(SV.gor); else { let n = 0; SV.gor = duz(IN.rastgeleGor(() => n++ ? Math.random() : 0)); C.save(); } this.sv = C.kucuk ? 1 : 0; this.tab = 'kisi'; this.es = {}; this.F = { x: 0, y: 0, z: 0, a: 0, bos: 4, sg: -1 }; this.s = { v: 0, on: 1, vy: 0, don: 0, st: 0, iv: 0, vx: 0, vz: 0, bx: 0, by: 0, sabit: 1 }; this.n = 0; this.pw = this.ph = 0; this.zm = 1; this.dn = this.dy = this.dp = 0; this.gz = {}; this.hata = '';
    const st = document.createElement('style'); st.textContent = `#kar{width:min(400px,100vw);padding-top:0;gap:14px}#kar .mt{position:sticky;top:0;z-index:2;display:flex;gap:6px;margin:0 -22px 0 calc(-22px - var(--sl));padding:calc(12px + var(--st)) 14px 8px calc(14px + var(--sl));background:#141820}#kar .mt button{min-height:44px;min-width:44px;padding:4px 10px;border-radius:10px;background:rgba(255,255,255,.1);font:700 18px/1 var(--cond)}#kar .mt button.on{background:var(--sun);color:#1b1408}#kar .mt .ger{margin-left:auto;background:rgba(255,255,255,.2)}
#kar .sg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}#kar .sg.iki{grid-template-columns:1fr 1fr}#kar .sg button{min-height:52px;border-radius:12px;border:2px solid transparent;background:rgba(255,255,255,.12);font:700 18px/1.08 var(--cond);padding:5px 6px}#kar .sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px}#kar .sw button{border-radius:12px;border:2px solid transparent;background:rgba(255,255,255,.08);padding:5px 3px 5px;font:600 14px/1.05 var(--cond);min-height:64px}#kar .sw i{display:block;height:32px;border-radius:8px;margin-bottom:4px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}#kar .on{border-color:#fff!important}#kar .mt .on{border-color:transparent!important}
#karY{position:fixed;z-index:19;right:calc(14px + var(--sr));top:calc(14px + var(--st));display:flex;align-items:center;gap:9px;padding:8px 15px;border-radius:12px;background:var(--panel);border:1px solid var(--line);font:600 17px/1.15 var(--cond);pointer-events:none;white-space:nowrap}#karY.yuk::before{content:"";width:16px;height:16px;border-radius:50%;border:3px solid rgba(255,255,255,.28);border-top-color:var(--sun);animation:karD .8s linear infinite}@keyframes karD{to{transform:rotate(1turn)}}
@media(max-height:460px) and (orientation:landscape){#kar{width:min(330px,50vw);padding-left:calc(14px + var(--sl));padding-right:14px}#kar .mt{margin:0 -14px 0 calc(-14px - var(--sl));padding:calc(8px + var(--st)) 8px 8px calc(8px + var(--sl));gap:5px}#kar .mt button{padding:4px 8px;font-size:17px}#kar .sg button{min-height:48px}}@media(orientation:portrait) and (max-width:820px){#kar{max-height:46vh}#kar .mt{padding-top:12px;border-radius:22px 22px 0 0}}`; document.head.append(st);
    const s = this.sec = el('section', 'panel'); s.id = 'kar'; s.hidden = true; s.setAttribute('aria-label', 'Karakter'); document.getElementById('lobby').after(s); C.PS.push('kar');
    const b = el('button', 'btn g', 'Karakter'), m = document.getElementById('mdf'), r = el('div', 'row'); b.id = 'krk'; b.onclick = () => { C.snd.click(); this.ac(); }; m.before(r); m.classList.add('g'); r.append(m, b);
    const t = el('div', 'mt'); this.tb = TAB.map(([k, n]) => { const q = el('button', '', n); q.onclick = () => { C.snd.click(); this.sekme(k); }; t.append(q); return [k, q]; }); const g = el('button', 'ger', 'Geri'); g.onclick = () => { C.snd.click(); C.open('menu'); }; t.append(g); this.ic = el('div'); this.ic.style.cssText = 'display:grid;gap:16px'; const z = el('button', 'btn sea', 'Rastgele'); z.id = 'karR'; z.onclick = () => { C.snd.click(); this.rastgele(); }; s.append(t, this.ic, z);
    const y = this.yz = el('div'); y.id = 'karY'; y.hidden = true; y.setAttribute('role', 'status'); document.body.append(y);
    // ok tuşları aynı gruptaki seçenekler arasında gezer
    s.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code], q = document.activeElement, G = q?.parentElement; if (!d || q.tagName !== 'BUTTON' || !G.matches('.sg,.sw,.mt')) return; e.preventDefault(); G.children[(Array.prototype.indexOf.call(G.children, q) + d + G.children.length) % G.children.length].focus(); });
    // yakınlaştırma: tekerlek, iki parmak
    const T = C.tuval, pt = new Map(); T.addEventListener('wheel', e => { if (!C.acik()) return; e.preventDefault(); this.yak(exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0014)); }, { passive: false });
    T.addEventListener('pointerdown', e => { if (C.acik()) pt.set(e.pointerId, [e.clientX, e.clientY]); }); T.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) return; if (pt.size === 2) { const q = [...pt].find(([i]) => i !== e.pointerId)[1], a = hypot(o[0] - q[0], o[1] - q[1]), c = hypot(e.clientX - q[0], e.clientY - q[1]); if (a > 10 && c > 10) this.yak(a / c); } if (abs(e.clientX - o[0]) > 1) this.dn = 1; pt.set(e.pointerId, [e.clientX, e.clientY]); }); for (const n of ['pointerup', 'pointercancel']) T.addEventListener(n, e => pt.delete(e.pointerId));
  }
  get kod() { return duz(this.C.SV.gor); }
  yak(k) { this.zm = clamp(this.zm * k, .55, 1.35); }
  ac() { const C = this.C; if (C.FR()?.on) C.FR().kapat(); C.open('kar'); C.orbit.y = C.orbit.p = 0; this.taze = 1; this.hata = ''; this.yer(); this.sekme(this.tab); this.iste(this.kod); }
  sekme(k) { this.tab = k; for (const [q, b] of this.tb) { b.classList.toggle('on', q === k); b.setAttribute('aria-pressed', q === k); } const o = this.C.orbit; o.y = o.p = 0; this.zm = 1; this.n = 0; this.sec.scrollTop = 0; this.ciz(); }
  ciz() {
    const { el, snd } = this.C, k = this.kod, I = this.ic; I.textContent = ''; this.dg = [];
    for (const i of TAB.find(t => t[0] === this.tab)[2]) {
      const L = liste(i, k); if (L.length < 2) continue; const rk = L.some(e => e[1]), d = el('div', rk ? 'sw' : L.length < 3 || L.length === 4 ? 'sg iki' : 'sg'), ad = i === 7 && k[0] !== '0' ? 'Aksesuar' : BAS[i], q = el('div'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', ad);
      for (const [n, c, v] of L) { const b = el('button'); if (rk) { const y = el('i'); y.style.setProperty('--c', c || 'linear-gradient(135deg,#8d949c 49%,#3a3d42 51%)'); b.append(y); } b.append(n); b.onclick = () => { snd.click(); this.koy(i, v); }; d.append(b); this.dg.push([b, i, v]); }
      q.append(el('h3', '', ad), d); I.append(q);
    } this.isaret();
  }
  isaret() { const k = this.kod; for (const [b, i, v] of this.dg) { const o = k[i] === v; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); } }
  koy(i, v) {
    const k = this.kod, c = +k[0]; if (k[i] === v) { if (this.hata) this.iste(k); return; }
    if (i) { let y = koyH(k, i, v); if (i === 4 && IN.giysiRengi?.(c, parseInt(k[4], 36)).toString(36) === k[5]) y = koyH(y, 5, IN.giysiRengi(c, parseInt(v, 36)).toString(36)); return this.sec_(y); } // renk elle seçilmediyse yeni giysinin kendi rengi gelir
    this.es[k[0]] = k; let y = this.es[v]; if (!y) { y = duz(v + k[1] + 'z' + k[3] + '0zz00'); if (y[0] !== v) y = koyH(k, 0, v); } // erkek ve kadın görünüşü ayrı ayrı hatırlanır; ilk geçişte o cinsin varsayılanı ('z': geçersiz hane)
    this.sec_(y); this.ciz(); this.dg.find(q => q[1] === 0 && q[2] === v)?.[0].focus({ preventScroll: true });
  }
  rastgele() { const e = this.kod; let k = e; for (let n = 0; n < 60 && (k === e || k[0] !== e[0]); n++) k = duz(IN.rastgeleGor()); this.sec_(k[0] === e[0] ? k : e); } // cinsiyet aynı kalır
  sec_(k) { const { SV, save } = this.C; SV.gor = duz(k); save(); this.isaret(); this.iste(SV.gor); }
  // parçalar gelene dek eski görünüş durur; art arda seçimlerde yalnız sonuncusu yüklenir
  async iste(k) {
    this.son = k; this.hata = ''; if (this.is) return; this.is = 1; this.isT = performance.now(); const { scene, derle } = this.C;
    try {
      while (this.var !== this.son) {
        const q = this.son; if (!hazir(q, this.sv)) await yukle(q, this.sv); if (q !== this.son) continue; await new Promise(r => setTimeout(r)); if (!this.b) { const b = new Beden(scene, q, this.sv); b.gor(false); await this.hrk(b); try { await Promise.race([derle?.(b.g), new Promise(r => setTimeout(r, 2500))]); } catch { } this.b = b; b.gor(this.acik); } else this.b.set(q); this.var = q; if (q === this.kod) this.C.yaya()?.gorKoy?.(q);
      }
    } catch (e) { console.error(e); if (this.son !== this.var) this.hata = navigator.onLine === false ? 'İnternet yok, görünüş yüklenemedi' : 'Yüklenemedi. Seçeneğe yeniden dokun'; } this.is = 0;
  }
  async hrk(b) { try { const m = await import('./hareket.js'); this.H = new m.Hareket(b); } catch (e) { console.error(e); this.H = null; } }
  // ---------- duracağı yer ----------
  dolu(x, y, z, r) { const W = this.C.W, L = W.cells?.[W.ci(x, z)]; if (L) for (const o of L) { if (o.rail || o.off || y > o.y1 + .1 || y < o.y0) continue; const dx = x - o.x, dz = z - o.z; if (o.t === 0 ? abs(dx * o.c - dz * o.s) < o.hx + r && abs(dx * o.s + dz * o.c) < o.hz + r : dx * dx + dz * dz < ((o.r || .2) + r) ** 2) return true; } return false; }
  // arabanın yanında (yürüyorsa olduğu yerde) önü açık, mümkünse yüzü güneşli bir yer ve bakış yönü seçer
  yer() {
    this.sf = 1; // duruş yeni yerde baştan başlasın
    const { W, P, yaya } = this.C, Y = yaya(), F = this.F, S = P.s, A = [], gun = U.uSunDir.value, sn = sin(P.yaw), cs = cos(P.yaw), D = [[.45, 0], [0, .45], [.32, .32], [.32, -.32]]; this.p0 = [P.pos.x, P.pos.z, !!Y?.on];
    if (Y?.on) { const { x, y, z } = Y.pos, a = atan2(x - P.pos.x, z - P.pos.z); for (let i = 0; i < 16; i++) A.push([x, y, z, a + i * TAU / 16, .6 * cos(i * TAU / 16), -1]); }
    else for (const sg of [-1, 1]) for (const du of [0, 2]) for (const [f, b] of [[.3, .62], [.3, .15], [-.3, 2.5], [0, PI / 2]]) { const u = S.W / 2 + .85 + du; A.push([P.pos.x + cs * u * sg + sn * S.L * f, P.pos.y - S.comY, P.pos.z - sn * u * sg + cs * S.L * f, P.yaw + sg * b, (sg < 0 ? .7 : 0) + f - du * .2 - (b > .1 && b < .2 ? .2 : 0), sg]); }
    let en = -1e9; for (const [x, y0, z, a, on, sg] of A) {
      const g0 = W.ground(x, z, y0 + .6), y = g0.y, yz = g0.s, h = (X, Z) => W.ground(X, Z, y + .6).y - y, dx = sin(a), dz = cos(a); let bos = 0, pz = 0, yk = 0; for (const [ox, oz] of D) { const m = h(x + ox, z + oz), n = h(x - ox, z - oz); pz = max(pz, abs(m + n), abs(m - n) - .12); for (const e of [-.9, .9]) if (W.ground(x + ox * e, z + oz * e, y + .6).s !== yz) pz = max(pz, .1); } // kaldırım kenarı ya da hendek: ayak yere oturmaz
      if (!this.dolu(x, y + .9, z, .25) && abs(y - y0) < 1.6) d: for (bos = .5; bos < 5; bos += .35) for (const e of [-.4, 0, .4]) { const X = x + dx * bos + dz * e, Z = z + dz * bos - dx * e, k = h(X, Z); if (bos < 3.4) yk = max(yk, k - bos * .05); if (k > 1.1 || this.dolu(X, y + 1.3, Z, .15)) break d; }
      const p = min(bos, 4.6) * 1.2 + on + (dx * gun.x + dz * gun.z) * (gun.y > 0 ? .8 : 0) - (pz > .04 ? 1.5 + pz * 6 : 0) - max(0, yk - .03) * 9; if (p > en) { en = p; Object.assign(F, { x, y, z, a, bos: max(bos, 1.6), sg }); }
    }
    this.zem = (x, z) => { const c = cos(this.a), s = sin(this.a); return W.ground(F.x + x * c + z * s, F.z - x * s + z * c, F.y + .5).y - F.y; };
  }
  // ---------- her kare ----------
  kare(dt) {
    const C = this.C, a = C.acik(), Y = C.yaya(); if (a !== this.acik) { this.acik = a; this.b?.gor(a); if (!a) { this.yz.hidden = true; if (this.is) this.son = this.kod; } } if (!a) return; const { P, orbit, keys } = C, F = this.F; if (P.speed < .3 && hypot(P.pos.x - this.p0[0], P.pos.z - this.p0[1]) > .4 || !!Y?.on !== this.p0[2]) { this.yer(); this.taze = 1; } /* araba kayıp durduysa yanına */ if (Y?.on && Y.ben) { if (Y.gorunsun) Y.gorunsun(false); else if (Y.ben.g) Y.ben.g.visible = false; } // yürüyorsa onun yerine paneldeki durur
    if (keys.KeyA || keys.KeyD) { orbit.y += ((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0)) * dt * 2.4; this.dn = 1; }
    const yk = this.is && performance.now() - this.isT > 160, y = yk ? this.b ? 'Yükleniyor' : 'Karakter hazırlanıyor' : this.hata || (this.dn || !this.b || (this.ipt = (this.ipt || 0) + dt) > 7 ? '' : 'Çevirmek için sürükle'); if (y !== this.yt) { this.yt = y; this.yz.textContent = y; this.yz.className = yk ? 'yuk' : ''; } this.yz.hidden = !y;
    if (!this.b) return; const g = this.b.g; this.a = F.a + BAK[this.tab][5] * -F.sg - orbit.y; g.position.set(F.x, F.y, F.z); g.rotation.set(0, this.a, 0); const b = wrapA(F.a - this.a), s = this.s, q = abs(b) < 1.9 ? clamp(b, -.5, .5) : 0; s.bx += (q - s.bx) * (1 - exp(-dt * 4)); if (this.H) { if (this.sf) { this.sf = 0; this.H.sifirla?.(); } this.H.poz(dt, s, this.zem); }
    this.bakis(dt, abs(b));
  }
  // baş kameraya bakar (duruş kaydındaki sağa sola bakmalar azalır); kişi arkasını dönünce bırakır
  bakis(dt, b) {
    const B = this.b.b, c = this.C.cam.position, k = (this.tab === 'sac' ? .88 : .6) * clamp((1.75 - b) / .6, 0, 1), sn = 1 - exp(-dt * 6); B[5].updateWorldMatrix(true, false); const m = B[5].matrixWorld.elements, l = hypot(m[8], m[9], m[10]) || 1, dx = c.x - m[12], dy = c.y - m[13], dz = c.z - m[14], y0 = atan2(m[8], m[10]);
    this.dy += (clamp(wrapA(atan2(dx, dz) - y0) * k, -.9, .9) - this.dy) * sn; this.dp += (clamp((atan2(dy, hypot(dx, dz)) - Math.asin(clamp(m[9] / l, -1, 1))) * k, -.5, .5) - this.dp) * sn; V.set(cos(y0), 0, -sin(y0)); for (const i of [4, 5]) { const p = i === 4 ? .4 : .6; B[i].parent.getWorldQuaternion(Q0); Q1.setFromAxisAngle(V, -this.dp * p).premultiply(Q2.setFromAxisAngle(YK, this.dy * p)); B[i].quaternion.premultiply(Q1.multiply(Q0).premultiply(Q0.invert())); }
  }
  kamera(dt) { // panelin yanında kalan boşluğa kişiyi sığdırır; seçilen bölüme göre yaklaşır
    const { cam, orbit, W, tavan } = this.C, F = this.F, w = innerWidth, h = innerHeight, port = h > w && w <= 820; if (this.n-- <= 0) { this.n = 15; this.pw = this.sec.offsetWidth; this.ph = this.sec.offsetHeight; }
    const B = this.b?.kisi?.boy || 1.79, [yc, by, en, uz, p0] = BAK[this.tab], pw = port ? 0 : this.pw, ph = port ? this.ph : 0, fw = max(120, w - pw), fh = max(110, h - ph), k = this.taze ? 1 : 1 - exp(-dt * 6), t = this; const ge = (n, v) => t.gz[n] = t.taze ? v : lerp(t.gz[n], v, k);
    const Y = ge('y', yc * B), N = ge('n', max(by * B * h / fh, en * h / fw) * this.zm), d = ge('d', min(uz, F.bos - .2)), p = clamp(ge('p', p0 + orbit.p * .7), -.12, .75), kay = ge('k', F.sg < 0 ? fw * (this.tab === 'sac' ? .03 : port ? .1 : .13) : 0), a = this.taze ? F.a : this.ka + wrapA(F.a - this.ka) * k; this.ka = a; this.taze = 0;
    const c = cam.position; c.set(F.x + sin(a) * d * cos(p), F.y + Y + d * sin(p), F.z + cos(a) * d * cos(p)); const gy = W.ground(c.x, c.z, F.y + 1.6).y + .22; if (c.y < gy) c.y = gy; tavan?.(c, gy - .22, F.y); cam.up.set(0, 1, 0); cam.lookAt(F.x, F.y + Y, F.z); cam.fov = clamp(atan(N / (2 * d)) * 360 / PI, 8, 80); cam.setViewOffset(w, h, -pw / 2 + kay, ph / 2, w, h); cam.updateProjectionMatrix();
  }
  // panel açıkken trafik kişinin ve kameranın içinden geçmez, önünde durur
  yolda(L) { if (!this.acik) return; const F = this.F, E = this.eng || (this.eng = [0, 1].map(() => ({ pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, av: { x: 0, y: 0, z: 0 }, fw: { x: 0, y: 0, z: 1 }, s: { L: .5, W: .6, H: 1.8, comY: 0, m: 80 }, wh: [], I: { y: 9 }, speed: 0, yaw: 0 }))); for (let i = 0; i < 2; i++) { const p = E[i].pos; p.x = F.x + sin(F.a) * 3.6 * i; p.y = F.y; p.z = F.z + cos(F.a) * 3.6 * i; L.push(E[i]); } }
  // gece yüzü karanlıkta kalmasın: arabanın far ışığı kısa süre kişiye bakar (yeni ışık eklemek bütün gölgelendiricileri yeniden derletirdi)
  isik(L) { const n = U.uNight.value, F = this.F; if (!this.acik || !this.b || n < .1) return; const a = F.a + .5 * F.sg, x = F.x + sin(a) * 5.5, z = F.z + cos(a) * 5.5, y = F.y + 3.5; L.color.set('#ffe9d2'); L.intensity = 52 * n; L.position.set(x, y, z); L.target.position.set(F.x, y, F.z); L.angle = PI / 2; L.penumbra = 1 - Math.acos(.95) / L.angle; } // huzmenin geniş, düz bölümü (gfx.js ledBeam: sis farı payı 1)
}
