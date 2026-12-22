/** Backt Umgebungsverschattung: Dreiecke in ein Voxelgitter rastern, je Vertex Strahlen über der Halbkugel verfolgen. */
import { hypot3, type Steps } from './tables';

const RAYS = 26, DX = new Float64Array(RAYS), DY = new Float64Array(RAYS), DZ = new Float64Array(RAYS);
for (let i = 0; i < RAYS; i++) { const y = 1 - (2 * (i + 0.5)) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963; DX[i] = Math.cos(a) * r; DY[i] = y; DZ[i] = Math.sin(a) * r; }

/** Voxelgitter: `cell` Kantenlänge, `o*` Ursprung, `lowY`/`size` Fußpunkt und größte Ausdehnung der Figur; `at` sagt je Voxel, wie viele Schritte ein Strahl von dort gehen darf (0 = belegt) */
interface Grid { nx: number; ny: number; nz: number; ox: number; oy: number; oz: number; cell: number; lowY: number; size: number; at: Uint8Array; /** Blöcke aus 4³ Voxeln mit einem Rand leerer Blöcke: 1 = darin ist etwas belegt */ full: Uint8Array; row: number; layer: number }

function makeGrid(P: Float64Array, tris: Int32Array): Grid {
  let lx = 1e9, ly = 1e9, lz = 1e9, hx = -1e9, hy = -1e9, hz = -1e9; for (let i = 0; i < tris.length; i++) { const v = tris[i]! * 3, x = P[v]!, y = P[v + 1]!, z = P[v + 2]!; if (x < lx) lx = x; if (x > hx) hx = x; if (y < ly) ly = y; if (y > hy) hy = y; if (z < lz) lz = z; if (z > hz) hz = z; }
  const size = Math.max(hx - lx, hy - ly, hz - lz), cell = Math.max(0.022, size / 84), pad = cell * 2, nx = Math.ceil((hx - lx + pad * 2) / cell), ny = Math.ceil((hy - ly + pad * 2) / cell), nz = Math.ceil((hz - lz + pad * 2) / cell);
  const row = ((nx + 3) >> 2) + 2, layer = row * (((ny + 3) >> 2) + 2);
  return { nx, ny, nz, ox: lx - pad, oy: ly - pad, oz: lz - pad, cell, lowY: ly, size, at: new Uint8Array(nx * ny * nz).fill(1), full: new Uint8Array(layer * (((nz + 3) >> 2) + 2)), row, layer };
}
/** Dreiecke from..to eintragen */
function raster(g: Grid, P: Float64Array, tris: Int32Array, from: number, to: number) {
  const { nx, ny, ox, oy, oz, cell, at, full, row, layer } = g;
  for (let t = from; t < to; t += 3) {
    const a = tris[t]! * 3, b = tris[t + 1]! * 3, c = tris[t + 2]! * 3, ax = P[a]!, ay = P[a + 1]!, az = P[a + 2]!, bx = P[b]!, by = P[b + 1]!, bz = P[b + 2]!, cx = P[c]!, cy = P[c + 1]!, cz = P[c + 2]!;
    const l = Math.max(hypot3(bx - ax, by - ay, bz - az), hypot3(cx - ax, cy - ay, cz - az), hypot3(cx - bx, cy - by, cz - bz)), n = Math.max(1, Math.ceil(l / (cell * 0.8)));
    for (let i = 0; i <= n; i++) { const u = i / n; for (let j = 0; j <= n - i; j++) { const v = j / n, w = 1 - u - v, x = ((ax * w + bx * u + cx * v - ox) / cell) | 0, y = ((ay * w + by * u + cy * v - oy) / cell) | 0, z = ((az * w + bz * u + cz * v - oz) / cell) | 0; at[(z * ny + y) * nx + x] = 0; full[((z >> 2) + 1) * layer + ((y >> 2) + 1) * row + (x >> 2) + 1] = 1; } }
  }
}
/** Leere Gegenden überspringen: In einem leeren Block aus 4³ Voxeln, dessen Nachbarblöcke ebenfalls leer sind, liegt der nächste belegte Voxel mindestens 5 entfernt. Ein Strahlschritt ist höchstens einen Voxel lang, dort darf er also 5 Schritte auf einmal gehen. */
function openSpace(g: Grid) {
  const { nx, ny, nz, at, full, row, layer } = g;
  for (const s of [1, row, layer]) { const src = full.slice(); for (let i = s; i < full.length - s; i++) full[i] = src[i - s]! | src[i]! | src[i + s]!; } // Nachbarn achsenweise einbeziehen
  for (let bz = 0; bz * 4 < nz; bz++) for (let by = 0; by * 4 < ny; by++) for (let x = 0, b = (bz + 1) * layer + (by + 1) * row + 1; x < nx; x += 4, b++) {
    if (full[b] === 1) continue; const x0 = x; while (x + 4 < nx && full[b + 1] === 0) { x += 4; b++; } // zusammenhängende leere Blöcke in einem Zug füllen
    for (let z = bz * 4; z < bz * 4 + 4 && z < nz; z++) for (let y = by * 4; y < by * 4 + 4 && y < ny; y++) { const i = (z * ny + y) * nx; at.fill(5, i + x0, i + Math.min(nx, x + 4)); }
  }
}
/** Helligkeit der Punkte from..to */
function trace(g: Grid, pos: Float32Array, nrm: Float32Array, on: Uint8Array, steps: number, ground: number, out: Float32Array, from: number, to: number) {
  const { nx, ny, nz, ox, oy, oz, cell, lowY, size, at } = g;
  for (let i = from; i < to; i++) {
    if (!on[i]) continue;
    const X = nrm[i * 3]!, Y = nrm[i * 3 + 1]!, Z = nrm[i * 3 + 2]!, px = (pos[i * 3]! + X * cell * 1.9 - ox) / cell, py = (pos[i * 3 + 1]! + Y * cell * 1.9 - oy) / cell, pz = (pos[i * 3 + 2]! + Z * cell * 1.9 - oz) / cell; let sum = 0, tot = 0;
    for (let d = 0; d < RAYS; d++) {
      const dx = DX[d]!, dy = DY[d]!, dz = DZ[d]!, w = dx * X + dy * Y + dz * Z; if (w < 0.08) continue; const sky = w * (0.75 + 0.25 * dy); tot += sky; let vis = 1;
      for (let s = 1; s <= steps; ) { const x = (px + dx * s) | 0, y = (py + dy * s) | 0, z = (pz + dz * s) | 0; if ((x | y | z) < 0 || x >= nx || y >= ny || z >= nz) break; const free = at[(z * ny + y) * nx + x]!; if (free === 0) { vis = 0.25 * (s / steps); break; } s += free; }
      sum += sky * vis;
    }
    const v = tot ? sum / tot : 1, h = (pos[i * 3 + 1]! - lowY) / size;
    out[i] = (0.16 + 0.84 * v ** 1.15) * (1 - ground * 0.12 * (1 - Math.min(1, h * 2.2)));
  }
}
/** `P` und `tris`: verschattende Dreiecke; `out` erhält je Punkt mit `on` die Helligkeit 0..1, sonst 1 */
export function* occlusionSteps(P: Float64Array, tris: Int32Array, pos: Float32Array, nrm: Float32Array, on: Uint8Array, reach: number, ground: number, out: Float32Array): Steps {
  out.fill(1); if (!tris.length) return; const g = makeGrid(P, tris), steps = Math.ceil((reach * Math.max(1, g.size / 2.2)) / g.cell); yield;
  for (let t = 0; t < tris.length; t += 900) { raster(g, P, tris, t, Math.min(tris.length, t + 900)); yield; }
  openSpace(g); yield;
  for (let i = 0; i < on.length; i += 256) { trace(g, pos, nrm, on, steps, ground, out, i, Math.min(on.length, i + 256)); yield; }
}
