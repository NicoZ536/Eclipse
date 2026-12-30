import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { NODES } from '../src/pack/scripting/nodes';
import { instances, signal, startOwner, stopOwner } from '../src/pack/scripting/owners';
import { debug, stateOf } from '../src/pack/scripting/run';
import { checkFunction, checkScript, type Script, type ScriptFn, type ScriptGraph, type ScriptNode, type ScriptsData, type ScriptValue, shape } from '../src/pack/shape/scripts';
import applier, { checkLinks } from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { setupFor, spec } from './helpers';

const pack = new Pack<SimHost>({ registry }, [applier as unknown as Applier<object, SimHost>], (e) => { throw e; });
afterEach(() => { debug.watch = null; pack.enter(null); pack.set('scripts', { scripts: [] }); vi.restoreAllMocks(); });
type N = [type: string, values?: Record<string, ScriptValue>];
/** Kurzschrift: Bausteine n0, n1 …; Leitungen als `0.out>1.in` */
const graph = (nodes: N[], wires: string[]): ScriptGraph => ({ frames: [], nodes: nodes.map(([type, values], i): ScriptNode => ({ id: `n${i}`, type, x: i * 200, y: 0, ...(values ? { values } : {}) })), wires: wires.map((t) => { const [, a, ap, b, bp] = /^(\d+)\.(\w+)>(\d+)\.(\w+)$/.exec(t)!; return { a: `n${a}`, ap: ap!, b: `n${b}`, bp: bp! }; }) });
const script = (nodes: N[], wires: string[], more: Partial<Script> = {}): Script => checkScript({ id: 's', name: 'Probe', scope: {}, ...graph(nodes, wires), ...more });
const fn = (id: string, nodes: N[], wires: string[], more: Partial<ScriptFn> = {}): ScriptFn => checkFunction({ id, name: id, in: [], out: [], vars: [], ...graph(nodes, wires), ...more });
const world = (list: Script[], more: Partial<ScriptsData> = {}, s: MapSpec = spec('woods', 5)) => {
  pack.enter(null); pack.set('scripts', shape.check({ scripts: list, ...more })); const w = new World(s); pack.enter(w); const p = w.addPlayer(setupFor());
  /* Räume schweigen, damit nur die Blaupausen Gegner bringen */ w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, p };
};
const go = (w: World, sec: number) => { const all = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.step(); all.push(...w.drain()); } return all; };
const toasts = (l: ReturnType<typeof go>) => l.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
const errors = (s: Script, data: ScriptsData = { scripts: [s] }) => checkLinks(s, registry, data).filter((f) => f.level === 'error').map((f) => f.text);

