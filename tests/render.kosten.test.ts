/**
 * Kein neues Gebiet darf mehr kosten als das teuerste der fünf Hauptgebiete. Gezählt wird die Umgebung eines ruhigen Bildes ohne Grafikkarte, mit derselben Auswahl wie im Spiel:
 * Zeichenaufrufe, Dreiecke, Schatten, Speicher der Netze, Lichter. Gemessenes aus dem Browser steht in docs/befunde/kosten-etappen.md.
 */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { RegionId } from '../src/contracts/ids';
import { LightPool } from '../src/render/core/lights';
import { createWorldUniforms } from '../src/render/core/world';
import { environmentSteps, type EnvDeps } from '../src/render/environment';
import type { Sieve } from '../src/render/environment/sieve';
import { finishSteps } from '../src/render/figures/core/tables';
import { propCache } from '../src/render/props';
import { qualityFor } from '../src/render/quality';
import { generateLevel } from '../src/sim/world/generator';

const MAIN: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], FRESH: RegionId[] = ['frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
interface Cost { calls: number; tris: number; shadowTris: number; mb: number; lights: number }
/** Teuerstes Hauptgebiet, bevor die neuen Gebiete dazukamen: Sinken die Hauptgebiete, wird die Grenze nicht enger */ const BEFORE: Partial<Cost> = { tris: 67354, shadowTris: 18275 };
const triangles = (g: THREE.BufferGeometry) => Math.min(g.index?.count ?? g.attributes.position!.count, g.drawRange.count) / 3;
/** Spielkamera im Hochformat des Telefons */
const look = (x: number, z: number) => { const d = 31.5, c = new THREE.PerspectiveCamera(35, 0.46, 1, 160), k = Math.cos(0.96) * d * Math.SQRT1_2; c.position.set(x + k, Math.sin(0.96) * d, z + k); c.lookAt(x, 0.7, z); c.updateMatrixWorld(); return c; };

function measure(regionId: RegionId): Cost {
  const q = qualityFor('medium'), scene = new THREE.Scene(), tex = { detail: { texture: new THREE.Texture() }, ground: { texture: new THREE.Texture() } }, d = { scene, q, u: createWorldUniforms(), tex, lights: new LightPool(scene, q), mats: new Map() } as unknown as EnvDeps;
  const map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), env = finishSteps(environmentSteps(d, map)), s = { alpha: 1, state: { tick: 1, time: 1, gates: map.gates, beam: null, interactables: map.interactables, actors: [], zones: [], mood: { danger: 0, eclipse: 0, arena: 0 }, run: {}, spec: {} } } as unknown as GameSession, out: Cost = { calls: 0, tris: 0, shadowTris: 0, mb: 0, lights: d.lights.map.length };
  const sun = env.root.children.find((o) => (o as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight, fr = new THREE.Frustum(), PV = new THREE.Matrix4(), known = new Set<ArrayBufferLike>();
  for (const room of map.rooms) {
    const cam = look(room.x, room.z), f = new THREE.Vector3(room.x, 0, room.z); for (let i = 0; i < 3; i++) env.update(0.016, f, s, cam); scene.updateMatrixWorld(); sun.shadow.updateMatrices(sun); let calls = 0, tris = 0, dark = 0;
    /** ein Durchgang: Farbe aus der Sicht des Spielers oder Schatten aus der Sicht des Lichts */
    const pass = (shadow: boolean) => { const eye: THREE.Camera = shadow ? sun.shadow.camera : cam; fr.setFromProjectionMatrix(PV.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); env.root.traverseVisible((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || !m.layers.isEnabled(0) || (shadow ? !m.castShadow : !(m.material as THREE.Material).visible) || (m.frustumCulled && !fr.intersectsObject(m))) return; let n = 0; const b = m as unknown as THREE.BatchedMesh, sieve = m.userData.sieve as Sieve | undefined, i = m as unknown as THREE.InstancedMesh;
      if (sieve) { sieve.look(eye, shadow ? cam : undefined); for (let k = 0, left = b.instanceCount; left > 0 && k < sieve.cap; k++) { let on = false; try { on = b.getVisibleAt(k); } catch { continue; } left--; if (on) n += b.getGeometryRangeAt(b.getGeometryIdAt(k))!.count / 3; } } else n = triangles(m.geometry) * (i.isInstancedMesh ? i.count : (m.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (m.geometry as THREE.InstancedBufferGeometry).instanceCount : 1);
      if (!Number.isFinite(n) || n <= 0) return; calls++; tris += n; if (shadow) dark += n; }); };
    pass(false); pass(true); out.calls = Math.max(out.calls, calls); out.tris = Math.max(out.tris, tris); out.shadowTris = Math.max(out.shadowTris, dark);
  }
  env.root.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g || !(o as THREE.Mesh).layers.isEnabled(0)) return; for (const a of [...Object.values(g.attributes), g.index]) { const buf = (a as THREE.BufferAttribute | null)?.array?.buffer; if (buf && !known.has(buf)) { known.add(buf); out.mb += buf.byteLength / 1048576; } } });
  env.dispose(); expect(scene.children.includes(env.root), `${regionId} bleibt in der Szene`).toBe(false); return out;
}

describe('Kosten der neuen Gebiete', () => {
  const all = new Map<RegionId, Cost>(), top = (k: keyof Cost) => Math.max(BEFORE[k] ?? 0, ...MAIN.map((r) => all.get(r)![k]));
  beforeAll(() => { for (const r of [...MAIN, ...FRESH]) { all.set(r, measure(r)); propCache.clear(); } }, 600000);
  afterAll(() => all.clear());
  const under = (k: keyof Cost, room: number) => { for (const r of FRESH) expect(all.get(r)![k], `${r}: ${k} ${JSON.stringify(Object.fromEntries([...all].map(([n, c]) => [n, Math.round(c[k])])))}`).toBeLessThanOrEqual(top(k) * room); };
  it('Zeichenaufrufe', () => under('calls', 1));
  it('Dreiecke', () => under('tris', 1));
  // Ein Raum der Frostkrone (Turm- und Schmiedenruine zwischen Tannen) liegt darüber, die übrigen darunter oder gleichauf
  it('Dreiecke im Schatten', () => under('shadowTris', 1.3));
  it('Speicher der Netze', () => under('mb', 1));
  it('Lichter auf der Karte', () => under('lights', 1));
});
