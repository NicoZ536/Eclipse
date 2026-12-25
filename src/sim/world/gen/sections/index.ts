/** Alle Abschnitte. Die älteren Ausschnitte in `sites.ts` bleiben für gespeicherte Läufe. */
import type { Site } from '../sites';
import { ASHLANDS } from './ashlands';
import { FROST_READY, HUNTS_READY } from '../../../../data/stages';
import { CITADEL } from './citadel';
import { FROSTCROWN } from './frostcrown';
import { HUNTS } from './hunts';
import { SANCTUM } from './sanctum';
import { VALTHERIS } from './valtheris';
import { WOODS } from './woods';

export const SECTIONS: Site[] = [...WOODS, ...VALTHERIS, ...SANCTUM, ...ASHLANDS, ...CITADEL, ...(FROST_READY ? FROSTCROWN : []), ...(HUNTS_READY ? HUNTS : [])];
