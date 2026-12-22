import { afterEach, describe, expect, it } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import net from 'node:net';
import { WebSocket } from 'ws';

const running: ChildProcess[] = []; afterEach(() => { for (const p of running.splice(0)) p.kill(); });
/** Startet den echten Server auf einem freien Port. */
async function server(env: Record<string, string> = {}) {
  const p = spawn(process.execPath, ['server/signaling.mjs'], { env: { ...process.env, TRUST_PROXY: '', ...env, PORT: '0' }, stdio: ['ignore', 'pipe', 'ignore'] }); running.push(p);
  const port = await new Promise<number>((ok, no) => { p.stdout!.on('data', (d) => { const m = /Port (\d+)/.exec(String(d)); if (m) ok(+m[1]!); }); p.once('exit', () => no(new Error('Server beendet'))); });
  return { port, alive: async () => p.exitCode === null && (await fetch(`http://127.0.0.1:${port}/health`)).ok };
}
const raw = (port: number, text: string) => new Promise<string>((ok) => { let r = ''; const c = net.connect(port, '127.0.0.1', () => c.write(text)); c.on('data', (d) => (r += d)); c.on('error', () => {}); c.on('close', () => ok(r)); });
const upgrade = (path: string) => `GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n`;
const open = (port: number, id: string, forwarded?: string, token = 't') => new Promise<string>((ok) => { const w = new WebSocket(`ws://127.0.0.1:${port}/peerjs?id=${id}&token=${token}`, { headers: forwarded ? { 'x-forwarded-for': forwarded } : {} }); w.on('message', (d) => { const m = JSON.parse(String(d)); ok(m.type === 'OPEN' ? 'OPEN' : m.payload.msg); }); w.on('error', () => ok('Fehler')); });
const openMany = (port: number, n: number, ip: (i: number) => string) => Promise.all(Array.from({ length: n }, (_, i) => open(port, `user${i}`, ip(i))));

describe('Signalisierungsserver', () => {
  it('übersteht unlesbare Adressen per HTTP und Upgrade', async () => {
    const s = await server(); expect(await raw(s.port, 'GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n')).toContain('400'); await raw(s.port, upgrade('//')); expect(await s.alive()).toBe(true);
  });
  it('übersteht fehlerhafte Daten auf abgelehnten Verbindungen', async () => {
    const s = await server(); await open(s.port, 'belegt'); const bad = Buffer.from([0x81, 0x01, 0x41]).toString('latin1'); // unmaskiert, also unzulässig
    for (const id of ['x', 'belegt']) await raw(s.port, upgrade(`/peerjs?id=${id}&token=anders`) + bad); expect(await s.alive()).toBe(true);
  });
  it('gibt einen noch belegten Code nur an denselben Zugang zurück', async () => { const s = await server(); expect(await open(s.port, 'raum')).toBe('OPEN'); expect(await open(s.port, 'raum', undefined, 'fremd')).toBe('Kennung vergeben'); expect(await open(s.port, 'raum')).toBe('OPEN'); });
  it('zählt ohne Proxy-Angabe die Gegenstelle und ignoriert X-Forwarded-For', async () => { const s = await server(), r = await openMany(s.port, 33, (i) => `10.0.0.${i}`); expect(r.filter((x) => x === 'OPEN').length).toBe(30); expect(r).toContain('Zu viele Verbindungen'); });
  it('zählt hinter einem Proxy je Spieler, ohne sich vom Client täuschen zu lassen', async () => {
    const s = await server({ TRUST_PROXY: '1' }); expect((await openMany(s.port, 33, (i) => `10.0.0.${i}`)).every((x) => x === 'OPEN')).toBe(true);
    const t = await server({ TRUST_PROXY: '1' }); expect((await openMany(t.port, 33, (i) => `1.2.3.${i}, 10.0.0.9`)).filter((x) => x === 'OPEN').length).toBe(30);
  });
});
