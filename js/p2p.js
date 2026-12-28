// Sunucusuz oda: oyuncular birbirini herkese açık MQTT aracılarında bulur (mesajlar oda kodundan türeyen anahtarla şifreli), sonra tarayıcılar doğrudan bağlanır (WebRTC).
// Doğrudan yol kurulamazsa o ikili için durum seyrek olarak aracıdan geçer (relay: true, ses yok). Kişisel bilgi yok: her katılışta rastgele kimlik.
const ARACI = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const BUZ = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const EN = 11, DC_EN = 6000, MQ_EN = 14000, ROLE_EN = 1500; // en çok kişi (benden başka), en uzun mesajlar
const YOK = 'Bağlantı sunucusuna ulaşılamadı, birazdan tekrar dene.', KOPUK = 'Bağlantı sunucusu koptu, yeniden deneniyor.', YAVAS = 'Doğrudan bağlanılamayan arkadaş var: arabası gecikmeli görünür, yakından konuşma gitmez, telefonla ara.';
const enc = new TextEncoder(), dec = new TextDecoder(), hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), rnd = n => crypto.getRandomValues(new Uint8Array(n)), sn = () => performance.now() / 1000, KIM = /^[0-9a-f]{16}$/, nes = o => !!o && typeof o === 'object' && !Array.isArray(o);
const pcKapat = p => { const c = p.pc; p.pc = p.dc = null; p.acik = false; if (c) { c.onicecandidate = c.onconnectionstatechange = null; try { c.close(); } catch { } } };
// jeton kovası: saniyede h, birikimde en çok b
const kova = (h, b) => { let j = b, t = sn(); return () => { const n = sn(); j = Math.min(b, j + (n - t) * h); t = n; return j >= 1 ? (j--, true) : false; }; };

