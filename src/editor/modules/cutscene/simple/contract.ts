import type { Editor } from '../editor';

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
