/** Alle Schauplätze der Jagden, Schlüssel ist die Kennung des Abschnitts (gen/sections/hunts). */
import type { RegionGen } from '../types';
import { frost } from '../frostcrown_kit';
import { ASHLANDS } from './ashlands';
import { CITADEL } from './citadel';
import { FROSTCROWN } from './frostcrown';
import { trek } from './kit';
import { SANCTUM } from './sanctum';
import { WOODS } from './woods';

const LOOKS = { ...WOODS, ...ASHLANDS, ...SANCTUM, ...CITADEL }, made = new Map<string, RegionGen>();
/** Eigener Bau dieses Abschnitts auf Grundlage seines Gebiets; `undefined`, wenn es keine Jagd ist oder das Gebiet sie selbst zeichnet (Valtheris: valtheris_looks_hunts) */
export function huntGen(site: string, whole: RegionGen): RegionGen | undefined {
  const id = site.replace('q_hunt_', ''); if (id === site) return undefined; const had = made.get(id); if (had) return had;
  const g = LOOKS[id] ? trek(LOOKS[id]!, whole) : FROSTCROWN[id] ? frost(FROSTCROWN[id]!, whole) : undefined; if (g) made.set(id, g); return g;
}
