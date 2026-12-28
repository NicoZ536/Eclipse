/**
 * Körperoberfläche aus der Modelldatei, je Glied einmal vermessen: Winkel um die Achse × Höhe → äußerster Halbmesser und die Knochen, denen die Stelle folgt.
 * Getragene Stücke legen sich daran an (wear.ts). So passt jedes Stück an jeden Körper, auch wenn beide später ausgetauscht werden.
 */
import type { MeshData } from '../../imported/format';
import { finishSteps, hypot3, type Steps } from '../core/tables';
import type { V3 } from '../core/rig';

export interface ShellSpec {
  /** Knochen im Ursprung; seine Ruhelage plus `off` */ bone: string; off?: V3;
  /** Neigung der Achse gegen das Lot (Arme) */ tilt?: number;
  /** Knochen, deren Fläche zählt */ from: readonly string[];
  /** so viel Anteil müssen diese Knochen an einem Dreieck haben, sonst zählt es nicht; hoch trennt das Bein vom Rock, der an beiden Beinen hängt */ pure?: number;
  /** Höhen über und unter dem Ursprung (m) */ up: number; down: number;
  /** oben Kuppel statt offenes Rohr: Schulter, Kopf */ dome?: boolean;
  /** weiter außen liegt ein anderes Glied (m) */ reach: number;
  /** nur diese Körperhälfte zählt: Beine */ half?: boolean; /** so weit zählt die Fläche zur Körpermitte hin: Schulter */ inner?: number; /** Halbmesser, falls dort keine Fläche ist: Bein ganz unter dem Rock */ bare?: number; /** Falten und Fransen so oft überbrücken, sonst knittert das Stück darüber; −1 = eng an der Fläche, für glatte Köpfe */ calm?: number;
}
export interface Spot { /** Halbmesser, bei Kuppeln im Maß von `axes` */ r: number; /** … über die weitere Umgebung gemittelt: für das, was weit absteht */ soft: number }

const AROUND = 48, STEP = 0.015, ARCS = 18, GRAIN = 0.012, TAU = Math.PI * 2;
/** Knochen je Zelle */
const HELD = 5;
const wrap = (i: number) => ((i % AROUND) + AROUND) % AROUND;

export class Shell {
  readonly o: V3; readonly bones: readonly string[]; /** Nummern der Knochen, deren Fläche zählt */ readonly own: ReadonlySet<number>;
  /** Halbachsen des Glieds: bei Kuppeln gemessen, sonst 1 */ axes: V3 = [1, 1, 1];
  private readonly sin: number; private readonly cos: number; private readonly rows: number;
  /** unverändert gemessen (0 = nichts getroffen), anliegende Hülle und weiche Hülle */ private raw: Float32Array; private near: Float32Array; private soft: Float32Array; private weight: Float32Array; private readonly bone: Uint8Array; private readonly share: Float32Array; private readonly sum: Float32Array;

  constructor(private readonly d: MeshData, private readonly spec: ShellSpec, /** 1 links wie beschrieben, −1 gespiegelt */ readonly side: 1 | -1) {
    const bones = (this.bones = d.bones ?? []), at = bones.indexOf(this.name(spec.bone)) * 3, off = spec.off ?? [0, 0, 0], rest = d.rest ?? [];
    if (at < 0) throw new Error('Modelldatei: Knochen fehlt: ' + spec.bone);
    // An der Schulter zerlegte Figuren: Die Platte gehört starr zum Arm, also liegt auch das Schulterstück nur an ihm an und mischt sich nicht mit der Brust
    const joint = spec.dome && spec.bone === 'armL' && d.cuts?.includes(this.name('shoulderL')), from = joint ? [spec.bone] : spec.from;
    this.own = new Set(from.map((b) => bones.indexOf(this.name(b))));
    this.o = [rest[at]! * side + off[0], rest[at + 1]! + off[1], rest[at + 2]! + off[2]];
    this.sin = Math.sin(spec.tilt ?? 0); this.cos = Math.cos(spec.tilt ?? 0);
    this.rows = Math.ceil((spec.down + (spec.dome ? 0 : spec.up)) / STEP) + 1 + (spec.dome ? ARCS : 0);
    const n = this.rows * AROUND; this.raw = this.near = this.soft = new Float32Array(n); this.weight = new Float32Array(n * bones.length); this.bone = new Uint8Array(n * HELD); this.share = new Float32Array(n * HELD); this.sum = new Float32Array(bones.length);
  }
  /** Vermisst das Glied in kleinen Schritten; danach gelten die Abfragen. */
  *measure(): Steps {
    const { spec, raw } = this, list: number[] = []; yield* this.gather(list);
    if (spec.dome) this.axes = this.halves(list);
    yield* this.pick(list); this.fill(); this.pack(); yield;
    const wide = this.grow(raw); let g = spec.calm === -1 ? raw : wide; for (let k = 0; k < (spec.calm ?? 0); k++) g = this.blur(this.blur(this.grow(g)));
    this.near = this.blur(g); for (let i = 0; i < raw.length; i++) this.near[i] = Math.max(this.near[i]!, raw[i]!);
    let soft = wide; for (let k = 0; k < 20; k++) { if (k % 5 === 4) yield; soft = this.blur(soft); } this.soft = soft;
  }
  private name(b: string) { return this.side < 0 ? b.replace(/[LR]$/, (c) => (c === 'L' ? 'R' : 'L')) : b; }

