import * as THREE from 'three';

/**
 * Ein leerer Punkt im Attributformat von `Geo.build` (dazu `uv` und `aC` der Effektflächen), zum Vorwärmen von Weltmaterialien. Safari baut den Zeichenzustand eines
 * Programms je Attributformat neu: Mit anderem Format vorgewärmt, stockt das erste echte Zeichnen trotzdem.
 * Was die Welt zeigt, trägt dazu die Felder der Detailstufen (`aMid`, `aFar`, siehe stages.ts): Dafür steht `STAGED`. Nachmessen: `node e2e/umlauf.mjs --shader`.
 */
const LAYOUT: Record<string, () => THREE.BufferAttribute> = {
  normal: () => new THREE.BufferAttribute(new Int8Array(4), 4, true), aCol: () => new THREE.BufferAttribute(new Uint8Array(4), 4, true), aMat: () => new THREE.BufferAttribute(new Uint8Array(4), 4, true), aMove: () => new THREE.BufferAttribute(new Uint8Array(4), 4, true),
  aUv: () => new THREE.BufferAttribute(new Int16Array(2), 2, true), aMid: () => new THREE.BufferAttribute(new Int16Array(4), 4), aFar: () => new THREE.BufferAttribute(new Int8Array([0, 0, 0, 1]), 4), uv: () => new THREE.BufferAttribute(new Float32Array(2), 2), aC: () => new THREE.BufferAttribute(new Float32Array(4), 4),
};
/** Felder eines Modells, wie `Geo.build` es liefert */ const RAW = ['position', 'normal', 'aCol', 'aMat', 'aMove', 'aUv'];
/** … und mit Detailstufen, wie `propStages` es liefert */ export const STAGED: readonly string[] = [...RAW, 'aMid', 'aFar'];
export function primerGeometry(names: readonly string[] = RAW): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, LAYOUT[n]?.() ?? new THREE.BufferAttribute(new Float32Array(3), 3));
  g.boundingSphere = new THREE.Sphere(); return g;
}
