import type { RegionId } from '../../../../contracts/ids';
import type { RegionGen } from './types';
import { ashlands } from './ashlands';
import { citadel } from './citadel';
import { frostcrown } from './frostcrown';
import { sanctum } from './sanctum';
import { valtheris } from './valtheris';
import { woods } from './woods';
export const REGION_GENS: Record<Exclude<RegionId, 'hub' | 'mistsea'>, RegionGen> = { woods, valtheris, sanctum, ashlands, citadel, frostcrown };
