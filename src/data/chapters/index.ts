/** Alle Kapitel. Gebiete ohne Eintrag verhalten sich wie bisher: freie Expedition bis zum Boss. */
import type { RegionId } from '../../contracts/ids';
import type { ChapterDef, QuestText } from './types';
import { ashlands } from './ashlands';
import { citadel } from './citadel';
import { FROST_READY, MORNING_READY } from '../stages';
import { frostcrown } from './frostcrown';
import { morningland } from './morningland';
import { sanctum } from './sanctum';
import { valtheris } from './valtheris';
import { woods } from './woods';

export type { ChapterDef, QuestKeep, QuestMark, QuestText, StageDef, StagePerk } from './types';
export const CHAPTERS: Partial<Record<RegionId, ChapterDef>> = {
  woods, valtheris, sanctum,
  // Kapitel 4 und 5
  ashlands, citadel,
  // Nach dem Ende: jedes nur mit seiner Etappe
  ...(FROST_READY ? { frostcrown } : {}), ...(MORNING_READY ? { morningland } : {}),
};
/** Alle Aufträge eines Kapitels: Schritte, Boss, freie Aufträge, Rückwege in frühere Gebiete und der Wunsch */
export const questsOf = (c: ChapterDef): QuestText[] => [...c.stages.map((s) => s.story), c.boss, ...c.pool, ...(c.back ?? []), ...(c.wish ? [c.wish.quest] : [])];
const TEXTS = new Map(Object.values(CHAPTERS).flatMap(questsOf).map((q) => [q.id, q]));
export const questText = (id: string): QuestText | undefined => TEXTS.get(id);
/** Kapitel, zu dem ein Auftrag gehört; er kann in einem früheren Gebiet spielen. */
export const chapterOf = (id: string): RegionId | undefined => Object.values(CHAPTERS).find((c) => questsOf(c).some((q) => q.id === id))?.region;
export { ADOPTED, adoptedFlag, doneFlag, dueFlag, openFlag } from './flags';
