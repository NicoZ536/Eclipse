/**
 * Höhepunkte: Ein Moment, den es nur in einem Auftrag gibt (docs/MISSIONEN.md, Regel 6). Er wartet auf seine Lage, geschieht genau einmal und kann danach noch eine Weile laufen.
 * Umsetzungen in data/quests/moments. Beim Umzug auf den Server zieht nichts mit: Der letzte Kampf wird ohnehin dort gespielt.
 */
import type { World } from '../../World';
import { Registry } from '../../registry';

export interface Moment { /** Lage, auf die er wartet */ when(w: World): boolean; run(w: World): void; /** danach, bis `for` Sekunden um sind; t = Zeit seit Beginn */ tick?(w: World, t: number, dt: number): void; for?: number }
export const Moments = new Registry<Moment>('Höhepunkt');
interface Memo { /** -1 = wartet */ t: number; look: number }
export function updateMoment(w: World, dt: number) {
  const q = w.state.run.quest!, d = Moments.find(q.id); if (!d || (q.complete && q.done >= q.need)) return; const m: Memo = (w.mem.moment ??= { t: -1, look: 0 });
  if (m.t < 0) { if ((m.look -= dt) > 0) return; m.look = 0.2; if (!d.when(w)) return; m.t = 0; d.run(w); return; }
  if (d.tick && m.t < (d.for ?? 0)) { m.t += dt; d.tick(w, m.t, dt); }
}
/** Ist er schon geschehen? */ export const momentSeen = (w: World): boolean => (w.mem.moment?.t ?? -1) >= 0;
