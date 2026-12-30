import type { Editor } from '../editor';
import type { Phase, TimeItem, TimeRow } from '../../../ui/timeline';
import type { Placed, Ref } from '../../../ui/timemath';

/** Gemeinsame Absprache der Ansicht „Einfach“ (docs/debugging/pakete/F-FILM-EINFACH.md). Nur ergänzen, nicht umbauen. */

/** Eine Karte der rechten Spalte. Der Rahmen (F1) setzt Titel und Reihenfolge, der Inhalt gehört der Karte. */
export interface Card {
  id: 'camera' | 'cast' | 'speak' | 'sound' | 'mood';
  /** Überschrift in Alltagssprache */ title: string;
  icon: string;
  /** Baut den Inhalt einmal auf. `draw` läuft nach jeder Änderung und beim Wechsel der Einstellung, `dispose` beim Schließen. */
  mount(ed: Editor, host: HTMLElement, tools: CardTools): { draw(): void; dispose?(): void };
}

/** Was der Rahmen den Karten bereitstellt */
export interface CardTools {
  /** Führt etwas aus und meldet Fehler sichtbar neben dem Bild, nicht nur in der Konsole */ go(f: () => unknown): void;
  /** Hinweis im Bild, solange auf einen Klick gewartet wird; Esc bricht ab und ruft `cancel` */ prompt(text: string | null, cancel?: () => void): void;
  /** Klappt eine Karte auf und rollt sie ins Bild */ show(id: Card['id']): void;
}

/** Wie nah die Kamera ist */ export type Framing = 'wide' | 'full' | 'half' | 'near' | 'face';
/** Von wo sie schaut, aus Sicht der gefilmten Figur */ export type Side = 'front' | 'frontLeft' | 'frontRight' | 'left' | 'right' | 'back';
/** Was sie während der Einstellung tut */ export type Drive = 'still' | 'in' | 'out' | 'left' | 'right' | 'rise' | 'sink' | 'orbit' | 'follow';
/** Einfache Beschreibung einer Kameraeinstellung. `null` am Film heißt: von Hand gesetzt, siehe „Genau“. */
export interface ShotPlan { /** Rolle oder Darsteller des Schauplatzes; leer: alle, die zu sehen sind */ who: string; framing: Framing; side: Side; drive: Drive; /** Stärke der Fahrt, 0 bis 1 */ amount: number }

/**
 * Platz für „Figur bewegen“ (Paket G2). `pose/index.ts` führt ihn als `poseSeat` aus; der Rahmen findet die Datei von selbst, vorher gibt es den Knopf nicht.
 * „Einfach“: Ist eine Figur gewählt, steht über der Bilderleiste „<Name> bewegen“. Der untere Bereich gehört dann `mount`, bis jemand zurückgeht, den Film schließt oder eine andere Figur wählt.
 * „Genau“: `lanes` ergänzt die Gruppe der Figur um eigene Spuren; sie liefert sie immer, auch zugeklappt, sonst fehlte der Pfeil.
 */
export interface PoseSeat {
  /** Lässt sich diese Rolle bewegen? Gefragt wird nur nach Figuren, auch nach übernommenen des Schauplatzes. */ fits(ed: Editor, role: string): boolean;
  /** Baut die Zeitleiste der Figur auf. `draw` nach jeder Änderung und Auswahl, `time` beim Abspielen und Spulen. */ mount(ed: Editor, host: HTMLElement, role: string, tools: CardTools & { /** zurück zur Bilderleiste */ back(): void }): { draw(): void; time?(): void; dispose?(): void };
  lanes?: PoseLanes;
}
/** Spuren in „Genau“. Kennungen beginnen mit `pose/<Rolle>/`, `parent` ist `r/<Rolle>` oder eine eigene Spur. Den Schritt im Verlauf schreibt, wer hier aufgerufen wird. */
export interface PoseLanes {
  rows(ed: Editor, role: string, /** Zeilen, deren Klappzustand vom üblichen abweicht */ flipped: ReadonlySet<string>): TimeRow[];
  move(ed: Editor, items: readonly Placed[], phase: Phase, how: 'move' | 'stretch' | 'trim'): void; remove(ed: Editor, refs: readonly Ref[]): void; add(ed: Editor, row: string, t: number): void; duplicate?(ed: Editor, refs: readonly Ref[], d: number): void;
}
export type { Phase, Placed, Ref, TimeItem, TimeRow };
