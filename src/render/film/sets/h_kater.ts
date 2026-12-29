/** Schauplatz `h_kater`: erste Rückkehr im zweiten Kapitel. Paket Z1, noch Gerüst: Das Paket ersetzt `draftSet` durch seinen eigenen Bau (docs/befunde/filme-anleitung.md). */
import { COURT } from '../moods';
import { draftSet } from './draft';
import type { Make } from './index';

export const build: Make = (st, cast) => draftSet(st, cast, COURT);
