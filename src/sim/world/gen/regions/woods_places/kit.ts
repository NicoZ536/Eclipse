/**
 * Werkzeug für die Auftragsorte der Wälder: Jeder Auftrag hat ein eigenes Umland, eigene Raumformen, Wege und Räume.
 * Alle Koordinaten sind die des Abschnitts (gen/sections/woods), denn Abschnitte werden weder gespiegelt noch gedreht.
 */
import type { PropKind } from '../../../../../contracts/ids';
import { dist, hypot, wrapAngle } from '../../../../../core/math';
import { BACK, COLLIDE, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../../plan';
import type { RoomCtx, Stage } from '../../stage';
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
  /** Breite der Hauptwege in m */ wide?: number; /** Ausweitungen neben den Wegen */ glades?: boolean;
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
      if (!wet.some((o) => dist(o.x, o.z, x + 0.5, z + 0.5) <= wide)) { c.solid[i] = 1; c.fill[i] = course.fill; } else c.ground[i] = course.span === 'ford' ? GROUND.shallow : course.span === 'earth' ? GROUND.dirt : course.span === 'trunk' ? GROUND.moss : GROUND.wood;
    }
    for (const l of p.links) { const run = l.pts.filter((q) => mask[c.idx(q.x, q.z)] && !c.owner[c.idx(q.x, q.z)]); if (run.length > 1) SPAN[course.span](c, run); }
  }
}
type Lay = (c: MapCanvas, run: Pt[]) => void;
const turn = (a: Pt, b: Pt) => Math.atan2(b.x - a.x, b.z - a.z);
const beside = (q: Pt, h: number, d: number): Pt => ({ x: q.x + Math.cos(h) * d, z: q.z - Math.sin(h) * d });
/** Punkte im Abstand `step` auf einem Übergang samt Laufrichtung */
function along(run: Pt[], step: number): (Pt & { h: number })[] { const out: (Pt & { h: number })[] = []; let last: Pt | null = null; run.forEach((q, i) => { if (last && dist(q.x, q.z, last.x, last.z) < step) return; last = q; out.push({ ...q, h: turn(run[Math.max(0, i - 1)]!, run[Math.min(run.length - 1, i + 1)]!) }); }); return out; }
const SPAN: Record<Span, Lay> = {
  /** Bohlen mit Geländer, alle paar Meter eine Laterne */
  plank: (c, run) => { along(run, 3.3).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 2.55); c.prop('bridge_rail', e.x, e.z, { rot: q.h + 1.57, inSolid: true, onLane: true, collide: 0 }); } if (i % 4 === 1) { const e = beside(q, q.h, i % 8 === 1 ? 2.9 : -2.9); c.prop('lantern', e.x, e.z, { rot: q.h, inSolid: true, collide: 0 }); } }); },
  ford: (c, run) => { along(run, 2.6).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 3.5); c.prop(i % 2 ? 'reeds' : 'rock', e.x, e.z, { inSolid: true, collide: 0, scale: i % 2 ? 1 : 0.7 }); } }); },
  /** Zwei Stämme liegen nebeneinander, dazwischen trägt die Rinde; am Anfang der Wurzelteller */
  trunk: (c, run) => {
    const q = along(run, 4.2), a = run[0]!, b = run[run.length - 1]!, h = turn(a, b);
    for (const o of q) for (const k of [-1, 1]) { const e = beside(o, h, k * 2.75); c.prop('log', e.x, e.z, { rot: h + 1.57, scale: 2.1, variant: 1, inSolid: true, onLane: true, collide: 0 }); }
    for (const k of [-1, 1]) { const e = beside(a, h, k * 3.6); c.prop('roots', e.x, e.z, { rot: h + k, scale: 2, inSolid: true, collide: 0 }); const f = beside(b, h, k * 3.4); c.prop('vines', f.x, f.z, { rot: h + k, scale: 1.2, inSolid: true, collide: 0 }); }
  },
  earth: (c, run) => { along(run, 3).forEach((q, i) => { for (const k of [-1, 1]) { const e = beside(q, q.h, k * 3.2); c.prop(i % 2 ? 'rock' : 'roots', e.x, e.z, { rot: q.h, inSolid: true, collide: 0, scale: 0.8 }); } }); },
};

