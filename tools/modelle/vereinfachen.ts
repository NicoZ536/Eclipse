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
/** Was außer Lage und Farbe zählt */
export interface Care { /** Punkte, an denen Abweichungen mehr zählen (Kopf) */ fine: (v: number) => number; /** Anteile je Beinknochen: Wo Stoff und Knie sich biegen, bleiben genug Punkte */ bend: { width: number; of: (v: number) => readonly number[] }; /** Farben, deren Form die Spielansicht unverändert behält (`keep`) */ kept?: (label: number) => boolean }
const CALM: Care = { fine: () => 0, bend: { width: 0, of: () => [] } };
/** So viele Meter Abweichung zählt ein Punkt, der ganz am falschen Knochen hängt */
const BEND = 0.25;
/** Augen, Pupillen, Mundstriche: Flecken am Kopf zwischen diesen Größen (m²), die sich so stark von der Umgebung absetzen */
const MARK = { least: 0.4e-4, most: 7e-4, contrast: 0.22 };
/** Punkte solcher Gesichtsmerkmale: Eine gröbere Stufe hat kaum Punkte dafür übrig und ließe sie sonst verschwinden */
export function marked(mesh: Mesh, s: Stage, colors: Lab[], fine: (v: number) => number): Set<number> {
  const faces = [...s.label.keys()].filter((f) => [0, 1, 2].every((c) => fine(s.T[f * 3 + c]!) > 0)), A = areas(faceNormals({ P: mesh.P, T: s.T }));
  const root = new Map<number, number>(), key = (f: number, c: number) => s.T[f * 3 + c]! * 65536 + s.label[f]!, find = (k: number): number => { let r = k; while (root.has(r) && root.get(r) !== r) r = root.get(r)!; return r; };
  for (const f of faces) { const a = find(key(f, 0)); root.set(a, a); for (const c of [1, 2]) root.set(find(key(f, c)), a); }
  const size = new Map<number, number>(), around = new Map<number, Map<number, number>>(), at = new Map<number, number[]>();
  for (const f of faces) { const r = find(key(f, 0)); size.set(r, (size.get(r) ?? 0) + A[f]!); for (let c = 0; c < 3; c++) { const v = s.T[f * 3 + c]!; (at.get(v) ?? at.set(v, []).get(v)!).push(f); } }
  const small = (r: number) => size.get(r)! >= MARK.least && size.get(r)! <= MARK.most;
  for (const fs of at.values()) for (const f of fs) { const r = find(key(f, 0)); if (!small(r)) continue; const near = around.get(r) ?? around.set(r, new Map()).get(r)!; for (const g of fs) if (s.label[g] !== s.label[f]) near.set(s.label[g]!, (near.get(s.label[g]!) ?? 0) + 1); }
  const out = new Set<number>();
  for (const f of faces) {
    const r = find(key(f, 0)); if (!small(r)) continue;
    const own = colors[s.label[f]!]!, near = [...(around.get(r) ?? [])], all = near.reduce((n, [, w]) => n + w, 0);
    if (all && near.reduce((n, [l, w]) => n + w * Math.hypot(...own.map((v, k) => v - colors[l]![k]!)), 0) / all >= MARK.contrast) for (let c = 0; c < 3; c++) out.add(s.T[f * 3 + c]!);
  }
  return out;
}
async function reduce(mesh: Mesh, s: Stage, colors: Lab[], target: number, error: number, { fine, bend }: Care, hold?: Set<number>): Promise<Stage> {
  await MeshoptSimplifier.ready;
  if (s.T.length / 3 <= target && error <= 0) return s;
  const { point, label, index, position } = split(mesh, s), width = 6 + bend.width, extra = new Float32Array(point.length * width);
  // Farbe hält Farbkanten fest; die Lage am Kopf zählt ein zweites Mal
  point.forEach((v, q) => { const c = colors[label[q]!]!, f = fine(v); for (let k = 0; k < 3; k++) { extra[q * width + k] = c[k]!; extra[q * width + 3 + k] = mesh.P[v * 3 + k]! * f; } if (bend.width) extra.set(bend.of(v), q * width + 6); });
  const [out] = MeshoptSimplifier.simplifyWithAttributes(index, position, 3, extra, width, [0.4, 0.4, 0.4, 1, 1, 1, ...new Array<number>(bend.width).fill(BEND)], hold?.size ? Uint8Array.from(point, (v) => (hold.has(v) ? 1 : 0)) : null, Math.min(Math.max(1, target) * 3, index.length), error, ['ErrorAbsolute']);
  // Dreiecke ohne Fläche haben keine Richtung
  const all = Uint32Array.from(out, (q) => point[q]!), size = areas(faceNormals({ P: mesh.P, T: all })), solid = [...size.keys()].filter((f) => size[f]! > 1e-10);
  return { T: Uint32Array.from(solid.flatMap((f) => [all[f * 3]!, all[f * 3 + 1]!, all[f * 3 + 2]!])), label: Uint16Array.from(solid, (f) => label[out[f * 3]!]!) };
}
/** Winzige lose Teile unter `least` m² weglassen, sofern sie nicht leuchten */
function drop(mesh: Mesh, s: Stage, least: number, glows: (l: number) => boolean): Stage {
  const m = { P: mesh.P, T: s.T }, { of, count } = pieces(m), size = new Float64Array(count), keep = new Uint8Array(count), A = areas(faceNormals(m));
  A.forEach((a, f) => { const p = of[s.T[f * 3]!]!; size[p]! += a; if (glows(s.label[f]!)) keep[p] = 1; });
  const faces: number[] = []; for (let f = 0; f < A.length; f++) { const p = of[s.T[f * 3]!]!; if (keep[p] || size[p]! >= least) faces.push(f); }
  return { T: Uint32Array.from(faces.flatMap((f) => [s.T[f * 3]!, s.T[f * 3 + 1]!, s.T[f * 3 + 2]!])), label: Uint16Array.from(faces, (f) => s.label[f]!) };
}

