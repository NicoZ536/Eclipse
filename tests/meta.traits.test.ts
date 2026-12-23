/** Prägungen: Anzahl und Stärke je Seltenheit, Stapeln, alte Stände, Manipulation, Schmiede, Vergleich, Übertragung. */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS, RARITIES, type Rarity } from '../src/contracts/ids';
import type { ItemInstance } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { ITEM_SLOT_TYPES, generateItem } from '../src/data/items';
import { TRAITS, TRAIT_COUNT, findTrait, rollTraits, traitPower, traitRange, traitText, traitsOf, wornTraits } from '../src/data/traits';
import * as A from '../src/meta/actions';
import { repairItem, repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { sanitizeSetup } from '../src/net/validate';
import { gearMark } from '../server/rooms/hero';
import { verdictNotes, verdictOf } from '../src/ui/panels/hero/better';
import { hero, item } from './meta.helpers';
import { me, rig } from './net.rig';

const many = (rarity: Rarity, n = 400) => { const rng = new Rng(77); return Array.from({ length: n }, (_, i) => generateItem(rng, { itemLevel: 12, classId: CLASS_IDS[i % 4]!, slot: ITEM_SLOT_TYPES[i % ITEM_SLOT_TYPES.length], rarity })); };
const old = (it: ItemInstance): ItemInstance => { const { traits: _, ...rest } = structuredClone(it); return rest; };
const set = (it: ItemInstance, traits: ItemInstance['traits']): ItemInstance => ({ ...it, traits });

describe('Anzahl und Stärke', () => {
  it('gibt es mindestens 24, jede mit Text, Platz und Obergrenze', () => {
    expect(TRAITS.length).toBeGreaterThanOrEqual(24); expect(new Set(TRAITS.map((t) => t.id)).size).toBe(TRAITS.length); expect(new Set(TRAITS.map((t) => t.name)).size).toBe(TRAITS.length);
    for (const t of TRAITS) { expect(t.text, t.id).toContain('{v}'); expect(Object.keys(t.slots).length).toBeGreaterThan(1); expect(t.cap).toBeGreaterThanOrEqual(traitRange(t, 'mythic')![1] * traitPower(10)); }
    for (const s of ITEM_SLOT_TYPES) expect(TRAITS.filter((t) => t.slots[s] && traitRange(t, 'mythic')).length, s).toBeGreaterThanOrEqual(6);
  });
  it('wächst die Anzahl mit der Seltenheit, ohne Dopplung und passend zum Platz', () => {
    let before = -1; for (const r of RARITIES) {
      const l = many(r), n = l.map((i) => i.traits?.length ?? 0), avg = n.reduce((a, b) => a + b, 0) / n.length, [lo, hi] = TRAIT_COUNT[r]; expect(Math.min(...n)).toBe(lo); expect(Math.max(...n)).toBe(hi); expect(avg).toBeGreaterThan(before); before = avg;
      for (const i of l) { const ids = traitsOf(i).map((t) => t.id); expect(new Set(ids).size).toBe(ids.length); for (const id of ids) expect(findTrait(id)!.slots[i.slot], `${id} auf ${i.slot}`).toBeGreaterThan(0); }
    } expect(many('legendary').every((i) => i.legendary || i.setId)).toBe(true);
  });
  it('wächst die Stärke mit jeder Stufe, ohne Überschneidung', () => {
    for (const t of TRAITS) { let top = 0; for (const r of RARITIES) { const range = traitRange(t, r); if (!range) continue; expect(range[0], `${t.id} ${r}`).toBeGreaterThan(top); expect(range[1]).toBeGreaterThanOrEqual(range[0]); top = range[1]; } }
    for (const r of RARITIES) for (const i of many(r, 100)) for (const t of traitsOf(i)) { const [lo, hi] = traitRange(findTrait(t.id)!, r)!; expect(t.value).toBeGreaterThanOrEqual(lo); expect(t.value).toBeLessThanOrEqual(hi); }
  });
  it('hebt manche für Episches und Legendäres auf', () => { const ids = (r: Rarity) => new Set(many(r, 1200).flatMap((i) => traitsOf(i).map((t) => t.id))); const rare = ids('rare'), epic = ids('epic'), leg = ids('legendary'); expect(rare.has('tr_breach')).toBe(false); expect(epic.has('tr_breach')).toBe(true); expect(epic.has('tr_echo')).toBe(false); expect(leg.has('tr_echo')).toBe(true); });
  it('bevorzugt eingesetzte Elemente und die eigene Klasse', () => {
    const count = (o: Parameters<typeof rollTraits>[1], id: string) => { let n = 0; for (let i = 0; i < 1500; i++) if (rollTraits({ uid: `x${i}`, slot: 'offhand', rarity: 'epic' }, o).some((t) => t.id === id)) n++; return n; };
    expect(count({ classId: 'arcanist', elements: ['fire'] }, 'tr_ember')).toBeGreaterThan(count({ classId: 'arcanist', elements: ['ice'] }, 'tr_ember') * 3); expect(count({ classId: 'guardian' }, 'tr_thorns')).toBeGreaterThan(count({ classId: 'arcanist' }, 'tr_thorns') * 1.5);
  });
});

describe('Alte und veränderte Stände', () => {
  it('bekommt ein Stück ohne Prägungen beim Laden feste, jedes Mal dieselben', () => {
    for (const r of RARITIES) for (const i of many(r, 60)) { const once = repairItem(old(i))!, again = repairItem(old(i))!, twice = repairItem(once)!; expect(once.traits?.length ?? 0).toBeGreaterThanOrEqual(TRAIT_COUNT[r][0]); expect(again.traits).toEqual(once.traits); expect(twice.traits).toEqual(once.traits); expect(once.traits ?? []).toEqual(traitsOf(old(i))); const { traits: _, ...rest } = once; expect(rest).toEqual(old(i)); }
    expect(repairItem(old(item({ rarity: 'common' })))).not.toHaveProperty('traits');
  });
  it('behält ein ganzer Spielstand seine Gegenstände und bleibt beim zweiten Laden gleich', () => { const { p, c } = hero(); c.inventory.push(...many('epic', 20).map(old)); c.equipment.helm = old(item({ slot: 'helm', rarity: 'legendary' })); const a = repairProfile(structuredClone(p)), b = repairProfile(structuredClone(a.profile)); expect(a.issues).toEqual([]); expect(a.profile.characters[0]!.equipment.helm!.traits).toHaveLength(3); expect(b.profile.characters).toEqual(a.profile.characters); });
  it('beschneidet Unmögliches', () => {
    const ring = item({ slot: 'ring', rarity: 'rare' }), fix = (traits: unknown) => repairItem({ ...ring, traits })!.traits!; const [lo, hi] = traitRange(findTrait('tr_hunter')!, 'rare')!;
    expect(fix([{ id: 'tr_hunter', value: 9999 }])).toEqual([{ id: 'tr_hunter', value: hi }]); expect(fix([{ id: 'tr_hunter', value: -5 }])).toEqual([{ id: 'tr_hunter', value: lo }]); expect(fix([{ id: 'tr_hunter', value: NaN }])).toEqual([{ id: 'tr_hunter', value: lo }]);
    expect(fix([{ id: 'tr_hunter', value: 5 }, { id: 'tr_hunter', value: 5 }])).toHaveLength(1); expect(fix(Array.from(TRAITS, (t) => ({ id: t.id, value: 5 }))).length).toBeLessThanOrEqual(2);
    for (const bad of [[{ id: 'tr_echo', value: 60 }], [{ id: 'tr_burrs', value: 60 }], [{ id: 'cls_shade', value: 1 }], [null, 5, 'x'], [], 'nein']) { const l = fix(bad); expect(l.length).toBeGreaterThanOrEqual(1); for (const t of l) { expect(findTrait(t.id)!.slots.ring).toBeGreaterThan(0); expect(['tr_echo', 'tr_burrs', 'cls_shade']).not.toContain(t.id); } }
    expect(repairItem({ ...item({ slot: 'ring', rarity: 'common' }), traits: [{ id: 'tr_hunter', value: 5 }] })).not.toHaveProperty('traits');
  });
  it('erkennt der Server dasselbe Stück vor und nach dem Nachwürfeln, aber kein verändertes', () => { const it0 = item({ rarity: 'epic' }), was = old(it0); expect(gearMark(repairItem(was)!)).toBe(gearMark(was)); expect(gearMark(set(it0, it0.traits!.map((t) => ({ ...t, value: t.value + 1 }))))).not.toBe(gearMark(it0)); });
});

describe('Ausrüstung', () => {
  it('zählen gleiche Prägungen zusammen, höchstens bis zur Obergrenze', () => {
    const cap = findTrait('tr_hunter')!.cap, one = set(item({ slot: 'ring', rarity: 'legendary' }), [{ id: 'tr_hunter', value: 4 }]), worn = (n: number) => wornTraits(Array.from({ length: n }, () => one)); expect(worn(1)).toEqual([{ id: 'tr_hunter', value: 4 }]); expect(worn(2)).toEqual([{ id: 'tr_hunter', value: 8 }]); expect(worn(3)).toEqual([{ id: 'tr_hunter', value: cap }]);
    const { p, c } = hero(); c.equipment.ring1 = one; c.equipment.ring2 = { ...one, uid: 'b' }; c.equipment.gloves = set(item({ slot: 'gloves', rarity: 'legendary' }), [{ id: 'tr_hunter', value: 4 }]); expect(buildSetup(p, c).effects.filter((e) => e.id === 'tr_hunter')).toEqual([{ id: 'tr_hunter', value: cap }]);
  });
  it('kommt eine voll geprägte Ausrüstung ungekürzt durch die Prüfung des Servers', () => { const { p, c } = hero({ level: 30 }); c.equipment.weapon = generateItem(new Rng(5), { itemLevel: 30, classId: 'guardian', slot: 'weapon', rarity: 'mythic' }); for (const s of ['offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet'] as const) c.equipment[s] = generateItem(new Rng(s.length * 31), { itemLevel: 30, classId: 'guardian', slot: s, rarity: 'mythic' }); const setup = buildSetup(p, c), traits = setup.effects.filter((e) => findTrait(e.id)); expect(traits.length).toBeGreaterThan(12); expect(sanitizeSetup(JSON.parse(JSON.stringify(setup))).effects.filter((e) => findTrait(e.id))).toEqual(traits); });
  it('stärkt Schmieden sie leicht, Umschmieden tauscht eine gegen eine andere derselben Stufe', () => {
    const { p, c, act } = hero({ rich: true, hub: 3 }), it0 = item({ slot: 'chest', rarity: 'legendary' }); c.inventory.push(it0); const before = A.describeItem(it0, c).traits; for (let i = 0; i < 10; i++) act(A.upgradeItem(it0.uid)); const after = A.describeItem(it0, c).traits; after.forEach((t, i) => expect(t.value).toBeCloseTo(before[i]!.value * 1.2, 5));
    for (let i = 0; i < 8; i++) { const was = structuredClone(it0.traits!), gold = p.resources.gold, cost = A.rerollCost(p, it0)!; expect(act(A.rerollTrait(it0.uid, 1)).ok).toBe(true); expect(gold - p.resources.gold).toBe(cost.gold); expect(it0.traits!.map((t) => t.id)).toHaveLength(3); expect(it0.traits![0]).toEqual(was[0]); expect(was.map((t) => t.id)).not.toContain(it0.traits![1]!.id); expect(it0.rerolls).toBe(i + 1); }
    expect(repairItem(it0)).toEqual(it0); expect(act(A.rerollTrait(it0.uid, 9)).ok).toBe(false); p.resources.gold = 0; const kept = structuredClone(it0); expect(act(A.rerollTrait(it0.uid, 0)).ok).toBe(false); expect(it0).toEqual(kept);
  });
  it('steigen Wert und Bewertung nur mäßig', () => { const { c } = hero(), it0 = item({ slot: 'chest', rarity: 'legendary' }), bare = set(it0, []); expect(A.sellValue(it0) / A.sellValue(bare)).toBeGreaterThan(1.05); expect(A.sellValue(it0) / A.sellValue(bare)).toBeLessThan(1.25); expect(A.salvageValue(it0).essence!).toBeGreaterThan(A.salvageValue(bare).essence!); expect(A.itemScore(c, it0)).toBeGreaterThan(A.itemScore(c, bare)); });
});

describe('Vergleich und Text', () => {
  it('nennt neue und verlorene Prägungen und lässt die Prozente unberührt', () => {
    const { p, c } = hero(), cur = set(item({ slot: 'helm', rarity: 'uncommon' }), [{ id: 'tr_ward', value: 2 }]); c.equipment.helm = cur; const same = { ...cur, uid: 'neu', rarity: 'epic' as const, traits: [{ id: 'tr_deflect', value: 7 }, { id: 'tr_ward', value: 4 }] }, cmp = A.compareItem(p, c, same)!;
    expect(Math.abs(cmp.damage) + Math.abs(cmp.toughness)).toBeLessThan(1e-9); expect(cmp.effectChange).toBe(false); expect(cmp.traitShift).toBe(5); expect(cmp.traits.map((t) => [t.id, t.from, t.to])).toEqual(expect.arrayContaining([['tr_deflect', 0, 7], ['tr_ward', 2, 4]]));
    expect(verdictOf(same, cmp)).toBe('effect'); expect(verdictNotes(same, cmp).join(' ')).toContain('in den Prozenten nicht'); const tiny = { ...cmp, damage: 2, toughness: 1, traitShift: -6 }; expect(verdictOf(same, tiny)).toBe('effect'); expect(verdictOf(same, { ...tiny, damage: 20 })).toBe('up'); expect(verdictOf(same, { ...tiny, traitShift: 0 })).toBe('up');
  });
  it('steht jede als ganzer deutscher Satz da', () => { for (const t of TRAITS) for (const r of RARITIES) { const range = traitRange(t, r); if (!range) continue; const s = traitText({ id: t.id, value: range[0] * 1.02 }); expect(s).toMatch(/^[A-ZÄÖÜ].*\.$/); expect(s).not.toMatch(/\{|undefined|NaN|\d\.\d/); } expect(traitText({ id: 'tr_pursuit', value: 18 })).toBe('Nach dem Ausweichen verursachst du 2 s lang 18 % mehr Schaden.'); });
});

it('kommt ein Fund mit seinen Prägungen beim Mitspieler an', () => {
  const r = rig({ latency: 0.06, jitter: 0, loss: 0 }), it0 = item({ rarity: 'mythic' }); r.run(0.7); expect(me(r.client)).toBeTruthy(); r.host.world.spawnPickup({ x: r.link.player.x, z: r.link.player.z, amount: 1, ownerId: r.link.player.id, t: 1, kind: 'item', item: it0 }); r.run(0.6);
  const got = r.client.state.run.loot[r.client.localId]!.items; expect(got.map((i) => i.traits)).toEqual([it0.traits]); expect(gearMark(got[0]!)).toBe(gearMark(it0));
});
