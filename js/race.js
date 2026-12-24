// Etkinlikler: rota üretimi, rakipler, sıralama
import { THREE, U, patch } from './gfx.js';
import { CITY } from './world.js';
import { Vehicle, SPECS, aiDrive, carVsCar } from './physics.js';
import { CarView } from './car.js';
import { clamp, resample, nearest, lerp } from './util.js';

const cityPath = N => { const p = N.map(([i, j]) => [CITY.x0 + i * CITY.p, CITY.z0 + j * CITY.p]), R = [], u = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, T = 13; p.forEach((c, k) => { if (!k || k === p.length - 1) { R.push(c); return; } const a = u(p[k - 1], c), b = u(c, p[k + 1]), A = [c[0] - a[0] * T, c[1] - a[1] * T], B = [c[0] + b[0] * T, c[1] + b[1] * T]; for (let q = 0; q <= 8; q++) { const t = q / 8; R.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * c[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * c[1] + t * t * B[1]]); } }); const P = resample(R, false, 3); P.hw = 6.4; P.y.fill(CITY.y); return P; };
const sub = (R, a, n) => { const pts = []; for (let k = 0; k <= n; k++) { const i = R.ix(a + k); pts.push([R.x[i], R.z[i]]); } const P = resample(pts, false, R.step); P.hw = R.hw; P.kv = new Float32Array(P.n); for (let k = 0; k < P.n; k++) { const i = R.ix(a + Math.round(k * n / (P.n - 1))); P.y[k] = R.y[i]; P.kv[k] = R.kv[i]; } return P; };
export function buildEvents(W) {
  const n = R => R.n, r = W.ring; return [
    { id: 'sehir', name: 'Şehir Sprinti', sub: 'Gökdelenlerin arasında 5 rakip', type: 'race', P: cityPath([[1, 6.45], [1, 3], [3, 3], [3, 1], [6, 1], [6, 4], [4, 4], [4, 6], [7, 6], [7, 3], [5, 3], [5, .35]]), cars: ['gt', 'mus', 'rally'], icon: 'Y' },
    { id: 'otoyol', name: 'Sahil Otoyolu', sub: 'Tam gaz, 4 km sahil', type: 'race', P: sub(r, Math.floor(n(r) * .93), 1330), cars: ['gt', 'gt', 'mus'], icon: 'Y' },
    { id: 'zirve', name: 'Zirve Tırmanışı', sub: 'Asfalttan karlı zirveye', type: 'race', P: sub(W.mountain, 150, n(W.mountain) - 195), cars: ['rally', 'gt', 'mus'], icon: 'Y' },
    { id: 'orman', name: 'Orman Rallisi', sub: 'Toprak zemin, dar virajlar', type: 'race', P: sub(W.rally, 40, n(W.rally) - 60), cars: ['rally', 'rally', 'suv'], icon: 'Y' },
    { id: 'gol', name: 'Göl Yolu', sub: 'Göl kıyısında 2 km', type: 'race', P: sub(W.lakeRoad, 45, n(W.lakeRoad) - 60), cars: ['mus', 'rally', 'gt'], icon: 'Y' },
    { id: 'kaya', name: 'Kaya Patikası', sub: '4x4 ile yavaş yavaş zirveye', type: 'time', P: sub(W.trail, 6, n(W.trail) - 14), gold: 130, silver: 175, bronze: 260, need: 'suv', icon: 'T' },
    { id: 'bozkir', name: 'Bozkır Parkuru', sub: 'Rampalı zamana karşı sürüş', type: 'time', P: sub(W.steppe, 10, n(W.steppe) - 20), gold: 62, silver: 75, bronze: 100, icon: 'S' },
  ].map(e => { const P = e.P; e.x = P.x[4]; e.z = P.z[4]; e.y = W.ground(e.x, e.z).y; return e; });
}
const NM = ['Deniz', 'Kaan', 'Ece', 'Mert', 'Selin', 'Bora', 'Defne', 'Aras'], CL = ['#1f6fe0', '#f2b632', '#1ea672', '#e8e9ec', '#7c3fd1', '#111317'];
export class Race {
  constructor(W, scene) {
    this.W = W; this.scene = scene; this.bots = []; this.on = false; const g = this.lg = new THREE.BufferGeometry(), n = this.ln = 56; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(n * 8), 4)); const ix = []; for (let i = 0; i < n - 1; i++) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(ix); this.line = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec4 c;varying vec4 v;void main(){v=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 v;uniform float uTime;void main(){vec3 k=mix(vec3(.05,.95,.75),vec3(1.4,.12,.1),clamp(v.x,0.,1.));float s=smoothstep(.35,.42,abs(fract(v.z*.16)-.5));gl_FragColor=vec4(k*1.3,v.y*(.25+.6*s));}' })); this.line.frustumCulled = false; this.line.visible = false; this.line.renderOrder = 3; scene.add(this.line);
    const gm = patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.6, 2.1), transparent: true, opacity: .85 })); this.gate = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 6, 8).translate(s, 3, 0), gm); this.gate.add(m); } this.gate.visible = false; scene.add(this.gate);
  }
  start(ev, player, o = {}) {
    this.stop(); this.ev = ev; const P = this.P = ev.P; this.on = true; this.t = 0; this.cd = o.cd ?? 3.6; this.lastC = 9; this.pi = 6; this.done = false; this.net = !!o.net; this.fin = []; const bots = o.net || ev.type === 'time' ? 0 : 5, me = o.net ? o.slot : bots; this.off = 0; const koy = (v, i, y) => this.koy(v, i, y);
    const put = (v, k) => { const i = Math.max(1, 14 - k * 2), l = k % 2 ? 1 : -1, w = Math.min(P.hw * .45, 2.7); koy(v, i, l * w); return i; }; this.pi = put(player, ev.type === 'time' ? 3 : me);
    for (let k = 0; k < bots; k++) { const id = ev.cars[k % ev.cars.length], v = new Vehicle(this.W, { ...SPECS[id] }); v.samples = 3; v.dirt = ev.cars[0] === 'rally' || ev.need ? .35 : .06; v.dust = .16; const c = CL[(k + ev.id.length) % 6], view = new CarView(id, c, 0, '34 ' + NM[(k * 3 + ev.id.length) % 8].slice(0, 3).toLocaleUpperCase('tr') + ' ' + (10 + k * 17)); this.scene.add(view.g, view.sh); const i = put(v, k); this.bots.push({ v, view, name: NM[(k * 3 + ev.id.length) % 8], col: c, st: { i, off: (k % 2 ? 1 : -1) * 2, want: (k % 2 ? 1 : -1) * 1.8, inp: {}, skill: .8, power: 1, nitro: k < 2 }, prog: i }); } this.line.visible = true;
  }
  koy(v, i, y) { const P = this.P, x = P.x[i] + P.dz[i] * y, z = P.z[i] - P.dx[i] * y; v.place(x, z, Math.atan2(P.dx[i], P.dz[i]), this.W.izmit && Math.abs(this.W.ground(x, z).y - P.y[i]) > 2 ? P.y[i] + .4 : undefined); } // üst üste yollarda yarışın katı
  stop() { for (const b of this.bots) b.view.dispose(); this.bots = []; this.on = false; this.line.visible = false; this.gate.visible = false; }
  step(dt, player) { // sabit adım
    if (!this.on) return; const P = this.P, go = this.cd <= 0; for (const b of this.bots) {
      const s = b.st, v = b.v; if (!go) { v.step(dt, { b: 0, t: 0, h: 1 }); continue; } if (b.fin && s.i > P.n - 6) { v.step(dt, { b: .7, t: 0, s: 0 }); continue; } const gap = (s.i - this.pi) * P.step; s.skill = clamp(.88 - gap * .0007, .72, 1.0) * (b.k ||= .97 + Math.random() * .06); s.power = clamp(1 - gap * .0016, .7, 1); v.s.pw = clamp(1 - gap * .0007, .85, 1.12) * (player.ay?.r || 1); if (Math.random() < dt * .25) s.want = (Math.random() - .5) * P.hw * 1.1; for (const o of [player, ...this.bots.map(q => q.v)]) { if (o === v) continue; const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, f = dx * v.fw.x + dz * v.fw.z; if (f > 0 && f < 14) { const l = dx * v.fw.z - dz * v.fw.x; if (Math.abs(l) < 2) s.want = clamp(s.off + (l > 0 ? -1 : 1) * 2.6, -P.hw * .75, P.hw * .75); } }
      v.step(dt, aiDrive(v, P, s, dt)); if (s.stuck > 2.4 || v.water > .8 || Math.hypot(v.pos.x - P.x[s.i], v.pos.z - P.z[s.i]) > 32) { const i = Math.min(P.n - 2, s.i + 3); this.koy(v, i, 0); s.i = i; s.stuck = 0; s.off = s.want = 0; } b.prog = s.i; if (!b.fin && s.i >= P.n - 8) { b.fin = this.t; this.fin.push(b); } v.events.length = 0;
    }
    for (let i = 0; i < this.bots.length; i++) { carVsCar(player, this.bots[i].v); for (let j = i + 1; j < this.bots.length; j++) carVsCar(this.bots[i].v, this.bots[j].v); }
  }
  update(dt, player, cb) { // kare başı
    if (!this.on) return; const P = this.P; if (this.cd > 0) { this.cd -= dt; const c = Math.ceil(this.cd); if (c !== this.lastC && c <= 3) { this.lastC = c; cb('count', c); } } else if (!this.done) this.t += dt;
    let bi = this.pi, bd = 1e9; for (let k = -10; k <= 22; k++) { const i = clamp(this.pi + k, 0, P.n - 1), d = (P.x[i] - player.pos.x) ** 2 + (P.z[i] - player.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } } bd = Math.sqrt(bd); if (bd < P.hw + 16) this.pi = bi; this.offD = bd; if (!this.done && this.pi >= P.n - 8 && bd < P.hw + 10) { this.done = true; this.pt = this.t; cb('finish', this.place()); }
    const L = this.line, p = this.lg.attributes.position.array, c = this.lg.attributes.c.array, v = player.speed, mu = .92 * player.s.road; for (let k = 0; k < this.ln; k++) { const i = Math.min(this.pi + 2 + k, P.n - 1); let vm = 99; for (let q = 0; q < 24; q += 3) { const j = Math.min(P.n - 1, i + q); vm = Math.min(vm, Math.sqrt(mu * 9.8 / Math.max(Math.abs(P.k[j]), .0008) + 14 * mu * q * P.step)); } const w = .75, x = P.x[i], z = P.z[i], y = this.W.ground(x, z, P.y[i] + 3).y + .07; p.set([x + P.dz[i] * w, y, z - P.dx[i] * w, x - P.dz[i] * w, y, z + P.dx[i] * w], k * 6); const r = clamp((v - vm) / 9 + .15, 0, 1), a = Math.min(1, k / 3) * (1 - k / this.ln) * .75, s = i * P.step; c.set([r, a, s, 0, r, a, s, 1], k * 8); } this.lg.attributes.position.needsUpdate = this.lg.attributes.c.needsUpdate = true; L.visible = !this.done;
    const cp = Math.ceil((this.pi + 6) / 75) * 75, gi = Math.min(cp, P.n - 6), g = this.gate; g.visible = !this.done; g.position.set(P.x[gi], P.y[gi] - .4, P.z[gi]); g.rotation.y = Math.atan2(P.dx[gi], P.dz[gi]); g.children[0].scale.set(1, 1, 1); g.children[0].position.x = -(P.hw + .6) + 1; g.children[1].position.x = P.hw + .6 - 1; if (this.lcp !== gi && this.lcp !== undefined && this.pi > 12) cb('cp'); this.lcp = gi;
  }
  place(extra = []) { const me = this.done ? 1e7 - this.pt : this.pi; let n = 1; for (const b of this.bots) if ((b.fin ? 1e7 - b.fin : b.prog) > me) n++; for (const e of extra) if (e > me) n++; return n; }
  get prog() { return this.done ? 1e7 - this.pt : this.pi; }
}
