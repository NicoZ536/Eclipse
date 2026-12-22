/**
 * Vereinfachte Fassung eines Figurennetzes. Punkte rücken je Rasterzelle zusammen, aber nur bei gleichem Hauptknochen, damit Glieder in Bewegung getrennt bleiben.
 * Punkte am selben Ort und Knochen (Farb- und Kantennähte) wandern immer gemeinsam: es entstehen keine Risse. Leuchtende Teile, der Kopf und dünne Einzelteile werden feiner gerastert.
 */
import * as THREE from 'three';

export interface ThinOpts { /** Rasterweite des Körpers in Metern; 0 = unverändert */ body: number; /** Rasterweite der Umrisshülle */ hull: number; /** Anteil der Fläche, den jedes Einzelteil behalten muss */ keep: number; /** Einzelteile mit weniger Oberfläche (m²) entfallen, sofern sie nicht leuchten oder an einem feinen Knochen sitzen (Brauen, Lippen) */ drop?: number; /** Knochen mit halber Rasterweite */ fine?: Set<number> }
const COPY = ['normal', 'color', 'hatchDir', 'aMat', 'skinIndex', 'skinWeight'] as const;

export function thinGeometry(g: THREE.BufferGeometry, o: ThinOpts): THREE.BufferGeometry {
  const src = g.index!.array, body = (g.userData.body as number | undefined) ?? src.length, P = g.getAttribute('position').array, N = g.getAttribute('normal').array, C = g.getAttribute('color').array, H = g.getAttribute('hatchDir').array, M = g.getAttribute('aMat').array, B = g.getAttribute('skinIndex').array;
  const from: number[] = [], pos: number[] = [], index: number[] = [];
  const r = Math.round, X = new Float64Array(9), key3 = (x: number, y: number, z: number, bits: number) => ((x + bits / 2) * bits + y + bits / 2) * bits + z + bits / 2; // Ganzzahlschlüssel, unter 2^53
  const part = (a: number, b: number, cell: number, keep: number) => {
    // 1. Punkte am selben Ort und Hauptknochen verschweißen (getrennt bewegte Teile können in der Ruhelage aufeinanderliegen)
    const spot = new Map<number, number>(), spotOf = new Int32Array(P.length / 3).fill(-1), first: number[] = [], glow: number[] = [];
    for (let i = a; i < b; i++) { const v = src[i]!; if (spotOf[v]! >= 0) continue; const k = key3(r(P[v * 3]! * 2000), r(P[v * 3 + 1]! * 2000), r(P[v * 3 + 2]! * 2000), 32768) * 256 + B[v * 4]!; let s = spot.get(k); if (s === undefined) { spot.set(k, (s = first.length)); first.push(v); glow.push(0); } spotOf[v] = s; if (M[v * 4 + 2]! > 40) glow[s] = 1; }
    // 2. zusammenhängende Einzelteile finden, damit jedes Teil seine eigene Rasterweite bekommt
    const up = first.map((_, s) => s), root = (s: number) => { while (up[s] !== s) s = up[s] = up[up[s]!]!; return s; }, S = (i: number) => spotOf[src[i]!]!;
    for (let i = a; i < b; i += 3) { const q = root(S(i)); up[root(S(i + 1))] = q; up[root(S(i + 2))] = q; }
    const parts = new Map<number, { spots: number[]; tris: number[] }>(), of = (s: number) => { const q = root(s); let t = parts.get(q); if (!t) parts.set(q, (t = { spots: [], tris: [] })); return t; };
    first.forEach((_, s) => of(s).spots.push(s)); for (let i = a; i < b; i += 3) of(S(i)).tris.push(i);
    // 3. Orte je Zelle und Hauptknochen zusammenfassen; verliert ein Teil dabei zu viel Fläche (dünne Glieder, Sehnen, Risse), wird es feiner gerastert
    const cellOf = new Int32Array(first.length), sum: number[] = [], triArea = () => { const ax = X[3]! - X[0]!, ay = X[4]! - X[1]!, az = X[5]! - X[2]!, bx = X[6]! - X[0]!, by = X[7]! - X[1]!, bz = X[8]! - X[2]!; return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); };
    for (const { spots, tris } of parts.values()) {
      const base = sum.length; let full = 0; for (const i of tris) { for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) X[c * 3 + k] = P[src[i + c]! * 3 + k]!; full += triArea(); }
      if (full < (o.drop ?? 0) * 2 && !spots.some((s) => glow[s] || o.fine?.has(B[first[s]! * 4]!))) { for (const s of spots) cellOf[s] = -1; continue; }
      for (const f of cell > 0 ? [1, 0.6, 0.35, 0] : [0]) {
        const cells = new Map<number, number>(); sum.length = base;
        for (const s of spots) {
          const v = first[s]!, bone = B[v * 4]!, c = cell * f * (glow[s] || o.fine?.has(bone) ? 0.5 : 1), k = c > 0 ? (key3(r(P[v * 3]! / c), r(P[v * 3 + 1]! / c), r(P[v * 3 + 2]! / c), 8192) * 256 + bone) * 2 + glow[s]! : s;
          let q = cells.get(k); if (q === undefined) { cells.set(k, (q = sum.length / 4)); sum.push(0, 0, 0, 0); } for (let i = 0; i < 3; i++) sum[q * 4 + i]! += P[v * 3 + i]!; sum[q * 4 + 3]!++; cellOf[s] = q;
        }
        if (!f) break; let left = 0; for (const i of tris) { for (let c = 0; c < 3; c++) { const q = cellOf[S(i + c)]! * 4; for (let k = 0; k < 3; k++) X[c * 3 + k] = sum[q + k]! / sum[q + 3]!; } left += triArea(); } if (left >= full * keep) break;
      }
    }
    // 4. Punkte zusammenlegen, wenn auch Knochen, Richtung, Farbe und Schraffurlage zueinander passen (sonst verschmieren Kanten und Nähte)
    const ids = new Map<number, number>(), w = cell > 0 ? 1 / (cell * 2.5) : 0, c16 = (x: number) => Math.min(15, Math.max(0, r(x * 9))), at = (v: number) => {
      const q = cellOf[spotOf[v]!]!; let k = v;
      if (cell > 0) { const h = Math.imul(r(H[v * 3]! * w), 73856093) ^ Math.imul(r(H[v * 3 + 1]! * w), 19349663) ^ Math.imul(r(H[v * 3 + 2]! * 1.5), 83492791) ^ Math.imul(B[v * 4]! + 1, 1640531527); k = q; for (let i = 0; i < 3; i++) k = k * 3 + r(N[v * 3 + i]! * 1.3) + 1; for (let i = 0; i < 3; i++) k = k * 16 + c16(C[v * 3 + i]!); k = (k * 4 + r(M[v * 4]! * 0.01)) * 524288 + ((h >>> 13) & 524287); }
      let id = ids.get(k); if (id === undefined) { ids.set(k, (id = from.length)); from.push(v); const n = sum[q * 4 + 3]!; pos.push(sum[q * 4]! / n, sum[q * 4 + 1]! / n, sum[q * 4 + 2]! / n); } return id;
    };
    const seen = new Set<number>(), Q = sum.length / 4;
    for (let i = a; i < b; i += 3) {
      const x = cellOf[S(i)]!, y = cellOf[S(i + 1)]!, z = cellOf[S(i + 2)]!; if (x < 0 || x === y || y === z || x === z) continue;
      const k = x < y && x < z ? (x * Q + y) * Q + z : y < z ? (y * Q + z) * Q + x : (z * Q + x) * Q + y; if (seen.has(k)) continue; seen.add(k); index.push(at(src[i]!), at(src[i + 1]!), at(src[i + 2]!)); // gleiche Fläche gleicher Drehrichtung zählt einmal
    }
  };
  part(0, body, o.body, o.keep); const nb = index.length; if (body < src.length) part(body, src.length, o.hull, 0.3);
  const out = new THREE.BufferGeometry(), n = from.length; out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  for (const name of COPY) { const at = g.getAttribute(name) as THREE.BufferAttribute, s = at.itemSize, A = new (at.array.constructor as new (n: number) => Float32Array)(n * s); from.forEach((v, i) => { for (let k = 0; k < s; k++) A[i * s + k] = at.array[v * s + k]!; }); out.setAttribute(name, new THREE.BufferAttribute(A, s, at.normalized)); }
  out.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1)); out.userData.body = nb; return out;
}
