/** Die vier Plätze am Feuer und was der Raum gerade braucht. Reine Logik, getestet. */
import { MAX_PLAYERS, type LobbyPlayer, type LobbyState } from '../../../contracts/app';
import type { ClassId, RegionId } from '../../../contracts/ids';
import { ALLY_COLORS, mates, names } from '../../core/party';

/**
 * Zwei Welten: Räume auf dem Spielserver nennen `phase`; dort hängt nichts am Gerät der Raumleitung. Die alte Direktverbindung nennt sie nicht,
 * ihr Raum lebt auf dem Gerät des Einladenden. Wer führt, sagt in beiden allein `lobby.role`.
 */
export type Room = Pick<LobbyState, 'players' | 'role' | 'status' | 'phase' | 'region'>;
const served = (l: Pick<LobbyState, 'phase'>) => !!l.phase;

// ---------------------------------------------------------------- Plätze
export interface Seat { player: LobbyPlayer | null; color: string; own: boolean; /** Verbindung verloren */ gone: boolean }
/** Jeder auf seinem festen Platz; ohne Angabe rückt er in Beitrittsreihenfolge auf, die Raumleitung vorn. Farben wie im Spiel: Gold bin ich, die anderen der Reihe nach. */
export function seatsOf(players: readonly LobbyPlayer[]): Seat[] {
  const at: (LobbyPlayer | null)[] = Array.from({ length: MAX_PLAYERS }, () => null), late: LobbyPlayer[] = [];
  for (const p of players) { const s = p.slot; if (s !== undefined && s >= 0 && s < MAX_PLAYERS && !at[s]) at[s] = p; else late.push(p); }
  for (const p of late.sort((a, b) => Number(b.host) - Number(a.host))) { const i = at.indexOf(null); if (i >= 0) at[i] = p; }
  let ally = 0; return at.map((player) => ({ player, own: !!player?.local, gone: !!player && !player.local && !player.connected, color: !player ? '' : player.local ? 'var(--gold)' : ALLY_COLORS[ally++ % ALLY_COLORS.length]! }));
}
/** Wer im Raum führt, solange er bekannt ist */
export const leaderOf = (l: Pick<LobbyState, 'players'>) => l.players.find((p) => p.host);

export type SeatState = 'lost' | 'away' | 'ready' | 'leads' | 'waits';
/** Zustand eines Platzes. Unterwegs ist, wer in der laufenden Expedition steht; wer auf ihre Rückkehr wartet, sitzt hier. */
export const seatState = (p: LobbyPlayer, l: Pick<LobbyState, 'phase'>): SeatState => (!p.local && !p.connected ? 'lost' : l.phase === 'run' && p.inWorld ? 'away' : p.ready ? 'ready' : p.host ? 'leads' : 'waits');

/** Klassen, die ich nicht wählen kann */
export const takenIn = (l: Pick<LobbyState, 'players' | 'needClass'>): ClassId[] => l.needClass?.taken ?? mates(l).map((p) => p.classId);
/** Ist schon bekannt, wer hier sitzt? Vorher darf nichts über freie Plätze und Klassen behauptet werden. */
export const roomKnown = (l: Pick<LobbyState, 'status'>) => l.status === 'connected' || l.status === 'waiting' || l.status === 'reconnecting';
/** Die eigene Verbindung sucht noch; bei der Direktverbindung fehlt dem Einladenden nur sein Gast. */
export const searching = (l: Pick<LobbyState, 'status' | 'role' | 'phase'>) => l.status === 'reconnecting' && (l.role === 'client' || served(l));
/** Kann noch jemand dazukommen? */
export const roomOpen = (l: Pick<LobbyState, 'players' | 'code' | 'role' | 'status' | 'phase'>) => !!l.role && !!l.code && roomKnown(l) && !searching(l) && l.players.length < MAX_PLAYERS;

// ---------------------------------------------------------------- Zu hören
/** Verbundene je Platz (Klasse) und ob sie bereit sind */
export const crewOf = (players: readonly LobbyPlayer[]) => new Map(players.filter((p) => p.local || p.connected).map((p) => [p.classId, p.ready]));
/** Klang zur Änderung; wer selbst eben erst dazukam oder geht, hört nichts. */
export function crewSound(was: ReadonlyMap<string, boolean>, now: ReadonlyMap<string, boolean>): 'ui_join' | 'ui_leave' | 'ui_ready' | null {
  if (!was.size || !now.size) return null; if (now.size > was.size) return 'ui_join'; if (now.size < was.size) return 'ui_leave'; for (const [k, ready] of now) if (ready && was.get(k) === false) return 'ui_ready'; return null;
}

