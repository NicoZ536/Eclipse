import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { navOf } from './nav';
import type { Ctx } from './tactics';
/** Beendet den Schneehügel über einem Gräber. */
export function mound(w: World, a: Actor) { for (const z of w.state.zones) if (z.ownerId === a.id && z.tags.includes('mound')) z.t = z.arm + z.life; }
/** Freie Bahn zum Ziel, breit genug zum Graben */
export const clearsight = (c: Ctx) => navOf(c.w).walkable(c.a.x, c.a.z, c.t.x, c.t.z, 0.3);
