/**
 * Bootsstrecken in den Abschnitten der Aufträge. Beim Bau ist eine solche Strecke gewöhnlicher Boden, damit alle Nachweise der Begehbarkeit gelten.
 * Ganz zuletzt wird sie geflutet: Jede Insel bekommt einen Anleger, das Boot liegt am ersten, und Felsen und Treibgut säumen den Kurs.
 * Flache Stellen (`GROUND.shallow`) werden zu Watt, in dem man bei Flut watet (world/sea/tide).
 */
import { exact } from '../../../../core/exact';
import type { IsleId } from '../../../../contracts/ids';
import type { LevelMap, PropPlacement, SeaMap } from '../../../../contracts/sim';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import type { Rng } from '../../../../core/rng';
import { bodiesOf } from '../../../colliders';
import { GROUND, SOLID, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { BERTH, ROOM, fairway, jetty } from './index';

/** Halbe Breite des Streifens, der geflutet wird; ringsum ist ohnehin Meer */ export const STRIP = 3.4;
/** Hier liegt das Boot etwas dichter am Steg als auf der großen Seekarte, m */ const MOOR = 3.25;
export interface Course { /** Seite der Felsen neben dem Kurs, Abstand in m; 0 = freies Wasser */ rocks?: number; /** Treibgut auf dem Kurs */ loot?: number }
/** Strecken in der Reihenfolge des Grundrisses */
export const sails = (p: Plan): GenLink[] => p.links.filter((l) => l.sail);

// Alles mit gerechneter Lage entsteht in eigenen Funktionen und nicht als Objekt direkt in der Schleife: Chromium 153 vermischt dort sonst manchmal Felder mehrerer Objekte (siehe `settled` in ./index)
type Thing = LevelMap['interactables'][number];
const spotAt = (r: Pt, s: number, c: number, d: number, a: number): Pt & { a: number } => ({ x: r.x + s * d, z: r.z + c * d, a });
const moored = (at: Pt & { a: number }, isle: SeaMap['landings'][number]['isle']): SeaMap['landings'][number] => ({ isle, x: at.x, z: at.z, bx: at.x + exact.sin(at.a) * MOOR, bz: at.z + exact.cos(at.a) * MOOR, rot: at.a + Math.PI / 2 });
const landing = (l: SeaMap['landings'][number], rot: number, roomId: number, n: number): Thing => ({ kind: 'landing', x: l.x, z: l.z, rot, radius: 1.2, state: 0, prompt: '', hold: 0, roomId, data: { isle: l.isle, n } });
const stone = (q: Pt, r: number): Pt & { r: number } => ({ x: q.x, z: q.z, r });
const stack = (x: number, z: number, r: number, rng: Rng): PropPlacement => ({ kind: 'sea_stack', x, z, rot: rng.range(0, TAU), scale: r / 1.5, variant: rng.int(0, 3), collide: r });
const flotsam = (q: Pt, rng: Rng): Thing => ({ kind: 'flotsam', x: q.x, z: q.z, rot: rng.range(0, TAU), radius: 0.8, state: 0, prompt: '', hold: 0, roomId: -1, data: { look: rng.int(0, 2) } });

/** Liegt der Punkt auf einem Weg oder in einem Raum an Land? */
function landOf(p: Plan) { const walks = p.links.filter((l) => !l.sail); return (x: number, z: number) => p.rooms.some((r) => dist(r.x, r.z, x, z) < r.r * 0.94) || walks.some((l) => l.pts.some((q) => dist(q.x, q.z, x, z) < l.width / 2)); }

export function launch(m: LevelMap, p: Plan, isle: IsleId, rng: Rng, courses: Course[] = []): void {
  const W = m.w, n = W * m.h, cell = (x: number, z: number) => Math.floor(z) * W + Math.floor(x), sea: SeaMap = (m.sea = { landings: [], bars: [], bar: new Uint8Array(n), quest: { rooms: [], legs: [] } }), legs = sails(p);
  const wet = (x: number, z: number) => x > 2 && z > 2 && x < W - 2 && z < m.h - 2 && m.solid[cell(x, z)] === 1 && m.fill[cell(x, z)] === SOLID.water;
  const flood = (x: number, z: number, r: number, keep: (x: number, z: number) => boolean) => { for (let cz = Math.floor(z - r); cz <= z + r; cz++) for (let cx = Math.floor(x - r); cx <= x + r; cx++) { if (cx < 1 || cz < 1 || cx >= W - 1 || cz >= m.h - 1 || dist(cx + 0.5, cz + 0.5, x, z) > r || keep(cx + 0.5, cz + 0.5)) continue; const i = cz * W + cx; m.solid[i] = 1; m.fill[i] = SOLID.water; } };
  if (legs.length) {
    const land = landOf(p); for (const l of legs) for (const q of l.pts) flood(q.x, q.z, STRIP, land);
    const stops: GenRoom[] = []; for (const l of legs) for (const r of [l.a, l.b]) if (!stops.includes(r)) stops.push(r);
    for (const r of stops) {
      const at = berth(m, r, p, legs.filter((l) => l.a === r || l.b === r), wet); flood(at.x + exact.sin(at.a) * (BERTH + 0.6), at.z + exact.cos(at.a) * (BERTH + 0.6), ROOM, (x, z) => dist(x, z, r.x, r.z) < dist(at.x, at.z, r.x, r.z) + 0.4);
      const l = moored(at, r === p.start ? 'pier' : isle); sea.landings.push(l); sea.quest!.rooms.push(r.id); jetty(m, l, m.rooms.find((q) => q.id === r.id)!);
      m.interactables.push(landing(l, at.a, r.id, sea.landings.length - 1));
    }
    sea.quest!.legs = legs.map((l) => [stops.indexOf(l.a), stops.indexOf(l.b)]);
    // Was auf dem geflochtenen Streifen stand, ist nun im Wasser
    const berths = sea.landings; m.props = m.props.filter((o) => !legs.some((l) => l.pts.some((q) => dist(q.x, q.z, o.x, o.z) < STRIP + 1.6) && m.solid[cell(o.x, o.z)] === 1) && !berths.some((l) => bodiesOf(o).some((b) => dist(b.x, b.z, l.bx, l.bz) < b.r + 4.2) && m.solid[cell(o.x, o.z)] === 1) && !berths.some((l) => o.collide > 0 && dist(o.x, o.z, l.x, l.z) < o.collide + 1.5));
    m.lights = m.lights.filter((o) => !legs.some((l) => l.pts.some((q) => dist(q.x, q.z, o.x, o.z) < STRIP + 1)) || m.solid[cell(o.x, o.z)] === 0);
    reefs(m, sea, legs, courses, rng, wet);
    const l = berths[0]!; m.interactables.push({ kind: 'boat', x: l.bx, z: l.bz, rot: l.rot, radius: 2.6, state: 0, prompt: 'Alle ins Boot', hold: 0.8, roomId: -1, data: { hull: 100, crew: 0, at: 0 } });
    const s = m.rooms.find((r) => r.id === p.start.id)!; if (legs.some((k) => k.a === p.start)) m.spawn = { x: s.x, z: s.z, facing: exact.atan2(l.x - s.x, l.z - s.z) };
    dryTrails(m, cell);
  }
  /* Am Steg liegt nichts herum, und was im Wasser läge, entfällt */ if (legs.length) m.interactables = m.interactables.filter((i) => (i.kind !== 'breakable' && i.kind !== 'resource') || (!m.solid[cell(i.x, i.z)] && sea.landings.every((l) => dist(i.x, i.z, l.x, l.z) > 3)));
  for (let i = 0; i < n; i++) if (!m.solid[i] && m.ground[i] === GROUND.shallow) sea.bar[i] = 1;
}

/** Anleger einer Insel: dort, wo beide Strecken gut wegkommen, freies Wasser liegt und kein Landweg mündet */
function berth(m: LevelMap, r: GenRoom, p: Plan, legs: GenLink[], wet: (x: number, z: number) => boolean): Pt & { a: number } {
  const way = (l: GenLink) => { const pts = l.a === r ? l.pts : [...l.pts].reverse(), q = pts.find((o) => dist(o.x, o.z, r.x, r.z) > r.r * 1.3) ?? pts[pts.length - 1]!; return exact.atan2(q.x - r.x, q.z - r.z); }, dirs = legs.map(way), exits = p.links.filter((l) => !l.sail && (l.a === r || l.b === r)).map(way);
  let best = { x: r.x, z: r.z, a: dirs[0]! }, top = -Infinity; const open = (x: number, z: number) => m.solid[Math.floor(z) * m.w + Math.floor(x)] === 0;
  for (let k = 0; k < 36; k++) {
    const a = dirs[0]! + (k / 36) * TAU, s = exact.sin(a), c = exact.cos(a); if (exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.6)) continue;
    let d = 2; while (d < r.r + 6 && open(r.x + s * (d + 0.5), r.z + c * (d + 0.5))) d += 0.25; let free = 0; for (let e = 1; e < 15; e++) { if (![-3, 0, 3].every((o) => wet(r.x + s * (d + e) + c * o, r.z + c * (d + e) - s * o) || e < 4)) break; free = e; }
    const v = free * 0.5 + Math.min(...dirs.map((o) => exact.cos(o - a))) * 7 + dirs.reduce((t, o) => t + exact.cos(o - a), 0); if (v > top) { top = v; best = spotAt(r, s, c, d - 1.1, wrapAngle(a)); }
  }
  return best;
}

