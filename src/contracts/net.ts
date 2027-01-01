/** Vertrag zwischen Browser und Spielserver: Konto-API, Raumnachrichten, Grenzen. Beschreibung in docs/SERVER.md. */
import type { ClassId, CompanionId, DifficultyId, RegionId, EquipSlot } from './ids';
import type { RunDeed, RunSummary } from './meta';
import type { MapSpec, GameCommand, RunPlayerLoot } from './sim';
import type { HostMsg, RunBrief } from '../net/protocol';
import type { Handover, HandoverReply } from './social';

/** Fassung der Nachrichten; 3 = Spielserver statt Direktverbindung, 4 = eine Leitung für Freunde, Gruppe, Zuflucht, Chat und Mission (contracts/social.ts) */ export const ROOM_PROTOCOL = 4;
/** Pfade relativ zur Spielseite: Das Spiel liegt in einem Unterverzeichnis einer anderen Webseite */ export const API_BASE = 'api/', SOCKET_PATH = 'api/raum';

/** Grenzen, die Seite und Dienst gleich kennen müssen. Zeiten in Sekunden. */
export const LIMITS = {
  nameMin: 3, nameMax: 16, passwordMin: 8, passwordMax: 128,
  /** Hülle des Spielstands, entpackt, in Bytes */ saveBytes: 1_000_000,
  codeLength: 6, /** Platz in Zuflucht und Lobby */ rejoinHub: 120, /** Platz in einer laufenden Expedition */ rejoinRun: 180, /** dasselbe, solange dort nur noch Getrennte stehen und jemand im Raum auf sie wartet */ rejoinWaited: 45, /** so lange bleibt die Leitung in Zuflucht und Expedition bei einem Getrennten; dann führt ein Anwesender, der Platz bleibt frei */ leaderAway: 20,
  /** Raum ohne Anwesende und ohne laufende Expedition: Wer den Link verschickt, sitzt oft minutenlang im Messenger */ emptyRoom: 1800,
  /** ohne Eingabe aller Spieler endet der Lauf wie bei einer Trennung */ idleRun: 1200,
  /** geordnete Nachricht vom Browser, Bytes */ textBytes: 8192, /** Eingabepaket, Bytes */ inputBytes: 1024, /** geordnete Nachrichten je Sekunde */ textRate: 30, /** Eingabepakete je Sekunde, im Mittel */ inputRate: 60,
  /** Lebenszeichen des Dienstes; Webserver trennen stille Verbindungen nach rund 60 s */ heartbeat: 20, /** Stille, ab der ein Spieler als abwesend gilt; meldet er sich wieder, geht es auf derselben Verbindung weiter */ silence: 8, /** dasselbe ohne Welt: Dort zählt auch die Antwort des Browsers auf `heartbeat`, denn verdeckte Reiter weckt er nur einmal je Minute */ silenceLobby: 45, /** Stille, nach der die Verbindung geschlossen wird */ dead: 60,
} as const;
/** Erlaubte Kontonamen. Verglichen wird ohne Groß/Klein-Unterschied, ß zählt als ss. */
export const NAME_PATTERN = /^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß0-9_-]{2,15}$/;

// ---------------------------------------------------------------- Konto-API (JSON über HTTPS)
export type ApiErrorCode =
  | 'invalid_request' | 'bad_origin' | 'unauthorized' | 'wrong_credentials' | 'name_taken' | 'name_invalid' | 'password_weak' | 'registration_closed'
  | 'too_many_requests' | 'busy' | 'save_conflict' | 'save_invalid' | 'save_newer' | 'save_too_large' | 'character_in_run' | 'not_found' | 'internal'
  /** nur im Browser: Server nicht erreichbar */ | 'offline';
export interface ApiError { error: ApiErrorCode; /** fertiger Text für den Spieler */ message: string; /** Sekunden bis zum nächsten Versuch */ retryAfter?: number; /** bei save_conflict: der Stand, der auf dem Server liegt */ server?: SaveBrief }

/** Kurzfassung eines Spielstands für Auswahl und Listen */
export interface SaveBrief {
  /** Serverfassung; null = nur auf diesem Gerät */ rev: number | null; savedAt: number; /** z. B. „iPhone, Safari“; null = unbekannt */ device: string | null;
  characters: { name: string; classId: ClassId; level: number }[]; /** Sekunden über alle Charaktere */ playTime: number; /** freigeschaltete Regionen */ regions: number;
}
export type SaveSource = 'client' | 'adopt' | 'resolve' | 'run' | 'restore' | 'conflict';
export interface SaveVersion extends SaveBrief { rev: number; source: SaveSource; /** aktuelle Fassung */ current: boolean }

