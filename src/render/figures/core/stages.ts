/**
 * Detailstufen nach der Größe im Bild. Maß ist, wie viele Bildpunkte (Punkte des Bildschirms, nicht der Grafikkarte) ein Modellmeter gerade einnimmt:
 * Ein Netz genügt, solange sein Raster dort höchstens so groß erscheint, dass das Auge die Vereinfachung nicht sieht. Darum gilt dieselbe Regel am Telefon hoch und quer,
 * am Rechner, für Bosse mit doppeltem Maßstab und für eine Kamera, die heran- oder wegfährt.
 */
import * as THREE from 'three';
import { engraveUniforms } from '../../style/engraving';

/** So groß (Bildpunkte) darf eine Rasterzelle erscheinen: im gröberen Netz, das ein feineres ersetzt, und im feinen, bevor das volle nötig wird */
export const CELL_FAR = 3.4, CELL_NEAR = 5.5;
/** Im Gedränge, jenseits der nächsten Gegner, darf das Raster so viel gröber erscheinen */
export const CROWDED = 1.5;
/** Spielraum gegen Hin und Her an der Grenze: Ein Wechsel zum feineren Netz braucht so viel mehr Größe als der zum gröberen */
export const SLACK = 1.1;

/** Grenzen eines Modells in Bildpunkten je Modellmeter: darunter genügt `far`, darüber braucht es `full` */
export interface StageLimits { far: number; full: number }
export const limitsFor = (near: number, far: number): StageLimits => ({ far: CELL_FAR / far, full: CELL_NEAR / near });

/** 0 = voll, 1 = Spielansicht, 2 = fern */
export type Stage = 0 | 1 | 2;
/** Stufe zur Größe `size` (Bildpunkte je Modellmeter); `cur` ist die bisherige und gewinnt innerhalb des Spielraums. */
export function pickStage(cur: Stage, size: number, l: StageLimits, crowded = false): Stage {
  const far = l.far * (crowded ? CROWDED : 1); if (size < (cur === 2 ? far * SLACK : far)) return 2;
  return size > (cur === 0 ? l.full : l.full * SLACK) ? 0 : 1;
}

// Kamera des letzten Bildes; jede Figur meldet sie beim Zeichnen, alle lesen sie beim nächsten Bewegen
const eye = new THREE.Vector3(), ahead = new THREE.Vector3(); let zoom = 0, flat = false;
export function seeFrom(cam: THREE.Camera) {
  const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements; eye.set(e[12]!, e[13]!, e[14]!); ahead.set(-e[8]!, -e[9]!, -e[10]!).normalize(); flat = p[15] === 1;
  zoom = (p[5]! * engraveUniforms.uResolution.value.y * 0.5) / Math.max(1, engraveUniforms.uOutlinePx.value / 1.25); // geteilt durch das Pixelverhältnis, siehe Renderer.resize
}
/** Bildpunkte je Modellmeter einer Figur an `p` mit Maßstab `scale`; 0, solange noch nichts gezeichnet wurde. Hinter der Kamera zählt der Abstand 1 m. */
export function sizeAt(p: THREE.Vector3, scale: number): number { return zoom ? (zoom * scale) / (flat ? 1 : Math.max(1, (p.x - eye.x) * ahead.x + (p.y - eye.y) * ahead.y + (p.z - eye.z) * ahead.z)) : 0; }
/** Vergisst die Kamera (Tests) */
export const forgetView = () => { zoom = 0; };
