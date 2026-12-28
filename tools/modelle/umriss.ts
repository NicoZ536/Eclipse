/** Umrisse eines Gegenstandsmodells für sein Zeichen im Gepäck: Vorderansicht als Raster, je Stoff eine Fläche samt Schattenhälfte. */
import { readFileSync } from 'node:fs';
import { Color } from 'three';
import { findBase } from '../../src/data/items';
import { OUTLINE_KINDS, outlineKind, stepped, type Outline, type OutlineKind, type Outlines } from '../../src/data/items/looks/outlines';
import type { Tone } from '../../src/data/items/looks/solids';
import { decodeModel, type MeshData } from '../../src/render/imported/format';
import { IMPORTED } from '../../src/render/imported/table';

type Point = [number, number];
/** Rasterpunkte auf der längsten Seite */
const CELLS = 220;
/** Kleinere Flächen (Rasterpunkte) verschwimmen im Zeichen */
const LEAST = 26;
/** Ab dieser Größe zählen neben dem größten Loch auch weitere, etwa zwischen Speichen */
const OPENING = 120;
/** Erlaubte Abweichung beim Glätten (Rasterpunkte) */
const LOOSE = 0.9;

interface Raster { width: number; height: number; /** Stoff je Punkt, −1 = leer */ tone: Int16Array; /** zeigt nach rechts */ right: Uint8Array; depth: Float32Array; at: (x: number, y: number) => Point }

/** Zeichnet die feinste Stufe von vorn; vorn gewinnt */
function rasterOf(d: MeshData, toneOf: (look: number) => number): Raster {
  const p = d.position, list = d.lists[0], low = [Infinity, Infinity], high = [-Infinity, -Infinity];
  for (const v of list) for (const k of [0, 1]) { low[k] = Math.min(low[k]!, p[v * 3 + k]!); high[k] = Math.max(high[k]!, p[v * 3 + k]!); }
  const step = Math.max(high[0]! - low[0]!, high[1]! - low[1]!) / CELLS, width = Math.ceil((high[0]! - low[0]!) / step) + 3, height = Math.ceil((high[1]! - low[1]!) / step) + 3;
  const tone = new Int16Array(width * height).fill(-1), right = new Uint8Array(width * height), depth = new Float32Array(width * height).fill(-Infinity);
  for (let t = 0; t < list.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((e) => { const v = list[t + e]! * 3; return [(p[v]! - low[0]!) / step + 1, (p[v + 1]! - low[1]!) / step + 1, p[v + 2]!] as const; }) as [Corner, Corner, Corner];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (area <= 1e-9) continue; // Rückseite
    const u = [b[0] - a[0], (b[2] - a[2]) / step, c[0] - a[0], (c[2] - a[2]) / step] as const, slope = (b[1] - a[1]) * u[3] - u[1] * (c[1] - a[1]), kind = toneOf(d.look[list[t]!]!);
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
        const wb = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area, wc = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
        if (wb < -1e-6 || wc < -1e-6 || wb + wc > 1 + 1e-6) continue;
        const z = a[2] + (b[2] - a[2]) * wb + (c[2] - a[2]) * wc, i = y * width + x;
        if (z > depth[i]!) { depth[i] = z; tone[i] = kind; right[i] = slope > 0 ? 1 : 0; }
      }
    }
  }
  return { width, height, tone, right, depth, at: (x, y) => [low[0]! + (x - 1) * step, low[1]! + (y - 1) * step] };
}
type Corner = readonly [x: number, y: number, z: number];

/** Zusammenhängende Felder, für die `want` gilt */
function regions(r: Raster, want: (i: number) => boolean): number[][] {
  const seen = new Uint8Array(r.tone.length), out: number[][] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !want(start)) continue;
    const cells = [start]; seen[start] = 1;
    for (let k = 0; k < cells.length; k++) for (const next of [cells[k]! - 1, cells[k]! + 1, cells[k]! - r.width, cells[k]! + r.width]) if (next >= 0 && next < seen.length && !seen[next] && want(next)) { seen[next] = 1; cells.push(next); }
    if (cells.length >= LEAST) out.push(cells);
  }
  return out;
}
/** Ränder eines Felds als geschlossene Linienzüge auf den Feldecken, der äußere zuerst */
function rings(r: Raster, cells: readonly number[]): Point[][] {
  const own = new Set(cells), next = new Map<number, number[]>(), corner = (x: number, y: number) => y * (r.width + 1) + x;
  const edge = (from: number, to: number) => next.set(from, [...(next.get(from) ?? []), to]);
  for (const i of cells) {
    const x = i % r.width, y = (i / r.width) | 0;
    if (!own.has(i - r.width)) edge(corner(x, y), corner(x + 1, y));
    if (!own.has(i + 1)) edge(corner(x + 1, y), corner(x + 1, y + 1));
    if (!own.has(i + r.width)) edge(corner(x + 1, y + 1), corner(x, y + 1));
    if (!own.has(i - 1)) edge(corner(x, y + 1), corner(x, y));
  }
  const out: Point[][] = [];
  while (next.size) {
    const first = next.keys().next().value!, ring: Point[] = []; let at = first;
    do { const list = next.get(at)!, to = list.pop()!; if (!list.length) next.delete(at); ring.push([(at % (r.width + 1)) - 0.5, ((at / (r.width + 1)) | 0) - 0.5]); at = to; } while (at !== first);
    out.push(ring);
  }
  return out.sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a)));
}
const areaOf = (l: readonly Point[]) => l.reduce((sum, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]!; return sum + (x * v - u * y) / 2; }, 0);

