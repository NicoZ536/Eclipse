import type { AppApi, AudioApi, InputApi, RenderApi } from '../../contracts/app';
import type { Herald } from '../hud/herald';
import type { Say } from '../hud/moments';
import type { ActionResult, MetaAction } from '../../contracts/meta';
import type { PanelId } from '../../contracts/sim';

export type PanelName = PanelId | /** Laden aus dem Inhaltspaket, `arg` = Kennung */ 'shop' | 'pause' | 'settings' | 'guide' | 'news' | 'install' | 'friends' | /** Auswahl zu einem Spieler, `arg` = Kennung */ 'person' | /** Unterhaltung, `arg` = Kanal oder `friend:<Kennung>` */ 'chat';
export type Tone = 'info' | 'good' | 'bad' | 'epic';
export interface ConfirmSpec { title: string; text: string; yes: string; no?: string; danger?: boolean; /** Inhalt statt des reinen Textes; `text` bleibt die Beschreibung für Vorleser */ body?: HTMLElement }

/** Ein Bildschirm oder Fenster. `update` nach Datenänderungen, `frame` je Bild. */
export interface View {
  el: HTMLElement;
  update?(): void; frame?(dt: number): void; /** Hinter dem Ladebild: vorwegnehmen, was das erste Bild aufhielte; darf mehrmals gerufen werden */ prepare?(): void; dispose?(): void;
  /** true = „Zurück“ wurde innerhalb der Ansicht behandelt */ back?(): boolean;
}

/** Gemeinsamer Zugang aller Ansichten. */
export interface Ui {
  readonly app: AppApi; readonly input: InputApi; readonly render: RenderApi; readonly audio: AudioApi; readonly root: HTMLElement;
  /** kleines Gerät (kurze Kante < 500 px) */ readonly phone: boolean; readonly portrait: boolean;
  open(panel: PanelName, arg?: string): void; close(): void; closeAll(): void; /** schließt einen Dialog ohne Bestätigung der Simulation */ dismissDialog(): void; readonly panel: PanelName | null;
  toast(text: string, tone?: Tone): void;
  /** Schlange der Ansagen im Spiel */ readonly says: Herald<Say>;
  confirm(spec: ConfirmSpec): Promise<boolean>;
  /** Führt eine Spielstand-Aktion aus und meldet das Ergebnis mit Ton und Text. */
  act(action: MetaAction, success?: string, sound?: Parameters<AudioApi['ui']>[0], /** Tonhöhe 0..1 */ pitch?: number): ActionResult;
  /** Führt `fn` aus; baut sie die Zuflucht neu auf (Begleiter wechseln, Ausbau), bleibt das offene Fenster stehen. */
  keepOpen(fn: () => void): void;
  click(): void;
  copy(text: string | Promise<string>, done: string): Promise<void>;
  /** Leiste der Schnellnachrichten auf- und zuklappen (Touch) */ quickbar(): void;
}
