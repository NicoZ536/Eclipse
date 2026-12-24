/** Alle eigenen Abschnitte des Versunkenen Heiligtums nach ihrem Grundriss (gen/sections/sanctum.ts). */
import type { Place } from './sanctum_own';
import { story } from './sanctum_places1';
import type { RoomModule } from './types';

/** `arena` = das Orakelbecken des Gebiets: Das Orakel wartet überall im selben Becken */
export const sanctumPlaces = (arena: RoomModule): Record<string, Place> => ({ ...story(arena) });
