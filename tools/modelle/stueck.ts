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
/**
 * Sind Nachbarn nur an den Spitzen verwachsen, etwa zwei Parierstangen, wird dort geschnitten, wo rund um die erwartete Lücke am wenigsten Netz liegt.
 * `null`, wenn es keine solche Engstelle gibt: Dann muss der Satz neu erzeugt werden.
 */
export function cutInRow(P: ArrayLike<number>, of: number, facing: Axis = '+z', up: Axis = '+y'): number[][] | null {
  const z = UNIT[facing], y = UNIT[up], right: Vec3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], count = P.length / 9;
  const mid = Array.from({ length: count }, (_, f) => [0, 1, 2].reduce((sum, c) => sum + right[0] * P[f * 9 + c * 3]! + right[1] * P[f * 9 + c * 3 + 1]! + right[2] * P[f * 9 + c * 3 + 2]!, 0) / 3);
  let from = Infinity, to = -Infinity; for (const x of mid) { from = Math.min(from, x); to = Math.max(to, x); }
  const BINS = 40 * of, bins = new Array<number>(BINS).fill(0), bin = (x: number) => Math.min(BINS - 1, Math.floor(((x - from) / (to - from)) * BINS)); for (const x of mid) bins[bin(x)]!++;
  const cuts: number[] = [];
  for (let i = 1; i < of; i++) { let best = i * 40; for (let b = i * 40 - 14; b <= i * 40 + 14; b++) if (bins[b]! < bins[best]!) best = b; if (bins[best]! > (count / BINS) * 0.5) return null; cuts.push(best); }
  const rows: number[][] = Array.from({ length: of }, () => []); mid.forEach((x, f) => rows[cuts.filter((c) => bin(x) > c).length]!.push(f));
  return rows.every((r) => r.length > (count / of) * 0.2) ? rows : null;
}
/** Dreiecke des n-ten Stücks von links, `[n, von]`, gezählt ab 1. Stimmt die Zahl der Stücke nicht, sind welche verwachsen, und der Satz muss neu erzeugt werden. */
export function pieceFaces(P: ArrayLike<number>, [nth, of]: [number, number], facing?: Axis, up?: Axis): number[] {
  let rows = piecesInRow(P, of, facing, up);
  if (rows.length < of) rows = cutInRow(P, of, facing, up) ?? rows;
  if (rows.length !== of) throw new Error(`Satz mit ${of} Stücken erwartet, gefunden: ${rows.length}`);
  return rows[nth - 1]!;
}
/** Dreiecke der Teile, die mindestens den Anteil `share` des größten haben: wirft Reste der Nachbarn weg, die nach einem Schnitt lose übrig sind */
export function largestFaces(P: ArrayLike<number>, share: number): number[] {
  const all = islands(P, () => 0), most = all.reduce((n, g) => Math.max(n, g.faces.length), 0); return all.filter((g) => g.faces.length >= most * share).flatMap((g) => g.faces).sort((a, b) => a - b);
}
/** Dreiecke des n-ten Stücks von unten, wenn mehrere übereinanderstehen */
export function levelFaces(P: ArrayLike<number>, level: [number, number], facing: Axis = '+z', up: Axis = '+y'): number[] {
  const z = UNIT[facing], y = UNIT[up], side = [z[1] * y[2] - z[2] * y[1], z[2] * y[0] - z[0] * y[2], z[0] * y[1] - z[1] * y[0]].join(), turned = (Object.keys(UNIT) as Axis[]).find((axis) => UNIT[axis].map((v) => v + 0).join() === side.replace(/-0/g, '0'));
  if (!turned) throw new Error('`level`: `facing` und `up` stehen nicht senkrecht aufeinander'); // auf die Seite gelegt, ist eine Säule eine Reihe
  return pieceFaces(P, level, facing, turned);
}
/** So viele Dreiecke eines zusammenhängenden Teils dürfen auf der falschen Seite liegen, ohne dass es zerschnitten wird */
const STRAY = 0.03;
/** Dreiecke in einem Ausschnitt von vorn gesehen, Anteile `[links, rechts, unten, oben]`. Teile, die fast ganz darin liegen, bleiben heil; Verwachsenes wird am Rand geschnitten. */
export function windowFaces(P: ArrayLike<number>, [left, right, bottom, top]: [number, number, number, number], facing: Axis = '+z', up: Axis = '+y'): number[] {
  const z = UNIT[facing], y = UNIT[up], side: Vec3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  const along = (axis: Vec3) => (corner: number) => axis[0] * P[corner * 3]! + axis[1] * P[corner * 3 + 1]! + axis[2] * P[corner * 3 + 2]!, x = along(side), h = along(y);
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (let c = 0; c < P.length / 3; c++) for (const [k, v] of [x(c), h(c)].entries()) { lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); }
  const part = (at: (corner: number) => number, f: number, k: number) => ((at(f * 3) + at(f * 3 + 1) + at(f * 3 + 2)) / 3 - lo[k]!) / (hi[k]! - lo[k]! || 1);
  const within = (f: number) => { const u = part(x, f, 0), v = part(h, f, 1); return u >= left && u <= right && v >= bottom && v <= top; };
  const kept = islands(P, x).flatMap(({ faces }) => { const inside = faces.filter(within); return inside.length >= faces.length * (1 - STRAY) ? faces : inside.length <= faces.length * STRAY ? [] : inside; });
  if (!kept.length) throw new Error('`window`: Dort liegt nichts');
  return kept.sort((a, b) => a - b);
}
/**
 * Dreiecke aller zusammenhängenden Teile, deren Mitte im Kasten `crop` liegt (Anteile 0 bis 1 der ganzen GLB, in ihren eigenen Achsen).
 * Für Sätze, die der Generator in zwei Reihen hintereinander gestellt hat.
 */
export function cropFaces(P: ArrayLike<number>, [low, high]: [Vec3, Vec3]): number[] {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { min[i % 3] = Math.min(min[i % 3]!, P[i]!); max[i % 3] = Math.max(max[i % 3]!, P[i]!); }
  const inside = (g: Group) => [0, 1, 2].every((k) => {
    let from = Infinity, to = -Infinity; for (const f of g.faces) for (let c = 0; c < 3; c++) { const v = P[f * 9 + c * 3 + k]!; from = Math.min(from, v); to = Math.max(to, v); }
    const at = ((from + to) / 2 - min[k]!) / (max[k]! - min[k]!); return at >= low[k]! && at <= high[k]!;
  });
  const faces = islands(P, (corner) => P[corner * 3]!).filter(inside).flatMap((g) => g.faces);
  if (!faces.length) throw new Error('`crop`: In diesem Kasten liegt kein Teil');
  return faces;
}
