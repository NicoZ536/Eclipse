/**
 * Karten eigener Gebiete (src/data/lands): gezeichnete werden aufgebaut, gewürfelte bekommen einen Grundriss aus ihren Regeln und dazu den gewöhnlichen Kartenbau ihres Vorbilds.
 * Wie überall im Kartenbau nur ganze Zahlen, Startwert und `core/exact`: Jedes Gerät baut dieselbe Karte.
 */
import type { PropKind } from '../../../contracts/ids';
import type { LevelMap, MapRoom, MapSpec, RoomType } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { Rng, hash2 } from '../../../core/rng';
import { type HandLand, type Land, type LandProp, type RolledLand, type RoomDraft, readCells } from '../../../data/lands';
import { BACK, COLLIDE, LIGHT, MapCanvas } from './canvas';
import { type EventDef, allEvents } from '../events/registry';
import { BLESSINGS, populate } from './populate';
import type { Layout, Slot } from './layouts';
import type { GenLink, GenRoom, Plan } from './plan';
import { makeRoom } from './room';
import { RoomCtx } from './stage';
import { firm } from './validate';
import { flood, reached, walkMask } from './walk';
import type { RegionGen, RoomModule } from './regions/types';

/** Kennung der Türen in Innenräume (src/pack/sim/story/doors) */ export const DOOR_EVENT = 'x_door';
/** Rand, den Kamera und Umgebung brauchen */ export const LAND_RIM = 6;

// ---------------------------------------------------------------- gezeichnet
const propOf = ([kind, x, z, rot, scale, variant]: LandProp) => ({ kind: kind as PropKind, x, z, rot, scale, variant, collide: (COLLIDE[kind as PropKind] ?? 0) * scale });
export function handLevel(land: Land, hand: HandLand, seed: number): LevelMap {
  const { w, h } = hand, cells = readCells(hand.cells, w * h), solid = new Uint8Array(w * h), fill = new Uint8Array(w * h), ground = new Uint8Array(w * h);
  for (let i = 0; i < cells.length; i++) { ground[i] = cells[i]! & 15; fill[i] = cells[i]! >> 4; solid[i] = fill[i] ? 1 : 0; }
  const props = hand.props.map(propOf), lights = props.flatMap((p) => { const l = LIGHT[p.kind]; return l ? [{ ...l, x: p.x, z: p.z, intensity: l.intensity * p.scale }] : []; });
  const rooms: MapRoom[] = hand.rooms.map((r) => ({ id: r.id, type: r.type, x: r.x, z: r.z, r: r.r, name: r.name, links: [], depth: 0, tags: [] })); if (!rooms.length) rooms.push({ id: 0, type: 'start', x: hand.start.x, z: hand.start.z, r: 6, name: '', links: [], depth: 0, tags: [] });
  const interactables: LevelMap['interactables'] = []; for (const d of hand.doors) { const put = (x: number, z: number, rot: number, tx: number, tz: number, prompt: string) => interactables.push({ kind: 'beat', x, z, rot, radius: 1.1, state: 0, prompt, hold: 0.3, roomId: nearest(rooms, x, z), data: { event: DOOR_EVENT, role: 'door', look: d.look, scale: 1, tx, tz } }); put(d.x, d.z, d.rot, d.tx, d.tz, d.name || 'Hineingehen'); if (d.back) put(d.tx, d.tz, d.rot + Math.PI, d.x, d.z, 'Hinausgehen'); }
  joinRooms(rooms, solid, w, hand); furnish(rooms, props, lights, interactables, seed); const boss = rooms.find((r) => r.type === 'boss');
  const map: LevelMap = { regionId: land.base, seed, w, h, solid, fill, ground, rooms, props, lights, interactables, gates: [], spawn: { ...hand.start }, arena: boss ? { x: boss.x, z: boss.z, r: boss.r } : null }; enliven(map, hand); return map;
}
/** Was eine Raumart verspricht, steht auch da: Truhe, Schrein, Feuer. Alles Weitere setzt man im Fenster „Welt“ dazu. */
function furnish(rooms: readonly MapRoom[], props: LevelMap['props'], lights: LevelMap['lights'], things: LevelMap['interactables'], seed: number): void {
  const rng = new Rng(hash2(seed, 0x51de)), put = (r: MapRoom, t: Partial<LevelMap['interactables'][number]> & { kind: LevelMap['interactables'][number]['kind'] }) => things.push({ x: r.x, z: r.z, rot: BACK, radius: 0.8, state: 0, prompt: '', hold: 0, roomId: r.id, data: {}, ...t });
  for (const r of rooms) switch (r.type) {
    case 'treasure': case 'secret': put(r, { kind: 'chest', prompt: 'Truhe öffnen', hold: 0.6, data: { tier: r.type === 'secret' ? 3 : r.depth > 0.5 ? 2 : 1 } }); break;
    case 'shrine': put(r, { kind: 'shrine', radius: 1, prompt: 'Am Schrein beten', hold: 0.8, data: { blessing: rng.pick(BLESSINGS) } }); break;
    case 'camp': { put(r, { kind: 'campfire', radius: 1.2, prompt: 'Am Feuer rasten', hold: 1, data: { prop: true } }); props.push(propOf(['campfire', r.x, r.z, 0, 1, 0])); const l = LIGHT.campfire; if (l) lights.push({ ...l, x: r.x, z: r.z }); break; }
  }
}
/** Ereignisse, die ein Gebiet mit diesem Vorbild aufnehmen kann */
export const eventsOf = (base: string, shop: boolean): EventDef[] => allEvents().filter((e) => e.room === (shop ? 'merchant' : 'event') && (e.weight > 0) && (!e.regions || (e.regions as string[]).includes(base)));
/**
 * Händler-, Ereignis- und Rätselräume: dieselben Bauteile wie in gewürfelten Karten, aufgestellt auf der gezeichneten. Der Boden bleibt, wie er gemalt ist, und was schon dasteht, rückt nicht.
 * Wege zu den Nachbarn bleiben frei; was danach noch im Weg ist, verschwindet wieder, das Ereignis selbst nie.
 */
