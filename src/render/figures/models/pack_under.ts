/** Figurenpaket: Etappe 7, Die Unterstadt von Valtheris. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_E } from './bosses_e';
import { ENEMIES_U } from './enemies_u';
import { UNDER_LIFE } from './life_under';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...ENEMIES_U, ...BOSSES_E }, UNDER_LIFE));
