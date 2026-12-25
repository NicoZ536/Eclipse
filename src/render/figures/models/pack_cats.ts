/** Paket: die beiden Kater der Zuflucht. */
import type { Builder } from './index';
import { gizmo, kuschel } from './cats';

export const FIGURES: Record<string, Builder> = { npc_cat_kuschel: (_l, detail) => kuschel(detail), npc_cat_gizmo: (_l, detail) => gizmo(detail) };
