// Fareyi oyuna kilitler: basılı tutmadan bakış (arabada, içeriden, yürürken, serbest görüşte). Esc menüyü açar, Alt imleci geri verir.
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
export class Fare {
  // o: { c: tuval, mod(), kam(), orbit, P, FR, yaya, SV, save, ac(panel), dok(), kart() }  kart: ekranda tıklanacak kart var mı
  constructor(o) {
    Object.assign(this, o); this.D = document; this.k = false; this.alt = false; this.red = 0; this.kayip = -1e9; this.birak_ = 0; this.t0 = 0; this.gost = 0;
    const SV = this.SV; SV.fare = Number.isFinite(SV.fare) ? clamp(SV.fare, 1, 10) : 5; if (typeof SV.fareK !== 'boolean') SV.fareK = true; if (typeof SV.fareT !== 'boolean') SV.fareT = false;
    this.var = !!this.c.requestPointerLock && matchMedia('(any-pointer:fine)').matches; this.arayuz(); if (!this.var) return;
    this.D.addEventListener('pointerlockchange', () => this.degisti()); this.D.addEventListener('pointerlockerror', () => { });
    this.c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !this.k) { this.alt = false; this.al(); } });
    addEventListener('mousemove', e => { if (this.k) this.bak(e.movementX || 0, e.movementY || 0); });
    addEventListener('keydown', e => { if (e.code !== 'AltLeft' || e.repeat || this.mod() !== 'play' || !SV.fareK) return; e.preventDefault(); if (this.k) { this.alt = true; this.ver(); } else { this.alt = false; this.al(); } });
    addEventListener('keyup', e => { if (e.code === 'AltLeft' && this.mod() === 'play') e.preventDefault(); }); // tarayıcı menüsüne odaklanmasın
  }
  uygun() { return this.var && this.SV.fareK && !this.dok() && this.mod() === 'play' && !this.kart() && this.red < 3; }
  // kilit iste (tıklama ya da tuşla çağrılır); Esc'den hemen sonra tarayıcı kısa süre izin vermez, bir kez daha denenir
  al(son) {
    if (this.k || this.alt || !this.uygun()) return; let p; try { p = this.c.requestPointerLock(); } catch { p = Promise.reject(); }
    p?.then?.(() => { this.red = 0; }, e => { if (!son && performance.now() - this.kayip < 1600) setTimeout(() => this.al(1), 1350); else if (e?.name === 'SecurityError' || e?.name === 'NotSupportedError') this.red++; });
  }
  ver() { if (!this.k) return; this.birak_ = 1; this.D.exitPointerLock(); }
  degisti() {
    const v = this.D.pointerLockElement === this.c; if (v === this.k) return; this.k = v; this.D.body.classList.toggle('fk', v); if (v) { this.t0 = performance.now(); this.red = 0; this.alt = false; this.ipucu(0); if (!this.uygun()) this.ver(); return; }
    const kendi = this.birak_; this.birak_ = 0; this.kayip = performance.now(); if (!kendi && this.mod() === 'play' && this.D.hasFocus() && !this.kart()) { this.kacis = this.kayip; this.ac('menu'); } // Esc: menü
  }
  // Esc tuşu ayrıca sayfaya da gelirse menü ikinci kez açılıp kapanmasın
  esc() { return performance.now() - (this.kacis ?? -1e9) < 350; }
  bak(dx, dy) {
    if (this.mod() !== 'play' || performance.now() - this.t0 < 60) return; if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return; // kilit anındaki sıçrama
    const h = .0022 * 1.22 ** (this.SV.fare - 5); dx *= h; dy *= this.SV.fareT ? -h : h; const F = this.FR(), Y = this.yaya(), o = this.orbit;
    if (F?.akt) { const z = (F.fov || 62) / 62; F.ty -= dx * z; F.tp = clamp(F.tp - dy * z, -1.5, 1.5); return; }
    if (Y?.on) { o.y -= dx; o.p += dy * .85; Y.ct = 0; return; }
    o.y -= dx; o.p = clamp(o.p + dy * .75, -.35, .75); o.t = 1.7;
  }
  // her karede: menü, kart ve ayar değişince bırak; dururken kamera arkaya dönmesin; ipucu
  kare(dt) {
    if (!this.var) return; const kt = this.kart(); if (this.kt && !kt) this.al(); this.kt = kt; /* kart kapandı: yeniden kilitle */ const u = this.uygun(); if (this.k) { if (!u) this.ver(); const Y = this.yaya(), o = this.orbit; if (Y?.on) Y.ct = 0; else if (this.P.speed < 1.5 && o.t > 0 && o.t < .4) o.t = .4; this.gost = 0; return; }
    this.gost = u && !this.D.hidden ? this.gost + dt : 0; this.ipucu(this.gost > .7);
  }
  ipucu(v) { const e = this.ip; if (!e || e.hidden === !v) return; if (v) e.textContent = this.alt ? 'İmleç serbest. Bakmak için Alt’a bas ya da ekrana tıkla' : 'Fareyle bakmak için ekrana tıkla'; e.hidden = !v; }
  arayuz() {
    const D = this.D, SV = this.SV, st = D.createElement('style'); st.textContent = 'body.fk #c{cursor:none}#fIp{position:absolute;left:50%;bottom:calc(26px + var(--sb));transform:translateX(-50%);padding:9px 16px;border-radius:12px;background:var(--panel);border:1px solid var(--line);font-size:17px;white-space:nowrap;pointer-events:none}body.t #fIp{display:none}'; D.head.append(st);
    const hud = D.getElementById('hud'); if (hud) { const e = this.ip = D.createElement('div'); e.id = 'fIp'; e.hidden = true; hud.append(e); }
    const set = D.getElementById('set'), yer = D.getElementById('fs')?.parentElement; if (!set || !yer || !this.var) return;
    const satir = (ad, ip) => { const l = D.createElement('label'), s = D.createElement('span'); l.className = 'set'; s.textContent = ad; l.append(s, ip); set.insertBefore(l, yer); return ip; }, kutu = (ad, k) => { const i = D.createElement('input'); i.type = 'checkbox'; i.checked = SV[k]; i.onchange = () => { SV[k] = i.checked; this.save(); }; satir(ad, i).id = 's_' + k; };
    kutu('Fare oyuna kilitlensin', 'fareK'); const r = D.createElement('input'); r.type = 'range'; r.min = 1; r.max = 10; r.step = .5; r.value = SV.fare; r.oninput = () => { SV.fare = +r.value; this.save(); }; satir('Fare hızı', r).id = 's_fare'; kutu('Fareyi dikeyde ters çevir', 'fareT');
  }
}
