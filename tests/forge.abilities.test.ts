import { afterEach, describe, expect, test } from 'vitest';
import { Abilities } from '../src/sim/registry';
import applier, { cardOf } from '../src/pack/sim/forge/abilities';
import { type AbilityCard, checkAbility, shape } from '../src/pack/shape/abilities';
import { flowOf } from '../src/pack/shape/kit/flow';
import { stateOf } from '../src/pack/scripting/run';
import { tryCast } from '../src/sim/combat/actions';
import { field, hero, host, mount } from './forge.kit';

const on = mount(applier), put = (d: { made?: Record<string, AbilityCard>; changed?: Record<string, AbilityCard> }) => on.set(shape.check({ made: {}, changed: {}, ...structuredClone(d) }), null);
afterEach(() => put({}));
describe('Fähigkeiten des Spiels', () => {
  test('Zurücknehmen stellt genau den ursprünglichen Eintrag und die Reihenfolge wieder her', () => { const was = Abilities.all(); put({ made: { x_a: cardOf(was[3]!) }, changed: { [was[5]!.id]: { ...cardOf(was[5]!), cooldown: 99 } } }); expect(Abilities.get(was[5]!.id).cooldown).toBe(99); put({}); Abilities.all().forEach((d, i) => expect(d).toBe(was[i])); });
});
const blank = (more: Partial<AbilityCard>): AbilityCard => ({ name: 'Probe', desc: '', icon: 'fire', slot: 'active', element: 'fire', cooldown: 1, windup: 0.1, active: 0.2, recover: 0.1, anim: 'cast', range: 8, aim: 'point', tags: [], ...flowOf(), ...more });
function use(c: AbilityCard, steps = 90, dist = 3) {
  put({ made: { x_probe: c } }); const w = field(), p = hero(w, 'arcanist'), foe = w.spawnEnemy('lost', p.x, p.z - dist, { level: 5, roomId: 0 }), other = w.spawnEnemy('lost', p.x + 1.5, p.z - dist, { level: 5, roomId: 0 }); for (const a of [foe, other]) { a.stats.maxHp = a.hp = 1e5; a.mem.brain = 'probe_still'; } on.world!(w);
  for (let i = 0; i < 3; i++) w.step(); p.energy = 100; expect(tryCast(w, p, 'x_probe', foe.x, foe.z, foe.id)).toBe(true); const events = w.drain(); for (let i = 0; i < steps; i++) { w.step(); events.push(...w.drain()); } return { w, p, foe, other, events, dead: Object.values(stateOf(w).state).map((s) => s.dead).filter(Boolean) };
}
describe('Bausteine', () => {
  test('Treffer mit Folge: Kette beim Getroffenen, Zustand, Sprung und Beschwörung', () => {
    const r = use(blank({ ...flowOf([['k_act'], ['k_strike', { shape: 'circle', r: 5, dmg: 100, status: 'burn', dur: 4 }]], [['k_act'], ['delay', { s: 0.2 }], ['k_bolt', { n: 3, arc: 20, dmg: 50 }], ['k_field', { r: 3, arm: 0.1, dmg: 20, status: 'chill' }], ['k_call', { what: 'spirit_guard', n: 2 }], ['k_mend', { whom: 'self', shield: 10 }], ['k_boost', { status: 'haste' }]]) }));
    expect(r.dead).toEqual([]); expect(r.events.some((e) => e.type === 'hit' && e.dstId === r.foe.id && e.amount > 0)).toBe(true); expect(r.w.has(r.p, 'haste')).toBe(true); expect(r.p.shield).toBeGreaterThan(0); expect(r.w.state.actors.filter((a) => a.kind === 'summon').length).toBe(2); expect(r.w.state.zones.length).toBe(1); expect(r.events.some((e) => e.type === 'status' && e.status === 'burn')).toBe(true);
  });
  test('Bausteine hinter „je Getroffenem“ laufen einmal je Ziel und meinen den Getroffenen', () => {
    const f = flowOf([['k_act'], ['k_strike', { shape: 'circle', r: 6, dmg: 10 }]], [['k_boost', { whom: 'target', status: 'root', dur: 3 }]]); f.wires.push({ a: 'b2', ap: 'hit', b: 'b3', bp: 'in' }); const r = use(blank({ ...f })); expect(r.dead).toEqual([]); expect(r.w.has(r.foe, 'root')).toBe(true); expect(r.w.has(r.other, 'root')).toBe(true);
  });
  test('Serie während der Wirkdauer, Kette, Teleport, Ziehen und Druckwelle', () => {
    const r = use(blank({ active: 1, ...flowOf([['k_pulse', { every: 0.25 }], ['k_chain', { n: 2, dmg: 20 }]], [['k_start'], ['k_pull', { m: -2 }]], [['k_end'], ['k_blink', { to: 'behind' }], ['k_burst', { where: 'target', dmg: 30 }]]) }), 120); expect(r.dead).toEqual([]);
    expect(r.events.filter((e) => e.type === 'hit' && e.srcId === r.p.id && e.dstId === r.foe.id).length).toBeGreaterThanOrEqual(5); expect(Math.hypot(r.p.x - r.foe.x, r.p.z - r.foe.z)).toBeLessThan(3);
  });
  test('ein Ablauf, der sich im Kreis dreht, hält nur sich selbst an', () => { const f = flowOf([['k_act'], ['k_say'], ['k_say']]); f.wires.push({ a: 'b3', ap: 'out', b: 'b2', bp: 'in' }); const r = use(blank({ ...f })); expect(r.dead[0]).toMatch(/3000/); expect(r.w.state.run.phase).toBe('active'); });
});
describe('fremde Dateien', () => {
  test('Unbrauchbares wird mit Grund abgewiesen, Zahlen bleiben in Grenzen', () => {
    const c = blank({}); expect(() => shape.check({ made: { fremd: c } })).toThrow(/Kennung/); expect(() => shape.check({ made: { x_a: { ...c, name: '' } } })).toThrow(/Namen/); expect(() => shape.check({ made: { x_a: { ...c, nodes: [{ id: 'a', type: 'k_act', x: 0, y: 0 }, { id: 'a', type: 'k_act', x: 0, y: 0 }] } } })).toThrow(/doppelt/); expect(() => shape.check(JSON.parse('{"made":{"x_a":{"__proto__":{"a":1}}}}'))).toThrow();
    expect(checkAbility({ ...c, windup: 1e9, range: -4 }, 'x_a')).toMatchObject({ windup: 30, range: 0 }); expect(() => checkAbility({ ...c, windup: NaN }, 'x_a')).toThrow(); expect(() => checkAbility({ ...c, nodes: Array.from({ length: 121 }, (_, i) => ({ id: `n${i}`, type: 'k_say', x: 0, y: 0 })) }, 'x_a')).toThrow(/120/);
  });
  test('der Prüfbericht nennt fehlende Verweise', () => { const d = shape.check({ made: { x_a: blank({ next: 'x_fehlt', slot: 'enemy', windup: 0.1, ...flowOf([['k_act'], ['k_strike', { status: 'gibtsnicht' }]]) }) } }); const l = applier.verify(d, host).map((f) => f.text).join('\n'); expect(l).toMatch(/x_fehlt/); expect(l).toMatch(/gibtsnicht/); expect(l).toMatch(/Vorwarnung/); });
});
