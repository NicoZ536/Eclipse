/**
 * Bausatz für die handgezeichneten Abschnitte des Versunkenen Heiligtums (docs/MISSIONEN.md). Jeder Abschnitt ist ein `Place`: Umland, Wege und je Raum
 * ein eigener Umriss samt Einrichtung. Alle Maße in Metern, Räume von ihrer Mitte aus, nicht gedreht; hinten im Bild liegt -x/-z, Blick zur Kamera = `CAM`.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { dist, hypot } from '../../../../core/math';
import { BACK, GROUND as G, ICED, SOLID, THAWED, sdBox, sdCircle, sdEllipse, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import type { RoomModule } from './types';
import { flipped, isFlipped } from './free_kit';
import { coreOf, ground, off, things } from './wasser_kit';

/** Drehung, mit der ein Modell in die Kamera blickt */ export const CAM = BACK + Math.PI;
/** Umriss, von der Raummitte aus beschrieben */ export type Shape = (at: Pt) => Sdf;
export const round = (r: number, dx = 0, dz = 0): Shape => (o) => sdCircle(o.x + dx, o.z + dz, r);
export const rect = (hw: number, hd: number, rot = 0, cut = 0, dx = 0, dz = 0): Shape => (o) => sdBox(o.x + dx, o.z + dz, hw, hd, rot, cut);
export const oct = (r: number, dx = 0, dz = 0): Shape => rect(r, r, 0, r * 0.586, dx, dz);
export const oval = (rx: number, rz: number, rot = 0, dx = 0, dz = 0): Shape => (o) => sdEllipse(o.x + dx, o.z + dz, rx, rz, rot);
export const join = (...l: Shape[]): Shape => (o) => { const f = l.map((s) => s(o)); return (x, z) => { let d = Infinity; for (const g of f) d = Math.min(d, g(x, z)); return d; }; };
export const minus = (a: Shape, b: Shape): Shape => (o) => { const f = a(o), g = b(o); return (x, z) => Math.max(f(x, z), -g(x, z)); };
/** Schiffsrumpf: vorn spitz, hinten breit; `rot` zeigt zum Bug */
export const hull = (len: number, half: number, rot: number): Shape => (o) => { const s = exact.sin(rot), c = exact.cos(rot); return (x, z) => { const dx = x - o.x, dz = z - o.z, a = (dx * s + dz * c) / len, w = Math.abs(dx * c - dz * s), bow = a > 0 ? 1 - a * a * Math.sqrt(Math.sqrt(a)) : 1 - 0.28 * a * a; return Math.max(w - half * Math.sqrt(Math.max(0, bow)), (Math.abs(a) - 1) * len); }; };

export interface Rim { fill: number; w: number; /** Lücken 0..1 */ gaps?: number; /** auch vorn im Bild geschlossen */ all?: true }
export interface Look { form: Shape; floor: number; rim?: Rim; /** Unruhe der Kante */ rough?: number }
export interface OwnRoom extends RoomModule { look: Look }
export interface Way { main: number; side?: number; /** Belag in der Mitte */ inner?: number; /** halbe Breite der Hauptwege */ half?: number; /** Ausnahmen je Verbindung, 'A-B' */ halves?: Record<string, number>; rough?: number; /** Szenen links und rechts, alle 6 m */ edge?: (s: Stage, l: GenLink, i: number, side: number, half: number) => void }
export interface Place { rooms: Record<string, OwnRoom>; way: Way; /** Umland, bevor Räume und Wege entstehen */ land(c: MapCanvas, p: Plan): void; /** zum Schluss: Wahrzeichen im Umland, Bewuchs */ end?(c: MapCanvas, p: Plan): void; /** Schilf und Ranken am Rand streuen */ green?: number }

const LOOKS = new WeakMap<GenRoom, Look>(), PLACES = new WeakMap<MapCanvas, Place>(), HALVES = new WeakMap<GenLink, number>();
export const lookOf = (r: GenRoom) => LOOKS.get(r);
/** Umriss dort, wo der Raum steht; freie Expeditionen bauen ihn auch spiegelverkehrt */
const sited = (r: GenRoom, s: Shape): Sdf => { const f = s(r); return isFlipped(r) ? flipped(r, f) : f; };
/** Raum einer freien Expedition: Sein Umriss steht erst fest, wenn der Ort gezogen ist */ export const lookIn = (r: GenRoom, l: Look) => { LOOKS.set(r, l); };
export const placeAt = (c: MapCanvas) => PLACES.get(c);
/** Meldet den Abschnitt an: Ab hier kennen alle Schritte des Gebiets seine Umrisse. */
export function settleIn(c: MapCanvas, p: Plan, place: Place) { PLACES.set(c, place); for (const [k, r] of Object.entries(p.byKey)) { const m = place.rooms[k]; if (m) LOOKS.set(r, m.look); } for (const [k, h] of Object.entries(place.way.halves ?? {})) HALVES.set(linkOf(p, k[0]!, k[2]!), h); place.land(c, p); }