// ---------- küçük MQTT 3.1.1 istemcisi (QoS 0) ----------
const paket = (t, ...P) => { let n = 0; for (const p of P) n += p.length; const L = []; let k = n; do { L.push(k & 127 | (k > 127 ? 128 : 0)); k >>= 7; } while (k); const o = new Uint8Array(1 + L.length + n); o[0] = t; o.set(L, 1); let i = 1 + L.length; for (const p of P) { o.set(p, i); i += p.length; } return o; }, iki = n => [n >> 8, n & 255], yazi = s => { const b = enc.encode(s); return [...iki(b.length), ...b]; };
export class Araci {
  // o: { konu: Set, vasiyet: [konu, veri], degis(), mesaj(konu, veri) }
  constructor(url, o) { this.url = url; this.ad = url.split('/')[2]?.slice(0, 40); this.o = o; this.acik = false; this.den = 0; this.sira = 0; this.bagla(); }
  bagla() {
    clearTimeout(this.tk); if (this.bit || this.w) return; let w; try { w = new WebSocket(this.url, 'mqtt'); } catch { this.w = w = {}; return this.kop(w); }
    this.w = w; w.binaryType = 'arraybuffer'; this.b = new Uint8Array(0); this.say = 0; this.sayT = this.son = sn(); this.tz = setTimeout(() => { if (!this.acik) this.kop(w); }, 12000);
    w.onopen = () => { const [k, v] = this.o.vasiyet; this.yolla(paket(16, [0, 4, 77, 81, 84, 84, 4, 6, 0, 60], yazi('u' + hex(rnd(8))), yazi(k), iki(v.length), v)); }; // temiz oturum + vasiyet (sekme ölürse aracı duyurur)
    w.onmessage = e => { if (this.w === w && e.data instanceof ArrayBuffer) this.al(new Uint8Array(e.data)); }; w.onclose = w.onerror = () => this.kop(w);
  }
  kop(w = this.w) { if (!w || this.w !== w) return; this.w = null; this.acik = false; clearTimeout(this.tz); clearInterval(this.tp); try { w.close?.(); } catch { } this.den++; if (!this.bit) this.tk = setTimeout(() => this.bagla(), Math.min(60, 1.5 * 2 ** Math.min(this.den, 6)) * (700 + Math.random() * 600)); this.o.degis(); }
  yolla(b) { if (this.w?.readyState === 1 && this.w.bufferedAmount < 60000) try { this.w.send(b); } catch { } }
  abone(k) { if (k.length) this.yolla(paket(130, iki(this.sira = this.sira % 60000 + 1), ...k.map(x => [...yazi(x), 0]))); }
  cik(k) { this.yolla(paket(162, iki(this.sira = this.sira % 60000 + 1), yazi(k))); }
  yayinla(k, v, kal) { if (this.acik) this.yolla(paket(kal ? 49 : 48, yazi(k), v)); } // kal: aracı mesajı saklar
  // uyku ya da ağ değişiminden sonra: 4 sn içinde yanıt yoksa yeniden bağlan
  yokla() { this.den = 0; const w = this.w; if (!w) return this.bagla(); if (!this.acik) return; const t = sn(); this.yolla(new Uint8Array([192, 0])); setTimeout(() => { if (this.w === w && this.son < t) { this.kop(w); this.den = 0; this.bagla(); } }, 4000); }
  al(d) {
    const n = sn(), w = this.w; this.son = n; if (n - this.sayT > 1) { this.say = 0; this.sayT = n; } if ((this.say += d.length) > 400000) return this.kop(); // taşkın: bu aracıyı bir süre bırak
    if (this.b.length) { const o = new Uint8Array(this.b.length + d.length); o.set(this.b); o.set(d, this.b.length); this.b = o; } else this.b = d;
    while (this.w === w && this.b.length > 1) {
      const b = this.b; let n = 0, i = 1, k = 1, c; do { if (i >= b.length) return; if (i > 4) return this.kop(); c = b[i++]; n += (c & 127) * k; k *= 128; } while (c & 128); if (n > (this.o.en || 70000)) return this.kop(); if (b.length < i + n) return; const g = b.subarray(i, i + n), t = b[0] >> 4; this.b = b.subarray(i + n);
      if (t === 2) { if (g[1]) return this.kop(); this.abone([...this.o.konu]); clearInterval(this.tp); this.tp = setInterval(() => { if (sn() - this.son > 70) this.kop(); else this.yolla(new Uint8Array([192, 0])); }, 25000); }
      else if (t === 9) { if (!this.acik && g[2] < 3) { this.acik = true; this.den = 0; clearTimeout(this.tz); this.o.degis(this); } }
      else if (t === 3 && (this.o.kal || !(b[0] & 1)) && g.length > 2) { const L = g[0] << 8 | g[1], q = b[0] & 6 ? 2 : 0; if (L < 200 && g.length > 2 + L + q && g.length - L < (this.o.en || MQ_EN)) this.o.mesaj(dec.decode(g.subarray(2, 2 + L)), g.slice(2 + L + q)); }
    }
  }
  kapat() { this.bit = true; clearTimeout(this.tk); this.yolla(new Uint8Array([224, 0])); this.kop(); }
}

