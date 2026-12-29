/**
 * Werkzeug für die Auftragsorte der Wälder: Jeder Auftrag hat ein eigenes Umland, eigene Raumformen, Wege und Räume.
 * Alle Koordinaten sind die des Abschnitts (gen/sections/woods), denn Abschnitte werden weder gespiegelt noch gedreht.
 */
import { exact } from '../../../../../core/exact';
import type { PropKind } from '../../../../../contracts/ids';
import { dist, hypot, wrapAngle } from '../../../../../core/math';
import { BACK, COLLIDE, GROUND, ICED, SOLID, THAWED, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../../plan';
import { Stage, type RoomCtx } from '../../stage';
import { isFlipped, isFree } from '../free_kit';
import { landmark, lining, place, wall } from '../shared';
import type { RoomModule } from '../types';
import type { Track } from '../woods_scenes';

export type Spot = [x: number, z: number];
/** Umriss eines Raums; ohne Angabe eine gewachsene Ellipse. Maße als Vielfaches des Raumradius. */
export type Form =
  | { k: 'box'; w?: number; d?: number; rot?: number; cut?: number; rough?: number }
  | { k: 'oval'; w: number; d: number; rot?: number; rough?: number }
  /** mehrere Kreise [rechts, unten, Radius] */ | { k: 'blobs'; of: [number, number, number][]; rough?: number };
/** Wasserlauf oder Kluft: Wege darüber werden schmale Übergänge. */
export interface Course { fill: number; pts: Spot[]; /** halbe Breite; ab 100 ist das ganze Umland gemeint, und seine Inseln bleiben stehen */ half: number; /** Woraus der Übergang besteht */ span: Span; /** Rauheit des Ufers */ rough?: number }
export type Span = 'plank' | 'ford' | 'trunk' | 'earth';
export interface Place {
  /** Füllung zwischen den Räumen */ fill?: number; /** Boden, der beim Öffnen entsteht */ soil?: number;
  /** Umland: Flächen umfärben, Fernes aufstellen */ land?(c: MapCanvas, p: Plan): void;
  /** ferne Orte zwischen den Stämmen wie in freien Expeditionen */ wild?: boolean;
  courses?: Course[]; /** Verlauf eines Wegs über feste Punkte: 'A-B' */ via?: Record<string, Spot[]>;
  /** Belag aller Wege; je Verbindung überschreibbar */ track: Track; tracks?: Record<string, Track>;
  /** Breite der Hauptwege in m */ wide?: number; /** Ausweitungen neben den Wegen mit je einer kleinen Begebenheit; üblich überall, wo Wald den Weg säumt */ glades?: boolean;
  forms?: Record<string, Form>; rooms: Record<string, RoomModule>;
  /** Wegrand statt der üblichen Begleiter */ side?(s: Stage, l: GenLink, i: number, side: number, half: number): void;
  /** Bewuchs am Rand: Arten und Dichte, sonst wie überall im Wald */ rim?: { kinds: PropKind[]; chance: number; step?: number; scale?: [number, number] };
  /** Festes zwischen Mitte und Rand der Räume: Stümpfe im Kahlschlag, Obstbäume; `gap` = Abstand in m */ strew?: { kinds: PropKind[]; gap: number; chance: number; scale?: [number, number]; /** in Reih und Glied statt gewachsen */ rows?: boolean };
  /** Flecken im Boden: [Bodenart, Größe, Schwelle] */ mottle?: [ground: number, size: number, threshold: number][];
  /** Streu auf dem Boden */ litter?: { kinds: PropKind[]; chance: number; step?: number };
  /** Blickfang für Räume ohne Hohes */ sight?: { kind: PropKind; size: number; scale: number };
  finish?(c: MapCanvas, p: Plan): void;
}

export const room = (name: string, dress: (x: RoomCtx) => void, shape?: (x: RoomCtx) => void, core?: number): RoomModule => ({ name, dress, ...(shape ? { shape } : {}), ...(core ? { core } : {}) });
/** Umriss als Abstandsfunktion */
export function outline(r: GenRoom, f: Form): { sd: Sdf; reach: number; rough: number } {
  if (f.k === 'box') { const w = (f.w ?? 1) * r.r, d = (f.d ?? 1) * r.r; return { sd: sdBox(r.x, r.z, w, d, f.rot ?? 0, f.cut ?? 2), reach: hypot(w, d) + 4, rough: f.rough ?? 0.5 }; }
  if (f.k === 'oval') { const w = f.w * r.r, d = f.d * r.r; return { sd: sdEllipse(r.x, r.z, w, d, f.rot ?? 0), reach: Math.max(w, d) + 5, rough: f.rough ?? 1.6 }; }
  const parts = f.of.map(([x, z, k]) => sdCircle(r.x + x * r.r, r.z + z * r.r, k * r.r));
  return { sd: (x, z) => Math.min(...parts.map((s) => s(x, z))), reach: r.r * Math.max(...f.of.map(([x, z, k]) => hypot(x, z) + k)) + 4, rough: f.rough ?? 1.6 };
}
/** Legt die Wege auf ihre festen Punkte. Vor allem anderen: Ausgänge und Tore richten sich danach. */
export function chart(p: Plan, ways: Record<string, Spot[]>) {
  const key = (r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
  for (const l of p.links) {
    const there = ways[`${key(l.a)}-${key(l.b)}`], back = ways[`${key(l.b)}-${key(l.a)}`], via = there ?? (back && [...back].reverse()); if (!via) continue;
    l.pts = sample(smooth([l.a, ...via.map(([x, z]) => ({ x, z })), l.b]), 2); l.trail = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.6 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.6);
  }
}
/** Rundet Ecken ab (Chaikin, zweimal); Anfang und Ende bleiben. */
function smooth(pts: Pt[]): Pt[] {
  let l = pts; for (let k = 0; k < 2; k++) { const o: Pt[] = [l[0]!]; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!; if (i > 1) o.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }); if (i < l.length - 1) o.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } o.push(l[l.length - 1]!); l = o; } return l;
}
/** Abstand zu einem Linienzug */
export const sdLine = (pts: Spot[], half: number): Sdf => (x, z) => {
  let d = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, hypot(x - ax - dx * t, z - az - dz * t)); } return d - half;
};
const middle = (pts: Spot[]) => { const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, reach: Math.max(x1 - x0, z1 - z0) / 2 }; };
/** Färbt das Umland entlang einer Linie: Klippenzug, Dickicht, Ruinenband */
export function band(c: MapCanvas, fill: number, pts: Spot[], half: number, rough = 2) { const m = middle(pts); c.tint(sdLine(pts, half), m, m.reach + half + 5, fill, rough); }
/** Färbt eine runde Fläche des Umlands */
export function patch(c: MapCanvas, fill: number, x: number, z: number, r: number, rough = 2.4) { c.tint(sdCircle(x, z, r), { x, z }, r + 5, fill, rough); }

