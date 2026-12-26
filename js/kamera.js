/* KAMERA AYARI: her kameranın uzaklığı, yüksekliği, bakış açısı, görüş genişliği ve yana kayması ayrı ayarlanır, bir kez ayarlanınca kalır.
   Kameralar: k0 takip, k1 uzak, k4 iç, k2 kaput, k3 tampon (sayı = main.js camMode); y0..y3 yürürken (sayı = yaya.uz).
     KMR.A[kod]            kullanıma hazır ayar { uz, yk, ba, fv, yn }: uz çarpan (k0, k1, y0..y2) ya da ileri metre (k2, k3, k4), yk ve yn metre (yn: sağa +), ba radyan (yukarı +), fv derece
     KMR.son(cam, g, m)    main.js ve yolcu.js: kamera konduktan sonra yan, açı ve genişlik; k2, k3, k4'te yer de (g: araba)
     KMR.ac()              ayar ekranı (Ayarlar > Kontroller ya da kamera düğmesini basılı tutmak)
   Kayıt: KAR.depo('kam') = { k0: [uz, yk, ba, fv, yn], ... } tam sayılar (yüzde, cm, derece); yalnız fabrikadan farklı olan yazılır.
   Ayarlar ekranındaki Kontroller bölümü de burada kurulur (direksiyon türü, nitro süresi, direksiyon seti, kamera). */
import { THREE } from './gfx.js';
import { KAR } from './kariyer.js';
import { clamp } from './util.js';
const { PI, hypot, round } = Math, $ = i => document.getElementById(i), RAD = PI / 180, EN = ['uz', 'yk', 'ba', 'fv', 'yn'];
// [en az, en çok, adım, fabrika]; null: o kamerada yok
const TIP = {
  tk: { uz: [55, 220, 5, 100], yk: [-80, 350, 5, 0], ba: [-14, 14, 1, 0], fv: [-18, 30, 1, 0], yn: [-150, 150, 5, 0] },
  on: { uz: [-40, 150, 5, 0], yk: [-20, 80, 5, 0], ba: [-15, 15, 1, 0], fv: [-18, 30, 1, 0], yn: [-80, 80, 5, 0] },
  tp: { uz: [0, 150, 5, 0], yk: [-15, 80, 5, 0], ba: [-15, 15, 1, 0], fv: [-18, 30, 1, 0], yn: [-80, 80, 5, 0] },
  ic: { uz: [-20, 18, 1, 0], yk: [-12, 10, 1, 0], ba: [-15, 15, 1, 0], fv: [-14, 24, 1, 0], yn: [-10, 10, 1, 0] },
  ya: { uz: [60, 220, 5, 100], yk: [-40, 80, 5, 0], ba: null, fv: [-14, 30, 1, 0], yn: [-90, 60, 5, 0] },
  gz: { uz: null, yk: null, ba: null, fv: [-14, 30, 1, 0], yn: null } };
