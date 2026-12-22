import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
/** Nächster kampffähiger Held (Spieler oder Begleiter), auch unsichtbare. */
export function heroNear(w: World, x: number, z: number, r = Infinity): Actor | null {
  let best: Actor | null = null, bd = r; for (const h of w.state.actors) { if ((h.kind !== 'player' && h.kind !== 'companion') || !w.isAlive(h)) continue; const d = dist(h.x, h.z, x, z); if (d < bd) { bd = d; best = h; } } return best;
}
/** Wie aliveHeroes, aber ohne getrennte Mitspieler (`mem.absent`, gesetzt vom Netz-Host): Sie können keine Mechanik mittragen. */
export const activeHeroes = (w: World) => aliveHeroes(w).filter((h) => !h.mem.absent);
export const aliveHeroes = (w: World) => w.state.actors.filter((h) => (h.kind === 'player' || h.kind === 'companion') && w.isAlive(h));
