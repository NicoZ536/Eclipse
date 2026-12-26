/** Ein GLB mit mehreren Stücken nebeneinander (Satz): holt eines davon heraus. Ein Satz kostet im Generator so viel wie ein einzelnes Stück. */
import type { Axis, Vec3 } from './angaben';

const UNIT: Record<Axis, Vec3> = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };
/** Kleinere Bruchteile der Dreiecke sind Splitter und kein eigenes Stück */
const CRUMB = 0.02;

interface Group { faces: number[]; from: number; to: number }
/** Wie sehr zwei Gruppen von vorn gesehen übereinanderliegen, gemessen an der schmaleren; negativ = Abstand */
const overlap = (a: Group, b: Group): number => (Math.min(a.to, b.to) - Math.max(a.from, b.from)) / Math.max(1e-6, Math.min(a.to - a.from, b.to - b.from));
const join = (a: Group, b: Group): Group => ({ faces: a.faces.concat(b.faces), from: Math.min(a.from, b.from), to: Math.max(a.to, b.to) });

/** Zusammenhängende Teile des Netzes. Ecken an derselben Stelle gelten als eine, sonst zerfiele es an jeder Farbkante. */
function islands(P: ArrayLike<number>, across: (corner: number) => number): Group[] {
  const corners = P.length / 3, spot = new Map<string, number>(), parent: number[] = [];
  const root = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]!]!; i = parent[i]!; } return i; };
  const at = Array.from({ length: corners }, (_, c) => {
    const key = [0, 1, 2].map((k) => Math.round(P[c * 3 + k]! * 1e5)).join(); let id = spot.get(key);
    if (id === undefined) { id = parent.length; parent.push(id); spot.set(key, id); }
    return id;
  });
  for (let c = 0; c < corners; c += 3) { parent[root(at[c + 1]!)] = root(at[c]!); parent[root(at[c + 2]!)] = root(at[c]!); }
  const found = new Map<number, Group>();
  for (let c = 0; c < corners; c += 3) {
    const r = root(at[c]!), x = [across(c), across(c + 1), across(c + 2)], g = found.get(r) ?? { faces: [], from: Infinity, to: -Infinity };
    g.faces.push(c / 3); g.from = Math.min(g.from, ...x); g.to = Math.max(g.to, ...x); found.set(r, g);
  }
  return [...found.values()];
}
/**
 * Nummern der Dreiecke je Stück, von links nach rechts, wenn man von vorn (`facing`) auf den Satz schaut. Ragt eine Parierstange über das
 * Nachbarstück, zählt der Zusammenhang des Netzes: Zusammen gehört, was am meisten übereinanderliegt, bis `of` Stücke übrig sind.
 */
export function piecesInRow(P: ArrayLike<number>, of: number, facing: Axis = '+z', up: Axis = '+y'): number[][] {
  const z = UNIT[facing], y = UNIT[up], right: Vec3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  const all = islands(P, (corner) => P[corner * 3]! * right[0] + P[corner * 3 + 1]! * right[1] + P[corner * 3 + 2]! * right[2]);
  const least = (P.length / 9) * CRUMB, groups = all.filter((g) => g.faces.length >= least / 8), crumbs = all.filter((g) => g.faces.length < least / 8);
  while (groups.length > of) {
    let best = -Infinity, a = 0, b = 1;
    for (let i = 0; i < groups.length; i++) for (let k = i + 1; k < groups.length; k++) { const o = overlap(groups[i]!, groups[k]!); if (o > best) { best = o; a = i; b = k; } }
    groups[a] = join(groups[a]!, groups[b]!); groups.splice(b, 1);
  }
  const spans = groups.map((g) => ({ ...g, faces: [...g.faces] }));
  for (const c of crumbs) { let to = 0; spans.forEach((g, i) => { if (overlap(g, c) > overlap(spans[to]!, c)) to = i; }); spans[to]?.faces.push(...c.faces); }
  return spans.filter((g) => g.faces.length >= least).sort((a, b) => a.from + a.to - b.from - b.to).map((g) => g.faces);
}
/** Dreiecke des n-ten Stücks von links, `[n, von]`, gezählt ab 1. Stimmt die Zahl der Stücke nicht, sind welche verwachsen, und der Satz muss neu erzeugt werden. */
export function pieceFaces(P: ArrayLike<number>, [nth, of]: [number, number], facing?: Axis, up?: Axis): number[] {
  const rows = piecesInRow(P, of, facing, up);
  if (rows.length !== of) throw new Error(`Satz mit ${of} Stücken erwartet, gefunden: ${rows.length}`);
  return rows[nth - 1]!;
}
