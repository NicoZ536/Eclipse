import type * as THREE from 'three';

/** Grundriss eines Modells: belegte Rasterzellen zwischen zwei Höhen, im Modellraum. */
export interface Footprint { /** x, z der Zellmitten */ pts: Float32Array; /** höchster Punkt des Modells */ top: number }

/** Rastert alle Dreiecke im Höhenband [lo, hi] auf `cell` Meter. */
export function footprint(g: THREE.BufferGeometry, lo: number, hi: number, cell: number): Footprint {
  const p = g.attributes.position!.array, ix = g.index!.array, hit = new Set<number>(), K = 4096, H = K / 2; let top = -Infinity;
  const mark = (x: number, z: number) => hit.add((Math.floor(x / cell) + H) * K + Math.floor(z / cell) + H);
  // Zuschnitt auf das Band, dann Fächer aus Dreiecken abtasten
  const clip = (poly: number[], lim: number, sg: number) => { const o: number[] = [], n = poly.length; for (let i = 0; i < n; i += 3) { const j = (i + 3) % n, da = (poly[i + 1]! - lim) * sg, db = (poly[j + 1]! - lim) * sg; if (da >= 0) o.push(poly[i]!, poly[i + 1]!, poly[i + 2]!); if (da >= 0 !== db >= 0) { const t = da / (da - db); for (let k = 0; k < 3; k++) o.push(poly[i + k]! + (poly[j + k]! - poly[i + k]!) * t); } } return o; };
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i]! * 3, b = ix[i + 1]! * 3, c = ix[i + 2]! * 3, y0 = p[a + 1]!, y1 = p[b + 1]!, y2 = p[c + 1]!, mx = Math.max(y0, y1, y2), mn = Math.min(y0, y1, y2); if (mx > top) top = mx; if (mx < lo || mn > hi) continue;
    let q = [p[a]!, y0, p[a + 2]!, p[b]!, y1, p[b + 2]!, p[c]!, y2, p[c + 2]!]; if (mn < lo) q = clip(q, lo, 1); if (mx > hi) q = clip(q, hi, -1);
    for (let k = 3; k + 5 < q.length; k += 3) {
      const ax = q[0]!, az = q[2]!, ux = q[k]! - ax, uz = q[k + 2]! - az, vx = q[k + 3]! - ax, vz = q[k + 5]! - az, m = Math.max(1, Math.ceil(Math.max(Math.abs(ux), Math.abs(uz), Math.abs(vx), Math.abs(vz), Math.abs(ux - vx), Math.abs(uz - vz)) / (cell * 0.8)));
      for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) mark(ax + (ux * u + vx * v) / m, az + (uz * u + vz * v) / m);
    }
  }
  const pts = new Float32Array(hit.size * 2); let n = 0; for (const k of hit) { pts[n++] = (Math.floor(k / K) - H + 0.5) * cell; pts[n++] = ((k % K) - H + 0.5) * cell; } return { pts, top };
}
