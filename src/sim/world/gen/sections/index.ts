/** Alle Abschnitte. Die älteren Ausschnitte in `sites.ts` bleiben für gespeicherte Läufe. */
import type { Site } from '../sites';
import { ASHLANDS } from './ashlands';
import { CITADEL } from './citadel';
import { SANCTUM } from './sanctum';
import { VALTHERIS } from './valtheris';
import { WOODS } from './woods';

export const SECTIONS: Site[] = [...WOODS, ...VALTHERIS, ...SANCTUM, ...ASHLANDS, ...CITADEL];
