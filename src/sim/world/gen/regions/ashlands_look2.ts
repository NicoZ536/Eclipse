/** Abschnitte freier Aufträge in den Aschelanden, Teil 1: Brunnenstraße, Glasschlucht, Feuerfelsen, Erzbahn, Glasbläserdorf, Bauernhof, Urnenberg, Schlund. */
import { BLESSING, DARK } from './ashlands_orte4';
import { GLASS, GLAZIERS, PAY, SIBLINGS, SIGNAL, WELLS } from './ashlands_orte3';
import { scenes, type Look } from './ashlands_kit';


export const FREE1: Record<string, Look> = {
  // Handgesetzt, siehe ashlands_orte3
  ash_wells: WELLS, ash_glass: GLASS, ash_signal: SIGNAL, ash_pay: PAY, ash_glaziers: GLAZIERS, ash_siblings: SIBLINGS,

  /** ashlands_orte4 */ ash_blessing: BLESSING,
  /** ashlands_orte4 */ ash_dark: DARK,
};
