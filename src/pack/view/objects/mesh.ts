/** Netze der Werkstatt als schlichte Zahlenfelder, in den Einheiten der Grafikkarte: Farbe als Wurzel, Ton 0..1, Muster in Metern. Reine Rechnung, ohne Bild. */
import { MOVE } from '../../../render/core/move';
import type { Lay, V3 } from '../../shape/objects';

export interface Mesh {
  pos: Float32Array; nor: Float32Array; /** r g b (Wurzel, linear) und Ton */ col: Float32Array; /** Leuchten, Wind, Oberfläche, Glanz */ mat: Float32Array; /** Bewegung, siehe render/core/move */ mov: Float32Array; uv: Float32Array;
  /** Stoff eines Gegenstands der Ausrüstung (`TONES`), 0 = eigene Farbe */ tone: Uint8Array; idx: Uint32Array;
}
export const TONES = ['', 'steel', 'dark', 'trim', 'grip', 'wood', 'bone', 'cloth', 'stone', 'glow', 'edge'] as const;
/** Schrittweite der Oberflächenart im Attribut aMat */ export const SURF_STEP = 40 / 255;
export const emptyMesh = (n = 0, t = 0): Mesh => ({ pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 4), mat: new Float32Array(n * 4), mov: new Float32Array(n * 4), uv: new Float32Array(n * 2), tone: new Uint8Array(n), idx: new Uint32Array(t * 3) });
const FIELDS = [['pos', 3], ['nor', 3], ['col', 4], ['mat', 4], ['mov', 4], ['uv', 2], ['tone', 1]] as const;
export const points = (m: Mesh) => m.pos.length / 3, faces = (m: Mesh) => m.idx.length / 3;
export const cloneMesh = (m: Mesh): Mesh => ({ ...(Object.fromEntries(FIELDS.map(([k]) => [k, m[k].slice()])) as unknown as Mesh), idx: m.idx.slice() });

/** Teilnetz aus einigen Dreiecken, Punkte neu gezählt */
export function pickMesh(m: Mesh, tris: readonly number[]): Mesh {
  const to = new Int32Array(points(m)).fill(-1), from: number[] = [], idx = new Uint32Array(tris.length * 3); let at = 0;
  for (const t of tris) for (let c = 0; c < 3; c++) { const v = m.idx[t * 3 + c]!; if (to[v]! < 0) { to[v] = from.length; from.push(v); } idx[at++] = to[v]!; }
  const out = emptyMesh(from.length); out.idx = idx; for (const [k, w] of FIELDS) { const a = m[k], b = out[k]; from.forEach((v, i) => { for (let j = 0; j < w; j++) b[i * w + j] = a[v * w + j]!; }); } return out;
}
export function joinMesh(list: readonly Mesh[]): Mesh {
  const n = list.reduce((s, m) => s + points(m), 0), t = list.reduce((s, m) => s + faces(m), 0), out = emptyMesh(n, t); let v = 0, f = 0;
  for (const m of list) { for (const [k, w] of FIELDS) out[k].set(m[k], v * w); for (let i = 0; i < m.idx.length; i++) out.idx[f + i] = m.idx[i]! + v; v += points(m); f += m.idx.length; } return out;
}
export interface Box { min: V3; max: V3 }
export const EMPTY = (): Box => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
/** Schwebendes wie Rauch und Funken zählt nicht zum Umriss. */ export const airy = (kind: number) => kind >= MOVE.smoke && kind <= MOVE.spore;
export const moveKind = (m: Mesh, v: number) => Math.round(m.mov[v * 4]! * 255);
export function boxOf(m: Mesh, air = false, box = EMPTY()): Box { for (let i = 0; i < m.pos.length; i += 3) { if (!air && airy(moveKind(m, i / 3))) continue; for (let k = 0; k < 3; k++) { const x = m.pos[i + k]!; if (x < box.min[k]!) box.min[k] = x; if (x > box.max[k]!) box.max[k] = x; } } return box; }
export const middle = (b: Box): V3 => (b.min[0] > b.max[0] ? [0, 0, 0] : (b.min.map((x, k) => (x + b.max[k]!) / 2) as V3));
export const span = (b: Box): V3 => (b.min[0] > b.max[0] ? [0, 0, 0] : (b.min.map((x, k) => b.max[k]! - x) as V3));

