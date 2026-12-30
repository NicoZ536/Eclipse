/** Grenze zwischen Kontenteil (HTTP, Datenbank) und Raumteil. Beide Seiten kennen nur diese Typen. */
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { Config } from './config';
import type { Route } from './http';
import type { Log } from './log';
import type { Login } from './worker/accounts';
import type { Threads } from './threads';
import type { Helper } from './worker/jobs';

export type { Login } from './worker/accounts';
export type { RunShare, RunStart } from './worker/booking';

/** Was der Raumteil erhält. */
export interface RoomDeps { config: Config; log: Log; /** Kennung des ausgelieferten Baus */ build: string; helper: Helper; /** veröffentlichter Inhalt; fehlt = es gibt keinen */ content?: { sumFor(accountId: string): string; room(): void }; /** weitere Fäden für Missionen mit Inhalt */ threads?: Threads }
/** Was der Raumteil liefert. */
export interface RoomPort {
  /** Verbindung ist geprüft (Pfad, Ursprung, Sitzung); der Raumteil antwortet mit `101` und übernimmt den Socket ganz. */
  upgrade(req: IncomingMessage, socket: Duplex, head: Buffer, who: Login, ip: string): void;
  /** Diese Sitzungen gelten nicht mehr: ihre Verbindungen trennen */ sessionsEnded(sessionIds: number[]): void;
  status(): { open: number; max: number; players: number; /** laufende Expeditionen */ runs: number; /** offene Hallen für veröffentlichten Inhalt */ halls?: number };
  /** weitere Wege unter `api/`, etwa die Übergabe einer Mission */ routes?: [string, Route][]; /** Konto gelöscht: aus Listen, Gruppen und der Zuflucht nehmen */ accountGone?(accountId: number): void; /** Schreibverbot geändert (ms, 0 = aufgehoben) */ mute?(accountId: number, until: number): void;
  /** Erneuerung ankündigen oder zurücknehmen: keine neuen gemeinsamen Missionen */ drain(v: boolean): void;
  /** Die Testfassung ist zu Ende oder wechselt: ihre Leitungen trennen, ihre Missionen verbuchen */ endProbe?(sum: string): Promise<void>;
  /** Alles anhalten: Läufe verbuchen, Räume für die nächste Fassung ablegen, Verbindungen schließen. Kommt auch bei Fehlern zurück. */ stop(): Promise<void>;
}
export type CreateRooms = (d: RoomDeps) => Promise<RoomPort> | RoomPort;
