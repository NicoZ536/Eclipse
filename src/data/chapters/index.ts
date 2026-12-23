/** Alle Kapitel. Gebiete ohne Eintrag verhalten sich wie bisher: freie Expedition bis zum Boss. */
import type { RegionId } from '../../contracts/ids';
import type { ChapterDef, QuestText } from './types';
import { ashlands } from './ashlands';
import { woods } from './woods';

export type { ChapterDef, QuestMark, QuestText, StageDef } from './types';
export const CHAPTERS: Partial<Record<RegionId, ChapterDef>> = {
  woods,
  // Kapitel 4 und 5
  ashlands,
};
/** Alle Aufträge eines Kapitels: Schritte, Boss, freie Aufträge und der Wunsch */
export const questsOf = (c: ChapterDef): QuestText[] => [...c.stages.map((s) => s.story), c.boss, ...c.pool, ...(c.wish ? [c.wish.quest] : [])];
const TEXTS = new Map(Object.values(CHAPTERS).flatMap(questsOf).map((q) => [q.id, q]));
export const questText = (id: string): QuestText | undefined => TEXTS.get(id);
/** Gesprächsflags zum laufenden und zu erledigten Schritten; nie gespeichert, `buildSetup` leitet sie ab. */
export const dueFlag = (questId: string) => `due_${questId}`;
export const doneFlag = (questId: string) => `done_${questId}`;
