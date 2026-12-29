import type { Actor, LevelMap, Shape } from '../../contracts/sim';
import type { World } from '../World';
import { SOLID } from '../../contracts/ids';
import { angleDiff, clamp, hypot } from '../../core/math';

/** Trifft eine Form (verankert bei x/z, Richtung rot) einen Kreis? */
export function shapeHits(s: Shape, x: number, z: number, rot: number, tx: number, tz: number, tr: number): boolean {
  const dx = tx - x, dz = tz - z, fx = Math.sin(rot), fz = Math.cos(rot);
  if (s.k === 'circle') { const o = s.offset ?? 0; return hypot(dx - fx * o, dz - fz * o) <= s.r + tr; }
  const d = hypot(dx, dz);
  if (s.k === 'ring') return d <= s.r + tr && d >= s.inner - tr;
  if (s.k === 'cone') {
    if (d > s.r + tr) return false;
    if (d <= tr + 0.4) return true;
    return Math.abs(angleDiff(rot, Math.atan2(dx, dz))) <= s.arc / 2 + Math.asin(clamp(tr / d, 0, 1)) * 0.8;
  }
  const f = dx * fx + dz * fz - (s.offset ?? 0), side = Math.abs(dx * fz - dz * fx);
  return f >= -tr && f <= s.l + tr && side <= s.w / 2 + tr;
}

/** Gewachsener Fels oder Kartenrand; Leere, Wasser und Lava lassen Schläge durch. */
function rock(m: LevelMap, x: number, z: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z); if (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h) return true;
  const i = cz * m.w + cx, f = m.fill[i]; return m.solid[i] === 1 && f !== SOLID.void && f !== SOLID.water && f !== SOLID.lava;
}
/**
 * Steht eine Wand oder ein geschlossenes Tor zwischen zwei Punkten? Säulen und Deko zählen nicht, Wasser, Lava und Leere lassen Schläge durch.
 * Liegt der Ausgangspunkt selbst im Fels (Zielpunkt daneben gesetzt), wird nicht geprüft.
 */
export function wallBetween(w: World, ax: number, az: number, bx: number, bz: number): boolean {
  const m = w.map, d = hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  if (rock(m, ax, az)) return false;
  for (let i = 1; i < n; i++) { const t = i / n; if (rock(m, ax + (bx - ax) * t, az + (bz - az) * t)) return true; }
  const gates = w.state.gates;
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i]!; if (!g.closed) continue;
    const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), sideA = (ax - g.x) * uz - (az - g.z) * ux, sideB = (bx - g.x) * uz - (bz - g.z) * ux;
    if (sideA * sideB >= 0) continue;
    const t = sideA / (sideA - sideB), x = ax + (bx - ax) * t - g.x, z = az + (bz - az) * t - g.z;
    if (Math.abs(x * ux + z * uz) <= g.len / 2 + 0.3) return true;
  }
  return false;
}

/** Größte Entfernung vom Anker, die eine Form erreicht. */
export const shapeReach = (s: Shape) => (s.k === 'rect' ? Math.max(Math.abs(s.offset ?? 0), s.l + (s.offset ?? 0)) + s.w : s.r + (s.k === 'circle' ? Math.abs(s.offset ?? 0) : 0)) /* der Versatz kann auch nach hinten zeigen */;

/** Alle lebenden Gegner von `a` innerhalb der Form, die nicht hinter einer Wand stehen. */
export function hitShape(w: World, a: Actor, s: Shape, x: number, z: number, rot: number): Actor[] {
  return w.query(x, z, shapeReach(s), (b) => b.team !== a.team && shapeHits(s, x, z, rot, b.x, b.z, b.radius) && !wallBetween(w, x, z, b.x, b.z));
}
