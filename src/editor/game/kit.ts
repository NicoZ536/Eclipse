import type * as THREE from 'three';
import type { App } from '../../app/App';
import type { LocalSession } from '../../app/LocalSession';
import type { AudioApi, InputApi, RenderApi } from '../../contracts/app';
import type { FilmApi } from '../../contracts/film';
import type { GameCommand, LevelMap, MapSpec, PlayerInput, SimEvent } from '../../contracts/sim';
import type { ClassId, DifficultyId, RegionId } from '../../contracts/ids';
import type { ProfileSave } from '../../contracts/meta';
import type { World } from '../../sim/World';
import type * as registry from '../../sim/registry';
import type { Renderer } from '../../render/Renderer';
import type { Pack } from '../../pack/pack';
import type { ViewHost } from '../../pack/section';
import type { Catalog } from './catalog';
import type { Clock } from './clock';
import type { Gate } from './gate';
import type { View } from './view';

/** Innenteile des Renderers, die im Spiel privat sind. Der Editor liest sie nur hier, damit eine Umbenennung an einer Stelle auffällt. */
export interface RenderParts { gl: THREE.WebGLRenderer; scene: THREE.Scene; rig: import('../../render/camera').CameraRig; stage: import('../../render/stage').FigureStage; env: import('../../render/environment').Environment | null; lights: unknown; post: unknown; tex: unknown; mats: Map<string, THREE.Material>; map: LevelMap | null }

export interface KitEvents {
  /** Eine Welt ist da oder fort */ world: World | null;
  /** nach jedem gezeichneten Bild */ frame: { dt: number; /** Rechenzeit des Bildes, ms */ ms: number };
  /** vor und nach jedem Schritt der Simulation; nur teuer, wenn jemand zuhört */ before: World; after: World;
  /** Ereignis der Simulation, wie es auch Bild und Klang bekommen */ sim: SimEvent;
  /** Fehler im Spielrahmen */ fault: { message: string; stack?: string; at: number };
  /** Befehl des Spielers an die Welt */ command: GameCommand;
}
/** Wo es losgeht */ export type Start = { place: 'hub' } | { place: 'title' } | { place: 'run'; region: RegionId; difficulty?: DifficultyId; quest?: string; seed?: number; /** Vereiste Tür dieser Karte; ohne Angabe wählt das Spiel nach dem Stand der Geschichte */ door?: MapSpec['door'] };

/**
 * Das laufende Spiel aus Sicht des Editors. Alles hier gehört zum Rahmen des Spiels: Nach `reload` ist es ein neues Objekt.
 * Werte und Klassen des Spiels (THREE, Registries) immer von hier nehmen; ein eigener Import wäre eine zweite, unbeteiligte Kopie.
 */
export interface Kit {
  readonly THREE: typeof THREE; readonly registry: typeof registry;
  readonly app: App; readonly render: Renderer; readonly parts: RenderParts; readonly input: InputApi; readonly audio: AudioApi; readonly film: FilmApi;
  readonly window: Window & typeof globalThis; /** Wurzel der Spieloberfläche */ readonly ui: HTMLElement;
  readonly clock: Clock; readonly view: View; readonly gate: Gate;
  readonly session: LocalSession | null; readonly world: World | null;
  /** Spielteil eines Moduls (`src/editor/modules/<id>/game.ts`) */ part<T>(id: string): T;
  on<K extends keyof KitEvents>(type: K, fn: (e: KitEvents[K]) => void): () => void;
  emit<K extends keyof KitEvents>(type: K, e: KitEvents[K]): void;
  /** Abschnitte des Projekts, angewandt auf das laufende Spiel (`src/pack`); der Editor hält sie von selbst auf dem Stand */ readonly pack: Pack<ViewHost>;
  /** Eingriffe in jede neue Karte, der Reihe nach, bevor die Welt daraus entsteht */ readonly mapEdits: Map<string, (map: LevelMap, spec: MapSpec) => void>;
  /** Ersetzt oder verändert die Eingabe des Spielers (Wiedergabe, Prüfläufe); null = unverändert */ inputFilter: ((input: PlayerInput) => PlayerInput) | null; /** Ein eigenes Spiel ist offen: Das Bild von Eclipse ruht */ asleep: boolean;
  /** Gebiete, Aufträge, Klassen, Gegner */ readonly catalog: Catalog; /** Name eines Bewohners */ folk(id: string): string | undefined; /** Die laufende Szene, so dass `start` sie genau wiederholt */ where(): Start;
  /** Startet eine Szene mit dem Wanderer des Sandkastens; ohne Wanderer entsteht einer. */ start(s: Start): Promise<void>;
  /** Dieselbe Szene von vorn, mit demselben Zufallsstand */ restart(): Promise<void>;
  /** Wartet auf `done`, solange der Aufbau einer Szene vorankommt; `why` ist die Meldung nach einer Minute Stillstand. */ built(done: () => boolean, why: string): Promise<void>;
  /** Setzt den Spielstand des Sandkastens (Kopie). */ useProfile(p: ProfileSave): void;
  /** Wanderer für den Sandkasten */ hero(name: string, cls: ClassId, level?: number): void;
}
/** Spielteil eines Moduls */ export interface GamePart<T = unknown> { (kit: Kit): T }
