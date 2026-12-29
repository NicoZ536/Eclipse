/** Gefahrenbild: angekündigte Angriffe, Bodenzonen und Geschosse, denen Begleiter und wendige Gegner ausweichen. */
import type { Actor, Shape, Team } from '../../contracts/sim';
import type { World } from '../World';
import { Abilities } from '../registry';
import { shapeHits } from '../combat/actions';
import { navOf } from './nav';
import { hypot } from '../../core/math';

export interface Danger { shape: Shape; x: number; z: number; rot: number; /** Sekunden bis zur Wirkung, ≤ 0 = aktiv */ in: number; srcId: number; /** schwer, unblockbar oder vom Boss */ heavy: boolean; zone: boolean; unblockable: boolean }
/** Beide Listen gelten einen Tick; ihre Einträge werden danach wiederverwendet. */ interface Cache { tick: number; heroes: Danger[]; foes: Danger[]; pool: Danger[]; used: number }
const caches = new WeakMap<World, Cache>();

/** Zonen mit diesen Schlagworten sind keine lokal ausweichbaren Gefahren. */
const IGNORED = ['global', 'mark'];

const heavy = (h: { heavy?: boolean }) => !!h.heavy, ignored = (t: string) => IGNORED.includes(t);
function note(c: Cache, foe: boolean, shape: Shape, x: number, z: number, rot: number, wait: number, srcId: number, zone: boolean, unblockable: boolean, hard: boolean) {
  const d = (c.pool[c.used] ??= {} as Danger); c.used++; d.shape = shape; d.x = x; d.z = z; d.rot = rot; d.in = wait; d.srcId = srcId; d.zone = zone; d.unblockable = unblockable; d.heavy = hard; (foe ? c.heroes : c.foes).push(d);
}
/** Gefahren, die Akteure des angegebenen Teams bedrohen. Nur in diesem Tick gültig, nicht aufheben. */
export function dangersFor(w: World, team: Team): Danger[] {
  let c = caches.get(w); const s = w.state;
  if (!c || c.tick !== s.tick) {
    if (c) { c.tick = s.tick; c.used = c.heroes.length = c.foes.length = 0; } else caches.set(w, (c = { tick: s.tick, heroes: [], foes: [], pool: [], used: 0 }));
    for (const a of s.actors) {
      const act = a.action; if (a.dead || !act || act.phase === 'recover') continue; const d = Abilities.find(act.id); if (!d || d.telegraph === null) continue;
      const first = d.hits?.[0], shape = d.telegraph ?? first?.shape; if (!shape) continue;
      const atAim = first?.origin === 'aim';
      note(c, a.team === 'foes', shape, atAim ? act.aimX : a.x, atAim ? act.aimZ : a.z, act.aim, act.windup - act.t + (first?.at ?? 0), a.id, false, !!d.unblockable, !!a.boss || !!d.unblockable || d.tags.includes('heavy') || !!d.hits?.some(heavy));
    }
    for (const z of s.zones) {
      if (!(z.mem.spec || z.tags.includes('danger')) || z.tags.some(ignored)) continue;
      note(c, z.team === 'foes', z.shape, z.x, z.z, z.rot, z.arm - z.t, z.ownerId, true, true, !!z.mem.spec?.heavy);
    }
  }
  return c[team];
}
export function threatAt(list: Danger[], x: number, z: number, r: number, horizon = 1.6, care?: (d: Danger) => boolean): Danger | null {
  let best: Danger | null = null;
  for (const d of list) if (d.in <= horizon && (!best || d.in < best.in) && (!care || care(d)) && shapeHits(d.shape, d.x, d.z, d.rot, x, z, r)) best = d;
  return best;
}
/** So viele Flächen treffen diese Stelle gleich: Einzeln verkraftbar, zusammen tödlich */
export function pileAt(list: Danger[], x: number, z: number, r: number, horizon: number): number {
  let n = 0; for (const d of list) if (d.zone && d.in > 0 && d.in <= horizon && shapeHits(d.shape, d.x, d.z, d.rot, x, z, r)) n++; return n;
}
/** Körper, die auf dem Weg stehen. An Spielern, Bossen und Kolossen kommt niemand vorbei, Leichtere lassen sich beiseiteschieben. */
function crowd(w: World, a: Actor, dir: number, r: number): number {
  let cost = 0; const fx = Math.sin(dir), fz = Math.cos(dir);
  const near = w.grid.take(), n = w.grid.collect(a.x, a.z, r + 1.5, near);
  for (let i = 0; i < n; i++) {
    const b = near[i]!; if (b === a || b.dead || b.downed) continue; const dx = b.x - a.x, dz = b.z - a.z, along = dx * fx + dz * fz; if (along <= 0 || along > r + b.radius) continue;
    if (Math.abs(dx * fz - dz * fx) < (a.radius + b.radius) * 0.95) cost += b.kind === 'player' || b.boss || b.maxPoise >= 200 ? 6 : 1.5;
  }
  w.grid.give(near); return cost;
}
/** Nächster sicherer, begehbarer Punkt, zu dem weder Wand noch Körper den Weg versperren. Bevorzugt Punkte nahe `near`. */
export function safeSpot(w: World, a: Actor, list: Danger[], near?: { x: number; z: number }, horizon = 1.6): { x: number; z: number } | null {
  const n = navOf(w); let best: { x: number; z: number } | null = null, bs = Infinity;
  for (let r = 1.2; r <= 8.5; r += 1.2) {
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2 + a.id, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r;
      if (!n.fits(x, z, a.radius) || threatAt(list, x, z, a.radius + 0.3, horizon + 0.6) || !n.walkable(a.x, a.z, x, z, a.radius)) continue;
      const s = r + crowd(w, a, an, r) + (near ? hypot(near.x - x, near.z - z) * 0.25 : 0); if (s < bs) { bs = s; best = { x, z }; }
    }
    if (best && bs < r + 1.2) break; // weiter außen wird es nicht mehr günstiger
  }
  return best;
}
/** Richtung quer zu einem anfliegenden Geschoss oder null. */
export function projectileThreat(w: World, a: Actor, within = 0.45): number | null {
  for (const p of w.state.projectiles) {
    if (p.team === a.team || !p.mem.spec) continue; const dx = a.x - p.x, dz = a.z - p.z, fx = Math.sin(p.dir), fz = Math.cos(p.dir), along = dx * fx + dz * fz;
    if (along < 0 || along > p.speed * within) continue; const side = dx * fz - dz * fx; if (Math.abs(side) > a.radius + p.radius + 0.15) continue;
    const n = navOf(w), s = side >= 0 ? 1 : -1; for (const k of [s, -s]) if (n.walkable(a.x, a.z, a.x + fz * k * 2.5, a.z - fx * k * 2.5, a.radius)) return Math.atan2(fz * k, -fx * k);
  }
  return null;
}
