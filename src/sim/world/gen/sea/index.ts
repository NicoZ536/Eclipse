/**
 * Karte des Nebelmeers. Jede Insel entsteht wie ein kleines Gebiet auf ihrem eigenen Blatt (Räume, Wege, Szenen, Nachweis) und wird dann ins Meer gesetzt.
 * Dazwischen liegen Fahrrinnen fürs Boot und Sandbänke, die nur bei Ebbe trocken sind. Regeln: sim/world/sea.
 */
import { ISLE_IDS, SEA_BOSS_IDS, type IsleId } from '../../../../contracts/ids';
import type { Interactable, LevelMap, MapRoom, MapSpec, QuestSpec, SeaMap } from '../../../../contracts/sim';
import { TAU, dist, hypot } from '../../../../core/math';
import { Rng, hash2 } from '../../../../core/rng';
import { GROUND, MapCanvas, SOLID, sdCircle, sdEllipse, type Pt } from '../canvas';
import type { Layout } from '../layouts';
import { makePlan, type GenRoom, type Plan } from '../plan';
import { planSides, populate, sprinkle } from '../populate';
import { lowFront } from '../regions/shared';
import type { RoomModule } from '../regions/types';
import { RoomCtx } from '../stage';
import { finalize } from '../validate';
import { AT, BARS, ISLES, SEA_H, SEA_W } from './layout';
import { ISLE, PIER } from './isles';
import { placeMark, questSite } from '../../quests/map';

const GLOW: [string, string] = ['#ffb45a', '#7fe0c8'];
/** Abstand des Boots vom Anleger und Platz, den es dort braucht */ const BERTH = 3.6, ROOM = 4.4;
export const isleOf = (r: Pick<MapRoom, 'tags'>): IsleId | null => (r.tags.find((t) => t.startsWith('isle:'))?.slice(5) as IsleId | undefined) ?? null;

interface Sheet { c: MapCanvas; plan: Plan; dx: number; dz: number; landing: { x: number; z: number; a: number } }

