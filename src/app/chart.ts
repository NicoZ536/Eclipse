/** Eine Karte samt Wegenetz: im Hauptfaden wie im Helfer (`charts.worker.ts`) dieselbe Rechnung. */
import type { LevelMap, MapSpec } from '../contracts/sim';
import { generateLevel } from '../sim/world/generator';
import { prepareNav, type NavBase } from '../sim/ai/nav';

export interface Chart { map: LevelMap; nav: NavBase }
export const chart = (spec: MapSpec): Chart => { const map = generateLevel(spec); return { map, nav: prepareNav(map) }; };
