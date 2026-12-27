/* TELEFON HIZI: kare süresini izler, yavaşlayınca neyin kısılacağına kendisi karar verir. Görüntü bulanıklaşmasın diye ekran ölçeği en sona kalır
   ve %84'ün altına inmez. Yalnız dokunmatikte çalışır; bilgisayarda eski ölçek ayarı sürer.
     HIZ.kur({ Q, ayar, olcek, oku })   main.js bir kez           HIZ.kare(dt, ft)   karenin başında      HIZ.bit()   çizim bittikten sonra
     HIZ.yukle(doku, ...)               dokuyu sırayla ekran kartına yollar
     HIZ.sifir()                        Ayarlar'da kalite değişti  HIZ.dilim(L, a, b) sıradaki işleri bölüşür (şehir dosyaları)
   İşlemci mi ekran kartı mı yoruldu, ikisi ayrı ayrı bilinir: işlemci yorulduysa çizilen parça sayısı azalır (trafik, ağaç, gölge alanı, uzak karo),
   ekran kartı yorulduysa piksel işi azalır (hareket bulanıklığı, gölge çözünürlüğü, çim, en son ölçek). */
import * as THREE from '../lib/three.module.min.js';
// Gölge geçişi: three tek derinlik malzemesi kullanır; çoklu çizimle (InstancedMesh) düz ağ sırayla gelince her geçişte program yeniden aranıyordu.
// Çoklu çizime kendi malzemesi verilir, arama biter. Yaprak gibi delikli malzemede three'nin kendi yolu sürer.
{ const mk = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), A = mk(), B = mk(), X = new WeakMap();
  Object.defineProperty(THREE.InstancedMesh.prototype, 'customDepthMaterial', { configurable: true, get() { const o = X.get(this); if (o) return o; const m = this.material; if (!m || Array.isArray(m) || m.alphaTest > 0 || m.alphaMap || m.displacementMap || this.morphTexture) return undefined; return this.instanceColor ? B : A; }, set(v) { v ? X.set(this, v) : X.delete(this); } }); }
