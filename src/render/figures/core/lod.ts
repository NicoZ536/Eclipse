/**
 * Vereinfachte Fassung eines Figurennetzes. Punkte rücken je Rasterzelle zusammen, aber nur bei gleichem Hauptknochen, damit Glieder in Bewegung getrennt bleiben.
 * Punkte am selben Ort und Knochen (Farb- und Kantennähte) wandern immer gemeinsam: es entstehen keine Risse. Leuchtende Teile, der Kopf und dünne Einzelteile werden feiner gerastert.
 */
import * as THREE from 'three';
import { madeOrder } from './order';
import { borrowTable, finishSteps, hypot3, pickPoints, returnTable, type KeyTable, type Steps } from './tables';
import { wideField } from '../wide';

export interface ThinOpts { /** Rasterweite des Körpers in Metern; 0 = unverändert */ body: number; /** Rasterweite der Umrisshülle */ hull: number; /** Anteil der Fläche, den jedes Einzelteil behalten muss */ keep: number; /** Einzelteile mit weniger Oberfläche (m²) entfallen, sofern sie nicht leuchten oder an einem feinen Knochen sitzen (Brauen, Lippen) */ drop?: number; /** Knochen mit halber Rasterweite */ fine?: Set<number>; /** Auftrag in Metern: So weit rückt die Oberfläche nach außen, dünne Teile um mehr, breite um weniger. Die Kontur der Nachbearbeitung frisst am Rand zwei Bildpunkte, dünne Glieder und Klingen wären sonst nur noch Tusche. */ swell?: number; /** Teile mit kleinerem mittleren Halbmesser verlieren die Umrisshülle: Auf Horn, Stab und Klinge deckte sie im Spielbild die ganze Farbe zu, der Tuscherand der Nachbearbeitung genügt dort */ bare?: number; /** Feiner als dieser Anteil der Rasterweite wird kein kurzes Teil gerastert, auch wenn es dabei Fläche verliert; 0 = notfalls unverändert */ least?: number }
const COPY = ['normal', 'color', 'hatchDir', 'aMat', 'skinIndex', 'skinWeight'] as const;
/** Rasterstufen: verliert ein Teil zu viel Fläche, wird es feiner gerastert, zuletzt gar nicht */
const LEVELS = [1, 0.86, 0.74, 0.63, 0.54, 0.46, 0.38, 0.3, 0], EXACT = [0];
/** Jedes Teil wird längs in so viele Abschnitte geteilt; keiner darf mehr als diesen Anteil verlieren, sonst schnürt es Horn oder Arm in der Mitte ab */
/** Dicke der Sohle, m */ const SOLE = 0.004;
/** Liegen Vorder- und Rückseite aufeinander (Tuch), heben sich ihre Richtungen auf: Unter diesem Anteil ist der Rest Rundung und trägt nicht auf */ const FLAT = 0.02;
const SPANS = 6, SPAN_LOSS = 0.55;
/** Ab dieser Länge (m) gilt ein dünnes Teil nicht als Strähne, sondern als Stab, Klinge oder Horn: Es bleibt auch in der Ferne ganz */ const LONG = 0.35;
const r = Math.round, key3 = (x: number, y: number, z: number, bits: number) => ((x + bits / 2) * bits + y + bits / 2) * bits + z + bits / 2; // Ganzzahlschlüssel, unter 2^53
const c16 = (x: number) => { const v = r(x * 9); return v < 0 ? 0 : v > 15 ? 15 : v; };
/** doppelte Fläche des Dreiecks aus drei Punkten in `Q` */
function area2(Q: Float32Array | Float64Array, a: number, b: number, c: number): number { const x = Q[a]!, y = Q[a + 1]!, z = Q[a + 2]!, ax = Q[b]! - x, ay = Q[b + 1]! - y, az = Q[b + 2]! - z, bx = Q[c]! - x, by = Q[c + 1]! - y, bz = Q[c + 2]! - z; return hypot3(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); }

