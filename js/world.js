// Dünya verisi: yükseklik haritası, yollar, şehir planı, çarpışma nesneleri (çizimden bağımsız)
import { clamp, lerp, smooth, rng, Noise, makePath, nearest } from './util.js';

export const N = 1025, CELL = 4, HALF = 2048, SIZE = 4096;
export const CITY = { x0: -66, z0: 396, p: 104, nx: 8, nz: 7, y: 12, hw: 7 };
CITY.x1 = CITY.x0 + CITY.p * CITY.nx; CITY.z1 = CITY.z0 + CITY.p * CITY.nz;
export const LAKE = { x: 900, z: -520, r: 230, y: 22 };
export const PEAK = { x: -720, z: -700, r: 800 };
export const FEST = { x: -330, z: 1010, r: 95, y: 12 };
export const SURF = { ASPHALT: 0, WALK: 1, DIRT: 2, GRASS: 3, SAND: 4, ROCK: 5, SNOW: 6, WOOD: 7 };
export const SURF_MU = [1.12, 1.05, .82, .74, .66, .92, .52, .95];
export const SURF_ROLL = [.012, .014, .028, .045, .085, .03, .07, .015];
export const SURF_BUMP = [0, 0, .028, .045, .03, .075, .03, 0];

const HGRID = 32, HN = 128; // çarpışma ızgarası

