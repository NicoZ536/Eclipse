/** Gegner der Frostkrone, erster Teil: Schneegänger, Schlittenhund, Schneegräber, Zinnenwache. */
import type { Builder } from './index';
import { crownArcher } from './enemies_c_archer';
import { iceHound } from './enemies_c_hound';
import { snowLurker } from './enemies_c_lurker';
import { rimeWalker } from './enemies_c_rime';

export const ENEMIES_C: Record<string, Builder> = {
  rime_walker: (_look, detail) => rimeWalker(detail),
  ice_hound: (_look, detail) => iceHound(detail),
  snow_lurker: (_look, detail) => snowLurker(detail),
  crown_archer: (_look, detail) => crownArcher(detail),
};
