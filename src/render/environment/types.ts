import type { Steps } from '../figures/core/tables';
import type * as THREE from 'three';
import type { Interactable, LevelMap, LightPlacement } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import type { WorldMatOpts, WorldUniforms } from '../core/world';
import type { BakedTextures } from '../core/textures';
import type { Field } from './field';
import type { Occluders } from './occluders';
import type { Theme } from './theme';

/** Ein in die Stapel (BatchedMesh) aufgenommenes Modell. */
export interface Placed { kind: string; variant: number; x: number; z: number; rot: number; /** Standard: Geländehöhe */ y?: number; scale?: number; /** getrennte Höhenstreckung */ sy?: number; /** Neigung um x/z */ tx?: number; tz?: number }
export interface EnvCtx {
  /** Gruppe der Karte; alles hier hinein */ root: THREE.Group; map: LevelMap; field: Field; theme: Theme; q: QualitySettings; u: WorldUniforms; tex: BakedTextures; /** hohe Dinge, vor deren verdeckten Figuren sich Sichtfenster öffnen */ occluders: Occluders;
  /** gemeinsames Material holen (nach Optionen zwischengespeichert, nicht selbst freigeben) */ material(o?: WorldMatOpts): THREE.MeshLambertMaterial;
  /** Modell für die Stapel anmelden – nur während des Aufbaus */ place(p: Placed): void;
  /** Modell, das der Aufbau zum Vergleichen gebaut hat, ohne es aufzustellen */ probe?(p: Placed): void;
  /** auf die Modelldateien dieser Dinge warten; fehlt im Helfer und in Werkzeugen */ files?(items: Iterable<Placed>): Steps;
  /** was ein Auftrag erst unterwegs hinstellt (questCast.ts); fehlt im Helfer, der keine Regeln kennt */ loot?(s: GameSession): Pick<Interactable, 'kind' | 'data'>[];
  /** statisches Licht in die Lichtkarte legen – nur während des Aufbaus */ light(l: LightPlacement): void;
}
/**
 * Reihenfolge des Deckenden im Bild: Was andere verdeckt, kommt zuerst, das Gelände darunter danach. So verwirft die Tiefenprüfung den teuren Boden, bevor er gerechnet wird.
 * Alles bleibt unter 0: Geister schreiben ihre Tiefe vorab mit 0 und müssen den Boden schon im Bild finden.
 * `hole` und `water` enthalten `discard`: Was der Chip unter ihnen schon vorgemerkt hat, muss er rechnen, bevor sie kommen. Darum folgen sie auf das, was sie verdeckt, stehen aber vor dem Boden, der unter ihnen liegt:
 * Unter Wasser und hinter Dingen mit offenem Fenster fällt er so ganz weg. `liquid` ist Lava und Abgrund, beide ohne `discard`.
 */
export const ORDER = { tall: -6, low: -5, grass: -4, hole: -3.6, water: -3.4, ground: -3, liquid: -2 } as const;
export interface EnvModule { /** Hinter dem Ladebild: was im ersten Bild steht, einzeln aufstellen, statt alles im ersten `update` */ arrive?(focus: THREE.Vector3, s: GameSession): Steps; update?(dt: number, focus: THREE.Vector3, s: GameSession | null, cam: THREE.Camera): void; dispose(): void }
