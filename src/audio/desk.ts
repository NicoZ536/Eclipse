import type { GameSession, ScreenId } from '../contracts/app';
import type { Actor, SimEvent, Tone } from '../contracts/sim';
import type { Ducking } from './ducking';
import type { WorldMood } from './mood';
import type { RoomClass } from './rooms';

/**
 * Schnittstelle zwischen Klangmaschine und Klangregie. Die Maschine (Audio.ts, mixer, player, loops, reverb) spielt, was die Teile bestellen;
 * die Teile (combat.ts, world.ts, score.ts) lesen nur Ereignisse und Zustand und kennen weder AudioContext noch Dateien.
 */

/** Rang innerhalb eines Busses: Beiwerk · Normales · Eigenes und Boss · Lebenswichtiges */
export const PRIO = { back: 0, normal: 1, own: 2, key: 3 } as const;
export type Prio = (typeof PRIO)[keyof typeof PRIO];
/** Wohin ein Klang gehört. Der Bus bestimmt Plätze, Absenkung und Hall, siehe docs/SOUNDDESIGN.md, 5. */
export type BusName = 'own' | 'danger' | 'boss' | 'foe' | 'ally' | 'world' | /** Umgebung: Betten, Zufall, Dauerquellen; eigener Regler */ 'air' | 'ui' | /** musikalische Akzente (ak_*), höchstens einer */ 'score';
export interface Point { x: number; z: number }
/** Bündelung: `every` s Mindestabstand je Schlüssel; `calm` s muss vorher Ruhe gewesen sein (auch abgewiesene Wünsche zählen als Unruhe) */
export interface Limit { key: string; every?: number; calm?: number }

/** Ein Klangauftrag. Lautstärke kommt aus dem Verzeichnis (`level`), `db` verschiebt sie nur für diesen Anlass. */
export interface Cue {
  name: string; bus: BusName; prio: Prio; db?: number;
  /** Weltposition; ohne Angabe mittig und voll */ at?: Point; /** trägt bis 60 statt 34 m */ far?: boolean; /** eigene Hörweite in m, geht `far` vor */ range?: number;
  rate?: number; /** Verzögerung in s, geplant auf der Uhr des AudioContext */ when?: number;
  /** Hallzubringer 0..1,2; ohne Angabe nach Bus */ send?: number;
  /** Mindestabstände; ohne Angabe gilt die Tabelle in mix.ts */ limits?: Limit[];
  /** Ersatzklang, solange `name` nicht verfügbar ist */ fallback?: string;
  /** Kennung, um den Klang abzubrechen oder nachzustimmen */ id?: string;
  /** genau diese Fassung statt einer zufälligen */ take?: number;
  /** Der Pegel gilt schon am Ohr: `at` bestimmt nur Richtung und Hall, weder Entfernung noch Wand dämpfen */ level?: 'ear';
  /** Tiefpass in Hz für diesen Anlass */ hz?: number; /** rückwärts abspielen */ reverse?: boolean;
  /** In so vielen s ist der Klang zu Ende; reicht die Zeit nicht, beginnt er mittendrin. Ersetzt `when`. */ end?: number;
  /** nach so vielen s ausgeblendet */ len?: number;
  /** Material: weiter im Bild als der Rest */ wide?: boolean;
  /** Urheber: Panorama und Pegel folgen ihm, solange der Klang läuft. Nur für wenige lange Klänge rasender Bosse. */ follow?: number;
  /** eigener Platz statt eines aus der Gruppe des Busses */ slot?: 'pulse';
}
/** Eine Dauerquelle: in jedem Bild wünschen, solange sie klingen soll. */
export interface LoopCue { name: string; bus: BusName; at?: Point; db?: number; /** Hörweite in m */ range?: number; send?: number; rate?: number; /** Ausblenden in s, sonst 0,6 */ fade?: number }

/** Lage im laufenden Bild */
export interface Scene {
  g: GameSession; screen: ScreenId; me: Actor | undefined; boss: Actor | null;
  /** 0..1 Kampfintensität und Finsternis */ danger: number; eclipse: number;
  /** Uhr des AudioContext und Bildabstand in s */ now: number; dt: number;
  room: RoomClass; /** Index in map.rooms */ roomIndex: number; mood: WorldMood; /** kleines Gerät: weniger Quellen */ phone: boolean; /** Ausgabe über kleine Lautsprecher: ohne Tieflage, Anriss heller */ speaker?: boolean;
  /** Sekunden bis zum nächsten Schlag oder Takt der laufenden Musik; null ohne Takt */ beat?(bar?: boolean): number | null;
}
export interface Desk {
  play(c: Cue): void;
  /** `id` hält eine Quelle über die Bilder zusammen; wer im nächsten Bild fehlt, blendet aus */ loop(id: string, c: LoopCue): void;
  /** Liegt der Klang bereit? Wenn nicht, wird er vorgemerkt und geladen, sobald kein Kampf ist. Prüfstände dürfen es weglassen. */ ready?(name: string, take?: number): boolean;
  /** Bricht alles mit dieser Kennung ab, auch schon Geplantes */ stop(id: string, fade?: number): void;
  /** Laufendes mit dieser Kennung endet nun in `end` s (Ausholen durch Unterkühlung verlängert) */ retime(id: string, end: number): void;
  /** Laufendes mit dieser Kennung wird in 50 ms um so viele dB lauter: Der Angriff gilt nun mir. Prüfstände dürfen es weglassen. */ lift?(id: string, db: number): void;
  /** Kurzer Laut einer Person im Feld; schweigt im Gespräch. Prüfstände dürfen es weglassen. */ cry?(who: string, tone: Tone, at: Point): void;
  readonly duck: Ducking;
}
/** Ein Teil der Klangregie. Alle Methoden laufen im Bildtakt: keine Zuteilungen in Schleifen, nichts dekodieren. */
export interface Part {
  handle?(e: SimEvent, g: GameSession, desk: Desk): void;
  update?(s: Scene, desk: Desk): void;
  /** neue Sitzung */ reset?(): void;
  /** Die Welt hält an (Pause solo): Begonnenes abbrechen; danach beginnt update() aus dem Zustand neu. */ rest?(desk: Desk): void;
  /** Klangnamen, die für diese Lage bereitliegen sollen, Dringliches zuerst. Wird nur bei neuer Lage gefragt. */ wants?(s: Scene): string[];
}