/** Kleine Farbflecken gehen in der Nachbarfläche auf, bis keiner unter `least` m² bleibt: Jeder Fleck ist eine Naht und hält Punkte fest, die einer gröberen Stufe fehlen */
function settle(mesh: Mesh, s: Stage, least: number, fixed: (l: number) => boolean): Stage {
  const count = s.label.length, A = areas(faceNormals({ P: mesh.P, T: s.T })), label = s.label.slice(), edges = new Map<number, number[]>(), points = mesh.P.length / 3;
  for (let f = 0; f < count; f++) for (let c = 0; c < 3; c++) { const a = s.T[f * 3 + c]!, b = s.T[f * 3 + ((c + 1) % 3)]!, key = Math.min(a, b) * points + Math.max(a, b); (edges.get(key) ?? edges.set(key, []).get(key)!).push(f); }
  const near: number[][] = Array.from({ length: count }, () => []); for (const fs of edges.values()) for (const f of fs) for (const g of fs) if (f !== g) near[f]!.push(g);
  for (let round = 0; round < 4; round++) {
    const seen = new Uint8Array(count); let changed = false;
    for (let start = 0; start < count; start++) {
      if (seen[start]) continue; const own = label[start]!, patch = [start], around = new Map<number, number>(); let size = 0; seen[start] = 1;
      for (let i = 0; i < patch.length; i++) { const f = patch[i]!; size += A[f]!; for (const g of near[f]!) if (label[g] !== own) around.set(label[g]!, (around.get(label[g]!) ?? 0) + 1); else if (!seen[g]) { seen[g] = 1; patch.push(g); } }
      if (size >= least || fixed(own) || !around.size) continue;
      const to = [...around].sort((a, b) => b[1] - a[1])[0]![0]; for (const f of patch) label[f] = to; changed = true;
    }
    if (!changed) break;
  }
  return { T: s.T, label };
}

export interface Goal { /** Farbflecken unter dieser Fläche (m²) gehen in Spielansicht und Ferne auf */ calm?: [number, number]; triangles: Vec3; /** Abweichung (m), die nah niemand sieht */ exact: number; /** lose Teile unter dieser Fläche (m²) entfallen in Spielansicht und Ferne */ least: [number, number] }
export async function stagesOf(mesh: Mesh, dense: Stage, colors: Lab[], goal: Goal, glows: (l: number) => boolean, care: Care = CALM): Promise<[Stage, Stage, Stage]> {
  let near = await reduce(mesh, dense, colors, 1, goal.exact, care);
  if (near.T.length / 3 > goal.triangles[0]) near = await reduce(mesh, near, colors, goal.triangles[0], 10, care);
  const hold = marked(mesh, near, colors, care.fine);
  if (care.kept) near.label.forEach((l, f) => { if (care.kept!(l)) for (let c = 0; c < 3; c++) hold.add(near.T[f * 3 + c]!); });
  const calm = (q: Stage, least?: number) => (least ? settle(mesh, q, least, (l) => glows(l) || !!care.kept?.(l)) : q);
  const mid = await reduce(mesh, calm(drop(mesh, near, goal.least[0], glows), goal.calm?.[0]), colors, goal.triangles[1], 10, care, hold), far = await reduce(mesh, calm(drop(mesh, mid, goal.least[1], glows), goal.calm?.[1]), colors, goal.triangles[2], 10, care);
  return [near, mid, far];
}
