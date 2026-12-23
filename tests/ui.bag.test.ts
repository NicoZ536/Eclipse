import { beforeEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { ITEM_BASES } from '../src/data/items/bases';
import { compareItem } from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { activeFilters, arrange, defaultFilter, isValuable, pickWeaker, shelves, traitGroups } from '../src/ui/panels/hero/bag';
import { gauge, isBetter, nextBest } from '../src/ui/panels/hero/better';
import { DRAWINGS, wareSvg } from '../src/ui/panels/wares/draw';

const rng = new Rng(7), make = (o: Partial<Parameters<typeof generateItem>[1]>, patch: Partial<ItemInstance> = {}): ItemInstance => Object.assign(generateItem(rng, { itemLevel: 12, classId: 'guardian', ...o }), { isNew: false }, patch);

describe('Fächer des Gepäcks', () => {
  let c: CharacterSave, p: ProfileSave; const look = (i: ItemInstance) => gauge(p, c, i), better = (i: ItemInstance) => isBetter(p, c, i);
  beforeEach(() => {
    p = newProfile(); c = newCharacter('Torvald', 'guardian'); p.characters.push(c); c.level = 12;
    for (const s of ['helm', 'chest', 'boots'] as const) c.equipment[s] = make({ slot: s, rarity: 'rare', itemLevel: 12 });
    c.inventory = [make({ slot: 'helm', rarity: 'epic', itemLevel: 24 }), make({ slot: 'helm', rarity: 'common', itemLevel: 1 }), make({ slot: 'chest', rarity: 'common', itemLevel: 1 }), make({ slot: 'chest', rarity: 'common', itemLevel: 1 }, { locked: true }), make({ slot: 'boots', rarity: 'epic', itemLevel: 1 }), make({ slot: 'weapon', rarity: 'rare', classId: 'arcanist' }), make({ slot: 'ring', rarity: 'rare' })];
  });
  it('zeigt jedes Stück genau einmal, Lohnendes obenauf', () => {
    const list = arrange(c, defaultFilter()), racks = shelves(list, 'score', better), all = racks.flatMap((s) => s.items); expect(all).toHaveLength(7); expect(new Set(all).size).toBe(7);
    expect(racks[0]!.id).toBe('better'); expect(racks[0]!.items).toContain(c.inventory[0]); for (const i of racks[0]!.items) expect(better(i)).toBe(true); for (const s of racks.slice(1)) for (const i of s.items) { expect(i.slot).toBe(s.id); expect(better(i)).toBe(false); }
    expect(shelves(list, 'score', () => false).map((s) => s.id)).toEqual(['weapon', 'helm', 'chest', 'boots', 'ring']);
  });
  it('bleibt bei anderer Sortierung eine durchgehende Liste', () => { const list = arrange(c, { ...defaultFilter(), sort: 'rarity' }); expect(shelves(list, 'rarity', better)).toEqual([expect.objectContaining({ id: 'all', items: list })]); expect(shelves([], 'rarity', better)).toEqual([]); expect(shelves([], 'score', better)).toEqual([]); });
  it('filtert nach der Art der Prägung', () => { const g = traitGroups(c.inventory[0]!)[0]!, f = { ...defaultFilter(), trait: g }; const l = arrange(c, f); expect(l).toContain(c.inventory[0]); expect(l).not.toContain(c.inventory[1]); for (const i of l) expect(traitGroups(i)).toContain(g); expect(activeFilters(f)).toBe(1); });
  it('wählt nur aus, was wirklich nichts bringt', () => {
    const picked = pickWeaker(c.inventory, look); expect(picked).toEqual([c.inventory[1]!.uid, c.inventory[2]!.uid]);
    for (const u of picked) { const i = c.inventory.find((x) => x.uid === u)!, v = compareItem(p, c, i)!; expect(v.damage).toBeLessThanOrEqual(0); expect(v.toughness).toBeLessThanOrEqual(0); expect(i.locked || isValuable(i)).toBe(false); }
  });
  it('trägt in der Zelle dieselben Zahlen wie die Gegenüberstellung', () => { for (const i of c.inventory.slice(0, 4)) { const v = compareItem(p, c, i)!; expect(look(i)).toMatchObject({ damage: v.damage, toughness: v.toughness }); } expect(look(c.inventory[5]!)).toBeNull(); expect(gauge(p, c, c.equipment.helm!)).toBeNull(); });
  it('„Alles anlegen“ nimmt nur klare Gewinne und wechselt nie die Waffenart', () => {
    c.equipment.weapon = make({ slot: 'weapon', rarity: 'common', itemLevel: 1 }); const other = ITEM_BASES.find((b) => b.weapon && b.weapon !== c.equipment.weapon!.weapon && b.classId === 'guardian'); expect(other).toBeTruthy();
    c.inventory.push({ ...make({ slot: 'weapon', rarity: 'rare', itemLevel: 24 }), weapon: other!.weapon, baseId: other!.id });
    const tried = new Set<string>(); let n = 0; for (let i = nextBest(p, c, tried); i; i = nextBest(p, c, tried)) { expect(isBetter(p, c, i)).toBe(true); if (i.slot === 'weapon') expect(i.weapon).toBe(c.equipment.weapon!.weapon); tried.add(i.uid); expect(++n).toBeLessThan(20); } expect(tried.has(c.inventory[0]!.uid)).toBe(true);
  });
});

describe('Ausrüstungsbilder', () => {
  it('kennt jede Grundform, und jede Güte sieht anders aus', () => {
    const drawn = new Map(ITEM_BASES.map((b) => [b.id, wareSvg(b.id)])); for (const [id, svg] of drawn) { expect(svg, id).toBeTruthy(); expect(svg, id).not.toMatch(/NaN|undefined/); } expect(new Set(drawn.values()).size).toBe(ITEM_BASES.length); expect(Object.keys(DRAWINGS)).toHaveLength(ITEM_BASES.length / 3);
  });
  it('gibt für Fremdes nichts zurück', () => { expect(wareSvg('x_1')).toBeNull(); expect(wareSvg('a_helm_heavy_4')).toBeNull(); expect(wareSvg('')).toBeNull(); });
});
