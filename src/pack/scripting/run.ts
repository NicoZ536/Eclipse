/**
 * Führt visuelle Skripte in einer Welt aus: nach jedem Schritt der Simulation, in fester Reihenfolge, mit Zustand in `w.mem.skripte` (reines JSON).
 * Es läuft nur dort, wo die Welt wirklich rechnet, also allein im Browser und in der Gruppe auf dem Spielserver. Die Mitspieler bekommen Zustand und Ereignisse wie alles andere.
 * Der Ablauf liegt als Stapel offener Aufrufe vor. Darum kann die Fehlersuche an jedem Baustein anhalten und später genau dort weitermachen.
 */
import type { Rest } from './rest';
import type { SimEvent } from '../../contracts/sim';
import { DialogHandlers, InteractableHandlers } from '../../sim/registry';
import { addEvent, eventDef } from '../../sim/world/events/registry';
import type { World } from '../../sim/World';
import type { Script, ScriptNode, ScriptPlace, ScriptValue, ScriptWire } from '../shape/scripts';
import { type EventCtx, type Follow, NODES, type Outs, type NodeDef, type Run, toBool, toNumber, toText } from './nodes';
import { type Made, type Ref, actorOf, resolve, resolveSpot, spotOf } from './refs';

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
/** Gilt das Skript in dieser Welt? */
export function applies(s: Script, w: World): boolean { const { region, quest, seed } = s.scope, m = w.state.spec; return s.on && (!region || region === m.regionId) && (!quest || quest === m.quest?.id) && (seed === undefined || seed === m.seed) && (!m.scene || region === m.regionId); }

/** Vorbereitete Fassung: Bausteine und Leitungen nach Anschluss, einmal je Skriptstand gerechnet */
interface Plan { script: Script; nodes: Map<string, ScriptNode>; events: ScriptNode[]; to: Map<string, { w: ScriptWire; i: number }[]>; from: Map<string, ScriptWire> }
const plans = new WeakMap<Script, Plan>();
function planOf(script: Script): Plan {
  let p = plans.get(script); if (p) return p; const to: Plan['to'] = new Map(), from: Plan['from'] = new Map();
  script.wires.forEach((w, i) => { const k = `${w.a}.${w.ap}`; let l = to.get(k); if (!l) to.set(k, (l = [])); l.push({ w, i }); from.set(`${w.b}.${w.bp}`, w); });
  plans.set(script, (p = { script, nodes: new Map(script.nodes.map((n) => [n.id, n])), events: script.nodes.filter((n) => NODES.get(n.type)?.when), to, from })); return p;
}