function enliven(map: LevelMap, hand: HandLand): void {
  const wanted = map.rooms.filter((r) => r.type === 'merchant' || r.type === 'event' || r.type === 'puzzle'); if (!wanted.length || map.regionId === 'hub') return;
  const c = new MapCanvas(map.w, map.h, new Rng(hash2(map.seed, 0x3e17)), 1, 0); c.solid = map.solid; c.fill = map.fill; c.ground = map.ground; c.props = map.props; c.lights = map.lights; c.interactables = map.interactables; c.gates = map.gates; /* ordnet die vorhandenen Requisiten ein */ c.removeProps(() => false);
  const rooms = map.rooms.map((r): GenRoom => ({ ...r, tags: [...r.tags], links: [...r.links], slot: r.type === 'start' ? 'start' : r.type === 'boss' ? 'boss' : 'side', core: 0, lock: false })), links: GenLink[] = [], start = rooms.find((r) => r.type === 'start') ?? rooms[0]!; c.stages = rooms;
  for (const r of wanted) { const a = rooms.find((q) => q.id === r.id)!; for (const pts of waysFrom(map, a, rooms)) { c.keepPath(pts.way, 1.3); links.push({ a, b: pts.to, kind: 'side', pts: pts.way, trail: pts.way, width: 4 }); } /* Enge Räume bekommen die Maße, die ihre Teile brauchen; nur über Türen erreichbar: Der Zugang gilt als vorn */ a.r = Math.max(a.r, a.type === 'puzzle' ? 7 : 5.5); if (!links.some((l) => l.a === a)) { const front = [{ x: a.x, z: a.z }, { x: a.x + a.r * 0.7072, z: a.z + a.r * 0.7072 }]; links.push({ a, b: a, kind: 'side', pts: front, trail: front, width: 4 }); } }
  const plan: Plan = { w: map.w, h: map.h, rooms, links, start, boss: rooms.find((r) => r.type === 'boss') ?? start, layout: 'eigen', byKey: {} }, before = new Set(c.props), old = new Set(c.interactables), used = new Set<string>();
  for (const r of wanted) {
    const room = rooms.find((q) => q.id === r.id)!, rng = new Rng(hash2(hash2(map.seed, 0x3e18), r.id)), shop = r.type === 'merchant', wish = hand.rooms.find((q) => q.id === r.id)?.event; let event: EventDef | undefined;
    if (r.type !== 'puzzle') { const all = eventsOf(map.regionId, shop), fresh = all.filter((e) => !used.has(e.id)), from = fresh.length ? fresh : all; event = all.find((e) => e.id === wish) ?? (from.length ? rng.weighted(from.map((v) => ({ w: v.weight, v }))) : undefined); if (!event) continue; used.add(event.id); r.tags.push(`event:${event.id}`); } else r.tags.push('runes');
    populate(new RoomCtx(c, plan, room, rng), event ? { event } : { puzzle: 'runes' }, map.regionId as never);
  }
  /* Frisches rückt auseinander, fester Körper wie jede andere Requisite */ const yard = { props: c.props, interactables: c.interactables, lights: c.lights, gates: c.gates }; makeRoom(c, yard, { keep: (p) => before.has(p) }); c.props = yard.props; c.lights = yard.lights; c.interactables = yard.interactables; firm({ props: c.props.filter((p) => !before.has(p)), open: (x, z) => c.open(x, z) });
  const goals = [...c.interactables.filter((i) => !old.has(i)).map((i) => ({ x: i.x, z: i.z, d: i.radius + 0.9 })), ...map.rooms.map((r) => ({ x: r.x, z: r.z, d: Math.max(1.5, r.r * 0.5) }))], stand = c.interactables.filter((i) => i.kind === 'event');
  const first = flood(walkMask({ w: map.w, h: map.h, solid: map.solid, props: c.props.filter((p) => before.has(p)) }, 0.6), map.w, map.spawn.x, map.spawn.z), can = goals.filter((q) => reached(first, map.w, q.x, q.z, q.d));
  for (let t = 0; t < 6; t++) { const seen = flood(walkMask(c, 0.6), map.w, map.spawn.x, map.spawn.z), lost = can.filter((q) => !reached(seen, map.w, q.x, q.z, q.d)); if (!lost.length) break; c.removeProps((p) => !before.has(p) && p.collide > 0 && !stand.some((i) => (i.x - p.x) ** 2 + (i.z - p.z) ** 2 < 0.1) && (t > 3 || lost.some((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (4 + t * 4) ** 2))); }
  map.props = c.props; map.lights = c.lights; map.interactables = c.interactables;
}
/** Kürzeste Wege von einem Raum zu seinen Nachbarn über freien Boden */
function waysFrom(map: LevelMap, from: GenRoom, rooms: readonly GenRoom[]): { to: GenRoom; way: { x: number; z: number }[] }[] {
  const { w, solid } = map, cell = (p: { x: number; z: number }) => Math.floor(p.z) * w + Math.floor(p.x), start = cell(from), prev = new Int32Array(solid.length).fill(-1), queue = [start]; prev[start] = start; if (solid[start]) return [];
  for (let k = 0; k < queue.length; k++) { const i = queue[k]!, x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < solid.length && !solid[j] && prev[j]! < 0) { prev[j] = i; queue.push(j); } }
  return from.links.flatMap((id) => { const to = rooms.find((r) => r.id === id); if (!to) return []; let i = cell(to); if ((prev[i] ?? -1) < 0) return []; const way = [{ x: to.x, z: to.z }]; for (let n = 1; i !== start; i = prev[i]!, n++) if (n % 2 === 0) way.push({ x: (i % w) + 0.5, z: Math.floor(i / w) + 0.5 }); way.push({ x: from.x, z: from.z }); return [{ to, way: way.reverse() }]; });
}
const nearest = (rooms: readonly MapRoom[], x: number, z: number) => { let id = -1, best = Infinity; for (const r of rooms) { const d = (r.x - x) ** 2 + (r.z - z) ** 2; if (d < r.r * r.r * 1.6 && d < best) { best = d; id = r.id; } } return id; };
/** Nachbarschaft und Reihenfolge der Räume: Jede offene Zelle gehört dem Raum, der ihr zu Fuß am nächsten liegt; wo zwei Flächen sich berühren, führt ein Weg. Türen verbinden ebenso. */
function joinRooms(rooms: MapRoom[], solid: Uint8Array, w: number, hand: HandLand): void {
  const owner = new Int32Array(solid.length).fill(-1), cell = (x: number, z: number) => Math.floor(z) * w + Math.floor(x), queue: number[] = [], links = new Set<string>(), join = (a: number, b: number) => { if (a < 0 || b < 0 || a === b) return; links.add(a < b ? `${a},${b}` : `${b},${a}`); };
  rooms.forEach((r, n) => { const i = cell(r.x, r.z); if (i >= 0 && i < solid.length && owner[i]! < 0) { owner[i] = n; queue.push(i); } });
  for (let k = 0; k < queue.length; k++) { const i = queue[k]!, x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= solid.length || solid[j]) continue; if (owner[j]! < 0) { owner[j] = owner[i]!; queue.push(j); } else join(owner[i]!, owner[j]!); } }
  for (const d of hand.doors) join(owner[cell(d.x, d.z)] ?? -1, owner[cell(d.tx, d.tz)] ?? -1);
  for (const l of links) { const [a, b] = l.split(',').map(Number) as [number, number]; rooms[a]!.links.push(rooms[b]!.id); rooms[b]!.links.push(rooms[a]!.id); }
  // Tiefe: Schritte vom Start, an der weitesten Stelle 1
  const first = Math.max(0, rooms.findIndex((r) => r.type === 'start')), far = new Map([[rooms[first]!.id, 0]]), open = [rooms[first]!]; for (const r of open) for (const id of r.links) if (!far.has(id)) { far.set(id, far.get(r.id)! + 1); open.push(rooms.find((q) => q.id === id)!); }
  const most = Math.max(1, ...far.values()); for (const r of rooms) r.depth = (far.get(r.id) ?? 0) / most;
}

