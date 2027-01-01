import type * as THREE from 'three';
import type { Aiming, GameSession, LobbyPlayer } from '../../contracts/app';
import type { SimEvent } from '../../contracts/sim';
import type { LightPool } from '../core/lights';
import type { BakedTextures } from '../core/textures';
import type { WorldUniforms } from '../core/world';
import type { Figure } from '../figures';
import type { QualitySettings } from '../quality';
import type { Forms } from './forms';

/** Was Effekte vom Renderer benutzen dürfen. */
export interface FxCtx {
  scene: THREE.Scene; q: QualitySettings; u: WorldUniforms; tex: BakedTextures; lights: LightPool;
  figure(id: number): Figure | undefined;
  /** Kameraerschütterung 0..1, mit Entfernung abnehmend */ shake(x: number, z: number, power: number): void;
  /** gerichteter Kamerastoß in Metern */ kick(dir: number, amount: number): void;
  /** Bildschirmblitz */ flash(color: string, strength: number, dur: number): void;
  /** Druckwelle als Bildverzerrung */ shock(x: number, z: number, strength: number): void;
  /** Trefferstopp der Darstellung für Akteure in Sekunden */ hitstop(ids: number[], sec: number): void;
  heightAt(x: number, z: number): number;
  /** Spieler im Raum mit ihren festen Plätzen; leer ohne Raum */ seats?(): readonly LobbyPlayer[];
  /** Wohin der eigene Daumen zielt */ aiming?(): Aiming | null;
}
export interface Fx { handle(e: SimEvent, s: GameSession): void; update(dt: number, s: GameSession | null, cam: THREE.Camera): void; /** Karte gewechselt: alles leeren */ reset(): void; dispose(): void; /** Aufstieg eines Helden: die Oberfläche kennt den Zeitpunkt, die Simulation nicht */ levelUp?(actorId: number): void }

/** Felder des Sprite-Atlas (core/textures.ts, SPRITE). 16–18 sind reine Bodenformen; ab 20 liegen die Felder vier weiter vorn (SPRITE_CELL). */
export const SPR = { glow: 0, smoke: 1, streak: 2, star: 3, ring: 4, leaf: 5, shard: 6, flame: 7, impact: 8, bolt: 9, rune: 10, splat: 11, bubble: 12, ash: 13, soft: 14, cracks: 15, /** nur am Boden: Riss entlang einer Bahn, Schallfächer, Schlagkeil */ fissure: 16, fan: 17, wedge: 18, /** nur als Teilchen: Hieb, Wucht, Schild, Krallen, Windwirbel, Heilkreuz, Sonne, Seele. Längsachse senkrecht, mit `stretch` entlang der Bewegung */ hew: 20, crash: 21, shield: 22, claw: 23, whirl: 24, cure: 25, sun: 26, soul: 27 } as const;
export type Range = number | [number, number];
/**
 * Atlaskanäle: a = Form, r = Kernglut, g = Tuschelinie, b = Ätzrauschen. Tusche bleibt auch bei add = 1 deckend, Formen lösen sich am Ende auf.
 * `size` = Durchmesser. Flamme, Rune, Ring, Blase, Blitz stehen ohne `spin` aufrecht, alles andere beliebig gedreht; `spin: 0` = aufrecht.
 * Farbe mit hdr ≥ ~2 leuchtet (Bloom); Dunkles (Schatten, Rauch) mit add 0 und hdr 1.
 * Partikelstoß. Alle Angaben in Metern/Sekunden/Radiant; Bewegung wird vollständig im Vertexshader berechnet.
 */
