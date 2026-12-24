/** Umgebung, Requisiten und Effekte: alles, was nur die Spielwelt braucht. Der Titel steht ohne sie; geholt werden sie gleich danach, spätestens vor der ersten Karte. Ohne sie entsteht keine Welt. */
import { Late } from '../core/late';
import { waitFor, type Steps } from './figures/core/tables';

export const theWorld = new Late('Welt', () => import('./worldParts'));
export type WorldParts = NonNullable<typeof theWorld.now>;
/** So lange wartet das Ladebild, ms */ const PATIENCE = 90_000;
/** Vor dem Aufbau einer Karte */
export function* worldSteps(): Steps<WorldParts> { yield* waitFor(() => !!theWorld.fetch(), PATIENCE); if (!theWorld.now) throw new Error('Die Verbindung ist zu schlecht, die Spielwelt ließ sich nicht laden.'); return theWorld.now; }
