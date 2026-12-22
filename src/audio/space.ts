import type { Point } from './desk';
/** Räumliches Hören: wie laut, wie dumpf, wie hallig und aus welcher Richtung etwas in `d` Metern klingt. docs/SOUNDDESIGN.md, 6. */
export const RANGE = 34, FAR_RANGE = 60;
/** bis hier voll laut */ const NEAR = 4; const PER_DOUBLE = 4.5; /** die letzten Meter blenden ganz aus */ const EDGE = 6;
export const dbToGain = (db: number) => 10 ** (db / 20);

export function distanceGain(d: number, range = RANGE): number {
  if (d >= range) return 0; const db = d > NEAR ? -PER_DOUBLE * Math.log2(d / NEAR) : 0; return dbToGain(db) * Math.min(1, (range - d) / EDGE);
}
const AIR: [d: number, hz: number][] = [[4, 18000], [12, 9000], [25, 4000], [40, 2000]];
/** Luft schluckt Höhen: Grenzfrequenz des Tiefpasses */
export function airHz(d: number): number {
  if (d <= AIR[0]![0]) return AIR[0]![1];
  for (let i = 1; i < AIR.length; i++) { const [d0, f0] = AIR[i - 1]!, [d1, f1] = AIR[i]!; if (d <= d1) return f0 * (f1 / f0) ** (Math.log(d / d0) / Math.log(d1 / d0)); }
  return AIR.at(-1)![1];
}
/** Der Raum bleibt laut, wenn die Quelle sich entfernt: Zuschlag auf den Hallzubringer in dB */
export const wetBoost = (d: number) => (d > 6 ? 6 * Math.log2(d / 6) : 0);
/** Lautsprecher am Handy liegen dicht beieinander; mehr als ±0,7 klingt abgerissen. */ const PAN = 0.7;
export function panOf(at: Point, ear: Point, yaw: number): number { const dx = at.x - ear.x, dz = at.z - ear.z; return Math.max(-PAN, Math.min(PAN, (Math.sin(yaw) * dz - Math.cos(yaw) * dx) / 16)); }
