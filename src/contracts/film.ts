/** Filmszenen in der Spiel-Engine. Bauplan: docs/ANFANG.md */
import type { ClassId, RegionId } from './ids';
import type { FigureLook } from './sim';

/** Filme am Ende der Kapitel; `k_citadel` ist der Schlussfilm */
export type ChapterFilmId = 'k_woods' | 'k_valtheris' | 'k_sanctum' | 'k_ashlands' | 'k_citadel';
/** Auftakt und Abschluss der Frostkrone (Etappe 1), Ende des Wüstenkapitels (Etappe 4) */
export type StageFilmId = 'f_open' | 'f_close' | 'f_sands';
/** Abschluss der Unterstadt (Etappe 7) */
export type UnderFilmId = 'u_close';
/** Schlussbild nach Albrecht (Etappe 8) */
export type MorningFilmId = 'm_close';
/** Filme an den Nahtstellen dazwischen (docs/befunde/filme-auftrag.md): b_* Aufbruch zum Boss · h_* Rückkehr · s_* nach einem Kapitelende · j_* nach einem Gespräch · c_*, n_* Ende von Kette und Nebelmeer.
 * Jeder kommt je Spielstand einmal und liegt samt Schauplatz in eigenen Programmteilen (src/film/late.ts). Alphabetisch. */
export const LATE_FILMS = ['b_ashlands', 'b_citadel', 'b_valtheris', 'b_woods', 'c_close', 'h_kater', 'j_open', 'n_close', 's_joren'] as const;
export type LateFilmId = (typeof LATE_FILMS)[number];
/** kette: Anfangsfilm · laterne: Rettung am Ende der ersten Mission · k_*: Ende eines Kapitels */
export type FilmId = 'kette' | 'laterne' | ChapterFilmId | StageFilmId | UnderFilmId | MorningFilmId | LateFilmId;
/** Wer in der Szene mitspielt: so, wie der Spieler ihn erstellt hat */
export interface FilmCast { hero: { classId: ClassId; look: FigureLook }; mate: { defId: string; look: FigureLook } | null; /** weitere Mitspieler einer Gruppe */ more?: { classId: ClassId; look: FigureLook }[] }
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
  /** Die Stimme ist zu hören: Ton frei und jede Aufnahme geladen. Fehlt die Angabe, entscheidet `time()`. */ readonly audible?: boolean;
  start(t?: number): void; /** hörbare Filmzeit in s; null = kein Ton, die Bilduhr läuft allein */ time(): number | null; /** an anderer Stelle neu ansetzen */ seek(t: number): void; /** null hält an, eine Zeit setzt dort fort */ hold?(t: number | null): void; stop(fade?: number): void;
}
/** Platzhalter für Tests und Werkzeuge: jeder Film ist sofort zu Ende */
export const idleFilm = (): FilmApi => ({ playing: null, prepare() {}, async play(_id, _cast, how) { await how?.next?.catch(() => {}); how?.handover?.(); return 'done'; }, stop() {} });

const CHAPTER_FILMS = { woods: 'k_woods', valtheris: 'k_valtheris', sanctum: 'k_sanctum', ashlands: 'k_ashlands', citadel: 'k_citadel' } as const satisfies Partial<Record<RegionId, ChapterFilmId>>;
/** Film am Ende eines Kapitels; Orte nach dem Ende haben keines */
export const chapterFilm = (region: RegionId): ChapterFilmId | null => (region in CHAPTER_FILMS ? CHAPTER_FILMS[region as keyof typeof CHAPTER_FILMS] : null);

/** Merker je Spielstand: diesen Film schon gesehen (`story.flags`) */
export const filmFlag = (id: LateFilmId): string => `film_${id}`;
/** Merker in `story.flags` */
export const PROLOG_DONE = 'prolog_done', FILM_SEEN = 'film_seen';
