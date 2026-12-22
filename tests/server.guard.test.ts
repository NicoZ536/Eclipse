import { createServer } from 'node:http';
import { connect } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { roomSockets } from '../server/socket';
import { ORIGIN, cleanup, serve } from './server.kit';

afterEach(cleanup);
/** Stellt eine Anfrage und hält die eigene Hälfte offen; meldet Antwort und ob der Dienst ganz getrennt hat. */
const stubborn = (port: number, path: string) => new Promise<{ text: string; cut: boolean }>((ok) => {
  const c = connect({ port, host: '127.0.0.1', allowHalfOpen: true }), end = setTimeout(() => done(false), 4000), poke = setInterval(() => c.write('x'), 100); let text = ''; const done = (cut: boolean) => { clearTimeout(end); clearInterval(poke); c.destroy(); ok({ text, cut }); };
  c.on('data', (d) => { text += d; }); c.on('error', () => done(true)); c.on('close', () => done(true)); c.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nOrigin: ${ORIGIN}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n`);
});
it('trennt abgelehnte Raumverbindungen ganz, auch wenn die Gegenstelle ihre Hälfte offen lässt', async () => { const s = await serve(), r = await stubborn(s.port, '/Eclipse/api/raum'); expect(r.text).toContain('401'); expect(r.cut).toBe(true); });
it('begrenzt Verbindungen insgesamt und je Anschluss und trennt, wer nicht schließen mag', async () => {
  const sockets = roomSockets(3, 2), got: any[] = [], h = createServer(); h.on('upgrade', (q, s, head) => sockets.accept(q, s, head, (t) => got.push(t), q.url!)); await new Promise<void>((ok) => h.listen(0, '127.0.0.1', ok)); const port = (h.address() as { port: number }).port;
  const dial = (line: string) => new Promise<WebSocket | number>((ok) => { const w = new WebSocket(`ws://127.0.0.1:${port}/${line}`); w.on('open', () => ok(w)); w.on('unexpected-response', (_q, r) => { ok(r.statusCode!); w.terminate(); }); w.on('error', () => {}); });
  const a = (await dial('a')) as WebSocket; await dial('a'); expect(await dial('a')).toBe(503); expect(await dial('b')).toBeInstanceOf(WebSocket); expect(await dial('c')).toBe(503); expect(await stubborn(port, '/d')).toMatchObject({ text: expect.stringContaining('503'), cut: true });
  (a as any)._socket.pause(); got[0].close(); const from = Date.now(); while (sockets.size > 2 && Date.now() - from < 5000) await new Promise((ok) => setTimeout(ok, 50)); expect(Date.now() - from).toBeLessThan(4000); await sockets.close(); h.closeAllConnections(); h.close();
}, 15_000);
