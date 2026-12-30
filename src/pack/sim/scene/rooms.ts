import type { Gate, LevelMap, LightPlacement, MapRoom, PropPlacement, RoomType } from '../../../contracts/sim';
import { SOLID } from '../../../contracts/ids';
import { exact } from '../../../core/exact';
import { hypot } from '../../../core/math';
import { bodiesOf, bodyDist } from '../../../sim/colliders';
import { type MapCanvas, type Sdf, sdBox, sdCircle, sdEllipse } from '../../../sim/world/gen/canvas';
import { hasPart, part, type PartId } from '../../../sim/world/gen/parts';
import type { GenLink } from '../../../sim/world/gen/plan';
import { populate } from '../../../sim/world/gen/populate';
import type { RegionGen, RoomModule } from '../../../sim/world/gen/regions/types';
import { makeRoom } from '../../../sim/world/gen/room';
import { RoomCtx } from '../../../sim/world/gen/stage';
import { firm } from '../../../sim/world/gen/validate';
import { flood, gatesOn, reached, walkMask } from '../../../sim/world/gen/walk';
import type { Value, Vec } from '../../shape/scene';
import { type Use, eventsFor } from './things';
import type { Origin } from './work';
import { benchOf, finishBench, line, planOf, roomNamed, seedOf } from './yard';

/** Räume auf einer fertigen Karte: Fläche öffnen, Durchgang graben, mit den Bausteinen des Gebiets einrichten, Tore setzen. */
export interface Plot { ref: string; id: string; at: Vec; yaw: number; size: Vec; p: Record<string, Value>; name?: string }
/** Geänderter Raum der Karte */ export interface Refit { ref: string; index: number; c: Record<string, Value>; name?: string }
/** Eigener Ablauf einer Begegnung; ohne ihn entscheidet das Spiel nach der Raumart */
export interface Encounter { kind: 'none' | 'guard' | 'ambush' | 'arena'; waves: number; power: number; elites: number; enemy: string; count: number; reward: number; boon: boolean }
export interface Built { /** steht hier jetzt freier Boden eines neuen Raums? */ inside(x: number, z: number, pad: number): boolean; props: PropPlacement[]; lights: LightPlacement[]; uses: { ref: string; use: Use }[]; /** entfallenes Benutzbares der Karte */ gone: Set<number>; gates: { ref: string; gate: Omit<Gate, 'id'> }[]; ids: Map<string, number>; fights: Map<number, Encounter> }

export const encounterOf = (p: Record<string, Value | undefined>): Encounter | null => { const kind = String(p.foes ?? '') as Encounter['kind']; return ['none', 'guard', 'ambush', 'arena'].includes(kind) ? { kind, waves: Number(p.waves ?? 2), power: Number(p.power ?? 1), elites: Number(p.elites ?? 0), enemy: String(p.enemy ?? ''), count: Number(p.count ?? 5), reward: Number(p.reward ?? 0), boon: p.boon === true } : null; };
export const regionGen = (id: string): RegionGen | null => (hasPart(id as PartId) ? (part(id as 'woods') as RegionGen) : null);
/** Bausteine des Gebiets für eine Raumart; die Namen stehen im Kartenbau */
export function modulesFor(region: string, type: string): RoomModule[] {
  const g = regionGen(region); if (!g) return []; switch (type) { case 'combat': return [...g.fights, ...(g.extra ?? [])]; case 'elite': return g.keys; case 'camp': return [g.camp]; case 'secret': return [g.secret]; case 'boss': return [g.boss]; case 'start': return [g.start]; default: { const l = g.sides[type as RoomType] ?? []; return l.length ? l : g.fights; } }
}

