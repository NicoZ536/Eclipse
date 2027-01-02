/**
 * Welche Dreiecke eines Schattennetzes trifft die Sonne zuerst? Nur die schreiben in die Schattenkarte, alles andere liegt dahinter: Rückseiten, Innenteile, der Stamm unter der Krone. Weil die Sonne eines Gebiets feststeht,
 * lässt sich das je aufgestelltem Ding beim Aufbau entscheiden. Gerechnet wird ein kleines Tiefenbild aus der Richtung der Sonne, feiner als die Schattenkarte (rund 3 cm): Was dort nirgends vorn liegt, entfällt.
 */
import type * as THREE from 'three';

/** Bildpunkte je Meter, höchstens so viele je Kante */ const FINE = 72, MOST = 224;
/** Felder werden wiederverwendet, damit der Aufbau keinen Müll macht */ const SIDE = MOST + 2, depth = new Float32Array(SIDE * SIDE), owner = new Int32Array(SIDE * SIDE); let spot = new Float32Array(0);

/** Nummern der Dreiecke, die aus einer der Richtungen `suns` (vom Ding zur Sonne, im Raum des Modells, Länge 1) vorn liegen */
export function litTriangles(g: THREE.BufferGeometry, suns: readonly Readonly<{ x: number; y: number; z: number }>[]): Int32Array {
  const P = g.attributes.position!.array, idx = g.index!.array, nv = P.length / 3, n = idx.length / 3, keep = new Uint8Array(n); if (spot.length < P.length) spot = new Float32Array(P.length); const S = spot;
  for (const s of suns) {
    // zwei Achsen quer zum Licht, die dritte zählt zur Sonne hin
    const l = Math.hypot(s.x, s.z), ux = l > 1e-6 ? s.z / l : 1, uz = l > 1e-6 ? -s.x / l : 0, vx = s.y * uz, vy = s.z * ux - s.x * uz, vz = -s.y * ux; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < nv; i++) { const o = i * 3, x = P[o]!, y = P[o + 1]!, z = P[o + 2]!, u = x * ux + z * uz, v = x * vx + y * vy + z * vz; S[o] = u; S[o + 1] = v; S[o + 2] = x * s.x + y * s.y + z * s.z; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const scale = Math.min(FINE, MOST / Math.max(x1 - x0, y1 - y0, 1e-6)), w = Math.ceil((x1 - x0) * scale) + 1, size = w * (Math.ceil((y1 - y0) * scale) + 1); for (let i = 0; i < nv; i++) { const o = i * 3; S[o] = (S[o]! - x0) * scale; S[o + 1] = (S[o + 1]! - y0) * scale; }
    depth.fill(-Infinity, 0, size); owner.fill(-1, 0, size);
    for (let t = 0; t < n; t++) {
      // Ecken von unten nach oben, dann Zeile für Zeile zwischen den beiden Kanten; gefragt ist die Mitte jedes Bildpunkts
      let a = idx[t * 3]! * 3, b = idx[t * 3 + 1]! * 3, c = idx[t * 3 + 2]! * 3, q: number; if (S[a + 1]! > S[b + 1]!) { q = a; a = b; b = q; } if (S[b + 1]! > S[c + 1]!) { q = b; b = c; c = q; } if (S[a + 1]! > S[b + 1]!) { q = a; a = b; b = q; }
      const ax = S[a]!, ay = S[a + 1]!, az = S[a + 2]!, bx = S[b]!, by = S[b + 1]!, cx = S[c]!, cy = S[c + 1]!, area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
      const bz = S[b + 2]! - az, cz = S[c + 2]! - az, zx = (bz * (cy - ay) - cz * (by - ay)) / area, zy = (cz * (bx - ax) - bz * (cx - ax)) / area, long = (cx - ax) / (cy - ay), one = (bx - ax) / (by - ay), two = (cx - bx) / (cy - by);
      for (let y = Math.ceil(ay - 0.5), last = Math.ceil(cy - 0.5); y < last; y++) {
        const Y = y + 0.5, e = ax + (Y - ay) * long, f = Y < by ? ax + (Y - ay) * one : bx + (Y - by) * two; let x = Math.ceil(Math.min(e, f) - 0.5); const end = Math.ceil(Math.max(e, f) - 0.5);
        for (let z = az + (x + 0.5 - ax) * zx + (Y - ay) * zy, at = y * w + x; x < end; x++, at++, z += zx) if (z > depth[at]!) { depth[at] = z; owner[at] = t; }
      }
    }
    for (let i = 0; i < size; i++) if (owner[i]! >= 0) keep[owner[i]!] = 1;
  }
  let m = 0; for (let t = 0; t < n; t++) m += keep[t]!; const out = new Int32Array(m); for (let t = 0, o = 0; t < n; t++) if (keep[t]) out[o++] = t; return out;
}
