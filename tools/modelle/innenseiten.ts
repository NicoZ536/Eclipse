/**
 * Innenseiten für offene Schalen. Figuren und Ausrüstung zeichnen nur Vorderseiten: Ein Umhang aus einer einzigen Lage, eine Kapuze oder ein offenes Fass ist von hinten ein Loch.
 * Gesucht wird am fertigen Modell samt Waffe und Zubehör, in Ruhe und in Bewegung, aus allen Blicken der Spielkamera. Nur was dabei als zusammenhängende Stelle auffällt, bekommt eine umgekehrte Lage
 * mit denselben Orten und Gewichten, aber eigenen Punkten und damit eigener Richtung. Der Schritt ist wiederholbar: Alte Innenseiten zählen nicht mit und werden ersetzt.
 */
/// <reference path="./meshopt.d.ts" />
import type { BufferGeometry } from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { madeOrder } from '../../src/render/figures/core/order';
import { decodeModel, THICK_STEP, type Look, type MeshData } from '../../src/render/imported/format';
import { scan } from '../durchblick';
import { MOVING, posed, type Stand } from './durchsicht';
import { encodeModel } from './schreiben';

/** Dreieckslisten nah, Spielansicht, fern */
export type Lists = MeshData['lists'];
/** Kleinere Stellen (cm²) fallen im Spiel nicht auf: in Ruhe und in Bewegung */
const LEAST = 14, LEAST_MOVING = 40;
/** Bildpunkt beim Suchen in Ruhe (m) */
const CELL = 0.01;

/** Zählt je Dreieck, wie viele Bildpunkte seiner Rückseite in auffälligen Stellen offen liegen */
function openTriangles(P: ArrayLike<number>, I: ArrayLike<number>, end: number, moving: boolean, votes: Map<number, number>): void {
  const size = moving ? (MOVING.cell / CELL) ** 2 : 1;
  scan(P, I, end, (patch) => { for (const [t, n] of patch.votes) votes.set(t, (votes.get(t) ?? 0) + n * size); }, moving ? { ...MOVING, least: LEAST_MOVING } : { cell: CELL, yaws: 20, least: LEAST });
}
/** Welche der ersten `count` Dreiecke eine Innenseite brauchen und wie viele Bildpunkte dort offen liegen; Dreiecke dahinter (Waffe, Zubehör) verdecken nur */
export function openBacks(g: BufferGeometry, count: number, stand: Stand): Map<number, number> {
  const votes = new Map<number, number>(), I = madeOrder(g) /* die Datei zählt in Baufolge, gezeichnet wird umgeordnet */, end = g.userData.body as number;
  openTriangles(posed(g, stand.idle), I, end, false, votes);
  for (const M of stand.moves) openTriangles(posed(g, M), I, end, true, votes);
  return new Map([...votes].filter(([t]) => t < count));
}
/** Vereinfacht jede Stufe auf höchstens so viele Dreiecke; was schon passt, bleibt, wie es ist */
export async function slimmed(file: Uint8Array, goal: readonly number[]): Promise<Uint8Array> {
  const d = decodeModel(file.slice().buffer); if (d.lists.every((l, k) => l.length / 3 <= goal[k]!)) return file;
  await MeshoptSimplifier.ready;
  return written(d, { lists: d.lists.map((l, k) => (l.length / 3 <= goal[k]! ? l : MeshoptSimplifier.simplify(l, d.position, 3, goal[k]! * 3, 0.05)[0])) });
}
/** Dasselbe für einen Gegenstand allein, je Stufe; getragen hängt er etwa aufrecht. Was am Körper anliegt, lässt der Baukasten beim Anziehen wieder weg (Sculpt.mold). */
export function openItem(d: MeshData, /** Waffen und Schilde schwingen in jede Lage */ swung: boolean): Map<number, number>[] {
  return d.lists.map((l) => { const votes = new Map<number, number>(); scan(d.position, l, l.length, (patch) => { for (const [t, n] of patch.votes) votes.set(t, (votes.get(t) ?? 0) + n); }, { cell: 0.005, yaws: 16, heights: swung ? [-0.5, 0.05, 0.5, 0.96] : [0.05, 0.5, 0.96], least: 8 }); return votes; });
}
/** Einzelne Bildpunkte am Rand einer Stelle sind Rundung */
export const LEAST_VOTES = 4;
/** Wie `lined`, aber höchstens `most` Bytes: Reicht der Platz nicht, bleiben die kleinsten Stellen offen */
export function fitted(file: Uint8Array, votes: readonly ReadonlyMap<number, number>[], most = Infinity, start = LEAST_VOTES): { file: Uint8Array; added: number[] } {
  for (let least = start; ; least *= 1.4) {
    const backs = votes.map((l) => new Set([...l].filter(([, n]) => n >= least).map(([t]) => t))), out = lined(file, backs), added = backs.map((l) => l.size);
    if (out.length <= most || !added.some((n) => n)) return { file: out, added };
  }
}

/** Schreibt die Datei mit Innenseiten für die genannten Dreiecke je Stufe neu; ohne welche bleibt sie ohne. */
export function lined(file: Uint8Array, backs: readonly ReadonlySet<number>[]): Uint8Array {
  const d = decodeModel(file.slice().buffer), looks: Look[] = d.looks.map((l) => ({ ...l })), look = Array.from(d.look), place = Array.from(d.place), from = Array.from({ length: d.n }, (_, v) => v), known = new Map<number, number>(), own = new Map<number, number>();
  const inside = (v: number): number => {
    let i = known.get(v); if (i !== undefined) return i;
    const outer = d.look[v]!; let l = own.get(outer); if (l === undefined) { own.set(outer, (l = looks.length)); looks.push({ ...looks[outer]!, lining: true }); }
    known.set(v, (i = from.length)); from.push(v); place.push(d.place[v]!); look.push(l); return i;
  };
  const lining = d.lists.map((list, k) => Uint32Array.from([...(backs[k] ?? [])].sort((a, b) => a - b).flatMap((t) => [list[t * 3]!, list[t * 3 + 2]!, list[t * 3 + 1]!].map(inside))));
  const pick = <T extends Uint8Array | Float32Array | Float64Array>(a: T, size: number): T => { const o = new (a.constructor as new (n: number) => T)(from.length * size); from.forEach((v, i) => { for (let k = 0; k < size; k++) o[i * size + k] = a[v * size + k]!; }); return o; };
  return written({ ...d, looks, place: Uint32Array.from(place), position: pick(d.position, 3), look: Uint16Array.from(look), shade: pick(d.shade, 1), thick: pick(d.thick, 1), ...(d.bones ? { skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4) } : {}) }, { lining });
}
/** Schreibt eine gelesene Datei mit neuen Listen wieder hinaus */
export function written(d: MeshData, change: { lists?: Uint32Array[]; lining?: Uint32Array[] }): Uint8Array {
  const { n: _n, places: _p, origin: _o, step, place, position, look, shade, thick, normal: _q, hatch: _h, skinIndex, skinWeight, lists, lining: _i, ...head } = d, [near, mid, far] = change.lists ?? lists;
  return encodeModel({ head, step, place, position: Float64Array.from(position), look, shade: Float64Array.from(shade, (v) => (v / 255) * 1.4), thick: Float64Array.from(thick, (v) => v * THICK_STEP), ...(d.bones ? { skinIndex, skinWeight } : {}), near: near!, mid: mid!, far: far!, ...(change.lining ? { lining: change.lining } : {}) });
}
