import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { Accounts } from '../server/worker/accounts';
import { Db } from '../server/worker/db';
import { MIGRATIONS } from '../server/worker/migrations';
import { Saves } from '../server/worker/saves';
import { Social } from '../server/worker/social';
import { cleanup, envelope, folder, profile } from './server.kit';

afterEach(cleanup);
const bytes = (s: string) => new TextEncoder().encode(s);
/** Datenbank, wie die vorige Fassung sie anlegt */ const old = (path: string) => { const all = MIGRATIONS.splice(1); try { return new Db(path); } finally { MIGRATIONS.push(...all); } };
const parts = (d: Db, now?: () => number) => { const saves = new Saves(d, now); return { saves, accounts: new Accounts(d, saves, now), social: new Social(d, now) }; };

describe('Schema 2', () => {
  it('hebt eine Datenbank der vorigen Fassung samt Inhalt, und die vorige arbeitet danach weiter', () => {
    const p = join(folder(), 'x.db'), a = old(p), o = parts(a); expect(a.version).toBe(1); const mira = o.accounts.create('Mira', 'h1', 'r1'), nyx = o.accounts.create('Nyx', 'h2', 'r2'); o.accounts.login(mira, 'h1', 'token', 'Handy'); o.saves.put(mira, 0, 'client', bytes(envelope(profile('Mira', 'shade', 77))), 'Handy'); a.run("INSERT INTO rooms (code,data,until) VALUES ('ABCDEF','{}',9e15)"); const before = ['accounts', 'sessions', 'saves', 'rooms', 'meta'].map((t) => JSON.stringify(a.all(`SELECT * FROM ${t}`), (_k, v) => (v instanceof Uint8Array ? [...v] : v))); a.close();
    const b = new Db(p), n = parts(b); expect(b.version).toBe(MIGRATIONS.length); expect(MIGRATIONS.length).toBeGreaterThanOrEqual(2); expect(['accounts', 'sessions', 'saves', 'rooms', 'meta'].map((t) => JSON.stringify(b.all(`SELECT * FROM ${t}`), (_k, v) => (v instanceof Uint8Array ? [...v] : v)))).toEqual(before); expect(n.social.ask(mira, { name: 'nyx' })).toMatchObject({ ok: true }); expect(n.social.load(nyx).incoming[0]).toMatchObject({ name: 'Mira', hero: { classId: 'shade' } }); expect(n.social.ask(nyx, { name: 'MIRA' })).toMatchObject({ friends: true }); b.close();
    const all = MIGRATIONS.splice(1); try { const c = new Db(p), v = parts(c); expect(c.version).toBe(MIGRATIONS.length + all.length); expect(v.accounts.credentials({ name: 'mira' })!.id).toBe(mira); v.saves.put(mira, 1, 'client', bytes(envelope(profile('Mira', 'shade', 78))), 'Handy'); v.accounts.create('Neu', 'h', 'r'); v.accounts.remove(nyx, 'h2'); c.close(); } finally { MIGRATIONS.push(...all); }
    const d = new Db(p), z = parts(d); expect(z.social.load(mira).friends).toEqual([]); expect(z.saves.profile(mira).profile.resources.gold).toBe(78); expect(d.all('PRAGMA foreign_key_check')).toEqual([]); d.close(); const r = new DatabaseSync(p); expect(r.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' }); r.close();
  });
  it('nimmt beim Löschen eines Kontos alles davon mit, sonst nichts', () => {
    const d = new Db(':memory:'), { accounts, social } = parts(d), [a, b, c] = ['A', 'B', 'C'].map((n) => accounts.create(`Konto${n}`, 'h', 'r')) as [number, number, number], id = (n: number) => d.get<{ public_id: string }>('SELECT public_id FROM accounts WHERE id=?', n)!.public_id; for (const [x, y] of [[a, b], [b, c]] as const) { social.ask(x, { id: id(y) }); social.answer(y, id(x), true); social.say(x, id(y), 'hallo'); social.say(y, id(x), 'hallo'); } social.block(a, id(c), true); social.block(c, id(a), true); social.report(a, id(b), 'spam', []); social.report(b, id(a), 'spam', []); social.report(b, id(c), 'spam', []); social.mute('KontoA', 4); social.mute('KontoB', 4);
    accounts.remove(a, 'h'); const n = (t: string) => d.get<{ n: number }>(`SELECT count(*) n FROM ${t}`)!.n; expect(['friendships', 'messages', 'blocks', 'reports', 'mutes'].map(n)).toEqual([1, 2, 0, 1, 1]);
  });
  it('räumt täglich auf und schlägt dafür in Verzeichnissen nach', () => {
    let t = 1e12; const d = new Db(':memory:'), { accounts, social } = parts(d, () => t), a = accounts.create('Aa', 'h', 'r'), b = accounts.create('Bb', 'h', 'r'); social.mute('Aa', 1); expect(social.load(a).mutedUntil).toBe(t + 36e5); t += 36e5 + 1; expect(social.load(a).mutedUntil).toBe(0); social.sweep(); expect(d.get('SELECT 1 FROM mutes')).toBeUndefined(); social.seen(b); expect(d.get('SELECT last_seen_at t FROM accounts WHERE id=?', b)).toEqual({ t });
    for (const q of ['SELECT 1 FROM friendships WHERE a=1 OR b=1', 'SELECT 1 FROM messages WHERE a=1 AND b=2 AND id>5', 'DELETE FROM messages WHERE sent_at<=1', 'SELECT 1 FROM blocks WHERE other_id=1', 'SELECT count(*) FROM reports WHERE reporter_id=1 AND created_at>1']) expect(JSON.stringify(d.all(`EXPLAIN QUERY PLAN ${q}`))).not.toMatch(/SCAN (friendships|messages|blocks|reports)/);
  });
});
