/** Bosse der Frostkrone */
import type { Builder } from './index';
import { frostNurse } from './bosses_c_nurse';

export const BOSSES_C: Record<string, Builder> = { frost_nurse: (_l, detail) => frostNurse(detail) };
