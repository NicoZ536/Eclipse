/** Bewohner der Heimatbasis und Wanderer. */
import type { Builder } from './index';
import { VILLAGERS } from './npcs_a';
import { WANDERERS } from './npcs_b';
export const NPCS: Record<string, Builder> = { ...VILLAGERS, ...WANDERERS };
