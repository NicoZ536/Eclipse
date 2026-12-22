/** Was das Aktionsschild anbietet. Reine Logik ohne DOM. */
import type { Actor, Interactable, InteractableKind, MapRoom } from '../../contracts/sim';
import { nearestFallen, type Member } from '../../ui/core/party';

export const REVIVE_RANGE = 2.2;
/** So viel näher muss ein anderer liegen, bevor das Schild zu ihm wechselt. */ const STICKY = 0.35;

/** Gefallener, dem geholfen wird: der nächste in Reichweite. Unter dem haltenden Daumen (`held`) wechselt er nicht, sonst nur bei deutlichem Unterschied. */
export function fallenInReach(party: readonly Member[], me: Pick<Actor, 'x' | 'z'>, last: number, held: boolean): Member | null {
  const next = nearestFallen(party, me.x, me.z, REVIVE_RANGE); if (!next || next.actor.id === last) return next;
  const kept = party.find((m) => m.actor.id === last), away = (m: Member) => Math.hypot(m.actor.x - me.x, m.actor.z - me.z);
  return kept && kept.actor.downed && !kept.actor.dead && away(kept) < REVIVE_RANGE && (held || away(kept) < away(next) + STICKY) ? kept : next;
}

/** Diese Dinge gibt die Simulation erst frei, wenn im Raum niemand mehr kämpft. */
const CALM: readonly InteractableKind[] = ['chest', 'shrine', 'campfire', 'resource'];
/** Näherung aus dem, was auch Mitspieler kennen: Im Raum des Objekts lebt noch ein Gegner. */
export function waitsForPeace(i: Pick<Interactable, 'kind' | 'roomId' | 'progress' | 'data'>, actors: readonly Actor[], rooms: readonly MapRoom[]): boolean {
  if (i.progress > 0 || i.data?.hub || !CALM.includes(i.kind)) return false;
  const r = rooms.find((x) => x.id === i.roomId); if (!r) return false;
  for (const a of actors) if (a.team === 'foes' && a.kind === 'enemy' && !a.dead && a.hp > 0 && Math.hypot(a.x - r.x, a.z - r.z) < r.r) return true;
  return false;
}
