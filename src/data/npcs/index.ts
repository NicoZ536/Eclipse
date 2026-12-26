/** Alle Gesprächspartner mit Namen, Gesprächen und Alltagszeilen. */
import { LIGHT_READY } from '../stages';
import { withChapters } from '../story/chapters';
import type { NpcDef } from '../story/types';
import { SEA_READY } from '../stages';
import { enterFolk } from './book';
import { brannoc } from './brannoc';
import { corvin } from './corvin';
import { withDoors } from './doors';
import { withFrost } from './frost';
import { GUESTS } from './guests';
import { withHunts } from './hunts';
import { TARIK, withLight } from './light';
import { withChain } from './chain';
import { ISLANDERS, withSea } from './sea';
import { withUnder } from './under';
import { maera } from './maera';
import { SHEPHERD, withMorning } from './morning';
import { talla } from './talla';
import { veyra } from './veyra';
import { lostSoul, merchant } from './wayside';
import { ysolde } from './ysolde';
/** Bewohner der Heimatbasis */
export const HUB_NPCS: NpcDef[] = [veyra, brannoc, ysolde, maera, corvin, talla].map(withFrost).map(withDoors).map(withChapters).map(withHunts).map(withLight).map(withChain).map(withSea).map(withUnder).map(withMorning); // in der Reihenfolge der Etappen: Das Ältere wird zuerst erzählt
export const NPCS: NpcDef[] = [...HUB_NPCS, ...[...GUESTS.map(withChapters).map(withHunts).map(withLight).map(withSea), ...(LIGHT_READY ? [withChapters(TARIK)] : []), ...(SEA_READY ? ISLANDERS.map(withChapters) : [])].map(withMorning), ...SHEPHERD, merchant, lostSoul];
enterFolk(NPCS);
export { npcById } from './book';
