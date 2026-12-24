/** Nebelmeer: Matrose, Krabbe, Möwe, Ankerträger, Sängerin, Fischer, Aal und der Bootsrumpf als Deckung. Aufbau je Figur in eigenen Dateien. */
import type { Builder } from './index';
import { shellCrab } from './enemies_e_crab';
import { stormGull } from './enemies_e_gull';
import { anchorHauler } from './enemies_e_hauler';
import { lureFisher } from './enemies_e_fisher';
import { boatHull } from './enemies_e_hull';
import { creekEel } from './enemies_e_eel';
import { wreckSailor } from './enemies_e_sailor';
import { fogSinger } from './enemies_e_singer';

export const ENEMIES_SEA: Record<string, Builder> = {
  wreck_sailor: (_look, detail) => wreckSailor(detail),
  shell_crab: (_look, detail) => shellCrab(detail),
  storm_gull: (_look, detail) => stormGull(detail),
  anchor_hauler: (_look, detail) => anchorHauler(detail),
  fog_singer: (_look, detail) => fogSinger(detail),
  lure_fisher: (_look, detail) => lureFisher(detail),
  creek_eel: (_look, detail) => creekEel(detail),
  boat_hull: (_look, detail) => boatHull(detail),
};
