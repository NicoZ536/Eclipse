/** Befunde der Sicherheitsprüfung des Kontenteils: je Fund ein Ablauf gegen den echten Dienst und eine echte Datenbankdatei. */
import { afterEach, describe, expect, it } from 'vitest';
import { cpSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';
import type { ProfileSave } from '../src/contracts/meta';
import type { RunShare } from '../server/ports';
import { Db } from '../server/worker/db';
import { threadHelper } from '../server/worker/helper';
import { createJobs } from '../server/worker/jobs';
import { prepareRestore, unpack } from '../server/worker/backup';
import { newProfile } from '../src/meta/profile';
import { setbacks } from '../src/meta/saving/compare';
import { tooComplex } from '../server/worker/saves';
import { checksum } from '../src/meta/saving/envelope';
import { hero, item, loot } from './meta.helpers';
import { envelope, PASSWORD, browser, cleanup, folder, profile, serve, site } from './server.kit';
afterEach(cleanup);
const join_ = async (s: { url: string }, name = 'Mira', o = {}) => { const b = browser(s.url, o); expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); return b; };
const enter = async (s: { url: string }, name = 'Mira', o = {}) => { const b = browser(s.url, o); expect((await b.json('POST', 'api/login', { name, password: PASSWORD })).status).toBe(200); return b; };

