/** Bewohner der Heimatbasis und Wanderer. */
import type { Builder } from './index';
import { SMITH_SCHOLAR } from './npcs_a';
import { FAITH_TRADE } from './npcs_b';
import { GUARD_GATE } from './npcs_c';
import { WANDERERS } from './npcs_d';
import { FREED_FOLK } from './npcs_e';
export const NPCS: Record<string, Builder> = { ...SMITH_SCHOLAR, ...FAITH_TRADE, ...GUARD_GATE, ...WANDERERS, ...FREED_FOLK };
