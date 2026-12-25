/** Standort des Leuchtturms in der Wüste: Karte, Lichtstrahl und Ereignisse richten sich danach. */
import { exact } from '../../../../core/exact';
import { BACK, type Pt } from '../canvas';
import type { Plan } from '../plan';

/** So weit hinter der Arenamitte steht der Turm, von ihrem Rand gerechnet */ const TOWER = 6;
export const towerOf = (p: Plan): Pt => { if (p.tower) return p.tower; const { x, z, r } = p.boss, d = r + TOWER; return { x: Math.max(4, x + exact.sin(BACK) * d), z: Math.max(4, z + exact.cos(BACK) * d) }; };
