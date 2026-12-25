/** Figurenpaket: Etappe 7, Die Unterstadt von Valtheris. Wird nachgeladen, siehe figures/packs.ts. */
import { BOSSES_E } from './bosses_e';
import { ENEMIES_U } from './enemies_u';
import { UNDER_LIFE } from './life_under';
import { greta } from './npcs_freed';
import { lively } from './life_kit';

export const FIGURES = lively({ ...ENEMIES_U, ...BOSSES_E, npc_greta: greta }, UNDER_LIFE);
