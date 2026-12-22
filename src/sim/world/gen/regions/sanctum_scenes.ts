/** Das Versunkene Heiligtum: Raumformen, Bodenmosaike und Szenen der überfluteten Tempelanlage. Vorn (+z) liegt die Raummitte. */
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { GROUND as G, SOLID, sdBox, sdCircle, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom } from '../plan';
import type { RoomCtx, Stage } from '../stage';

// ---------------------------------------------------------------- Formen
/** Regelmäßiges Achteck, Radius bis zur Seitenmitte. */
export const sdOct = (x: number, z: number, r: number): Sdf => sdBox(x, z, r, r, 0, r * 0.586);
/** Ringzone zwischen zwei Radien */
const sdRing = (x: number, z: number, r0: number, r1: number): Sdf => (px, pz) => { const d = Math.hypot(px - x, pz - z); return Math.max(d - r1, r0 - d); };
export type Form = 'round' | 'oct' | 'hall';
export const formOf = (r: GenRoom): Form => r.slot === 'boss' ? 'round' : r.slot === 'start' ? 'oct' : (['oct', 'round', 'hall', 'oct', 'round'] as const)[(r.id * 3 + r.links.length) % 5]!;
/** Umriss eines Raums, um `grow` Meter erweitert. */
export function outline(r: GenRoom, grow = 0): Sdf {
  const f = formOf(r), k = r.r + grow;
  return f === 'round' ? sdCircle(r.x, r.z, k) : f === 'oct' ? sdOct(r.x, r.z, k) : sdBox(r.x, r.z, k * 0.95, k * 0.95, 0, k * 0.34);
}
/** Kleine Rastplattform auf halber Strecke eines Stegs (auch über dem Knick), sofern dort Platz ist. */
export function plaza(l: GenLink): (Pt & { r: number; rot: number }) | null {
  const i = l.pts.length >> 1, m = l.pts[i], a = l.pts[i - 1], b = l.pts[i + 1], r = l.kind === 'main' ? 4.4 : 3.8; if (!m || !a || !b || l.kind === 'secret') return null;
  if (dist(m.x, m.z, l.a.x, l.a.z) < l.a.r + r + 5.5 || dist(m.x, m.z, l.b.x, l.b.z) < l.b.r + r + 5.5) return null;
  return { x: m.x, z: m.z, r, rot: Math.atan2(b.x - a.x, b.z - a.z) };
}

// ---------------------------------------------------------------- Bodenmosaik
/** Streifen entlang des Raumrands: von `d0` bis `d1` Meter innerhalb der Kante. */
export function band(x: RoomCtx, d0: number, d1: number, ground: number, chance = 1) {
  const f = outline(x.room); x.c.paint((px, pz) => { const d = f(px, pz); return Math.max(d + d0, -d - d1); }, x.room, x.room.r * 1.2 + 1, ground, 0, chance);
}
export const ring = (x: RoomCtx, r0: number, r1: number, ground: number) => x.c.paint(sdRing(x.room.x, x.room.z, r0, r1), x.room, r1 + 1, ground);
/** Trockene Gehlinien von jedem Ausgang zur Mitte. */
export function avenues(x: RoomCtx, half: number, ground: number) {
  const r = x.room;
  for (const l of x.plan.links) if (l.a === r || l.b === r) x.c.paintPath(l.pts.filter((p) => dist(p.x, p.z, r.x, r.z) < r.r + 1), l.kind === 'secret' ? half * 0.6 : half, ground);
}
/** Eingelassenes Becken mit steinerner Kante, ausgerichtet an der Bühne. */
export function basin(s: Stage, hw: number, hd: number, lx = 0, lz = 0) {
  const p = s.w(lx, lz), reach = hw + hd + 2;
  s.c.paint(sdBox(p.x, p.z, hw + 0.9, hd + 0.9, s.rot), p, reach, G.stone); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot), p, reach, G.shallow);
}
/** Tiefes Wasser um ein Wahrzeichen; braucht `core` >= r. */
export const deep = (x: RoomCtx, r0: number, r1: number, fill: number) => x.c.block(sdRing(x.room.x, x.room.z, r0, r1), x.room, r1 + 1, fill);
/** Halbrunde Wandnische hinter dem Raum, nur wenn dort nichts anderes liegt. */
export function apse(x: RoomCtx, ang: number, rad = 3.4) {
  const { c, room: r } = x, p = { x: r.x + Math.sin(ang) * (r.r + 0.6), z: r.z + Math.cos(ang) * (r.r + 0.6) };
  let free = c.inside(p.x, p.z, rad + 4); c.each(sdCircle(p.x, p.z, rad + 3), p, rad + 4, 0, (i) => { if (!c.solid[i] && c.owner[i] !== r.id + 1) free = false; }); if (!free) return;
  c.tint(sdCircle(p.x, p.z, rad + 2), p, rad + 3, SOLID.wall); c.carve(sdCircle(p.x, p.z, rad), p, rad + 1, G.stone, 0, r.id + 1); c.paint(sdCircle(p.x, p.z, rad - 1), p, rad, G.shallow);
}

