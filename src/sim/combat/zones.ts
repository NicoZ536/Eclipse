import type { DamageSpec } from './damage';
import type { World } from '../World';
import { shapeHits } from './actions';


/**
 * mem.spec: DamageSpec – einmalig beim Scharfwerden (mem.every fehlt) oder alle mem.every Sekunden.
 * mem.onArm/onTick/onEnd?: (w, zone). mem.pull: Sogstärke. mem.allies?: (w, zone, actor, dt) für Verbündete in der Zone.
 */
export function updateZones(w: World, dt: number) {
  const s = w.state; if (!s.zones.length) return;
  for (const z of s.zones) {
    const was = z.t; z.t += dt; if (z.followId) { const f = w.actor(z.followId); if (f && !f.dead) { z.x = f.x; z.z = f.z; } else z.t = z.arm + z.life; }
    if (z.t < z.arm) continue;
    const inside = (team: boolean) => w.query(z.x, z.z, z.shape.k === 'rect' ? z.shape.l + z.shape.w : z.shape.r, (a) => (a.team === z.team) === team && shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius));
    const src = w.actor(z.ownerId) ?? null, armed = was < z.arm || (z.arm === 0 && was === 0), every: number | undefined = z.mem.every;
    if (armed) z.mem.onArm?.(w, z);
    if (z.mem.spec && (every ? armed || Math.floor((was - z.arm) / every) !== Math.floor((z.t - z.arm) / every) : armed)) for (const a of inside(false)) w.damage(src, a, { ...(z.mem.spec as DamageSpec), x: z.x, z: z.z });
    if (z.mem.pull) for (const a of inside(false)) { const d = Math.atan2(z.x - a.x, z.z - a.z); if (Math.hypot(z.x - a.x, z.z - a.z) > 0.6) w.push(a, d, z.mem.pull * dt); }
    if (z.mem.allies) for (const a of inside(true)) z.mem.allies(w, z, a, dt);
    z.mem.onTick?.(w, z, dt);
    if (z.t >= z.arm + z.life) z.mem.onEnd?.(w, z);
  }
  s.zones = s.zones.filter((z) => z.t < z.arm + z.life);
}