// ---------------------------------------------------------------- Gelände
export function carveRoom(c: MapCanvas, r: GenRoom, l: Look) {
  const f = sited(r, l.form), reach = r.r * 1.7 + 8;
  if (l.rim) { const { fill, w, gaps = 0.25, all } = l.rim; c.each((x, z) => f(x, z) - w, r, reach, 0, (i, x, z, d) => {
    if (!c.solid[i] || d + w < -0.5) return; const b = exact.cos(exact.atan2(x - r.x, z - r.z) - BACK), n = c.noise(x, z, 5, 17);
    if (n < gaps * 0.9 || (!all && b < -0.5 + n * 0.4) || d + (c.noise(x, z, 7, 18) - 0.5) * 1.6 > 0) return; c.fill[i] = fill;
  }); }
  c.carve(f, r, reach, l.floor, l.rough ?? 0.4, r.id + 1);
}
/** Halbe Breite eines Wegs */
export const halfOf = (l: GenLink, w: Way): number => HALVES.get(l) ?? (l.kind === 'main' ? w.half ?? l.width / 2 : 2.6);
export function carveWay(c: MapCanvas, l: GenLink, w: Way) {
  const main = l.kind === 'main', half = halfOf(l, w), ground = main ? w.main : w.side ?? w.main, out = l.pts.filter((p) => dist(p.x, p.z, l.a.x, l.a.z) > l.a.r * 0.7 && dist(p.x, p.z, l.b.x, l.b.z) > l.b.r * 0.7);
  c.carvePath(l.pts, half + 0.1, ground, w.rough ?? 0.2); if (main && w.inner !== undefined && out.length > 1) c.paintPath(out, 1.7, w.inner, 0.4);
}
/** Belag nur auf eigenen Zellen des Raums */
export const lay = (x: RoomCtx, s: Shape, ground: number, rough = 0.4, on = true) => { const reach = x.room.r * 1.7 + 4; x.c.each(sited(x.room, s), x.room, reach, rough, (i) => { if (!x.c.solid[i] && (!on || x.c.owner[i] === x.room.id + 1)) x.c.ground[i] = ground; }); };
/** Loch, Teich oder Fels im Raum; Laufwege bleiben frei */
export const sinkhole = (x: RoomCtx, s: Shape, fill: number, rough = 0.5, shore?: number) => { const reach = x.room.r * 1.7 + 4, f = sited(x.room, s); if (shore !== undefined) lay(x, (o) => { const raw = s(o); return (a, b) => raw(a, b) - 1.3; }, shore); x.c.block(f, x.room, reach, fill, rough); };
/** Flächen des Umlands */
export const mass = (c: MapCanvas, f: Sdf, at: Pt, reach: number, fill: number, rough = 0) => c.tint(f, at, reach, fill, rough);
export const fillAll = (c: MapCanvas, fn: (x: number, z: number, i: number) => number | undefined) => { for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) { const i = z * c.w + x, f = fn(x, z, i); if (f !== undefined) c.fill[i] = f; } };
/** Freihalten: rund um Räume und Wege liegt `fill`, damit das Umland Abstand hält */
export function moat(c: MapCanvas, p: Plan, d: number, fill: number) { for (const r of p.rooms) { const l = LOOKS.get(r), f = l ? l.form(r) : sdCircle(r.x, r.z, r.r); c.tint((x, z) => f(x, z) - d, r, r.r * 1.7 + d + 3, fill, 1); } for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) c.tint(sdCircle(l.pts[i]!.x, l.pts[i]!.z, d + 3.2), l.pts[i]!, d + 6, fill, 1); }
/** Zahnräder, Rohre und Regale stammen aus den vereisten Orten der Frostkrone: Hier stehen sie ohne Schnee */
export const thaw = (c: MapCanvas) => { for (const p of c.props) if (ICED.has(p.kind) && p.variant < THAWED) p.variant = THAWED + (p.kind === 'gearwork' ? 0 : p.variant); /* das vereiste Mühlrad gehört nicht hierher */ };
/** Moos in den Fugen: Flecken im Pflaster, nie an einer gemauerten Wasserkante */
export function mossy(c: MapCanvas, much = 0.7, from: number = G.stone, to: number = G.moss, size = 5) {
  const wet = (i: number) => c.ground[i] === G.shallow || (!!c.solid[i] && c.fill[i] === SOLID.water);
  for (let z = 3; z < c.h - 3; z++) for (let x = 3; x < c.w - 3; x++) { const i = z * c.w + x; if (c.solid[i] || c.ground[i] !== from || c.noise(x, z, size, 51) <= much) continue; let near = false; for (let b = -2; b <= 2 && !near; b++) for (let a = -2; a <= 2 && !near; a++) near = wet(i + b * c.w + a); if (!near) c.ground[i] = to; }
}
/** Stufen quer über den Weg: abwechselnd zwei Beläge, je `step` Meter tief */
export function steps(c: MapCanvas, pts: Pt[], half: number, a: number, b: number, step = 1.5) {
  let run = 0; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1]!, q = pts[i]!, l = dist(p.x, p.z, q.x, q.z), rot = exact.atan2(q.x - p.x, q.z - p.z); for (let d = 0; d < l; d += 0.5) { const m = { x: p.x + ((q.x - p.x) * d) / l, z: p.z + ((q.z - p.z) * d) / l }, g = Math.floor((run + d) / step) % 2 ? a : b; c.each(sdBox(m.x, m.z, half, 0.5, rot), m, half + 1, 0, (k) => { if (!c.solid[k] && !c.owner[k]) c.ground[k] = g; }); } run += l; }
}
/** Punkte einer Verbindung zwischen zwei Räumen */
export const linkOf = (p: Plan, a: string, b: string): GenLink => p.links.find((l) => (l.a === p.byKey[a] && l.b === p.byKey[b]) || (l.a === p.byKey[b] && l.b === p.byKey[a]))!;
/** Stück des Wegs, das außerhalb beider Räume liegt */
export const between = (c: MapCanvas, l: GenLink): Pt[] => l.pts.filter((q) => !c.owner[c.idx(q.x, q.z)]);

