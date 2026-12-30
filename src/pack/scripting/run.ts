/**
 * Führt Blaupausen in einer Welt aus: nach jedem Schritt der Simulation, in fester Reihenfolge, mit Zustand in `w.mem.skripte` (reines JSON, ./state).
 * Es läuft nur dort, wo die Welt wirklich rechnet, also allein im Browser und in der Gruppe auf dem Spielserver. Die Mitspieler bekommen Zustand und Ereignisse wie alles andere.
 * Der Ablauf liegt als Stapel offener Aufrufe vor. Darum kann die Fehlersuche an jedem Baustein anhalten und später genau dort weitermachen.
 * Je Besitzer läuft ein eigenes Exemplar (./owners): jeder Gegner, jede Fähigkeit im Einsatz, jeder gesetzte Baustein hat eigene Variablen und Merker.
 */
import type { SimEvent } from '../../contracts/sim';
import { DialogHandlers } from '../../sim/registry';
import { addEvent, eventDef } from '../../sim/world/events/registry';
import type { World } from '../../sim/World';
import { type Data, type LinkWhen, ownerOf, type Script, type ScriptValue, type ScriptVar } from '../shape/scripts';
import { type EventCtx, type Follow, isTable, type Run, toBool, toNumber, toText } from './kit';
import { begin, muster } from './owners';
import { type Flat, type Plan, planOf } from './plan';
import { actorOf, type Asker, clearAway, evenOut, resolve, resolveSpot } from './realm';
import { catchUpStage } from './stage';
import { type Env, type Outs, type Raised, type Ref, RUN_LIMITS, type ScriptState, stateOf, type Task } from './state';

export { applies } from './owners';
export { furnish } from './realm';
/** Ereignis, an das Schalter der Blaupausen weiterleiten */ export const SWITCH = 'skript';
export { type Env, type ScriptState, type ScriptWorld, stateOf, type Task } from './state';
/** Höchstzahl ausgeführter Bausteine je Blaupause und Schritt */ export const BUDGET = RUN_LIMITS.budget;

/** Mithören für den Editor. Im Spiel ist hier nie jemand. `script` ist die laufende Blaupause, `place` die Stelle, an der Leitung oder Baustein gezeichnet sind (bei Geerbtem und Funktionen woanders). */
export interface Watcher {
  /** Vor einem Baustein; `true` hält an, bevor er läuft */ before(script: string, task: Task, place: Flat['place'], key: string): boolean;
  /** Leitungen, die gerade durchlaufen wurden */ passed(script: string, wire: number, place: Plan['wires'][number], key: string, /** gezeichneter Baustein oder Ast, bei dem sie ankommt */ to: string): void;
  fault(script: string, node: string, text: string): void;
  /** Baustein „Ins Protokoll schreiben“ */ note?(script: string, key: string, place: Flat['place'], text: string): void;
  /** Rechenzeit eines Exemplars in diesem Schritt */ spent?(script: string, key: string, ms: number, nodes: number): void;
}
export const debug: { watch: Watcher | null } = { watch: null };

/** Zu großes hält die Blaupause an, statt den Speicher zu füllen */
function weigh(v: Data): Data {
  if (typeof v !== 'object') return typeof v === 'string' && v.length > 4000 ? v.slice(0, 4000) : typeof v === 'number' && !Number.isFinite(v) ? 0 : v;
  let n = 0; const count = (x: Data, depth: number) => { if (typeof x !== 'object') return; if (depth > 8) throw new Error('Die Liste ist zu tief verschachtelt.'); const l = Array.isArray(x) ? x : Object.values(x); n += l.length; if (n > RUN_LIMITS.entries) throw new Error(`Eine Liste oder Tabelle darf höchstens ${RUN_LIMITS.entries} Einträge haben.`); for (const y of l) count(y, depth + 1); };
  count(v, 0); return v;
}
const carry = (o: Env | undefined): { o?: Env } => (o ? { o } : {});

