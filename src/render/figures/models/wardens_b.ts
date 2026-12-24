/** Wärter hinter den Türen, zweite Hälfte: Badewächterin und Harpunier (Heiligtum), Aufseherin und Rußmann (Aschelande) */
import type { Builder } from './index';
import { bathWarden } from './wardens_b_bath';
import { boatWarden } from './wardens_b_boat';
import { forgeWarden } from './wardens_b_forge';
import { kilnWarden } from './wardens_b_kiln';

export const WARDENS_B: Record<string, Builder> = {
  bath_warden: (_l, detail) => bathWarden(detail),
  boat_warden: (_l, detail) => boatWarden(detail),
  forge_warden: (_l, detail) => forgeWarden(detail),
  kiln_warden: (_l, detail) => kilnWarden(detail),
};
