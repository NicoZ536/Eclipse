/** Figurenpaket: Etappe 3, Das Jagdbrett: Soldaten und die Hauptleute, die neben ihnen oder mit Tier und Fahne kämpfen; die übrigen stehen in pack_posse.ts. Wird nachgeladen, siehe figures/packs.ts. */
import { CAPTAINS_A } from './captains_a';
import { CAPTAIN_LIFE } from './life_captains';
import { SOLDIER_LIFE } from './life_soldiers';
import { SOLDIERS } from './soldiers';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...SOLDIERS, ...CAPTAINS_A }, CAPTAIN_LIFE, SOLDIER_LIFE));
