/** Figurenpaket: wen die Etappen in die Zuflucht bringen, die Geretteten, Tarik, Swantje, Onno und Wendel. Wird nachgeladen, siehe figures/packs.ts. */
import type { Builder } from './index';
import { GUEST_MODELS } from './guests';
import { SHEPHERD } from './npc_shepherd';
import { onno } from './npcs_onno';
import { swantje } from './npcs_swantje';
import { tarik } from './npcs_tarik';

export const FIGURES: Record<string, Builder> = { ...GUEST_MODELS, ...SHEPHERD, npc_tarik: tarik, npc_swantje: swantje, npc_onno: onno };
