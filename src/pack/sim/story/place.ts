import type { Actor, MapRoom } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { sceneThing } from '../../scripting/refs';

export interface At { x: number; z: number; room: number }
const seen = new WeakMap<object, MapRoom[]>();
/** Räume in der Reihenfolge des Wegs, ohne Start, Geheimes und Boss */
export function wayRooms(w: Pick<World, 'map'>): MapRoom[] { let l = seen.get(w.map); if (!l) seen.set(w.map, (l = w.map.rooms.filter((r) => !['start', 'secret', 'boss'].includes(r.type)).sort((a, b) => a.depth - b.depth || a.id - b.id))); return l; }
/** Letzter Raum: der des Bosses, sonst der tiefste */
export function lastRoom(w: World): MapRoom | undefined { return w.map.rooms.find((r) => r.type === 'boss') ?? w.map.rooms.reduce<MapRoom | undefined>((m, r) => (r.type !== 'secret' && (!m || r.depth > m.depth) ? r : m), undefined); }
/** Ort auf dieser Karte (siehe `place` in shape/kit/story); null = hier gibt es ihn nicht */
export function placeAt(w: World, place: string, by?: Actor): At | null {
  const of = (p: { x: number; z: number }, room = w.room(p.x, p.z)): At => ({ x: p.x, z: p.z, room }), way = wayRooms(w), room = (r: MapRoom | undefined) => (r ? of(r, r.id) : null), share = (k: number) => room(way[Math.min(way.length - 1, Math.floor(way.length * k))] ?? w.map.rooms[0]);
  switch (place) { case 'start': return of(w.map.spawn); case 'boss': return room(w.map.rooms.find((r) => r.type === 'boss') ?? lastRoom(w)); case 'end': return room(lastRoom(w)); case 'hero': { const p = by ?? w.players.find((q) => w.isAlive(q)) ?? w.players[0]; return p ? of(p) : null; } case 'near': return share(0.15); case 'mid': return share(0.5); case 'far': return share(0.85); }
  const i = place.indexOf(':'), kind = place.slice(0, i), rest = place.slice(i + 1);
  if (kind === 'room') return room(way[Math.min(way.length, Number(rest)) - 1]); if (kind === 'at') { const [x, z] = rest.split(',').map(Number) as [number, number]; return x > 0 && z > 0 && x < w.map.w && z < w.map.h ? of({ x, z }) : null; }
  if (kind === 'npc') { const n = w.state.interactables.find((q) => q.kind === 'npc' && q.data.npc === rest); return n ? of(n) : null; } const t = sceneThing(w, `scene:made:${rest}`); return t ? of({ x: t.at[0], z: t.at[2] }) : null;
}
