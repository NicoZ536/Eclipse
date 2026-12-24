/** Gegner der Wüste am Leuchtturm. Material: Sand, Messing, Leinen, Glas, Knochen. */
import type { Builder } from './index';
import { glassBeetle } from './enemies_e_beetle';
import { sandJackal } from './enemies_e_jackal';
import { mirrorBearer } from './enemies_e_mirror';
import { lampMoth } from './enemies_e_moth';
import { oilCarrier } from './enemies_e_oil';
import { tombGuard } from './enemies_e_tomb';
import { duneWalker } from './enemies_e_walker';

export const ENEMIES_E: Record<string, Builder> = {
  dune_walker: (_l, detail) => duneWalker(detail),
  sand_jackal: (_l, detail) => sandJackal(detail),
  glass_beetle: (_l, detail) => glassBeetle(detail),
  mirror_bearer: (_l, detail) => mirrorBearer(detail),
  lamp_moth: (_l, detail) => lampMoth(detail),
  oil_carrier: (_l, detail) => oilCarrier(detail),
  tomb_guard: (_l, detail) => tombGuard(detail),
};