export interface Cut { course: Course; mask: Uint8Array }
/** Schneidet Bäche und Klüfte ins Umland und merkt sich ihre Zellen. */
export function cutCourses(c: MapCanvas, list: Course[]): Cut[] {
  return list.map((course) => { const mask = new Uint8Array(c.w * c.h), m = middle(course.pts); c.each(sdLine(course.pts, course.half), m, m.reach + course.half + 5, course.rough ?? 1.4, (i) => { mask[i] = 1; if (c.solid[i] && course.half < 100) c.fill[i] = course.fill; }); return { course, mask }; });
}
/** Wo Wege eine Kluft oder einen Bach queren, bleibt nur ein schmaler Übergang stehen. */
export function spanCourses(c: MapCanvas, p: Plan, cuts: Cut[]) {
  for (const { course, mask } of cuts) {
    const wide = course.span === 'earth' ? 3 : course.span === 'ford' ? 3.4 : 2.7, wet = p.links.flatMap((l) => l.pts.filter((q) => mask[c.idx(q.x, q.z)] && !c.owner[c.idx(q.x, q.z)])), seen = new Uint8Array(c.solid.length);
    for (const q of wet) for (let z = Math.floor(q.z) - 7; z <= q.z + 7; z++) for (let x = Math.floor(q.x) - 7; x <= q.x + 7; x++) {
      if (!c.inside(x, z)) continue; const i = z * c.w + x; if (seen[i] || !mask[i] || c.solid[i] || c.owner[i]) continue; seen[i] = 1;
      if (!wet.some((o) => dist(o.x, o.z, x + 0.5, z + 0.5) <= wide)) { c.solid[i] = 1; c.fill[i] = course.fill; } else { c.ground[i] = course.span === 'ford' ? GROUND.shallow : course.span === 'plank' ? GROUND.wood : GROUND.dirt; if (course.span === 'trunk') c.lane[i] = 2; /* kahl: Hier liegt später der Stamm */ }
    }
    for (const l of p.links) { const run = l.pts.filter((q) => mask[c.idx(q.x, q.z)] && !c.owner[c.idx(q.x, q.z)]); if (run.length > 1) SPAN[course.span](c, run); }
  }
}
type Lay = (c: MapCanvas, run: Pt[]) => void;
const turn = (a: Pt, b: Pt) => exact.atan2(b.x - a.x, b.z - a.z);
const beside = (q: Pt, h: number, d: number): Pt => ({ x: q.x + exact.cos(h) * d, z: q.z - exact.sin(h) * d });
/** Punkte im Abstand `step` auf einem Übergang samt Laufrichtung */
function along(run: Pt[], step: number): (Pt & { h: number })[] { const out: (Pt & { h: number })[] = []; let last: Pt | null = null; run.forEach((q, i) => { if (last && dist(q.x, q.z, last.x, last.z) < step) return; last = q; out.push({ ...q, h: turn(run[Math.max(0, i - 1)]!, run[Math.min(run.length - 1, i + 1)]!) }); }); return out; }
const SPAN: Record<Span, Lay> = {
  /** Bohlen mit Geländer, alle paar Meter eine Laterne */
  plank: (c, run) => { along(run, 3.3).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 2.55); c.prop('bridge_rail', e.x, e.z, { rot: q.h + 1.57, inSolid: true, onLane: true, collide: 0 }); } if (i % 4 === 1) { const e = beside(q, q.h, i % 8 === 1 ? 2.9 : -2.9); c.prop('lantern', e.x, e.z, { rot: q.h, inSolid: true, collide: 0 }); } }); },
  ford: (c, run) => { along(run, 2.6).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 3.5); c.prop(i % 2 ? 'reeds' : 'rock', e.x, e.z, { inSolid: true, collide: 0, scale: i % 2 ? 1 : 0.7 }); } }); },
  /** Der Stamm selbst kommt vom Tor (Bauart `giant`); hier nur Wurzeln und Ranken an beiden Rändern */
  trunk: (c, run) => {
    const a = run[0]!, b = run[run.length - 1]!, h = turn(a, b);
    for (const k of [-1, 1]) { const e = beside(a, h, k * 3.6); c.prop('roots', e.x, e.z, { rot: h + k, scale: 2, inSolid: true, collide: 0 }); const f = beside(b, h, k * 3.4); c.prop('vines', f.x, f.z, { rot: h + k, scale: 1.2, inSolid: true, collide: 0 }); }
  },
  earth: (c, run) => { along(run, 3).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 3.2); c.prop(i % 2 ? 'rock' : 'roots', e.x, e.z, { rot: q.h, inSolid: true, collide: 0, scale: 0.8 }); } }); },
};

