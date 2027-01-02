import * as THREE from 'three';
import { FLOOR, SLACK } from '../core/shadowPass';

const M = new THREE.Matrix4(), /** Runden der Detailstufen und Rechengenauigkeit, m */ SLOP = 0.02, same = (l: Float64Array, o: number, v: THREE.Vector3) => Math.abs(l[o]! - v.x) + Math.abs(l[o + 1]! - v.y) + Math.abs(l[o + 2]! - v.z) < 1e-6;
/** Punkte eines Modells im Stapel, dazu je Punkt, wie weit ihn der Vertexschritt höchstens verschiebt (m, bei Maßstab 1). `free`: Rauch, Funken oder Drehendes, dort gilt nur die Kugel */
export interface Cloud { at: ArrayLike<number>; from: number; to: number; drift: Float32Array | null; free: boolean }
/** Seiten des Bilds und des Lampenausschnitts: so viele der sechs Ebenen werden je Ding genau vermessen */ const SIDES = 4;
/**
 * Ein Ausschnitt (Bild oder Lampe) und die Frage, ob ein Ding ihn berührt. Rechnet nur in festen Zahlenfeldern, damit bei laufender Kamera kein Speichermüll entsteht.
 * Zuerst zählt die Hüllkugel. Mit `cloud` wird genauer gefragt: Wie weit reicht das Ding wirklich in Richtung der Ebene? Die Kugel eines Baums oder einer Mauer ragt weit ins Bild,
 * wenn das Ding längst draußen ist. Die Kamera dreht sich beim Spielen nie, die Richtungen der Ebenen bleiben also gleich, und jedes Ding wird je Ebene nur einmal vermessen, wenn es
 * zum ersten Mal auf ihr liegt. Dreht sich der Blick doch (Beben, Gespräch), gilt so lange die Kugel. Neu vermessen wird erst, wenn er in der neuen Lage zur Ruhe kommt; nach einem
 * Beben gelten die alten Maße weiter.
 */
