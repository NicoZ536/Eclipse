/** Umrisse der gezeichneten Modelle für den Kartenbau: Raster von 20 cm mit sechs Höhenstufen (data/outlines, erzeugt aus den Modellen). */
import type { Interactable, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { OUTLINES, THINGS, type Outline } from '../../../data/outlines';
import { crowns, mingles } from './mingle';

/** Kante einer Zelle in Metern */ export const SIZE = 0.2;
/** Grenzen der Höhenstufen. Was flacher liegt als die unterste, darf unter anderem liegen */ export const LAYERS = [0.15, 0.5, 1, 1.6, 2.4, 3.3, 4.2];
/** So viel Fläche in m² dürfen sich zwei Umrisse teilen: Die Raster sind gröber als die Modelle, knapp aneinander ist erlaubt */ const TOUCH = 0.07;

export interface Shape { /** Mitten der belegten Zellen */ xs: Float32Array; zs: Float32Array; bits: Uint8Array; /** dasselbe als Raster */ x0: number; z0: number; w: number; h: number; grid: Uint8Array; reach: number; /** Fläche in Bodennähe, m² */ foot: number }
/** Ein Umriss an seinem Platz */
export interface Spot { kind: string; x: number; z: number; rot: number; scale: number; shape: Shape; /** gehört zum Kartenrand */ edge?: boolean }

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const shapes = new Map<Outline, Shape>();
function decode(o: Outline): Shape {
  const known = shapes.get(o); if (known) return known; const [x0, z0, w, s] = o, grid = new Uint8Array(s.length), at: number[] = []; for (let i = 0; i < s.length; i++) if ((grid[i] = CODE.indexOf(s[i]!))) at.push(i);
  const n = at.length, r: Shape = { xs: new Float32Array(n), zs: new Float32Array(n), bits: new Uint8Array(n), x0, z0, w, h: w ? s.length / w : 0, grid, reach: 0, foot: 0 };
  at.forEach((i, k) => { const x = (r.xs[k] = ((i % w) + x0 + 0.5) * SIZE), z = (r.zs[k] = (Math.floor(i / w) + z0 + 0.5) * SIZE); r.bits[k] = grid[i]!; r.reach = Math.max(r.reach, hypot(x, z)); if (grid[i]! & 3) r.foot += SIZE * SIZE; });
  r.reach += SIZE * 0.7; shapes.set(o, r); return r;
}
/** Kennung des Umrisses eines Objekts; null = es hat kein eigenes Bild oder liegt flach am Boden */
export function thingKey(i: Pick<Interactable, 'kind' | 'data'>): string | null {
  const d = i.data ?? {};
  switch (i.kind) {
    case 'chest': return `chest_${Math.max(0, Math.min(5, Math.round(Number(d.tier) || 0)))}`;
    case 'breakable': return `breakable_${d.look === 'urn' || d.look === 'crate' ? d.look : 'barrel'}`;
    case 'resource': return `resource_${d.resource ?? 'moonwood'}`;
    case 'npc': case 'lost_soul': return 'person';
    case 'lever': return d.bellows || d.door === 'kiln' ? 'lever_bellows' : 'lever';
    case 'ice_door': return d.exit ? 'ice_door_exit' : 'ice_door';
    case 'campfire': return d.prop ? null : 'campfire';
    case 'quest': return d.help ? null : d.look === 'cage' ? 'quest_cage' : d.look === 'arch' ? 'quest_arch' : null;
    default: return i.kind;
  }
}
export function thingSpot(i: Pick<Interactable, 'kind' | 'data' | 'x' | 'z' | 'rot'>): Spot | null {
  const k = thingKey(i), scale = Number(i.data?.scale) || 1, o = k ? THINGS[k] : i.kind === 'quest' && !i.data?.help ? OUTLINES[String(i.data?.look ?? 'rune_stone')]?.[0] : undefined;
  // Der Käfig dreht seine Lücke zur Kamera, gleich wie er steht
  return o ? { kind: i.kind, x: i.x, z: i.z, rot: k === 'quest_cage' ? Math.PI / 4 : i.rot, scale, shape: decode(o) } : null;
}
export function shapeOf(kind: string, variant: number): Shape | null { const l = OUTLINES[kind]; return l?.length ? decode(l[((variant % l.length) + l.length) % l.length]!) : null; }
export function propSpot(p: Pick<PropPlacement, 'kind' | 'variant' | 'x' | 'z' | 'rot' | 'scale'>): Spot | null { const shape = shapeOf(p.kind, p.variant); return shape && { kind: p.kind, x: p.x, z: p.z, rot: p.rot, scale: p.scale, shape }; }

/** Höhenstufen eines Modells in anderer Größe, gemessen in den Stufen der Welt */
const lifts = new Map<number, Uint8Array>();
function lift(scale: number): Uint8Array {
  const k = Math.round(scale * 10), known = lifts.get(k); if (known) return known; const n = LAYERS.length - 1, to: number[] = [], t = new Uint8Array(1 << n);
  for (let a = 0; a < n; a++) { let m = 0; for (let b = 0; b < n; b++) { const lo = Math.max((LAYERS[a]! * k) / 10, LAYERS[b]!), hi = Math.min((LAYERS[a + 1]! * k) / 10, LAYERS[b + 1]!); if (hi - lo > 0.3 * (LAYERS[b + 1]! - LAYERS[b]!)) m |= 1 << b; } to.push(m); }
  for (let v = 0; v < t.length; v++) for (let a = 0; a < n; a++) if (v & (1 << a)) t[v] = t[v]! | to[a]!; lifts.set(k, t); return t;
}
/** Fläche in m², auf der sich zwei Umrisse in gleicher Höhe decken */
export function shared(a: Spot, b: Spot): number {
  const dx = a.x - b.x, dz = a.z - b.z, r = a.shape.reach * a.scale + b.shape.reach * b.scale; if (dx * dx + dz * dz > r * r) return 0;
  if (a.shape.bits.length > b.shape.bits.length) return shared(b, a);
  const S = a.shape, T = b.shape, up = lift(a.scale), over = lift(b.scale), ca = Math.cos(a.rot) * a.scale, sa = Math.sin(a.rot) * a.scale, cb = Math.cos(b.rot) / (b.scale * SIZE), sb = Math.sin(b.rot) / (b.scale * SIZE), high = crowns(a.kind, b.kind) ? 7 : 63; let n = 0;
  for (let i = 0; i < S.bits.length; i++) { const lx = S.xs[i]!, lz = S.zs[i]!, x = dx + lx * ca + lz * sa, z = dz + lz * ca - lx * sa, u = Math.floor(x * cb - z * sb) - T.x0, v = Math.floor(x * sb + z * cb) - T.z0; if (u >= 0 && v >= 0 && u < T.w && v < T.h && up[S.bits[i]!]! & over[T.grid[v * T.w + u]!]! & high) n++; }
  return n * (SIZE * a.scale) ** 2;
}
/** Stecken die beiden ineinander? */
export const jammed = (a: Spot, b: Spot): boolean => !mingles(a.kind, b.kind, !!(a.edge || b.edge)) && shared(a, b) > TOUCH;
