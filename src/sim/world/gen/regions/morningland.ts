/** Das Land im Morgen (docs/MORGENLAND.md). Vorläufig mit den Bausteinen der Wälder, eigene folgen. */
import type { RegionGen } from './types';
import { woods } from './woods';
export const morningland: RegionGen = { ...woods };
