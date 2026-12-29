/** Abschnitte freier Aufträge in den Aschelanden, Teil 2. Handgesetzt, siehe ashlands_orte4, 5 und 7. */
import type { Look } from './ashlands_kit';
import { ARSENAL, CALLER, GIANT, TUSK, URNS, VENTS } from './ashlands_orte4';
import { HAMMER } from './ashlands_orte5';
import { BEAST, COAL, STONES } from './ashlands_orte7';

export const FREE2: Record<string, Look> = {
  ash_arsenal: ARSENAL,
  ash_vents: VENTS,
  ash_urns: URNS,
  ash_tusk: TUSK,
  ash_caller: CALLER,
  ash_giant: GIANT,
  ash_hammer: HAMMER,
  cit_beast: BEAST,
  cit_coal: COAL,
  frost_stones: STONES,
};
