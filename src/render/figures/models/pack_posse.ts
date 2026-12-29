/** Figurenpaket: Etappe 3, Das Jagdbrett: Alma, Bodo, Selma, Hanno mit seinen Bildern und Ottmar. Wird nachgeladen, siehe figures/packs.ts. */
import { CAPTAINS_B } from './captains_b';
import { CAPTAIN_LIFE } from './life_captains';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively(CAPTAINS_B, CAPTAIN_LIFE));