/** Ein Baustein in Arbeit */
class Call implements Run {
  constructor(readonly w: World, private plan: Plan, readonly st: ScriptState, private home: ScriptWorld, private node: ScriptNode, private def: NodeDef, readonly by: Ref, private env: Env | undefined = undefined, private depth = 0, /** nur ansehen: würfelt nicht neu und schreibt nichts */ private look = false) {}
  private got: Outs | null = null;
  /** Umgebung für alles, was auf diesen Baustein folgt */ get next(): Env | undefined { const { got, env, node } = this; return got ? { ...env, [node.id]: { ...env?.[node.id], ...got } } : env; }
  get mem(): Memory { return (this.st.mem[this.node.id] ??= {}); }
  raw(port: string): ScriptValue | Ref[] {
    const wire = this.plan.from.get(`${this.node.id}.${port}`); if (wire) return this.read(wire.a, wire.ap);
    const p = this.def.in.find((x) => x.id === port), v = this.node.values?.[port] ?? p?.value ?? ''; return p?.type === 'object' ? resolve(this.w, this.plan.script, this.home.made, this.by, String(v)) : v;
  }
  private read(id: string, port: string): ScriptValue | Ref[] {
    const n = this.plan.nodes.get(id), d = n && NODES.get(n.type); if (!n || !d) return ''; const kept = this.env?.[id]?.[port] ?? this.st.out[id]?.[port]; if (!d.value || (this.look && d.random)) return kept ?? '';
    if (this.depth > DEPTH) throw new Error('Diese Werte hängen im Kreis voneinander ab.'); const v = d.value(new Call(this.w, this.plan, this.st, this.home, n, d, this.by, this.env, this.depth + 1, this.look), port); if (!this.look) (this.st.out[id] ??= {})[port] = v; return v;
  }
  num(port: string) { return toNumber(this.raw(port)); } bool(port: string) { return toBool(this.raw(port)); } text(port: string) { return toText(this.w, this.raw(port)); }
  objects(port: string): Ref[] { const v = this.raw(port); return Array.isArray(v) ? v : typeof v === 'string' ? resolve(this.w, this.plan.script, this.home.made, this.by, v) : []; }
  actors(port: string) { return this.objects(port).flatMap((r) => { const a = actorOf(this.w, r); return a ? [a] : []; }); }
  spot(port: string) { const v = this.raw(port); return resolveSpot(this.w, this.plan.script, this.home.made, this.by, Array.isArray(v) ? v[0] ?? '' : String(v)); }
  out(port: string, v: ScriptValue | Ref[]) { (this.got ??= {})[port] = v; (this.st.out[this.node.id] ??= {})[port] = v; }
  getVar(name: string) { return this.st.vars[name] ?? 0; }
  setVar(name: string, v: ScriptValue | Ref[]) { const d = this.plan.script.vars.find((x) => x.name === name); if (!d) throw new Error(`Die Variable „${name}“ gibt es nicht.`); this.st.vars[name] = d.type === 'number' ? toNumber(v) : d.type === 'bool' ? toBool(v) : d.type === 'text' ? toText(this.w, v) : Array.isArray(v) ? v : resolve(this.w, this.plan.script, this.home.made, this.by, String(v)); }
  later(seconds: number, port: string) { this.st.later.push({ n: this.node.id, p: port, by: this.by, ...carry(this.next), t: this.w.state.time + Math.max(0, seconds) }); }
  begin(job: Record<string, ScriptValue>) { this.st.jobs = this.st.jobs.filter((j) => j.n !== this.node.id || j.by !== this.by); this.st.jobs.push({ n: this.node.id, by: this.by, d: job, ...carry(this.next) }); }
  event(): Outs { for (const n of this.plan.events) { const o = this.env?.[n.id]; if (o) return o; } return {}; }
  wired(port: string) { return this.plan.from.has(`${this.node.id}.${port}`) || !!this.plan.to.get(`${this.node.id}.${port}`)?.length; }
  /* Das Ziel gehört ab hier zum Ereignis: Bausteine dahinter meinen den Getroffenen */
  send(port: string, out: Outs) { const e = this.plan.events.find((n) => this.env?.[n.id]), env = this.next; this.st.later.push({ n: this.node.id, p: port, by: this.by, t: this.w.state.time, o: { ...env, [this.node.id]: { ...env?.[this.node.id], ...out }, ...(e && out.target ? { [e.id]: { ...env?.[e.id], target: out.target } } : {}) } }); }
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
function drain(w: World, plan: Plan, st: ScriptState, max: number, free = false): number {
  const { script } = plan, home = stateOf(w); let n = 0;
  while (st.stack.length && n < max) {
    const t = st.stack[st.stack.length - 1]!; if (debug.watch && !(free && n === 0) && debug.watch.before(script.id, t)) { st.halt = true; return n; }
    st.stack.pop(); n++; if (t.via !== undefined) debug.watch?.passed(script.id, t.via); const node = plan.nodes.get(t.n), def = node && NODES.get(node.type); if (!node || !def?.run) continue;
    try { const call = new Call(w, plan, st, home, node, def, t.by, t.o), f = def.run(call, t.p === '$again', t.p); follow(plan, st, node.id, t.by, f, call.next); } catch (e) { fail(script, st, node.id, e instanceof Error ? e.message : String(e)); return n; }
  }
  return n;
}
/** Bis wohin die Ereignisse einer Welt gelesen sind. Die Ausgabe tauscht das Feld nach jedem Schritt aus; was die Skripte selbst auslösten, steht dann noch im alten. */
const read = new WeakMap<World, { list: SimEvent[]; seen: number }>();
function newEvents(w: World): SimEvent[] { const r = read.get(w), list = w.events, out = !r ? list.slice() : r.list === list ? list.slice(r.seen) : [...r.list.slice(r.seen), ...list]; read.set(w, { list, seen: list.length }); return out; }

/** Ein Schritt aller Skripte, nach dem Schritt der Welt */
export function runScripts(w: World, scripts: readonly Script[], dt: number): void {
  const home = stateOf(w), events = newEvents(w), raised = home.raised.splice(0), active = scripts.filter((s) => applies(s, w)); if (!active.length) return;
  for (const script of active) {
    const st = (home.state[script.id] ??= fresh(script)), plan = planOf(script); if (st.dead) continue; const start: Task[] = []; delete st.halt;
    const enter = (n: ScriptNode, by: Ref, got: Outs = {}) => { const o: Env = { [n.id]: { ...got, who: by ? [by] : [] } }; Object.assign((st.out[n.id] ??= {}), o[n.id]); for (const { w: x, i } of plan.to.get(`${n.id}.out`) ?? []) start.push({ n: x.b, p: x.bp, by, via: i, o }); };
    for (const l of st.later) if (l.t <= w.state.time + 1e-9) for (const { w: x, i } of plan.to.get(`${l.n}.${l.p}`) ?? []) start.push({ n: x.b, p: x.bp, by: l.by, via: i, ...carry(l.o) });
    st.later = st.later.filter((l) => l.t > w.state.time + 1e-9);
    const jobs = st.jobs; st.jobs = [];
    for (const j of jobs) { const n = plan.nodes.get(j.n), d = n && NODES.get(n.type); if (!n || !d?.step) continue; try { const call = new Call(w, plan, st, home, n, d, j.by, j.o), f = d.step(call, j.d, dt), on = f === undefined || (typeof f === 'string' && f.startsWith('+')); if (on) st.jobs.push(j); if (f !== undefined) { const keep = st.stack; st.stack = []; follow(plan, st, n.id, j.by, f, call.next); start.push(...st.stack.reverse()); st.stack = keep; } } catch (e) { fail(script, st, n.id, e instanceof Error ? e.message : String(e)); break; } }
    if (st.dead) continue;
    for (const n of plan.events) {
      const d = NODES.get(n.type)!; try {
        if (n.type === 'custom') { const name = String(n.values?.name ?? 'signal'); for (const r of raised) if (r.name === name) enter(n, r.by); continue; }
        const run = new Call(w, plan, st, home, n, d, ''), c: EventCtx = { w, events, dt, run, mem: run.mem };
        for (const hit of d.when!(c)) if (typeof hit === 'string') enter(n, hit); else enter(n, hit.by, hit.out);
      } catch (e) { fail(script, st, n.id, e instanceof Error ? e.message : String(e)); break; }
    }
    if (st.dead) continue;
    // Angehaltenes zuerst zu Ende, dann das Neue in der Reihenfolge seines Eintreffens
    st.stack.unshift(...start.reverse());
    if (drain(w, plan, st, BUDGET) >= BUDGET && st.stack.length) fail(script, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine in einem Schritt. Wahrscheinlich dreht sich eine Schleife im Kreis: Setze „Verzögern“ hinein.`);
  }
}
/**
 * Abläufe, die nicht der Takt der Welt anstößt, sondern der Kampf mitten im Schritt (src/pack/sim/forge): löst alle Ereignisse dieser Art sofort aus.
 * `fits` siebt nach den Angaben am Ereignis. Pausen und Folgen arbeitet `resumeFlow` am Ende des Schritts ab.
 */
export function fireFlow(w: World, script: Script, type: string, by: Ref, got: Outs, fits?: (event: Run, id: string) => boolean): void {
  const home = stateOf(w), st = (home.state[script.id] ??= fresh(script)), plan = planOf(script); if (st.dead) return; const keep = st.stack; st.stack = [];
  try {
    for (const n of plan.events) {
      if (n.type !== type || (fits && !fits(new Call(w, plan, st, home, n, NODES.get(type)!, by), n.id))) continue; const o: Env = { [n.id]: got }; Object.assign((st.out[n.id] ??= {}), got); follow(plan, st, n.id, by, 'out', o);
    }
    if (drain(w, plan, st, BUDGET) >= BUDGET && st.stack.length) fail(script, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine auf einmal. Wahrscheinlich dreht sich eine Schleife im Kreis.`);
  } catch (e) { fail(script, st, '', e instanceof Error ? e.message : String(e)); }
  st.stack = [...keep, ...st.stack];
}
/** Höchstzahl offener Folgen eines Ablaufs */ const PENDING = 400;
export function resumeFlow(w: World, script: Script, dt: number): void {
  const home = stateOf(w), st = home.state[script.id]; if (!st || st.dead || (!st.later.length && !st.jobs.length && !st.stack.length)) return; const plan = planOf(script), start: Task[] = [], now = w.state.time + 1e-9; delete st.halt;
  if (st.later.length > PENDING) return fail(script, st, st.later[0]!.n, `Über ${PENDING} offene Folgen. Der Ablauf löst sich wahrscheinlich selbst aus.`);
  for (const l of st.later) if (l.t <= now) for (const { w: x, i } of plan.to.get(`${l.n}.${l.p}`) ?? []) start.push({ n: x.b, p: x.bp, by: l.by, via: i, ...carry(l.o) });
  st.later = st.later.filter((l) => l.t > now); const jobs = st.jobs; st.jobs = [];
  for (const j of jobs) { const n = plan.nodes.get(j.n), d = n && NODES.get(n.type); if (!n || !d?.step) continue; try { const call = new Call(w, plan, st, home, n, d, j.by, j.o), f = d.step(call, j.d, dt); if (f === undefined || (typeof f === 'string' && f.startsWith('+'))) st.jobs.push(j); if (f !== undefined) { const keep = st.stack; st.stack = []; follow(plan, st, n.id, j.by, f, call.next); start.push(...st.stack.reverse()); st.stack = keep; } } catch (e) { return fail(script, st, n.id, e instanceof Error ? e.message : String(e)); } }
  st.stack.unshift(...start.reverse()); if (drain(w, plan, st, BUDGET) >= BUDGET && st.stack.length) fail(script, st, st.stack[st.stack.length - 1]!.n, `Über ${BUDGET} Bausteine in einem Schritt.`);
}
/** Fehlersuche: führt genau einen Baustein aus. Gibt den nächsten zurück oder null, wenn der Ablauf zu Ende ist. */
export function stepScript(w: World, script: Script): Task | null { const st = stateOf(w).state[script.id]; if (!st) return null; drain(w, planOf(script), st, 1, true); const next = st.stack[st.stack.length - 1] ?? null; if (!next) delete st.halt; return next; }
/** Läuft weiter bis zum nächsten Haltepunkt */
export function resumeScript(w: World, script: Script): void { const st = stateOf(w).state[script.id]; if (!st) return; delete st.halt; drain(w, planOf(script), st, BUDGET, true); }
/** Werte an einem Baustein, ohne etwas zu verändern */
export function peek(w: World, script: Script, id: string): { in: Record<string, string>; out: Record<string, string> } | null {
  const st = stateOf(w).state[script.id], plan = planOf(script), n = plan.nodes.get(id), d = n && NODES.get(n.type); if (!st || !n || !d) return null; const top = st.stack[st.stack.length - 1], by = top?.by ?? (Array.isArray(st.out[id]?.who) ? (st.out[id]!.who as Ref[])[0] ?? '' : '');
  try { return new Call(w, plan, st, stateOf(w), n, d, by, top?.o, 0, true).values(); } catch { return null; }
}
/** Startet den Ablauf hinter einem Ereignis von Hand, als hätte es `by` ausgelöst */
export function fire(w: World, script: Script, id: string, by: Ref): void {
  const st = (stateOf(w).state[script.id] ??= fresh(script)), plan = planOf(script); if (st.dead) { delete st.dead; } const who = by ? [by] : []; (st.out[id] ??= {}).who = who; follow(plan, st, id, by, 'out', { [id]: { who } });
}
/** Vergisst den Stand eines Skripts, damit es neu beginnt */
export const forget = (w: World, id: string): void => { delete stateOf(w).state[id]; };

// ---------------------------------------------------------------- Tore und Schalter der Skripte
const SWITCH = 'skript';
const RAD = Math.PI / 180;
/** Meldet Schalter und Gesprächsantworten an. Der Eintrag steht in keinem Gebiet zur Auswahl und ändert daher keine Karte. */
export function register(scripts: () => readonly Script[]): void {
  if (!eventDef(SWITCH)) addEvent({ id: SWITCH, name: 'Skript', room: 'event', weight: 0, regions: [], place() {}, canUse: (_w, i) => i.state !== 2, use: () => { /* das Ereignis „Objekt benutzt“ hört mit */ } });
  if (!DialogHandlers.find(SWITCH)) DialogHandlers.add(SWITCH, (w, _pid, option, data: { s: string; n: string; by: Ref; o?: Env }) => { const s = scripts().find((x) => x.id === data.s), st = s && stateOf(w).state[s.id]; if (s && st && !st.dead && ['a', 'b', 'c'].includes(option)) st.later.push({ n: data.n, p: option, by: data.by, ...carry(data.o), t: w.state.time }); });
}
/** Dinge, die ein Schalter darstellen kann: Arten, die an Ereignisse weiterleiten. Keine Truhe: Beim Umzug einer Mission auf den Spielserver zählte sie als echte. */
export const SWITCH_LOOKS: readonly (readonly [string, string])[] = [['shrine', 'Schrein'], ['campfire', 'Feuer'], ['lore', 'Buch'], ['blood_altar', 'Altar'], ['cursed_shrine', 'Dunkler Schrein'], ['event', 'unsichtbar']];
export const GATE_LOOKS: readonly (readonly [string, string])[] = [['portcullis', 'Fallgitter'], ['thorns', 'Dornen'], ['veil', 'Schleier'], ['fire', 'Feuer'], ['wall', 'Mauer'], ['bridge', 'Brücke'], ['trunk', 'Baumstamm']];
/** Bringt die Tore und Schalter der Welt auf den Stand der Skripte: Neues entsteht, Gelöschtes verschwindet, Verschobenes zieht um. */
export function furnish(w: World, scripts: readonly Script[]): void {
  const home = stateOf(w), want = new Map<string, ScriptPlace>(); for (const s of scripts) if (applies(s, w)) for (const p of s.places) if ((p.kind === 'gate' || p.kind === 'switch') && spotOf(w.map, p)) want.set(`${s.id}/${p.id}`, p);
  for (const [key, id] of Object.entries(home.made)) { const p = want.get(key), gate = w.state.gates.find((g) => g.id === id), thing = w.state.interactables.find((i) => i.id === id); if (p && ((p.kind === 'gate' && gate) || (p.kind === 'switch' && thing?.kind === (p.look ?? 'shrine')))) continue; w.state.gates = w.state.gates.filter((g) => g !== gate); w.state.interactables = w.state.interactables.filter((i) => i !== thing); delete home.made[key]; }
  for (const [key, p] of want) {
    const s = spotOf(w.map, p)!, rot = (p.rot ?? 0) * RAD; let id = home.made[key];
    if (p.kind === 'gate') { let g = w.state.gates.find((x) => x.id === id); if (!g) { g = { id: w.id(), x: 0, z: 0, rot: 0, len: 4, closed: !p.open, look: 'portcullis' }; w.state.gates.push(g); id = g.id; } Object.assign(g, { x: s.x, z: s.z, rot, len: p.len ?? 4, look: p.look ?? 'portcullis' }); }
    else { const kind = (InteractableHandlers.find(p.look ?? '') ? p.look : 'shrine') as 'shrine'; let t = w.state.interactables.find((x) => x.id === id); if (!t) { t = { id: w.id(), kind, x: 0, z: 0, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, progress: 0, roomId: w.room(s.x, s.z), data: { event: SWITCH } }; w.state.interactables.push(t); id = t.id; } Object.assign(t, { x: s.x, z: s.z, rot, radius: p.r ?? 1, prompt: p.prompt ?? 'Benutzen' }); }
    home.made[key] = id!;
  }
}