const KAMLAR = { k0: ['Takip', 'tk'], k1: ['Uzak', 'tk'], k4: ['İç', 'ic'], k2: ['Kaput', 'on'], k3: ['Tampon', 'tp'], y0: ['Yakın', 'ya'], y1: ['Orta', 'ya'], y2: ['Uzak', 'ya'], y3: ['Göz', 'gz'] };
const CARPAN = t => t === 'tk' || t === 'ya', art = (v, b) => (v > 0 ? '+' : '') + v + b;
const YAZI = { uz: t => CARPAN(t) ? 'Uzaklık' : 'İleri, geri', yk: () => 'Yükseklik', ba: () => 'Bakış açısı', fv: () => 'Görüş genişliği', yn: () => 'Sola, sağa' }, BIRIM = { uz: (t, v) => CARPAN(t) ? '%' + v : art(v, ' cm'), yk: (t, v) => art(v, ' cm'), ba: (t, v) => art(v, '°'), fv: (t, v) => art(v, '°'), yn: (t, v) => art(v, ' cm') };
const fab = k => { const T = TIP[KAMLAR[k][1]]; return EN.map(a => T[a] ? T[a][3] : 0); };
// kayıttan: sayı olmayan fabrika olur, sınır dışı sınıra çekilir
export const kamOku = o => { const r = {}; for (const k in KAMLAR) { const v = o?.[k]; if (!Array.isArray(v)) continue; const T = TIP[KAMLAR[k][1]], F = fab(k), y = EN.map((a, i) => T[a] && Number.isFinite(v[i]) ? clamp(round(v[i]), T[a][0], T[a][1]) : F[i]); if (y.some((q, i) => q !== F[i])) r[k] = y; } return r; };
const coz = (k, v) => { const c = CARPAN(KAMLAR[k][1]); return { uz: c ? (v[0] || 100) / 100 : v[0] / 100, yk: v[1] / 100, ba: v[2] * RAD, fv: v[3], yn: v[4] / 100 }; };
const CSS = `#kam{gap:10px}#kam .kmS{display:flex;gap:6px;flex-wrap:wrap}#kam .kmS button{flex:1 1 60px;min-height:44px;border-radius:10px;border:2px solid transparent;background:rgba(255,255,255,.12);font:700 18px var(--cond);padding:4px 6px}#kam .kmS .on{border-color:var(--sun);color:var(--sun)}
#kam .kmL{display:grid;grid-template-columns:auto 1fr 58px;gap:2px 12px;align-items:center}#kam .kmL label{display:contents}#kam .kmL span{font-weight:600}#kam .kmL output{font:700 17px var(--cond);text-align:right;color:var(--sun)}#kam .kmL input{width:100%;height:40px;accent-color:var(--sun);touch-action:none}
#kam p{font-size:14px;margin:0}#kmrD{position:fixed;inset:0;z-index:19;touch-action:none;cursor:move}#kam[hidden]+#kmrD{display:none}
#kam .kmS button{padding:4px 2px}@media(orientation:landscape){body:has(#kam:not([hidden])) #c{transform:translateX(min(165px,21vw))}#kam .kmS{display:grid;grid-template-columns:repeat(6,1fr)}#kam .kmS button{grid-column:span 2}#kam .kmS button:nth-child(n+4){grid-column:span 3}#kam .kmS button:first-child:nth-last-child(-n+4),#kam .kmS button:first-child:nth-last-child(-n+4)~button{grid-column:span 3}#kam{width:min(330px,42vw);padding:calc(14px + var(--st)) 16px calc(12px + var(--sb)) calc(16px + var(--sl))}}@media(orientation:landscape) and (max-height:480px){#kam h2{font-size:27px}#kam{gap:7px}#kam .kmL input{height:34px}#kam .btn{min-height:42px;font-size:18px}}
@media(orientation:portrait) and (max-width:820px){body:has(#kam:not([hidden])) #c{transform:translateY(-21vh)}#kam p{display:none}#kam{max-height:44vh;gap:7px;padding:14px 16px calc(12px + var(--sb))}#kam h2{font-size:27px}#kam .kmL input{height:32px}#kam .btn{min-height:42px;font-size:18px}}
#kon{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:14px;background:rgba(255,255,255,.06)}#kon h3{margin:0}#kon .drS{display:grid;grid-template-columns:1fr 1fr;gap:8px}#kon .drS button{min-height:64px;border-radius:12px;border:2px solid transparent;background:rgba(255,255,255,.1);display:flex;align-items:center;gap:10px;padding:8px 12px;font:700 18px/1.1 var(--cond);text-align:left}#kon .drS .on{border-color:var(--sun)}#kon .drS svg{width:32px;height:32px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#kon .gzl{display:none}#kon .ust{border-top:0;padding-top:0;margin-top:0}`;
const SIM = { simit: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="M3.2 11h6.4M14.4 11h6.4M12 14.4V21"/>', kaydir: '<rect x="2" y="8" width="20" height="8" rx="4"/><circle cx="14.5" cy="12" r="2.6"/>', dugme: '<rect x="2" y="6" width="9" height="12" rx="2.5"/><rect x="13" y="6" width="9" height="12" rx="2.5"/><path d="M7.6 9.5L5.4 12l2.2 2.5M16.4 9.5l2.2 2.5-2.2 2.5"/>', egim: '<rect x="4" y="8" width="16" height="8.5" rx="2" transform="rotate(-18 12 12)"/><path d="M3 19.5c1.6 1.6 3.6 2.3 5.6 2.2M21 4.5c-1.6-1.6-3.6-2.3-5.6-2.2"/>' };
const A = {}; for (const k in KAMLAR) A[k] = coz(k, fab(k));
const v1 = new THREE.Vector3();
export const KMR = {
  A, C: null, k: 'k0',
  kur(C) { // { W, orbit, cam, el, snd, toast, open, play, PS, dir, dok(), yaya(), yolcu, fr(), kam(), setKam(m) }
    if (this.C) return; this.C = C; KAR.depo('kam', kamOku); this.coz(); const { el, snd } = C, st = el('style'); st.textContent = CSS; document.head.append(st);
    const S = this.S = el('section', 'panel'); S.id = 'kam'; S.hidden = true; const b = el('div', 'row'), t = el('button', 'btn hot', 'Tamam'); t.type = 'button'; t.onclick = () => { snd.click(); C.play(); }; b.append(el('h2', 'g', 'Kamera ayarı'), t); this.sec_ = el('div', 'kmS'); this.L = el('div', 'kmL'); const s = el('button', 'btn', 'Bu kamerayı sıfırla'); s.type = 'button'; s.onclick = () => { snd.click(); this.koy(this.k, fab(this.k)); this.ciz(); }; S.append(b, this.sec_, this.L, el('p', '', C.dok() ? 'Ekranda da sürükleyebilirsin, iki parmakla uzaklık.' : 'Ekranda da sürükleyebilirsin, tekerlekle uzaklık.'), s);
    const D = el('div'); D.id = 'kmrD'; $('set').after(S, D); C.PS.push('kam'); this.surukle(D); this.kontrol();
    { // kamera düğmesi: kısa dokunuş değiştirir, basılı tutunca ayar açılır
      const d = $('bCam'); let z = 0; const bit = () => { clearTimeout(z); z = 0; }; d.title = 'Kamera değiştir, basılı tut: ayarla'; d.addEventListener('pointerdown', e => { if (e.button) return; bit(); z = setTimeout(() => { z = 0; this.ac(); }, 520); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) d.addEventListener(n, bit); }
  },
  coz() { const o = KAR.depo('kam'); for (const k in KAMLAR) A[k] = coz(k, o[k] || fab(k)); },
  oku(k) { return KAR.depo('kam')[k] || fab(k); },
  koy(k, v) { const o = KAR.depo('kam'), F = fab(k); if (v.every((q, i) => q === F[i])) delete o[k]; else o[k] = v; A[k] = coz(k, v); KAR.kaydet(); },
  yaz(k, a, x) { const T = TIP[KAMLAR[k][1]][a]; if (!T) return; const v = this.oku(k).slice(); x = clamp(round(x / T[2]) * T[2], T[0], T[1]); if (v[EN.indexOf(a)] === x) return; v[EN.indexOf(a)] = x; this.koy(k, v); this.goster(); },
  // ---------- kamera ----------
  dolu(p) { const W = this.C?.W, L = W?.cells[W.ci(p.x, p.z)]; if (!L) return false; for (const e of L) { if (e.rail || e.tree || p.y > e.y1 || e.t !== 0) continue; const dx = p.x - e.x, dz = p.z - e.z; if (Math.abs(dx * e.c - dz * e.s) < e.hx + .4 && Math.abs(dx * e.s + dz * e.c) < e.hz + .4) return true; } return false; },
  son(c, g, m) { const k = 'k' + m, a = A[k]; if (!a) return; if (m >= 2) { if (a.uz || a.yk || a.yn) c.position.add(v1.set(-a.yn, a.yk, a.uz).applyQuaternion(g.quaternion)); } else if (a.yn) { for (let q = 1; q > 0; q -= .25) { c.translateX(a.yn * q); if (!this.dolu(c.position)) break; c.translateX(-a.yn * q); } } if (a.ba) c.rotateX(a.ba); if (a.fv) c.fov = clamp(c.fov + a.fv, 30, 112); c.updateProjectionMatrix(); },
  // ---------- ekran ----------
  liste() { const y = this.C.yaya(); return y?.on ? y.yl ? ['k0', 'k1'] : ['y0', 'y1', 'y2', 'y3'] : ['k0', 'k1', 'k4', 'k2', 'k3']; },
  simdi() { const y = this.C.yaya(); return y?.on ? y.yl ? 'k' + (this.C.yolcu.kam_ === 1 ? 1 : 0) : 'y' + (y.uz | 0) : 'k' + this.C.kam(); },
  ac() { const C = this.C; if (C.fr()?.on) return C.toast('Önce serbest görüşten çık', 3); if (C.yaya()?.is) return; C.snd.click(); C.orbit.y = C.orbit.p = 0; this.k = this.simdi(); this.kur1(); C.open('kam'); if (!this.liste().includes(this.k)) this.gec(this.liste()[0]); else this.ciz(); },
  kur1() { const y = this.C.yaya(); if (y?.on && y.yl && this.C.yolcu.kam_ === 2) this.C.yolcu.kam_ = 0; },
  gec(k) { const C = this.C, y = C.yaya(), n = +k[1]; this.k = k; if (k[0] === 'y') y.uz = n; else if (y?.on) C.yolcu.kam_ = n; else C.setKam(n); this.ciz(); },
  ciz() {
    const { el, snd } = this.C; this.sec_.textContent = ''; for (const k of this.liste()) { const b = el('button', k === this.k ? 'on' : '', KAMLAR[k][0]); b.type = 'button'; b.setAttribute('aria-pressed', k === this.k); b.onclick = () => { snd.click(); this.gec(k); }; this.sec_.append(b); }
    this.L.textContent = ''; this.R = {}; const t = KAMLAR[this.k][1]; for (const a of EN) { const T = TIP[t][a]; if (!T) continue; const l = el('label'), i = el('input'), o = el('output'); i.type = 'range'; i.min = T[0]; i.max = T[1]; i.step = T[2]; i.oninput = () => this.yaz(this.k, a, +i.value); l.append(el('span', '', YAZI[a](t)), i, o); this.L.append(l); this.R[a] = [i, o]; } this.goster();
  },
  goster() { if (!this.R) return; const v = this.oku(this.k), t = KAMLAR[this.k][1]; EN.forEach((a, i) => { const r = this.R[a]; if (!r) return; if (+r[0].value !== v[i]) r[0].value = v[i]; r[1].textContent = BIRIM[a](t, v[i]); }); },
  // ekranda sürükleme: yukarı aşağı yükseklik, sağa sola yan; iki parmak ya da tekerlek uzaklık (olmayan kamerada görüş genişliği)
  surukle(D) {
    const P = new Map(); let b = null, d0 = 0; const bas = () => { const v = this.oku(this.k), p = [...P.values()]; b = p.length ? { v, x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length } : null; d0 = p.length > 1 ? hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; };
    const uzak = (v, k) => { const t = KAMLAR[this.k][1]; if (t === 'gz') this.yaz(this.k, 'fv', v[3] + (k - 1) * 40); else if (CARPAN(t)) this.yaz(this.k, 'uz', v[0] * k); else this.yaz(this.k, 'uz', v[0] - (k - 1) * (t === 'ic' ? 40 : 160)); };
    D.addEventListener('pointerdown', e => { e.preventDefault(); if (P.size > 1) return; try { D.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); bas(); });
    D.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q || !b) return; q.x = e.clientX; q.y = e.clientY; const p = [...P.values()], t = KAMLAR[this.k][1]; if (p.length > 1) { const d = hypot(p[0].x - p[1].x, p[0].y - p[1].y); if (d0 > 20 && d > 20) uzak(b.v, d0 / d); return; } const s = t === 'ic' ? .06 : t === 'on' || t === 'tp' ? .35 : .8; this.yaz(this.k, 'yn', b.v[4] - (p[0].x - b.x) * s); this.yaz(this.k, 'yk', b.v[1] + (p[0].y - b.y) * s); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) D.addEventListener(n, e => { if (P.delete(e.pointerId)) bas(); }); D.addEventListener('wheel', e => { e.preventDefault(); const v = this.oku(this.k), t = KAMLAR[this.k][1], T = TIP[t].uz || TIP[t].fv, y = e.deltaY > 0 ? 1 : -1; this.yaz(this.k, TIP[t].uz ? 'uz' : 'fv', v[TIP[t].uz ? 0 : 3] + (CARPAN(t) || t === 'gz' ? y : -y) * T[2]); }, { passive: false });
  },
  // ---------- Ayarlar ekranı: Kontroller ----------
  kontrol() {
    const { el, snd, dir } = this.C, K = el('div'); K.id = 'kon'; K.append(el('h3', '', 'Kontroller')); $('set').querySelector('.row').after(K); const sT = $('sT'), r = sT?.closest('.set'), dugmeler = [];
    if (r) { const G = el('div', 'drS'); G.setAttribute('role', 'group'); G.setAttribute('aria-label', 'Direksiyon türü'); for (const o of sT.options) { if (!SIM[o.value]) continue; const b = el('button'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIM[o.value]}</svg>`; b.append(el('span', '', o.textContent)); b.onclick = () => { snd.click(); sT.value = o.value; sT.dispatchEvent(new Event('change', { bubbles: true })); isle(); }; dugmeler.push([o.value, b]); G.append(b); } sT.classList.add('gzl'); K.append(r, G); }
    const isle = () => { for (const [v, b] of dugmeler) { b.classList.toggle('on', sT.value === v); b.setAttribute('aria-pressed', sT.value === v); } };
    for (const i of ['dirN', 'dirE']) if ($(i)) K.append($(i)); if ($('sN')) K.append($('sN').closest('.set')); const c = el('button', 'btn', 'Kamera ayarı'); c.type = 'button'; c.id = 'kmrB'; c.onclick = () => this.ac(); K.append(c); if ($('dsK')) { if (this.C.dok()) K.append($('dsK')); else { K.firstChild.after($('dsK')); $('dsK').classList.add('ust'); } }
    if (dir) { const a = dir.ayar; dir.ayar = function () { a.apply(this, arguments); isle(); }; dir.ayar(); } isle();
  }
};
