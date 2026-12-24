/** Figurenpaket: Etappe 2, Vereiste Türen: die Wärter. Wird nachgeladen, siehe figures/packs.ts. */
import { WARDEN_LIFE } from './life_wardens';
import { WARDENS_A } from './wardens_a';
import { WARDENS_B } from './wardens_b';
import { lively } from './life_kit';

export const FIGURES = lively({ ...WARDENS_A, ...WARDENS_B }, WARDEN_LIFE);
