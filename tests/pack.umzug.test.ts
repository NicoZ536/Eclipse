import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { stateOf } from '../src/pack/scripting/run';
import { checkScript, type Script, type ScriptGraph, type ScriptNode, type ScriptValue, shape } from '../src/pack/shape/scripts';
import { emptyEdits, make, type SceneEdits, shape as sceneShape } from '../src/pack/shape/scene';
import scene from '../src/pack/sim/scene';
import applier from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { fightIn } from '../src/sim/world/encounters';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { stageOf } from '../src/pack/sim/scene/place';
import { useOf } from '../src/pack/sim/scene/things';
import { setupFor, spec } from './helpers';

/** Umzug einer Mission auf den Spielserver: Was Blaupausen und eigene Karten wissen und aufgestellt haben, steht drüben genauso wieder da. */
const pack = new Pack<SimHost>({ registry }, [scene, applier] as unknown as Applier<object, SimHost>[], (e) => { throw e; });
afterEach(() => { pack.enter(null); pack.set('scripts', { scripts: [] }); pack.set('scene', sceneShape.empty()); });
type N = [type: string, values?: Record<string, ScriptValue>];
const graph = (nodes: N[], wires: string[]): ScriptGraph => ({ frames: [], nodes: nodes.map(([type, values], i): ScriptNode => ({ id: `n${i}`, type, x: i * 200, y: 0, ...(values ? { values } : {}) })), wires: wires.map((t) => { const [, a, ap, b, bp] = /^(\d+)\.(\w+)>(\d+)\.(\w+)$/.exec(t)!; return { a: `n${a}`, ap: ap!, b: `n${b}`, bp: bp! }; }) });
const script = (nodes: N[], wires: string[], more: Partial<Script> = {}): Script => checkScript({ id: 's', name: 'Probe', scope: {}, ...graph(nodes, wires), ...more });
const maps = new Map<string, LevelMap>();
const world = (list: Script[], s: MapSpec = spec('woods', 5)) => { pack.enter(null); pack.set('scripts', shape.check({ scripts: list })); const at = `${s.regionId}/${s.seed}`, w = new World(s, maps.get(at)); maps.set(at, w.map); pack.enter(w); return { w, p: w.addPlayer(setupFor()) }; };
const go = (w: World, sec: number) => { const out: World['events'] = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.events = []; w.step(); out.push(...w.events); } return out; };
const toasts = (l: World['events']) => l.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
/** Hinüber und zurückgelesen wie über die Leitung. Drüben entsteht die Karte aus demselben Startwert. */
const move = (w: World, edit: (h: Record<string, any>) => void = () => {}, map: LevelMap = w.map) => {
  const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 0, openRun: 'r', ...giveHandover(w, w.players[0]!.id) })) as Record<string, any>; edit(raw);
  const n = new World(w.state.spec, map); pack.enter(n); const b = n.addPlayer(setupFor()); takeHandover(n, b, readHandover(raw)!, { repair: () => null, known: new Set() }); return { n, b };
};
const foesOf = (w: World) => w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead);
const vars = (w: World, key = 's') => stateOf(w).state[key]!.vars;
const num = (v: unknown) => Number(String((v as string[])[0]).slice(2));

