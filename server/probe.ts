/**
 * Probedienst für Entwicklung und e2e: echte Räume und echte WebSockets, aber Konten nur im Arbeitsspeicher und ohne Passwortprüfung.
 * Lauscht nur auf 127.0.0.1. Der auszuliefernde Dienst ist server/main.ts.
 */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { extname, join, resolve, sep } from 'node:path';
import { LIMITS, ROOM_PROTOCOL } from '../src/contracts/net';
import { SAVE_VERSION } from '../src/contracts/meta';
import { filesOf, versionOf } from '../src/app/update';
import { innerPath } from './path';
import type { RoomAccount } from './rooms/backend';
import { MemoryBackend } from './rooms/memory';
import { Rooms } from './rooms/Rooms';
import { attachSocket } from './socket';

const env = process.env, port = Number(env.ECLIPSE_PORT ?? 8790), web = resolve(env.ECLIPSE_WEB ?? 'dist'), parts = (env.ECLIPSE_BASE ?? '/').split('/').filter(Boolean), base = parts.length ? `/${parts.join('/')}/` : '/', COOKIE = 'rogue-duo-eclipse-probe';
const build = (() => { try { return versionOf(filesOf(readFileSync(join(web, 'index.html'), 'utf8'))); } catch { return ''; } })();
const backend = new MemoryBackend(), sessions = new Map<string, RoomAccount>(), rooms = new Rooms(backend, { build, maxRooms: Number(env.ECLIPSE_MAX_ROOMS ?? 4), load: () => 0 });
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

const who = (q: IncomingMessage) => sessions.get(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`).exec(q.headers.cookie ?? '')?.[1] ?? '') ?? null;
const json = (r: ServerResponse, status: number, body?: unknown, head: Record<string, string> = {}) => { r.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...head }); r.end(body === undefined ? undefined : JSON.stringify(body)); };
const read = (q: IncomingMessage) => new Promise<string>((ok, no) => { let s = '', n = 0; q.setEncoding('utf8'); q.on('data', (d: string) => { if ((n += d.length) > LIMITS.saveBytes) { q.destroy(); no(new Error('zu lang')); } else s += d; }); q.on('end', () => ok(s)); q.on('error', no); });
const info = (id: string) => { const a = backend.accounts.get(id)!; return { id: a.id, name: a.name, createdAt: a.createdAt, saveRev: a.rev, save: null, unseenRuns: backend.unseen(id).length }; };

/** Eingriffe in die laufende Welt für e2e; nur mit ECLIPSE_PROBE=1 */
interface Wish { do: 'state' | 'calm' | 'foe' | 'fell' | 'gather' | 'end'; name?: string; victory?: boolean }
function probe(x: Wish) {
  const w = [...rooms.rooms.values()][0]?.world?.world; if (!w) return { rooms: rooms.rooms.size }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) w.lootOf(a.id).xp ||= 100; }
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) if (a !== p) w.status(a, 'invulnerable', 600); }
  if (x.do === 'fell' && p) { p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
  if (x.do === 'gather' && p) w.players.filter((a) => a !== p).forEach((a, i) => { const f = w.freeSpot(p.x + 1 - i * 2, p.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  if (x.do === 'end') w.endRun(!!x.victory);
  return { id, ...rooms.stats, phase: w.state.run.phase, region: w.state.spec.regionId, actors: w.state.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, downed: a.downed, dead: a.dead })) };
}
async function api(q: IncomingMessage, r: ServerResponse, path: string): Promise<unknown> {
  const route = `${q.method} ${path}`, me = who(q);
  if (route === 'GET status') return json(r, 200, { ok: true, build, protocol: ROOM_PROTOCOL, saveVersion: SAVE_VERSION, registration: true, draining: rooms.draining, rooms: { open: rooms.rooms.size, max: 4 } });
  if (route === 'POST register' || route === 'POST login') {
    const { name } = JSON.parse(await read(q)) as { name: string }, a = [...backend.accounts.values()].find((x) => x.name === name) ?? backend.register(name), token = randomUUID(); sessions.set(token, { id: a.id, name: a.name, session: token });
    return json(r, 200, { account: info(a.id), recoveryCode: 'PROBE' }, { 'Set-Cookie': `${COOKIE}=${token}; Path=${base}; HttpOnly; SameSite=Lax` });
  }
  if (route === 'POST probe' && env.ECLIPSE_PROBE === '1') return json(r, 200, probe(JSON.parse(await read(q)) as Wish));
  if (!me) return json(r, 401, { error: 'unauthorized', message: 'Melde dich an.' }); const a = backend.accounts.get(me.id)!;
  if (route === 'GET account') return json(r, 200, info(me.id));
  if (route === 'GET save') { if (!a.rev) return json(r, 404, { error: 'not_found', message: 'Noch kein Stand.' }); r.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', ETag: `"${a.rev}"`, 'Cache-Control': 'no-store' }); return r.end(a.envelope); }
  if (route === 'PUT save') { const rev = backend.put(me.id, Number(/\d+/.exec(q.headers['if-match'] ?? '')?.[0] ?? -1), await read(q)); return rev ? json(r, 200, { rev }) : json(r, 409, { error: 'save_conflict', message: 'Ein anderes Gerät hat weitergespielt.' }); }
  if (route === 'GET runs/unseen') return json(r, 200, backend.unseen(me.id));
  if (route === 'POST runs/seen') { backend.seen(me.id, (JSON.parse(await read(q)) as { runIds: string[] }).runIds); return json(r, 204); }
  return json(r, 404, { error: 'not_found', message: 'Unbekannt.' });
}
const server = createServer((q, r) => {
  const url = new URL(q.url ?? '/', 'http://x'), inner = innerPath(base, url.pathname); if (inner === null) return void r.writeHead(308, { Location: base + url.search }).end();
  if (inner.startsWith('api/')) return void api(q, r, inner.slice(4)).catch(() => { if (!r.headersSent) json(r, 400, { error: 'invalid_request', message: 'Unlesbare Anfrage.' }); });
  // Unter einem Unterpfad gilt nur dieser: So fällt jede Adresse auf, die fälschlich an der Wurzel ansetzt.
  if (!url.pathname.startsWith(base)) return void r.writeHead(404).end();
  const file = join(web, decodeURIComponent(inner) || 'index.html'); let size: number; try { if (!file.startsWith(web + sep)) throw 0; const s = statSync(file); if (!s.isFile()) throw 0; size = s.size; } catch { return void r.writeHead(404).end(); }
  r.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Content-Length': size, 'Cache-Control': 'no-cache' }); createReadStream(file).pipe(r);
});
const socket = attachSocket(server, { base, rooms, origin: (o, q) => !!o && URL.canParse(o) && new URL(o).host === q.headers.host, authenticate: async (q) => who(q) });
server.listen(port, '127.0.0.1', () => { rooms.start(); const a = server.address(); console.log(`Probedienst http://127.0.0.1:${typeof a === 'object' ? a?.port : port}${base}`); });
const stop = () => { void rooms.stop().finally(() => { socket.close(); server.close(); server.closeAllConnections(); }); }; process.on('SIGTERM', stop); process.on('SIGINT', stop);