export class World {
  constructor() {
    this.H = new Float32Array(N * N); this.roadD = new Float32Array(N * N).fill(99); this.roadT = new Uint8Array(N * N);
    this.S = new Float32Array(N * N); this.data = new Uint8Array(N * N * 4);
    this.roads = []; this.cells = new Array(HN * HN); this.over = new Array(HN * HN);
    this.nz = new Noise(77); this.nz2 = new Noise(1234);
    this.trees = []; this.rocks = []; this.domes = []; this.ramps = []; this.rails = []; this.buildings = []; this.props = []; this.lamps = []; this.boards = []; this.radars = []; this.decks = []; this.keep = [];
  }
  // ---------- arazi ----------
  baseH(x, z) {
    const nz = this.nz, n2 = this.nz2, zz = z > 0 ? z * 1.17 : z;
    const ax = Math.abs(x) / HALF, az = Math.abs(zz) / HALF, sd = Math.pow(Math.pow(ax, 3.6) + Math.pow(az, 3.6), 1 / 3.6) + nz.fbm(x / 420 + 9, z / 420, 3) * .05;
    const mask = 1 - smooth(.755, .9, sd), inland = 1 - smooth(.52, .78, sd);
    const n = nz.fbm(x / 880, z / 880, 5);
    let h = 13 + inland * (12 + n * 62 + n2.ridge(x / 520, z / 520, 4) * 26 * smooth(-.1, .5, nz.n(x / 700 + 40, z / 700)));
    // doğu: teras/mesa bozkırı
    const dry = this.dry(x, z);
    if (dry > .01) { const t = n2.fbm(x / 330 + 5, z / 330, 4); h += dry * inland * (smooth(.06, .13, t) * 26 + smooth(.24, .3, t) * 22 - 4); }
    // ana dağ
    const dm = Math.hypot(x - PEAK.x, z - PEAK.z) / PEAK.r;
    if (dm < 1.15) {
      const w = nz.fbm(x / 300, z / 300, 3) * .12, m = clamp(1 - dm + w * smooth(0, .25, dm), 0, 1), rg = n2.ridge(x / 300 + 3, z / 300, 5);
      h = lerp(h, h * .35, smooth(0, .4, m)); h += 395 * Math.pow(m, 1.32) * (.86 + .34 * (rg - .5) * smooth(.02, .3, dm) * smooth(1.1, .7, dm));
    }
    const d2 = Math.hypot(x - 850, z + 1105) / 270; if (d2 < 1) h += 120 * Math.pow(1 - d2, 1.4) * (.8 + .4 * n2.ridge(x / 210, z / 210, 4));
    h = Math.max(h, 6 + mask * 3);
    // göl
    const dl = Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.15) / LAKE.r + nz.n(x / 120, z / 120) * .12;
    if (dl < 2.2) { const rim = LAKE.y + 3 + smooth(1, 2, dl) * 5; h = lerp(Math.max(h, rim), h, smooth(1.6, 2.2, dl)); const bed = LAKE.y - 11 * (1 - dl * dl) + (dl > 1 ? (dl - 1) * 14 : 0); h = lerp(bed, h, smooth(.9, 1.5, dl)); }
    h = lerp(-32, h, mask);
    // düzlükler
    const cx = Math.max(CITY.x0 - 24 - x, x - CITY.x1 - 24, 0), cz = Math.max(CITY.z0 - 24 - z, z - CITY.z1 - 24, 0);
    h = lerp(CITY.y, h, smooth(0, 170, Math.hypot(cx, cz)));
    h = lerp(FEST.y, h, smooth(FEST.r, FEST.r + 110, Math.hypot(x - FEST.x, z - FEST.z)));
    if (dm < .12) h = lerp(this.peakY || h, h, smooth(26, 85, dm * PEAK.r));
    return h;
  }
  dry(x, z) { return smooth(620, 1050, x + this.nz.n(x / 300, z / 300 + 7) * 160) * smooth(-700, -250, z) * smooth(1250, 900, z); }
  bil(A, x, z) {
    const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i;
    return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + N] * (1 - f) + A[k + N + 1] * f) * g;
  }
  h(x, z) { // çizilen üçgenlerle birebir aynı
    const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i, H = this.H;
    return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + N] - H[k]) * g : H[k + N + 1] + (H[k + N] - H[k + N + 1]) * (1 - f) + (H[k + 1] - H[k + N + 1]) * (1 - g);
  }
  inCity(x, z, m = 7) { return x > CITY.x0 - m && x < CITY.x1 + m && z > CITY.z0 - m && z < CITY.z1 + m; }
  waterY(x, z) { return Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.5 ? LAKE.y : 0; }

  // Fizik zemin sorgusu -> this.g
  ground(x, z, yRef = 1e9) {
    const g = this.g; let y, s;
    if (this.inCity(x, z)) {
      const u = (x - CITY.x0) / CITY.p, v = (z - CITY.z0) / CITY.p, du = Math.abs(u - Math.round(u)) * CITY.p, dv = Math.abs(v - Math.round(v)) * CITY.p;
      const st = du < 7 || dv < 7; y = st ? CITY.y : CITY.y + .15; s = st ? 0 : 1; g.nx = 0; g.ny = 1; g.nz = 0;
      if (!st) { const b = this.blocks[clamp(Math.floor(v), 0, CITY.nz - 1) * CITY.nx + clamp(Math.floor(u), 0, CITY.nx - 1)]; if (b.kind === 'park' && du > 11 && dv > 11) s = 3; else if (b.kind === 'lot') s = 0; }
    } else {
      const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, q = v - j, k = j * N + i, H = this.H;
      let hx, hz; const a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1];
      if (f + q < 1) { hx = b - a; hz = c - a; y = a + hx * f + hz * q; } else { hx = d - c; hz = d - b; y = d - hx * (1 - f) - hz * (1 - q); }
      hx /= CELL; hz /= CELL; const l = 1 / Math.sqrt(hx * hx + 1 + hz * hz); g.nx = -hx * l; g.ny = l; g.nz = -hz * l;
      const rd = this.bil(this.roadD, x, z);
      if (rd < .15) { const t = this.roadT[Math.round(v) * N + Math.round(u)]; s = t >= 3 ? 2 : 0; y += .05; }
      else if (l < .8) s = 5; else if (y > 285 && this.data[k * 4 + 3] === 0) s = 6; else if (y < 4.2 || this.data[k * 4 + 2] > 150) s = 4; else s = rd < 1.5 ? 2 : 3;
      const bm = SURF_BUMP[s]; if (bm) { const w = Math.sin(x * 1.7 + Math.sin(z * .9) * 1.6) * Math.sin(z * 1.9 + Math.sin(x * .7) * 1.4) + .5 * Math.sin(x * 4.1 + z * 2.3); y += w * bm; }
    }
    const ov = this.over[this.ci(x, z)];
    if (ov) for (const o of ov) {
      const dx = x - o.x, dz = z - o.z; let oy;
      if (o.t === 1) { const q = (dx * dx + dz * dz) / (o.r * o.r); if (q >= 1) continue; oy = o.y + o.sx * dx + o.sz * dz + o.h * Math.pow(1 - q, .7); if (oy <= y || oy > yRef + .55) continue; const e = o.h * 1.4 / (o.r * o.r) * Math.pow(1 - q, -.3), m = Math.min(e, 2.5 / o.r); let nx = dx * m - o.sx, nz = dz * m - o.sz, l = Math.sqrt(nx * nx + 1 + nz * nz); g.nx = nx / l; g.ny = 1 / l; g.nz = nz / l; y = oy; s = 5; }
      else { const lz = dx * o.s + dz * o.c, lx = dx * o.c - dz * o.s; if (Math.abs(lx) > o.w / 2 || lz < 0 || lz > o.len) continue; oy = o.y + o.h0 + (o.h - o.h0) * lz / o.len; if (oy <= y || oy > yRef + .55) continue; const k = (o.h - o.h0) / o.len, l = 1 / Math.hypot(k, 1); g.nx = -o.s * k * l; g.ny = l; g.nz = -o.c * k * l; y = oy; s = 7; }
    }
    g.y = y; g.s = s; return g;
  }
  g = { y: 0, nx: 0, ny: 1, nz: 0, s: 0 };

  ci(x, z) { return clamp((z + HALF) / HGRID | 0, 0, HN - 1) * HN + clamp((x + HALF) / HGRID | 0, 0, HN - 1); }
  put(grid, x, z, r, o) {
    const a = clamp((x - r + HALF) / HGRID | 0, 0, HN - 1), b = clamp((x + r + HALF) / HGRID | 0, 0, HN - 1), c = clamp((z - r + HALF) / HGRID | 0, 0, HN - 1), d = clamp((z + r + HALF) / HGRID | 0, 0, HN - 1);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) (grid[j * HN + i] ||= []).push(o);
  }
  addBox(x, z, hx, hz, yaw, y0, y1, extra) { const o = { t: 0, x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y0, y1, ...extra }; this.put(this.cells, x, z, Math.hypot(hx, hz) + 3.2, o); return o; }
  addCyl(x, z, r, y0, y1, extra) { const o = { t: 1, x, z, r, y0, y1, ...extra }; this.put(this.cells, x, z, r + 3.2, o); return o; }
  addDome(x, z, r, h) { // zeminin eğimini izler; tabanı arazinin en alçak noktasına oturur
    const e = r * .8, a = this.h(x + e, z), b = this.h(x - e, z), c = this.h(x, z + e), d = this.h(x, z - e), y0 = this.h(x, z), y = Math.min(y0, (a + b + c + d) / 4) + (this.bil(this.roadD, x, z) < .15 ? .03 : -.02), o = { t: 1, x, z, r, h, y, sx: (a - b) / (2 * e), sz: (c - d) / (2 * e), seed: (this.domes.length * 37) % 101 }; this.domes.push(o); this.put(this.over, x, z, r, o); }
  addDeck(x, z, yaw, len, w, h0, h, y) { const o = { t: 2, x, z, s: Math.sin(yaw), c: Math.cos(yaw), yaw, len, w, h0, h, y }; this.put(this.over, x + o.s * len / 2, z + o.c * len / 2, Math.hypot(len, w) / 2, o); return o; }

  // ---------- yollar ----------
  addRoad(name, type, pts, closed, o = {}) {
    const hw = { hw: 8, road: 4.6, dirt: 3.3, trail: 2.7 }[type], T = { hw: 1, road: 2, dirt: 3, trail: 4 }[type];
    let P = makePath(pts, closed, 3);
    if (!closed) { // uçları mevcut yolun kenarına kırp
      let a = 0, b = P.n - 1; const inR = i => this.bil(this.roadD, P.x[i], P.z[i]) < -.6;
      while (a < b - 4 && inR(a)) a++; while (b > a + 4 && inR(b)) b--;
      if (a || b < P.n - 1) { const q = []; for (let i = Math.max(0, a - 1); i <= Math.min(P.n - 1, b + 1); i++) q.push([P.x[i], P.z[i]]); P = makePath(q, false, 3); }
    }
    const n = P.n, base = new Float32Array(n), pin = new Uint8Array(n), hide = new Uint8Array(n);
    for (let i = 0; i < n; i++) { base[i] = this.h(P.x[i], P.z[i]); const s = this.bil(this.S, P.x[i], P.z[i]); if (s > .85 || this.inCity(P.x[i], P.z[i], 12)) pin[i] = 1; if (this.bil(this.roadD, P.x[i], P.z[i]) < -.2) hide[i] = 1; }
    const W = Math.round((o.sm || { hw: 110, road: 60, dirt: 20, trail: 14 }[type]) / P.step); let y = base.slice();
    for (let pass = 0; pass < 3; pass++) { // kayan ortalama x3 ~ gauss
      const c = new Float64Array(n * 3 + 1); for (let i = 0; i < n * 3; i++) c[i + 1] = c[i] + y[P.ix(i - n)];
      const q = new Float32Array(n); for (let i = 0; i < n; i++) { const r = closed ? W : Math.min(W, i, n - 1 - i); q[i] = (c[i + n + r + 1] - c[i + n - r]) / (2 * r + 1); } y = q;
    }
    const near = new Float32Array(n).fill(1e9), nh = new Float32Array(n);
    for (let d = -1; d <= 1; d += 2) { let last = -1, lh = 0; for (let q = 0; q < (closed ? 2 * n : n); q++) { const i = d > 0 ? q % n : ((n * 2 - 1 - q) % n); if (pin[i]) { last = q; lh = base[i]; } if (last >= 0 && (q - last) * P.step < near[i]) { near[i] = (q - last) * P.step; nh[i] = lh; } } }
    const pd = type === 'dirt' || type === 'trail' ? 26 : 70;
    for (let i = 0; i < n; i++) { if (near[i] < pd) y[i] = lerp(nh[i], y[i], smooth(0, pd, near[i])); P.y[i] = Math.max(y[i], 3.2); }
    if (o.mono) { const st = []; for (let i = o.mono; i < n; i++) { let v = P.y[i], w = 1; while (st.length && st[st.length - 1][0] > v) { const t = st.pop(); v = (v * w + t[0] * t[1]) / (w + t[1]); w += t[1]; } st.push([v, w]); } let i = o.mono; for (const [v, w] of st) for (let q = 0; q < w; q++) P.y[i++] = v; } // hep yukarı
    const mg = { hw: .075, road: .115, dirt: .2, trail: .6 }[type] * P.step; // eğim sınırı
    for (let it = 0; it < 240; it++) { let worst = 0; for (let q = 0; q < (closed ? n : n - 1); q++) { const i = it & 1 ? n - 1 - q - (closed ? 0 : 1) : q, j = P.ix(i + 1), d = P.y[j] - P.y[i], e = Math.abs(d) - mg; if (e <= 0) continue; const s = Math.sign(d) * e, a = pin[i] ? 0 : pin[j] ? 1 : .5, b = pin[j] ? 0 : pin[i] ? 1 : .5; P.y[i] += s * a; P.y[j] -= s * b; if (e > worst && (a || b)) worst = e; } if (worst < .004) break; }
    for (let it = 0; it < (type === 'trail' ? 6 : 40); it++) { const o = P.y.slice(); for (let i = 0; i < n; i++) if (!pin[i]) P.y[i] = (o[P.ix(i - 1)] + o[i] * 2 + o[P.ix(i + 1)]) / 4; }
    // araziye işle
    const B = { hw: 26, road: 20, dirt: 7, trail: 5 }[type], R = hw + 4.5 + B, bd = new Map();
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = P.ix(i + 1), ax = P.x[i], az = P.z[i], ex = P.x[j] - ax, ez = P.z[j] - az, ll = ex * ex + ez * ez || 1;
      const u0 = clamp(Math.floor((ax - R + HALF) / CELL), 0, N - 1), u1 = clamp(Math.ceil((ax + R + HALF) / CELL), 0, N - 1), v0 = clamp(Math.floor((az - R + HALF) / CELL), 0, N - 1), v1 = clamp(Math.ceil((az + R + HALF) / CELL), 0, N - 1);
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
        const x = u * CELL - HALF, z = v * CELL - HALF, t = clamp(((x - ax) * ex + (z - az) * ez) / ll, 0, 1), d = Math.hypot(x - ax - ex * t, z - az - ez * t);
        if (d > R) continue; const k = v * N + u, e = bd.get(k); if (!e) bd.set(k, [d, lerp(P.y[i], P.y[j], t)]); else if (d < e[0]) { e[0] = d; e[1] = lerp(P.y[i], P.y[j], t); }
      }
    }
    const core = hw + 4.6;
    for (const [k, [d, yy]] of bd) {
      const old = this.S[k], t = (1 - smooth(core, core + B, d)) * (1 - old); this.H[k] = lerp(this.H[k], yy, t);
      const s = 1 - smooth(core, core + 5, d); if (s > old) this.S[k] = s;
      if (d - hw < this.roadD[k]) { this.roadD[k] = d - hw; if (d < hw + 5) this.roadT[k] = T; }
    }
    P.kv = new Float32Array(n); for (let i = 0; i < n; i++) P.kv[i] = Math.max(0, (2 * P.y[i] - P.y[P.ix(i - 5)] - P.y[P.ix(i + 5)]) / (25 * P.step * P.step));
    Object.assign(P, { name, type, hw, hide, T }); this.roads.push(P); return P;
  }

  // ---------- kurulum ----------
  async build(progress = async () => { }) {
    const H = this.H; this.peakY = null; { const p = this.baseH(PEAK.x, PEAK.z); this.peakY = p; }
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) H[j * N + i] = this.baseH(i * CELL - HALF, j * CELL - HALF); if (j % 64 === 0) await progress(j / N * .6, 'Arazi yükseliyor'); }
    const cx = CITY.x0, cz = CITY.z0, p = CITY.p;
    this.ring = this.addRoad('Ada Otoyolu', 'hw', [[-300, 1262], [120, 1262], [500, 1255], [950, 1230], [1310, 1050], [1450, 640], [1385, 180], [1465, -320], [1400, -830], [1130, -1230], [700, -1420], [180, -1390], [-380, -1475], [-930, -1520], [-1350, -1310], [-1530, -850], [-1450, -280], [-1510, 230], [-1360, 740], [-1010, 1070], [-660, 1215]], true);
    const sp = []; { const nz = this.nz, T = 2.3; for (let t = 0; t <= 1.0001; t += 1 / 46) { const a = Math.PI * .27 - t * T * Math.PI * 2, r = lerp(690, 46, Math.pow(t, .93)) + nz.n(t * 23, 3.3) * 34 * (1 - t) * smooth(0, .1, t); sp.push([PEAK.x + Math.cos(a) * r, PEAK.z + Math.sin(a) * r]); } }
    this.mountain = this.addRoad('Zirve Yolu', 'road', [[cx + p, cz - 7.2], [cx + p, 330], [10, 210], [-60, 70], [-160, -60], ...sp], false, { sm: 75, mono: 140 });
    this.lakeRoad = this.addRoad('Göl Yolu', 'road', [[cx + 5 * p, cz - 7.2], [cx + 5 * p, 330], [500, 220], [615, 70], [600, -130], [540, -330], [590, -560], [640, -760], [820, -860], [1060, -800], [1230, -640], [1330, -500], [1440, -450]], false);
    this.west = this.addRoad('Batı Yolu', 'road', [[cx - 7.2, cz + 4 * p], [-160, 812], [-300, 790], [-470, 660], [-680, 440], [-930, 360], [-1180, 190], [-1330, 90], [-1500, 60]], false);
    this.addRoad('Sahil Bağlantısı', 'road', [[cx + 4 * p, CITY.z1 + 7.2], [350, 1190], [350, 1262]], false);
    this.addRoad('Doğu Bağlantısı', 'road', [[CITY.x1 + 7.2, cz + 3 * p], [860, 708], [1030, 700], [1230, 640], [1450, 610]], false);
    this.fest = this.addRoad('Festival Yolu', 'road', [[cx - 7.2, cz + 6 * p], [-150, 1020], [-260, 1030], [-380, 1060], [-450, 1140], [-500, 1250]], false);
    this.rally = this.addRoad('Orman Rallisi', 'dirt', [[470, -240], [330, -190], [170, -260], [90, -430], [180, -560], [130, -740], [-10, -930], [70, -1120], [260, -1200], [470, -1130], [480, -960], [350, -840], [370, -680], [470, -560], [400, -430]], true);
    this.addRoad('Orman Girişi', 'dirt', [[585, -170], [530, -200], [460, -235]], false);
    this.trail = this.addRoad('Kaya Patikası', 'trail', [[-905, 365], [-930, 280], [-900, 150], [-940, 20], [-880, -110], [-900, -230], [-830, -330], [-850, -430], [-780, -520], [-770, -600], [-728, -680]], false);
    this.steppe = this.addRoad('Bozkır Parkuru', 'dirt', [[1180, 655], [1120, 520], [1180, 380], [1060, 270], [1140, 110], [1010, -10], [1130, -140], [1100, -260], [1230, -390], [1290, -525]], false);
    await progress(.68, 'Yollar açılıyor');
    this.genCity(); this.genData(); await progress(.74, 'Şehir kuruluyor');
    this.genStuff(); await progress(.8, 'Ağaçlar dikiliyor'); this.genTrees(); return this;
  }
  genData() {
    const D = this.data, n2 = this.nz2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF, h = this.H[k], rd = this.roadD[k];
      const hx = (this.H[k + (i < N - 1 ? 1 : 0)] - this.H[k - (i ? 1 : 0)]) / 8, hz = (this.H[k + (j < N - 1 ? N : 0)] - this.H[k - (j ? N : 0)]) / 8, ny = 1 / Math.sqrt(1 + hx * hx + hz * hz);
      const f = smooth(-.12, .22, n2.fbm(x / 300 + 20, z / 300, 3) + (z < -150 && x > -150 && x < 620 ? .16 : 0) - this.dry(x, z) * .3), sand = Math.max(smooth(5.5, 3.2, h + n2.n(x / 14, z / 14) * 1.4), smooth(1.5, 0, Math.abs(h - LAKE.y) - .6) * (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.6 ? 1 : 0));
      D[k * 4] = 255 * clamp(1 - (rd + 1) / 3.4, 0, 1); D[k * 4 + 1] = 255 * f; D[k * 4 + 2] = 255 * Math.max(sand, 0);
      D[k * 4 + 3] = this.inCity(x, z, 10) || rd < 1 || h < 3.4 || h > 262 || sand > .4 || Math.hypot(x - FEST.x, z - FEST.z) < 60 ? 0 : 255 * smooth(.8, .9, ny) * lerp(1, .45, this.dry(x, z));
    }
  }
  genCity() {
    const r = rng(5), { x0, z0, p, nx, nz, y } = CITY; this.blocks = [];
    const special = { '2,4': 'park', '6,2': 'park', '1,1': 'lot', '6,5': 'lot' };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const bx = x0 + i * p + p / 2, bz = z0 + j * p + p / 2, kind = special[i + ',' + j] || 'b', d = Math.hypot(i - 3.9, (j - 2.8) * 1.1); this.blocks.push({ i, j, x: bx, z: bz, kind, d });
      if (kind === 'b') {
        const nxl = d < 1.3 ? r.i(1, 2) : d < 2.7 ? 2 : 3, nzl = d < 1.3 ? r.i(1, 2) : d < 2.7 ? r.i(2, 3) : r.i(2, 3), W = 82;
        for (let b = 0; b < nzl; b++) for (let a = 0; a < nxl; a++) {
          const lw = W / nxl, ld = W / nzl, gap = d < 2.7 ? 5 : 3, w = lw - gap - r() * 4, dd = ld - gap - r() * 4; let h, st;
          if (d < 1.3) { h = r.r(80, 175); st = r.pick([0, 0, 1, 4]); } else if (d < 2.7) { h = r.r(26, 72); st = r.pick([0, 1, 1, 3, 4]); } else { h = r.r(9, 24); st = r.pick([2, 2, 3, 1]); }
          const ex = a === 0 ? -1 : a === nxl - 1 ? 1 : 0, ez = b === 0 ? -1 : b === nzl - 1 ? 1 : 0;
          const B = { x: bx - W / 2 + lw * (a + .5) + ex * (lw - w) / 2, z: bz - W / 2 + ld * (b + .5) + ez * (ld - dd) / 2, w, d: dd, h, st, seed: r() }; this.buildings.push(B);
          this.addBox(B.x, B.z, w / 2, dd / 2, 0, y, y + h);
        }
      } else if (kind === 'park') {
        this.addCyl(bx, bz, 6.2, y, y + 1.2); // havuz
        for (let q = 0; q < 26; q++) { const a = r() * 6.28, R = r.r(14, 38), tx = bx + Math.cos(a) * R, tz = bz + Math.sin(a) * R; if (Math.abs(tx - bx) < 3 || Math.abs(tz - bz) < 3) continue; this.tree(tx, tz, 1, r.r(.8, 1.15), r(), y + .15); }
        for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + .39; this.props.push({ t: 'bench', x: bx + Math.cos(a) * 10, z: bz + Math.sin(a) * 10, yaw: Math.PI / 2 - a }); }
      } else {
        for (const s of [-1, 1]) this.ramp(bx + s * 18, bz - s * 24, s > 0 ? 0 : Math.PI, 11, 5, 2.3);
        for (let q = 0; q < 9; q++) this.props.push({ t: 'cone', x: bx - 32 + q * 8, z: bz, yaw: 0 });
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4 - a; b++) this.props.push({ t: 'crate', x: bx + (b - (3 - a) / 2) * 1.25, z: bz + 34, yaw: 0, up: a * 1.2 });
        for (let q = 0; q < 6; q++) this.props.push({ t: 'barrel', x: bx - 34 + (q % 3), z: bz - 30 + (q / 3 | 0) * 1.1, yaw: 0 });
      }
    }
    // kaldırım donanımı
    for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) for (let q = 0; q < 3; q++) {
      const s = (q + j) % 2 ? 1 : -1; if ((i === 0 && s < 0) || (i === nx && s > 0)) continue; const x = x0 + i * p, z = z0 + j * p + 22 + q * 30;
      this.lamps.push({ x: x + s * 8.1, z, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); if (q !== 1) this.tree(x + s * 9.2, z + 11, j > 4 ? 2 : 1, r.r(.55, .75), r(), y + .15);
      if (r() < .5) this.props.push({ t: r() < .6 ? 'bin' : 'hydrant', x: x + s * 8.2, z: z + 5, yaw: 0 });
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) for (let q = 0; q < 2; q++) { const s = (q + i) % 2 ? 1 : -1; if ((j === 0 && s < 0) || (j === nz && s > 0)) continue; this.lamps.push({ x: x0 + i * p + 34 + q * 36, z: z0 + j * p + s * 8.1, yaw: s > 0 ? Math.PI : 0 }); if (r() < .6) this.props.push({ t: 'bench', x: x0 + i * p + 48 + q * 14, z: z0 + j * p + s * 9.6, yaw: s > 0 ? 0 : Math.PI }); }
    for (const l of this.lamps) this.props.push({ t: 'lamp', x: l.x, z: l.z, yaw: l.yaw });
  }
  tree(x, z, sp, s, rnd, y) { const yy = y ?? this.h(x, z) - .15; this.trees.push({ x, y: yy, z, sp, s, r: rnd }); this.addCyl(x, z, [.34, .4, .26][sp] * s + .08, yy - 1, yy + 6 * s, { tree: 1 }); }
  ramp(x, z, yaw, len, w, h, y) { const o = this.addDeck(x, z, yaw, len, w, 0, h, y ?? (this.inCity(x, z) ? CITY.y + .15 : this.h(x, z)) - .05); o.ramp = 1; this.ramps.push(o); this.keep.push([x + o.s * 20, z + o.c * 20, 26]); return o; }
  genStuff() {
    const r = rng(9);
    // bariyerler
    for (const R of this.roads) {
      if (R.T > 2) continue; const last = [null, null];
      for (let i = 0; i < R.n - 1; i += 2) for (const sd of [-1, 1]) {
        const j = R.ix(i + 2), off = R.hw + 1.1, lx = R.dz[i] * sd, lz = -R.dx[i] * sd, px = R.x[i] + lx * off, pz = R.z[i] + lz * off;
        const drop = R.y[i] - this.h(R.x[i] + lx * (R.hw + 14), R.z[i] + lz * (R.hw + 14));
        if (drop < 2.6 || this.bil(this.roadD, px, pz) < .5 || this.inCity(px, pz, 20)) continue;
        const qx = R.x[j] + R.dz[j] * sd * off, qz = R.z[j] - R.dx[j] * sd * off, L = Math.hypot(qx - px, qz - pz); if (L > 9) continue; const yaw = Math.atan2(qx - px, qz - pz), y0 = R.y[i], y1 = R.y[j];
        const mx = (px + qx) / 2, mz = (pz + qz) / 2, X = [this.trail, this.rally, this.fest].some(k => { if (!k) return false; for (let j = 0; j < k.n; j++) if ((k.x[j] - mx) ** 2 + (k.z[j] - mz) ** 2 < 36) return true; return false; }); // toprak yol geçidinde bariyer olmaz
        if (!X) this.rails.push({ x: px, z: pz, y: y0, yaw, len: L, dy: y1 - y0 }), this.addBox((px + qx) / 2, (pz + qz) / 2, .22, L / 2, yaw, y0 - .5, y0 + 1, { rail: 1 });
      }
    }
    // festival
    const F = FEST; this.festObj = { wheel: { x: F.x - 62, z: F.z - 52 }, stage: { x: F.x + 30, z: F.z - 66 }, tents: [] };
    this.addBox(F.x - 62, F.z - 52, 9, 4, .6, 0, 40); this.addBox(F.x + 30, F.z - 66, 15, 6, 0, 0, 16);
    for (let i = 0; i < 9; i++) { const a = 2.7 + i * .33, x = F.x + Math.cos(a) * 80, z = F.z + Math.sin(a) * 70; if (this.bil(this.roadD, x, z) < 7 || Math.hypot(x - F.x + 62, z - F.z + 52) < 20) continue; this.festObj.tents.push({ x, z, c: i % 4 }); this.addCyl(x, z, 3.6, 0, 18); }
    this.keep.push([F.x, F.z, 100]);
    for (let i = 0; i < 14; i++) this.props.push({ t: 'cone', x: F.x - 30 + (i % 7) * 7, z: F.z - 8 - (i / 7 | 0) * 14, yaw: 0 });
    this.ramp(F.x + 6, F.z - 38, -Math.PI / 2, 9, 5, 1.6);
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5 - a; b++) this.props.push({ t: 'crate', x: F.x - 48, z: F.z - 38 + (b - (4 - a) / 2) * 1.25, yaw: 0, up: a * 1.2 });
    // atlama rampaları (yolun yanında, yol yönünde)
    const jump = (R, f, side, len, w, h) => { const i = Math.floor(R.n * f), off = side * (R.hw + (side ? 5 : 0)), x = R.x[i] + R.dz[i] * off, z = R.z[i] - R.dx[i] * off; const o = this.ramp(x, z, Math.atan2(R.dx[i], R.dz[i]), len, w, h); o.jump = 1; this.keep.push([x + o.s * 55, z + o.c * 55, 30]); return o; };
    jump(this.ring, .02, 1, 16, 6, 4); jump(this.ring, .33, -1, 16, 6, 4.2); jump(this.ring, .74, 1, 16, 6, 4); jump(this.lakeRoad, .45, 1, 13, 5, 3.2); jump(this.steppe, .32, 0, 9, 5, 1.7); jump(this.steppe, .71, 0, 9, 5, 1.9); jump(this.rally, .4, 0, 8, 5, 1.3); jump(this.west, .45, -1, 13, 5, 3.4);
    // iskele
    let pz = 1330; while (this.h(560, pz) > 5.2 && pz < 1700) pz += 3; this.pier = this.addDeck(560, pz, 0, 210, 9, 0, 0, this.h(560, pz) + .12); this.pier.pier = 1; this.keep.push([560, pz, 24]);
    for (const s of [-1, 1]) this.addBox(560 + s * 4.6, pz + 105, .2, 103, 0, 2, this.pier.y + 1.1, { rail: 1 });
    // patika kayaları ve kaya bahçesi
    const T = this.trail; for (let i = 8; i < T.n - 6; i += 3) { if (T.hide[i]) continue; const c = r() < .55 ? 2 : 1; for (let q = 0; q < c; q++) { const o = r.r(-2.6, 2.6), x = T.x[i] + T.dz[i] * o + r.r(-1, 1), z = T.z[i] - T.dx[i] * o + r.r(-1, 1); if (this.bil(this.roadD, x, z) < -3) continue; const R = r.r(.55, 1.35), H = r.r(.14, .44); if ([this.mountain, this.ring, this.west, this.lakeRoad].some(k => { for (let j = 0; j < k.n; j += 2) if ((k.x[j] - x) ** 2 + (k.z[j] - z) ** 2 < 144) return true; return false; })) continue; this.addDome(x, z, R, H); } }
    for (let q = 0; q < 170; q++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46, x = -1080 + Math.cos(a) * d, z = 290 + Math.sin(a) * d; if (this.bil(this.roadD, x, z) < 4) continue; this.addDome(x, z, r.r(.7, 2.4), r.r(.2, .85)); }
    this.keep.push([-1080, 290, 50]);
    // büyük kayalar
    for (let q = 0; q < 5200 && this.rocks.length < 1500; q++) {
      const x = r.r(-1700, 1700), z = r.r(-1700, 1500), h = this.h(x, z); if (h < 5 || this.inCity(x, z, 20) || this.bil(this.roadD, x, z) < 4.5 || this.kept(x, z)) continue; const e = this.h(x + 3, z) - h, f = this.h(x, z + 3) - h, sl = Math.hypot(e, f) / 3, dry = this.dry(x, z);
      if (r() > smooth(.12, .6, sl) + dry * .5 + .05) continue; const R = r.r(.7, 1.2) * (r() < .12 ? 2.6 : 1.25); let hm = h; for (let k = 0; k < 6; k++) hm = Math.min(hm, this.h(x + Math.cos(k * 1.047) * R * .85, z + Math.sin(k * 1.047) * R * .85)); this.rocks.push({ x, z, y: Math.max(Math.min(h - R * .25, hm + R * .05), h - R * .8), r: R, a: r() * 6.28, d: dry }); this.addCyl(x, z, R * .92, h - 2, h + R * .95);
    }
    // levhalar, çitler, XP panoları, hız radarları
    for (const R of this.roads) {
      if (R.type === 'hw' || R.type === 'road') for (let i = 30; i < R.n - 10; i += 5) { if (Math.abs(R.k[i]) > .012 && i % 10 === 0) { const s = R.k[i] > 0 ? 1 : -1; const x = R.x[i] + R.dz[i] * s * (R.hw + 2.4), z = R.z[i] - R.dx[i] * s * (R.hw + 2.4); if (this.bil(this.roadD, x, z) > 1) this.props.push({ t: 'sign', x, z, yaw: Math.atan2(-R.dx[i], -R.dz[i]) }); } }
      if (R.type === 'road' || R.type === 'dirt') for (let q = 0; q < R.len / 420; q++) { const i0 = r.i(20, Math.max(21, R.n - 40)), s = r() < .5 ? -1 : 1; for (let k = 0; k < 10; k++) { const i = Math.min(R.n - 1, i0 + k), x = R.x[i] + R.dz[i] * s * (R.hw + 5), z = R.z[i] - R.dx[i] * s * (R.hw + 5); if (this.bil(this.roadD, x, z) < 3 || this.kept(x, z) || this.inCity(x, z, 20)) continue; this.props.push({ t: 'fence', x, z, yaw: Math.atan2(R.dx[i], R.dz[i]) }); } }
    }
    let gd = 0; while (this.boards.length < 24 && gd++ < 900) { const R = r.pick(this.roads), i = r.i(5, R.n - 6), s = r() < .5 ? -1 : 1, o = R.hw + r.r(5, 22), x = R.x[i] + R.dz[i] * s * o, z = R.z[i] - R.dx[i] * s * o, h = this.h(x, z); if (h < 4 || this.inCity(x, z, 15) || this.bil(this.roadD, x, z) < 4 || Math.abs(this.h(x + 3, z) - h) > 1.3 || Math.abs(this.h(x, z + 3) - h) > 1.3 || this.kept(x, z) || this.boards.some(b => Math.hypot(b.x - x, b.z - z) < 220)) continue; const b = { x, z, id: this.boards.length }; this.boards.push(b); this.props.push({ t: 'board', x, z, yaw: Math.atan2(R.dx[i], R.dz[i]) + .5, id: b.id }); this.keep.push([x, z, 5]); }
    const rad = (R, f, lim) => { const i = Math.floor(R.n * f); this.radars.push({ x: R.x[i], z: R.z[i], y: R.y[i], dx: R.dx[i], dz: R.dz[i], hw: R.hw, lim, id: this.radars.length }); };
    rad(this.ring, .13, 240); rad(this.ring, .42, 260); rad(this.ring, .62, 230); rad(this.ring, .9, 250); rad(this.lakeRoad, .3, 170); rad(this.mountain, .12, 160); rad(this.west, .7, 180); rad(this.rally, .15, 110);
    // rüzgâr türbinleri + deniz feneri
    this.turbines = []; for (const [x, z] of [[1230, 250], [1290, 60], [1240, -90], [860, 330], [900, 150], [820, -40]]) if (this.bil(this.roadD, x, z) > 8) { this.turbines.push({ x, z, y: this.h(x, z) }); this.addCyl(x, z, 1.9, 0, 200); this.keep.push([x, z, 9]); }
    let lx = 1190, lz = 1290; while (this.h(lx, lz) > 5 && lz < 1600) lz += 4; this.light = { x: lx, z: lz - 14, y: this.h(lx, lz - 14) }; this.addCyl(this.light.x, this.light.z, 4, -5, 60); this.keep.push([lx, lz - 14, 12]);
  }
  kept(x, z) { for (const k of this.keep) if ((x - k[0]) ** 2 + (z - k[1]) ** 2 < k[2] * k[2]) return true; return false; }
  genTrees() {
    const r = rng(21), nz = this.nz2;
    for (let z = -1680; z < 1480; z += 9.5) for (let x = -1700; x < 1700; x += 9.5) {
      const px = x + r.r(-4.4, 4.4), pz = z + r.r(-4.4, 4.4), q = r(), q2 = r(), s = r.r(.75, 1.35); const i = Math.round((px + HALF) / CELL), j = Math.round((pz + HALF) / CELL), k = j * N + i, h = this.H[k];
      if (h < 3.3 || h > 268 || this.roadD[k] < 3.6 || this.inCity(px, pz, 14)) continue; const sl = Math.hypot(this.H[k + 1] - h, this.H[k + N] - h) / 4; if (sl > .72) continue;
      if (this.data[k * 4 + 2] > 100 && h < 12) { if (h > 3.4 && q < .045 && !this.kept(px, pz)) this.tree(px, pz, 2, s, q2); continue; }
      const f = this.data[k * 4 + 1] / 255, dry = this.dry(px, pz); let d = f * f * .62 + .018; d *= 1 - dry * .93; d *= smooth(268, 190, h); if (Math.abs(nz.n(px / 45, pz / 45)) < .1) d *= .25;
      if (q > d || this.kept(px, pz)) continue; const alt = smooth(35, 110, h + (pz < -300 ? 45 : 0) + (q2 - .5) * 50);
      this.tree(px, pz, q2 < alt ? 0 : (h < 13 && pz > 1050 ? 2 : 1), dry > .4 ? s * .6 : s, r());
    }
  }
  // en yakın yol noktası (sıfırlama için)
  nearestRoad(x, z) {
    let best = null; if (this.inCity(x, z, 30)) { const u = Math.round((x - CITY.x0) / CITY.p) * CITY.p + CITY.x0, v = Math.round((z - CITY.z0) / CITY.p) * CITY.p + CITY.z0; const cx = clamp(u, CITY.x0, CITY.x1), cz = clamp(v, CITY.z0, CITY.z1); return Math.abs(x - u) < Math.abs(z - v) ? { x: cx - 3, z: clamp(z, CITY.z0, CITY.z1), yaw: 0, d: 0 } : { x: clamp(x, CITY.x0, CITY.x1), z: cz + 3, yaw: Math.PI / 2, d: 0 }; }
    for (const R of this.roads) { const q = nearest(R, x, z); if (!best || q.d < best.d) best = { d: q.d, x: R.x[q.i], z: R.z[q.i], yaw: Math.atan2(R.dx[q.i], R.dz[q.i]), road: R, i: q.i }; } return best;
  }
}
