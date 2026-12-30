/**
 * Führt Blaupausen aus, gleich in welchem Spiel: nach jedem Schritt der Simulation, in fester Reihenfolge, mit Zustand in `w.mem.skripte` (reines JSON).
 * Was ein Baustein tut und worauf ein Verweis zeigt, sagt der `ScriptHost`: für Eclipse `./run`, für eigene Spiele `src/pack/game/blueprints.ts`. Hier steht nichts, was ein bestimmtes Spiel voraussetzt.
 * Der Ablauf liegt als Stapel offener Aufrufe vor. Darum kann die Fehlersuche an jedem Baustein anhalten und später genau dort weitermachen.
 */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { World } from '../../sim/World';
import type { Script, ScriptNode, ScriptValue, ScriptWire } from '../shape/scripts';
import type { Rest } from './rest';
import type { Made, Ref, Spot } from './refs';
import { type EventCtx, type Follow, type NodeDef, type Outs, type Run, toBool, toNumber, toText } from './nodes/base';

/** Was der Ablauf von seinem Spiel wissen muss */
export interface ScriptHost {
  node(type: string): NodeDef | undefined; /** Gilt die Blaupause in dieser Welt? */ applies(s: Script, w: World): boolean;
  /** Worauf eine feste Angabe gerade zeigt */ resolve(w: World, s: Script, made: Made, by: Ref, text: string): Ref[]; resolveSpot(w: World, s: Script, made: Made, by: Ref, text: string): Spot | null; actorOf(w: World, r: Ref): Actor | undefined;
  /** Womit ein Exemplar verbunden ist (`linked`) */ linked?(w: World, self: Ref): Ref[];
  /** Exemplare, für die die Blaupause je einmal läuft (`self`); null = einmal für die ganze Welt */ owners?(w: World, s: Script): readonly Ref[] | null;
}
const ALONE: readonly Ref[] = [''];

/** Was die Bausteine davor in genau diesem Ablauf ergeben haben. So bleibt „Ort“ der des eigenen Gegners, auch wenn drei zugleich fallen oder der Ablauf erst nach einer Pause weitergeht. */ export type Env = Readonly<Record<string, Outs>>;
/** Offener Aufruf: dieser Baustein an diesem Eingang; `via` = Leitung, über die er kam */ export interface Task { n: string; p: string; by: Ref; via?: number; o?: Env }
interface Later extends Task { t: number } interface Job { n: string; by: Ref; d: Record<string, ScriptValue>; o?: Env }
type Memory = Record<string, ScriptValue | undefined>;
/** Stand eines Skripts in einer Welt */
export interface ScriptState { vars: Record<string, ScriptValue | Ref[]>; mem: Record<string, Memory>; out: Record<string, Record<string, ScriptValue | Ref[]>>; stack: Task[]; later: Later[]; jobs: Job[]; /** angehalten von der Fehlersuche */ halt?: true; /** wegen eines Fehlers aus, samt Grund */ dead?: string }
export interface ScriptWorld { state: Record<string, ScriptState>; made: Made; /** eigene Ereignisse, die noch zuzustellen sind */ raised: { name: string; by: Ref }[]; /** Film, während dem die gemeinsame Welt ruht */ rest?: Rest }

/** Höchstzahl ausgeführter Bausteine je Skript und Schritt: Eine Endlosschleife hält das Spiel nicht an */ export const BUDGET = 3000;
/** Tiefe verschachtelter Werte */ const DEPTH = 40;

/** Mithören für den Editor. Im Spiel ist hier nie jemand. */
export interface Watcher { /** Vor einem Baustein; `true` hält an, bevor er läuft */ before(script: string, task: Task): boolean; /** Ausgänge, die gerade durchlaufen wurden */ passed(script: string, wire: number): void; fault(script: string, node: string, text: string): void }
export const debug: { watch: Watcher | null } = { watch: null };

export const stateOf = (w: World): ScriptWorld => (w.mem.skripte ??= { state: {}, made: {}, raised: [] } satisfies ScriptWorld) as ScriptWorld;
const fresh = (s: Script): ScriptState => ({ vars: Object.fromEntries(s.vars.map((v) => [v.name, v.value])), mem: {}, out: {}, stack: [], later: [], jobs: [] });