/** Günstigster Weg zwischen zwei Räumen. Freier Boden kostet am wenigsten, durch Fels wird nur gegraben, wo es kürzer ist; fremde Räume umgeht er. */
export function wayBetween(m: Pick<LevelMap, 'w' | 'h' | 'solid' | 'rooms'>, a: Pick<MapRoom, 'id' | 'x' | 'z'>, b: Pick<MapRoom, 'id' | 'x' | 'z'>): { x: number; z: number }[] {
  const { w, h, solid } = m, cost = new Uint8Array(w * h).fill(10); for (let i = 0; i < cost.length; i++) if (solid[i]) cost[i] = 26;
  for (const r of m.rooms) if (r.id !== a.id && r.id !== b.id) { const R = Math.ceil(r.r); for (let z = Math.max(0, Math.floor(r.z) - R); z <= Math.min(h - 1, r.z + R); z++) for (let x = Math.max(0, Math.floor(r.x) - R); x <= Math.min(w - 1, r.x + R); x++) if ((x - r.x) ** 2 + (z - r.z) ** 2 < R * R) cost[z * w + x]! += 14; }
  const at = (p: { x: number; z: number }) => Math.min(h - 4, Math.max(3, Math.floor(p.z))) * w + Math.min(w - 4, Math.max(3, Math.floor(p.x))), from = at(a), to = at(b), best = new Uint32Array(w * h).fill(0xffffffff), prev = new Int32Array(w * h).fill(-1), steps: number[][] = [[from]]; best[from] = 0;
  const near: [number, number][] = [[1, 10], [-1, 10], [w, 10], [-w, 10], [w + 1, 14], [w - 1, 14], [1 - w, 14], [-w - 1, 14]];
  for (let d = 0; d < steps.length; d++) { const l = steps[d]; if (!l) continue; for (const i of l) { if (best[i] !== d) continue; if (i === to) { steps.length = 0; break; } const x = i % w, z = (i / w) | 0; if (x < 3 || z < 3 || x > w - 4 || z > h - 4) continue; for (const [o, k] of near) { const j = i + o, v = d + Math.round((cost[j]! * k) / 100); if (v < best[j]!) { best[j] = v; prev[j] = i; (steps[v] ??= []).push(j); } } } }
  if (prev[to] === -1) return line(a, b); const raw = [{ x: b.x, z: b.z }]; for (let i = prev[to]!, n = 1; i !== from && i >= 0; i = prev[i]!, n++) if (n % 3 === 0) raw.push({ x: (i % w) + 0.5, z: Math.floor(i / w) + 0.5 }); raw.push({ x: a.x, z: a.z }); raw.reverse();
  // Ecken zweimal abrunden, dann gleichmäßig verteilen
  let l = raw; for (let k = 0; k < 2; k++) { const out = [l[0]!]; for (let i = 0; i + 1 < l.length; i++) { const p = l[i]!, q = l[i + 1]!; out.push({ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }); } out.push(l[l.length - 1]!); l = out; }
  const out = [l[0]!]; for (const p of l) { const q = out[out.length - 1]!; if (hypot(p.x - q.x, p.z - q.z) >= 1.9) out.push(p); } out.push(l[l.length - 1]!); return out;
}
const toLine = (pts: readonly { x: number; z: number }[], x: number, z: number): number => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1e-6))); d = Math.min(d, hypot(x - a.x - dx * t, z - a.z - dz * t)); } return d; };

/** Vergrößert die Karte nach Osten und Süden. Was schon da ist, behält seine Koordinaten. */
export function growMap(map: LevelMap, w: number, h: number, fill: number, ground: number): void {
  w = Math.min(MOST, Math.max(map.w, Math.ceil(w))); h = Math.min(MOST, Math.max(map.h, Math.ceil(h))); if (w === map.w && h === map.h) return; const wide = (src: Uint8Array, v: number) => { const out = new Uint8Array(w * h).fill(v); for (let z = 0; z < map.h; z++) out.set(src.subarray(z * map.w, (z + 1) * map.w), z * w); return out; };
  map.solid = wide(map.solid, 1); map.fill = wide(map.fill, fill); map.ground = wide(map.ground, ground); map.w = w; map.h = h;
}
/** Größte Kantenlänge einer Karte */ export const MOST = 320;
/** Rand, den die Kamera und das Randgelände brauchen */ const EDGE = 8;

