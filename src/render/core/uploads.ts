/**
 * Hochladen vor dem Bild. Was Three.js erst beim Zeichnen bemerkt (Knochen, Lagen der Stapel), lüde es mitten in einem Durchgang hoch; kachelnde Grafikchips
 * müssen ihn dafür beenden und den Bildspeicher neu laden. Wer sein Teil hier anmeldet, kommt vorher dran. Ohne Aufruf bleibt es beim alten Ablauf.
 */
import type * as THREE from 'three';

export type Upload = (gl: THREE.WebGLRenderer) => void;
const jobs: Upload[] = [];
/** Für das nächste Bild anmelden; dieselbe Funktion zählt nur einmal */
export function uploadEarly(job: Upload) { if (!jobs.includes(job)) jobs.push(job); }
/** Einmal je Bild vor dem Zeichnen */
export function flushUploads(gl: THREE.WebGLRenderer) { for (const j of jobs) j(gl); jobs.length = 0; }

/** Eigene Felder des Stapels, die Three.js nicht nach außen gibt */
interface BatchTextures { _matricesTexture: THREE.Texture; _indirectTexture: THREE.Texture; _colorsTexture: THREE.Texture | null }
/** Lagen, Reihenfolge und Farben eines Stapels hochladen */
export function uploadBatch(gl: THREE.WebGLRenderer, mesh: THREE.BatchedMesh) { const t = mesh as unknown as BatchTextures; gl.initTexture(t._matricesTexture); gl.initTexture(t._indirectTexture); if (t._colorsTexture) gl.initTexture(t._colorsTexture); }