// ---------------------------------------------------------------- Bildmaße: `rt` Meter nach rechts, `up` Meter nach hinten im Bild. Das Handy zeigt quer etwa 13 m nach jeder Seite, 9 m nach hinten, 7 m nach vorn
export { off };
/** Rechteck, im Bild gerade */ export const pane = (hw: number, hd: number, rt = 0, up = 0, cut = 0): Shape => { const [x, z] = off(rt, up); return rect(hw, hd, Math.PI / 4, cut, x, z); };
export const disc = (r: number, rt = 0, up = 0): Shape => { const [x, z] = off(rt, up); return round(r, x, z); };
export const oval2 = (rx: number, ry: number, rt = 0, up = 0): Shape => { const [x, z] = off(rt, up); return oval(rx, ry, Math.PI / 4, x, z); };
/** Wie `bits`, nur in Bildmaßen: [Art, rechts, hinten, Drehung, Größe, Sonstiges] */
export const view = (x: RoomCtx, list: Bit[], rot = CAM) => bits(x, list.map(([k, rt, up, ...r]) => { const [a, b] = off(rt, up); return [k, a, b, ...r] as Bit; }), rot);
/** Reihe in Bildmaßen */ export const file = (x: RoomCtx, a: [number, number], b: [number, number], every: number, kinds: (PropKind | null)[], o: PropOpts & { face?: number } = {}) => { const p = off(...a), q = off(...b); line(x, p[0], p[1], q[0], q[1], every, kinds, o); };
/** Tiefes Becken mit gemauerter Kante; Laufwege bleiben frei */ export const basin = (x: RoomCtx, ...s: Shape[]) => { for (const f of s) sinkhole(x, f, SOLID.water, 0); };