/** Vorlage und entstehendes Netz */
class Thinner {
  readonly src: Uint16Array | Uint32Array; readonly P: Float32Array; readonly N: Float32Array; readonly C: Float32Array; readonly H: Float32Array; readonly M: Uint8Array; readonly B: Uint8Array; readonly nv: number;
  /** je neuem Punkt seine Vorlage und Lage; je Punkt der Vorlage sein neuer Punkt */ readonly from: Int32Array; readonly pos: Float32Array; readonly idOf: Int32Array; readonly index: Int32Array; n = 0; ni = 0; /** Zelle je neuem Punkt */ readonly cell: Int32Array; /** Gewichte der Vorlage; Vorlage für die Knochenbindung je neuem Punkt */ readonly W: Float32Array; readonly tie: Int32Array;
  constructor(g: THREE.BufferGeometry, /** Felder in Gleitkomma */ private at: Map<string, THREE.BufferAttribute>) {
    const arr = <T>(n: string) => at.get(n)!.array as unknown as T; this.src = madeOrder(g); this.P = arr('position'); this.N = arr('normal'); this.C = arr('color'); this.H = arr('hatchDir'); this.M = arr('aMat'); this.B = arr('skinIndex');
    const nv = (this.nv = this.P.length / 3); this.from = new Int32Array(nv); this.pos = new Float32Array(nv * 3); this.idOf = new Int32Array(nv).fill(-1); this.index = new Int32Array(this.src.length); this.cell = new Int32Array(nv); this.W = arr('skinWeight'); this.tie = new Int32Array(nv);
  }
  result(body: number): THREE.BufferGeometry {
    const { n, from, tie } = this, out = new THREE.BufferGeometry(), ix = this.index.subarray(0, this.ni); out.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    for (const name of COPY) out.setAttribute(name, pick(this.at.get(name)!, name.startsWith('skin') ? tie : from, n)); out.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); out.userData.body = body; return out;
  }
}
/** Ein Abschnitt a..b des Index (Körper oder Hülle) mit eigener Rasterweite */
class Section {
  /** je Dreiecksecke und je Punkt der Ort; je Ort ein Punkt und ob er leuchtet */ private corner: Int32Array; private spotOf: Int32Array; private first: Int32Array; private glow: Uint8Array; private ns = 0;
  /** Einzelteile: Orte und Dreiecke von Teil p stehen in list[start[p]..start[p + 1]) */ pieces = 0; spotStart!: Int32Array; private spotList!: Int32Array; private triStart!: Int32Array; private triList!: Int32Array;
  /** Zelle je Ort (-1 = entfallen), Mittelpunkt und Zahl der Orte je Zelle */ private cellOf!: Int32Array; private mid!: Float64Array; private hits!: Int32Array; private cells = 0; /** Auftrag je Zelle */ private lift!: Float32Array; private table: KeyTable; /** je Zelle der Punkt der Vorlage, dessen Knochenbindung sie trägt */ private tie!: Int32Array;
  constructor(private t: Thinner, private a: number, readonly nc: number, private cell: number, private keep: number, private drop: number, private fine: Set<number> | undefined, private swell: number, private bare = 0, private least = 0) { const m = Math.min(t.nv, nc); this.table = borrowTable(m); this.corner = new Int32Array(nc); this.spotOf = new Int32Array(t.nv).fill(-1); this.first = new Int32Array(m); this.glow = new Uint8Array(m); }
  /** 1. Punkte am selben Ort und Hauptknochen verschweißen (getrennt bewegte Teile können in der Ruhelage aufeinanderliegen) */
  weld(from: number, to: number) {
    const { t: { src, P, M, B }, a, corner, first, glow, table, spotOf } = this; let { ns } = this;
    for (let i = from; i < to; i++) { const v = src[a + i]!; let s = spotOf[v]!; if (s < 0) { spotOf[v] = s = table.id(key3(r(P[v * 3]! * 2000), r(P[v * 3 + 1]! * 2000), r(P[v * 3 + 2]! * 2000), 32768) * 256 + B[v * 4]!); if (s === ns) first[ns++] = v; if (M[v * 4 + 2]! > 40) glow[s] = 1; } corner[i] = s; } this.ns = ns;
  }
  /** Bis zu dieser Höhe reicht die Sohle. Ihre Zellen bleiben unten, statt in die Mitte zu rücken, sonst schweben die Füße über dem Boden. */ private sole = 0;
  private ground() { const { t: { P }, first, ns } = this; let low = Infinity; for (let s = 0; s < ns; s++) low = Math.min(low, P[first[s]! * 3 + 1]!); this.sole = low + SOLE; }
  /** 2. zusammenhängende Einzelteile finden, damit jedes Teil seine eigene Rasterweite bekommt */
  split() {
    const { corner, nc, ns } = this, up = new Int32Array(ns), pieceOf = new Int32Array(ns), named = new Int32Array(ns).fill(-1); for (let s = 0; s < ns; s++) up[s] = s; let np = 0;
    for (let i = 0; i < nc; i += 3) { const q = root(up, corner[i]!); up[root(up, corner[i + 1]!)] = q; up[root(up, corner[i + 2]!)] = q; }
    for (let s = 0; s < ns; s++) { const q = root(up, s); if (named[q]! < 0) named[q] = np++; pieceOf[s] = named[q]!; } this.pieces = np;
    const ss = (this.spotStart = new Int32Array(np + 1)), ts = (this.triStart = new Int32Array(np + 1)), sl = (this.spotList = new Int32Array(ns)), tl = (this.triList = new Int32Array(nc / 3));
    for (let s = 0; s < ns; s++) ss[pieceOf[s]! + 1]!++; for (let i = 0; i < nc; i += 3) ts[pieceOf[corner[i]!]! + 1]!++; for (let p = 0; p < np; p++) { ss[p + 1]! += ss[p]!; ts[p + 1]! += ts[p]!; }
    const sa = ss.slice(), ta = ts.slice(); for (let s = 0; s < ns; s++) sl[sa[pieceOf[s]!]!++] = s; for (let i = 0; i < nc; i += 3) tl[ta[pieceOf[corner[i]!]!]!++] = i;
    this.cellOf = new Int32Array(ns); this.mid = new Float64Array(ns * 3); this.hits = new Int32Array(ns); this.lift = new Float32Array(this.swell ? ns : 0);
  }
  /** Leuchtende Orte und feine Knochen: halbe Rasterweite, fallen nie weg */
  private special(s: number) { return this.glow[s] === 1 || (this.fine !== undefined && this.fine.has(this.t.B[this.first[s]! * 4]!)); }
  /** 3. Orte eines Teils je Zelle und Hauptknochen zusammenfassen; verliert es dabei zu viel Fläche (dünne Glieder, Sehnen, Risse), wird es feiner gerastert */
  gather(p: number) {
    const { t: { src, P }, a, cell, spotList, triList, cellOf } = this, base = this.cells, s0 = this.spotStart[p]!, s1 = this.spotStart[p + 1]!, t0 = this.triStart[p]!, t1 = this.triStart[p + 1]!, axis = this.span(s0, s1), whole = this.whole.fill(0); let full = 0;
    for (let j = t0; j < t1; j++) { const i = a + triList[j]!, A = area2(P, src[i]! * 3, src[i + 1]! * 3, src[i + 2]! * 3); full += A; whole[this.binOf(j, axis)]! += A; }
    if (full < this.drop * 2) { let some = false; for (let j = s0; j < s1 && !some; j++) some = this.special(spotList[j]!); if (!some) { for (let j = s0; j < s1; j++) cellOf[spotList[j]!] = -1; return; } }
    const small = this.per * LONG > SPANS;
    if (this.bare && (full * this.per) / (4 * Math.PI * SPANS) < this.bare) { for (let j = s0; j < s1; j++) cellOf[spotList[j]!] = -1; return; }
    for (const f of cell > 0 ? LEVELS : EXACT) { this.cells = this.fill(base, s0, s1, cell * f); if (!f || (small && f <= this.least) || this.holds(t0, t1, full, axis)) break; }
    if (this.swell) this.lift.fill(this.swell * Math.min(1.5, Math.max(0.35, 1.7 - (full * this.per) / (4 * Math.PI * SPANS) / 0.05)), base, this.cells); // Fläche durch Länge ergibt den mittleren Halbmesser
  }
  /** Orte auf Zellen der Weite c verteilen und deren Mittelpunkte bilden; c = 0: jeder Ort bleibt für sich */
  private fill(base: number, s0: number, s1: number, c: number): number {
    const { t: { P, B }, first, glow, spotList, cellOf, mid, hits, table } = this; let cells = base; table.clear();
    for (let j = s0; j < s1; j++) {
      const s = spotList[j]!, v = first[s]!, x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!; let q = cells; if (c > 0) { const w = c * (this.special(s) ? 0.5 : 1); q = base + table.id((key3(r(x / w), r(y / w), r(z / w), 8192) * 256 + B[v * 4]!) * 2 + glow[s]!); }
      if (q === cells) { cells++; mid[q * 3] = x; mid[q * 3 + 1] = y; mid[q * 3 + 2] = z; hits[q] = 1; } else { mid[q * 3]! += x; mid[q * 3 + 1]! += y; mid[q * 3 + 2]! += z; hits[q]!++; } cellOf[s] = q;
    }
    for (let q = base; q < cells; q++) { const h = hits[q]!; if (h > 1) { mid[q * 3]! /= h; mid[q * 3 + 1]! /= h; mid[q * 3 + 2]! /= h; } }
    for (let j = s0; j < s1; j++) { const s = spotList[j]!, y = P[first[s]! * 3 + 1]!, q = cellOf[s]! * 3 + 1; if (y < this.sole && y < mid[q]!) mid[q] = y; } return cells;
  }
  /** Fläche der Vorlage und des vereinfachten Teils je Längsabschnitt; Anfang und Kehrwert der Länge */ private whole = new Float64Array(SPANS); private left = new Float64Array(SPANS); private lo = 0; private per = 0;
  /** längste Achse des Teils */
  private span(s0: number, s1: number): number {
    const { t: { P }, first, spotList } = this; let axis = 0, best = -1; for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (let j = s0; j < s1; j++) { const x = P[first[spotList[j]!]! * 3 + k]!; if (x < lo) lo = x; if (x > hi) hi = x; } if (hi - lo > best) { best = hi - lo; axis = k; this.lo = lo; } } this.per = best > 0 ? SPANS / best : 0; return axis;
  }
  private binOf(j: number, axis: number): number { const { t: { src, P }, a, triList } = this, i = a + triList[j]!, b = ((P[src[i]! * 3 + axis]! + P[src[i + 1]! * 3 + axis]! + P[src[i + 2]! * 3 + axis]!) / 3 - this.lo) * this.per | 0; return b < 0 ? 0 : b >= SPANS ? SPANS - 1 : b; }
  /** Behält das Teil im Ganzen und in jedem Längsabschnitt genug Fläche? Die Spitzen dürfen schwinden. */
  private holds(t0: number, t1: number, full: number, axis: number): boolean {
    const { triList, corner, cellOf, mid, whole, keep } = this, left = this.left.fill(0); let sum = 0; for (let j = t0; j < t1; j++) { const i = triList[j]!, A = area2(mid, cellOf[corner[i]!]! * 3, cellOf[corner[i + 1]!]! * 3, cellOf[corner[i + 2]!]! * 3); sum += A; left[this.binOf(j, axis)]! += A; }
    if (sum < full * keep) return false; for (let b = 1; b < SPANS - 1; b++) if (left[b]! < whole[b]! * (1 - SPAN_LOSS)) return false; return true;
  }
  /** Jede Zelle trägt eine Knochenbindung: die ihres Ortes mit dem weichsten Übergang (kleinster Anteil des Hauptknochens). Behielte jeder Punkt seine eigene, klafften Farb- und Kantennähte in Bewegung. */
  private bind() {
    const { t: { W }, first, cellOf, ns } = this, tie = (this.tie = new Int32Array(this.cells).fill(-1));
    for (let s = 0; s < ns; s++) { const q = cellOf[s]!, v = first[s]!; if (q >= 0 && (tie[q]! < 0 || W[v * 4]! < W[tie[q]! * 4]!)) tie[q] = v; }
  }
  private seen!: KeyTable; private base = 0;
  /** 4. Punkte zusammenlegen, wenn auch Knochen, Richtung, Farbe und Schraffurlage zueinander passen (sonst verschmieren Kanten und Nähte) */
  merge(from: number, to: number) {
    const t = this.t, { a, corner, cellOf } = this, { src, index, idOf } = t, Q = this.cells; if (!from) { this.table.clear(); this.seen = borrowTable(this.nc / 3); this.base = t.n; } const seen = this.seen; let ni = t.ni;
    for (let i = from; i < to; i += 3) {
      const x = cellOf[corner[i]!]!, y = cellOf[corner[i + 1]!]!, z = cellOf[corner[i + 2]!]!; if (x < 0 || x === y || y === z || x === z) continue;
      const k = x < y && x < z ? (x * Q + y) * Q + z : y < z ? (y * Q + z) * Q + x : (z * Q + x) * Q + y, known = seen.size; if (seen.id(k) !== known) continue; // gleiche Fläche gleicher Drehrichtung zählt einmal
      const u = src[a + i]!, v = src[a + i + 1]!, w = src[a + i + 2]!; index[ni] = idOf[u]! < 0 ? this.point(u, x) : idOf[u]!; index[ni + 1] = idOf[v]! < 0 ? this.point(v, y) : idOf[v]!; index[ni + 2] = idOf[w]! < 0 ? this.point(w, z) : idOf[w]!; ni += 3;
    } t.ni = ni;
  }
  /** neuer Punkt für Punkt v der Vorlage in Zelle q */
  private point(v: number, q: number): number {
    const { t, cell, mid } = this, { N, C, H, M, B, pos } = t, a = v * 3, b = v * 4, w = 1 / (cell * 2.5); let k = v;
    if (cell > 0) {
      const h = Math.imul(r(H[a]! * w), 73856093) ^ Math.imul(r(H[a + 1]! * w), 19349663) ^ Math.imul(r(H[a + 2]! * 1.5), 83492791) ^ Math.imul(B[b]! + 1, 1640531527);
      k = ((q * 3 + r(N[a]! * 1.3) + 1) * 3 + r(N[a + 1]! * 1.3) + 1) * 3 + r(N[a + 2]! * 1.3) + 1; k = ((k * 16 + c16(C[a]!)) * 16 + c16(C[a + 1]!)) * 16 + c16(C[a + 2]!); k = (k * 4 + r(M[b]! * 0.01)) * 524288 + ((h >>> 13) & 524287);
    }
    const id = this.base + this.table.id(k); if (id === t.n) { t.from[id] = v; pos[id * 3] = mid[q * 3]!; pos[id * 3 + 1] = mid[q * 3 + 1]!; pos[id * 3 + 2] = mid[q * 3 + 2]!; t.cell[id] = q; t.tie[id] = this.tie[q]!; t.n++; } return (t.idOf[v] = id);
  }
  /** 5. Auftrag: jede Zelle rückt längs der Summe ihrer Flächennormalen, alle Punkte der Zelle gemeinsam, darum ohne Risse */
  grow(i0: number) {
    const { t, lift } = this, { index, pos, cell } = t, D = new Float32Array(this.cells * 3), A = new Float32Array(this.cells);
    for (let i = i0; i < t.ni; i += 3) {
      const a = index[i]! * 3, b = index[i + 1]! * 3, c = index[i + 2]! * 3, ax = pos[b]! - pos[a]!, ay = pos[b + 1]! - pos[a + 1]!, az = pos[b + 2]! - pos[a + 2]!, bx = pos[c]! - pos[a]!, by = pos[c + 1]! - pos[a + 1]!, bz = pos[c + 2]! - pos[a + 2]!, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      const size = hypot3(x, y, z); for (let e = 0; e < 3; e++) { const c3 = cell[index[i + e]!]!, q = c3 * 3; D[q]! += x; D[q + 1]! += y; D[q + 2]! += z; A[c3]! += size; }
    }
    for (let k = this.base; k < t.n; k++) { const q = cell[k]!, x = D[q * 3]!, y = D[q * 3 + 1]!, z = D[q * 3 + 2]!, l = hypot3(x, y, z); if (l < 1e-12 || l < A[q]! * FLAT) continue; const w = lift[q]! / l; pos[k * 3]! += x * w; pos[k * 3 + 1]! += y * w; pos[k * 3 + 2]! += z * w; }
  }
  *steps(): Steps {
    const i0 = this.t.ni;
    yield; for (let i = 0; i < this.nc; i += 1500) { this.weld(i, Math.min(this.nc, i + 1500)); yield; } this.ground(); this.split(); yield; let work = 0; for (let p = 0; p < this.pieces; p++) { this.gather(p); if ((work += this.spotStart[p + 1]! - this.spotStart[p]!) > 200) { work = 0; yield; } }
    this.bind(); yield;
    for (let i = 0; i < this.nc; i += 900) { this.merge(i, Math.min(this.nc, i + 900)); yield; }
    if (this.swell) { this.grow(i0); yield; } returnTable(this.table); returnTable(this.seen);
  }
}
function root(up: Int32Array, s: number): number { while (up[s] !== s) s = up[s] = up[up[s]!]!; return s; }