/** Ein Baustein in Arbeit */
class Step implements Run {
  private got: Outs | null = null; private readonly me: Asker;
  constructor(readonly w: World, readonly plan: Plan, readonly st: ScriptState, readonly key: string, private node: Flat, readonly by: Ref, private env: Env | undefined = undefined, private depth = 0, /** nur ansehen: würfelt nicht neu und schreibt nichts */ private look = false) { this.me = { self: this.self, key }; }
  get self(): Ref { return this.st.nr !== undefined && ownerOf(this.plan.script).kind === 'type' ? `x:${this.st.nr}` : this.st.self ?? ''; }
  get owner() { return ownerOf(this.plan.script); }
  get script(): Script { return this.plan.script; } get content() { return this.plan.data; } get values() { return this.node.values; }
  /** Umgebung für alles, was auf diesen Baustein folgt */ get next(): Env | undefined { const { got, env, node } = this; return got ? { ...env, [node.id]: { ...env?.[node.id], ...got } } : env; }
  get mem() { return (this.st.mem[this.node.id] ??= {}); }
  data(name: string) { return this.st.data?.[name]; }
  stateOf(machine: string) { return this.st.machines?.[machine]; } setState(machine: string, state: string) { (this.st.mem['@machine'] ??= {})[machine] = state; }

  raw(port: string): Data {
    const wire = this.plan.from.get(`${this.node.id}.${port}`); if (wire) return this.read(wire.a, wire.ap);
    const p = this.node.ports.in.find((x) => x.id === port), v = this.node.values[port] ?? p?.value ?? '';
    return p?.type === 'object' ? resolve(this.w, this.plan.script, stateOf(this.w).made, this.by, String(v), this.me) : v;
  }
  private at(node: Flat): Step { return new Step(this.w, this.plan, this.st, this.key, node, this.by, this.env, this.depth + 1, this.look); }
  private read(id: string, port: string): Data {
    const n = this.plan.nodes.get(id); if (!n) return ''; if (this.depth > RUN_LIMITS.depth) throw new Error('Diese Werte hängen im Kreis voneinander ab.');
    const kept = this.env?.[id]?.[port] ?? this.st.out[id]?.[port];
    if (n.type === 'call' || n.type === 'fn_in') return this.across(n, port, kept);
    if (!n.def.value || (this.look && n.def.random)) return kept ?? '';
    const v = weigh(n.def.value(this.at(n), port)); if (!this.look) (this.st.out[id] ??= {})[port] = v; return v;
  }
  /** Werte über die Grenze einer Funktion: Rechnet sie nur, wird bei jedem Lesen neu gerechnet, sonst gilt der Stand beim Aufruf. */
  private across(n: Flat, port: string, kept: Data | undefined): Data {
    const id = n.type === 'call' ? n.id : n.call ?? '', call = this.plan.calls.get(id); if (!call) return kept ?? '';
    if (!call.fn.pure) return kept ?? ''; const from = this.plan.nodes.get(n.type === 'call' ? call.returns[0] ?? '' : id); return from ? this.at(from).raw(port) : '';
  }
  num(port: string) { return toNumber(this.raw(port)); } bool(port: string) { return toBool(this.raw(port)); } text(port: string) { return toText(this.w, this.raw(port)); }
  list(port: string): Data[] { const v = this.raw(port); return Array.isArray(v) ? v : isTable(v) ? Object.values(v) : v === '' ? [] : [v]; }
  table(port: string): Record<string, Data> { const v = this.raw(port); return isTable(v) ? v : {}; }
  blank(port: string) { return !this.plan.from.has(`${this.node.id}.${port}`) && !String(this.node.values[port] ?? this.node.ports.in.find((x) => x.id === port)?.value ?? '').trim(); }
  objects(port: string): Ref[] { const v = this.raw(port); return Array.isArray(v) ? v.filter((x): x is Ref => typeof x === 'string') : typeof v === 'string' ? resolve(this.w, this.plan.script, stateOf(this.w).made, this.by, v, this.me) : []; }
  actors(port: string) { return this.objects(port).flatMap((r) => { const a = actorOf(this.w, r); return a ? [a] : []; }); }
  spot(port: string) { const v = this.raw(port); return resolveSpot(this.w, this.plan.script, stateOf(this.w).made, this.by, String(Array.isArray(v) ? v[0] ?? '' : v), this.me); }
  out(port: string, v: Data) { const x = weigh(v); (this.got ??= {})[port] = x; (this.st.out[this.node.id] ??= {})[port] = x; }

