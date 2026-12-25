/** Runa löst sich nach ihrem letzten Auftrag nicht auf wie andere Bosse: Sie kniet da und erzählt. Eigene Datei, weil auch jedes Gerät am Dienst die Zeit seit ihrem Sturz selbst zählt (net/replicate). */
import type { Actor, RunState } from '../../contracts/sim';

/** Bosse lösen sich nach drei Sekunden auf, davor bleibt für sie die Zeit stehen, s */ const KNEEL = 2.9;
export const kneels = (run: RunState, a: Actor): boolean => a.dead && a.defId === 'fleet_captain' && run.quest?.kind === 'boss';
export function keepKneeling(run: RunState, a: Actor): void { if (a.deadT > KNEEL && kneels(run, a)) a.deadT = KNEEL; }
