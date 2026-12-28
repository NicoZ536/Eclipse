/** Figurenpaket: Etappe 3, Das Jagdbrett: Soldaten und Hauptleute. Wird nachgeladen, siehe figures/packs.ts. */
import { CAPTAINS_A } from './captains_a';
import { CAPTAINS_B } from './captains_b';
import { CAPTAIN_LIFE } from './life_captains';
import { SOLDIER_LIFE } from './life_soldiers';
import { SOLDIERS } from './soldiers';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...SOLDIERS, ...CAPTAINS_A, ...CAPTAINS_B }, CAPTAIN_LIFE, SOLDIER_LIFE));
