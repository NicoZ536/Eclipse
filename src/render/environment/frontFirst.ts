/**
 * Dinge mit offenem Sichtfenster tragen `discard`: Ihre verdeckten Flächen sortiert der Chip nicht vorher aus, jede Lage der Krone rechnet. Darum zeichnen sie ihre Dreiecke von vorn nach hinten,
 * dann scheitert das Hintere an der Tiefe. Die Kamera dreht sich nie, eine Reihenfolge gilt also, solange das Ding aufgeschnitten bleibt. Das Bild ist dasselbe.
 */
import * as THREE from 'three';
import { letGo, ownList, type Home } from '../geo/home';
import { stageInfo } from '../geo/stages';

const STEPS = 1024, HEADS = new Int32Array(STEPS + 1); let depth = new Float32Array(0), slot = new Uint16Array(0);
/** Ordnet die Dreiecke in `list[from, from + count)` nach der Tiefe ihrer Ecken entlang `dir` (zur Kamera, im Maß des Modells) und schreibt sie nach `out` */
export function frontFirst(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, list: ArrayLike<number>, from: number, count: number, dir: { x: number; y: number; z: number }, out: Uint16Array | Uint32Array, /** liegt zu jeder Nummer dazu, siehe `Home` */ base = 0) {
  const n = count / 3, { x: ux, y: uy, z: uz } = dir, flat = (p as THREE.BufferAttribute).isBufferAttribute && !p.normalized && p.itemSize === 3 ? p.array : null; if (depth.length < n) { depth = new Float32Array(n); slot = new Uint16Array(n); } let lo = Infinity, hi = -Infinity;
  for (let t = 0; t < n; t++) { let d = 0; for (let k = 0; k < 3; k++) { const v = list[from + t * 3 + k]!; d += flat ? flat[v * 3]! * ux + flat[v * 3 + 1]! * uy + flat[v * 3 + 2]! * uz : p.getX(v) * ux + p.getY(v) * uy + p.getZ(v) * uz; } depth[t] = d; if (d < lo) lo = d; if (d > hi) hi = d; }
  const scale = hi > lo ? (STEPS - 1) / (hi - lo) : 0; HEADS.fill(0); for (let t = 0; t < n; t++) HEADS[(slot[t] = ((hi - depth[t]!) * scale) | 0) + 1]!++; for (let s = 0; s < STEPS; s++) HEADS[s + 1]! += HEADS[s]!;
  for (let t = 0; t < n; t++) { const at = from + HEADS[slot[t]!]!++ * 3, f = from + t * 3; out[at] = list[f]! + base; out[at + 1] = list[f + 1]! + base; out[at + 2] = list[f + 2]! + base; }
}

interface Front<T> { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; of: T | null; /** für `of` geordnet */ done: boolean; home?: Home }
/** So viele Dreiecke ordnet ein Bild, bevor das nächste Ding bis zum nächsten wartet. Bis dahin zeichnet es in der Folge des Modells: dasselbe Bild, nur ohne den Gewinn. Gehen im Wald mehrere Fenster zugleich auf, hielte alles auf einmal das Bild an */ const SORT = 1500;
/** Geordnete Fassungen der Modelle, die gerade oder zuletzt aufgeschnitten waren: je Modell so viele, wie es zugleich vorkam. Sie teilen sich die Punkte mit dem Modell. */
export class Fronts<T extends { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; home?: Home }> {
  private all = new Map<THREE.BufferGeometry, Front<T>[]>(); private dir = new THREE.Vector3(); /** so viele Dreiecke dürfen in diesem Bild noch geordnet werden */ private left = Infinity;
  /** Vor den Dingen eines Bilds */ begin() { this.left = SORT; }
  /** Fassung für `i`, von `cam` aus geordnet; `busy` = Dinge, deren Fassung gerade gezeichnet wird */
  of(i: T, busy: readonly T[], cam: THREE.Camera): THREE.BufferGeometry {
    const g = i.geo, from = g.index; if (!from) return g; let l = this.all.get(g); if (!l) this.all.set(g, (l = [])); let f = l.find((q) => q.of === i);
    if (!f) {
      f = l.find((q) => !busy.includes(q.of!) && q.home === i.home); if (!f) { const { geo, index } = ownList(g, i.home, from.count); l.push((f = { geo, index, of: null, done: false, home: i.home })); }
      f.of = i; f.done = false; if (this.left <= 0) { const to = f.index.array, base = i.home?.first ?? 0, a = from.array; if (base) for (let k = 0; k < a.length; k++) to[k] = a[k]! + base; else to.set(a); f.index.needsUpdate = true; }
    }
    if (f.done || this.left <= 0) return f.geo; f.done = true; this.left -= from.count / 3;
    // Blickrichtung ins Maß des Modells: für die Reihenfolge genügt das Skalarprodukt mit den Achsen
    const e = i.matrix.elements, { x, y, z } = cam.getWorldDirection(this.dir).negate(), dir = { x: e[0]! * x + e[1]! * y + e[2]! * z, y: e[4]! * x + e[5]! * y + e[6]! * z, z: e[8]! * x + e[9]! * y + e[10]! * z }, s = stageInfo(g), p = g.attributes.position!, out = f.index.array as Uint16Array | Uint32Array, base = i.home?.first ?? 0;
    if (s) for (let q = 0; q < 3; q++) { frontFirst(p, from.array, s.from[q]!, s.count[q]!, dir, out, base); frontFirst(p, from.array, s.from[q]! + s.count[q]!, s.under[q]!, dir, out, base); } else frontFirst(p, from.array, 0, from.count, dir, out, base);
    f.index.needsUpdate = true; return f.geo;
  }
  /** Karte zu Ende: samt den Punkten, die sonst nur das Modell freigäbe, falls es selbst nie gezeichnet wurde. Die eines Stapels gehören ihm */
  dispose() { for (const l of this.all.values()) for (const f of l) { if (f.home) letGo(f.geo); f.geo.dispose(); } this.all.clear(); }
}