describe('Figuren', () => {
  const s = script([['start'], ['spawn', { foe: 'lost', n: 3, at: 'start', spread: 3, look: 'none' }], ['setvar', { name: 'wer' }], ['setvar', { name: 'liste' }], ['delay', { s: 4 }], ['hint'], ['size'], ['getvar', { name: 'wer' }], ['name_of']],
    ['0.out>1.in', '1.out>2.in', '1.made>2.v', '2.out>3.in', '1.made>3.v', '3.out>4.in', '4.out>5.in', '7.v>8.who', '8.v>5.text'], { vars: [{ name: 'wer', type: 'object', value: '' }, { name: 'liste', type: 'list', value: [] }] });
  const begin = () => { const r = world([s]); go(r.w, 0.5); return r; };
  it('ein gerufener Gegner bleibt derselbe: Art, Leben, Ort, Name', () => {
    const { w } = begin(), [a, b, c] = foesOf(w); expect(c).toBeTruthy(); a!.hp = Math.round(a!.stats.maxHp * 0.4); a!.name = 'Hinnerk'; w.damage(null, c!, { amount: 1e9, flat: true, element: 'physical', unblockable: true }); expect(c!.dead).toBe(true);
    const { n } = move(w), ids = vars(n).liste as string[]; expect(ids).toHaveLength(3); const [x, y, z] = ids.map((r) => n.actor(Number(r.slice(2))));
    expect(x).toMatchObject({ name: 'Hinnerk', defId: 'lost' }); expect(x!.hp / x!.stats.maxHp).toBeCloseTo(0.4, 1); expect(Math.hypot(x!.x - a!.x, x!.z - a!.z)).toBeLessThan(0.1); expect(y).toMatchObject({ defId: b!.defId }); expect(z).toBeUndefined();
    expect(vars(n).wer).toEqual(ids); expect(new Set(ids).size).toBe(3); expect(foesOf(n)).toHaveLength(2); expect(toasts(go(n, 4))[0]).toContain('Hinnerk'); expect(foesOf(n).length).toBeGreaterThanOrEqual(2);
  });
  it('die Blaupause eines Gegners läuft mit ihm weiter, auch im Kampf eines Raums', () => {
    const own = script([['begin'], ['timer', { after: 0.5 }], ['addvar', { name: 'n' }], ['hint', { text: 'neu' }]], ['0.out>3.in', '1.out>2.in'], { id: 'wolf', owner: { kind: 'creature', id: 'lost' }, vars: [{ name: 'n', type: 'number', value: 0 }] });
    const { w, p } = world([own, script([['start'], ['setvar', { name: 'a' }], ['object', { who: 'enemy:lost' }]], ['0.out>1.in', '2.v>1.v'], { id: 'merk', vars: [{ name: 'a', type: 'object', value: '' }] })]);
    const r = w.map.rooms.find((q) => q.type === 'combat')!; w.mem.spawned[r.id] = false; const q = w.freeSpot(r.x, r.z + r.r + 12, 0.5); p.x = p.px = q.x; p.z = p.pz = q.z; w.state.run.discovered = w.map.rooms.map((x) => x.id); go(w, 2);
    const f = fightIn(w, r.id); if (!f) throw new Error('kein Kampf'); expect(f.active).toBe(false); const wolf = foesOf(w).find((a) => a.defId === 'lost')!, key = Object.keys(stateOf(w).state).find((k) => stateOf(w).state[k]!.self === `a:${wolf.id}`)!, was = vars(w, key).n as number; expect(was).toBeGreaterThan(0); const all = f.ids.filter((id) => !w.actor(id)?.dead).length;
    const { n } = move(w), st = stateOf(n).state[key]!; expect(n.actor(num([st.self]))).toMatchObject({ defId: 'lost' }); expect(st.vars.n).toBe(was); const said = go(n, 1.1); expect(vars(n, key).n).toBeGreaterThan(was); expect(toasts(said)).not.toContain('neu'); const g = fightIn(n, r.id); expect(g?.ids).toHaveLength(all); expect(foesOf(n)).toHaveLength(foesOf(w).length); expect(g!.ids).toContain(num([st.self]));
  });
  it('Gedächtnis, Aufträge und Folgen: Eine Figur läuft drüben weiter an ihr Ziel, und niemand löst ein zweites Mal aus', () => {
    const near = script([['close_by', { at: 'start', r: 60, kind: 'foes' }], ['addvar', { name: 'n' }], ['start'], ['spawn', { foe: 'lost', n: 2, at: 'start', look: 'none' }], ['brain', { how: 'off' }], ['walk', { to: '@0,0', speed: 30, max: 600, near: 0.5 }]], ['0.out>1.in', '2.out>3.in', '3.out>4.in', '3.made>4.who', '4.out>5.in', '3.made>5.who'], { vars: [{ name: 'n', type: 'number', value: 0 }] });
    const { w } = world([near]), to = w.map.rooms.find((r) => r.links.length)!; (stateOf(w)); near.nodes.find((n) => n.type === 'walk')!.values!.to = `@${to.x},${to.z}`; go(w, 1); expect(vars(w).n).toBe(2); expect(stateOf(w).state.s!.jobs).toHaveLength(1);
    const { n } = move(w); expect(stateOf(n).state.s!.jobs).toHaveLength(1); expect(foesOf(n).every((a) => a.mem.brain === 'blaupause')).toBe(true); go(n, 0.5); expect(vars(n).n).toBe(2); expect(foesOf(n)).toHaveLength(2); expect(stateOf(n).state.s!.jobs).toHaveLength(1);
  });
  it('ein gerufener Begleiter kommt mit, der eigene bleibt zurück', () => {
    const { w, p } = world([script([['start'], ['ally', { mate: 'c_healer', who: 'players' }], ['setvar', { name: 'wer' }]], ['0.out>1.in', '1.out>2.in', '1.made>2.v'], { vars: [{ name: 'wer', type: 'object', value: '' }] })]); w.addCompanion(p.id, 'c_guardian', 1); go(w, 0.2);
    const { n, b } = move(w), mates = n.state.actors.filter((a) => a.kind === 'companion'); expect(mates.map((a) => a.defId)).toEqual(['c_healer']); expect(mates[0]!.ownerId).toBe(b.id); expect(vars(n).wer).toEqual([`a:${mates[0]!.id}`]);
  });
  it('ein Wesen als Bestandteil bleibt verletzt, ein gefallenes steht nicht wieder auf', () => {
    const t = script([['begin']], [], { id: 'wache', owner: { kind: 'type', id: 'x_wache' }, parts: [{ id: 'a', name: 'A', kind: 'creature', look: 'lost', x: 1, z: 0 }, { id: 'b', name: 'B', kind: 'creature', look: 'lost', x: -1, z: 0 }], placed: [{ id: 'eins', name: 'Eins', scope: {}, base: 'start', x: 5, z: 0 }] });
    const { w } = world([t]); go(w, 0.2); const [a, b] = foesOf(w); a!.hp = a!.stats.maxHp / 2; w.damage(null, b!, { amount: 1e9, flat: true, element: 'physical', unblockable: true }); go(w, 0.1); const { n } = move(w); go(n, 0.3); const l = foesOf(n); expect(l).toHaveLength(1); expect(l[0]!.hp / l[0]!.stats.maxHp).toBeCloseTo(0.5, 1);
  });
});

