/**
 * Entspannt die Hautgewichte: In vielen Haltungen der Figur wird gemessen, welche Kanten sich langziehen. Dort gleichen sich die Gewichte so weit an, bis die Fläche mitgeht, statt Fäden zu ziehen.
 * Das behebt, was beim Binden nach Entfernung nicht zu sehen ist: Rocksäume zwischen den Beinen, Mantelschöße am Unterarm, Reste eines Anbauteils am Rumpf. Alles andere behält seine Gewichte.
 */
import { FIELDS, decodeModel, type MeshData, type ModelHead } from '../../src/render/imported/format';

/** Eine Haltung: je Knochen der Datei zwölf Zahlen (drei Zeilen der Matrix aus der Ruhelage) */
export type Pose = Float32Array;
export interface Strain { /** Kanten, die sich zu weit dehnen */ bad: number; /** längster Zuwachs einer Kante (m) */ most: number; /** Summe aller Überlängen (m) */ sum: number }
/** Erlaubte Dehnung einer Kante: Anteil ihrer Länge, mindestens aber so viele Meter */
export const GIVE = { share: 0.55, least: 0.014 };
/** Gewicht der alten Lösung, Glätte der Änderung, größte Steifigkeit einer Kante */
const HOLD = 1, SMOOTH = 1.5, STIFF = 4000;
/** Runden (messen, versteifen) und Durchgänge des Lösers je Runde */
const ROUNDS = 34, SWEEPS = 24;
/** Getrennte Stücke, die so dicht aufeinander liegen (m), bewegen sich weiter gemeinsam */
const TOUCH = 0.012;

interface Edges { a: Int32Array; b: Int32Array; length: Float32Array }
interface Net { /** Knoten je Ort: Orte an derselben Stelle teilen sich einen */ node: Int32Array; n: number; P: Float32Array; edges: Edges; /** Berührungen getrennter Stücke */ touch: [number, number][] }

function netOf(d: MeshData, shift: (v: number) => [number, number, number]): Net {
  // Zerlegte Figuren: Zwei Teile treffen sich an derselben Stelle, hängen aber nicht zusammen
  const skin = (v: number) => `|${[0, 1, 2, 3].map((k) => `${d.skinWeight[v * 4 + k] ? d.skinIndex[v * 4 + k] : ''}:${d.skinWeight[v * 4 + k]}`).join()}`;
  const { n: points, place, position, places } = d, node = new Int32Array(places).fill(-1), known = new Map<string, number>(), P: number[] = [];
  for (let v = 0; v < points; v++) {
    const o = place[v]!; if (node[o]! >= 0) continue;
    const key = [0, 1, 2].map((k) => Math.round(position[v * 3 + k]! / 0.0009)).join() + (d.cuts ? skin(v) : ''); let i = known.get(key);
    if (i === undefined) { known.set(key, (i = P.length / 3)); const s = shift(v); P.push(position[v * 3]! + s[0], position[v * 3 + 1]! + s[1], position[v * 3 + 2]! + s[2]); }
    node[o] = i;
  }
  const n = P.length / 3, seen = new Set<number>(), a: number[] = [], b: number[] = [], group = Int32Array.from({ length: n }, (_, i) => i), root = (i: number): number => { while (group[i] !== i) i = group[i] = group[group[i]!]!; return i; };
  for (const list of d.lists) for (let i = 0; i < list.length; i++) {
    const p = node[place[list[i]!]!]!, q = node[place[list[i % 3 === 2 ? i - 2 : i + 1]!]!]!; if (p === q) continue;
    const [lo, hi] = p < q ? [p, q] : [q, p], key = lo * 1e6 + hi; if (seen.has(key)) continue;
    seen.add(key); a.push(lo); b.push(hi); group[root(lo)] = root(hi);
  }
  const far = (i: number, j: number) => Math.hypot(P[i * 3]! - P[j * 3]!, P[i * 3 + 1]! - P[j * 3 + 1]!, P[i * 3 + 2]! - P[j * 3 + 2]!);
  const cells = new Map<string, number[]>(), cell = (i: number) => [0, 1, 2].map((k) => Math.floor(P[i * 3 + k]! / TOUCH)); for (let i = 0; i < n; i++) { const key = cell(i).join(), l = cells.get(key); if (l) l.push(i); else cells.set(key, [i]); }
  const touch: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = cell(i) as [number, number, number]; let best = -1, low = TOUCH;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of cells.get([x + dx, y + dy, z + dz].join()) ?? []) if (root(j) !== root(i)) { const l = far(i, j); if (l < low) { low = l; best = j; } }
    if (best >= 0) touch.push([i, best]);
  }
  return { node, n, P: Float32Array.from(P), edges: { a: Int32Array.from(a), b: Int32Array.from(b), length: Float32Array.from(a, (p, e) => far(p, b[e]!)) }, touch };
}
/** Größte Dehnung je Kante über alle Haltungen (m) */
function stretch(net: Net, W: Float32Array, m: number, poses: readonly Pose[]): Float32Array {
  const { n, P, edges } = net, out = new Float32Array(edges.a.length), Q = new Float32Array(n * 3), first = new Int32Array(n + 1), bone: number[] = [], weight: number[] = [];
  for (let v = 0; v < n; v++) { for (let k = 0; k < m; k++) if (W[v * m + k]! > 0.004) { bone.push(k * 12); weight.push(W[v * m + k]!); } first[v + 1] = bone.length; }
  for (const M of poses) {
    for (let v = 0; v < n; v++) {
      const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!; let qx = 0, qy = 0, qz = 0;
      for (let e = first[v]!; e < first[v + 1]!; e++) { const o = bone[e]!, w = weight[e]!; qx += w * (M[o]! * x + M[o + 1]! * y + M[o + 2]! * z + M[o + 3]!); qy += w * (M[o + 4]! * x + M[o + 5]! * y + M[o + 6]! * z + M[o + 7]!); qz += w * (M[o + 8]! * x + M[o + 9]! * y + M[o + 10]! * z + M[o + 11]!); }
      Q[v * 3] = qx; Q[v * 3 + 1] = qy; Q[v * 3 + 2] = qz;
    }
    for (let e = 0; e < out.length; e++) { const a = edges.a[e]! * 3, b = edges.b[e]! * 3, x = Q[a]! - Q[b]!, y = Q[a + 1]! - Q[b + 1]!, z = Q[a + 2]! - Q[b + 2]!, gain = Math.sqrt(x * x + y * y + z * z) - edges.length[e]!; if (gain > out[e]!) out[e] = gain; }
  }
  return out;
}
const allowed = (length: number) => Math.max(GIVE.least, length * GIVE.share);
function strainOf(net: Net, gain: Float32Array): Strain {
  const s: Strain = { bad: 0, most: 0, sum: 0 };
  gain.forEach((g, e) => { const over = g - allowed(net.edges.length[e]!); if (over <= 0) return; s.bad++; s.sum += over; s.most = Math.max(s.most, g); });
  return s;
}
/** Höchstens vier Knochen je Knoten, zusammen 1 */
function capped(W: Float32Array, n: number, m: number): Float32Array {
  const out = new Float32Array(W.length);
  for (let v = 0; v < n; v++) {
    const l = Array.from({ length: m }, (_, k) => k).filter((k) => W[v * m + k]! > 0.02).sort((p, q) => W[v * m + q]! - W[v * m + p]! || p - q).slice(0, 4), sum = l.reduce((s, k) => s + W[v * m + k]!, 0);
    for (const k of l) out[v * m + k] = W[v * m + k]! / sum;
  }
  return out;
}

