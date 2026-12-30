import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import '../src/data/npcs';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { NODES } from '../src/pack/scripting/nodes';
import { instances, signal, startOwner, stopOwner } from '../src/pack/scripting/owners';
import { debug, stateOf } from '../src/pack/scripting/run';
import { checkForeign, checkProject } from '../src/pack/scripting/links';
import { checkFunction, checkScript, type Script, type ScriptFn, type ScriptGraph, type ScriptNode, type ScriptsData, type ScriptValue, shape, usedNodes } from '../src/pack/shape/scripts';
import applier, { checkLinks } from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';
import { npcById } from '../src/data/npcs/book';
import { SHOPS } from '../src/data/shops';
import { World } from '../src/sim/World';
import { allTalks, startTalk } from '../src/sim/world/talk';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { setupFor, spec } from './helpers';

const pack = new Pack<SimHost>({ registry }, [applier as unknown as Applier<object, SimHost>], (e) => { throw e; });
afterEach(() => { debug.watch = null; pack.enter(null); pack.set('scripts', { scripts: [] }); SHOPS.clear(); vi.restoreAllMocks(); });
type N = [type: string, values?: Record<string, ScriptValue>];
/** Kurzschrift: Bausteine n0, n1 …; Leitungen als `0.out>1.in` */
const graph = (nodes: N[], wires: string[]): ScriptGraph => ({ frames: [], nodes: nodes.map(([type, values], i): ScriptNode => ({ id: `n${i}`, type, x: i * 200, y: 0, ...(values ? { values } : {}) })), wires: wires.map((t) => { const [, a, ap, b, bp] = /^(\d+)\.(\w+)>(\d+)\.(\w+)$/.exec(t)!; return { a: `n${a}`, ap: ap!, b: `n${b}`, bp: bp! }; }) });
const script = (nodes: N[], wires: string[], more: Partial<Script> = {}): Script => checkScript({ id: 's', name: 'Probe', scope: {}, ...graph(nodes, wires), ...more });
const fn = (id: string, nodes: N[], wires: string[], more: Partial<ScriptFn> = {}): ScriptFn => checkFunction({ id, name: id, in: [], out: [], vars: [], ...graph(nodes, wires), ...more });
/** Dieselbe Karte nur einmal rechnen; Blaupausen ändern sie nie */ const maps = new Map<string, LevelMap>();
const world = (list: Script[], more: Partial<ScriptsData> = {}, s: MapSpec = spec('woods', 5)) => {
  pack.enter(null); pack.set('scripts', shape.check({ scripts: list, ...more })); const at = `${s.regionId}/${s.seed}`, w = new World(s, maps.get(at)); maps.set(at, w.map); pack.enter(w); const p = w.addPlayer(setupFor());
  /* Räume schweigen, damit nur die Blaupausen Gegner bringen */ w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, p };
};
const go = (w: World, sec: number) => { const all = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.step(); all.push(...w.drain()); } return all; };
const toasts = (l: ReturnType<typeof go>) => l.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
const errors = (s: Script, data: ScriptsData = { scripts: [s] }) => checkLinks(s, registry, data).filter((f) => f.level === 'error').map((f) => f.text);

