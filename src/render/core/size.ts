/**
 * Größe im Bild: wie viele Bildpunkte (Punkte des Bildschirms, nicht der Grafikkarte) ein Meter an einer Stelle gerade einnimmt. Das eine Maß, nach dem alles in der Welt
 * seine Feinheit wählt: Figuren (figures/core/stages.ts), Requisiten und benutzbare Dinge (geo/stages.ts), Bewuchs (environment/grass.ts).
 */
import type * as THREE from 'three';
import { closeUp } from '../closeup';
import { engraveUniforms } from '../style/engraving';

/**
 * Hochkant steht die Kamera so viel weiter weg als quer (1 = wie quer). Auf schmalen Bildern zeigt die kurze Seite gleich viele Meter wie quer: Ein Meter ist in beiden Lagen gleich viele
 * Bildpunkte groß, und Strich, Schraffur und Detail stehen im selben Verhältnis zur Figur. Breitere Bilder (Tablet) weichen nur so weit zurück, dass seitlich genug zu sehen ist.
 */
export const standOff = (aspect: number): number => (aspect < 1.25 ? Math.max((1.25 / aspect) ** 0.55, 1 / aspect) : 1);
/** Dasselbe im Augenblick: In der Nahaufnahme gilt es nicht */ export const standNow = (aspect: number): number => { const k = standOff(aspect); return k + (1 - k) * closeUp.k; };
/** Um so viele Meter liegt alles weiter von der Kamera weg als quer: Tiefen, ab denen Nebel und Ferne beginnen, wandern mit */
export const depthShift = (aspect: number): number => 21 * (standOff(aspect) - 1);

export class ViewSize {
  /** Bildpunkte je Meter in 1 m Abstand; 0, solange noch nichts gezeichnet wurde */ zoom = 0; /** Punkte der Grafikkarte je Bildpunkt */ dense = 1; /** Ort der Kamera */ x = 0; y = 0; z = 0;
  /** Vergleichsbilder (dev/stufen.mjs): alles in voller Feinheit zeichnen */ full = false; /** Gedränge: Alles gilt als so viel kleiner (1 = Ruhe) */ strain = 1;
  private ax = 0; private ay = 0; private az = -1; private flat = false;
  see(cam: THREE.Camera) {
    const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, l = Math.sqrt(e[8]! ** 2 + e[9]! ** 2 + e[10]! ** 2) || 1; this.x = e[12]!; this.y = e[13]!; this.z = e[14]!; this.ax = -e[8]! / l; this.ay = -e[9]! / l; this.az = -e[10]! / l; this.flat = p[15] === 1;
    this.dense = Math.max(1, engraveUniforms.uOutlinePx.value / 1.25); this.zoom = (p[5]! * engraveUniforms.uResolution.value.y * 0.5) / this.dense / this.strain; // geteilt durch das Pixelverhältnis, siehe Renderer.resize
  }
  /** Abstand längs der Blickrichtung; näher als 1 m und hinter der Kamera zählt 1 m */ depth(x: number, y: number, z: number): number { return this.flat ? 1 : Math.max(1, (x - this.x) * this.ax + (y - this.y) * this.ay + (z - this.z) * this.az); }
  /** Bildpunkte je Meter an der Stelle x, y, z */
  at(x: number, y: number, z: number): number { return this.full ? Infinity : this.zoom / this.depth(x, y, z); }
  forget() { this.zoom = 0; }
}
/** Blick auf die Spielwelt; die Umgebung führt ihn vor jedem Bild nach */ export const worldView = new ViewSize();