/** Vorbereitete Fassung: Bausteine und Leitungen nach Anschluss, einmal je Skriptstand gerechnet */
interface Plan { host: ScriptHost; script: Script; nodes: Map<string, ScriptNode>; events: ScriptNode[]; /** Jedes Ereignis darin wartet auf eine Meldung der Welt: Ohne Meldung gibt es nichts zu tun. */ quiet: boolean; to: Map<string, { w: ScriptWire; i: number }[]>; from: Map<string, ScriptWire> }
const plans = new WeakMap<Script, Plan>();
function planOf(host: ScriptHost, script: Script): Plan {
  let p = plans.get(script); if (p) return p; const to: Plan['to'] = new Map(), from: Plan['from'] = new Map();
  script.wires.forEach((w, i) => { const k = `${w.a}.${w.ap}`; let l = to.get(k); if (!l) to.set(k, (l = [])); l.push({ w, i }); from.set(`${w.b}.${w.bp}`, w); });
  plans.set(script, (p = { host, script, nodes: new Map(script.nodes.map((n) => [n.id, n])), events: script.nodes.filter((n) => host.node(n.type)?.when), quiet: script.nodes.every((n) => { const d = host.node(n.type); return !d?.when || d.quiet === true; }), to, from })); return p;
}

/** Ein Baustein in Arbeit */
class Call implements Run {
  constructor(readonly w: World, private plan: Plan, readonly st: ScriptState, private home: ScriptWorld, private node: ScriptNode, private def: NodeDef, readonly by: Ref, private env: Env | undefined = undefined, private depth = 0, /** nur ansehen: würfelt nicht neu und schreibt nichts */ private look = false, /** Exemplar, dem die Blaupause gehört */ readonly self: Ref = '') {}
  private got: Outs | null = null;
  /** Umgebung für alles, was auf diesen Baustein folgt */ get next(): Env | undefined { const { got, env, node } = this; return got ? { ...env, [node.id]: { ...env?.[node.id], ...got } } : env; }
  get mem(): Memory { return (this.st.mem[this.node.id] ??= {}); }
  raw(port: string): ScriptValue | Ref[] {
    const wire = this.plan.from.get(`${this.node.id}.${port}`); if (wire) return this.read(wire.a, wire.ap);
    const p = this.def.in.find((x) => x.id === port), v = this.node.values?.[port] ?? p?.value ?? ''; return p?.type === 'object' ? this.find(String(v)) : v;
  }
  private find(text: string): Ref[] { return text === 'self' ? (this.self ? [this.self] : []) : text === 'linked' ? this.plan.host.linked?.(this.w, this.self) ?? [] : this.plan.host.resolve(this.w, this.plan.script, this.home.made, this.by, text); }
  private read(id: string, port: string): ScriptValue | Ref[] {
    const n = this.plan.nodes.get(id), d = n && this.plan.host.node(n.type); if (!n || !d) return ''; const kept = this.env?.[id]?.[port] ?? this.st.out[id]?.[port]; if (!d.value || (this.look && d.random)) return kept ?? '';
    if (this.depth > DEPTH) throw new Error('Diese Werte hängen im Kreis voneinander ab.'); const v = d.value(new Call(this.w, this.plan, this.st, this.home, n, d, this.by, this.env, this.depth + 1, this.look, this.self), port); if (!this.look) (this.st.out[id] ??= {})[port] = v; return v;
  }
  num(port: string) { return toNumber(this.raw(port)); } bool(port: string) { return toBool(this.raw(port)); } text(port: string) { return toText(this.w, this.raw(port)); }
  objects(port: string): Ref[] { const v = this.raw(port); return Array.isArray(v) ? v : typeof v === 'string' ? this.find(v) : []; }
  actors(port: string) { return this.objects(port).flatMap((r) => { const a = this.plan.host.actorOf(this.w, r); return a ? [a] : []; }); }
  spot(port: string) { const v = this.raw(port); const t = Array.isArray(v) ? v[0] ?? '' : String(v); return this.plan.host.resolveSpot(this.w, this.plan.script, this.home.made, this.by, t === 'self' ? this.self : t === 'linked' ? this.find(t)[0] ?? '' : t); }
  out(port: string, v: ScriptValue | Ref[]) { (this.got ??= {})[port] = v; (this.st.out[this.node.id] ??= {})[port] = v; }
  getVar(name: string) { return this.st.vars[name] ?? 0; }
  setVar(name: string, v: ScriptValue | Ref[]) { const d = this.plan.script.vars.find((x) => x.name === name); if (!d) throw new Error(`Die Variable „${name}“ gibt es nicht.`); this.st.vars[name] = d.type === 'number' ? toNumber(v) : d.type === 'bool' ? toBool(v) : d.type === 'text' ? toText(this.w, v) : Array.isArray(v) ? v : this.find(String(v)); }
  later(seconds: number, port: string) { this.st.later.push({ n: this.node.id, p: port, by: this.by, ...carry(this.next), t: this.w.state.time + Math.max(0, seconds) }); }
  begin(job: Record<string, ScriptValue>) { this.st.jobs = this.st.jobs.filter((j) => j.n !== this.node.id || j.by !== this.by); this.st.jobs.push({ n: this.node.id, by: this.by, d: job, ...carry(this.next) }); }
  raise(name: string) { this.home.raised.push({ name, by: this.by }); }
  reply() { return { s: this.plan.script.id, n: this.node.id, by: this.by, ...carry(this.next) }; }
  /** Eingänge und Ausgänge für die Anzeige */
  values(): { in: Record<string, string>; out: Record<string, string> } { const show = (v: ScriptValue | Ref[]) => toText(this.w, v), inn: Record<string, string> = {}, out: Record<string, string> = {}; for (const p of this.def.in) if (p.type !== 'flow') { const v = this.raw(p.id); inn[p.id] = p.type === 'place' && typeof v === 'string' ? place(this.spot(p.id)) : show(v); } for (const p of this.def.out) if (p.type !== 'flow') out[p.id] = show(this.def.value ? this.read(this.node.id, p.id) : this.st.out[this.node.id]?.[p.id] ?? ''); return { in: inn, out }; }
}
const carry = (o: Env | undefined): { o?: Env } => (o ? { o } : {});
const place = (s: { x: number; z: number } | null) => (s ? `${s.x.toFixed(1)} | ${s.z.toFixed(1)}` : 'nirgends');

