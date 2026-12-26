// Yerel oyun sunucusu: dosyaları sunar ve aynı ağdaki arkadaşlar için oda (WebSocket) açar.  Çalıştır: node sunucu.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), PORT = +process.env.PORT || 8123, T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const PUBLIC = /^\/(index\.html|js\/[\w.-]+\.js|lib\/[\w.-]+\.(js|txt))$/;
const srv = http.createServer((q, s) => {
  let u; try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { s.writeHead(400).end(); return; } if (u === '/oda-durum') { s.writeHead(200, { 'Content-Type': 'text/plain' }).end('ufuk'); return; } if (u === '/') u = '/index.html';
  if (!PUBLIC.test(u)) { s.writeHead(404).end('yok'); return; } fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { s.writeHead(404).end('yok'); return; } s.writeHead(200, { 'Content-Type': T[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); s.end(d); });
});
// --- odalar: gelen durumu aynı odadakilere ilet
const rooms = new Map(); let nid = 1;
const frame = t => { const b = Buffer.from(t), n = b.length, h = n < 126 ? Buffer.from([129, n]) : Buffer.from([129, 126, n >> 8, n & 255]); return Buffer.concat([h, b]); };
srv.on('upgrade', (q, c) => {
  const key = q.headers['sec-websocket-key'], o = q.headers.origin; let same = false; try { same = !!o && new URL(o).host === q.headers.host; } catch { } if (q.url !== '/ws' || !key || !same) { c.destroy(); return; }
  c.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); c.setNoDelay(true);
  const me = { id: 'p' + nid++, c, room: null, last: null }; let buf = Buffer.alloc(0), dead = false; const tell = (r, m) => { const f = frame(JSON.stringify(m)); for (const x of r) if (x !== me && x.c.writableLength < 65536) x.c.write(f); };
  const bye = () => { if (dead) return; dead = true; const r = rooms.get(me.room); if (r) { r.delete(me); tell(r, { l: me.id }); if (!r.size) rooms.delete(me.room); } c.destroy(); }; c.on('error', bye); c.on('close', bye); c.on('end', bye);
  c.on('data', d => {
    buf = Buffer.concat([buf, d]); if (buf.length > 32768) return bye(); while (buf.length >= 2) {
      const op = buf[0] & 15; let n = buf[1] & 127, p = 2; if (!(buf[1] & 128) || n === 127) return bye(); if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); p = 4; } if (n > 4096) return bye(); if (buf.length < p + 4 + n) return; const m = buf.subarray(p, p + 4), b = Buffer.from(buf.subarray(p + 4, p + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= m[i & 3]; buf = buf.subarray(p + 4 + n); if (op === 8) return bye(); if (op === 9) { c.write(Buffer.concat([Buffer.from([138, b.length]), b.subarray(0, 125)])); continue; } if (op !== 1) continue; let j; try { j = JSON.parse(b.toString()); } catch { continue; } if (!j || typeof j !== 'object') continue;
      if (typeof j.j === 'string' && !me.room && /^[A-Z0-9]{3,6}$/.test(j.j)) { let r = rooms.get(j.j); if (!r) rooms.set(j.j, r = new Set()); if (r.size >= 12) { c.end(frame('{"dolu":1}')); return; } me.room = j.j; r.add(me); for (const x of r) if (x !== me && x.last) c.write(frame(JSON.stringify({ i: x.id, p: x.last }))); } else if (j.p && typeof j.p === 'object' && me.room) { me.last = j.p; tell(rooms.get(me.room), { i: me.id, p: j.p }); }
    }
  });
});
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  ${PORT} portu dolu. Oyun zaten açık olabilir: http://localhost:${PORT}\n` : e); process.exit(1); });
srv.listen(PORT, '0.0.0.0', () => { console.log('\n  UFUK - oyun hazır\n\n  Bu bilgisayarda:   http://localhost:' + PORT); for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log('  Telefon / tablet:  http://' + l.address + ':' + PORT + '   (aynı Wi-Fi)'); console.log('\n  Kapatmak için Ctrl+C\n'); });
