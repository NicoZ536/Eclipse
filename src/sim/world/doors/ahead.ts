/** Wärter, den die Gruppe gleich trifft: Figur und Klänge laden, während jemand auf die vereiste Tür zugeht. */
import type { LevelMap, WorldState } from '../../../contracts/sim';
import type { DoorId, WardenId } from '../../../contracts/ids';
import { dist } from '../../../core/math';
import { DOORS } from '../../../data/doors';
import { BOSS_FLAG } from '../../../data/story/types';

/** `null`, wenn keine Tür in Reichweite ist, die sich auftauen lässt. Beim Gast fehlen die Merker der anderen; dort zählt die Nähe allein. */
export function wardenAhead(g: { state: Pick<WorldState, 'interactables' | 'actors'>; map?: LevelMap }, x: number, z: number, near: number): WardenId | null {
  const i = g.state.interactables.find((o) => o.kind === 'ice_door' && !o.data.exit && !o.data.shut && o.state < 2); if (!i || (i.state === 0 && dist(i.x, i.z, x, z) > near)) return null;
  const known = g.state.actors.flatMap((a) => (a.setup?.story ? [a.setup.story] : [])); if (i.state === 0 && known.length && !known.some((s) => s.includes(BOSS_FLAG.nurse))) return null;
  return DOORS[i.data.door as DoorId].warden as WardenId;
}
