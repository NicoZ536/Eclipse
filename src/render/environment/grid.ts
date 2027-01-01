/** Raumgitter eines hohen Modells für die Verdeckung (./occluders). Der Requisitenhelfer rechnet es mit und legt es in den Vorrat, darum steht es für sich: Was nur nach dem Auge der Kamera fragt, gehört nicht hierher. */
import * as THREE from 'three';
import { stageInfo } from '../geo/stages';
import { tablesOf, type Grid } from '../geo/tables';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
export function gridOf(g: THREE.BufferGeometry): Grid {
  const own = tablesOf(g); if (own.grid) return own.grid; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z, cell = Math.max(0.22, Math.max(sx, sy, sz) / 48), n = (s: number) => Math.max(1, Math.ceil(s / cell + 1e-6));
  const q: Grid = { x: b.min.x, y: b.min.y, z: b.min.z, nx: n(sx), ny: n(sy), nz: n(sz), cell, full: new Uint8Array(n(sx) * n(sy) * n(sz)) }; own.grid = q;
  const p = g.attributes.position!, ix = g.index, count = stageInfo(g)?.count[0] /* bei Detailstufen die feinste Liste */ ?? (ix ? ix.count : p.count), at = (v: number, lo: number, m: number) => Math.min(m - 1, Math.max(0, Math.floor((v - lo) / cell)));
  for (let i = 0; i + 2 < count; i += 3) {
    A.fromBufferAttribute(p, ix ? ix.getX(i) : i); B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2);
    const m = Math.max(1, Math.ceil(Math.sqrt(Math.max(A.distanceToSquared(B), B.distanceToSquared(C), C.distanceToSquared(A))) / (cell * 0.7)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / m, c = v / m, w = 1 - a - c; q.full[at(A.x * w + B.x * a + C.x * c, q.x, q.nx) + q.nx * (at(A.y * w + B.y * a + C.y * c, q.y, q.ny) + q.ny * at(A.z * w + B.z * a + C.z * c, q.z, q.nz))] = 1; }
  }
  return q;
}
