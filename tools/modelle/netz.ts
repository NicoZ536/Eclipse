/** Arbeitsnetz des Umwandlers: verschweißte Punkte, Dreiecke und was an ihnen hängt. */
import { SLOTS, strongest, type Soup } from './glb';

export interface Mesh { /** Lage je Punkt */ P: Float64Array; /** drei Punkte je Dreieck */ T: Uint32Array }
/** Verschweißt Ecken am selben Ort (Raster `step`) und lässt entartete und doppelte Dreiecke weg; `keep` nennt die Dreiecke der Vorlage. */
export function weld(position: Float64Array, step: number): Mesh & { keep: Uint32Array } {
  const places = new Map<string, number>(), P: number[] = [], T: number[] = [], keep: number[] = [], seen = new Set<string>();
  const at = (i: number) => {
    const x = position[i * 3]!, y = position[i * 3 + 1]!, z = position[i * 3 + 2]!, key = `${Math.round(x / step)},${Math.round(y / step)},${Math.round(z / step)}`;
    let v = places.get(key);
    if (v === undefined) { places.set(key, (v = P.length / 3)); P.push(x, y, z); }
    return v;
  };
  for (let t = 0; t < position.length / 9; t++) {
    const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2);
    if (a === b || b === c || a === c) continue;
    const low = Math.min(a, b, c), key = low === a ? `${a},${b},${c}` : low === b ? `${b},${c},${a}` : `${c},${a},${b}`;
    if (seen.has(key)) continue;
    seen.add(key); T.push(a, b, c); keep.push(t);
  }
  return { P: Float64Array.from(P), T: Uint32Array.from(T), keep: Uint32Array.from(keep) };
}

/** Flächennormale mal doppelte Fläche */
export function faceNormals({ P, T }: Mesh): Float64Array {
  const out = new Float64Array(T.length);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t]! * 3, b = T[t + 1]! * 3, c = T[t + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
    out[t] = uy * vz - uz * vy; out[t + 1] = uz * vx - ux * vz; out[t + 2] = ux * vy - uy * vx;
  }
  return out;
}
export const areas = (N: Float64Array): Float64Array => Float64Array.from({ length: N.length / 3 }, (_, f) => Math.hypot(N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!) / 2);
/** gemittelte Richtung je Punkt */
export function pointNormals(m: Mesh, N = faceNormals(m)): Float64Array {
  const out = new Float64Array(m.P.length);
  for (let i = 0; i < m.T.length; i++) { const f = i - (i % 3), v = m.T[i]! * 3; for (let k = 0; k < 3; k++) out[v + k]! += N[f + k]!; }
  for (let v = 0; v < out.length; v += 3) { const l = Math.hypot(out[v]!, out[v + 1]!, out[v + 2]!) || 1; out[v]! /= l; out[v + 1]! /= l; out[v + 2]! /= l; }
  return out;
}
/** Nachbardreiecke über gemeinsame Kanten, je Dreieck eine Liste aus Nachbar und Kantenlänge */
export function neighbours({ P, T }: Mesh): { to: number; length: number }[][] {
  const edges = new Map<number, number[]>(), n = P.length / 3, out: { to: number; length: number }[][] = Array.from({ length: T.length / 3 }, () => []);
  for (let i = 0; i < T.length; i++) { const a = T[i]!, b = T[i % 3 === 2 ? i - 2 : i + 1]!, key = Math.min(a, b) * n + Math.max(a, b), l = edges.get(key); if (l) l.push((i / 3) | 0); else edges.set(key, [(i / 3) | 0]); }
  for (const [key, faces] of edges) {
    if (faces.length < 2) continue;
    const a = Math.floor(key / n) * 3, b = (key % n) * 3, length = Math.hypot(P[a]! - P[b]!, P[a + 1]! - P[b + 1]!, P[a + 2]! - P[b + 2]!);
    for (const f of faces) for (const g of faces) if (f !== g) out[f]!.push({ to: g, length });
  }
  return out;
}
/** zusammenhängende Teile: Nummer je Punkt */
export function pieces({ P, T }: Mesh): { of: Int32Array; count: number } {
  const up = Int32Array.from({ length: P.length / 3 }, (_, i) => i), root = (v: number) => { while (up[v] !== v) v = up[v] = up[up[v]!]!; return v; };
  for (let t = 0; t < T.length; t += 3) { const a = root(T[t]!); up[root(T[t + 1]!)] = a; up[root(T[t + 2]!)] = a; }
  const names = new Map<number, number>(), of = new Int32Array(up.length);
  for (let v = 0; v < up.length; v++) { const r = root(v); let k = names.get(r); if (k === undefined) names.set(r, (k = names.size)); of[v] = k; }
  return { of, count: names.size };
}
export interface Box { min: [number, number, number]; max: [number, number, number] }
export function boxOf(P: ArrayLike<number>): Box {
  const min: Box['min'] = [Infinity, Infinity, Infinity], max: Box['max'] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i]! < min[k]!) min[k] = P[i]!; if (P[i]! > max[k]!) max[k] = P[i]!; }
  return { min, max };
}

