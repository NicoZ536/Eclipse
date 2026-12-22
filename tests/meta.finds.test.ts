import { describe, expect, it } from 'vitest';
import { hero, item, loot, runState } from './meta.helpers';
import { Rng } from '../src/core/rng';
import { EQUIP_SLOTS, type Rarity } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance } from '../src/contracts/meta';
import type { RunPlayerLoot } from '../src/contracts/sim';
import { GOALS } from '../src/data/goals';
import { generateItem } from '../src/data/items';
import * as A from '../src/meta/actions';
import { bookRun } from '../src/meta/booking';
import { contentSum } from '../src/meta/saving/compare';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { recomputeStats } from '../src/sim/combat/effects';
import { World } from '../src/sim/World';

const owned = (c: CharacterSave): ItemInstance[] => [...Object.values(c.equipment).filter((i) => !!i), ...c.inventory];
/** Legt einen Fund an und vermerkt ihn, wie App und Server es tun */
const wear = (h: ReturnType<typeof hero>, l: RunPlayerLoot, uid: string) => { const r = h.act(A.equipFind(l.items.find((i) => i.uid === uid)!)); if (r.ok) (l.claimed ??= []).push(uid); return r; };
const quiet = (o: Parameters<typeof hero>[0] = { level: 5 }) => { const h = hero(o); h.p.story.goals = GOALS.map((g) => g.id); return h; };

describe('Funde der Reise anlegen', () => {
  it('trägt den Fund sofort, das alte Stück liegt im Gepäck, auch wenn es voll ist', () => {
    const h = quiet(), old = item({ slot: 'chest' }), find = item({ slot: 'chest', rarity: 'epic' }); h.c.equipment.chest = old; h.c.inventory = Array.from({ length: A.INVENTORY_CAP }, () => item()); const before = buildSetup(h.p, h.c);
    expect(h.act(A.equipFind(find))).toMatchObject({ ok: true }); expect(h.c.equipment.chest).toEqual({ ...find, isNew: false }); expect(h.c.inventory).toHaveLength(A.INVENTORY_CAP + 1); expect(h.c.inventory.at(-1)).toBe(old);
    const after = buildSetup(h.p, h.c); expect(after.stats).not.toEqual(before.stats); expect(after.look.armorTier).toBe(3); expect(h.act(A.equipFind(find)).ok).toBe(false); expect(owned(h.c).filter((i) => i.uid === find.uid)).toHaveLength(1);
  });
  it('lehnt fremde Klassen und falsche Plätze ab und lässt dabei alles unverändert', () => {
    const h = quiet(), sum = contentSum(h.p); expect(h.act(A.equipFind(item({ classId: 'shade', slot: 'weapon' }))).ok).toBe(false); expect(h.act(A.equipFind(item({ slot: 'helm' }), 'boots')).ok).toBe(false); expect(contentSum(h.p)).toBe(sum);
  });
  it('führt überall zum selben Stand', () => { const h = quiet({ level: 5 }), find = item({ slot: 'ring', rarity: 'rare' }), q = structuredClone(h.p); h.c.equipment.ring1 = undefined; h.act(A.equipFind(find)); const c = q.characters[0]!; delete c.equipment.ring1; A.equipFind(find)(q, c); expect(contentSum(q)).toBe(contentSum(h.p)); });
  it('lässt nach einer Niederlage alle Funde beim Helden, ob angelegt, kurz angelegt oder nie angefasst', () => {
    const h = quiet(), l = loot({ items: (['common', 'legendary', 'uncommon', 'epic', 'common', 'rare'] as Rarity[]).map((rarity) => item({ rarity, slot: rarity === 'common' ? 'helm' : undefined, itemLevel: 8 })) }), worn = l.items[0]!; expect(wear(h, l, worn.uid).ok).toBe(true); expect(h.act(A.unequip('helm')).ok).toBe(true); expect(h.act(A.equip(worn.uid)).ok).toBe(true);
    const s = A.applyRunResult(h.p, h.c, runState({ cleared: 0 }), l, false); expect(h.c.equipment.helm!.uid).toBe(worn.uid); expect(s.itemsWorn!.map((i) => i.uid)).toEqual([worn.uid]); expect(s.itemsKept.map((i) => i.rarity)).toEqual(['legendary', 'epic', 'rare', 'uncommon', 'common']); expect(s.itemsLost).toBe(0); expect(s.itemsGone).toBeUndefined(); for (const i of l.items) expect(owned(h.c).filter((x) => x.uid === i.uid)).toHaveLength(1);
    expect(owned(h.c).filter((i) => i.uid === worn.uid)).toHaveLength(1); expect(h.c.pity).toBe(4);
  });
  it('zählt ein angelegtes Legendäres für Ziele und Pechschutz genau einmal', () => {
    const h = quiet(), l = loot({ items: [item({ rarity: 'rare' }), item({ rarity: 'legendary', slot: 'amulet' }), item({ rarity: 'common' })] }); wear(h, l, l.items[1]!.uid); A.applyRunResult(h.p, h.c, runState(), l, false); expect(h.p.story.flags.n_legendary).toBe(1); expect(h.c.pity).toBe(1);
  });
  it('gibt einen angelegten und danach zerlegten Fund nicht zurück', () => {
    const h = quiet(), l = loot({ items: [item({ slot: 'helm' }), item({ slot: 'helm' })] }); wear(h, l, l.items[0]!.uid); wear(h, l, l.items[1]!.uid); expect(h.act(A.salvage([l.items[0]!.uid])).ok).toBe(true); A.applyRunResult(h.p, h.c, runState(), l, true); expect(owned(h.c).some((i) => i.uid === l.items[0]!.uid)).toBe(false);
  });
  it('verdoppelt im Mehrspielerlauf nichts, wenn der Vermerk verloren ging', () => {
    const h = quiet(), find = item({ slot: 'helm', rarity: 'epic' }), l = loot({ items: [find, item()] }); h.act(A.equipFind(find)); const s = bookRun(h.p, h.c, { phase: 'lost', run: { ...runState(), regionId: 'woods', difficulty: 'wanderer' }, loot: l, story: [] } as any);
    expect(owned(h.c).filter((i) => i.uid === find.uid)).toHaveLength(1); expect(s.itemsKept).toHaveLength(1); expect(s.itemsWorn).toHaveLength(1);
  });
  it('hält den Vermerk über Speichern und Laden', () => {
    const h = quiet(), l = loot({ items: [item({ slot: 'helm' }), item()] }); wear(h, l, l.items[0]!.uid); h.p.openRun = { id: 'r', characterId: h.c.id, savedAt: 1, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 5, cleared: [], secrets: 0, loot: l };
    const p = repairProfile(JSON.parse(JSON.stringify(h.p))).profile; expect(p.openRun!.loot.claimed).toEqual(l.claimed); delete (h.p.openRun.loot as any).claimed; expect(repairProfile(JSON.parse(JSON.stringify(h.p))).profile.openRun!.loot.claimed).toBeUndefined();
  });
  it('verliert und verdoppelt über viele zufällige Reisen nichts', () => {
    const rng = new Rng(77), h = quiet({ level: 12 }); let ever = new Set(owned(h.c).map((i) => i.uid));
    for (let run = 0; run < 40; run++) {
      const l = loot(), gone = new Set<string>();
      for (let step = 0; step < 14; step++) {
        const k = rng.next(); if (k < 0.55) { const f = generateItem(rng, { itemLevel: 12, classId: 'guardian' }); l.items.push(f); ever.add(f.uid); }
        else if (k < 0.85) { const free = l.items.filter((i) => !l.claimed?.includes(i.uid)); if (free.length) wear(h, l, rng.pick(free).uid); }
        else { const slot = rng.pick(EQUIP_SLOTS); if (h.c.equipment[slot]) h.act(A.unequip(slot)); else if (h.c.inventory.length) h.act(A.equip(rng.pick(h.c.inventory).uid)); }
        if (rng.chance(0.2)) { const q = repairProfile(JSON.parse(JSON.stringify(h.p))).profile; expect(contentSum(q)).toBe(contentSum(h.p)); }
      }
      const before = owned(h.c).map((i) => i.uid), s = A.applyRunResult(h.p, h.c, runState({ cleared: rng.int(0, 9) }), l, rng.chance(0.5)), now = owned(h.c).map((i) => i.uid); for (const i of [...(s.itemsGone ?? []), ...(s.salvagedItems ?? [])]) gone.add(i.uid);
      expect(new Set(now).size).toBe(now.length); for (const u of before) expect(now).toContain(u); for (const i of l.items) expect(now.includes(i.uid) !== gone.has(i.uid)).toBe(true); for (const i of s.itemsGone ?? []) expect(l.claimed ?? []).not.toContain(i.uid); for (const u of gone) ever.delete(u); expect(new Set(now)).toEqual(new Set([...ever, ...s.itemsKept.map((i) => i.uid)])); ever = new Set(now);
    }
  });
});