describe('Dinge und Tore', () => {
  it('Hingestelltes steht drüben, die Variable zeigt darauf; geöffnete Tore bleiben offen', () => {
    const s = script([['start'], ['put_thing', { look: 'crate', at: 'start', prompt: 'Ziehen' }], ['setvar', { name: 'kiste' }], ['put_gate', { at: 'start', len: 3 }], ['setvar', { name: 'tor' }], ['gate', { how: 'open' }], ['gate', { how: 'open', gate: 'place:p' }], ['use_as', { prompt: 'Drücken' }]],
      ['0.out>1.in', '1.out>2.in', '1.made>2.v', '2.out>3.in', '3.out>4.in', '3.made>4.v', '4.out>5.in', '3.made>5.gate', '5.out>6.in', '6.out>7.in', '1.made>7.thing'], { vars: [{ name: 'kiste', type: 'object', value: '' }, { name: 'tor', type: 'object', value: '' }], places: [{ id: 'p', name: 'Tor', kind: 'gate', base: 'start', x: 8, z: 0 }] });
    const { w } = world([s]); go(w, 0.2); const { n } = move(w), v = vars(n), t = n.state.interactables.find((i) => i.id === num(v.kiste)), g = n.state.gates.find((i) => i.id === num(v.tor));
    expect(t).toMatchObject({ kind: 'beat', prompt: 'Drücken', data: { look: 'crate' } }); expect(g).toMatchObject({ closed: false, len: 3 }); expect(n.state.gates.find((q) => q.id === stateOf(n).made['s/p'])!.closed).toBe(false); expect(n.state.interactables).toHaveLength(w.state.interactables.length); expect(n.state.gates).toHaveLength(w.state.gates.length);
    /* und beim nächsten Mal wieder */ go(n, 0.2); const again = move(n).n; expect(again.state.interactables.find((i) => i.id === num(vars(again).kiste))).toMatchObject({ prompt: 'Drücken' });
  });
  it('ein Tor der Karte bewegt der Umzug nur, wenn es eine Blaupause kann', () => {
    const at = { kind: 'gate', how: 'open', gate: '' }, { w } = world([script([['start']], [])]), i = w.state.gates.findIndex((g) => g.closed); expect(i).toBeGreaterThanOrEqual(0); const g = w.state.gates[i]!; go(w, 0.1); const cheat = (h: Record<string, any>) => { h.world.mem.stages.skripte.set = [{ at: `g:${i}`, ...g, closed: false }]; };
    expect(move(w, cheat).n.state.gates[i]!.closed).toBe(true); const own = world([script([['start'], ['gate', { how: at.how, gate: `gate@${g.x},${g.z}` }]], ['0.out>1.in'])]).w; go(own, 0.1); expect(own.state.gates[i]!.closed).toBe(false); expect(move(own).n.state.gates[i]!.closed).toBe(false);
  });
});

