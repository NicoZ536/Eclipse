/** Grenze zwischen Kontenteil (HTTP, Datenbank) und Raumteil. Beide Seiten kennen nur diese Typen. */
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { Config } from './config';
import type { Log } from './log';
import type { Login } from './worker/accounts';
import type { Helper } from './worker/jobs';

export type { Login } from './worker/accounts';
export type { RunShare, RunStart } from './worker/booking';

/** Was der Raumteil erhält. Aus `helper` nutzt er `profile`, `run…`, `rooms…` und `map`. */
export interface RoomDeps { config: Config; log: Log; /** Kennung des ausgelieferten Baus */ build: string; helper: Helper }
/** Was der Raumteil liefert. */
export interface RoomPort {
  /** Verbindung ist geprüft (Pfad, Ursprung, Sitzung); der Raumteil antwortet mit `101` und übernimmt den Socket ganz. */
  upgrade(req: IncomingMessage, socket: Duplex, head: Buffer, who: Login, ip: string): void;
  /** Diese Sitzungen gelten nicht mehr: ihre Verbindungen trennen */ sessionsEnded(sessionIds: number[]): void;
  status(): { open: number; max: number; players: number; /** laufende Expeditionen */ runs: number };
  /** Erneuerung ankündigen oder zurücknehmen: keine neuen Räume und Aufbrüche */ drain(v: boolean): void;
  /** Alles anhalten: Läufe verbuchen, Räume für die nächste Fassung ablegen, Verbindungen schließen. Kommt auch bei Fehlern zurück. */ stop(): Promise<void>;
}
export type CreateRooms = (d: RoomDeps) => Promise<RoomPort> | RoomPort;
