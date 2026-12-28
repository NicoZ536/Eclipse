/** Figurenpaket: Etappe 6, Das Nebelmeer. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_SEA } from './bosses_sea';
import { ENEMIES_SEA } from './enemies_sea';
import { MIST_LIFE } from './life_mist';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...ENEMIES_SEA, ...BOSSES_SEA }, MIST_LIFE));
