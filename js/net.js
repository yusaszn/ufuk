// Arkadaşlarla oynama: yayınlanan sayfada "room", yerel sunucuda WebSocket, düz sitede (GitHub Pages) tarayıcıdan tarayıcıya (p2p.js)
import { P2P } from './p2p.js';
import { yayaOku } from './yaya.js';
export const makeCode = (n = 4) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPRSTUVYZ23456789'[Math.random() * 29 | 0]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export class Net {
  constructor() { this.peers = new Map(); this.code = null; this.onChange = () => { }; this.onVoice = this.onKon = null; this.state = {}; this.last = 0; }
  haber(k, p) { this.onChange(k, p); this.onKon?.(k, p); }
  // hangi yol var: 'room' | 'ws' | 'p2p' | null
  async detect() {
    if (this.kind !== undefined) return this.kind; if (window.claude?.use) { try { const r = await Promise.race([window.claude.use('room'), new Promise(q => setTimeout(() => q(null), 9000))]); if (r) { this.room = r; return this.kind = 'room'; } } catch { } }
    if (location.protocol === 'http:') { try { const r = await fetch('oda-durum', { cache: 'no-store' }); if (r.ok && (await r.text()) === 'ufuk') return this.kind = 'ws'; } catch { } } return this.kind = window.claude?.use ? undefined : !window.claude && P2P.ok() ? 'p2p' : null;
  }
  async join(code) {
    code = cleanCode(code); if (code.length < 3) throw new Error('Oda kodu en az 3 harf ya da rakam olmalı.'); const k = await this.detect(); if (!k) throw new Error('nonet'); await this.leave();
    if (k === 'room') { let R; try { R = await this.room.join('ufuk-' + code.toLowerCase()); } catch (e) { throw new Error(e?.code === 'not_permitted' || e?.code === 'not_granted' ? 'Bu hesap odalara bağlanamıyor. Sayfanın sahibi seni e-postanla davet etmeli.' : 'Odaya bağlanılamadı, birazdan tekrar dene.'); } this.R = R; R.onPeers(ch => { for (const p of ch.left) this.drop(p.peer); for (const p of ch.peers) if (!p.sameTab && p.kind === 'viewer') this.got(p.peer, p.presence); }, () => { this.lost(); }); }
    else if (k === 'p2p') { const p = this.p = new P2P(); try { await p.join(code, { onPeer: (id, q) => this.got(id, q), onLeave: id => this.drop(id), onLost: t => { if (this.p === p) this.lost(t); }, onDurum: t => { if (this.p === p) { this.durum = t; this.haber('durum'); } } }); } catch (e) { if (this.p === p) this.p = null; throw e; } }
    else await new Promise((ok, no) => { const w = this.w = new WebSocket(`ws://${location.host}/ws`), t = setTimeout(() => { w.close(); no(new Error('Sunucu yanıt vermedi.')); }, 5000); w.onopen = () => { clearTimeout(t); w.send(JSON.stringify({ j: code })); ok(); }; w.onerror = () => { clearTimeout(t); no(new Error('Sunucuya bağlanılamadı.')); }; w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.l) this.drop(m.l); else if (m.i && m.p) this.got(String(m.i), m.p); }; w.onclose = () => { if (this.w === w) this.lost(); }; });
    this.code = code; this.last = 0; this.haber('join');
  }
  lost(t) { if (!this.code) return; this.neden = t || ''; this.code = this.durum = null; this.R = this.w = this.p = null; for (const id of [...this.peers.keys()]) this.drop(id); this.haber('lost'); }
  async leave() { const r = this.R, w = this.w, d = this.p; this.code = this.durum = null; this.R = this.w = this.p = null; if (d) d.leave(); for (const id of [...this.peers.keys()]) this.drop(id); if (w) w.close(); if (r) { try { await r.leave(); } catch { } } this.haber('leave'); }
  drop(id) { const p = this.peers.get(id); if (p) { this.peers.delete(id); this.haber('left', p); } }
  got(id, q) { // gelen her şey güvenilmez: sayıları denetle
    if (!q || typeof q !== 'object' || !Array.isArray(q.s) || q.s.length < 14 || !q.s.every(v => typeof v === 'number' && Number.isFinite(v)) || Math.abs(q.s[1]) > 9200 || Math.abs(q.s[2]) > 2000 || Math.abs(q.s[3]) > 9200) return; let p = this.peers.get(id); const nw = !p; if (nw) { if (this.peers.size > 11) return; p = { id, buf: [], off: null, gec: .13 }; this.peers.set(id, p); }
    const now = performance.now() / 1000, s = q.s, L = p.buf[p.buf.length - 1]; if (!L || s[0] !== L[0]) { const o = now - s[0]; p.off = p.off === null || Math.abs(o - p.off) > 2 ? o : Math.min(p.off + .002, Math.max(o, p.off - .02)); if (L && s[0] < L[0]) p.buf.length = 0; p.buf.push(s.slice(0, 16)); if (p.buf.length > 14) p.buf.shift(); p.seen = now; }
    const y = !!this.p?.peers.get(id)?.relay; if (p.relay !== y) { p.relay = y; if (!nw) this.haber('yol', p); } /* yavaş yolda mı */ p.name = String(q.n || 'Sürücü').slice(0, 14); p.map = q.m === 'izmit' ? 'izmit' : 'ada'; p.car = String(q.c || 'gt'); p.col = /^#[0-9a-f]{6}$/i.test(q.k) ? q.k : '#d01018'; p.plate = String(q.l || '').slice(0, 10); if (typeof q.e === 'string' && q.e && q.e !== p.e) { p.e = q.e; if (!nw) this.haber('emote', p); } p.race = q.r && typeof q.r === 'object' ? q.r : null; p.prog = Number.isFinite(q.g) ? q.g : -1; p.gk = q.gk; p.led = Number.isInteger(q.h) ? Math.min(Math.max(q.h, 0), 3) : 0; p.u = Number.isFinite(q.u) ? q.u : 0; p.yt = Number.isInteger(q.yt) && q.yt >= 0 && q.yt < 8 ? q.yt : -1; p.y = yayaOku(q.y); if (nw) this.haber('joined', p); if (this.onVoice) { if (typeof q.v === 'string' && q.v !== p.vs) p.seen = now; /* arka sekmede de konuşabilir */ this.onVoice(p, q.v, nw); }
  }
  // konuşurken mesajları ses parçaları (60 ms'de bir) sürükler, oyun durumu onlarla gider; toplam saniyede ~17
  send(patch) { Object.assign(this.state, patch); if (!this.code) return; const n = performance.now(); if (n - this.last < (typeof this.state.v === 'string' ? 100 : 55)) return; this.yolla(n); }
  voice(v) { const d = this.state.v !== v; this.state.v = v; if (!this.code || !this.state.s || !d) return; const n = performance.now(); if (typeof v !== 'string' || n - this.last >= 35) this.yolla(n); }
  yolla(n) { this.last = n; if (this.p) this.p.send(this.state); else if (this.R) this.R.presence(this.state).catch(() => { }); else if (this.w?.readyState === 1 && this.w.bufferedAmount < 20000) this.w.send(JSON.stringify({ p: this.state })); }
  // p oyuncusunun ara değerli durumu
  sample(p, o) { p.gec += ((p.relay ? .38 : .13) - p.gec) * .03; const t = performance.now() / 1000 - p.off - p.gec, B = p.buf; if (!B.length) return null; let i = B.length - 1; while (i > 0 && B[i][0] > t) i--; const a = B[i], b = B[Math.min(i + 1, B.length - 1)]; if (a === b) { const e = Math.min(Math.max(t - a[0], 0), .25); for (let k = 0; k < 16; k++) o[k] = a[k] ?? 0; o[1] += a[8] * e; o[2] += a[9] * e; o[3] += a[10] * e; } else { const f = Math.min(Math.max((t - a[0]) / (b[0] - a[0]), 0), 1), d = a[4] * b[4] + a[5] * b[5] + a[6] * b[6] + a[7] * b[7] < 0 ? -1 : 1; for (let k = 0; k < 16; k++) o[k] = (a[k] ?? 0) * (1 - f) + (b[k] ?? 0) * (k > 3 && k < 8 ? d : 1) * f; } o[13] = a[13] | 0; /* bayraklar ara değer almaz */ const l = Math.hypot(o[4], o[5], o[6], o[7]) || 1; o[4] /= l; o[5] /= l; o[6] /= l; o[7] /= l; return o; }
}
