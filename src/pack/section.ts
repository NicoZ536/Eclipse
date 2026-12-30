import type * as THREE from 'three';
import type { App } from '../app/App';
import type { AudioApi, RenderApi } from '../contracts/app';
import type { FilmApi } from '../contracts/film';
import type { LevelMap, MapSpec, SimEvent } from '../contracts/sim';
import type { World } from '../sim/World';
import type * as registry from '../sim/registry';

/**
 * Inhaltspaket: Änderungen am Spiel als reines JSON, nach Abschnitten getrennt. Derselbe Code wendet einen Abschnitt in der Vorschau des Editors
 * und später dauerhaft im Spiel an; so sieht der Editor genau das, was das Spiel zeigen wird. Beschreibung: docs/debugging/SCHNITTSTELLEN.md
 *
 * Je Abschnitt zwei Dateien: `shape/<id>.ts` (Form der Daten, ohne jede Einfuhr aus dem Spiel) und `sim/<id>.ts` oder `view/<id>.ts` (Anwendung).
 */
export interface Shape<T extends object = object> {
  id: string; title: string; empty(): T;
  /** Prüft fremde Daten und wirft bei Unbrauchbarem einen Fehler mit verständlichem Text. */ check(raw: unknown): T;
  /** Zahl der Änderungen darin; 0 = der Abschnitt bleibt aus dem Paket */ count(data: T): number;
  /** Gehört nur dem Editor: wird weder veröffentlicht noch im Spiel angewendet */ own?: true;
}
/** Umgebung der Regeln: gilt auch im Spielserver, also ohne Bild, Klang und Oberfläche */
export interface SimHost { readonly registry: typeof registry }
/** Umgebung im Browser. `Kit` erfüllt sie, im Spiel baut sie der Lader des Pakets. */
export interface ViewHost extends SimHost {
  readonly THREE: typeof THREE; readonly app: App; readonly render: RenderApi; readonly audio: AudioApi; readonly film: FilmApi; readonly ui: HTMLElement; readonly world: World | null;
  on(type: 'world', fn: (w: World | null) => void): () => void; on(type: 'frame', fn: (e: { dt: number }) => void): () => void; on(type: 'sim', fn: (e: SimEvent) => void): () => void;
}
/** Angewandter Abschnitt */
export interface Applied<T extends object> {
  /** Setzt den vollständigen Stand; kommt bei jeder Änderung. Was nicht mehr darin steht, muss danach wieder wie im Spiel sein. `world` ist die laufende Welt, falls es sofort wirken soll. */ set(data: Readonly<T>, world: World | null): void;
  /** Eingriff in eine neue Karte. Muss auf allen Geräten dasselbe ergeben: kein Zufall, keine Uhr, `core/exact` statt Math.sin. */ map?(map: LevelMap, spec: MapSpec): void;
  /** Eine neue Welt ist da, vor ihrem ersten Schritt */ world?(w: World): void;
}
/** Anwendung eines Abschnitts, Standardexport von `sim/<id>.ts` (Host = SimHost) oder `view/<id>.ts` (Host = ViewHost) */
export interface Applier<T extends object, H extends SimHost = ViewHost> {
  shape: Shape<T>; mount(host: H): Applied<T>; /** Zweite Anwendung desselben Abschnitts, aus `view/`: Regeln stehen dann in `sim/` */ view?: true;
  /** Prüfung vor dem Einspielen und für den Prüfbericht: kaputte Verweise und unmögliche Werte. Nur Regeln (`sim/`) werden gefragt. */ verify?(data: Readonly<T>, host: H): Finding[];
}
/** Befund einer Prüfung; `error` verhindert das Einspielen */
export interface Finding { level: 'error' | 'warn'; text: string; /** Abschnitt, zu dem er gehört; der Prüfbericht führt dorthin */ section?: string }
