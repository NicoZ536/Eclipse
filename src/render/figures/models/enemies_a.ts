/** Grundgegner aller Regionen. Je Figur eine eigene Datei, gemeinsame Helfer in enemies_a_util.ts. */
import type { Builder } from './index';
import { colossus } from './enemies_a_colossus';
import { soulEater } from './enemies_a_eater';
import { shadowHunter } from './enemies_a_hunter';
import { cursedKnight } from './enemies_a_knight';
import { lost } from './enemies_a_lost';
import { shadeling } from './enemies_a_shadeling';
import { mistWitch } from './enemies_a_witch';

export const ENEMIES_A: Record<string, Builder> = {
  lost: (_l, d) => lost(d), shadow_hunter: (_l, d) => shadowHunter(d), cursed_knight: (_l, d) => cursedKnight(d), mist_witch: (_l, d) => mistWitch(d),
  soul_eater: (_l, d) => soulEater(d), colossus: (_l, d) => colossus(d), shadeling: (_l, d) => shadeling(d),
};