describe('Besitzer und Exemplare', () => {
  it('„Objekt benutzt“ und „Tür bewegt sich“: leer hört auf jedes, ein fehlendes auf keines', () => {
    const heard = (type: string, port: string, value: string) => { const { w, p } = world([script([[type, { [port]: value }], ['hint', { text: 'gehört' }]], ['0.out>1.in'])]); go(w, 0.1); const i = w.state.interactables[0]!, g = w.state.gates[0]!; w.emit(type === 'used' ? { type: 'interact', actorId: p.id, interactableId: i.id, kind: i.kind } : { type: 'gate', gateId: g.id, closed: false }); return toasts(go(w, 0.1)).includes('gehört'); };
    for (const [type, port] of [['used', 'thing'], ['gate_moved', 'gate']] as const) expect([heard(type, port, ''), heard(type, port, 'place:gibt_es_nicht')], type).toEqual([true, false]);
  });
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

describe('Beschreibung', () => {
  it('jeder Baustein liest sich als Satz, dessen Lücken es gibt, und hat ein Beispiel', () => {
    for (const d of NODES.values()) { if (d.type.startsWith('bt_')) continue; expect(d.say, d.type).toBeTruthy(); expect(d.example, d.type).toBeTruthy(); const ports = d.in.map((p) => p.id); for (const m of d.say!.matchAll(/\{(\w+)\}/g)) expect(ports, `${d.type}: {${m[1]}}`).toContain(m[1]); }
  });
  it('Suchwörter finden die Bausteine in Alltagssprache', () => { const has = (word: string, type: string) => { const d = NODES.get(type)!; return `${d.title} ${d.words} ${d.hint}`.toLowerCase().includes(word); }; for (const [w, t] of [['töten', 'fell'], ['laufen', 'walk'], ['münzen', 'owns'], ['schwarz', 'fade'], ['speichern', 'save_set'], ['regen', 'weather'], ['springen', 'dash']] as const) expect(has(w, t), w).toBe(true); });
});

describe('Blaupause eines Gesprächs', () => {
  it('beginnt mit dem Gespräch für den, der spricht, und endet mit ihm', () => {
    const talk = npcById('veyra')!.talks[0]!.id, s = script([['begin'], ['hint', { text: 'los' }], ['finish'], ['hint', { text: 'vorbei' }]], ['0.out>1.in', '2.out>3.in'], { owner: { kind: 'dialogue', id: talk } }), { w, p } = world([s]);
    expect(toasts(go(w, 0.2))).toEqual([]); startTalk(w, p.id, talk, 'veyra'); const seen = go(w, 0.2); expect(toasts(seen)).toEqual(['los']); expect(instances(w)).toHaveLength(1);
    const open = Object.keys(w.mem.dialogs as object)[0]!; w.command(p.id, { cmd: 'dialog', dialogId: open.slice(open.indexOf(':') + 1), option: 'close' }); expect(toasts(go(w, 0.2))).toEqual(['vorbei']); expect(instances(w)).toHaveLength(0);
  });
});

describe('Jeder Baustein läuft', () => {
  const skip = new Set(['end', 'fn_out', 'call', 'bt_root', 'film', /* braucht den Szenen-Editor: pack.scripts */ 'scene']), PICK: Record<string, ScriptValue> = { ability: 'lost_claw', type: 'x_a', spirit: 'spirit_wolf', npc: 'brannoc', talk: [...allTalks().keys()][0]!, shop: 'x_laden', boon: '', tree: 'baum', line: 'linie', state: 'm/a', machine: 'm', struct: 'st', v: '' };
  it('mit seinen Vorgaben, ohne Fehler und ohne das Spiel zu stören', () => {
    /* Läden gibt es nur aus dem Inhaltspaket */ SHOPS.set('x_laden', { id: 'x_laden', name: 'Laden', hello: '', keeper: '', wares: [] });
    const fault: string[] = []; debug.watch = { before: () => false, passed() {}, fault: (_s, _n, t) => fault.push(t) };
    const types = [...NODES.values()].filter((d) => d.run && !skip.has(d.type) && !d.type.startsWith('bt_')); expect(types.length).toBeGreaterThan(110);
    for (const d of types) {
      const values: Record<string, ScriptValue> = {}; for (const p of d.in) if (p.need && p.id in PICK) values[p.id] = p.list === 'boons' ? registry.Boons.ids()[0]! : p.list === 'summons' ? registry.Summons.ids()[0]! : p.list === 'abilities' ? registry.Abilities.ids()[0]! : PICK[p.id]!; if (d.in.some((p) => p.list === 'vars')) values.name = /^list/.test(d.type) ? 'l' : d.type === 'table_put' ? 't' : d.type === 'flipvar' ? 'b' : 'n';
      if (d.type === 'g_best') values.to = 'punkte'; if (d.type === 'g_menu') values.name = 'tafel';
      const s = script([['start'], [d.type, values]], ['0.out>1.in'], { vars: [{ name: 'n', type: 'number', value: 1 }, { name: 'b', type: 'bool', value: true }, { name: 'l', type: 'list', value: [1, 2] }, { name: 't', type: 'table', value: {} }], timelines: [{ id: 'linie', name: 'Linie', dur: 0.5, tracks: [{ id: 'k', name: 'Kurve', kind: 'number', keys: [{ t: 0, v: [0] }, { t: 0.5, v: [1] }] }] }], trees: [{ id: 'baum', name: 'Baum', root: { id: 'r', kind: 'wait', n: 0.1 } }], machines: [{ id: 'm', name: 'M', start: 'a', states: [{ id: 'a', name: 'a', x: 0, y: 0 }], links: [] }] });
      const other = script([], [], { id: 'a', owner: { kind: 'type', id: 'x_a' } }); expect(errors(s, { scripts: [s, other] }), d.type).toEqual([]); const { w, p } = world([s, other]); w.spawnEnemy('lost', p.x + 2, p.z); go(w, 0.7); expect(fault, d.type).toEqual([]); expect(stateOf(w).state.s!.dead, d.type).toBeUndefined(); expect(() => JSON.stringify(w.mem.skripte)).not.toThrow(); expect(Number.isFinite(p.x + p.hp + p.energy), d.type).toBe(true);
    }
  }, 60_000);
  it('jeder Wert und jedes Ereignis lässt sich lesen', () => {
    for (const d of [...NODES.values()].filter((x) => x.value || (x.when && x.type !== 'fn_in'))) {
      const out = d.value ? d.out.find((o) => o.type !== 'flow') : undefined, s = d.value ? script([['timer', { after: 0.05 }], [d.type], ['note']], ['0.out>2.in', ...(out ? [`1.${out.id}>2.v`] : [])]) : script([[d.type], ['note']], ['0.out>1.in']); const { w } = world([s]); go(w, 0.15); expect(stateOf(w).state.s!.dead, d.type).toBeUndefined();
    }
  }, 60_000);
});

describe('Umzug auf den Spielserver', () => {
  const wrap = (h: object) => JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 0, openRun: 'r', ...h })) as Record<string, unknown>;
  const s = script([['start'], ['addvar', { name: 'n', by: 7 }], ['setvar', { name: 'wer', v: 0 }], ['object', { who: 'players' }], ['delay', { s: 3 }], ['fill', { text: '{a} {b}' }], ['getvar', { name: 'n' }], ['hint'], ['hud_text', { label: 'Punkte', v: 5 }], ['getvar', { name: 'wer' }]], ['0.out>1.in', '1.out>2.in', '3.v>2.v', '2.out>8.in', '8.out>4.in', '4.out>7.in', '6.v>5.a', '9.v>5.b', '5.v>7.text'], { vars: [{ name: 'n', type: 'number', value: 0 }, { name: 'wer', type: 'object', value: '' }], machines: [{ id: 'm', name: 'M', start: 'a', states: [{ id: 'a', name: 'a', x: 0, y: 0 }, { id: 'b', name: 'b', x: 0, y: 0 }], links: [{ id: 'l', from: 'a', to: 'b', when: { kind: 'after', s: 0.5 } }] }] });
  const lamp = script([['begin'], ['hint', { text: 'neu' }], ['custom', { name: 'frage' }], ['getvar', { name: 'z' }], ['hint', { who: 'players' }]], ['0.out>1.in', '2.out>4.in', '3.v>4.text'], { id: 'lampe', owner: { kind: 'type', id: 'x_lampe' }, vars: [{ name: 'z', type: 'number', value: 1 }], parts: [{ id: 'tor', name: 'Tor', kind: 'gate', x: 0, z: 0 }], placed: [{ id: 'eins', name: 'Eins', scope: {}, base: 'start', x: 5, z: 0 }] });
  const move = (edit: (h: Record<string, any>) => void = () => {}) => { const { w, p } = world([s, lamp]); go(w, 1); stateOf(w).state['lampe#1']!.vars.z = 42; const raw = wrap(giveHandover(w, p.id)); edit(raw); const h = readHandover(raw)!, n = new World(w.state.spec, w.map); pack.enter(n); n.addPlayer(setupFor()); const b = n.players[0]!; takeHandover(n, b, h, { repair: () => null, known: new Set() }); return { w, n, b }; };
  it('Variablen, Wartezeiten, Zustände, Exemplare und Anzeigen reisen mit, nichts beginnt doppelt', () => {
    const { n, b } = move(), home = stateOf(n); expect(home.state.s!.vars).toMatchObject({ n: 7, wer: [`a:${b.id}`] }); expect(home.state.s!.machines!.m!.s).toBe('b'); expect(home.state['lampe#1']!.vars.z).toBe(42); const first = go(n, 0.5); expect(toasts(first)).toEqual([]); expect(first.some((e) => e.type === 'script' && e.what === 'hud' && e.playerId === b.id)).toBe(true); expect(Object.keys(home.state)).toHaveLength(2);
    expect(toasts(go(n, 2))).toEqual([`7 ${b.name}`]); home.raised.push({ name: 'frage', by: '' }); expect(toasts(go(n, 0.1))).toEqual(['42']);
  });
  it('gefälschte Stände richten nichts an', () => {
    const { n } = move((h) => { const l = h.world.mem.stages.skripte; l.states.s.vars.n = 'x'.repeat(9e4); l.states.s.vars.fremd = 1; l.states.s.later = Array.from({ length: 5000 }, () => ({ n: 'n4', p: 'out', by: 'a:999', t: 1 })); l.states.s.later.push({ n: 'n7', p: '__proto__', by: '', t: 1 }); l.states['lampe#1'].vars.z = { __proto__: 1 }; l.states['boese#1'] = { of: 'boese', nr: 1 }; l.states.s.mem = JSON.parse('{"__proto__":{"x":1}}'); l.shared = [[[[[[[1]]]]]]]; l.stage = [{ what: 'film', name: 'x' }]; l.goal = { text: 'x'.repeat(999) }; });
    const st = stateOf(n).state; expect(st.s!.vars).toMatchObject({ n: 0 }); expect('fremd' in st.s!.vars).toBe(false); expect(st.s!.later).toHaveLength(1); expect(Object.keys(st)).toEqual(['s', 'lampe#1']); expect(typeof st['lampe#1']!.vars.z).toBe('number'); expect(stateOf(n).stage ?? {}).toEqual({}); expect(() => go(n, 0.5)).not.toThrow();
  });
});

