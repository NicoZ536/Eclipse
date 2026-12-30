import type { ApiErrorCode, SaveBrief } from '../src/contracts/net';

/** Fachlicher Fehler mit fertigem Text für den Spieler. Alles andere gilt als `internal` und nennt nach außen keine Einzelheiten. */
export class Fault extends Error {
  constructor(readonly status: number, readonly code: Exclude<ApiErrorCode, 'offline'>, message: string, readonly extra: { retryAfter?: number; server?: SaveBrief } = {}) { super(message); this.name = 'Fault'; }
  body() { return { error: this.code, message: this.message, ...this.extra }; }
}
export const FAULT = {
  request: () => new Fault(400, 'invalid_request', 'Der Server hat diese Anfrage nicht verstanden.'),
  origin: () => new Fault(403, 'bad_origin', 'Diese Anfrage kommt nicht von der Spielseite.'),
  login: () => new Fault(401, 'unauthorized', 'Du bist nicht angemeldet.'),
  credentials: () => new Fault(401, 'wrong_credentials', 'Name und Passwort passen nicht zusammen.'),
  recovery: () => new Fault(401, 'wrong_credentials', 'Name und Code passen nicht zusammen.'),
  taken: () => new Fault(409, 'name_taken', 'Diesen Namen gibt es schon.'),
  name: () => new Fault(400, 'name_invalid', 'Der Name braucht 3 bis 16 Zeichen: Buchstaben, Ziffern, _ und -. Er beginnt mit einem Buchstaben.'),
  weak: (why: string) => new Fault(400, 'password_weak', why),
  closed: () => new Fault(403, 'registration_closed', 'Zurzeit kann man keine neuen Konten anlegen.'),
  full: () => new Fault(403, 'registration_closed', 'Heute lassen sich keine neuen Konten mehr anlegen. Versuche es morgen noch einmal.'),
  nameWait: (retryAfter: number) => new Fault(429, 'too_many_requests', 'Für diesen Namen gab es zu viele Versuche. Warte kurz oder nimm deinen Wiederherstellungscode, der gilt sofort.', { retryAfter }),
  tooMany: (retryAfter: number) => new Fault(429, 'too_many_requests', 'Zu viele Versuche. Warte einen Moment.', { retryAfter }),
  busy: (retryAfter = 5) => new Fault(503, 'busy', 'Der Server ist gerade ausgelastet. Versuche es gleich noch einmal.', { retryAfter }),
  /** Ablehnung mit eigenem Grund, nur für den Entwickler */ says: (message: string, status = 409) => new Fault(status, 'busy', message),
  conflict: (server: SaveBrief | null) => new Fault(409, 'save_conflict', 'Auf einem anderen Gerät wurde weitergespielt.', server ? { server } : {}),
  invalid: () => new Fault(422, 'save_invalid', 'Dieser Spielstand ist unvollständig oder beschädigt.'),
  newer: () => new Fault(422, 'save_newer', 'Dieser Spielstand stammt aus einer neueren Version des Spiels. Lade die Seite neu.'),
  large: () => new Fault(413, 'save_too_large', 'Dieser Spielstand ist zu groß.'),
  inRun: () => new Fault(409, 'character_in_run', 'Dieser Wanderer ist noch auf einer Expedition.'),
  missing: () => new Fault(404, 'not_found', 'Das gibt es hier nicht.'),
} as const;
