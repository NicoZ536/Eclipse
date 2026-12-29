/**
 * Orte hinter vereisten Türen. Der Ort liegt als eigener Streifen unter der fertigen Karte: Die Karte selbst bleibt Zelle für Zelle, wie sie war
 * (Breite unverändert, neue Zeilen am Ende), und kein Weg führt hinüber. Hinein und hinaus kommt man nur durch die Tür (sim/world/doors).
 */
import { exact } from '../../../../core/exact';
import type { DoorId } from '../../../../contracts/ids';
import type { Interactable, LevelMap, MapRoom } from '../../../../contracts/sim';
import { TAU, angleDiff, hypot } from '../../../../core/math';
import { Rng, hash2 } from '../../../../core/rng';
import { DOORS, DOORS_READY, doorsOf } from '../../../../data/doors';
import { bodiesOf, bodyDist } from '../../../colliders';
import { BACK, MapCanvas, isTall, sdCircle, type Pt } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import { RoomCtx } from '../stage';
import { thingSpot } from '../outline';
import { takenOf } from '../room';
import { finalize, flood, makeWay, reached, walkMask } from '../validate';
import { PLACES } from './places';

/** Raummitte ab der Oberkante des Streifens: Hinter den hohen Wänden liegt bis 19 m weit eine dunkle Masse (render/environment/borders/hallModels), sie darf nicht in die Karte darüber ragen */ const MID = 38;
/** Höhe des Streifens samt Platz zum Kartenrand */ export const STRIP = MID + 26;
export const annexOf = (map: LevelMap): MapRoom | undefined => map.rooms.find((r) => r.tags.includes('annex'));

/** Hängt an eine fertige Karte eine Tür und den Ort dahinter. Findet sich kein guter Platz für die Tür, bleibt die Karte, wie sie ist. */
export function withDoor(map: LevelMap, want?: DoorId, o: { /** Alle dort sind schon gerettet */ empty?: boolean; /** nur die Tür: Auf Auftragskarten sieht man sie, aber es geht nicht hinein */ shut?: boolean; /** Ziel eines Auftrags: Die Tür steht im letzten Raum */ goal?: boolean } = {}): LevelMap {
  const list = doorsOf(map.regionId), rng = new Rng(hash2(map.seed, 0x7d00)); if (!want && !list.length) return map;
  const id = want ?? rng.pick(list).id, at = doorSpot(map, rng, o.goal); if (!at) return map;
  const door: Omit<Interactable, 'id' | 'progress'> = { kind: 'ice_door', x: at.x, z: at.z, rot: at.rot, radius: 1.3, state: 0, prompt: 'Vereiste Tür ansehen', hold: 0.8, roomId: at.room.id, data: { door: id } };
  map = { ...map, interactables: [...map.interactables, door] }; makeWay(map, [door]); map.interactables = map.interactables.filter((i) => i !== door);
  if (o.shut) return { ...map, interactables: [...map.interactables, { ...door, data: { door: id, shut: true } }] };
  const p = PLACES[id], room: GenRoom = { id: map.rooms.length, type: 'secret', slot: 'fight', x: Math.round(map.w / 2), z: MID, r: p.r, name: DOORS[id].name, links: [], depth: at.room.depth, tags: ['annex', `door:${id}`], core: 0, lock: false };
  const c = new MapCanvas(map.w, STRIP, rng.fork(1), p.base, p.ground); c.stages = [room];
  // Die Tür liegt vorn im Bild; dorthin zeigt auch der einzige Ausgang des Raums.
  const out: Pt = { x: room.x, z: room.z + p.r - 1.6 }, way = [{ x: room.x, z: room.z }, out], plan: Plan = { w: map.w, h: STRIP, rooms: [room], links: [], start: room, boss: room, layout: id, byKey: {} };
  plan.links.push({ a: room, b: room, kind: 'secret', pts: way, trail: way, width: 3 }); const ctx = new RoomCtx(c, plan, room, c.rng);
  c.carve(p.sdf?.(room) ?? sdCircle(room.x, room.z, p.r), room, p.r + 4, p.ground, p.rough ?? 0.4, 1); plan.links = [];
  c.keep(sdCircle(room.x, room.z, p.r * 0.62), room, p.r); c.keep(sdCircle(out.x, out.z, 2.4), out, 3);
  p.shape?.(ctx); p.dress(ctx);
  c.interactables = c.interactables.filter((i) => hypot(i.x - out.x, i.z - out.z) > 2);
  c.thing('ice_door', out.x, out.z, { rot: Math.PI, radius: 1.2, /* erst nach dem Wärter, siehe win() */ prompt: '', hold: 0.8, roomId: room.id, data: { door: id, exit: true } });
  finalize(c, plan, 'portcullis', p.base);

  const dz = map.h, grow = (a: Uint8Array, b: Uint8Array) => { const n = new Uint8Array(a.length + b.length); n.set(a); n.set(b, a.length); return n; }, down = <T extends { z: number }>(o: T): T => ({ ...o, z: o.z + dz });
  return {
    ...map, h: map.h + STRIP, solid: grow(map.solid, c.solid), fill: grow(map.fill, c.fill), ground: grow(map.ground, c.ground),
    rooms: [...map.rooms, { id: room.id, type: room.type, x: room.x, z: room.z + dz, r: room.r, name: room.name, links: [], depth: room.depth, tags: room.tags }],
    props: [...map.props, ...c.props.filter((q) => !o.empty || q.kind !== 'frozen_traveler').map(down)], lights: [...map.lights, ...c.lights.map(down)], interactables: [...map.interactables, door, ...c.interactables.map(down)], gates: map.gates,
  };
}

