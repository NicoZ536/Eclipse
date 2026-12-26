/**
 * Bindet ein Netz an ein vorhandenes Skelett. Entfernungen laufen durch das Innere des Modells (Würfelgitter), nicht durch die Luft: Ein Arm neben dem Rumpf hängt darum am Arm.
 * Jede Entfernung zählt in Dicken des Knochens, gemessen am bisherigen Modell: So gewinnt am Rücken die Brust und nicht der Umhang, der dicht dahinter hängt.
 */
import type { Rig } from '../../src/render/figures/core/rig';
import type { Vec3 } from './angaben';
import { boxOf, pieces, type Mesh } from './netz';

export interface Bone { id: number; name: string; /** Strecke des Knochens */ a: Vec3; b: Vec3; /** Dicke in Metern */ r: number }
/** Netz des bisherigen Modells: Lage, vier Knochen und Gewichte je Punkt, Dreiecke */
export interface Skinned { position: ArrayLike<number>; index: ArrayLike<number>; weight: ArrayLike<number>; count: number; faces: ArrayLike<number> }
export interface Weights { /** je Punkt vier Knochen (Nummern im Skelett) */ index: Uint8Array; weight: Float32Array }

export function toSegment(p: Vec3, a: Vec3, b: Vec3): number {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], dd = d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2;
  const t = dd ? Math.min(1, Math.max(0, (q[0]! * d[0]! + q[1]! * d[1]! + q[2]! * d[2]!) / dd)) : 0;
  return Math.hypot(q[0]! - d[0]! * t, q[1]! - d[1]! * t, q[2]! - d[2]! * t);
}
/** Knochen des Skeletts mit ihrer Dicke am bisherigen Modell. Knochen, an denen dort nichts hängt, bleiben außen vor. `tip`: Waffenspitze im Handrahmen */
export function bonesOf(rig: Rig, old: Skinned, without: readonly string[], tip?: Vec3): Bone[] {
  const far: number[][] = rig.names.map(() => []), at = (i: number): Vec3 => [rig.pos[i * 3]!, rig.pos[i * 3 + 1]!, rig.pos[i * 3 + 2]!];
  const end = (i: number): Vec3 => { const a = at(i), name = rig.names[i]!; return tip && name === 'wpnR' ? [a[0] + tip[0], a[1] + tip[1], a[2] + tip[2]] : name.startsWith('x_') || name.startsWith('wpn') ? a : rig.tail(i); };
  for (let v = 0; v < old.count; v++) {
    let best = 0; for (let k = 1; k < 4; k++) if (old.weight[v * 4 + k]! > old.weight[v * 4 + best]!) best = k;
    const i = old.index[v * 4 + best]!; far[i]!.push(toSegment([old.position[v * 3]!, old.position[v * 3 + 1]!, old.position[v * 3 + 2]!], at(i), end(i)));
  }
  return rig.names.flatMap((name, id) => {
    const l = far[id]!.sort((x, y) => x - y);
    if (l.length < 6 || without.some((w) => matches(w, name))) return [];
    return [{ id, name, a: at(id), b: end(id), r: Math.max(0.018, l[l.length >> 1]!) }];
  });
}
/** Frei bewegte Teile (Kranz, Kristall, Kiefer …). Ihre Knochen stehen irgendwo in der Mitte des Teils, Entfernung sagt dort nichts. */
export const loose = (name: string) => name.startsWith('x_');
export const held = (name: string) => name.startsWith('wpn');
/**
 * Welche Punkte zu einem frei bewegten Teil oder einer Waffe gehören: die, neben denen am bisherigen Modell dieses Teil liegt. Liefert je Punkt den Knochen oder −1.
 * Sitzt so ein Teil im neuen Modell woanders, nennt es ein Bereich der Angaben (`bones`).
 */