describe('Überlast durch einen Spielstand', () => {
  const crowd = (n: number): ProfileSave => ({ ...newProfile(), characters: Array.from({ length: n }, () => ({ classId: 'shade' })) as never });
  it('weist zehntausende Charaktere ab, bevor sie Rechenzeit kosten', async () => {
    const s = await serve(), b = await join_(s), big = gzipSync(envelope(crowd(25_000))), t = performance.now(); for (let i = 0; i < 3; i++) expect((await b.put(0, big, { 'content-encoding': 'gzip' })).body.error).toBe('save_invalid'); expect(performance.now() - t).toBeLessThan(2000); expect((await b.put(0, envelope(crowd(100)))).status).toBe(200);
  });
  it('weist Inhalte ab, die beim Aufbauen den Speicher sprengen, und nimmt echte Stände jeder Größe', async () => {
    const s = await serve(), b = await join_(s), pack = (data: string, more = '') => gzipSync(JSON.stringify({ ...JSON.parse(envelope(newProfile())), checksum: checksum(data), data }).replace(/^{/, `{${more}`)), send = async (z: Uint8Array) => { const r = await b.put(0, z, { 'content-encoding': 'gzip' }); return [r.status, r.body.error]; }, many = (one: string) => `[${Array(Math.floor(700_000 / JSON.stringify(one).length)).fill(one).join(',')}]`, inside = (x: string) => `{"resources":{},"characters":[],"x":${x}}`;
    for (const one of ['{"320":1}', '{"\\u0033\\u0032\\u0030":1}', '{"320" :1}']) { const z = pack(inside(many(one))); expect(z.length).toBeLessThan(5000); expect(await send(z), one).toEqual([422, 'save_invalid']); }
    expect(await send(pack(inside('{}'), `"mehr":${many('{"320":1}')},`))).toEqual([422, 'save_invalid']); expect(await send(pack(inside(`[${'[],'.repeat(200_000)}0]`)))).toEqual([422, 'save_invalid']); for (const version of [0.5, -1]) expect(await send(gzipSync(JSON.stringify({ ...JSON.parse(envelope(profile())), version })))).toEqual([422, 'save_invalid']);
    const p = hero({ level: 30, rich: true, hub: 3 }).p, one = p.characters[0]!; for (let i = 0; i < 100; i++) one.inventory.push(item({ rarity: 'legendary' })); p.characters = Array.from({ length: 8 }, (_, i) => ({ ...structuredClone(one), id: `h${i}`, name: 'Zahl 12: {[,' })); expect(tooComplex(JSON.stringify(p), { values: 80_000, keys: 0 })).toBe(false); expect((await b.put(0, envelope(p))).status).toBe(200);
  });
  it('vergleicht auch sehr lange Listen in kurzer Zeit', () => {
    const a = newProfile(), lore = Array.from({ length: 90_000 }, (_, i) => `x${i}`); a.story.lore = lore; const b = structuredClone(a), t = performance.now(); expect(setbacks(a, b)).toBe(0); b.story.lore.pop(); expect(setbacks(a, b)).toBe(1); expect(performance.now() - t).toBeLessThan(1000);
    const p = profile(), q = structuredClone(p); p.characters[0]!.level = 9; expect(setbacks(p, q)).toBe(1); q.characters = []; expect(setbacks(p, q)).toBe(0);
  });
});

describe('Platz je Konto', () => {
  it('begrenzt unpackbare Stände, behält aber den aktuellen und die Wahl des Spielers', () => {
    let t = Date.now(); const dir = folder(), db = join(dir, 'daten', 'spiel.db'), j = createJobs({ db, backups: join(dir, 's'), backupDays: 1, now: () => t }), id = j.create('Mira', 'x', 'y'); let rev = 0;
    const put = (p: ProfileSave, why: 'client' | 'adopt' = 'client') => { rev = j.savePut(id, rev, why, Buffer.from(envelope(p)), 'T').rev; t += 40 * 60_000; }, noise = () => ({ ...profile(), fremd: randomBytes(600_000).toString('base64') }) as ProfileSave;
    put(profile('Wahl', 'shade', 7)); put(noise(), 'adopt'); for (let i = 0; i < 40; i++) put(noise()); const d = new Db(db); expect(d.get<{ n: number }>('SELECT sum(length(envelope)) n FROM saves')!.n).toBeLessThanOrEqual(4_000_000); d.close();
    const l = j.saveList(id); expect(l[0]).toMatchObject({ rev, current: true }); expect(l.some((v) => v.characters[0]?.name === 'Wahl')).toBe(true); expect(j.saveRead(id).rev).toBe(rev);
  }, 30_000);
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

describe('Gescheiterte Buchung', () => {
  const share = (outcome: RunShare['outcome'], gold: number, xp = 500): RunShare => ({ run: { time: 700, cleared: [1, 2, 3], secrets: 1 }, loot: loot({ xp, kills: 12, resources: { gold } }), story: [], outcome });
  const table = () => {
    const dir = folder(), db = join(dir, 'daten', 'spiel.db'), j = createJobs({ db, backups: join(dir, 's'), backupDays: 1 }), p = profile(), id = j.create('Mira', 'x', 'y'); j.savePut(id, 0, 'client', Buffer.from(envelope(p)), 'T');
    const start = (run: string) => j.runOpen({ id: run, region: 'woods', difficulty: 'wanderer', seed: 5, players: [{ accountId: id, characterId: p.characters[0]!.id }] });
    /** Lässt eine Buchung scheitern: Der Stand stammt solange aus einer neueren Fassung */
    const fails = (work: () => void) => { const d = new Db(db), good = envelope(p); d.run('UPDATE saves SET envelope=?', gzipSync(JSON.stringify({ ...JSON.parse(good), version: 99 }))); expect(work).toThrow(); d.run('UPDATE saves SET envelope=?', gzipSync(good)); d.close(); }; return { j, id, p, start, fails };
  };
  /** Was dieselbe Buchung ohne Störung ergibt, samt Belohnung für erreichte Ziele */
  const plain = (outcome: RunShare['outcome']) => { const { j, id, start } = table(); start('l'); j.runBook('l', id, share(outcome, 300)); return j.profile(id).profile.resources.gold; };
  it('holt den vollen Endstand nach, mit und ohne Zwischenstand, und nur einmal', () => {
    for (const early of [false, true]) for (const outcome of ['victory', 'left'] as const) {
      const gold = plain(outcome), { j, id, start, fails } = table(); start('l'); if (early) j.runCheckpoint('l', [{ accountId: id, share: share('disconnected', 10) }]); fails(() => j.runBook('l', id, share(outcome, 300))); j.runCheckpoint('l', [{ accountId: id, share: share('disconnected', 10) }]); // ein verspäteter Zwischenstand ersetzt ihn nicht
      expect(j.runRecover()).toEqual({ booked: 1, failed: 0 }); expect(j.profile(id).profile.resources.gold).toBe(gold); expect(j.runUnseen(id).map((r) => r.summary.victory)).toEqual([outcome === 'victory']); expect(j.runRecover()).toEqual({ booked: 0, failed: 0 }); expect(j.profile(id).profile.resources.gold).toBe(gold);
    }
  });
  it('bucht im laufenden Dienst nach, bevor der Browser seine Fassung erfährt, und lässt gespielte Läufe in Ruhe', () => {
    const { j, id, p, start, fails } = table(); start('l'); fails(() => j.runBook('l', id, share('victory', 300))); start('jetzt'); j.runCheckpoint('jetzt', [{ accountId: id, share: share('disconnected', 7) }]);
    expect(j.savePut(id, 1, 'client', Buffer.from(envelope(p)), 'T')).toEqual({ rev: 2 }); expect(j.info(id)).toMatchObject({ saveRev: 3, unseenRuns: 1 }); expect(j.info(id).saveRev).toBe(3); expect(j.savePut(id, 3, 'client', Buffer.from(envelope(j.profile(id).profile)), 'T')).toEqual({ rev: 4 });
    const before = j.profile(id).profile.resources.gold; expect(before).toBe(plain('victory')); j.runBook('jetzt', id, share('left', 300)); expect(j.profile(id).profile.resources.gold - before).toBe(135); // 45 % von 300, die Ziele sind schon belohnt
  });
  it('nimmt aus unbrauchbaren Zahlen keinen Schaden', () => {
    const { j, id, start } = table(), p = profile(), c = p.characters[0]!; c.id = j.profile(id).profile.characters[0]!.id; c.level = 30; c.xp = 77; c.stats.kills = 500; j.savePut(id, 1, 'client', Buffer.from(envelope(p)), 'T');
    start('l'); const bad = share('left', Number.NaN, Number.POSITIVE_INFINITY); bad.loot.kills = Number.NaN; j.runBook('l', id, bad); const d = j.profile(id).profile.characters[0]!; expect([d.xp, d.stats.kills]).toEqual([77, 500]);
  });
});

describe('Helferfaden', () => {
  it('lehnt nach seinem Ende alles sofort ab und lässt sich trotzdem schließen', async () => {
    const file = join(folder(), 'faden.mjs'); writeFileSync(file, "import { parentPort } from 'node:worker_threads'; parentPort.on('message', () => process.exit(3)); parentPort.postMessage({ id: 0, ok: true });"); let lost = 0; const h = await threadHelper(pathToFileURL(file), { db: '', backups: '', backupDays: 1 }, () => { lost++; });
    await expect(h.stats()).rejects.toThrow(/beendet/); expect(lost).toBe(1); await expect(h.taken('Mira')).rejects.toThrow(/beendet/); await h.close();
  });
});

describe('Fremde sperren niemanden aus', () => {
  const wrong = (s: { url: string }, ip: string, name = 'Mira') => browser(s.url, { ip }).json('POST', 'api/login', { name, password: 'falsch-falsch' });
  it('lässt den Besitzer hinein, während jemand anders seinen Namen durchprobiert', async () => {
    const s = await serve(); await join_(s, 'Mira', { ip: '10.4.0.1' }); let turned = 0; for (let i = 0; i < 8; i++) if ((await wrong(s, '10.4.9.9')).status === 429) turned++; expect(turned).toBe(3);
    await enter(s, 'Mira', { ip: '10.4.0.1' }); await enter(s, 'Mira', { ip: '10.4.0.2' }); expect((await browser(s.url, { ip: '10.4.9.9' }).json('POST', 'api/login', { name: 'Mira', password: PASSWORD })).status).toBe(429);
  }, 20_000);
  it('bremst Raten von vielen Anschlüssen, ohne den gewohnten Anschluss des Besitzers zu sperren', async () => {
    const s = await serve(); await join_(s, 'Mira', { ip: '10.5.0.1' }); for (let i = 0; i < 60; i++) expect((await wrong(s, `10.5.1.${i}`)).status).toBe(401); for (const name of ['Mira', 'mIRA']) { const r = await wrong(s, '10.5.2.1', name); expect(r.status).toBe(429); expect(r.body.message).toContain('Wiederherstellungscode'); }
    await enter(s, 'Mira', { ip: '10.5.0.1' }); s.clock.ahead = 2 * 36e5; expect((await wrong(s, '10.5.2.2')).status).toBe(401);
  }, 60_000);
  it('zählt Passwortabfragen eines angemeldeten Geräts getrennt', async () => {
    const s = await serve(), b = await join_(s, 'Mira', { ip: '10.6.0.1' }); for (let i = 0; i < 6; i++) await wrong(s, '10.6.0.1'); expect((await b.json('POST', 'api/password', { current: PASSWORD, next: 'ein-neues-wort' })).status).toBe(204);
    for (let i = 0; i < 6; i++) for (const name of ['KONTO 1', 'konto 1']) await wrong(s, `10.6.1.${i % 2}`, name); expect((await b.json('POST', 'api/password', { current: 'ein-neues-wort', next: 'ein-neues-wort' })).status).toBe(204);
    for (let i = 0; i < 5; i++) expect((await b.json('POST', 'api/password', { current: 'falsch-falsch', next: 'noch-ein-wort' })).status).toBe(401); expect((await b.json('POST', 'api/password', { current: 'ein-neues-wort', next: 'noch-ein-wort' })).status).toBe(429);
  }, 20_000);
  it('nimmt den richtigen Wiederherstellungscode auch nach vielen fremden Fehlversuchen', async () => {
    const s = await serve(), b = browser(s.url), code = (await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD })).body.recoveryCode as string, guess = (ip: string, name = 'Mira') => browser(s.url, { ip }).json('POST', 'api/recover', { name, code: 'AAAAA-AAAAA-AAAAA-AAAAA', password: 'ein-neues-wort' });
    for (let i = 0; i < 20; i++) expect((await guess(`10.7.0.${i}`)).status).toBe(401); const known = await guess('10.7.1.1'), ghost = await guess('10.7.1.2', 'Niemand'); expect([known.status, known.body]).toEqual([ghost.status, ghost.body]);
    expect((await browser(s.url).json('POST', 'api/recover', { name: 'Mira', code, password: 'ein-neues-wort' })).status).toBe(200); const last = []; for (let i = 0; i < 11; i++) last.push((await guess('10.7.2.2')).status); expect(last.at(-1)).toBe(429);
  }, 20_000);
});