// [ad, hangi darboğazda işe yarar (c işlemci, g ekran kartı), uygula(q: kalite, t: taban kalite)] sırayla: önce gözün en az fark ettiği
const BAS = [
  ['harita', 'c', q => { q.haritaHz = .1; }],
  ['bulanik', 'g', q => { q.blur = 0; }],
  ['trafik', 'c', (q, t) => { q.traf = Math.round(t.traf * .7); }],
  ['cim', 'g', (q, t) => { q.grass = Math.round(t.grass * .55); }],
  ['golge', 'cg', (q, t) => { q.shadowR = Math.round(t.shadowR * .72); q.shadow = Math.min(t.shadow, 768); }], // alan da küçülür: gölge kenarı aynı keskinlikte
  ['agac', 'c', (q, t) => { q.treeR = Math.round(t.treeR * .72); }],
  ['olcek1', 'g', q => { q.olc = .92; }],
  ['karo', 'c', q => { q.karo = .8; }],
  ['trafik2', 'c', (q, t) => { q.traf = Math.round(t.traf * .45); }],
  ['olcek2', 'g', q => { q.olc = .84; }]
];
export const HIZ = {
  on: false, L: [], P: new WeakSet(), dk: [], pn: 0, pL: 0, pS: null, is: 0, _t: 0, sn: 0, kotu: 0, iyi: 0, ara: 20, ft0: 0, son: '', bas: 0, og: 0, ogs: 4,
  kur(o) { this.o = o; this.on = !!o; const k = o.kayit?.(); if (Array.isArray(k?.l)) { this.L = k.l.filter(a => BAS.some(b => b[0] === a)).slice(0, 6); if (this.L.length) { this.L.pop(); this.uygula(); } } }, // geçen oturumda kısılanların biri eksiğiyle başlar: her açılışta baştan takılmasın
  sifir() { this.L = []; this.kotu = this.iyi = 0; this.ara = 20; this.bas = this.tavan = 0; this.kaydet(); },
  kare(dt, ft) {
    this._t = performance.now(); if (!this.on || document.hidden) return; if (!this.der && this.bas > 4) { this.der = 1; this.o.sahne?.traverse(m => { if (/-derle$/.test(m.name)) m.visible = false; }); } // yalnız açılışta gölgelendirici derlensin diye duran boş ağlar artık çizilmez
    if ((this.bas += dt) < 6 || (this.sn += dt) < 1) return; this.sn = 0; const c = this.is; // is: karenin işlemci süresi (yumuşatılmış)
    if (ft > 19 && c > ft * .75 && this.L.some(a => a.startsWith('olcek'))) { if (++this.og >= this.ogs) { this.og = 0; this.ogs = Math.min(240, this.ogs * 2); this.L = this.L.filter(a => !a.startsWith('olcek')); this.uygula(); this.kaydet(); return; } } else this.og = 0;
    if (ft > (this.tavan ? 37 : 23.5)) { this.iyi = 0; if (++this.kotu >= 3) { this.kotu = 0; this.kis(ft, c); } } else { this.kotu = 0; if ((ft < 17.8 && c < 10.5 || this.tavan && c < 12) && this.L.length) { if (++this.iyi >= this.ara) { this.iyi = 0; this.ac(ft); } } else this.iyi = Math.max(0, this.iyi - 1); }
  },
  yukle(...L) { if (this.on) this.dk.push(...L.filter(t => t?.isTexture)); }, // büyük dokular ekran kartına her karede bir tane gider, ilk çizimde hepsi birden değil
  bit() { if (this.dk.length && this.R) try { this.R.initTexture(this.dk.shift()); } catch { } if (this._t) this.is += (performance.now() - this._t - this.is) * .06; if (this.on && ++this.pn % 24 === 0) { this.tut(); if (this.pn === 48) this.isit(); } },
  // yakına gelen ilk yayanın gölgesi (dokulu ve delikli derinlik malzemesi) daha oyun başlamadan arkada derlenir
  isit() { const C = globalThis.__ufuk?.KAR?.C; if (!C?.derle || !this.o.sahne) return; try { const g = new THREE.BufferGeometry(), n = (a, k, T = Float32Array) => g.setAttribute(a, new THREE.BufferAttribute(new T(3 * k), k)), t = new THREE.DataTexture(new Uint8Array(4), 1, 1), b = new THREE.Bone(); n('position', 3); n('normal', 3); n('uv', 2); n('skinIndex', 4, Uint16Array); n('skinWeight', 4); for (let i = 0; i < 3; i++) g.addGroup(0, 3, i);
    const m = new THREE.SkinnedMesh(g, [[0, THREE.BackSide], [.42, THREE.DoubleSide], [0, THREE.DoubleSide]].map(([alphaTest, side]) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest, side }))); m.add(b); m.bind(new THREE.Skeleton([b])); this.dm = m; const S = this.o.sahne, f = S.fog; S.fog = null; try { C.derle(m)?.catch?.(() => { }); } finally { S.fog = f; } } catch { } }, // gölge geçişinde sis yoktur
  // gölgelendirici programı, onu kullanan son malzeme silinince atılıyor ve aynı şey (iş halkası, yaya gölgesi) yeniden belirince 30-150 ms takılarak baştan derleniyordu; elde tutulur
  tut() { const L = (this.R ||= globalThis.__ufuk?.KAR?.C?.R)?.info?.programs; if (!L || L.length === this.pL && L[L.length - 1] === this.pS) return; this.pL = L.length; this.pS = L[L.length - 1]; if (L.length < 260) for (const p of L) if (!this.P.has(p)) { this.P.add(p); p.usedTimes++; } },
  kis(ft, c) {
    if (!this.L.length) this.ft0 = ft; else if (!this.tavan && this.L.length >= 4 && ft > this.ft0 * .95 && ft < 36 && c < ft * .45) { this.tavan = 1; this.L = []; this.uygula(); this.kaydet(); return; } // pil tasarrufu ya da 30'luk ekran: kısmak işe yaramıyor, hepsini geri ver
    const cpu = c > ft * .6, w = cpu ? 'c' : 'g'; if (this.L.length && this.zor && performance.now() - this.zor < 25000 && this.son === 'ac') this.ara = Math.min(180, this.ara * 2); // açınca yine yavaşladı: bir dahaki denemeyi geciktir
    const b = BAS.find(b => !this.L.includes(b[0]) && b[1].includes(w)) || (ft > 30 ? BAS.find(b => !this.L.includes(b[0]) && !(c > ft * .75 && !b[1].includes('c'))) : null); if (!b) return; this.L.push(b[0]); this.son = 'kis'; this.zor = performance.now(); this.uygula(); this.kaydet();
  },
  ac() { this.L.pop(); this.son = 'ac'; this.zor = performance.now(); this.uygula(); this.kaydet(); },
  uygula() { const t = this.o.taban(), q = { ...t, olc: 1, karo: 1, haritaHz: 0 }; for (const a of this.L) BAS.find(b => b[0] === a)?.[2](q, t); this.o.ayar(q); },
  kaydet() { this.o?.yaz?.({ l: this.L.slice() }); },
  // iş bölüşümü: aynı karede bütün yükleyiciler çalışmasın. L: f(oyuncu, dt) listesi; bu karenin payı dolunca kalanlar sonraki karede, birikmiş süreleriyle önce çağrılır
  dilim(L, p, dt) {
    if (!this.on || !dt) { for (const u of L) u(p, dt); return; } const D = L.bd ||= new Float32Array(L.length), t0 = performance.now(), n = L.length; let i = L.bi | 0, k = 0; for (let j = 0; j < n; j++) D[j] += dt;
    for (; k < n; k++) { const j = i % n, d = D[j]; D[j] = 0; i = (j + 1) % n; L[j](p, Math.min(d, .25)); if (performance.now() - t0 > 4) break; } L.bi = i;
  }
};
