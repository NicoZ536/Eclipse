/** Stücke, die nach dem Vereinfachen in der Luft hängen: Der dünne Steg, der sie mit dem Körper verband, ist weggefallen. */
import { Triangle, Vector3 } from 'three';
import type { Vec3 } from './angaben';
import { areas, boxOf, faceNormals, pieces, type Mesh } from './netz';
import type { Stage } from './vereinfachen';

/** So viel Luft (m) trennt ein Stück vom Rest, bevor es als abgerissen gilt */
const GAP = 0.012;
/** Größere Stücke als dieser Anteil der Oberfläche sind Körperteile, keine Splitter */
const SMALL = 0.04;

interface Piece { faces: number[]; points: number[]; area: number; /** Stück der Vorlage, zu dem es gehört */ from: number }
function piecesOf(mesh: Mesh, stage: Stage, origin: Int32Array): Piece[] {
  const { of } = pieces({ P: mesh.P, T: stage.T }), size = areas(faceNormals({ P: mesh.P, T: stage.T })), list = new Map<number, Piece>();
  for (let f = 0; f < size.length; f++) {
    const first = stage.T[f * 3]!, id = of[first]!; let piece = list.get(id);
    if (!piece) list.set(id, (piece = { faces: [], points: [], area: 0, from: origin[first]! }));
    piece.faces.push(f); piece.area += size[f]!;
  }
  for (const piece of list.values()) piece.points = [...new Set(piece.faces.flatMap((f) => [stage.T[f * 3]!, stage.T[f * 3 + 1]!, stage.T[f * 3 + 2]!]))];
  return [...list.values()];
}
/** Liegt eines der Stücke `others` näher als `GAP`? */
function touches(mesh: Mesh, stage: Stage, piece: Piece, others: readonly Piece[]): boolean {
  const at = (v: number) => new Vector3().fromArray(mesh.P, v * 3), own = piece.points.map(at), box = boxOf(own.flatMap((p) => p.toArray())), near = new Vector3();
  for (const other of others) for (const f of other.faces) {
    const corners = [0, 1, 2].map((e) => at(stage.T[f * 3 + e]!)), axes = ['x', 'y', 'z'] as const;
    if (axes.some((k, i) => Math.min(...corners.map((c) => c[k])) > box.max[i]! + GAP || Math.max(...corners.map((c) => c[k])) < box.min[i]! - GAP)) continue;
    const face = new Triangle(...(corners as [Vector3, Vector3, Vector3]));
    if (own.some((p) => face.closestPointToPoint(p, near).distanceTo(p) < GAP)) return true;
  }
  return false;
}
function floating(mesh: Mesh, stage: Stage, origin: Int32Array): { list: Piece[]; hanging: Piece[] } {
  const list = piecesOf(mesh, stage, origin), whole = list.reduce((sum, p) => sum + p.area, 0);
  return { list, hanging: list.filter((p) => p.area < whole * SMALL && !touches(mesh, stage, p, list.filter((o) => o !== p && o.area > p.area))) };
}
/** Nimmt abgerissene Splitter weg. Was schon in der Vorlage frei schwebte, bleibt. */
export function withoutSplinters(mesh: Mesh, dense: Stage, stage: Stage): Stage {
  const { list, hanging } = floating(mesh, stage, pieces({ P: mesh.P, T: dense.T }).of), torn = new Set(hanging.filter((p) => list.some((o) => o !== p && o.from === p.from && o.area > p.area)).flatMap((p) => p.faces));
  if (!torn.size) return stage;
  const faces = Array.from(stage.label.keys()).filter((f) => !torn.has(f));
  return { T: Uint32Array.from(faces.flatMap((f) => [stage.T[f * 3]!, stage.T[f * 3 + 1]!, stage.T[f * 3 + 2]!])), label: Uint16Array.from(faces, (f) => stage.label[f]!) };
}
/** Kästen der Stücke, die auch in der Vorlage frei schweben, gemessen an den Lagen `P` (vor der Ruhehaltung, wie `drop` sie erwartet) */
export function strays(mesh: Mesh, stage: Stage, P: Float64Array): [Vec3, Vec3][] {
  return floating(mesh, stage, new Int32Array(mesh.P.length / 3)).hanging.map((p) => { const b = boxOf(p.points.flatMap((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!])); return [b.min, b.max]; });
}
