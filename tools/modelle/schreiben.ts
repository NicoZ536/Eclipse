/** Schreibt das Dateiformat aus src/render/imported/format.ts. Gleiche Eingabe ergibt gleiche Bytes. */
import { EXPLICIT, EDGES, FIELDS, MAGIC, RECENT, THICK_STEP, TriangleMemory, type Chart, type Field, type Look, type ModelHead } from '../../src/render/imported/format';

/** Fertige Punkte und Dreieckslisten, noch in beliebiger Reihenfolge */
export interface Plain {
  head: Omit<ModelHead, 'n' | 'places' | 'origin' | 'step'>;
  /** kleinste Schrittweite der Lagen (m), sonst 0,8 mm: feiner nur, wo Gesichtszüge aufgezeichnet sind */ step?: number;
  /** Ort je Punkt; Punkte am selben Ort teilen Lage, Helligkeit, Dicke und Knochen */ place: ArrayLike<number>; position: Float64Array; look: Uint16Array; /** 0..1,4 */ shade: Float64Array; /** halber Durchmesser (m) */ thick: Float64Array;
  /** je Punkt vier Nummern in `head.bones` und Gewichte */ skinIndex?: Uint8Array; skinWeight?: Float32Array;
  near: Uint32Array; mid: Uint32Array; far: Uint32Array;
  /** Innenseiten offener Schalen je Stufe nah, Spielansicht, fern; ihre Punkte tragen ein Aussehen mit `lining` */ lining?: readonly Uint32Array[];
}

class VarWriter {
  readonly bytes: number[] = [];
  unsigned(v: number) { while (v >= 128) { this.bytes.push((v % 128) + 128); v = Math.floor(v / 128); } this.bytes.push(v); }
  signed(v: number) { this.unsigned(v < 0 ? -2 * v - 1 : 2 * v); }
}

/** Reihenfolge, in der jedes Dreieck möglichst eine der letzten Kanten fortsetzt */
function chained(T: Uint32Array): Uint32Array {
  const n = T.length / 3, byEdge = new Map<number, number[]>(), size = T.reduce((m, v) => Math.max(m, v), 0) + 1, used = new Uint8Array(n), out = new Uint32Array(T.length), recent: number[] = [];
  for (let i = 0; i < T.length; i++) { const key = T[i]! * size + T[i % 3 === 2 ? i - 2 : i + 1]!, l = byEdge.get(key); if (l) l.push((i / 3) | 0); else byEdge.set(key, [(i / 3) | 0]); }
  let at = 0, start = 0;
  const put = (f: number, turn: number) => {
    used[f] = 1; const tri = [0, 1, 2].map((k) => T[f * 3 + ((turn + k) % 3)]!) as [number, number, number]; out.set(tri, at); at += 3;
    // dieselbe Reihenfolge wie TriangleMemory.add
    for (const [a, b] of [[tri[1], tri[0]], [tri[2], tri[1]], [tri[0], tri[2]]] as const) recent.unshift(a * size + b);
    recent.length = Math.min(recent.length, EDGES);
  };
  while (at < T.length) {
    let found = false;
    for (const key of recent) { const f = byEdge.get(key)?.find((g) => !used[g]); if (f === undefined) continue; const a = Math.floor(key / size); put(f, T[f * 3] === a && T[f * 3 + 1] === key % size ? 0 : T[f * 3 + 1] === a && T[f * 3 + 2] === key % size ? 1 : 2); found = true; break; }
    if (!found) { while (used[start]) start++; put(start, 0); }
  }
  return out;
}

function writeTriangles(T: Uint32Array, fresh: { n: number }): Uint8Array {
  const w = new VarWriter(), memory = new TriangleMemory(); let last = 0; w.unsigned(T.length / 3);
  const explicit = (v: number) => { if (v === fresh.n) { w.unsigned(0); fresh.n++; } else { const d = v - last; w.unsigned(d < 0 ? -2 * d - 1 : 2 * (d + 1)); } last = v; memory.remember(v); };
  for (let t = 0; t < T.length; t += 3) {
    let a = T[t]!, b = T[t + 1]!, c = T[t + 2]!, edge = EXPLICIT;
    search: for (let i = 0; i < EDGES; i++) { const [x, y] = memory.edge(i); for (let turn = 0; turn < 3; turn++) { if (a === x && b === y) { edge = i; break search; } [a, b, c] = [b, c, a]; } }
    if (edge === EXPLICIT) { w.bytes.push(EXPLICIT << 4); explicit(a); explicit(b); explicit(c); }
    else {
      let known = 0; for (let i = 1; i <= RECENT; i++) if (memory.recent(i) === c) { known = i; break; }
      if (c === fresh.n) { w.bytes.push(edge << 4); fresh.n++; last = c; memory.remember(c); }
      else if (known) w.bytes.push((edge << 4) | known);
      else { w.bytes.push((edge << 4) | EXPLICIT); explicit(c); }
    }
    memory.add(a, b, c);
  }
  return Uint8Array.from(w.bytes);
}
const byte = (x: number) => Math.min(255, Math.max(0, Math.round(x)));

