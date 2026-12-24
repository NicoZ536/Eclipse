/** Hauptleute von Karhaz, zweite Hälfte: Sprengmeisterin und Kettenknecht (Aschelande), Turmwache und Doppelgänger (Zitadelle), Quartiermeister (Frostkrone) */
import type { Builder } from './index';
import { capChainer } from './captains_b_chainer';
import { capPowder } from './captains_b_powder';
import { capQuarter } from './captains_b_quarter';
import { capTwins } from './captains_b_twins';
import { twinImage } from '../twin';
import { capWatcher } from './captains_b_watcher';

export const CAPTAINS_B: Record<string, Builder> = {
  cap_powder: (_l, detail) => capPowder(detail),
  cap_chainer: (_l, detail) => capChainer(detail),
  cap_watcher: (_l, detail) => capWatcher(detail),
  cap_twins: (_l, detail) => capTwins(detail),
  /** Im Spiel teilt sich das Spiegelbild das fertige Modell mit Hanno, siehe `build` in index.ts */ twin_image: (_l, detail) => twinImage(capTwins(detail)),
  cap_quarter: (_l, detail) => capQuarter(detail),
};
