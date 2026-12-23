/**
 * Klänge des Landes im Morgen, bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
export const MORNING_FX: Record<string, Fx> = {
  // Licht und Schatten
  cloth_torn: ['ge_strap', 5, 0.1, 0.75], shutter_open: ['lever', 1, 0.15, 0.85], cover_closed: ['cloak_land', 5, 0.3, 0.7], laid_to_rest: ['soul_release', -7, 0.4, 0.85],
};
/** Beim Legen der Fläche: Name, Mindestabstand, dB, Rate */
export const MORNING_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = {
  daylight_pool: ['pt_light', 0.3, -4, 0.9], daylight_beam: ['pt_light', 0.3, -4, 1.1],
};
/** Zustände am eigenen Helden: Name, dB, Rate */
export const MORNING_STATUS = { daylit: ['campfire_rest', -14, 1.25] } as const;
