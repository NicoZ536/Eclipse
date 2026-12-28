/** Abschnitte freier Aufträge in den Aschelanden, Teil 1: Brunnenstraße, Glasschlucht, Feuerfelsen, Erzbahn, Glasbläserdorf, Bauernhof, Urnenberg, Schlund. Die Räume stehen in ashlands_orte3 und 4. */
import { BLESSING, DARK } from './ashlands_orte4';
import { GLASS, GLAZIERS, PAY, SIBLINGS, SIGNAL, WELLS } from './ashlands_orte3';
import type { Look } from './ashlands_kit';

export const FREE1: Record<string, Look> = {
  ash_wells: WELLS, ash_glass: GLASS, ash_signal: SIGNAL, ash_pay: PAY, ash_glaziers: GLAZIERS, ash_siblings: SIBLINGS,
  ash_blessing: BLESSING, ash_dark: DARK,
};
