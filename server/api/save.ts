import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import { type ApiRoutes, LIMITS } from '../../src/contracts/net';
import { type Clock, Window } from '../auth/throttle';
import { FAULT } from '../fault';
import { Answer, type Ctx, type Route } from '../http';
import type { Helper } from '../worker/jobs';

const inflate = promisify(gunzip), deflate = promisify(gzip);
/** Rumpf als Hülle, wahlweise gepackt. Entpacken bricht an der Grenze ab, eine kleine Datei kann den Speicher nicht füllen. */
async function envelope(c: Ctx): Promise<Uint8Array> {
  const raw = await c.body(LIMITS.saveBytes), how = c.req.headers['content-encoding']?.toLowerCase(); if (!how || how === 'identity') return raw; if (how !== 'gzip') throw FAULT.request();
  try { return await inflate(raw, { maxOutputLength: LIMITS.saveBytes }); } catch (e) { throw (e as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE' ? FAULT.large() : FAULT.invalid(); }
}
const whole = (v: unknown): number => { const n = typeof v === 'string' && /^\d{1,15}$/.test(v) ? Number(v) : v; if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw FAULT.request(); return n; };
const REASONS = ['client', 'adopt', 'resolve'] as const;

export function saveRoutes(helper: Helper, now?: Clock): [string, Route][] {
  const writes = new Window(20, 60_000, now), limit = (id: number) => { const k = String(id), w = writes.wait(k); if (w) throw FAULT.tooMany(w); writes.hit(k); };
  return [
    ['GET save', async (c) => {
      const l = await c.login(), want = c.query.get('rev'), s = await helper.saveRead(l.accountId, want === null ? undefined : whole(want)), pack = /\bgzip\b/.test(String(c.req.headers['accept-encoding'] ?? ''));
      return new Answer({ raw: pack ? await deflate(s.bytes) : s.bytes, headers: { 'Content-Type': 'text/plain; charset=utf-8', ETag: `"${s.rev}"`, Vary: 'Accept-Encoding', ...(pack ? { 'Content-Encoding': 'gzip' } : {}) } });
    }],
    ['PUT save', async (c): Promise<ApiRoutes['PUT save']['out']> => {
      const l = await c.login(), base = whole(/^"(\d+)"$/.exec(c.req.headers['if-match'] ?? '')?.[1]), reason = REASONS.find((r) => r === (c.req.headers['x-save-reason'] ?? 'client')); if (!reason) throw FAULT.request(); limit(l.accountId);
      const r = await helper.savePut(l.accountId, base, reason, await envelope(c), c.device); c.note({ rev: r.rev }); return r;
    }],
    ['POST save/keep', async (c): Promise<ApiRoutes['POST save/keep']['out']> => { const l = await c.login(); limit(l.accountId); return helper.saveKeep(l.accountId, await envelope(c), c.device); }],
    ['GET saves', async (c): Promise<ApiRoutes['GET saves']['out']> => helper.saveList((await c.login()).accountId)],
    ['POST saves/restore', async (c): Promise<ApiRoutes['POST saves/restore']['out']> => { const l = await c.login(), b = await c.json<ApiRoutes['POST saves/restore']['in']>(); limit(l.accountId); return helper.saveRestore(l.accountId, whole(b.rev), whole(b.base), c.device, b.account === undefined ? undefined : String(b.account)); }],
    ['GET runs/unseen', async (c): Promise<ApiRoutes['GET runs/unseen']['out']> => helper.runUnseen((await c.login()).accountId)],
    ['POST runs/seen', async (c) => { const l = await c.login(), b = await c.json<ApiRoutes['POST runs/seen']['in']>(); if (!Array.isArray(b.runIds) || !b.runIds.every((x) => typeof x === 'string' && x.length <= 64)) throw FAULT.request(); await helper.runSeen(l.accountId, b.runIds); return undefined; }],
  ];
}
