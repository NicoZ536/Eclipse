/** Alle Kapitel. Gebiete ohne Eintrag verhalten sich wie bisher: freie Expedition bis zum Boss. */
import type { RegionId } from '../../contracts/ids';
import type { ChapterDef, QuestText } from './types';
import { woods } from './woods';

export type { ChapterDef, QuestMark, QuestText, StageDef } from './types';
export const CHAPTERS: Partial<Record<RegionId, ChapterDef>> = { woods };
const TEXTS = new Map(Object.values(CHAPTERS).flatMap((c) => [...c.stages.map((s) => s.story), c.boss, ...c.pool]).map((q) => [q.id, q]));
export const questText = (id: string): QuestText | undefined => TEXTS.get(id);
/** Gesprächsflags zum laufenden und zu erledigten Schritten; nie gespeichert, `buildSetup` leitet sie ab. */
export const dueFlag = (questId: string) => `due_${questId}`;
export const doneFlag = (questId: string) => `done_${questId}`;
