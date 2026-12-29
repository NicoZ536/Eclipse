/** Schauplatz `b_valtheris`: Aufbruch zum Gefallenen Wächter. Paket Z1, noch Gerüst: Das Paket ersetzt `draftSet` durch seinen eigenen Bau (docs/befunde/filme-anleitung.md). */
import { DAWN } from '../moods';
import { draftSet } from './draft';
import type { Make } from './index';

export const build: Make = (st, cast) => draftSet(st, cast, DAWN);
