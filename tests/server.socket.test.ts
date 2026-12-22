import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocket } from 'ws';
import { innerPath } from '../server/path';
import { attachSocket } from '../server/socket';
import { Rooms } from '../server/rooms/Rooms';
import { MemoryBackend } from '../server/rooms/memory';
import { LIMITS, ROOM_PROTOCOL } from '../src/contracts/net';

const open: (() => void)[] = []; afterEach(() => { for (const f of open.splice(0)) f(); });
async function serve(base = '/') {
  const backend = new MemoryBackend(), acc = backend.register('Nyx'), rooms = new Rooms(backend, { load: () => 0 }), http: Server = createServer(), socket = attachSocket(http, { base, rooms, origin: (o) => o === 'https://spiel.example', authenticate: async (q) => (q.headers.cookie === 'k=1' ? { id: acc.id, name: acc.name, session: 's' } : null) });
  await new Promise<void>((ok) => http.listen(0, '127.0.0.1', ok)); open.push(() => { socket.close(); http.close(); }); const port = (http.address() as AddressInfo).port;
  const dial = (path: string, headers: Record<string, string> = { origin: 'https://spiel.example', cookie: 'k=1' }) => new Promise<WebSocket | number>((ok) => { const w = new WebSocket(`ws://127.0.0.1:${port}${path}`, { headers }); w.on('open', () => ok(w)); w.on('unexpected-response', (_q, r) => { ok(r.statusCode ?? 0); r.resume(); w.terminate(); }); w.on('error', () => ok(0)); });
  return { dial, socket };
}
const hears = (w: WebSocket) => new Promise<any>((ok) => w.once('message', (d) => ok(JSON.parse(String(d))))), closes = (w: WebSocket) => new Promise<number>((ok) => w.once('close', ok));

describe('Raumverbindung', () => {
  it('versteht den Unterpfad mit und ohne Vorsatz des Webservers', () => {
    expect(innerPath('/Eclipse/', '/Eclipse/api/raum')).toBe('api/raum'); expect(innerPath('/Eclipse/', '/eclipse/Api')).toBe('Api'); expect(innerPath('/Eclipse/', '/api/raum')).toBe('api/raum'); expect(innerPath('/Eclipse/', '/Eclipse')).toBeNull(); expect(innerPath('/Eclipse/', '/eclipse')).toBeNull(); expect(innerPath('/Eclipse/', '/Eclipse/')).toBe(''); expect(innerPath('/', '/')).toBe(''); expect(innerPath('/', '/api/x')).toBe('api/x'); expect(innerPath('/a/b/', '/a/b/x.js')).toBe('x.js');
  });
  it('prüft Weg, Ursprung und Anmeldung, bevor die Verbindung steht', async () => {
    const { dial } = await serve('/Eclipse/'); expect(await dial('/Eclipse/api/anders')).toBe(404); expect(await dial('/Eclipse/api/raum', { origin: 'https://fremd.example', cookie: 'k=1' })).toBe(403); expect(await dial('/Eclipse/api/raum', { cookie: 'k=1' })).toBe(403); expect(await dial('/Eclipse/api/raum', { origin: 'https://spiel.example' })).toBe(401);
    for (const p of ['/Eclipse/api/raum', '/eclipse/api/raum', '/api/raum']) { const w = (await dial(p)) as WebSocket; expect(w).toBeInstanceOf(WebSocket); const m = hears(w); w.send(JSON.stringify({ t: 'hello', v: ROOM_PROTOCOL, build: '' })); expect(await m).toMatchObject({ t: 'welcome', seated: false }); w.terminate(); }
  });
  it('trennt bei überlangen Rahmen, ohne sie anzunehmen, und nennt sonst den Grund', async () => {
    const { dial, socket } = await serve(), a = (await dial('/api/raum')) as WebSocket, gone = closes(a); a.on('error', () => {}); a.send('x'.repeat(LIMITS.textBytes + 1)); await gone; const b = (await dial('/api/raum')) as WebSocket, m = hears(b), end = closes(b); b.send(JSON.stringify({ t: 'hello', v: 2, build: 'alt' })); expect(await m).toMatchObject({ t: 'refuse', code: 'outdated' }); expect(await end).toBe(1000); await new Promise((ok) => setTimeout(ok, 50)); expect(socket.wss.clients.size).toBe(0);
  });
});