/** Treppen des Rasters mitteln, dann nach Douglas und Peucker ausdünnen */
function smooth(ring: readonly Point[]): Point[] {
  const n = ring.length, soft = ring.map((_, i): Point => { const near = [-2, -1, 0, 1, 2].map((k) => ring[(i + k + n) % n]!); return [near.reduce((s, p) => s + p[0], 0) / 5, near.reduce((s, p) => s + p[1], 0) / 5]; });
  let far = 0; soft.forEach((p, i) => { if (Math.hypot(p[0] - soft[0]![0], p[1] - soft[0]![1]) > Math.hypot(soft[far]![0] - soft[0]![0], soft[far]![1] - soft[0]![1])) far = i; });
  return [...thin(soft.slice(0, far + 1)).slice(0, -1), ...thin([...soft.slice(far), soft[0]!]).slice(0, -1)];
}
function thin(line: Point[]): Point[] {
  const a = line[0]!, b = line[line.length - 1]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let most = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) { const p = line[i]!, off = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1])) / length; if (off > most) { most = off; at = i; } }
  return most <= LOOSE ? [a, b] : [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))];
}

/** Blick durch eine kleine Öffnung (Gitter, Laterne): Eine Fläche spart nur ihr größtes Loch und weitere ab `OPENING` aus, die übrigen erscheinen als dunkler Grund */
const GAP = '#2a2436';
/** Farbe einer Fläche ohne Stoff, wie sie im Zeichen steht */
const hex = (c: readonly number[]): string => '#' + new Color(c[0]!, c[1]!, c[2]!).getHexString();
/** Meter in ganze Millimeter, ohne −0 (JSON kennt sie nicht) */
const whole = (v: number) => Math.round(v * 1000) || 0;
/** Punkt aus der Mitte eines Felds: Es schrumpft vom Rand her, bis nichts bliebe. Ein Randpunkt läge nach dem Glätten womöglich schon außerhalb seines Umrisses. */
function heart(r: Raster, cells: readonly number[]): Point {
  let left = new Set(cells);
  for (;;) { const next = new Set([...left].filter((i) => left.has(i - 1) && left.has(i + 1) && left.has(i - r.width) && left.has(i + r.width))); if (!next.size) break; left = next; }
  const [first] = left; return r.at(first! % r.width, (first! / r.width) | 0);
}
/** Flächen von hinten nach vorn. Lagen in Millimetern, im selben Rahmen wie der Bauplan. */
export function outlineOf(d: MeshData): Outline[] {
  const own = d.looks.map((l) => l.tone ?? hex(l.c)), kinds = [...new Set(own)], r = rasterOf(d, (look) => kinds.indexOf(own[look]!));
  const flat = (ring: readonly Point[]) => smooth(ring).flatMap(([x, y]) => r.at(x, y).map((v) => whole(v)));
  /** Schmale Streifen fallen beim Ausdünnen zu einer Linie zusammen und haben keine Fläche mehr */
  const solid = (pts: readonly number[] | undefined) => !!pts && pts.length >= 6;
  const rim = (i: number) => i % r.width === 0 || i % r.width === r.width - 1 || i < r.width || i >= r.tone.length - r.width;
  // Durchblicke: Am liebsten bleiben sie offen; deckt eine Fläche sie zu, weil sie zu klein zum Aussparen sind, erscheinen sie als dunkler Grund
  const openings = regions(r, (i) => r.tone[i] === -1).filter((cells) => cells.length >= LEAST * 2 && !cells.some(rim)).map((cells) => ({ ring: rings(r, cells)[0]!, inside: heart(r, cells).map(whole) })), empty = new Set(openings.map(({ ring }) => Math.abs(areaOf(ring))));
  const faces = kinds.flatMap((kind, k) => regions(r, (i) => r.tone[i] === k).map((cells): Outline => {
    const [outer, ...holes] = rings(r, cells), own = new Set(cells), big = holes.filter((h) => Math.abs(areaOf(h)) >= LEAST), hole = big.find((h) => empty.has(Math.abs(areaOf(h)))) ?? big[0], more = big.filter((h) => h !== hole && Math.abs(areaOf(h)) >= OPENING && empty.has(Math.abs(areaOf(h))));
    // Beide Seiten eines Grats: Nur wenn jede einen nennenswerten Teil einnimmt, trägt eine davon Schatten
    const sides = [0, 1].map((side) => regions(r, (i) => own.has(i) && r.right[i] === side).sort((a, b) => b.length - a.length)[0]), ridge = sides.every((s) => s && s.length > cells.length * 0.18);
    return { ...(kind.startsWith('#') ? { m: 'cloth' as const, c: kind } : { m: kind as Tone }), z: whole(cells.reduce((sum, i) => sum + r.depth[i]!, 0) / cells.length), pts: flat(outer!), ...(hole ? { hole: flat(hole) } : {}), ...(more.length ? { more: more.map(flat) } : {}), ...(ridge && !hole ? { halves: [flat(rings(r, sides[0]!)[0]!), flat(rings(r, sides[1]!)[0]!)] as [number[], number[]] } : {}) };
  }));
  const gaps = openings.filter(({ inside }) => faces.some((f) => around(f.pts, inside) && ![f.hole, ...(f.more ?? [])].some((h) => h && around(h, inside)))).map(({ ring }): Outline => ({ m: 'cloth', c: GAP, z: -9999, pts: flat(ring) }));
  return ordered([...faces, ...gaps].filter((o) => solid(o.pts)).map(({ hole, more, halves, ...o }): Outline => ({ ...o, ...(solid(hole) ? { hole, ...(more?.some(solid) ? { more: more.filter(solid) } : {}) } : {}), ...(halves?.every(solid) ? { halves } : {}) })));
}
/** Ist der erste Punkt von `inner` von `outer` umschlossen? */
function around(outer: readonly number[], inner: readonly number[]): boolean {
  const [x, y] = [inner[0]!, inner[1]!]; let odd = false;
  for (let i = 0, k = outer.length - 2; i < outer.length; k = i, i += 2) { const [ax, ay, bx, by] = [outer[i]!, outer[i + 1]!, outer[k]!, outer[k + 1]!]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
}
/** Reihenfolge der Tiefe nach; was eine andere Fläche umrahmt (Scheiben, Augen), kommt immer nach ihr, denn eine Fläche spart nur ihr größtes Loch aus */
function ordered(list: readonly Outline[]): Outline[] {
  const size = (o: Outline) => Math.abs(areaOf(Array.from({ length: o.pts.length / 2 }, (_, i): Point => [o.pts[i * 2]!, o.pts[i * 2 + 1]!]))), done: { o: Outline; layer: number }[] = [];
  for (const { o } of list.map((o) => ({ o, area: size(o) })).sort((a, b) => b.area - a.area)) done.push({ o, layer: Math.max(o.z, ...done.filter((d) => around(d.o.pts, o.pts)).map((d) => d.layer + 1)) });
  return done.sort((a, b) => a.layer - b.layer).map((d) => ({ ...d.o, z: d.layer }));
}

/** Dreht ein Stück um die Hochachse, ehe es gezeichnet wird */
const turned = (d: MeshData, angle: number): MeshData => { const position = new Float32Array(d.position), c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < position.length; i += 3) { position[i] = d.position[i]! * c + d.position[i + 2]! * s; position[i + 2] = d.position[i + 2]! * c - d.position[i]! * s; } return { ...d, position }; };
/** Stiefel stehen im Gepäck schräg wie im Bauplan (looks/armor.ts), von vorn sähe man nur die Spitze */
const BOOT_TURN = 1.05;
/** Fassung für die Datei: Schritte statt Lagen */
export const packed = (list: readonly Outline[]): Outline[] => list.map((o) => ({ ...o, pts: stepped(o.pts), ...(o.hole ? { hole: stepped(o.hole) } : {}), ...(o.more ? { more: o.more.map(stepped) } : {}), ...(o.halves ? { halves: [stepped(o.halves[0]), stepped(o.halves[1])] as [number[], number[]] } : {}) }));

/** Umrisse jeder Datei, die ein Gegenstand benutzt, nach Art. Teile eines Stücks (`id#side`) gehören zur Art des Stücks. */
export function allOutlines(): Record<OutlineKind, Outlines> {
  const out = Object.fromEntries(OUTLINE_KINDS.map((k) => [k, {}])) as Record<OutlineKind, Outlines>;
  for (const [id, name] of Object.entries(IMPORTED.items).sort(([, a], [, b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const base = findBase(id.split('#')[0]!); if (!base) throw new Error(`Unbekannter Gegenstand: ${id}`);
    const known = out[outlineKind(base.slot)]; if (known[name]) continue;
    const d = decodeModel(new Uint8Array(readFileSync(`src/render/imported/data/${name}.bin`)).buffer); known[name] = outlineOf(base.slot === 'boots' ? turned(d, BOOT_TURN) : d);
  }
  return out;
}