// ---------------------------------------------------------------- Symmetrie
const gapTo = (x: RoomCtx, a: number) => Math.min(...x.exits.map((e) => Math.abs(wrapAngle(e - a))));
/** `n` gleichmäßig verteilte Richtungen, so gedreht, dass sie den Ausgängen möglichst fernbleiben. */
export function sym(x: RoomCtx, n: number, gap = 0.36): number[] {
  const at = (off: number) => Array.from({ length: n }, (_, i) => off + (i / n) * TAU);
  let best = at(0), score = -1; for (let k = 0; k < 12; k++) { const l = at(((k / 12) * TAU) / n), s = Math.min(...l.map((a) => gapTo(x, a))) + l.filter((a) => gapTo(x, a) > gap).length; if (s > score + 1e-6) { score = s; best = l; } }
  return best.filter((a) => gapTo(x, a) > gap);
}
/** Achse einer Statuenallee: ein Zugang, neben dem beide Reihen am wenigsten andere Wege kreuzen. */
export const nave = (x: RoomCtx) => { const score = (e: number) => x.exits.reduce((n, o) => { const d = Math.abs(Math.sin(wrapAngle(o - e))); return n + (d > 0.3 ? 1 : 0); }, 0); return x.exits.reduce((a, b) => (score(b) < score(a) ? b : a)); };
export const around = (x: RoomCtx, n: number, d: number, fn: (s: Stage, i: number) => void, gap?: number) => sym(x, n, gap).forEach((a, i) => fn(x.at(a, d), i));
/** Torbögen über jedem Zugang */
export const portals = (x: RoomCtx, kind: PropKind = 'arch') => { for (const e of x.exits) x.at(e, x.room.r + 0.4).put(kind, 0, 0, 0, { onLane: true, inSolid: true }); };

