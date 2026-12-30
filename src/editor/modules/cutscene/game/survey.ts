/** Vermisst eine Einstellung für die Karte „Kamera“: wie groß jede Figur in ihrer jetzigen Haltung wirklich ist, wo ihr Kopf sitzt und was fest im Raum steht. */
import * as THREE from 'three';
import type { FigureModel } from '../../../../render/figures/model';
import type { RiggedFigure } from '../../../../render/figures/figure';
import type { P3 } from '../../../../pack/shape/cutscenes';
import type { Box } from '../simple/plan';
import { Solid } from './solid';

interface Bones { /** Knochen, Teil des Gesichts oder des ganzen Leibs, Grenzen seiner Punkte in der Ruhelage */ list: { i: number; head: boolean; lo: THREE.Vector3; hi: THREE.Vector3 }[] }
const known = new WeakMap<FigureModel, Bones>(), v = new THREE.Vector3(), w = new THREE.Vector3(), m4 = new THREE.Matrix4();
/** Waffen, Umhang und wehendes Haar gehören nicht zum Maß: Sonst machte ein Speer aus jedem Menschen einen Riesen. */
function bonesOf(m: FigureModel): Bones {
  let b = known.get(m); if (b) return b; const { rig } = m, n = rig.names.length, chain = new Set(rig.chains.flatMap((c) => Array.from({ length: c.count }, (_, k) => c.first + k))), out: boolean[] = [], head: boolean[] = []; for (let i = 0; i < n; i++) { const p = rig.parent[i]!, name = rig.names[i]!; out[i] = chain.has(i) || /^wpn/.test(name) || (p >= 0 && out[p]!); head[i] = name === 'head' || (p >= 0 && head[p]!); }
  const g = m.geometry, P = g.getAttribute('position'), S = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), box = new Map<number, { lo: THREE.Vector3; hi: THREE.Vector3 }>(), end = P.count;
  for (let k = 0; k < end; k++) { let best = 0, i = 0; for (let c = 0; c < 4; c++) { const x = W.getComponent(k, c); if (x > best) { best = x; i = S.getComponent(k, c); } } if (out[i] ?? true) continue; let x = box.get(i); if (!x) box.set(i, (x = { lo: new THREE.Vector3(1e9, 1e9, 1e9), hi: new THREE.Vector3(-1e9, -1e9, -1e9) })); v.fromBufferAttribute(P, k); x.lo.min(v); x.hi.max(v); }
  /* Kragen, Hals und Bart hängen oft am Kopfknochen. Zum Gesicht zählt nur, was über dem Halsgelenk liegt. */ const joint = rig.kind === 'biped' ? rig.names.indexOf('head') : -1, neck = joint < 0 ? -Infinity : rig.pos[joint * 3 + 1]! + 0.01, whole = [...box].map(([i, x]) => ({ i, head: false, ...x })), faces = [...box].filter(([i, x]) => head[i] && x.hi.y > neck + 0.03).map(([i, x]) => ({ i, head: true, lo: x.lo.clone().setY(Math.max(neck, x.lo.y)), hi: x.hi.clone() }));
  /* Ein großes Geweih ist nicht das Gesicht: Sonst zeigte „Nah“ beim Hirsch das halbe Tier. Zum Leib zählt es weiter. */ const span = (l: readonly { lo: THREE.Vector3; hi: THREE.Vector3 }[]) => [Math.min(...l.map((x) => x.lo.y)), Math.max(...l.map((x) => x.hi.y))] as const, [y0, y1] = span(whole), at = rig.names.indexOf('head'); if (faces.length && at >= 0 && span(faces)[1] - span(faces)[0] > (y1 - y0) * 0.42) { const top = rig.pos[at * 3 + 1]! + (y1 - y0) * 0.15; for (const x of faces) { x.lo.set(1e9, 1e9, 1e9); x.hi.set(-1e9, -1e9, -1e9); } const of = new Map(faces.map((x) => [x.i, x])); for (let k = 0; k < end; k++) { let best = 0, i = 0; for (let c = 0; c < 4; c++) { const x = W.getComponent(k, c); if (x > best) { best = x; i = S.getComponent(k, c); } } const x = of.get(i); if (!x) continue; v.fromBufferAttribute(P, k); if (v.y > top) continue; x.lo.min(v); x.hi.max(v); } faces.splice(0, faces.length, ...faces.filter((x) => x.hi.y > x.lo.y)); }
   b = { list: [...whole, ...faces] }; known.set(m, b); return b;
}
/** Maße einer Figur in ihrer jetzigen Haltung, im eigenen Rahmen und mit ihrem Maßstab */
export function sizeOf(f: RiggedFigure): { body: Box; head: Box } {
  const { S } = f, k = f.root.scale.y || 1, rest = f.model.rig.pos, all = new THREE.Box3(), top = new THREE.Box3(); for (const b of bonesOf(f.model).list) { const q = S.q[b.i]!, p = S.p[b.i]!, s = S.s[b.i] ?? 1; for (let c = 0; c < 8; c++) { v.set(c & 1 ? b.hi.x : b.lo.x, c & 2 ? b.hi.y : b.lo.y, c & 4 ? b.hi.z : b.lo.z); v.set(v.x - rest[b.i * 3]!, v.y - rest[b.i * 3 + 1]!, v.z - rest[b.i * 3 + 2]!).multiplyScalar(s).applyQuaternion(q).add(p).multiplyScalar(k); (b.head ? top : all).expandByPoint(v); } }
  if (all.isEmpty()) all.set(w.set(-0.3, 0, -0.3), v.set(0.3, f.model.height * k, 0.3)); if (top.isEmpty()) { top.copy(all); top.min.y = all.max.y - (all.max.y - all.min.y) * 0.25; } return { body: boxOf(all), head: boxOf(top) };
}
const boxOf = (b: THREE.Box3): Box => ({ lo: b.min.toArray().map(r) as P3, hi: b.max.toArray().map(r) as P3 }), r = (x: number) => Math.round(x * 1000) / 1000;
/** Maße eines Kulissenteils im eigenen Rahmen; als Kopf gilt das Ganze */
export function sizeOfThing(o: THREE.Object3D): { body: Box; head: Box } | null { o.updateWorldMatrix(true, true); const b = new THREE.Box3(), back = m4.compose(o.getWorldPosition(new THREE.Vector3()), o.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1)).invert().clone(); o.traverse((x) => { const g = (x as THREE.Mesh).geometry; if (!(x as THREE.Mesh).isMesh || !g) return; if (!g.boundingBox) g.computeBoundingBox(); b.union(g.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, x.matrixWorld))); }); if (b.isEmpty() || b.getSize(v).length() > 60) return null; const x = boxOf(b); return { body: x, head: x }; }

