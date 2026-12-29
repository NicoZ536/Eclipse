/** Schauplatz `b_ashlands`: Aufbruch zu Karhaz. Paket Z2, noch Gerüst: Das Paket ersetzt `draftSet` durch seinen eigenen Bau (docs/befunde/filme-anleitung.md). */
import { DUSK } from '../moods';
import { draftSet } from './draft';
import type { Make } from './index';

export const build: Make = (st, cast) => draftSet(st, cast, DUSK);