describe('Besitzer und Exemplare', () => {
  it('jeder Gegner einer Art hat eigene Variablen, vom Erscheinen bis zum Fall', () => {
    const s = script([['begin'], ['setvar', { name: 'n', v: 1 }], ['struck', { who: 'self', min: 0 }], ['addvar', { name: 'n' }], ['hint'], ['finish'], ['hint', { text: 'Ende' }]], ['0.out>1.in', '2.out>3.in', '3.out>4.in', '3.v>4.text', '5.out>6.in'], { owner: { kind: 'creature', id: 'lost' }, vars: [{ name: 'n', type: 'number', value: 0 }] });
    expect(errors(s)).toEqual([]); const { w, p } = world([s]), a = w.spawnEnemy('lost', p.x + 3, p.z), b = w.spawnEnemy('lost', p.x + 5, p.z); go(w, 0.1); expect(instances(w)).toHaveLength(2);
    const hit = (id: number) => w.emit({ type: 'hit', srcId: 0, dstId: id, x: 0, z: 0, amount: 1, crit: false, element: 'fire', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }); hit(a.id); hit(a.id); hit(b.id); expect(toasts(go(w, 0.05))).toEqual(['2', '3', '2']);
    w.damage(null, a, { amount: 1e9, flat: true, element: 'physical', secondary: true, unblockable: true, dot: true }); expect(toasts(go(w, 0.1))).toContain('Ende'); expect(instances(w)).toHaveLength(1);
  });
  it('andere Pakete starten, benachrichtigen und beenden Exemplare', () => {
    const s = script([['begin'], ['hint', { text: 'los' }], ['custom', { name: 'weiter' }], ['hint', { text: 'weiter' }], ['finish'], ['hint', { text: 'aus' }]], ['0.out>1.in', '2.out>3.in', '4.out>5.in'], { owner: { kind: 'menu', id: 'x_karte' } }), { w, p } = world([s]); expect(go(w, 0.1).length && instances(w)).toHaveLength(0);
    const [ref] = startOwner(w, { kind: 'menu', id: 'x_karte' }, { self: `a:${p.id}`, by: `a:${p.id}` }); expect(ref).toBe('x:1'); expect(toasts(go(w, 0.1))).toEqual(['los']); stateOf(w).raised.push({ name: 'weiter', by: '' }); expect(toasts(go(w, 0.1))).toEqual(['weiter']);
    expect(signal(w, { ref: ref! }, 'begin')).toBe(1); expect(toasts(go(w, 0.1))).toEqual(['los']); stopOwner(w, { self: `a:${p.id}` }); expect(toasts(go(w, 0.1))).toEqual(['aus']); expect(instances(w)).toHaveLength(0); expect(startOwner(w, { kind: 'menu', id: 'gibtsnicht' })).toEqual([]);
  });
  it('eine Fähigkeit beginnt je Einsatz ein Exemplar, das von selbst endet', () => {
    const s = script([['begin'], ['delay', { s: 0.2 }], ['hint', { text: 'Nachhall', who: 'self' }]], ['0.out>1.in', '1.out>2.in'], { owner: { kind: 'ability', id: 'lost_claw' } }), { w, p } = world([s]); registry.Abilities.find('lost_claw'); w.emit({ type: 'cast', actorId: p.id, ability: 'lost_claw', phase: 'active' }); expect(toasts(go(w, 0.1))).toEqual([]); expect(instances(w)).toHaveLength(1); expect(toasts(go(w, 0.3))).toEqual(['Nachhall']); go(w, 0.1); expect(instances(w)).toHaveLength(0);
  });
  it('Exemplare eigener Bausteine entstehen am gesetzten Ort mit eigenen Werten und Bestandteilen, erben und lassen sich zählen', () => {
    const base = script([['begin'], ['call', { fn: 'gruss' }]], ['0.out>1.in'], { id: 'eltern', owner: { kind: 'type', id: 'x_laterne' }, vars: [{ name: 'wort', type: 'text', value: 'Eltern', open: true }], functions: [fn('gruss', [['fn_in'], ['getvar', { name: 'wort' }], ['hint']], ['0.out>2.in', '1.v>2.text'])], parts: [{ id: 'tor', name: 'Tor', kind: 'gate', x: 0, z: 2 }, { id: 'bild', name: 'Bild', kind: 'look', x: 1, z: 0, look: 'barrel' }], placed: [{ id: 'eins', name: 'Eins', scope: {}, base: 'start', x: 4, z: 0, vars: { wort: 'Hallo' } }] });
    const child = script([], [], { id: 'kind', name: 'Kind', owner: { kind: 'type', id: 'x_kind' }, extends: 'x_laterne', vars: [{ name: 'wort', type: 'text', value: 'Kind' }], placed: [{ id: 'zwei', name: 'Zwei', scope: {}, base: 'start', x: 8, z: 0 }] });
    expect(errors(child, { scripts: [base, child] })).toEqual([]); const { w } = world([base, child]), gates = w.state.gates.length; expect(toasts(go(w, 0.1))).toEqual(['Hallo', 'Kind']); expect(w.state.gates).toHaveLength(gates + 2); expect(w.state.interactables.filter((i) => i.data.look === 'barrel' && i.kind === 'beat')).toHaveLength(2);
    expect(instances(w, { owner: { kind: 'type', id: 'x_laterne' } })).toHaveLength(2); expect(instances(w, { owner: { kind: 'type', id: 'x_kind' } })).toHaveLength(1); stopOwner(w, { owner: { kind: 'type', id: 'x_kind' } }); go(w, 0.1); expect(w.state.gates).toHaveLength(gates + 1); go(w, 0.2); expect(instances(w)).toHaveLength(1);
  });
  it('Spielregeln laufen in jedem Gebiet, auch in der Zuflucht', () => { const s = script([['start'], ['hint', { text: 'Regel' }]], ['0.out>1.in'], { owner: { kind: 'game' } }); for (const r of ['hub', 'woods'] as const) expect(toasts(go(world([s], {}, spec(r, 5)).w, 0.1))).toContain('Regel'); });
});

