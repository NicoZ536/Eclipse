import { describe, expect, it } from 'vitest';
import './meta.helpers';
import { run, setupFor, world } from './helpers';
import { CLASS_IDS, CLASS_WEAPONS, RARITIES, REGION_RESOURCE, type Rarity } from '../src/contracts/ids';
import type { ItemInstance } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { AFFIXES } from '../src/data/affixes';
import { ITEM_BASES, ITEM_SLOT_TYPES, RARITY_DEF, affixRange, findBase, generateItem, rank, rollRarity } from '../src/data/items';
import { pace } from '../src/data/pace';
import { inflect } from '../src/data/items/names';
import { LEGENDARY_CLASSES, SETS, countSets, setEffects } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SOURCE_TEXT, type Source } from '../src/data/items/sources';
import type { World } from '../src/sim/World';
import { dropLevel, rollChest, rollDrops, rollItem, updatePickups } from '../src/sim/loot';
import { Effects } from '../src/sim/registry';

const N = 20000;
describe('Gegenstände', () => {
  it('kennt Waffen aller Typen, zwei Nebenhände je Klasse und drei Rüstungsgewichte in jeder Güteklasse', () => {
    const old = ITEM_BASES.filter((b) => !b.from); // überall zu haben; Örtliches prüft meta.arsenal
    for (const c of CLASS_IDS) for (const tier of [0, 1, 2]) { for (const w of CLASS_WEAPONS[c]) expect(old.filter((b) => b.weapon === w && b.tier === tier && b.classId === c)).toHaveLength(1); expect(old.filter((b) => b.slot === 'offhand' && b.classId === c && b.tier === tier)).toHaveLength(2); }
    for (const s of ['helm', 'chest', 'gloves', 'legs', 'boots']) for (const w of ['heavy', 'light', 'cloth']) expect(old.filter((b) => b.slot === s && b.weight === w)).toHaveLength(3);
    expect(new Set(old.map((b) => b.name)).size).toBeGreaterThan(old.length * 0.97);
  });
  it('erzeugt gültige Gegenstände über alle Klassen, Level und Seltenheiten', () => {
    const rng = new Rng(5), stats = new Set(AFFIXES.map((a) => a.stat)), names = new Set<string>();
    for (let i = 0; i < 6000; i++) {
      const classId = CLASS_IDS[i % 4]!, itemLevel = 1 + (i % 50), it = generateItem(rng, { itemLevel, classId, rarity: RARITIES[i % 6] }), base = findBase(it.baseId)!, [lo, hi] = RARITY_DEF[it.rarity].affixes;
      expect(base.slot).toBe(it.slot); expect(!it.classId || it.classId === classId).toBe(true); expect(it.slot === 'weapon').toBe(!!it.weapon); expect(it.affixes.length).toBeGreaterThanOrEqual(lo); expect(it.affixes.length).toBeLessThanOrEqual(hi); expect(new Set(it.affixes.map((a) => a.stat)).size).toBe(it.affixes.length);
      for (const a of it.affixes) { const [x, y] = affixRange(a.stat, itemLevel, it.rarity); expect(stats.has(a.stat)).toBe(true); expect(a.value).toBeGreaterThanOrEqual(x); expect(a.value).toBeLessThanOrEqual(y); expect(AFFIXES.find((d) => d.stat === a.stat)!.slots).toContain(it.slot); }
      expect(it.base.every((b) => b.value > 0)).toBe(true); expect(it.name).toMatch(/^[A-ZÄÖÜ]/); expect(it.name).not.toMatch(/undefined|\s\s/); expect(!!it.legendary || !!it.setId).toBe(rank(it.rarity) >= 4); names.add(it.name);
    }
    expect(names.size).toBeGreaterThan(2000);
  });
  it('ist bei gleichem Zufall identisch und beugt Beiwörter', () => { const mk = () => generateItem(new Rng(77), { itemLevel: 20, classId: 'arcanist' }); expect(mk()).toEqual(mk()); expect([inflect('flink', 'm'), inflect('flink', 'f'), inflect('weise', 'n'), inflect('zäh', 'p')]).toEqual(['Flinker', 'Flinke', 'Weises', 'Zähe']); });
  it('verteilt Seltenheiten nach Gewicht, Glück verschiebt nach oben', () => {
    const dist = (luck: number) => { const rng = new Rng(3), n: Record<string, number> = {}; for (let i = 0; i < N; i++) { const r = rollRarity(rng, { itemLevel: 30, luck }); n[r] = (n[r] ?? 0) + 1 / N; } return n as Record<Rarity, number>; }; const a = dist(0), b = dist(2);
    for (let i = 1; i < 5; i++) expect(a[RARITIES[i]!]).toBeLessThan(a[RARITIES[i - 1]!]); expect(a.common).toBeCloseTo(0.5, 1); expect(a.legendary).toBeGreaterThan(0.002); expect(a.legendary).toBeLessThan(0.009); expect(b.legendary).toBeGreaterThan(a.legendary * 2.5); expect(b.common).toBeLessThan(a.common * 0.8);
    const rng = new Rng(9); for (let i = 0; i < 3000; i++) { expect(rank(rollRarity(rng, { itemLevel: 1, luck: 5 }))).toBeLessThanOrEqual(2); expect(rollRarity(rng, { itemLevel: 1, min: 'legendary' })).toBe('legendary'); expect(rank(rollRarity(rng, { itemLevel: 40, min: 'rare', max: 'epic' }))).toBeGreaterThanOrEqual(2); }
  });
  it('bringt jeden legendären, mythischen und Set-Gegenstand hervor – für jede Klasse', () => {
    for (const classId of CLASS_IDS) { for (const l of LEGENDARIES) { const it = generateItem(new Rng(1), { itemLevel: 30, classId, legendary: l.id }); expect(it).toMatchObject({ name: l.item, slot: l.slot, rarity: l.mythic ? 'mythic' : 'legendary' }); expect(it.legendary!.id).toBe(l.id); expect(it.legendary!.value).toBeGreaterThanOrEqual(Math.floor(l.value * 0.9)); }
      for (const s of SETS) for (const p of s.pieces) expect(generateItem(new Rng(2), { itemLevel: 30, classId, set: s.id, slot: p.slot })).toMatchObject({ name: p.name, setId: s.id, slot: p.slot, rarity: 'legendary' }); }
    const at = Object.keys(SOURCE_TEXT) as Source[], seen = new Set<string>(), rng = new Rng(4); for (let i = 0; i < 24000; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: 'legendary', at }); seen.add(it.legendary?.id ?? `${it.setId}:${it.slot}`); } expect(seen.size).toBe(LEGENDARIES.length + SETS.reduce((n, s) => n + s.pieces.length, 0));
    for (const [id, classes] of Object.entries(LEGENDARY_CLASSES)) { const l = LEGENDARIES.find((x) => x.id === id)!; for (const classId of CLASS_IDS) { let n = 0; for (let i = 0; i < 300; i++) if (generateItem(rng, { itemLevel: 40, classId, slot: l.slot, rarity: l.mythic ? 'mythic' : 'legendary', at: l.from ? [l.from] : undefined }).legendary?.id === id) n++; expect(n > 0).toBe(classes.includes(classId)); } }
  });
});