export class Gate {
  /** je Ebene Richtung und Abstand */ readonly eq = new Float64Array(24); /** je Ebene, wie viel ein Meter Schattenweg der Ebene näher bringt */ private lean = new Float64Array(6); /** Meter Schattenweg je Meter Höhe; 0 = nur das Ding selbst */ private fall = 0; private extra = 0;
  /** gemessene Reichweite je Ebene und Ding, NaN = noch nicht */ private r: Float32Array | null; /** Richtungen, für die gemessen ist */ private n = new Float64Array(SIDES * 3).fill(NaN); /** zuletzt gesehene */ private last = new Float64Array(SIDES * 3).fill(NaN); private calm = new Uint8Array(6);
  constructor(private cap: number, private mesh: THREE.BatchedMesh | null, /** Hüllkugeln */ private balls: Float64Array, private cloud: ((id: number) => Cloud) | null, /** Höhe des tiefsten Bodens, auf den der Schatten eines Dings fallen kann; einmal je Ding gefragt. Ohne Angabe der Grund der Abgründe */ private floorOf: ((id: number) => number) | null = null) { this.foot = floorOf ? new Float32Array(cap).fill(NaN) : null; this.r = cloud ? new Float32Array(cap * SIDES).fill(NaN) : null; }
  private foot: Float32Array | null;
  /** Lichtrichtung, für die die Schattenreichweiten gemessen sind, zuletzt gesehene, und ob sie gerade gelten */ private sun = new THREE.Vector3(NaN, NaN, NaN); private was = new THREE.Vector3(NaN, NaN, NaN); private steady = false;
  aim(planes: readonly THREE.Plane[], /** Richtung des Lichts: Dann genügt es, wenn der Schatten bis zum tiefsten Grund den Ausschnitt streift */ down: THREE.Vector3 | null = null) {
    const { eq, lean, n, last, calm, r, cap } = this; this.fall = down ? -1 / down.y : 0; this.extra = down ? SLACK : 0;
    // Steht das Licht, zählt je Ding der genaue Schattenumriss. Wandert es (Sonnenaufgang), gilt so lange Hüllkugel plus Schattenweg
    if (down && this.foot) { const first = Number.isNaN(this.sun.x); if (!down.equals(this.sun) && (first || down.equals(this.was))) { this.sun.copy(down); r?.fill(NaN); } this.steady = down.equals(this.sun); this.was.copy(down); }
    planes.forEach(({ normal, constant }, k) => {
      normal.toArray(eq, k * 4); eq[k * 4 + 3] = constant; lean[k] = down ? Math.max(0, normal.dot(down)) : 0; if (!r || k >= SIDES) return; const o = k * 3, still = n[o] !== n[o] || same(last, o, normal); normal.toArray(last, o);
      if (!(calm[k] = same(n, o, normal) || still ? 1 : 0) || same(n, o, normal)) return; normal.toArray(n, o); r.fill(NaN, cap * k, cap * (k + 1));
    });
  }
  forget(id: number) { if (this.foot) this.foot[id] = NaN; if (this.r) for (let k = 0; k < SIDES; k++) this.r[this.cap * k + id] = NaN; }
  hits(id: number): boolean {
    const { eq, lean, balls, calm, r, cap, extra, foot } = this, o = id * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, ball = balls[o + 3]!; let way = 0; if (this.fall) { if (foot && foot[id] !== foot[id]) foot[id] = this.floorOf!(id); way = Math.max(0, (y + ball - (foot ? foot[id]! : FLOOR)) * this.fall); }
    for (let k = 0, q = 0; k < 6; k++, q += 4) {
      const at = eq[q]! * x + eq[q + 1]! * y + eq[q + 2]! * z + eq[q + 3]! + extra, d = at + lean[k]! * way; if (d < -ball) return false;
      const edge = foot ? at : d; /* mit eigenem Boden steckt der Schattenweg schon in der Reichweite */ if (edge < 0 && calm[k] && (!foot || this.steady)) { const i = cap * k + id; if (r![i]! !== r![i]!) this.measure(id, k); if (edge < -r![i]!) return false; }
    } return true;
  }
  /** Wie weit reicht das Ding (mit eigenem Boden auch sein Schatten) von der Mitte seiner Kugel aus in Richtung der Ebene k? Ohne Schatten höchstens so weit wie die Kugel */
  private measure(id: number, k: number) {
    const { mesh, n, balls } = this, q = id * 4, ball = balls[q + 3]!, { at, from, to, drift, free } = this.cloud!(id); mesh!.getMatrixAt(id, M); const e = M.elements, along = (l: ArrayLike<number>, o: number) => l[o]! * n[k * 3]! + l[o + 1]! * n[k * 3 + 1]! + l[o + 2]! * n[k * 3 + 2]!, a = along(e, 0), b = along(e, 4), c = along(e, 8), big = Math.max(1, M.getMaxScaleOnAxis());
    let top = free ? Infinity : -Infinity; /* je Punkt dazu sein Weg als Schatten bis zum Boden */ const way = this.foot && this.fall ? this.lean[k]! * this.fall : 0, foot = way ? this.foot![id]! : 0, ya = e[1]! * way, yb = e[5]! * way, yc = e[9]! * way, yd = (e[13]! - foot) * way; if (!free) for (let i = from, v = 0; i < to; i += 3, v++) { const h = at[i]! * a + at[i + 1]! * b + at[i + 2]! * c + (drift ? drift[v]! * big : 0) + (way ? Math.max(0, at[i]! * ya + at[i + 1]! * yb + at[i + 2]! * yc + yd) : 0); if (h > top) top = h; }
    this.r![this.cap * k + id] = Math.min(way ? Infinity : ball, top + along(e, 12) - along(balls, q) + SLOP * big);
  }
}
