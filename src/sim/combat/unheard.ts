/** Überraschung in der Unterstadt: Wer einen Blinden trifft, der noch nichts gehört hat, trifft ihn doppelt so hart. `calmT` schreibt sim/world/noise, solange der Gegner ruhig ist. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';

/** So lange nach dem ersten Schreck gilt es noch, s: Schon das Ausholen ist zu hören */ const CAUGHT = 0.8; /** so viel mehr Schaden */ export const SNEAK_HIT = 1;
/** Zuschlag auf diesen Treffer, einmal je Gegner */
export function unheard(w: World, src: Actor | null, t: Actor): number {
  if (t.mem.calmT === undefined || src?.kind !== 'player') return 0; const fresh = w.state.time - t.mem.calmT < CAUGHT; t.mem.calmT = undefined; t.mem.caught = true; if (!fresh) return 0;
  w.emit({ type: 'fx', fx: 'shield_break', x: t.x, z: t.z, r: 1.4, element: 'spirit' }); /* nicht im selben Atemzug wie „Jemand hat euch gehört!“ */ if (!w.mem.sneakTold && w.state.time + 1 - (w.mem.noiseTold ?? -9) > 5) { w.mem.sneakTold = true; for (const p of w.players) w.toast(p.id, 'Er hat euch nicht gehört! Der erste Treffer aus der Stille ist doppelt so stark.', 'good'); }
  return SNEAK_HIT;
}
