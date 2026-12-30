/** Eigene Aufträge des Inhaltspakets, wie sie am Portal zur Wahl stehen (src/pack/sim/story/book). Ohne Inhalt leer. */
import type { RegionId } from '../../contracts/ids';
import type { QuestText } from './types';

/** Was erfüllt sein muss: Merker der Geschichte, die da sein oder fehlen müssen, und ein Level */ export interface Wants { has: string[]; not: string[]; level: number }
export interface OwnOffer { text: QuestText; region: RegionId; level: number; /** am Portal frei wählbar */ free: boolean; hunt: boolean; /** nur einmal */ once: boolean; wants: Wants }
export const OWN_OFFERS = new Map<string, OwnOffer>();
/** Merker im Spielstand, sobald ein eigener Auftrag geschafft ist */ export const wonFlag = (id: string) => `won_${id}`;
export const met = (w: Wants, has: (flag: string) => boolean, level: number): boolean => level >= w.level && w.has.every(has) && !w.not.some(has);
