/** Frostkrone, zweiter Teil: Frostweberin, Wärmedieb, Eisriese und Halvar. Aufbau je Figur in eigenen Dateien. */
import type { Builder } from './index';
import { snowWarden } from './bosses_c_warden';
import { frostWeaver } from './enemies_d_weaver';
import { glacier } from './enemies_d_glacier';
import { warmthThief } from './enemies_d_thief';

export const ENEMIES_D: Record<string, Builder> = {
  frost_weaver: (_look, detail) => frostWeaver(detail),
  warmth_thief: (_look, detail) => warmthThief(detail),
  snow_warden: (_look, detail) => snowWarden(detail),
  glacier: (_look, detail) => glacier(detail),
};