export function looseParts(mesh: Mesh, old: Skinned, names: readonly string[], reach = 0.1): Int32Array {
  const out = new Int32Array(mesh.P.length / 3).fill(-1), grid = new Map<number, number[]>(), cell = (v: number) => Math.floor(v / reach) + 512, at = (i: number, j: number, k: number) => (i * 1024 + j) * 1024 + k;
  if (!names.some((n) => loose(n) || held(n))) return out;
  // Proben über die Flächen verteilen: Tuch hat wenige, weit entfernte Punkte
  const probes: number[] = [], owner: number[] = [];
  for (let t = 0; t < old.faces.length; t += 3) {
    const tri = [0, 1, 2].map((e) => old.faces[t + e]!), corner = (e: number, k: number) => old.position[tri[e]! * 3 + k]!, side = (a: number, b: number) => Math.hypot(...[0, 1, 2].map((k) => corner(a, k) - corner(b, k))), n = Math.max(1, Math.ceil(Math.max(side(0, 1), side(1, 2), side(2, 0)) / 0.025));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const w = [1 - (i + j) / n, i / n, j / n], p = [0, 1, 2].map((k) => w[0]! * corner(0, k) + w[1]! * corner(1, k) + w[2]! * corner(2, k)) as Vec3, key = at(cell(p[0]), cell(p[1]), cell(p[2])), l = grid.get(key);
      if (l) l.push(owner.length); else grid.set(key, [owner.length]);
      probes.push(...p); owner.push(old.index[tri[w.indexOf(Math.max(...w))]! * 4]!);
    }
  }
  for (let p = 0; p < out.length; p++) {
    const [x, y, z] = [mesh.P[p * 3]!, mesh.P[p * 3 + 1]!, mesh.P[p * 3 + 2]!] as const; let best = -1, low = reach;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const v of grid.get(at(cell(x) + i, cell(y) + j, cell(z) + k)) ?? []) { const d = Math.hypot(probes[v * 3]! - x, probes[v * 3 + 1]! - y, probes[v * 3 + 2]! - z); if (d < low) { low = d; best = v; } }
    const name = best < 0 ? '' : names[owner[best]!]!;
    if (held(name) || (loose(name) && low < reach * 0.6)) out[p] = owner[best]!;
  }
  return out;
}
/** Ein getrenntes Stück (Strahlenkranz, Schild) bewegt sich ganz oder gar nicht: Liegt ein gutes Drittel davon an einem bewegten Teil, gehört ihm alles. */
export function wholePieces(mesh: Mesh, parts: Int32Array): Int32Array {
  const { of, count } = pieces(mesh), votes = Array.from({ length: count }, () => new Map<number, number>()), total = new Int32Array(count);
  of.forEach((p, v) => { total[p]!++; if (parts[v]! >= 0) votes[p]!.set(parts[v]!, (votes[p]!.get(parts[v]!) ?? 0) + 1); });
  const winner = votes.map((l, p) => { const [bone, n] = [...l].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [-1, 0]; return n > total[p]! * 0.35 ? bone : -1; });
  return parts.map((b, v) => (winner[of[v]!]! >= 0 ? winner[of[v]!]! : b));
}
/** `cape*` meint alle Namen mit diesem Anfang */
export const matches = (pattern: string, name: string) => (pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : name === pattern);

/** Halde für den kürzesten Weg */
class Heap {
  private key: number[] = []; private val: number[] = [];
  get size() { return this.key.length; }
  push(k: number, v: number) {
    let i = this.key.length; this.key.push(k); this.val.push(v);
    while (i) { const p = (i - 1) >> 1; if (this.key[p]! <= k) break; this.key[i] = this.key[p]!; this.val[i] = this.val[p]!; i = p; }
    this.key[i] = k; this.val[i] = v;
  }
  pop(): [number, number] {
    const k = this.key[0]!, v = this.val[0]!, lk = this.key.pop()!, lv = this.val.pop()!, n = this.key.length;
    if (n) {
      let i = 0;
      for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && this.key[c + 1]! < this.key[c]!) c++; if (this.key[c]! >= lk) break; this.key[i] = this.key[c]!; this.val[i] = this.val[c]!; i = c; }
      this.key[i] = lk; this.val[i] = lv;
    }
    return [k, v];
  }
}

