/** Figurenpaket: Etappe 1, Die Frostkrone. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_C } from './bosses_c';
import { ENEMIES_C } from './enemies_c';
import { ENEMIES_D } from './enemies_d';
import { FROST_LIFE } from './life_frost';
import { lively } from './life_kit';

export const FIGURES = lively({ ...ENEMIES_C, ...ENEMIES_D, ...BOSSES_C }, FROST_LIFE);