// ------------------------------------------------------------ Szenen als Listen

/** Festes, das anderswo nur außer Reichweite steht und darum keinen Körper hat: Hier läuft man daran vorbei */
const FIRM: Partial<Record<PropKind, number>> = { woodpile: 0.75, sacks: 0.5, boat: 0.6 };
const firm = (kind: PropKind, scale: number): { collide?: number } => { const r = FIRM[kind] ?? (kind === 'mushroom_glow' && scale >= 2 ? 0.28 : 0); return r ? { collide: r * scale } : {}; };
/** [Art, rechts, vorn, Drehung, Größe, Spielart]; ein „!“ vor der Art höhlt für Großes eine Nische in die Wand, „~“ steht im Gelände dahinter */
export type Item = [kind: PropKind | `!${PropKind}` | `~${PropKind}`, x: number, z: number, rot?: number, scale?: number, variant?: number];
export type Scene = ((s: Stage) => void) & { /** ihr Wahrzeichen */ main?: Item };
export const scene = (floor: [ground: number, r: number] | null, items: Item[], /** Schnee und Eis bleiben liegen */ winter = false): Scene => Object.assign((s: Stage) => {
  if (floor) s.paint(floor[1], floor[0], 1.2);
  for (const [k, x, z, rot = 0, scale = 1, look] of items) {
    const kind = (/^[!~]/.test(k) ? k.slice(1) : k) as PropKind, variant = !winter && ICED.has(kind) && (look ?? 0) < THAWED ? THAWED + (look ?? s.rng.int(0, 3)) : look;
    if (k[0] === '!') landmark(s, kind, z, COLLIDE[kind] ?? FIRM[kind] ?? 1, { lx: x, rot, scale, ground: floor?.[0] ?? GROUND.grass, ...firm(kind, scale), ...(variant === undefined ? {} : { variant }) });
    else s.put(kind, x, z, rot, { scale, ...(k[0] === '~' ? { inSolid: true } : {}), ...(variant === undefined ? {} : { variant }), ...(kind === 'stairs' ? { collide: 1.3 * scale } : firm(kind, scale)) });
  }
}, { main: items.find(([k]) => k[0] === '!') });
/** Dasselbe im Winter: Requisiten behalten ihren Schnee */
export const frosty = (floor: [ground: number, r: number] | null, items: Item[]): Scene => scene(floor, items, true);
const D = Math.SQRT1_2;
/** Bildmaße -> Welt: `v` = Meter nach rechts im Bild, `u` = Meter nach oben. Die Kamera dreht sich nie. */
export const inView = (r: Pt, v: number, u: number): Pt => ({ x: r.x + (v - u) * D, z: r.z - (v + u) * D });
/** Raum mit eigenem Wahrzeichen: Der allgemeine Blickfang entfällt */
export const SEEN = 'sight';
/** Wahrzeichen einer Karte: Vor ihnen steht am Ende kein Baum */
const sights = new WeakMap<MapCanvas, Pt[]>();
const seals = new WeakMap<MapCanvas, Uint8Array>();
/** Zellen, die das Gelände eines Raums bewusst verschließt: Szenen graben dort keine Nische */
export const sealed = (c: MapCanvas): Uint8Array => { let s = seals.get(c); if (!s) seals.set(c, (s = new Uint8Array(c.w * c.h))); return s; };
/** Platz für eine Szene nahe der gewünschten Bildstelle: weg von Laufwegen, Wasser und schon Gebautem. Fels und Wald dahinter dürfen weichen, fremde Räume nie. */
function berth(x: RoomCtx, v0: number, u0: number, r: number, reach = 6, /** Fuß des Wahrzeichens in der Szene: [rechts, vorn, Halbmesser]; er darf nie auf einem Laufweg liegen */ foot?: [number, number, number]): (Pt & { v: number; cost: number }) | null {
  const { c, room } = x, id = room.id + 1, shut = sealed(c); let best: (Pt & { v: number; cost: number }) | null = null, least = r * r * 0.9;
  for (let du = -Math.min(reach, 4); du <= (foot ? 2 : reach); du++) for (let dv = -reach; dv <= reach; dv++) {
    const u = u0 + du, v = v0 + dv, q = inView(room, v, u); if (!c.inside(q.x, q.z, r + 3)) continue; let cost = dv * dv * 0.07 + du * du * (du > 0 ? 0.3 : 0.12);
    for (let a = -r; a <= r && cost < least; a++) for (let b = -r; b <= r; b++) {
      const d2 = a * a + b * b; if (d2 > r * r) continue; const k = c.idx(q.x + a, q.z + b), f = c.fill[k];
      if (!c.solid[k]) cost += c.owner[k] !== id ? 2 : c.lane[k] ? (d2 < r * r * 0.3 ? 1.3 : a + b > 0 ? 0.25 : 0.6) : 0; else cost += shut[k] ? 1.4 : f === SOLID.water || f === SOLID.void || f === SOLID.lava ? 1.4 : 0.12;
    }
    for (const p of c.props) if (p.collide > 0 && cost < least) { const e = r + p.collide - hypot(p.x - q.x, p.z - q.z); if (e > 0) cost += e * 2.5; }
    if (foot && cost < least) { const f = inView(q, foot[0], -foot[1]), n = foot[2]; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (a * a + b * b <= n * n + 0.5) { const k = c.idx(f.x + a, f.z + b); if (c.lane[k] || (!c.solid[k] && c.owner[k] !== id)) cost += 4; } }
    if (cost < least) { least = cost; best = { ...q, v, cost }; }
  }
  return best;
}
/** Macht unter einer Szene Platz, ohne in fremde Wege durchzubrechen */
function level(x: RoomCtx, q: Pt, r: number) {
  const { c, room } = x, id = room.id + 1; let shut = true; c.each(sdCircle(q.x, q.z, r + 1.8), q, r + 3, 0, (i) => { if ((!c.solid[i] && c.owner[i] !== id) || sealed(c)[i]) shut = false; if (c.solid[i] && (c.fill[i] === SOLID.water || c.fill[i] === SOLID.void)) shut = false; }); if (!shut) return;
  const near = c.ground[c.idx(room.x, room.z)]!; c.each(sdCircle(q.x, q.z, r), q, r + 2, 0.7, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = near; c.owner[i] = id; } });
}
/** Auf welcher Seite das hohe Wahrzeichen eines freien Raums steht */ const placed = new WeakMap<RoomCtx, number>();
/** Eine Szene mit gewünschter Stelle im Bild, als Anteil des Raumradius: rechts, oben; `size` = Halbmesser der Szene in m */
export type Seat = [scene: Scene, v: number, u: number, size?: number];
/** So hoch, dass es hinten in der Mitte oben aus dem Bild ragte: In freien Expeditionen steht es seitlich, wo man es ganz sieht. Zahl = Höhe im Bild als Anteil des Raumradius */
const LOFTY: Partial<Record<PropKind, number>> = { statue_giant: 0.26, tower_ruin: 0.3, bell_tower: 0.26, sun_gate: 0.3, gatehouse: 0.34, stilt_hut: 0.32, farmhouse: 0.36, house_ruin: 0.36, giant_ribs: 0.36, arch: 0.34, obelisk: 0.34, statue: 0.36, stairs: 0.36, monolith: 0.4, crane: 0.36, drop_hammer: 0.36, prop_beam: 0.4, tree_giant: 0.46, tree_twisted: 0.46, tree_dead: 0.44, tree_pine: 0.46, apple_tree: 0.44, smoke_hut: 0.4, sail_tent: 0.42 };
/** Baut einen Raum als Bild: Szenen blicken zur Kamera. Die erste ist das Wahrzeichen und steht so nah hinter der Mitte, dass man sie von dort aus sieht. */
export const compose = (seats: Seat[], line?: [n: number, margin: number, kinds: (PropKind | null)[], scale?: number], /** alles nur Nebenszenen */ aside = false) => (x: RoomCtx) => {
  const { c, room: r } = x, taken = placed.get(x) ?? 0; let aloft = taken; seats.forEach(([s, v0, u, size], k) => {
    let v = isFlipped(r) ? -v0 : v0; /* freie Expeditionen bauen manche Orte spiegelverkehrt */
    const n = aside ? k + 1 : k;
    // Das Wahrzeichen steht dicht hinter der freien Mitte: Weiter hinten läge es außerhalb des Bildes
    const m = s.main, lx = m?.[1] ?? 0, lz = m?.[2] ?? -1, foot = m ? Math.min(3, (COLLIDE[m[0].slice(1) as PropKind] ?? 1) * (m[4] ?? 1)) + 0.4 : 1.6, reach = size ?? 3.4, at = n ? u * r.r : Math.min(u * r.r, Math.max(6, r.r * 0.4 + foot + 0.4)) + lz;
    const high = !n && m && isFree(r) ? LOFTY[m[0].slice(1) as PropKind] : undefined; let seat: ReturnType<typeof berth> = null;
    if (high !== undefined) for (const wide of [reach, 2.4]) if (!seat) for (const side of [1, -1]) { const b = berth(x, side * (0.62 * r.r - lx), high * r.r + lz, wide, 3, [lx, lz, foot]); if (b && (!seat || b.cost < seat.cost)) { seat = b; aloft = side; } }
    if (n && aloft && Math.sign(v) === aloft && Math.abs(v) > 0.55) { v = -aloft * 0.12; } // der seitliche Platz ist vergeben, dafür ist hinten frei
    const q = seat ?? berth(x, v * r.r, v !== v0 && Math.abs(v) < 0.2 && n ? r.r * 0.62 : at, reach, n ? 5 : 9, n ? undefined : [lx, lz, foot]) ?? (n ? null : berth(x, v * r.r, at, 2.4, 9)); if (!q) return;
    const had = c.props.length; level(x, q, reach * 0.85); s(new Stage(c, x.rng, q.x, q.z, BACK + Math.PI, r.id)); if (!n) { const l = sights.get(c); if (l) l.push(q); else sights.set(c, [q]); }
    if (!n && m) { const kind = m[0].slice(1), f = inView(q, lx, -lz); for (let i = c.props.length; i-- > had;) { const p = c.props[i]!; if (p.kind === kind && hypot(p.x - f.x, p.z - f.z) < 3.4) { (c.held ??= new Set()).add(p); r.tags.includes(SEEN) || r.tags.push(SEEN); break; } } }
  });
  if (aloft) placed.set(x, aloft); if (line) lining(x, line[0], line[1], (s, i) => { const k = line[2][i % line[2].length]; if (k) s.put(k, 0, 0, 0, { scale: line[3] ?? 1, ...firm(k, line[3] ?? 1) }); });
};
/** Niedriges vorn im Bild: Es rahmt den Raum, ohne jemanden zu verdecken */
const LOW: Scene[] = [
  scene(null, [['log', 0, 0, 0.5, 0.9, 0], ['fern', -1.6, 0.6], ['fern', 1.4, -0.8], ['mushroom_glow', 0.8, 0.9, 0, 0.9]]),
  scene([GROUND.moss, 1.8], [['rock', -0.8, 0, 0, 1.2], ['rock', 0.9, 0.4, 1, 0.8], ['fern', 0, -1], ['bush', 2, 0.2]]),
  scene([GROUND.dirt, 1.8], [['stump', 0, 0, 0.4, 1.1, 0], ['fern', -1.4, 0.2], ['fern', 1.2, 0.8], ['bones', 1.4, -0.6]]),
  scene([GROUND.moss, 2], [['roots', 0, 0, 0.8, 1.4], ['fern', 1.6, 0.4], ['stump', -1.6, 0.2, 0, 0.8, 1]]),
];
/** Übliche Anordnung: Wahrzeichen hinten, die zweite Szene rechts, die dritte links, eine vierte vorn */
const SEATS: [number, number][] = [[0.1, 0.66], [0.74, 0.12], [-0.76, 0.05], [0.4, -0.66], [-0.5, -0.6]];
export const lay = (_margin: number, scenes: Scene[], line?: [n: number, margin: number, kinds: (PropKind | null)[], scale?: number]) => (x: RoomCtx) => {
  const seats = scenes.map((s, i): Seat => [s, ...SEATS[i % SEATS.length]!]); if (x.room.r > 9.5) for (let i = Math.max(3, seats.length); i < 5; i++) seats.push([LOW[x.rng.int(0, LOW.length - 1)]!, ...SEATS[i]!, 2]);
  compose(seats, line)(x);
};
/** Gibt den Blick auf die Wahrzeichen frei: Bäume zwischen ihnen und der Kamera werden zu Farn */
export function clearSights(c: MapCanvas) {
  const l = sights.get(c); if (!l) return; const wood = new Set<PropKind>(['tree_pine', 'tree_dead', 'tree_twisted', 'bush']);
  c.removeProps((p) => wood.has(p.kind) && l.some((q) => { const dx = p.x - q.x, dz = p.z - q.z, along = (dx + dz) * D, side = Math.abs(dx - dz) * D; return along > 1.8 && along < 8 && side < 3.6; }));
}
const used = new WeakMap<RoomCtx, number>();
/** Wie `place`, aber als Bild: für die Räume freier Expeditionen. Mehrere Aufrufe je Raum besetzen die nächsten Plätze. */
export function pose(x: RoomCtx, _margin: number, ...list: Scene[]) { for (const s of list) { const i = used.get(x) ?? 0; used.set(x, i + 1); if (i < SEATS.length) compose([[s, ...SEATS[i]!]], undefined, i > 0)(x); } }
/** Bodenfleck in der Raummitte */
export const floor = (ground: number, r: number, rough = 2) => (x: RoomCtx) => x.mid().paint(r, ground, rough);
/** Fernes im Umland: steht außerhalb jeder begehbaren Stelle und wird nie im Weg sein */
export function far(c: MapCanvas, items: [kind: PropKind, x: number, z: number, rot?: number, scale?: number][]) { for (const [k, x, z, rot = 0, scale = 1] of items) if (c.solid[c.idx(x, z)]) c.prop(k, x, z, { rot, scale, inSolid: true, light: false }); }
/** Stellt Festes zwischen Raummitte und Rand auf. Laufwege und Zielplätze bleiben von selbst frei. */
export function strew(c: MapCanvas, p: Plan, o: NonNullable<Place['strew']>, /** nur in diesen Räumen */ rooms: readonly GenRoom[] = p.rooms) {
  const [lo, hi] = o.scale ?? [0.8, 1.15];
  for (const r of rooms) {
    if (r.slot !== 'fight' && r.slot !== 'key') continue; const n = Math.ceil((r.r * 1.3) / o.gap);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const jig = o.rows ? 0.12 : 0.38, x = r.x + (i + c.rng.range(-jig, jig)) * o.gap, z = r.z + (j + c.rng.range(-jig, jig)) * o.gap, hit = c.rng.chance(o.chance), kind = c.rng.pick(o.kinds), scale = c.rng.range(lo, hi);
      if (!hit || !c.open(x, z) || c.owner[c.idx(x, z)] !== r.id + 1 || dist(x, z, r.x, r.z) < r.r * 0.46) continue; const body = firm(kind, scale).collide ?? (COLLIDE[kind] ?? 0) * scale; if (body && !c.clear(x, z, body + (body > 1 ? 0.3 : 1))) continue; c.prop(kind, x, z, { scale, ...firm(kind, scale), ...(ICED.has(kind) ? { variant: THAWED + c.rng.int(0, 3) } : {}) });
    }
  }
}