  /** Variablen einer Funktion verdecken gleichnamige der Blaupause */
  private slot(name: string): { key: string; def: ScriptVar } | null {
    const call = this.node.call, local = call ? this.plan.calls.get(call)?.fn.vars.find((v) => v.name === name) : undefined; if (local) return { key: `${call}:${name}`, def: local };
    const def = this.plan.script.vars.find((v) => v.name === name); return def ? { key: name, def } : null;
  }
  getVar(name: string): Data { const s = this.slot(name); return s ? this.st.vars[s.key] ?? s.def.value : 0; }
  setVar(name: string, v: Data) {
    const s = this.slot(name); if (!s) throw new Error(`Die Variable „${name}“ gibt es nicht.`);
    const obj = () => (Array.isArray(v) ? v : resolve(this.w, this.plan.script, stateOf(this.w).made, this.by, String(v), this.me));
    switch (s.def.type) {
      case 'number': v = toNumber(v); break; case 'bool': v = toBool(v); break; case 'object': v = obj(); break; case 'list': v = Array.isArray(v) ? v : v === '' ? [] : isTable(v) ? Object.values(v) : [v]; break;
      case 'table': case 'struct': v = isTable(v) ? v : {}; break; case 'place': { const p = resolveSpot(this.w, this.plan.script, stateOf(this.w).made, this.by, String(Array.isArray(v) ? v[0] ?? '' : v), this.me); v = p ? `@${Math.round(p.x * 100) / 100},${Math.round(p.z * 100) / 100}` : ''; break; }
      default: v = toText(this.w, v);
    }
    this.st.vars[s.key] = weigh(v);
  }
  later(sec: number, port: string) { if (this.st.later.length >= RUN_LIMITS.later) throw new Error(`Mehr als ${RUN_LIMITS.later} Abläufe warten gleichzeitig. Wahrscheinlich startet etwas viel zu oft: Setze „Sperrzeit“ davor.`); this.st.later.push({ n: this.node.id, p: port, by: this.by, ...carry(this.next), t: this.w.state.time + Math.max(0, sec) }); }
  begin(job: Record<string, ScriptValue>) { this.st.jobs = this.st.jobs.filter((j) => j.n !== this.node.id || j.by !== this.by); if (this.st.jobs.length >= RUN_LIMITS.jobs) throw new Error(`Mehr als ${RUN_LIMITS.jobs} Bausteine arbeiten gleichzeitig.`); this.st.jobs.push({ n: this.node.id, by: this.by, d: job, ...carry(this.next) }); }
  cancel(prefix?: string) { drop(this.st, (id) => id === this.node.id || (prefix !== undefined && id.startsWith(this.node.id + prefix))); }
  cancelAll() { this.st.later = []; this.st.jobs = []; this.st.stack = []; }
  note(text: string) { debug.watch?.note?.(this.plan.script.id, this.key, this.node.place, text); }
  raise(name: string, o: { to?: readonly Ref[]; out?: Outs } = {}) { const l = stateOf(this.w).raised; if (l.length >= 1000) throw new Error('Zu viele Ereignisse auf einmal.'); l.push({ name, by: this.by, ...(o.to ? { to: o.to } : {}), ...(o.out ? { out: o.out } : {}) }); }
  event(): Outs { for (const n of this.plan.events) { const o = this.env?.[n.id]; if (o) return o; } return {}; }
  wired(port: string) { return this.plan.from.has(`${this.node.id}.${port}`) || !!this.plan.to.get(`${this.node.id}.${port}`)?.length; }
  /* Das Ziel gehört ab hier zum Ereignis: Bausteine dahinter meinen den Getroffenen */
  send(port: string, out: Outs) { if (this.st.later.length >= RUN_LIMITS.later) throw new Error(`Mehr als ${RUN_LIMITS.later} offene Folgen. Der Ablauf löst sich wahrscheinlich selbst aus.`); const e = this.plan.events.find((n) => this.env?.[n.id]), env = this.next; this.st.later.push({ n: this.node.id, p: port, by: this.by, t: this.w.state.time, o: { ...env, [this.node.id]: { ...env?.[this.node.id], ...out }, ...(e && out.target ? { [e.id]: { ...env?.[e.id], target: out.target } } : {}) } }); }
  reply() { return { s: this.key, n: this.node.id, by: this.by, ...carry(this.next) }; }