// ---------------------------------------------------------------- Lagen
/** 3 × 4, zeilenweise */ export type M34 = readonly number[];
export const ONE: M34 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const RAD = Math.PI / 180;
/** Drehung in Grad, Reihenfolge YXZ wie im Spiel */
export function turnOf([x, y, z]: V3): number[] {
  const a = Math.cos(x * RAD), b = Math.sin(x * RAD), c = Math.cos(y * RAD), d = Math.sin(y * RAD), e = Math.cos(z * RAD), f = Math.sin(z * RAD);
  return [c * e + d * f * b, d * e * b - c * f, a * d, a * f, a * e, -b, c * f * b - d * e, d * f + c * e * b, a * c];
}
export function layMatrix(l: Lay, flip = '', add?: { at: V3; rot: V3; size: V3 }): M34 {
  const r = turnOf(l.rot), s: V3 = [...l.size]; if (flip.includes('x')) s[0] *= -1; if (flip.includes('y')) s[1] *= -1; if (flip.includes('z')) s[2] *= -1; let m = r;
  if (add) { const q = turnOf(add.rot); m = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => r[i * 3]! * q[j]! + r[i * 3 + 1]! * q[3 + j]! + r[i * 3 + 2]! * q[6 + j]!)); add.size.forEach((k, i) => { s[i]! *= k; }); }
  return [0, 1, 2].flatMap((i) => { const a = [m[i * 3]! * s[0], m[i * 3 + 1]! * s[1], m[i * 3 + 2]! * s[2]]; return [...a, l.at[i]! + (add?.at[i] ?? 0) - a[0]! * l.pin[0] - a[1]! * l.pin[1] - a[2]! * l.pin[2]]; });
}
export const mul = (a: M34, b: M34): M34 => [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => a[i * 4]! * b[j]! + a[i * 4 + 1]! * b[4 + j]! + a[i * 4 + 2]! * b[8 + j]! + (j === 3 ? a[i * 4 + 3]! : 0)));
export const through = (m: M34, [x, y, z]: readonly number[]): V3 => [m[0]! * x! + m[1]! * y! + m[2]! * z! + m[3]!, m[4]! * x! + m[5]! * y! + m[6]! * z! + m[7]!, m[8]! * x! + m[9]! * y! + m[10]! * z! + m[11]!];
export const det = (m: M34) => m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[1]! * (m[4]! * m[10]! - m[6]! * m[8]!) + m[2]! * (m[4]! * m[9]! - m[5]! * m[8]!);
export function inverse(m: M34): M34 {
  const [a, b, c, x, d, e, f, y, g, h, i, z] = m as number[], D = det(m) || 1e-12, r = [e! * i! - f! * h!, c! * h! - b! * i!, b! * f! - c! * e!, f! * g! - d! * i!, a! * i! - c! * g!, c! * d! - a! * f!, d! * h! - e! * g!, b! * g! - a! * h!, a! * e! - b! * d!].map((v) => v / D);
  return [0, 1, 2].flatMap((k) => [r[k * 3]!, r[k * 3 + 1]!, r[k * 3 + 2]!, -(r[k * 3]! * x! + r[k * 3 + 1]! * y! + r[k * 3 + 2]! * z!)]);
}
/** Setzt ein Netz an seinen Platz: Normalen über die Umkehrung, gespiegelte Dreiecke gewendet, Pendel und Drehachsen ziehen mit. */
export function moveMesh(m: Mesh, t: M34): Mesh {
  if (t.every((v, i) => v === ONE[i])) return m; const out = cloneMesh(m), inv = inverse(t), D = det(t), k = Math.cbrt(Math.abs(D)) || 1, yaw = Math.atan2(t[2]!, t[10]!), kx = Math.hypot(t[0]!, t[8]!);
  for (let i = 0; i < points(m); i++) {
    const p = through(t, [m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!]); out.pos.set(p, i * 3); const x = m.nor[i * 3]!, y = m.nor[i * 3 + 1]!, z = m.nor[i * 3 + 2]!, a = inv[0]! * x + inv[4]! * y + inv[8]! * z, b = inv[1]! * x + inv[5]! * y + inv[9]! * z, c = inv[2]! * x + inv[6]! * y + inv[10]! * z, l = Math.hypot(a, b, c) || 1; out.nor.set([a / l, b / l, c / l], i * 3);
    const kind = moveKind(m, i); if (!kind) continue; if (!airy(kind)) out.mov[i * 4 + 1] = Math.min(1, m.mov[i * 4 + 1]! * Math.sqrt(k)); if (kind === MOVE.cloth) { const w = m.mov[i * 4 + 3]! + yaw / (Math.PI * 2); out.mov[i * 4 + 3] = w - Math.floor(w); }
    const u = m.uv[i * 2]!, v = m.uv[i * 2 + 1]!; if (kind === MOVE.turn) { out.uv[i * 2] = t[0]! * u + t[2]! * v; out.uv[i * 2 + 1] = t[8]! * u + t[10]! * v; } else if (kind === MOVE.whirl) { out.uv[i * 2] = u * kx; out.uv[i * 2 + 1] = v * Math.abs(t[5]!); } else if (airy(kind) && k !== 1 && kind !== MOVE.smoke) { out.uv[i * 2] = u * k; out.uv[i * 2 + 1] = v * k; }
  }
  if (D < 0) for (let f = 0; f < out.idx.length; f += 3) { const q = out.idx[f + 1]!; out.idx[f + 1] = out.idx[f + 2]!; out.idx[f + 2] = q; }
  // Ungleich gestrecktes Teil: Das Muster liefe mit in die Länge, darum wird es an der neuen Größe frisch angelegt
  const sx = Math.hypot(t[0]!, t[4]!, t[8]!), sy = Math.hypot(t[1]!, t[5]!, t[9]!), sz = Math.hypot(t[2]!, t[6]!, t[10]!); if (Math.max(sx, sy, sz) / Math.max(1e-6, Math.min(sx, sy, sz)) > 1.15) grain(out); else if (Math.abs(k - 1) > 0.02) for (let i = 0; i < points(m); i++) if (!moveKind(m, i)) { out.uv[i * 2]! *= k; out.uv[i * 2 + 1]! *= k; } return out;
}
/** Muster (Maserung, Fugen, Risse) in Metern neu anlegen: je Punkt entlang der Hauptachse seiner Fläche */
export function grain(m: Mesh): void { for (let i = 0; i < points(m); i++) { if (moveKind(m, i)) continue; const x = Math.abs(m.nor[i * 3]!), y = Math.abs(m.nor[i * 3 + 1]!), z = Math.abs(m.nor[i * 3 + 2]!), [p, q, r] = m.pos.subarray(i * 3, i * 3 + 3) as unknown as V3; if (y > x && y > z) { m.uv[i * 2] = p; m.uv[i * 2 + 1] = r; } else if (x > z) { m.uv[i * 2] = r; m.uv[i * 2 + 1] = q; } else { m.uv[i * 2] = p; m.uv[i * 2 + 1] = q; } } }

