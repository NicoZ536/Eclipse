/** Unterstadt: An einer ruhigen Wache vorbei, ohne dass sie jemand hört. Auch damit ist der Raum geschafft, und es bringt etwas: Erfahrung und eine Atempause. */
import { dist } from '../../core/math';
import type { World } from '../World';
import { giveXp } from './api';
import { fightsOf, roomById } from './encounters';
import { isStill } from './noise';

/** So weit müssen alle hinter dem Raum sein, m */ const PASSED = 7; /** Lohn: Erfahrung, Anteil am Leben */ const XP = 60, REST = 0.15;
/** Einmal je Sekunde */
export function slipPast(w: World) {
  if (!isStill(w) || w.state.tick % 60) return; const l = w.players.filter((p) => w.isAlive(p) && !p.mem.absent); if (!l.length) return; const inside = (w.mem.slipIn ??= {}) as Record<number, boolean>;
  for (const f of fightsOf(w)) {
    const r = roomById(w, f.roomId); if (!f.active || f.done || f.kind !== 'guard' || !r || inside[r.id] === false) continue;
    if (f.ids.some((id) => { const a = w.actor(id); return !a || a.dead || a.mem.alert || a.mem.caught; })) { inside[r.id] = false; continue; }
    const far = Math.min(...l.map((p) => dist(p.x, p.z, r.x, r.z))); if (far < r.r - 1) { inside[r.id] = true; continue; }
    // vorbei heißt: hinter dem Raum, nicht umgekehrt
    if (!inside[r.id] || far < r.r + PASSED || l.some((p) => { const h = w.map.rooms.filter((o) => o !== r).sort((a, b) => dist(a.x, a.z, p.x, p.z) - a.r - dist(b.x, b.z, p.x, p.z) + b.r)[0]; return !h || h.depth <= r.depth; })) continue;
    inside[r.id] = false; for (const p of l) { giveXp(w, p.id, XP); w.heal(null, p, p.stats.maxHp * REST); w.toast(p.id, 'Vorbeigeschlichen! Niemand hat euch gehört, und ihr konntet durchatmen.', 'good'); }
  }
}
