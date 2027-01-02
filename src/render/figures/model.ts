/** Fertig aufgebautes Figurenmodell: Geometrie, Skelett, Haltung und Gangart. Wird je Variante einmal erzeugt und geteilt. */
import type * as THREE from 'three';
import type { Rig, V3 } from './core/rig';
import type { Steps } from './core/tables';
import type { BipedOpts, BoneState } from './anim/biped';
import type { Pose } from './anim/pose';
import type { Capsule } from './anim/chains';
import type { Gait } from './anim/locomotion';
import type { ClipSet, MoveSet, StanceOverride, StyleId } from './anim/clips';
import type { Actor } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';

/** Zusatzdaten für figureneigene Bewegung (schwebende Teile, Kiefer, Flügel …). */
export interface ExtraCtx { S: BoneState; P: Pose; t: number; dt: number; /** So weit steht der Leib hinter der Blickrichtung (rad): Wer sich herumwirft, dreht die Wurzel in einem Bild, den Leib in fünf. Was um ihn schwebt, dreht sich mit ihm */ lag: number; /** 0..1 */ speed: number; /** Bossphase 1..n */ phase: number; /** laufender Clip oder '' */ clip: string; /** Clipzeit: 0..3 bei Angriffen, sonst 0..1 */ u: number; rig: Rig; /** laufende Aktion oder '' und ihre Zeit in s */ act: string; at: number; /** Sekunden seit dem letzten Phasenwechsel */ pt: number; /** Spielzeit in s, gemeinsam mit den Effekten */ clock: number; /** vorgegebener Gesichtsausdruck (Film, Vorschau) statt des eigenen, siehe parts/fineface.ts */ mien?: import('./parts/fineface').Mien; /** Schildanteil 0..1, gemessen am stärksten Stand */ shield?: number; /** Verlorener im Tageslicht (Zustand `sunstruck`) */ lit?: boolean; /** Signal aus `sense`, ohne Angabe unendlich */ sig: number; /** laufende eigene Ruhegeste aus `rest` (Nummer, sonst -1) und ihre Zeit in s */ idle: number; it: number; /** Richtung zur Kamera im Modellraum (Länge 1); für Teile, die sich zum Betrachter neigen */ view: THREE.Vector3; /** Figur, zum Lesen übertragener Zustände (statuses, shield, action); nie `mem` */ who?: Actor; /** Wurzel in der Welt: Lage, Drehung um y und Maßstab, für Füße mit eigenem Schritt */ root?: THREE.Object3D }
export interface FigureModel {
  key: string; /** so viele Figuren tragen es gerade; `loose`: nicht mehr im Vorrat, geht mit der letzten von ihnen */ worn?: number; loose?: boolean; geometry: THREE.BufferGeometry; /** gröberes Netz für weit entfernte Figuren */ far?: THREE.BufferGeometry; /** dasselbe für Geister, die keine Gruppennetze und keinen weichen Wechsel kennen (stage.ts, `slimGhost`) */ mist?: THREE.BufferGeometry; /** unvereinfachtes Netz, Vorlage für den Schatten */ solid?: THREE.BufferGeometry; /** baut `solid` noch einmal, wenn es für die Zeit außerhalb seines Gebiets losgelassen wurde (core/solid.ts) */ again?: () => Steps<THREE.BufferGeometry>; /** feinstes Netz für Nahaufnahmen, entsteht erst auf Verlangen (nearby.ts) */ close?: THREE.BufferGeometry; /** verlangt es */ finer?: (now?: boolean) => void; /** ab welcher Größe im Bild welches Netz genügt, siehe core/stages.ts */ limits?: import('./core/stages').StageLimits; rig: Rig; style: StyleId;
  /** eigene Haltung der Waffe im Lauf statt der des Stils (`CARRY`) */ carry?: StanceOverride; stance?: StanceOverride; clips?: ClipSet; gait?: Partial<Gait>; opts?: Partial<BipedOpts>; capsules?: Capsule[];
  /** Vierbeiner-Angaben, siehe anim/quad.ts */ quad?: import('./anim/quad').QuadOpts;
  extra?: (c: ExtraCtx) => void;
  /** Zerfall nach dem Tod: Beginn und Dauer in s; Bosse sollen vergehen, bevor Truhe und Portal in ihnen stehen */ decay?: [number, number];
  /** eigene Bewegung je Aktion, siehe anim/clips.ts */ moves?: MoveSet;
  /** eigene Ruhegesten statt der des Stils (Bewohner: was zum Beruf passt) */ rest?: import('./anim/strikes').Move[];
  /** dunkle Farbe zweifarbigen Fells (Paint.pelt) */ pelt?: string;
  /** Schild als glühender Panzer dieser Farbe statt Schutzhülle */ armour?: string;
  /** Schild ist ein Teil der Figur (Tuch, Laden): keine Schutzhülle zeichnen */ cover?: boolean;
  /** Lebenszeichen über der fertigen Pose, vor dem Auflösen der Gelenke (Atem, Gewicht, Haltung ohne Clip) */ life?: (c: ExtraCtx) => void;
  /** liest einen Zustand aus der Sitzung, der in Pose oder Zusatzknochen sichtbar wird */ sense?: (a: Actor, s: GameSession) => number;
  /** Sichtbarkeit 0..1 während einer Aktion, z. B. beim Schattenschritt; `u` ist die Clipzeit */ veil?: (act: string, u: number) => number;
  /** Waffenspitze im Knochen wpnR (bzw. head bei Tieren) */ tip?: V3; /** Knochen eines schwebenden Geräts (Scheibe, Kristall): Zauber sammeln sich an ihm und gehen von ihm aus */ core?: number;
  /** Standhöhe und Hüllradius bei Maßstab 1 */ height: number; bound?: number; /** zusätzlicher Maßstab der Darstellung (Helden ca. 2 m) */ size?: number;
  /** durchscheinend, aus leuchtenden Linien gezeichnet */ ghost?: boolean; /** Linienfarbe der Geister */ spirit?: string; /** dauerhaft farbiger Umriss */ rim?: string; /** Farbe beim Auflösen */ dissolve?: string;
  /** Umhangfarbe, falls die Figur keine eigene mitbringt */ tint?: string;
  /** färbt den Körper aus der Modelldatei um, Ton dort → Ton hier: Leute mit demselben Leib in anderer Kleidung */ dye?: Record<string, string>;
  /** wirft keinen Schatten (Spiegelbild) */ shadeless?: boolean;
  /** Windempfinden der Tücher */ wind?: number;
}
