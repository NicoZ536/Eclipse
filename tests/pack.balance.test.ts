import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import { pace } from '../src/data/pace';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { shape } from '../src/pack/shape/balance';
import applier, { POWER, balanceTables, boundsOf, leaves } from '../src/pack/sim/balance';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { spec } from './helpers';

const host: SimHost = { registry }, pack = new Pack<SimHost>(host, [applier as unknown as Applier<object, SimHost>], (e) => { throw e; }), set = (values: Record<string, number>) => pack.set('balance', { values });
/** Alle Zahlen des Spiels, wie das Balancing sie sieht */
const all = () => JSON.stringify(balanceTables(registry).map((t) => [t.id, t.rows().map((r) => [r.id, leaves(r.root)])]));
const before = all();
afterEach(() => { set({}); pack.enter(null); expect(all(), 'danach ist alles wie im Spiel').toBe(before); });

describe('Balancing', () => {
  it('kennt alle Register und jeden Eintrag nur einmal', () => {
    for (const t of balanceTables(registry)) { const ids = t.rows().map((r) => r.id); expect(ids.length, t.id).toBeGreaterThan(0); expect(new Set(ids).size, t.id).toBe(ids.length); expect(t.rows().some((r) => leaves(r.root).length), t.id).toBe(true); }
  });
  it('jeder ursprüngliche Wert liegt in seinen eigenen Grenzen', () => {
    const odd: string[] = []; for (const t of balanceTables(registry)) for (const r of t.rows()) for (const [p, v] of leaves(r.root)) { const b = boundsOf(p, v); if ((v < b.min && v !== 0) || v > b.max || (b.int && !Number.isInteger(v))) odd.push(`${t.id}/${r.id}/${p}=${v} ${JSON.stringify(b)}`); } expect(odd).toEqual([]);
  });
  it('beschriftet jede Zeile deutsch, ohne Kennungen des Programms', () => { const odd = balanceTables(registry).flatMap((t) => t.rows().filter((x) => x.note !== undefined && /_|^(swarm|skirmisher|tank|ranged|support|drainer|bruiser|dummy|common|uncommon|rare|epic|legendary|mythic)$/.test(x.note)).map((x) => `${t.id}/${x.id}: ${x.note}`)); expect(odd).toEqual([]); });
  it('ändert flache und verschachtelte Werte und lässt Geteiltes in Ruhe', () => {
    const a = registry.Abilities.get('sword_shield_l2'), hits = a.hits; set({ 'Abilities/sword_shield_l2/hits.0.damage': 3, 'Enemies/lost/hp': 999, 'Pace/pace/quest.foeHp': 1.5 });
    expect(a.hits![0]!.damage).toBe(3); expect(hits![0]!.damage).toBe(0.8); expect(a.hits![0]!.shape).toEqual(hits![0]!.shape); expect(registry.Enemies.get('lost').hp).toBe(999); expect(pace().quest.foeHp).toBe(1.5);
    set({ 'Enemies/lost/hp': 10 }); expect(registry.Enemies.get('lost').hp).toBe(10); expect(a.hits).toBe(hits);
  });
  it('ändert auch berechnete Felder und gibt sie zurück', () => { const c = registry.Classes.get('shade'), hp = c.base.maxHp; set({ 'Classes/shade/base.maxHp': 500, 'Regions/frostcrown/level': 40 }); expect(c.base.maxHp).toBe(500); expect(registry.Regions.get('frostcrown').level).toBe(40); set({}); expect(c.base.maxHp).toBe(hp); expect(Object.getOwnPropertyDescriptor(c, 'base')!.get).toBeTypeOf('function'); });
  it('vervielfacht die Wirkung von Talenten und Segen', () => { const t = registry.Boons.all().find((b) => b.effects(1).some((e) => e.value))!, was = t.effects(2); set({ [`Boons/${t.id}/${POWER}`]: 2 }); expect(t.effects(2).map((e) => e.value)).toEqual(was.map((e) => e.value * 2)); });
  it('wirkt sofort auf Gegner, die schon da sind, und auf neue', () => {
    const w = new World(spec('woods', 5)); pack.enter(w); const a = w.spawnEnemy('lost', w.map.spawn.x, w.map.spawn.z, { level: 5 }), hp = a.stats.maxHp, base = registry.Enemies.get('lost').hp; a.hp = hp / 2;
    set({ 'Enemies/lost/hp': base * 3 }); expect(a.stats.maxHp / hp).toBeCloseTo(3, 1); expect(a.hp / a.stats.maxHp).toBeCloseTo(0.5, 1); expect(w.spawnEnemy('lost', w.map.spawn.x, w.map.spawn.z, { level: 5 }).stats.maxHp / hp).toBeCloseTo(3, 1); set({}); expect(a.stats.maxHp / hp).toBeCloseTo(1, 1);
  });
  it('meldet kaputte Verweise und Unmögliches', () => {
    expect(applier.verify!({ values: { 'Enemies/gibtsnicht/hp': 1, 'Enemies/lost/hp': 0, 'Enemies/lost/quatsch': 1 } }, host).map((f) => f.level)).toEqual(['error', 'error', 'error']); expect(applier.verify!({ values: { 'Enemies/lost/hp': 80 } }, host)).toEqual([]);
    for (const bad of [null, {}, { values: { 'a/b/c': 'x' } }, { values: { 'Enemies/lost/__proto__.x': 1 } }, { values: { 'ohne pfad': 1 } }, { values: { 'a/b/c': Infinity } }]) expect(() => shape.check(bad)).toThrow();
  });
});
