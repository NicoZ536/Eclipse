import type { Tidy } from './bus';
import type { Commands, Command } from './commands';
import type { Docs } from './docs';
import type { GameLink } from './game';
import type { History } from './history';
import type { Keys } from './keys';
import type { Project } from './project';
import type { SceneIndex, Selection } from './scene';
import type { Layout } from './layout';
import type { Dialogs } from '../ui/dialogs';
import type { Dock } from '../ui/dock';
import type { MenuItem } from '../ui/menu';
import type { Viewport } from '../shell/viewport';

/** Arbeitsbereiche, zugleich Reihenfolge im Menü „Fenster“ */
export const GROUPS = { scene: 'Szene', create: 'Gestalten', logic: 'Verhalten', data: 'Daten', analyse: 'Untersuchen', project: 'Projekt' } as const;
export type Group = keyof typeof GROUPS;

export interface PanelDef {
  /** eindeutig im ganzen Editor, `<modul>` oder `<modul>.<name>` */ id: string; title: string; icon: string; group: Group; /** Hinweistext: Fachwort und Zweck; fehlt er, ergänzt ihn shell/words.ts */ hint?: string; /** zeigt, wie man hier anfängt (Fragezeichen neben den Reitern) */ help?(): void;
  /** Platz beim ersten Öffnen */ home: 'left' | 'right' | 'bottom' | 'center' | 'float'; /** Braucht Platz (Zeitleiste, Knotenfläche, Messwerte): bekommt am unteren Rand mehr Höhe */ tall?: boolean; /** kleinste sinnvolle Größe */ min?: { w: number; h: number };
  /** Beim ersten Öffnen gebaut, danach bleibt der Inhalt erhalten. `tidy` räumt auf, wenn das Fenster geschlossen wird. */ mount(host: HTMLElement, view: PanelView): void;
}
export interface PanelView { readonly tidy: Tidy; /** Ist das Fenster gerade zu sehen? Teure Anzeigen nur dann auffrischen. */ readonly visible: boolean; onVisible(fn: (on: boolean) => void): void; onResize(fn: (w: number, h: number) => void): void; setTitle(t: string): void }

/** Alles, was ein Modul vom Editor braucht. */
export interface Ctx {
  readonly game: GameLink; readonly scene: SceneIndex; readonly selection: Selection; readonly history: History; readonly project: Project; readonly commands: Commands; readonly keys: Keys; readonly docs: Docs; readonly dock: Dock; readonly dialogs: Dialogs;
  /** Meldung am unteren Rand, zugleich in der Konsole */ log(level: 'info' | 'warn' | 'error', text: string, detail?: unknown): void;
  readonly logs: LogStore;
  /** Eintrag in der Menüleiste, `path` etwa `Objekt/Erstellen` */ menu(path: string, items: () => MenuItem[]): void;
  /** Knopf in der Werkzeugleiste links */ tool(t: ToolButton): void; /** Zeichnet die Werkzeugleiste neu, wenn sich ein aktives Werkzeug ändert */ refreshTools?(): void;
  /** Bild des Spiels: Kontextmenü (`onMenu`), Bildgröße, Fokus */ viewport?: Viewport;
  /** Anordnung auf Zeit, solange ein Werkzeug den ganzen Platz braucht (shell/layouts.ts). `null` bringt die vorherige genau zurück; `without` fehlt dann darin. */ arrange?(layout: Layout | null, without?: string): void;
}
export interface LogLine { at: number; level: 'info' | 'warn' | 'error'; text: string; /** Herkunft: Editor, Spiel, Modul */ from: string; detail?: unknown; count: number }
export interface LogStore { readonly lines: readonly LogLine[]; on(fn: (l: LogLine | null) => void): () => void; clear(): void }
export interface ToolButton { id: string; title: string; icon: string; /** Gruppe zusammengehöriger Knöpfe */ group: string; command: string; active?(): boolean }
/** Beschreibung eines Moduls: `src/editor/modules/<id>/index.ts` exportiert sie als `default`. Es wird von selbst gefunden. */
export interface EditorModule { id: string; title: string; /** legt Befehle, Abschnitte, Quellen und Fenster an */ setup(ctx: Ctx): { panels?: PanelDef[]; commands?: Command[] } | void }
