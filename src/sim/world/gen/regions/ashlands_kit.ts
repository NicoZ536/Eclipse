/** Bausatz für die Abschnitte der Aschelande: Jeder Auftrag beschreibt hier Umland, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md). */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { dist, wrapAngle, hypot } from '../../../../core/math';
import { BACK, GROUND, ICED, SOLID, THAWED, sdBox, sdCircle, sdEllipse, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { siteOf } from '../sites';
import * as A from './ashlands_scenes';
import * as F from './ashlands_scenes2';
import { edge, landmark, lowFront, scatter, wall } from './shared';
import type { RegionGen, RoomModule } from './types';

export type Shape = (c: MapCanvas, r: GenRoom, x: RoomCtx, floor: number) => void;
export type Scene = (s: Stage) => void;
export interface Look {
  /** Was zwischen den Räumen liegt, solange `land` nichts anderes malt */ base: number; floor: number;
  /** Umland; `at` rechnet Koordinaten des Grundrisses in die der Karte um */ land?(c: MapCanvas, p: Plan, at: (x: number, z: number) => Pt): void;
  /** Raumform je Zeichen, `_` für alle übrigen; sonst eine unregelmäßige Fläche */ shape?: Record<string, Shape>;
  route?: RegionGen['route']; /** halbe Breite, Belag, Rauheit und Spur in der Mitte der Wege */ way: { half: number; ground: number; rough?: number; trail?: number; /** halbe Breite der Spur, sonst 1,5 */ track?: number; /** eigene halbe Breite je Strecke, etwa `CD` */ halves?: Record<string, number>; /** eigener Bau statt eines Bands */ lay?(c: MapCanvas, l: GenLink): void };
  rooms: Record<string, RoomModule>;
  /** Szenen am Wegrand, alle sechs Meter und auf beiden Seiten */ wayside?: RegionGen['wayside'];
  /** Bewuchs an den Rändern: Füllung, Arten, Dichte */ rims: [number, PropKind[], number][]; /** Kleinteile auf dem Boden */ crumbs?: PropKind[]; /** Boden bleibt sauber: keine Aschewehen */ swept?: boolean;
  finish?(c: MapCanvas, p: Plan): void; /** Dinge am Weg zwischen zwei Räumen, von Hand gesetzt (orte_kit) */ legs?(c: MapCanvas, p: Plan): void;
}

// ------------------------------------------------------------ Lage
/** Zeichen des Raums im Grundriss */
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
/** Zu welchem Plan eine Karte gehört: Beim Bau der Wege kennt der Bausatz sonst nur die Strecke */
const plans = new WeakMap<MapCanvas, Plan>(), legOf = (c: MapCanvas, l: GenLink) => signOf(plans.get(c)!, l.a) + signOf(plans.get(c)!, l.b);
const near = (x: RoomCtx) => x.plan.links.filter((l) => l.kind === 'main' && (l.a === x.room || l.b === x.room)).map((l) => (l.a === x.room ? l.b : l.a)).sort((a, b) => a.depth - b.depth);
/** Richtung des Wegs durch den Raum: vom Raum davor zum Raum danach */
export function fwd(x: RoomCtx): number { const l = near(x), r = x.room, a = l[0], b = l[l.length - 1]; if (!a || !b) return 0; if (l.length > 1) return exact.atan2(b.x - a.x, b.z - a.z); return r.depth < a.depth ? exact.atan2(a.x - r.x, a.z - r.z) : exact.atan2(r.x - a.x, r.z - a.z); }
/** Ausgang nach vorn */
export function out(x: RoomCtx): number { const l = near(x), b = l[l.length - 1]; if (!b || b.depth < x.room.depth) return fwd(x); const a = exact.atan2(b.x - x.room.x, b.z - x.room.z); return x.exits.reduce((p, q) => (Math.abs(wrapAngle(q - a)) < Math.abs(wrapAngle(p - a)) ? q : p)); }
/** Liegt in dieser Richtung schon das Ziel des Auftrags? */
const taken = (x: RoomCtx, a: number) => x.c.interactables.some((i) => (i.kind === 'quest' || i.kind === 'chest' || i.kind === 'event' || i.kind === 'merchant') && i.roomId === x.room.id && dist(i.x, i.z, x.room.x, x.room.z) > 2 && Math.abs(wrapAngle(exact.atan2(i.x - x.room.x, i.z - x.room.z) - a)) < 0.42);

// ------------------------------------------------------------ Raumformen
/** Unregelmäßige Fläche */
export const blob = (rough = 1.6, sx = 1.05, sz = 0.96): Shape => (c, r, x, floor) => c.carve(sdEllipse(r.x, r.z, r.r * sx, r.r * sz, fwd(x)), r, r.r * Math.max(sx, sz) + 4, floor, rough, r.id + 1);
/** Rechteck längs des Wegs: `long` und `wide` in Raumradien */
export const court = (long = 1, wide = 0.9, cut = 0.2, rough = 0): Shape => (c, r, x, floor) => c.carve(sdBox(r.x, r.z, r.r * wide, r.r * long, fwd(x), r.r * cut), r, r.r * (long + wide) + 2, floor, rough, r.id + 1);
/** Rechteck im Raster der Karte, für Hallen und Höfe an rechtwinkligen Gassen */
export const square = (w = 1, h = 1, cut = 0): Shape => (c, r, _x, floor) => c.carve(sdBox(r.x, r.z, r.r * w, r.r * h, 0, r.r * cut), r, r.r * (w + h) + 2, floor, 0, r.id + 1);
/** Genauer Kreis, mit aufgeworfenem Rand aus `fill` */
export const bowl = (fill: number, rim = 3): Shape => (c, r, _x, floor) => { c.tint(sdCircle(r.x, r.z, r.r + rim), r, r.r + rim + 2, fill, 0.4); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, floor, 0.25, r.id + 1); };
/** Knick: Fels in der Innenecke, damit der Weg durch die Mitte des Raums führt und niemand am Kampf vorbeiläuft */
export const bend = (base: Shape, k = 0.55): Shape => (c, r, x, floor) => {
  base(c, r, x, floor); let dx = 0, dz = 0; for (const l of x.plan.links) if (l.kind === 'main' && (l.a === r || l.b === r)) { const o = l.a === r ? l.b : l.a, d = dist(o.x, o.z, r.x, r.z); dx += (o.x - r.x) / d; dz += (o.z - r.z) / d; }
  const n = hypot(dx, dz) || 1, at = { x: r.x + (dx / n) * r.r, z: r.z + (dz / n) * r.r }; c.block(sdCircle(at.x, at.z, r.r * k), at, r.r, SOLID.cliff, 0.4);
};
/** Loch in der Raummitte; der Baustein braucht dazu `core` */
export const hole = (fill: number, k = 0.2) => (x: RoomCtx) => { x.c.block(sdCircle(x.room.x, x.room.z, x.room.core), x.room, x.room.core + 2, fill, k); };