/** Teilt Kanten, die `split` verlangt; Nachbarn teilen mit, es entstehen keine Risse. */
export function refine(s: Soup, split: (s: Soup, face: number) => boolean, longest: number, rounds = 4, most = 260_000): Soup {
  for (let round = 0; round < rounds; round++) {
    const n = s.material.length, P = s.position, key = (i: number) => `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`, cut = new Set<string>();
    const edge = (i: number, j: number) => { const a = key(i), b = key(j); return a < b ? `${a}|${b}` : `${b}|${a}`; }, size = (i: number, j: number) => Math.hypot(P[i * 3]! - P[j * 3]!, P[i * 3 + 1]! - P[j * 3 + 1]!, P[i * 3 + 2]! - P[j * 3 + 2]!);
    for (let f = 0; f < n; f++) { const i = f * 3; if (Math.max(size(i, i + 1), size(i + 1, i + 2), size(i + 2, i)) <= longest || !split(s, f)) continue; for (const [a, b] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]] as const) if (size(a, b) > longest) cut.add(edge(a, b)); }
    if (!cut.size || n + cut.size * 2 > most) return s;
    const position: number[] = [], uv: number[] = [], tone: number[] = [], material: number[] = [], joints: number[] = [], shares: number[] = [];
    type Corner = { p: number[]; t: number[]; c: number[]; /** Knochen und Gewichte */ s: [number, number][] };
    const skinAt = (i: number): Corner['s'] => (s.skin ? Array.from({ length: SLOTS }, (_, k): [number, number] => [s.skin!.index[i * SLOTS + k]!, s.skin!.weight[i * SLOTS + k]!]).filter(([, w]) => w > 0) : []);
    const corner = (i: number): Corner => ({ p: [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!], t: [s.uv[i * 2]!, s.uv[i * 2 + 1]!], c: [s.tone[i * 3]!, s.tone[i * 3 + 1]!, s.tone[i * 3 + 2]!], s: skinAt(i) });
    const middle = (a: Corner, b: Corner): Corner => { const half = (x: number[], y: number[]) => x.map((v, k) => (v + y[k]!) / 2); return { p: half(a.p, b.p), t: half(a.t, b.t), c: half(a.c, b.c), s: strongest([...a.s, ...b.s].map(([j, w]) => [j, w / 2])) }; };
    for (let f = 0; f < n; f++) {
      const i = f * 3, c = [corner(i), corner(i + 1), corner(i + 2)] as const, m = [cut.has(edge(i, i + 1)), cut.has(edge(i + 1, i + 2)), cut.has(edge(i + 2, i))].map((yes, k) => (yes ? middle(c[k]!, c[(k + 1) % 3]!) : null));
      const put = (...tri: Corner[]) => { for (const q of tri) { position.push(...q.p); uv.push(...q.t); tone.push(...q.c); if (s.skin) for (let k = 0; k < SLOTS; k++) { joints.push(q.s[k]?.[0] ?? 0); shares.push(q.s[k]?.[1] ?? 0); } } material.push(s.material[f]!); };
      const count = m.filter(Boolean).length;
      if (!count) put(...c);
      else if (count === 3) { put(c[0], m[0]!, m[2]!); put(c[1], m[1]!, m[0]!); put(c[2], m[2]!, m[1]!); put(m[0]!, m[1]!, m[2]!); }
      else if (count === 1) { const k = m.findIndex(Boolean), a = c[k]!, b = c[(k + 1) % 3]!, d = c[(k + 2) % 3]!; put(a, m[k]!, d); put(m[k]!, b, d); }
      else { const k = m.findIndex((q) => !q), a = c[k]!, b = c[(k + 1) % 3]!, d = c[(k + 2) % 3]!, bd = m[(k + 1) % 3]!, da = m[(k + 2) % 3]!; put(d, da, bd); put(a, b, bd); put(a, bd, da); }
    }
    s = { ...s, position: Float64Array.from(position), uv: Float32Array.from(uv), tone: Float32Array.from(tone), material: Uint16Array.from(material), ...(s.skin ? { skin: { index: Uint16Array.from(joints), weight: Float32Array.from(shares) } } : {}) };
  }
  return s;
}
