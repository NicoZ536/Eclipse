/** Grenze zwischen Gruppe (Z1: wer mit wem) und Mission (Z2: die Welt). Jede Seite kennt nur diese Typen. */
import type { CompanionId, DifficultyId, RegionId } from '../../src/contracts/ids';
import type { RoomServerMsg } from '../../src/contracts/net';
import type { Handover, SocialServerMsg, Tint } from '../../src/contracts/social';
import type { Transport } from '../../src/net/transport';
import type { Hero, RoomAccount } from '../rooms/backend';

/** Eine angemeldete Leitung */
export interface Line { readonly account: RoomAccount; readonly t: Transport; send(m: RoomServerMsg | SocialServerMsg): void }
/** Jemand, der in eine Mission geht. `line` null = gerade getrennt */
export interface Traveler { account: RoomAccount; hero: Hero; companion: CompanionId; slot: number; tint: Tint; line: Line | null }

export type Door = 'open' | 'quiet' | 'full' | 'closed';
/** Eine laufende Mission */
export interface Expedition {
  readonly id: string; readonly region: RegionId; readonly difficulty: DifficultyId; readonly door: Door;
  /** Kontokennungen, die in der Welt stehen oder deren Platz noch gilt */ readonly members: readonly string[];
  /** Reiht jemanden ein; er betritt die Welt bei der nächsten Ruhe. false = geht nicht mehr */ join(who: Traveler, /** neben wem er erscheint */ beside: string): boolean; /** Wunsch zurückgenommen */ unjoin(accountId: string): void;
  /** Leitung weg oder wieder da */ lost(accountId: string): void; resume(accountId: string, line: Line): void; leave(accountId: string): void;
}
export interface ExpeditionEvents {
  /** `door`, Mitglieder oder Wartende haben sich geändert */ changed(e: Expedition): void;
  /** Zu Ende und abgerechnet, oder abgestürzt; danach gibt es sie nicht mehr */ ended(e: Expedition): void;
}
export interface Expeditions {
  /** Aufbruch einer Gruppe. Text = warum es nicht geht, für den Spieler */ open(leader: Traveler, others: Traveler[], region: RegionId, difficulty: DifficultyId): Promise<Expedition | string>;
  /** Übernimmt die allein begonnene Mission von `owner` und holt die anderen dazu */ adopt(owner: Traveler, others: Traveler[], h: Handover): Promise<Expedition | string>;
  /** Mission, in der dieses Konto noch einen Platz hat */ of(accountId: string): Expedition | null; readonly count: number; readonly max: number;
}
/** Was die Mission von der Gruppe wissen will, wenn `POST expedition` eintrifft: Zu welchem Ticket gehört wer? null = abgelaufen oder zurückgenommen */
export interface Tickets { take(ticket: string, accountId: string): { owner: Traveler; others: Traveler[] } | null }