// ---------- oda ----------
export class P2P {
  static ok() { return typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function' && !!globalThis.isSecureContext && !!globalThis.crypto?.subtle; }
  constructor(o = {}) { this.o = { araci: ARACI, buz: BUZ, ...o }; this.peers = new Map(); this.tur = 0; this.kod = null; this.A = []; this.uyan = () => { if (!document.hidden) this.canlan(); }; this.ag = () => { const t = navigator.connection.type; if (t !== this.agT) { this.agT = t; this.canlan(); } }; this.git = () => this.elveda(); this.gel = e => { if (e.persisted && this.kod) { const k = this.kod, c = this.cb; this.kapat(); this.join(k, c).catch(() => c.onLost?.()); } }; }
  // cb: onPeer(id, durum) her mesajda, onLeave(id), onLost(), onDurum(yazı | null)
  async join(kod, cb = {}) {
    this.kapat(); const tur = this.tur; if (navigator.onLine === false) throw new Error('İnternet bağlantısı yok.');
    // 200 bin turluk PBKDF2: konu adından ya da kayıttan kodu denemek pahalı olsun
    const h = await crypto.subtle.importKey('raw', enc.encode('ufuk:' + kod), 'PBKDF2', false, ['deriveBits']), B = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('ufuk-oda-1'), iterations: 2e5 }, h, 384)), key = await crypto.subtle.importKey('raw', B.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); if (tur !== this.tur) throw new Error('Vazgeçildi.');
    this.key = key; this.kok = 'ufk1/' + hex(B.slice(32)); this.id = hex(rnd(8)); this.n = 0; this.cb = cb; this.gor = new Set(); this.sirali = new Map(); this.olu = new Set(); this.jet = kova(140, 280); this.durum = null; this.isteyen = false; this.rT = 0; this.uT = -9; this.sonO = null;
    const a = this.kok + '/a', [bye, will] = await Promise.all([this.sifre(a, { t: 'x' }), this.sifre(a, { t: 'w' })]); if (tur !== this.tur) throw new Error('Vazgeçildi.'); this.bye = bye; // kapanışta şifrelemeye vakit yok, hazır dursun
    this.konu = new Set([a, this.kok + '/' + this.id]); const t0 = sn(); this.duy = t0; this.duyN = 0; this.tikT = t0; this.canT = t0;
    await new Promise((ok, no) => {
      const son = e => { clearTimeout(t); this.vazgec = null; if (tur !== this.tur) return no(new Error('Vazgeçildi.')); if (e) { this.kapat(); no(e); } else ok(); }, t = setTimeout(() => son(new Error(YOK)), 13000); this.vazgec = () => son(new Error('Vazgeçildi.'));
      const o = { konu: this.konu, vasiyet: [a, will], mesaj: (k, v) => { if (tur === this.tur) this.mesaj(k, v, tur).catch(() => { }); }, degis: x => { if (tur !== this.tur) return; if (x) { this.duy = Math.min(this.duy, sn() + (this.kod ? Math.random() * .4 : 0)); this.duyN = Math.min(this.duyN, 2); if (!this.kod) { this.kod = kod; son(); } } else for (const p of this.peers.values()) if (p.relay) p.rT = Math.min(p.rT, sn() - 14); if (!x && !this.kod && this.A.length === this.o.araci.length && this.A.every(y => y.den > 1 && !y.w)) son(new Error(YOK)); } };
      this.A = []; for (const u of this.o.araci) this.A.push(new Araci(u, o));
    });
    this.vazgec = null; this.oyT = sn(); this.oy = null; this.tm = setInterval(() => this.tik(), 500); this.tik(); addEventListener('pagehide', this.git); addEventListener('pageshow', this.gel); addEventListener('online', this.uyan); document.addEventListener('visibilitychange', this.uyan); this.agT = navigator.connection?.type; navigator.connection?.addEventListener?.('change', this.ag);
  }
  // o: düz JSON nesnesi. Doğrudan bağlı olanlara hemen; yavaş yoldakilere saniyede en çok 5 kez, sessiz
  send(o) {
    if (!this.kod) return; this.sonO = o; const ses = typeof o.v === 'string' && this.sesi; let s = null, s0 = null; for (const p of this.peers.values()) if (p.acik && p.dc.readyState === 'open' && p.dc.bufferedAmount < 24000) { const uz = ses && !ses(p.id), y = uz ? s0 ??= JSON.stringify({ ...o, v: 1 }) : s ??= JSON.stringify(o); if (y.length > DC_EN) continue; try { p.dc.send(y); } catch { } } // ses yalnız yakındakine
    if (this.isteyen) { const n = sn(); if (n - this.rT < .195) return; this.rT = n; const d = { ...o }; if (typeof d.v === 'string') d.v = 1; if (JSON.stringify(d).length < ROLE_EN) this.yay('/r/' + this.id, { t: 's', d }, this.roleYolu(n)); }
  }
  // arama sesi yavaş yoldan: yalnız o kişiye şifreli, tek aracıdan, saniyede en çok 5 küçük ileti (yalnız konuşurken)
  sesRole(id, v) { const p = this.peers.get(id); if (!this.kod || !p?.el || p.acik || v.length > 900 || !(p.jG ||= kova(5, 8))()) return false; const a = this.A.find(a => a.acik && p.yol.includes(a.ad)) || this.A.find(a => a.acik); if (!a) return false; this.yay('/' + id, { t: 'v', v, to: id }, [a]).catch(() => { }); return true; }
  async leave() { this.kapat(); }
  elveda() { if (!this.kod) return; for (const p of this.peers.values()) if (p.acik) try { p.dc.send('!b'); p.dc.send('!b'); } catch { } for (const a of this.A) a.yayinla(this.kok + '/a', this.bye); }
  kapat() {
    this.elveda(); this.tur++; this.kod = null; clearInterval(this.tm); const v = this.vazgec; this.vazgec = null; v?.(); const P = [...this.peers.values()], A = this.A; this.peers.clear(); this.A = []; for (const p of P) { const c = p.pc; p.pc = null; if (c) setTimeout(() => c.close(), 150); } for (const a of A) a.kapat(); // "hoşça kal" yola çıksın diye kısa bekleme
    removeEventListener('pagehide', this.git); removeEventListener('pageshow', this.gel); removeEventListener('online', this.uyan); document.removeEventListener('visibilitychange', this.uyan); navigator.connection?.removeEventListener?.('change', this.ag);
  }
  // ----- şifreli yayın -----
  async sifre(k, m) { const iv = rnd(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(k) }, this.key, enc.encode(JSON.stringify({ ...m, i: this.id, n: ++this.n })))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }
  async yay(s, m, A = this.A) { const tur = this.tur, k = this.kok + s, v = await this.sifre(k, m); if (tur === this.tur) for (const a of A) a.yayinla(k, v); }
  de(p, m) { return this.yay('/' + p.id, { ...m, to: p.id }).catch(() => { }); }
  async mesaj(k, v, tur) {
    if (!k.startsWith(this.kok + '/') || v.length < 30 || !this.jet()) return; const im = hex(v.subarray(0, 12)); if (this.gor.has(im)) return; this.gor.add(im); if (this.gor.size > 600) { let i = 0; for (const x of this.gor) { this.gor.delete(x); if (++i > 200) break; } } // aynı mesaj öbür aracıdan da gelir
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.subarray(0, 12), additionalData: enc.encode(k) }, this.key, v.subarray(12)))); } catch { return; } if (tur !== this.tur || !nes(m) || !KIM.test(m.i) || m.i === this.id || !Number.isSafeInteger(m.n)) return;
    const s = k.slice(this.kok.length + 1); if (m.t === 'x') { if (s === 'a') { const p = this.peers.get(m.i); if (p?.acik) p.suphe = sn(); else { this.olu.add(m.i); this.at(m.i); } } return; } if (this.olu.has(m.i)) return; if (m.t === 'w') { const p = this.peers.get(m.i); if (p && s === 'a') p.suphe = sn(); return; }
    let S = this.sirali.get(m.i); if (!S) { if (this.sirali.size > 60) this.sirali.delete(this.sirali.keys().next().value); this.sirali.set(m.i, S = { u: 0, g: new Set() }); } if (m.n <= S.u - 100 || S.g.has(m.n)) return; S.g.add(m.n); if (m.n > S.u) S.u = m.n; if (S.g.size > 200) for (const x of S.g) if (x <= S.u - 100) S.g.delete(x); // eski kaydı yeniden oynatmaya karşı
    const n = sn(); if (s === 'a') { if (m.t === 'a') { const p = this.tani(m.i); if (p) { p.son = n; p.duyum = false; if (!p.acik && !p.pc) { p.sira = Math.min(p.sira, n); this.hemen(); } } } return; }
    if (s === 'r/' + m.i) { const p = this.peers.get(m.i); if (p?.el && m.t === 's' && !p.acik && m.n > p.rn) { p.rn = m.n; p.son = n; p.suphe = 0; this.ver(p, m.d); } return; }
    if (s !== this.id || m.to !== this.id) return; if (m.t === 'f') { if (n - this.oyT < 15) { if (this.oy?.tur !== tur) { const o = this.oy = { tur, k: new Set() }; setTimeout(() => { if (this.oy === o) this.oy = null; if (tur === this.tur && o.k.size > [...this.peers.values()].filter(p => p.el).length) this.kayip('Oda dolu (en çok 12 kişi).'); }, 2500); } if (this.oy.k.size < 40) this.oy.k.add(m.i); } return; }
    const p = this.tani(m.i); if (!p) return; p.el = true; p.son = n; p.suphe = 0; const ben = this.id < p.id; // küçük kimlik teklif eder
    if (m.t === 'v') { if (!p.acik && p.var && typeof m.v === 'string' && m.v.length < 1000 && (p.jS ||= kova(6, 12))()) this.cb.onSes?.(p.id, m.v); return; }
    if (m.t === 'h') { if (!p.acik && !p.pc && ben) p.sira = Math.min(p.sira, n); else if (!p.acik && !ben && n - p.hT > 2) this.selam(p); }
    else if (m.t === 'o' && !ben && this.sdp(m) && m.k > p.k) { if (n - p.oT < .5) return; p.oT = n; this.yanitla(p, m); }
    else if (m.t === 'c' && ben && this.sdp(m) && m.k === p.k && p.pc?.signalingState === 'have-local-offer') { const c = p.pc; p.is = p.is.then(() => c.setRemoteDescription({ type: 'answer', sdp: m.sdp })).then(() => this.adaylar(p, c)).catch(() => { }); }
    else if (m.t === 'd' && Array.isArray(m.c) && Number.isSafeInteger(m.k) && m.k >= p.k) { if (p.bk !== m.k) { p.bk = m.k; p.bek = []; p.bn = 0; } for (const x of m.c.slice(0, 30)) if (nes(x) && typeof x.candidate === 'string' && x.candidate.length < 500 && p.bn++ < 80) p.bek.push({ candidate: x.candidate, sdpMid: typeof x.sdpMid === 'string' ? x.sdpMid.slice(0, 16) : '0', sdpMLineIndex: 0 }); if (p.pc && p.k === m.k) { const c = p.pc; p.is = p.is.then(() => this.adaylar(p, c)).catch(() => { }); } }
    else if (m.t === 'y' && ben) { if (n - p.bas > 4) { if (p.acik) p.kopuk = n; pcKapat(p); p.sira = n; } }
    else if (m.t === 'r') { p.iste = m.a ? n + 45 : 0; p.yol = Array.isArray(m.b) ? m.b.slice(0, 8) : []; this.isteyen = [...this.peers.values()].some(q => q.iste > n); }
    this.hemen();
  }
  sdp(m) { return typeof m.sdp === 'string' && m.sdp.length < 9000 && m.sdp.startsWith('v=0') && Number.isSafeInteger(m.k); }
  // yeni kimlik: kayıt aç. Gerçek sayılması için bana (rastgele kimliğime) şifreli mesaj atması gerekir
  tani(id) {
    let p = this.peers.get(id); if (p) return p; if (this.olu.has(id)) return null; let e = 0; for (const q of this.peers.values()) e += q.el ? 1 : 0; const n = sn(); if (e >= EN) { if (n - (this.doluT || 0) > 1) { this.doluT = n; this.yay('/' + id, { t: 'f', to: id }).catch(() => { }); } return null; } if (this.peers.size >= 24) { const q = [...this.peers.values()].find(q => !q.el && !q.acik); if (!q) return null; pcKapat(q); this.peers.delete(q.id); }
    p = { id, el: false, relay: false, acik: false, var: false, pc: null, dc: null, k: 0, son: n, ilk: n, kopuk: n, bas: -99, sira: n, hata: 0, hT: -9, oT: -9, rn: 0, rT: -99, iste: 0, yol: [], suphe: 0, bk: 0, bn: 0, bek: [], is: Promise.resolve(), jet: kova(60, 120), rtt: 0, pT: 0, lT: n }; this.peers.set(id, p); return p;
  }
  selam(p) { p.hT = sn(); this.de(p, { t: 'h' }); }
  ver(p, o) { if (!nes(o)) return; p.var = true; this.cb.onPeer?.(p.id, o); }
  at(id) { const p = this.peers.get(id); if (!p) return; this.peers.delete(id); this.roleKes(p, false); pcKapat(p); this.isteyen = [...this.peers.values()].some(q => q.iste > sn()); if (p.var) this.cb.onLeave?.(id, this.olu.has(id)); this.bak(); }
  // ----- doğrudan bağlantı -----
  pcYap(p, k) {
    pcKapat(p); const c = p.pc = new RTCPeerConnection({ iceServers: this.o.buz }), d = p.dc = c.createDataChannel('u', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }), n = sn(); p.k = k; p.bas = n; p.gon = false; p.aday = []; let t = 0;
    c.onicecandidate = e => { if (p.pc !== c || !e.candidate?.candidate) return; p.aday.push({ candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid }); if (p.gon && !t) t = setTimeout(() => { t = 0; if (p.pc === c && p.aday.length) this.de(p, { t: 'd', k, c: p.aday.splice(0, 30) }); }, 250); };
    c.onconnectionstatechange = () => { if (p.pc === c && c.connectionState === 'failed') this.koptu(p); };
    d.onopen = () => { if (p.pc !== c) return; p.acik = true; p.hata = 0; p.dcSon = p.son = sn(); p.lT = 0; this.roleKes(p, true); if (this.sonO) try { d.send(JSON.stringify(typeof this.sonO.v === 'string' ? { ...this.sonO, v: 1 } : this.sonO)); } catch { } /* oyun arka plandaysa da görünelim */ this.bak(); this.tik(); }; d.onclose = () => { if (p.pc === c) { p.suphe = p.suphe || sn(); this.koptu(p); } };
    d.onmessage = e => { const s = e.data; if (p.pc !== c || typeof s !== 'string' || s.length > DC_EN || !p.jet()) return; p.son = p.dcSon = sn(); p.suphe = 0; if (s[0] !== '!') { let o; try { o = JSON.parse(s); } catch { return; } return this.ver(p, o); }
      if (s[1] === 'p') { if (s.length < 24) try { d.send('!o' + s.slice(2)); } catch { } } else if (s[1] === 'o') { const r = performance.now() - +s.slice(2); if (r >= 0 && r < 1e4) p.rtt = r; } else if (s[1] === 'b') { this.olu.add(p.id); this.at(p.id); } else if (s[1] === 'l') for (const x of s.slice(2).split(',').slice(0, 12)) if (KIM.test(x) && x !== this.id && !this.peers.has(x)) { const q = this.tani(x); if (q) q.duyum = true; } }; // başkasının tanıdığı ama benim duymadığım oyuncular
    return c;
  }
  // toplanan adaylar için en çok 0,6 sn bekle, tek mesajda gönder; geç kalanlar ayrı gider
  topla(c) { return c.iceGatheringState === 'complete' ? null : new Promise(r => { const t = setTimeout(r, 600); c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
  teklif(p) { const k = Math.max(p.k + 1, Date.now()); let c; try { c = this.pcYap(p, k); } catch { return this.koptu(p); } p.is = (async () => { await c.setLocalDescription(await c.createOffer()); await this.topla(c); if (p.pc !== c) return; p.gon = true; p.aday = []; this.de(p, { t: 'o', k, sdp: c.localDescription.sdp }); })().catch(() => { if (p.pc === c) this.koptu(p); }); }
  yanitla(p, m) { if (p.acik) { p.acik = false; p.kopuk = sn(); } let c; try { c = this.pcYap(p, m.k); } catch { return this.koptu(p); } p.is = (async () => { await c.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await this.adaylar(p, c); await c.setLocalDescription(await c.createAnswer()); await this.topla(c); if (p.pc !== c) return; p.gon = true; p.aday = []; this.de(p, { t: 'c', k: m.k, sdp: c.localDescription.sdp }); })().catch(() => { if (p.pc === c) this.koptu(p); }); }
  async adaylar(p, c) { if (p.pc !== c || !c.remoteDescription || p.bk !== p.k) return; for (const x of p.bek.splice(0)) try { await c.addIceCandidate(x); } catch { } }
  koptu(p) { const n = sn(); if (p.acik) { p.kopuk = n; for (const a of this.A) a.yokla(); } else p.hata++; pcKapat(p); p.sira = n + (p.hata ? Math.min(60, 4 * 2 ** (p.hata - 1)) : .2 + Math.random() * .3); if (p.hata) p.kopuk = Math.min(p.kopuk, n - 9); this.hemen(); }
  // ----- yavaş yol -----
  roleAc(p) { p.relay = true; const k = this.kok + '/r/' + p.id; this.konu.add(k); for (const a of this.A) if (a.acik) a.abone([k]); this.roleIste(p); this.bak(); }
  roleIste(p) { p.rT = sn(); this.de(p, { t: 'r', a: 1, b: this.A.filter(a => a.acik).map(a => a.ad) }); }
  roleKes(p, de) { if (!p.relay) return; p.relay = false; const k = this.kok + '/r/' + p.id; this.konu.delete(k); for (const a of this.A) if (a.acik) a.cik(k); if (de) this.de(p, { t: 'r', a: 0 }); }
  // isteyen herkese ulaşan en az sayıda aracı
  roleYolu(n) { let Q = [...this.peers.values()].filter(p => p.iste > n); this.isteyen = Q.length > 0; const R = []; while (Q.length) { let e = null, m = 0; for (const a of this.A) { if (!a.acik) continue; const s = Q.filter(p => p.yol.includes(a.ad)).length; if (s > m) { m = s; e = a; } } if (!e) break; R.push(e); Q = Q.filter(p => !p.yol.includes(e.ad)); } return R; }
  // ----- zaman -----
  hemen() { this.hz ||= setTimeout(() => { this.hz = 0; this.tik(); }, 20); }
  canlan() { if (!this.kod) return; const n = sn(); if (n - this.uT < 3) return; this.uT = n; for (const a of this.A) a.yokla(); this.duy = n + .3; this.duyN = 0; this.tikT = n; for (const p of this.peers.values()) { p.son = n; p.suphe = 0; if (p.acik) { p.dcSon = Math.min(p.dcSon, n - 3); p.pT = 0; } else { p.hata = 0; p.sira = n + .5; } } this.tik(); }
  tik() {
    if (!this.kod) return; const n = sn(), uz = n - this.tikT; this.tikT = n; if (this.olu.size > 400) { let i = 0; for (const x of this.olu) { this.olu.delete(x); if (++i > 200) break; } } if (uz > 5) { this.uT = -9; return this.canlan(); } let bagli = 0; const ac = this.A.some(a => a.acik); // uyuyup uyandıysak önce toparlan
    for (const p of [...this.peers.values()]) {
      if (n - p.son > (p.suphe && n - p.suphe > 4 ? 5 : p.el ? 35 : 16)) { this.at(p.id); continue; }
      if (p.acik) { if (n - p.dcSon > 9) { this.koptu(p); return; } bagli++; try { if (n - p.pT > 1.9) { p.pT = n; p.dc.send('!p' + performance.now().toFixed(1)); } if (n - p.lT > 10) { p.lT = n; p.dc.send('!l' + [...this.peers.values()].filter(q => q.acik && q !== p).map(q => q.id)); } } catch { } continue; }
      if (p.pc && n - p.bas > 16) { this.koptu(p); return; } if (p.el && !p.relay && n - p.kopuk > 7) this.roleAc(p); if (p.relay) { bagli++; if (n - p.rT > 15) this.roleIste(p); }
      if (!p.pc && n >= p.sira && ac) { p.sira = n + 3 + Math.random(); if (this.id < p.id && (p.el || !p.duyum)) this.teklif(p); else if (p.el && p.bas > 0) this.de(p, { t: 'y' }); else this.selam(p); }
    }
    if (n >= this.duy && ac) { const k = this.duyN++; this.duy = n + (bagli ? 60 : k < 5 ? .7 + k * .6 : k < 30 ? 5 : 20) * (.85 + Math.random() * .3); this.yay('/a', { t: 'a' }).catch(() => { }); }
    if (ac || bagli) this.canT = n; else if (n - this.canT > 90) return this.kayip(); this.bak();
  }
  bak() { if (!this.kod) return; let r = false; for (const p of this.peers.values()) r ||= p.relay; const t = !this.A.some(a => a.acik) && ![...this.peers.values()].some(p => p.acik) ? KOPUK : r ? YAVAS : null; if (t !== this.durum) { this.durum = t; this.cb.onDurum?.(t); } }
  kayip(t) { const c = this.cb; this.kapat(); if (t) c.onDurum?.(t); c.onLost?.(t); }
}
