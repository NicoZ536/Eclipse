import type { Actor, Projectile } from '../../../../contracts/sim';
import type { World } from '../../../../sim/World';
import { angleTo, turnTowards } from '../../../../core/math';
import { blocksShot, resolveAt } from '../../../../sim/movement';
import { frictionOf } from '../../../../sim/rules';

/** Anteil eines Stoßes, der je Sekunde verloren geht, wenn in Schritten gerechnet wird: So weit reicht er in Metern geteilt durch diesen Wert. */
const rate = (friction: number, dt = 1 / 60) => (1 - Math.exp(-6 * friction * dt)) / dt;
/** Weg, den ein Stoß noch führt, wenn nichts im Weg steht */
export const coast = (a: Pick<Actor, 'kx' | 'kz'>, friction: number) => ({ x: a.kx / rate(friction), z: a.kz / rate(friction) });
/** Stoß, nach dem die Figur um `dx`, `dz` versetzt steht */
export const impulseFor = (a: Actor, dx: number, dz: number) => ({ x: dx * rate(frictionOf(a)), z: dz * rate(frictionOf(a)) });

/** Restliche Bahn eines Geschosses, gerechnet wie `updateProjectiles`, aber ohne etwas zu verändern: Punkte [x, z, …] und der Grund des Endes */
export function flight(w: World, p: Projectile, step = 1 / 60): { points: number[]; end: 'wall' | 'hit' | 'life'; target: number } {
  let { x, z, dir, life } = p; const points = [x, z], t = p.targetId ? w.actor(p.targetId) : null, seen = (p.mem.seen as number[] | undefined) ?? [], foes = w.state.actors.filter((a) => a.team !== p.team && !a.dead && !a.downed && !seen.includes(a.id)); let pierce = p.pierce;
  for (let i = 0; life > 0 && i < 1200; i++) {
    life -= step; if (p.homing && t && w.isAlive(t)) dir = turnTowards(dir, angleTo(x, z, t.x, t.z), p.homing * step); const st = p.speed * step, n = Math.max(1, Math.ceil(st / 0.4));
    for (let k = 0; k < n; k++) {
      x += (Math.sin(dir) * st) / n; z += (Math.cos(dir) * st) / n; if (blocksShot(w, x, z, 0.05)) { points.push(x, z); return { points, end: 'wall', target: 0 }; }
      const h = foes.findIndex((a) => (a.x - x) ** 2 + (a.z - z) ** 2 <= (p.radius + a.radius) ** 2); if (h >= 0) { const [a] = foes.splice(h, 1); if (pierce-- <= 0) { points.push(x, z); return { points, end: 'hit', target: a!.id }; } }
    }
    if (i % 4 === 3) points.push(x, z);
  }
  points.push(x, z); return { points, end: 'life', target: 0 };
}
export interface Contact { x: number; z: number; /** Richtung, in die es die Figur drückt */ nx: number; nz: number; a: number; /** 0 = Wand, Requisite oder Tor */ b: number }
/** Berührungen in diesem Augenblick; `slack` = so nah zählt schon als Berührung */
export function contacts(w: World, list: readonly Actor[], slack = 0.04): Contact[] {
  const out: Contact[] = [];
  for (const a of list) {
    if (a.dead) continue; const p = resolveAt(w.map, w.state.gates, a.x, a.z, a.radius + slack); if (p.hit) { const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (d > 1e-6) out.push({ x: a.x - (dx / d) * a.radius, z: a.z - (dz / d) * a.radius, nx: dx / d, nz: dz / d, a: a.id, b: 0 }); }
    for (const b of w.state.actors) { if (b.dead || b.downed || b.id === a.id || (b.id < a.id && list.includes(b))) continue; const dx = b.x - a.x, dz = b.z - a.z, rr = (a.radius + b.radius) * 0.95 + slack, d2 = dx * dx + dz * dz; if (d2 >= rr * rr) continue; const d = Math.sqrt(d2) || 1; out.push({ x: a.x + (dx / d) * a.radius, z: a.z + (dz / d) * a.radius, nx: -dx / d, nz: -dz / d, a: a.id, b: b.id }); }
  }
  return out;
}