// ---------------------------------------------------------------- gewürfelt
const NAMES = 'ABCDEFGHIJKLMNOPRTUVWYZabcdefghijklmnopqrstuvwxyz0123456789';
/** Grundriss aus den Regeln: Der Hauptweg schlängelt sich in Reihen über ein Gitter, dazwischen bleiben Plätze für Nebenräume und Abkürzungen. */
export function rollLayout(r: RolledLand, boss: boolean, seed: number): Layout & { types: Record<string, RoomType> } {
  const rng = new Rng(hash2(seed, 0x7a11)), n = r.length, wide = n <= 5 ? 3 : n <= 11 ? 4 : 5, step = Math.round(38 * r.room), edge = Math.round(26 * r.room);
  const way: [number, number][] = []; for (let row = 0; way.length < n; row += 2) { const right = (row / 2) % 2 === 0; for (let c = 0; c < wide && way.length < n; c++) way.push([right ? c : wide - 1 - c, row]); if (way.length < n) way.push([right ? wide - 1 : 0, row + 1]); }
  const last = way[n - 1]![1], key = (c: number, row: number) => `${c},${row}`, used = new Map(way.map(([c, row], i) => [key(c, row), i])), names = [...NAMES], nodes: Layout['nodes'] = {}, types: Record<string, RoomType> = {}, links: string[] = [], id: string[] = [];
  const at = (c: number, row: number): [number, number] => [edge + c * step + rng.int(-3, 3), edge + (row + 1) * step + rng.int(-3, 3)], size = (v: number) => Math.round(v * Math.sqrt(r.room) * 10) / 10;
  // Rollen auf dem Hauptweg: Siegel in der zweiten Hälfte, das Lager davor
  const role: Slot[] = way.map((_, i) => (i === 0 ? 'start' : 'fight')); if (boss) role[n - 1] = 'boss'; const inner = n - 2; for (let k = 0; k < r.seals && inner > k; k++) role[Math.min(n - 2, 1 + Math.floor(((k + 1) * inner) / (r.seals + 1)))] = 'key'; if (r.camp) { const i = role.findIndex((s, k) => s === 'fight' && k >= Math.floor(n / 2)); if (i > 0) role[i] = 'camp'; }
  const R: Record<Slot, number> = { start: 10, fight: 12, key: 13, side: 8.5, camp: 9, secret: 6, boss: 17 };
  way.forEach(([c, row], i) => { const name = i === 0 ? 'S' : i === n - 1 ? 'X' : names.shift()!, [x, z] = at(c, row); id.push(name); nodes[name] = [role[i]!, x, z, size(R[role[i]!])]; if (i) links.push(`${id[i - 1]}-${name}`); });
  // Freie Plätze neben dem Weg, gemischt; ein Nebenraum hängt an dem Raum über oder unter ihm
  const free: [number, number][] = []; for (let row = -1; row <= last + 1; row++) if (row % 2 !== 0) for (let c = 0; c < wide; c++) if (!used.has(key(c, row))) free.push([c, row]);
  const spots = rng.shuffle(free).filter(([c, row]) => used.has(key(c, row - 1)) || used.has(key(c, row + 1))); let loops = r.loops;
  for (let k = 0; k < r.sides && spots.length; k++) { const [c, row] = spots.shift()!, up = used.get(key(c, row - 1)), down = used.get(key(c, row + 1)), hosts = [up, down].filter((i): i is number => i !== undefined && role[i] !== 'boss'); if (!hosts.length) { k--; continue; } const name = names.shift()!, [x, z] = at(c, row); nodes[name] = ['side', x, z, size(R.side)]; types[name] = r.kinds.length ? r.kinds[k % r.kinds.length]! : 'treasure'; const both = hosts.length > 1 && loops > 0; if (both) loops--; for (const i of both ? hosts : [hosts[0]!]) links.push(`${id[i]}~${name}`); }
  if (r.secret) { const s = spots.find(([c, row]) => { const i = used.get(key(c, row - 1)) ?? used.get(key(c, row + 1)); return i !== undefined && role[i] !== 'boss'; }); if (s) { const [c, row] = s, i = used.get(key(c, row - 1)) ?? used.get(key(c, row + 1))!, [x, z] = at(c, row); nodes.Q = ['secret', x, z, 6]; links.push(`${id[i]}?Q`); } }
  return { name: 'eigen', w: edge * 2 + (wide - 1) * step + 8, h: edge * 2 + (last + 2) * step + 8, nodes, links: links.join(' '), types };
}
/** Eigener Raum als Baustein: stellt auf, was zur Raummitte passt; was keinen Platz findet, bleibt weg */
const draftModule = (d: RoomDraft): RoomModule => ({ name: d.name, dress(x) { const k = x.room.r / d.r; for (const [kind, dx, dz, rot, scale, variant] of d.props) x.c.prop(kind as PropKind, x.room.x + dx * k, x.room.z + dz * k, { rot, scale, variant }); } });
/** Kartenbau des Vorbilds, eingeschränkt auf die erlaubten Bausteine und ergänzt um eigene */
export function rolledGen(base: RegionGen, r: RolledLand): RegionGen {
  const own = (use: RoomType) => r.drafts.filter((d) => d.use === use).map(draftModule), pick = (l: RoomModule[], use: RoomType) => { const mine = own(use), some = r.modules.length ? l.filter((m) => r.modules.includes(m.name)) : l; return r.only && mine.length ? mine : [...(some.length ? some : l), ...mine]; }, one = (m: RoomModule, use: RoomType) => own(use)[0] ?? m;
  const sides: RegionGen['sides'] = {}; for (const [k, l] of Object.entries(base.sides) as [RoomType, RoomModule[]][]) sides[k] = pick(l, k);
  return { ...base, fights: pick(base.fights, 'combat'), keys: pick(base.keys, 'elite'), sides, start: one(base.start, 'start'), camp: one(base.camp, 'camp'), boss: one(base.boss, 'boss'), secret: one(base.secret, 'secret'), mini: undefined, sections: undefined, chart: undefined };
}
export const startFacing = (from: { x: number; z: number }, to: { x: number; z: number }) => exact.atan2(to.x - from.x, to.z - from.z) || BACK;
/** Angaben für den Bau des Vorbilds: ohne Auftrag, Tür und Morgen */
export const baseSpec = (spec: MapSpec, land: Land): MapSpec => ({ regionId: land.base, seed: spec.seed, difficulty: spec.difficulty, buildings: spec.buildings });