  /** Rahmen des Glieds ↔ Ruhelage der Datei */
  toLocal(x: number, y: number, z: number): V3 { const a = x * this.side - this.o[0], b = y - this.o[1]; return [a * this.cos + b * this.sin, b * this.cos - a * this.sin, z - this.o[2]]; }
  /** Richtung aus dem Rahmen in die Ruhelage, Länge 1 */
  turn(x: number, y: number, z: number): V3 { const l = hypot3(x, y, z) || 1; return [((x * this.cos - y * this.sin) * this.side) / l, (x * this.sin + y * this.cos) / l, z / l]; }
  toRest([x, y, z]: V3): V3 { return [(x * this.cos - y * this.sin + this.o[0]) * this.side, x * this.sin + y * this.cos + this.o[1], z + this.o[2]]; }

  /** Dreiecke des Glieds aus dem nahen Netz und dem der Spielansicht, dicht mit Punkten belegt: x, y, z, Ecken und Anteile */
  private *gather(out: number[]): Steps {
    const { d, spec, own } = this, P = d.position;
    const share = new Float32Array(d.n), L = new Float64Array(d.n * 3);
    for (let v = 0; v < d.n; v++) { for (let k = 0; k < 4; k++) if (own.has(d.skinIndex[v * 4 + k]!)) share[v]! += d.skinWeight[v * 4 + k]!; const p = this.toLocal(P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!); L[v * 3] = p[0]; L[v * 3 + 1] = p[1]; L[v * 3 + 2] = p[2]; if (v % 2000 === 1999) yield; }
    const top = spec.up + STEP, low = -spec.down - STEP, mid = -this.o[0], enough = 3 * (spec.pure ?? 0.45); let work = 0;
    for (const list of [d.lists[0], d.lists[1]]) for (let t = 0; t < list.length; t += 3) {
      const a = list[t]!, b = list[t + 1]!, c = list[t + 2]!; if (d.cuts && d.looks[d.look[a]!]!.cap) continue; /* Kappen liegen im Gelenk verborgen */ if (share[a]! + share[b]! + share[c]! < enough) continue;
      const A = a * 3, B = b * 3, C = c * 3, y0 = L[A + 1]!, y1 = L[B + 1]!, y2 = L[C + 1]!; if (Math.min(y0, y1, y2) > top || Math.max(y0, y1, y2) < low) continue;
      const span = Math.max(hypot3(L[A]! - L[B]!, y0 - y1, L[A + 2]! - L[B + 2]!), hypot3(L[B]! - L[C]!, y1 - y2, L[B + 2]! - L[C + 2]!), hypot3(L[C]! - L[A]!, y2 - y0, L[C + 2]! - L[A + 2]!)), n = Math.max(1, Math.ceil(span / GRAIN)); if ((work += n * n) > 4000) { work = 0; yield; }
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
        const u = i / n, v = j / n, w = 1 - u - v, x = L[A]! * u + L[B]! * v + L[C]! * w, y = y0 * u + y1 * v + y2 * w, z = L[A + 2]! * u + L[B + 2]! * v + L[C + 2]! * w;
        if (y > top || y < low || x * x + z * z > spec.reach ** 2 || (spec.half && x < mid) || (spec.inner && x < -spec.inner)) continue;
        out.push(x, y, z, a, b, c, u, v);
      }
    }
  }
  /** Halbachsen einer Kuppel: Breite und Tiefe knapp über dem Ursprung, Höhe des Scheitels */
  private halves(list: number[]): V3 {
    let x = 0, y = 0, front = 0, back = 0;
    for (let i = 0; i < list.length; i += 8) { const px = list[i]!, py = list[i + 1]!, pz = list[i + 2]!; if (py > 0) y = Math.max(y, py); if (py > -0.01 && py < 0.05) { x = Math.max(x, px); front = Math.max(front, pz); back = Math.min(back, pz); } }
    return [x || 0.1, y || 0.1, (front - back) / 2 || 0.1];
  }
  /** Zeile und Winkel einer Stelle (gebrochen); die Halbmesser stehen im Maß von `axes` */
  private cell(x: number, y: number, z: number): [row: number, around: number, r: number] {
    const { spec, axes } = this, qx = x / axes[0], qz = z / axes[2], flat = Math.sqrt(qx * qx + qz * qz), a = (Math.atan2(qx, qz) / TAU) * AROUND, base = spec.dome ? ARCS : 0;
    if (spec.dome && y >= 0) { const qy = y / axes[1]; return [ARCS * (1 - Math.atan2(qy, flat) / (Math.PI / 2)), a, Math.sqrt(flat * flat + qy * qy)]; } // Zeile 0 = Scheitel
    return [base + ((spec.dome ? 0 : spec.up) - y) / STEP, a, flat];
  }
  private *pick(list: number[]): Steps {
    const { raw, weight, d } = this, nb = this.bones.length, best = new Int32Array(raw.length).fill(-1);
    for (let i = 0; i < list.length; i += 8) { if (i % 32000 === 31992) yield; const [row, a, r] = this.cell(list[i]!, list[i + 1]!, list[i + 2]!), j = Math.round(row); if (j < 0 || j >= this.rows) continue; const c = j * AROUND + wrap(Math.round(a)); if (r > raw[c]!) { raw[c] = r; best[c] = i; } }
    for (let c = 0; c < raw.length; c++) { const i = best[c]!; if (i < 0) continue; const u = list[i + 6]!, v = list[i + 7]!; for (const [e, s] of [[3, u], [4, v], [5, 1 - u - v]] as const) for (let k = 0; k < 4; k++) weight[c * nb + d.skinIndex[list[i + e]! * 4 + k]!]! += d.skinWeight[list[i + e]! * 4 + k]! * s; } // alle Knochen: Was anliegt, geht genau mit der Haut
  }
  /** Lücken schließen: erst in der Zeile zwischen den Nachbarn, dann von der nächsten Zeile her */
  private fill() {
    const { raw, weight, rows } = this, nb = this.bones.length, copy = (from: number, to: number) => { for (let k = 0; k < nb; k++) weight[to * nb + k] = weight[from * nb + k]!; }, full: number[] = [];
    for (let j = 0; j < rows; j++) {
      const hit: number[] = []; for (let i = 0; i < AROUND; i++) if (raw[j * AROUND + i]! > 0) hit.push(i); if (hit.length < 3) { for (const i of hit) raw[j * AROUND + i] = 0; continue; } full.push(j);
      hit.forEach((i, q) => { const next = hit[(q + 1) % hit.length]! + (q === hit.length - 1 ? AROUND : 0), a = j * AROUND + i, b = j * AROUND + wrap(next); for (let m = i + 1; m < next; m++) { const t = (m - i) / (next - i), c = j * AROUND + wrap(m); raw[c] = raw[a]! * (1 - t) + raw[b]! * t; copy(t < 0.5 ? a : b, c); } });
    }
    if (!full.length) { raw.fill(this.spec.bare ?? 0.05); for (let c = 0; c < raw.length; c++) weight[c * nb + this.bones.indexOf(this.name(this.spec.bone))] = 1; return; }
    for (let j = 0; j < rows; j++) if (!full.includes(j)) { const f = full.reduce((m, q) => (Math.abs(q - j) < Math.abs(m - j) ? q : m)); for (let i = 0; i < AROUND; i++) { raw[j * AROUND + i] = raw[f * AROUND + i]!; copy(f * AROUND + i, j * AROUND + i); } }
  }
  /** je Zelle nur die stärksten Knochen behalten */
  private pack() {
    const nb = this.bones.length, { weight, bone, share } = this;
    for (let c = 0; c < this.raw.length; c++) for (let n = 0; n < HELD; n++) { let top = c * nb; for (let e = top; e < (c + 1) * nb; e++) if (weight[e]! > weight[top]!) top = e; if (!weight[top]) break; bone[c * HELD + n] = top - c * nb; share[c * HELD + n] = weight[top]!; weight[top] = 0; }
    this.weight = new Float32Array(0);
  }
  /** größter Wert der acht Nachbarn: Zwischen zwei Punkten eines Stücks schaut so nichts hervor */
  private grow(g: Float32Array): Float32Array {
    const out = new Float32Array(g.length); for (let j = 0; j < this.rows; j++) for (let i = 0; i < AROUND; i++) { let v = g[j * AROUND + i]!; for (let q = Math.max(0, j - 1); q <= Math.min(this.rows - 1, j + 1); q++) v = Math.max(v, g[q * AROUND + wrap(i - 1)]!, g[q * AROUND + i]!, g[q * AROUND + wrap(i + 1)]!); out[j * AROUND + i] = v; } return out;
  }
  private blur(g: Float32Array): Float32Array {
    const n = g.length, h = new Float32Array(n), out = new Float32Array(n), last = this.rows - 1;
    for (let j = 0; j <= last; j++) for (let i = 0; i < AROUND; i++) h[j * AROUND + i] = (g[j * AROUND + wrap(i - 1)]! + 2 * g[j * AROUND + i]! + g[j * AROUND + wrap(i + 1)]!) / 4;
    for (let j = 0; j <= last; j++) for (let i = 0; i < AROUND; i++) out[j * AROUND + i] = (h[Math.max(0, j - 1) * AROUND + i]! + 2 * h[j * AROUND + i]! + h[Math.min(last, j + 1) * AROUND + i]!) / 4;
    if (this.spec.dome) { let s = 0; for (let i = 0; i < AROUND; i++) s += out[i]!; out.fill(s / AROUND, 0, AROUND); } // Scheitel: ein Punkt, ein Wert
    return out;
  }
  private corners(x: number, y: number, z: number): [number, number][] {
    const [row, a] = this.cell(x, y, z), j = Math.min(this.rows - 1.001, Math.max(0, row)), j0 = Math.floor(j), i0 = Math.floor(a), t = j - j0, u = a - i0;
    return [[j0 * AROUND + wrap(i0), (1 - t) * (1 - u)], [j0 * AROUND + wrap(i0 + 1), (1 - t) * u], [(j0 + 1) * AROUND + wrap(i0), t * (1 - u)], [(j0 + 1) * AROUND + wrap(i0 + 1), t * u]];
  }
  /** Oberfläche in Richtung einer Stelle des Rahmens */
  spot(x: number, y: number, z: number): Spot { let r = 0, soft = 0; for (const [c, k] of this.corners(x, y, z)) { r += this.near[c]! * k; soft += this.soft[c]! * k; } return { r, soft }; }
  /** gemessene Entfernung von der Achse (m) in Richtung (x, z) auf dieser Höhe, bei Kuppeln vom Ursprung aus */
  reach(x: number, y: number, z: number): number { const up = this.spec.dome && y > 0 ? y : 0, [ax, ay, az] = this.axes; return (this.exact(x, y, z) / (hypot3(x / ax, up / ay, z / az) || 1)) * hypot3(x, up, z); }
  /** gemessener Halbmesser ohne Zugabe, im Maß von `axes` */
  exact(x: number, y: number, z: number): number { let r = 0; for (const [c, k] of this.corners(x, y, z)) r += this.raw[c]! * k; return r; }
  /** Woran die Oberfläche dort hängt: abwechselnd Nummer des Knochens in der Datei und Anteil, höchstens vier, Summe 1 */
  hold(x: number, y: number, z: number): number[] {
    const nb = this.bones.length, sum = this.sum.fill(0), { bone, share } = this; for (const [c, k] of this.corners(x, y, z)) if (k > 0) for (let e = c * HELD, end = e + HELD; e < end && share[e]!; e++) sum[bone[e]!]! += share[e]! * k;
    const out: number[] = []; let all = 0;
    for (let n = 0; n < 4; n++) { let top = -1; for (let b = 0; b < nb; b++) if (sum[b]! > 0.02 && (top < 0 || sum[b]! > sum[top]!)) top = b; if (top < 0) break; out.push(top, sum[top]!); all += sum[top]!; sum[top] = 0; }
    if (!all) return [this.bones.indexOf(this.name(this.spec.bone)), 1];
    for (let e = 1; e < out.length; e += 2) out[e]! /= all; return out;
  }
}
const known = new WeakMap<MeshData, Map<string, Shell>>();
/** Hülle eines Glieds, je Körperdatei einmal gemessen */
export function* shellSteps(d: MeshData, key: string, spec: ShellSpec, side: 1 | -1): Steps<Shell> {
  let own = known.get(d); if (!own) known.set(d, (own = new Map()));
  const k = key + side, had = own.get(k); if (had) return had;
  const s = new Shell(d, spec, side); yield* s.measure(); own.set(k, s); return s;
}
export const shellOf = (d: MeshData, key: string, spec: ShellSpec, side: 1 | -1): Shell => finishSteps(shellSteps(d, key, spec, side));
