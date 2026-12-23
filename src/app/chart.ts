/** Eine Karte samt Wegenetz und Begehbarkeit: im Hauptfaden wie im Helfer (`charts.worker.ts`) dieselbe Rechnung. */
import type { LevelMap, MapSpec } from '../contracts/sim';
import { generateLevel } from '../sim/world/generator';
import { adoptNav, prepareNav, type NavBase } from '../sim/ai/nav';
import { adoptTerrain, prepareTerrain, type Terrain } from '../sim/world/rescue';

export interface Chart { map: LevelMap; nav: NavBase; land: Terrain }
export const chart = (spec: MapSpec): Chart => { const map = generateLevel(spec); return { map, nav: prepareNav(map), land: prepareTerrain(map) }; };
/** Meldet die Vorarbeit bei der Simulation an; danach ist auch der erste Schritt ein gewöhnlicher. */
export const settleChart = ({ map, nav, land }: Chart): LevelMap => { adoptNav(map, nav); adoptTerrain(map, land); return map; };