// ---------------------------------------------------------------- Aufbruch ans Feuer
/** Anwesende Mitspieler; Getrennte zählen nicht, niemand wartet auf sie. */
const here = (l: Pick<LobbyState, 'players'>) => mates(l).filter((p) => p.connected);
export const allReady = (l: Pick<LobbyState, 'players'>) => here(l).length > 0 && l.players.every((p) => p.ready || (!p.local && !p.connected));
/** Bereit melden sich alle außer der Raumleitung; ihr Zeichen ist der Aufbruch selbst. In die offene Zuflucht darf man auch, wenn gerade niemand verbunden ist. */
export const canReady = (l: Room) => (l.phase === 'hub' ? roomKnown(l) && !searching(l) : l.status === 'connected' && here(l).length > 0);
/** Den Wanderer wechselt man nicht, solange eine Expedition läuft; wer noch keinen Platz hat, muss trotzdem wählen. */
export const canSwap = (l: Pick<LobbyState, 'phase' | 'needClass'>) => l.phase !== 'run' || !!l.needClass;
/** Führt der Spielserver diesen Raum? Er allein nennt eine Phase oder weist eine vergebene Klasse zurück. */
export const onRoomServer = (l: Pick<LobbyState, 'phase' | 'needClass'>) => served(l) || !!l.needClass;
/** Darf die Raumleitung ans Feuer gehen? Allein, wenn nur Getrennte fehlen und wenn alle Anwesenden bereit sind; nicht, solange andere unterwegs sind. */
export function canGo(l: Room): boolean {
  if (l.role !== 'host' || !roomKnown(l) || searching(l) || l.phase === 'run') return false;
  return l.phase === 'hub' || !here(l).length || allReady({ players: l.players.filter((p) => !p.host) });
}
/** Platz räumen darf nur die Raumleitung, nie im Lauf und nur, wo Plätze Nummern tragen (die Direktverbindung vergibt keine). */
export const canKick = (l: Room, p: LobbyPlayer) => l.role === 'host' && !p.local && p.slot !== undefined && l.phase !== 'run' && roomKnown(l) && !searching(l);

// ---------------------------------------------------------------- Worte
export const DRAINING = 'Der Server startet gleich neu. Neue Expeditionen sind erst danach möglich.';
/** Meldungen der alten Direktverbindung nennen Dinge, mit denen niemand etwas anfangen kann. */
const TECHNICAL = /Vermittlung|Kopiertext/;
export const plainError = (t: string | null) => (t && TECHNICAL.test(t) ? 'Keine Verbindung zu den anderen. Prüfe deine Internetverbindung und versuche es noch einmal.' : t ?? 'Die Verbindung kam nicht zustande.');
export const plainNote = (t: string | null | undefined) => (t && TECHNICAL.test(t) ? 'Gerade keine Verbindung zu den anderen. Das Spiel versucht es von selbst weiter.' : t ?? null);

/** „Die anderen sind …“: Ortsnamen gebeugt (Namen in src/data/regions.ts) */
export const WHERE: Record<RegionId, string> = { hub: 'in der Zuflucht', woods: 'in den Verlorenen Wäldern', valtheris: 'in den Ruinen von Valtheris', sanctum: 'im Versunkenen Heiligtum', ashlands: 'in den Aschelanden', citadel: 'in der Zitadelle der Eclipse', frostcrown: 'in der Frostkrone', undercity: 'in der Unterstadt von Valtheris' };