/** Legt die Ziele eines Ausgangs auf den Stapel. Der oberste läuft zuerst, darum rückwärts. */
function follow(plan: Plan, st: ScriptState, id: string, by: Ref, f: Follow, env?: Env): void {
  if (f === undefined) return; const list = typeof f === 'string' ? [f] : f;
  for (const port of [...list].reverse()) {
    if (port === '$again') { st.stack.push({ n: id, p: '$again', by, ...carry(env) }); continue; }
    for (const { w, i } of [...(plan.to.get(`${id}.${port.replace(/^\+/, '')}`) ?? [])].reverse()) st.stack.push({ n: w.b, p: w.bp, by, via: i, ...carry(env) });
  }
}
function fail(script: Script, st: ScriptState, node: string, text: string) { st.dead = text; st.stack = []; st.later = []; st.jobs = []; console.error(`Skript „${script.name}“, Baustein ${node}: ${text}`); debug.watch?.fault(script.id, node, text); }

/** Führt offene Aufrufe aus, höchstens `max`. `free`: der erste läuft auch an einem Haltepunkt */
function drain(w: World, plan: Plan, st: ScriptState, max: number, free = false, self: Ref = ''): number {
  const { script } = plan, home = stateOf(w); let n = 0;
  while (st.stack.length && n < max) {
    const t = st.stack[st.stack.length - 1]!; if (debug.watch && !(free && n === 0) && debug.watch.before(script.id, t)) { st.halt = true; return n; }
    st.stack.pop(); n++; if (t.via !== undefined) debug.watch?.passed(script.id, t.via); const node = plan.nodes.get(t.n), def = node && plan.host.node(node.type); if (!node || !def?.run) continue;
    try { const call = new Call(w, plan, st, home, node, def, t.by, t.o, 0, false, self), f = def.run(call, t.p === '$again', t.p); follow(plan, st, node.id, t.by, f, call.next); } catch (e) { fail(script, st, node.id, e instanceof Error ? e.message : String(e)); return n; }
  }
  return n;
}
/** Bis wohin die Ereignisse einer Welt gelesen sind. Die Ausgabe tauscht das Feld nach jedem Schritt aus; was die Skripte selbst auslösten, steht dann noch im alten. */
const read = new WeakMap<World, { list: SimEvent[]; seen: number }>();
function newEvents(w: World): SimEvent[] { const r = read.get(w), list = w.events, out = !r ? list.slice() : r.list === list ? list.slice(r.seen) : [...r.list.slice(r.seen), ...list]; read.set(w, { list, seen: list.length }); return out; }

