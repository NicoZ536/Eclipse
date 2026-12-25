/** Alle eigenen Abschnitte des Versunkenen Heiligtums nach ihrem Grundriss (gen/sections/sanctum.ts). */
import type { Place } from './sanctum_own';
import { DOOR_PLACES } from './doors_sanctum';
import { polishing } from './sands_sanctum';
import { charts } from './sea_sanctum';
import { story } from './sanctum_places1';
import { FREE1 } from './sanctum_places2';
import { FREE2 } from './sanctum_places3';
import { FREE3 } from './sanctum_places4';
import { FREE4 } from './sanctum_places5';
import type { RoomModule } from './types';

/** `arena` = das Orakelbecken des Gebiets: Das Orakel wartet überall im selben Becken */
export const sanctumPlaces = (arena: RoomModule): Record<string, Place> => ({ ...story(arena), ...FREE1, ...FREE2, ...FREE3, ...FREE4, ...DOOR_PLACES, q_sands_polishing: polishing, q_sea_charts: charts });