describe('Set-Boni', () => {
  const worn = (id: string, n: number): ItemInstance[] => SETS.find((s) => s.id === id)!.pieces.slice(0, n).map((p) => generateItem(new Rng(8), { itemLevel: 30, classId: 'guardian', set: id, slot: p.slot }));
  it('zählen verschiedene Teile und schalten bei zwei und vier', () => { for (const s of SETS) { expect(setEffects(worn(s.id, 1))).toEqual([]); expect(setEffects(worn(s.id, 3)).map((e) => e.id)).toEqual([`set_${s.id}_2`]); expect(setEffects(worn(s.id, 4))).toHaveLength(2); for (const b of s.bonuses) expect(Effects.find(b.effect.id)).toBeDefined(); } const r = worn('ash_voices', 4)[3]!; expect(countSets([r, { ...r, uid: 'x' }]).get('ash_voices')).toBe(1); });
  it('wirken im Lauf', () => {
    const oath = world({ empty: true, setup: { effects: setEffects(worn('last_oath', 4)) } }), plain = world({ empty: true }); expect(oath.p.stats.maxHp).toBeCloseTo(plain.p.stats.maxHp * 1.12); oath.w.damage(null, oath.p, { amount: oath.p.stats.maxHp * 0.7, flat: true, element: 'arcane' }); expect(oath.p.shield).toBeGreaterThan(oath.p.stats.maxHp * 0.1);
    oath.w.state.time += 20; oath.p.shield = 0; oath.p.mem.shieldT = 0.2; oath.w.damage(null, oath.p, { amount: 5, flat: true, element: 'arcane' }); const full = oath.p.shield; run(oath.w, 3); expect(full).toBeGreaterThan(0); expect(oath.p.shield).toBe(full); run(oath.w, 9); expect(oath.p.shield).toBe(0);
    const pilgrim = world({ empty: true, setup: { effects: [{ id: 'lg_pilgrims_burden', value: 20 }] } }), hit = () => { pilgrim.w.grid.rebuild(pilgrim.w.state.actors); return Effects.get('lg_pilgrims_burden').incoming!({ w: pilgrim.w, a: pilgrim.p, value: 20, source: null, element: 'physical' }); }; expect(hit()).toBe(1); for (let i = 0; i < 6; i++) pilgrim.w.spawnEnemy('lost', pilgrim.p.x + 1 + i * 0.3, pilgrim.p.z); expect(hit()).toBeCloseTo(0.8);
    const hunt = world({ empty: true, setup: { effects: setEffects(worn('moonless_hunt', 4)) } }); for (const e of [0, 1]) { void e; Effects.get('set_moonless_hunt_4').onDodge!({ w: hunt.w, a: hunt.p, value: 3 }); } expect(hunt.w.has(hunt.p, 'empower')).toBe(true);
    const ash = world({ empty: true }), foe = ash.w.spawnEnemy('colossus', ash.p.x + 2.5, ash.p.z), hp = foe.hp; ash.w.grid.rebuild(ash.w.state.actors); const ability = { slot: 'active' } as any; for (let i = 0; i < 3; i++) Effects.get('set_ash_voices_4').onCast!({ w: ash.w, a: ash.p, value: 160, ability }); expect(foe.hp).toBe(hp); Effects.get('set_ash_voices_4').onCast!({ w: ash.w, a: ash.p, value: 160, ability }); expect(foe.hp).toBeLessThan(hp);
  });
});

