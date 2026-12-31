/** Ein Netz zwischen Helfer und Hauptfaden verschicken: nur Felder, Grenzen und Namen, kein Three.js-Objekt. */
import * as THREE from 'three';
import { stageInfo, type StageInfo } from './stages';
import { geoTables, type Tables } from './tables';

export interface PackedGeometry { at: [name: string, array: THREE.TypedArray, size: number, normalized: boolean][]; index: Uint16Array | Uint32Array; box: number[]; ball: number[]; tables?: Tables; /** Detailstufen (geo/stages.ts) */ stages?: StageInfo }

export function pack(g: THREE.BufferGeometry): PackedGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); const { min, max } = g.boundingBox!, s = g.boundingSphere!;
  return { at: Object.entries(g.attributes).map(([n, a]) => [n, (a as THREE.BufferAttribute).array, a.itemSize, a.normalized]), index: g.index!.array as Uint16Array, box: [min.x, min.y, min.z, max.x, max.y, max.z], ball: [s.center.x, s.center.y, s.center.z, s.radius], tables: geoTables.get(g), ...(stageInfo(g) ? { stages: stageInfo(g) } : {}) };
}
export function unpack(p: PackedGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [n, a, size, norm] of p.at) g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); g.setIndex(new THREE.BufferAttribute(p.index, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(p.box, 0), new THREE.Vector3().fromArray(p.box, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(p.ball), p.ball[3]); if (p.tables) geoTables.set(g, p.tables); if (p.stages) { g.userData.stages = p.stages; g.setDrawRange(0, p.stages.count[0]! + p.stages.under[0]!); } return g;
}
/** Die Puffer eines verpackten Netzes, zum Übergeben statt Kopieren */
export const buffersOf = (g: PackedGeometry): ArrayBuffer[] => [g.index.buffer as ArrayBuffer, ...g.at.map((a) => a[1].buffer as ArrayBuffer)];
