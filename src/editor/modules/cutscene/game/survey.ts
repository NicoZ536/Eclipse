/** Vermisst eine Einstellung für die Karte „Kamera“: wie groß jede Figur in ihrer jetzigen Haltung wirklich ist, wo ihr Kopf sitzt und was fest im Raum steht. */
import * as THREE from 'three';
import type { FigureModel } from '../../../../render/figures/model';
import type { RiggedFigure } from '../../../../render/figures/figure';
import type { P3 } from '../../../../pack/shape/cutscenes';
import type { Box } from '../simple/plan';
import { Solid } from './solid';

/** Äußerste Punkte je Knochen in 26 Richtungen, in der Ruhelage. Gedreht ergeben sie knappe Maße; Kästen wüchsen mit jeder Neigung des Kopfs. */
interface Rim { i: number; points: THREE.Vector3[] }
interface Bones { body: Rim[]; head: Rim[] }
const known = new WeakMap<FigureModel, Bones>(), v = new THREE.Vector3(), w = new THREE.Vector3(), m4 = new THREE.Matrix4();
const DIRS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => new THREE.Vector3(x, y, z)))).filter((d) => d.lengthSq() > 0).map((d) => d.normalize());
/** Waffen, Umhang und wehendes Haar gehören nicht zum Maß: Sonst machte ein Speer aus jedem Menschen einen Riesen. */
function bonesOf(m: FigureModel): Bones {
  const had = known.get(m); if (had) return had; const { rig } = m, chain = new Set(rig.chains.flatMap((c) => Array.from({ length: c.count }, (_, k) => c.first + k))), out: boolean[] = [], head: boolean[] = [];
  rig.names.forEach((name, i) => { const p = rig.parent[i]!; out[i] = chain.has(i) || /^wpn/.test(name) || (p >= 0 && out[p]!); head[i] = name === 'head' || (p >= 0 && head[p]!); });
  const g = m.geometry, P = g.getAttribute('position'), S = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), owner = new Int16Array(P.count); for (let k = 0; k < P.count; k++) { let best = 0, i = 0; for (let c = 0; c < 4; c++) { const x = W.getComponent(k, c); if (x > best) { best = x; i = S.getComponent(k, c); } } owner[k] = out[i] ?? true ? -1 : i; }
  const collect = (fits: (i: number, y: number) => boolean): Rim[] => { const by = new Map<number, { far: number[]; points: THREE.Vector3[] }>(); for (let k = 0; k < P.count; k++) { const i = owner[k]!; if (i < 0 || !fits(i, P.getY(k))) continue; v.fromBufferAttribute(P, k); let x = by.get(i); if (!x) by.set(i, (x = { far: DIRS.map(() => -Infinity), points: DIRS.map(() => new THREE.Vector3()) })); DIRS.forEach((d, n) => { const far = d.dot(v); if (far > x.far[n]!) { x.far[n] = far; x.points[n]!.copy(v); } }); } return [...by].map(([i, x]) => ({ i, points: x.points })); };
  const body = collect(() => true), at = rig.names.indexOf('head'), high = (l: readonly Rim[]) => Math.max(...l.flatMap((x) => x.points.map((p) => p.y))), H = high(body) - Math.min(...body.flatMap((x) => x.points.map((p) => p.y))), joint = at < 0 ? 0 : rig.pos[at * 3 + 1]!, own = body.find((x) => x.i === at);
  /* Kragen, Hals und Bart hängen oft am Kopfknochen: Zum Gesicht zählt nur, was über dem Halsgelenk liegt. Ein großes Geweih ist auch nicht das Gesicht, sonst zeigte „Nah“ beim Hirsch das halbe Tier. */
  const neck = rig.kind === 'biped' ? joint + 0.01 : -Infinity, top = rig.kind === 'quad' && own && high([own]) - joint > H * 0.245 ? joint + H * 0.11 : Infinity; const bones = { body, head: at < 0 ? [] : collect((i, y) => head[i]! && y >= neck && y <= top) }; known.set(m, bones); return bones;
}
/** Maße einer Figur in ihrer jetzigen Haltung, im eigenen Rahmen und mit ihrem Maßstab */
export function sizeOf(f: RiggedFigure): { body: Box; head: Box } {
  const { S } = f, k = f.root.scale.y || 1, rest = f.model.rig.pos, { body, head } = bonesOf(f.model), all = new THREE.Box3(), top = new THREE.Box3(), put = (l: readonly Rim[], b: THREE.Box3) => { for (const { i, points } of l) { const q = S.q[i]!, p = S.p[i]!, s = S.s[i] ?? 1; for (const x of points) b.expandByPoint(v.set(x.x - rest[i * 3]!, x.y - rest[i * 3 + 1]!, x.z - rest[i * 3 + 2]!).multiplyScalar(s).applyQuaternion(q).add(p).multiplyScalar(k)); } }; put(body, all); put(head, top);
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
