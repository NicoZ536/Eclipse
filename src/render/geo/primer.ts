import * as THREE from 'three';

/**
 * Ein leerer Punkt im Attributformat von `Geo.build` (dazu `uv` und `aC` der Effektflächen), zum Vorwärmen von Weltmaterialien. Safari baut den Zeichenzustand eines
 * Programms je Attributformat neu: Mit anderem Format vorgewärmt, stockt das erste echte Zeichnen trotzdem.
 */
export function primerGeometry(names: readonly string[] = ['position', 'normal', 'aCol', 'aMat', 'aMove', 'aUv']): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, n === 'normal' ? new THREE.BufferAttribute(new Int8Array(4), 4, true) : n === 'aCol' || n === 'aMat' || n === 'aMove' ? new THREE.BufferAttribute(new Uint8Array(4), 4, true) : n === 'aUv' ? new THREE.BufferAttribute(new Int16Array(2), 2, true) : new THREE.BufferAttribute(new Float32Array(n === 'aC' ? 4 : n === 'uv' ? 2 : 3), n === 'aC' ? 4 : n === 'uv' ? 2 : 3));
  g.boundingSphere = new THREE.Sphere(); return g;
}
