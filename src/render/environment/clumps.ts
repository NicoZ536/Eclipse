import * as THREE from 'three';
import type { Cloud } from './gate';
import type { StageInfo } from '../geo/stages';

/** Aus: Jedes Ding wird ganz gezeichnet. Zum Vergleichen in der Laufprobe; gilt ab dem nächsten Bild */ export const trimming = { off: false };
/** So oft wird ein Modell halbiert, also höchstens 32 Klumpen und einer für die Unterseiten, aber keiner mit weniger Dreiecken als `FEW` */ const DEPTH = 5, FEW = 24, MOST = (1 << DEPTH) + 1;
/** Modelle mit weniger Dreiecken bleiben ganz */ const LEAST = 200, /** so viele muss ein Zuschnitt sparen und jede weitere Lücke darin: Jeder Abschnitt ist auf dem Telefon ein eigener Zeichenbefehl */ WORTH = 80, GAP = 56, /** höchstens so viele Abschnitte je Ding */ PARTS = 4;
/** so viele waagerechte Richtungen misst die Hülle eines Klumpens */ const WAYS = 16, /** Werte je Hülle: Reichweite je Richtung, unten, oben, Weg im Wind (m der Welt) */ HULL = WAYS + 3;
/** Vorrat über den Bildrand hinaus (m), und so weit darf das Bild wandern, bevor alle Zuschnitte neu entstehen: Beim Laufen ändert sich die Auswahl so nur alle paar Bilder */ const SPARE = 0.45, MOVED = 0.35, /** wie in stages.ts */ LATTICE = 0.002;
const M = new THREE.Matrix4(), SIN = Float64Array.from({ length: WAYS }, (_, i) => Math.sin((i / WAYS) * 2 * Math.PI)), COS = Float64Array.from({ length: WAYS }, (_, i) => Math.cos((i / WAYS) * 2 * Math.PI)), /** Stellen um die Bildmitte (x, z), m */ AROUND = [0, 0, 12, 12, -12, -12, 12, -12, -12, 12];
/** Wie weit reicht die Hülle ab `c` in die Richtung (u, w)? Zwischen zwei gemessenen Richtungen höchstens so weit wie ihre Summe, gewichtet nach den Anteilen */
export function reach(hull: ArrayLike<number>, c: number, u: number, w: number): number {
  let i = Math.floor((Math.atan2(u, w) / (2 * Math.PI)) * WAYS); if (i < 0) i += WAYS; i %= WAYS; const j = (i + 1) % WAYS, turn = 1 / SIN[1]!; return Math.max(0, (w * SIN[j]! - u * COS[j]!) * turn) * hull[c + i]! + Math.max(0, (u * COS[i]! - w * SIN[i]!) * turn) * hull[c + j]!;
}
/** Ordnet order[a..b) so um, dass vor der Mitte die kleineren Werte stehen (bei Gleichstand die kleinere Nummer); in den Hälften bleibt die Folge offen. Teilen statt sortieren: das meiste der Ladezeit hier */
function split(order: Int32Array, key: Float32Array, a: number, b: number): number {
  const m = (a + b) >> 1; let lo = a, hi = b - 1;
  while (lo < hi) {
    const p = order[(lo + hi) >> 1]!, k = key[p]!; let i = lo, j = hi;
    while (i <= j) { for (let q = order[i]!; key[q]! < k || (key[q] === k && q < p); q = order[++i]!); for (let q = order[j]!; key[q]! > k || (key[q] === k && q > p); q = order[--j]!); if (i <= j) { const q = order[i]!; order[i++] = order[j]!; order[j--] = q; } }
    if (m <= j) hi = j; else if (m >= i) lo = i; else break;
  }
  return m;
}
/** Hüllen der einzelnen Punkte des Modells, das gerade geordnet wird. Jeder Punkt gehört zu Klumpen mehrerer Stufen, gemessen wird er einmal */ let SPAN = new Float32Array(0);
/** Hülle des Punkts `v` in allen Formen ab `o`: Jede Stufe und alles dazwischen liegt zwischen diesen drei Orten */
function span(o: number, v: number, P: ArrayLike<number>, mid: ArrayLike<number>, far: ArrayLike<number>): void {
  SPAN.fill(-Infinity, o, o + WAYS); SPAN[o + WAYS] = Infinity; SPAN[o + WAYS + 1] = -Infinity; const a = v * 4, forms = far[a + 3]! > 0.5 ? 1 : 3;
  for (let q = 0; q < forms; q++) {
    const x = q ? (mid[a]! + (q > 1 ? far[a]! : 0)) * LATTICE : P[v * 3]!, y = q ? (mid[a + 1]! + (q > 1 ? far[a + 1]! : 0)) * LATTICE : P[v * 3 + 1]!, z = q ? (mid[a + 2]! + (q > 1 ? far[a + 2]! : 0)) * LATTICE : P[v * 3 + 2]!;
    for (let w = 0, c = o; w < WAYS / 2; w++, c++) { const d = x * SIN[w]! + z * COS[w]!; if (d > SPAN[c]!) SPAN[c] = d; if (-d > SPAN[c + WAYS / 2]!) SPAN[c + WAYS / 2] = -d; } if (y < SPAN[o + WAYS]!) SPAN[o + WAYS] = y; if (y > SPAN[o + WAYS + 1]!) SPAN[o + WAYS + 1] = y;
  }
}
/** je Detailstufe: Zahl der Klumpen, ihr Beginn in der Dreiecksliste (in Ecken, einer mehr für das Ende) und ihre Hüllen samt allen Zwischenformen der Stufen. Nach den Klumpen folgt einer aus allen Unterseiten (stages.ts), der nur zählt, wenn die Kamera sie sieht */
interface Cut { n: number[]; at: Int32Array[]; hull: Float32Array[] }
/** Abschnitte der Dreiecksliste je Ding, je Ding Platz für `PARTS` Paare aus Beginn und Länge; `n` 0 = ganz. core/drawRuns.ts zeichnet danach */
export interface Spans { n: Uint8Array; list: Int32Array; /** Paare je Ding */ room: number }

