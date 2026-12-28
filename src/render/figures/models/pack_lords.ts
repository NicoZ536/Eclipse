/** Figurenpaket: Bosse und Zwischengegner des Grundspiels. Der Titel braucht sie nicht; geladen wird, sobald er steht, siehe figures/packs.ts. */
import { BOSSES_A, mirrorImage } from './bosses_a';
import { BOSSES_B } from './bosses_b';
import { MIDBOSSES } from './midbosses';
import { faced } from './faces';

export const FIGURES = faced({ ...BOSSES_A, ...BOSSES_B, ...MIDBOSSES, mirror_image: mirrorImage });
