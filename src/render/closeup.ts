/** Nahaufnahme beim Streicheln, im Gespräch und beim Lesen des Holzschilds: Die Kamera sagt, wie weit sie unten ist und wohin sie sieht. Ringe blenden aus, und wer davor stünde, tritt so lange aus dem Bild. */
import type { Actor } from '../contracts/sim';

export const closeUp = { /** 0..1 */ k: 0, /** Motiv am Boden */ x: 0, z: 0, /** Richtung vom Motiv zur Kamera */ dx: 0, dz: 1, /** wer streichelt */ me: 0, /** 0..1: am Holzschild */ read: 0, /** 0..1: im Gespräch */ talk: 0, /** … mit welcher Figur, 0 = keinem Akteur */ guest: 0, /** Nummer des abgenommenen Abzugs, dessen Stelle am Schild leer bleibt; -1 = alle hängen */ print: -1 };
/** Deckkraft einer Figur: 0, wenn sie zwischen Kamera und Motiv steht */
export function clearOf(a: Actor): number {
  if (closeUp.read > 0) { const x = a.x - closeUp.x, z = a.z - closeUp.z, to = x * closeUp.dx + z * closeUp.dz; return a.id <= 0 || a.team !== 'heroes' || to < 0.05 || to > 12 || Math.abs(x * closeUp.dz - z * closeUp.dx) > 1.05 ? 1 : Math.max(0, 1 - closeUp.read * 2.6); } // dort steht der Leser selbst im Weg, die Kater (ohne Nummer) sollen ja davor sitzen
  if (closeUp.talk > 0) { const x = a.x - closeUp.x, z = a.z - closeUp.z, to = x * closeUp.dx + z * closeUp.dz; return a.id <= 0 || a.id === closeUp.guest || to < 0.3 || to > 6 || Math.abs(x * closeUp.dz - z * closeUp.dx) > 0.62 ? 1 : Math.max(0, 1 - closeUp.talk * 2); } // auch der eigene Held, falls er davor steht
  if (closeUp.k <= 0 || a.team !== 'heroes' || a.id === closeUp.me || a.id <= 0) return 1; const x = a.x - closeUp.x, z = a.z - closeUp.z, to = x * closeUp.dx + z * closeUp.dz, off = Math.abs(x * closeUp.dz - z * closeUp.dx);
  return to < -0.9 || to > 12 || off > 2.6 ? 1 : Math.max(0, 1 - closeUp.k * 2);
}
