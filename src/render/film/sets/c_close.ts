/** Schauplatz `c_close`: Ende der Kette. Paket Z3, noch Gerüst: Das Paket ersetzt `draftSet` durch seinen eigenen Bau (docs/befunde/filme-anleitung.md). */
import { HEAVEN } from '../moods';
import { draftSet } from './draft';
import type { Make } from './index';

export const build: Make = (st, cast) => draftSet(st, cast, HEAVEN);
