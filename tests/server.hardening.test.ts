/** Befunde der Sicherheitsprüfung des Kontenteils: je Fund ein Ablauf gegen den echten Dienst und eine echte Datenbankdatei. */
import { afterEach, describe, expect, it } from 'vitest';
import { cpSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { ProfileSave } from '../src/contracts/meta';
import { prepareRestore, unpack } from '../server/worker/backup';
import { newProfile } from '../src/meta/profile';
import { setbacks } from '../src/meta/saving/compare';
import { envelope, PASSWORD, browser, cleanup, folder, profile, serve, site } from './server.kit';
afterEach(cleanup);
const join_ = async (s: { url: string }, name = 'Mira', o = {}) => { const b = browser(s.url, o); expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); return b; };
const enter = async (s: { url: string }, name = 'Mira', o = {}) => { const b = browser(s.url, o); expect((await b.json('POST', 'api/login', { name, password: PASSWORD })).status).toBe(200); return b; };

describe('Überlast durch einen Spielstand', () => {
  const crowd = (n: number): ProfileSave => ({ ...newProfile(), characters: Array.from({ length: n }, () => ({ classId: 'shade' })) as never });
  it('weist zehntausende Charaktere ab, bevor sie Rechenzeit kosten', async () => {
    const s = await serve(), b = await join_(s), big = gzipSync(envelope(crowd(25_000))), t = performance.now(); for (let i = 0; i < 3; i++) expect((await b.put(0, big, { 'content-encoding': 'gzip' })).body.error).toBe('save_invalid'); expect(performance.now() - t).toBeLessThan(2000); expect((await b.put(0, envelope(crowd(100)))).status).toBe(200);
  });
  it('vergleicht auch sehr lange Listen in kurzer Zeit', () => {
    const a = newProfile(), lore = Array.from({ length: 90_000 }, (_, i) => `x${i}`); a.story.lore = lore; const b = structuredClone(a), t = performance.now(); expect(setbacks(a, b)).toBe(0); b.story.lore.pop(); expect(setbacks(a, b)).toBe(1); expect(performance.now() - t).toBeLessThan(1000);
    const p = profile(), q = structuredClone(p); p.characters[0]!.level = 9; expect(setbacks(p, q)).toBe(1); q.characters = []; expect(setbacks(p, q)).toBe(0);
  });
});

describe('Zurückgespielte Sicherung', () => {
  it('vergibt keine Fassung zweimal und lässt abgemeldete Geräte draußen', async () => {
    const s = await serve(), phone = await join_(s); await phone.put(0, envelope(profile('Mira', 'guardian', 1))); const lost = await enter(s), token = lost.cookie, file = (await s.backup('taeglich')).file; await phone.json('POST', 'api/logout-all'); expect((await lost.json('GET', 'api/account')).status).toBe(401);
    for (const gold of [2, 3]) expect((await phone.put(gold - 1, envelope(profile('Mira', 'guardian', gold)))).status).toBe(200); await s.stop(); // Das Telefon kennt nun Fassung 3
    const home = folder(), db = join(home, 'daten', 'spiel.db'); cpSync(s.home, home, { recursive: true }); for (const e of ['-wal', '-shm']) expect(existsSync(db + e)).toBe(false); await unpack(file, db); prepareRestore(db); expect(readdirSync(join(home, 'daten'))).toEqual(['spiel.db']);
    const n = await serve({ home, web: site(join(folder(), 'web')) }); const old = browser(n.url); old.cookie = token; expect((await old.json('GET', 'api/account')).status).toBe(401); const other = await enter(n), again = await enter(n); expect((await other.json('GET', 'api/account')).body.saveRev).toBe(1);
    // Ein zweites Gerät spielt vom alten Stand aus weiter. Früher trug seine zweite Fassung wieder die Nummer 3, und das Telefon hätte sie still überschrieben
    const first = (await other.put(1, envelope(profile('Mira', 'guardian', 50)))).body.rev as number; expect(first).toBeGreaterThan(1e9); expect((await other.put(first, envelope(profile('Mira', 'guardian', 51)))).body.rev).toBe(first + 1);
    const late = await again.put(3, envelope(profile('Mira', 'guardian', 4))); expect(late.status).toBe(409); expect(late.body.server.rev).toBe(first + 1);
  });
});