describe('Eigene Funktionen', () => {
  const plus = fn('plus', [['fn_in'], ['math', { op: 'add' }], ['fn_out']], ['0.a>1.a', '0.b>1.b', '1.v>2.r'], { pure: true, in: [{ id: 'a', name: 'A', type: 'number' }, { id: 'b', name: 'B', type: 'number', value: 10 }], out: [{ id: 'r', name: 'Summe', type: 'number' }] });
  it('rechnen mit Ein- und Ausgängen, auch aus der Bausteinsammlung', () => { const s = script([['start'], ['call', { fn: 'plus', a: 5 }], ['hint']], ['0.out>2.in', '1.r>2.text']); expect(errors(s, { scripts: [s], library: [plus] })).toEqual([]); expect(toasts(go(world([s], { library: [plus] }).w, 0.1))).toEqual(['15']); });
  it('warten mittendrin, haben eigene Merker je Aufruf und geben Ergebnisse ab', () => {
    const slow = fn('slow', [['fn_in'], ['setvar', { name: 'x' }], ['delay', { s: 0.2 }], ['getvar', { name: 'x' }], ['fn_out']], ['0.out>1.in', '0.a>1.v', '1.out>2.in', '2.out>4.in', '3.v>4.r'], { in: [{ id: 'a', name: 'A', type: 'number' }], out: [{ id: 'r', name: 'R', type: 'number' }], vars: [{ name: 'x', type: 'number', value: 0 }] });
    const s = script([['start'], ['call', { fn: 'slow', a: 1 }], ['call', { fn: 'slow', a: 2 }], ['hint'], ['hint']], ['0.out>1.in', '0.out>2.in', '1.out>3.in', '1.r>3.text', '2.out>4.in', '2.r>4.text'], { functions: [slow] }), { w } = world([s]); expect(toasts(go(w, 0.1))).toEqual([]); expect(toasts(go(w, 0.2))).toEqual(['1', '2']);
  });
  it('eine, die sich selbst aufruft, wird abgelehnt und hält nur ihre Blaupause an', () => { vi.spyOn(console, 'error').mockImplementation(() => {}); const loop = fn('loop', [['fn_in'], ['call', { fn: 'loop' }]], ['0.out>1.in']), s = script([['start'], ['call', { fn: 'loop' }]], ['0.out>1.in'], { functions: [loop] }), t = script([['start'], ['hint', { text: 'lebt' }]], ['0.out>1.in'], { id: 't' }); expect(errors(s).join()).toContain('ruft sich selbst auf'); const { w } = world([s, t]); expect(toasts(go(w, 0.1))).toEqual(['lebt']); expect(stateOf(w).state.s!.dead).toContain('ruft sich selbst'); });
});

