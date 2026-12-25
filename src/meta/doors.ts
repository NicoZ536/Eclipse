/** Welche vereiste Tür eine Expedition zeigt: zuerst eine, hinter der noch jemand schläft. So wartet niemand auf den richtigen Zufall. */
import type { RegionId } from '../contracts/ids';
import type { DoorSpec, MapSpec } from '../contracts/sim';
import { DOORS_READY, doorsOf } from '../data/doors';
import { pace } from '../data/pace';
import { BOSS_FLAG } from '../data/story/types';

/**
 * `flags`: Merker der Mitreisenden, je Held eine Liste. Gleiche Merker und gleicher Startwert ergeben dieselbe Tür.
 * Auf Aufträgen (`quest`) steht nur auf jeder zweiten Karte eine, zum Ansehen und nur, solange noch niemand Linns Laterne hat.
 */
export function doorFor(flags: readonly (readonly string[])[], region: RegionId, seed: number, quest = false): Pick<MapSpec, 'door'> {
  const all = DOORS_READY ? doorsOf(region) : []; if (!all.length || (quest && (seed & 1 || flags.some((f) => f.includes(BOSS_FLAG.nurse))))) return {};
  const open = (id: string) => flags.filter((f) => f.includes(`door_${id}`)).length, least = Math.min(...all.map((d) => open(d.id))), list = all.filter((d) => open(d.id) === least), id = list[(Math.abs(seed) >> 1) % list.length]!.id, door: DoorSpec = { id };
  if (flags.length && least === flags.length) door.empty = true;
  /** Mit Kapiteln führen Aufträge zu den Türen (data/chapters/doors). Bis alle hier geöffnet sind, steht auf freien Karten nur eine zum Ansehen; danach ist der Wärter nachts wieder da */
  else if (!quest && pace().chapters && flags.some((f) => f.includes(BOSS_FLAG.nurse))) door.shut = true;
  return { door };
}
/** Stand der Türen eines Gebiets für das Portal; `null`, solange man sie noch nicht auftauen kann. */
export function doorsAt(flags: Record<string, unknown>, region: RegionId): { name: string; open: boolean }[] | null {
  const l = DOORS_READY && flags[BOSS_FLAG.nurse] ? doorsOf(region) : []; return l.length ? l.map((d) => ({ name: d.name, open: !!flags[`door_${d.id}`] })) : null;
}
