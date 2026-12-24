/** Schatten suchen in der Wüste (Regel in world/beam): für Begleiter und Bots. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { heatStageOf, isLit, litSoon } from '../world/beam';
import { navOf } from './nav';

/** Ab dieser Stufe geht er aus dem Licht, bis zu dieser kühlt er ab */ const HOT = 3, COOL = 1;
/** So weit denkt er voraus, in s */ const AHEAD = 1.2;
/**
 * Wohin jetzt, um dem Strahl zu entgehen? null = nichts zu tun. Liegt der Punkt bei ihm, soll er stehen bleiben und abkühlen, darf aber angreifen.
 * Im Kampf hält er die Hitze eine Weile aus, denn geblendete Gegner sind leichte Beute; sonst geht er gleich beiseite.
 */
export function shadeFor(w: World, a: Actor, fighting: boolean, near?: { x: number; z: number }): { x: number; z: number } | null {
  if (!w.state.run.beam) return null; const m = a.mem, st = heatStageOf(a); if (st >= HOT) m.shy = true; else if (st <= COOL && !isLit(w, a.x, a.z)) m.shy = false;
  if (!m.shy && fighting) return null; if (!litSoon(w, a.x, a.z, AHEAD)) { m.shadeTo = undefined; return m.shy ? { x: a.x, z: a.z } : null; }
  // Ein gewählter Platz gilt, bis er selbst ins Licht gerät: sonst pendelt er zwischen zwei Steinen
  const old = m.shadeTo as { x: number; z: number } | undefined; if (old && !litSoon(w, old.x, old.z, AHEAD)) return old;
  const n = navOf(w); let best: { x: number; z: number } | undefined, bs = Infinity;
  for (let r = 1.2; r <= 12 && !(best && bs < r); r += 1.2) for (let i = 0; i < 16; i++) {
    const an = (i / 16) * Math.PI * 2 + a.id, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r; if (!n.fits(x, z, a.radius) || litSoon(w, x, z, AHEAD + 0.6) || !n.walkable(a.x, a.z, x, z, a.radius)) continue;
    const s = r + (near ? Math.sqrt((near.x - x) ** 2 + (near.z - z) ** 2) * 0.2 : 0); if (s < bs) { bs = s; best = { x, z }; }
  }
  m.shadeTo = best; return best ?? null;
}
