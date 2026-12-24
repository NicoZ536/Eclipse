/** Alle Gesprächspartner mit Namen, Gesprächen und Alltagszeilen. */
import { withChapters } from '../story/chapters';
import type { NpcDef } from '../story/types';
import { SEA_READY } from '../stages';
import { brannoc } from './brannoc';
import { corvin } from './corvin';
import { withFrost } from './frost';
import { GUESTS } from './guests';
import { withHunts } from './hunts';
import { ISLANDERS, withSea } from './sea';
import { maera } from './maera';
import { talla } from './talla';
import { veyra } from './veyra';
import { lostSoul, merchant } from './wayside';
import { ysolde } from './ysolde';
/** Bewohner der Heimatbasis */
export const HUB_NPCS: NpcDef[] = [veyra, brannoc, ysolde, maera, corvin, talla].map(withFrost).map(withChapters).map(withHunts).map(withSea);
export const NPCS: NpcDef[] = [...HUB_NPCS, ...GUESTS.map(withHunts).map(withSea), ...(SEA_READY ? ISLANDERS : []), merchant, lostSoul];
const byId = new Map(NPCS.map((n) => [n.id, n]));
export const npcById = (id: string): NpcDef | undefined => byId.get(id);
