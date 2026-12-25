/**
 * Gewachsene Formen für die beiden Kater: Muskeln, Knochen und Fell sind ein Abstandsfeld aus Ellipsoiden und Kegeln, die weich ineinander übergehen. Daraus entsteht eine einzige geschlossene Haut statt
 * ineinandergesteckter Röhren. Jeder Punkt der Haut kennt den Abstand zu den Teilen, aus denen er gewachsen ist; daraus folgen Knochengewichte und Fellzeichnung.
 */
import type { V3 } from '../core/rig';

export type Field = (x: number, y: number, z: number) => number;

/** Ellipsoid, um `tilt` in der y/z-Ebene geneigt */
export function egg(c: V3, r: V3, tilt = 0): Field {
  const cs = Math.cos(tilt), sn = Math.sin(tilt), [cx, cy, cz] = c, [rx, ry, rz] = r;
  return (x, y, z) => { const dy = y - cy, dz = z - cz, a = (x - cx) / rx, b = (dy * cs + dz * sn) / ry, e = (dz * cs - dy * sn) / rz, k = Math.sqrt(a * a + b * b + e * e); if (k < 1e-6) return -Math.min(rx, ry, rz); return (k * (k - 1)) / Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (e / rz) ** 2); };
}
/** Kegel mit runden Enden von a (Radius ra) nach b (rb); `flat` < 1 drückt ihn quer (x) zusammen */
export function bone(a: V3, b: V3, ra: number, rb: number, flat = 1): Field {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l2)), qx = (px - dx * t) / flat, qy = py - dy * t, qz = pz - dz * t; return (Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t)) * (flat < 1 ? 0.5 + 0.5 * flat : 1); };
}
/** weiche Vereinigung über die Breite k */
export const join = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k * (1 / 6); };
/** zwei Felder weich zu einem verschmelzen */
export const weld = (f: Field, g: Field, k: number): Field => (x, y, z) => join(f(x, y, z), g(x, y, z), k);
/** weiches Ausschneiden von b aus a */
export const carve = (a: number, b: number, k: number) => -join(-a, b, k);

export interface Skin { /** x, y, z je Punkt */ at: Float64Array; /** vier Punkte je Fläche, von außen gegen den Uhrzeigersinn */ quads: number[] }
/** Haut des Feldes im Kasten lo..hi mit der Maschenweite h. Macht zwischendurch Pausen, damit das Laden flüssig bleibt. */
export function* skinOf(f: Field, lo: V3, hi: V3, h: number): Generator<void, Skin, void> {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    // Weit weg von der Haut ändert sich das Vorzeichen nicht: Dort reicht jeder zweite Punkt der Reihe
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); D[id(i, j, k)] = d; for (let s = Math.min(6, Math.floor(Math.abs(d) / h / 2.2)); s > 0 && i + 1 < nx; s--) D[id(++i, j, k)] = d; }
    if (k % 6 === 5) yield;
  }
  const cell = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = (i: number, j: number, k: number) => i + (nx - 1) * (j + (ny - 1) * k), at: number[] = [], quads: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [D[id(i, j, k)]!, D[id(i + 1, j, k)]!, D[id(i, j + 1, k)]!, D[id(i + 1, j + 1, k)]!, D[id(i, j, k + 1)]!, D[id(i + 1, j, k + 1)]!, D[id(i, j + 1, k + 1)]!, D[id(i + 1, j + 1, k + 1)]!]; let neg = 0; for (const v of c) if (v < 0) neg++; if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of EDGES) { const u = c[a]!, v = c[b]!; if (u < 0 === v < 0) continue; const t = u / (u - v), ax = a & 1, ay = (a >> 1) & 1, az = a >> 2; sx += ax + ((b & 1) - ax) * t; sy += ay + (((b >> 1) & 1) - ay) * t; sz += az + ((b >> 2) - az) * t; n++; }
    cell[cid(i, j, k)] = at.length / 3; at.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  yield;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const d = D[id(i, j, k)]! < 0, put = (a: number, b: number, c: number, e: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (flip) quads.push(a, e, c, b); else quads.push(a, b, c, e); };
    if (d !== D[id(i + 1, j, k)]! < 0) put(cell[cid(i, j - 1, k - 1)]!, cell[cid(i, j, k - 1)]!, cell[cid(i, j, k)]!, cell[cid(i, j - 1, k)]!, !d);
    if (d !== D[id(i, j + 1, k)]! < 0) put(cell[cid(i - 1, j, k - 1)]!, cell[cid(i - 1, j, k)]!, cell[cid(i, j, k)]!, cell[cid(i, j, k - 1)]!, !d);
    if (d !== D[id(i, j, k + 1)]! < 0) put(cell[cid(i - 1, j - 1, k)]!, cell[cid(i, j - 1, k)]!, cell[cid(i, j, k)]!, cell[cid(i - 1, j, k)]!, !d);
  }
  yield;
  // Punkte auf die Haut ziehen, sonst zeichnet sich das Raster ab
  const out = Float64Array.from(at), e = h * 0.2; for (let p = 0; p < out.length; p += 3) { if (p % 1500 === 1497) yield; for (let r = 0; r < 2; r++) {
    const x = out[p]!, y = out[p + 1]!, z = out[p + 2]!, d = f(x, y, z), gx = f(x + e, y, z) - d, gy = f(x, y + e, z) - d, gz = f(x, y, z + e) - d, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, m = Math.max(-h * 0.6, Math.min(h * 0.6, (d * e) / l)); out[p] = x - (gx / l) * m; out[p + 1] = y - (gy / l) * m; out[p + 2] = z - (gz / l) * m;
  } }
  return { at: out, quads };
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;

