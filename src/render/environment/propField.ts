import * as THREE from 'three';
import { ORDER, type EnvCtx, type EnvModule, type Placed } from './types';
import { shadowOnly } from '../core/shadowOnly';
import { uploadBatch, uploadEarly } from '../core/uploads';
import { primerGeometry } from '../geo/primer';
import { reachOf } from '../geo/reach';
import { findDef, propGeometry, propLod, propParts, propShadow } from '../props';
import { Sieve } from './sieve';

const TILE = 8;
interface Batch { sieve: Sieve; tiles: Map<number, number[]>; /** Kacheln in Reichweite; `next` ist ihr Wechselplatz */ on: Set<number>; next: Set<number>; shadow: boolean }
/** Der Schattendurchgang braucht nur die Tiefe */ const SHADOW_MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), SHADOW_DEPTH = new THREE.MeshDepthMaterial();
/** Einzelnetze für Dinge mit offenem Sichtfenster */ const CUTS = 16;

/**
 * Zeichnet alle statischen Modelle in zwei Stapeln (niedrig / hoch), Schatten in einem dritten mit groben Modellen. Große liegen in Stücken im Stapel.
 * Hohes mit offenem Sichtfenster verlässt seinen Stapel, solange es offen steht.
 * Sichtbarkeit je 8-m-Kachel, darin je Objekt.
 */
export function createPropField(ctx: EnvCtx, items: Placed[]): EnvModule {
  const batches: Batch[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), high = ctx.q.tier === 'high';
  const geoOf = (p: Placed) => propGeometry(p.kind, p.variant, ctx.theme), known = items.filter((p) => !!findDef(p.kind)), cell = high ? 0 : ctx.q.tier === 'medium' ? 0.09 : 0.11, shown = (p: Placed) => propParts(geoOf(p), cell);
  // Schatten nur für Spürbares nahe am begehbaren Rand
  const casts = (p: Placed) => ctx.field.sdAt(p.x, p.z) < (high ? 6 : 4) && geoOf(p).boundingBox!.max.y * (p.sy ?? p.scale ?? 1) > (high ? 0.45 : 0.75);

  const build = (list: Placed[], geo: (p: Placed) => THREE.BufferGeometry[], mode: 'low' | 'tall' | 'shadow') => {
    if (!list.length) return; const geos = new Map<THREE.BufferGeometry, number>(); let nv = 0, ni = 0, count = 0;
    for (const p of list) for (const g of geo(p)) { count++; if (geos.has(g) || !g.index!.count) continue; geos.set(g, -1); nv += g.attributes.position!.count; ni += g.index!.count; } if (!geos.size) return;
    const mat = mode === 'shadow' ? SHADOW_MAT : ctx.material({ firm: mode === 'tall', side: THREE.DoubleSide }), mesh = new THREE.BatchedMesh(count, nv, ni, mat);
    if (mode === 'shadow') { mesh.castShadow = true; mesh.customDepthMaterial = SHADOW_DEPTH; } mesh.receiveShadow = mode !== 'shadow'; for (const g of geos.keys()) geos.set(g, mesh.addGeometry(g));
    const tiles = new Map<number, number[]>(), sieve = new Sieve(mesh, count, mode === 'shadow'); mesh.matrixAutoUpdate = false;
    for (const p of list) {
      const k = Math.floor(p.x / TILE) + 4 + (Math.floor(p.z / TILE) + 4) * 256, ids: number[] = [], s = p.scale ?? 1, sy = p.sy ?? s; Q.setFromEuler(E.set(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')); M.compose(P.set(p.x, p.y ?? ctx.field.heightAt(p.x, p.z) - 0.03, p.z), Q, S.set(s, sy, s));
      for (const g of geo(p)) { const gid = geos.get(g); if (gid === undefined) continue; const id = mesh.addInstance(gid); mesh.setMatrixAt(id, M); sieve.add(id, gid, reachOf(g)); ids.push(id); } if (!ids.length) continue;
      if (mode === 'tall') ctx.occluders.add(propLod(geoOf(p), cell), M, p.kind, (out) => { for (const id of ids) sieve.lift(id, out); });
      let t = tiles.get(k); if (!t) tiles.set(k, (t = [])); t.push(...ids);
    }
    if (mode !== 'shadow') mesh.renderOrder = ORDER[mode]; ctx.root.add(mesh); batches.push({ sieve, tiles, on: new Set(), next: new Set(), shadow: mode === 'shadow' });
  };
  build(known.filter((p) => !findDef(p.kind)!.tall), shown, 'low'); build(known.filter((p) => findDef(p.kind)!.tall), shown, 'tall');
  if (ctx.q.shadows) build(known.filter(casts), (p) => [propShadow(geoOf(p), high ? 1 : 2)], 'shadow');

  const single = primerGeometry();
  const cuts = Array.from({ length: CUTS }, () => { const m = new THREE.Mesh(single, ctx.material({ hole: true, side: THREE.DoubleSide })); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.receiveShadow = true; m.visible = false; m.renderOrder = ORDER.hole; ctx.root.add(m); return m; }); ctx.occluders.use(cuts);
  // Die Gruppen der Karte bewegen sich nie: Sonst rechnete Three.js jedes Bild die Lage aller Netze darin neu
  for (const g of [ctx.root, ...ctx.root.children]) if (g instanceof THREE.Group) { g.updateMatrix(); g.matrixAutoUpdate = false; }
  let fx = 1e9, fz = 1e9, eye: THREE.Camera | null = null; const R = ctx.q.viewDistance * 0.62, early = (gl: THREE.WebGLRenderer) => { if (eye) for (const b of batches) if (!b.shadow && b.sieve.early(gl, eye)) uploadBatch(gl, b.sieve.mesh); };
  return {
    update(_dt, f, _s, cam) {
      eye = cam; uploadEarly(early); if (Math.hypot(f.x - fx, f.z - fz) < 1.5) return; fx = f.x; fz = f.z; const n = Math.ceil(R / TILE), cx = Math.floor(fx / TILE) + 4, cz = Math.floor(fz / TILE) + 4;
      for (const b of batches) {
        const now = b.next, was = b.on; now.clear(); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { if (Math.hypot(x, z) * TILE > R + TILE) continue; const k = cx + x + (cz + z) * 256; if (b.tiles.has(k)) now.add(k); }
        for (const k of was) if (!now.has(k)) for (const i of b.tiles.get(k)!) b.sieve.reach(i, false); for (const k of now) if (!was.has(k)) for (const i of b.tiles.get(k)!) b.sieve.reach(i, true); b.on = now; b.next = was;
      }
    },
    dispose() { eye = null; for (const m of cuts) ctx.root.remove(m); single.dispose(); for (const { sieve: { mesh } } of batches) { ctx.root.remove(mesh); mesh.dispose(); } },
  };
}
