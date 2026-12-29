import * as THREE from 'three';
import { even } from '../core/context';
import { finishSteps, type Steps } from '../figures/core/tables';

/** Netz einer Kachel; `cast` = wirft Schatten, `split` = in so viele Felder je Kante wird sie für die Sichtprüfung geteilt (Netz und Ecken bleiben, wie sie sind) */
export interface Tile { attrs: Record<string, THREE.BufferAttribute>; index: ArrayLike<number>; cast?: boolean; split?: number }
/** Dreiecke einer Kachel oder eines ihrer Felder im gemeinsamen Netz samt Hüllkugel */
interface Piece { list: Uint32Array; x: number; y: number; z: number; r: number }
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), P = new THREE.Vector3(), C = new THREE.Vector3(), BOX = new THREE.Box3();
/** Dreiecke nach dem Feld sortiert, in dem ihre Mitte liegt */
function fields({ attrs: { position: p }, index, split: k = 1 }: Tile): number[][] {
  if (k < 2) return [Array.from(index)]; BOX.setFromBufferAttribute(p as THREE.BufferAttribute); const { min, max } = BOX, out: number[][] = Array.from({ length: k * k }, () => []), slot = (v: number, a: number, b: number) => Math.min(k - 1, Math.floor(((v - a) / (b - a)) * k));
  for (let i = 0; i < index.length; i += 3) { const a = index[i]!, b = index[i + 1]!, c = index[i + 2]!, x = (p!.getX(a) + p!.getX(b) + p!.getX(c)) / 3, z = (p!.getZ(a) + p!.getZ(b) + p!.getZ(c)) / 3; out[slot(z, min.z, max.z) * k + slot(x, min.x, max.x)]!.push(a, b, c); }
  return out.filter((l) => l.length);
}

/**
 * Ruhende Flächen in Kacheln (Gelände, Wasser, Abgrund) als ein einziges Netz: ein Zeichenaufruf statt eines je Kachel, und Three.js muss nicht in
 * jedem Bild Hunderte Netze nachrechnen und prüfen. Welche Kacheln im Bild liegen, steht allein in der Dreiecksliste; sie wird nur neu gefüllt, wenn
 * eine hinzukommt oder wegfällt. Bis zur ersten Prüfung sind alle dabei, damit Vorwärmen und Einzelbilder nichts vermissen.
 */
export class TileSheet {
  readonly mesh: THREE.Mesh; private seen: Uint8Array; private last = new Float64Array(16); /** Hüllkugeln am Stück: Bei laufender Kamera prüft jedes Bild alle */ private balls: Float64Array; /** Beginn jedes Felds in der Dreiecksliste, wie sie zuletzt geschrieben wurde */ private starts: Uint32Array;
  private constructor(attrs: THREE.BufferGeometry['attributes'], private pieces: Piece[], mat: THREE.Material) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a);
    const n = pieces.reduce((s, p) => s + p.list.length, 0), index = new THREE.BufferAttribute(attrs.position!.count > 65535 ? new Uint32Array(n) : new Uint16Array(even(n)), 1); index.setUsage(THREE.DynamicDrawUsage); g.setIndex(index); g.boundingSphere = new THREE.Sphere();
    this.balls = Float64Array.from(pieces.flatMap((p) => [p.x, p.y, p.z, p.r])); this.starts = new Uint32Array(pieces.length); this.seen = new Uint8Array(pieces.length).fill(1); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false; this.fill(0);
  }
  /** Kacheln zusammenlegen; mit `castMat` entsteht ein zweites Blatt über denselben Eckpunkten, das nur die Schattenwerfer enthält */
  static join(tiles: readonly Tile[], mat: THREE.Material, castMat?: THREE.Material) { return finishSteps(TileSheet.joining(tiles, mat, castMat)); }
  /** Dasselbe Kachel für Kachel */
  static *joining(tiles: readonly Tile[], mat: THREE.Material, castMat?: THREE.Material): Steps<{ sheet: TileSheet; casts: TileSheet | null } | null> {
    const first = tiles[0]; if (!first) return null; const nv = tiles.reduce((s, t) => s + t.attrs.position!.count, 0), attrs: Record<string, THREE.BufferAttribute> = {};
    for (const [k, a] of Object.entries(first.attrs)) { const all = new (a.array.constructor as Float32ArrayConstructor)(nv * a.itemSize); let o = 0; for (const t of tiles) { const { array } = t.attrs[k]!; all.set(array, o); o += array.length; } attrs[k] = new THREE.BufferAttribute(all, a.itemSize, a.normalized); }
    let v = 0; const pieces: Piece[] = [], cast: Piece[] = [];
    for (const t of tiles) { const from = v, p = t.attrs.position as THREE.BufferAttribute; v += p.count; for (const list of fields(t)) { BOX.makeEmpty(); for (const i of list) BOX.expandByPoint(P.fromBufferAttribute(p, i)); BOX.getCenter(C); let r = 0; for (const i of list) r = Math.max(r, P.fromBufferAttribute(p, i).distanceTo(C)); const q = { list: Uint32Array.from(list, (i) => i + from), x: C.x, y: C.y, z: C.z, r: r + 0.05 }; pieces.push(q); if (t.cast) cast.push(q); } yield; }
    return { sheet: new TileSheet(attrs, pieces, mat), casts: castMat && cast.length ? new TileSheet(attrs, cast, castMat) : null };
  }
  /** Dreiecksliste ab Feld `first` neu schreiben. Die Reihenfolge bleibt immer dieselbe, davor hat sich also nichts verschoben */
  private fill(first: number) {
    const { pieces, seen, starts } = this, { geometry } = this.mesh, index = geometry.index!, all = index.array as Uint32Array, from = starts[first]!; let n = from; for (let i = first; i < pieces.length; i++) { starts[i] = n; if (seen[i]) { const { list } = pieces[i]!; all.set(list, n); n += list.length; } }
    // Was noch auf das Hochladen wartet (das Netz war verborgen), bleibt angemeldet
    let low = from; for (const r of index.updateRanges) low = Math.min(low, r.start); index.clearUpdateRanges(); if (n > low) { index.addUpdateRange(low, n - low); index.needsUpdate = true; } geometry.setDrawRange(0, n); this.mesh.visible = n > 0;
  }
  /** Nur Kacheln zeichnen, deren Hüllkugel die Bedingung erfüllt */
  pick(hit: (p: Readonly<Piece>) => boolean) { const { pieces, seen } = this; let first = -1; for (let i = 0; i < pieces.length; i++) { const on = hit(pieces[i]!) ? 1 : 0; if (on !== seen[i]) { seen[i] = on; if (first < 0) first = i; } } if (first >= 0) this.fill(first); }
  /** Kacheln im Bild dieser Kamera; arbeitet nur, wenn sie sich bewegt hat */
  look(cam: THREE.Camera) {
    const m = PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, { last } = this; let same = true; for (let i = 0; i < 16; i++) if (last[i] !== m[i]) { last[i] = m[i]!; same = false; } if (same) return;
    const { planes } = FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth); const { balls, seen } = this; let first = -1;
    for (let i = 0, o = 0; i < seen.length; i++, o += 4) { const x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = -balls[o + 3]!; let on = 1; for (let k = 0; k < 6; k++) { const p = planes[k]!, n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) { on = 0; break; } } if (on !== seen[i]) { seen[i] = on; if (first < 0) first = i; } } if (first >= 0) this.fill(first);
  }
  dispose() { this.mesh.geometry.dispose(); }
}
