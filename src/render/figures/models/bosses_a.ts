/** Bosse: Hohler Hirsch und Ertrunkenes Orakel samt Spiegelbild. */
import type { Builder } from './index';
import { drownedOracle, mirrorImage as mirror } from './bosses_a_oracle';
import { hollowStag } from './bosses_a_stag';

export const BOSSES_A: Record<string, Builder> = { hollow_stag: hollowStag, drowned_oracle: drownedOracle };
/** Trugbild des Orakels */
export const mirrorImage: Builder = mirror;
