/**
 * Reicht ein Ding wirklich in ein offenes Sichtfenster? Das Vorsieben (render/sightCut.ts) rechnet mit Kugeln, die im Wind auf Meter anwachsen: Mehr als die Hälfte der so gewählten Dinge blendete nichts aus,
 * zeichnete sich aber einzeln und mit `discard`, und im dichten Wald reichten die Plätze dann nicht mehr für die Bäume, die den Helden verdeckten. Hier zählen die Dreiecke selbst.
 * Der Wind ist nachgerechnet (WIND_GLSL in core/world.ts), eigene Bewegung zählt mit ihrem größten Ausschlag.
 */
import type * as THREE from 'three';
import type { WorldUniforms } from '../core/world';
import type { Fine } from '../sightCut';

/** Ungenauigkeit der Ecken in Metern: Detailstufen ziehen Punkte bis zu 0,11 m weit (geo/stages.ts) */ const LOOSE = 0.16;
/** Darunter bleibt die Fläche immer voll (sightPattern: Höhe 0,4, Zacken höchstens 0,17) */ const FOOT = 0.23;
const { sin, cos, sqrt, min, max } = Math, DIRECT = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): a is THREE.BufferAttribute => (a as THREE.BufferAttribute).isBufferAttribute && !a.normalized && a.itemSize === 3;
/** je Ecke Bildlage (Tangenten), Höhe und Weltlage */ const TX = new Float64Array(3), TY = new Float64Array(3), WX = new Float64Array(3), WY = new Float64Array(3), WZ = new Float64Array(3);
interface Target { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }

export class Reach implements Fine {
  wind = 0; private hits = new WeakMap<Target, number>(); private s!: Target; private moving = false; private cam!: THREE.Camera; /** Zeit, Stärke, Bö und die beiden Ausschläge des Winds an diesem Ding */ private t = 0; private storm = 0; private gust = 0; private big = 0; private small = 0; private ph = 0;
  get last() { return this.hits.get(this.s) ?? -1; } set last(i: number) { this.hits.set(this.s, i); }
  /** Auf ein Ding richten; `moving` = bewegtes Netz, dessen Wind einen anderen Anker hat */
  aim(u: Pick<WorldUniforms, 'uMood' | 'uTime' | 'uMotion'>, cam: THREE.Camera, s: Target, moving: boolean): this {
    const e = s.matrix.elements, X = e[12]!, Z = e[14]!, t = (this.t = u.uTime.value), g = (this.gust = (0.5 + 0.5 * sin(t * 0.7 - X * 0.17 - Z * 0.11 + 1.3 * sin(t * 0.23 + Z * 0.04))) ** 2); this.s = s; this.cam = cam; this.moving = moving; this.ph = X * 0.35 + Z * 0.27; this.storm = u.uMood.value.w; this.big = 0.45 + 1.25 * g; this.small = (0.1 + 0.16 * g) * u.uMotion.value;
    this.wind = moving ? 0 : sqrt((this.big + 0.5 * g) ** 2 + (this.big + 0.3 * g) ** 2) * this.storm + 1.42 * this.small + 1e-6; return this;
  }
  test(corners: Uint32Array, from: number, to: number, sway: number, rim: number, win: Float64Array, wins: number): boolean {
    const { t, storm, gust, big, small, ph, moving } = this, sg = 0.5 * gust, cg = 0.3 * gust, cz = cos(t * 1.2 + ph * 1.3) * big, { geo, matrix } = this.s, p = geo.attributes.position!, mat = geo.attributes.aMat, at = DIRECT(p) ? p.array : null, bytes = mat && (mat as THREE.BufferAttribute).isBufferAttribute && mat.normalized && mat.itemSize === 4 && mat.array instanceof Uint8Array ? mat.array : null, w = matrix.elements, E = this.cam.matrixWorldInverse.elements, X = w[12]!, Z = w[14]!;
    const loose = (LOOSE + sway * max(1, storm)) * max(1, matrix.getMaxScaleOnAxis());
    for (let i = from; i < to; i += 3) {
      let top = -1e9, near = 1e9, wide = 0; for (let k = 0; k < 3; k++) {
        const v = corners[i + k]!, a = at ? at[v * 3]! : p.getX(v), b = at ? at[v * 3 + 1]! : p.getY(v), c = at ? at[v * 3 + 2]! : p.getZ(v), soft = bytes ? bytes[v * 4 + 1]! / 255 : mat ? mat.getY(v) : 0, y = w[1]! * a + w[5]! * b + w[9]! * c + w[13]!; let x = w[0]! * a + w[4]! * b + w[8]! * c + X, z = w[2]! * a + w[6]! * b + w[10]! * c + Z;
        if (soft > 0) { if (moving) return true; const wx = x, wz = z; x += ((sin(t * 1.5 + ph + y * 0.4) * big + sg) * storm + sin(t * 5.1 + wx * 2 + wz) * small) * soft; z += ((cz + cg) * storm + cos(t * 4.3 + wz * 2.3 - wx) * small) * soft; }
        const d = -(E[2]! * x + E[6]! * y + E[10]! * z + E[14]!); if (d < 1) return true; const tx = (E[0]! * x + E[4]! * y + E[8]! * z + E[12]!) / d, ty = (E[1]! * x + E[5]! * y + E[9]! * z + E[13]!) / d; TX[k] = tx; TY[k] = ty; WX[k] = x; WY[k] = y; WZ[k] = z; near = min(near, d); wide = max(wide, tx * tx + ty * ty); top = max(top, y);
      }
      if (top < FOOT - loose) continue; const reach = (loose / max(0.1, near - loose)) * (1 + sqrt(wide));
      for (let k = 0; k < wins; k++) {
        const q = k * 8, far = 1 + rim + reach * win[q + 4]!; let front = -1e9; for (let j = 0; j < 3; j++) front = max(front, WX[j]! * win[q + 5]! + WZ[j]! * win[q + 6]! - win[q + 7]! + 0.5 * max(0, WY[j]! - 1)); if (front + 1.5 * loose < -rim / 4) continue;
        // Abstand des Dreiecks zur Fenstermitte, gemessen in Halbachsen
        let inside = 0, best = 1e9; for (let j = 0; j < 3; j++) { const n = (j + 1) % 3, ax = (TX[j]! - win[q]!) * win[q + 2]!, ay = (TY[j]! - win[q + 1]!) * win[q + 3]!, dx = (TX[n]! - win[q]!) * win[q + 2]! - ax, dy = (TY[n]! - win[q + 1]!) * win[q + 3]! - ay, s = min(1, max(0, -(ax * dx + ay * dy) / max(1e-12, dx * dx + dy * dy))), cx = ax + dx * s, cy = ay + dy * s; best = min(best, cx * cx + cy * cy); inside += ax * dy - ay * dx > 0 ? 1 : -1; }
        if (inside === 3 || inside === -3 || best <= far * far) return true;
      }
    } return false;
  }
}
