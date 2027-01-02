import * as THREE from 'three';

/** Auf diesen Höhen wird das Bild vermessen: Spielfläche, die tieferen Ufer ringsum und Baumkronen. Am unteren Bildrand ragen sie ins Bild, obwohl ihr Fuß darunter steht; ohne sie wanderte dort eine Schattenkante durchs Laub, m */ const LEVELS = [0, -1, 8], /** weiter reicht kein Blick */ FAR = 70;
/** Rand ringsum: Beben, Rückstoß und der weiche Schattenrand, m */ const SPARE = 0.9, /** Zuschlag beim Fassen, damit beim Zoomen nicht jedes Bild neu gefasst wird */ ROOM = 1.03, /** erst wenn der Ausschnitt um so viel zu groß ist, schrumpft er */ LOOSE = 1.12;
/** größte halbe Kantenlänge, m: Dahinter wären die Schatten zu grob */ const MOST = 36;
const P = new THREE.Vector3(), CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/**
 * Ausschnitt der Schattenkarte: genau der Boden, den das Bild zeigt. Nach oben sieht man weiter als nach unten, darum liegt seine Mitte nicht am Helden. Früher stand er dort mit festem Anteil:
 * In den oberen Bildecken fehlte jeder Schatten und sprang beim Gehen ins Bild.
 */
export class SunFrame {
  /** halbe Kantenlängen */ x = 0; y = 0; /** Mitte ab dem Blickpunkt, entlang der drei Achsen des Lichts */ u = 0; v = 0; w = 0; /** halbe Tiefe des Bodens entlang des Lichts */ deep = 0;
  private lo = new Float64Array(3); private hi = new Float64Array(3);
  /** Achsen des Lichts: quer, längs, zur Sonne. Wahr, wenn sich der Ausschnitt geändert hat */
  fit(cam: THREE.Camera, f: THREE.Vector3, X: THREE.Vector3, Y: THREE.Vector3, Z: THREE.Vector3): boolean {
    const { lo, hi } = this, o = cam.matrixWorld.elements; lo.fill(Infinity); hi.fill(-Infinity);
    for (const [cx, cy] of CORNERS) for (const level of LEVELS) {
      P.set(cx, cy, 0.5).unproject(cam); P.x -= o[12]!; P.y -= o[13]!; P.z -= o[14]!; P.normalize(); P.multiplyScalar(P.y < 0 ? Math.min(FAR, (o[13]! - level) / -P.y) : FAR); P.x += o[12]! - f.x; P.y += o[13]! - f.y; P.z += o[14]! - f.z;
      for (let k = 0; k < 3; k++) { const q = P.dot(k ? (k > 1 ? Z : Y) : X); if (q < lo[k]!) lo[k] = q; if (q > hi[k]!) hi[k] = q; }
    }
    // Zu weiter Blick (flache Kamera, äußerster Zoom): um den Blickpunkt herum verkleinert
    const k = Math.min(1, (MOST - SPARE) / Math.max((hi[0]! - lo[0]!) / 2, (hi[1]! - lo[1]!) / 2)); for (let i = 0; i < 3; i++) { lo[i]! *= k; hi[i]! *= k; }
    const x = (hi[0]! - lo[0]!) / 2 + SPARE, y = (hi[1]! - lo[1]!) / 2 + SPARE, u = (hi[0]! + lo[0]!) / 2, v = (hi[1]! + lo[1]!) / 2;
    if (Math.abs(u - this.u) + x <= this.x + 1e-3 && Math.abs(v - this.v) + y <= this.y + 1e-3 && this.x <= x * LOOSE && this.y <= y * LOOSE) return false;
    this.x = Math.min(MOST, x * ROOM); this.y = Math.min(MOST, y * ROOM); this.u = u; this.v = v; this.w = (hi[2]! + lo[2]!) / 2; this.deep = (hi[2]! - lo[2]!) / 2; return true;
  }
}
