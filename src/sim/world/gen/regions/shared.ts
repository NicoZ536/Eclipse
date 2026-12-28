import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, type MapCanvas, sdCircle, type Pt } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import { RoomCtx, type Stage } from '../stage';

/** Streut nicht kollidierenden Bewuchs in Gruppen; `where` prüft Boden und Lage. */
export function scatter(c: MapCanvas, step: number, chance: number, size: number, salt: number, kinds: PropKind[], where: (ground: number, x: number, z: number) => boolean, scale: [number, number] = [0.8, 1.25]) {
  for (let z = 3; z < c.h - 3; z += step) for (let x = 3; x < c.w - 3; x += step) {
    const px = x + c.rng.range(0, step), pz = z + c.rng.range(0, step); if (!c.open(px, pz)) continue;
    if (c.noise(px, pz, size, salt) < 1 - chance || c.lane[c.idx(px, pz)] === 2 || !where(c.ground[c.idx(px, pz)]!, px, pz)) continue;
    c.prop(c.rng.pick(kinds), px, pz, { scale: c.rng.range(scale[0], scale[1]), collide: 0 });
  }
}
/** Hindernisse direkt am Rand der begehbaren Fläche: macht Ränder körperlich. */
export function edge(c: MapCanvas, step: number, chance: number, kinds: PropKind[], o: { fill?: number[]; scale?: [number, number]; salt?: number } = {}) {
  for (let z = 4; z < c.h - 4; z += step) for (let x = 4; x < c.w - 4; x += step) {
    const px = x + c.rng.range(0, step), pz = z + c.rng.range(0, step), i = c.idx(px, pz); if (c.solid[i] || c.lane[i]) continue;
    let near = 0; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) { const j = c.idx(px + dx, pz + dz); if (c.solid[j] && (!o.fill || o.fill.includes(c.fill[j]!))) near++; }
    if (!near || !c.rng.chance(chance)) continue;
    c.prop(c.rng.pick(kinds), px, pz, { scale: c.rng.range(...(o.scale ?? [0.8, 1.2])) });
  }
}
/** Große Flächen gleicher Füllung im Umland (Klippenzüge, Seen, Ruinenfelder). */
export function landmass(c: MapCanvas, fill: number, size: number, threshold: number, salt: number) {
  for (let i = 0; i < c.fill.length; i++) if (c.solid[i] && c.noise(i % c.w, (i / c.w) | 0, size, salt) > threshold) c.fill[i] = fill;
}

/** Freie Gegenden zwischen Räumen und Wegen, die weitesten zuerst; `room` = Abstand zum nächsten Rand. */
export function wilds(p: Plan, count: number): (Pt & { room: number })[] {
  const cand: (Pt & { room: number })[] = [], far = (x: number, z: number, q: Pt) => Math.sqrt((q.x - x) ** 2 + (q.z - z) ** 2);
  for (let z = 6; z < p.h; z += 6) for (let x = 6; x < p.w; x += 6) {
    let d = Infinity;
    for (const r of p.rooms) d = Math.min(d, far(x, z, r) - r.r - (r === p.boss ? 9 : 0));
    for (const l of p.links) for (let i = 0; d > 5 && i < l.pts.length; i += 3) d = Math.min(d, far(x, z, l.pts[i]!) - l.width / 2);
    if (d > 5) cand.push({ x, z, room: d });
  }
  cand.sort((a, b) => b.room - a.room);
  const out: typeof cand = [];
  for (const q of cand) if (out.length < count && out.every((o) => dist(o.x, o.z, q.x, q.z) > (o.room + q.room) * 1.15 + 5)) out.push(q);
  return out;
}

// ------------------------------------------------------------ Platzierung am echten Raumrand

