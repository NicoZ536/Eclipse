/** Bewohner der Heimatbasis und Wanderer: je Figur eine Datei, gemeinsame Teile in npcs_parts.ts. */
import type { Builder } from './index';
import { brannoc } from './npcs_brannoc';
import { ysolde } from './npcs_ysolde';
import { corvin } from './npcs_corvin';
import { maera } from './npcs_maera';
import { reesa } from './npcs_reesa';
import { talla } from './npcs_talla';
import { merchant } from './npcs_merchant';
import { lostSoul } from './npcs_soul';
import { FREED_FOLK } from './npcs_freed';
import { frauke } from './npcs_frauke';
import { onno } from './npcs_onno';
export const NPCS: Record<string, Builder> = { npc_brannoc: brannoc, npc_ysolde: ysolde, npc_maera: maera, npc_corvin: corvin, npc_talla: talla, npc_veyra: reesa, npc_merchant: merchant, npc_lost_soul: lostSoul, ...FREED_FOLK, npc_frauke: frauke, npc_onno: onno };
