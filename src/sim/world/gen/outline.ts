/** Umrisse der gezeichneten Modelle für den Kartenbau: Raster von 20 cm mit sechs Höhenstufen (data/outlines, erzeugt aus den Modellen). */
import { exact } from '../../../core/exact';
import type { Interactable, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import type { Outline } from '../../../data/outlines';
import { crowns, mingles } from './mingle';
import { outlines } from './outlineTable';

/** Kante einer Zelle in Metern */ export const SIZE = 0.2;
/** Grenzen der Höhenstufen. Was flacher liegt als die unterste, darf unter anderem liegen */ export const LAYERS = [0.06, 0.5, 1, 1.6, 2.4, 3.3, 4.2];
/** So viel Fläche in m² dürfen sich zwei Umrisse teilen: Die Raster sind gröber als die Modelle, knapp aneinander ist erlaubt */ const TOUCH = 0.02;

export interface Shape { /** Mitten der belegten Zellen */ xs: Float32Array; zs: Float32Array; bits: Uint8Array; /** dasselbe als Raster */ x0: number; z0: number; w: number; h: number; grid: Uint8Array; reach: number; /** Fläche in Bodennähe, m² */ foot: number }
/** Ein Umriss an seinem Platz */
export interface Spot { kind: string; x: number; z: number; rot: number; scale: number; /** eigene Höhenstreckung */ sy?: number; /** Standhöhe */ y?: number; /** steht im Rand, wo der Boden abfallen kann */ sag?: boolean; shape: Shape; /** gehört zum Kartenrand */ edge?: boolean; /** Objekt zum Benutzen: Daran wächst und weht nichts */ thing?: boolean }

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const shapes = new Map<Outline, Shape>();
function decode(o: Outline): Shape {
  const known = shapes.get(o); if (known) return known; const [x0, z0, w, s] = o, grid = new Uint8Array(s.length), at: number[] = []; for (let i = 0; i < s.length; i++) if ((grid[i] = CODE.indexOf(s[i]!))) at.push(i);
  const n = at.length, r: Shape = { xs: new Float32Array(n), zs: new Float32Array(n), bits: new Uint8Array(n), x0, z0, w, h: w ? s.length / w : 0, grid, reach: 0, foot: 0 };
  at.forEach((i, k) => { const x = (r.xs[k] = ((i % w) + x0 + 0.5) * SIZE), z = (r.zs[k] = (Math.floor(i / w) + z0 + 0.5) * SIZE); r.bits[k] = grid[i]!; r.reach = Math.max(r.reach, hypot(x, z)); if (grid[i]! & 3) r.foot += SIZE * SIZE; });
  r.reach += SIZE * 0.7; shapes.set(o, r); return r;
}
/** Einfacher Körper über die ganze Höhe: Riegel von `w` mal `d` Metern oder, mit gleichem `d`, eine runde Scheibe */
const slabs = new Map<string, Shape>();
export function slab(w: number, d: number, round = false): Shape {
  const W = Math.max(2, Math.round(w / SIZE)), H = Math.max(2, Math.round(d / SIZE)), key = `${W}/${H}/${round}`, known = slabs.get(key); if (known) return known; const x0 = -Math.floor(W / 2), z0 = -Math.floor(H / 2), all = (1 << (LAYERS.length - 1)) - 1, grid = new Uint8Array(W * H), at: number[] = [];
  for (let i = 0; i < grid.length; i++) { const x = ((i % W) + 0.5) / W - 0.5, z = (Math.floor(i / W) + 0.5) / H - 0.5; if (round && x * x + z * z > 0.25) continue; grid[i] = all; at.push(i); }
  const s: Shape = { xs: Float32Array.from(at, (i) => ((i % W) + x0 + 0.5) * SIZE), zs: Float32Array.from(at, (i) => (Math.floor(i / W) + z0 + 0.5) * SIZE), bits: new Uint8Array(at.length).fill(all), x0, z0, w: W, h: H, grid, reach: hypot(W / 2 + 1, H / 2 + 1) * SIZE, foot: at.length * SIZE * SIZE }; slabs.set(key, s); return s;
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
    case 'beat': return null; // Dinge der Abläufe sehen aus wie Requisiten, siehe thingSpot
    case 'campfire': return d.prop ? null : 'campfire';
    case 'quest': return d.help ? null : d.look === 'cage' ? 'quest_cage' : d.look === 'arch' ? 'quest_arch' : null;
    default: return i.kind;
  }
}
/** Blickrichtungen des Krans, rad, die liebste zuerst: Der Pfosten steht von der Kamera aus schräg hinter der Last, damit man den Ausleger sieht. Welche gilt, steht in `rot` */ export const HOIST_TURNS = [0.95, -0.95, 1.3, -1.3, 0.6, -0.6].map((a) => Math.PI / 4 + a);
/** Abstand des Kranpfostens hinter der Last, m: 0 für Käfige und hohe Lasten, 1 für Kisten und Fässer */ export const HOIST_BACK = [1.8, 1.4] as const;
/** halbe Breite des Schachts unter dem Kran, m */ export const HOIST_PIT = [1.06, 0.74] as const;
/** Schacht samt Rahmen als Umriss */ export const pitSpot = (x: number, z: number, rot: number, v: 0 | 1): Spot => ({ kind: 'pit', x, z, rot, scale: 1, shape: slab(HOIST_PIT[v] * 2 + 0.5, HOIST_PIT[v] * 2 + 0.3) });
export function thingSpot(i: Pick<Interactable, 'kind' | 'data' | 'x' | 'z' | 'rot'>): Spot | null {
  if (i.kind === 'rune_plate') return { kind: i.kind, x: i.x, z: i.z, rot: 0, scale: 1, shape: slab(2.4, 2.4, true) /* gerade Zellenzahl: sonst sitzt die Scheibe 10 cm neben ihrer Mitte */, thing: true }; // flach, aber man muss die Rune sehen
  if (i.data?.role === 'hoist' && i.data.bare) return null; /* nur ein Schacht */ if (i.data?.role === 'hoist') { const back = HOIST_BACK[i.data.small ? 1 : 0]!; return { kind: 'hoist', x: i.x - exact.sin(i.rot) * back, z: i.z - exact.cos(i.rot) * back, rot: i.rot, scale: 1, shape: slab(1.4, 0.4), thing: true }; } // nur der Pfosten, die Last selbst zählt als Ziel
  const { OUTLINES, THINGS } = outlines(), k = thingKey(i), scale = Number(i.data?.scale) || 1, o = k ? THINGS[k] : i.kind === 'quest' && !i.data?.help ? OUTLINES[String(i.data?.look ?? 'rune_stone')]?.[0] : i.kind === 'beat' && i.data?.look ? OUTLINES[String(i.data.look)]?.[0] : undefined;
  if (o && i.kind === 'sun_shutter') return { kind: 'shutter', x: i.x, z: i.z, rot: i.rot, scale, shape: decode(o) };
  // Der Käfig dreht seine Lücke zur Kamera, gleich wie er steht
  return o ? { kind: i.kind, x: i.x, z: i.z, rot: k === 'quest_cage' ? Math.PI / 4 : i.rot, scale, shape: decode(o), thing: true } : null;
}
export function shapeOf(kind: string, variant: number, /** mit Zweigen und Streben, für die Nachlese */ fine = false): Shape | null { const { FINE, OUTLINES } = outlines(), l = (fine && FINE[kind]) || OUTLINES[kind]; return l?.length ? decode(l[((variant % l.length) + l.length) % l.length]!) : null; }
export function propSpot(p: Pick<PropPlacement, 'kind' | 'variant' | 'x' | 'z' | 'rot' | 'scale'>, fine = false): Spot | null { const shape = shapeOf(p.kind, p.variant, fine); return shape && { kind: p.kind, x: p.x, z: p.z, rot: p.rot, scale: p.scale, shape }; }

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
  const S = a.shape, T = b.shape, up = lift(a.scale), over = lift(b.scale), ca = exact.cos(a.rot) * a.scale, sa = exact.sin(a.rot) * a.scale, cb = exact.cos(b.rot) / (b.scale * SIZE), sb = exact.sin(b.rot) / (b.scale * SIZE), high = crowns(a.kind, b.kind) ? 7 : 63; let n = 0;
  for (let i = 0; i < S.bits.length; i++) { const lx = S.xs[i]!, lz = S.zs[i]!, x = dx + lx * ca + lz * sa, z = dz + lz * ca - lx * sa, u = Math.floor(x * cb - z * sb) - T.x0, v = Math.floor(x * sb + z * cb) - T.z0; if (u >= 0 && v >= 0 && u < T.w && v < T.h && up[S.bits[i]!]! & over[T.grid[v * T.w + u]!]! & high) n++; }
  return n * (SIZE * a.scale) ** 2;
}
/** Wie `lift`, aber auch angeschnittene Stufen zählen, gerechnet ab dem höheren der beiden Standorte (`base`), mit einer Stufe über 4,2 m. `sag`: Der Boden kann dort bis so tief liegen */
const HIGH = [...LAYERS, 5.4], SAG = 0.8, wides = new Map<number, Uint8Array>();
function wide(s: Spot, base: number, sag: boolean): Uint8Array {
  const k = Math.round((s.sy ?? s.scale) * 10), y = Math.max(-499, Math.round(((s.y ?? 0) - base) * 10)), key = (k * 1000 + y + 500) * 2 + (sag ? 1 : 0), known = wides.get(key); if (known) return known; const n = LAYERS.length - 1, to: number[] = [], t = new Uint8Array(1 << n);
  for (let a = 0; a < n; a++) { const lo = (LAYERS[a]! * k + y) / 10 - (sag ? SAG : 0), hi = (LAYERS[a + 1]! * k + y) / 10; let m = 0; for (let b = 0; b < HIGH.length - 1; b++) if (Math.min(hi, HIGH[b + 1]!) - Math.max(lo, HIGH[b]!) > 0.06) m |= 1 << b; to.push(m); }
  for (let v = 0; v < t.length; v++) for (let a = 0; a < n; a++) if (v & (1 << a)) t[v] = t[v]! | to[a]!; wides.set(key, t); return t;
}
/** Halbe Zelle: so ungenau ist das Raster gegenüber dem Modell */ const BLUR = SIZE / 2;
/** Strenge Fassung von `shared`: Fläche samt der Unschärfe des Rasters. Null heißt, dass sich auch die Modelle nicht berühren. */
export function close(a: Spot, b: Spot): number {
  const dx = a.x - b.x, dz = a.z - b.z, r = a.shape.reach * a.scale + b.shape.reach * b.scale + SIZE; if (dx * dx + dz * dz > r * r) return 0; if (a.shape.bits.length > b.shape.bits.length) return close(b, a);
  /* Auf einer Böschung steht mal das eine, mal das andere tiefer */ if (a.sag && b.sag) return Math.max(close({ ...a, sag: false }, b), close(a, { ...b, sag: false }));
  const S = a.shape, T = b.shape, base = Math.max(a.y ?? 0, b.y ?? 0), up = wide(a, base, !!a.sag), over = wide(b, base, !!b.sag), ca = exact.cos(a.rot) * a.scale, sa = exact.sin(a.rot) * a.scale, cb = exact.cos(b.rot) / (b.scale * SIZE), sb = exact.sin(b.rot) / (b.scale * SIZE), high = crowns(a.kind, b.kind) ? 7 : 127;
  const { xs, zs, bits } = S, { x0, z0, w, h, grid } = T, size = bits.length; let n = 0;
  for (let i = 0; i < size; i++) {
    const m = up[bits[i]!]! & high; if (!m) continue; const lx = xs[i]!, lz = zs[i]!, x = dx + lx * ca + lz * sa, z = dz + lz * ca - lx * sa;
    // Vier Ecken einer Zelle; alle Produkte einzeln vorab, damit die Rundung bleibt, wie sie war
    const xa = (x + BLUR) * cb, xb = (x - BLUR) * cb, za = (z + BLUR) * sb, zb = (z - BLUR) * sb, xc = (x + BLUR) * sb, xd = (x - BLUR) * sb, zc = (z + BLUR) * cb, zd = (z - BLUR) * cb;
    let u = Math.floor(xa - za) - x0, v = Math.floor(xc + zc) - z0; if (u >= 0 && v >= 0 && u < w && v < h && m & over[grid[v * w + u]!]!) n++;
    u = Math.floor(xb - za) - x0; v = Math.floor(xd + zc) - z0; if (u >= 0 && v >= 0 && u < w && v < h && m & over[grid[v * w + u]!]!) n++;
    u = Math.floor(xa - zb) - x0; v = Math.floor(xc + zd) - z0; if (u >= 0 && v >= 0 && u < w && v < h && m & over[grid[v * w + u]!]!) n++;
    u = Math.floor(xb - zb) - x0; v = Math.floor(xd + zd) - z0; if (u >= 0 && v >= 0 && u < w && v < h && m & over[grid[v * w + u]!]!) n++;
  }
  return (n / 4) * (SIZE * a.scale) ** 2;
}
/** Dürfen sich die beiden nicht berühren? */ export const apart = (a: Spot, b: Spot): boolean => !!a.thing || !!b.thing || !mingles(a.kind, b.kind, !!(a.edge || b.edge));
/** Stecken die beiden ineinander? */
export const jammed = (a: Spot, b: Spot): boolean => apart(a, b) && shared(a, b) > TOUCH;

