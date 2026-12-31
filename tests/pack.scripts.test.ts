import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { NODES, fits } from '../src/pack/scripting/nodes';
import { BUDGET, debug, fire, peek, resumeScript, stateOf, stepScript } from '../src/pack/scripting/run';
import { type Script, type ScriptNode, type ScriptPlace, type ScriptValue, checkScript, shape } from '../src/pack/shape/scripts';
import applier, { checkLinks } from '../src/pack/sim/scripts';
import { emptyEdits, make, shape as sceneShape } from '../src/pack/shape/scene';
import scene from '../src/pack/sim/scene';
import { useOf } from '../src/pack/sim/scene/things';
import { toBool } from '../src/pack/scripting/nodes';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { setupFor, spec } from './helpers';

const pack = new Pack<SimHost>({ registry }, [applier as unknown as Applier<object, SimHost>], (e) => { throw e; });
afterEach(() => { debug.watch = null; pack.enter(null); pack.set('scripts', { scripts: [] }); });
type N = [type: string, values?: Record<string, ScriptValue>];
/** Kurzschrift: Bausteine n0, n1 …; Leitungen als `0.out>1.in` */
const script = (nodes: N[], wires: string[], more: Partial<Script> = {}): Script => checkScript({ id: 's', name: 'Probe', scope: {}, nodes: nodes.map(([type, values], i): ScriptNode => ({ id: `n${i}`, type, x: i * 200, y: 0, values })), wires: wires.map((t) => { const [, a, ap, b, bp] = /^(\d+)\.(\w+)>(\d+)\.(\w+)$/.exec(t)!; return { a: `n${a}`, ap, b: `n${b}`, bp }; }), ...more });
const world = (list: Script[], s: MapSpec = spec('woods', 5)) => { pack.enter(null); pack.set('scripts', { scripts: list }); const w = new World(s); pack.enter(w); const p = w.addPlayer(setupFor()); return { w, p }; };
const go = (w: World, sec: number) => { const all = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.step(); all.push(...w.drain()); } return all; };
const toasts = (l: ReturnType<typeof go>) => l.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
const zone = (p: Partial<ScriptPlace> = {}): ScriptPlace => ({ id: 'z', name: 'Zone', kind: 'zone', x: 6, z: 0, base: 'start', r: 2, ...p });

describe('Bausteine', () => {
  it('sind vollständig beschrieben und haben eindeutige Anschlüsse', () => {
    for (const d of NODES.values()) { expect(d.title && d.hint, d.type).toBeTruthy(); for (const l of [d.in, d.out]) expect(new Set(l.map((p) => p.id)).size, d.type).toBe(l.length); expect([!!d.when, !!d.run, !!d.value].filter(Boolean), d.type).toHaveLength(1); if (d.run) expect(d.in[0], d.type).toMatchObject({ id: 'in', type: 'flow' }); }
    for (const t of ['start', 'enter', 'leave', 'killed', 'used', 'timer', 'low', 'cleared', 'quest', 'if', 'compare', 'math', 'random', 'repeat', 'delay', 'sequence', 'spawn', 'move', 'hurt', 'heal', 'status', 'gate', 'anim', 'sound', 'music', 'fx', 'camera', 'say', 'hint', 'give', 'film']) expect(NODES.has(t), t).toBe(true);
  });
  it('jede Vorgabe besteht die eigene Prüfung', () => { const r = script([...NODES.keys()].map((t): N => [t]), []); expect(checkLinks(r, registry).filter((f) => f.level === 'error').map((f) => f.text).filter((t) => !/fehlt die/.test(t))).toEqual([]); });
  it('verbindet nur, was zusammenpasst', () => { expect(fits('object', 'place')).toBe(true); expect(fits('number', 'text')).toBe(true); expect(fits('flow', 'any')).toBe(false); expect(fits('text', 'number')).toBe(false); });
});

