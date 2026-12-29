/**
 * Zeichenbefehle, wie Metal sie bekommt. Safaris Unterbau (ANGLE) führt einen Mehrfachaufruf als Schleife aus: Jedes Ding im Stapel ist dort ein eigener Befehl mit
 * eigenen Festwerten (MultiDrawElementsGeneral in renderer_utils.cpp). Gezählt wird die Umgebung ohne Grafikkarte, mit derselben Auswahl wie im Spiel. Aufruf über befehle.mjs.
 */
import * as THREE from 'three';
import '../../../tests/packs.all';
import '../../sim/content';
import type { GameSession } from '../../contracts/app';
import type { LevelMap, MapSpec } from '../../contracts/sim';
import { listRuns, runs, runsOf } from '../core/drawRuns';
import { LightPool } from '../core/lights';
import { standOff } from '../core/size';
import { createWorldUniforms } from '../core/world';
import { environmentSteps, type EnvDeps } from '../environment';
import type { Sieve } from '../environment/sieve';
import { finishSteps } from '../figures/core/tables';
import { propCache } from '../props';
import { qualityFor, type Tier } from '../quality';
import { generateLevel } from '../../sim/world/generator';

export interface Tally { /** Befehle an Metal */ cmds: number; /** Dinge */ items: number; /** verschiedene Dreieckslisten darunter */ kinds: number; tris: number; /** Dinge, von denen kein Punkt im Ausschnitt liegt, und ihre Dreiecke */ outItems: number; outTris: number }
export interface MapCost { name: string; spots: number; image: Tally; shadow: Tally; maxCmds: number; maxTris: number; /** Netze auf der Grafikkarte in MB und die größten Brocken */ mb: number; parts: Record<string, number>; buildMs: number; cpuMs: number }
const GL = {} as THREE.WebGLRenderer;
const none = (): Tally => ({ cmds: 0, items: 0, kinds: 0, tris: 0, outItems: 0, outTris: 0 });
/** Spielkamera, siehe tests/render.kosten.test.ts */
const look = (x: number, z: number, aspect: number) => { const d = 21 * standOff(aspect), c = new THREE.PerspectiveCamera(35, aspect, 1, 160), k = Math.cos(0.96) * d * Math.SQRT1_2; c.position.set(x + k, Math.sin(0.96) * d, z + k); c.lookAt(x, 0.7, z); c.updateMatrixWorld(); return c; };
const M = new THREE.Matrix4(), V = new THREE.Vector4();
/** liegt kein Punkt des Abschnitts vor allen Ebenen? */
function outside(g: THREE.BufferGeometry, from: number, count: number, pv: THREE.Matrix4, m: THREE.Matrix4): boolean {
  const p = g.attributes.position!, ix = g.index!, e = M.multiplyMatrices(pv, m).elements; let all = 63;
  for (let i = from; i < from + count && all; i++) { const v = ix.getX(i); V.set(p.getX(v), p.getY(v), p.getZ(v), 1); const x = e[0]! * V.x + e[4]! * V.y + e[8]! * V.z + e[12]!, y = e[1]! * V.x + e[5]! * V.y + e[9]! * V.z + e[13]!, z = e[2]! * V.x + e[6]! * V.y + e[10]! * V.z + e[14]!, w = e[3]! * V.x + e[7]! * V.y + e[11]! * V.z + e[15]!; all &= (x > w ? 1 : 0) | (x < -w ? 2 : 0) | (y > w ? 4 : 0) | (y < -w ? 8 : 0) | (z > w ? 16 : 0) | (z < -w ? 32 : 0); }
  return all !== 0;
}
function build(map: LevelMap, tier: Tier) {
  const q = qualityFor(tier), scene = new THREE.Scene(), tex = { detail: { texture: new THREE.Texture() }, ground: { texture: new THREE.Texture() } }, d = { scene, q, u: createWorldUniforms(), tex, lights: new LightPool(scene, q), mats: new Map() } as unknown as EnvDeps, env = finishSteps(environmentSteps(d, map));
  return { env, scene, sun: env.root.children.find((o) => (o as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight };
}
export function countMap(name: string, spec: MapSpec, tier: Tier = 'medium', aspect = 852 / 393): MapCost {
  runs.on = true; const map = generateLevel(spec), t0 = performance.now(), { env, scene, sun } = build(map, tier), out: MapCost = { name, spots: 0, image: none(), shadow: none(), maxCmds: 0, maxTris: 0, mb: 0, parts: {}, buildMs: Math.round(performance.now() - t0), cpuMs: 0 };
  const s = { alpha: 1, state: { tick: 1, time: 1, gates: map.gates, beam: null, interactables: map.interactables.map((i, n) => ({ ...i, id: n + 1, progress: 0 })), actors: [], zones: [], mood: { danger: 0, eclipse: 0, arena: 0 }, run: {}, spec: {} } } as unknown as GameSession, fr = new THREE.Frustum(), PV = new THREE.Matrix4(), known = new Set<ArrayBufferLike>();
  for (const room of map.rooms) {
    const cam = look(room.x, room.z, aspect), f = new THREE.Vector3(room.x, 0, room.z); for (let i = 0; i < 3; i++) env.update(0.016, f, s, cam); scene.updateMatrixWorld(); sun.shadow.updateMatrices(sun); let cmds = 0, tris = 0;
    const pass = (shadow: boolean) => {
      const eye: THREE.Camera = shadow ? sun.shadow.camera : cam, to = shadow ? out.shadow : out.image, view = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(PV.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
      env.root.traverseVisible((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh || !m.layers.isEnabled(0) || (shadow ? !m.castShadow : !(m.material as THREE.Material).visible) || (m.frustumCulled && !fr.intersectsObject(m))) return; const sieve = m.userData.sieve as Sieve | undefined, inst = m as THREE.InstancedMesh, g = m.geometry as THREE.InstancedBufferGeometry;
        if (!sieve) { const n = (Math.min(g.index?.count ?? g.attributes.position!.count, g.drawRange.count) / 3) * (inst.isInstancedMesh ? inst.count : g.isInstancedBufferGeometry ? g.instanceCount : 1); if (!Number.isFinite(n) || n <= 0) return; to.cmds++; to.items++; to.kinds++; to.tris += n; cmds++; tris += n; return; }
        const b = m as unknown as THREE.BatchedMesh; if (shadow) b.onBeforeShadow(GL, m as never, cam, eye, g, m.material as THREE.Material, null as never); else b.onBeforeRender(GL, scene, eye, g, m.material as THREE.Material, null as never);
        const list = runsOf(b), kinds = new Set<number>(); to.cmds += list.length; cmds += list.length;
        for (const { start, count, ids } of list) { kinds.add(start * 4 + count * 1e8); for (const id of ids) { to.items++; to.tris += count / 3; tris += count / 3; const at = b.getMatrixAt(id, new THREE.Matrix4()); if (outside(g, start, count, PV, at) || (shadow && lost(g, start, count, view, at, sun))) { to.outItems++; to.outTris += count / 3; } } } to.kinds += kinds.size;
      });
    };
    pass(false); pass(true); out.spots++; out.maxCmds = Math.max(out.maxCmds, cmds); out.maxTris = Math.max(out.maxTris, tris);
  }
  // Rechenzeit der Umgebung im Lauf von Raum zu Raum
  const way = map.rooms.slice(0, 6); if (way.length > 1) { const ms: number[] = []; let [x, z] = [way[0]!.x, way[0]!.z], to = 1; const cam = look(x, z, aspect), f = new THREE.Vector3(); for (let i = 0; i < 900; i++) { const w = way[to % way.length]!, dx = w.x - x, dz = w.z - z, l = Math.hypot(dx, dz); if (l < 1) to++; else { x += (dx / l) * 0.092; z += (dz / l) * 0.092; } const c = look(x, z, aspect); cam.position.copy(c.position); cam.quaternion.copy(c.quaternion); cam.updateMatrixWorld(); f.set(x, 0, z); sun.shadow.camera.position.set(x, 30, z); sun.shadow.camera.updateMatrixWorld(); env.update(1 / 60, f, s, cam); const t = performance.now(); env.root.traverse((o) => { const q = o.userData.sieve as Sieve | undefined; if (q) { q.look(o.castShadow ? sun.shadow.camera : cam, o.castShadow ? cam : undefined); listRuns(q.mesh); } }); if (i > 100) ms.push(performance.now() - t); } ms.sort((a, b) => a - b); out.cpuMs = +ms[ms.length >> 1]!.toFixed(4); }
  env.root.traverse((o) => { const m = o as THREE.Mesh, g = m.geometry as THREE.BufferGeometry | undefined; if (!g || !m.layers.isEnabled(0)) return; const n = (m as unknown as THREE.BatchedMesh).isBatchedMesh ? (m.castShadow ? 'Schattenstapel' : 'Stapel') : (m as THREE.InstancedMesh).isInstancedMesh ? 'Instanzen' : 'einzeln'; for (const [k, a] of [...Object.entries(g.attributes), ['index', g.index] as const]) { const buf = (a as THREE.BufferAttribute | null)?.array?.buffer; if (buf && !known.has(buf)) { known.add(buf); const mb = buf.byteLength / 1048576; out.mb += mb; const key = `${n}.${k}`; out.parts[key] = (out.parts[key] ?? 0) + mb; } } });
  env.dispose(); propCache.clear(); for (const t of [out.image, out.shadow]) for (const k of Object.keys(t) as (keyof Tally)[]) t[k] = +(t[k] / out.spots).toFixed(1); return out;
}
const DOWN = new THREE.Vector3();
/** Fällt der Schatten aller Punkte neben das Bild? Beide Enden des Wegs bis zum tiefsten Grund liegen dann hinter derselben Ebene. */
function lost(g: THREE.BufferGeometry, from: number, count: number, pv: THREE.Matrix4, m: THREE.Matrix4, sun: THREE.DirectionalLight): boolean {
  DOWN.setFromMatrixPosition(sun.target.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(sun.matrixWorld)).normalize(); const p = g.attributes.position!, ix = g.index!, f = new THREE.Frustum().setFromProjectionMatrix(pv), v = new THREE.Vector3(); let all = 63;
  for (let i = from; i < from + count && all; i++) { v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(m); const drop = Math.max(0, (v.y + 20) / -DOWN.y); let bits = 0; for (let k = 0; k < 6; k++) { const q = f.planes[k]!; if (q.distanceToPoint(v) < -0.5 && q.normal.dot(DOWN) * drop + q.distanceToPoint(v) < -0.5) bits |= 1 << k; } all &= bits; } return all !== 0;
}
