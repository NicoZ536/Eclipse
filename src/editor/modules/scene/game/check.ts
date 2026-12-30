import type { LevelMap } from '../../../../contracts/sim';
import { flood, reached, walkMask } from '../../../../sim/world/gen/walk';
import { originOf } from '../../../../pack/sim/scene/work';

/** Ort, den man vom Start aus nicht mehr erreicht, obwohl es auf der ursprünglichen Karte ging */
export interface Lost { name: string; x: number; z: number }
const HERO = 0.45, REACH = 1.6;
interface Spot extends Lost { d: number }
const spotsOf = (m: LevelMap): Spot[] => [...m.rooms.map((r) => ({ name: r.name || 'Raum', x: r.x, z: r.z, d: Math.max(2, r.r * 0.5) })), ...m.interactables.filter((i) => i.kind !== 'secret_wall').map((i) => ({ name: i.prompt.trim() || String(i.kind), x: i.x, z: i.z, d: i.radius + REACH }))];
const before = new WeakMap<object, Uint8Array>();
/** Vergleicht, was vom Start aus zu Fuß erreichbar ist: Urfassung gegen geänderte Karte. Tore gelten als offen. */
export function unreachable(map: LevelMap): { lost: Lost[]; /** Der Startplatz selbst ist verstellt */ stuck: boolean } {
  const o = originOf(map), was = { ...map, ...o } as LevelMap; let old = before.get(o); if (!old) before.set(o, (old = flood(walkMask(was, HERO), was.w, was.spawn.x, was.spawn.z))); const now = flood(walkMask(map, HERO), map.w, map.spawn.x, map.spawn.z);
  const names = new Map(map.rooms.map((r) => [r.id, r])), lost = spotsOf(was).filter((s) => reached(old, was.w, s.x, s.z, s.d) && !reached(now, map.w, s.x, s.z, s.d)); void names; let open = 0; for (let i = 0; i < now.length; i++) open += now[i]!; return { lost: lost.map(({ name, x, z }) => ({ name, x, z })), stuck: open < 40 };
}
