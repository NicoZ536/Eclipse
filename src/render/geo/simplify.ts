import * as THREE from 'three';

/** Vergröbertes Modell für den Schattendurchgang: Punkte je Rasterzelle zusammenfassen, entartete und doppelte Dreiecke streichen. */
export function shadowProxy(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, size = b.getSize(new THREE.Vector3()), cell = Math.min(0.24, Math.max(0.07, Math.max(size.x, size.y, size.z) * 0.055));
  const p = g.attributes.position!.array, n = p.length / 3, map = new Map<number, number>(), rep = new Uint32Array(n), sum: number[] = [], cnt: number[] = [], K = 1024;
  for (let i = 0; i < n; i++) {
    const key = Math.round((p[i * 3]! - b.min.x) / cell) + K * (Math.round((p[i * 3 + 1]! - b.min.y) / cell) + K * Math.round((p[i * 3 + 2]! - b.min.z) / cell)); let r = map.get(key);
    if (r === undefined) { map.set(key, (r = cnt.length)); cnt.push(0); sum.push(0, 0, 0); } cnt[r]!++; for (let k = 0; k < 3; k++) sum[r * 3 + k]! += p[i * 3 + k]!; rep[i] = r;
  }
  const idx = g.index!.array, out: number[] = [], seen = new Set<number>(), N = cnt.length;
  for (let i = 0; i < idx.length; i += 3) {
    const a = rep[idx[i]!]!, c = rep[idx[i + 1]!]!, d = rep[idx[i + 2]!]!; if (a === c || c === d || a === d) continue;
    const lo = Math.min(a, c, d), hi = Math.max(a, c, d), key = lo * N * N + (a + c + d - lo - hi) * N + hi; if (seen.has(key)) continue; seen.add(key); out.push(a, c, d);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sum.map((v, i) => v / cnt[(i / 3) | 0]!)), 3)); o.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); o.computeBoundingBox(); o.computeBoundingSphere(); return o;
}
