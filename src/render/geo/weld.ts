import * as THREE from 'three';

/** Legt Punkte zusammen, die in allen Feldern gleich sind, und lässt die Liste der Dreiecke sonst, wie sie ist: dasselbe Bild mit weniger Eckpunkten. Ändert das Netz an Ort und Stelle. */
export function weldSame(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const all = Object.entries(g.attributes) as [string, THREE.BufferAttribute][], n = g.attributes.position!.count, known = new Map<string, number>(), to = new Int32Array(n), keep: number[] = [];
  for (let v = 0; v < n; v++) { let key = ''; for (const [, a] of all) for (let k = 0; k < a.itemSize; k++) key += `${a.array[v * a.itemSize + k]},`; let q = known.get(key); if (q === undefined) { known.set(key, (q = keep.length)); keep.push(v); } to[v] = q; }
  if (keep.length === n) return g;
  for (const [name, a] of all) { const k = a.itemSize, out = new (a.array.constructor as new (n: number) => THREE.TypedArray)(keep.length * k); keep.forEach((v, i) => { for (let j = 0; j < k; j++) out[i * k + j] = a.array[v * k + j]!; }); g.setAttribute(name, new THREE.BufferAttribute(out, k, a.normalized)); }
  const index = g.index!.array; for (let i = 0; i < index.length; i++) index[i] = to[index[i]!]!; return g;
}
