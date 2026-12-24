/** Alle Kapitel. Gebiete ohne Eintrag verhalten sich wie bisher: freie Expedition bis zum Boss. */
import type { RegionId } from '../../contracts/ids';
import type { ChapterDef, QuestText } from './types';
import { ashlands } from './ashlands';
import { citadel } from './citadel';
import { sanctum } from './sanctum';
import { valtheris } from './valtheris';
import { woods } from './woods';

export type { ChapterDef, QuestKeep, QuestMark, QuestText, StageDef } from './types';
export const CHAPTERS: Partial<Record<RegionId, ChapterDef>> = {
  woods, valtheris, sanctum,
  // Kapitel 4 und 5
  ashlands, citadel,
};
/** Alle Aufträge eines Kapitels: Schritte, Boss, freie Aufträge und der Wunsch */
export const questsOf = (c: ChapterDef): QuestText[] => [...c.stages.map((s) => s.story), c.boss, ...c.pool, ...(c.wish ? [c.wish.quest] : [])];
const TEXTS = new Map(Object.values(CHAPTERS).flatMap(questsOf).map((q) => [q.id, q]));
export const questText = (id: string): QuestText | undefined => TEXTS.get(id);
export { ADOPTED, adoptedFlag, doneFlag, dueFlag, openFlag } from './flags';
