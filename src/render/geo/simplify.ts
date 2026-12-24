import * as THREE from 'three';
import { MOVE } from '../core/move';

/** Vergröbertes Modell für den Schattendurchgang: Punkte je Rasterzelle zusammenfassen, entartete und doppelte Dreiecke streichen. */
export function shadowProxy(g: THREE.BufferGeometry, coarse = 1): THREE.BufferGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, size = b.getSize(new THREE.Vector3()), cell = Math.min(0.24, Math.max(0.07, Math.max(size.x, size.y, size.z) * 0.055)) * coarse;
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

/** Ohne Splitter: Dreiecke, deren schmalste Höhe unter `width` Metern liegt (Kappen von Spitzen, die auf wenige Millimeter zulaufen). Kürzt nur die Liste, Punkte bleiben */
export function dropSlivers(g: THREE.BufferGeometry, width = 0.005): THREE.BufferGeometry {
  const p = g.attributes.position!, ix = g.index!, out: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), mv = g.attributes.aMove;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A); const long = Math.max(B.length(), C.length(), B.distanceTo(C)), high = B.cross(C).length() / Math.max(long, 1e-9); if (high >= width || (mv && mv.getX(a) > 0)) out.push(a, b, c); }
  g.setIndex(new THREE.BufferAttribute(ix.array instanceof Uint32Array ? new Uint32Array(out) : new Uint16Array(out), 1)); return g;
}

/** Dasselbe Modell nur für die Tiefe: gleiche Lagen einmal, ohne Farben und Normalen. Der Schatten bleibt derselbe, der Durchgang rechnet weniger Punkte und braucht einen Bruchteil des Speichers. */
export function shadowTwin(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position!, known = new Map<string, number>(), at: number[] = [], rep = new Uint32Array(p.count), idx = g.index!, out: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${x},${y},${z}`; let k = known.get(key); if (k === undefined) { known.set(key, (k = at.length / 3)); at.push(x, y, z); } rep[i] = k; }
  for (let i = 0; i < idx.count; i += 3) { const a = rep[idx.getX(i)]!, b = rep[idx.getX(i + 1)]!, c = rep[idx.getX(i + 2)]!; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); o.setIndex(new THREE.BufferAttribute(at.length > 196605 ? new Uint32Array(out) : new Uint16Array(out), 1)); o.computeBoundingBox(); o.computeBoundingSphere(); return o;
}

/**
 * Vereinfachtes Modell fürs Bild auf Mittel/Niedrig: fasst Punkte innerhalb weniger Zentimeter zusammen (dort ohnehin unter zwei Bildpunkten).
 * Außerdem entfallen nach unten zeigende Flächen massiver Stoffe: Die Kamera steht fest bei 55° und sieht sie nie (cell = 0: nur das).
 * `from` bekommt je verbliebenem Dreieck die Nummer seines Vorbilds. Lage wird je Zelle gemittelt, damit nichts aufreißt; Normale, Farbe und Muster bleiben je Flächenrichtung getrennt, Facetten also hart.
 */
export function detailLod(g: THREE.BufferGeometry, cell: number, rel = 0.08, from?: number[]): THREE.BufferGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); const size = g.boundingBox!.getSize(new THREE.Vector3()), c = Math.max(1e-4, Math.min(cell, Math.max(size.x, size.y, size.z) * rel));
  const p = g.attributes.position!, nr = g.attributes.normal!, uv = g.attributes.aUv, n = p.count, posId = new Map<string, number>(), ids = new Uint32Array(n), sum: number[] = [], cnt: number[] = [], vert = new Map<string, number>(), rep = new Uint32Array(n), src: number[] = [];
  // Bewegte Punkte: Teilchen liegen alle auf einem Fleck und bleiben einzeln, Drehendes behält seinen genauen Abstand zur Achse
  const mv = g.attributes.aMove?.array, kind = (i: number) => (mv ? mv[i * 4]! : 0), loose = (k: number) => k >= MOVE.smoke && k < MOVE.shine, spins = (k: number) => k === MOVE.turn || k === MOVE.whirl, rigid = (k: number) => k > 0 && k <= MOVE.hover, lead = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const K = kind(i), pk = loose(K) ? `t${i}` : spins(K) ? `d${K}|${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}` : `${Math.round(p.getX(i) / c)},${Math.round(p.getY(i) / c)},${Math.round(p.getZ(i) / c)}`; let q = posId.get(pk); if (q === undefined) { posId.set(pk, (q = cnt.length)); cnt.push(0); sum.push(0, 0, 0); }
    ids[i] = q; cnt[q]!++; sum[q * 3]! += p.getX(i); sum[q * 3 + 1]! += p.getY(i); sum[q * 3 + 2]! += p.getZ(i);
    const vk = `${q}|${Math.round(nr.getX(i) * 2)},${Math.round(nr.getY(i) * 2)},${Math.round(nr.getZ(i) * 2)}|${K || ''}|${uv && !spins(K) ? `${Math.round(uv.getX(i) * 100)},${Math.round(uv.getY(i) * 100)}` : ''}`; let v = vert.get(vk); if (v === undefined) { vert.set(vk, (v = src.length)); src.push(i); } rep[i] = v;
  }
  const idx = g.index!, out: number[] = [], mat = g.attributes.aMat?.array, solid = (i: number) => { const s = mat ? mat[i * 4 + 2]! : 0; return nr.getY(i) < -0.8 && (s === 40 || s === 80 || s === 160); }; // Stein, Holz, Metall
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), d = idx.getX(i + 2); if (loose(kind(a))) { out.push(rep[a]!, rep[b]!, rep[d]!); from?.push(i / 3); continue; } if (solid(a) && solid(b) && solid(d)) continue; if (ids[a] !== ids[b] && ids[b] !== ids[d] && ids[a] !== ids[d]) { out.push(rep[a]!, rep[b]!, rep[d]!); from?.push(i / 3); } }
  const o = new THREE.BufferGeometry(), m = src.length;
  for (const [name, at] of Object.entries(g.attributes)) { const A = at as THREE.BufferAttribute, k = A.itemSize, arr = new (A.array.constructor as new (l: number) => THREE.TypedArray)(m * k); for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) arr[i * k + j] = A.array[src[i]! * k + j]!; o.setAttribute(name, new THREE.BufferAttribute(arr, k, A.normalized)); }
  const np = o.attributes.position!; for (let i = 0; i < m; i++) { const q = ids[src[i]!]!; np.setXYZ(i, sum[q * 3]! / cnt[q]!, sum[q * 3 + 1]! / cnt[q]!, sum[q * 3 + 2]! / cnt[q]!); }
  // Was auf einen Punkt zusammenfällt, bewegt sich auch gleich, sonst rissen die Kanten auf
  const om = o.attributes.aMove?.array; if (om) for (let i = 0; i < m; i++) { const k = om[i * 4]!; if (!rigid(k)) continue; const key = `${ids[src[i]!]}|${k}`, j = lead.get(key); if (j === undefined) lead.set(key, i); else for (let q = 1; q < 4; q++) om[i * 4 + q] = om[j * 4 + q]!; }
  o.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); o.boundingBox = g.boundingBox!.clone(); o.computeBoundingSphere(); return o;
}
