import { isDay } from '../../src/data/chain';
import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import { type ApiRoutes, LIMITS } from '../../src/contracts/net';
import { Gate, Slots } from '../auth/password';
import { type Clock, Window } from '../auth/throttle';
import { FAULT } from '../fault';
import { Answer, type Ctx, type Route } from '../http';
import type { Helper } from '../worker/jobs';

const inflate = promisify(gunzip), deflate = promisify(gzip);
const /** so viele Stände dürfen zugleich unterwegs sein, höchstens 1 MB je Stück */ HELD = 40, /** so lange darf ein Browser an einem Stand laden */ SLOW = 60_000, encoding = (c: Ctx) => c.req.headers['content-encoding']?.toLowerCase(), body = (c: Ctx) => c.body(LIMITS.saveBytes);
/** Rumpf als Hülle, wahlweise gepackt. Entpacken bricht an der Grenze ab, eine kleine Datei kann den Speicher nicht füllen. */
async function envelope(c: Ctx, raw: Buffer): Promise<Uint8Array> {
  const how = encoding(c); if (!how || how === 'identity') return raw; if (how !== 'gzip') throw FAULT.request();
  try { return await inflate(raw, { maxOutputLength: LIMITS.saveBytes }); } catch (e) { throw (e as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE' ? FAULT.large() : FAULT.invalid(); }
}
const whole = (v: unknown): number => { const n = typeof v === 'string' && /^\d{1,15}$/.test(v) ? Number(v) : v; if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw FAULT.request(); return n; };
const REASONS = ['client', 'adopt', 'resolve'] as const;

export function saveRoutes(helper: Helper, now?: Clock): [string, Route][] {
  const counted = (w: Window) => (id: number) => { const k = String(id), s = w.wait(k); if (s) throw FAULT.tooMany(s); w.hit(k); }, limit = counted(new Window(20, 60_000, now)), limitRead = counted(new Window(60, 60_000, now));
  // Ein Stand belegt bis zu 1 MB, beim Prüfen ein Mehrfaches. Ohne diese Grenzen genügten wenige Dutzend gleichzeitige Anfragen für die Speichergrenze des Dienstes.
  const /** Rümpfe und Antworten, die gerade im Speicher liegen */ held = new Slots(HELD, 2), /** entpacken, prüfen, packen */ work = new Gate(4, HELD, 2);
  const store = async (c: Ctx, id: number, put: (bytes: Uint8Array) => Promise<{ rev: number }>) => { const free = held.take(String(id)); try { const raw = await body(c); return await work.run(String(id), async () => put(await envelope(c, raw))); } finally { free(); } };
  return [
    ['GET save', async (c) => {
      const l = await c.login(), id = String(l.accountId), want = c.query.get('rev'), rev = want === null ? undefined : whole(want), pack = /\bgzip\b/.test(String(c.req.headers['accept-encoding'] ?? '')); limitRead(l.accountId);
      // Der Platz gilt, bis die Antwort draußen ist: Wer nicht abnimmt, hielte sie sonst beliebig oft im Speicher.
      const free = held.take(id), slow = setTimeout(() => c.res.destroy(), SLOW); slow.unref(); const done = () => { clearTimeout(slow); free(); }; c.res.once('close', done); if (c.res.destroyed) done();
      const s = await work.run(id, async () => { const r = await helper.saveRead(l.accountId, rev); return { rev: r.rev, raw: pack ? await deflate(r.bytes) : r.bytes }; });
      return new Answer({ raw: s.raw, headers: { 'Content-Type': 'text/plain; charset=utf-8', ETag: `"${s.rev}"`, Vary: 'Accept-Encoding', ...(pack ? { 'Content-Encoding': 'gzip' } : {}) } });
    }],
    ['PUT save', async (c): Promise<ApiRoutes['PUT save']['out']> => {
      const l = await c.login(), base = whole(/^"(\d+)"$/.exec(c.req.headers['if-match'] ?? '')?.[1]), reason = REASONS.find((r) => r === (c.req.headers['x-save-reason'] ?? 'client')); if (!reason) throw FAULT.request(); /** höchste Formatfassung, die dieser Browser kennt; ältere nennen keine */ const reads = whole(c.req.headers['x-save-reads'] ?? '1'); limit(l.accountId);
      const r = await store(c, l.accountId, (b) => helper.savePut(l.accountId, base, reason, b, c.device, reads)); c.note({ rev: r.rev }); return r;
    }],
    ['POST save/keep', async (c): Promise<ApiRoutes['POST save/keep']['out']> => { const l = await c.login(); limit(l.accountId); return store(c, l.accountId, (b) => helper.saveKeep(l.accountId, b, c.device)); }],
    ['GET saves', async (c): Promise<ApiRoutes['GET saves']['out']> => helper.saveList((await c.login()).accountId)],
    ['POST saves/restore', async (c): Promise<ApiRoutes['POST saves/restore']['out']> => { const l = await c.login(), b = await c.json<ApiRoutes['POST saves/restore']['in']>(); limit(l.accountId); return helper.saveRestore(l.accountId, whole(b.rev), whole(b.base), c.device, b.account === undefined ? undefined : String(b.account)); }],
    ['GET runs/unseen', async (c): Promise<ApiRoutes['GET runs/unseen']['out']> => helper.runUnseen((await c.login()).accountId)],
    ['GET ladder', async (c): Promise<ApiRoutes['GET ladder']['out']> => { const l = await c.login(), day = c.query.get('day'); if (!isDay(day)) throw FAULT.request(); limitRead(l.accountId); return helper.ladderTop(day, l.accountId); }],
    ['POST runs/seen', async (c) => { const l = await c.login(), b = await c.json<ApiRoutes['POST runs/seen']['in']>(); if (!Array.isArray(b.runIds) || !b.runIds.every((x) => typeof x === 'string' && x.length <= 64)) throw FAULT.request(); await helper.runSeen(l.accountId, b.runIds); return undefined; }],
  ];
}