/**
 * Hohe Dinge ragen weit über den Bildrand, gezeichnet wurden sie immer ganz: Im Wald lag über die Hälfte ihrer Dreiecke außerhalb, von einem Riesenbaum am Rand oft alles bis auf ein paar Blätter. Darum liegen die Dreiecke jedes
 * größeren Modells in räumlichen Klumpen hintereinander in seiner Liste, und ein Ding am Bildrand zeichnet nur die Klumpen, die das Bild berühren. Benachbarte Klumpen stehen auch in der Liste beieinander, es werden also wenige
 * zusammenhängende Abschnitte. An den Listen auf der Grafikkarte ändert sich im Spiel nichts.
 */
export class Clumps {
  private cuts = new Map<number, Cut | null>(); readonly spans: Spans; private plane = new Float64Array(16); private on = new Uint8Array(MOST); /** Anfang und Ende der Abschnitte beim Zusammenlegen */ private a = new Int32Array(MOST); private b = new Int32Array(MOST);
  constructor(private mesh: THREE.BatchedMesh, cap: number) { this.spans = { n: new Uint8Array(cap), list: new Int32Array(cap * PARTS * 2), room: PARTS }; mesh.userData.spans = this.spans; }
  /** Listen eines Modells ordnen */
  learn(model: number, info: StageInfo, cloud: Cloud) {
    if (this.cuts.has(model)) return; if (cloud.free || info.count[1]! < LEAST * 3) { this.cuts.set(model, null); return; }
    const { attributes, index } = this.mesh.geometry, list = index!.array, P = attributes.position!.array, mid = attributes.aMid!.array, far = attributes.aFar!.array, first = (this.mesh as unknown as { _geometryInfo: { indexStart: number }[] })._geometryInfo[model]!.indexStart, v0 = cloud.from / 3, cut: Cut = { n: [], at: [], hull: [] }, /** in welcher Hülle der Punkt zuletzt steckte */ met = new Int32Array((cloud.to - cloud.from) / 3), /** seine Hülle steht schon in `SPAN` */ spanned = new Uint8Array(met.length); let lap = 0; if (SPAN.length < met.length * HULL) SPAN = new Float32Array(met.length * HULL);
    for (let s = 0; s < 3; s++) {
      const from = first + info.from[s]!, n = info.count[s]! / 3, C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], order = Int32Array.from({ length: n }, (_, t) => t), ends: number[] = [0]; for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const o = from + t * 3; C[k]![t] = P[list[o]! * 3 + k]! + P[list[o + 1]! * 3 + k]! + P[list[o + 2]! * 3 + k]!; }
      const halve = (a: number, b: number, depth: number) => {
        if (!depth || b - a < FEW * 2) { order.subarray(a, b).sort(); /* im Klumpen wie zuvor: Nachbarn teilen sich dann weiter ihre Eckpunkte */ ends.push(b); return; } let axis = 0, wide = -1; for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (let i = a; i < b; i++) { const x = C[k]![order[i]!]!; if (x < lo) lo = x; if (x > hi) hi = x; } if (hi - lo > wide) { wide = hi - lo; axis = k; } }
        const m = split(order, C[axis]!, a, b); halve(a, m, depth - 1); halve(m, b, depth - 1);
      }; halve(0, n, DEPTH);
      const was = list.slice(from, from + n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) list[from + i * 3 + k] = was[order[i]! * 3 + k]!;
      cut.n.push(ends.length - 1); ends.push(n + info.under[s]! / 3); const m = ends.length - 1, hull = new Float32Array(m * HULL); cut.at.push(Int32Array.from(ends, (e) => e * 3)); cut.hull.push(hull);
      for (let i = 0; i < m; i++) {
        const b = i * HULL; lap++; hull.fill(-Infinity, b, b + HULL); hull[b + WAYS] = Infinity; hull[b + WAYS + 2] = 0;
        for (let j = from + ends[i]! * 3, end = from + ends[i + 1]! * 3; j < end; j++) {
          const v = list[j]! - v0; if (met[v] === lap) continue; met[v] = lap; if (!spanned[v]) { spanned[v] = 1; span(v * HULL, v + v0, P, mid, far); } const o = v * HULL;
          for (let w = 0; w < WAYS; w++) if (SPAN[o + w]! > hull[b + w]!) hull[b + w] = SPAN[o + w]!; if (SPAN[o + WAYS]! < hull[b + WAYS]!) hull[b + WAYS] = SPAN[o + WAYS]!; if (SPAN[o + WAYS + 1]! > hull[b + WAYS + 1]!) hull[b + WAYS + 1] = SPAN[o + WAYS + 1]!;
          if (cloud.drift && cloud.drift[v]! > hull[b + WAYS + 2]!) hull[b + WAYS + 2] = cloud.drift[v]!;
        }
      }
    }
    index!.needsUpdate = true; this.cuts.set(model, cut);
  }
  /** Stand des Schalters beim letzten Zuschneiden */ private off = false; /** Werte der vier Bildebenen an fünf Stellen vor der Kamera und ihr Ort beim letzten Zuschneiden */ private last = new Float64Array(20).fill(1e9); private now = new Float64Array(20); private x = NaN; private y = NaN; private z = NaN;
  /** Wurde der Schalter seit dem letzten Zuschneiden umgelegt? */ get switched(): boolean { return this.off !== trimming.off; }
  /** Vor den Dingen einmal je neuer Kameralage; true, wenn alle Zuschnitte neu entstehen müssen. `eq` sind die Ebenen des Bilds (gate.ts). */
  turn(eq: Float64Array, cam: THREE.Camera): boolean {
    const e = cam.matrixWorld.elements, { last, now } = this; let far = this.switched || !(Math.hypot(e[12]! - this.x, e[13]! - this.y, e[14]! - this.z) < MOVED / 2);
    // Die Stellen wandern mit der Kamera: Läuft sie nur, bleiben die Werte gleich, erst Zoom und Drehung ändern sie
    for (let i = 0; i < 5; i++) { const x = e[12]! - e[8]! * 21 + AROUND[i * 2]!, y = e[13]! - e[9]! * 21, z = e[14]! - e[10]! * 21 + AROUND[i * 2 + 1]!; for (let k = 0; k < 4; k++) { const o = i * 4 + k; now[o] = eq[k * 4]! * x + eq[k * 4 + 1]! * y + eq[k * 4 + 2]! * z + eq[k * 4 + 3]!; if (!(Math.abs(now[o]! - last[o]!) < MOVED / 2)) far = true; } }
    if (far) { this.off = trimming.off; last.set(now); this.x = e[12]!; this.y = e[13]!; this.z = e[14]!; } return far;
  }
  /** Das Ding wird ganz gezeichnet */
  private whole(id: number): boolean { if (!this.spans.n[id]) return false; this.spans.n[id] = 0; return true; }
  /** Abschnitte eines sichtbaren Dings neu bestimmen; true, wenn sie sich geändert haben. `balls` sind die Hüllkugeln, `grade` ist Stufe * 2 + 1 mit Unterseiten. */
  fit(id: number, model: number, grade: number, eq: Float64Array, balls: Float64Array): boolean {
    const cut = this.cuts.get(model); if (!cut) return false; if (trimming.off) return this.whole(id); const s = grade >> 1, o = id * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = balls[o + 3]!, { plane, spans, on, a, b } = this; let cross = 0;
    for (let k = 0; k < 16; k += 4) { const d = eq[k]! * x + eq[k + 1]! * y + eq[k + 2]! * z + eq[k + 3]!; if (d >= r) continue; if (!cross) this.mesh.getMatrixAt(id, M); const e = M.elements; for (let q = 0; q < 4; q++) plane[cross + q] = eq[k]! * e[q * 4]! + eq[k + 1]! * e[q * 4 + 1]! + eq[k + 2]! * e[q * 4 + 2]! + (q === 3 ? eq[k + 3]! : 0); cross += 4; }
    if (!cross) return this.whole(id); const at = cut.at[s]!, hull = cut.hull[s]!, n = cut.n[s]! + (grade & 1), big = Math.max(1, M.getMaxScaleOnAxis()); on.fill(1, 0, n);
    for (let k = 0; k < cross; k += 4) { const u = plane[k]!, v = plane[k + 1]!, w = plane[k + 2]!, d = plane[k + 3]! + SPARE, high = WAYS + (v > 0 ? 1 : 0); for (let i = 0, c = 0; i < n; i++, c += HULL) if (on[i] && reach(hull, c, u, w) + v * hull[c + high]! + hull[c + WAYS + 2]! * big + d < 0) on[i] = 0; }
    let m = 0, left = 0; for (let i = 0; i < n; i++) { if (!on[i]) continue; if (m && b[m - 1] === at[i]) b[m - 1] = at[i + 1]!; else { a[m] = at[i]!; b[m++] = at[i + 1]!; } left += at[i + 1]! - at[i]!; }
    if (!m) return this.whole(id); // die Hülle streift das Bild, die Klumpen nicht: selten, dann bleibt es ganz
    // Kleine Lücken schließen, und notfalls die kleinste, bis es wenige Abschnitte sind
    for (;;) { let least = Infinity, g = 0; for (let i = 1; i < m; i++) { const gap = a[i]! - b[i - 1]!; if (gap < least) { least = gap; g = i; } } if (least >= GAP * 3 && m <= PARTS) break; b[g - 1] = b[g]!; for (let i = g + 1; i < m; i++) { a[i - 1] = a[i]!; b[i - 1] = b[i]!; } m--; left += least; }
    if (at[n]! - left < WORTH * 3) return this.whole(id);
    let same = spans.n[id] === m; const to = id * PARTS * 2; for (let i = 0; i < m; i++) { const c = b[i]! - a[i]!; if (spans.list[to + i * 2] !== a[i] || spans.list[to + i * 2 + 1] !== c) { same = false; spans.list[to + i * 2] = a[i]!; spans.list[to + i * 2 + 1] = c; } } spans.n[id] = m; return !same;
  }
}
