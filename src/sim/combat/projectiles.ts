import type { World } from '../World';
import { angleTo, turnTowards, dist } from '../../core/math';
import { blocksShot } from '../movement';
import type { DamageSpec } from './damage';

/** mem.spec: DamageSpec beim Treffer; mem.explode: { r, amount } Flächenschaden; mem.onHit?: (w,p,target|null). */
export function updateProjectiles(w: World, dt: number) {
  const s = w.state; if (!s.projectiles.length) return;
  for (const p of s.projectiles) {
    p.life -= dt; const t = p.targetId ? w.actor(p.targetId) : null;
    if (p.homing && t && w.isAlive(t)) p.dir = turnTowards(p.dir, angleTo(p.x, p.z, t.x, t.z), p.homing * dt);
    const st = p.speed * dt, n = Math.max(1, Math.ceil(st / 0.4)), seen: number[] = (p.mem.seen ??= []);
    for (let i = 0; i < n && p.life > 0; i++) {
      p.x += (Math.sin(p.dir) * st) / n; p.z += (Math.cos(p.dir) * st) / n;
      if (blocksShot(w, p.x, p.z, 0.05)) { impact(w, p, 0); break; }
      const h = w.nearest(p.x, p.z, p.radius, (a) => a.team !== p.team && !seen.includes(a.id));
      if (h) { seen.push(h.id); const src = w.actor(p.ownerId) ?? null; if (p.mem.spec) w.damage(src, h, { ...(p.mem.spec as DamageSpec), x: p.x - Math.sin(p.dir), z: p.z - Math.cos(p.dir) }); p.mem.onHit?.(w, p, h); if (p.pierce-- <= 0) impact(w, p, h.id); }
    }
    if (p.life <= 0 && !p.mem.done) impact(w, p, 0);
  }
  s.projectiles = s.projectiles.filter((p) => !p.mem.done);
}
function impact(w: World, p: import('../../contracts/sim').Projectile, hitId: number) {
  p.life = 0; p.mem.done = true; const ex = p.mem.explode as { r: number; amount: number } | undefined;
  w.emit({ type: 'fx', fx: `impact_${p.look}`, x: p.x, z: p.z, r: ex?.r ?? 0.6, element: p.element, dir: p.dir });
  if (ex) for (const a of w.query(p.x, p.z, ex.r, (b) => b.team !== p.team && b.id !== hitId)) if (dist(a.x, a.z, p.x, p.z) <= ex.r + a.radius) w.damage(w.actor(p.ownerId) ?? null, a, { ...(p.mem.spec as DamageSpec), amount: ex.amount, x: p.x, z: p.z });
}
