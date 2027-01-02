/**
 * Reicht ein Ding wirklich in ein offenes Sichtfenster? Das Vorsieben (render/sightCut.ts) rechnet mit Kugeln, die im Wind auf Meter anwachsen: Mehr als die Hälfte der so gewählten Dinge blendete nichts aus,
 * zeichnete sich aber einzeln und mit `discard`, und im dichten Wald reichten die Plätze dann nicht mehr für die Bäume, die den Helden verdeckten. Hier zählen die Dreiecke selbst.
 * Der Wind ist nachgerechnet (WIND_GLSL in core/world.ts), eigene Bewegung zählt mit ihrem größten Ausschlag.
 */
import type * as THREE from 'three';
import type { WorldUniforms } from '../core/world';
import { finishSteps, type Steps } from '../figures/core/tables';
import { PILE, type Fine, type Piles } from '../sightCut';

/** Ungenauigkeit der Ecken in Metern: Detailstufen ziehen Punkte bis zu 0,11 m weit (geo/stages.ts) */ const LOOSE = 0.16;
/** Darunter bleibt die Fläche immer voll (sightPattern: Höhe 0,4, Zacken höchstens 0,17) */ const FOOT = 0.23;
const { sin, cos, sqrt, min, max, abs } = Math, DIRECT = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): a is THREE.BufferAttribute => (a as THREE.BufferAttribute).isBufferAttribute && !a.normalized && a.itemSize === 3;
/** So viele Dreiecke prüft die zweite Runde zusammen: Ein Blatt besteht aus zweien, die hintereinander liegen */ const PAIR = 2, PAIRS = PILE / PAIR;
/** je Ecke eines Paars Bildlage (Tangenten), Höhe, Weltlage, Abstand zur Kamera und Ausladung im Bild */ const TX = new Float64Array(6), TY = new Float64Array(6), WX = new Float64Array(6), WY = new Float64Array(6), WZ = new Float64Array(6), AWAY = new Float64Array(6), WIDE = new Float64Array(6);
/** Quader: Mitte (je `step` Zahlen), halbe Kanten, größte und kleinste Nachgiebigkeit darin */
interface Boxes { mid: Float32Array; step: number; half: Float32Array; soft: Float32Array; calm: Float32Array }
const pairsOf = new WeakMap<Piles, Boxes>();
/** Quader je Paar; entsteht beim ersten genauen Blick auf ein Modell */
const pairs = (p: Piles, geo: THREE.BufferGeometry): Boxes => pairsOf.get(p) ?? (finishSteps(pairSteps(p, geo)), pairsOf.get(p)!);
/** dasselbe in Schritten */
export function* pairSteps(p: Piles, geo: THREE.BufferGeometry): Steps {
  if (pairsOf.has(p)) return; const { index } = p, n = p.n * PAIRS, pos = geo.attributes.position!, mat = geo.attributes.aMat, b: Boxes = { mid: new Float32Array(n * 3), step: 3, half: new Float32Array(n * 3), soft: new Float32Array(n), calm: new Float32Array(n) };
  for (let i = 0; i * PAIR * 3 < index.length; i++) {
    if (i % 500 === 499) yield;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, most = 0, least = mat ? Infinity : 0;
    for (let k = i * PAIR * 3, to = min(index.length, k + PAIR * 3); k < to; k++) { const v = index[k]!, x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v); x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); z0 = min(z0, z); z1 = max(z1, z); if (mat) { const s = mat.getY(v); most = max(most, s); least = min(least, s); } }
    b.mid[i * 3] = (x0 + x1) / 2; b.mid[i * 3 + 1] = (y0 + y1) / 2; b.mid[i * 3 + 2] = (z0 + z1) / 2; b.half[i * 3] = (x1 - x0) / 2; b.half[i * 3 + 1] = (y1 - y0) / 2; b.half[i * 3 + 2] = (z1 - z0) / 2; b.soft[i] = most; b.calm[i] = least;
  } pairsOf.set(p, b);
}
interface Target { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }

