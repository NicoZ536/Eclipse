/**
 * Reihenfolge der Dreiecke: Die Grafikkarte merkt sich die zuletzt gerechneten Eckpunkte. Liegen Nachbarn hintereinander, rechnet sie jeden Punkt samt Knochen möglichst nur einmal.
 * Verfahren nach Sander, Nehab und Barczak („Fast Triangle Reordering“, 2007): fächerweise um einen Punkt, als Nächstes der, dessen übrige Dreiecke noch in den Merkspeicher passen. Aufwand linear.
 * Form und Punkte bleiben, nur der Index wird umgestellt.
 */
import type { BufferGeometry } from 'three';
import { finishSteps, type Steps } from './tables';

/** So viele Eckpunkte gelten als gemerkt */ const HELD = 16, /** Dreiecke je Schritt */ BITE = 1500;

type Index = Uint16Array | Uint32Array; /** wie `orderSteps`, am Stück */ export const orderFaces = (ix: Index | Int32Array, from: number, to: number, n: number): Index => finishSteps(orderSteps(ix, from, to, n));
/** Stellt die Dreiecke `ix[from..to)` um; `n` Punkte hat das Netz. Liefert, welches Dreieck jetzt an welcher Stelle steht. Gelesen wird zu Beginn, geschrieben nach und nach: Gezeichnet werden darf das Netz erst danach */
export function* orderSteps(ix: Index | Int32Array, from: number, to: number, n: number): Steps<Index> {
  const src = ix.slice(from, to), m = src.length, live = new Int32Array(n), moved = m / 3 > 65535 ? new Uint32Array(m / 3) : new Uint16Array(m / 3);
  for (let i = 0; i < m; i++) live[src[i]!]!++; yield;
  const start = new Int32Array(n + 1); for (let v = 0; v < n; v++) start[v + 1] = start[v]! + live[v]!;
  const at = start.slice(0, n), faces = new Int32Array(m); for (let i = 0; i < m; i++) faces[at[src[i]!]!++] = (i / 3) | 0; yield;
  const seen = new Int32Array(n), done = new Uint8Array(m / 3), ends: number[] = []; let now = HELD + 1, out = from, due = from + BITE * 3, next = 0, fan = m ? src[0]! : -1;
  while (fan >= 0) {
    if (out > due) { due = out + BITE * 3; yield; }
    const near: number[] = [];
    for (let k = start[fan]!; k < start[fan + 1]!; k++) {
      const f = faces[k]!; if (done[f]) continue; done[f] = 1; moved[(out - from) / 3] = f;
      for (let e = 0; e < 3; e++) { const v = src[f * 3 + e]!; ix[out++] = v; ends.push(v); near.push(v); live[v]!--; if (now - seen[v]! > HELD) seen[v] = now++; }
    }
    fan = -1; let best = -1;
    for (const v of near) { if (live[v]! <= 0) continue; const age = now - seen[v]!, rank = age + 2 * live[v]! <= HELD ? age : 0; if (rank > best) { best = rank; fan = v; } }
    while (fan < 0 && ends.length) { const v = ends.pop()!; if (live[v]! > 0) fan = v; }
    while (fan < 0 && next < done.length) { if (!done[next]) fan = src[next * 3]!; else next++; } // nach Dreiecken gesucht, nicht nach Punktnummern: So hängt das Ergebnis nur von der Form ab
  }
  return moved;
}
/** Ordnet den Körper eines Figurennetzes; die Hülle dahinter wird fast nie gezeichnet und bleibt. Die alte Folge bleibt vermerkt, siehe `madeOrder` */
export function* tidy(g: BufferGeometry): Steps {
  g.userData.moved = yield* orderSteps(g.index!.array as Uint16Array, 0, (g.userData.body as number | undefined) ?? g.index!.count, g.getAttribute('position').count);
}
/** Index in der Reihenfolge, in der das Netz gebaut wurde: Schatten- und Gruppennetz wählen den ersten Punkt je Rasterfeld, sie sollen nicht von der Umstellung abhängen; ebenso Prüfungen, die Flächen in Baufolge abtasten */
export function madeOrder(g: BufferGeometry): Uint16Array | Uint32Array {
  const ix = g.index!.array as Uint16Array, moved = g.userData.moved as Uint16Array | undefined; if (!moved) return ix;
  const out = ix.slice(); for (let k = 0; k < moved.length; k++) { const f = moved[k]! * 3; out[f] = ix[k * 3]!; out[f + 1] = ix[k * 3 + 1]!; out[f + 2] = ix[k * 3 + 2]!; } return out;
}
