/** Figurenpaket: Etappe 4, Die Wüste am Leuchtturm. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_D } from './bosses_d';
import { ENEMIES_E } from './enemies_e';
import { DESERT_LIFE } from './life_desert';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...ENEMIES_E, ...BOSSES_D }, DESERT_LIFE));