export interface Relaxed { file: Uint8Array; before: Strain; after: Strain; /** Anteil der Orte mit spürbar geänderten Gewichten */ changed: number }
/** Datei als verschweißtes Netz mit Gewichten je Knoten (`n` × `m` Knochen) */
export function opened(file: Uint8Array, rig: ArrayLike<number>) {
  const d = decodeModel(file.slice().buffer), m = d.bones!.length, rest = d.rest ?? [];
  const net = netOf(d, (v) => [0, 1, 2].map((k) => [0, 1, 2, 3].reduce((s, j) => { const b = d.skinIndex[v * 4 + j]!; return s + d.skinWeight[v * 4 + j]! * (rig[b * 3 + k]! - (rest[b * 3 + k] ?? rig[b * 3 + k]!)); }, 0)) as [number, number, number]);
  const { n } = net, W0 = new Float32Array(n * m), count = new Float32Array(n), placed = new Uint8Array(d.places);
  for (let v = 0; v < d.n; v++) { const o = d.place[v]!; if (placed[o]) continue; placed[o] = 1; const i = net.node[o]!; count[i]!++; for (let j = 0; j < 4; j++) W0[i * m + d.skinIndex[v * 4 + j]!]! += d.skinWeight[v * 4 + j]!; }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) W0[i * m + k]! /= count[i]!;
  return { d, m, net, W0 };
}
/** Dehnung einer Modelldatei, ohne etwas zu ändern; `among` wählt Kanten nach den Gewichten ihrer beiden Enden */
export function measure(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[], among?: (a: Float32Array, b: Float32Array) => boolean): Strain {
  const { net, W0, m } = opened(file, rig), gain = stretch(net, W0, m, poses), row = (i: number) => W0.subarray(i * m, i * m + m);
  if (among) gain.forEach((_, e) => { if (!among(row(net.edges.a[e]!), row(net.edges.b[e]!))) gain[e] = 0; });
  return strainOf(net, gain);
}
/** Entspannt eine Modelldatei. `rig`: Lage der Knochen der Datei im Skelett des Spiels; `poses`: Haltungen, siehe posen.ts */
export function relax(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[]): Relaxed {
  const { d, m, net, W0 } = opened(file, rig), { n, edges } = net; if (d.cuts) throw new Error('Zerlegte Figuren werden vorher entspannt (zerlegen.mjs ist der letzte Schritt)');
  // Nachbarn je Knoten: Kante (oder −1 für Berührungen) und Gegenüber
  const near: number[][] = Array.from({ length: n }, () => []); edges.a.forEach((a, e) => { const b = edges.b[e]!; near[a]!.push(b, e); near[b]!.push(a, e); }); for (const [a, b] of net.touch) { near[a]!.push(b, -1); near[b]!.push(a, -1); }
  let gain = stretch(net, W0, m, poses); const before = strainOf(net, gain); if (!before.bad) return { file, before, after: before, changed: 0 };
  const W = Float32Array.from(W0), s = new Float32Array(edges.a.length), row = new Float64Array(m); let best: Float32Array = W0, low = before;
  // Nur wo sich etwas ändert, wird gerechnet: Rand der versteiften Kanten, wächst je Runde
  const live = new Uint8Array(n);
  for (let round = 0; round < ROUNDS; round++) {
    let stiffened = 0; gain.forEach((g, e) => { const r = g / allowed(edges.length[e]!); if (r <= 1) return; s[e] = Math.min(STIFF, s[e] ? s[e]! * Math.min(3, Math.max(1.25, r)) : 2 * Math.min(3, r)); live[edges.a[e]!] = live[edges.b[e]!] = 1; stiffened++; });
    if (!stiffened) break;
    for (let grow = 0; grow < 3; grow++) { const was = live.slice(); for (let i = 0; i < n; i++) if (was[i]) { const l = near[i]!; for (let j = 0; j < l.length; j += 2) live[l[j]!] = 1; } }
    for (let sweep = 0; sweep < SWEEPS; sweep++) for (let q = 0; q < n; q++) {
      const i = sweep % 2 ? n - 1 - q : q; if (!live[i]) continue;
      let total = HOLD; for (let k = 0; k < m; k++) row[k] = HOLD * W0[i * m + k]!;
      const l = near[i]!;
      for (let j = 0; j < l.length; j += 2) {
        const o = l[j]! * m, e = l[j + 1]!, pull = e < 0 ? 0 : s[e]!, soft = e < 0 ? SMOOTH * 4 : SMOOTH; total += pull + soft;
        for (let k = 0; k < m; k++) row[k]! += pull * W[o + k]! + soft * (W0[i * m + k]! + W[o + k]! - W0[o + k]!);
      }
      let sum = 0; for (let k = 0; k < m; k++) sum += row[k] = Math.max(0, row[k]! / total); for (let k = 0; k < m; k++) W[i * m + k] = row[k]! / sum;
    }
    const now = capped(W, n, m); gain = stretch(net, now, m, poses); const strain = strainOf(net, gain); if (strain.sum < low.sum) { low = strain; best = now; }
  }
  let changed = 0; for (let i = 0; i < n; i++) { let by = 0; for (let k = 0; k < m; k++) by += Math.abs(best[i * m + k]! - W0[i * m + k]!); if (by > 0.1) changed++; }
  // Gezeichnete Gesichtszüge behalten ihre Anteile je Ort: Das verschweißte Netz mittelt Ober- und Unterlippe, wo sie sich berühren, und der sprechende Mund risse auf
  const face = d.bones!.map((b) => /^x_(lid|gaze|squint|mouth|jaw|teeth|brow)/.test(b)), own = new Map<number, Float32Array>(); for (let v = 0; v < d.n; v++) { const o = d.place[v]!; if (own.has(o) || ![0, 1, 2, 3].some((j) => face[d.skinIndex[v * 4 + j]!] && d.skinWeight[v * 4 + j]! > 0)) continue; const w = new Float32Array(m); for (let j = 0; j < 4; j++) w[d.skinIndex[v * 4 + j]!]! += d.skinWeight[v * 4 + j]!; own.set(o, w); }
  return { file: withWeights(file, d, (o) => { const kept = own.get(o); if (kept) return kept; const i = net.node[o]!; return best.subarray(i * m, i * m + m); }), before, after: low, changed: changed / n };
}

/** Tauscht in einer Datei nur das Feld der Gewichte */
export function withWeights(file: Uint8Array, d: ModelHead, of: (place: number) => ArrayLike<number>): Uint8Array {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), bytes: number[] = [];
  for (let o = 0; o < d.places; o++) {
    const W = of(o), l = Array.from({ length: W.length }, (_, bone) => ({ bone, w: Math.round(W[bone]! * 255) })).filter((e) => e.w > 0).sort((p, q) => q.w - p.w || p.bone - q.bone).slice(0, 4);
    bytes.push(l.length); l.forEach((e, i) => { bytes.push(e.bone); if (i < l.length - 1) bytes.push(e.w); });
  }
  const parts: Uint8Array[] = []; let at = 8 + view.getUint32(4, true); parts.push(file.subarray(0, at));
  for (const name of FIELDS) { const size = view.getUint32(at, true), body = name === 'bones' ? Uint8Array.from(bytes) : file.subarray(at + 4, at + 4 + size), head = new Uint8Array(4); new DataView(head.buffer).setUint32(0, body.length, true); parts.push(head, body); at += 4 + size; }
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let to = 0; for (const p of parts) { out.set(p, to); to += p.length; }
  return out;
}