/**
 * Zeichnet eine Haut. Wo die Fellzeichnung innerhalb einer Fläche wechselt, wird diese feiner geteilt: So bleiben die Ränder der Flecken haarig und scharf, ohne dass der ganze Leib feiner sein muss.
 * Die Teilpunkte liegen auf der geraden Fläche, deshalb entstehen zu den Nachbarn keine Lücken.
 */
export function* drawSkin(m: Skin, vert: (p: V3) => number, hue: (p: V3) => number, quad: (a: number, b: number, c: number, d: number) => void, split: number): Generator<void, void, void> {
  const at = m.at, n = at.length / 3, id: number[] = [], tone = new Float32Array(n), P = (i: number): V3 => [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!]; for (let i = 0; i < n; i++) { const p = P(i); id.push(vert(p)); tone[i] = hue(p); if (i % 600 === 599) yield; }
  let done = 0; for (let i = 0; i < m.quads.length; i += 4) {
    const q = [m.quads[i]!, m.quads[i + 1]!, m.quads[i + 2]!, m.quads[i + 3]!] as const, t = q.map((k) => tone[k]!); if (split < 2 || Math.max(...t) - Math.min(...t) < 0.2) { quad(id[q[0]]!, id[q[1]]!, id[q[2]]!, id[q[3]]!); continue; }
    const c = q.map(P), g: number[] = []; for (let v = 0; v <= split; v++) for (let u = 0; u <= split; u++) { const a = u / split, b = v / split; g.push(u % split || v % split ? vert([0, 1, 2].map((k) => (c[0]![k]! * (1 - a) + c[1]![k]! * a) * (1 - b) + (c[3]![k]! * (1 - a) + c[2]![k]! * a) * b) as V3) : id[q[v ? (u ? 2 : 3) : u ? 1 : 0]]!); }
    for (let v = 0; v < split; v++) for (let u = 0; u < split; u++) { const o = v * (split + 1) + u; quad(g[o]!, g[o + 1]!, g[o + split + 2]!, g[o + split + 1]!); } if (++done % 60 === 0) yield;
  }
}
