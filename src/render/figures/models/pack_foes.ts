/** Figurenpaket: die Gegner des Grundspiels. Der Titel braucht sie nicht; geladen wird, sobald er steht, siehe figures/packs.ts. */
import { ENEMIES_A } from './enemies_a';
import { ENEMIES_B } from './enemies_b';

export const FIGURES = { ...ENEMIES_A, ...ENEMIES_B };