/** Ein Blatt mit einer Insel; `flip` spiegelt sie zusammen mit der Karte */
function island(id: IsleId, rng: Rng, order: number, taken: string[], quest?: QuestSpec): Sheet {
  const isle = ISLE[id], at = AT[id], plan = makePlan(rng.pick(ISLES[id]), rng, 'organic'), c = new MapCanvas(plan.w, plan.h, rng.fork(7), SOLID.water, isle.ground); c.stages = plan.rooms;
  let k = 0; const mix = [...isle.mix.slice(0, 2), ...rng.shuffle(isle.mix.slice(2))];
  for (const r of plan.rooms) { r.tags.push(`isle:${id}`); if (r.slot === 'side') r.type = mix[k++ % mix.length]!; r.depth = r.slot === 'boss' ? 1 : Math.min(0.9, 0.18 + order * 0.16 + r.depth * 0.4); if (r.slot === 'fight') r.lock = r.depth > 0.35 && rng.chance(0.3); }
  const key = plan.rooms.find((r) => r.slot === 'key'); if (key && !quest) key.tags.push(`mini:${SEA_BOSS_IDS[ISLE_IDS.indexOf(id)]!}`);
  // Im Auftrag sind die drei Wachen nicht hier: Ihr Platz ist ein gewöhnlicher Raum oder das Ziel
  const mark = quest && key ? questSite(quest).marks.indexOf(id) : -1; if (key && quest) { key.type = 'combat'; key.lock = false; if (mark >= 0) key.tags.push(`mark:${mark}`); }
  const sides = planSides(c, plan, 'mistsea', taken); taken.push(...[...sides.values()].flatMap((s) => (s.event && s.event.room === 'event' ? [s.event.id] : []))); for (const s of sides.values()) delete s.vault; for (const r of plan.rooms) if (r.type === 'puzzle') { sides.set(r.id, { puzzle: 'runes' }); r.tags = [...r.tags.filter((t) => t !== 'seal' && t !== 'runes'), 'runes']; }
  const ctx = new Map(plan.rooms.map((r) => [r.id, new RoomCtx(c, plan, r, c.rng)]));

  // Gelände: Räume und Wege aus dem Wasser heben, dazwischen Fels, Dünen oder Wrackteile. Am Ufer bleibt Wasser.
  const mid = plan.rooms.reduce((m, r) => ({ x: m.x + r.x / plan.rooms.length, z: m.z + r.z / plan.rooms.length }), { x: 0, z: 0 });
  const reach = (r: GenRoom) => { const d = dist(r.x, r.z, mid.x, mid.z); return { x: r.x + ((mid.x - r.x) * 0.5), z: r.z + ((mid.z - r.z) * 0.5), r: d * 0.42 + 4 }; };
  for (const r of plan.rooms) if (r.slot !== 'start') { const q = reach(r); c.tint(sdCircle(q.x, q.z, q.r), q, q.r + 3, isle.core, isle.rough); }
  for (const r of plan.rooms) c.carve(sdEllipse(r.x, r.z, r.r * (r.slot === 'boss' ? 1 : 1.05), r.r * (r.slot === 'boss' ? 1 : rng.range(0.93, 1)), rng.range(0, 3)), r, r.r + 4, isle.ground, r.slot === 'boss' ? 0.3 : 1.1, r.id + 1);
  for (const l of plan.links) { c.carvePath(l.pts, l.width / 2, isle.ground, 0.8); c.paintPath(l.trail, l.kind === 'main' ? 1.7 : 1.1, isle.path, 0.6); }

  // Anleger: vom Startraum hinaus, wo zuerst freies Wasser kommt
  const s = plan.start, landing = berth(c, s, mid);
  c.block(sdCircle(landing.x + Math.sin(landing.a) * BERTH, landing.z + Math.cos(landing.a) * BERTH, ROOM), landing, BERTH + ROOM + 2, SOLID.water);
  c.keep(sdCircle(landing.x, landing.z, 2.6), landing, 3);

  const deck = (l: RoomModule[]) => { let d: RoomModule[] = []; return () => { if (!d.length) d = rng.shuffle([...l]); return d.pop()!; }; }, fight = deck(isle.fights), side = new Map(Object.entries(isle.sides).map(([t, l]) => [t, deck(l!)]));
  const pick = (r: GenRoom): RoomModule => r.slot === 'fight' ? fight() : r.slot === 'key' ? isle.key! : r.slot === 'boss' ? isle.boss! : r.slot === 'camp' ? isle.camp! : r.slot === 'start' ? isle.start : (side.get(r.type) ?? side.get('treasure')!)();
  const mods = new Map(plan.rooms.map((r) => { const m = pick(r); r.name = m.name; r.core = m.core ?? 0; return [r.id, m]; }));
  for (const l of plan.links) c.keepPath(l.pts, 1.6); for (const r of plan.rooms) c.keep(sdCircle(r.x, r.z, r.slot === 'boss' ? r.r * 0.76 : r.r * 0.42), r, r.r);
  for (const r of plan.rooms) mods.get(r.id)!.shape?.(ctx.get(r.id)!);
  for (const r of plan.rooms) populate(ctx.get(r.id)!, sides.get(r.id), 'mistsea');
  // Das Signalfeuer steht hinten im Bild und so weit am Rand, dass der Kampf davor Platz hat
  if (key) { const x = ctx.get(key.id)!, a = x.spot() ?? 0; x.at(a, key.r - 3).thing('signal_fire', 0, 0, { radius: 1.4, hold: 1.2, data: { isle: id } }); }
  if (key && mark >= 0) { const x = ctx.get(key.id)!, a = x.spot() ?? 0; placeMark(quest!, x.at(a, key.r - 5), mark); }
  for (const r of plan.rooms) mods.get(r.id)!.dress(ctx.get(r.id)!);
  for (const l of plan.links) for (let i = 4; i < l.pts.length - 4; i += 4) {
    const p = l.pts[i]!, a = l.pts[i - 1]!, b = l.pts[i + 1]!; if (c.owner[c.idx(p.x, p.z)]) continue; const t = Math.atan2(b.x - a.x, b.z - a.z);
    for (const o of [-1, 1]) { const d = l.width / 2 + 0.2, x = p.x + Math.cos(t) * d * o, z = p.z - Math.sin(t) * d * o; c.prop(i % 8 ? c.rng.pick(['rock', 'driftwood', 'reeds']) : 'lantern', x, z, i % 8 ? { scale: 0.8, inSolid: true } : {}); }
  }
  sprinkle(c, plan, ctx, 'mistsea'); lowFront(c); finalize(c, plan, 'veil', SOLID.water); c.tone(...GLOW);
  return { c, plan, dx: Math.round(at.x - plan.w / 2), dz: Math.round(at.z - plan.h / 2), landing };
}
function berth(c: MapCanvas, s: GenRoom, mid: Pt): Sheet['landing'] {
  const out = Math.atan2(s.x - mid.x, s.z - mid.z), water = (x: number, z: number) => !c.inside(x, z, 1) || (!!c.solid[c.idx(x, z)] && c.fill[c.idx(x, z)] === SOLID.water);
  let best = { x: s.x, z: s.z, a: out }, top = -Infinity;
  for (let k = 0; k < 24; k++) {
    const a = out + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 24; let d = 2; while (d < s.r + 4 && c.open(s.x + Math.sin(a) * (d + 0.5), s.z + Math.cos(a) * (d + 0.5))) d += 0.25;
    let free = 0; for (let e = 1; e < 16; e++) { if (!water(s.x + Math.sin(a) * (d + e), s.z + Math.cos(a) * (d + e))) break; free = e; }
    const v = free - k * 0.35; if (v > top) { top = v; best = { x: s.x + Math.sin(a) * (d - 1.1), z: s.z + Math.cos(a) * (d - 1.1), a }; }
  }
  return best;
}
/** Der Steg, an dem die Reise beginnt */
function pier(rng: Rng): Sheet {
  const n = AT.pier.size, layout: Layout = { name: 'Steg', w: n, h: n, nodes: { S: ['start', n / 2, n / 2, 8.5] }, links: '' }, room: GenRoom = { id: 0, slot: 'start', type: 'start', x: n / 2, z: n / 2, r: layout.nodes.S![3], name: PIER.name, links: [], depth: 0, tags: ['isle:pier'], core: 0, lock: false };
  const plan: Plan = { w: n, h: n, rooms: [room], links: [], start: room, boss: room, layout: layout.name, byKey: { S: room } }, c = new MapCanvas(n, n, rng.fork(3), SOLID.water, GROUND.grass); c.stages = [room];
  c.tint(sdCircle(room.x, room.z + 4, 12), room, 18, SOLID.cliff, 1.6); c.carve(sdCircle(room.x, room.z, room.r), room, room.r + 3, GROUND.grass, 0.9, 1);
  const a = Math.PI, at = { x: room.x, z: room.z - room.r + 1.4, a }; c.block(sdCircle(at.x, at.z - BERTH, ROOM), at, BERTH + ROOM + 2, SOLID.water); for (let z = 2; z < at.z - 2; z++) for (let x = 2; x < n - 2; x++) { const i = z * n + x; if (c.solid[i]) c.fill[i] = SOLID.water; }
  c.keep(sdCircle(room.x, room.z, room.r * 0.6), room, room.r); c.keep(sdCircle(at.x, at.z, 2.6), at, 3);
  // Ein erfundener Ausgang nach vorn, damit die Szenen seitlich stehen
  const way = [room, { x: room.x, z: room.z - room.r }]; plan.links.push({ a: room, b: room, kind: 'secret', pts: way, trail: way, width: 3 }); const x = new RoomCtx(c, plan, room, c.rng); plan.links = [];
  PIER.shape?.(x); PIER.dress(x); finalize(c, plan, 'veil', SOLID.water); c.tone(...GLOW);
  return { c, plan, dx: AT.pier.x - n / 2, dz: AT.pier.z - n / 2, landing: at };
}