// ------------------------------------------------------------ Umland
/** Band einer Füllung entlang aller Wege und um alle Räume */
export function band(c: MapCanvas, p: Plan, fill: number, wide: number, rough = 0.6) { for (const l of p.links) for (const q of sample(l.pts, 3)) c.tint(sdCircle(q.x, q.z, l.width / 2 + wide), q, l.width / 2 + wide + 2, fill, rough); for (const r of p.rooms) c.tint(sdCircle(r.x, r.z, r.r + wide), r, r.r + wide + 2, fill, rough); }
export const lake = (c: MapCanvas, at: Pt, r: number, fill: number, rough = 1.6) => c.tint(sdCircle(at.x, at.z, r), at, r + 3, fill, rough);
/** Mauern, die vor begehbarem Boden stehen, verdeckten ihn: Dort bleiben nur Grundmauern */
function lowWalls(c: MapCanvas) { for (let z = 6; z < c.h; z++) for (let x = 6; x < c.w; x++) { const i = z * c.w + x; if (c.solid[i] && c.fill[i] === SOLID.wall) for (let k = 1; k < 6; k++) if (!c.solid[i - k * (c.w + 1)]) { c.fill[i] = SOLID.ruin; break; } } }

// ------------------------------------------------------------ Szenen
/** [Art, rechts, vorn, Drehung, Größe, Fassung] */
export type Item = [PropKind, number, number, number?, number?, number?];
export const set = (floor: [number, number] | null, ...items: Item[]): Scene => (s) => { if (floor) s.paint(floor[1], floor[0], 1, 0, -0.8); for (const [k, x, z, rot = 0, scale = 1, variant] of items) s.put(k, x, z, rot, { scale, ...(variant === undefined ? {} : { variant }) }); };
/** Reihe von (x0, z0) nach (x1, z1), jedes Stück gleich ausgerichtet */
export const row = (s: Stage, kind: PropKind, n: number, x0: number, z0: number, x1: number, z1: number, rot = 0, o: PropOpts = {}) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; s.put(kind, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, rot, o); } };
/** Wahrzeichen hinten im Raum, neben Ausgängen und Zielen; höhlt sich notfalls eine Nische. Gibt die Bühne zurück, auf der es steht. */
export function hero(x: RoomCtx, kind: PropKind, size: number, o: { scale?: number; variant?: number; turn?: number; lean?: number } = {}): Stage | null {
  const scale = o.scale ?? 1, c = x.c, r = x.room;
  for (const d of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.3, -1.3, 1.6, -1.6]) {
    const a = BACK + (o.lean ?? 0) + d; if (x.exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.42) || taken(x, a)) continue;
    const s = x.at(a, wall(x, a) - size * scale * 0.55), n = c.props.length; if (!landmark(s, kind, 0, size, { scale, rot: o.turn ?? 0, ground: c.ground[c.idx(r.x, r.z)]! })) continue;
    if (o.variant !== undefined) c.props[n]!.variant = o.variant; const i = x.spots.findIndex((q) => Math.abs(wrapAngle(q - a)) < 0.55); if (i >= 0) x.spots.splice(i, 1); return s;
  }
  return null;
}
/** Rand entlang der Wand: Arten der Reihe nach, `null` lässt eine Lücke */
export const line = (x: RoomCtx, n: number, margin: number, kinds: readonly (PropKind | null)[], scale = 1) => A.lining(x, n, margin, (s, i) => F.broken(s, kinds, i, scale));
export const scenes = A.place;
/** Je eine Bühne links und rechts des Wegs nach vorn */
export function posts(x: RoomCtx, d: number, gap: number, fn: (s: Stage, side: number) => void) { const s = x.at(out(x), d); for (const k of [-1, 1]) fn(s.sub(k * gap, 0), k); }
/** Torbogen über dem Weg nach vorn */
export const arch = (x: RoomCtx, d: number, scale = 1.5, kind: PropKind = 'arch') => { const s = x.at(out(x), d); s.put(kind, 0, 0, 0, { onLane: true, scale }); };
/** Gleis entlang eines Linienzugs, alle vier Meter ein Stück */
export function rails(c: MapCanvas, pts: Pt[], old = 0.12) { const q = sample(pts, 4); for (let i = 0; i + 1 < q.length; i++) { const a = q[i]!, b = q[i + 1]!; c.prop('rail_track', (a.x + b.x) / 2, (a.z + b.z) / 2, { rot: exact.atan2(b.x - a.x, b.z - a.z), scale: dist(a.x, a.z, b.x, b.z) / 4, variant: c.rng.chance(old) ? 1 : 0, collide: 0 }); } }
/** Einrichtung aus den verschneiten Häusern steht hier ohne Eis */
export const thaw = (c: MapCanvas) => { for (const p of c.props) if (ICED.has(p.kind) && p.variant < THAWED) p.variant = THAWED + (p.kind === 'gearwork' ? 0 : p.variant); };
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<RoomModule> = {}): RoomModule => ({ name, dress, ...o });

