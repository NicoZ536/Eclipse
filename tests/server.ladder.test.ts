/** Bestenliste der Kette des Tages: Es zählt nur, was der Server selbst gerechnet hat, und nach außen geht nur der Spielname. */
import { describe, expect, it } from 'vitest';
import { daySeed, FASTEST } from '../src/data/chain';
import { Db } from '../server/worker/db';
import { KEEP_DAYS, Ladder, LADDER_STEP, type Begun } from '../server/worker/ladder';
import { MIGRATIONS } from '../server/worker/migrations';

const DAY = '2026-12-24', T = Date.UTC(2026, 11, 24, 20);
function setup() {
  const db = new Db(':memory:'); if (!db.get("SELECT 1 FROM sqlite_master WHERE name='climbs'")) db.raw.exec(LADDER_STEP); let now = T; const ladder = new Ladder(db, () => now);
  const ids = ['Mira', 'Jon', 'Ada', 'Bo'].map((n) => db.run('INSERT INTO accounts (public_id,name,name_key,pw_hash,recovery_hash,created_at,pw_changed_at,last_seen_at) VALUES (?,?,?,?,?,?,?,?)', `p-${n}`, n, n.toLowerCase(), 'geheim', 'geheim', 1, 1, 1).id);
  const play = (id: string, who: number[], height: number, time: number, o: Partial<Begun> & { day?: string } = {}) => { const day = o.day ?? DAY, b: Begun = { id, region: 'skychain', difficulty: 'wanderer', seed: daySeed(day), startedAt: T - 3600_000, ...o }; return who.map((k) => ladder.enter(b, ids[k]!, { time, climb: { height, day, burdens: [], rest: true, smiths: 0 } })); };
  return { db, ladder, ids, play, at: (t: number) => { now = t; } };
}
describe('Bestenliste', () => {
  it('ordnet nach Höhe, dann Zeit, und führt jede Gruppe nur einmal', () => {
    const { ladder, play, ids } = setup(); play('a', [0, 1], 12, 900); play('b', [0, 1], 15, 1200); play('c', [2], 15, 1100); play('d', [2], 6, 500); play('d', [2, 3, 0], 20, 2000); play('b', [0, 1], 9, 9000);
    /* Ada ging im Lauf d schon nach 6 Gliedern */ expect(ladder.top(DAY, { me: ids[1] })).toEqual([{ place: 1, names: ['Bo', 'Mira'], height: 20, seconds: 2000, own: false }, { place: 2, names: ['Ada'], height: 15, seconds: 1100, own: false }, { place: 3, names: ['Jon', 'Mira'], height: 15, seconds: 1200, own: true }]);
    expect(ladder.top(DAY, { size: 1 }).map((r) => r.names)).toEqual([['Ada']]); expect(ladder.top(DAY, { limit: 1 })).toHaveLength(1); expect(ladder.top('2026-12-23')).toEqual([]); expect(ladder.top("x' OR 1=1 --")).toEqual([]);
  });
  it('lehnt ab, was nicht zusammenpasst', () => {
    const { ladder, play } = setup(); for (const [k, o] of Object.entries({ region: { region: 'woods' }, grad: { difficulty: 'eclipse' }, saat: { seed: 7 }, gestern: { startedAt: T - 40 * 3600_000 }, tag: { day: '2026-12-25' }, umgezogen: { id: 's-0a1b' }, nachgekommen: { id: 'abc.2' } })) expect(play(k, [0], 9, 900, o), k).toEqual([false]);
    expect(play('null', [0], 0, 900)).toEqual([false]); expect(play('halb', [0], 7.5, 900)).toEqual([false]); expect(play('blitz', [0], 50, 50 * FASTEST - 1)).toEqual([false]); expect(ladder.top(DAY)).toEqual([]);
  });
  it('gibt nur Namen heraus, vergisst gelöschte Konten und alte Tage', () => {
    const { db, ladder, play, ids, at } = setup(); play('a', [0, 1], 12, 900); play('b', [2], 8, 700); expect(Object.keys(ladder.top(DAY)[0]!).sort()).toEqual(['height', 'names', 'own', 'place', 'seconds']); expect(JSON.stringify(ladder.top(DAY))).not.toMatch(/p-|geheim/);
    db.run('DELETE FROM accounts WHERE id=?', ids[2]); expect(ladder.top(DAY).map((r) => r.names)).toEqual([['Jon', 'Mira']]); at(T + KEEP_DAYS * 86_400_000); expect(ladder.prune()).toBe(0); at(T + (KEEP_DAYS + 1) * 86_400_000); expect(ladder.prune()).toBe(2); expect(ladder.top(DAY)).toEqual([]);
  });
  it('der Schritt ergänzt nur: Bestehende Tabellen bleiben, wie sie sind', () => { expect(LADDER_STEP).not.toMatch(/ALTER|DROP|UPDATE|DELETE FROM/); const db = new Db(':memory:'), names = () => db.all<{ name: string; sql: string }>("SELECT name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name"), before = names(); if (!MIGRATIONS.includes(LADDER_STEP)) db.raw.exec(LADDER_STEP); const after = names(); for (const t of before) expect(after).toContainEqual(t); });
});
