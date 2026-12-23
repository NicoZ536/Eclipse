/** Filmszenen in der Spiel-Engine. Bauplan: docs/ANFANG.md */
import type { ClassId } from './ids';
import type { FigureLook } from './sim';

/** kette: Anfangsfilm · laterne: Rettung am Ende der ersten Mission */
export type FilmId = 'kette' | 'laterne';
/** Wer in der Szene mitspielt: so, wie der Spieler ihn erstellt hat */
export interface FilmCast { hero: { classId: ClassId; look: FigureLook }; mate: { defId: string; look: FigureLook } | null }
/** done: bis zum Ende gesehen · skipped: übersprungen · failed: ließ sich nicht zeigen, es geht ohne ihn weiter */
export type FilmEnd = 'done' | 'skipped' | 'failed';
export interface FilmPlay {
  /** Was danach kommt, ist bereit. Bis dahin hält die letzte Einstellung in ruhiger Bewegung; fehlt = sofort bereit */ next?: Promise<unknown>;
  /** Die Kamera hat die Spielsicht erreicht: jetzt auf die Spielwelt umschalten. Danach gehen nur noch die Balken auf */ handover?: () => void;
}
export interface FilmApi {
  /** läuft gerade; null = keiner */ readonly playing: FilmId | null;
  /** Baut im Hintergrund vor, was die erste Einstellung braucht */ prepare(id: FilmId, cast: FilmCast): void;
  /** Spielt ab und löst immer auf, nie mit einem Fehler */ play(id: FilmId, cast: FilmCast, how?: FilmPlay): Promise<FilmEnd>;
  /** Sofort beenden, z. B. weil jemand eine Einladung annimmt */ stop(): void;
}
/** Tonspur eines Films. Ohne freigegebenen Ton bleibt sie stumm und nennt keine Zeit. */
export interface FilmTone {
  /** Lädt und dekodiert vor */ prepare(id: FilmId): void; readonly ready: boolean;
  start(t?: number): void; /** hörbare Filmzeit in s; null = kein Ton, die Bilduhr läuft allein */ time(): number | null; /** an anderer Stelle neu ansetzen */ seek(t: number): void; stop(fade?: number): void;
}
/** Platzhalter für Tests und Werkzeuge: jeder Film ist sofort zu Ende */
export const idleFilm = (): FilmApi => ({ playing: null, prepare() {}, async play(_id, _cast, how) { await how?.next?.catch(() => {}); how?.handover?.(); return 'done'; }, stop() {} });

/** Merker in `story.flags` */
export const PROLOG_DONE = 'prolog_done', FILM_SEEN = 'film_seen';
