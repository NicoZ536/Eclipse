/**
 * Dinge mit offenem Sichtfenster tragen `discard`: Ihre verdeckten Flächen sortiert der Chip nicht vorher aus, jede Lage der Krone rechnet. Darum zeichnen sie ihre Dreiecke von vorn nach hinten,
 * dann scheitert das Hintere an der Tiefe. Die Kamera dreht sich nie, eine Reihenfolge gilt also, solange das Ding aufgeschnitten bleibt. Das Bild ist dasselbe.
 */
import * as THREE from 'three';
import { stageInfo } from '../geo/stages';

const STEPS = 1024, HEADS = new Int32Array(STEPS + 1); let depth = new Float32Array(0), slot = new Uint16Array(0);
/** Ordnet die Dreiecke in `list[from, from + count)` nach der Tiefe ihrer Ecken entlang `dir` (zur Kamera, im Maß des Modells) und schreibt sie nach `out` */
export function frontFirst(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, list: ArrayLike<number>, from: number, count: number, dir: { x: number; y: number; z: number }, out: Uint16Array | Uint32Array) {
  const n = count / 3; if (depth.length < n) { depth = new Float32Array(n); slot = new Uint16Array(n); } let lo = Infinity, hi = -Infinity;
  for (let t = 0; t < n; t++) { let d = 0; for (let k = 0; k < 3; k++) { const v = list[from + t * 3 + k]!; d += p.getX(v) * dir.x + p.getY(v) * dir.y + p.getZ(v) * dir.z; } depth[t] = d; if (d < lo) lo = d; if (d > hi) hi = d; }
  const scale = hi > lo ? (STEPS - 1) / (hi - lo) : 0; HEADS.fill(0); for (let t = 0; t < n; t++) HEADS[(slot[t] = ((hi - depth[t]!) * scale) | 0) + 1]!++; for (let s = 0; s < STEPS; s++) HEADS[s + 1]! += HEADS[s]!;
  for (let t = 0; t < n; t++) { const at = from + HEADS[slot[t]!]!++ * 3, f = from + t * 3; out[at] = list[f]!; out[at + 1] = list[f + 1]!; out[at + 2] = list[f + 2]!; }
}

interface Front<T> { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; of: T | null }
/** Geordnete Fassungen der Modelle, die gerade oder zuletzt aufgeschnitten waren: je Modell so viele, wie es zugleich vorkam. Sie teilen sich die Punkte mit dem Modell. */
export class Fronts<T extends { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  private all = new Map<THREE.BufferGeometry, Front<T>[]>(); private dir = new THREE.Vector3();
  /** Fassung für `i`, von `cam` aus geordnet; `busy` = Dinge, deren Fassung gerade gezeichnet wird */
  of(i: T, busy: readonly T[], cam: THREE.Camera): THREE.BufferGeometry {
    const g = i.geo, from = g.index; if (!from) return g; let l = this.all.get(g); if (!l) this.all.set(g, (l = [])); const had = l.find((f) => f.of === i); if (had) return had.geo;
    let f = l.find((q) => !busy.includes(q.of!)); if (!f) { const geo = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(from.array.slice(), 1).setUsage(THREE.DynamicDrawUsage); for (const [n, a] of Object.entries(g.attributes)) geo.setAttribute(n, a); geo.setIndex(index); geo.boundingBox = g.boundingBox; geo.boundingSphere = g.boundingSphere; geo.userData = g.userData; l.push((f = { geo, index, of: null })); }
    // Blickrichtung ins Maß des Modells: für die Reihenfolge genügt das Skalarprodukt mit den Achsen
    const e = i.matrix.elements, { x, y, z } = cam.getWorldDirection(this.dir).negate(), dir = { x: e[0]! * x + e[1]! * y + e[2]! * z, y: e[4]! * x + e[5]! * y + e[6]! * z, z: e[8]! * x + e[9]! * y + e[10]! * z }, s = stageInfo(g), p = g.attributes.position!, out = f.index.array as Uint16Array | Uint32Array;
    f.of = i; if (s) for (let q = 0; q < 3; q++) { frontFirst(p, from.array, s.from[q]!, s.count[q]!, dir, out); frontFirst(p, from.array, s.from[q]! + s.count[q]!, s.under[q]!, dir, out); } else frontFirst(p, from.array, 0, from.count, dir, out);
    f.index.needsUpdate = true; return f.geo;
  }
  /** Karte zu Ende: samt den Punkten, die sonst nur das Modell freigäbe, falls es selbst nie gezeichnet wurde */
  dispose() { for (const l of this.all.values()) for (const f of l) f.geo.dispose(); this.all.clear(); }
}
