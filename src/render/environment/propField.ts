import * as THREE from 'three';
import type { EnvCtx, EnvModule, Placed } from './types';
import { findDef, propGeometry, propLod, propShadow } from '../props';

const TILE = 8;
/** Der Schattenstapel braucht nur Tiefe. Teilte er das Weltmaterial, zeichnete Three.js die niedrigen Modelle mit seiner Fassung ohne Normalen, ihre eigene bliebe übersetzt und unbenutzt. */
const SHADOW_ONLY = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false, fog: false, toneMapped: false });
interface Batch { mesh: THREE.BatchedMesh; tiles: Map<number, number[]>; on: Set<number> }

/**
 * Zeichnet alle statischen Modelle in zwei Stapeln (niedrig / hoch mit Sichtfenster), Schatten in einem dritten mit groben Modellen.
 * Sichtbarkeit je 8-m-Kachel, darin je Objekt.
 */
export function createPropField(ctx: EnvCtx, items: Placed[]): EnvModule {
  const batches: Batch[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), high = ctx.q.tier === 'high';
  const geoOf = (p: Placed) => propGeometry(p.kind, p.variant, ctx.theme), known = items.filter((p) => !!findDef(p.kind)), cell = high ? 0 : ctx.q.tier === 'medium' ? 0.09 : 0.11, shown = (p: Placed) => propLod(geoOf(p), cell);
  // Schatten nur für Spürbares nahe am begehbaren Rand
  const casts = (p: Placed) => ctx.field.sdAt(p.x, p.z) < (high ? 6 : 4) && geoOf(p).boundingBox!.max.y * (p.sy ?? p.scale ?? 1) > (high ? 0.45 : 0.75);

  const build = (list: Placed[], geo: (p: Placed) => THREE.BufferGeometry, mode: 'low' | 'tall' | 'shadow') => {
    if (!list.length) return; const geos = new Map<THREE.BufferGeometry, number>(); let nv = 0, ni = 0;
    for (const p of list) { const g = geo(p); if (geos.has(g) || !g.index!.count) continue; geos.set(g, -1); nv += g.attributes.position!.count; ni += g.index!.count; } if (!geos.size) return;
    const mat = mode === 'shadow' ? SHADOW_ONLY : ctx.material({ hole: mode === 'tall', side: THREE.DoubleSide }), mesh = new THREE.BatchedMesh(list.length, nv, ni, mat);
    if (mode === 'shadow') mesh.onBeforeRender = () => { (mesh as unknown as { _multiDrawCount: number })._multiDrawCount = 0; }; // im Hauptbild leer, nur der Schattendurchgang füllt die Liste
    mesh.sortObjects = false; mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false; mesh.castShadow = mode === 'shadow'; mesh.receiveShadow = mode !== 'shadow'; for (const g of geos.keys()) geos.set(g, mesh.addGeometry(g));
    const tiles = new Map<number, number[]>();
    for (const p of list) {
      const g = geo(p), gid = geos.get(g); if (gid === undefined) continue; const id = mesh.addInstance(gid), s = p.scale ?? 1, sy = p.sy ?? s;
      Q.setFromEuler(E.set(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')); mesh.setMatrixAt(id, M.compose(P.set(p.x, p.y ?? ctx.field.heightAt(p.x, p.z) - 0.03, p.z), Q, S.set(s, sy, s)));
      if (mode === 'tall') ctx.occluders.add(g, M, p.kind);
      mesh.setVisibleAt(id, false); const k = Math.floor(p.x / TILE) + 4 + (Math.floor(p.z / TILE) + 4) * 256; let t = tiles.get(k); if (!t) tiles.set(k, (t = [])); t.push(id);
    }
    ctx.root.add(mesh); batches.push({ mesh, tiles, on: new Set() });
  };
  build(known.filter((p) => !findDef(p.kind)!.tall), shown, 'low'); build(known.filter((p) => findDef(p.kind)!.tall), shown, 'tall');
  if (ctx.q.shadows) build(known.filter(casts), (p) => propShadow(geoOf(p), high ? 1 : 2), 'shadow');

  let fx = 1e9, fz = 1e9; const R = ctx.q.viewDistance * 0.62;
  return {
    update(_dt, f) {
      if (Math.hypot(f.x - fx, f.z - fz) < 1.5) return; fx = f.x; fz = f.z; const n = Math.ceil(R / TILE), cx = Math.floor(fx / TILE) + 4, cz = Math.floor(fz / TILE) + 4;
      for (const b of batches) {
        const now = new Set<number>(); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { if (Math.hypot(x, z) * TILE > R + TILE) continue; const k = cx + x + (cz + z) * 256; if (b.tiles.has(k)) now.add(k); }
        for (const k of b.on) if (!now.has(k)) for (const i of b.tiles.get(k)!) b.mesh.setVisibleAt(i, false); for (const k of now) if (!b.on.has(k)) for (const i of b.tiles.get(k)!) b.mesh.setVisibleAt(i, true); b.on = now;
      }
    },
    dispose() { for (const b of batches) { ctx.root.remove(b.mesh); b.mesh.dispose(); } },
  };
}
