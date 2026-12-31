/** Figurenpaket: die Gegner des Grundspiels und was nur in Aufträgen steht (Maultier, Brutkern, Schützlinge). Der Titel braucht sie nicht; geladen wird, sobald er steht, siehe figures/packs.ts. */
import { beatCore } from './beat_core';
import { ENEMIES_A } from './enemies_a';
import { ENEMIES_B } from './enemies_b';
import type { Builder } from './index';
import { mule } from './mule';
import { wardFire } from './ward_fire';

export const FIGURES: Record<string, Builder> = {
  ...ENEMIES_A, ...ENEMIES_B, npc_mule: (_l, detail) => mule(detail), beat_core: (_l, detail) => beatCore(detail),
  ward_fire: (_l, detail) => wardFire(detail), ward_site: (_l, detail) => wardFire(detail, false),
};
