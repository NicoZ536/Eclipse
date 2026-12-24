/**
 * Flächen, die niemand je sieht: Stöße zwischen Mauersteinen, das Innere von Kisten, Schalen und Rahmen. Die Kamera dreht sich nie und blickt immer von oben, die Sonne ebenso.
 * Welche das sind, rechnet `src/render/dev/verdeckt.mjs` vorab aus (`props/maskData.ts`); hier stehen die Rechnung selbst und das Anwenden der Liste.
 */
import * as THREE from 'three';

/** Blickhöhen in Grad: Kamera samt Rand, Zoom, Streckung und leichter Neigung der Dinge; Sonne vom Morgen bis zum Mittag */
export const EYES = [20, 30, 40, 50, 60, 70, 80, 88], SUNS = [30, 37, 44, 51];
/** Steht ein Ding mit dieser Lage aufrecht? Nur dann gilt die Liste seiner verdeckten Flächen (Deckel, Waagen und Fallendes kippen) */
export const upright = (e: ArrayLike<number>) => e[5]! > 0 && Math.abs(e[4]!) + Math.abs(e[6]!) < e[5]! * 0.17 && Math.abs(e[1]!) + Math.abs(e[9]!) < e[5]! * 0.17;
/** so viele Treffer machen ein Dreieck sichtbar */ const HITS = 4;
/** Netz (ganz oder vereinfacht) → Fassung ohne Verdecktes, gefüllt von props/index.ts. Steht hier, damit die Sichtfenster nicht die Requisiten mitladen */ export const lean = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** diese Fassung, sonst das Netz selbst */ export const leanOf = (g: THREE.BufferGeometry): THREE.BufferGeometry => lean.get(g) ?? g;
type Vec = readonly [number, number, number]; type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/**
 * 1 je Dreieck, das aus irgendeiner der Richtungen zu sehen ist. Es zählen Bildpunkte, an denen es vorn liegt, und Blicke, in denen seine Mitte frei ist; Winziges bleibt so erhalten. An gemeinsamen Kanten
 * liegen auch verdeckte Flächen für einen Punkt gleichauf, darum genügt ein einzelner Treffer nicht. Alles, was sich im Shader bewegt, bleibt stehen.
 * Bewegtes und Weiches verdeckt seinerseits nichts.
 */