  /** Eingänge und Ausgänge für die Anzeige */
  shown(): { in: Record<string, string>; out: Record<string, string> } {
    const show = (v: Data) => (Array.isArray(v) && !v.length ? 'niemand' : toText(this.w, v)), inn: Record<string, string> = {}, out: Record<string, string> = {}, { ports, def } = this.node;
    for (const p of ports.in) if (p.type !== 'flow') { const v = this.raw(p.id), s = p.type === 'place' && typeof v === 'string' ? this.spot(p.id) : undefined; inn[p.id] = s === undefined ? show(v) : s ? `${s.x.toFixed(1)} | ${s.z.toFixed(1)}` : 'nirgends'; }
    for (const p of ports.out) if (p.type !== 'flow') out[p.id] = show(def.value || this.node.type === 'call' ? this.read(this.node.id, p.id) : this.st.out[this.node.id]?.[p.id] ?? '');
    return { in: inn, out };
  }
  /** Eingänge eines Aufrufs, wie sie jetzt sind */
  taken(): Outs { return Object.fromEntries(this.node.ports.in.filter((p) => p.type !== 'flow').map((p) => [p.id, weigh(this.raw(p.id))])); }
}
const drop = (st: ScriptState, gone: (id: string) => boolean) => { st.later = st.later.filter((x) => !gone(x.n)); st.jobs = st.jobs.filter((x) => !gone(x.n)); st.stack = st.stack.filter((x) => !gone(x.n)); };