/** Würfelgitter eines Modells: Oberfläche und alles, was sie umschließt */
export class Solid {
  readonly nx: number; readonly ny: number; readonly nz: number; readonly origin: Vec3; /** 1 = Oberfläche, 2 = Inneres */ readonly full: Uint8Array;
  /** alle 26 Nachbarn als Versatz; gilt für volle Würfel, denn um das Modell liegt ein leerer Rand */ readonly around: { by: number; length: number }[] = [];
  constructor(readonly mesh: Mesh, readonly cell: number) {
    const { P, T } = mesh, { min, max } = boxOf(P);
    this.origin = min.map((v) => v - cell * 1.5) as Vec3;
    [this.nx, this.ny, this.nz] = [0, 1, 2].map((k) => Math.ceil((max[k]! - min[k]!) / cell) + 4) as Vec3;
    this.full = new Uint8Array(this.nx * this.ny * this.nz);
    for (let t = 0; t < T.length; t += 3) {
      const [a, b, c] = [T[t]! * 3, T[t + 1]! * 3, T[t + 2]! * 3] as const, side = (i: number, j: number) => Math.hypot(P[i]! - P[j]!, P[i + 1]! - P[j + 1]!, P[i + 2]! - P[j + 2]!), n = Math.max(1, Math.ceil(Math.max(side(a, b), side(b, c), side(c, a)) / (cell * 0.7)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; this.full[this.at(P[a]! * w + P[b]! * u + P[c]! * v, P[a + 1]! * w + P[b + 1]! * u + P[c + 1]! * v, P[a + 2]! * w + P[b + 2]! * u + P[c + 2]! * v)] = 1; }
    }
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j || k) this.around.push({ by: (k * this.ny + j) * this.nx + i, length: Math.sqrt(i * i + j * j + k * k) * cell });
    // Von außen fluten; was trocken bleibt, liegt innen
    const wet = new Uint8Array(this.full.length), queue = [0]; wet[0] = 1;
    while (queue.length) { const q = queue.pop()!; for (const to of this.beside(q)) if (!wet[to] && !this.full[to]) { wet[to] = 1; queue.push(to); } }
    for (let q = 0; q < wet.length; q++) if (!wet[q] && !this.full[q]) this.full[q] = 2;
  }
  at(x: number, y: number, z: number): number { const [i, j, k] = [Math.floor((x - this.origin[0]) / this.cell), Math.floor((y - this.origin[1]) / this.cell), Math.floor((z - this.origin[2]) / this.cell)] as const; return (k * this.ny + j) * this.nx + i; }
  center(q: number): Vec3 { const i = q % this.nx, r = (q - i) / this.nx, j = r % this.ny, k = (r - j) / this.ny; return [this.origin[0] + (i + 0.5) * this.cell, this.origin[1] + (j + 0.5) * this.cell, this.origin[2] + (k + 0.5) * this.cell]; }
  /** die bis zu sechs Würfel daneben */
  private beside(q: number): number[] {
    const { nx, ny, nz } = this, i = q % nx, r = (q - i) / nx, j = r % ny, k = (r - j) / ny, out: number[] = [];
    if (i) out.push(q - 1); if (i < nx - 1) out.push(q + 1);
    if (j) out.push(q - nx); if (j < ny - 1) out.push(q + nx);
    if (k) out.push(q - nx * ny); if (k < nz - 1) out.push(q + nx * ny);
    return out;
  }
  /** halber Durchmesser an einem Punkt der Oberfläche: nach innen gehen, bis das Modell endet */
  radius(p: Vec3, normal: Vec3, most = 0.13): number {
    const step = this.cell / 3; let s = this.cell;
    for (; s < most * 2; s += step) if (!this.full[this.at(p[0] - normal[0] * s, p[1] - normal[1] * s, p[2] - normal[2] * s)]) break;
    return Math.max(this.cell * 0.35, (s - this.cell * 0.5) / 2);
  }
}

/** Entfernung aller Würfel von einem Knochen auf dem Weg durch das Modell */
function spread(solid: Solid, inner: number[], bone: Bone, reach: number): Map<number, number> {
  const far = new Map<number, number>(), heap = new Heap(), seed = bone.r * 0.6 + solid.cell; let next: [number, number] = [Infinity, -1];
  for (const q of inner) { const d = toSegment(solid.center(q), bone.a, bone.b); if (d <= seed) { far.set(q, d); heap.push(d, q); } else if (d < next[0]) next = [d, q]; }
  if (!heap.size && next[1] >= 0) { far.set(next[1], next[0]); heap.push(next[0], next[1]); } // Knochen liegt außerhalb des Modells
  while (heap.size) {
    const [d, q] = heap.pop();
    if (d > far.get(q)! + 1e-12 || d > reach) continue;
    for (const { by, length } of solid.around) { const to = q + by; if (!solid.full[to]) continue; const e = d + length; if (e < (far.get(to) ?? Infinity)) { far.set(to, e); heap.push(e, to); } }
  }
  return far;
}

/** Schärfe des Übergangs an den Gelenken, wie in Sculpt.dress */
const SHARP = 7;
/**
 * `allowed` schränkt die Knochen eines Punkts ein (Bereiche der Angaben). Mischen dürfen nur benachbarte Knochen; kleine lose Teile (Schnallen, Nieten) bewegen sich im Ganzen.
 */