// ---------------------------------------------------------------- Szenen
/** Bogen ohne Glocke: Die Ketten hängen noch, der Klang ist längst ertrunken. */
export const bellArch = (s: Stage) => {
  basin(s, 1.7, 1.1); s.put('arch', 0, 0); s.put('chain_pillar', -2.9, -0.3, 0.2); s.put('chain_pillar', 2.9, -0.3, -0.2); s.put('rubble', 0.2, -0.4, 0, { scale: 0.8, collide: 0 }); s.put('candles', -1.5, 1.9); s.put('urn', 1.7, 1.8);
};
/** Taufbecken unter einer wachenden Figur */
export const baptistery = (s: Stage) => { basin(s, 2.2, 1.5, 0, 0.6); s.put('statue', 0, -2); s.put('candles', -1.7, -1.6); s.put('candles', 1.7, -1.6, 0, { light: false }); s.put('urn', -3.2, 0.4); s.put('urn', -3.3, 1.2); s.put('urn', 3.3, 0.6); };
/** Korallen haben einen Altar übernommen */
export const drownedAltar = (s: Stage) => {
  s.paint(3.6, G.stone, 0); s.paint(2.7, G.shallow, 0.4); s.put('altar', 0, -0.9); s.put('crystal_blue', -1.9, -1.8, 0.3); s.put('crystal_blue', 1.9, -1.8, -0.3, { light: false }); s.put('coral', -2.9, -0.4, 0, { scale: 0.8 }); s.put('coral', 3, -0.6, 0, { scale: 0.9 }); s.put('candles', -0.9, 0.5); s.put('candles', 0.9, 0.5, 0, { light: false }); s.put('banner_torn', 0, -2.7);
};
export const coralBed = (s: Stage) => {
  s.paint(4.2, G.moss, 1.2); s.paint(3, G.shallow, 1); s.put('coral', 0, -1.2, 0, { scale: 1.5 }); s.put('coral', -1.8, -0.5, 1); s.put('coral', 1.7, -0.8, 2, { scale: 1.2 }); s.put('coral', 0.7, 0.7, 0.5, { scale: 0.7 }); s.put('crystal_blue', -0.7, 0.5); s.put('crystal_blue', 2.8, 0.4, 0, { scale: 0.8, light: false }); s.ring('reeds', 6, 3.2, { from: 1.9, to: 4.4 }); s.put('bones', -2.6, 1);
};
/** Lesepulte und Regale, deren Bücher zu Schlick geworden sind */
export const drownedShelves = (s: Stage) => {
  basin(s, 3.4, 1.9, 0, -0.4); for (const i of [-1.5, -0.5, 0.5, 1.5]) s.put('bookshelf', i * 1.75, -2.2); s.put('bookshelf', -2.6, 0.2, 0.5); s.put('table', 1.5, 0.2, 0.25); s.put('candles', 2.8, 0.4); s.put('urn', -0.6, 0.5); s.put('reeds', 3.4, -0.9);
};
/** Anleger: Planken, vertäutes Boot, zurückgelassene Fracht */
export const ferry = (s: Stage) => {
  const p = s.w(0, -0.6); s.c.paint(sdBox(p.x, p.z, 4, 2.6, s.rot), p, 8, G.wood); s.put('cart', -1.7, -1.3, 1.3, { variant: 2 }); s.put('crate', 1.1, -1.9, 0.1); s.put('crate', 2.3, -1.8, 0.2); s.put('crate', 1.7, -0.7, 0.5, { scale: 0.9 }); s.put('barrel', 3.2, -0.8); s.put('lantern', -3.6, 0.9); s.put('chain_pillar', 3.8, -2.7, 0, { scale: 0.8 }); s.put('reeds', -3.9, -2.4); s.put('reeds', -3.3, -2.8);
};
/** Die letzten Beter: kniende Reihen vor einem Gott ohne Gesicht */
export const lastPrayer = (s: Stage) => {
  s.paint(3.8, G.moss, 0.5); s.put('statue_broken', 0, -2); for (const k of [-1, 1]) { s.put('brazier', k * 1.8, -1.9, 0, { light: '#58d8d0' }); s.put('gravestone', k * 1.2, 0.3); s.put('gravestone', k * 2.5, 0.1); s.put('gravestone', k * 1.9, 1.6); } s.put('bones', 0.2, 0.8); s.put('candles', 0, -0.8);
};
export const reedBank = (s: Stage) => { s.paint(3.6, G.moss, 1.4); s.paint(2.5, G.shallow, 1); s.ring('reeds', 8, 2.6, { from: 1.4, to: 4.9 }); s.put('rock', -1.2, -1.2); s.put('rock', 1.4, -1.5, 0, { scale: 0.8 }); s.put('mushroom_glow', 0.5, -0.4); s.put('bones', -0.6, 0.6); s.put('urn', 2.1, 0.2); };
/** Säulenreihe, deren Mitte dem Wasser nachgegeben hat */
export const fallenColonnade = (s: Stage) => { const p = s.w(0, -1.4); s.c.paint(sdBox(p.x, p.z, 5, 1.5, s.rot), p, 8, G.stone); for (const i of [-1.5, -0.5, 0.5, 1.5]) s.put(Math.abs(i) > 1 ? 'pillar' : 'pillar_broken', i * 2.9, -1.6); s.put('rubble', -0.4, -0.2, 0.6); s.put('rubble', 1.7, 0.2, 1.4, { scale: 0.8 }); s.put('vines', -4.3, -0.5); s.put('vines', 4.3, -0.5); };
/** Opfergaben, sauber aufgereiht und nie abgeholt */
export const offerings = (s: Stage) => { s.paint(2.9, G.stone, 0); s.put('table', 0, -1.4); for (const i of [-2, -1, 1, 2]) s.put('urn', i * 0.95, -0.2 - Math.abs(i) * 0.3); s.put('coffin', -2.7, -1.7, 0.4); s.put('candles', 0.3, -0.3); s.put('candles', 2.5, -1.8, 0, { light: false }); };

/** Szenen auf den Rastplattformen der Stege. z = Laufrichtung, Mitte bleibt frei. */
export const PLAZAS: ((s: Stage, r: number) => void)[] = [
  (s, r) => { s.put('arch', 0, 0, 0, { onLane: true }); for (const k of [-1, 1]) { s.put('chain_pillar', k * (r - 1.2), 0); s.put('candles', k * (r - 1.6), 1.7, 0, { light: k > 0 ? undefined : false }); } },
  (s, r) => { for (const k of [-1, 1]) { s.put('statue', k * (r - 1.2), 0, -k * 1.57); s.put('urn', k * (r - 1.7), 1.6); s.put('urn', k * (r - 1.7), -1.6); } s.put('lantern', r - 1.4, 2.1); },
  (s, r) => { for (const k of [-1, 1]) for (const j of [-1, 1]) s.put(k * j > 0 ? 'pillar' : 'pillar_broken', k * (r - 1.6), j * 2); s.put('brazier', r - 1.1, 0, 0, { light: '#58d8d0' }); },
  (s, r) => { s.put('coral', r - 1.1, 0.4); s.put('coral', r - 1.8, 1.8, 0, { scale: 0.7 }); s.put('crystal_blue', r - 1.3, -1.3); s.put('statue_broken', 1.2 - r, 0, 1.57); s.put('reeds', 1.3 - r, 1.7); s.put('reeds', 1.5 - r, -1.7); },
];
