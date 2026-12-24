import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { Enemies } from '../src/sim/registry';
export { EXPEDITION_REGIONS };
export const ENEMIES = Enemies.all().map((e) => e.id as string);