// ------------------------------------------------------------ Szenen als Listen

/** [Art, rechts, vorn, Drehung, Größe, Spielart]; ein „!“ vor der Art höhlt für Großes eine Nische in die Wand, „~“ steht im Gelände dahinter */
export type Item = [kind: PropKind | `!${PropKind}` | `~${PropKind}`, x: number, z: number, rot?: number, scale?: number, variant?: number];
export type Scene = ((s: Stage) => void) & { /** ihr Wahrzeichen */ main?: Item };
export const scene = (floor: [ground: number, r: number] | null, items: Item[]): Scene => Object.assign((s: Stage) => {
  if (floor) s.paint(floor[1], floor[0], 1.2);
  for (const [k, x, z, rot = 0, scale = 1, variant] of items) {
    if (k[0] === '!') { const kind = k.slice(1) as PropKind; landmark(s, kind, z, COLLIDE[kind] ?? 1, { lx: x, rot, scale, ground: floor?.[0] ?? GROUND.grass }); }
    else s.put((k[0] === '~' ? k.slice(1) : k) as PropKind, x, z, rot, { scale, ...(k[0] === '~' ? { inSolid: true } : {}), ...(variant === undefined ? {} : { variant }) });
  }
}, { main: items.find(([k]) => k[0] === '!') });
/** Szenen an die Wand, dazu eine Reihe am Rand; `null` lässt eine Stelle frei */
export const lay = (margin: number, scenes: Scene[], line?: [n: number, margin: number, kinds: (PropKind | null)[], scale?: number]) => (x: RoomCtx) => {
  const main = scenes[0]?.main, kind = main?.[0].slice(1) as PropKind | undefined, n = x.c.props.length; place(x, margin, ...scenes);
  // Das Wahrzeichen der ersten Szene steht immer: Passt es dort nicht, sucht es sich eine andere Stelle an der Wand, hinten zuerst
  if (kind && !x.c.props.slice(n).some((p) => p.kind === kind)) for (let i = 0; i < 24; i++) { const a = BACK + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.2; if (x.exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.45)) continue; if (landmark(x.at(a, wall(x, a) - 1.2), kind, -1, COLLIDE[kind] ?? 1, { scale: main![4] ?? 1 })) break; }
  if (line) lining(x, line[0], line[1], (s, i) => { const k = line[2][i % line[2].length]; if (k) s.put(k, 0, 0, 0, { scale: line[3] ?? 1 }); });
};
/** Bodenfleck in der Raummitte */
export const floor = (ground: number, r: number, rough = 2) => (x: RoomCtx) => x.mid().paint(r, ground, rough);
/** Fernes im Umland: steht außerhalb jeder begehbaren Stelle und wird nie im Weg sein */
export function far(c: MapCanvas, items: [kind: PropKind, x: number, z: number, rot?: number, scale?: number][]) { for (const [k, x, z, rot = 0, scale = 1] of items) if (c.solid[c.idx(x, z)]) c.prop(k, x, z, { rot, scale, inSolid: true, light: false }); }
/** Stellt Festes zwischen Raummitte und Rand auf. Laufwege und Zielplätze bleiben von selbst frei. */
export function strew(c: MapCanvas, p: Plan, o: NonNullable<Place['strew']>) {
  const [lo, hi] = o.scale ?? [0.8, 1.15];
  for (const r of p.rooms) {
    if (r.slot !== 'fight' && r.slot !== 'key') continue; const n = Math.ceil((r.r * 1.3) / o.gap);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const jig = o.rows ? 0.12 : 0.38, x = r.x + (i + c.rng.range(-jig, jig)) * o.gap, z = r.z + (j + c.rng.range(-jig, jig)) * o.gap, hit = c.rng.chance(o.chance), kind = c.rng.pick(o.kinds), scale = c.rng.range(lo, hi);
      if (!hit || !c.open(x, z) || c.owner[c.idx(x, z)] !== r.id + 1 || dist(x, z, r.x, r.z) < r.r * 0.46) continue; const body = (COLLIDE[kind] ?? 0) * scale; if (body && !c.clear(x, z, body + (body > 1 ? 0.3 : 1))) continue; c.prop(kind, x, z, { scale });
    }
  }
}
