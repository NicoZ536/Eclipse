/// <reference path="./meshopt.d.ts" />
/** Vereinfacht auf die drei Netzstufen. Die Punkte jeder Stufe sind eine Auswahl der feineren; Farbkanten wirken als Naht, entlang derer Kanten nur in Kantenrichtung zusammenfallen. */
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import type { Vec3 } from './angaben';
import type { Lab } from './farben';
import { areas, faceNormals, pieces, type Mesh } from './netz';

/** Dreieck einer Stufe: Punkte des Arbeitsnetzes und Farbfläche */
export interface Stage { T: Uint32Array; label: Uint16Array }

/** Ecken nach Ort und Farbfläche trennen */
function split(mesh: Mesh, s: Stage) {
  const ids = new Map<number, number>(), point: number[] = [], label: number[] = [], index = new Uint32Array(s.T.length);
  s.T.forEach((v, i) => { const l = s.label[(i / 3) | 0]!, key = v * 65536 + l; let q = ids.get(key); if (q === undefined) { ids.set(key, (q = point.length)); point.push(v); label.push(l); } index[i] = q; });
  const position = new Float32Array(point.length * 3); point.forEach((v, q) => { for (let k = 0; k < 3; k++) position[q * 3 + k] = mesh.P[v * 3 + k]!; });
  return { point, label, index, position };
}
/** `fine` = Punkte, an denen Abweichungen mehr zählen (Kopf) */
async function reduce(mesh: Mesh, s: Stage, colors: Lab[], target: number, error: number, fine: (v: number) => number): Promise<Stage> {
  await MeshoptSimplifier.ready;
  if (s.T.length / 3 <= target && error <= 0) return s;
  const { point, label, index, position } = split(mesh, s), extra = new Float32Array(point.length * 6);
  // Farbe hält Farbkanten fest; die Lage am Kopf zählt ein zweites Mal
  point.forEach((v, q) => { const c = colors[label[q]!]!, f = fine(v); for (let k = 0; k < 3; k++) { extra[q * 6 + k] = c[k]!; extra[q * 6 + 3 + k] = mesh.P[v * 3 + k]! * f; } });
  const [out] = MeshoptSimplifier.simplifyWithAttributes(index, position, 3, extra, 6, [0.4, 0.4, 0.4, 1, 1, 1], null, Math.min(Math.max(1, target) * 3, index.length), error, ['ErrorAbsolute']);
  return { T: Uint32Array.from(out, (q) => point[q]!), label: Uint16Array.from({ length: out.length / 3 }, (_, f) => label[out[f * 3]!]!) };
}
/** Winzige lose Teile unter `least` m² weglassen, sofern sie nicht leuchten */
function drop(mesh: Mesh, s: Stage, least: number, glows: (l: number) => boolean): Stage {
  const m = { P: mesh.P, T: s.T }, { of, count } = pieces(m), size = new Float64Array(count), keep = new Uint8Array(count), A = areas(faceNormals(m));
  A.forEach((a, f) => { const p = of[s.T[f * 3]!]!; size[p]! += a; if (glows(s.label[f]!)) keep[p] = 1; });
  const faces: number[] = []; for (let f = 0; f < A.length; f++) { const p = of[s.T[f * 3]!]!; if (keep[p] || size[p]! >= least) faces.push(f); }
  return { T: Uint32Array.from(faces.flatMap((f) => [s.T[f * 3]!, s.T[f * 3 + 1]!, s.T[f * 3 + 2]!])), label: Uint16Array.from(faces, (f) => s.label[f]!) };
}

export interface Goal { triangles: Vec3; /** Abweichung (m), die nah niemand sieht */ exact: number; /** lose Teile unter dieser Fläche (m²) entfallen in Spielansicht und Ferne */ least: [number, number] }
export async function stagesOf(mesh: Mesh, dense: Stage, colors: Lab[], goal: Goal, glows: (l: number) => boolean, fine: (v: number) => number = () => 0): Promise<[Stage, Stage, Stage]> {
  let near = await reduce(mesh, dense, colors, 1, goal.exact, fine);
  if (near.T.length / 3 > goal.triangles[0]) near = await reduce(mesh, near, colors, goal.triangles[0], 10, fine);
  const mid = await reduce(mesh, drop(mesh, near, goal.least[0], glows), colors, goal.triangles[1], 10, fine), far = await reduce(mesh, drop(mesh, mid, goal.least[1], glows), colors, goal.triangles[2], 10, fine);
  return [near, mid, far];
}