export function generateSea(spec: MapSpec): LevelMap {
  const rng = new Rng(hash2(spec.seed, 0x5ea1)), W = SEA_W, H = SEA_H, n = W * H, order = rng.shuffle(['holm', 'reef', 'wrecks'] as IsleId[]);
  const map: LevelMap = { regionId: 'mistsea', seed: spec.seed, w: W, h: H, solid: new Uint8Array(n).fill(1), fill: new Uint8Array(n).fill(SOLID.water), ground: new Uint8Array(n).fill(GROUND.dirt), rooms: [], props: [], lights: [], interactables: [], gates: [], spawn: { x: 0, z: 0, facing: Math.PI }, arena: null };
  const sea: SeaMap = (map.sea = { landings: [], bars: [], bar: new Uint8Array(n) });
  const put = (id: IsleId | 'pier', s: Sheet) => {
    const { c, plan, dx, dz } = s, ids = map.rooms.length, gates = map.gates.length, move = <T extends Pt>(o: T): T => ({ ...o, x: o.x + dx, z: o.z + dz });
    for (let z = 1; z < c.h - 1; z++) for (let x = 1; x < c.w - 1; x++) { const i = z * c.w + x, j = (z + dz) * W + x + dx; if (c.solid[i] && c.fill[i] === SOLID.water) continue; map.solid[j] = c.solid[i]!; map.fill[j] = c.fill[i]!; map.ground[j] = c.ground[i]!; }
    for (const r of plan.rooms) map.rooms.push({ id: r.id + ids, type: r.type, x: r.x + dx, z: r.z + dz, r: r.r, name: r.name, links: r.links.map((l) => l + ids), depth: r.depth, tags: [...r.tags, ...(r.lock ? ['lock'] : []), ...(r.slot === 'key' && r.type === 'elite' ? ['key'] : [])] });
    map.props.push(...c.props.map(move)); map.lights.push(...c.lights.map(move)); map.gates.push(...c.gates.map((g) => ({ ...move(g), roomId: g.roomId === undefined ? undefined : g.roomId + ids })));
    map.interactables.push(...c.interactables.map((i): Omit<Interactable, 'id' | 'progress'> => ({ ...move(i), roomId: i.roomId < 0 ? -1 : i.roomId + ids, data: { ...i.data, ...(i.data.gate === undefined ? {} : { gate: i.data.gate + gates }) } })));
    const { x, z, a } = s.landing, l = { isle: id, x: x + dx, z: z + dz, bx: x + dx + Math.sin(a) * BERTH, bz: z + dz + Math.cos(a) * BERTH, rot: a + Math.PI / 2 }; sea.landings.push(l); jetty(map, l, map.rooms[ids]!);
    for (let k = 0; k < 8 && !afloat(map, l.bx, l.bz); k++) { l.bx += Math.sin(a) * 0.4; l.bz += Math.cos(a) * 0.4; }
    map.interactables.push({ kind: 'landing', x: l.x, z: l.z, rot: a, radius: 1.2, state: 0, prompt: '', hold: 0, roomId: ids + plan.start.id, data: { isle: id, n: sea.landings.length - 1 } });
  };
  const taken: string[] = []; put('pier', pier(rng)); for (const id of ISLE_IDS) put(id, island(id, rng.fork(ISLE_IDS.indexOf(id) + 11), id === 'watch' ? 3 : order.indexOf(id), taken, spec.quest));

  for (const b of BARS) bar(map, sea, b.from, b.to);
  reefs(map, sea, rng);
  const first = map.rooms[0]!, l = sea.landings[0]!; map.spawn = { x: first.x, z: first.z, facing: Math.atan2(l.x - first.x, l.z - first.z) };
  map.interactables.push({ kind: 'boat', x: l.bx, z: l.bz, rot: l.rot, radius: 2.6, state: 0, prompt: 'Alle ins Boot', hold: 0.8, roomId: -1, data: { hull: 100, crew: 0, at: 0 } });
  const boss = map.rooms.find((r) => r.type === 'boss')!; map.arena = { x: boss.x, z: boss.z, r: boss.r };
  return map;
}

