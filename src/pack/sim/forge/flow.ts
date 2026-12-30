/**
 * Abläufe der Werkbank im laufenden Kampf: Fähigkeiten, Wirkungen und Zustände lösen ihre Bausteine sofort aus, Pausen und Folgen laufen am Ende jedes Schritts.
 * Ohne Inhalt hängt sich nichts hiervon an eine Welt.
 */
import type { AbilityCtx } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import type { Outs } from '../../scripting/nodes';
import { fireFlow, resumeFlow } from '../../scripting/run';
import type { Script } from '../../shape/scripts';
import type { Flow } from '../../shape/kit/flow';

/** Alle geltenden Abläufe nach Besitzer, etwa `ability.x_glut` */ const flows = new Map<string, Script>();
/** Arbeit je Schritt, die Abschnitte der Werkbank zusätzlich haben */ export const TICKS = new Map<string, (w: World, dt: number) => void>();
const id = (kind: string, of: string) => `${kind}-${of}`.replace(/[^\w-]/g, '_').slice(0, 40);
export const flowKey = id;
/** Meldet den Ablauf eines Besitzers an; liefert ihn zum Auslösen. */
export function provideFlow(kind: string, of: string, name: string, f: Flow): Script { const s: Script = { id: id(kind, of), name, on: true, scope: {}, nodes: f.nodes, wires: f.wires, vars: f.vars, places: [], frames: [] }; flows.set(s.id, s); return s; }
export function dropFlows(kind: string): void { for (const k of [...flows.keys()]) if (k.startsWith(`${kind}-`)) flows.delete(k); }
export const flowList = (): readonly Script[] => [...flows.values()];

const near = (v: number) => Math.round(v * 1e4) / 1e4;
/** Ausgänge eines Kampfereignisses */
export const outsOf = (a: Actor, ability: string, dir: number, x: number, z: number, target: Actor | null, more: Outs = {}): Outs => ({ who: [`a:${a.id}`], ability, dir, at: `@${near(x)},${near(z)}`, target: target ? [`a:${target.id}`] : [], ...more });
export const castOuts = (c: AbilityCtx, more?: Outs): Outs => outsOf(c.a, c.def.id, c.aim, c.aimX, c.aimZ, c.target, more);
export const fire = (w: World, s: Script, type: string, got: Outs, by: Actor, fits?: Parameters<typeof fireFlow>[5]): void => fireFlow(w, s, type, `a:${by.id}`, got, fits);

const hooked = new WeakSet<World>();
/** Hängt die Werkbank an eine Welt, sobald es etwas zu tun gibt. */
export function attend(w: World): void {
  if (hooked.has(w) || (!flows.size && !TICKS.size)) return; hooked.add(w); const step = w.step.bind(w);
  w.step = (dt = 1 / 60) => { step(dt); for (const s of flows.values()) resumeFlow(w, s, dt); for (const f of TICKS.values()) f(w, dt); for (const a of w.state.actors) if (a.mem.expires && !a.dead && w.state.time >= a.mem.expires) { a.dead = true; a.deadT = 0; a.action = null; w.emit({ type: 'fx', fx: 'summon_fade', x: a.x, z: a.z, r: 1, element: 'shadow' }); } };
}