/** Legt die Ziele eines Ausgangs auf den Stapel. Der oberste läuft zuerst, darum rückwärts. */
function follow(plan: Plan, st: ScriptState, id: string, by: Ref, f: Follow, env?: Env): void {
  if (f === undefined) return; const list = typeof f === 'string' ? [f] : f;
  for (const port of [...list].reverse()) {
    if (port === '$again') { st.stack.push({ n: id, p: '$again', by, ...carry(env) }); continue; }
    for (const { w, i } of [...(plan.to.get(`${id}.${port.replace(/^\+/, '')}`) ?? [])].reverse()) st.stack.push({ n: w.b, p: w.bp, by, via: i, ...carry(env) });
  }
}
function fail(w: World, plan: Plan, st: ScriptState, node: string, text: string) {
  st.dead = text; st.at = node; st.stack = []; st.later = []; st.jobs = []; const { id, name } = plan.script, faults = (stateOf(w).faults ??= {});
  if (!(id in faults)) { faults[id] = text; console.error(`Blaupause „${name}“, Baustein ${node}: ${text}`); } debug.watch?.fault(id, plan.nodes.get(node)?.place.node ?? node, text);
}
const reason = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Betritt eine Funktion, verlässt sie oder startet einen Baum. true = erledigt */
function cross(call: Step, plan: Plan, st: ScriptState, n: Flat, t: Task): boolean {
  if (n.type === 'call') {
    const c = plan.calls.get(n.id); if (!c) throw new Error('Die aufgerufene Funktion gibt es nicht mehr.'); if (!c.entry) throw new Error(`Der Funktion „${c.fn.name}“ fehlt ihr Eingang.`);
    for (const v of c.fn.vars) st.vars[`${n.id}:${v.name}`] = structuredClone(v.value); const args = call.taken(); st.out[c.entry] = args; follow(plan, st, c.entry, t.by, t.p === 'in' ? 'out' : t.p, { ...t.o, [c.entry]: args }); return true;
  }
  if (n.type === 'fn_out' && n.call) { const got = call.taken(); st.out[n.call] = { ...st.out[n.call], ...got }; follow(plan, st, n.call, t.by, t.p === 'in' ? 'out' : t.p, { ...t.o, [n.call]: { ...t.o?.[n.call], ...got } }); return true; }
  if (n.type === 'tree') { drop(st, (id) => id.startsWith(`${n.id}/`)); if (t.p === 'stop') return true; if (!plan.nodes.has(`${n.id}/@`)) throw new Error('Den Verhaltensbaum gibt es nicht mehr.'); follow(plan, st, `${n.id}/@`, t.by, 'start', t.o); return true; }
  if (n.type === 'bt_root') { const up = n.id.slice(0, -2), tree = plan.nodes.get(up); if (tree && new Step(call.w, plan, st, call.key, tree, t.by, t.o).bool('again')) call.later(Math.max(0.05, new Step(call.w, plan, st, call.key, tree, t.by, t.o).num('gap')), 'start'); follow(plan, st, up, t.by, t.p, t.o); return true; }
  return false;
}
/** Führt offene Aufrufe aus, höchstens `max`. `free`: der erste läuft auch an einem Haltepunkt */
function drain(w: World, plan: Plan, st: ScriptState, key: string, max: number, free = false): number {
  const { id } = plan.script; let n = 0;
  while (st.stack.length && n < max) {
    const t = st.stack[st.stack.length - 1]!, node = plan.nodes.get(t.n); if (!node) { st.stack.pop(); n++; continue; }
    if (debug.watch && !(free && n === 0) && debug.watch.before(id, t, node.place, key)) { st.halt = true; return n; }
    st.stack.pop(); n++; if (t.via !== undefined) debug.watch?.passed(id, t.via, plan.wires[t.via]!, key, node.place.node); if (!node.def.run) continue;
    try { const call = new Step(w, plan, st, key, node, t.by, t.o); if (!cross(call, plan, st, node, t)) { const f = node.def.run(call, t.p === '$again', t.p); follow(plan, st, node.id, t.by, f, call.next); } } catch (e) { fail(w, plan, st, node.id, reason(e)); return n; }
  }
  return n;
}
/** Bis wohin die Ereignisse einer Welt gelesen sind. Die Ausgabe tauscht das Feld nach jedem Schritt aus; was die Skripte selbst auslösten, steht dann noch im alten. */
const read = new WeakMap<World, { list: SimEvent[]; seen: number }>();
function newEvents(w: World): SimEvent[] { const r = read.get(w), list = w.events, out = !r ? list.slice() : r.list === list ? list.slice(r.seen) : [...r.list.slice(r.seen), ...list]; read.set(w, { list, seen: list.length }); return out; }

const COMPARE: Record<string, (a: Data, b: Data) => boolean> = { eq: (a, b) => same(a, b), ne: (a, b) => !same(a, b), lt: (a, b) => toNumber(a) < toNumber(b), le: (a, b) => toNumber(a) <= toNumber(b), gt: (a, b) => toNumber(a) > toNumber(b), ge: (a, b) => toNumber(a) >= toNumber(b) };
const same = (a: Data, b: Data) => (typeof a === 'boolean' || typeof b === 'boolean' ? toBool(a) === toBool(b) : String(a) === String(b));