export function seenFaces(g: THREE.BufferGeometry, heights: readonly number[], turns = 24, R = 360): Uint8Array {
  const p = g.attributes.position!, ix = g.index!, n = ix.count / 3, out = new Uint8Array(n), hits = new Uint16Array(n), mat = g.attributes.aMat, mv = g.attributes.aMove; g.computeBoundingSphere(); const { center: c, radius } = g.boundingSphere!, s = (R / 2 - 2) / Math.max(radius, 1e-6), EPS = 0.004;
  const free = Uint8Array.from({ length: n }, (_, t) => ([0, 1, 2].some((k) => { const v = ix.getX(t * 3 + k); return (mat && mat.getY(v) > 0) || (mv && mv.getX(v) > 0 && mv.getX(v) < 0.0412); }) ? 1 : 0)), X = new Float32Array(p.count), Y = new Float32Array(p.count), Z = new Float32Array(p.count), depth = new Float32Array(R * R);
  for (let t = 0; t < n; t++) if (free[t]) out[t] = 1;
  for (const h of heights) for (let k = 0; k < turns; k++) {
    const a = ((k + 0.37) / turns) * Math.PI * 2, e = (h * Math.PI) / 180, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - c.x, y = p.getY(i) - c.y, z = p.getZ(i) - c.z; X[i] = (x * ca - z * sa) * s + R / 2; Y[i] = (-x * se * sa + y * ce - z * se * ca) * s + R / 2; Z[i] = x * ce * sa + y * se + z * ce * ca; }
    depth.fill(-1e9); const each = (t: number, hit: (q: number, z: number) => boolean) => {
      const i = ix.getX(t * 3), j = ix.getX(t * 3 + 1), l = ix.getX(t * 3 + 2), x0 = X[i]!, y0 = Y[i]!, dx1 = X[j]! - x0, dy1 = Y[j]! - y0, dx2 = X[l]! - x0, dy2 = Y[l]! - y0, A = dx1 * dy2 - dx2 * dy1; if (Math.abs(A) < 1e-9) return;
      const xa = Math.max(0, Math.ceil(Math.min(x0, X[j]!, X[l]!) - 0.5)), xb = Math.min(R - 1, Math.floor(Math.max(x0, X[j]!, X[l]!) - 0.5)), ya = Math.max(0, Math.ceil(Math.min(y0, Y[j]!, Y[l]!) - 0.5)), yb = Math.min(R - 1, Math.floor(Math.max(y0, Y[j]!, Y[l]!) - 0.5));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const px = x + 0.5 - x0, py = y + 0.5 - y0, u = (px * dy2 - dx2 * py) / A, v = (dx1 * py - px * dy1) / A; if (u < 0 || v < 0 || u + v > 1) continue; if (hit(y * R + x, Z[i]! * (1 - u - v) + Z[j]! * u + Z[l]! * v)) return; }
    };
    for (let t = 0; t < n; t++) if (!free[t]) each(t, (q, z) => { if (z > depth[q]!) depth[q] = z; return false; });
    /** liegt der Punkt vor allem anderen, oder steht dort nichts? */ const open = (x: number, y: number, z: number) => { const q = Math.min(R - 1, Math.max(0, Math.floor(y))) * R + Math.min(R - 1, Math.max(0, Math.floor(x))); return z > depth[q]! - EPS; };
    for (let t = 0; t < n; t++) { if (out[t]) continue; const i = ix.getX(t * 3), j = ix.getX(t * 3 + 1), l = ix.getX(t * 3 + 2); each(t, (q, z) => { if (z > depth[q]! - 1e-5) hits[t]!++; return hits[t]! >= HITS; }); if (hits[t]! < HITS && open((X[i]! + X[j]! + X[l]!) / 3, (Y[i]! + Y[j]! + Y[l]!) / 3, (Z[i]! + Z[j]! + Z[l]!) / 3)) hits[t]!++; if (hits[t]! >= HITS) out[t] = 1; }
  } return out;
}
/** Kennung eines Netzes aus Zahl und Lage seiner Punkte. Weicht ein Browser oder ein geändertes Modell ab, findet sich keine Liste, und das Ding wird wie bisher ganz gezeichnet. */
export function printOf(g: THREE.BufferGeometry): string {
  const p: Attr = g.attributes.position!, ix = g.index!; let a = 0, b = 0, c = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + (i % 7); a += x * w; b += y * w; c += (z + x * y) * w; } let d = 0; for (let i = 0; i < ix.count; i++) d = (d * 31 + ix.getX(i)) >>> 0;
  return `${(ix.count / 3).toString(36)}.${d.toString(36)}.${[a, b, c].map((v) => Math.round(v * 20).toString(36)).join('.')}`;
}
const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** sechs Dreiecke je Zeichen */
export const encode = (seen: Uint8Array): string => { let s = ''; for (let i = 0; i < seen.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (seen[i + k] ?? 0) << k; s += CODE[v]; } return s; };
const pick = (mask: string, t: number) => (CODE.indexOf(mask[(t / 6) | 0]!) >> (t % 6)) & 1;
/** Netze, die aus einem anderen entstanden: Sie fragen ihr Vorbild, denn Kürzen reißt dichte Körper auf und Vergröbern verschweißt sie */ export const shellBy = new WeakMap<THREE.BufferGeometry, () => Int8Array>();
/** Antwort von `g` für seine gekürzte Fassung */ export const shellPart = (g: THREE.BufferGeometry, mask: string) => Int8Array.from([...shellOf(g)].filter((_, t) => pick(mask, t)));
/**
 * 1 oder -1 je Dreieck eines dichten Körpers (-1: Umlauf nach innen gedreht), sonst 0. Dicht heißt: Jede Kante wird in beiden Richtungen gleich oft durchlaufen; fehlen dürfen nur Unterseiten, denn von oben kommt dort kein Blick hinein.
 * Vor der Rückseite eines dichten Körpers liegt immer eine Vorderseite: Für seinen Umriss zählt sie nicht.
 */
