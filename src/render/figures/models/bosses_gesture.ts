/** Ruhegesten der Bosse: alle paar Sekunden regt sich der ruhende Körper sichtbar, damit zwischen den Angriffen niemand wie abgestellt dasteht. */
import type { ExtraCtx } from '../model';

export interface Gesture { /** Stärke 0..1, geglättet; 0 = keine Geste */ k: number; /** Verlauf 0..1 */ u: number; /** laufende Nummer, zum Abwechseln */ n: number }
interface State extends Gesture { wait: number; calm: number; at: number }
const states = new WeakMap<object, State>();
/** Beginnt nur im Stand ohne laufende Bewegung und klingt sofort weich aus, wenn der Boss angreift oder losgeht. */
export function gesture(c: ExtraCtx, every = 5, len = 1.4): Gesture {
  let g = states.get(c.S); if (!g) states.set(c.S, (g = { k: 0, u: 1, n: 0, wait: every * 0.4, calm: 0, at: -1 })); if (g.at === c.t) return g; g.at = c.t;
  const still = !c.clip && c.speed < 0.22; g.calm += ((still ? 1 : 0) - g.calm) * (1 - Math.exp(-(still ? 5 : 12) * c.dt)); g.wait -= c.dt;
  if (g.u < 1) g.u = Math.min(1, g.u + c.dt / len); else if (g.wait <= 0 && g.calm > 0.6) { g.u = 0; g.n++; g.wait = every * (0.85 + 0.5 * ((g.n * 0.618) % 1)); }
  const s = Math.sin(Math.PI * g.u); g.k = g.u < 1 ? s * (2 - s) * g.calm : 0; return g;
}
