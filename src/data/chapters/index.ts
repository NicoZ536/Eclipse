/** Alle Kapitel. Gebiete ohne Eintrag verhalten sich wie bisher: freie Expedition bis zum Boss. */
import type { ChapterId } from '../../contracts/ids';
import type { ChapterDef, QuestText } from './types';
import { ashlands } from './ashlands';
import { citadel } from './citadel';
import { HUNT_QUESTS } from '../hunts/quests';
import { CHAIN_READY, DOORS_READY, FROST_READY, HUNTS_READY, LIGHT_READY, SEA_READY, MORNING_READY, UNDERCITY_READY } from '../stages';
import { doors } from './doors';
import { frostcrown } from './frostcrown';
import { lightsands } from './lightsands';
import { mistsea } from './mistsea';
import { sanctum } from './sanctum';
import { skychain } from './skychain';
import { undercity } from './undercity';
import { morningland } from './morningland';
import { valtheris } from './valtheris';
import { woods } from './woods';

export type { BeatOpts, ChapterDef, QuestKeep, QuestMark, QuestText, StageDef, StagePerk } from './types';
export const CHAPTERS: Partial<Record<ChapterId, ChapterDef>> = {
  woods, valtheris, sanctum,
  // Kapitel 4 und 5
  ashlands, citadel,
  // Nach dem Ende: jedes nur mit seiner Etappe
  ...(FROST_READY ? { frostcrown } : {}), ...(DOORS_READY ? { doors } : {}), ...(LIGHT_READY ? { lightsands } : {}), ...(CHAIN_READY ? { skychain } : {}), ...(SEA_READY ? { mistsea } : {}), ...(UNDERCITY_READY ? { undercity } : {}), ...(MORNING_READY ? { morningland } : {}),
};
/** Alle Aufträge eines Kapitels: Schritte, Boss, freie Aufträge, Rückwege in frühere Gebiete und der Wunsch */
export const questsOf = (c: ChapterDef): QuestText[] => [...c.stages.map((s) => s.story), c.boss, ...c.pool, ...(c.back ?? []), ...(c.wish ? [c.wish.quest] : [])];
/** Die Jagden gehören zu keinem Gebiet, sie hängen am Jagdbrett (meta/board). */
const TEXTS = new Map([...Object.values(CHAPTERS).flatMap(questsOf), ...(HUNTS_READY ? HUNT_QUESTS : [])].map((q) => [q.id, q]));
export const questText = (id: string): QuestText | undefined => TEXTS.get(id);
/** Eigene Aufträge des Inhaltspakets kommen dazu und gehen wieder (src/pack/sim/quests) */
export const enterQuest = (q: QuestText): void => { TEXTS.set(q.id, q); }, dropQuest = (id: string): void => { TEXTS.delete(id); };
/** Auftrag, dessen Szenen und Höhepunkte gelten: bei Kopien das Vorbild */ export const rootQuest = (id: string): string => TEXTS.get(id)?.root ?? id;
/** Kapitel, zu dem ein Auftrag gehört; er kann in einem früheren Gebiet spielen. */
export const chapterOf = (id: string): ChapterId | undefined => Object.values(CHAPTERS).find((c) => questsOf(c).some((q) => q.id === id))?.region;
/** Der letzte Auftrag eines Kapitels: sein Boss, bei den Türen das Jägerhaus */
export const isLast = (id: string): boolean => Object.values(CHAPTERS).some((c) => c.boss.id === id);
export { ADOPTED, adoptedFlag, doneFlag, dueFlag, openFlag } from './flags';
