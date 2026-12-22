import * as THREE from 'three';

/** Netz einer Kachel; `cast` = wirft Schatten */
export interface Tile { attrs: Record<string, THREE.BufferAttribute>; index: ArrayLike<number>; cast?: boolean }
/** Dreiecke einer Kachel im gemeinsamen Netz samt Hüllkugel */
interface Piece { list: Uint32Array; x: number; y: number; z: number; r: number }
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), P = new THREE.Vector3(), C = new THREE.Vector3(), BOX = new THREE.Box3();

/**
 * Ruhende Flächen in Kacheln (Gelände, Wasser, Abgrund) als ein einziges Netz: ein Zeichenaufruf statt eines je Kachel, und Three.js muss nicht in
 * jedem Bild Hunderte Netze nachrechnen und prüfen. Welche Kacheln im Bild liegen, steht allein in der Dreiecksliste; sie wird nur neu gefüllt, wenn
 * eine hinzukommt oder wegfällt. Bis zur ersten Prüfung sind alle dabei, damit Vorwärmen und Einzelbilder nichts vermissen.
 */
export class TileSheet {
  readonly mesh: THREE.Mesh; private seen: Uint8Array; private last = new Float64Array(16);
  private constructor(attrs: THREE.BufferGeometry['attributes'], private pieces: Piece[], mat: THREE.Material) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a);
    const n = pieces.reduce((s, p) => s + p.list.length, 0), index = new THREE.BufferAttribute(attrs.position!.count > 65535 ? new Uint32Array(n) : new Uint16Array(n), 1); index.setUsage(THREE.DynamicDrawUsage); g.setIndex(index); g.boundingSphere = new THREE.Sphere();
    this.seen = new Uint8Array(pieces.length).fill(1); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false; this.fill();
  }
  /** Kacheln zusammenlegen; mit `castMat` entsteht ein zweites Blatt über denselben Eckpunkten, das nur die Schattenwerfer enthält */
  static join(tiles: readonly Tile[], mat: THREE.Material, castMat?: THREE.Material): { sheet: TileSheet; casts: TileSheet | null } | null {
    const first = tiles[0]; if (!first) return null; const nv = tiles.reduce((s, t) => s + t.attrs.position!.count, 0), attrs: Record<string, THREE.BufferAttribute> = {};
    for (const [k, a] of Object.entries(first.attrs)) { const all = new (a.array.constructor as Float32ArrayConstructor)(nv * a.itemSize); let o = 0; for (const t of tiles) { const { array } = t.attrs[k]!; all.set(array, o); o += array.length; } attrs[k] = new THREE.BufferAttribute(all, a.itemSize, a.normalized); }
    let v = 0; const pieces = tiles.map((t): Piece => { const from = v, p = t.attrs.position as THREE.BufferAttribute; v += p.count; BOX.setFromBufferAttribute(p).getCenter(C); let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, P.fromBufferAttribute(p, i).distanceTo(C)); return { list: Uint32Array.from(t.index, (i) => i + from), x: C.x, y: C.y, z: C.z, r: r + 0.05 }; });
    const cast = pieces.filter((_, i) => tiles[i]!.cast); return { sheet: new TileSheet(attrs, pieces, mat), casts: castMat && cast.length ? new TileSheet(attrs, cast, castMat) : null };
  }
  private fill() {
    const { geometry } = this.mesh, index = geometry.index!, all = index.array as Uint32Array; let n = 0; this.pieces.forEach((p, i) => { if (this.seen[i]) { all.set(p.list, n); n += p.list.length; } });
    index.clearUpdateRanges(); if (n) { index.addUpdateRange(0, n); index.needsUpdate = true; } geometry.setDrawRange(0, n); this.mesh.visible = n > 0;
  }
  /** Nur Kacheln zeichnen, deren Hüllkugel die Bedingung erfüllt */
  pick(hit: (p: Readonly<Piece>) => boolean) { let changed = false; this.pieces.forEach((p, i) => { const on = hit(p) ? 1 : 0; if (on !== this.seen[i]) { this.seen[i] = on; changed = true; } }); if (changed) this.fill(); }
  /** Kacheln im Bild dieser Kamera; arbeitet nur, wenn sie sich bewegt hat */
  look(cam: THREE.Camera) {
    const m = PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, { last } = this; let same = true; for (let i = 0; i < 16; i++) if (last[i] !== m[i]) { last[i] = m[i]!; same = false; } if (same) return;
    const { planes } = FR.setFromProjectionMatrix(PV, cam.coordinateSystem, cam.reversedDepth); this.pick((p) => { for (const { normal: n, constant } of planes) if (n.x * p.x + n.y * p.y + n.z * p.z + constant < -p.r) return false; return true; });
  }
  dispose() { this.mesh.geometry.dispose(); }
}