/** Zeilen unter dem Raum: wer fehlt und wie es weitergeht. */
export function roomHints(l: Room): string[] {
  if (searching(l)) return ['Das Spiel verbindet dich von selbst wieder. Dein Platz bleibt frei.']; if (!roomKnown(l)) return [];
  const out: string[] = [], me = l.players.find((p) => p.local), gone = mates(l).filter((p) => !p.connected), with_ = here(l), late = with_.filter((p) => !p.ready && !p.host), lead = l.role === 'host';
  // Unterwegs ist niemand mehr verbunden: Die Expedition steht still und endet bald, das sagt eine Zeile für beides
  const afield = mates(l).filter((p) => p.inWorld); if (l.phase === 'run' && !me?.inWorld && afield.length && afield.every((p) => !p.connected)) return [`${names(afield.map((p) => p.name))} ${afield.length > 1 ? 'haben' : 'hat'} unterwegs die Verbindung verloren.`, `${afield.length > 1 ? 'Kommt niemand' : `Kommt ${afield[0]!.name} nicht`} gleich zurück, endet die Expedition und es geht hier weiter.`];
  if (l.phase === 'run' && !me?.inWorld) out.push(`Die anderen sind ${(l.region && WHERE[l.region]) || 'unterwegs'}. Du kommst dazu, sobald sie zurück sind.`);
  if (gone.length) out.push(`${names(gone.map((p) => p.name))} ${gone.length > 1 ? 'haben' : 'hat'} die Verbindung verloren. ${gone.length > 1 ? 'Die Plätze bleiben' : 'Der Platz bleibt'} eine Weile frei.`);
  if (l.phase === 'run') return out;
  if (!with_.length) { if (l.phase === 'hub' && !lead && !me?.ready) out.push('Melde dich bereit, dann kommst du in die Zuflucht.'); if (lead) out.push(gone.length ? 'Du kannst schon vorgehen.' : 'Du kannst schon vorgehen. Andere können später dazukommen.'); return out; }
  if (l.phase === 'hub') { out.push(`Die anderen sitzen schon am Feuer.${lead || me?.ready ? '' : ' Melde dich bereit, dann kommst du dazu.'}`); return out; }
  if (late.length && (lead || me?.ready)) out.push(`Warte auf ${names(late.map((p) => p.name))}.`);
  else if (!lead && me?.ready) { const h = leaderOf(l); if (h?.connected) out.push(`Warte auf ${h.name}.`); }
  else if (!lead) out.push(`${leaderOf(l)?.name ?? 'Die Raumleitung'} führt euch ans Feuer, sobald alle bereit sind.`);
  return out;
}
/** Kennung der Raumleitung, um einen Wechsel zu bemerken; null = noch unbekannt. Ohne feste Plätze (Direktverbindung) wechselt sie nie. */
export const leaderKey = (l: Pick<LobbyState, 'players' | 'code'>) => { const h = leaderOf(l); return h?.slot === undefined ? null : `${l.code}|${h.slot}`; };
/** Hinweis beim Wechsel der Raumleitung. Der erste bekannte Stand und ein anderer Raum sind kein Wechsel. */
export function leaderNote(was: string | null, l: Pick<LobbyState, 'players' | 'code'>): string | null {
  const now = leaderKey(l), h = leaderOf(l); if (!was || !now || !h || was === now || was.split('|')[0] !== l.code) return null; return h.local ? 'Du leitest jetzt den Raum.' : `${h.name} leitet jetzt den Raum.`;
}
/** Rückfrage vor dem Verlassen; allein im Raum braucht es keine. Nachfolger wird nur ein Anwesender, darum schweigt sie, wenn alle anderen getrennt sind. */
export function leaveRoomText(l: Room): string | null {
  const n = mates(l).length; if (!n) return null; const back = 'Mit demselben Code kommst du zurück, solange ein Platz frei ist.'; if (l.role !== 'host') return back;
  const next = here(l); return served(l) ? (next.length ? `${next.length > 1 ? 'Ein anderer' : next[0]!.name} übernimmt die Raumleitung. ${back}` : back) : `Du hast den Raum geöffnet. Wenn du gehst, schließt er sich auch für ${n > 1 ? 'die anderen' : names(mates(l).map((p) => p.name))}.`;
}

/** Von der Leitung gewiesen: Dieser Raum lässt einen nicht mehr ein, ein neuer Versuch wäre vergeblich. */
export const isBarred = (l: Pick<LobbyState, 'status' | 'refusal'>) => l.status === 'failed' && l.refusal === 'barred';

// ---------------------------------------------------------------- Noch einmal
export interface Trace { role: 'host' | 'client'; code: string; /** Raum auf dem Spielserver */ served: boolean }
/** Merkt sich den Raum, solange er eine Rolle nennt; ohne Rolle bleibt der letzte stehen. */
export function traceOf(was: Trace | null, l: Pick<LobbyState, 'role' | 'code' | 'phase'>): Trace | null {
  return l.role ? { role: l.role, code: l.code, served: served(l) || (!!was?.served && !!l.code && was.code === l.code) } : was;
}
/** Wie es nach einem Fehlschlag weitergeht: demselben Code folgen, selbst neu öffnen oder gar nicht. Der Raum auf dem Spielserver besteht auch ohne seine Leitung. */
export const retryWay = (t: Trace | null): 'host' | { join: string } | null => (!t ? null : t.code && (t.served || t.role === 'client') ? { join: t.code } : t.role === 'host' ? 'host' : null);
