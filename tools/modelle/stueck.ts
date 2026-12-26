/** Ein GLB mit mehreren Stücken nebeneinander (Satz): holt eines davon heraus. Ein Satz kostet im Generator so viel wie ein einzelnes Stück. */
import type { Axis, Vec3 } from './angaben';

const UNIT: Record<Axis, Vec3> = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };
/** Kleinere Bruchteile der Dreiecke sind Splitter und kein eigenes Stück */
const CRUMB = 0.02;

/** Nummern der Dreiecke je Stück, von links nach rechts, wenn man von vorn (`facing`) auf den Satz schaut */
export function piecesInRow(P: ArrayLike<number>, facing: Axis = '+z', up: Axis = '+y'): number[][] {
  const z = UNIT[facing], y = UNIT[up], right: Vec3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  const across = (corner: number) => P[corner * 3]! * right[0] + P[corner * 3 + 1]! * right[1] + P[corner * 3 + 2]! * right[2];
  const spans = Array.from({ length: P.length / 9 }, (_, f) => {
    const corners = [across(f * 3), across(f * 3 + 1), across(f * 3 + 2)];
    return { f, from: Math.min(...corners), to: Math.max(...corners) };
  }).sort((a, b) => a.from - b.from);
  const rows: { faces: number[]; to: number }[] = [];
  for (const span of spans) {
    const last = rows[rows.length - 1];
    if (last && span.from <= last.to) { last.faces.push(span.f); last.to = Math.max(last.to, span.to); } else rows.push({ faces: [span.f], to: span.to });
  }
  return rows.map((row) => row.faces).filter((faces) => faces.length >= spans.length * CRUMB);
}
/** Dreiecke des n-ten Stücks von links, `[n, von]`, gezählt ab 1. Stimmt die Zahl der Stücke nicht, berühren sich welche, und der Satz muss neu erzeugt werden. */
export function pieceFaces(P: ArrayLike<number>, [nth, of]: [number, number], facing?: Axis, up?: Axis): number[] {
  const rows = piecesInRow(P, facing, up);
  if (rows.length !== of) throw new Error(`Satz mit ${of} Stücken erwartet, gefunden: ${rows.length}`);
  return rows[nth - 1]!;
}