// ---------------------------------------------------------------- Zerlegen
export interface Piece { tris: number[]; box: Box; /** Oberflächenart nach SURF */ surf: number; /** Bewegungsart nach MOVE */ move: number; glow: boolean; /** Farbe 0..1 */ col: V3; area: number }
/** Gleiche Stellen: Nummer je Punkt des Netzes */
export function weld(m: Mesh): { of: Uint32Array; n: number; at: number[] } {
  const known = new Map<string, number>(), of = new Uint32Array(points(m)), at: number[] = [];
  for (let i = 0; i < of.length; i++) { const x = m.pos[i * 3]!, y = m.pos[i * 3 + 1]!, z = m.pos[i * 3 + 2]!, k = `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`; let q = known.get(k); if (q === undefined) { known.set(k, (q = at.length / 3)); at.push(x, y, z); } of[i] = q; }
  return { of, n: at.length / 3, at };
}
function describe(m: Mesh, tris: number[]): Piece {
  const box = EMPTY(), surf = new Map<number, number>(), move = new Map<number, number>(); let area = 0, glow = 0; const c: V3 = [0, 0, 0];
  for (const t of tris) { const [a, b, d] = [m.idx[t * 3]!, m.idx[t * 3 + 1]!, m.idx[t * 3 + 2]!]; const s = triArea(m, a, b, d) + 1e-9; area += s; const u = Math.round(m.mat[a * 4 + 2]! / SURF_STEP * 10) / 10, k = moveKind(m, a); surf.set(u, (surf.get(u) ?? 0) + s); move.set(k, (move.get(k) ?? 0) + s); if (m.mat[a * 4]! > 0.5) glow += s; for (let j = 0; j < 3; j++) c[j]! += m.col[a * 4 + j]! ** 2 * s; for (const v of [a, b, d]) for (let j = 0; j < 3; j++) { const x = m.pos[v * 3 + j]!; box.min[j] = Math.min(box.min[j]!, x); box.max[j] = Math.max(box.max[j]!, x); } }
  const top = (q: Map<number, number>) => [...q].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 0; return { tris, box, surf: top(surf), move: top(move), glow: glow > area / 2, col: c.map((x) => x / (area || 1)) as V3, area };
}
export function triArea(m: Mesh, a: number, b: number, c: number): number { const p = m.pos, ux = p[b * 3]! - p[a * 3]!, uy = p[b * 3 + 1]! - p[a * 3 + 1]!, uz = p[b * 3 + 2]! - p[a * 3 + 2]!, vx = p[c * 3]! - p[a * 3]!, vy = p[c * 3 + 1]! - p[a * 3 + 1]!, vz = p[c * 3 + 2]! - p[a * 3 + 2]!; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
/** Zusammenhängende Stücke: Dreiecke, die sich eine Stelle teilen. Funken und Schwaden sind einzelne Plättchen und bleiben je Art beisammen. */
export function pieces(m: Mesh, only?: readonly number[]): Piece[] {
  const { of, n } = weld(m), up = new Int32Array(n + 4).map((_, i) => i), find = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]!]!; return a; }, list = only ?? Array.from({ length: faces(m) }, (_, i) => i), key = (t: number) => { const v = m.idx[t * 3]!, k = moveKind(m, v); return airy(k) ? n + (k - MOVE.smoke) : of[v]!; };
  for (const t of list) { const a = find(key(t)); for (let c = 0; c < 3; c++) up[find(airy(moveKind(m, m.idx[t * 3]!)) ? key(t) : of[m.idx[t * 3 + c]!]!)] = find(a); }
  const by = new Map<number, number[]>(); for (const t of list) { const r = find(key(t)), l = by.get(r); if (l) l.push(t); else by.set(r, [t]); } return [...by.values()].map((t) => describe(m, t));
}
/** Farbflächen: Dreiecke gleicher Farbe und Oberfläche, gleich ob sie sich berühren */
export function areas(m: Mesh, only?: readonly number[]): Piece[] {
  const kinds: { c: V3; s: number; g: boolean; w: number; t: number[] }[] = [];
  for (const t of only ?? Array.from({ length: faces(m) }, (_, i) => i)) {
    const v = m.idx[t * 3]!, l = Math.max(m.col[v * 4]!, m.col[v * 4 + 1]!, m.col[v * 4 + 2]!, 1e-3), c: V3 = [m.col[v * 4]! / l, m.col[v * 4 + 1]! / l, m.col[v * 4 + 2]! / l], s = Math.round(m.mat[v * 4 + 2]! / SURF_STEP), g = m.mat[v * 4]! > 0.5, w = triArea(m, v, m.idx[t * 3 + 1]!, m.idx[t * 3 + 2]!) + 1e-9;
    let k = kinds.find((q) => q.s === s && q.g === g && Math.hypot(q.c[0] - c[0], q.c[1] - c[1], q.c[2] - c[2]) < 0.07); if (!k) kinds.push((k = { c, s, g, w: 0, t: [] })); k.t.push(t); k.w += w; for (let j = 0; j < 3; j++) k.c[j]! += ((c[j]! - k.c[j]!) * w) / k.w;
  }
  return kinds.map((k) => describe(m, k.t));
}