export function* thinSteps(g: THREE.BufferGeometry, o: ThinOpts): Steps<THREE.BufferGeometry> {
  // Verglichen werden Richtungen, Farben und Lagen in Gleitkomma: Eng gepackt sähe Gleiches verschieden aus und bliebe doppelt stehen. Nur die Felder, kein neues Netz: Dessen Kennung zöge Zufallszahlen
  const at = new Map<string, THREE.BufferAttribute>(); for (const name of ['position', ...COPY]) at.set(name, yield* wideField(name, g.getAttribute(name) as THREE.BufferAttribute));
  const t = new Thinner(g, at); yield; const all = t.src.length, body = (g.userData.body as number | undefined) ?? all, drop = o.drop ?? 0;
  yield* new Section(t, 0, body, o.body, o.keep, drop, o.fine, o.swell ?? 0, 0, o.least).steps(); const nb = t.ni; if (body < all) yield* new Section(t, body, all - body, o.hull, 0.3, drop, o.fine, o.swell ?? 0, o.bare, o.least).steps(); return t.result(nb);
}
/** Neues Attribut aus den Punkten from[0..n) */
export const pick = (at: THREE.BufferAttribute, from: Int32Array, n: number) => new THREE.BufferAttribute(pickPoints(at.array as Float32Array, at.itemSize, from, n), at.itemSize, at.normalized);
export const thinGeometry = (g: THREE.BufferGeometry, o: ThinOpts): THREE.BufferGeometry => finishSteps(thinSteps(g, o));