const REACH = 60;
/** Feste Netze als Dreiecke. `mat`: Nur der Stoff der Welt zählt; Himmel, Schein und Teilchen halten keine Kamera auf. Gras auch nicht. */
export function solidOf(roots: readonly THREE.Object3D[], mat: THREE.Material | null, centre: THREE.Vector3, skip: ReadonlySet<THREE.Object3D>): Solid {
  const out: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), one = new THREE.Matrix4(); const put = (g: THREE.BufferGeometry, m: THREE.Matrix4) => {
    const P = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : P.count; for (let i = 0; i + 2 < n; i += 3) { a.fromBufferAttribute(P, ix ? ix.getX(i) : i).applyMatrix4(m); b.fromBufferAttribute(P, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); c.fromBufferAttribute(P, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m); if (Math.min(a.x, b.x, c.x) > centre.x + REACH || Math.max(a.x, b.x, c.x) < centre.x - REACH || Math.min(a.z, b.z, c.z) > centre.z + REACH || Math.max(a.z, b.z, c.z) < centre.z - REACH) continue; out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
  };
  const walk = (o: THREE.Object3D) => { if (skip.has(o) || !o.visible) return; const x = o as THREE.InstancedMesh; if (x.isMesh && x.geometry && (!mat || x.material === mat)) { if (!x.isInstancedMesh) put(x.geometry, x.matrixWorld); else if (x.castShadow) for (let i = 0; i < x.count; i++) { x.getMatrixAt(i, one); one.premultiply(x.matrixWorld); put(x.geometry, one); } } for (const k of o.children) walk(k); };
  for (const o of roots) { o.updateWorldMatrix(true, true); walk(o); } return new Solid(new Float32Array(out));
}
