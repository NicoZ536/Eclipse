/**
 * Der Wagen eines Auftrags: Er rollt auf dem Hauptweg nach vorn, von Halt zu Halt, gezogen von einem Zugtier. Er richtet sich nach den Helden, nicht umgekehrt:
 * Laufen sie voraus, trabt er hinterher und überholt sie; ist niemand in Sicht, holt er schnell auf. Vor verschlossenen Toren wartet er.
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { Interactable } from '../../../contracts/sim';
import { clamp, dist, turnTowards } from '../../../core/math';
import { haulOf } from '../../movement';
import type { World } from '../../World';
import { along, leadOf, nearestOn, type Lane, type Pt } from './lane';

/** Schritt, Trab neben laufenden Helden, Galopp außer Sicht, m/s */ const WALK = 3.4, TROT = 7.2, RUSH = 13; /** Anziehen und Bremsen, m/s² */ const PULL = 4;
/** So weit weg sieht ihn niemand */ const HIDDEN = 27; /** Zugtier vor dem Wagen, m */ const POLE: Partial<Record<PropKind, number>> = { sled: 2.8, sledge: 2.9 }, POLE_CART = 2.3;
/** Ein Halt liegt so weit von der Last: weit genug zum Tragen, nah genug zum Zurücklegen (docs/MISSIONEN.md: höchstens 25 m) */ const CLOSE = 7.5; export const FAR = 25;
/** So nah macht ein Kampf das Zugtier scheu */ const SHY = 7;
export interface Wagon { /** Kennungen von Wagen und Zugtier */ cart: number; pull: number; /** Strecke auf dem Hauptweg, m */ s: number; v: number; /** Pause nach dem Verladen, s */ rest: number }

