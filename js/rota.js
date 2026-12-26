/* ROTA: işaretlenen yere giden yol, haritada mor çizgi, yolda gidiş yönüne akan oklar.
     ROTA.renk, ROTA.halka      haritadaki çizginin ve hedefin rengi, kenarı (oyuncu seçer, KAR.depo('rota'))      ROTA.ayar(C) renk seçicileri kurar
     ROTA.kur(W, scene, U)      main.js bir kez        ROTA.duzelt(yol, bas, son)  düğüm listesini oyuncudan başlatır, hedefte bitirir
     ROTA.kare(wp, P, gor, dt)  her kare. wp.yol: [[x, z], ...]
   Oklar yalnız öndeki 150 metrede çizilir: örnekler 2,5 m arayla bir kez hesaplanır, araba ilerledikçe sıradakiler eklenir. */
import { THREE } from './gfx.js';
import { clamp, smooth } from './util.js';
import { KAR } from './kariyer.js';
const { hypot, min, max, floor, abs, atan2 } = Math, N = 62, AR = 2.5, PER = 5, EN = 1.35; // N örnek, AR aralık (m), PER iki ok arası, EN yarım genişlik
const VS = 'attribute vec2 c;varying vec2 v;void main(){v=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `varying vec2 v;uniform float s0,faz,son;uniform vec3 r1,r2;void main(){float a=smoothstep(3.,9.,v.y-s0)*(1.-smoothstep(95.,146.,v.y-s0))*(1.-smoothstep(son-4.,son,v.y));if(a<.01)discard;
float u=abs(v.x),w=fract((v.y+u*1.5)/${PER.toFixed(1)}-faz),d=fwidth((v.y+u*1.5)/${PER.toFixed(1)})*1.2;float o=smoothstep(.0,.03+d,w)*(1.-smoothstep(.36,.39+d,w));o=mix(o,.36,smoothstep(.25,.7,d));
float k=1.-smoothstep(.86,1.,u);vec3 r=mix(r1,r2,o);gl_FragColor=vec4(r,a*k*(.34+.62*o));}`;
export const RENKLER = [['Mor', '#d92bff'], ['Turkuaz', '#12e6ff'], ['Yeşil', '#2bf563'], ['Sarı', '#ffe11f'], ['Kırmızı', '#ff2740'], ['Mavi', '#2b78ff'], ['Turuncu', '#ff8a1c'], ['Beyaz', '#ffffff']];
const HEX = /^#[0-9a-f]{6}$/i, rotaOku = o => ({ r: HEX.test(o?.r) ? o.r.toLowerCase() : RENKLER[0][1] });
export const ROTA = {
  renk: RENKLER[0][1], halka: '#fff', r1: new THREE.Color(), r2: new THREE.Color(), L: [],
  boya(h) { // harita çizgisi, yoldaki oklar, hedefteki ışık ve haritadaki kutu birlikte değişir
    const n = parseInt(h.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255], C = this.C; this.renk = h; this.halka = (a[0] * .3 + a[1] * .59 + a[2] * .11) > 150 ? '#11151c' : '#fff'; this.r2.set(h); this.r1.copy(this.r2).multiplyScalar(.34); C?.way?.set(h); const S = document.documentElement.style; S.setProperty('--rota', h); S.setProperty('--rotaz', `rgba(${a},.14)`); S.setProperty('--rotac', `rgba(${a},.6)`);
    for (const q of this.L) { let v = 0; for (const b of q.B) { const s = b.dataset.r === h; v ||= s; b.setAttribute('aria-pressed', s); } q.i.value = h; q.o.classList.toggle('on', !v); }
  },
  sec(h) { if (!HEX.test(h)) return; KAR.depo('rota').r = h.toLowerCase(); KAR.kaydet(); this.boya(h.toLowerCase()); this.C?.ciz?.(); },
  secici() { const { el, snd } = this.C, d = el('div', 'rtr'), B = RENKLER.map(([ad, h]) => { const b = el('button'); b.type = 'button'; b.dataset.r = h; b.style.setProperty('--k', h); b.title = ad; b.setAttribute('aria-label', 'Rota rengi: ' + ad); b.onclick = () => { snd.click(); this.sec(h); }; return b; }), o = el('label', 'oz', 'Kendin seç'), i = el('input'); i.type = 'color'; i.setAttribute('aria-label', 'Rota rengini kendin seç'); i.oninput = () => this.sec(i.value); o.append(i); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Rota rengi'); d.append(...B, o); this.L.push({ B, i, o }); return d; },
  ayar(C) { // C: { el, snd, way: hedef ışığının rengi, ciz: açık haritayı yeniden çizer }
    if (this.C) return; this.C = C; KAR.depo('rota', rotaOku); const { el } = C, s = el('style'); s.textContent = '.rtr{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.rtr button{width:38px;height:38px;border-radius:50%;background:var(--k);border:3px solid #11151c;box-shadow:0 0 0 2px rgba(255,255,255,.28)}.rtr button[aria-pressed=true]{box-shadow:0 0 0 3px #fff}.rtr .oz{position:relative;min-height:38px;display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:19px;background:rgba(255,255,255,.1);font:600 16px var(--cond);cursor:pointer}.rtr .oz.on{box-shadow:0 0 0 3px #fff}.rtr .oz input{width:26px;height:26px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}'; document.head.append(s);
    const a = el('div', 'rts'); a.append(el('h3', '', 'Rota rengi'), this.secici()); document.getElementById('sL')?.closest('label')?.after(a); const w = document.getElementById('wpc'); if (w) { const q = this.secici(); q.style.marginTop = '8px'; w.append(q); } this.boya(KAR.depo('rota').r);
  }, W: null, m: null, yol: null, X: null, Z: null, S: null, n: 0, i: 0, k0: -1, faz: 0, t: 0,
  P: new Float32Array(N * 9), // örnek başına: x, z, sağ x, sağ z, y sol, y sağ, sıra, yan kayma
  kur(W, scene, U) {
    this.W = W; const g = this.g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N - 1; i++) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(ix);
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { s0: { value: 0 }, faz: { value: 0 }, son: { value: 1e9 }, r1: { value: this.r1 }, r2: { value: this.r2 } }, vertexShader: VS, fragmentShader: FS })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m);
    this.bul = q => { const W = this.W; if (W.C[q] > 7 || W.K[q] === 2) return false; const o = q * 8, S = W.S; return abs(S[o + 2] * this.hx + S[o + 3] * this.hz) > .93; }; this.hx = this.hz = 0;
  },
  // yol oyuncunun yolundaki yerinden başlasın, hedefin yanında bitsin (düğümler kavşaklardadır, yüzlerce metre uzakta olabilir)
  duzelt(y, bx, bz, sx, sz) {
    const iz = (a, b, x, z) => { const ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1), p = [a[0] + ux * t, a[1] + uz * t]; return [p, hypot(p[0] - x, p[1] - z), t]; };
    const yolda = (x, z) => { const r = this.W.nearestRoad?.(x, z); return r && r.d < 90 ? [r.x, r.z] : null; }; y = y.slice();
    { const [p, d, t] = iz(y[0], y[1], bx, bz); if (d < 9 && t > 0) y[0] = p; else { const p = yolda(bx, bz); if (p && hypot(p[0] - y[0][0], p[1] - y[0][1]) > 3) y.unshift(p); } }
    { const n = y.length, [p, d, t] = iz(y[n - 2], y[n - 1], sx, sz); if (d < 9 && t < 1) y[n - 1] = p; else { const p = yolda(sx, sz); if (p && hypot(p[0] - y[n - 1][0], p[1] - y[n - 1][1]) > 3) y.push(p); } }
    return y;
  },
  _yol(y) { // köşeler yuvarlanır, boy toplanır
    const X = [], Z = [], ek = (x, z) => { const n = X.length; if (!n || hypot(x - X[n - 1], z - Z[n - 1]) > .05) { X.push(x); Z.push(z); } }; ek(y[0][0], y[0][1]);
    for (let i = 1; i < y.length - 1; i++) { const [ax, az] = y[i - 1], [bx, bz] = y[i], [cx, cz] = y[i + 1], l1 = hypot(bx - ax, bz - az), l2 = hypot(cx - bx, cz - bz); if (l1 < .1 || l2 < .1) continue; const co = ((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) / l1 / l2, r = min(co < .9 ? 7 : 12, l1 / 2, l2 / 2); if (co > .999 || co < -.95) { ek(bx, bz); continue; } const px = bx - (bx - ax) / l1 * r, pz = bz - (bz - az) / l1 * r, qx = bx + (cx - bx) / l2 * r, qz = bz + (cz - bz) / l2 * r; for (let k = 0; k <= 5; k++) { const t = k / 5, u = 1 - t; ek(u * u * px + 2 * u * t * bx + t * t * qx, u * u * pz + 2 * u * t * bz + t * t * qz); } }
    ek(y[y.length - 1][0], y[y.length - 1][1]); const n = this.n = X.length; this.X = X; this.Z = Z; const S = this.S = new Float64Array(n); for (let i = 1; i < n; i++) S[i] = S[i - 1] + hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); this.yol = y; this.k0 = -1; this.i = 0; this.tum = 1;
  },
  _yer(x, z) { // oyuncunun yol boyundaki yeri: bulunduğu parçanın çevresinde aranır
    const { X, Z, S, n } = this, a = this.tum ? 0 : max(0, this.i - 12), b = this.tum ? n - 1 : min(n - 1, this.i + 40); let bd = 1e18, bs = 0; for (let i = a; i < b; i++) { const ux = X[i + 1] - X[i], uz = Z[i + 1] - Z[i], L = ux * ux + uz * uz || 1, t = clamp(((x - X[i]) * ux + (z - Z[i]) * uz) / L, 0, 1), dx = X[i] + ux * t - x, dz = Z[i] + uz * t - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bs = S[i] + t * (S[i + 1] - S[i]); this.i = i; } } this.tum = 0; this.uz = Math.sqrt(bd); return bs;
  },
  _ornek(k, y0) { // k. örneği hesapla; önceki örnek hazırsa yükseklik ve şerit ondan sürer
    const { X, Z, S, n, P, W } = this, o = k % N * 9, q = (k - 1) % N * 9, on = k > 0 && P[q + 6] === k - 1, s = min(k * AR, S[n - 1]); let i = on ? this.j : 0; if (!on) { let a = 0, b = n - 1; while (b - a > 1) { const c = a + b >> 1; S[c] <= s ? a = c : b = c; } i = a; } while (i < n - 2 && S[i + 1] < s) i++; this.j = i;
    const L = S[i + 1] - S[i] || 1, t = clamp((s - S[i]) / L, 0, 1), hx = (X[i + 1] - X[i]) / L, hz = (Z[i + 1] - Z[i]) / L, x = X[i] + (X[i + 1] - X[i]) * t, z = Z[i] + (Z[i + 1] - Z[i]) * t, rx = -hz, rz = hx; this.hx = hx; this.hz = hz;
    let e = on ? P[q + 7] : 0; if (k % 2 === 0 || !on) { const r = W.nearestRoad(x, z, this.bul, atan2(hx, hz)); let h = e; if (r && hypot(r.x - x, r.z - z) < 8) h = clamp((r.x - x) * rx + (r.z - z) * rz, -.5, 6); e = on ? e + clamp(h - e, -.7, .7) : h; }
    const y = on ? (P[q + 4] + P[q + 5]) / 2 : y0, cx = x + rx * e, cz = z + rz * e; P[o] = cx; P[o + 1] = cz; P[o + 2] = rx; P[o + 3] = rz; const yl = W.ground(cx - rx * EN, cz - rz * EN, y + 2.2).y, yr = W.ground(cx + rx * EN, cz + rz * EN, y + 2.2).y; P[o + 4] = yl; P[o + 5] = yr; P[o + 6] = k; P[o + 7] = e;
  },
  kare(wp, P, gor, dt) {
    const m = this.m; if (!m) return; if (!gor || !wp?.yol || wp.yol.length < 2) { m.visible = false; if (!wp) this.yol = null; return; } if (this.yol !== wp.yol) this._yol(wp.yol);
    const s = this._yer(P.pos.x, P.pos.z), u = m.material.uniforms, k0 = floor(max(0, s) / AR); this.faz = (this.faz + dt * clamp(1.1 + (P.speed || 0) * .045, 1.1, 3)) % 1; u.faz.value = this.faz; if (this.uz > 45) { m.visible = false; return; }
    const T = floor(k0 / 200) * 200 * AR; // sayılar küçük kalsın (telefonda ince ayrım): PER'in tam katı
    if (k0 !== this.k0) {
      const son = floor(this.S[this.n - 1] / AR), A = this.P, p = this.g.attributes.position.array, c = this.g.attributes.c.array; if (this.k0 < 0 || abs(k0 - this.k0) > N - 4) for (let i = 0; i < N; i++) A[i * 9 + 6] = -1; let k = k0; while (k < k0 + N && A[k % N * 9 + 6] === k) k++; for (; k < k0 + N; k++) this._ornek(k, P.pos.y);
      for (let i = 0; i < N; i++) { const kk = k0 + i, o = kk % N * 9, a = i * 6, b = i * 4, sk = min(kk, son + 1) * AR - T; p[a] = A[o] - A[o + 2] * EN; p[a + 1] = A[o + 4] + .06; p[a + 2] = A[o + 1] - A[o + 3] * EN; p[a + 3] = A[o] + A[o + 2] * EN; p[a + 4] = A[o + 5] + .06; p[a + 5] = A[o + 1] + A[o + 3] * EN; c[b] = -1; c[b + 2] = 1; c[b + 1] = c[b + 3] = sk; }
      this.g.attributes.position.needsUpdate = this.g.attributes.c.needsUpdate = true; this.k0 = k0; u.son.value = this.S[this.n - 1] - T;
    }
    u.s0.value = s - T; m.visible = true;
  }
};
