import * as THREE from 'three';
import { ORDER, type EnvCtx, type EnvModule, type Placed } from './types';
import { FLOOR } from '../core/shadowPass';
import { shadowOnly } from '../core/shadowOnly';
import { shareFields, uploadBatch, uploadEarly } from '../core/uploads';
import { primerGeometry, STAGED } from '../geo/primer';
import { findDef, propGeometry, propShadow, propStages } from '../props';
import { worldView } from '../core/size';
import { addGrades, addList, stageInfo, stageOnDraw, stagePlan } from '../geo/stages';
import type { Home } from '../geo/home';
import { litTriangles } from '../geo/lit';
import { Sieve } from './sieve';
import { onPath, sunPath } from './sunrise';
import { gridOf } from './grid';
import { finishSteps, type Steps } from '../figures/core/tables';

const TILE = 8; /** bis hier gilt der Boden als eben, m */ const FLAT = -1.5;
interface Batch { sieve: Sieve; tiles: Map<number, number[]>; /** Kacheln in Reichweite; `next` ist ihr Wechselplatz */ on: Set<number>; next: Set<number>; shadow: boolean }
/** Der Schattendurchgang braucht nur die Tiefe */ const SHADOW_MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), SHADOW_DEPTH = new THREE.MeshDepthMaterial();
/** Kleinere Schattennetze bleiben ganz, und weniger als diesen Anteil zu sparen lohnt keine eigene Liste */ const SMALL = 48, FEW = 0.15;
/** Einzelnetze für Dinge mit offenem Sichtfenster */ const CUTS = 16;

export const createPropField = (ctx: EnvCtx, items: Placed[]): EnvModule => finishSteps(propFieldSteps(ctx, items));
/**
 * Zeichnet alle statischen Modelle in zwei Stapeln (niedrig / hoch), Schatten in einem dritten mit groben Modellen.
 * Hohes mit offenem Sichtfenster verlässt seinen Stapel, solange es offen steht.
 * Sichtbarkeit je 8-m-Kachel, darin je Objekt; dessen Feinheit folgt der Größe im Bild (geo/stages.ts).
 */
