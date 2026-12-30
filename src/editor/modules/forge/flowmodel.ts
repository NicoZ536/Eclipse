/** Ablauf als Schritte: reine Rechnung auf Bausteinen und Leitungen, gemeinsam für Schrittliste, Blaupause und Vorlagen. */
import type { Flow } from '../../../pack/shape/kit/flow';
import type { ScriptNode, ScriptValue, ScriptWire } from '../../../pack/shape/scripts';

export const nextId = (f: Flow): string => { let n = f.nodes.length + 1; const used = new Set(f.nodes.map((x) => x.id)); while (used.has(`b${n}`)) n++; return `b${n}`; };
export const wireKey = (w: ScriptWire): string => `${w.a}.${w.ap}>${w.b}.${w.bp}`;
/** Schritte hinter einem Ausgang, in der Reihenfolge, in der sie laufen */
export const follows = (f: Flow, id: string, port: string): ScriptNode[] => f.wires.filter((w) => w.a === id && w.ap === port && w.bp !== undefined).flatMap((w) => f.nodes.filter((n) => n.id === w.b));
/** Abstand der Spalten: breiter als der breiteste Baustein */ const WIDE = 380;
/** Freier Platz rechts vom Vorgänger, unter allem, was dort schon steht */
function spot(f: Flow, from: ScriptNode | undefined, room = 300): { x: number; y: number } { const x = (from?.x ?? 20) + WIDE, near = f.nodes.filter((n) => Math.abs(n.x - x) < 200); return { x, y: near.length ? Math.max(...near.map((n) => n.y)) + room : from?.y ?? 20 }; }
/** Hängt einen Schritt an einen Ausgang; mehrere am selben Ausgang laufen zugleich. */
export function addStep(f: Flow, type: string, from: { id: string; port: string } | null, values?: Record<string, ScriptValue>): string {
  const id = nextId(f), prev = from ? f.nodes.find((n) => n.id === from.id) : undefined; f.nodes.push({ id, type, ...(from ? spot(f, prev) : { x: 20, y: f.nodes.length ? Math.max(...f.nodes.map((n) => n.y)) + 300 : 20 }), ...(values && Object.keys(values).length ? { values } : {}) });
  if (from) f.wires.push({ a: from.id, ap: from.port, b: id, bp: 'in' }); return id;
}
/** Nimmt einen Schritt heraus. Was hinter seinem `out` hing, rückt nach; was an seinen übrigen Ausgängen hing, geht mit. */
export function dropStep(f: Flow, id: string, isEvent = false): void {
  const into = f.wires.filter((w) => w.b === id && w.bp === 'in'), after = isEvent ? [] : f.wires.filter((w) => w.a === id && w.ap === 'out'), gone = new Set([id]);
  const reach = (from: string, ports?: (p: string) => boolean) => { for (const w of f.wires) if (w.a === from && (!ports || ports(w.ap)) && w.bp === 'in' && !gone.has(w.b) && f.wires.filter((x) => x.b === w.b && x.bp === 'in').every((x) => gone.has(x.a))) { gone.add(w.b); reach(w.b); } };
  reach(id, isEvent ? undefined : (p) => p !== 'out');
  const bridges = into.flatMap((a) => after.map((b) => ({ a: a.a, ap: a.ap, b: b.b, bp: 'in' }))).filter((w) => !gone.has(w.a) && !gone.has(w.b)), at = f.wires.findIndex((w) => w.b === id && w.bp === 'in');
  f.wires = [...f.wires.slice(0, Math.max(0, at)), ...bridges, ...f.wires.slice(Math.max(0, at))].filter((w) => !gone.has(w.a) && !gone.has(w.b)); f.nodes = f.nodes.filter((n) => !gone.has(n.id)); prune(f);
}
/** Rechenbausteine, die niemand mehr liest, verschwinden mit */
function prune(f: Flow): void { for (;;) { const idle = f.nodes.filter((n) => VALUES.has(n.type) && !f.wires.some((w) => w.a === n.id)); if (!idle.length) return; const ids = new Set(idle.map((n) => n.id)); f.nodes = f.nodes.filter((n) => !ids.has(n.id)); f.wires = f.wires.filter((w) => !ids.has(w.b)); } }
/** Bausteine, die nur Werte liefern; die Oberfläche trägt sie beim Öffnen ein */ export const VALUES = new Set<string>();
/** Tauscht zwei Schritte, die am selben Ausgang hängen */
export function swapSteps(f: Flow, from: string, port: string, i: number, j: number): void { const at = f.wires.flatMap((w, n) => (w.a === from && w.ap === port ? [n] : [])), a = at[i], b = at[j]; if (a === undefined || b === undefined) return; const x = f.wires[a]!; f.wires[a] = f.wires[b]!; f.wires[b] = x; }
/** Legt einen Schritt mit allem, was an ihm hängt, noch einmal daneben */
export function copyStep(f: Flow, id: string): string | null {
  const into = f.wires.find((w) => w.b === id && w.bp === 'in'), src = f.nodes.find((n) => n.id === id); if (!src) return null; const n = nextId(f); f.nodes.push({ ...structuredClone(src), id: n, y: src.y + 260 }); if (into) f.wires.splice(f.wires.indexOf(into) + 1, 0, { ...into, b: n }); for (const w of f.wires.filter((x) => x.b === id && x.bp !== 'in')) f.wires.push({ ...w, b: n }); return n;
}
/** Verbindet einen Wert-Eingang mit einem Ausgang; ein Wert-Eingang hat höchstens eine Leitung */
export function feed(f: Flow, node: string, port: string, from: { id: string; port: string } | null): void { f.wires = f.wires.filter((w) => w.b !== node || w.bp !== port); if (from) f.wires.push({ a: from.id, ap: from.port, b: node, bp: port }); prune(f); }
/** Alles, was in diesem Ablauf vor einem Schritt läuft, der nächste zuerst */
export function before(f: Flow, id: string): ScriptNode[] { const out: ScriptNode[] = [], seen = new Set([id]), walk = (x: string) => { for (const w of f.wires) if (w.b === x && w.bp === 'in' && !seen.has(w.a)) { seen.add(w.a); const n = f.nodes.find((y) => y.id === w.a); if (n) out.push(n); walk(w.a); } }; walk(id); return out; }
/** Ordnet Bausteine in Spalten nach ihrem Abstand vom Anfang. `high` nennt die Höhe eines Bausteins im Bild. */
export function arrange(f: Flow, high: (id: string) => number = () => 220): void {
  const depth = new Map<string, number>(), into = (id: string, seen: Set<string>): number => { const had = depth.get(id); if (had !== undefined) return had; if (seen.has(id)) return 0; seen.add(id); const l = f.wires.filter((w) => w.b === id).map((w) => into(w.a, seen) + 1); seen.delete(id); const d = l.length ? Math.max(...l) : 0; depth.set(id, d); return d; };
  for (const n of f.nodes) into(n.id, new Set()); for (const n of f.nodes) if (VALUES.has(n.type)) { const next = f.wires.filter((w) => w.a === n.id).map((w) => depth.get(w.b)! - 1); if (next.length) depth.set(n.id, Math.max(0, Math.min(...next))); }
  const y = new Map<number, number>(); for (const n of [...f.nodes].sort((a, b) => a.y - b.y)) { const d = depth.get(n.id)!, at = y.get(d) ?? 20; n.x = 20 + d * WIDE; n.y = at; y.set(d, at + Math.ceil((high(n.id) + 30) / 10) * 10); }
}
