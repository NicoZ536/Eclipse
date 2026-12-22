/**
 * Signalisierungsserver für ROGUE DUO: ECLIPSE. Vermittelt nur den WebRTC-Aufbau; Spieldaten laufen direkt zwischen den Spielern.
 * Spricht das offene PeerServer-Protokoll. Start: `npm run signal` (Port 9000).
 *
 * Umgebungsvariablen (alle optional): PORT, ALLOWED_ORIGINS (Kommaliste), TURN_URLS (Kommaliste), TURN_SECRET (coturn `static-auth-secret`), MAX_CLIENTS,
 * TRUST_PROXY (Anzahl eigener Proxys vor dem Server; nur dann zählt X-Forwarded-For)
 */
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT ?? 9000), MAX = Number(process.env.MAX_CLIENTS ?? 2000), list = (v) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const origins = list(process.env.ALLOWED_ORIGINS), turnUrls = list(process.env.TURN_URLS), RELAY = new Set(['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE']), KEEP = 60_000, PROXIES = Math.max(0, Math.floor(Number(process.env.TRUST_PROXY) || 0));
const allowed = (o) => !origins.length || (o && origins.includes(o));
/** null bei unlesbarer Adresse (z. B. `GET //`) */ const parse = (req) => { try { return new URL(req.url, 'http://x'); } catch { return null; } };
/** Von rechts gezählt: Nur die Einträge der eigenen Proxys sind vertrauenswürdig, alles links davon kann der Client erfinden. */
const address = (req) => (PROXIES && list(req.headers['x-forwarded-for']).at(-PROXIES)) || req.socket.remoteAddress;
/** id -> { ws, token, seen, ip } */ const clients = new Map(), perIp = new Map();

const http = createServer((req, res) => {
  const o = req.headers.origin; if (allowed(o)) res.setHeader('access-control-allow-origin', origins.length ? o : '*'); res.setHeader('vary', 'origin'); res.setHeader('cache-control', 'no-store');
  const path = parse(req)?.pathname; if (!path) { res.statusCode = 400; return res.end(); }
  if (path === '/ice') {
    res.setHeader('content-type', 'application/json'); if (!allowed(o)) { res.statusCode = 403; return res.end('{}'); } let iceServers = [];
    if (turnUrls.length && process.env.TURN_SECRET) { const username = `${Math.floor(Date.now() / 1000) + 6 * 3600}:eclipse`; iceServers = [{ urls: turnUrls, username, credential: createHmac('sha1', process.env.TURN_SECRET).update(username).digest('base64') }]; }
    return res.end(JSON.stringify({ iceServers }));
  }
  if (path === '/' || path === '/health') return res.end(`ok ${clients.size}`);
  res.statusCode = 404; res.end();
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 }), send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
http.on('upgrade', (req, sock, head) => {
  sock.on('error', () => sock.destroy()); const url = parse(req); if (!url) return sock.destroy();
  if (url.pathname !== '/peerjs' || !allowed(req.headers.origin) || clients.size >= MAX) { sock.write('HTTP/1.1 403 Forbidden\r\n\r\n'); return sock.destroy(); }
  wss.handleUpgrade(req, sock, head, (ws) => connect(ws, url.searchParams, address(req)));
});

function connect(ws, q, ip) {
  ws.on('error', () => ws.terminate()); // zuerst: Auch abgelehnte Verbindungen können noch fehlerhafte Daten schicken
  const id = q.get('id') ?? '', token = q.get('token') ?? '';
  if (!/^[A-Za-z0-9-]{4,64}$/.test(id) || !token || token.length > 64) { send(ws, { type: 'ERROR', payload: { msg: 'Ungültige Kennung' } }); return ws.close(); }
  if ((perIp.get(ip) ?? 0) >= 30) { send(ws, { type: 'ERROR', payload: { msg: 'Zu viele Verbindungen' } }); return ws.close(); }
  const old = clients.get(id); if (old && old.token !== token) { send(ws, { type: 'ID-TAKEN', payload: { msg: 'Kennung vergeben' } }); return ws.close(); } old?.ws.close();
  const c = { ws, token, seen: Date.now() }; clients.set(id, c); perIp.set(ip, (perIp.get(ip) ?? 0) + 1); let n = 0, t0 = Date.now(); send(ws, { type: 'OPEN' });
  ws.on('message', (raw) => {
    c.seen = Date.now(); if (Date.now() - t0 > 10_000) { t0 = Date.now(); n = 0; } if (++n > 200) return ws.close(); let m; try { m = JSON.parse(raw); } catch { return; }
    if (!RELAY.has(m?.type) || typeof m.dst !== 'string') return; const d = clients.get(m.dst); if (d) send(d.ws, { type: m.type, src: id, dst: m.dst, payload: m.payload }); else if (m.type === 'OFFER') send(ws, { type: 'EXPIRE', src: m.dst, dst: id });
  });
  ws.on('close', () => { if (clients.get(id) === c) clients.delete(id); const k = (perIp.get(ip) ?? 1) - 1; k > 0 ? perIp.set(ip, k) : perIp.delete(ip); });
}
setInterval(() => { for (const c of clients.values()) if (Date.now() - c.seen > KEEP) c.ws.terminate(); }, 15_000).unref();
http.listen(PORT, () => console.log(`Signalisierung läuft auf Port ${http.address().port}`));