export function* propFieldSteps(ctx: EnvCtx, items: Placed[]): Steps<EnvModule> {
  const batches: Batch[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), high = ctx.q.tier === 'high';
  const geoOf = (p: Placed) => propGeometry(p.kind, p.variant, ctx.theme), known = items.filter((p) => !!findDef(p.kind)), plan = stagePlan(ctx.q.tier), shown = (p: Placed) => propStages(geoOf(p), ctx.q.tier);
  // Schatten nur für Spürbares nahe am begehbaren Rand
  const casts = (p: Placed) => ctx.field.sdAt(p.x, p.z) < (high ? 6 : 4) && geoOf(p).boundingBox!.max.y * (p.sy ?? p.scale ?? 1) > (high ? 0.45 : 0.75);

  const coarse = (p: Placed) => propShadow(geoOf(p), high ? 1 : 2);
  // Jedes Modell und jede seiner Fassungen für sich: Fertig aus dem Helfer geht das im Nu, sonst ist es der größte Teil der Ladezeit
  const met = new Set<THREE.BufferGeometry>(), dark = new Set<THREE.BufferGeometry>(); for (const p of known) { const g = geoOf(p); if (!met.has(g)) { met.add(g); yield; const l = shown(p); yield; if (findDef(p.kind)!.tall) gridOf(l); yield; } if (ctx.q.shadows && !dark.has(g) && casts(p)) { dark.add(g); coarse(p); yield; } }

  /** Richtungen der Sonne, für die die Schattenlisten gelten, und die Dinge, die sie benutzen */ const suns = sunPath(ctx.map, ctx.theme); let trimmed: { mesh: THREE.BatchedMesh; id: number; whole: number }[] = [];
  /** Tiefster Boden auf dem Weg des Schattens, für ein Ding mit dieser Mitte, Spitze und Breite. Zuerst gilt ebener Grund; liegt auf diesem Weg etwas tiefer, zählt der ganze Weg in den Abgrund */
  const floor = (x: number, top: number, z: number, r: number): number => {
    for (const most of [FLAT, FLOOR]) { let low = Infinity; for (const d of suns) { const n = Math.hypot(d.x, d.z) || 1, dx = -d.x / n, dz = -d.z / n, far = ((top - most) * n) / Math.max(0.2, d.y) + r; for (let t = -r; t <= far + 2; t += 2) for (const q of [-1, 0, 1]) { const h = ctx.field.heightAt(x + dx * t - dz * q * r, z + dz * t + dx * q * r); if (h < low) low = h; } } if (low >= most + 0.3) return low - 0.3; }
    return FLOOR;
  };
  const build = function* (list: Placed[], geo: (p: Placed) => THREE.BufferGeometry, mode: 'low' | 'tall' | 'shadow'): Steps {
    if (!list.length) return; const geos = new Map<THREE.BufferGeometry, number>(); let nv = 0, ni = 0;
    for (const p of list) { const g = geo(p); if (geos.has(g) || !g.index!.count) continue; geos.set(g, -1); nv += g.attributes.position!.count; ni += g.index!.count; } if (!geos.size) return;
    // Schatten: je Ding nur, was die Sonne dieses Gebiets zuerst trifft. Gleich gedrehte teilen sich die Liste
    const lit = new Map<string, { g: THREE.BufferGeometry; tris: Int32Array | null; id: number }>(), turned: (string | null)[] = [], back = new THREE.Matrix4(), sun = new THREE.Vector3(); let looked = 0;
    if (mode === 'shadow') for (const p of list) {
      const g = geo(p), n = (g.index?.count ?? 0) / 3; if (n < SMALL) { turned.push(null); continue; } const s = p.scale ?? 1; back.compose(P.set(0, 0, 0), Q.setFromEuler(E.set(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')), S.set(s, p.sy ?? s, s)).invert();
      const dirs = suns.map((d) => sun.copy(d).transformDirection(back).clone()), key = `${g.id}/${dirs.map((d) => `${Math.round(d.x * 60)},${Math.round(d.y * 60)},${Math.round(d.z * 60)}`).join('/')}`; turned.push(key); if (lit.has(key)) continue;
      const tris = litTriangles(g, dirs), worth = tris.length < n * (1 - FEW); lit.set(key, { g, tris: worth ? tris : null, id: -1 }); if (worth) ni += tris.length * 3; if (++looked % 16 === 0) yield;
    }
    const mat = mode === 'shadow' ? SHADOW_MAT : ctx.material({ firm: mode === 'tall', side: THREE.DoubleSide }), mesh = new THREE.BatchedMesh(list.length, nv, ni, mat), kinds: string[] = (mesh.userData.kinds = []); /* Art je Platz, nur für Werkzeuge */ mesh.name = mode === 'shadow' ? 'Requisiten, Schatten' : mode === 'tall' ? 'Requisiten, hoch' : 'Requisiten, niedrig';
    if (mode === 'shadow') { mesh.castShadow = true; mesh.customDepthMaterial = SHADOW_DEPTH; } mesh.receiveShadow = mode !== 'shadow'; for (const g of geos.keys()) { geos.set(g, mesh.addGeometry(g)); yield; } shareFields(mesh, geos); const homes = new Map<number, Home>(); if (mode === 'tall') for (const id of geos.values()) if (id >= 0) homes.set(id, { attributes: mesh.geometry.attributes, first: (mesh.getGeometryRangeAt(id) as unknown as { vertexStart: number }).vertexStart }); for (const l of lit.values()) if (l.tris) l.id = addList(mesh, geos.get(l.g)!, l.g, l.tris);
    const tiles = new Map<number, number[]>(), sieve = new Sieve(mesh, list.length, mode === 'shadow', true, mode === 'shadow' ? floor : null), grades = new Map<number, Int32Array>(); if (mode !== 'shadow') { sieve.stages(worldView, plan); for (const [g, id] of geos) if (id >= 0) grades.set(id, addGrades(mesh, id, stageInfo(g)!)); yield* sieve.clump([...geos].filter(([, id]) => id >= 0).map(([g, id]) => [id, stageInfo(g)!] as const)); } mesh.matrixAutoUpdate = false;
    for (const [nr, p] of list.entries()) {
      const g = geo(p), gid = geos.get(g); if (gid === undefined) continue; const k = Math.floor(p.x / TILE) + 4 + (Math.floor(p.z / TILE) + 4) * 256, id = mesh.addInstance(gid), s = p.scale ?? 1, sy = p.sy ?? s;
      Q.setFromEuler(E.set(p.tx ?? 0, p.rot, p.tz ?? 0, 'YXZ')); mesh.setMatrixAt(id, M.compose(P.set(p.x, p.y ?? ctx.field.heightAt(p.x, p.z) - 0.03, p.z), Q, S.set(s, sy, s)));
      if (mode === 'tall') ctx.occluders.add(g, M, p.kind, (out) => sieve.lift(id, out), homes.get(gid));
      kinds[id] = p.kind; sieve.add(id, gid); const own = grades.get(gid); if (own) sieve.grade(id, stageInfo(g)!, own); const l = turned[nr] ? lit.get(turned[nr]!)! : null; if (l && l.id >= 0) { mesh.setGeometryIdAt(id, l.id); trimmed.push({ mesh, id, whole: gid }); } let t = tiles.get(k); if (!t) tiles.set(k, (t = [])); t.push(id); if (id % 64 === 63) yield;
    }
    if (mode !== 'shadow') mesh.renderOrder = ORDER[mode]; ctx.root.add(mesh); batches.push({ sieve, tiles, on: new Set(), next: new Set(), shadow: mode === 'shadow' });
  };
  yield* build(known.filter((p) => !findDef(p.kind)!.tall), shown, 'low'); yield* build(known.filter((p) => findDef(p.kind)!.tall), shown, 'tall');
  if (ctx.q.shadows) yield* build(known.filter(casts), coarse, 'shadow');

  const single = primerGeometry(STAGED);
  const cuts = Array.from({ length: CUTS }, () => { const m = stageOnDraw(new THREE.Mesh(single, ctx.material({ hole: true, side: THREE.DoubleSide })), true); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.receiveShadow = true; m.visible = false; m.renderOrder = ORDER.hole; ctx.root.add(m); return m; }); ctx.occluders.use(cuts);
  // Die Gruppen der Karte bewegen sich nie: Sonst rechnete Three.js jedes Bild die Lage aller Netze darin neu
  for (const g of [ctx.root, ...ctx.root.children]) if (g instanceof THREE.Group) { g.updateMatrix(); g.matrixAutoUpdate = false; }
  let fx = 1e9, fz = 1e9, eye: THREE.Camera | null = null; const R = ctx.q.viewDistance * 0.62, early = (gl: THREE.WebGLRenderer) => { if (eye) for (const b of batches) if (!b.shadow && b.sieve.early(gl, eye)) uploadBatch(gl, b.sieve.mesh); };
  return {
    update(_dt, f, _s, cam) {
      eye = cam; uploadEarly(early); if (trimmed.length && !onPath(suns, ctx.u.uMoon.value)) { for (const t of trimmed) t.mesh.setGeometryIdAt(t.id, t.whole); trimmed = []; } /* jemand hat die Sonne verstellt (Editor): Es gilt wieder das ganze Netz */ if (Math.hypot(f.x - fx, f.z - fz) < 1.5) return; fx = f.x; fz = f.z; const n = Math.ceil(R / TILE), cx = Math.floor(fx / TILE) + 4, cz = Math.floor(fz / TILE) + 4;
      for (const b of batches) {
        const now = b.next, was = b.on; now.clear(); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { if (Math.hypot(x, z) * TILE > R + TILE) continue; const k = cx + x + (cz + z) * 256; if (b.tiles.has(k)) now.add(k); }
        for (const k of was) if (!now.has(k)) for (const i of b.tiles.get(k)!) b.sieve.reach(i, false); for (const k of now) if (!was.has(k)) for (const i of b.tiles.get(k)!) b.sieve.reach(i, true); b.on = now; b.next = was;
      }
    },
    dispose() { eye = null; for (const m of cuts) ctx.root.remove(m); single.dispose(); for (const { sieve: { mesh } } of batches) { ctx.root.remove(mesh); mesh.dispose(); } },
  };
}