/** Felsen neben dem Kurs und Treibgut darauf. Ein breites Fahrwasser zu jedem Anleger bleibt immer frei. */
function reefs(m: LevelMap, sea: SeaMap, legs: GenLink[], courses: Course[], rng: Rng, wet: (x: number, z: number) => boolean) {
  const stones: (Pt & { r: number })[] = [], quiet = fairway(m, sea.landings), roomy = (x: number, z: number, r: number) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; if (!wet(x + exact.sin(a) * r, z + exact.cos(a) * r)) return false; } return true; };
  legs.forEach((l, i) => {
    const o = courses[i] ?? {}, [ia, ib] = sea.quest!.legs[i]!, a = sea.landings[ia]!, b = sea.landings[ib]!, d = dist(a.bx, a.bz, b.bx, b.bz), ux = (b.bx - a.bx) / d, uz = (b.bz - a.bz) / d, at = (s: number, off: number) => ({ x: a.bx + ux * s - uz * off, z: a.bz + uz * s + ux * off }), set: typeof stones = [];
    if (o.rocks) for (let s = 10; s < d - 8; s += 8.5) for (const side of [-1, 1]) { const q = at(s + rng.range(-1.5, 1.5), side * rng.range(o.rocks, o.rocks + 4)), r = 1.5 * rng.range(0.85, 1.35); if (!roomy(q.x, q.z, r + 1) || [...stones, ...set].some((t) => dist(t.x, t.z, q.x, q.z) < 6.5) || sea.landings.some((t) => dist(t.bx, t.bz, q.x, q.z) < 9)) continue; set.push(stone(q, r)); }
    const keep = [set, set.filter((_, k) => k % 2), set.filter((_, k) => k % 3 === 0)].find((t) => quiet([...stones, ...t])) ?? []; stones.push(...keep); for (const { x, z, r } of keep) m.props.push(stack(x, z, r, rng));
    const loot = o.loot ?? 2; for (let k = 0; k < loot; k++) for (let t = 0; t < 8; t++) { const q = at(d * ((k + 1) / (loot + 1)) + rng.range(-2, 2), rng.range(-3, 3)); if (!roomy(q.x, q.z, 1.4) || stones.some((s) => dist(s.x, s.z, q.x, q.z) < s.r + 2.6) || sea.landings.some((s) => dist(s.bx, s.bz, q.x, q.z) < 7)) continue; m.interactables.push(flotsam(q, rng)); break; }
  });
}
/** Fußspuren hören am Wasser auf */
function dryTrails(m: LevelMap, cell: (x: number, z: number) => number) {
  m.interactables = m.interactables.filter((i) => {
    if (i.kind !== 'beat' || !i.data.trail) return true; const pts = i.data.pts as number[], dry = (k: number) => !m.solid[cell(pts[k * 2]!, pts[k * 2 + 1]!)]; let from = 0, best = [0, 0]; for (let k = 0; k <= pts.length / 2; k++) if (k === pts.length / 2 || !dry(k)) { if (k - from > best[1]! - best[0]!) best = [from, k]; from = k + 1; }
    if (best[1]! - best[0]! < 3) return false; if (best[1]! - best[0]! === pts.length / 2) return true; i.data = { ...i.data, pts: pts.slice(best[0]! * 2, best[1]! * 2) }; const mid = ((best[0]! + best[1]!) >> 1) * 2; i.x = pts[mid]!; i.z = pts[mid + 1]!; return true;
  });
}
