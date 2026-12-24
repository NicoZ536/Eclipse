/** Bühne für alte Gebiete am frühen Morgen */
import './helpers';
import type { RegionId } from '../src/contracts/ids';
import type { MapSpec } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { hero as bot } from './ai.bot';
import { spec as plain } from './helpers';
export const spec = (region: RegionId, seed: number, early = false): MapSpec => ({ ...plain(region, seed), ...(early ? { early: true as const } : {}) });
export function hero(region: RegionId, level: number, seed = 5) { const w = new World(spec(region, seed, true)); return { w, p: bot(w, 'guardian', level) }; }