describe('Beutewürfe', () => {
  const lvl = (level: number, o = {}) => ({ setup: { level, ...o }, empty: true });
  it('wirft je Spieler getrennt, klassengerecht und in der Region richtige Rohstoffe', () => {
    const { w, p } = world({ ...lvl(16), region: 'ashlands' }), q = w.addPlayer(setupFor('shade', { level: 12 })); for (let i = 0; i < 40; i++) rollDrops(w, 'cursed_knight', p.x, p.z, 'elite');
    const own = (id: number) => w.state.pickups.filter((x) => x.ownerId === id); expect(own(p.id).length + own(q.id).length).toBe(w.state.pickups.length); const res = new Set(w.state.pickups.map((x) => x.resource).filter(Boolean)); expect(res).toEqual(new Set(['gold', 'essence', 'shards', REGION_RESOURCE.ashlands]));
    for (const x of own(q.id)) if (x.item) { expect([null, 'shade']).toContain(x.item.classId); expect(x.item.itemLevel).toBeLessThanOrEqual(16); expect(rank(x.item.rarity)).toBeGreaterThanOrEqual(1); } for (const x of own(p.id)) if (x.item) expect([null, 'guardian']).toContain(x.item.classId);
  });
  it('steigert die Beute von Gegner über Elite zu Boss und Truhenstufe', () => {
    const value = (f: (w: World, p: { id: number; x: number; z: number }) => void) => { const { w, p } = world(lvl(10)); for (let i = 0; i < 60; i++) f(w, p); return { gold: w.state.pickups.reduce((s, x) => s + (x.resource === 'gold' ? x.amount : 0), 0) / 60, items: w.state.pickups.filter((x) => x.item).length / 60, w }; };
    const [n, e, b, c1, c2, c3, c4] = [value((w, p) => rollDrops(w, 'lost', p.x, p.z, 'normal')), value((w, p) => rollDrops(w, 'lost', p.x, p.z, 'elite')), value((w, p) => rollDrops(w, 'hollow_stag', p.x, p.z, 'boss')), ...[1, 2, 3, 4].map((t) => value((w, p) => rollChest(w, p.id, t, p.x, p.z)))] as const;
    expect(n.gold).toBeLessThan(e.gold); expect(e.gold).toBeLessThan(b.gold); expect(n.items).toBeLessThan(0.2); expect(e.items).toBeGreaterThanOrEqual(1); expect(b.items).toBeGreaterThanOrEqual(3); expect(c1!.gold).toBeLessThan(c2!.gold); expect(c2!.gold).toBeLessThan(c3!.gold); expect(c3!.gold).toBeLessThan(c4!.gold); expect(b.w.state.pickups.filter((x) => x.item).every((x) => rank(x.item!.rarity) >= 2)).toBe(true);
    const s = world(lvl(10)); for (let i = 0; i < 200; i++) rollDrops(s.w, 'shadeling', s.p.x, s.p.z, 'normal'); expect(s.w.state.pickups.every((x) => x.kind === 'health')).toBe(true);
  });
  it('schützt vor Pechsträhnen und nimmt den Stand aus dem Spielstand mit', () => {
    for (const seed of [1, 2, 3, 4, 5]) { const { w, p } = world({ ...lvl(10), seed }); let since = 0, max = 0; for (let i = 0; i < 1500; i++) { since = rank(rollItem(w, p, { level: 10 }).rarity) >= 4 ? 0 : since + 1; max = Math.max(max, since); } expect(max).toBeLessThanOrEqual(pace().pity.hard); }
    const { w, p } = world(lvl(10, { pity: pace().pity.hard })); expect(rank(rollItem(w, p, { level: 10 }).rarity)).toBeGreaterThanOrEqual(4); expect(w.mem.pity[p.id]).toBe(0);
  });
  it('wirkt Goldfund und Schwierigkeit aus, deckelt Gegenstandslevel', () => {
    const gold = (goldFind: number) => { const { w, p } = world(lvl(10, { goldFind })); for (let i = 0; i < 100; i++) rollDrops(w, 'lost', p.x, p.z, 'elite'); return w.state.pickups.reduce((s, x) => s + (x.resource === 'gold' ? x.amount : 0), 0); }; expect(gold(0.5) / gold(0)).toBeCloseTo(1.5, 1);
    expect(dropLevel(45, 10)).toBe(14); expect(dropLevel(45, 30)).toBe(45); expect(dropLevel(3, 30)).toBe(3);
  });
});

