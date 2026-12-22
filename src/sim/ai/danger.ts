/** Gefahrenbild: angekündigte Angriffe, Bodenzonen und Geschosse, denen Begleiter und wendige Gegner ausweichen. */
import type { Actor, Shape, Team } from '../../contracts/sim';
import type { World } from '../World';
import { Abilities } from '../registry';
import { shapeHits } from '../combat/actions';
import { navOf } from './nav';

export interface Danger { shape: Shape; x: number; z: number; rot: number; /** Sekunden bis zur Wirkung, ≤ 0 = aktiv */ in: number; srcId: number; /** schwer, unblockbar oder vom Boss */ heavy: boolean; zone: boolean; unblockable: boolean }
interface Cache { tick: number; count: number; heroes: Danger[]; foes: Danger[] }
const caches = new WeakMap<World, Cache>();

/** Zonen mit diesen Schlagworten sind keine lokal ausweichbaren Gefahren. */
const IGNORED = ['global', 'mark'];

/** Gefahren, die Akteure des angegebenen Teams bedrohen. */
export function dangersFor(w: World, team: Team): Danger[] {
  let c = caches.get(w); const s = w.state;
  if (!c || c.tick !== s.tick) {
    caches.set(w, (c = { tick: s.tick, count: 0, heroes: [], foes: [] }));
    for (const a of s.actors) {
      const act = a.action; if (a.dead || !act || act.phase === 'recover') continue; const d = Abilities.find(act.id); if (!d || d.telegraph === null) continue;
      const first = d.hits?.[0], shape = d.telegraph ?? first?.shape; if (!shape) continue;
      const atAim = first?.origin === 'aim';
      (a.team === 'foes' ? c.heroes : c.foes).push({ shape, x: atAim ? act.aimX : a.x, z: atAim ? act.aimZ : a.z, rot: act.aim, in: act.windup - act.t + (first?.at ?? 0), srcId: a.id, zone: false, unblockable: !!d.unblockable, heavy: !!a.boss || !!d.unblockable || d.tags.includes('heavy') || !!d.hits?.some((h) => h.heavy) });
    }
    for (const z of s.zones) {
      if (!(z.mem.spec || z.tags.includes('danger')) || z.tags.some((t) => IGNORED.includes(t))) continue;
      (z.team === 'foes' ? c.heroes : c.foes).push({ shape: z.shape, x: z.x, z: z.z, rot: z.rot, in: z.arm - z.t, srcId: z.ownerId, zone: true, unblockable: true, heavy: !!z.mem.spec?.heavy });
    }
  }
  return c[team];
}
export function threatAt(list: Danger[], x: number, z: number, r: number, horizon = 1.6, care?: (d: Danger) => boolean): Danger | null {
  let best: Danger | null = null;
  for (const d of list) if (d.in <= horizon && (!best || d.in < best.in) && (!care || care(d)) && shapeHits(d.shape, d.x, d.z, d.rot, x, z, r)) best = d;
  return best;
}
/** Körper, die auf dem Weg stehen. An Spielern, Bossen und Kolossen kommt niemand vorbei, Leichtere lassen sich beiseiteschieben. */
function crowd(w: World, a: Actor, dir: number, r: number): number {
  let cost = 0; const fx = Math.sin(dir), fz = Math.cos(dir);
  w.grid.each(a.x, a.z, r + 1.5, (b) => {
    if (b === a || b.dead || b.downed) return; const dx = b.x - a.x, dz = b.z - a.z, along = dx * fx + dz * fz; if (along <= 0 || along > r + b.radius) return;
    if (Math.abs(dx * fz - dz * fx) < (a.radius + b.radius) * 0.95) cost += b.kind === 'player' || b.boss || b.maxPoise >= 200 ? 6 : 1.5;
  });
  return cost;
}
/** Nächster sicherer, begehbarer Punkt, zu dem weder Wand noch Körper den Weg versperren. Bevorzugt Punkte nahe `near`. */
export function safeSpot(w: World, a: Actor, list: Danger[], near?: { x: number; z: number }, horizon = 1.6): { x: number; z: number } | null {
  const n = navOf(w); let best: { x: number; z: number } | null = null, bs = Infinity;
  for (let r = 1.2; r <= 8.5; r += 1.2) {
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2 + a.id, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r;
      if (!n.fits(x, z, a.radius) || threatAt(list, x, z, a.radius + 0.3, horizon + 0.6) || !n.walkable(a.x, a.z, x, z, a.radius)) continue;
      const s = r + crowd(w, a, an, r) + (near ? Math.hypot(near.x - x, near.z - z) * 0.25 : 0); if (s < bs) { bs = s; best = { x, z }; }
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
