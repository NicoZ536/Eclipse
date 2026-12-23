/**
 * Die Gruppe aus Sicht des eigenen Helden: bis zu drei Mitspieler oder, allein, der Begleiter.
 * Gold bleibt immer „ich“. Mitspieler unterscheiden sich doppelt: durch das Zeichen ihrer Klasse (jede gibt es im Raum nur einmal)
 * und durch eine kühle Farbe. Zu zweit ist sie Seelentürkis wie bisher; erst ab dem zweiten Mitspieler kommen Mondblau und Flieder dazu.
 */
import type { LobbyPlayer, LobbyState } from '../../contracts/app';
import type { ClassId } from '../../contracts/ids';
import { LIMITS } from '../../contracts/net';
import type { Actor } from '../../contracts/sim';
import { tintOf } from '../../data/tints';

export const ALLY_COLORS = ['#44e6cf', '#9dbdf0', '#cda4f4'] as const;
export interface Member {
  actor: Actor; /** Zeichen: Klasse bzw. Begleiter-ID */ glyph: string; color: string;
  /** echter Mitspieler (sonst KI-Begleiter) */ human: boolean; /** false = Verbindung verloren */ connected: boolean;
}
type Seats = Pick<LobbyState, 'players'>;
/** Fester Platz eines Mitspielers; ohne Angabe entscheidet die Akteur-ID, die in Beitrittsreihenfolge wächst. */
const seatOf = (lobby: Seats | null, a: Actor) => lobby?.players.find((p) => p.classId === a.defId && !p.local);
const rankOf = (lobby: Seats, p: LobbyPlayer) => p.slot ?? lobby.players.indexOf(p);
/** Farbe eines Platzes: seine Stelle unter den Mitspielern, auch derer ohne Figur in der Welt. So tragen Lobby und Spiel dieselben Farben. */
export function seatColor(lobby: Seats, p: LobbyPlayer): string { const r = rankOf(lobby, p); let i = 0; for (const o of lobby.players) if (!o.local && o !== p && rankOf(lobby, o) < r) i++; return ALLY_COLORS[i % ALLY_COLORS.length]!; }

/** Schreibt die Gruppe in `out` (wird wiederverwendet, kein Müll je Bild). Menschen nach Platz; der Begleiter nur, wenn sonst niemand da ist. */
export function readParty(actors: readonly Actor[], ownId: number, lobby: Seats | null, out: Member[] = []): Member[] {
  let n = 0; const put = (a: Actor, human: boolean, connected: boolean) => {
    const m = out[n] ?? (out[n] = { actor: a, glyph: '', color: '', human, connected }); m.actor = a; m.glyph = a.defId; m.human = human; m.connected = connected; n++;
  };
  for (const a of actors) if (a.kind === 'player' && a.id !== ownId) put(a, true, seatOf(lobby, a)?.connected ?? true);
  if (!n) for (const a of actors) if (a.kind === 'companion') { put(a, false, true); break; }
  out.length = n; if (n > 1) { const rank = (m: Member) => seatOf(lobby, m.actor)?.slot ?? 100 + m.actor.id; out.sort((x, y) => rank(x) - rank(y)); }
  const known = !!lobby && out.every((m) => m.human && seatOf(lobby, m.actor)); // kennt der Raum einen nicht, zählt für alle die Reihenfolge
  for (let i = 0; i < n; i++) out[i]!.color = known ? seatColor(lobby, seatOf(lobby, out[i]!.actor)!) : ALLY_COLORS[i % ALLY_COLORS.length]!;
  for (const m of out) { const t = tintOf(m.actor.defId, m.actor.tint); if (t) m.color = t.badge; } // gleiche Klasse: Das Zeichen ist dasselbe, also trägt die Anzeige die Farbe der Figur
  return out;
}
/** Plätze ohne Figur in der laufenden Welt. Fehlt die Angabe, wird nichts behauptet. */
export const awaySeats = (lobby: Seats | null, party: readonly Member[]) => (lobby?.players ?? []).filter((p) => !p.local && p.inWorld === false && !party.some((m) => m.human && m.actor.defId === p.classId));

/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der gewählte, sonst der erste lebende Mitspieler. Dieselbe Regel wie `viewActor` in render/stage.ts. */
export function watchedActor(actors: readonly Actor[], ownId: number, pick: number | null = null): Actor | undefined {
  let me: Actor | undefined, first: Actor | undefined, chosen: Actor | undefined; for (const a of actors) { if (a.id === ownId) me = a; else if (a.kind === 'player' && !a.dead) { first ??= a; if (a.id === pick) chosen = a; } }
  return me && !me.dead ? me : chosen ?? first ?? me;
}

/** Hier hören wir den Raum nicht: Was derweil geschah, hat niemand gemessen. */
const DEAF: readonly (LobbyState['status'] | undefined)[] = ['offline', 'opening', 'connecting', 'reconnecting', 'failed'];
/** Seit wann fehlt wer? Der Raum nennt keine Zeit, darum zählt nur ein miterlebter Abbruch; Anzeigen sagen „noch etwa“. Wer beim ersten Blick schon fehlt, bekommt keine Zeit. */
export class AbsenceClock {
  /** NaN = fehlt, seit wann ist unbekannt */ private since = new Map<string, number>(); private here = new Set<string>(); private room = '';
  /** Bei jeder Änderung des Raums; `now` in Sekunden. Vergisst Wiedergekehrte, Gegangene und fremde Räume. */
  watch(l: Pick<LobbyState, 'players' | 'code'> & Partial<Pick<LobbyState, 'status'>>, now: number) {
    if (l.code !== this.room) { this.room = l.code; this.since.clear(); this.here.clear(); }
    if (DEAF.includes(l.status)) return this.here.clear();
    for (const m of [this.since, this.here]) for (const id of m.keys()) if (!l.players.some((p) => p.classId === id)) m.delete(id);
    for (const { classId, local, connected } of l.players) { if (local) continue; if (connected) { this.here.add(classId); this.since.delete(classId); } else if (!this.since.has(classId)) { this.since.set(classId, this.here.has(classId) ? now : NaN); this.here.delete(classId); } }
  }
  /** Restzeit in Sekunden, bis der Platz verfällt; 0 = unbekannt. Ohne `phase` (Direktverbindung) gilt keine Frist. */
  left(l: Pick<LobbyState, 'phase'>, classId: string, now: number): number { const t = this.since.get(classId); return t === undefined || Number.isNaN(t) || !l.phase ? 0 : Math.max(0, (l.phase === 'run' ? LIMITS.rejoinRun : LIMITS.rejoinHub) - (now - t)); }
}
/** Eine Uhr für alle Ansichten: Die Spielanzeige entsteht mit jeder Welt neu, der Abbruch bleibt derselbe. */
export const absence = new AbsenceClock();
/** „3 min“, „40 s“ */
export const roughly = (sec: number) => (sec >= 90 ? `${Math.round(sec / 60)}\u00a0min` : `${Math.max(10, Math.ceil(sec / 10) * 10)}\u00a0s`);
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
