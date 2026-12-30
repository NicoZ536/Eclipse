/**
 * Weicher Netzwechsel: Wechselt eine sichtbare Figur ihre Detailstufe, stehen altes und neues Netz eine Viertelsekunde übereinander, gerastert und einander ergänzend, jeder Bildpunkt
 * gehört also immer genau einem. Das alte Netz trägt ein Zwilling am selben Skelett. Es gibt nur wenige: Wer keinen bekommt, behält sein bisheriges Netz, bis einer frei ist.
 * So kosten Zoomfahrten höchstens zwei Aufrufe mehr.
 */
import * as THREE from 'three';
import { FlatMesh, type FlatSkeleton } from './bonePalette';
import { createFigureMaterial, type FigureKit, type FigureMaterial } from './material';

export const BLEND = { time: 0.25, twins: 2, /** so lange (ms) ohne Bild, dann darf ihn ein anderer nehmen: Seine Figur wird nicht mehr bewegt */ lost: 400 };
export interface Twin { mesh: FlatMesh; mat: FigureMaterial; by: object | null; /** Fortschritt 0..1 */ t: number; at: number }
const pool: Twin[] = [];
type Shared = Record<string, THREE.IUniform>;
const engraved = (m: THREE.Material) => (m.userData.engrave ?? {}) as Shared;

/** Netz freier Zwillinge: Sie halten nichts fest */ const NONE = new THREE.BufferGeometry();
/** Dieselbe Fassung wärmt `probe` in figure.ts vor, hier entsteht im Spiel kein Programm */
function make(kit: FigureKit): Twin { const mat = createFigureMaterial(false, kit); mat.cut(true); const mesh = new FlatMesh(NONE, mat.material); mesh.visible = mesh.castShadow = false; const w = { mesh, mat, by: null, t: 0, at: 0 }; pool.push(w); return w; }
/** Zwilling für das alte Netz `g`; null = keiner frei */
export function takeTwin(by: object, g: THREE.BufferGeometry, like: THREE.SkinnedMesh, kit: FigureKit, skel: FlatSkeleton, root: THREE.Object3D): Twin | null {
  const now = performance.now(), free = pool.find((q) => !q.by || now - q.at > BLEND.lost); if (!free && pool.length >= BLEND.twins) return null; if (free && (!!free.mat.kit.rim !== !!kit.rim || !!free.mat.kit.shade !== !!kit.shade)) { /* andere Bildstufe: anderer Shader */ free.by = null; free.mesh.removeFromParent(); free.mat.material.dispose(); pool.splice(pool.indexOf(free), 1); return takeTwin(by, g, like, kit, skel, root); } const w = free ?? make(kit); w.by = by; w.t = 0; w.at = now; w.mesh.geometry = g; w.mesh.receiveShadow = like.receiveShadow; w.mesh.bindTo(skel, root, like.boundingSphere!); w.mesh.onBeforeRender = like.onBeforeRender; w.mesh.onAfterRender = like.onAfterRender; return w;
}
/** Ein Bild weiter; false, wenn das neue Netz allein steht. Zustand und Farben kommen von der Figur */
export function mixTwin(w: Twin, own: FigureMaterial, dt: number): boolean {
  w.t += dt / BLEND.time; w.at = performance.now(); if (w.t >= 1) return false; w.mat.material.userData.figure = own.material.userData.figure; // gehört gerade zu dieser Figur, siehe src/pack
   const k = Math.max(0.02, w.t * w.t * (3 - 2 * w.t)); /* nie genau 0: Steht die Zeit (Pause, Trefferstopp), bliebe sonst keines der beiden Netze übrig */ for (const n in own.u) if (n !== 'uFade') w.mat.u[n]!.value = own.u[n]!.value;
  const a = engraved(own.material), b = engraved(w.mat.material); for (const n in b) if (a[n]) b[n]!.value = a[n]!.value; own.u.uFade.value = k; w.mat.u.uFade.value = -k; /* negativ: die andere Hälfte des Rasters */ w.mesh.visible = true; return true;
}
export function freeTwin(w: Twin, by: object) { if (w.by !== by) return; w.by = null; w.mesh.visible = false; w.mesh.geometry = NONE; w.mesh.removeFromParent(); }
