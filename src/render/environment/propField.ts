import * as THREE from 'three';
import type { EnvCtx, EnvModule, Placed } from './types';
import { findDef, propGeometry } from '../props';

const TILE = 8;
/** Zeichnet alle statischen Modelle in bis zu vier Stapeln (niedrig / hoch mit Rückzug vor dem Helden, je mit und ohne Schattenwurf). Sichtbarkeit je 8-m-Kachel, darin je Objekt. */
export function createPropField(ctx: EnvCtx, items: Placed[]): EnvModule {
  const batches: { mesh: THREE.BatchedMesh; tiles: Map<number, number[]>; on: Set<number> }[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), H = new THREE.Vector4();
  // Schatten nur für Spürbares nahe am begehbaren Rand: Unterholz und tiefer Wald sparen den Schattendurchgang
  const casts = (p: Placed) => ctx.field.sdAt(p.x, p.z) < (ctx.q.tier === 'high' ? 5 : 3) && propGeometry(p.kind, p.variant, ctx.theme).boundingBox!.max.y * (p.sy ?? p.scale ?? 1) > (ctx.q.tier === 'high' ? 0.6 : 0.85);
  for (const [tall, cast] of [[false, false], [false, true], [true, false], [true, true]] as const) {
    const list = items.filter((p) => { const d = findDef(p.kind); return !!d && !!d.tall === tall && casts(p) === cast; }); if (!list.length) continue;
    const geos = new Map<THREE.BufferGeometry, number>(); let nv = 0, ni = 0; const gl = list.map((p) => { const g = propGeometry(p.kind, p.variant, ctx.theme); if (!geos.has(g)) { geos.set(g, -1); nv += g.attributes.position!.count; ni += g.index!.count; } return g; });
    const mesh = new THREE.BatchedMesh(list.length, nv, ni, ctx.material({ hole: tall, side: THREE.DoubleSide })); mesh.sortObjects = false; mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false; mesh.castShadow = ctx.q.shadows && cast; mesh.receiveShadow = true;
    for (const g of geos.keys()) geos.set(g, mesh.addGeometry(g)); const tiles = new Map<number, number[]>();
    list.forEach((p, i) => { const id = mesh.addInstance(geos.get(gl[i]!)!), s = p.scale ?? 1; Q.setFromEuler(E.set(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')); mesh.setMatrixAt(id, M.compose(P.set(p.x, p.y ?? ctx.field.heightAt(p.x, p.z) - 0.03, p.z), Q, S.set(s, p.sy ?? s, s))); if (tall) { const b = gl[i]!.boundingBox!, sy = p.sy ?? s; mesh.setColorAt(id, H.set(b.max.y * sy, Math.min(2.6, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.3 * s), 0, 1)); } mesh.setVisibleAt(id, false); const k = Math.floor(p.x / TILE) + 4 + (Math.floor(p.z / TILE) + 4) * 256; let t = tiles.get(k); if (!t) tiles.set(k, (t = [])); t.push(id); });
    mesh.userData.items = list; ctx.root.add(mesh); batches.push({ mesh, tiles, on: new Set() });
  }
  let fx = 1e9, fz = 1e9; const R = ctx.q.viewDistance * 0.62;
  return {
    update(_dt, f) {
      if (Math.hypot(f.x - fx, f.z - fz) < 1.5) return; fx = f.x; fz = f.z; const n = Math.ceil(R / TILE), cx = Math.floor(fx / TILE) + 4, cz = Math.floor(fz / TILE) + 4;
      for (const b of batches) { const now = new Set<number>(); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { if (Math.hypot(x, z) * TILE > R + TILE) continue; const k = cx + x + (cz + z) * 256; if (b.tiles.has(k)) now.add(k); }
        for (const k of b.on) if (!now.has(k)) for (const i of b.tiles.get(k)!) b.mesh.setVisibleAt(i, false); for (const k of now) if (!b.on.has(k)) for (const i of b.tiles.get(k)!) b.mesh.setVisibleAt(i, true); b.on = now; }
    },
    dispose() { for (const b of batches) { ctx.root.remove(b.mesh); b.mesh.dispose(); } },
  };
}
