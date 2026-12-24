import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { newCharacter, newProfile } from '../src/meta/profile';
import { contentSum } from '../src/meta/saving/compare';
import { repairProfile } from '../src/meta/saving/repair';

const run = (o: object = {}) => ({ id: 'lauf-1', characterId: 'x', savedAt: 5, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 7, time: 3, cleared: [1], secrets: 0, loot: { xp: 9, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }, ...o });
const load = (o: { openRun?: object; settings?: object }) => { const p = newProfile(), c = newCharacter('Mira', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; return repairProfile(JSON.parse(JSON.stringify({ ...p, ...(o.openRun ? { openRun: o.openRun } : {}), settings: { ...p.settings, ...o.settings } }))).profile; };

describe('Zusammenspiel im Spielstand', () => {
  it('behält das Ticket eines übergebenen Laufs und verwirft Unsinn an seiner Stelle', () => { expect(load({ openRun: run({ handed: 'abc' }) }).openRun!.handed).toBe('abc'); for (const bad of [7, '', 'x'.repeat(500), {}]) { const r = load({ openRun: run({ handed: bad }) }).openRun!; expect(r.handed).toBeUndefined(); expect(r.loot.xp).toBe(9); } });
  it('behält den früheren ungeklärten Lauf, aber nur einen und nur mit Ticket', () => { const e = run({ id: 'lauf-0', handed: 't0', earlier: run({ id: 'lauf-x', handed: 'tx' }) }), r = load({ openRun: run({ earlier: e }) }).openRun!; expect(r.earlier).toMatchObject({ id: 'lauf-0', handed: 't0' }); expect(r.earlier!.earlier).toBeUndefined(); expect(load({ openRun: run({ earlier: run({ id: 'lauf-0' }) }) }).openRun!.earlier).toBeUndefined(); expect(load({ openRun: run({ earlier: 'kaputt' }) }).openRun!.id).toBe('lauf-1'); });
  it('ein offener Lauf gilt nie als eigener Unterschied zwischen zwei Ständen', () => { const p = load({}); expect(contentSum({ ...p, openRun: run({ handed: 'a' }) })).toBe(contentSum(p)); });
  it('behält die Wahl, andere zu zeigen und zu schreiben; anderes als Ja oder Nein zählt nicht', () => { expect(load({ settings: { showOthers: false, chat: false } }).settings).toMatchObject({ showOthers: false, chat: false }); const s = load({ settings: { showOthers: 'nein', chat: 3 } }).settings; expect([s.showOthers ?? true, s.chat ?? true]).toEqual([true, true]); });
});