export interface Burst {
  sprite: number; n: number; x: number; y: number; z: number; /** Streuradius am Start */ r?: number; /** true = nur auf dem Kreisrand starten */ rim?: boolean;
  /** Hauptrichtung (Gierwinkel) und halber Öffnungswinkel; ohne dir rundum */ dir?: number; spread?: number;
  /** waagerechte Geschwindigkeit; negativ = nach innen */ speed?: Range; /** senkrechte Geschwindigkeit */ up?: Range; gravity?: number; drag?: number;
  life: Range; delay?: Range; size: Range; /** Endgröße als Faktor */ grow?: number; color: string; /** Farbe am Ende */ color2?: string; alpha?: number;
  /** 0 = deckend, 1 = additiv */ add?: number; /** Helligkeit > 1 löst Bloom aus */ hdr?: number; /** Streckung entlang der Geschwindigkeit */ stretch?: number; spin?: number; /** feste Drehung im Bild (Radiant, gegen den Uhrzeigersinn), hat Vorrang vor der Streuung */ rot?: number; /** gehört zur Figur und darf über ihr stehen bleiben (Statuszeichen) */ keep?: boolean;
}
/** Bodenabdruck, liegt unter Zonen und Gegnerflächen. ring, rune, cracks, impact, star, splat/smoke werden am Boden gestochen scharf berechnet, übrige Felder aus dem Atlas. */
export interface Decal { sprite: number; x: number; z: number; r: number; rot?: number; color: string; life: number; /** Startgröße als Faktor von r */ from?: number; alpha?: number; add?: number; hdr?: number; /** fissure: halbe Breite / halbe Länge · fan, wedge: halber Öffnungswinkel · ring: 0 = ohne Teilstriche */ form?: number; /** Ring auf Flachwasser: ohne Teilstriche, endet an der Uferlinie */ wave?: boolean }
/** Teilchen, das nur für das laufende Bild gilt und jedes Bild neu gemeldet wird: hängt so fest an Hand oder Klinge */
export interface Held { sprite: number; x: number; y: number; z: number; size: number; color: string; hdr?: number; alpha?: number; add?: number; rot?: number; /** Flugrichtung für gestreckte Striche */ vx?: number; vy?: number; vz?: number; stretch?: number }
/** Körper der Brocken: Stein, Bodenplatte, Zacken, Kristall, Splitter (richtet sich nach der Flugbahn), Tropfen, Dorn (gebogen), Kralle (biegt sich zur Mitte) */
export type SolidShape = 'rock' | 'slab' | 'spike' | 'crystal' | 'splinter' | 'drop' | 'thorn' | 'claw';
/** Fliegende Brocken mit Tuschekontur: Bogen, Aufprall, kurzes Liegen. `size` = halber Durchmesser in m, Splitter und Tropfen halbe Länge. */
export interface Debris { shape: SolidShape; n: number; x: number; y: number; z: number; r?: number; rim?: boolean; dir?: number; spread?: number; speed?: Range; up?: Range; gravity?: number; life: Range; delay?: Range; size: Range; color: string; /** Schattenseite */ lo: string; hdr?: number }
/** Körper, die aus dem Boden stoßen, stehen und wieder einsinken. `size` = Höhe (Platte: Halbmesser), `width` = Breite je Höhe. */
export interface Rise { shape: SolidShape; n: number; x: number; z: number; r?: number; rim?: boolean; /** gleichmäßig verteilt statt gestreut */ even?: boolean; turn?: number; /** Neigungsrichtung; ohne Angabe nach außen */ dir?: number; lean?: Range; /** Anstieg in Sekunden */ time?: number; /** Verzug je Meter Abstand zur Mitte */ travel?: number; delay?: Range; life: Range; size: Range; width?: number; color: string; lo: string; hdr?: number }
/** Gemeinsame Zeichenwerkzeuge aller Effektmodule (Mengen werden intern mit q.particles skaliert). */
export interface FxKit {
  /** Ergänzt den Stand, den die Module zeichnen, um Flächen und Geschosse eigener Effekte (src/pack/view/effects). Ohne sie nicht vorhanden. */ seen?(s: GameSession): GameSession;
  ctx: FxCtx; emit(b: Burst): void; /** Teilchen für ein einziges Bild (höchstens 64) */ hold(b: Held): void;
  /** gestochene Brocken im Flug */ debris(b: Debris): void; /** Zacken, Platten, Dornen aus dem Boden */ rise(b: Rise): void;
  /** große gezeichnete Körper (Säule, Welle, Sichel, Staubwand, Dorn, Platte) */ forms: Forms;
  /** Bodenabdruck: Risse, Brandfleck, Ring, Runenkreis */ decal(d: Decal): void;
  /** Blitz/Strahl zwischen zwei Punkten */ beam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, width: number, life: number, jag?: number): void;
  /** Schwungspur: Bogen um (x,z), Richtung dir, Gesamtwinkel arc, tilt neigt die Ebene; side ±1 = Schlagrichtung; life = Schwung, danach verklingt der Strich (linger, Anteil davon) */ slash(x: number, y: number, z: number, dir: number, r: number, arc: number, color: string, life: number, o?: { side?: number; tilt?: number; width?: number; hdr?: number; linger?: number }): void;
  /** Stoßstreifen: schießt von (x,y,z) nach vorn und zieht nach; width = halbe Breite */ lance(x: number, y: number, z: number, dir: number, len: number, width: number, color: string, life: number, hdr?: number): void;
  /** Lichtsäule aus aufsteigenden Senkrechtstrichen */ pillar(x: number, z: number, height: number, radius: number, color: string, life: number, hdr?: number): void;
  /** laufende Gegnerfläche dieses Bildes melden (Strecke und Radius): Bodenabdrücke darunter treten zurück */ danger(x1: number, z1: number, x2: number, z2: number, r: number): void;
  /** ruhiger Verbindungsfaden, gilt nur für das laufende Bild (jedes Bild neu melden, höchstens 16) */ link(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string, width: number, seed?: number): void;
}
export interface FxModule { handle?(e: SimEvent, s: GameSession): void; update?(dt: number, s: GameSession | null, cam: THREE.Camera): void; reset?(): void; dispose(): void; levelUp?(actorId: number): void }