describe('Eigene Karten', () => {
  const own = (made: SceneEdits['made']) => { pack.enter(null); pack.set('scripts', { scripts: [] }); pack.set('scene', { scenes: { 'woods#5': { ...emptyEdits(), made } }, layers: {} }); const s = spec('woods', 5), map = () => { const m = generateLevel(s); pack.map(m, s); return m; }, w = new World(s, map()); w.mem.spawned = {}; pack.enter(w); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const p = w.addPlayer(setupFor()); return { w, p, map }; };
  const { x, z } = generateLevel(spec('woods', 5)).spawn;
  it('Besiegte kommen nicht wieder, Übrige bleiben, Auslöser sind verbraucht', () => {
    const { w, map } = own({ a: make('spawn', [x + 3, 0, z], { enemy: 'lost', count: 3, when: 'start' }), b: make('spawn', [x - 3, 0, z], { enemy: 'lost', count: 1, when: 'start' }), t: make('trigger', [x, 0, z], { text: 'Hallo', times: 1 }) });
    expect(toasts(go(w, 0.3))).toContain('Hallo'); const by = (v: World, id: string) => foesOf(v).filter((a) => a.mem.packSpawn === id); expect(by(w, 'a')).toHaveLength(3); for (const a of [by(w, 'a')[0]!, ...by(w, 'b')]) w.damage(null, a, { amount: 1e9, flat: true, element: 'physical', unblockable: true }); by(w, 'a')[0]!.hp = 1; go(w, 0.1);
    const { n } = move(w, undefined, map()); const said = toasts(go(n, 0.3)); expect(by(n, 'a')).toHaveLength(2); expect(by(n, 'a')[0]!.hp).toBeLessThan(by(n, 'a')[1]!.hp); expect(by(n, 'b')).toHaveLength(0); expect(said).not.toContain('Hallo'); expect(foesOf(n)).toHaveLength(2);
  });
  it('Schlüssel, Schalter und Tore bleiben, wie sie sind, und Dinge dahinter werden nicht verwechselt', () => {
    const { w, p, map } = own({ k: make('thing', [x + 1, 0, z], { what: 'key' }), l: make('thing', [x + 2, 0, z], { what: 'lever' }), m: make('thing', [x + 2, 0, z + 1], { what: 'chest' }), g: make('gate', [x + 6, 0, z], { opens: 'key', byKey: 'made:k' }), h: make('gate', [x + 6, 0, z + 3], { opens: 'lever', byLever: 'made:l' }) });
    go(w, 0.1); const ref = (v: World, r: string) => useOf(v, `made:${r}`), gate = (v: World, r: string) => v.state.gates[stageOf(v.map).gates.get(`made:${r}`)!]!.closed; expect([gate(w, 'g'), gate(w, 'h')]).toEqual([true, true]); for (const r of ['k', 'l']) eventDef('pack')!.use!(w, ref(w, r)!, p); ref(w, 'm')!.state = 2; go(w, 0.1); expect([gate(w, 'g'), gate(w, 'h')]).toEqual([false, false]);
    const { n } = move(w, undefined, map()); go(n, 0.2); expect(ref(n, 'k')).toBeUndefined(); expect(ref(n, 'l')!.state).toBe(1); expect(ref(n, 'm')!.state).toBe(2); expect([gate(n, 'g'), gate(n, 'h')]).toEqual([false, false]); expect(n.state.interactables.filter((i) => i.state === 2)).toHaveLength(w.state.interactables.filter((i) => i.state === 2).length);
  });
  it('ein gewonnener eigener Kampf beginnt nicht von vorn', () => {
    const { w, p, map } = own({ r: make('room', [x, 0, z + 40], { foes: 'guard', enemy: 'lost', count: 2, waves: 1 }) }), id = [...stageOf(w.map).fights.keys()][0]; expect(id).toBeDefined(); const r = w.map.rooms.find((q) => q.id === id)!; p.x = p.px = r.x; p.z = p.pz = r.z; go(w, 0.2); expect(foesOf(w)).toHaveLength(2);
    for (const a of foesOf(w)) w.damage(null, a, { amount: 1e9, flat: true, element: 'physical', unblockable: true }); go(w, 0.2); expect(w.state.run.cleared).toContain(id); w.state.run.discovered = w.map.rooms.map((q) => q.id); w.state.run.time = w.state.time = 120; const { n } = move(w, undefined, map()); expect(n.state.run.cleared).toContain(id); go(n, 0.5); expect(foesOf(n).filter((a) => a.mem.roomId === id)).toHaveLength(0);
  });
});