export function bind(mesh: Mesh, rig: Rig, bones: Bone[], allowed: (point: number) => readonly number[] | null, cell = 0.02): Weights & { solid: Solid } {
  if (!bones.length) throw new Error('Kein Knochen übrig, an den gebunden werden könnte');
  const { P } = mesh, n = P.length / 3, solid = new Solid(mesh, cell), inner: number[] = []; solid.full.forEach((f, q) => { if (f) inner.push(q); });
  const relative = bones.map((b) => {
    const far = spread(solid, inner, b, b.r * 8 + 0.25), out = new Float32Array(n).fill(Infinity);
    for (let v = 0; v < n; v++) {
      const p: Vec3 = [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!], q = solid.at(...p); let best = Infinity;
      const look = (w: number) => { const d = far.get(w); if (d === undefined) return; const c = solid.center(w), e = d + Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]); if (e < best) best = e; };
      look(q); for (const s of solid.around) look(q + s.by);
      out[v] = best / b.r;
    }
    return out;
  });
  const slot = new Map(bones.map((b, i) => [b.id, i])), chain = (id: number) => rig.chains.findIndex((c) => id >= c.first && id < c.first + c.count);
  /** Knochen, die sich an einem Gelenk treffen: Eltern, Kinder, Nachbarketten; fehlt einer dazwischen, zählt der nächste */
  const parentOf = (id: number) => { let p = rig.parent[id]!; while (p >= 0 && !slot.has(p)) p = rig.parent[p]!; return p; };
  const meets = bones.map((a) => bones.map((b) => a === b || parentOf(a.id) === b.id || parentOf(b.id) === a.id || (chain(a.id) >= 0 && chain(b.id) >= 0 && rig.chains[chain(a.id)]!.parent === rig.chains[chain(b.id)]!.parent)));
  const W = new Float64Array(n * bones.length), m = bones.length;
  for (let v = 0; v < n; v++) {
    const only = allowed(v), may = (i: number) => !only || only.includes(bones[i]!.id); let win = -1, low = Infinity;
    for (let i = 0; i < m; i++) if (may(i) && relative[i]![v]! < low) { low = relative[i]![v]!; win = i; }
    if (win < 0) { const p: Vec3 = [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]; for (let i = 0; i < m; i++) { if (!may(i)) continue; const d = toSegment(p, bones[i]!.a, bones[i]!.b) / bones[i]!.r; if (d < low) { low = d; win = i; } } if (win < 0) throw new Error('Bereich ohne passenden Knochen'); W[v * m + win] = 1; continue; } // schwebendes Teil: Luftlinie
    let sum = 0; for (let i = 0; i < m; i++) if (may(i) && meets[win]![i] && relative[i]![v]! < Infinity) sum += W[v * m + i] = 1 / (relative[i]![v]! + 0.03) ** SHARP;
    for (let i = 0; i < m; i++) W[v * m + i]! /= sum;
  }
  soften(mesh, W, m); stiffen(mesh, W, m);
  return { ...capped(W, n, bones.map((b) => b.id)), solid };
}
/** Höchstens vier Knochen je Punkt; `ids` = Nummer im Skelett je Spalte der Tafel */
export function capped(W: Float64Array, n: number, ids: readonly number[]): Weights {
  const m = ids.length, index = new Uint8Array(n * 4), weight = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const l = Array.from({ length: m }, (_, i) => i).filter((i) => W[v * m + i]! > 0.05).sort((a, b) => W[v * m + b]! - W[v * m + a]! || a - b).slice(0, 4), sum = l.reduce((s, i) => s + W[v * m + i]!, 0);
    l.forEach((i, k) => { index[v * 4 + k] = ids[i]!; weight[v * 4 + k] = W[v * m + i]! / sum; });
  }
  return { index, weight };
}
/** glättet über die Kanten, damit Gelenke rund knicken */
export function soften({ P, T }: Mesh, W: Float64Array, m: number, rounds = 3) {
  const n = P.length / 3;
  for (let round = 0; round < rounds; round++) {
    const sum = Float64Array.from(W), hits = new Float64Array(n).fill(1);
    for (let i = 0; i < T.length; i++) { const a = T[i]!, b = T[i % 3 === 2 ? i - 2 : i + 1]!; hits[a]! += 0.5; hits[b]! += 0.5; for (let k = 0; k < m; k++) { sum[a * m + k]! += W[b * m + k]! * 0.5; sum[b * m + k]! += W[a * m + k]! * 0.5; } }
    for (let v = 0; v < n; v++) for (let k = 0; k < m; k++) W[v * m + k] = sum[v * m + k]! / hits[v]!;
  }
}
/** Lose Kleinteile bekommen überall dasselbe Gewicht */
export function stiffen(mesh: Mesh, W: Float64Array, m: number) {
  const { of, count } = pieces(mesh), members: number[][] = Array.from({ length: count }, () => []); of.forEach((p, v) => members[p]!.push(v));
  const { min, max } = boxOf(mesh.P), small = (max[1] - min[1]) * 0.11;
  for (const l of members) {
    const box = boxOf(l.flatMap((v) => [mesh.P[v * 3]!, mesh.P[v * 3 + 1]!, mesh.P[v * 3 + 2]!]));
    if (Math.hypot(...box.max.map((v, k) => v - box.min[k]!)) > small) continue;
    const mean = new Float64Array(m); for (const v of l) for (let k = 0; k < m; k++) mean[k]! += W[v * m + k]! / l.length;
    for (const v of l) for (let k = 0; k < m; k++) W[v * m + k] = mean[k]!;
  }
}
