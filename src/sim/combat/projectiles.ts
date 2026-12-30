import { rolls } from './guard';
import type { Actor, Projectile } from '../../contracts/sim';
import type { World } from '../World';
import { angleTo, turnTowards } from '../../core/math';
import { blocksShot } from '../movement';
import { stilled } from '../rules';
import { kinOf } from '../registry';
import { guardOf } from './guard';
import { foesNear } from './kit';
import type { DamageSpec } from './damage';

/** Gegnerarten, die Geschosse zurückwerfen: Liefert der Eintrag true, ist das Geschoss umgekehrt und trifft hier nicht. */
export const SHOT_TURN = new Map<string, (w: World, a: Actor, p: Projectile) => boolean>();
/** mem.spec: DamageSpec beim Treffer; mem.explode: { r, amount } Flächenschaden; mem.onHit?: (w,p,target). */
export function updateProjectiles(w: World, dt: number) {
  const s = w.state; if (!s.projectiles.length || stilled(w)) return;
  for (const p of s.projectiles) {
    p.life -= dt; const t = p.targetId ? w.actor(p.targetId) : null;
    if (p.homing && t && w.isAlive(t)) p.dir = turnTowards(p.dir, angleTo(p.x, p.z, t.x, t.z), p.homing * dt);
    const st = p.speed * dt, n = Math.max(1, Math.ceil(st / 0.4)), seen: number[] = (p.mem.seen ??= []);
    for (let i = 0; i < n && p.life > 0; i++) {
      p.x += (Math.sin(p.dir) * st) / n; p.z += (Math.cos(p.dir) * st) / n;
      if (blocksShot(w, p.x, p.z, 0.05)) { impact(w, p, 0); break; }
      const h = w.nearest(p.x, p.z, p.radius, (a) => a.team !== p.team && !seen.includes(a.id));
      if (!h) continue; if (SHOT_TURN.get(kinOf(h.defId))?.(w, h, p)) break;
      // Wer ausweicht, wird durchflogen – das Geschoss ist damit nicht verbraucht.
      seen.push(h.id); const dodged = rolls(w, h) && h.action!.phase === 'active', parries = h.mem.parries;
      strike(w, p, h); if (dodged) continue;
      if (h.mem.parries !== parries) { if (guardOf(h).reflect) reflect(p, h); else impact(w, p, h.id, false); break; }
      p.mem.onHit?.(w, p, h);
      if (p.pierce-- <= 0) impact(w, p, h.id);
    }
    if (p.life <= 0 && !p.mem.done) impact(w, p, 0);
  }
  for (const p of s.projectiles) if (p.mem.done) { s.projectiles = s.projectiles.filter((o) => !o.mem.done); break; } // ein neues Feld nur, wenn etwas endet
}
function strike(w: World, p: Projectile, h: Actor) {
  if (p.mem.spec) w.damage(w.actor(p.ownerId) ?? null, h, { ...(p.mem.spec as DamageSpec), x: p.x - Math.sin(p.dir), z: p.z - Math.cos(p.dir) });
}
/** Schildparade: Das Geschoss fliegt zurück, fester Schaden mindestens mit der Kraft des Verteidigers. */
function reflect(p: Projectile, by: Actor) {
  const s = p.mem.spec as DamageSpec | undefined; if (s?.flat) p.mem.spec = { ...s, amount: Math.max(s.amount, by.stats.power) };
  p.targetId = p.ownerId; p.ownerId = by.id; p.team = by.team; p.dir += Math.PI; p.homing = Math.max(p.homing, 5); p.life = Math.max(p.life, 1.2); p.mem.seen = [by.id]; p.mem.onHit = undefined;
}
export function impact(w: World, p: Projectile, hitId: number, explode = true) {
  p.life = 0; p.mem.done = true; const ex = explode ? (p.mem.explode as { r: number; amount: number } | undefined) : undefined;
  w.emit({ type: 'fx', fx: `impact_${p.look}`, x: p.x, z: p.z, r: ex?.r ?? 0.6, element: p.element, dir: p.dir });
  if (!ex) return;
  // Geschosse zerspringen im Fels: Die Druckwelle geht vom Punkt knapp davor aus.
  let x = p.x, z = p.z; for (let i = 0; i < 4 && blocksShot(w, x, z, 0.05); i++) { x -= Math.sin(p.dir) * 0.3; z -= Math.cos(p.dir) * 0.3; }
  for (const a of foesNear(w, p, x, z, ex.r, (b) => b.id !== hitId)) w.damage(w.actor(p.ownerId) ?? null, a, { ...(p.mem.spec as DamageSpec), amount: ex.amount, x, z });
}