export const poleOf = (look: PropKind) => POLE[look] ?? POLE_CART;
/** Stellt Wagen und Zugtier an den Anfang des Wegs. */
export function placeWagon(w: World, look: PropKind, npc: string): Wagon {
  const at = w.map.spawn, f = at.facing, x = at.x + exact.sin(f) * 5, z = at.z + exact.cos(f) * 5;
  const cart = w.addInteractable({ kind: 'quest', x, z, rot: f, radius: 1, state: 1, prompt: '', hold: 0, roomId: -1, data: { n: -1, look, goal: true, haul: 0.95, pole: poleOf(look), roll: 0 } });
  const pull = w.addInteractable({ kind: 'npc', x: x + exact.sin(f) * poleOf(look), z: z + exact.cos(f) * poleOf(look), rot: f, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n: 0, pull: true } });
  w.mem.haul = haulOf([cart]); return { cart: cart.id, pull: pull.id, s: 5, v: 0, rest: 0 };
}
export const thingOf = (w: World, id: number): Interactable | undefined => w.state.interactables.find((i) => i.id === id);
/** Halt für etwas, das hier liegt: die nächste Stelle des Hauptwegs, dann so weit nach vorn, dass man noch ein Stück trägt. */
export function haltFor(l: Lane, at: Pt): number {
  const near = nearestOn(l, at); for (let s = near; s < Math.min(l.length, near + 14); s += 0.5) { const p = along(l, s); if (dist(p.x, p.z, at.x, at.z) >= CLOSE) return s; }
  for (let s = near; s > Math.max(0, near - 14); s -= 0.5) { const p = along(l, s); if (dist(p.x, p.z, at.x, at.z) >= CLOSE) return s; } return near;
}
/** Letzter Halt: mitten im letzten Raum, davor bleibt Platz für Zugtier, Truhe und Portal. */
export const lastHalt = (l: Lane, look: PropKind) => Math.max(0, l.length - poleOf(look) - 1);
/** Ein Tor quer vor dem Zugtier, das gerade zu ist */
function barred(w: World, from: Pt, to: Pt): boolean {
  for (const g of w.state.gates) { if (!g.closed) continue; const ux = exact.cos(g.rot), uz = -exact.sin(g.rot), side = (p: Pt) => (p.x - g.x) * uz - (p.z - g.z) * ux, a = side(from), b = side(to); if (a * b > 0) continue; const t = a / (a - b || 1), x = from.x + (to.x - from.x) * t - g.x, z = from.z + (to.z - from.z) * t - g.z; if (Math.abs(x * ux + z * uz) < g.len / 2 + 0.5) return true; } return false;
}
/** Ein Takt Fahrt zum Halt `goal`; true, sobald er dort steht. */
export function rollWagon(w: World, m: Wagon, l: Lane, goal: number, dt: number): boolean {
  const cart = thingOf(w, m.cart), pull = thingOf(w, m.pull); if (!cart || !pull) return true; const left = goal - m.s, dir = Math.sign(left) || 1, here = Math.abs(left) < 0.05, pole = poleOf(cart.data.look as PropKind);
  if ((m.rest -= dt) > 0 || here) { m.v = 0; steer(w, m, l, cart, pull, 1, pole, dt); return here; }
  const heroes = w.players.filter((p) => w.isAlive(p) && !p.mem.absent), near = Math.min(...heroes.map((p) => dist(p.x, p.z, cart.x, cart.z)), 999), lead = leadOf(w, l, m.s) - m.s;
  let want = near > HIDDEN ? RUSH : dir < 0 || lead > 9 ? TROT * 1.25 : lead > -3 ? TROT : WALK;
  // Mitten im Handgemenge bleibt es stehen, solange jemand da ist, der hilft
  if (near < 14 && w.nearest(cart.x, cart.z, SHY, (a) => a.team === 'foes' && !a.dead && !!a.mem.alert)) want = 0;
  const nose = along(l, m.s + dir * (pole + 1.4)), tail = along(l, m.s + dir * pole); if (barred(w, tail, nose)) want = 0;
  want = Math.min(want, Math.sqrt(2 * PULL * Math.abs(left)) + 0.1); m.v = clamp(m.v + clamp(want - m.v, -PULL * 3 * dt, PULL * dt), 0, RUSH);
  const step = Math.min(Math.abs(left), m.v * dt); m.s += dir * step; cart.data.roll = Math.round((cart.data.roll + step) * 100) / 100; steer(w, m, l, cart, pull, dir, pole, dt); return false;
}
/** Das Zugtier geht voraus, der Wagen läuft auf seiner Spur hinterher. */
function steer(w: World, m: Wagon, l: Lane, cart: Interactable, pull: Interactable, dir: number, pole: number, dt: number) {
  const at = along(l, m.s), front = along(l, m.s + dir * pole);
  const face = exact.atan2(front.x - at.x, front.z - at.z), turn = m.v > 0 ? 3 : 0; if (turn) cart.rot = r3(turnTowards(cart.rot, face, turn * dt)); cart.x = r2(at.x); cart.z = r2(at.z);
  const px = at.x + exact.sin(cart.rot) * pole, pz = at.z + exact.cos(cart.rot) * pole; if (turn) pull.rot = r3(turnTowards(pull.rot, face, turn * 1.5 * dt)); pull.x = r2(px); pull.z = r2(pz); w.mem.haul = haulOf([cart]);
}
/** gerundet: Was über die Leitung geht, ändert sich nur, wenn man es sieht */ const r2 = (v: number) => Math.round(v * 100) / 100, r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Setzt ihn ohne Fahrt an eine Stelle (Umzug). */
export function setWagon(w: World, m: Wagon, l: Lane, s: number) { m.s = clamp(s, 0, l.length); m.v = 0; const cart = thingOf(w, m.cart), pull = thingOf(w, m.pull); if (!cart || !pull) return; const pole = poleOf(cart.data.look as PropKind), a = along(l, m.s), b = m.s + 1 < l.length ? along(l, m.s + 1) : a, c = b === a ? along(l, m.s - 1) : a; cart.rot = pull.rot = r3(exact.atan2(b.x - c.x, b.z - c.z)); steer(w, m, l, cart, pull, 1, pole, 0); }