/** Hat der Rumpf hier rundum Wasser? */
const afloat = (map: LevelMap, x: number, z: number) => { for (let cz = Math.floor(z - 1.7); cz <= z + 1.7; cz++) for (let cx = Math.floor(x - 1.7); cx <= x + 1.7; cx++) if (map.fill[cz * map.w + cx] !== SOLID.water && hypot(Math.max(cx, Math.min(x, cx + 1)) - x, Math.max(cz, Math.min(z, cz + 1)) - z) < 1.6) return false; return true; };
/** Die Requisite IST das Ereignis und bleibt stehen. */
const shown = (map: LevelMap, o: { x: number; z: number }) => map.interactables.some((i) => i.kind === 'event' && hypot(i.x - o.x, i.z - o.z) < 0.3);

/** Bohlen vom ersten Raum bis ans Wasser: Am Anleger kann immer die ganze Gruppe stehen. */
function jetty(map: LevelMap, l: { x: number; z: number; bx: number; bz: number }, r: MapRoom) {
  const ux = (l.bx - l.x) / BERTH, uz = (l.bz - l.z) / BERTH;
  const d = dist(l.x, l.z, r.x, r.z), n = Math.ceil(d); for (let k = 0; k <= n; k++) { const cx = l.x + ((r.x - l.x) * k) / n, cz = l.z + ((r.z - l.z) * k) / n; if (k > 2 && d - k < r.r * 0.6) break;
    for (let z = Math.floor(cz - 2); z <= cz + 2; z++) for (let x = Math.floor(cx - 2); x <= cx + 2; x++) { const i = z * map.w + x; if (map.solid[i] && hypot(x + 0.5 - cx, z + 0.5 - cz) < 1.8 && (x + 0.5 - l.x) * ux + (z + 0.5 - l.z) * uz < 0.8) { map.solid[i] = 0; map.fill[i] = SOLID.none; map.ground[i] = GROUND.wood; } } }
  map.props = map.props.filter((o) => o.collide <= 0 || shown(map, o) || hypot(o.x - l.x, o.z - l.z) > o.collide + 1.5);
}

