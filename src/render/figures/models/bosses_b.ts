/** Bosse: Gefallener Wächter, Aschefürst, Herz der Eclipse. */
import type { Builder } from './index';
import { fallenGuardian } from './bosses_b_guard';
import { eclipseHeart } from './bosses_b_heart';
import { ashTyrant } from './bosses_b_tyrant';

export const BOSSES_B: Record<string, Builder> = {
  fallen_guardian: (_look, detail) => fallenGuardian(detail),
  ash_tyrant: (_look, detail) => ashTyrant(detail),
  eclipse_heart: (_look, detail) => eclipseHeart(detail),
};
