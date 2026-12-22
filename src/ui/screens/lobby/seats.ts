/** Die vier Plätze am Feuer und was der Raum gerade braucht. Reine Logik, getestet. */
import { MAX_PLAYERS, type LobbyPlayer, type LobbyState } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import { ALLY_COLORS, mates, names } from '../../core/party';

export interface Seat { player: LobbyPlayer | null; color: string; own: boolean; /** Verbindung verloren */ gone: boolean }
type Room = Pick<LobbyState, 'players' | 'role' | 'status'>;

/** Jeder auf seinem festen Platz; ohne Angabe rückt er in Beitrittsreihenfolge auf, der Gastgeber vorn. Farben wie im Spiel: Gold bin ich, die anderen der Reihe nach. */
export function seatsOf(players: readonly LobbyPlayer[]): Seat[] {
  const at: (LobbyPlayer | null)[] = Array.from({ length: MAX_PLAYERS }, () => null), late: LobbyPlayer[] = [];
  for (const p of players) { const s = p.slot; if (s !== undefined && s >= 0 && s < MAX_PLAYERS && !at[s]) at[s] = p; else late.push(p); }
  for (const p of late.sort((a, b) => Number(b.host) - Number(a.host))) { const i = at.indexOf(null); if (i >= 0) at[i] = p; }
  let ally = 0; return at.map((player) => ({ player, own: !!player?.local, gone: !!player && !player.local && !player.connected, color: !player ? '' : player.local ? 'var(--gold)' : ALLY_COLORS[ally++ % ALLY_COLORS.length]! }));
}
/** Klassen, die ich nicht wählen kann */
export const takenIn = (l: Pick<LobbyState, 'players' | 'needClass'>): ClassId[] => l.needClass?.taken ?? mates(l).map((p) => p.classId);
/** Kann noch jemand dazukommen? */
export const roomOpen = (l: Pick<LobbyState, 'players' | 'code' | 'role' | 'status'>) => !!l.role && !!l.code && (l.status === 'waiting' || l.status === 'connected' || (l.status === 'reconnecting' && l.role === 'host')) && l.players.length < MAX_PLAYERS;
/** Anwesende Mitspieler; Getrennte zählen nicht, niemand wartet auf sie. */
const here = (l: Room) => mates(l).filter((p) => p.connected);
export const allReady = (l: Room) => here(l).length > 0 && l.players.every((p) => p.ready || (!p.local && !p.connected));
export const canReady = (l: Room) => l.status === 'connected' && here(l).length > 0;

/** Zeilen unter dem Raum: wer fehlt und wie es weitergeht. */
export function roomHints(l: Room): string[] {
  const out: string[] = [], me = l.players.find((p) => p.local), gone = mates(l).filter((p) => !p.connected), with_ = here(l), late = with_.filter((p) => !p.ready);
  if (l.status === 'reconnecting' && l.role === 'client') return ['Das Spiel findet von selbst zurück. Dein Platz bleibt eine Weile frei.'];
  if (gone.length) out.push(`${names(gone.map((p) => p.name))} ${gone.length > 1 ? 'haben' : 'hat'} die Verbindung verloren. ${gone.length > 1 ? 'Die Plätze bleiben' : 'Der Platz bleibt'} eine Weile frei.`);
  if (l.status !== 'connected' && l.status !== 'waiting') return out;
  if (!with_.length) { if (l.role === 'host' && !gone.length) out.push('Teile die Einladung. Du kannst auch vorgehen: Wer später kommt, stößt zu dir.'); return out; }
  if (allReady(l)) { if (l.role === 'client') out.push('Gleich sitzt ihr am Feuer deines Gastgebers.'); return out; }
  out.push(me?.ready ? `Warte auf ${names(late.map((p) => p.name))}. Dann geht es von selbst weiter.` : with_.length > 1 ? 'Sind alle bereit, geht es von selbst weiter.' : 'Seid ihr beide bereit, geht es von selbst weiter.');
  return out;
}
/** Rückfrage vor dem Verlassen; allein im Raum braucht es keine. */
export function leaveRoomText(l: Room): string | null {
  const n = mates(l).length; if (!n) return null;
  return l.role === 'host' ? `Du hast dieses Feuer entfacht. Gehst du, schließt sich der Raum auch für ${n > 1 ? 'die anderen' : names(mates(l).map((p) => p.name))}.` : 'Mit demselben Code findest du zurück, solange ein Platz frei ist.';
}
