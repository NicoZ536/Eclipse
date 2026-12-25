/** Nahaufnahme beim Streicheln: Die Kamera sagt, wie weit sie unten ist und wohin sie sieht. Ringe blenden aus, und wer davor stünde, tritt so lange aus dem Bild. */
import type { Actor } from '../contracts/sim';

export const closeUp = { /** 0..1 */ k: 0, /** Motiv am Boden */ x: 0, z: 0, /** Richtung vom Motiv zur Kamera */ dx: 0, dz: 1, /** wer streichelt */ me: 0 };
/** Deckkraft einer Figur: 0, wenn sie zwischen Kamera und Motiv steht */
export function clearOf(a: Actor): number {
  if (closeUp.k <= 0 || a.team !== 'heroes' || a.id === closeUp.me || a.id <= 0) return 1; const x = a.x - closeUp.x, z = a.z - closeUp.z, to = x * closeUp.dx + z * closeUp.dz, off = Math.abs(x * closeUp.dz - z * closeUp.dx);
  return to < -0.9 || to > 12 || off > 2.6 ? 1 : Math.max(0, 1 - closeUp.k * 2);
}