/** Ein Schritt aller Skripte, nach dem Schritt der Welt */
export function runScripts(host: ScriptHost, w: World, scripts: readonly Script[], dt: number): void {
  const home = stateOf(w), events = newEvents(w), raised = home.raised.splice(0), active = scripts.filter((s) => host.applies(s, w)); if (!active.length) return;
  for (const script of active) for (const self of host.owners?.(w, script) ?? ALONE) {
    const key = self ? `${script.id}#${self}` : script.id, plan = planOf(host, script); if (self && !home.state[key] && !events.length && !raised.length && plan.quiet) continue;
    const st = (home.state[key] ??= fresh(script)); if (st.dead) continue; if (plan.quiet && !events.length && !raised.length && !st.later.length && !st.jobs.length && !st.stack.length) continue; const start: Task[] = []; delete st.halt;
    const enter = (n: ScriptNode, by: Ref, got: Outs = {}) => { const o: Env = { [n.id]: { ...got, who: by ? [by] : [] } }; Object.assign((st.out[n.id] ??= {}), o[n.id]); for (const { w: x, i } of plan.to.get(`${n.id}.out`) ?? []) start.push({ n: x.b, p: x.bp, by, via: i, o }); };
    for (const l of st.later) if (l.t <= w.state.time + 1e-9) for (const { w: x, i } of plan.to.get(`${l.n}.${l.p}`) ?? []) start.push({ n: x.b, p: x.bp, by: l.by, via: i, ...carry(l.o) });
    st.later = st.later.filter((l) => l.t > w.state.time + 1e-9);
    const jobs = st.jobs; st.jobs = [];
    for (const j of jobs) { const n = plan.nodes.get(j.n), d = n && host.node(n.type); if (!n || !d?.step) continue; try { const call = new Call(w, plan, st, home, n, d, j.by, j.o, 0, false, self), f = d.step(call, j.d, dt), on = f === undefined || (typeof f === 'string' && f.startsWith('+')); if (on) st.jobs.push(j); if (f !== undefined) { const keep = st.stack; st.stack = []; follow(plan, st, n.id, j.by, f, call.next); start.push(...st.stack.reverse()); st.stack = keep; } } catch (e) { fail(script, st, n.id, e instanceof Error ? e.message : String(e)); break; } }
    if (st.dead) continue;
    for (const n of plan.events) {
      const d = host.node(n.type)!; try {
        if (n.type === 'custom') { const name = String(n.values?.name ?? 'signal'); for (const r of raised) if (r.name === name) enter(n, r.by); continue; }
        const run = new Call(w, plan, st, home, n, d, '', undefined, 0, false, self), c: EventCtx = { w, events, dt, run, mem: run.mem };
        for (const hit of d.when!(c)) if (typeof hit === 'string') enter(n, hit); else enter(n, hit.by, hit.out);
      } catch (e) { fail(script, st, n.id, e instanceof Error ? e.message : String(e)); break; }
    }
    if (st.dead) continue;
    // Angehaltenes zuerst zu Ende, dann das Neue in der Reihenfolge seines Eintreffens
    st.stack.unshift(...start.reverse());
    if (drain(w, plan, st, BUDGET, false, self) >= BUDGET && st.stack.length) fail(script, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine in einem Schritt. Wahrscheinlich dreht sich eine Schleife im Kreis: Setze „Verzögern“ hinein.`);
  }
}
/** Fehlersuche: führt genau einen Baustein aus. Gibt den nächsten zurück oder null, wenn der Ablauf zu Ende ist. */
export function stepScript(host: ScriptHost, w: World, script: Script): Task | null { const st = stateOf(w).state[script.id]; if (!st) return null; drain(w, planOf(host, script), st, 1, true); const next = st.stack[st.stack.length - 1] ?? null; if (!next) delete st.halt; return next; }
/** Läuft weiter bis zum nächsten Haltepunkt */
export function resumeScript(host: ScriptHost, w: World, script: Script): void { const st = stateOf(w).state[script.id]; if (!st) return; delete st.halt; drain(w, planOf(host, script), st, BUDGET, true); }
/** Werte an einem Baustein, ohne etwas zu verändern */
export function peek(host: ScriptHost, w: World, script: Script, id: string): { in: Record<string, string>; out: Record<string, string> } | null {
  const st = stateOf(w).state[script.id], plan = planOf(host, script), n = plan.nodes.get(id), d = n && host.node(n.type); if (!st || !n || !d) return null; const top = st.stack[st.stack.length - 1], by = top?.by ?? (Array.isArray(st.out[id]?.who) ? (st.out[id]!.who as Ref[])[0] ?? '' : '');
  try { return new Call(w, plan, st, stateOf(w), n, d, by, top?.o, 0, true).values(); } catch { return null; }
}
/** Startet den Ablauf hinter einem Ereignis von Hand, als hätte es `by` ausgelöst */
export function fire(host: ScriptHost, w: World, script: Script, id: string, by: Ref): void {
  const st = (stateOf(w).state[script.id] ??= fresh(script)), plan = planOf(host, script); if (st.dead) { delete st.dead; } const who = by ? [by] : []; (st.out[id] ??= {}).who = who; follow(plan, st, id, by, 'out', { [id]: { who } });
}
/** Vergisst den Stand eines Skripts, damit es neu beginnt */
export const forget = (w: World, id: string): void => { delete stateOf(w).state[id]; };
