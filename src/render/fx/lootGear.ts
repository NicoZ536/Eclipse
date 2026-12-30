/** Bodenstücke aus Bauplänen: dieselben Körper wie an der Figur, auf einheitliche Größe gebracht. Edles nimmt die Farbe der Seltenheit an. */
import * as THREE from 'three';
import { colorsOf, squeezed, twinOf, type ItemLook, type Palette, type Solid, type Tone } from '../../data/items/looks/solids';
import { Geo, SURF, washColor, type Paint } from '../geo/Geo';
import { Part, lathe, tube, type V3 } from '../geo/Part';
import { slab } from '../geo/slab';
import type { GroundTones } from '../imported/build';
import type { MeshData } from '../imported/format';

const SURFACE: Record<Tone, number> = { steel: SURF.metal, dark: SURF.metal, trim: SURF.metal, edge: SURF.metal, grip: SURF.cloth, cloth: SURF.cloth, wood: SURF.wood, bone: SURF.plain, stone: SURF.stone, glow: SURF.plain };
const paint = (c: Palette, m: Tone): Paint => (m === 'glow' ? { c: '#ffffff', glow: 0.6, edge: 0.6 } : { c: c[m], lo: '#1f1a2a', vary: 0.12, edge: 0.7, surf: SURFACE[m], gloss: SURFACE[m] === SURF.metal ? 0.75 : 0.2, vivid: m === 'trim' || m === 'cloth' });
/** Dieselben Farben für Stücke, deren Form aus einer Datei kommt */
export const groundTones = (look: ItemLook): GroundTones => { const c = colorsOf(look); return (m) => (m === 'glow' ? { c: [1, 1, 1], glow: 0.6, surf: SURF.plain } : { c: washColor(c[m], m === 'trim' || m === 'cloth'), glow: 0, surf: SURFACE[m] }); };
/** Schmaleres (m) bekommt keine Fase: Bei Schriftzeilen und Notenlinien wäre sie wenige Millimeter breit */
const FINE = 0.022;
const plate = (pts: readonly (readonly [number, number])[], d: number, z = 0): Part => { const span = (k: 0 | 1) => { const l = pts.map((q) => q[k]); return Math.max(...l) - Math.min(...l); }, g = slab(pts, d, z, Math.min(span(0), span(1)) >= FINE), p = new Part(); p.v = g.v.flat(); for (const { f } of g.faces) p.f.push(...f); return p; };
/** Doppelspitze für Edelsteine */
const jewel = (r: number, h: number): Part => { const p = new Part(), n = 5, a = p.vert(0, -h, 0), b = p.vert(0, h, 0), lo: number[] = [], hi: number[] = []; for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2; lo.push(p.vert(Math.sin(w) * r, -h * 0.1, Math.cos(w) * r)); hi.push(p.vert(Math.sin(w) * r * 0.92, h * 0.16, Math.cos(w) * r * 0.92)); } for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.tri(a, lo[m]!, lo[i]!); p.quad(lo[i]!, lo[m]!, hi[m]!, hi[i]!); p.tri(hi[i]!, hi[m]!, b); } return p; };
/** Drehreihenfolge wie in Sculpt.at: erst Roll, dann Nick, dann Gier */
const turn = (p: Part, [x, y, z]: readonly [number, number, number]): Part => { if (z) p.rotZ(z); if (x) p.rotX(x); if (y) p.rotY(y); return p; };
type Place = (p: Part) => Part;
/** Lange Kurven am Boden nur mit jedem zweiten Punkt */
const thinned = <T>(l: readonly T[]): T[] => (l.length > 4 ? l.filter((_, i) => i % 2 === 0 || i === l.length - 1) : [...l]);
const extent = (p: Part): number => { let m = 0; for (let a = 0; a < 3; a++) { let lo = Infinity, hi = -Infinity; for (let i = a; i < p.v.length; i += 3) { lo = Math.min(lo, p.v[i]!); hi = Math.max(hi, p.v[i]!); } m = Math.max(m, hi - lo); } return m; };
type Piece = [Part, Tone, /** eigene Farbe statt der des Stoffs */ string?];
/** Form aus einer Modelldatei, die im Bodenstück an die Stelle ihres Bauplans tritt: `of` sind die Körper, die sie ersetzt */
interface Swap { of: readonly Solid[]; file: MeshData; /** Netzstufe */ level: 1 | 2 }
/** Dateien eines Stücks: das Stück selbst und sein Gegenstück der linken Hand (`#side`) */
export interface GroundFiles { main: MeshData; side?: MeshData | undefined }
/** Steckt das Stück in seinem Bodenbild an Rumpf, Hand, Bein oder Fuß? Dann liegt es auch mit Modelldatei daran. */
export const inBody = ({ item, main }: ItemLook): boolean => { const deep = (l: readonly Solid[]): boolean => l.some((q) => q.k === 'group' && (q.items.some((e) => main.includes(e)) || deep(q.items))); return !!item && deep(item); };
/** Netz der Datei, je Farbe ein Teil */
function filed({ lists, look, looks, position }: MeshData, level: 1 | 2): Piece[] {
  const parts = new Map<number, { p: Part; known: Map<number, number> }>(), list = lists[level];
  for (let t = 0; t < list.length; t += 3) {
    const k = look[list[t]!]!; let e = parts.get(k); if (!e) parts.set(k, (e = { p: new Part(), known: new Map() }));
    const own = e, at = (v: number) => { let i = own.known.get(v); if (i === undefined) own.known.set(v, (i = own.p.vert(position[v * 3]!, position[v * 3 + 1]!, position[v * 3 + 2]!))); return i; };
    own.p.tri(at(list[t]!), at(list[t + 1]!), at(list[t + 2]!));
  }
  return [...parts].map(([k, { p }]) => { const l = looks[k]!; return l.tone ? [p, l.tone] : [p, 'cloth', `#${new THREE.Color(...l.c).getHexString()}`]; });
}
function collect(all: readonly Solid[], at: Place, out: Piece[], swaps: readonly Swap[] = []) {
  let items = all;
  for (const swap of swaps) {
    if (all.some((q) => swap.of.includes(q))) { items = items.filter((q) => !swap.of.includes(q)); for (const [p, m, c] of filed(swap.file, swap.level)) out.push([at(p), m, c]); continue; }
    for (const q of all) { if (q.k !== 'group' || !items.includes(q) || !q.items.some((e) => swap.of.includes(e))) continue; const twin = twinOf(q, all); if (twin) { items = items.filter((e) => e !== twin); collect([q], (p) => at(p.scale(-1, 1, 1)), out, swaps); } }
  }
  for (const q of items) switch (q.k) {
    case 'blade': { const l = q.st.map(([y, a]): [number, number] => [-a, y]).reverse(), r = q.st.map(([y, , b]): [number, number] => [b, y]); out.push([at(plate([...r, ...l], q.t * 2.6)), q.m]);
      if (q.core) { const w = q.st.slice(0, -1).map(([y, a, b]) => [y, (b - a) / 2, (a + b) * 0.075] as const); out.push([at(plate([...w.map(([y, x, k]): [number, number] => [x + k, y]), ...w.map(([y, x, k]): [number, number] => [x - k, y]).reverse()], q.t * 3.1)), q.core]); } break; }
    case 'plate': out.push([at(plate(q.pts, q.d, q.z)), q.m]); break;
    case 'lathe': { const up = q.pts[q.pts.length - 1]![1] >= q.pts[0]![1], p = lathe(q.pts, q.pts.reduce((m, [r]) => Math.max(m, r), 0) < 0.045 ? 5 : Math.min(8, q.n ?? 8), 0, true).scale(1, 1, q.sz ?? 1); out.push([at(up ? p : p.flip()), q.m]); break; }
    case 'tube': out.push([at(tube(thinned(q.pts as V3[]), q.pts.length > 4 ? thinned(q.r.length === q.pts.length ? q.r : q.pts.map((_, i) => q.r[Math.min(i, q.r.length - 1)]!)) : q.r, Math.max(...q.r) < 0.022 ? 4 : 5)), q.m]); break;
    case 'gem': out.push([at(turn(jewel(q.r, q.h), q.rot ?? [0, 0, 0]).move(...q.at)), q.m]); break;
    case 'ring': { const n = q.R < 0.05 ? 6 : 10, p: V3[] = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * q.R, v = Math.sin(a) * q.R; return q.ax === 'y' ? [u, 0, v] : q.ax === 'x' ? [0, u, v] : [u, v, 0]; }); out.push([at(tube(p, [q.r], q.R < 0.05 ? 3 : 4).move(...q.at)), q.m]); break; }
    case 'group': collect(q.items, (p) => at(turn(p.scale(q.s ?? 1), q.rot ?? [0, 0, 0]).move(...q.at)), out, swaps); break;
  }
}
/** Körper eines Stücks in seiner wahren Größe mit Anstrich und Stoff, für die Objektwerkstatt */
export function looseParts(items: readonly Solid[], look: ItemLook): [Part, Paint, Tone][] { const out: Piece[] = [], c = colorsOf(look); collect(items, (p) => p, out); return out.map(([p, m]) => [p, paint(c, m), m]); }
/** Größte Ausdehnung am Boden in Metern */
const SIZE = 1.18, SMALL = 0.82, /** Kleineres sieht am Boden niemand */ TINY = 0.075;
/** Maßstab eines Stücks der Breite w und Höhe h; Langes wird etwas kräftiger, sonst bleibt vom Stab nur ein Strich */
export const groundSize = (w: number, h: number) => ({ k: (h > w * 1.6 ? SIZE : SMALL) / Math.max(w, h), slim: h > w * 4 ? 1.5 : h > w * 2.4 ? 1.25 : 1 });
export function gearGeometry(look: ItemLook, seed = 1, files?: GroundFiles): THREE.BufferGeometry {
  const level = files?.side ? 2 : 1 /* zwei Dateien: je das grobe Netz, zusammen so viel wie ein einzelnes Stück */, swaps: Swap[] = files ? [{ of: look.main, file: files.main, level }, ...(files.side && look.side && look.side !== look.main ? [{ of: look.side, file: files.side, level } as const] : [])] : [], parts: Piece[] = [], c = colorsOf(look), g = new Geo(seed); collect(look.item ?? [...look.main, ...(look.side ?? [])] /* `item` ordnet das Gegenstück schon ein */, (p) => (look.squeeze === undefined ? p : p.map((x, y, z) => [x, squeezed(look, y), z])), parts, swaps);
  const fit = (l: typeof parts) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const [p] of l) for (let i = 0; i < p.v.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a]!, p.v[i]!); hi[a] = Math.max(hi[a]!, p.v[i]!); }
    const w = hi[0]! - lo[0]!, h = hi[1]! - lo[1]!; return { ...groundSize(w, h), mid: lo.map((v, i) => (v + hi[i]!) / 2) }; };
  const all = fit(parts), kept = parts.filter(([p]) => extent(p) * all.k > TINY), { k, slim, mid } = fit(kept); // ohne Feinstes füllt der Rest die ganze Größe
  for (const [p, m, own] of kept) g.add(p.map((x, y, z) => [(x - mid[0]!) * k * slim, (y - mid[1]!) * k, (z - mid[2]!) * k * slim]), own ? { ...paint(c, m), c: own } : paint(c, m));
  return g.build(false);
}
