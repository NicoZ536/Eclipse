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
export function traceContours(f: Float32Array, w: number, h: number, smooth = 2): Float32Array[] { const work = traceSteps(f, w, h, smooth); for (;;) { const r = work.next(); if (r.done) return r.value; } }
/** Dasselbe in Häppchen: Jedes `yield` darf ein Bild ausliefern. */
export function* traceSteps(f: Float32Array, w: number, h: number, smooth = 2): Generator<void, Float32Array[], void> {
  const W = w + 2, at = (x: number, z: number) => (x < 0 || z < 0 || x >= w || z >= h ? 0 : f[z * w + x]!);
  // Raster mit leerem Rand: Ecke (x, z) liegt bei (z+1)·W + x+1. Kantenschlüssel: waagerecht ab Ecke i = 2·i, senkrecht = 2·i+1.
  const land = new Uint8Array(W * (h + 2)), next = new Int32Array(land.length * 2).fill(-1), starts: number[] = [], step = [0, 3, 2 * W, 1];
  for (let z = 0, i = 0; z < h; z++) for (let x = 0; x < w; x++, i++) if (f[i]! > ISO) land[(z + 1) * W + x + 1] = 1;
  yield; for (let i = 0; i < land.length - W - 1; i++) {
    if (i % 6000 === 5999) yield;
    const n = land[i]! | (land[i + 1]! << 1) | (land[i + W + 1]! << 2) | (land[i + W]! << 3); if (!n || n === 15 || i % W === W - 1) continue;
    const c = CASES[n]!; for (let j = 0; j < c.length; j += 2) { const from = 2 * i + step[c[j]!]!; next[from] = 2 * i + step[c[j + 1]!]!; starts.push(from); }
  }
  const point = (k: number, out: number[]) => {
    const i = k >> 1, x = (i % W) - 1, z = Math.floor(i / W) - 1, a = at(x, z), b = k & 1 ? at(x, z + 1) : at(x + 1, z), t = (ISO - a) / (b - a || 1);
    out.push(x + 0.5 + (k & 1 ? 0 : t), z + 0.5 + (k & 1 ? t : 0));
  };
  const lines: Float32Array[] = []; let done = 0;
  for (const start of starts) {
    if (done > 400) { done = 0; yield; }
    const pts: number[] = []; for (let k = start, n = next[k]!; n >= 0; n = next[k]!) { next[k] = -1; point(k, pts); k = n; } done += pts.length;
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
/** Dasselbe in Häppchen, für die Ladezeit */
export function* coastSteps(m: LevelMap): Generator<void, Float32Array[], void> { let l = lines.get(m); if (l) return l; const f = walkField(m); yield; l = yield* traceSteps(f, m.w, m.h); lines.set(m, l); return l; }
export function coastOf(m: LevelMap): Float32Array[] { let l = lines.get(m); if (!l) lines.set(m, (l = traceContours(walkField(m), m.w, m.h))); return l; }
