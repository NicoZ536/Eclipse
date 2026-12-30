import { afterEach, describe, expect, test } from 'vitest';
import { checkProject } from '../src/pack/scripting/links';
import { Brains, Enemies, Regions } from '../src/sim/registry';
import { bossSpecs } from '../src/sim/ai/bosses/core';
import type { EnemyId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import abilities from '../src/pack/sim/forge/abilities';
import applier, { cardOf } from '../src/pack/sim/forge/creatures';
import { type CreatureCard, type Mind, MIND, shape } from '../src/pack/shape/creatures';
import { flowOf } from '../src/pack/shape/kit/flow';
import { field, hero, host, mount, sum } from './forge.kit';

const on = mount(applier), put = (d: { made?: Record<string, CreatureCard>; changed?: Record<string, CreatureCard> }) => on.set(shape.check({ made: {}, changed: {}, ...structuredClone(d) }), null); void abilities;
afterEach(() => put({}));
/** Kampf einer Art gegen zwei stehende Helden, Prüfsumme über alle Schritte */
function duel(id: string, steps = 420): number {
  const d = Enemies.get(id), w = field(5, d.midboss?.region ?? 'woods'), p = hero(w), q = hero(w, 'arcanist'); q.x += 2; p.hp = q.hp = p.stats.maxHp = q.stats.maxHp = 1e6; w.spawnEnemy(id as EnemyId, p.x, p.z - 5, { level: 5, roomId: 0 }); let h = 0; for (let i = 0; i < steps; i++) { if (i % 90 === 30) { p.x += i % 180 === 30 ? 4 : -4; } w.step(); if (i % 6 === 0) h = sum(w, h); w.drain(); } return h;
}
describe('Arten des Spiels', () => {
  test('jede angepasste Fassung kämpft genau wie das Original, Bosse eingeschlossen', () => {
    const all = Enemies.all(), before = new Map(all.map((d) => [d.id, duel(d.id)])), order = Enemies.ids(); put({ changed: Object.fromEntries(all.map((d) => [d.id, cardOf(d)])) }); expect(all.filter((d) => duel(d.id) !== before.get(d.id)).map((d) => d.id)).toEqual([]);
    put({}); expect(Enemies.ids()).toEqual(order); Enemies.all().forEach((d, i) => expect(d).toBe(all[i]));
  }, 120_000);
  test('jeder Boss lässt sich als Karte lesen: Phasen, Angriffe, Titel', () => { for (const d of Enemies.all()) if (d.boss) { const c = cardOf(d); expect(c.boss!.phases.length).toBe(d.boss.phases.length + 1); expect(c.boss!.moves.length).toBe(bossSpecs.get(d.boss.id)!.moves.length); expect(c.boss!.moves.length).toBeGreaterThan(0); } });
});
const foe = (more: Partial<CreatureCard>): CreatureCard => ({ name: 'Probe', desc: '', family: 'lost', role: 'skirmisher', figure: 'lost', hp: 100, power: 10, armor: 0, speed: 4, radius: 0.45, scale: 1, poise: 50, xp: 10, cost: 1, sense: 20, keep: 2, abilities: ['lost_claw'], mind: { k: 'first', kids: [{ k: 'do', what: 'use', id: 'lost_claw' }, { k: 'do', what: 'approach' }] }, ...more });
function meet(id: string, sec: number, each?: (w: World, i: number) => void) { const w = field(), p = hero(w); on.world!(w); p.hp = p.stats.maxHp = 1e6; const a = w.spawnEnemy(id as EnemyId, p.x, p.z - 7, { level: 5, roomId: 0 }), events = []; for (let i = 0; i < sec * 60; i++) { each?.(w, i); w.step(); events.push(...w.drain()); } return { w, p, a, events }; }
describe('eigene Arten', () => {
  test('Nahkämpfer aus einem Verhaltensbaum läuft hin und schlägt zu', () => { put({ made: { x_probe: foe({}) } }); const { p, events } = meet('x_probe', 8); expect(events.some((e) => e.type === 'hit' && e.dstId === p.id)).toBe(true); });
  test('Bedingungen, Wechsel und Sperren entscheiden den Zweig', () => {
    const mind: Mind = { k: 'first', kids: [{ k: 'when', if: [{ c: 'hurt', v: 50 }], kids: [{ k: 'do', what: 'retreat' }] }, { k: 'when', if: [{ c: 'far', v: 5 }], kids: [{ k: 'do', what: 'approach', m: 5 }] }, { k: 'every', s: 3, kids: [{ k: 'do', what: 'use', id: 'lost_claw', slot: 'none' }] }, { k: 'pick', s: 1, kids: [{ k: 'do', what: 'orbit', m: 4 }, { k: 'do', what: 'keep', m: 4 }] }] }; put({ made: { x_probe: foe({ mind }) } });
    const { a, p, w } = meet('x_probe', 6), far = () => Math.hypot(a.x - p.x, a.z - p.z); expect(far()).toBeGreaterThan(3); a.hp = a.stats.maxHp * 0.2; const was = far(); for (let i = 0; i < 90; i++) { a.hp = a.stats.maxHp * 0.2; w.step(); } expect(far()).toBeGreaterThan(was);
  });
  test('Boss mit zwei Phasen: Auftritt, eigene Ansagen, Phasenwechsel, Ablauf ruft Helfer, Beute', () => {
    put({ made: { x_boss: foe({ family: 'boss', role: 'boss', hp: 2000, loot: [{ what: 'res:gold', chance: 100, n: 50 }, { what: 'w_hammer_1', chance: 100, n: 1, rarity: 'epic' }], boss: { title: 'Probe', epitaph: 'Ende', keep: 2, intro: 'Ich komme!', death: 'Ich gehe.', phases: [{ below: 1, rest: [0.5, 1], speed: 1, arena: 0, eclipse: 0 }, { below: 0.5, line: 'Zweite Phase!', rest: [0.3, 0.6], speed: 1.2, arena: 1, eclipse: 0.2 }], moves: [{ id: 'lost_claw', w: 1 }, { id: 'lost_lunge', w: 2, phases: [2] }] }, flow: flowOf([['k_life', { on: 'phase', phase: 2 }], ['k_call', { what: 'lost', n: 2, max: 2 }]]) }) } });
    const { events, w, a } = meet('x_boss', 14, (w2, i) => { const b = w2.state.actors.find((x) => x.defId === ('x_boss' as EnemyId))!; if (i === 300) b.hp = b.stats.maxHp * 0.4; if (i === 780) w2.damage(w2.players[0]!, b, { amount: 1e9, flat: true, element: 'physical' }); }), barks = events.flatMap((e) => (e.type === 'bark' ? [e.text] : [])); expect(barks).toEqual(expect.arrayContaining(['Ich komme!', 'Zweite Phase!', 'Ich gehe.']));
    expect(events.some((e) => e.type === 'bossPhase' && e.phase === 2)).toBe(true); expect(events.filter((e) => e.type === 'spawn').length).toBe(3); expect(a.dead).toBe(true); const found = [...w.state.pickups.map((x) => x.item), ...events.map((e) => (e.type === 'pickup' ? e.item : undefined))].flatMap((x) => (x ? [`${x.baseId} ${x.rarity}`] : [])); expect(found).toContain('w_hammer_1 epic');
  });
  test('vertritt den Boss eines Gebiets und zählt dort als dieser', () => { const reg = Regions.get('woods'); put({ made: { x_boss: foe({ boss: { title: 'P', epitaph: '', keep: 2, phases: [{ below: 1, rest: [1, 1], speed: 1, arena: 0, eclipse: 0 }], moves: [{ id: 'lost_claw', w: 1 }], stands: 'woods' } }) } }); const w = field(); on.world!(w); hero(w); const b = w.spawnEnemy(reg.boss!, 32, 26, { level: 3, roomId: 0 }); expect(b.defId).toBe('x_boss'); expect(b.boss!.id).toBe(reg.boss); });
  test('kommt im Gebiet vor und verschwindet spurlos wieder', () => { const reg = Regions.get('woods'), was = JSON.stringify(reg.enemies); put({ made: { x_probe: foe({ regions: { woods: 3 } }) } }); expect(reg.enemies.at(-1)).toEqual({ id: 'x_probe', w: 3 }); put({}); expect(JSON.stringify(reg.enemies)).toBe(was); expect(Brains.find('mind_x_probe')).toBeUndefined(); });
});
describe('fremde Dateien', () => {
  test('zu große Bäume, kaputte Phasen und falsche Handlungen fallen auf', () => {
    let deep: Mind = { k: 'first', kids: [] }; for (let i = 0; i < MIND.depth + 2; i++) deep = { k: 'first', kids: [deep] }; expect(() => shape.check({ made: { x_a: foe({ mind: deep }) } })).toThrow(/zu groß/); expect(() => shape.check({ made: { x_a: foe({ mind: { k: 'do', what: 'boese' } as never }) } })).toThrow(/gibt es nicht/); expect(() => shape.check({ made: { x_a: { ...foe({}), boss: { phases: [], moves: [] } } } })).toThrow(/Phase/); expect(() => shape.check({ made: { lost: foe({}) } })).toThrow(/Kennung/);
    const c = shape.check({ made: { x_a: { ...foe({}), hp: 1e99, speed: -4 } } }).made.x_a!; expect(c.hp).toBe(1e7); expect(c.speed).toBe(0);
  });
  test('der Prüfbericht nennt fehlende Fähigkeiten, leere Phasen und doppelte Stellvertreter', () => { const b = { title: 'P', epitaph: '', keep: 2, phases: [{ below: 1, rest: [1, 1] as [number, number], speed: 1, arena: 0, eclipse: 0 }, { below: 0.5, rest: [1, 1] as [number, number], speed: 1, arena: 0, eclipse: 0 }], moves: [{ id: 'x_weg', w: 1, phases: [1] }], stands: 'woods' }, data = shape.check({ made: { x_a: foe({ boss: b }), x_b: foe({ boss: { ...b, moves: [{ id: 'gibt_es_nicht', w: 1 }] }, name: 'Zwei' }) } }), l = [...applier.verify(data, host), /* eigene Kennungen prüft das ganze Projekt */ ...checkProject({ creatures: data })].map((f) => f.text).join('\n'); expect(l).toMatch(/gibt_es_nicht/); expect(l).toMatch(/x_weg/); expect(l).toMatch(/Phase 2 hat er keinen/); expect(l).toMatch(/vertritt schon/); });
});