/** Eine Stelle am Raumrand, hinter der gewachsener Boden steht: weg von Wegen, Toren und Dingen, am liebsten hinten im Bild. */
function doorSpot(map: LevelMap, rng: Rng, goal = false): { x: number; z: number; rot: number; room: MapRoom } | null {
  const closed = goal ? [] /* Sperren der Abläufe öffnen sich unterwegs */ : map.gates.filter((g) => g.closed), mask = walkMask(map, 0.6, closed), seen = flood(mask, map.w, map.spawn.x, map.spawn.z), solid = (x: number, z: number) => x < 3 || z < 3 || x >= map.w - 3 || z >= map.h - 3 || map.solid[Math.floor(z) * map.w + Math.floor(x)] === 1;
  const rooms = goal ? map.rooms.filter((r) => r.tags.includes('end')) : rng.shuffle(map.rooms.filter((r) => ['combat', 'shrine', 'path', 'camp'].includes(r.type) && !r.tags.includes('lock') && r.depth > 0.15 && r.depth < 0.9)); let best: { x: number; z: number; rot: number; room: MapRoom } | null = null, top = -Infinity; const taken = takenOf(map); let step: ReturnType<typeof flood> | null = null;
  for (const [n, room] of rooms.entries()) for (let k = 0; k < 32; k++) {
    const a = (k / 32) * TAU, dx = exact.sin(a), dz = exact.cos(a); let d = room.r * 0.6; while (d < room.r + 4 && !solid(room.x + dx * d, room.z + dz * d)) d += 0.25; if (d >= room.r + 4) continue;
    // Drei Meter Tiefe und drei Meter Breite geschlossenes Gelände, sonst stünde die Tür frei im Raum
    if (![0.6, 1.6, 3].every((q) => [-1.3, 0, 1.3].every((s) => solid(room.x + dx * (d + q) + dz * s, room.z + dz * (d + q) - dx * s)))) continue;
    const x = room.x + dx * (d - 0.5), z = room.z + dz * (d - 0.5), fx = x - dx * 1.4, fz = z - dz * 1.4; if (!reached(seen, map.w, fx, fz, 0.4)) continue;
    /* In spitzen Winkeln und an schrägen Mauern läge die Klinke sonst außer Reichweite */ if (!reached((step ??= flood(walkMask(map, 0.5, closed), map.w, map.spawn.x, map.spawn.z)), map.w, x, z, 1.55)) continue;
    if (map.props.some((p) => hypot(p.x - x, p.z - z) < 6 && bodiesOf(p).some((b) => bodyDist(b, fx, fz) < 1.5)) || map.interactables.some((i) => hypot(i.x - x, i.z - z) < 3.4) || map.gates.some((g) => hypot(g.x - x, g.z - z) < g.len / 2 + 2.5)) continue;
    // Die Kamera blickt immer entlang (-x, -z): Nichts Hohes darf zwischen ihr und der Tür stehen
    if (map.props.some((p) => { if (!isTall(p.kind)) return false; const px = p.x - x, pz = p.z - z, along = (px + pz) * 0.7071; return along > 0.4 && along < 7 && Math.abs(px - pz) * 0.7071 < 2.6 * (p.scale ?? 1); })) continue;
    const score = exact.cos(angleDiff(a, BACK)) * 4 - n * 0.7 - /* lieber dort, wo dafür nichts weichen muss */ (taken.hit(thingSpot({ kind: 'ice_door', data: {}, x, z, rot: a + Math.PI })!) ? 2 : 0); if (score > top) { top = score; best = { x, z, rot: a + Math.PI, room }; }
  }
  return best;
}
