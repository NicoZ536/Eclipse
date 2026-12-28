/** Figurenpaket: Etappe 5, Die Kette hinauf. Wird nachgeladen, siehe figures/packs.ts. */
import { CHAIN_MODELS } from './chain';
import { CHAIN_LIFE } from './life_chain';
import { lively } from './life_kit';
import { faced } from './faces';

export const FIGURES = faced(lively({ ...CHAIN_MODELS }, CHAIN_LIFE));
