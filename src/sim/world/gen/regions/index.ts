import type { RegionId } from '../../../../contracts/ids';
import type { RegionGen } from './types';
import { woods } from './woods';
export const REGION_GENS: Record<Exclude<RegionId, 'hub'>, RegionGen> = { woods, valtheris: woods, sanctum: woods, ashlands: woods, citadel: woods };