export interface ServerInfo { ok: true; /** Kennung des ausgelieferten Baus */ build: string; protocol: number; saveVersion: number; registration: boolean; /** wartet auf das Ende laufender Expeditionen, um sich zu erneuern */ draining: boolean; rooms: { open: number; max: number } }
export interface AccountInfo { /** Entwicklerkonto: Der Debugging-Modus steht offen */ dev?: true; /** öffentliche Kennung, trennt die lokale Ablage je Konto */ id: string; name: string; createdAt: number; /** 0 = noch kein Stand */ saveRev: number; save: SaveBrief | null; /** noch nicht gezeigte Abrechnungen */ unseenRuns: number; /** Kennzeichen der Datenbank: Hat es gewechselt, wurde eine Sicherung zurückgespielt, und was dieses Gerät über den Server weiß, gilt nicht mehr */ line?: string }
export interface DeviceInfo { id: string; label: string; createdAt: number; lastSeen: number; current: boolean }
export interface RunReceipt { runId: string; endedAt: number; characterId: string; /** Fassung, in der der Lauf verbucht ist */ rev: number; summary: RunSummary }

/** Alle Endpunkte: Methode und Pfad → Eingabe und Antwort. `void` als Antwort bedeutet 204. */
/** Eine Gruppe in der Bestenliste: Von den Spielern gehen nur die Namen hinaus */
export interface LadderRow { place: number; names: string[]; height: number; seconds: number; /** Der Fragende war dabei */ own: boolean }
export interface ApiRoutes {
  'GET status': { in: void; out: ServerInfo };
  'GET account': { in: void; out: AccountInfo };
  'POST register': { in: { name: string; password: string }; out: { account: AccountInfo; recoveryCode: string } };
  'POST login': { in: { name: string; password: string }; out: { account: AccountInfo } };
  'POST recover': { in: { name: string; code: string; password: string }; out: { account: AccountInfo; recoveryCode: string } };
  'POST logout': { in: void; out: void };
  /** alle anderen Geräte */ 'POST logout-all': { in: void; out: { ended: number } };
  'POST password': { in: { current: string; next: string }; out: void };
  'POST recovery-code': { in: { password: string }; out: { recoveryCode: string } };
  'POST delete-account': { in: { password: string }; out: void };
  'GET devices': { in: void; out: DeviceInfo[] };
  /** Antwort: Hülle als Text, Fassung im Kopf ETag */ 'GET save': { in: { rev?: number }; out: string };
  /** Rumpf: Hülle als Text (gzip erlaubt); Basisfassung im Kopf If-Match, 0 = noch keine; Grund im Kopf X-Save-Reason */ 'PUT save': { in: { base: number; reason: 'client' | 'adopt' | 'resolve'; envelope: string }; out: { rev: number } };
  /** Bewahrt den unterlegenen Stand eines Konflikts auf, ohne den aktuellen zu ändern */ 'POST save/keep': { in: { envelope: string }; out: { rev: number } };
  'GET saves': { in: void; out: SaveVersion[] };
  /** `account`: öffentliche Kennung des erwarteten Kontos; ein anderes Fenster kann sich inzwischen anders angemeldet haben */ 'POST saves/restore': { in: { rev: number; base: number; account?: string }; out: { rev: number } };
  'GET runs/unseen': { in: void; out: RunReceipt[] };
  /** Bestenliste der Kette des Tages, `day` als 2026-12-24 */ 'GET ladder': { in: { day: string }; out: LadderRow[] };
  'POST runs/seen': { in: { runIds: string[] }; out: void };
  /** Übergabe einer allein begonnenen Mission, siehe docs/ZUSAMMENSPIEL.md */ 'POST expedition': { in: Handover; out: HandoverReply };
  /** Kennt der Server diese Übergabe? Dann gilt seine Abrechnung. Aufruf: `expedition?ticket=…&run=…` */ 'GET expedition': { in: { ticket: string; /** `OpenRun.id`: Danach sucht der Server, Tickets überleben keinen Neustart */ run: string }; out: { known: boolean; runId?: string } };
}

/** Ergebnis eines Mehrspielerlaufs für einen Spieler, wie es verbucht wird. lost = getrennt: Alles Gefundene bleibt, kein Siegbonus, keine Niederlage */
export interface RunResult { phase: 'victory' | 'failed' | 'lost'; run: RunBrief; loot: RunPlayerLoot; /** Geschichts-Flags aus diesem Lauf */ story: string[]; /** Taten aller, die mit aufgebrochen sind, aus Sicht dieses Spielers; fehlt, wer allein war */ party?: RunDeed[] }

