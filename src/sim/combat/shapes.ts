import type { Actor, Shape } from '../../contracts/sim';
import type { World } from '../World';
import { angleDiff, clamp } from '../../core/math';

/** Trifft eine Form (verankert bei x/z, Richtung rot) einen Kreis? */
export function shapeHits(s: Shape, x: number, z: number, rot: number, tx: number, tz: number, tr: number): boolean {
  const dx = tx - x, dz = tz - z, fx = Math.sin(rot), fz = Math.cos(rot);
  if (s.k === 'circle') { const o = s.offset ?? 0; return Math.hypot(dx - fx * o, dz - fz * o) <= s.r + tr; }
  const d = Math.hypot(dx, dz);
  if (s.k === 'ring') return d <= s.r + tr && d >= s.inner - tr;
  if (s.k === 'cone') {
    if (d > s.r + tr) return false;
    if (d <= tr + 0.4) return true;
    return Math.abs(angleDiff(rot, Math.atan2(dx, dz))) <= s.arc / 2 + Math.asin(clamp(tr / d, 0, 1)) * 0.8;
  }
  const f = dx * fx + dz * fz - (s.offset ?? 0), side = Math.abs(dx * fz - dz * fx);
  return f >= -tr && f <= s.l + tr && side <= s.w / 2 + tr;
}

/** Größte Entfernung vom Anker, die eine Form erreicht. */
export const shapeReach = (s: Shape) => (s.k === 'rect' ? s.l + s.w + (s.offset ?? 0) : s.r + (s.k === 'circle' ? s.offset ?? 0 : 0));

/** Alle lebenden Gegner von `a` innerhalb der Form. */
export function hitShape(w: World, a: Actor, s: Shape, x: number, z: number, rot: number): Actor[] {
  return w.query(x, z, shapeReach(s), (b) => b.team !== a.team && shapeHits(s, x, z, rot, b.x, b.z, b.radius));
}
