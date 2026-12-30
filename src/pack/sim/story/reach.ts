import type { LevelMap } from '../../../contracts/sim';
import { DOOR_EVENT } from '../../../sim/world/gen/lands';
import { RES, flood, reached, walkMask } from '../../../sim/world/gen/walk';

/** So breit ist ein Held */ export const DEPTH_START = 0.45;
export interface Lost { name: string; x: number; z: number }
/** Was man vom Start aus zu Fuß und durch Türen erreicht. `seen` im Halbmeterraster des Kartenbaus; `lost` nennt Räume und Türen, zu denen kein Weg führt. */
export function reachOf(m: LevelMap): { seen: Uint8Array; lost: Lost[]; /** Der Startplatz selbst liegt im Fels */ stuck: boolean } {
  const mask = walkMask(m, DEPTH_START), seen = flood(mask, m.w, m.spawn.x, m.spawn.z), doors = m.interactables.filter((i) => i.data.event === DOOR_EVENT); let more = true;
  while (more) { more = false; for (const d of doors) if (reached(seen, m.w, d.x, d.z, d.radius + 0.8) && !reached(seen, m.w, Number(d.data.tx), Number(d.data.tz), 1)) { const far = flood(mask, m.w, Number(d.data.tx), Number(d.data.tz)); let any = 0; for (let i = 0; i < far.length; i++) if (far[i] && !seen[i]) { seen[i] = 1; any++; } if (any) more = true; } }
  const off = (x: number, z: number, d: number) => !reached(seen, m.w, x, z, d), rooms = m.rooms.filter((r) => r.type !== 'start' && off(r.x, r.z, Math.max(1.5, r.r * 0.5))), gone = new Set(rooms.map((r) => r.id));
  /* Was in einem verlorenen Raum steht, nennt schon der Raum */ const things = m.interactables.filter((i) => i.kind !== 'secret_wall' && !gone.has(i.roomId) && off(i.x, i.z, i.radius + 1.2)), lost = [...rooms.map((r) => ({ name: r.name || 'Raum', x: r.x, z: r.z })), ...things.map((i) => ({ name: i.prompt || 'Ding', x: i.x, z: i.z }))];
  return { seen, lost, stuck: !seen[Math.floor(m.spawn.z * RES) * m.w * RES + Math.floor(m.spawn.x * RES)] };
}
