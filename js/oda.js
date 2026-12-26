// Odadaki arkadaşlar ekranda ve haritada: kim nerede, kim ara verdi. Tam ekran düğmesi ve odadayken ekranın kapanmaması da burada.
const D = document, $ = i => D.getElementById(i), GRI = '#9aa0a8';
const CSS = `#odaB{position:absolute;right:calc(14px + var(--sr));top:calc(66px + var(--st));display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;max-width:min(48vw,440px);pointer-events:none}#odaB[hidden],#lit:not([hidden])~#odaB{display:none!important}
#odaB button{display:flex;align-items:center;gap:7px;max-width:100%;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:4px 11px 4px 8px;font:600 17px/1.25 var(--cond);color:var(--text);pointer-events:auto}#odaB b{font:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#odaB small{font:600 15px var(--cond);color:var(--mute);white-space:nowrap}#odaB i{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid #fff}#odaB svg{flex:none;width:15px;height:15px;fill:var(--sun)}#odaB .ara{color:var(--mute)}#odaB .yal{border-color:var(--sun)}
@media(orientation:portrait) and (max-width:520px){#odaB{top:calc(182px + var(--st));max-width:168px;flex-direction:column;align-items:flex-end}body.t #konL{top:calc(182px + var(--st) + var(--odaH,0px))!important}#bTam{order:8}#top:has(#bLit[aria-expanded=true]) #bTam{visibility:hidden}}
#rot{pointer-events:auto!important}#plist>p{color:var(--mute);font-size:15px}@media(orientation:landscape) and (max-height:430px){#lobby{padding-top:calc(12px + var(--st));gap:10px}#lobby h1{font-size:34px}#lmsg{font-size:15px;line-height:1.25}#lin{gap:10px!important}#lin>div:first-child h3{display:none}#code{font-size:38px;line-height:1}#lin .row .btn{padding-block:9px}}`;
const kok = D.documentElement, tamAc = kok.requestFullscreen || kok.webkitRequestFullscreen, tamVar = !!tamAc && (D.fullscreenEnabled ?? D.webkitFullscreenEnabled ?? true), tamda = () => D.fullscreenElement || D.webkitFullscreenElement;
const ayri = navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches, iph = /iPhone|iPod/.test(navigator.userAgent);
// yan: telefonu yan çevrilmiş tut
export async function tamEkran(yan) { if (!tamVar) return false; try { if (!tamda()) await tamAc.call(kok, { navigationUI: 'hide' }); if (yan) try { await screen.orientation?.lock?.('landscape'); } catch { } return true; } catch { return false; } }
export const uzak = d => d < 1000 ? Math.round(d / (d < 100 ? 1 : 10)) * (d < 100 ? 1 : 10) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';

