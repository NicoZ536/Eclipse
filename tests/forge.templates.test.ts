import { afterEach, describe, expect, test } from 'vitest';
import { ITEM_BASES } from '../src/data/items';
import { newId } from '../src/pack/shape/entities';
import { type AbilitiesData, type AbilityCard, shape as abilityShape } from '../src/pack/shape/abilities';
import { type ClassesData, shape as classShape } from '../src/pack/shape/classes';
import { type CreaturesData, shape as creatureShape } from '../src/pack/shape/creatures';
import { type GearData, shape as gearShape } from '../src/pack/shape/gear';
import { checkProject } from '../src/pack/scripting/links';
import abilities, { cardOf as abilityCard } from '../src/pack/sim/forge/abilities';
import classes, { cardOfClass, cardOfMate } from '../src/pack/sim/forge/classes';
import creatures, { cardOf as creatureCard } from '../src/pack/sim/forge/creatures';
import gear, { cardOfBase } from '../src/pack/sim/forge/gear';
import { flowOf } from '../src/pack/shape/kit/flow';
import type { KindId } from '../src/editor/modules/forge/game';
import { VALUES, addStep, arrange, copyStep, dropStep, feed, follows } from '../src/editor/modules/forge/flowmodel';
import { MINDS } from '../src/editor/modules/forge/minds';
import { TEMPLATES } from '../src/editor/modules/forge/templates';
import { SEEDS, judge, plansFor } from '../src/editor/modules/forge/trial';
import { fight } from '../src/editor/modules/balance/game/fight';
import { Abilities, Classes, Companions, Enemies } from '../src/sim/registry';
import { field, hero, host, mount } from './forge.kit';
import { tryCast } from '../src/sim/combat/actions';

const A = mount(abilities), C = mount(classes), G = mount(gear), K = mount(creatures);
interface Built { abilities: AbilitiesData; creatures: CreaturesData; gear: GearData; classes: ClassesData }
const TABLE: Record<string, [keyof Built, string]> = { ability: ['abilities', 'made'], creature: ['creatures', 'made'], boss: ['creatures', 'made'], effect: ['classes', 'effects'], status: ['classes', 'statuses'], kind: ['classes', 'kinds'], class: ['classes', 'classes'], spec: ['classes', 'specs'], talent: ['classes', 'talents'], boon: ['classes', 'boons'], synergy: ['classes', 'synergies'], companion: ['classes', 'companions'], summon: ['classes', 'summons'], weapon: ['gear', 'weapons'], item: ['gear', 'items'], legend: ['gear', 'legends'], set: ['gear', 'sets'], trait: ['gear', 'traits'], affix: ['gear', 'affixes'], special: ['gear', 'specials'], token: ['gear', 'tokens'] };
const nothing = (): Built => ({ abilities: abilityShape.empty(), creatures: creatureShape.empty(), gear: gearShape.empty(), classes: classShape.empty() });
const card = (k: KindId, id: string) => { const f: Partial<Record<KindId, () => object | undefined>> = { ability: () => { const d = Abilities.find(id); return d && abilityCard(d); }, item: () => { const b = ITEM_BASES.find((x) => x.id === id); return b && cardOfBase(b); }, class: () => cardOfClass(Classes.get(id as 'guardian')), companion: () => cardOfMate(Companions.get(id as 'c_guardian')) }; return (f[k]?.() ?? null) as Record<string, unknown> | null; };
function build(t: (typeof TEMPLATES)[number]): { all: Built; id: string } {
  const all = nothing(), used = new Set<string>(), id = t.make({ card, put(k, c, had) { const o = c as { name?: string; item?: string; label?: string }, key = had ?? newId(o.name ?? o.item ?? o.label ?? 'neu', (x) => used.has(x)); used.add(key); const [s, table] = TABLE[k]!; (all[s] as unknown as Record<string, Record<string, object>>)[table]![key] = JSON.parse(JSON.stringify(c)) as object; return key; } });
  return { all, id };
}
const apply = (b: Built) => { A.set(abilityShape.check(b.abilities), null); C.set(classShape.check(b.classes), null); G.set(gearShape.check(b.gear), null); K.set(creatureShape.check(b.creatures), null); };
afterEach(() => apply(nothing()));
const faults = (b: Built) => [...abilities.verify!(b.abilities, host), ...classes.verify!(b.classes, host), ...gear.verify!(b.gear, host), ...creatures.verify!(b.creatures, host), ...checkProject(b as unknown as Record<string, unknown>)].filter((f) => f.level === 'error').map((f) => f.text);