it('gefälschte Figuren: keine Bosse, keine höhere Stufe, nicht beliebig viele, nichts außerhalb der Karte', () => {
  const { w } = world([script([['start'], ['spawn', { foe: 'lost', n: 1, at: 'start', look: 'none' }]], ['0.out>1.in'])]); go(w, 0.2); const level = w.mem.level as number;
  const forged = (o: object, n = 1) => foesOf(move(w, (h) => { const l = h.world.mem.stages.figuren.list; h.world.mem.stages.figuren.list = Array.from({ length: n }, () => ({ ...l[0], ...o })); }).n);
  expect(forged({ def: 'hollow_stag' })).toHaveLength(0); expect(forged({ def: '__proto__' })).toHaveLength(0); expect(forged({ level: 99 })[0]!.level).toBe(level); expect(forged({}, 500)).toHaveLength(60); expect(forged({ called: false }, 500)).toHaveLength(3);
  const far = forged({ x: 1e300, z: -5, hp: 1e9, top: 1e99, stats: { power: NaN, moveSpeed: 1e9 }, elite: ['x', 'swift', 'swift'] })[0]!; expect(far.x).toBeLessThanOrEqual(w.map.w); expect(far.hp).toBeLessThanOrEqual(far.stats.maxHp); expect(far.stats.moveSpeed).toBeLessThan(200); expect(far.elite).toEqual(['swift']);
});
