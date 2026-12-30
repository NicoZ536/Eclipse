import type { LevelMap } from '../../../../contracts/sim';
import { flood, reached, stampGates, walkMask } from '../../../../sim/world/gen/walk';
import { stageOf } from '../../../../pack/sim/scene/place';
import { originOf } from '../../../../pack/sim/scene/work';

/** Ort, den man vom Start aus nicht mehr erreicht, obwohl es auf der ursprünglichen Karte ging */
export interface Lost { name: string; x: number; z: number; /** Eintrag der Szene, dessen Name gilt */ ref?: string; /** abweichender Grund */ why?: string }
const HERO = 0.45, REACH = 1.6;
interface Spot extends Lost { d: number }
const spotsOf = (m: LevelMap): Spot[] => [...m.rooms.map((r) => ({ name: r.name || 'Raum', x: r.x, z: r.z, d: Math.max(2, r.r * 0.5) })), ...m.interactables.filter((i) => i.kind !== 'secret_wall').map((i) => ({ name: i.prompt.trim() || String(i.kind), x: i.x, z: i.z, d: i.radius + REACH }))];
const before = new WeakMap<object, Uint8Array>();
/** Vergleicht, was vom Start aus zu Fuß erreichbar ist: Urfassung gegen geänderte Karte. Tore gelten als offen. */
export function unreachable(map: LevelMap): { lost: Lost[]; /** Der Startplatz selbst ist verstellt */ stuck: boolean } {
  const o = originOf(map), was = { ...map, ...o } as LevelMap; let old = before.get(o); if (!old) before.set(o, (old = flood(walkMask(was, HERO), was.w, was.spawn.x, was.spawn.z))); const now = flood(walkMask(map, HERO), map.w, map.spawn.x, map.spawn.z);
  const names = new Map(map.rooms.map((r) => [r.id, r])), lost = spotsOf(was).filter((s) => reached(old, was.w, s.x, s.z, s.d) && !reached(now, map.w, s.x, s.z, s.d)); void names; let open = 0; for (let i = 0; i < now.length; i++) open += now[i]!; const all: Lost[] = lost.map(({ name, x, z }) => ({ name, x, z }));
  // Selbst Angelegtes gab es vorher nicht: Es muss für sich erreichbar sein, und Arenen müssen dicht schließen
  const s = stageOf(map), own = new Map([...s.rooms].map(([ref, id]) => [id, ref])); for (const r of map.rooms) { const ref = own.get(r.id); if (ref && !reached(now, map.w, r.x, r.z, Math.max(2, r.r * 0.5))) all.push({ name: r.name || 'Raum', x: r.x, z: r.z, ref });
    if (r.tags.includes('lock') && (ref || s.fights.has(r.id))) { const shut = map.gates.filter((g) => g.roomId === r.id || g.also === r.id), inner = flood(stampGates(walkMask(map, HERO), map, HERO, shut), map.w, r.x, r.z); if (reached(inner, map.w, map.spawn.x, map.spawn.z, 1)) all.push({ name: r.name || 'Raum', x: r.x, z: r.z, ...(ref ? { ref } : {}), why: 'lässt sich im Kampf nicht abschließen' }); } }
  s.uses.forEach((ref, i) => { const q = map.interactables[i]!; if (ref.startsWith('made:') && !ref.includes('#') && !reached(now, map.w, q.x, q.z, q.radius + REACH)) all.push({ name: q.prompt || q.kind, x: q.x, z: q.z, ref }); });
  return { lost: all, stuck: open < 40 };
}
