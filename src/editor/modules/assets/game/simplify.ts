/**
 * Netz vereinfachen durch Zusammenziehen von Kanten auf vorhandene Punkte, gewichtet nach Fehlerquadriken (Garland und Heckbert). Reine Rechnung in TypeScript:
 * Die Inhaltsrichtlinie des Servers lässt WebAssembly nicht zu, und dafür wird sie nicht gelockert.
 */
export interface Net {
  /** Ort je Punkt: Punkte am selben Ort mit anderem Aussehen bilden eine Naht */ place: ArrayLike<number>; /** Aussehen je Punkt */ look: ArrayLike<number>; /** x, y, z je Punkt */ position: ArrayLike<number>;
}
const TERMS = 11; // zehn Beiwerte der Quadrik und ihr Gewicht

/** `tris` = angestrebte Dreiecke, `error` = erlaubte Abweichung als Anteil der größten Kantenlänge des Netzes. Liefert eine neue Dreiecksliste über dieselben Punkte. */
export function simplify(index: Uint32Array, net: Net, tris: number, error: number): Uint32Array {
  const { place, look, position } = net, points = place.length; let places = 0, looks = 0; for (let i = 0; i < points; i++) { places = Math.max(places, place[i]! + 1); looks = Math.max(looks, look[i]! + 1); }
  const X = new Float64Array(places * 3), pointAt = new Map<number, number>(), looksOf: number[][] = Array.from({ length: places }, () => []), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points; i++) { const p = place[i]!, key = p * looks + look[i]!; if (!pointAt.has(key)) { pointAt.set(key, i); looksOf[p]!.push(look[i]!); } for (let k = 0; k < 3; k++) { const x = position[i * 3 + k]!; X[p * 3 + k] = x; lo[k] = Math.min(lo[k]!, x); hi[k] = Math.max(hi[k]!, x); } }
  const limit = (error * Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!, 1e-9)) ** 2, Q = new Float64Array(places * TERMS), normal = [0, 0, 0];
  /** Normale mal doppelte Fläche nach `normal`, Rückgabe: Länge */
  const cross = (a: number, b: number, c: number): number => { const ux = X[b * 3]! - X[a * 3]!, uy = X[b * 3 + 1]! - X[a * 3 + 1]!, uz = X[b * 3 + 2]! - X[a * 3 + 2]!, vx = X[c * 3]! - X[a * 3]!, vy = X[c * 3 + 1]! - X[a * 3 + 1]!, vz = X[c * 3 + 2]! - X[a * 3 + 2]!; normal[0] = uy * vz - uz * vy; normal[1] = uz * vx - ux * vz; normal[2] = ux * vy - uy * vx; return Math.hypot(normal[0], normal[1], normal[2]); };
  const plane = (p: number, nx: number, ny: number, nz: number, d: number, w: number) => { const o = p * TERMS; Q[o]! += nx * nx * w; Q[o + 1]! += nx * ny * w; Q[o + 2]! += nx * nz * w; Q[o + 3]! += nx * d * w; Q[o + 4]! += ny * ny * w; Q[o + 5]! += ny * nz * w; Q[o + 6]! += ny * d * w; Q[o + 7]! += nz * nz * w; Q[o + 8]! += nz * d * w; Q[o + 9]! += d * d * w; Q[o + 10]! += w; };
  /** mittlere quadratische Abweichung, wenn `p` nach `q` wandert */
  const cost = (p: number, q: number): number => { const x = X[q * 3]!, y = X[q * 3 + 1]!, z = X[q * 3 + 2]!; let sum = 0, weight = 0; for (const o of [p * TERMS, q * TERMS]) { sum += Q[o]! * x * x + 2 * Q[o + 1]! * x * y + 2 * Q[o + 2]! * x * z + 2 * Q[o + 3]! * x + Q[o + 4]! * y * y + 2 * Q[o + 5]! * y * z + 2 * Q[o + 6]! * y + Q[o + 7]! * z * z + 2 * Q[o + 8]! * z + Q[o + 9]!; weight += Q[o + 10]!; } return Math.abs(sum) / (weight || 1); };

  // Ebenen aller Dreiecke; offene Ränder bekommen eine Ebene quer dazu, damit sie stehen bleiben
  let T = index.slice(); const sides = new Map<number, number>(), side = (a: number, b: number) => (a < b ? a * places + b : b * places + a), P = (i: number) => place[T[i]!]!;
  for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const s = side(P(i + k), P(i + ((k + 1) % 3))); sides.set(s, (sides.get(s) ?? 0) + 1); }
  for (let i = 0; i < T.length; i += 3) {
    const v = [P(i), P(i + 1), P(i + 2)] as const, area = cross(...v); if (area < 1e-16) continue; const n = [normal[0]! / area, normal[1]! / area, normal[2]! / area] as const, d = -(n[0] * X[v[0] * 3]! + n[1] * X[v[0] * 3 + 1]! + n[2] * X[v[0] * 3 + 2]!); for (const p of v) plane(p, ...n, d, area);
    for (let k = 0; k < 3; k++) { const a = v[k]!, b = v[(k + 1) % 3]!; if (sides.get(side(a, b)) !== 1) continue; const e = [X[b * 3]! - X[a * 3]!, X[b * 3 + 1]! - X[a * 3 + 1]!, X[b * 3 + 2]! - X[a * 3 + 2]!] as const, m = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]] as const, l = Math.hypot(...m); if (l < 1e-12) continue; const u = [m[0] / l, m[1] / l, m[2] / l] as const, f = -(u[0] * X[a * 3]! + u[1] * X[a * 3 + 1]! + u[2] * X[a * 3 + 2]!); for (const p of [a, b]) plane(p, ...u, f, l * l * 4); }
  }

  const start = new Uint32Array(places + 1), best = new Int32Array(places), price = new Float64Array(places), held = new Uint8Array(places), to = new Int32Array(places);
  while (T.length / 3 > tris) {
    // Dreiecke je Ort
    start.fill(0); for (let i = 0; i < T.length; i++) start[P(i) + 1]!++; for (let i = 0; i < places; i++) start[i + 1]! += start[i]!; const around = new Uint32Array(T.length), fill = start.slice(); for (let i = 0; i < T.length; i++) around[fill[P(i)]!++] = (i / 3) | 0;
    best.fill(-1); price.fill(Infinity);
    const offer = (p: number, q: number) => { const c = cost(p, q); if (c <= limit && c < price[p]! && looksOf[p]!.every((l) => pointAt.has(q * looks + l))) { price[p] = c; best[p] = q; } };
    for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = P(i + k), b = P(i + ((k + 1) % 3)); offer(a, b); offer(b, a); }
    const order: number[] = []; for (let p = 0; p < places; p++) if (best[p]! >= 0) order.push(p); order.sort((a, b) => price[a]! - price[b]! || a - b);
    held.fill(0); for (let i = 0; i < places; i++) to[i] = i; let left = T.length / 3, moved = 0;
    for (const p of order) {
      if (left <= tris) break; const q = best[p]!; if (held[p] || held[q]) continue; let folds = false, gone = 0;
      for (let j = start[p]!; j < start[p + 1]! && !folds; j++) { const t = around[j]! * 3, v = [P(t), P(t + 1), P(t + 2)] as [number, number, number]; if (v.includes(q)) { gone++; continue; } const was = cross(...v), [x, y, z] = normal as [number, number, number], now = cross(...(v.map((s) => (s === p ? q : s)) as [number, number, number])); folds = normal[0]! * x + normal[1]! * y + normal[2]! * z <= 0.2 * was * now; }
      if (folds) continue; to[p] = q; moved++; left -= gone; for (let k = 0; k < TERMS; k++) Q[q * TERMS + k]! += Q[p * TERMS + k]!; held[p] = held[q] = 1; for (let j = start[p]!; j < start[p + 1]!; j++) for (let k = 0; k < 3; k++) held[P(around[j]! * 3 + k)] = 1;
    }
    if (!moved) break;
    const next: number[] = []; for (let i = 0; i < T.length; i += 3) { const v = [to[P(i)]!, to[P(i + 1)]!, to[P(i + 2)]!]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; for (let k = 0; k < 3; k++) { const old = T[i + k]!; next.push(place[old] === v[k] ? old : pointAt.get(v[k]! * looks + look[old]!)!); } } T = Uint32Array.from(next);
  }
  return T;
}
