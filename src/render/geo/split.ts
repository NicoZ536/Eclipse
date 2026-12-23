import * as THREE from 'three';

/** Kleiner teilt sich nicht: Jedes Stück ist ein eigener Abschnitt des Zeichenaufrufs, das muss sich lohnen */ const TRIS = 700, /** so lang (m) muss ein Stück mindestens sein, damit ein Teil davon neben dem Bild liegen kann */ LONG = 2.6;
/**
 * Zerlegt ein großes Modell quer zur längsten Kante in Stücke, die einzeln auf Sichtbarkeit geprüft werden: Hochkant ragt von einem Baum am Rand oft nur ein Ast ins Bild.
 * Jedes Dreieck kommt genau einmal vor, Ecken und Reihenfolge bleiben. Kleine Modelle kommen unverändert als einziges Stück zurück.
 */
export function splitGeometry(g: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const index = g.index!.array, p = g.attributes.position!.array, all = Array.from({ length: index.length / 3 }, (_, i) => i * 3), parts = cut(all, index, p); return parts.length < 2 ? [g] : parts.map((l) => part(g, l));
}
function cut(tris: number[], index: ArrayLike<number>, p: ArrayLike<number>): number[][] {
  if (tris.length < TRIS) return [tris]; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of tris) for (let k = 0; k < 9; k++) { const v = p[index[t + ((k / 3) | 0)]! * 3 + (k % 3)]!, a = k % 3; if (v < lo[a]!) lo[a] = v; if (v > hi[a]!) hi[a] = v; }
  const size = hi.map((v, a) => v - lo[a]!), axis = size.indexOf(Math.max(...size)); if (size[axis]! < LONG) return [tris];
  const mid = (t: number) => p[index[t]! * 3 + axis]! + p[index[t + 1]! * 3 + axis]! + p[index[t + 2]! * 3 + axis]!, half = Float64Array.from(tris, mid).sort()[tris.length >> 1]!, a: number[] = [], b: number[] = []; for (const t of tris) (mid(t) < half ? a : b).push(t);
  return a.length && b.length ? [...cut(a, index, p), ...cut(b, index, p)] : [tris];
}
/** Eigenes Netz aus einigen Dreiecken (Stellen im Index) */
function part(g: THREE.BufferGeometry, tris: number[]): THREE.BufferGeometry {
  const src = g.index!.array, to = new Map<number, number>(), index = new Uint16Array(tris.length * 3); let n = 0; for (const t of tris) for (let k = 0; k < 3; k++) { const v = src[t + k]!; let i = to.get(v); if (i === undefined) to.set(v, (i = to.size)); index[n++] = i; }
  const o = new THREE.BufferGeometry(), from = [...to.keys()]; for (const [name, at] of Object.entries(g.attributes)) { const { array, itemSize: s, normalized } = at as THREE.BufferAttribute, out = new (array.constructor as Float32ArrayConstructor)(from.length * s); from.forEach((v, i) => { for (let k = 0; k < s; k++) out[i * s + k] = array[v * s + k]!; }); o.setAttribute(name, new THREE.BufferAttribute(out, s, normalized)); }
  o.setIndex(new THREE.BufferAttribute(index, 1)); o.computeBoundingBox(); o.computeBoundingSphere(); return o;
}
