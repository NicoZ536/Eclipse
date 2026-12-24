/** Wer steht mit in dieser Welt, und darf sie ruhen? Wer führt, spielt keine Rolle mehr: Zusammenspielen heißt nur, dass jemand dabei ist. */
import type { GameSession } from '../../contracts/app';
import type { Actor } from '../../contracts/sim';
import { memberFor, type Crew } from './party';

export type World = Pick<GameSession, 'role' | 'state'> & { localId?: number };

const others = (s: World | null): Actor[] => { if (!s) return []; const all = s.state.actors.filter((a) => a.kind === 'player'), me = all.find((a) => a.id === s.localId) ?? all[0]; return all.filter((a) => a !== me); };
/** Steht noch ein Mensch in dieser Welt? */
export const accompanied = (s: World | null) => others(s).length > 0;
/** Darf die Welt hinter Fenstern und Gesprächen anhalten? Nur, wenn sie auf diesem Gerät läuft und niemand sonst darin steht. */
export const worldRests = (s: World | null) => !!s && s.role !== 'client' && !accompanied(s);
/** Die anderen in dieser Welt, wie man sie aus der Freundesliste kennt: Zwei Figuren können gleich heißen. */
export const worldNames = (s: World | null, crew: Crew | null = null) => others(s).map((a) => memberFor(crew, a)?.name || a.name);
