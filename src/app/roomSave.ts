import type { AccountResult } from '../contracts/app';
import type { RunReceipt } from '../contracts/net';
import type { Handover } from '../contracts/social';

/** Was das Zusammenspiel vom Konto braucht: Der Server rechnet Charaktere und Beute aus dem gespeicherten Stand. `Account` erfüllt das. */
export interface RoomSave {
  /** Der Server kennt danach den Stand dieses Geräts, `rev` ist seine Fassung. Überschreibt nie einen fremden Stand. */ ready(): Promise<AccountResult<{ rev: number }>>;
  /** Stand mit einer Abrechnung übernehmen; `save_conflict`, wenn hier inzwischen weitergespielt wurde */ adoptBooked(r: RunReceipt): Promise<AccountResult>;
  /** Übernimmt still, was der Server inzwischen an diesem Stand geändert hat: Fassung `rev` oder, wenn sie unbekannt ist, seine neueste */ catchUp(rev?: number): Promise<AccountResult>;
  /** Abrechnungen, die noch niemand gesehen hat */ unseenRuns(): Promise<RunReceipt[]>; seenRuns(runIds: string[]): Promise<void>;
  /** Spielt mit anderen: Änderungen gehen rascher hinüber */ setRoom(v: boolean): void;
  /** öffentliche Kennung des angemeldeten Kontos; null = Gast */ readonly id?: string | null;
  /** Übergibt eine allein begonnene Mission. `offline` heißt: Der Ausgang ist offen. */ handOver?(h: Handover): Promise<AccountResult<{ runId: string }>>; /** Hat der Server die Mission mit diesem Ticket übernommen? null = nicht zu erfahren */ knows?(ticket: string, /** `OpenRun.id` */ run: string): Promise<boolean | null>;
  /** Warum der Dienst keine Verbindung annimmt */ check(): Promise<'ok' | 'unauthorized' | 'offline'>;
}
