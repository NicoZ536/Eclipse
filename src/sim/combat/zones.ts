import type { Zone } from '../../contracts/sim';
import type { DamageSpec } from './damage';
import type { World } from '../World';
import { shapeHits, shapeReach, wallBetween } from './shapes';
import { hypot } from '../../core/math';

/**
 * mem.salvo: gemeinsame Liste mehrerer Flächen eines Angriffs, die sich überlappen: Jeder wird nur einmal getroffen.
 * mem.spec: DamageSpec – einmalig beim Scharfwerden (mem.every fehlt) oder ab da alle mem.every Sekunden (4 s bei 0,5 s = acht Impulse).
 * mem.onArm/onTick/onEnd?: (w, zone, dt). mem.pull: Sogstärke. mem.allies?: (w, zone, actor, dt) für Verbündete in der Zone.
 * mem.blockShots: verschluckt gegnerische Geschosse. mem.done = true beendet die Zone (onEnd läuft noch).
 */
export function updateZones(w: World, dt: number) {
  const s = w.state; if (!s.zones.length) return;
  const count = s.zones.length; // während des Durchlaufs entstandene Zonen starten im nächsten Tick
  for (let i = 0; i < count; i++) {
    const z = s.zones[i]!, was = z.t; z.t += dt;
    if (z.followId) {
      const f = w.actor(z.followId);
      if (f && !f.dead) { z.x = f.x; z.z = f.z; }
      else { z.t = z.arm + z.life; if (was < z.arm) continue; } // Träger fort: Eine bloße Vorwarnung verfällt, eine wirkende Zone endet
    }
    if (z.t < z.arm) continue;
    const src = w.actor(z.ownerId) ?? null, armed = was < z.arm || (z.arm === 0 && was === 0), every: number | undefined = z.mem.every;
    if (armed) z.mem.onArm?.(w, z);
    const due = armed || (!!every && z.t < z.arm + z.life - 1e-6 && Math.floor((was - z.arm) / every) !== Math.floor((z.t - z.arm) / every));
    if (z.mem.spec && due) for (const a of inside(w, z, false)) { const hit = z.mem.salvo as number[] | undefined; if (hit) { if (hit.includes(a.id)) continue; hit.push(a.id); } w.damage(src, a, { ...(z.mem.spec as DamageSpec), x: z.x, z: z.z, ground: !armed }); }
    if (z.mem.pull) for (const a of inside(w, z, false)) if (hypot(z.x - a.x, z.z - a.z) > 0.6) w.push(a, Math.atan2(z.x - a.x, z.z - a.z), z.mem.pull * dt);
    if (z.mem.blockShots) for (const p of s.projectiles) if (p.team !== z.team && !p.mem.done && shapeHits(z.shape, z.x, z.z, z.rot, p.x, p.z, p.radius)) { p.mem.done = true; p.life = 0; w.emit({ type: 'fx', fx: 'shot_absorbed', x: p.x, z: p.z, r: 0.6, element: z.element }); }
    if (z.mem.allies) for (const a of inside(w, z, true)) z.mem.allies(w, z, a, dt);
    z.mem.onTick?.(w, z, dt);
    if (z.mem.done) z.t = z.arm + z.life;
    if (z.t >= z.arm + z.life) z.mem.onEnd?.(w, z);
  }
  for (const z of s.zones) if (!(z.t < z.arm + z.life)) { s.zones = s.zones.filter((o) => o.t < o.arm + o.life); break; } // ein neues Feld nur, wenn etwas endet
}
/** Lebende Akteure in der Zone: Verbündete oder Gegner des Besitzers. */
export const inside = (w: World, z: Zone, allies: boolean) => w.query(z.x, z.z, shapeReach(z.shape), (a) => (a.team === z.team) === allies && shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius) && (allies || !wallBetween(w, z.x, z.z, a.x, a.z)));
