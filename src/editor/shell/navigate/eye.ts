import type { Past, Point, Pose } from '../../game/view';

/**
 * Was ein Bild können muss, damit Leiste, Würfel, Maus, Trackpad und Tasten es führen.
 * Zwei Wege für neue Bilder: Wer über `kit.view` zeichnet (eigene Bühne im Bild des Spiels), setzt nur `kit.view.hub` auf die Mitte und bekommt alles von selbst.
 * Wer eine eigene Leinwand hat, erfüllt diese Schnittstelle und ruft `navigation(host, eye)`.
 */
export interface Eye {
  /** Ist etwas zu sehen, das man bewegen kann? */ readonly ready: boolean; /** Kennung des Gezeigten: „Zurück“ und gemerkte Ansichten gelten nur dort */ readonly scope: string;
  pose(): Pose; /** setzt die freie Kamera */ set(p: Pose): void; size(): { w: number; h: number };
  readonly free: boolean; /** übernimmt den jetzigen Blick als freie Kamera, ohne dass sich das Bild rührt */ take(): void;
  /** Mitte des Gezeigten: Um sie wird gedreht, nach ihr richtet sich das Tempo */ centre(): Point | null; /** Stelle unter der Maus, zu der hin gezoomt wird */ under(x: number, y: number): Point | null; /** kleinster Abstand beim Heranfahren */ readonly least: number;
  /** rückt Auswahl oder alles ins Bild, in jetziger Blickrichtung */ show(what: 'pick' | 'all'): void;
  remember(): void; recall(): Past | null; /** eigene Kamera des Bildes, zu der ein Knopf zurückführt */ readonly home: { label: string; title: string; run(): void } | null;
}
