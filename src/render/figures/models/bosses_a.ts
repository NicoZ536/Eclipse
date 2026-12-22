/** Bosse: Hohler Hirsch und Ertrunkenes Orakel. */
import type { Builder } from './index';
import { drownedOracle } from './bosses_a_oracle';
import { hollowStag } from './bosses_a_stag';
export const BOSSES_A: Record<string, Builder> = { hollow_stag: hollowStag, drowned_oracle: drownedOracle };