describe('Vorlagen', () => {
  test.each(TEMPLATES.map((t) => [t.id, t] as const))('%s: gültig, ohne Lücken und anwendbar', (_n, t) => {
    const { all, id } = build(t); expect(faults(all)).toEqual([]); apply(all); const [s, table] = TABLE[t.kind]!; expect((all[s] as unknown as Record<string, object>)[table]).toHaveProperty(id);
    // Prüfen ändert nichts: Was die Vorlage schreibt, kommt unverändert durch die Formprüfung.
    for (const [k, sh] of [['abilities', abilityShape], ['creatures', creatureShape], ['classes', classShape], ['gear', gearShape]] as const) { const once = JSON.parse(JSON.stringify(sh.check(all[k]))) as unknown; expect(JSON.parse(JSON.stringify(sh.check(once)))).toEqual(once); }
  });
  test('Jede Fähigkeit aus einer Vorlage tut, was sie soll', () => {
    for (const t of TEMPLATES.filter((x) => x.kind === 'ability' && x.id !== 'ability.empty')) {
      const { all, id } = build(t); apply(all); const w = field(5), p = hero(w, 'guardian'), e = w.spawnEnemy('lost', p.x, p.z - 2.2, { level: 1, roomId: 0 }), d = Abilities.get(id); e.mem.brain = 'dummy'; e.stats.maxHp = e.hp = 1e6; p.stats.maxHp = 1e5; p.hp = 5e4; p.energy = 500; p.ult = 100; p.facing = Math.PI; const before = w.state.actors.length;
      tryCast(w, p, id, e.x, e.z, e.id); let most = before; for (let i = 0; i < 180; i++) { w.step(); most = Math.max(most, w.state.actors.length); } const did = e.hp < 1e6 || p.hp > 5e4 || most > before || p.statuses.length > 0; expect(did, `${t.id} (${d.name})`).toBe(true); expect((w.mem.skripte as { faults?: object } | undefined)?.faults ?? {}).toEqual({});
    }
  });
  test('Gegner aus jeder Vorlage und jedem Verhalten greifen an', () => {
    for (const t of TEMPLATES.filter((x) => x.kind === 'creature' || x.kind === 'boss')) {
      const { all, id } = build(t); apply(all); const w = field(7), p = hero(w, 'guardian'); p.stats.maxHp = p.hp = 1e6; const e = w.spawnEnemy(id as 'lost', p.x, p.z - 6, { level: 3, roomId: 0 }); e.mem.alert = true; let hurt = false; for (let i = 0; i < 60 * 25 && !hurt; i++) { w.step(); if (p.hp < 1e6) hurt = true; } expect(hurt, t.id).toBe(true);
    }
    for (const m of MINDS) expect(JSON.stringify(m.make([]))).not.toContain('undefined');
  });
});
describe('Kopien', () => {
  test('Eine Kopie jeder Fähigkeit und jedes Gegners lässt sich anwenden', () => {
    const b = nothing(); let n = 0; for (const d of Abilities.all().slice(0, 390)) b.abilities.made[`x_k${n++}`] = abilityCard(d); for (const d of Enemies.all()) b.creatures.made[`x_g${n++}`] = creatureCard(d); expect(faults(b)).toEqual([]); apply(b); expect(Enemies.all().length).toBeGreaterThan(200);
  });
});
describe('Schritte', () => {
  const chain = () => flowOf([['k_act'], ['k_strike', { r: 3 }], ['k_boost']]);
  test('Einfügen, Verdoppeln und Entfernen halten die Kette zusammen', () => {
    const f = chain(), id = addStep(f, 'k_mend', { id: 'b2', port: 'hit' }); expect(follows(f, 'b2', 'hit').map((n) => n.id)).toEqual([id]); dropStep(f, 'b2'); expect(f.nodes.map((n) => n.id)).toEqual(['b1', 'b3']); expect(f.wires).toEqual([{ a: 'b1', ap: 'out', b: 'b3', bp: 'in' }]);
    const c = copyStep(f, 'b3')!; expect(follows(f, 'b1', 'out').map((n) => n.id)).toEqual(['b3', c]); arrange(f); expect(new Set(f.nodes.map((n) => `${n.x},${n.y}`)).size).toBe(3); dropStep(f, 'b1', true); expect(f.nodes).toEqual([]);
  });
  test('Ein gelöster Wert nimmt seinen Rechenbaustein mit', () => {
    VALUES.add('k_find'); const f = chain(); f.nodes.push({ id: 'v', type: 'k_find', x: 0, y: 0 }); feed(f, 'b3', 'who', { id: 'v', port: 'v' }); expect(f.wires.length).toBe(3); feed(f, 'b3', 'who', null); expect(f.nodes.some((n) => n.id === 'v')).toBe(false);
  });
});
describe('Prüfstand', () => {
  const rivals = (o: object) => ({ ids: ['shield_bash', 'iron_charge', 'earthsplitter'], names: { shield_bash: 'Schildstoß' }, cls: 'guardian', level: 10, region: 'woods', n: 1, moves: [], ...o });
  const run = (kind: KindId, id: string, v: ReturnType<typeof rivals>, seeds = SEEDS.slice(0, 2)) => judge(kind, id, 'Probe', v, plansFor(kind, id, v).map((p) => ({ results: seeds.map((s) => fight(p, s)), faults: [] })));
  const strike = (dmg: number): AbilityCard => { const c = build(TEMPLATES.find((t) => t.id === 'ability.strike')!).all.abilities.made, card = Object.values(c)[0]!; card.nodes[1]!.values = { r: 3, arc: 120, dmg }; return card; };
  test('Erkennt viel zu starke und zu schwache Fähigkeiten', () => {
    const b = nothing(); b.abilities.made = { x_stark: strike(1400), x_schwach: strike(15) }; apply(b); const strong = run('ability', 'x_stark', rivals({})), weak = run('ability', 'x_schwach', rivals({})); expect(strong.verdicts[0]).toMatchObject({ tone: 'bad', text: expect.stringContaining('Viel zu stark') as string }); expect(weak.verdicts[0]!.text).toMatch(/schwach|keinen messbaren/); expect(strong.table[0]!.mine).toBe(true);
  });
  test('Warnt vor unfairen Gegnern', () => {
    const { all, id } = build(TEMPLATES.find((t) => t.id === 'creature.melee')!), a = Object.values(all.abilities.made)[0]!, key = Object.keys(all.abilities.made)[0]!; a.windup = 0.1; a.nodes[1]!.values = { r: 4, arc: 200, dmg: 900 }; apply(all); const r = run('creature', id, rivals({ ids: ['lost', 'veil_walker'], names: {}, n: 4, level: 1, moves: [{ id: key, name: 'Hieb', windup: 0.1, dmg: 9 }] })); expect(r.verdicts.map((v) => v.text).join(' ')).toMatch(/Unfair/); expect(r.verdicts.map((v) => v.text).join(' ')).toMatch(/holt nur 0,10 s aus/);
  });
});
