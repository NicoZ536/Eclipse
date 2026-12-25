import * as THREE from 'three';

const PV = new THREE.Matrix4(), CORNER = new THREE.Vector3(), CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, /** weiter reicht kein Blick auf den Boden */ FAR = 120;
/** Abstand am Boden, längs der Bildhöhe (Diagonale x = z, die Kamera dreht sich nie) um den Anteil `pull` gestaucht */
export const squeezed = (dx: number, dz: number, pull: number): number => { const s = (dx + dz) * 0.5 * pull; return Math.sqrt((dx - s) ** 2 + (dz - s) ** 2); };
/**
 * Bildausschnitt mit Vorrat: Was `sees` bejaht, bleibt gültig, bis sich eine Ecke des sichtbaren Bodens um mehr als `spare` Meter bewegt hat. So wird eine Auswahl nur alle
 * paar Schritte neu getroffen und nichts fehlt am Bildrand, gleich ob die Kamera läuft, zoomt, bebt oder das Fenster sich ändert.
 */
export class HeldView {
  private planes = Array.from({ length: 4 }, () => new THREE.Plane()); private fr = new THREE.Frustum(); private at = new Float64Array(10).fill(1e9); private now = new Float64Array(10);
  constructor(readonly spare: number) {}
  /** Prüfen und bei Bedarf neu fassen; true = die Auswahl muss neu getroffen werden */
  turn(cam: THREE.Camera, focus: THREE.Vector3): boolean {
    const { now, at } = this; CORNERS.forEach(([x, y], i) => { const e = cam.matrixWorld.elements, d = CORNER.set(x, y, 0.5).unproject(cam), ox = e[12]!, oy = e[13]!, oz = e[14]!; d.x -= ox; d.y -= oy; d.z -= oz; d.normalize(); const t = d.y < 0 ? Math.min(FAR, oy / -d.y) : FAR; now[i * 2] = ox + d.x * t; now[i * 2 + 1] = oz + d.z * t; }); now[8] = focus.x; now[9] = focus.z;
    let far = false; for (let i = 0; i < 10; i += 2) if (!((now[i]! - at[i]!) ** 2 + (now[i + 1]! - at[i + 1]!) ** 2 <= this.spare ** 2)) far = true; if (!far) return false;
    at.set(now); this.fr.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); for (let i = 0; i < 4; i++) this.planes[i]!.copy(this.fr.planes[i]!); return true;
  }
  /** Berührt die Kugel den Ausschnitt samt Vorrat? */
  sees(x: number, y: number, z: number, r: number): boolean { const far = -r - this.spare; for (const { normal: n, constant } of this.planes) if (n.x * x + n.y * y + n.z * z + constant < far) return false; return true; }
  /** Abstand zur Bildmitte am Boden beim letzten Fassen, abzüglich Vorrat: So nah kann die Stelle bis zum nächsten Fassen kommen */
  nearest(x: number, z: number, /** Stauchung längs der Bildhöhe, siehe `squeezed` */ pull = 0): number { return squeezed(x - this.at[8]!, z - this.at[9]!, pull) - this.spare; }
}
