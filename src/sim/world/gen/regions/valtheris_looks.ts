/** Valtheris: Aussehen aller Auftragsabschnitte, nach Kennung des Grundrisses. */
import type { Look } from './valtheris_draw';
import { LOOKS_A } from './valtheris_looks_a';
import { LOOKS_B } from './valtheris_looks_b';
import { LOOKS_DOORS } from './doors_valtheris';
import { LOOKS_CHAIN } from './valtheris_looks_chain';
import { LOOKS_SEA } from './valtheris_looks_sea';
import { LOOKS_CELLAR } from './valtheris_looks_cellar';
import { LOOKS_C } from './valtheris_looks_c';
import { LOOKS_D } from './valtheris_looks_d';
import { LOOKS_HUNTS } from './valtheris_looks_hunts';

export const LOOKS: Record<string, Look> = { ...LOOKS_A, ...LOOKS_B, ...LOOKS_C, ...LOOKS_D, ...LOOKS_DOORS, ...LOOKS_CHAIN, ...LOOKS_SEA, ...LOOKS_CELLAR, ...LOOKS_HUNTS };
export const lookOf = (layout: string): Look | undefined => LOOKS[layout];
