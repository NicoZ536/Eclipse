/** Was beim Benutzen eines Auftragsobjekts geschieht, je Auftragsart. */
import type { Actor, Interactable, QuestKind } from '../../../contracts/sim';
import type { World } from '../../World';
export const QUEST_USE: Partial<Record<QuestKind, { canUse?(w: World, i: Interactable, by: Actor): boolean; use(w: World, i: Interactable, by: Actor): void }>> = {};
