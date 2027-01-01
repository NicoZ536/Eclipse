import '../src/sim/content';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import type { ClassId } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';
import { newCharacter, newProfile } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import type { Config } from '../server/config';
import { fileLog } from '../server/log';
import type { CreateRooms, Login, RoomPort } from '../server/ports';
import { startService } from '../server/service';
import { inlineHelper } from '../server/worker/helper';
import { paths } from '../server/worker/jobs';

export const ORIGIN = 'https://spiel.example.org', PASSWORD = 'mond-und-asche';
const open: (() => Promise<void> | void)[] = []; export const cleanup = async () => { for (const f of open.splice(0).reverse()) await f(); };
export function folder(): string { const d = mkdtempSync(join(tmpdir(), 'eclipse-test-')); open.push(() => rmSync(d, { recursive: true, force: true })); return d; }
export function site(dir: string, mark = 'aaaaaaaa'): string {
  mkdirSync(join(dir, 'assets'), { recursive: true }); const js = `console.log("${mark}")`.repeat(50); writeFileSync(join(dir, 'assets', `index-${mark}.js`), js); writeFileSync(join(dir, 'assets', `index-${mark}.js.br`), brotliCompressSync(js)); writeFileSync(join(dir, 'assets', `index-${mark}.js.gz`), gzipSync(js));
  writeFileSync(join(dir, 'index.html'), `<!doctype html><title>Probe</title><script type="module" src="./assets/index-${mark}.js"></script>`); writeFileSync(join(dir, 'lied.mp3'), Buffer.alloc(1000, 7)); return dir;
}
/** Echter Dienst mit echter Datenbankdatei auf einem freien Port; die Uhr lässt sich vorstellen. */
export async function serve(o: Partial<Config> & { home?: string; perMinute?: number; rooms?: Partial<RoomPort>; /** echter Raumteil statt des Stellvertreters */ createRooms?: CreateRooms; /** Schritte je Gebiet in der Probe einer Fassung */ play?: number } = {}) {
  const home = o.home ?? folder(), clock = { ahead: 0 }, now = () => Date.now() + clock.ahead, at = paths(home), web = o.web ?? site(join(home, 'web')), { perMinute, rooms: own, createRooms, play, ...rest } = o;
  const config: Config = { home, port: 0, base: '/Eclipse/', origins: [ORIGIN], web, oldWeb: [], registration: 'open', newAccounts: 1000, maxRooms: 4, roomsPerAddress: 2, storageMb: 1_000_000, backupDays: 14, proxies: 1, secure: true, cookie: '__Secure-rogue-duo-eclipse', ...rest };
  const joined: Login[] = [], ended: number[] = [], rooms: RoomPort = { upgrade: (_q, s, _h, who) => { joined.push(who); s.end('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); }, sessionsEnded: (l) => { ended.push(...l); }, status: () => ({ open: 1, max: 4, players: 2, runs: 0 }), drain: () => {}, stop: async () => {}, ...own };
  const helper = inlineHelper({ db: at.db, backups: at.backups, backupDays: 14, now }), s = await startService({ config, helper, log: fileLog(at.log), createRooms: createRooms ?? (() => rooms), now, perMinute: perMinute ?? 100_000, play: play ?? 30 }); let stopped = false; const stop = async (orderly = false) => { if (!stopped) { stopped = true; await s.stop(orderly); } }; open.push(stop);
  return { ...s, home, at, helper, clock, joined, ended, stop, url: `http://127.0.0.1:${s.port}${config.base}` };
}
export type Served = Awaited<ReturnType<typeof serve>>;

/** Ein Browser: behält das Cookie, sendet den Ursprung mit. */
export function browser(url: string, o: { origin?: string | null; ip?: string; agent?: string } = {}) {
  const me = {
    cookie: '', ip: o.ip ?? `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`, /** abgeschnittene Leitung */ offline: false, sent: [] as string[],
    fetch: (async (u: string | URL, init: RequestInit = {}) => {
      if (me.offline) throw new TypeError('offline'); me.sent.push(`${init.method ?? 'GET'} ${String(u).slice(url.length)}`); const h = new Headers(init.headers); if (o.origin !== null && init.method && init.method !== 'GET') h.set('origin', o.origin ?? ORIGIN); if (me.cookie) h.set('cookie', me.cookie); h.set('x-forwarded-for', me.ip); if (o.agent) h.set('user-agent', o.agent);
      const { keepalive: _k, credentials: _c, cache: _d, ...rest } = init; const r = await fetch(u, { ...rest, headers: h, redirect: 'manual' }); const c = r.headers.get('set-cookie'); if (c) me.cookie = /Max-Age=0/.test(c) ? '' : c.split(';')[0]!; return r;
    }) as typeof fetch,
    async json(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any; headers: Headers }> { const r = await me.fetch(url + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : typeof body === 'string' || body instanceof Uint8Array ? (body as string) : JSON.stringify(body) }), t = await r.text(); let b: any = t; try { b = JSON.parse(t); } catch { /* Text */ } return { status: r.status, body: b, headers: r.headers }; },
    put: (base: number, text: string | Uint8Array, h: Record<string, string> = {}) => me.json('PUT', 'api/save', text, { 'content-type': 'text/plain', 'if-match': `"${base}"`, ...h }),
  }; return me;
}
export function profile(name = 'Mira', cls: ClassId = 'guardian', gold = 0): ProfileSave { const p = newProfile(), c = newCharacter(name, cls); p.characters.push(c); p.activeCharacter = c.id; p.resources.gold = gold; return p; }
export const envelope = (p: ProfileSave, rev = 1) => seal(p, rev, 'test', Date.now());
/** Rohe Anfrage ohne die Bereinigung von `fetch` (Pfade mit `..`, fremde Kopfzeilen) */
export const raw = (port: number, path: string, o: { method?: string; headers?: Record<string, string>; body?: string } = {}) => new Promise<{ status: number; headers: Record<string, any>; body: string }>((ok, no) => { const q = request({ host: '127.0.0.1', port, path, method: o.method ?? 'GET', headers: o.headers, setHost: true }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => ok({ status: r.statusCode!, headers: r.headers, body: b })); }); q.on('upgrade', (r, s) => { s.destroy(); ok({ status: r.statusCode!, headers: r.headers, body: '' }); }); q.on('error', no); q.end(o.body); });