// ---------------------------------------------------------------- Einrichtung
/** [Art, rechts, vorn, Drehung zur Kamera hin, Größe, Sonstiges] */ export type Bit = [PropKind, number, number, number?, number?, PropOpts?];
export function bits(x: RoomCtx, list: Bit[], rot = CAM) { const turn = isFlipped(x.room); for (const [k, a, b, r = 0, scale = 1, o] of list) x.c.prop(k, x.room.x + (turn ? b : a), x.room.z + (turn ? a : b), { rot: rot + (turn ? -r : r), scale, ...o }); }
/** Dinge im Umland, in Kartenmetern; stehen auch im Wasser */
export function yonder(c: MapCanvas, list: Bit[], rot = CAM) { for (const [k, x, z, r = 0, scale = 1, o] of list) c.prop(k, x, z, { rot: rot + r, scale, inSolid: true, ...o }); }
/** Reihe von A nach B, `every` Meter; `kinds` im Wechsel, null = Lücke */
export function row(c: MapCanvas, a: Pt, b: Pt, every: number, kinds: (PropKind | null)[], o: PropOpts & { face?: number } = {}) {
  const l = hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / every)); for (let i = 0; i <= n; i++) { const k = kinds[i % kinds.length]; if (k) c.prop(k, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, { rot: o.face ?? CAM, ...o }); }
}
/** Dasselbe im Raum, von der Mitte aus */
export const line = (x: RoomCtx, ax: number, az: number, bx: number, bz: number, every: number, kinds: (PropKind | null)[], o: PropOpts & { face?: number } = {}) => (isFlipped(x.room) ? row(x.c, { x: x.room.x + az, z: x.room.z + ax }, { x: x.room.x + bz, z: x.room.z + bx }, every, kinds, o) : row(x.c, { x: x.room.x + ax, z: x.room.z + az }, { x: x.room.x + bx, z: x.room.z + bz }, every, kinds, o));
/** Kranz um die Raummitte; Ausgänge bleiben offen */
export function wreath(x: RoomCtx, r: number, n: number, kinds: (PropKind | null)[], o: PropOpts & { off?: number; gap?: number; inward?: true } = {}) {
  for (let i = 0; i < n; i++) { const a = (o.off ?? 0) + (i / n) * Math.PI * 2, k = kinds[i % kinds.length]; if (!k || x.exits.some((e) => exact.cos(e - a) > exact.cos(o.gap ?? 0.35))) continue; x.c.prop(k, x.room.x + exact.sin(a) * r, x.room.z + exact.cos(a) * r, { rot: o.inward ? a + Math.PI : CAM, ...o }); }
}
/** Rand entlang des eigenen Umrisses: `margin` Meter innen, etwa alle `every` Meter etwas aus `kinds` */
export function hem(x: RoomCtx, margin: number, every: number, kinds: (PropKind | null)[], o: PropOpts & { keep?: number; back?: true } = {}) {
  const f = sited(x.room, LOOKS.get(x.room)!.form), { room: r, c, rng } = x; let i = rng.int(0, 5), last: Pt | null = null;
  for (let a = 0; a < Math.PI * 2; a += 0.03) { let d = 1; while (d < r.r * 1.8 && f(r.x + exact.sin(a) * (d + 0.4), r.z + exact.cos(a) * (d + 0.4)) < -margin) d += 0.4;
    const p = { x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d }; if (last && dist(p.x, p.z, last.x, last.z) < every) continue; last = p; const k = kinds[i++ % kinds.length], back = exact.cos(a - BACK);
    if (!k || (o.back && back < -0.1) || !rng.chance(o.keep ?? 0.85)) continue; /* Geländer nie quer in der Mündung eines Stegs */ if ((k === 'bridge_rail' || k === 'fence') && x.exits.some((e) => exact.cos(e - a) > 0.93)) continue; c.prop(k, p.x + rng.range(-0.3, 0.3), p.z + rng.range(-0.3, 0.3), { ...o, rot: o.rot ?? CAM + rng.range(-0.3, 0.3), scale: (o.scale ?? 1) * rng.range(0.9, 1.12) }); }
}
/** Raum mit Umriss, Boden und Einrichtung */
export function hall(name: string, form: Shape, floor: number, o: { rim?: Rim; rough?: number; core?: number; mark?: [number, number]; shape?: (x: RoomCtx) => void; dress?: (x: RoomCtx) => void; tags?: string[] } = {}): OwnRoom {
  return { name, look: { form, floor, rim: o.rim, rough: o.rough }, ...(o.core ? { core: o.core } : {}), ...(o.mark ? { mark: o.mark } : {}), ...(o.tags ? { tags: o.tags } : {}), ...(o.shape ? { shape: o.shape } : {}), dress: (x) => o.dress?.(x) };
}
/** Raum in Kurzschrift (wasser_kit): Boden und Dinge als je eine Zeile in Bildmaßen, `mark` = Platz des Ziels, ebenso */
export function yard(name: string, form: Shape, floor: number, soil: string, list: string, o: { rim?: Rim; rough?: number; mark?: [number, number]; dress?: (x: RoomCtx) => void } = {}): OwnRoom {
  return hall(name, form, floor, { rim: o.rim, rough: o.rough ?? 0.1, ...coreOf(soil), mark: o.mark && off(...o.mark), shape: (x) => ground(x, soil), dress: (x) => { things(x, list); o.dress?.(x); } });
}
export { G, SOLID as F, BACK };