const around = (r: GenRoom, a: number, d: number) => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
/** Entfernung von der Raummitte bis zur Wand in Richtung `ang`. */
export function wall(x: RoomCtx, ang: number): number { const r = x.room; let d = r.r * 0.55; while (d < r.r * 1.35) { const q = around(r, ang, d + 0.5); if (!x.c.open(q.x, q.z)) break; d += 0.5; } return d; }
/** Szenen auf freie Richtungen verteilen, `margin` Meter vor der Wand. */
export function place(x: RoomCtx, margin: number, ...list: ((s: Stage) => void)[]) {
  for (const f of list) { const a = x.spot(); if (a === undefined) return; f(x.at(a, Math.max(x.room.r * 0.5, Math.min(wall(x, a - 0.2), wall(x, a), wall(x, a + 0.2)) - margin))); }
}
/** Requisiten dicht an der Wand entlang, Ausgänge bleiben offen. */
export function lining(x: RoomCtx, n: number, margin: number, fn: (s: Stage, i: number) => void, gap = 0.4) { x.rim(n, 0, (_, i, a) => fn(x.at(a, wall(x, a) - margin), i), gap); }
/** Drehung der Raummitte, bei der die meisten Punkte [rechts, vorn, Radius] frei sind. */
export function bestAxis(x: RoomCtx, pts: [number, number, number][], solid = false): number {
  let best = 0, most = -1;
  for (let i = 0; i < 24; i++) { const rot = (i / 24) * TAU, s = x.mid(rot), n = pts.filter(([lx, lz, r]) => { const q = s.w(lx, lz); return x.c.clear(q.x, q.z, r, { solid }); }).length; if (n > most) { most = n; best = rot; } }
  return best;
}
/** Großes Wahrzeichen: höhlt sich eine Nische in die Wand und rückt nach hinten, bis der Laufweg frei bleibt. */
export function landmark(s: Stage, kind: PropKind, lz: number, size: number, o: { lx?: number; rot?: number; scale?: number; ground?: number; variant?: number; collide?: number } = {}): boolean {
  const c = s.c, id = s.roomId + 1;
  for (const scale of [o.scale ?? 1, (o.scale ?? 1) * 0.85, (o.scale ?? 1) * 0.7]) for (const back of [0, 0.8, 1.6, 2.4]) {
    const r = size * scale, p = s.w(o.lx ?? 0, lz - back), reach = r + 0.8; if (!c.inside(p.x, p.z, reach + 3)) continue;
    // Nische nur in massives Gestein: nie in fremde Wege oder Kammern durchbrechen
    let ok = true; c.each(sdCircle(p.x, p.z, reach + 1.6), p, reach + 2, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; });
    if (ok) { const near = sdCircle(p.x, p.z, reach); c.each(near, p, reach + 1, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = o.ground ?? GROUND.ash; c.owner[i] = id; } }); }
    if (s.put(kind, o.lx ?? 0, lz - back, o.rot ?? 0, { scale, ...(o.variant === undefined ? {} : { variant: o.variant }), ...(o.collide === undefined ? {} : { collide: (o.collide * scale) / (o.scale ?? 1) }) })) return true;
  }
  return false;
}
/** Torbogen über einem Weg. Vorn im Bild entfällt er: Seine niedrige Fassung wäre Schutt mitten auf dem Weg. */
export function gateway(s: Stage, scale = 1.4) { if (!s.c.isFront(s.x, s.z)) s.put('arch_broken', 0, 0, 0, { onLane: true, scale }); }
// ------------------------------------------------------------ Bildaufbau

/** Hohe Formen, die einen Raum von hinten tragen */
const HIGH = new Set<PropKind>(['tree_giant', 'tree_twisted', 'statue', 'statue_giant', 'obelisk', 'monolith', 'house_ruin', 'tower_ruin', 'gatehouse', 'forge_ruin', 'giant_ribs', 'arch', 'arch_broken', 'bookshelf', 'tent', 'rift', 'eclipse_shard', 'dune_tent', 'buried_colossus']);
export interface Focus { kind: PropKind; /** Kollisionsradius bei scale 1 */ size: number; scale: number }
/** Jeder Raum ohne Wahrzeichen bekommt hinten einen Blickfang, falls seine Szenen keinen haben (etwa weil dort die Ausgänge liegen). */
export function focus(c: MapCanvas, p: Plan, ground: number, pick: (r: GenRoom) => Focus, /** hat schon einen */ has: (r: GenRoom) => boolean = () => false) {
  for (const r of p.rooms) {
    if (r.core || r === p.boss || has(r) || c.props.some((q) => { const dx = q.x - r.x, dz = q.z - r.z; return dx + dz < -r.r * 0.2 && HIGH.has(q.kind) && dx * dx + dz * dz < (r.r + 4) ** 2; })) continue;
    const x = new RoomCtx(c, p, r, c.rng), f = pick(r);
    for (const o of [0.1, -0.2, 0.4, -0.5, 0.7, -0.8, 1, -1.1, 1.35, -1.4, 1.65, -1.7]) {
      const a = BACK + o; if (x.exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.4)) continue;
      if (landmark(x.at(a, wall(x, a) - f.size * f.scale * 0.6), f.kind, 0, f.size, { scale: f.scale, ground })) break;
    }
  }
}
/** Mauerreste und Zelte vorn im Bild werden zu niedrigem Schutt und Karren; Aufbauten eines Ereignisses bleiben. */
export function lowFront(c: MapCanvas) {
  const kept = c.interactables.filter((i) => i.kind === 'event' || i.kind === 'merchant' || i.kind === 'npc');
  for (const q of c.props) {
    if ((q.kind !== 'wall_ruin' && q.kind !== 'tent') || !c.isFront(q.x, q.z) || kept.some((i) => dist(i.x, i.z, q.x, q.z) < 4)) continue;
    const ruin = q.kind === 'wall_ruin'; q.kind = ruin ? 'rubble' : 'cart'; q.scale = Math.min(1.1, q.scale); q.collide = q.collide && (ruin ? 0.6 : 1.1) * q.scale;
  }
}
export { SOLID };
