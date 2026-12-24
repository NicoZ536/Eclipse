/** Zurück auf Fassung 42: Sie streicht, was sie nicht kennt. Die Ablage (saving/shelf.ts) bringt es mit der nächsten Fassung zurück, ohne etwas zu verdoppeln. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { ItemInstance, ProfileSave } from '../src/contracts/meta';
import { BOSS_IDS, EXPEDITION_REGIONS, RESOURCE_IDS } from '../src/contracts/ids';
import { SPECIALS } from '../src/data/specials';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { newCharacter, newProfile } from '../src/meta/profile';
import { restoreRaw } from '../src/meta/saving/envelope';
import { stampFormat } from '../src/meta/saving/format';
import { KNOWN_42 } from '../src/meta/saving/shelf';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T, load = (p: unknown): ProfileSave => { const { profile, issues } = restoreRaw(clone(p), 3); expect(issues).toEqual([]); return profile; };
const relic = (uid: string, o: Partial<ItemInstance>): ItemInstance => ({ uid, baseId: 'u_snow_shovel', name: 'Schaufel', slot: 'weapon', weapon: 'hammer', rarity: 'legendary', itemLevel: 27, classId: null, base: [], affixes: [], legendary: null, upgrade: 2, locked: false, isNew: false, ...o });
function save() {
  const p = newProfile(), c = newCharacter('Astra', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; c.level = 25; p.resources.gold = 5000; p.resources.wintersilver = 37; p.story.bosses.frost_nurse = 'veteran'; p.story.bosses.eclipse_heart = 'wanderer'; p.story.unlockedRegions = [...EXPEDITION_REGIONS];
  c.unlockedAbilities.push('sp_lantern'); c.loadout.special = 'sp_lantern'; c.inventory.push(relic('a', { legendary: { id: 'lg_snow_shovel', value: 1 } }), relic('b', { slot: 'chest', weapon: undefined, baseId: 'x', setId: 'sledge_ride' })); return clone(stampFormat(p));
}
/** Was Fassung 42 beim Laden und Speichern aus einem Stand macht: gegen ihren echten Code geprüft, siehe docs/befunde/probe-etappe1.md */
function old42(p: ProfileSave): ProfileSave {
  const o = clone(p) as any, has = (k: keyof typeof KNOWN_42, id: string) => (KNOWN_42[k] as readonly string[]).includes(id), from = (id: string) => [...LEGENDARIES, ...SETS].find((x) => x.id === id)?.from;
  for (const r in o.resources) if (!has('resources', r)) delete o.resources[r]; for (const b in o.story.bosses) if (!has('bosses', b)) delete o.story.bosses[b]; o.story.unlockedRegions = o.story.unlockedRegions.filter((r: string) => has('regions', r));
  for (const c of o.characters) { c.unlockedAbilities = c.unlockedAbilities.filter((a: string) => !a.startsWith('sp_') || has('specials', a)); if (!has('specials', c.loadout.special)) c.loadout.special = null; for (const i of c.inventory) { if (i.legendary && !has('sources', from(i.legendary.id) ?? 'chest')) i.legendary = null; if (i.setId && !has('sources', from(i.setId) ?? 'chest')) delete i.setId; } }
  return o;
}
const strip = (p: ProfileSave) => { const o = clone(p) as any; delete o.updatedAt; return o; };

describe('Ablage für ältere Fassungen', () => {
  it('bringt nach einem Umweg über Fassung 42 alles zurück', () => {
    const p = save(), o = old42(p); expect(o.resources.wintersilver).toBeUndefined(); expect(o.characters[0]!.inventory[0]!.legendary).toBeNull(); o.resources.gold -= 1000;
    const back = load(o); expect(back.resources).toMatchObject({ gold: 4000, wintersilver: 37 }); back.resources.gold = 5000; expect(strip(stampFormat(back))).toEqual(strip(stampFormat(load(p))));
  });
  it('gibt Ausgegebenes, Verkauftes und Verlerntes nicht zurück', () => {
    const p = load(save()); p.resources.wintersilver = 0; p.characters[0]!.inventory.shift(); p.characters[0]!.loadout.special = null; const q = load(old42(clone(stampFormat(p)))); expect(q.resources.wintersilver).toBe(0); expect(q.characters[0]!.inventory.map((i) => i.uid)).toEqual(['b']); expect(q.characters[0]!.loadout.special).toBeNull();
    const o = old42(save()); o.characters[0]!.inventory.shift(); expect(load(o).characters[0]!.inventory.map((i) => i.uid)).toEqual(['b']); // in der alten Fassung verkauft
  });
  it('gilt für jede Welt und lässt alte Stände, wie sie sind', () => {
    const p = save(), side = clone({ resources: p.resources, hub: p.hub, story: p.story }), c = p.characters[0]!; p.world = 'w1'; c.world = 'w1'; const d = newCharacter('Zwei', 'shade'); d.world = 'w2'; p.characters.push(d); p.worlds = { w2: side }; const o = old42(clone(stampFormat(p))); delete (o.worlds!.w2!.resources as Partial<ProfileSave['resources']>).wintersilver; expect(load(o).worlds!.w2!.resources.wintersilver).toBe(37);
    const q = newProfile(); q.characters.push(newCharacter('Alt', 'guardian')); expect(JSON.stringify(stampFormat(q))).not.toContain('later');
  });
  it('reicht weiter, was diese Fassung selbst nicht kennt', () => {
    const p = save() as any; p.story.later.resources.moondust = 5; p.story.later.bosses.moon_king = 'wanderer'; p.characters[0].later.specials.push('sp_moon'); const r = p.characters[0].later.relics; r.c = { legendary: { id: 'lg_moon', value: 1 } }; p.characters[0].inventory.push(relic('c', {}));
    const q = clone(stampFormat(load(p))) as any; expect(q.story.later).toMatchObject({ resources: { moondust: 5, wintersilver: 37 }, bosses: { moon_king: 'wanderer', frost_nurse: 'veteran' } }); expect(q.characters[0].later.specials).toEqual(['sp_moon', 'sp_lantern']); expect(q.characters[0].later.relics.c.legendary.id).toBe('lg_moon');
  });
  it('kennt den Stand der Fassung 42 vollständig', () => {
    const miss = (all: readonly string[], k: keyof typeof KNOWN_42) => KNOWN_42[k].filter((x) => !all.includes(x)); expect([miss(RESOURCE_IDS, 'resources'), miss(BOSS_IDS, 'bosses'), miss(EXPEDITION_REGIONS, 'regions'), miss(SPECIALS.map((s) => s.id), 'specials')]).toEqual([[], [], [], []]);
  });
});
