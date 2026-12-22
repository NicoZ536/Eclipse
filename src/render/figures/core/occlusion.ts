/** Backt Umgebungsverschattung: Dreiecke in ein Voxelgitter rastern, je Vertex Strahlen über der Halbkugel verfolgen. */
const DIRS: number[] = [];
for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, r = Math.sqrt(1 - y * y), a = i * 2.399963; DIRS.push(Math.cos(a) * r, y, Math.sin(a) * r); }

export function bakeOcclusion(P: number[], tris: number[], pos: Float32Array, nrm: Float32Array, on: Float32Array, reach: number, ground: number): Float32Array {
  const out = new Float32Array(on.length).fill(1); if (!tris.length) return out;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of tris) for (let k = 0; k < 3; k++) { const c = P[v * 3 + k]!; if (c < lo[k]!) lo[k] = c; if (c > hi[k]!) hi[k] = c; }
  const size = Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!), cell = Math.max(0.022, size / 84), pad = cell * 2, nx = Math.ceil((hi[0]! - lo[0]! + pad * 2) / cell), ny = Math.ceil((hi[1]! - lo[1]! + pad * 2) / cell), nz = Math.ceil((hi[2]! - lo[2]! + pad * 2) / cell);
  const ox = lo[0]! - pad, oy = lo[1]! - pad, oz = lo[2]! - pad, grid = new Uint8Array(nx * ny * nz);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t]! * 3, b = tris[t + 1]! * 3, c = tris[t + 2]! * 3, l = Math.max(Math.hypot(P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!), Math.hypot(P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!), Math.hypot(P[c]! - P[b]!, P[c + 1]! - P[b + 1]!, P[c + 2]! - P[b + 2]!)), n = Math.max(1, Math.ceil(l / (cell * 0.8)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; const x = ((P[a]! * w + P[b]! * u + P[c]! * v - ox) / cell) | 0, y = ((P[a + 1]! * w + P[b + 1]! * u + P[c + 1]! * v - oy) / cell) | 0, z = ((P[a + 2]! * w + P[b + 2]! * u + P[c + 2]! * v - oz) / cell) | 0; grid[(z * ny + y) * nx + x] = 1; }
  }
  const steps = Math.ceil((reach * Math.max(1, size / 2.2)) / cell);
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue;
    const X = nrm[i * 3]!, Y = nrm[i * 3 + 1]!, Z = nrm[i * 3 + 2]!, px = (pos[i * 3]! + X * cell * 1.9 - ox) / cell, py = (pos[i * 3 + 1]! + Y * cell * 1.9 - oy) / cell, pz = (pos[i * 3 + 2]! + Z * cell * 1.9 - oz) / cell; let sum = 0, tot = 0;
    for (let d = 0; d < DIRS.length; d += 3) {
      const dx = DIRS[d]!, dy = DIRS[d + 1]!, dz = DIRS[d + 2]!, w = dx * X + dy * Y + dz * Z; if (w < 0.08) continue; const sky = w * (0.75 + 0.25 * dy); tot += sky; let vis = 1;
      for (let s = 1; s <= steps; s++) { const x = (px + dx * s) | 0, y = (py + dy * s) | 0, z = (pz + dz * s) | 0; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) break; if (grid[(z * ny + y) * nx + x]) { vis = 0.25 * (s / steps); break; } }
      sum += sky * vis;
    }
    const v = tot ? sum / tot : 1, h = (pos[i * 3 + 1]! - lo[1]!) / size;
    out[i] = (0.16 + 0.84 * v ** 1.15) * (1 - ground * 0.12 * (1 - Math.min(1, h * 2.2)));
  }
  return out;
}