/** Sandbank zwischen zwei Inseln: ein Weg durchs Wasser, an beiden Enden von der Flut gesperrt */
function bar(map: LevelMap, sea: SeaMap, from: IsleId, to: IsleId) {
  const half = 2.2, shut = (r: MapRoom) => r.type === 'boss' || r.type === 'elite' || r.type === 'secret' || r.tags.includes('lock');
  const on = (id: IsleId) => map.rooms.filter((r) => isleOf(r) === id && !shut(r)), walls = map.rooms.filter(shut);
  const solid = (p: { x: number; z: number }) => map.solid[Math.floor(p.z) * map.w + Math.floor(p.x)] === 1;
  /** Leicht geschwungene Linie; `side` legt den Bogen nach links oder rechts */
  const curve = (a: MapRoom, b: MapRoom, side: number) => {
    const n = Math.ceil(dist(a.x, a.z, b.x, b.z)), dx = (b.x - a.x) / n, dz = (b.z - a.z) / n, len = hypot(dx, dz), ux = -dz / len, uz = dx / len, line = (i: number) => ({ x: a.x + dx * i, z: a.z + dz * i });
    let i0 = 0, i1 = n; while (i0 < n && !solid(line(i0))) i0++; while (i1 > 0 && !solid(line(i1))) i1--; if (i0 >= i1) return null;
    const at = (i: number) => { const bend = Math.sin(((i - i0) / Math.max(1, i1 - i0)) * Math.PI) * 5 * side, p = line(i); return { x: p.x + ux * bend, z: p.z + uz * bend }; };
    const wet = (i: number) => [-1, -0.5, 0, 0.5, 1].every((k) => { const p = at(i), w = k * (half + 1.6); return solid({ x: p.x + ux * w, z: p.z + uz * w }); });
    // Die Tore stehen dort, wo links und rechts nur Wasser ist: So sperren sie nie einen Weg an Land
    let g0 = i0, g1 = i1; while (g0 < g1 && !wet(g0)) g0++; while (g1 > g0 && !wet(g1)) g1--; if (g1 - g0 < 3) return null;
    return { at, i0, i1, g0, g1, rot: Math.atan2(dx, dz) };
  };
  const pairs = on(from).flatMap((a) => on(to).map((b) => ({ a, b, d: dist(a.x, a.z, b.x, b.z) }))).sort((p, q) => p.d - q.d);
  const clear = (c: NonNullable<ReturnType<typeof curve>>) => { for (let i = c.i0 - 2; i <= c.i1 + 2; i++) { const p = c.at(i); if (sea.landings.some((l) => dist(l.bx, l.bz, p.x, p.z) < 11) || walls.some((r) => dist(r.x, r.z, p.x, p.z) < r.r + half + 3)) return false; } return true; };
  let c: ReturnType<typeof curve> = null; for (const p of pairs) { for (const side of [1, -1, 0]) { const t = curve(p.a, p.b, side); if (t && clear(t)) { c = t; break; } } if (c) break; }
  if (!c) return;
  for (let i = c.i0 - 2; i <= c.i1 + 2; i++) { const { x: cx, z: cz } = c.at(i);
    for (let z = Math.floor(cz - half - 1); z <= cz + half + 1; z++) for (let x = Math.floor(cx - half - 1); x <= cx + half + 1; x++) if (hypot(x + 0.5 - cx, z + 0.5 - cz) < half + Math.sin(i * 0.7) * 0.4) { const j = z * map.w + x; if (!map.solid[j]) continue; map.solid[j] = 0; map.fill[j] = SOLID.none; map.ground[j] = GROUND.shallow; sea.bar[j] = 1; } }
  const way = Array.from({ length: c.i1 - c.i0 + 5 }, (_, k) => c.at(c.i0 - 2 + k)), p = c.at(c.g0), q = c.at(c.g1); sea.bars.push({ a: p, b: q, half });
  map.props = map.props.filter((o) => o.collide <= 0 || shown(map, o) || way.every((w) => hypot(o.x - w.x, o.z - w.z) > o.collide + 1.4));
  for (const g of [p, q]) map.gates.push({ x: g.x, z: g.z, rot: c.rot, len: half * 2 + 1.6, closed: true, look: 'tide' });
}

