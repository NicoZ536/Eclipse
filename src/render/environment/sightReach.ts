/**
 * Reicht ein Ding wirklich in ein offenes Sichtfenster? Das Vorsieben (render/sightCut.ts) rechnet mit Kugeln, die im Wind auf Meter anwachsen: Mehr als die Hälfte der so gewählten Dinge blendete nichts aus,
 * zeichnete sich aber einzeln und mit `discard`. Hier zählen die Dreiecke selbst. Der Wind ist nachgerechnet (WIND_GLSL in core/world.ts), eigene Bewegung zählt mit ihrem größten Ausschlag.
 */
import type * as THREE from 'three';
import type { WorldUniforms } from '../core/world';

/** Ungenauigkeit der Ecken in Metern: Detailstufen ziehen Punkte bis zu 0,11 m weit (geo/stages.ts) */ const LOOSE = 0.16;
/** Darunter bleibt die Fläche immer voll (sightPattern: Höhe 0,4, Zacken höchstens 0,17) */ const FOOT = 0.23;
/** je Ecke Bildlage und x in der Welt; daneben y und z */ const TRI = new Float64Array(9), HOLD = new Float64Array(6);

/** Ein Häufchen: `corners` Eckennummern, `sway` größter eigener Ausschlag, `rim` Rand um die Fenster, `win` und `wins` aus SightCut.windows, `moving` = bewegtes Netz, dessen Wind einen anderen Anker hat */
export function reaches(u: Pick<WorldUniforms, 'uMood' | 'uTime' | 'uMotion'>, cam: THREE.Camera, g: THREE.BufferGeometry, matrix: THREE.Matrix4, moving: boolean, corners: Uint32Array, sway: number, rim: number, win: Float64Array, wins: number): boolean {
  const { uMood, uTime, uMotion } = u, p = g.attributes.position!, mat = g.attributes.aMat, w = matrix.elements, { sin, cos, sqrt, min, max } = Math, storm = uMood.value.w, t = uTime.value, X = w[12]!, Z = w[14]!, ph = X * 0.35 + Z * 0.27, gust = (0.5 + 0.5 * sin(t * 0.7 - X * 0.17 - Z * 0.11 + 1.3 * sin(t * 0.23 + Z * 0.04))) ** 2, big = 0.45 + 1.25 * gust, small = (0.1 + 0.16 * gust) * uMotion.value, E = cam.matrixWorldInverse.elements;
  const scale = max(1, matrix.getMaxScaleOnAxis()), loose = (LOOSE + sway * max(1, storm)) * scale;
  for (let i = 0; i < corners.length; i += 3) {
    let top = -1e9, near = 1e9, wide = 0; for (let k = 0; k < 3; k++) {
      const v = corners[i + k]!, a = p.getX(v), b = p.getY(v), c = p.getZ(v), soft = mat ? mat.getY(v) : 0, y = w[1]! * a + w[5]! * b + w[9]! * c + w[13]!; let x = w[0]! * a + w[4]! * b + w[8]! * c + X, z = w[2]! * a + w[6]! * b + w[10]! * c + Z;
      if (soft > 0) { if (moving) return true; const wx = x, wz = z; x += ((sin(t * 1.5 + ph + y * 0.4) * big + 0.5 * gust) * storm + sin(t * 5.1 + wx * 2 + wz) * small) * soft; z += ((cos(t * 1.2 + ph * 1.3) * big + 0.3 * gust) * storm + cos(t * 4.3 + wz * 2.3 - wx) * small) * soft; }
      const d = -(E[2]! * x + E[6]! * y + E[10]! * z + E[14]!); if (d < 1) return true; TRI[k * 3] = (E[0]! * x + E[4]! * y + E[8]! * z + E[12]!) / d; TRI[k * 3 + 1] = (E[1]! * x + E[5]! * y + E[9]! * z + E[13]!) / d; near = min(near, d); wide = max(wide, sqrt(TRI[k * 3]! ** 2 + TRI[k * 3 + 1]! ** 2)); top = max(top, y); TRI[k * 3 + 2] = x; HOLD[k * 2] = y; HOLD[k * 2 + 1] = z;
    }
    if (top < FOOT - loose) continue; const reach = (loose / max(0.1, near - loose)) * (1 + wide);
    for (let k = 0; k < wins; k++) {
      const q = k * 8, far = 1 + rim + reach * win[q + 4]!; let front = -1e9; for (let j = 0; j < 3; j++) front = max(front, TRI[j * 3 + 2]! * win[q + 5]! + HOLD[j * 2 + 1]! * win[q + 6]! - win[q + 7]! + 0.5 * max(0, HOLD[j * 2]! - 1)); if (front + 1.5 * loose < -rim / 4) continue;
      // Abstand des Dreiecks zur Fenstermitte, gemessen in Halbachsen
      let inside = 0, best = 1e9; for (let j = 0; j < 3; j++) { const n = ((j + 1) % 3) * 3, ax = (TRI[j * 3]! - win[q]!) * win[q + 2]!, ay = (TRI[j * 3 + 1]! - win[q + 1]!) * win[q + 3]!, dx = (TRI[n]! - win[q]!) * win[q + 2]! - ax, dy = (TRI[n + 1]! - win[q + 1]!) * win[q + 3]! - ay, s = min(1, max(0, -(ax * dx + ay * dy) / max(1e-12, dx * dx + dy * dy))), cx = ax + dx * s, cy = ay + dy * s; best = min(best, cx * cx + cy * cy); inside += ax * dy - ay * dx > 0 ? 1 : -1; }
      if (Math.abs(inside) === 3 || best <= far * far) return true;
    }
  } return false;
}