export class Reach implements Fine {
  wind = 0; private hits = new WeakMap<Target, number>(); private s!: Target; private moving = false; private cam!: THREE.Camera; /** Zeit, Stärke, Bö und die beiden Ausschläge des Winds an diesem Ding */ private t = 0; private storm = 0; private gust = 0; private big = 0; private small = 0; /** größter gemeinsamer Ausschlag je Einheit Nachgiebigkeit, ohne Sturm */ private push = 0; /** … und der Ausschlag in z, der für alle Ecken gleich ist */ private wander = 0; private scale = 1; /** vom Ding in den Kameraraum */ private view = new Float64Array(12); private ph = 0;
  ready(p: Piles) { return pairsOf.has(p); }
  get last() { return this.hits.get(this.s) ?? -1; } set last(i: number) { this.hits.set(this.s, i); }
  /** Auf ein Ding richten; `moving` = bewegtes Netz, dessen Wind einen anderen Anker hat */
  aim(u: Pick<WorldUniforms, 'uMood' | 'uTime' | 'uMotion'>, cam: THREE.Camera, s: Target, moving: boolean): this {
    const e = s.matrix.elements, X = e[12]!, Z = e[14]!, t = (this.t = u.uTime.value), g = (this.gust = (0.5 + 0.5 * sin(t * 0.7 - X * 0.17 - Z * 0.11 + 1.3 * sin(t * 0.23 + Z * 0.04))) ** 2); this.s = s; this.cam = cam; this.moving = moving; this.ph = X * 0.35 + Z * 0.27; this.storm = u.uMood.value.w; this.big = 0.45 + 1.25 * g; this.small = (0.1 + 0.16 * g) * u.uMotion.value;
    { const V = this.view, M = cam.matrixWorldInverse.elements; for (let c = 0; c < 12; c += 4) for (let r = 0; r < 3; r++) V[c + r] = M[r]! * e[c]! + M[r + 4]! * e[c + 1]! + M[r + 8]! * e[c + 2]!; } this.scale = s.matrix.getMaxScaleOnAxis(); this.push = sqrt((this.big + 0.5 * g) ** 2 + (this.big + 0.3 * g) ** 2); this.wander = (cos(t * 1.2 + this.ph * 1.3) * this.big + 0.3 * g) * this.storm; this.wind = moving ? 0 : this.push * this.storm + 1.42 * this.small + 1e-6; return this;
  }
  /**
   * Erst der Quader des Häufchens, dann der jedes Paars, zuletzt die Dreiecke selbst. Ein Quader schließt alles ein, was die Dreiecke darin erreichen, auch deren Zuschläge; im dichten Wald scheiden so fast alle aus.
   */
  test(p: Piles, i: number, rim: number, win: Float64Array, wins: number): boolean {
    const loose = (LOOSE + p.sway[i]! * max(1, this.storm)) * max(1, this.scale); if (this.moving && p.soft[i]! > 0) return true;
    const whole = this.whole; whole.mid = p.balls; whole.half = p.half; whole.soft = p.soft; whole.calm = p.calm; if (!this.nears(whole, i, loose, rim, win, wins)) return false;
    const { index } = p, fine = pairs(p, this.s.geo); for (let q = i * PAIRS; q < (i + 1) * PAIRS && q * PAIR * 3 < index.length; q++) if (this.nears(fine, q, loose, rim, win, wins) && this.hit(index, q * PAIR * 3, min(index.length, (q + 1) * PAIR * 3), loose, rim, win, wins)) return true; return false;
  }
  private whole: Boxes = { mid: new Float32Array(0), step: 4, half: new Float32Array(0), soft: new Float32Array(0), calm: new Float32Array(0) };
  /** Kann etwas in diesem Quader ein Fenster erreichen? Er steht dort, wohin der Wind ihn gerade trägt: Gemeinsam schiebt er alle Ecken fast gleich weit, übrig bleibt nur, worin sie sich unterscheiden. */
  private nears({ mid: at, step, half, soft, calm }: Boxes, i: number, loose: number, rim: number, win: Float64Array, wins: number): boolean {
    const { t, storm, big, ph, wander, view: V } = this, w = this.s.matrix.elements, E = this.cam.matrixWorldInverse.elements, a = at[i * step]!, b = at[i * step + 1]!, c = at[i * step + 2]!, hx = half[i * 3]!, hy = half[i * 3 + 1]!, hz = half[i * 3 + 2]!, most = soft[i]!, mid = (most + calm[i]!) / 2;
    const y = w[1]! * a + w[5]! * b + w[9]! * c + w[13]!, wy = abs(w[1]! * hx) + abs(w[5]! * hy) + abs(w[9]! * hz), /* so weit weicht eine Ecke vom gemeinsamen Ausschlag ab */ rest = (most > 0 ? ((most - mid) * this.push + mid * big * min(2, 0.4 * wy)) * storm + most * this.small * 1.42 : 0) + 1e-3;
    const x = w[0]! * a + w[4]! * b + w[8]! * c + w[12]! + (mid ? (sin(t * 1.5 + ph + y * 0.4) * big + 0.5 * this.gust) * storm * mid : 0), z = w[2]! * a + w[6]! * b + w[10]! * c + w[14]! + wander * mid, d = -(E[2]! * x + E[6]! * y + E[10]! * z + E[14]!), ez = abs(V[2]! * hx) + abs(V[6]! * hy) + abs(V[10]! * hz) + rest, near = d - ez; if (near <= 1.01) return true;
    const cx = E[0]! * x + E[4]! * y + E[8]! * z + E[12]!, cy = E[1]! * x + E[5]! * y + E[9]! * z + E[13]!, ex = abs(V[0]! * hx) + abs(V[4]! * hy) + abs(V[8]! * hz) + rest, ey = abs(V[1]! * hx) + abs(V[5]! * hy) + abs(V[9]! * hz) + rest, away = d + ez;
    // Rechteck im Bild, in dem jeder Punkt des Quaders liegt
    const x0 = (cx - ex) / (cx < ex ? near : away), x1 = (cx + ex) / (cx > -ex ? near : away), y0 = (cy - ey) / (cy < ey ? near : away), y1 = (cy + ey) / (cy > -ey ? near : away), mx = max(-x0, x1), my = max(-y0, y1), reach = (loose / max(0.1, near - loose)) * (1 + sqrt(mx * mx + my * my));
    for (let k = 0; k < wins; k++) {
      const q = k * 8, dx = max(0, x0 - win[q]!, win[q]! - x1) * win[q + 2]!, dy = max(0, y0 - win[q + 1]!, win[q + 1]! - y1) * win[q + 3]!, far = 1 + rim + reach * win[q + 4]!; if (dx * dx + dy * dy > far * far) continue;
      const wx = abs(w[0]! * hx) + abs(w[4]! * hy) + abs(w[8]! * hz) + rest, wz = abs(w[2]! * hx) + abs(w[6]! * hy) + abs(w[10]! * hz) + rest; if (x * win[q + 5]! + z * win[q + 6]! + abs(win[q + 5]!) * wx + abs(win[q + 6]!) * wz - win[q + 7]! + 0.5 * max(0, y + wy - 1) + 1.5 * loose >= -rim / 4 - 1e-6) return true;
    } return false;
  }
  /** Erreicht eines der Dreiecke aus den Ecken `from` bis `to` ein Fenster? */
  private hit(index: Uint32Array, from: number, to: number, loose: number, rim: number, win: Float64Array, wins: number): boolean {
    const { t, storm, big, small, ph, wander } = this, { geo, matrix } = this.s, w = matrix.elements, E = this.cam.matrixWorldInverse.elements, sg = 0.5 * this.gust, pos = geo.attributes.position!, mat = geo.attributes.aMat, flat = DIRECT(pos) ? pos.array : null, bytes = mat && (mat as THREE.BufferAttribute).isBufferAttribute && mat.normalized && mat.itemSize === 4 && mat.array instanceof Uint8Array ? mat.array : null;
    for (let k = 0; k < to - from; k++) {
      const v = index[from + k]!; let same = 0; while (same < k && index[from + same] !== v) same++; if (same < k) { TX[k] = TX[same]!; TY[k] = TY[same]!; WX[k] = WX[same]!; WY[k] = WY[same]!; WZ[k] = WZ[same]!; AWAY[k] = AWAY[same]!; WIDE[k] = WIDE[same]!; continue; }
      const a = flat ? flat[v * 3]! : pos.getX(v), b = flat ? flat[v * 3 + 1]! : pos.getY(v), c = flat ? flat[v * 3 + 2]! : pos.getZ(v), give = bytes ? bytes[v * 4 + 1]! / 255 : mat ? mat.getY(v) : 0, y = w[1]! * a + w[5]! * b + w[9]! * c + w[13]!; let x = w[0]! * a + w[4]! * b + w[8]! * c + w[12]!, z = w[2]! * a + w[6]! * b + w[10]! * c + w[14]!;
      if (give > 0) { const wx = x, wz = z; x += ((sin(t * 1.5 + ph + y * 0.4) * big + sg) * storm + sin(t * 5.1 + wx * 2 + wz) * small) * give; z += (wander + cos(t * 4.3 + wz * 2.3 - wx) * small) * give; }
      const d = -(E[2]! * x + E[6]! * y + E[10]! * z + E[14]!); if (d < 1) return true; const tx = (E[0]! * x + E[4]! * y + E[8]! * z + E[12]!) / d, ty = (E[1]! * x + E[5]! * y + E[9]! * z + E[13]!) / d; TX[k] = tx; TY[k] = ty; WX[k] = x; WY[k] = y; WZ[k] = z; AWAY[k] = d; WIDE[k] = tx * tx + ty * ty;
    }
    for (let f = 0; f < to - from; f += 3) {
      if (max(WY[f]!, WY[f + 1]!, WY[f + 2]!) < FOOT - loose) continue; const reach = (loose / max(0.1, min(AWAY[f]!, AWAY[f + 1]!, AWAY[f + 2]!) - loose)) * (1 + sqrt(max(WIDE[f]!, WIDE[f + 1]!, WIDE[f + 2]!)));
      for (let k = 0; k < wins; k++) {
        const q = k * 8, far = 1 + rim + reach * win[q + 4]!; let front = -1e9; for (let v = f; v < f + 3; v++) front = max(front, WX[v]! * win[q + 5]! + WZ[v]! * win[q + 6]! - win[q + 7]! + 0.5 * max(0, WY[v]! - 1)); if (front + 1.5 * loose < -rim / 4) continue;
        // Abstand des Dreiecks zur Fenstermitte, gemessen in Halbachsen
        let inside = 0, best = 1e9; for (let j = 0; j < 3; j++) { const v = f + j, u = f + ((j + 1) % 3), ax = (TX[v]! - win[q]!) * win[q + 2]!, ay = (TY[v]! - win[q + 1]!) * win[q + 3]!, dx = (TX[u]! - win[q]!) * win[q + 2]! - ax, dy = (TY[u]! - win[q + 1]!) * win[q + 3]! - ay, s = min(1, max(0, -(ax * dx + ay * dy) / max(1e-12, dx * dx + dy * dy))), cx = ax + dx * s, cy = ay + dy * s; best = min(best, cx * cx + cy * cy); inside += ax * dy - ay * dx > 0 ? 1 : -1; }
        if (inside === 3 || inside === -3 || best <= far * far) return true;
      }
    } return false;
  }
}
