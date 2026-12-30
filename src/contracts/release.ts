/** Vertrag für „Veröffentlichen“ zwischen Editor (src/editor/modules/release), Spielserver (server/release) und Spiel (src/pack/release). Beschreibung: docs/debugging/engine-h2.md */
import type { PatchNote } from '../data/patchnotes';

/** Grenzen einer Fassung. Der Server hält sie selbst ein, der Editor nennt sie nur vorher. */
export const RELEASE_LIMITS = {
  /** alle Abschnitte zusammen als Text */ sections: 8_000_000, /** dieselben gepackt, wie sie hochgeladen werden */ packed: 3_000_000, /** Werte darin */ values: 600_000,
  /** eine Datei */ file: 24_000_000, /** Dateien einer Fassung zusammen */ files: 80_000_000, /** Anzahl */ fileCount: 400, /** Dateien aller Fassungen zusammen auf dem Server */ store: 240_000_000,
  /** aufbewahrte Fassungen; unveröffentlichte weichen zuerst */ kept: 40, /** Zeilen der Neuigkeiten, Zeichen je Zeile */ lines: 8, line: 160, name: 80, /** so weit im Voraus lässt sich planen (Tage) */ days: 60, /** eingeladene Mitspieler der Testfassung */ guests: 3,
} as const;
/** Dateitypen, am Inhalt erkannt. Andere nimmt der Server nicht an. */
export const RELEASE_TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', glb: 'model/gltf-binary', bin: 'application/octet-stream', woff2: 'font/woff2' } as const;
export type ReleaseType = keyof typeof RELEASE_TYPES;

/** Befund einer Prüfung; `section` führt im Editor zur Stelle */
export interface ReleaseFinding { level: 'error' | 'warn'; text: string; /** Abschnitt des Projekts */ section?: string }
/** checking: wird gerade geprüft · good: darf gespielt und veröffentlicht werden · bad: hat Fehler */
export type ReleaseState = 'checking' | 'good' | 'bad';
export interface ReleaseFile { /** Kennung, auf die Abschnitte mit `asset:<id>` verweisen */ id: string; name: string; /** SHA-256, hexadezimal */ sha: string }
export interface ReleaseBrief {
  /** Nummer der Fassung */ id: number; /** Prüfsumme des Inhalts: Gleicher Inhalt, gleiche Summe */ sum: string; name: string; lines: string[]; state: ReleaseState; findings: ReleaseFinding[];
  /** Abschnitt → Zahl der Änderungen */ sections: Record<string, number>; files: number; bytes: number; createdAt: number; by: string;
  /** Bau des Programms, mit dem zuletzt geprüft wurde */ build: string; checkedAt: number; /** Gebiete, deren Karte sich ändert */ maps: string[]; /** zum ersten und zum letzten Mal veröffentlicht (ms), 0 = nie */ firstAt: number; lastAt: number;
}
export type ReleaseDeed = 'eingereicht' | 'geprüft' | 'abgelehnt' | 'test an' | 'test aus' | 'eingeladen' | 'gast da' | 'geplant' | 'plan aufgehoben' | 'veröffentlicht' | 'zurückgenommen' | 'gescheitert' | 'gelöscht' | 'abgeschaltet' | 'eingeschaltet';
export interface ReleaseLog { at: number; /** Kontoname, „Server“ oder „Betreiber“ */ who: string; what: ReleaseDeed; release: number | null; text: string }
/** Antwort auf `GET dev/release` */
export interface ReleaseOverview {
  /** Nummer der laufenden Fassung; null = das Spiel ohne veröffentlichten Inhalt */ active: number | null; /** vorige Fassung, zu der „Zurücknehmen“ führt */ before: number | null;
  /** Wirkt die laufende Fassung wirklich? `off`: auf dem Server abgeschaltet · `unfit`: passt nicht mehr zum Programm · `checking`: wird nach einem Programm-Update erst geprüft */ effect: 'on' | 'off' | 'unfit' | 'checking';
  probe: { id: number; /** eingeladene Mitspieler */ guests: string[] } | null; plan: { id: number; at: number } | null;
  /** Bau des laufenden Programms */ build: string; list: ReleaseBrief[]; log: ReleaseLog[]; /** belegte Bytes aller Dateien */ stored: number; limits: typeof RELEASE_LIMITS;
}
/** Neue Fassung einreichen: `POST dev/release`, gepackt */
export interface ReleaseDraft { name: string; lines: string[]; sections: Record<string, unknown>; files: ReleaseFile[] }

/** Was die Spielseite über ihren Inhalt weiß; steht als JSON in der ausgelieferten Startseite, sonst fehlt es ganz. */
export interface ContentMark { sum: string; nr: number; notes: PatchNote[]; /** Testfassung mit eigenen Spielständen; Kennzeichen dieses Tests, unter dem auch der Browser alles getrennt ablegt */ probe?: string; /** nur Testfassung: Nummer, unter der sie erscheinen wird */ will?: number }
/** Die Datei, die das Spiel lädt: `fassung/<sum>.json` */
export interface ContentFile { format: 1; sum: string; sections: Record<string, object>; /** Kennung → Dateiname unter `fassung/` */ files: Record<string, string> }
export const CONTENT_ROOT = 'fassung/', /** eigener Ast der Testfassung: dieselbe Seite mit eigenem Inhalt und eigenen Spielständen */ PROBE_ROOT = 'probe/', MARK_ID = 'eclipse-inhalt', SUM = /^[0-9a-f]{16}$/, SHA = /^[0-9a-f]{64}$/;
