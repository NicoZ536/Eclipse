import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { RELEASE_LIMITS, SHA } from '../../src/contracts/release';
import { inspectFile } from '../../src/pack/release/files';
import { isDesk } from '../auth/dev';
import { Gate } from '../auth/password';
import { type Clock, Window } from '../auth/throttle';
import { FAULT } from '../fault';
import type { Ctx, Route } from '../http';
import type { ReleaseService } from '../release/service';
import type { Login } from '../worker/accounts';
import type { Helper } from '../worker/jobs';
import type { Prover } from './account';

/** Ein Stück einer Übertragung: klein genug für die Vorgaben üblicher Webserver, und der Dienst hält nie mehr davon im Speicher. */ export const PART = 900_000;
const plain = (v: unknown, most: number) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, most) : '');
/** Schnittstellen zum Veröffentlichen. Alle verlangen die Entwicklerrolle am Rechner; für alle anderen gibt es sie nicht. Was andere Spieler erreicht, verlangt zusätzlich das Passwort. */
export function releaseRoutes(d: { helper: Helper; releases(): ReleaseService; prover: Prover; /** Ordner der Dateien */ dir: string; now?: Clock }): [string, Route][] {
  const { helper, dir } = d, /** ein Stück nach dem anderen */ work = new Gate(1, 8, 4), /** Einreichen kostet eine Prüfung */ submits = new Window(20, 36e5, d.now), changes = new Window(30, 36e5, d.now), counted = (w: Window, l: Login) => { const k = String(l.accountId), s = w.wait(k); if (s) throw FAULT.tooMany(s); w.hit(k); };
  const shut = (c: Ctx) => { c.res.removeHeader('Set-Cookie'); return FAULT.missing(); }, dev = async (c: Ctx): Promise<Login> => { const l = await c.login().catch(() => { throw shut(c); }); if (!isDesk(c.device) || !(await helper.devIs(l.accountId))) throw shut(c); return l; };
  const num = (v: unknown) => { const n = typeof v === 'string' && /^\d{1,12}$/.test(v) ? Number(v) : v; if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw FAULT.request(); return n; }, sha = (v: unknown) => { if (typeof v !== 'string' || !SHA.test(v)) throw FAULT.request(); return v; };
  const lines = (v: unknown) => { if (!Array.isArray(v) || v.length > RELEASE_LIMITS.lines) throw FAULT.request(); return v.map((x) => plain(x, RELEASE_LIMITS.line)).filter(Boolean); }, spare = (s: string) => join(dir, `.neu-${s}`);
  /** Erst die Rolle, dann das Passwort: Wer die Rolle nicht hat, erfährt nicht, dass hier eines gefragt wäre. */ const sure = async (c: Ctx, password: unknown) => { const l = await dev(c); counted(changes, l); await d.prover.own(c, password); return l; };
  return [
    ['GET dev/release', async (c) => { await dev(c); return d.releases().overview(); }],
    ['GET dev/release/content', async (c) => { await dev(c); return helper.relContent(num(c.query.get('id'))); }],
    ['POST dev/release/missing', async (c) => { await dev(c); const b = await c.json<{ shas?: unknown }>(); if (!Array.isArray(b.shas) || b.shas.length > 100) throw FAULT.request(); return { missing: await helper.relMissing(b.shas.map(sha)) }; }],
    /**
     * Ein Stück einer Datei oder eines Entwurfs. `at` muss dort anschließen, wo die Übertragung steht; die Antwort nennt die Stelle, auch nach einem Abbruch. Mit dem letzten Stück wird
     * die Prüfsumme verglichen und die Art am Inhalt erkannt: Name und Angaben des Absenders zählen nicht.
     */
    ['PUT dev/release/part', async (c) => {
      const l = await dev(c), s = sha(c.query.get('sha')), at = num(c.query.get('at')), size = num(c.query.get('size')), draft = c.query.get('kind') === 'draft'; if (!size || at >= size) throw FAULT.request(); if (size > (draft ? RELEASE_LIMITS.packed : RELEASE_LIMITS.file)) throw FAULT.large();
      return work.run(String(l.accountId), async () => {
        const body = await c.body(PART), tmp = spare(s); mkdirSync(dir, { recursive: true, mode: 0o700 }); if (!draft && !at) { if (!(await helper.relMissing([s])).length) return { next: size, done: true }; if (!(await helper.relRoom(size))) throw FAULT.says(`Auf dem Server ist kein Platz mehr für Dateien (höchstens ${RELEASE_LIMITS.store / 1e6} MB). Lösche ältere Fassungen.`, 413); }
        const have = existsSync(tmp) ? statSync(tmp).size : 0; if (at && at !== have) return { next: have, done: false }; if (!body.length || at + body.length > size) throw FAULT.request(); await pipeline([body], createWriteStream(tmp, { flags: at ? 'a' : 'w', mode: 0o600 })); const next = at + body.length; if (next < size) return { next, done: false };
        const hash = createHash('sha256'); await pipeline(createReadStream(tmp), hash); if (hash.digest('hex') !== s) { rmSync(tmp, { force: true }); throw FAULT.says('Die Datei kam beschädigt an. Versuche es noch einmal.', 400); } if (draft) return { next, done: true };
        const seen = inspectFile(await readFile(tmp)); if ('why' in seen) { rmSync(tmp, { force: true }); throw FAULT.says(`Die Datei ${seen.why}.`, 422); } await helper.relAdd(s, seen.type, size, tmp); return { next, done: true, type: seen.type };
      });
    }],
    /** Entwurf einreichen; er wird im Hintergrund geprüft */
    ['POST dev/release', async (c) => {
      const l = await dev(c), b = await c.json<{ sha?: unknown; name?: unknown; lines?: unknown }>(), s = sha(b.sha), text = lines(b.lines ?? []), name = plain(b.name, RELEASE_LIMITS.name) || 'Ohne Namen', tmp = spare(s); if (!existsSync(tmp) || statSync(tmp).size > RELEASE_LIMITS.packed) throw FAULT.request(); counted(submits, l);
      const id = await helper.relCreate(l.name, name, text, await readFile(tmp)); rmSync(tmp, { force: true }); d.releases().submitted(id); c.note({ fassung: id }); return { id };
    }],
    ['POST dev/release/text', async (c) => { await dev(c); const b = await c.json<{ id?: unknown; name?: unknown; lines?: unknown }>(); await helper.relRename(num(b.id), plain(b.name, RELEASE_LIMITS.name) || 'Ohne Namen', lines(b.lines)); return undefined; }],
    ['DELETE dev/release', async (c) => { const l = await dev(c), id = num(c.query.get('id')); await helper.relRemove(id); await helper.relNote(l.name, 'gelöscht', id); return undefined; }],
    // ---- Testfassung
    ['POST dev/release/probe', async (c) => { const l = await dev(c), b = await c.json<{ id?: unknown }>(); counted(changes, l); await d.releases().setProbe(b.id === null ? null : num(b.id), l.name); return undefined; }],
    ['POST dev/release/guest', async (c) => { const l = await dev(c); counted(changes, l); return d.releases().invite(l.name); }],
    ['POST dev/release/copy', async (c) => ({ copied: await d.releases().copySave(await dev(c)) })],
    // ---- Erreicht alle: nur mit Passwort
    ['POST dev/release/publish', async (c) => { const b = await c.json<{ id?: unknown; password?: unknown; at?: unknown }>(), l = await sure(c, b.password), id = num(b.id); if (b.at === undefined || b.at === null) await d.releases().publish(id, l.name); else await d.releases().schedule(id, num(b.at), l.name); c.note({ fassung: id }); return undefined; }],
    ['POST dev/release/back', async (c) => { const b = await c.json<{ password?: unknown }>(), l = await sure(c, b.password); await d.releases().back(l.name); return undefined; }],
    ['DELETE dev/release/plan', async (c) => { const l = await dev(c); await d.releases().unschedule(l.name); return undefined; }],
  ];
}
