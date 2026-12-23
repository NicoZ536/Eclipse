/** Die acht Geretteten: aus dem Eis befreit, stehen sie danach im Hof der Zuflucht. Kennung `npc_guest_<ort>`, siehe data/doors. */
import type { Builder } from './index';
import { GUESTS_WOODS } from './guests_a';
import { GUESTS_VALTHERIS } from './guests_b';
import { GUESTS_SANCTUM } from './guests_c';
import { GUESTS_ASH } from './guests_d';
export const GUEST_MODELS: Record<string, Builder> = { ...GUESTS_WOODS, ...GUESTS_VALTHERIS, ...GUESTS_SANCTUM, ...GUESTS_ASH };
