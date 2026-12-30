import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import { DEV_DOC_ID, DEV_DOC_KINDS, DEV_LIMITS, type DevDocKind, type DevInfo } from '../../src/contracts/dev';
import { isDesk } from '../auth/dev';
import { Gate } from '../auth/password';
import { FAULT } from '../fault';
import { Answer, type Ctx, type Route } from '../http';
import type { Helper } from '../worker/jobs';

const deflate = promisify(gzip), inflate = promisify(gunzip), /** entpackt höchstens so groß */ OPEN = 64_000_000;
/** Schnittstellen des Editors. Für alle anderen gibt es sie nicht: Die Antwort ist dieselbe wie bei einer unbekannten Adresse. */
export function devRoutes(helper: Helper, build: () => string): [string, Route][] {
  /** ein Dokument nach dem anderen: Der Dienst hat wenig Speicher */ const work = new Gate(1, 8, 4);
  /** Ohne Rolle auch kein Keks: Eine Adresse, die es nicht gibt, setzt oder löscht keinen. */
  const shut = (c: Ctx) => { c.res.removeHeader('Set-Cookie'); return FAULT.missing(); };
  const dev = async (c: Ctx): Promise<number> => { const l = await c.login().catch(() => { throw shut(c); }); if (!isDesk(c.device) || !(await helper.devIs(l.accountId))) throw shut(c); return l.accountId; };
  const id = (c: Ctx) => { const v = c.query.get('id') ?? ''; if (!DEV_DOC_ID.test(v)) throw FAULT.request(); return v; }, rev = (v: string | null) => { if (v === null || !/^\d{1,9}$/.test(v)) throw FAULT.request(); return Number(v); };
  return [
    ['GET dev', async (c): Promise<DevInfo> => { await dev(c); return { name: (await c.login()).name, limits: DEV_LIMITS, build: build() }; }],
    ['GET dev/docs', async (c) => { const a = await dev(c), of = c.query.get('id'); return of === null ? helper.devList(a) : helper.devRevs(a, id(c)); }],
    ['GET dev/doc', async (c) => {
      const a = await dev(c), d = await helper.devRead(a, id(c), c.query.has('rev') ? rev(c.query.get('rev')) : undefined), pack = /\bgzip\b/.test(String(c.req.headers['accept-encoding'] ?? ''));
      const raw = pack ? d.body : await inflate(d.body, { maxOutputLength: OPEN }); return new Answer({ raw, headers: { 'Content-Type': 'application/json; charset=utf-8', ETag: `"${d.rev}"`, Vary: 'Accept-Encoding', ...(pack ? { 'Content-Encoding': 'gzip' } : {}) } });
    }],
    /** Rumpf: JSON-Text, wahlweise gepackt; Name im Kopf X-Doc-Name (URL-kodiert), Grundfassung in If-Match */
    ['PUT dev/doc', async (c) => {
      const a = await dev(c), key = id(c), kind = DEV_DOC_KINDS.find((k): k is DevDocKind => k === c.query.get('kind')), base = rev(/^"(\d+)"$/.exec(c.req.headers['if-match'] ?? '')?.[1] ?? null); if (!kind) throw FAULT.request();
      let name = ''; try { name = decodeURIComponent(String(c.req.headers['x-doc-name'] ?? '')).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').trim().slice(0, DEV_LIMITS.nameMax); } catch { throw FAULT.request(); } if (!name) throw FAULT.request();
      return work.run(String(a), async () => {
        const zipped = c.req.headers['content-encoding']?.toLowerCase() === 'gzip', body = await c.body(zipped ? DEV_LIMITS.docBytes : DEV_LIMITS.docBytes * 2); let text: Buffer; try { text = zipped ? await inflate(body, { maxOutputLength: OPEN }) : body; JSON.parse(text.toString('utf8')); } catch { throw FAULT.request(); }
        const packed = zipped ? body : await deflate(text); if (packed.length > DEV_LIMITS.docBytes) throw FAULT.large(); return helper.devPut(a, key, base, kind, name, packed);
      });
    }],
    /** Der echte Spielstand, nur zum Lesen: Der Editor arbeitet immer mit einer Kopie. Einen Weg zurück gibt es nicht. */
    ['GET dev/saves', async (c) => helper.saveList(await dev(c))],
    ['GET dev/save', async (c) => { const a = await dev(c), s = await helper.saveRead(a, c.query.has('rev') ? rev(c.query.get('rev')) : undefined), pack = /\bgzip\b/.test(String(c.req.headers['accept-encoding'] ?? '')); return new Answer({ raw: pack ? await deflate(s.bytes) : s.bytes, headers: { 'Content-Type': 'text/plain; charset=utf-8', ETag: `"${s.rev}"`, Vary: 'Accept-Encoding', ...(pack ? { 'Content-Encoding': 'gzip' } : {}) } }); }],
    ['DELETE dev/doc', async (c) => { await helper.devDrop(await dev(c), id(c)); return undefined; }],
  ];
}
