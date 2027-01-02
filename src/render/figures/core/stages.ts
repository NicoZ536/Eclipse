/**
 * Detailstufen nach der Größe im Bild. Maß ist, wie viele Bildpunkte (Punkte des Bildschirms, nicht der Grafikkarte) ein Modellmeter gerade einnimmt:
 * Ein Netz genügt, solange sein Raster dort höchstens so groß erscheint, dass das Auge die Vereinfachung nicht sieht. Darum gilt dieselbe Regel am Telefon hoch und quer,
 * am Rechner, für Bosse mit doppeltem Maßstab und für eine Kamera, die heran- oder wegfährt.
 */
import type * as THREE from 'three';
import { ViewSize } from '../../core/size';

/** So groß (Bildpunkte) darf eine Rasterzelle erscheinen: im gröberen Netz, das ein feineres ersetzt, und im feinen, bevor das volle nötig wird */
export const CELL_FAR = 3.4, CELL_NEAR = 5.5;
/** Für diese Dichte gilt `CELL_NEAR` */ const DENSE = 1.25;
/** Im Gedränge, jenseits der nächsten Gegner, darf das Raster so viel gröber erscheinen */
export const CROWDED = 1.5;
/** Spielraum gegen Hin und Her an der Grenze: Ein Wechsel zum feineren Netz braucht so viel mehr Größe als der zum gröberen */
export const SLACK = 1.1;

/** Grenzen eines Modells in Bildpunkten je Modellmeter: darunter genügt `far`, darüber braucht es `full` */
export interface StageLimits { far: number; full: number }
export const limitsFor = (near: number, far: number): StageLimits => ({ far: CELL_FAR / far, full: CELL_NEAR / near });

/** Rasterweiten der Geister: nahes Netz und `mist` */ export const GHOST = { near: 0.055, far: 0.096 };

/** 0 = voll, 1 = Spielansicht, 2 = fern */
export type Stage = 0 | 1 | 2;
/** Vergleichsbilder (dev/figurenwechsel.mjs): alle Figuren in dieser Stufe */ export const fixed: { stage: Stage | null } = { stage: null };
/** Stufe zur Größe `size` (Bildpunkte je Modellmeter); `cur` ist die bisherige und gewinnt innerhalb des Spielraums. `dense`: Punkte der Grafikkarte je Bildpunkt; auf dichten Bildschirmen fallen Ecken früher auf, das volle Netz kommt darum eher. */
export function pickStage(cur: Stage, size: number, l: StageLimits, crowded = false, dense = 1): Stage {
  if (fixed.stage !== null) return fixed.stage;
  const far = l.far * (crowded ? CROWDED : 1); if (size < (cur === 2 ? far * SLACK : far)) return 2;
  const full = l.full / Math.max(1, dense / DENSE); return size > (cur === 0 ? full : full * SLACK) ? 0 : 1;
}

// Kamera des letzten Bildes; jede Figur meldet sie beim Zeichnen, alle lesen sie beim nächsten Bewegen
/** Blick auf die Figuren */ export const figureView = new ViewSize(); const view = figureView; export const seeFrom = (cam: THREE.Camera) => view.see(cam);
/** Bildpunkte je Modellmeter einer Figur an `p` mit Maßstab `scale`; 0, solange noch nichts gezeichnet wurde. Hinter der Kamera zählt der Abstand 1 m. */
export const sizeAt = (p: THREE.Vector3, scale: number): number => view.at(p.x, p.y, p.z) * scale;
/** Vergisst die Kamera (Tests) */
export const forgetView = () => view.forget();
