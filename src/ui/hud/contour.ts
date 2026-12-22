/** Küstenlinien der begehbaren Fläche: Rasterkarte → glatte, geschlossene Linienzüge (Marching Squares + Chaikin). */
import type { LevelMap } from '../../contracts/sim';

/** Begehbarkeit 0..1 je Zelle, leicht geglättet, damit Ufer organisch statt gestuft verlaufen. */
export function walkField(m: Pick<LevelMap, 'w' | 'h' | 'solid'>): Float32Array {
  const { w, h, solid } = m, a = new Float32Array(w * h), b = new Float32Array(w * h), at = (x: number, z: number) => (x < 0 || z < 0 || x >= w || z >= h || solid[z * w + x] ? 0 : 1);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) a[z * w + x] = (at(x - 1, z) + 2 * at(x, z) + at(x + 1, z)) / 4;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) b[z * w + x] = ((z ? a[(z - 1) * w + x]! : 0) + 2 * a[z * w + x]! + (z < h - 1 ? a[(z + 1) * w + x]! : 0)) / 4;
  return b;
}

const ISO = 0.52, T = 0, R = 1, B = 2, L = 3;
/** Gerichtete Teilstücke je Eckenmuster (Bits: links oben, rechts oben, rechts unten, links unten); Land liegt links. */
const CASES: number[][] = [[], [L, T], [T, R], [L, R], [R, B], [L, T, R, B], [T, B], [L, B], [B, L], [B, T], [T, R, B, L], [B, R], [R, L], [R, T], [T, L], []];

/** Geschlossene Linien als x,z-Folgen in Weltkoordinaten (Zellmitten bei +0,5). */
export function traceContours(f: Float32Array, w: number, h: number, smooth = 2): Float32Array[] {
  const W = w + 2, at = (x: number, z: number) => (x < 0 || z < 0 || x >= w || z >= h ? 0 : f[z * w + x]!), next = new Map<number, number>();
  // Kantenschlüssel: waagerechte Kante ab Ecke (x,z) = 2·i, senkrechte = 2·i+1
  const edge = (x: number, z: number, e: number) => { const i = (ex: number, ez: number) => (ez + 1) * W + ex + 1; return e === T ? 2 * i(x, z) : e === B ? 2 * i(x, z + 1) : e === L ? 2 * i(x, z) + 1 : 2 * i(x + 1, z) + 1; };
  for (let z = -1; z < h; z++) for (let x = -1; x < w; x++) {
    const c = CASES[(at(x, z) > ISO ? 1 : 0) | (at(x + 1, z) > ISO ? 2 : 0) | (at(x + 1, z + 1) > ISO ? 4 : 0) | (at(x, z + 1) > ISO ? 8 : 0)]!;
    for (let i = 0; i < c.length; i += 2) next.set(edge(x, z, c[i]!), edge(x, z, c[i + 1]!));
  }
  const point = (k: number, out: number[]) => {
    const i = k >> 1, x = (i % W) - 1, z = Math.floor(i / W) - 1, a = at(x, z), b = k & 1 ? at(x, z + 1) : at(x + 1, z), t = (ISO - a) / (b - a || 1);
    out.push(x + 0.5 + (k & 1 ? 0 : t), z + 0.5 + (k & 1 ? t : 0));
  };
  const lines: Float32Array[] = [];
  while (next.size) {
    const start = next.keys().next().value!, pts: number[] = []; let k: number | undefined = start;
    while (k !== undefined) { const n: number | undefined = next.get(k); next.delete(k); if (n === undefined) break; point(k, pts); k = n; if (k === start) break; }
    if (pts.length >= 16) lines.push(chaikin(pts, smooth));
  }
  return lines;
}
/** Eckenglättung geschlossener Züge. */
function chaikin(p: number[], rounds: number): Float32Array {
  for (let r = 0; r < rounds; r++) {
    const o: number[] = [], n = p.length;
    for (let i = 0; i < n; i += 2) { const x0 = p[i]!, z0 = p[i + 1]!, x1 = p[(i + 2) % n]!, z1 = p[(i + 3) % n]!; o.push(x0 * 0.75 + x1 * 0.25, z0 * 0.75 + z1 * 0.25, x0 * 0.25 + x1 * 0.75, z0 * 0.25 + z1 * 0.75); }
    p = o;
  }
  return Float32Array.from(p);
}

const lines = new WeakMap<LevelMap, Float32Array[]>();
/** Einmal je Karte berechnet; Minimap und große Karte teilen sich das Ergebnis. */
export function coastOf(m: LevelMap): Float32Array[] { let l = lines.get(m); if (!l) lines.set(m, (l = traceContours(walkField(m), m.w, m.h))); return l; }
