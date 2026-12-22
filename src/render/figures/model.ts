/** Fertig aufgebautes Figurenmodell: Geometrie, Skelett, Haltung und Gangart. Wird je Variante einmal erzeugt und geteilt. */
import type * as THREE from 'three';
import type { Rig, V3 } from './core/rig';
import type { BipedOpts, BoneState } from './anim/biped';
import type { Pose } from './anim/pose';
import type { Capsule } from './anim/chains';
import type { Gait } from './anim/locomotion';
import type { ClipSet, StanceOverride, StyleId } from './anim/clips';

/** Zusatzdaten für figureneigene Bewegung (schwebende Teile, Kiefer, Flügel …). */
export interface ExtraCtx { S: BoneState; P: Pose; t: number; dt: number; /** 0..1 */ speed: number; /** Bossphase 1..n */ phase: number; /** laufender Clip oder '' */ clip: string; /** Clipzeit: 0..3 bei Angriffen, sonst 0..1 */ u: number; rig: Rig; /** Richtung zur Kamera im Modellraum (Länge 1); für Teile, die sich zum Betrachter neigen */ view: THREE.Vector3 }
export interface FigureModel {
  key: string; geometry: THREE.BufferGeometry; /** gröberes Netz für weit entfernte Figuren */ far?: THREE.BufferGeometry; /** unvereinfachtes Netz, Vorlage für den Schatten */ solid?: THREE.BufferGeometry; rig: Rig; style: StyleId;
  stance?: StanceOverride; clips?: ClipSet; gait?: Partial<Gait>; opts?: Partial<BipedOpts>; capsules?: Capsule[];
  /** Vierbeiner-Angaben, siehe anim/quad.ts */ quad?: import('./anim/quad').QuadOpts;
  extra?: (c: ExtraCtx) => void;
  /** Waffenspitze im Knochen wpnR (bzw. head bei Tieren) */ tip?: V3;
  /** Standhöhe und Hüllradius bei Maßstab 1 */ height: number; bound?: number; /** zusätzlicher Maßstab der Darstellung (Helden ca. 2 m) */ size?: number;
  /** durchscheinend, aus leuchtenden Linien gezeichnet */ ghost?: boolean; /** Linienfarbe der Geister */ spirit?: string; /** dauerhaft farbiger Umriss */ rim?: string; /** Farbe beim Auflösen */ dissolve?: string;
  /** Umhangfarbe, falls die Figur keine eigene mitbringt */ tint?: string;
  /** Windempfinden der Tücher */ wind?: number;
}
