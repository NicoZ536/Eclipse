import type { LevelMap } from '../../../contracts/sim';
import { LANDS, landFlag } from '../../../data/lands';
import { hypot } from '../../../core/math';
import type { World } from '../../../sim/World';
import { storyAll } from '../../../sim/world/api';
import { addEvent, eventDef } from '../../../sim/world/events/registry';
import { DOOR_EVENT } from '../../../sim/world/gen/lands';
import { lastRoom } from './place';

/** Laufzeit eigener Gebiete: Türen in Innenräume, Ausgang ohne Boss, Orte zum Ausruhen. */
if (!eventDef(DOOR_EVENT)) addEvent({
  id: DOOR_EVENT, name: 'Tür', room: 'event', weight: 0, regions: [], place() {}, canUse: () => true,
  use(w, i, by) {
    const l = [by, ...w.state.actors.filter((a) => a.kind === 'companion' && !a.dead && (a.ownerId === by.id || w.players.length === 1))];
    for (const a of l) { const p = w.freeSpot(Number(i.data.tx), Number(i.data.tz), a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; a.vx = a.vz = a.kx = a.kz = 0; } w.emit({ type: 'fx', fx: 'blink', x: Number(i.data.tx), z: Number(i.data.tz), r: 1, element: 'arcane' });
  },
});
interface Memory { t: number; /** Ausgang steht */ out: boolean; won: boolean }
/** Vor dem ersten Schritt: Orte zum Ausruhen wecken niemanden */
export function openLand(w: World): void { const land = LANDS.get(w.state.spec.regionId); if (land?.safe) for (const r of w.map.rooms) w.mem.spawned[r.id] = true; }
/** Ohne Boss gibt es kein Siegel und keinen Fall, der das Portal öffnet: Es steht im letzten Raum, an ruhigen Orten beim Start. Wer dort ankommt, hat das Gebiet geschafft. */
export function liveLand(w: World, dt: number): void {
  const id = w.state.spec.regionId, land = LANDS.get(id), run = w.state.run; if (!land || run.phase !== 'active' || !w.players.length) return; const m = (w.mem.packLand ??= { t: 0, out: false, won: false }) as Memory; if ((m.t -= dt) > 0) return; m.t = 0.5;
  const boss = w.map.rooms.some((r) => r.type === 'boss') && land.boss; if (boss && !land.safe) return; const start = w.map.spawn, end = lastRoom(w), at = land.safe || !end ? { x: start.x - 2.4, z: start.z - 2.4, id: w.room(start.x, start.z) } : end;
  if (!m.out) { m.out = true; if (!run.quest && !w.state.interactables.some((i) => i.kind === 'exit_portal')) { const p = w.freeSpot(at.x, at.z, 1.1); w.addInteractable({ kind: 'exit_portal', x: p.x, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: at.id, data: {} }); } }
  if (!m.won && (land.safe || !end || w.players.some((p) => !p.dead && hypot(p.x - end.x, p.z - end.z) < end.r))) { m.won = true; storyAll(w, landFlag(id)); }
  if (!run.quest && !run.goal && !land.safe) { const portal = w.state.interactables.find((i) => i.kind === 'exit_portal'); if (portal) run.goal = { x: portal.x, z: portal.z }; }
}
/** Startraum einer gezeichneten Karte, an dem die Regie ihre Räume zählt */ export const startRoom = (m: LevelMap) => m.rooms.find((r) => r.type === 'start');
