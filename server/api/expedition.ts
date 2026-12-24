import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import type { ApiRoutes } from '../../src/contracts/net';
import { readHandover } from '../../src/sim/world/handover';
import { Gate, Slots } from '../auth/password';
import { type Clock, Window } from '../auth/throttle';
import { FAULT, Fault } from '../fault';
import type { Ctx, Route } from '../http';
import type { Expedition, Tickets, Traveler } from '../social/ports';
import type { Handover } from '../../src/contracts/social';
import { tooComplex } from '../worker/saves';

const inflate = promisify(gunzip), /** gepackt wie entpackt */ BYTES = 256_000, /** Eine lange Mission hat einige tausend Werte */ MOST = { values: 60_000, keys: 2000 }, ID = /^[\w:.-]{1,64}$/;
/** Was die Aufrufe von den Missionen brauchen (server/rooms/Expeditions.ts) */
export interface Adopter { adopt(owner: Traveler, others: Traveler[], h: Handover): Promise<Expedition | string>; knows(accountId: string, openRun: string): Promise<string | null> }

async function handover(c: Ctx, raw: Buffer): Promise<Handover> {
  const how = c.req.headers['content-encoding']?.toLowerCase(); let b = raw; if (how && how !== 'identity' && how !== 'gzip') throw FAULT.request();
  if (how === 'gzip') try { b = await inflate(raw, { maxOutputLength: BYTES }); } catch (e) { throw (e as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE' ? FAULT.large() : FAULT.request(); }
  const text = b.toString('utf8'); if (tooComplex(text, MOST)) throw FAULT.request(); let v: unknown; try { v = JSON.parse(text); } catch { throw FAULT.request(); } const h = readHandover(v); if (!h) throw FAULT.request(); return h;
}

export function expeditionRoutes(tickets: Tickets, missions: Adopter, now?: Clock): [string, Route][] {
  const counted = (w: Window) => (id: string) => { const s = w.wait(id); if (s) throw FAULT.tooMany(s); w.hit(id); }, limit = counted(new Window(10, 60_000, now)), limitRead = counted(new Window(60, 60_000, now));
  const held = new Slots(20, 2), work = new Gate(2, 20, 2), /** Übernahmen, die gerade laufen: Eine Frage danach wartet, sonst hieße es „unbekannt“ und der Browser rechnete auch ab */ busy = new Map<string, Promise<unknown>>();
  return [
    ['POST expedition', async (c): Promise<ApiRoutes['POST expedition']['out']> => {
      const id = String((await c.login()).accountId); limit(id); const free = held.take(id);
      try {
        const h = await handover(c, await c.body(BYTES)), key = `${id}\n${h.openRun}`; await busy.get(key);
        // Ging nur die Antwort verloren, fragt der Browser noch einmal: Dann läuft die Mission hier schon.
        const have = await missions.knows(id, h.openRun); if (have) return { runId: have };
        if (busy.has(key)) throw FAULT.busy(); const t = tickets.take(h.ticket, id); if (!t) throw new Fault(409, 'not_found', 'Diese Einladung gilt nicht mehr. Du spielst einfach weiter.');
        const job = work.run(id, () => missions.adopt(t.owner, t.others, h)).catch((e: unknown) => { tickets.failed(h.ticket); throw e; }), quiet = job.catch(() => {}); busy.set(key, quiet);
        try { const r = await job; if (typeof r === 'string') { tickets.failed(h.ticket); throw new Fault(409, 'busy', r); } c.note({ mission: r.id }); return { runId: r.id }; } finally { busy.delete(key); }
      } finally { free(); }
    }],
    ['GET expedition', async (c): Promise<ApiRoutes['GET expedition']['out']> => {
      const id = String((await c.login()).accountId), run = c.query.get('run') ?? ''; if (!ID.test(run)) throw FAULT.request(); limitRead(id); await busy.get(`${id}\n${run}`); const known = await missions.knows(id, run); return known ? { known: true, runId: known } : { known: false };
    }],
  ];
}
