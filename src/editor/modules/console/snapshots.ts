import type { WorldState } from '../../../contracts/sim';
import { type Change, diff, pathText } from '../../core/diff';
import { toPlain } from './lines';

/** Festgehaltener Zustand der laufenden Welt, zum Nachlesen und Vergleichen */
export interface Snapshot { name: string; at: number; place: string; tick: number; state: Record<string, unknown> }
export interface Difference { wo: string; vorher: unknown; nachher: unknown }

const round = (v: number) => Math.round(v * 1000) / 1000;
/** Reine Kopie des Zustands. Wesen und Dinge stehen unter ihrer Kennung statt in einer Liste, damit ein Vergleich auch stimmt, wenn dazwischen jemand kam oder ging. */
export function capture(s: WorldState): Record<string, unknown> {
  const keyed = (l: readonly { id: number }[]) => Object.fromEntries(l.map((x) => [String(x.id), tidy(x)]));
  return { tick: s.tick, time: round(s.time), spec: tidy(s.spec), run: tidy(s.run), mood: tidy(s.mood), actors: keyed(s.actors), projectiles: keyed(s.projectiles), zones: keyed(s.zones), pickups: keyed(s.pickups), interactables: keyed(s.interactables), gates: keyed(s.gates) };
}
/** Der private Speicher der Systeme (`mem`) enthält Verweise auf andere Figuren und bliebe unlesbar. */
function tidy(v: unknown): unknown { const o = toPlain(v, 5) as Record<string, unknown>; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of ['mem', 'intent', 'px', 'pz', 'pf']) delete o[k]; return o; }

export function compare(a: Snapshot, b: Snapshot, most = 400): Difference[] {
  const names = (s: Snapshot, id: string) => ((s.state.actors as Record<string, { name?: string }>)?.[id]?.name), label = (c: Change) => { const [k, id] = c.path; const n = k === 'actors' && id !== undefined ? names(b, String(id)) ?? names(a, String(id)) : undefined; return `${pathText(c.path)}${n ? ` · ${n}` : ''}`; };
  return diff(a.state, b.state).filter((c) => !(c.path.length === 1 && (c.path[0] === 'tick' || c.path[0] === 'time'))).slice(0, most).map((c) => ({ wo: label(c), vorher: c.from, nachher: c.to }));
}