export function buildRooms(map: LevelMap, o: Origin, plots: readonly Plot[], fits: readonly Refit[], ways: (ref: Value | undefined) => { x: number; z: number }[]): Built {
  const out: Built = { inside: () => false, props: [], lights: [], uses: [], gone: new Set(), gates: [], ids: new Map(), fights: new Map() }; if (!plots.length && !fits.length) return out;
  const g = regionGen(map.regionId), base = g?.base || SOLID.cliff, soil = g?.ground ?? map.ground[Math.floor(o.spawn.z) * map.w + Math.floor(o.spawn.x)] ?? 0, zones: { sd: Sdf; r: number; x: number; z: number }[] = [], links: { a: number; b: number; pts: { x: number; z: number }[]; width: number }[] = [];
  const reach = plots.reduce((m, q) => { const r = Math.max(q.size[0], q.size[2]) / 2 + EDGE; return [Math.max(m[0], q.at[0] + r), Math.max(m[1], q.at[2] + r)] as [number, number]; }, [0, 0] as [number, number]); growMap(map, reach[0], reach[1], base, soil);

  // Räume eintragen. Ihre Nummer bleibt, auch wenn andere kommen und gehen: Was im Lauf schon geräumt ist, hängt daran
  const first = map.rooms.reduce((m, r) => Math.max(m, r.id), -1) + 1, taken = new Set<number>(); for (const q of [...plots].sort((a, b) => Number(a.p.no ?? 0) - Number(b.p.no ?? 0) || (a.id < b.id ? -1 : 1))) { let id = first + Math.max(0, Math.round(Number(q.p.no ?? 0))); while (taken.has(id)) id++; taken.add(id); out.ids.set(q.ref, id); }
  const own = plots.map((q) => ({ q, room: { id: out.ids.get(q.ref)!, type: String(q.p.type) as RoomType, x: q.at[0], z: q.at[2], r: Math.max(2, Math.min(q.size[0], q.size[2]) / 2), name: q.name ?? '', links: [], depth: 0.5, tags: [] } as MapRoom })); map.rooms = [...map.rooms, ...own.map((q) => q.room)];
  const seed = seedOf(plots.map((q) => q.id).join() || fits.map((f) => f.ref).join()), c = benchOf(map, seed), before = new Set(c.props), dressing: { room: MapRoom; p: Record<string, Value>; id: string; module: string; fresh: boolean }[] = [];
  const open = (room: MapRoom, sd: Sdf, r: number, rough: number) => { c.carve(sd, room, r + 4, soil, rough, room.id + 1); zones.push({ sd, r, x: room.x, z: room.z }); };

  // Räume der Karte: Fläche, Art, Begegnung
  for (const f of fits) {
    const from = o.rooms[f.index]!, { type, x, z, r, land, module, name } = f.c, title = f.name ?? (name ? String(name) : ''), room = { ...from, tags: [...from.tags], links: [...from.links], ...(type === undefined ? {} : { type: String(type) as RoomType }), ...(x === undefined ? {} : { x: Number(x) }), ...(z === undefined ? {} : { z: Number(z) }), ...(r === undefined ? {} : { r: Number(r) }), ...(title ? { name: title } : {}) }; map.rooms[f.index] = room; if (type !== undefined) { room.tags = room.tags.filter((t) => t !== 'key'); if (room.type === 'elite') room.tags.push('key'); }
    const moved = hypot(room.x - from.x, room.z - from.z) > 0.01; if (land !== false && (moved || room.r > from.r)) { open(room, sdCircle(room.x, room.z, room.r), room.r, g?.route === 'ortho' ? 0 : 1.2); if (moved) links.push({ a: room.id, b: room.id, pts: line(from, room), width: 5 }); }
    if (land !== false && !moved && room.r < from.r) shrink(c, map, room, from, base);
    if (module) for (const id of room.links) { const to = map.rooms.find((q) => q.id === id); if (to) c.keepPath(wayBetween(map, room, to), 1.6); }
    if (module) dressing.push({ room, p: f.c, id: f.ref, module: String(module), fresh: false });
  }
  // Neue Räume: erst alle Flächen, dann die Durchgänge, damit sie sich an ihnen ausrichten
  for (const { q, room } of own) { const rot = q.yaw, w = q.size[0] / 2, d = q.size[2] / 2, box = q.p.form === 'box', rough = q.p.edge === 'smooth' ? 0 : q.p.edge === 'wild' ? 2.4 : g?.route === 'ortho' ? 0 : 1.2; open(room, box ? sdBox(room.x, room.z, w, d, rot, rough ? 1.5 : 0) : Math.abs(w - d) < 0.05 ? sdCircle(room.x, room.z, w) : sdEllipse(room.x, room.z, w, d, rot), Math.max(w, d) * (box ? 1.45 : 1), rough); }
  for (const { q, room } of own) {
    if (q.p.link === 'none') continue; const wish = roomNamed(map, out.ids, q.p.link), others = map.rooms.filter((r) => r.id !== room.id && (r.id < first || r.id < room.id)), to = wish && wish.id !== room.id ? wish : others.reduce<MapRoom | null>((m, r) => (!m || hypot(r.x - room.x, r.z - room.z) - r.r < hypot(m.x - room.x, m.z - room.z) - m.r ? r : m), null); if (!to) continue;
    const via = ways(q.p.way ?? undefined), pts = via.length ? [room, ...via, to].flatMap((p, i, l) => (i ? line(l[i - 1]!, p).slice(1) : [{ x: p.x, z: p.z }])) : wayBetween(map, room, to), k = map.rooms.indexOf(to); room.links = [...room.links, to.id]; map.rooms[k] = { ...to, links: [...to.links, room.id] }; room.depth = Math.min(1, to.depth + 0.08); links.push({ a: room.id, b: to.id, pts, width: Number(q.p.width ?? 5) });
  }
  /** Der Teil eines Durchgangs, der frei bleiben muss: Die Mitte der Räume gehört ihren Wahrzeichen */ const outer = (l: (typeof links)[number]) => { const ends = map.rooms.filter((r) => r.id === l.a || r.id === l.b), out: (typeof l.pts)[] = [[]]; for (const p of l.pts) if (ends.some((r) => hypot(p.x - r.x, p.z - r.z) < r.r * 0.5)) out.push([]); else out[out.length - 1]!.push(p); return out.filter((q) => q.length > 1); };
  const track = g ? { woods: 3, ashlands: 3 }[map.regionId as string] ?? 1 : 1; for (const l of links) { c.carvePath(l.pts, l.width / 2, soil, g?.route === 'ortho' ? 0 : 0.8); if (!g || g.route !== 'ortho') c.paintPath(l.pts.filter((p) => !map.rooms.some((r) => hypot(p.x - r.x, p.z - r.z) < r.r * 0.6)), l.width / 5, track, 0.6); for (const part of outer(l)) c.keepPath(part, Math.min(2, l.width / 2)); }

  // Was auf dem neuen Boden stand, weicht
  const inPath = (x: number, z: number, pad: number) => links.some((l) => toLine(l.pts, x, z) < l.width / 2 + pad); out.inside = (x, z, pad) => zones.some((q) => Math.abs(q.x - x) < q.r + 4 && Math.abs(q.z - z) < q.r + 4 && q.sd(x, z) < pad) || inPath(x, z, pad);
  for (const d of dressing) { const { room } = d; o.interactables.forEach((i, n) => { if (i.roomId === room.id && FURNITURE.has(i.kind) && i.data.gate === undefined && !i.data.door) out.gone.add(n); }); zones.push({ sd: sdCircle(room.x, room.z, room.r * 0.92), r: room.r, x: room.x, z: room.z }); }
  c.removeProps((p) => out.inside(p.x, p.z, p.collide > 0 ? p.collide * 0.6 : 0)); const kept = o.interactables.filter((_, n) => !out.gone.has(n)); c.interactables = kept.map((i) => ({ ...i })); const old = new Set(c.interactables), lamps = new Set(c.lights);

  // Einrichten wie im Kartenbau: Gelände der Bausteine, Benutzbares, Requisiten
  for (const { q, room } of own) if (q.p.module !== 'bare') dressing.push({ room, p: q.p, id: q.id, module: String(q.p.module ?? ''), fresh: true });
  const pathsOf = (): GenLink[] => { const plan = planOf(map); return links.filter((l) => l.a !== l.b).map((l) => ({ a: plan.rooms.find((r) => r.id === l.a)!, b: plan.rooms.find((r) => r.id === l.b)!, kind: 'main', pts: l.pts, trail: l.pts, width: l.width })); }, plan = planOf(map, pathsOf());
  const rounds = dressing.filter((d) => d.module !== 'bare').map((d) => { const list = modulesFor(map.regionId, d.room.type), s = seedOf(d.id, Number(d.p.draft ?? 0) + 1), m = list.find((q) => q.name === d.module) ?? list[s % Math.max(1, list.length)], room = plan.rooms.find((r) => r.id === d.room.id)!; room.core = m?.core ?? 0; return { d, m, room, x: new RoomCtx(c, plan, room, c.rng.fork(s)) }; });
  if (g) for (const { m, x } of rounds) m?.shape?.(x);
  for (const { d, room, x } of rounds) {
    const shop = room.type === 'merchant', events = eventsFor(map.regionId).filter((e) => (e.room === 'merchant') === shop), event = events.find((e) => e.id === d.p.event) ?? events[seedOf(d.id, Number(d.p.draft ?? 0)) % Math.max(1, events.length)]; if ((shop || room.type === 'event') && !event) continue;
    if (g && map.regionId !== 'hub') { populate(x, room.type === 'event' || shop ? { event: event! } : room.type === 'puzzle' ? { puzzle: 'runes' } : undefined, map.regionId as never); const real = map.rooms.find((r) => r.id === room.id)!; real.tags = [...new Set([...real.tags, ...room.tags])]; }
  }
  if (g) for (const { m, x } of rounds) m?.dress(x);
  for (const { d, room, m } of rounds) { const real = map.rooms.find((r) => r.id === room.id)!; if (!real.name && m && g) real.name = m.name; if (d.fresh && room.type === 'elite') real.tags = [...real.tags, 'key']; }
  // Frisches rückt auseinander und hält Abstand zu dem, was schon steht; feste Körper bekommt es wie jede andere Requisite
  const yard = { props: c.props, interactables: c.interactables.filter((i) => !old.has(i) || i.kind !== 'breakable'), lights: c.lights, gates: c.gates }, pots = c.interactables.filter((i) => old.has(i) && i.kind === 'breakable'); makeRoom(c, yard, { keep: (p) => before.has(p) }); c.props = yard.props; c.lights = yard.lights; c.interactables = [...pots, ...yard.interactables]; firm({ props: c.props.filter((p) => !before.has(p)), open: (x, z) => c.open(x, z) });
  c.removeProps((p) => !before.has(p) && p.collide > 0 && links.some((l) => bodiesOf(p).some((b) => outer(l).flat().some((q) => bodyDist(b, q.x, q.z) < 0.9)))); if (g) for (const l of c.lights) if (!lamps.has(l)) { const n = parseInt(l.color.slice(1), 16); l.color = n >> 16 > (n & 255) ? g.glow[0] : g.glow[1]; }

  // Nachweis wie im Kartenbau: Vom Start aus muss man an den Kern jedes neu eingerichteten Raums und an jedes neue Ding kommen; Frisches, das im Weg steht, weicht
  const goals = [...rounds.map(({ room }) => ({ x: room.x, z: room.z, d: room.core + 3 })), ...c.interactables.filter((i) => !old.has(i)).map((i) => ({ x: i.x, z: i.z, d: i.radius + 0.9 }))]; if (links.length || !own.length) for (let t = 0; goals.length && t < 6; t++) { const seen = flood(walkMask(c, 0.6), c.w, o.spawn.x, o.spawn.z), bad = goals.filter((q) => !reached(seen, c.w, q.x, q.z, q.d)); if (!bad.length) break; c.removeProps((p) => !before.has(p) && p.collide > 0 && bad.some((q) => hypot(p.x - q.x, p.z - q.z) < 4 + t * 3)); }

  // Begegnungen und Tore
  const want = [...own.map(({ q, room }) => ({ room, p: q.p, ref: q.ref })), ...fits.map((f) => ({ room: map.rooms[f.index]!, p: f.c, ref: f.ref }))];
  for (const { room, p, ref } of want) {
    const e = encounterOf(p), real = map.rooms.find((r) => r.id === room.id)!, lock = e ? e.kind === 'arena' : own.some((q) => q.room.id === room.id) && (room.type === 'elite' || room.type === 'boss'); if (e) out.fights.set(room.id, e); if (e && !lock) real.tags = real.tags.filter((t) => t !== 'lock'); if (!lock) continue; if (!real.tags.includes('lock')) real.tags = [...real.tags, 'lock'];
    if (o.gates.some((q) => q.roomId === room.id || q.also === room.id)) continue; const look = room.type === 'boss' ? 'veil' : g?.gate ?? 'portcullis', all = planOf(map, pathsOf()), me = all.rooms.find((r) => r.id === room.id)!; for (let z = Math.floor(real.z - real.r); z <= real.z + real.r; z++) for (let x = Math.floor(real.x - real.r); x <= real.x + real.r; x++) if (hypot(x + 0.5 - real.x, z + 0.5 - real.z) < real.r && c.open(x + 0.5, z + 0.5) && !c.owner[z * c.w + x]) c.owner[z * c.w + x] = room.id + 1;
    const done: Omit<Gate, 'id'>[] = []; for (const l of all.links.filter((q) => q.a === me || q.b === me)) { const pts = links.some((q) => q.pts === l.pts) ? l.pts : wayBetween(map, l.a, l.b), gate = gatesOn(c, { ...l, pts }, me, look, room.type === 'boss', 6, [0, 0.25, -0.25, 0.5, -0.5]).reduce<Omit<Gate, 'id'> | null>((m, q) => (!m || q.len < m.len - 0.8 ? q : m), null); if (gate && !done.some((q) => hypot(q.x - gate.x, q.z - gate.z) < 1.6 && Math.abs(exact.sin(q.rot - gate.rot)) < 0.35)) done.push(gate); }
    done.forEach((gate, n) => out.gates.push({ ref: `${ref}#${n + 1}`, gate }));
  }
  const boss = own.find((q) => q.room.type === 'boss'); if (boss && !map.arena) map.arena = { x: boss.room.x, z: boss.room.z, r: boss.room.r };
  const uses = c.interactables, whose = new Map<number, string>([...out.ids].map(([ref, id]) => [id, ref])), count = new Map<string, number>(); for (const f of fits) whose.set(map.rooms[f.index]!.id, f.ref); for (const i of uses) if (!old.has(i)) { const ref = whose.get(i.roomId) ?? 'room', n = (count.get(ref) ?? 0) + 1; count.set(ref, n); out.uses.push({ ref: `${ref}#${n + 100}`, use: i }); }
  out.props = c.props.filter((p) => !before.has(p)); out.lights = c.lights.filter((l) => !lamps.has(l)); finishBench(map, c); return out;
}
/** Benutzbares, das beim neuen Einrichten eines Raums mit verschwindet */ const FURNITURE = new Set<string>(['chest', 'shrine', 'cursed_shrine', 'merchant', 'lost_soul', 'blood_altar', 'lever', 'rune_plate', 'lore', 'resource', 'campfire', 'breakable', 'event', 'crank', 'stand_mirror', 'chime', 'firebowl']);
/** Verkleinert einen Raum. Wege zu den Nachbarn bleiben offen, der Rest wächst zu, wie es ringsum aussieht. */
function shrink(c: MapCanvas, map: LevelMap, room: MapRoom, from: MapRoom, base: number) {
  const around = new Map<number, number>(); c.each(sdCircle(from.x, from.z, from.r + 4), from, from.r + 6, 0, (i) => { if (c.solid[i]) around.set(c.fill[i]!, (around.get(c.fill[i]!) ?? 0) + 1); }); let fill = base, most = 0; for (const [f, n] of around) if (f && n > most) { fill = f; most = n; }
  const keep = room.links.map((id) => map.rooms.find((r) => r.id === id)).filter((r): r is MapRoom => !!r).map((r) => wayBetween(map, room, r)); c.each(sdCircle(from.x, from.z, from.r + 1), from, from.r + 3, 0, (i, x, z) => { if (c.solid[i] || hypot(x - room.x, z - room.z) < room.r + c.rough(Math.floor(x), Math.floor(z)) || keep.some((p) => toLine(p, x, z) < 2.6)) return; c.solid[i] = 1; c.fill[i] = fill; });
}
