/** Leute aus der Zuflucht, die an einem Höhepunkt dabei sind. Nur Bild: Niemand kann sie treffen, und keiner stößt an sie. */
import { exact } from '../../../core/exact';
import { angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';

type At = { x: number; z: number };
export type Walker = At & { id: number };
/** Gehtempo der Bewohner, m je s */ const PACE = 5.2;
export const cast = (w: World, npc: string, at: At, to: At): Walker => { const i = w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n: 0, freed: true } }); return { id: i.id, x: at.x, z: at.z }; };
/** Geht zu seinem Platz und wendet sich dort `face` zu */
export function stroll(w: World, a: Walker | undefined, face: At, dt: number) {
  const i = a && w.state.interactables.find((o) => o.id === a.id); if (!i) return; const d = dist(i.x, i.z, a!.x, a!.z), to = d > 0.1 ? a! : face; i.rot = angleTo(i.x, i.z, to.x, to.z); if (d <= 0.1) return; const k = Math.min(1, (PACE * dt) / d); i.x += (a!.x - i.x) * k; i.z += (a!.z - i.z) * k;
}
/** Freier Platz um `c`, am liebsten in Richtung `dir`: im Bild, neben niemandem und weg von Truhe und Portal */
export function stand(w: World, c: At, dir: number, r: number, taken: readonly At[]): At {
  const room = w.map.arena ?? c, wide = (w.map.arena?.r ?? 18) - 1.6; let best: At = w.freeSpot(c.x, c.z, 0.7), score = -1;
  for (let k = 0; k < 20; k++) { const a = dir + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.3, p = w.freeSpot(c.x + exact.sin(a) * r, c.z + exact.cos(a) * r, 0.7), gap = Math.min(9, ...taken.map((q) => dist(q.x, q.z, p.x, p.z))); if (dist(p.x, p.z, room.x, room.z) > wide) continue; if (gap >= 1.9) return p; if (gap > score) { score = gap; best = p; } }
  return best;
}
/** Bild oben liegt bei -x, -z; das Gespräch steht unten */ export const UP = -Math.PI * 0.75;