/** Bausteine, die über mehrere Schritte arbeiten. false = etwas ist gescheitert */
function work(w: World, plan: Plan, st: ScriptState, key: string, dt: number, start: Task[]): boolean {
  for (const j of [...st.jobs]) {
    const n = plan.nodes.get(j.n); if (!st.jobs.includes(j)) continue; if (!n?.def.step) { st.jobs = st.jobs.filter((x) => x !== j); continue; }
    try {
      const call = new Step(w, plan, st, key, n, j.by, j.o), f = n.def.step(call, j.d, dt), goes = f === undefined || (typeof f === 'string' ? [f] : f).every((p) => p.startsWith('+')); if (!goes) st.jobs = st.jobs.filter((x) => x !== j);
      if (f !== undefined) { const keep = st.stack; st.stack = []; follow(plan, st, n.id, j.by, f, call.next); start.push(...st.stack.reverse()); st.stack = keep; }
    } catch (e) { fail(w, plan, st, n.id, reason(e)); return false; }
  }
  return true;
}
interface Round { w: World; dt: number; events: readonly SimEvent[]; raised: readonly Raised[] }
/** Ein Schritt eines Exemplars: Wartendes, Arbeitendes, Ereignisse, Zustände, dann alles, was daraus folgt */
function advance(c: Round, plan: Plan, st: ScriptState, key: string, budget: number): number {
  const { w, dt, events } = c, now = w.state.time + 1e-9, start: Task[] = []; delete st.halt; if (plan.error) { fail(w, plan, st, '', plan.error); return 0; }
  const enter = (n: Flat, by: Ref, got: Outs = {}) => { const o: Env = { [n.id]: { ...got, who: by ? [by] : [] } }; Object.assign((st.out[n.id] ??= {}), o[n.id]); for (const { w: x, i } of plan.to.get(`${n.id}.out`) ?? []) start.push({ n: x.b, p: x.bp, by, via: i, o }); };
  const first = !st.begun; st.begun = true;
  for (const l of st.later) if (l.t <= now) for (const { w: x, i } of plan.to.get(`${l.n}.${l.p}`) ?? []) start.push({ n: x.b, p: x.bp, by: l.by, via: i, ...carry(l.o) });
  st.later = st.later.filter((l) => l.t > now);

  if (!work(w, plan, st, key, dt, start)) return 0;
  const inbox = st.inbox ?? [], own = [st.self, st.nr === undefined ? undefined : `x:${st.nr}`], heard = c.raised.filter((r) => !r.to || r.to.some((x) => own.includes(x))); delete st.inbox;
  const moved = first || !plan.script.machines ? [] : turnMachines(w, plan, st, key, heard); if (first) for (const m of plan.script.machines ?? []) { (st.machines ??= {})[m.id] = { s: m.start, t: w.state.time }; moved.push({ on: 'state_in', state: `${m.id}/${m.start}` }); }
  for (const n of plan.events) {
    try {
      if (n.type === 'custom') { const name = String(n.values.name ?? 'signal'); for (const r of heard) if (r.name === name) enter(n, r.by, r.out); continue; }
      if (n.type === 'state_in' || n.type === 'state_out') { for (const m of moved) if (m.on === n.type && n.values.state === m.state) enter(n, st.self ?? ''); continue; }
      const call = new Step(w, plan, st, key, n, '');
      if (n.def.signal) { for (const s of inbox) if (s.type === n.type && (!n.def.match || n.def.match(call, s.out))) enter(n, s.by, s.out); continue; }
      const ctx: EventCtx = { w, events, dt, run: call, mem: call.mem }; for (const hit of n.def.when!(ctx)) if (typeof hit === 'string') enter(n, hit); else enter(n, hit.by, hit.out);
    } catch (e) { fail(w, plan, st, n.id, reason(e)); return 0; }
  }
  // Angehaltenes zuerst zu Ende, dann das Neue in der Reihenfolge seines Eintreffens
  st.stack.unshift(...start.reverse()); const max = Math.min(BUDGET, budget), n = drain(w, plan, st, key, max);
  if (n >= BUDGET && st.stack.length) fail(w, plan, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine in einem Schritt. Wahrscheinlich dreht sich eine Schleife im Kreis: Setze „Verzögern“ hinein.`);
  return n;
}
/** Prüft die Übergänge der Zustandsautomaten; je Schritt wechselt jeder höchstens einmal. */
function turnMachines(w: World, plan: Plan, st: ScriptState, key: string, heard: readonly Raised[]): { on: 'state_in' | 'state_out'; state: string }[] {
  const out: { on: 'state_in' | 'state_out'; state: string }[] = [], holds = (when: LinkWhen, id: string, since: number): boolean => {
    switch (when.kind) {
      case 'after': return w.state.time - since + 1e-9 >= when.s; case 'signal': return heard.some((r) => r.name === when.name); case 'var': return COMPARE[when.op]!(st.vars[when.name] ?? 0, when.value);
      case 'fn': { const c = plan.calls.get(`@${id}`), back = c && plan.nodes.get(c.returns[0] ?? ''), p = c?.fn.out[0]; return !!back && !!p && new Step(w, plan, st, key, back, st.self ?? '').bool(p.id); }
      default: return false;
    }
  };
  for (const m of plan.script.machines ?? []) {
    const s = (st.machines ??= {})[m.id] ?? { s: m.start, t: w.state.time }, want = st.mem['@machine']?.[m.id]; let to = typeof want === 'string' && m.states.some((x) => x.id === want) ? want : undefined; if (want !== undefined) delete st.mem['@machine']![m.id];
    if (to === undefined) for (const l of m.links) if (l.from === s.s && holds(l.when, l.id, s.t)) { to = l.to; break; }
    if (to === undefined) continue; out.push({ on: 'state_out', state: `${m.id}/${s.s}` }, { on: 'state_in', state: `${m.id}/${to}` }); st.machines![m.id] = { s: to, t: w.state.time };
  }
  return out;
}

/** Ein Schritt aller Blaupausen, nach dem Schritt der Welt */
export function runScripts(w: World, scripts: readonly Script[], dt: number): void {
  catchUpStage(w); const home = stateOf(w), events = newEvents(w), raised = home.raised.splice(0), round: Round = { w, dt, events, raised }; let left: number = RUN_LIMITS.total;
  for (const { script, key, st } of muster(w, scripts, events)) {
    if (st.dead) continue; const watch = debug.watch, from = watch?.spent ? performance.now() : 0, plan = planOf(script), n = advance(round, plan, st, key, Math.max(1, left)); left -= n; watch?.spent?.(script.id, key, performance.now() - from, n);
    if (st.ending || (st.once && !st.stack.length && !st.later.length && !st.jobs.length && !st.inbox?.length)) { delete home.state[key]; clearAway(w, key); }
  }
  evenOut(w, scripts); guide(w);
}
const ownState = (w: World, s: Script): ScriptState => (stateOf(w).state[s.id] ??= { vars: Object.fromEntries(s.vars.map((v) => [v.name, structuredClone(v.value)])), mem: {}, out: {}, stack: [], later: [], jobs: [] });
/**
 * Abläufe, die nicht der Takt der Welt anstößt, sondern der Kampf mitten im Schritt (src/pack/sim/forge): löst alle Ereignisse dieser Art sofort aus.
 * `fits` siebt nach den Angaben am Ereignis. Pausen und Folgen arbeitet `resumeFlow` am Ende des Schritts ab.
 */
export function fireFlow(w: World, script: Script, type: string, by: Ref, got: Outs, fits?: (event: Run, id: string) => boolean): void {
  const st = ownState(w, script), plan = planOf(script), key = script.id; if (st.dead) return; const keep = st.stack; st.stack = [];
  try {
    if (plan.error) throw new Error(plan.error);
    for (const n of plan.events) { if (n.type !== type || (fits && !fits(new Step(w, plan, st, key, n, by), n.id))) continue; Object.assign((st.out[n.id] ??= {}), got); follow(plan, st, n.id, by, 'out', { [n.id]: got }); }
    if (drain(w, plan, st, key, BUDGET) >= BUDGET && st.stack.length) fail(w, plan, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine auf einmal. Wahrscheinlich dreht sich eine Schleife im Kreis.`);
  } catch (e) { fail(w, plan, st, '', reason(e)); }
  st.stack = st.dead ? [] : [...keep, ...st.stack];
}
export function resumeFlow(w: World, script: Script, dt: number): void {
  const st = stateOf(w).state[script.id]; if (!st || st.dead || (!st.later.length && !st.jobs.length && !st.stack.length)) return; const plan = planOf(script), key = script.id, start: Task[] = [], now = w.state.time + 1e-9; delete st.halt;
  for (const l of st.later) if (l.t <= now) for (const { w: x, i } of plan.to.get(`${l.n}.${l.p}`) ?? []) start.push({ n: x.b, p: x.bp, by: l.by, via: i, ...carry(l.o) });
  st.later = st.later.filter((l) => l.t > now);
  if (!work(w, plan, st, key, dt, start)) return;
  st.stack.unshift(...start.reverse()); if (drain(w, plan, st, key, BUDGET) >= BUDGET && st.stack.length) fail(w, plan, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine in einem Schritt.`);
}
/** Eigener Zieltext und Wegweiser gehen dem vor, was die Regie in diesem Schritt eingetragen hat */
function guide(w: World) { const g = w.mem.skriptZiel as { text: string; x?: number; z?: number } | undefined, { run } = w.state; if (!g || (run.phase !== 'active' && run.phase !== 'hub')) return; run.objective = g.text; run.goal = g.x === undefined ? null : { x: g.x, z: g.z! }; }
const stateFor = (w: World, script: Script, key: string) => stateOf(w).state[key];
/** Fehlersuche: führt genau einen Baustein aus. Gibt den nächsten zurück oder null, wenn der Ablauf zu Ende ist. */
export function stepScript(w: World, script: Script, key = script.id): Task | null { const st = stateFor(w, script, key); if (!st) return null; drain(w, planOf(script), st, key, 1, true); const next = st.stack[st.stack.length - 1] ?? null; if (!next) delete st.halt; return next; }
/** Läuft weiter bis zum nächsten Haltepunkt */
export function resumeScript(w: World, script: Script, key = script.id): void { const st = stateFor(w, script, key); if (!st) return; delete st.halt; drain(w, planOf(script), st, key, BUDGET, true); }
/** Werte an einem Baustein, ohne etwas zu verändern. `id` ist seine aufgeklappte Kennung; im Hauptablauf ist es die eigene. */
export function peek(w: World, script: Script, id: string, key = script.id): { in: Record<string, string>; out: Record<string, string> } | null {
  const st = stateFor(w, script, key), plan = planOf(script), n = plan.nodes.get(id); if (!st || !n) return null;
  const top = st.stack[st.stack.length - 1], who = st.out[id]?.who, by = top?.by ?? (Array.isArray(who) ? String(who[0] ?? '') : '');
  try { return new Step(w, plan, st, key, n, by, top?.o, 0, true).shown(); } catch { return null; }
}
/** Startet den Ablauf hinter einem Ereignis von Hand, als hätte es `by` ausgelöst */
export function fire(w: World, script: Script, id: string, by: Ref, key = script.id): void {
  const st = stateFor(w, script, key) ?? begin(w, script, key); if (!st) return; if (st.dead) { delete st.dead; delete stateOf(w).faults?.[script.id]; } const who = by ? [by] : []; (st.out[id] ??= {}).who = who; follow(planOf(script), st, id, by, 'out', { [id]: { who } });
}
/** Vergisst den Stand einer Blaupause samt allen Exemplaren, damit sie neu beginnt */
export function forget(w: World, id: string): void { const home = stateOf(w); delete home.faults?.[id]; for (const [key, st] of Object.entries(home.state)) if (key === id || st.of === id) { delete home.state[key]; if (key !== id) clearAway(w, key); } for (const [k, key] of Object.entries(home.auto ?? {})) if (!(key in home.state)) delete home.auto![k]; }

/** Meldet Schalter und Gesprächsantworten an. Der Eintrag steht in keinem Gebiet zur Auswahl und ändert daher keine Karte. */
export function register(scripts: () => readonly Script[]): void {
  if (!eventDef(SWITCH)) addEvent({ id: SWITCH, name: 'Skript', room: 'event', weight: 0, regions: [], place() {}, canUse: (_w, i) => i.state !== 2, use: () => { /* das Ereignis „Objekt benutzt“ hört mit */ } });
  if (!DialogHandlers.find(SWITCH)) DialogHandlers.add(SWITCH, (w, _pid, option, data: { s: string; n: string; by: Ref; o?: Env }) => {
    const st = stateOf(w).state[data.s], script = st && scripts().find((x) => x.id === (st.of ?? data.s)); if (!script || !st || st.dead) return;
    const known = planOf(script).nodes.get(data.n)?.ports.out.some((p) => p.type === 'flow' && p.id === option && option !== 'out'); if (known) st.later.push({ n: data.n, p: option, by: data.by, ...carry(data.o), t: w.state.time });
  });
}
