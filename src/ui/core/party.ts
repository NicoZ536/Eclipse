/**
 * Die Gruppe aus Sicht des eigenen Helden: bis zu drei Mitspieler oder, allein, der Begleiter.
 * Gold bleibt immer „ich“. Mitspieler unterscheiden sich doppelt: durch das Zeichen ihrer Klasse (jede gibt es im Raum nur einmal)
 * und durch eine kühle Farbe. Zu zweit ist sie Seelentürkis wie bisher; erst ab dem zweiten Mitspieler kommen Mondblau und Flieder dazu.
 */
import type { LobbyState } from '../../contracts/app';
import type { ClassId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';

export const ALLY_COLORS = ['#44e6cf', '#9dbdf0', '#cda4f4'] as const;
export interface Member {
  actor: Actor; /** Zeichen: Klasse bzw. Begleiter-ID */ glyph: string; color: string;
  /** echter Mitspieler (sonst KI-Begleiter) */ human: boolean; /** false = Verbindung verloren */ connected: boolean;
}
type Seats = Pick<LobbyState, 'players'>;
/** Fester Platz eines Mitspielers; ohne Angabe entscheidet die Akteur-ID, die in Beitrittsreihenfolge wächst. */
const seatOf = (lobby: Seats | null, a: Actor) => lobby?.players.find((p) => p.classId === a.defId && !p.local);

/** Schreibt die Gruppe in `out` (wird wiederverwendet, kein Müll je Bild). Menschen nach Platz; der Begleiter nur, wenn sonst niemand da ist. */
export function readParty(actors: readonly Actor[], ownId: number, lobby: Seats | null, out: Member[] = []): Member[] {
  let n = 0; const put = (a: Actor, human: boolean, connected: boolean) => {
    const m = out[n] ?? (out[n] = { actor: a, glyph: '', color: '', human, connected }); m.actor = a; m.glyph = a.defId; m.human = human; m.connected = connected; n++;
  };
  for (const a of actors) if (a.kind === 'player' && a.id !== ownId) put(a, true, seatOf(lobby, a)?.connected ?? true);
  if (!n) for (const a of actors) if (a.kind === 'companion') { put(a, false, true); break; }
  out.length = n; if (n > 1) { const rank = (m: Member) => seatOf(lobby, m.actor)?.slot ?? 100 + m.actor.id; out.sort((x, y) => rank(x) - rank(y)); }
  for (let i = 0; i < n; i++) out[i]!.color = ALLY_COLORS[i % ALLY_COLORS.length]!;
  return out;
}
export const memberOf = (party: readonly Member[], id: number) => party.find((m) => m.actor.id === id);
/** Nächster Gefallener, dem geholfen werden kann. */
export function nearestFallen(party: readonly Member[], x: number, z: number, reach = Infinity): Member | null {
  let best: Member | null = null, bd = reach; for (const m of party) { if (!m.actor.downed || m.actor.dead) continue; const d = Math.hypot(m.actor.x - x, m.actor.z - z); if (d < bd) { bd = d; best = m; } } return best;
}
/** Mitspieler in der Lobby (ohne mich). */
export const mates = (lobby: Seats) => lobby.players.filter((p) => !p.local);
/** „Nyx“, „Nyx und Elowen“, „Nyx, Elowen und Morwen“ */
export const names = (list: readonly string[]) => (list.length < 2 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} und ${list[list.length - 1]}`);
/** Klassen, die im Raum noch frei sind */
export const freeClasses = (all: readonly ClassId[], taken: readonly ClassId[]) => all.filter((c) => !taken.includes(c));
