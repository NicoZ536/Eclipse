/** Hirn eigener Begleiter und Beschworener: bleibt bei seinem Anführer, hilft Gefallenen auf und lässt im Kampf den Verhaltensbaum entscheiden. */
import type { EnemyDef } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { leaderFocus } from '../../../sim/ai/companions';
import { walkTo } from '../../../sim/ai/nav';
import type { Ctx } from '../../../sim/ai/tactics';
import { angleTo, dist } from '../../../core/math';
import { type Brain, Brains } from '../../../sim/registry';
import type { Mind } from '../../shape/creatures';
import { think } from './mind';

const FAR = 13, NEAR = 3, SIGHT = 15;
export function mateBrain(m: Mind, keep: number): Brain {
  if (m.k === 'do' && m.what === 'orig') { const id = m.id ?? ''; return (w, a, dt) => Brains.get(id)(w, a, dt); }
  const def = { role: 'skirmisher', cost: 1, keep } as EnemyDef;
  return (w: World, a: Actor, dt: number) => {
    const o = w.actor(a.ownerId), now = w.state.time; a.mem.freeSlots = true; a.stamina = Math.min(a.stats.maxStamina, a.stamina + 14 * dt); if (a.action || !o) return;
    if (a.kind === 'companion') { a.mem.reviving = 0; const down = w.heroes.filter((h) => h.downed && !h.dead).sort((x, y) => dist(a.x, a.z, x.x, x.z) - dist(a.x, a.z, y.x, y.z))[0]; if (down) { if (dist(a.x, a.z, down.x, down.z) > 1.6) walkTo(w, a, down.x, down.z); else { a.mem.reviving = down.id; a.intent.face = angleTo(a.x, a.z, down.x, down.z); } return; } }
    const away = dist(a.x, a.z, o.x, o.z), t = away > FAR + 6 ? null : leaderFocus(w, o) ?? w.nearest(a.x, a.z, SIGHT, (b) => b.team !== a.team && !!b.mem.alert); if (!t || !w.isAlive(t)) { if (away > NEAR) walkTo(w, a, o.x, o.z, away > 7 ? 1.15 : 0.8); return; }
    const d = dist(a.x, a.z, t.x, t.z); think({ w, a, def, t, d, gap: Math.max(0, d - a.radius - t.radius), dir: angleTo(a.x, a.z, t.x, t.z), now, dt } satisfies Ctx, m);
  };
}
