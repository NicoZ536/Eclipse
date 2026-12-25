/** Die Hausregeln der Zuflucht: Es bleiben Waffe und Ausweichen, auf dem Trainingsplatz alles, bei Kuschel und Gizmo nur das Ausweichen, und niemand schießt in ihre Richtung. */
import type { AbilityDef } from '../../contracts/defs';
import type { WorldState } from '../../contracts/sim';
import { angleDiff, angleTo, hypot } from '../../core/math';
import { impact } from '../combat/projectiles';
import { shapeHits } from '../combat/shapes';
import type { World } from '../World';

/** So nah bei den beiden ruhen Waffen und Fähigkeiten, m */ export const CALM = 5;
/** Steht hier ein Kater in der Nähe? Dann wird weder geschlagen noch gezaubert. Regel und Anzeige fragen dieselbe Funktion. */
export function calmed(s: Pick<WorldState, 'run' | 'interactables'>, x: number, z: number): boolean {
  if (s.run.phase !== 'hub') return false; for (const i of s.interactables) if (i.kind === 'cat' && i.data.cat && hypot(i.x - x, i.z - z) < CALM) return true; return false;
}
/** So weit um Tallas Tafel reicht der Trainingsplatz samt allen Puppen, m */ export const YARD = 9.5;
const drills = (s: Pick<WorldState, 'interactables'>, x: number, z: number) => s.interactables.some((i) => i.kind === 'building' && i.data.building === 'training' && hypot(i.x - x, i.z - z) < YARD);
/** Was die Hand in der Zuflucht darf: überall die eigene Waffe und das Ausweichen, bei den beiden nur das Ausweichen; auf dem Trainingsplatz und draußen alles (null). Regel und Anzeige fragen dieselbe Funktion. */
export function handsAt(s: Pick<WorldState, 'run' | 'interactables'>, x: number, z: number): 'dodge' | 'weapon' | null { return s.run.phase !== 'hub' ? null : calmed(s, x, z) ? 'dodge' : drills(s, x, z) ? null : 'weapon'; }
/** So weit bleibt ein Schuss von ihnen weg, einer mit Explosion noch weiter, m */ const WIDE = 1.4, BURST = 3, /** Geschosse fliegen etwas weiter, als das Zielen reicht, m */ OVER = 1.5, /** und so nah kommt ihnen keiner, der schon fliegt oder in dessen Bahn sie laufen, m */ SHY = 0.7;
/** Träfe diese Waffe von hier einen der beiden? Zählt ihre wirkliche Fläche: Bahn, Fächer, Explosion und Woge. */
export function wouldHit(s: Pick<WorldState, 'interactables'>, x: number, z: number, d: Pick<AbilityDef, 'range' | 'aim' | 'tags' | 'hits' | 'fan'>, dir: number, aimed: number): boolean {
  const shot = d.tags.includes('ranged') && !d.hits, point = d.aim === 'point', reach = point ? Math.min(d.range, aimed) : d.range + (shot ? OVER : 0), wide = shot && !point && d.tags.includes('aoe') ? BURST : WIDE;
  for (const i of s.interactables) if (i.kind === 'cat' && i.data.cat) {
    const far = hypot(i.x - x, i.z - z), off = Math.abs(angleDiff(dir, angleTo(x, z, i.x, i.z))), past = Math.max(0, off - (d.fan ?? 0)), on = Math.max(0, Math.min(reach, far * Math.cos(past))), side = (r: number, a: number) => Math.sqrt(Math.max(0, far * far + r * r - 2 * far * r * Math.cos(a)));
    if (side(on, past) < wide || (point && side(reach, off) < BURST + 0.6)) return true;
    const at = Math.min(aimed, d.range), sx = Math.sin(dir), sz = Math.cos(dir); for (const h of d.hits ?? []) { const o = h.origin === 'aim' ? at : 0; if (shapeHits(h.shape, x + sx * o, z + sz * o, dir, i.x, i.z, 0.6)) return true; }
  }
  return false;
}
/** Geschosse vergehen, ehe sie die beiden erreichen */
export function shyShots(w: World) { if (!w.state.projectiles.length) return; for (const p of w.state.projectiles) if (!p.mem.done && w.state.interactables.some((i) => i.kind === 'cat' && i.data.cat && hypot(i.x - p.x, i.z - p.z) < SHY + p.radius)) impact(w, p, 0, false); }