// ------------------------------------------------------------ Zusammenbau
export function build(l: Look, whole: RegionGen): RegionGen {
  const w = l.way, def = blob();
  return {
    ...whole, sections: undefined, base: l.base, ground: l.floor, route: l.route ?? 'organic', module: (p, r) => l.rooms[signOf(p, r)],
    land(c, p) {
      plans.set(c, p);
      const n = siteOf(p.layout)!.layout!, s = p.start, [, sx, sz] = n.nodes[n.start!]!, turned = hypot(s.x - sx, s.z - sz) > hypot(s.x - sz, s.z - sx);
      l.land?.(c, p, (x, z) => (turned ? { x: z, z: x } : { x, z })); A.calm(c);
    },
    room(c, r, x) { if (r.slot === 'boss') return whole.room(c, r, x); const own = (l.rooms[signOf(x.plan, r)] as { umriss?(c: MapCanvas, r: GenRoom, floor: number): void }).umriss; if (own) return own(c, r, l.floor); (l.shape?.[signOf(x.plan, r)] ?? l.shape?._ ?? def)(c, r, x, l.floor); },
    link(c, k) {
      const between = k.pts.filter((q) => dist(q.x, q.z, k.a.x, k.a.z) > k.a.r * 0.75 && dist(q.x, q.z, k.b.x, k.b.z) > k.b.r * 0.75);
      if (k.kind === 'secret') c.carvePath(k.pts, 2.1, l.floor, 0.4); else if (w.lay) w.lay(c, k); else c.carvePath(k.pts, w.halves?.[legOf(c, k)] ?? (k.kind === 'side' ? Math.min(3, w.half) : w.half), w.ground, w.rough ?? 0.7);
      if (k.kind !== 'secret') { c.carvePath(k.pts, 2.6, w.ground); c.keepPath(between, 2.3); }
    },
    wayside(s, k, i, side, half) { l.wayside?.(s, k, i, side, half); },
    finish(c, p) {
      l.legs?.(c, p);
      if (!l.swept) F.drifts(c, p);
      if (w.trail !== undefined) for (const k of p.links) if (k.kind === 'main') c.paintPath(k.pts.filter((q) => [k.a, k.b].every((r) => dist(q.x, q.z, r.x, r.z) > (r === p.boss && r.slot === 'boss' ? 11 : r.core ? r.core + 2.2 : 0))), w.track ?? 1.5, w.trail, 0.5);
      A.calm(c, 1); A.emberShore(c); lowFront(c); lowWalls(c); for (const [fill, kinds, chance] of l.rims) edge(c, 3, chance, kinds, { fill: [fill], scale: [0.8, 1.25] });
      l.finish?.(c, p); A.clearRibs(c); A.lavaRelics(c); A.lavaGlow(c, 26); const crumbs = l.crumbs ?? ['rock', 'rock', 'bones'];
      scatter(c, 3.4, 0.28, 9, 23, crumbs, (g, x, z) => g !== GROUND.path && g !== GROUND.tile && c.owner[c.idx(x, z)] !== (p.boss.slot === 'boss' ? p.boss.id + 1 : -1), [0.25, 0.5]);
    },
  };
}
export { A, F, BACK, GROUND as G, SOLID, sdBox, sdCircle, sdEllipse, dist, hypot, sample, wall, landmark, wrapAngle };
export type { MapCanvas, Plan, GenRoom, GenLink, RoomCtx, Stage, Pt, Sdf };