export function shellOf(g: THREE.BufferGeometry): Int8Array {
  const by = shellBy.get(g); if (by) return by();
  const p = g.attributes.position!, ix = g.index!, n = ix.count / 3, out = new Int8Array(n), ids = new Map<string, number>(), at = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`; let v = ids.get(k); if (v === undefined) ids.set(k, (v = ids.size)); at[i] = v; }
  const up = Int32Array.from({ length: ids.size }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, edges = new Map<number, [number, number]>(), N = ids.size, V = (t: number, k: number) => at[ix.getX(t * 3 + k)]!, flat = (t: number) => V(t, 0) === V(t, 1) || V(t, 1) === V(t, 2) || V(t, 0) === V(t, 2);
  for (let t = 0; t < n; t++) { if (flat(t)) continue; for (let k = 0; k < 3; k++) { const i = V(t, k), j = V(t, (k + 1) % 3), key = Math.min(i, j) * N + Math.max(i, j), e = edges.get(key) ?? [0, 0]; e[i < j ? 0 : 1]++; edges.set(key, e); up[root(i)] = root(j); } }
  const base = new Map<number, number>(), bad = new Set<number>(), size = new Map<number, number>(); for (let i = 0; i < p.count; i++) { const r = root(at[i]!); if (!base.has(r)) base.set(r, i); }
  for (let t = 0; t < n; t++) {
    if (flat(t)) continue; const r = root(V(t, 0)), q = [0, 1, 2].map((k) => ix.getX(t * 3 + k)); for (let k = 0; k < 3; k++) {
      const i = V(t, k), j = V(t, (k + 1) % 3), e = edges.get(Math.min(i, j) * N + Math.max(i, j))!; if (e[0] === e[1]) continue; // offen nur dort, wo eine Unterseite fehlt: flache Kante, die Fläche steigt von ihr auf
      const u = q[k]!, w = q[(k + 1) % 3]!, dy = Math.abs(p.getY(u) - p.getY(w)), wide = Math.hypot(p.getX(u) - p.getX(w), p.getZ(u) - p.getZ(w)); if (dy > wide * 0.8 || p.getY(q[(k + 2) % 3]!) < Math.min(p.getY(u), p.getY(w))) bad.add(r); }
    const o = base.get(r)!, [A, B, C] = q.map((v) => [p.getX(v) - p.getX(o), p.getY(v) - p.getY(o), p.getZ(v) - p.getZ(o)] as const) as [Vec, Vec, Vec]; size.set(r, (size.get(r) ?? 0) + A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0]));
  }
  for (let t = 0; t < n; t++) { const r = root(V(t, 0)), v = size.get(r) ?? 0; if (!bad.has(r) && Math.abs(v) > 1e-6) out[t] = v > 0 ? 1 : -1; } return out;
}
/** Netz nur mit den genannten Dreiecken und ohne Punkte, die keines mehr braucht */
export function keepFaces(g: THREE.BufferGeometry, mask: string): THREE.BufferGeometry {
  const ix = g.index!, n = ix.count / 3, to = new Int32Array(g.attributes.position!.count).fill(-1), from: number[] = [], out: number[] = [];
  for (let t = 0; t < n; t++) { if (!pick(mask, t)) continue; for (let k = 0; k < 3; k++) { const v = ix.getX(t * 3 + k); if (to[v]! < 0) to[v] = from.push(v) - 1; out.push(to[v]!); } }
  const o = new THREE.BufferGeometry(); for (const [name, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, k = A.itemSize, arr = new (A.array.constructor as new (l: number) => THREE.TypedArray)(from.length * k); from.forEach((v, i) => { for (let j = 0; j < k; j++) arr[i * k + j] = A.array[v * k + j]!; }); o.setAttribute(name, new THREE.BufferAttribute(arr, k, A.normalized)); }
  o.setIndex(new THREE.BufferAttribute(from.length > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); o.boundingBox = g.boundingBox?.clone() ?? null; o.boundingSphere = g.boundingSphere?.clone() ?? null; if (!o.boundingBox) o.computeBoundingBox(); if (!o.boundingSphere) o.computeBoundingSphere(); shellBy.set(o, () => shellPart(g, mask)); return o;
}
