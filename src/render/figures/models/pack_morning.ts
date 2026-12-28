/** Figurenpaket: Etappe 8, Das Land im Morgen. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_MORNING, MORNING_FREE } from './bosses_morning';
import { ENEMIES_MORNING } from './enemies_morning';
import { MORNING_LIFE } from './life_morning';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...ENEMIES_MORNING, ...BOSSES_MORNING, ...MORNING_FREE }, MORNING_LIFE));