/** Innenseiten nennen nur die Nummer ihrer Vorderseite, wenn diese in der Datei steht */
function shortened(looks: Look[]): Look[] {
  const texts = looks.map((l) => JSON.stringify(l));
  return looks.map((l) => { if (!l.lining) return l; const { lining: _, ...front } = l, as = texts.indexOf(JSON.stringify(front)); return as < 0 ? l : ({ as } as Look); });
}
export function encodeModel(m: Plain): Uint8Array {
  // Punkte in der Reihenfolge ihres ersten Auftretens: fern, Spielansicht, nah
  const joined = (i: number, list: Uint32Array) => chained(Uint32Array.from([...list, ...(m.lining?.[i] ?? [])])), lists = [joined(2, m.far), joined(1, m.mid), joined(0, m.near)], place = new Int32Array(m.look.length).fill(-1), order: number[] = [];
  for (const l of lists) for (const v of l) if (place[v]! < 0) { place[v] = order.length; order.push(v); }
  const [far, mid, near] = lists.map((l) => l.map((v) => place[v]!)) as [Uint32Array, Uint32Array, Uint32Array], n = order.length;
  // Orte ebenso; `spots` nennt zu jedem Ort einen Punkt
  const placeOf = new Map<number, number>(), spots: number[] = [], refs = new VarWriter();
  for (const v of order) { const known = placeOf.get(m.place[v]!); if (known === undefined) { placeOf.set(m.place[v]!, spots.length); spots.push(v); refs.unsigned(0); } else refs.unsigned(spots.length - known); }
  const origin: [number, number, number] = [Infinity, Infinity, Infinity], top = [-Infinity, -Infinity, -Infinity];
  for (const v of order) for (let k = 0; k < 3; k++) { origin[k] = Math.min(origin[k]!, m.position[v * 3 + k]!); top[k] = Math.max(top[k]!, m.position[v * 3 + k]!); }
  for (let k = 0; k < 3; k++) origin[k] = Math.round(origin[k]! * 1e4) / 1e4;
  const step = Math.max(m.step ?? 0.0008, Math.ceil((Math.max(...top.map((v, k) => v - origin[k]!)) / 8191) * 1e5) / 1e5);
  const deltas = (list: number[], value: (v: number, axis: number) => number, size: number) => { const w = new VarWriter(); for (let axis = 0; axis < size; axis++) { let was = 0; for (const v of list) { const q = Math.round(value(v, axis)); w.signed(q - was); was = q; } } return Uint8Array.from(w.bytes); };
  // Häufige Farbflächen bekommen kleine Nummern, die passen in ein Byte
  const uses = m.head.looks.map(() => 0), looks = new VarWriter(); for (const v of order) uses[m.look[v]!]!++;
  const rank = uses.map((_, i) => i).sort((a, b) => uses[b]! - uses[a]! || a - b), rankOf = new Map(rank.map((l, i) => [l, i])); for (const v of order) looks.unsigned(rankOf.get(m.look[v]!)!);
  const bones: number[] = [];
  if (m.skinIndex && m.skinWeight) for (const v of spots) {
    const l = [0, 1, 2, 3].map((k) => ({ bone: m.skinIndex![v * 4 + k]!, w: byte(m.skinWeight![v * 4 + k]! * 255) })).filter((e) => e.w > 0).sort((a, b) => b.w - a.w || a.bone - b.bone);
    // Der letzte Knochen bekommt den Rest, die Summe stimmt also immer
    bones.push(l.length); l.forEach((e, i) => { bones.push(e.bone); if (i < l.length - 1) bones.push(e.w); });
  }
  const fresh = { n: 0 }, tri = { far: writeTriangles(far, fresh), mid: writeTriangles(mid, fresh), near: writeTriangles(near, fresh) };
  const fields: Record<Field, Uint8Array> = {
    place: Uint8Array.from(refs.bytes), position: deltas(spots, (v, k) => (m.position[v * 3 + k]! - origin[k]!) / step, 3),
    look: Uint8Array.from(looks.bytes), shade: Uint8Array.from(spots, (v) => byte((m.shade[v]! / 1.4) * 255)), thick: Uint8Array.from(spots, (v) => byte(m.thick[v]! / THICK_STEP)),
    bones: Uint8Array.from(bones), ...tri,
  };

  const round = (x: number) => Math.round(x * 1e4) / 1e4, { lining: _inner, ...own } = m.head as typeof m.head & { lining?: unknown }, head: ModelHead = { ...own, charts: m.head.charts.map(({ o, x, y, z, r }) => ({ o: o.map(round), x: x.map(round), y: y.map(round), z: z.map(round), r: round(r) }) as Chart), looks: shortened(rank.filter((l) => uses[l]).map((i) => m.head.looks[i]!).map((l) => ({ ...l, c: l.c.map(round) as [number, number, number] }))), ...(m.head.rest ? { rest: m.head.rest.map((x) => Math.round(x * 1e5) / 1e5) } : {}), n, places: spots.length, origin, step };
  const text = new TextEncoder().encode(JSON.stringify(head)), size = 8 + text.length + FIELDS.reduce((s, f) => s + 4 + fields[f].length, 0), out = new Uint8Array(size), view = new DataView(out.buffer); // ohne Node-Buffer: der Editor schreibt im Browser
  view.setUint32(0, MAGIC, true); view.setUint32(4, text.length, true); out.set(text, 8);
  let at = 8 + text.length; for (const f of FIELDS) { view.setUint32(at, fields[f].length, true); out.set(fields[f], at + 4); at += 4 + fields[f].length; }
  return out;
}