// ---------------------------------------------------------------- Raum (WebSocket: Text = geordnet, Binär = Eingaben und Schnappschüsse)
export type RoomPhase = 'lobby' | 'hub' | 'run';
export interface RoomSeat {
  /** 0–3, bestimmt Farbe und Reihenfolge; bleibt fest, auch wenn die Leitung wechselt */ slot: number; /** Kontoname */ account: string; /** Name des Charakters */ name: string; classId: ClassId; level: number;
  ready: boolean; online: boolean; /** steht in der laufenden Welt; false im Lauf = wartet auf die Rückkehr */ inWorld: boolean;
}
export interface RoomState { code: string; phase: RoomPhase; /** Platz der Raumleitung */ leader: number; /** eigener Platz */ you: number; seats: RoomSeat[]; region: RegionId | null; difficulty: DifficultyId | null; /** Aufbruch gesperrt, der Server erneuert sich gleich */ draining: boolean }
export type RoomErrorCode =
  | 'outdated' | 'unauthorized' | 'no_room' | 'room_full' | 'class_taken' | 'server_full' | 'draining' | 'not_leader' | 'not_ready' | 'locked_region' | 'no_save' | 'no_character' | 'in_run' | 'too_fast' | 'internal' /** von der Leitung aus diesem Raum gewiesen */ | 'barred';
/** Warum ein Platz endete: selbst gegangen, von der Leitung entfernt, anderes Fenster, Frist verstrichen, Dienst angehalten */
export type LeaveReason = 'left' | 'removed' | 'replaced' | 'timeout' | 'stopped';

export type RoomClientMsg =
  | { t: 'hello'; v: number; build: string; /** Kennung des eingespielten Inhalts (src/pack), fehlt ohne */ pack?: string }
  | { t: 'open'; characterId: string; companion: CompanionId } | { t: 'join'; code: string; characterId: string; companion: CompanionId }
  /** Charakter gewechselt oder verändert: Der Server rechnet die Werte aus der gespeicherten Fassung `rev` neu */ | { t: 'hero'; characterId: string; companion: CompanionId; rev: number }
  | { t: 'ready'; v: boolean }
  /** Einen Fund der laufenden Expedition anlegen. `rev`: Fassung, auf der das geschieht; der Server prüft Fund und Besitz und antwortet mit `worn` */ | { t: 'wear'; uid: string; slot?: EquipSlot; rev: number }
  /** Leitung: alle in die Zuflucht */ | { t: 'hub' } /** Leitung: Aufbruch */ | { t: 'start'; region: RegionId; difficulty: DifficultyId; /** Auftrag aus dem Kapitel der Leitung */ quest?: string } /** Leitung: hat am Portal dieses Ziel gewählt, noch kein Aufbruch */ | { t: 'aim'; region: RegionId } /** Leitung: Expedition abbrechen */ | { t: 'abandon' } /** Leitung */ | { t: 'kick'; slot: number }
  | { t: 'entered'; session: number } | { t: 'cmd'; c: Exclude<GameCommand, { cmd: 'setup' | 'abandon' }> } | { t: 'ping'; at: number; /** Schritt des neuesten Schnappschusses, siehe encodeInputs */ seen?: number } | { t: 'leave' };
export type RoomServerMsg =
  | { t: 'welcome'; build: string; accountId: string; draining: boolean; /** Dieses Konto hat noch einen Platz; der Raumzustand folgt */ seated: boolean; /** Uhr des Servers (ms): Danach laufen die Fristen aller `until` */ now?: number } | { t: 'room'; room: RoomState }
  /** Eine Anfrage wurde abgelehnt; `taken` bei class_taken */ | { t: 'refuse'; code: RoomErrorCode; message: string; taken?: ClassId[] }
  | { t: 'left'; reason: LeaveReason; message: string }
  /** Weltstand unverändert wie bisher zwischen Host und Gast */ | Extract<HostMsg, { t: 'start' | 'tick' | 'end' | 'pong' }>
  /** Der Server hat den Lauf verbucht: diese Fassung laden, bevor wieder gespeichert wird */ | { t: 'booked'; receipt: RunReceipt }
  /** Antwort auf `wear`. ok: angelegt und als Fassung `rev` gesichert · stale: Der Server kennt eine andere Fassung, erst abgleichen */ | { t: 'worn'; uid: string; ok: boolean; rev?: number; stale?: boolean; message?: string }
  | { t: 'notice'; text: string; tone: 'info' | 'good' | 'bad' } | { t: 'draining'; v: boolean } | /** Durch den Gang geht es doch nicht: jetzt die Auswertung zeigen */ { t: 'stay' }
  /** Dorthin geht es wohl gleich: Der Browser lädt schon, was der erste Kampf braucht. Ohne Folgen für das Spiel. */ | { t: 'aim'; region: RegionId; /** genau diese Karte, sobald sie feststeht: Der Browser baut sie samt Requisiten schon vor */ spec?: MapSpec };
