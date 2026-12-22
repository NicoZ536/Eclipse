import type { GameSession } from '../contracts/app';
import type { SimEvent } from '../contracts/sim';
import { combatCues } from './combatCues';
import type { Cue } from './desk';
import { worldCues } from './worldCues';

export * from './combatCues';
export * from './worldCues';
/** Alle Klänge zu einem Ereignis, erst Kampf, dann Welt */
export function cuesFor(e: SimEvent, g: GameSession, play: (c: Cue) => void) { combatCues(e, g, play); worldCues(e, g, play); }
