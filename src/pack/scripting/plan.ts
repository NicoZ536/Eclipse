/**
 * Vorbereitete Fassung einer Blaupause: Geerbtes eingefügt, eigene Funktionen, Verhaltensbäume und Bedingungen der Zustandsautomaten aufgeklappt, Leitungen nach Anschluss sortiert.
 * Aufgeklappte Bausteine heißen `aufruf/innen`. So hat jeder Aufruf eigene Merker, darf mittendrin warten, und die Fehlersuche weiß immer, wo sie steht. Eine Funktion kann sich deshalb nicht selbst aufrufen.
 */
import type { Script, ScriptFn, ScriptGraph, ScriptNode, ScriptsData, ScriptVar, ScriptWire, Tree } from '../shape/scripts';
import type { NodeDef, PortCtx, Ports } from './kit';
import { NODES } from './realm';
import { lineage, live, RUN_LIMITS } from './state';
import { growTree, treeNodeOf } from './trees';

/** Woher ein aufgeklappter Baustein stammt; `graph` = Funktion oder Baum, leer = Hauptablauf */ export interface Place { script: string; graph: string; node: string }
export interface Flat { id: string; type: string; values: NonNullable<ScriptNode['values']>; def: NodeDef; ports: Ports; /** Aufruf, in dessen Innerem er steht */ call?: string; place: Place }
export interface Call { fn: ScriptFn; /** Baustein im Inneren, der die Eingänge liefert */ entry?: string; /** Bausteine im Inneren, die Ergebnisse abgeben */ returns: string[] }
export interface Plan {
  /** samt allem Geerbten */ script: Script; data: ScriptsData; nodes: Map<string, Flat>; events: Flat[]; to: Map<string, { w: ScriptWire; i: number }[]>; from: Map<string, ScriptWire>; calls: Map<string, Call>;
  /** Herkunft jeder Leitung; die ersten sind die des eigenen Hauptablaufs, in derselben Reihenfolge */ wires: { script: string; graph: string; wire: number }[];
  /** Warum sie nicht laufen kann */ error?: string;
}
export const functionOf = (s: Script, data: ScriptsData, id: string): ScriptFn | undefined => s.functions?.find((f) => f.id === id) ?? data.library?.find((f) => f.id === id);

/** Fügt Geerbtes ein. Funktionen, Variablen und Bestandteile gleichen Namens ersetzt das Kind. */
export function inherit(s: Script, scripts: readonly Script[]): Script {
  const line = lineage(s, scripts); if (line.length === 1) return s;
  const byId = <T extends { id: string }>(get: (x: Script) => T[] | undefined): T[] | undefined => { const m = new Map<string, T>(); for (const x of line) for (const v of get(x) ?? []) if (!m.has(v.id)) m.set(v.id, v); return m.size ? [...m.values()] : undefined; };
  const vars: ScriptVar[] = []; for (const x of [...line].reverse()) for (const v of x.vars) { const i = vars.findIndex((y) => y.name === v.name); if (i < 0) vars.push(v); else vars[i] = v; }
  /* Ruft ein Vorfahr seine Funktion, die das Kind unter demselben Namen neu gebaut hat, läuft die des Kindes */
  const functions: ScriptFn[] = []; for (const x of line) for (const f of x.functions ?? []) if (!functions.some((g) => g.id === f.id)) { const own = functions.find((g) => g.name === f.name); functions.push(own ? { ...own, id: f.id } : f); }
  return { ...s, vars, functions, places: byId((x) => x.places) ?? [], timelines: byId((x) => x.timelines), machines: byId((x) => x.machines), trees: byId((x) => x.trees), parts: byId((x) => x.parts) };
}