describe('Aufsammeln', () => {
  it('verbucht Beute beim Besitzer, lässt fremde und unnötige Heilung liegen', () => {
    const { w, p } = world({ empty: true }), q = w.addPlayer(setupFor('shade')); q.x = p.x + 0.3; q.z = p.z; const at = { x: p.x, z: p.z, t: 1 };
    w.spawnPickup({ kind: 'resource', resource: 'gold', amount: 7, ownerId: q.id, ...at }); w.spawnPickup({ kind: 'health', amount: 0.2, ...at }); w.spawnPickup({ kind: 'potion', amount: 1, ownerId: p.id, ...at }); const potions = p.potions; updatePickups(w, 1 / 60);
    expect(w.lootOf(q.id).resources.gold).toBe(7); expect(w.lootOf(p.id).resources.gold).toBeUndefined(); expect(p.potions).toBe(potions + 1); expect(w.state.pickups.map((x) => x.kind)).toEqual(['health']); p.hp *= 0.5; const hp = p.hp; updatePickups(w, 1 / 60); expect(p.hp).toBeGreaterThan(hp); expect(w.state.pickups).toHaveLength(0);
  });
  it('übergibt nach dem Sieg alles Liegengebliebene', () => { const { w, p } = world({ empty: true }); for (let i = 0; i < 5; i++) rollDrops(w, 'hollow_stag', p.x + 20, p.z, 'boss'); const n = w.state.pickups.filter((x) => x.item).length; w.endRun(true); updatePickups(w, 1 / 60); expect(w.lootOf(p.id).items).toHaveLength(n); expect(w.state.pickups.every((x) => x.kind === 'health' || x.kind === 'potion')).toBe(true); });
});