/** Tangens der Kameraneigung (55°): So viel steigt der Blick je Meter Boden. Die Kamera steht fest in Richtung (+x, +z). */ const RISE = 1.428, AT = Math.SQRT1_2;
/** Welche Stellen eines Dings die Requisite dem Blick entzieht: ein Bit je Messpunkt, drei nebeneinander in drei Höhen. Alles über der obersten Stufe zählt mit ihr. */
export function veil(g: { x: number; z: number }, o: Spot): number {
  const dx = o.x - g.x, dz = o.z - g.z, far = o.shape.reach * o.scale; if (Math.abs(dx - dz) * AT > far + 0.4 || (dx + dz) * AT < -far || (dx + dz) * AT > far + 4.2) return 0;
  const c = exact.cos(o.rot) / (o.scale * SIZE), s = exact.sin(o.rot) / (o.scale * SIZE), T = o.shape, top = LAYERS.length - 2; let out = 0;
  for (let k = 0; k < 9; k++) for (let d = 0.35; d < 4; d += 0.15) {
    const side = ((k % 3) - 1) * 0.35, y = (0.25 + Math.floor(k / 3) * 0.43 + d * RISE) / o.scale; if (y > 6) break;
    const x = g.x + (d + side) * AT - o.x, z = g.z + (d - side) * AT - o.z, u = Math.floor(x * c - z * s) - T.x0, v = Math.floor(x * s + z * c) - T.z0; if (u < 0 || v < 0 || u >= T.w || v >= T.h) continue;
    let l = 0; while (l < top && y > LAYERS[l + 1]!) l++; if ((T.grid[v * T.w + u]! >> l) & 1) { out |= 1 << k; break; }
  }
  return out;
}
/** Anteil der Messpunkte in `bits` */ export const veiled = (bits: number): number => { let n = 0; for (; bits; bits &= bits - 1) n++; return n / 9; };