const plans = new WeakMap<Script, Plan>();
export function planOf(own: Script, data: ScriptsData = live.data): Plan {
  const had = plans.get(own); if (had?.data === data) return had;
  const script = inherit(own, data.scripts), line = lineage(own, data.scripts), plan: Plan = { script, data, nodes: new Map(), events: [], to: new Map(), from: new Map(), calls: new Map(), wires: [] };
  const ctx = (fn?: ScriptFn): PortCtx => ({ script, data, ...(fn ? { fn } : {}) });

  /** Nimmt eine Fläche auf und merkt sich, was darin noch aufzuklappen ist */
  const take = (g: Pick<ScriptGraph, 'nodes' | 'wires'>, prefix: string, place: Omit<Place, 'node'>, o: { fn?: ScriptFn; call?: string; /** geerbte Ereignisse, die schweigen */ silent?: ReadonlySet<string> } = {}): Flat[] => {
    const open: Flat[] = [], { fn, call, silent } = o;
    for (const n of g.nodes) {
      if (silent?.has(n.id)) continue;
      const def = NODES.get(n.type); if (!def) continue; if (plan.nodes.size >= RUN_LIMITS.flat) throw new Error(`Mit allen Funktionen sind das über ${RUN_LIMITS.flat} Bausteine. Teile die Blaupause auf.`);
      const f: Flat = { id: prefix + n.id, type: n.type, values: n.values ?? {}, def, ports: def.ports ? def.ports(n, ctx(fn)) : def, ...(call ? { call } : {}), place: { ...place, node: treeNodeOf(n.id) } };
      plan.nodes.set(f.id, f); if (def.when && !fn) plan.events.push(f); if (n.type === 'call' || n.type === 'tree') open.push(f);
    }
    g.wires.forEach((x, wire) => { if (silent?.has(x.a)) return; const w = { a: prefix + x.a, ap: x.ap, b: prefix + x.b, bp: x.bp }, k = `${w.a}.${w.ap}`; let l = plan.to.get(k); if (!l) plan.to.set(k, (l = [])); l.push({ w, i: plan.wires.length }); plan.from.set(`${w.b}.${w.bp}`, w); plan.wires.push({ ...place, wire }); });
    return open;
  };
  const unfold = (f: Flat, within: readonly string[]) => {
    if (f.type === 'tree') { const t = script.trees?.find((x) => x.id === f.values.tree); if (t) sprout(f, t, within); return; }
    const id = String(f.values.fn ?? ''), fn = functionOf(script, data, id); if (!fn) return; if (within.includes(id)) throw new Error(`Die Funktion „${fn.name}“ ruft sich selbst auf. Nimm stattdessen „Wiederholen“ oder „Solange“.`);
    const home = script.functions?.includes(fn) ? f.place.script : '', open = take(fn, `${f.id}/`, { script: home, graph: fn.id }, { fn, call: f.id }), entry = fn.nodes.find((n) => n.type === 'fn_in');
    plan.calls.set(f.id, { fn, ...(entry ? { entry: `${f.id}/${entry.id}` } : {}), returns: fn.nodes.filter((n) => n.type === 'fn_out').map((n) => `${f.id}/${n.id}`) });
    for (const x of open) unfold(x, [...within, id]);
  };
  const sprout = (f: Flat, t: Tree, within: readonly string[]) => { for (const x of take(growTree(t, (id) => functionOf(script, data, id)), `${f.id}/`, { script: f.place.script, graph: t.id })) unfold(x, within); };

  try {
    const open = take(own, '', { script: own.id, graph: '' }), silent = new Set(line.flatMap((s) => s.mute ?? []));
    for (const up of line.slice(1)) open.push(...take(up, `${up.id}~`, { script: up.id, graph: '' }, { silent }));
    for (const f of open) unfold(f, []);
    /* Funktionen, die über einen Übergang entscheiden, stehen als eigener Aufruf bereit */
    for (const m of script.machines ?? []) for (const l of m.links) if (l.when.kind === 'fn') for (const f of take({ nodes: [{ id: `@${l.id}`, type: 'call', x: 0, y: 0, values: { fn: l.when.fn } }], wires: [] }, '', { script: own.id, graph: m.id })) unfold(f, []);
  } catch (e) { plan.error = e instanceof Error ? e.message : String(e); }
  plans.set(own, plan); return plan;
}
/** Alles, was das Verhalten bestimmt, ohne Lage und Kommentare. Ändert es sich, beginnt die Blaupause neu. */
export function meaning(s: Script, data: ScriptsData): string {
  const bare = (n: readonly ScriptNode[]) => n.map((x) => [x.id, x.type, x.values]), seen = new Set<string>(), library: unknown[] = [];
  const visit = (nodes: readonly ScriptNode[]) => { for (const n of nodes) { const id = n.type === 'call' ? String(n.values?.fn ?? '') : '', f = id && !seen.has(id) ? data.library?.find((x) => x.id === id) : undefined; if (f) { seen.add(id); library.push([f.id, f.in, f.out, f.vars, f.wires, bare(f.nodes)]); visit(f.nodes); } } };
  return JSON.stringify(lineage(s, data.scripts).map((x) => { visit(x.nodes); for (const f of x.functions ?? []) visit(f.nodes); return [x.on, x.scope, x.owner, x.mute, x.vars, x.places, x.wires, bare(x.nodes), (x.functions ?? []).map((f) => [f.id, f.name, f.in, f.out, f.vars, f.wires, bare(f.nodes)]), x.timelines, x.machines?.map((m) => [m.id, m.start, m.links, m.states.map((q) => q.id)]), x.trees, x.parts, x.placed]; }).concat([library, data.structs, data.enums] as never));
}
