/**
 * Wer führt, wer ist dabei, und läuft die Welt weiter?
 * Auf dem Spielserver heißt jede Sitzung `client`, auch die der Raumleitung; dort sagt nur `lobby.role`, wer führt. `session.role` beantwortet
 * allein, wo die Welt gerechnet wird. Bei der Direktverbindung ist die Leitung zugleich `session.role === 'host'`.
 */
import type { GameSession, LobbyState } from '../../contracts/app';
import type { Actor } from '../../contracts/sim';
import { mates } from './party';

type World = Pick<GameSession, 'role' | 'state'> & { localId?: number };
type Room = Pick<LobbyState, 'role' | 'players'>;

const others = (s: World | null): Actor[] => { if (!s) return []; const all = s.state.actors.filter((a) => a.kind === 'player'), me = all.find((a) => a.id === s.localId) ?? all[0]; return all.filter((a) => a !== me); };
/** Steht noch ein Mensch in dieser Welt? */
export const accompanied = (s: World | null) => others(s).length > 0;
/** Darf die Welt hinter Fenstern und Gesprächen anhalten? Nur, wenn sie auf diesem Gerät läuft und niemand sonst darin steht. */
export const worldRests = (s: World | null) => !!s && s.role !== 'client' && !accompanied(s);
/** Bestimmt jemand anderes Ziel, Aufbruch und Abbruch? */
export const follows = (s: Pick<GameSession, 'role'> | null, l: Pick<LobbyState, 'role'>) => (l.role ? l.role === 'client' : s?.role === 'client');
/** „Nyx“; ohne bekannte Leitung „die Raumleitung“ */
export const leaderName = (l: Pick<LobbyState, 'players'>) => l.players.find((p) => p.host && !p.local)?.name || 'die Raumleitung';
/** Alle anderen, die es betrifft: in dieser Welt oder wartend im Raum. Jede Klasse gibt es nur einmal, daran erkennt man dieselbe Person. */
function crewOf(s: World | null, l: Pick<Room, 'players'>): { name: string; gone: boolean }[] {
  const here = others(s), room = mates(l), gone = (id: string) => room.some((p) => p.classId === id && !p.connected);
  return [...here.map((a) => ({ name: a.name, gone: gone(a.defId) })), ...room.filter((p) => !here.some((a) => a.defId === p.classId)).map((p) => ({ name: p.name, gone: !p.connected }))];
}
export const crewNames = (s: World | null, l: Pick<Room, 'players'>) => crewOf(s, l).map((m) => m.name);
/** Nur die Figuren dieser Welt; wer im Raum auf ihre Rückkehr wartet, gehört nicht dazu. */
export const worldNames = (s: World | null) => others(s).map((a) => a.name);
/** Die anderen für Rückfragen vor dem Weggang. */
export interface Crew { names: readonly string[]; /** davon verbunden; ohne Angabe alle */ present?: readonly string[]; /** Der Raum liegt auf dem Spielserver und überlebt den Weggang der Leitung; bei der Direktverbindung endet er mit ihr. */ stays: boolean }
export function roomCrew(s: World | null, l: Pick<LobbyState, 'role' | 'players' | 'phase'>): Crew {
  const all = crewOf(s, l); return { names: all.map((m) => m.name), present: all.filter((m) => !m.gone).map((m) => m.name), stays: !!l.phase || (s?.role === 'client' && l.role === 'host') };
}
