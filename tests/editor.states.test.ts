import { describe, expect, it } from 'vitest';
import { NO_NAMES, type Names, build, pack, plain, sum } from '../src/editor/modules/states/game/graph';
import { probe } from './editor.states.kit';
import { World } from '../src/sim/World';
import { Recorder, replay } from '../src/editor/modules/states/game/trace';
import { putMap, putSim, simSum, takeMap, takeSim } from '../src/editor/modules/states/game/sim';
import { input, setupFor } from './helpers';
import { MISSIONS, specOf } from './missions.rules';

describe('Geflecht als JSON', () => {
  class Dice { constructor(public s: number) {} next() { return ++this.s; } }
  const kinds = { Dice: Dice.prototype }, sample = () => { const a = { id: 1, hp: -0, to: null as unknown, mem: { far: Infinity, no: undefined, set: new Set([3, 1]), by: new Map<unknown, unknown>([['x', 1]]) } }, b = { id: 2, to: a }; a.to = b; return { list: [a, b, , 'x'], dice: new Dice(4), cells: new Uint16Array([1, 65535]), run: () => a.id }; }; // eslint-disable-line no-sparse-arrays
  it('trägt Kreise, Klassen, Map, Set, Zahlenfelder und besondere Zahlen durch eine Datei', () => {
    const p = pack({ ...sample(), run: null }, NO_NAMES, kinds).packed, r = build(JSON.parse(JSON.stringify(p)), NO_NAMES, kinds).root as ReturnType<typeof sample>, a = r.list[0] as { hp: number; to: { to: unknown }; mem: { far: number; set: Set<number> } };
    expect(a.to.to).toBe(a); expect(Object.is(a.hp, -0)).toBe(true); expect(a.mem.far).toBe(Infinity); expect([...a.mem.set]).toEqual([3, 1]); expect('no' in a.mem).toBe(true); expect(2 in r.list).toBe(false); expect(r.list).toHaveLength(4); expect([...r.cells]).toEqual([1, 65535]); expect(sum(pack(r, NO_NAMES, kinds).packed)).toBe(sum(p)); expect(r.dice.next()).toBe(5); expect(() => JSON.stringify(plain(p))).not.toThrow();
  });
  it('stellt dieselben Objekte wieder her, damit gemerkte Funktionen weiter gelten', () => {
    const o = sample(), s = pack(o, NO_NAMES, kinds), a = o.list[0] as { id: number; neu?: number }; a.id = 9; a.neu = 1; o.list.length = 0; const r = build(s.packed, NO_NAMES, kinds, { live: s.live }).root; expect(r).toBe(o); expect(o.list[0]).toBe(a); expect(o.run()).toBe(1); expect(Object.keys(a)).toEqual(['id', 'hp', 'to', 'mem']);
  });
  it('findet Funktionen am selben Platz wieder, auch wenn Einträge davor fehlen, und meldet, was fehlt', () => {
    const make = (ids: number[]) => ids.map((id) => ({ id, go: () => id })), old = pack(make([1, 2, 3]), NO_NAMES, {}), now = make([3, 2]), r = build(old.packed, NO_NAMES, {}, { onto: now }), l = r.root as ReturnType<typeof make>; expect(l.map((x) => x.id)).toEqual([1, 2, 3]); expect(l[2]!.go()).toBe(3); expect(l[1]!.go()).toBe(2); expect(r.missing).toEqual(['go']);
  });
  it('verweist auf Festes nur mit Namen und lehnt Unbekanntes ab', () => {
    const def = { hit: () => 1 }, names: Names = { of: (o) => (o === def ? 'reg/x' : undefined), find: (n) => (n === 'reg/x' ? def : undefined) }, p = pack({ def }, names, {}); expect(p.loose).toEqual([]); expect((build(p.packed, names, {}).root as { def: unknown }).def).toBe(def); expect(() => build(p.packed, NO_NAMES, {})).toThrow(/dieser Fassung/); expect(() => pack({ d: new Dice(1) }, NO_NAMES, {})).toThrow(/Dice/); expect(() => build({ root: [0], nodes: [{ o: JSON.parse('{"__proto__": 1}') }] }, NO_NAMES, {})).toThrow(/Unzulässig/);
  });
});

/** Beispiele mit allen Bauteilen, die Funktionen merken: Kampfwellen, Bosszonen, Geleit, Glocke, Türen, Kette, Meer, Turmlicht. */
describe('Testzustände: sichern, weiterspielen, laden und dasselbe noch einmal', () => {
  const same = (name: string, o: Parameters<typeof probe>[0], least = 2) => it.concurrent(name, () => { const r = probe({ fresh: true, ...o }); expect(r.faults).toEqual([]); expect(r.probes).toBeGreaterThanOrEqual(least); }, 60_000);
  same('freie Expedition im Wald', { region: 'woods' }); same('Zitadelle', { region: 'citadel', seed: 7, cls: 'arcanist' }); same('Kette hinauf', { region: 'skychain', cls: 'shade', every: 400 }); same('Nebelmeer', { region: 'mistsea', cls: 'soulcaller' });
  same('Turmlicht der Wüste', { quest: 'sands_mirrors' }); same('Kampf gegen den Boss des Waldes', { quest: 'woods_stag', every: 700, minutes: 5 }); same('Vereiste Tür', { quest: 'doors_kiln' }); same('Geleit', { quest: 'ash_caravan' }); same('Glockenträger der Unterstadt', { region: 'undercity' });
});

describe('Abläufe, die schon beim Bau der Welt offen sind', () => {
  it('kommen aus einer Datei wieder, weil der Mitschnitt vor dem ersten Schritt beginnt', () => {
    const w = new World(specOf(MISSIONS.find((m) => m.id === 'morning_lantern')!, 5)), me = w.addPlayer(setupFor('guardian')), id = typeof me === 'number' ? me : w.state.actors.find((a) => a.kind === 'player')!.id, r = new Recorder(w);
    for (let t = 1; t <= 900; t++) { input(w, id, { seq: t, mx: Math.sin(t / 200), mz: Math.cos(t / 130) }); r.before(); w.step(); w.drain(); r.after(); } const s = takeSim(w); expect(s.loose.length).toBeGreaterThan(0); expect(r.copy).not.toBeNull();
    const file = JSON.parse(JSON.stringify({ map: takeMap(w), sim: { graph: s.graph, nav: s.nav }, trace: r.copy })), g = replay(putMap(file.map), file.sim, file.trace); let x = g.next(); while (!x.done) x = g.next(); expect(x.value.missing).toEqual([]); expect(putSim(x.value.world, file.sim)).toEqual([]); expect(simSum(takeSim(x.value.world))).toBe(simSum(s));
  });
});
