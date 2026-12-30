/** Zusätzliche Fähigkeiten einer Art (`Temper.extra`): Passt eine, kommt sie vor dem eigentlichen Hirn an die Reihe. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Enemies } from '../registry';
import { angleTo, dist } from '../../core/math';
import { temper } from './temper';
import { use } from './tactics';

export function tryExtra(w: World, a: Actor): boolean {
  if (a.kind !== 'enemy') return false; const list = temper(a, 'extra'); if (!list?.length || a.action || !a.mem.alert) return false;
  const t = a.mem.target ? w.actor(a.mem.target) : undefined; if (!w.isAlive(t) || t.team === a.team) return false;
  const d = dist(a.x, a.z, t.x, t.z), c = { w, a, t, d, def: Enemies.get(a.defId), gap: Math.max(0, d - a.radius - t.radius), dir: angleTo(a.x, a.z, t.x, t.z), now: w.state.time, dt: 0 };
  // Reihum: Sonst käme immer nur die erste dran, sobald sie bereit ist
  const from = (a.mem.extraAt as number | undefined) ?? 0; for (let i = 0; i < list.length; i++) { const k = (from + i) % list.length, x = list[k]!; if (x.max !== undefined && c.gap > x.max) continue; if (use(c, x.id, [x.rest ?? 1, (x.rest ?? 1) * 1.6], { min: x.min })) { a.mem.extraAt = k + 1; return true; } }
  return false;
}