/** Prüft auf grobem Raster, ob ein Boot mit Abstand zu allem jeden Anleger erreicht. */
function fairway(map: LevelMap, L: SeaMap['landings']) {
  const S = 2, W = Math.floor(map.w / S), H = Math.floor(map.h / S), base = new Uint8Array(W * H), ROOM = 3.7; const wet = (x: number, z: number) => x > 1 && z > 1 && x < map.w - 1 && z < map.h - 1 && map.solid[Math.floor(z) * map.w + Math.floor(x)] === 1 && map.fill[Math.floor(z) * map.w + Math.floor(x)] === SOLID.water;
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { let ok = 1; for (let k = 0; k < 12 && ok; k++) for (const d of [ROOM * 0.5, ROOM]) if (!wet(x * S + Math.sin((k / 12) * TAU) * d, z * S + Math.cos((k / 12) * TAU) * d)) ok = 0; base[z * W + x] = ok || L.some((l) => dist(l.bx, l.bz, x * S, z * S) < 6 && wet(x * S, z * S)) ? 1 : 0; }
  return (stones: (Pt & { r: number })[]): boolean => {
    const free = base.slice(); for (const s of stones) { const R = ROOM + s.r; for (let z = Math.floor((s.z - R) / S); z <= (s.z + R) / S; z++) for (let x = Math.floor((s.x - R) / S); x <= (s.x + R) / S; x++) if (dist(x * S, z * S, s.x, s.z) < R) free[z * W + x] = 0; }
    const at = (l: { bx: number; bz: number }) => Math.round(l.bz / S) * W + Math.round(l.bx / S), q = [at(L[0]!)]; free[q[0]!] = 2; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) if (free[q[k]! + d] === 1) { free[q[k]! + d] = 2; q.push(q[k]! + d); } return L.every((l) => free[at(l)] === 2);
  };
}
/** Felsen im Wasser säumen die kurzen Fahrrinnen; der weite Bogen außen herum bleibt frei. Treibgut lockt auf den kurzen Weg. */
function reefs(map: LevelMap, sea: SeaMap, rng: Rng) {
  const L = sea.landings, wet = (x: number, z: number, r: number) => { for (let k = 0; k < 12; k++) for (const d of [r, r * 0.5]) { const a = (k / 12) * TAU, X = Math.floor(x + Math.sin(a) * d), Z = Math.floor(z + Math.cos(a) * d); if (X < 3 || Z < 3 || X >= map.w - 3 || Z >= map.h - 3 || !map.solid[Z * map.w + X] || map.fill[Z * map.w + X] !== SOLID.water) return false; } return true; };
  const stones: (Pt & { r: number })[] = [], quiet = fairway(map, L); let loot = 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = { x: L[i]!.bx, z: L[i]!.bz }, b = { x: L[j]!.bx, z: L[j]!.bz }, d = dist(a.x, a.z, b.x, b.z); if (d > 120) continue; const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, set: typeof stones = [];
    for (let s = 15; s < d - 13; s += 10) for (const o of [-1, 1]) {
      const off = o * rng.range(4.4, 9), x = a.x + ux * s - uz * off, z = a.z + uz * s + ux * off, r = 1.5 * rng.range(0.8, 1.3); if (!wet(x, z, 3) || [...stones, ...set].some((q) => dist(q.x, q.z, x, z) < 8) || L.some((q) => dist(q.bx, q.bz, x, z) < 11)) continue; set.push({ x, z, r });
    }
    // Eine ruhige Rinne um alle Inseln bleibt immer offen: Wo die Felsen sie schließen, stehen weniger.
    const keep = [set, set.filter((_, k) => k % 2), set.filter((_, k) => k % 3 === 0)].find((l) => quiet([...stones, ...l])) ?? []; stones.push(...keep);
    for (const { x, z, r } of keep) map.props.push({ kind: 'sea_stack', x, z, rot: rng.range(0, TAU), scale: r / 1.5, variant: rng.int(0, 3), collide: r });
    for (let s = 20; s < d - 16 && loot < 14; s += 22) { const x = a.x + ux * s + rng.range(-2, 2), z = a.z + uz * s + rng.range(-2, 2); if (!wet(x, z, 1.4) || stones.some((q) => dist(q.x, q.z, x, z) < 3.4)) continue; loot++; map.interactables.push({ kind: 'flotsam', x, z, rot: rng.range(0, TAU), radius: 0.8, state: 0, prompt: '', hold: 0, roomId: -1, data: { look: rng.int(0, 2) } }); }
  }
}
