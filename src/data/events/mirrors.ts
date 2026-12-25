/** Licht über Standspiegel weitergeben: Rechnung und Vorschau für die Spiegelreihe (./light) und den Ablauf „Licht umlenken“ (quests/beats/relay). Meldet selbst nichts an, damit die Reihenfolge der Ereignisse gleich bleibt. */
import { exact } from '../../core/exact';
import type { Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import type { World } from '../../sim/World';
import { bounce, strikes } from '../../sim/world/beam';
import { fx } from './kit';

export interface Chain { ok?: number; ray?: number; /** Richtung je Spiegel beim letzten Tick; s, die seine Bahn nach einem Dreh noch zu sehen ist */ rots?: number[]; aim?: number[] }
/** So lange sieht man nach einem Dreh, wohin der Spiegel das Licht werfen wird */ const AIM = 2.4;
/** Wie weit das Licht gerade kommt: Zahl der Spiegel, die es richtig weitergeben */
export function relay(w: World, i: Interactable, l: Interactable[], show: boolean): number {
  let r = l[0] ? bounce(w, l[0]) : null, n = 0;
  for (let k = 0; r && k < l.length; k++) {
    const to = l[k + 1] ?? i, hit = strikes(r, to.x, to.z, 0.6, 0.5), far = hit ? dist(r.x, r.z, to.x, to.z) : 5;
    if (show) w.emit({ type: 'fx', fx: 'light_lane', x: r.x, z: r.z, r: hit ? 0.5 : 0.3, element: 'fire', x2: r.x + exact.sin(r.dir) * far, z2: r.z + exact.cos(r.dir) * far });
    if (!hit) break; n++; r = { x: to.x, z: to.z, dir: to.rot };
  }
  return n;
}
/** Vorschau ohne Turmlicht: Nach jedem Dreh zeigt der Spiegel seine Bahn. Steht er richtig, reicht sie bis zum nächsten, und der leuchtet auf. */
export function preview(w: World, i: Interactable, l: Interactable[], m: Chain, dt: number, show: boolean) {
  const old = m.rots, aim = (m.aim ??= l.map(() => 0)); m.rots = l.map((q) => q.rot); if (!old) return;
  l.forEach((q, k) => {
    const to = l[k + 1] ?? i, hit = strikes({ x: q.x, z: q.z, dir: q.rot }, to.x, to.z, 0.6, 0.5), turned = old[k] !== q.rot; if (turned) { aim[k] = AIM; if (hit) fx(w, to, 'rune_on', 'fire', 1.2); } if (!(aim[k]! > 0)) return; aim[k]! -= dt; if (!show && !turned) return;
    const far = hit ? dist(q.x, q.z, to.x, to.z) : 5; w.emit({ type: 'fx', fx: 'light_lane', x: q.x, z: q.z, r: hit ? 0.5 : 0.3, element: 'fire', x2: q.x + exact.sin(q.rot) * far, z2: q.z + exact.cos(q.rot) * far });
  });
}