describe('Ablauf', () => {
  it('Trigger betreten → Animation → Klang → Tür öffnen', () => {
    const s = script([['enter', { zone: 'place:z' }], ['anim', { clip: 'interact', s: 0.5 }], ['sound', { name: 'gate_open' }], ['gate', { gate: 'place:tor' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in'], { places: [zone(), { id: 'tor', name: 'Tor', kind: 'gate', base: 'start', x: 9, z: 0, len: 4 }] });
    expect(checkLinks(s, registry)).toEqual([]); const { w, p } = world([s]), gate = w.state.gates.at(-1)!; expect(gate.closed).toBe(true); go(w, 0.5); expect(p.action).toBeNull(); expect(gate.closed).toBe(true);
    p.x = w.map.spawn.x + 6; p.z = w.map.spawn.z; w.step(); w.drain(); expect(p.anim.clip).toBe('interact'); expect(gate.closed).toBe(true); const e = go(w, 0.6); expect(e).toContainEqual(expect.objectContaining({ type: 'script', what: 'sound', name: 'gate_open' })); expect(e).toContainEqual({ type: 'gate', gateId: gate.id, closed: false }); expect(gate.closed).toBe(false);
  });
  it('rechnet, vergleicht, verzweigt und merkt sich Variablen', () => {
    const s = script([['timer', { after: 0.5 }], ['addvar', { name: 'n', by: 2 }], ['getvar', { name: 'n' }], ['compare', { op: 'ge', b: 6 }], ['if'], ['hint', { text: 'genug' }], ['hint', { text: 'noch nicht' }]], ['0.out>1.in', '1.out>4.in', '2.v>3.a', '3.v>4.cond', '4.yes>5.in', '4.no>6.in'], { vars: [{ name: 'n', type: 'number', value: 0 }] });
    expect(toasts(go(world([s]).w, 1.75))).toEqual(['noch nicht', 'noch nicht', 'genug']);
  });
  it('Schleifen, Reihenfolge und Zähler laufen in der gezeigten Reihenfolge', () => {
    const s = script([['start'], ['sequence'], ['repeat', { n: 3 }], ['join', { a: 'Runde ' }], ['hint'], ['hint', { text: 'fertig' }], ['hint', { text: 'zweitens' }]], ['0.out>1.in', '1.a>2.in', '1.b>6.in', '2.body>4.in', '2.i>3.b', '3.v>4.text', '2.out>5.in']);
    expect(toasts(go(world([s]).w, 0.1))).toEqual(['Runde 1', 'Runde 2', 'Runde 3', 'fertig', 'zweitens']);
  });
  it('eine Endlosschleife hält das Spiel nicht an, sondern nur das Skript', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {}), s = script([['start'], ['once'], ['sequence'], ['hint', { text: 'x' }]], ['0.out>2.in', '2.a>2.in']), t = script([['timer', { after: 0.2 }], ['hint', { text: 'lebt' }]], ['0.out>1.in'], { id: 't' }), { w } = world([s, t]); expect(toasts(go(w, 0.5))).toEqual(['lebt', 'lebt']); expect(stateOf(w).state.s!.dead).toContain(String(BUDGET)); expect(quiet).toHaveBeenCalledOnce(); quiet.mockRestore();
  });
  it('besiegte Gegner, Leben unter, Spawnen und Schaden greifen ineinander, auch wenn ein Skript selbst tötet', () => {
    const s = script([['start'], ['spawn', { foe: 'lost', n: 2, at: 'start', spread: 1 }], ['hurt', { amount: 100, share: true }], ['killed', { foe: 'lost', every: 2 }], ['hint', { text: 'beide' }], ['low', { share: 50 }], ['hint', { text: 'knapp' }]], ['0.out>1.in', '1.out>2.in', '1.made>2.who', '3.out>4.in', '5.out>6.in']);
    const { w, p } = world([s]); expect(toasts(go(w, 0.2))).toContain('beide'); p.hp = p.stats.maxHp * 0.4; expect(toasts(go(w, 0.2))).toEqual(['knapp']); expect(toasts(go(w, 0.2))).toEqual([]);
  });
  it('Verzögern, Warten und Bewegen dauern so lange wie angegeben', () => {
    const s = script([['start'], ['delay', { s: 0.5 }], ['move', { who: 'players', to: 'place:z', s: 1 }], ['hint', { text: 'da' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in'], { places: [zone({ kind: 'point', x: 3 })] }), { w, p } = world([s]);
    expect(toasts(go(w, 1.4))).toEqual([]); expect(toasts(go(w, 0.3))).toEqual(['da']); expect(Math.hypot(p.x - w.map.spawn.x - 3, p.z - w.map.spawn.z)).toBeLessThan(0.3);
  });
  it('Schalter benutzen und Gespräch mit Antworten', () => {
    const s = script([['used', { thing: 'place:h' }], ['say', { title: 'Tür', text: 'Öffnen?', a: 'Ja', b: 'Nein' }], ['hint', { text: 'ja' }], ['hint', { text: 'nein' }]], ['0.out>1.in', '1.a>2.in', '1.b>3.in'], { places: [{ id: 'h', name: 'Hebel', kind: 'switch', base: 'start', x: 1, z: 0, prompt: 'Ziehen', look: 'shrine' }] });
    const { w, p } = world([s]), t = w.state.interactables.at(-1)!; expect(t.prompt).toBe('Ziehen'); go(w, 0.1); p.x = t.x; p.z = t.z; w.inputs.get(p.id)!.buttons = 512; const e = go(w, 0.1), d = e.find((x) => x.type === 'dialog'); expect(d).toMatchObject({ dialog: { title: 'Tür' } }); w.command(p.id, { cmd: 'dialog', dialogId: (d as { dialog: { id: string } }).dialog.id, option: 'b' }); expect(toasts(go(w, 0.1))).toEqual(['nein']);
  });
  it('eigene Ereignisse erreichen andere Skripte', () => { const a = script([['start'], ['raise', { name: 'los' }]], ['0.out>1.in'], { id: 'a' }), b = script([['custom', { name: 'los' }], ['hint', { text: 'gehört' }]], ['0.out>1.in'], { id: 'b' }); expect(toasts(go(world([a, b]).w, 0.2))).toEqual(['gehört']); });
  it('gilt nur, wo es soll', () => { const s = (scope: Script['scope']) => script([['start'], ['hint', { text: 'hier' }]], ['0.out>1.in'], { scope }), run = (x: Script) => toasts(go(world([x]).w, 0.1)).length; expect([run(s({})), run(s({ region: 'woods' })), run(s({ region: 'citadel' })), run(s({ region: 'woods', seed: 5 })), run(s({ seed: 6 })), run({ ...s({}), on: false })]).toEqual([1, 1, 0, 1, 0, 0]); });
});

describe('Jeder Ablauf behält seine eigenen Werte', () => {
  it('fallen mehrere Gegner im selben Schritt, bekommt jeder Ablauf seinen Ort, auch nach einer Pause', () => {
    const s = script([['killed'], ['delay', { s: 0.3 }], ['fx', { fx: 'shrine_bless' }]], ['0.out>1.in', '1.out>2.in', '0.at>2.at']), { w, p } = world([s]); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); go(w, 0.1);
    const foes = [2, 4, 6].map((d) => w.spawnEnemy('lost', p.x + d, p.z, { level: 1 })), at = foes.map((f) => Math.round(f.x)); for (const f of foes) w.damage(null, f, { amount: 1e9, flat: true, element: 'physical', secondary: true, unblockable: true, dot: true });
    const seen = go(w, 0.6).flatMap((e) => (e.type === 'fx' && e.fx === 'shrine_bless' ? [Math.round(e.x)] : [])); expect(seen.sort()).toEqual(at.sort());
  });
  it('„Für jeden“ mit einer Pause trifft jeden einmal, nicht den letzten mehrmals', () => {
    const s = script([['start'], ['spawn', { foe: 'lost', n: 3, at: 'start', spread: 4 }], ['each'], ['delay', { s: 0.2 }], ['status', { status: 'haste', s: 5 }]], ['0.out>1.in', '1.out>2.in', '1.made>2.who', '2.body>3.in', '3.out>4.in', '2.one>4.who']), { w } = world([s]); go(w, 0.5);
    const foes = w.state.actors.filter((a) => a.defId === 'lost'); expect(foes.length).toBeGreaterThanOrEqual(3); expect(foes.filter((a) => w.has(a, 'haste')).length).toBe(3);
  });
  it('Ja/Nein lässt sich mit geschriebenem „ja“ und „nein“ vergleichen', () => {
    expect([toBool('nein'), toBool('Falsch'), toBool('ja'), toBool('')]).toEqual([false, false, true, false]);
    const s = (b: ScriptValue) => script([['start'], ['getvar', { name: 'auf' }], ['compare', { op: 'eq', b }], ['if'], ['hint', { text: 'gleich' }]], ['0.out>3.in', '1.v>2.a', '2.v>3.cond', '3.yes>4.in'], { vars: [{ name: 'auf', type: 'bool', value: true }] }); expect(toasts(go(world([s('ja')]).w, 0.1))).toEqual(['gleich']); expect(toasts(go(world([s('nein')]).w, 0.1))).toEqual([]);
  });
});

describe('Weitere Ereignisse', () => {
  it('Treffer, Fähigkeit, Aufheben, Stufe und entdeckter Raum lösen aus und liefern ihre Werte', () => {
    const s = script([['struck', { min: 5 }], ['hint'], ['ability'], ['hint', { text: 'Fähigkeit' }], ['levelup'], ['hint'], ['found'], ['hint', { text: 'Raum' }], ['picked', { kind: 'gold' }], ['hint', { text: 'Gold' }]], ['0.out>1.in', '0.n>1.text', '2.out>3.in', '4.out>5.in', '4.n>5.text', '6.out>7.in', '8.out>9.in']), { w, p } = world([s]); const first = toasts(go(w, 0.2)); expect(first).toContain('Raum');
    w.emit({ type: 'hit', srcId: 0, dstId: p.id, x: p.x, z: p.z, amount: 7, crit: false, element: 'fire', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }); w.emit({ type: 'hit', srcId: 0, dstId: p.id, x: p.x, z: p.z, amount: 2, crit: false, element: 'fire', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }); expect(toasts(go(w, 0.05))).toEqual(['7']);
    w.emit({ type: 'pickup', playerId: p.id, kind: 'resource', resource: 'gold', amount: 3 }); expect(toasts(go(w, 0.05))).toEqual(['Gold']); p.level += 1; expect(toasts(go(w, 0.05))).toEqual([String(p.level)]); w.inputs.get(p.id)!.buttons = 1; expect(toasts(go(w, 1))).toContain('Fähigkeit');
  });
});

describe('Zusammenspiel mit dem Szenen-Editor', () => {
  /** Beide Abschnitte zugleich, in beiden Reihenfolgen des Einspielens gleich */
  const both = (scripts: Script[], made: Record<string, ReturnType<typeof make>>) => { const p = new Pack<SimHost>({ registry }, [scene, applier] as unknown as Applier<object, SimHost>[], (e) => { throw e; }), sp = spec('woods', 5); p.set('scene', sceneShape.check({ scenes: { woods: { ...emptyEdits(), made } }, layers: {} })); p.set('scripts', { scripts }); const plain = new World(sp).map; p.map(plain, sp); const w = new World(sp, plain); w.addPlayer(setupFor()); p.enter(w); return { w, end: () => { p.set('scripts', { scripts: [] }); p.set('scene', sceneShape.empty()); p.enter(null); } }; };
  const spot = () => { const m = new World(spec('woods', 5)).map; return m.spawn; };
  it('ein Bereich des Szenen-Editors dient als Zone, auch als Rechteck', () => {
    const { x, z } = spot(), s = script([['enter', { zone: 'scene:made:a' }], ['hint', { text: 'drin' }]], ['0.out>1.in']); expect(checkLinks(s, registry)).toEqual([]); const { w, end } = both([s], { a: { ...make('trigger', [x + 6, 0, z], { form: 'box' }), size: [2, 3, 8] } }), p = w.players[0]!;
    expect(toasts(go(w, 0.1))).toEqual([]); p.x = x + 6.8; p.z = z + 3.5; expect(toasts(go(w, 0.05))).toEqual(['drin']); end();
  });
  it('öffnet Truhen und Tore, die „nur durch Skript“ aufgehen, und startet Spawnpunkte', () => {
    const { x, z } = spot(), s = script([['timer', { after: 0.5, repeat: false }], ['gate', { gate: 'scene:made:t' }], ['gate', { gate: 'scene:made:g' }], ['scene', { what: 'scene:made:s' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in']);
    const { w, end } = both([s], { t: make('thing', [x + 3, 0, z], { what: 'chest', opens: 'script' }), g: make('gate', [x + 9, 0, z], { opens: 'script' }), s: make('spawn', [x, 0, z + 4], { enemy: 'lost', count: 2, when: 'trigger' }) }); go(w, 0.2);
    const chest = useOf(w, 'made:t')!, gate = w.state.gates.at(-1)!, foes = () => w.state.actors.filter((a) => a.mem.packSpawn === 's').length; expect([!!chest.data.sealed, gate.closed, foes()]).toEqual([true, true, 0]); go(w, 0.6); expect([!!chest.data.sealed, gate.closed, foes()]).toEqual([false, false, 2]); expect(chest.prompt).not.toBe(''); end();
  });
  it('eine eigene Animation geht als Ansage mit Wesen und Dauer hinaus', () => { const s = script([['start'], ['anim', { clip: 'own:winken', s: 0.4 }], ['hint', { text: 'fertig' }]], ['0.out>1.in', '1.out>2.in']), { w, p } = world([s]), e = go(w, 0.2); expect(checkLinks(s, registry)).toEqual([]); expect(e).toContainEqual({ type: 'script', what: 'clip', name: 'winken', actorId: p.id, v: 0.4 }); expect(e).toContainEqual({ type: 'script', what: 'pose', name: 'idle', actorId: p.id, v: 0.4 }); expect(p.action).not.toBeNull(); expect(toasts(e)).toEqual([]); expect(toasts(go(w, 0.4))).toEqual(['fertig']); });
});

describe('Gleichlauf', () => {
  const many = script([['timer', { after: 0.3 }], ['random', { a: 1, b: 100 }], ['hint'], ['spawn', { foe: 'lost', n: 1, at: 'start', spread: 4 }], ['chance', { p: 40 }], ['heal'], ['push', { who: 'enemies', from: 'start', m: 3 }]], ['0.out>2.in', '1.v>2.text', '2.out>3.in', '3.out>4.in', '4.yes>5.in', '4.no>6.in']);
  it('zweimal gespielt ist zweimal dasselbe, Zustand bleibt reines JSON', () => { const run = () => { const { w } = world([many]), e = go(w, 6); return JSON.stringify([e, w.state.actors.map((a) => [a.x, a.z, a.hp]), w.mem.skripte]); }, a = run(); expect(run() === a).toBe(true); expect(JSON.parse(a)[2].state.s.vars).toEqual({}); });
  it('ohne Skripte bleibt die Welt unberührt', () => { const run = (list: Script[]) => { const { w } = world(list), step = Object.hasOwn(w, 'step'); go(w, 2); return [step, JSON.stringify(w.state)] as const; }, plain = run([]); expect(plain[0]).toBe(false); expect(run([{ ...many, on: false }])[1] === plain[1]).toBe(true); });
});

describe('Fehlersuche', () => {
  it('hält am Haltepunkt, zeigt Werte, geht einzeln weiter und meldet durchlaufene Leitungen', () => {
    const s = script([['start'], ['math', { a: 2, op: 'mul', b: 21 }], ['hint'], ['hint', { text: 'danach' }]], ['0.out>2.in', '1.v>2.text', '2.out>3.in']), passed: number[] = [], stops = new Set(['n2']); debug.watch = { before: (_s, t) => stops.has(t.n), passed: (_s, i) => void passed.push(i), fault() {} };
    const { w } = world([s]); expect(toasts(go(w, 0.02))).toEqual([]); expect(stateOf(w).state.s!.halt).toBe(true); expect(peek(w, stateOf(w) && s, 'n2')!.in.text).toBe('42'); expect(peek(w, s, 'n1')!.out.v).toBe('42');
    expect(stepScript(w, s)?.n).toBe('n3'); expect(toasts(w.drain())).toEqual(['42']); resumeScript(w, s); expect(toasts(w.drain())).toEqual(['danach']); expect(passed).toEqual([0, 2]);
  });
  it('startet ein Ereignis von Hand', () => { const s = script([['boss'], ['hint', { text: 'ja' }]], ['0.out>1.in']), { w, p } = world([s]); go(w, 0.1); fire(w, s, 'n0', `a:${p.id}`); expect(toasts(go(w, 0.1))).toEqual(['ja']); });
  it('eine Änderung am laufenden Skript wirkt sofort, Verschieben startet nichts neu', () => {
    const s = script([['start'], ['hint', { text: 'eins' }]], ['0.out>1.in']), { w } = world([s]); expect(toasts(go(w, 0.1))).toEqual(['eins']); const moved = structuredClone(s); moved.nodes[0]!.x = 900; pack.set('scripts', { scripts: [moved] }); expect(toasts(go(w, 0.1))).toEqual([]); const other = structuredClone(s); other.nodes[1]!.values = { text: 'zwei' }; pack.set('scripts', { scripts: [other] }); expect(toasts(go(w, 0.1))).toEqual(['zwei']);
  });
});

describe('Prüfung', () => {
  it('nennt kaputte Verweise, falsche Leitungen und Unerreichtes', () => {
    const s = script([['spawn', { foe: 'gibtsnicht' }], ['math'], ['if'], ['enter'], ['hurt', { amount: -5 }]], ['1.v>0.in', '1.v>2.cond']), text = checkLinks(s, registry).map((f) => f.text).join('\n'); for (const t of ['gibtsnicht', 'passt nicht', 'kommt kein Ablauf an', 'fehlt die Zone', 'außerhalb']) expect(text).toContain(t); expect(applier.verify!({ scripts: [s] }, { registry }).some((f) => f.level === 'error')).toBe(true);
  });
  it('lehnt Unlesbares ab', () => { const good = script([['start']], []); for (const bad of [null, { scripts: 3 }, { scripts: [{ ...good, nodes: [{ id: '__proto__', type: 'start', x: 0, y: 0 }] }] }, { scripts: [{ ...good, wires: [{ a: 'n0', ap: 'out', b: 'weg', bp: 'in' }] }] }, { scripts: [good, good] }, { scripts: [{ ...good, nodes: [...good.nodes, ...good.nodes] }] }]) expect(() => shape.check(bad)).toThrow(); expect(shape.check({ scripts: [good] })).toEqual({ scripts: [good] }); });
});

describe('Film in der Gruppe', () => {
  /** Zwei Figuren, wie der Spielserver sie führt; `mem.film` setzt dort die Leitung */
  const duo = () => { const { w, p: a } = world([script([['timer', { after: 0.5 }], ['film', { film: 'k_woods' }], ['delay', { s: 1 }], ['hint', { text: 'danach' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in'])]), b = w.addPlayer(setupFor()); for (const p of [a, b]) p.mem.absent = false; return { w, a, b, see: (p: typeof a, on: boolean) => { p.mem.film = on ? 'k_woods' : undefined; } }; };
  const walk = (w: World, id: number) => { w.inputs.set(id, { ...w.inputs.get(id)!, mx: 1, mz: 0 }); };
  it('lässt die Welt ruhen, bis beide fertig sind, und schützt sie danach kurz', () => {
    const { w, a, b, see } = duo(); expect(go(w, 0.7).filter((e) => e.type === 'script' && e.what === 'film')).toHaveLength(1); see(a, true); see(b, true); const { x } = a, { time } = w.state.run, t = w.state.time, { tick } = w.state; walk(w, a.id);
    expect(toasts(go(w, 30))).toEqual([]); w.catchUp(a); expect([a.x, w.state.run.time]).toEqual([x, time]); expect(w.state.time - t).toBeCloseTo(30, 3); expect(w.state.tick - tick).toBe(1800);
    see(a, false); go(w, 1); expect(w.state.run.time).toBe(time); see(b, false); go(w, 0.1); expect(w.state.run.time).toBeGreaterThan(time); expect([a, b].every((p) => p.statuses.some((s) => s.id === 'invulnerable'))).toBe(true); walk(w, a.id); go(w, 0.5); expect(a.x).not.toBe(x);
  });
  it('wartet nicht endlos: weder auf Geräte ohne Film noch auf Nachzügler noch auf Getrennte', () => {
    const run = (w: World) => w.state.run.time; let d = duo(); go(d.w, 0.6); let t = run(d.w); go(d.w, 2.5); expect(run(d.w)).toBe(t); go(d.w, 1); expect(run(d.w)).toBeGreaterThan(t);
    d = duo(); go(d.w, 0.6); d.see(d.a, true); d.see(d.b, true); go(d.w, 1); t = run(d.w); d.see(d.a, false); go(d.w, 9); expect(run(d.w)).toBe(t); go(d.w, 2); expect(run(d.w)).toBeGreaterThan(t);
    d = duo(); go(d.w, 0.6); d.see(d.a, true); d.see(d.b, true); go(d.w, 1); d.see(d.a, false); d.b.mem.absent = true; t = run(d.w); go(d.w, 0.1); expect(run(d.w)).toBeGreaterThan(t);
    d = duo(); go(d.w, 0.6); d.see(d.a, true); d.see(d.b, true); t = run(d.w); go(d.w, 239); expect(run(d.w)).toBe(t); go(d.w, 2); expect(run(d.w)).toBeGreaterThan(t);
  });
  it('greift allein nicht ein: Dort hält das Spiel selbst an', () => { const { w } = world([script([['start'], ['film', { film: 'k_woods' }]], ['0.out>1.in'])]); go(w, 1); expect(stateOf(w).rest).toBeUndefined(); expect(w.state.run.time).toBeGreaterThan(0.9); });
});

describe('Spielstart in gemeinsamen Missionen', () => {
  const setup = () => { const { w, p } = world([script([['start'], ['hint', { text: 'Da' }]], ['0.out>1.in'])]), q = w.addPlayer(setupFor()); return { w, p, q }; };
  it('allein beginnt der Ablauf sofort', () => { expect(toasts(go(world([script([['start'], ['hint', { text: 'Da' }]], ['0.out>1.in'])]).w, 0.2))).toContain('Da'); });
  it('wartet, bis alle ihre Welt sehen, und kommt genau ein Mal', () => { const { w, p, q } = setup(); p.mem.absent = q.mem.absent = true; expect(toasts(go(w, 3))).not.toContain('Da'); p.mem.absent = false; expect(toasts(go(w, 3))).not.toContain('Da'); q.mem.absent = false; expect(toasts(go(w, 2)).filter((t) => t === 'Da').length).toBeGreaterThan(0); expect(toasts(go(w, 2))).not.toContain('Da'); });
  it('wer gar nicht kommt, hält die anderen nicht ewig auf', () => { const { w, q } = setup(); q.mem.absent = true; expect(toasts(go(w, 15))).not.toContain('Da'); expect(toasts(go(w, 7))).toContain('Da'); });
});
