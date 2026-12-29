/** Abschnitte freier Aufträge in den Aschelanden, Teil 3: Lazarett, Felsentheater, Weinkeller, Irrgarten, Sternwarte, Salzsee, Ziegelei, Karawanserei. Handgesetzt, siehe ashlands_orte5 und 6. */
import type { Look } from './ashlands_kit';
import { BANDAGES, CELLAR, JESTER } from './ashlands_orte5';
import { BRICKS, CARAVAN, SALT, TELESCOPE, TREASURE } from './ashlands_orte6';

export const FREE3: Record<string, Look> = {
  ash_bandages: BANDAGES,
  ash_jester: JESTER,
  ash_cellar: CELLAR,
  ash_treasure: TREASURE,
  ash_telescope: TELESCOPE,
  ash_salt: SALT,
  ash_bricks: BRICKS,
  ash_caravan: CARAVAN,
};
