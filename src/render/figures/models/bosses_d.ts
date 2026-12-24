/** Bosse der Wüste am Leuchtturm: Kasimir, der Kettenführer, und Nesrin, die Lichtwärterin */
import type { Builder } from './index';
import { lightKeeper } from './bosses_d_keeper';
import { chainMarshal } from './bosses_d_marshal';

export const BOSSES_D: Record<string, Builder> = { chain_marshal: (_l, detail) => chainMarshal(detail), light_keeper: (_l, detail) => lightKeeper(detail) };