describe('Dauerhafte Werte', () => {
  it('kommen als Merker in den Spielstand und von dort zurück; Unbrauchbares nicht', async () => {
    const { recordStory } = await import('../src/meta/story'), { cleanOwn } = await import('../src/meta/own'), p = { story: { flags: {} } } as unknown as Parameters<typeof recordStory>[0], s = script([['start'], ['save_add', { name: 'rekord', by: 3 }], ['save_get', { name: 'rekord' }], ['hint']], ['0.out>1.in', '1.out>3.in', '2.v>3.text']);
    const { w } = world([s]); w.players[0]!.setup!.own = { rekord: 4 }; const e = go(w, 0.1); expect(toasts(e)).toEqual(['7']); for (const x of e) if (x.type === 'story') recordStory(p, x.flag); expect(p.story.own).toEqual({ rekord: 7 }); expect(p.story.flags).toEqual({});
    for (const f of ['x=__proto__=1', 'x=a=', 'x=a={"b":1}', `x=${'a'.repeat(99)}=1`]) recordStory(p, f); expect(p.story.own).toEqual({ rekord: 7 }); expect(cleanOwn({ a: 1, b: [], c: NaN })).toEqual({ a: 1 }); expect(cleanOwn('x')).toBeUndefined();
  });
});

describe('Verweise nach draußen', () => {
  const fn = (id: string, nodes: object[]) => ({ id, name: id, in: [], out: [], vars: [], frames: [], wires: [], nodes: nodes.map((n, i) => ({ id: `${id}${i}`, x: 0, y: 0, ...n })) });
  it('werden auch in Funktionen, Ästen und der Sammlung gefunden', () => {
    const s = checkScript({ id: 's', name: 'S', nodes: [{ id: 'c', type: 'call', x: 0, y: 0, values: { fn: 'lib' } }], wires: [], functions: [fn('eigen', [{ type: 'film', values: { film: 'x_weg' } }])], trees: [{ id: 't', name: 'T', root: { id: 'r', kind: 'do', type: 'film', values: { film: 'x_ast' } } }] }), library = [fn('lib', [{ type: 'film', values: { film: 'x_lib' } }])];
    expect(checkForeign(s, {}).map((f) => [f.graph, f.node])).toEqual([['eigen', 'eigen0'], ['t', 'r']]); expect(checkProject({ scripts: { scripts: [s], library } }).map((f) => f.text)).toContainEqual(expect.stringContaining('Sammlung: lib'));
    expect(usedNodes(s, library as never).map((n) => n.values?.film ?? n.type)).toEqual(['call', 'x_weg', 'x_ast', 'x_lib']);
  });
});
it('nach dem Wiederherstellen einer Lage zeigt das Bild wieder, was dazugehört, und die Blaupause zählt dort weiter', () => {
  const s = script([['start'], ['ticker', { gap: 1 }], ['addvar', { name: 'n' }], ['hud_text', { name: 'zahl' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in', '2.v>3.v'], { vars: [{ name: 'n', type: 'number', value: 0 }] }), { w } = world([s]); go(w, 2.5);
  const shown = () => Object.values(stateOf(w).stage ?? {}).map((x) => x.data?.value), before = shown(), kept = structuredClone(w.mem.skripte); go(w, 3); expect(shown()).not.toEqual(before); w.mem.skripte = kept; const said = go(w, 0.05).filter((e) => e.type === 'script');
  expect(said.map((e) => [e.what, e.data?.value])).toEqual([['reset', undefined], ['hud', before[0]]]); const next = Number(before[0]) + 1; go(w, 1); expect(shown()).toEqual([String(next)]);
});