describe('Leben beim Umrüsten', () => {
  it('bleibt anteilig und lässt sich durch Hin- und Herwechseln nicht vermehren', () => {
    const h = quiet({ level: 10 }), low = buildSetup(h.p, h.c), w = new World({ regionId: 'woods', seed: 3, difficulty: 'wanderer', buildings: h.p.hub.buildings } as any), a = w.addPlayer(low); h.c.equipment.chest = item({ slot: 'chest', rarity: 'legendary', itemLevel: 20 }); const high = buildSetup(h.p, h.c); expect(high.stats.maxHp).toBeGreaterThan(low.stats.maxHp);
    for (const start of [a.stats.maxHp * 0.5, 0.4]) { a.hp = start; for (let i = 0; i < 50; i++) { w.updateSetup(a.id, high); expect(a.hp / a.stats.maxHp).toBeCloseTo(start / low.stats.maxHp, 5); w.updateSetup(a.id, low); } expect(a.hp).toBeCloseTo(start, 4); }
    a.hp = 0; w.updateSetup(a.id, high); expect(a.hp).toBe(0); recomputeStats(w, a);
  });
});

describe('Ringe', () => {
  it('schlägt die Hand vor, an der mehr gewonnen wird', () => {
    const h = quiet({ level: 20 }); h.c.equipment.ring1 = item({ slot: 'ring', rarity: 'epic', itemLevel: 20 }); h.c.equipment.ring2 = item({ slot: 'ring', rarity: 'common', itemLevel: 3 }); const find = item({ slot: 'ring', rarity: 'epic', itemLevel: 22 });
    expect(A.targetSlot(h.c, find, undefined, h.p)).toBe('ring2'); [h.c.equipment.ring1, h.c.equipment.ring2] = [h.c.equipment.ring2, h.c.equipment.ring1]; expect(A.compareItem(h.p, h.c, find)!.slot).toBe('ring1'); h.act(A.equipFind(find)); expect(h.c.equipment.ring1!.uid).toBe(find.uid);
  });
});
