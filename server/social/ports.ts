/** Grenze zwischen Gruppe (Z1: wer mit wem) und Mission (Z2: die Welt). Jede Seite kennt nur diese Typen. */
import type { CompanionId, DifficultyId, RegionId } from '../../src/contracts/ids';
import type { RoomClientMsg, RoomServerMsg } from '../../src/contracts/net';
import type { Handover, SocialServerMsg, Tint } from '../../src/contracts/social';
import type { Transport } from '../../src/net/transport';
import type { Hero, RoomAccount, RoomBackend } from '../rooms/backend';
import type { Route } from '../http';

/** Eine angemeldete Leitung */
export interface Line { readonly account: RoomAccount; readonly t: Transport; /** Kennung der Fassung, mit der sein Browser spielt */ readonly pack?: string; send(m: RoomServerMsg | SocialServerMsg): void }
/** Jemand, der in eine Mission geht. `line` null = gerade getrennt */
export interface Traveler { account: RoomAccount; hero: Hero; companion: CompanionId; slot: number; tint: Tint; line: Line | null }

export type Door = 'open' | 'quiet' | 'full' | 'closed';
/** Eine laufende Mission */
export interface Expedition {
  readonly id: string; /** Fassung, mit der sie läuft; fehlt ohne veröffentlichten Inhalt */ readonly pack?: string; readonly region: RegionId; readonly difficulty: DifficultyId; /** Kennung des Auftrags */ readonly quest?: string; readonly door: Door;
  /** Kontokennungen, die in der Welt stehen oder deren Platz noch gilt */ readonly members: readonly string[]; /** Hat seine Karte gebaut und steht in der Welt */ inside?(accountId: string): boolean;
  /** Reiht jemanden ein; er betritt die Welt bei der nächsten Ruhe. false = geht nicht mehr */ join(who: Traveler, /** neben wem er erscheint */ beside: string): boolean; /** Wunsch zurückgenommen */ unjoin(accountId: string): void;
  /** Leitung weg oder wieder da */ lost(accountId: string): void; resume(accountId: string, line: Line): void; leave(accountId: string): void;
  /** Nachricht aus der Welt. Takt, Länge und `t` hat die Leitung geprüft, die übrigen Felder sind roh. `pong` schickt die Leitung selbst; `ping` kommt wegen `seen`. */ text(accountId: string, m: MissionMsg): void;
  /** Sein Gerät zeigt diesen Film; null = keinen mehr. Eingespielte Skripte lassen die Welt so lange ruhen. */ film?(accountId: string, name: string | null): void;
  /** Eingabepaket, in Länge und Takt geprüft */ input(accountId: string, data: Uint8Array): void;
  /** Neuer Stand oder anderer Charakter, frisch aus dem Konto gelesen; auch von jemandem, der noch wartet (`tint`: sein neuer Farbsatz) */ hero(accountId: string, hero: Hero, companion: CompanionId, tint?: Tint): void;
}
/** Was die Leitung ungelesen an die Mission weitergibt. `wear` ist schon gedrosselt, `leave` beendet den Platz sofort. */
export type MissionMsg = Extract<RoomClientMsg, { t: 'entered' | 'cmd' | 'ping' | 'wear' | 'leave' | 'abandon' }>;
export interface ExpeditionEvents {
  /** `door`, Mitglieder oder Wartende haben sich geändert */ changed(e: Expedition): void;
  /** Wer wartete, kommt nicht mehr hinein und weiß es schon */ turned?(e: Expedition, accountIds: string[]): void;
  /** Zu Ende und abgerechnet, oder abgestürzt; danach gibt es sie nicht mehr */ ended(e: Expedition): void;
}
export interface Expeditions {
  /** Aufbruch einer Gruppe. Text = warum es nicht geht, für den Spieler */ open(leader: Traveler, others: Traveler[], region: RegionId, difficulty: DifficultyId, quest?: string): Promise<Expedition | string>;
  /** Übernimmt die allein begonnene Mission von `owner` und holt die anderen dazu */ adopt(owner: Traveler, others: Traveler[], h: Handover): Promise<Expedition | string>;
  /** Mission, in der dieses Konto noch einen Platz hat */ of(accountId: string): Expedition | null; readonly count: number; readonly max: number; /** offene Hallen für veröffentlichten Inhalt */ readonly extra?: number;
  /** Takt der Leitung: ein Schritt aller Welten (60/s); false = keine lief */ step(): boolean; /** Der Dienst kam nicht nach, so viele Schritte entfallen für alle Welten */ late?(steps: number): void;
  /** Fristen, Abrechnung, Zwischenstände, alle 250 ms. `every`: Schnappschuss nur jeden so vielten Schritt (Überlast) */ care(every: number): void;
  /** Diese Fassung gibt es nicht mehr: ihre Missionen verbuchen und enden lassen */ end?(sum: string): Promise<void>;
  /** Der Dienst hält an: laufende Missionen als „getrennt“ verbuchen; löst sich auf, wenn alles geschrieben ist */ halt(): Promise<void>;
}
/** Was die Mission von der Gruppe wissen will, wenn `POST expedition` eintrifft: Zu welchem Ticket gehört wer? null = abgelaufen oder zurückgenommen */
export interface Tickets { take(ticket: string, accountId: string): { owner: Traveler; others: Traveler[] } | null;
  /** Die Übernahme ist gescheitert, die Welt läuft im Browser weiter: Das Ticket ist verbraucht, der Wunsch der anderen bleibt, der Browser bekommt ein neues. */ failed(ticket: string): void }
/** Was die Mission vom Dienst bekommt */
export interface ExpeditionEnv { backend: RoomBackend; events: ExpeditionEvents; max: number; now(): number; log(text: string, e?: unknown): void; /** Der Dienst erneuert sich gleich: nichts Neues beginnen */ readonly draining: boolean }
/** Der Missionsteil, wie ihn server/rooms/index.ts einsetzt */
export interface Missions { create(env: ExpeditionEnv): Expeditions; /** `POST expedition`, `GET expedition` */ routes(tickets: Tickets, expeditions: Expeditions): [string, Route][] }