// Ortak sunucular: her biri en çok 12 kişi. Bilgisayardaki kopya (http) canlıdakilere karışmasın diye kendi adresinin numarasını kullanır
export const ORTAK = location.protocol === 'http:' ? [...'LMNP'].map(h => h + (location.port || 80)) : ['UVK6R6', 'UVK6R7', 'UVK6R8', 'UVK6R9', 'UVK6S2', 'UVK6S3', 'UVK6S4', 'UVK6S5'];
export class Oda {
  // o: { net, ghosts, cam, MAP, MAPS, odak(), mod(), dok(), open, isinla, toast, P, katil(kod) → hata yazısı ya da '' }
  constructor(o) {
    Object.assign(this, o); this.uyku = new Map(); this.t = 0; this.kT = 0; this.key = ''; this.yan = 0; this.kap = 0; this.girT = -1e9; this.gizT = performance.now(); this.hdf = null; const st = D.createElement('style'); st.textContent = CSS; D.head.append(st); const B = this.B = D.createElement('div'); B.id = 'odaB'; B.hidden = true; $('hud').append(B); this.L = [];
    // tam ekran: telefonda "Sür" ile kendiliğinden, sonra üstteki düğmeyle
    const T = this.T = D.createElement('button'); T.id = 'bTam'; T.title = 'Tam ekran'; T.setAttribute('aria-label', 'Tam ekran'); T.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>'; $('top').prepend(T); T.onclick = () => tamEkran(1).then(k => { if (!k) this.toast('Tam ekran burada açılamadı'); this.tam(); });
    for (const i of ['go', 'loy']) $(i).addEventListener('click', () => { if (this.dok() && !ayri && !this.kap) tamEkran(0); }); const deg = () => { this.tam(); if (!tamda() && !D.hidden && this.mod() === 'play') this.kap = 1; }; D.addEventListener('fullscreenchange', deg); D.addEventListener('webkitfullscreenchange', deg);
    const F = $('fs'); F.onclick = async () => { if (tamda()) return (D.exitFullscreen || D.webkitExitFullscreen).call(D)?.catch?.(() => { }); if (!await tamEkran(this.dok())) F.textContent = iph ? 'Safari\'de Paylaş, sonra Ana Ekrana Ekle' : 'Tam ekran burada açılamıyor'; }; const r = $('rot'); r.onclick = () => { r.hidden = true; tamEkran(1); }; if (tamVar && !ayri) r.textContent = 'Yan ve tam ekran için dokun'; this.tam();
    this.kur();
    if (!window.claude && location.protocol === 'https:') for (const [k, h] of [['manifest', 'manifest.webmanifest'], ['apple-touch-icon', 'simge-180.png']]) { const l = D.createElement('link'); l.rel = k; l.href = h; D.head.append(l); }
    // başka uygulamaya geçince oyun donar: arkadaşlara haber ver, sayfa çalışabildikçe odada tut
    const bek = () => { const s = this.net.state.s?.slice(); if (!this.net.code || !s) return; s[0] = Math.round(performance.now()) / 1000; s[8] = s[9] = s[10] = s[12] = 0; this.net.last = 0; this.net.send({ s, z: 1 }); }; D.addEventListener('visibilitychange', () => { if (D.hidden) bek(); else { this.net.last = 0; this.net.send({ z: 0 }); this.uyanik(); } }); setInterval(() => { if (D.hidden) bek(); }, 3000);
  }
  // ---------- ortak sunucu ve özel oda: oyunu açan herkes ortak sunucuya girer (dolunca sıradakine), özel oda yalnız isteyene. Sahibi yoktur, içeridekiler sürdürür
  kur() {
    $('sonOda').onclick = () => this.git(this.sonK); $('lv').onclick = () => this.git(ORTAK[0]); let k = ''; try { k = localStorage.ufukSonOda || ''; } catch { } this.sonK = /^[A-Z0-9]{3,6}$/.test(k) && !ORTAK.includes(k) ? k : ''; this.sonYaz();
    // başka sekmede unutulan oyun ortak sunucuda yer tutmasın; taşan sunucuda tek kalan birinciye dönsün
    setInterval(() => { const n = this.net, t = performance.now(); if (!n.code || this.ozel || typeof n.state.v === 'string' || n.state.v === 1) return; if (D.hidden) { if (t - this.gizT > 3e5) { this.uyudu = 1; n.leave(); } } else if (this.no > 0 && !n.peers.size && t - this.girT > 18e4) this.git(ORTAK[0], 1); }, 15000);
    D.addEventListener('visibilitychange', () => { if (D.hidden) this.gizT = performance.now(); else if (this.uyudu) { this.uyudu = 0; if (!this.net.code) this.git(ORTAK[0]); } });
  }
  sonYaz() { const b = $('sonOda'); b.hidden = !this.sonK; b.style.display = this.sonK ? '' : 'none'; b.textContent = 'Son özel odana dön: ' + this.sonK; }
  get kod() { return this.net.code || this.hdf?.k || ORTAK[0]; }
  get no() { return ORTAK.indexOf(this.kod); } // kaçıncı ortak sunucu, özel odada -1
  get ozel() { return this.no < 0; }
  get yer() { return this.ozel ? 'Özel oda' : 'Ortak sunucu' + (this.no ? ' ' + (this.no + 1) : ''); }
  // odaya giden tek yol: girene dek dener (3, 6, 12, sonra 20 sn arayla); başka hedef seçilince bırakır
  git(k, ses) { const g = this.hdf = { k, n: 0, ses }; this.uyudu = this.durdu = 0; clearTimeout(this.dz); return this.dene(g); }
  async dene(g) {
    if (this.hdf !== g || this.net.code === g.k) return; clearTimeout(this.dz); const yok = D.hidden && g.n || navigator.onLine === false;
    if (!yok) { g.n++; const h = await this.katil(g.k); if (this.hdf !== g || this.net.code === g.k) return; if (h === 'nonet' || g.n > 2 && this.net.kind === 'room') { this.durdu = 1; return; } } this.dz = setTimeout(() => this.dene(g), yok ? 2000 : Math.min(20000, 1500 * 2 ** Math.min(g.n, 4)));
  }
  // bağlantı koptu ya da oda dolu (net.onChange)
  koptu(neden) {
    const k = this.kod, i = this.no; clearTimeout(this.dz); if (/dolu/.test(neden || '')) { if (i < 0) { this.toast('Özel oda dolu (en çok 12 kişi), ortak sunucuya geçiliyor', 5); return this.git(ORTAK[0]); } if (i + 1 < ORTAK.length) { if (!this.hdf?.ses) this.toast('Ortak sunucu dolu, ' + (i + 2) + '. sunucuya geçiliyor', 4); return this.git(ORTAK[i + 1], this.hdf?.ses); } this.toast('Sunucular dolu, yer açılınca gireceksin', 5); }
    else this.toast(neden || 'Bağlantı koptu, yeniden bağlanılıyor', 4); const g = this.hdf = { k: /dolu/.test(neden || '') ? ORTAK[0] : k, n: performance.now() - this.girT < 15000 && this.hdf?.n || 0, geri: 1 }; this.dz = setTimeout(() => this.dene(g), g.k === k ? 3000 * 2 ** Math.min(g.n, 3) : 20000);
  }
  // açılış. od: linkteki oda ya da harita değişirken taşınan oda
  basla(od) { if (od && !ORTAK.includes(od)) { this.open('lobby'); this.linkle(); } return this.git(od || ORTAK[0]); }
  // odaya girildi: içeridekiler tek tek değil, toplu duyurulur
  bagla() {
    this.uyku.clear(); this.t = 0; this.girT = performance.now(); const k = this.net.code, g = this.hdf; if (this.ozel) { try { localStorage.ufukSonOda = this.sonK = k; } catch { } this.sonYaz(); } try { history.replaceState(null, '', location.pathname + location.search + (this.ozel && !window.claude ? '#oda-' + k : '')); } catch { }
    clearTimeout(this.oz); this.oz = setTimeout(() => { if (this.net.code !== k || g?.ses) return; const A = [...this.net.peers.values()].map(p => p.name), n = A.length; if (n || g?.geri || this.ozel) this.toast((g?.geri ? 'Yeniden bağlandın. ' : '') + this.yer + ': ' + (n > 3 ? n + ' kişi burada' : n ? A.join(', ') + ' burada' : 'şimdilik yalnızsın'), 3.5); }, 3600);
  }
  get yeni() { return performance.now() - this.girT < 3500; }
  // menüdeki satır
  durumYaz() { const n = this.net, t = n.kind === null ? 'Bu tarayıcıda çok oyunculu bağlantı yok' : n.code ? this.yer + ': ' + (n.peers.size ? n.peers.size + 1 + ' kişi' : 'şimdilik yalnızsın') : (this.ozel ? 'Özel odaya' : 'Ortak sunucuya') + ' bağlanılıyor', c = n.code ? 'on' : ''; if (t !== this.dy) { this.dy = t; $('srv').textContent = t; $('srv').className = c; } }
  tam() { this.T.hidden = !this.dok() || !tamVar || ayri || !!tamda(); }
  ipucu() { if (this.ip || !iph || ayri || tamVar || window.claude) return; this.ip = 1; try { if (localStorage.ufukAna) return; localStorage.ufukAna = 1; } catch { } setTimeout(() => this.toast('Tam ekran için Safari\'de Paylaş, sonra Ana Ekrana Ekle', 6), 9000); }
  async uyanik() { if (D.hidden || !this.net.code || this.kilit || !navigator.wakeLock) return; try { const k = this.kilit = await navigator.wakeLock.request('screen'); k.onrelease = () => { if (this.kilit === k) this.kilit = null; }; } catch { this.kilit = null; } }
  // oyuncu düştü / geldi (net.onChange). Uykuya dalan 10 dakika unutulmaz
  gitti(p) { const L = p.buf[p.buf.length - 1]; if (p.uyku && L) this.uyku.set(p.id, { u: p.u, name: p.name, map: p.map, plate: p.plate, x: L[1], z: L[3], t: performance.now() }); this.t = 0; }
  geldi(p) { let g = false; for (const [k, q] of this.uyku) if (q.u && q.u === p.u || q.name === p.name && q.plate === p.plate) { this.uyku.delete(k); g = true; } this.t = 0; return g; }
  // linkle giren, arkadaşının arkasında başlar
  linkle() { this.yan = performance.now(); this.y0 = [this.P.pos.x, this.P.pos.z]; }
  yanina() {
    if (performance.now() - this.yan > 60000 || Math.hypot(this.P.pos.x - this.y0[0], this.P.pos.z - this.y0[1]) > 80) { this.yan = 0; return; } for (const [id, g] of this.ghosts) { const p = this.net.peers.get(id); if (!p || p.map !== this.MAP || !g.name || p.buf.length < 2) continue; this.yan = 0; const x = g.v.pos.x, z = g.v.pos.z, y = g.v.yaw; if (Math.hypot(x - this.P.pos.x, z - this.P.pos.z) < 60) return; this.isinla(x - Math.sin(y) * 10, z - Math.cos(y) * 10, y, g.v.pos.y + 1, p.name + ' ile buluşuluyor'); return; }
  }
  // haritaya çizilecekler: { x, z, c, ad }
  kisi() { const R = []; for (const [, g] of this.ghosts) if (g.name) { const c = g.yp || g.v; R.push({ x: c.pos.x, z: c.pos.z, c: g.col, ad: g.name }); } for (const q of this.uyku.values()) if (q.map === this.MAP) R.push({ x: q.x, z: q.z, c: GRI, ad: q.name + ' (ara verdi)' }); return R; }
  mini(m, pt) { for (const q of this.kisi()) { const k = pt(q.x, q.z, q.c, 22, 1); if (!k) continue; m.strokeStyle = '#fff'; m.lineWidth = 5; m.stroke(); m.fillStyle = '#fff'; m.font = '800 31px "Barlow Condensed",Arial'; m.textAlign = 'center'; m.lineWidth = 5; m.strokeStyle = 'rgba(17,21,28,.75)'; const h = (q.ad[0] || '?').toLocaleUpperCase('tr'); m.strokeText(h, k[0], k[1] + 11); m.fillText(h, k[0], k[1] + 11); } }
  kare(dt) {
    if (this.yan) this.yanina(); if ((this.t -= dt) > 0) return; this.t = .2; this.tam(); this.durumYaz(); const n = this.net, B = this.B; if (!n.code) { if (!B.hidden) B.hidden = true; if (this.kilit) { this.kilit.release?.().catch?.(() => { }); this.kilit = null; } return; } if ((this.kT -= .2) < 0) { this.kT = 5; if (this.mod() === 'play' || n.peers.size) this.uyanik(); }
    const now = performance.now(); for (const [k, q] of this.uyku) if (now - q.t > (this.ozel ? 6e5 : 18e4)) this.uyku.delete(k); const O = this.odak().pos, e = this.cam.matrixWorld.elements, fx = -e[8], fz = -e[10], R = [];
    for (const p of n.peers.values()) { const g = this.ghosts.get(p.id); if (p.map !== this.MAP) R.push([p.name, this.MAPS[p.map][2] + ' haritasında', p.col, null, '']); else if (p.z) R.push([p.name, 'ara verdi', GRI, null, 'ara']); else if (g) { const c = g.yp || g.v, dx = c.pos.x - O.x, dz = c.pos.z - O.z, d = Math.hypot(dx, dz); R.push([p.name, d < 12 ? '' : uzak(d), p.col, d > 12 ? Math.atan2(dz * fx - dx * fz, dx * fx + dz * fz) : null, '', d]); } }
    R.sort((a, b) => (a[5] ?? 1e6) - (b[5] ?? 1e6)); for (const q of this.uyku.values()) R.push([q.name, 'ara verdi', GRI, null, 'ara']); if (!R.length && (this.ozel || now - this.girT < 3e4)) R.push([this.ozel ? 'Odada yalnızsın' : 'Sunucuda yalnızsın', window.claude ? 'Kodu gönder' : 'Linki gönder', '#ffb540', null, 'yal']); const f = R.length > 4 ? R.length - 3 : 0; if (f) { R.length = 3; R.push(['+' + f + ' kişi', '', GRI, null, '']); }
    B.hidden = false; while (this.L.length < R.length) { const b = D.createElement('button'), i = D.createElement('i'), a = D.createElement('b'), s = D.createElement('small'), v = D.createElement('span'); v.style.display = 'grid'; v.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l6 13-6-3.4L2 14z"/></svg>'; b.append(i, a, s, v); b.onclick = () => this.open('lobby'); B.append(b); this.L.push({ b, i, a, s, v, k: '' }); }
    this.L.forEach((l, j) => { const r = R[j]; l.b.hidden = !r; if (!r) return; const k = r[0] + '|' + r[1] + r[2] + r[4]; if (l.k !== k) { l.k = k; l.a.textContent = r[0]; l.s.textContent = r[1]; l.i.style.background = r[2]; l.b.className = r[4]; } l.v.hidden = r[3] === null; l.v.style.display = r[3] === null ? 'none' : 'grid'; if (r[3] !== null) l.v.style.transform = `rotate(${r[3].toFixed(2)}rad)`; }); const h = R.length * 38 + 'px'; if (this.hh !== h) B.style.setProperty('--x', this.hh = h), $('hud').style.setProperty('--odaH', h);
  }
}