describe('Automaten und Verhaltensbäume', () => {
  it('ein Zustandsautomat wechselt nach Zeit, Ereignis und Variable', () => {
    const s = script([['state_in', { state: 'm/zu' }], ['hint', { text: 'zu' }], ['state_in', { state: 'm/auf' }], ['hint', { text: 'auf' }], ['timer', { after: 0.5, repeat: false }], ['raise', { name: 'klopf' }]], ['0.out>1.in', '2.out>3.in', '4.out>5.in'], { machines: [{ id: 'm', name: 'Tür', start: 'zu', states: [{ id: 'zu', name: 'zu', x: 0, y: 0 }, { id: 'auf', name: 'auf', x: 200, y: 0 }], links: [{ id: 'l1', from: 'zu', to: 'auf', when: { kind: 'signal', name: 'klopf' } }, { id: 'l2', from: 'auf', to: 'zu', when: { kind: 'after', s: 0.4 } }] }] });
    expect(errors(s)).toEqual([]); const { w } = world([s]); expect(toasts(go(w, 0.4))).toEqual(['zu']); expect(toasts(go(w, 0.3))).toEqual(['auf']); expect(toasts(go(w, 0.4))).toEqual(['zu']);
  });
  it('ein Baum nimmt das Erste, was klappt, und bricht einen Ast ab, wenn seine Bedingung fällt', () => {
    const s = script([['start'], ['tree', { tree: 'b' }], ['hint', { text: 'fertig' }]], ['0.out>1.in', '1.ok>2.in'], { vars: [{ name: 'an', type: 'bool', value: true }], trees: [{ id: 'b', name: 'Baum', root: { id: 'r', kind: 'sequence', kids: [
      { id: 'w', kind: 'select', kids: [{ id: 'c', kind: 'cond', type: 'compare', values: { op: 'gt', a: 1, b: 2 }, kids: [{ id: 'd1', kind: 'do', type: 'hint', values: { text: 'falsch' } }] }, { id: 'd2', kind: 'do', type: 'hint', values: { text: 'richtig' } }] },
      { id: 'g', kind: 'not', kids: [{ id: 'g1', kind: 'guard', type: 'getvar', values: { name: 'an' }, kids: [{ id: 'd3', kind: 'sequence', kids: [{ id: 'd4', kind: 'wait', n: 5 }, { id: 'd5', kind: 'do', type: 'hint', values: { text: 'zu spät' } }] }] }] }] } }] });
    expect(errors(s)).toEqual([]); const { w } = world([s]); expect(toasts(go(w, 0.3))).toEqual(['richtig']); stateOf(w).state.s!.vars.an = false; expect(toasts(go(w, 0.2))).toEqual(['fertig']); expect(toasts(go(w, 6))).toEqual([]);
  });
});

describe('Grenzen und fremde Dateien', () => {
  it('ein altes Skript bleibt unverändert', () => { const old = { id: 'a', name: 'Alt', on: true, scope: {}, nodes: [{ id: 'n', type: 'start', x: 0, y: 0 }], wires: [], vars: [{ name: 'x', type: 'number', value: 1 }], places: [], frames: [] }; expect(shape.check({ scripts: [old] })).toEqual({ scripts: [old] }); });
  it('Kaputtes, zu Großes und Bösartiges wird abgelehnt', () => {
    const good = script([['start']], []), deep = (n: number): unknown => (n ? [deep(n - 1)] : 1), tree = (n: number): object => ({ id: `t${n}`, kind: 'sequence', kids: n ? [tree(n - 1)] : [] });
    for (const bad of [{ owner: { kind: 'admin' } }, { owner: { kind: 'ability', id: '__proto__' } }, { owner: { kind: 'ability', id: '../x' } }, { vars: [{ name: '__proto__', type: 'number', value: 1 }] }, { vars: [{ name: 'l', type: 'list', value: deep(9) }] }, { vars: [{ name: 'l', type: 'list', value: Array(900).fill(1) }] }, { vars: [{ name: 'l', type: 'table', value: JSON.parse('{"__proto__":1}') }] }, { trees: [{ id: 't', name: 't', root: tree(20) }] }, { machines: [{ id: 'm', name: 'm', start: 'weg', states: [], links: [] }] }, { timelines: [{ id: 't', name: 't', dur: 1e9, tracks: [] }] }, { functions: [{ id: 'f', name: 'f', in: [{ id: 'constructor', name: 'x', type: 'number' }], out: [] }] }, { parts: [{ id: 'p', name: 'p', kind: 'look', x: 1e4, z: 0 }] }])
      expect(() => shape.check({ scripts: [{ ...good, ...bad }] }), JSON.stringify(bad).slice(0, 60)).toThrow();
    const t = (id: string) => ({ ...good, id, owner: { kind: 'type', id: 'x_a' } }); expect(() => shape.check({ scripts: [t('a'), t('b')] })).toThrow(/dieselbe Kennung/);
  });
  it('jeder Baustein kommt aus genau einer Datei und ist auffindbar', () => { for (const t of ['call', 'begin', 'finish', 'tree', 'custom', 'raise', 'tell']) expect(NODES.has(t), t).toBe(true); });
});
