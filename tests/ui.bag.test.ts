import { beforeEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import { GEAR_SLOTS } from '../src/contracts/sim';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { ITEM_BASES } from '../src/data/items/bases';
import { compareItem, wearAll } from '../src/meta/actions';
import { findTrait, wornTraits } from '../src/data/traits';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup, lookOf } from '../src/meta/setup';
import { activeFilters, arrange, defaultFilter, isValuable, pickWeaker, shelves, traitGroups } from '../src/ui/panels/hero/bag';
import { gauge, isBetter, planBest } from '../src/ui/panels/hero/better';
import { stillKey } from '../src/ui/panels/hero/still';
import { DRAWINGS, motif } from '../src/ui/panels/wares/draw';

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
    const plan = planBest(p, c)!; expect(plan.swaps.length).toBeGreaterThan(0); for (const x of plan.swaps) if (x.slot === 'weapon') expect(x.next.weapon).toBe(c.equipment.weapon!.weapon); expect(plan.swaps.some((x) => x.next === c.inventory[0])).toBe(true);
    const before = JSON.stringify(c); planBest(p, c); expect(JSON.stringify(c)).toBe(before);
    // Danach liegt nichts mehr da, was noch stärker wäre (außer einer anderen Waffenart), und der Held steht da wie versprochen
    const worn = { ...c.equipment }, bag = c.inventory.map((x) => x.uid).sort(); expect(wearAll(plan.swaps.map((x) => ({ slot: x.slot, uid: x.next.uid })))(p, c).ok).toBe(true); expect(c.equipment).toEqual(plan.after.equipment); for (const i of c.inventory) if (isBetter(p, c, i)) expect(gauge(p, c, i)!.style).toBe(true);
    expect(wearAll(plan.swaps.map((x) => ({ slot: x.slot, uid: x.prev?.uid ?? null })))(p, c).ok).toBe(true); expect(c.equipment).toEqual(worn); expect(c.inventory.map((x) => x.uid).sort()).toEqual(bag);
  });
  it('„Alles anlegen“ lässt Herausgenommenes liegen und nennt, was verloren geht', () => {
    const plan = planBest(p, c)!, first = plan.swaps[0]!; expect(planBest(p, c, new Set([first.next.uid]))?.swaps.some((x) => x.next === first.next) ?? false).toBe(false);
    const names = (l: { name: string }[]) => l.map((x) => x.name), now = wornTraits(Object.values(plan.after.equipment)).map((t) => t.id), gone = wornTraits(Object.values(c.equipment)).filter((t) => !now.includes(t.id)); expect(gone.length).toBeGreaterThan(0); for (const t of gone) expect(names(plan.lost)).toContain(findTrait(t.id)!.name);
  });
  it('nimmt ein misslungenes Umrüsten ganz zurück', () => { const was = JSON.stringify([c.equipment, c.inventory]); expect(wearAll([{ slot: 'helm', uid: c.inventory[0]!.uid }, { slot: 'chest', uid: 'gibt-es-nicht' }])(p, c).ok).toBe(false); expect(JSON.stringify([c.equipment, c.inventory.map((i) => i)])).toBe(was); });
});

describe('Ausrüstungsbilder', () => {
  it('kennt jede Grundform, und jede Güte sieht anders aus', () => {
    expect(ITEM_BASES.filter((b) => !motif(b.id)).map((b) => b.id), 'Diesen Grundformen fehlt ein Motiv in src/ui/panels/wares/draw.ts (Anleitung: docs/MENUES.md, „Neues Motiv hinzufügen“)').toEqual([]);
    const drawn = new Map(ITEM_BASES.map((b) => [b.id, motif(b.id)])); for (const [id, svg] of drawn) { expect(svg, id).toBeTruthy(); expect(svg, id).not.toMatch(/NaN|undefined/); } expect(new Set(drawn.values()).size).toBe(ITEM_BASES.length); const kinds = new Set(ITEM_BASES.filter((b) => !b.look).map((b) => b.id.replace(/_\d$/, ''))); expect(Object.keys(DRAWINGS).filter((k) => !kinds.has(k)), 'Motive ohne Grundform').toEqual([]);
  });
  it('gibt für Fremdes nichts zurück', () => { expect(motif('x_1')).toBeNull(); expect(motif('a_helm_heavy_4')).toBeNull(); expect(motif('')).toBeNull(); });
});

describe('Der Held im Fenster', () => {
  const dressed = () => { const p = newProfile(), c = newCharacter('Torvald', 'guardian'); p.characters.push(c); c.equipment.weapon = make({ slot: 'weapon', rarity: 'epic' }); c.equipment.chest = make({ slot: 'chest', rarity: 'rare' }); return { p, c }; };
  it('trägt genau das Aussehen, das die Welt zeigt', () => { const { p, c } = dressed(); expect(lookOf(c)).toEqual(buildSetup(p, c).look); expect(lookOf(c)).toMatchObject({ weapon: c.equipment.weapon!.weapon, armorTier: 2, weaponTier: 3 }); delete c.equipment.chest; expect(lookOf(c).armorTier).toBe(0); expect(lookOf(c)).toEqual(buildSetup(p, c).look); });
  it('wird für jedes sichtbare Teil neu gezeichnet, sonst nicht', () => {
    for (const slot of GEAR_SLOTS) {
      const base = ITEM_BASES.find((b) => b.slot === slot && b.look && (!b.classId || b.classId === 'guardian')); expect(base, slot).toBeDefined(); const { c } = dressed(); if (base!.weapon) c.equipment.weapon = make({ slot: 'weapon', weapon: base!.weapon, rarity: 'epic' }, { baseId: 'ohne' }); const was = stillKey(c), worn = make({ slot, rarity: slot === 'weapon' ? 'epic' : 'rare' }, { baseId: base!.id, ...(base!.weapon ? { weapon: base!.weapon } : {}) });
      c.equipment[slot] = worn; const now = stillKey(c); expect(now, slot).not.toBe(was); worn.upgrade = 3; worn.locked = true; expect(stillKey(c), slot).toBe(now);
    }
    const { c } = dressed(), was = stillKey(c); c.equipment.helm = make({ slot: 'helm' }, { baseId: ITEM_BASES.find((b) => b.slot === 'helm' && !b.look)!.id }); expect(stillKey(c)).toBe(was);
    expect(stillKey(c, 2)).not.toBe(was); // anderer Farbsatz, wenn mehrere dieselbe Klasse spielen
  });
});
