/**
 * Was wird gezeichnet, und wie viel davon kann man sehen? Zählt am stehenden Bild je Gruppe (Requisiten, Bewuchs, Boden, Figuren …) Aufrufe, Dinge und Dreiecke,
 * getrennt nach Haupt- und Schattendurchgang. Für die Umgebung wird dazu jedes Dreieck in Bildpunkte umgerechnet und jedes Ding auf Sichtbarkeit geprüft. Aufruf über zeichenlast.mjs.
 */
import * as THREE from 'three';
import type { RenderApi } from '../../contracts/app';
import { runsOf } from '../core/drawRuns';

/** Anteile beziehen sich auf die Dreiecke der Zeile; `tiny` = kleiner als zwei, `dust` = kleiner als ein halber Bildpunkt, `back` = abgewandt, `away` = in Dingen, die das Bild gar nicht berühren, `hidden` = in Dingen im Bild, die ganz verdeckt sind */
export interface DetailRow { name: string; calls: number; items: number; tris: number; verts: number; /** Bytes je Ecke, im Mittel über die Dreiecke */ bytes: number; out: number; back: number; tiny: number; dust: number; away: number; hidden: number }
interface Peek { gl: THREE.WebGLRenderer; scene: THREE.Scene; rig: { cam: THREE.PerspectiveCamera }; env: { root: THREE.Object3D }; stage: { figs: Map<number, { root: THREE.Object3D }> }; post: { target: THREE.WebGLRenderTarget }; perf: { pixelRatio: number } }
interface Drawn { obj: THREE.Mesh; mat: THREE.Material; shadow: boolean; calls: number; tris: number }
/** Ein gezeichnetes Ding: Lage und Abschnitt des Index */
interface Item { m: THREE.Matrix4; from: number; count: number }

const KEYS: [RegExp, string][] = [[/ground/, 'Boden'], [/grass/, 'Bewuchs'], [/liquid|water|deep|chasm|lava/, 'Flüssigkeit']];
function nameOf(o: THREE.Mesh, m: THREE.Material, p: Peek): string {
  let top: THREE.Object3D = o, inEnv = false, fig = false; while (top.parent) { if (top.parent === p.env.root) inEnv = true; for (const f of p.stage.figs.values()) if (f.root === top) fig = true; top = top.parent; }
  if (fig || (o as THREE.SkinnedMesh).isSkinnedMesh) return 'Figuren'; if (!inEnv) return (m as THREE.ShaderMaterial).isShaderMaterial ? 'Effekte' : 'Figuren';
  const key = m.customProgramCacheKey?.() ?? ''; if ((o as unknown as THREE.BatchedMesh).isBatchedMesh) return o.castShadow ? 'Requisiten' : /^w\d+f/.test(key) ? 'Requisiten hoch' : 'Requisiten niedrig';
  for (const [r, n] of KEYS) if (r.test(key)) return n; if (o.parent === p.env.root) return (m as THREE.ShaderMaterial).isShaderMaterial ? 'Wetter, Ringe, Flüssigkeit' : m.type === 'MeshBasicMaterial' ? 'Boden' : /^w\d+h/.test(key) ? 'Sichtfenster' : 'Flüssigkeit'; return 'Interaktives und Tore';
}
/** alles, was dieses Netz gerade zeichnet */
function itemsOf(o: THREE.Mesh): Item[] {
  const g = o.geometry, whole = g.index?.count ?? g.attributes.position!.count, b = o as unknown as THREE.BatchedMesh, inst = o as THREE.InstancedMesh;
  if (b.isBatchedMesh) return runsOf(b).flatMap(({ start, count, ids }) => ids.map((i) => ({ m: b.getMatrixAt(i, new THREE.Matrix4()).premultiply(o.matrixWorld), from: start, count })));
  const from = g.drawRange.start, count = Math.min(whole - from, g.drawRange.count);
  if (inst.isInstancedMesh) return Array.from({ length: inst.count }, (_, i) => { const m = new THREE.Matrix4(); inst.getMatrixAt(i, m); return { m: m.premultiply(o.matrixWorld), from, count }; });
  return [{ m: o.matrixWorld.clone(), from, count }];
}
/** Bytes aller Felder eines Punkts */
const weightOf = (g: THREE.BufferGeometry) => Object.values(g.attributes).reduce((n, a) => n + ((a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? 0 : a.itemSize * a.array.BYTES_PER_ELEMENT), 0);
/** Eckpunkte, die für `tris` Dreiecke dieses Netzes zu rechnen sind: jeder benutzte Punkt einmal je Exemplar */
function vertsOf(o: THREE.Mesh, tris: number): number { const g = o.geometry, ix = g.index, from = g.drawRange.start, n = Math.min((ix?.count ?? g.attributes.position!.count) - from, g.drawRange.count), body = Math.min(n, tris * 3), used = new Set<number>(); for (let i = from; i < from + body; i++) used.add(ix ? ix.getX(i) : i); return Math.round((used.size * tris * 3) / Math.max(1, body)); }
const A = new THREE.Vector4(), size = new THREE.Vector2();
/** Ein Bild rechnen (`frame`) und zerlegen. `ids` = jedes Ding der Umgebung in eigener Farbe zeichnen und nachsehen, welche übrig bleiben */
export function measureDetail(r: RenderApi, frame: () => void, ids = true): { rows: DetailRow[]; px: [number, number]; calls: number; tris: number } {
  const p = r as unknown as Peek, { gl } = p, G = gl as unknown as { renderBufferDirect: (...a: unknown[]) => void }, draw = G.renderBufferDirect, list: Drawn[] = [];
  G.renderBufferDirect = (cam, scene, geo, mat, obj, group) => { const i = gl.info.render, c = i.calls, t = i.triangles; draw.call(gl, cam, scene, geo, mat, obj, group); const o = obj as THREE.Mesh; if (o.isMesh && o.parent) list.push({ obj: o, mat: mat as THREE.Material, shadow: !!(mat as THREE.MeshDepthMaterial).isMeshDepthMaterial, calls: i.calls - c, tris: i.triangles - t }); };
  try { frame(); } finally { G.renderBufferDirect = draw; } const { calls, triangles } = gl.info.render;
  const cam = p.rig.cam, pv = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), M = new THREE.Matrix4(); gl.getSize(size); const w = Math.round(size.x * p.perf.pixelRatio), h = Math.round(size.y * p.perf.pixelRatio);
  const shadowCam = (p.scene.getObjectByProperty('isDirectionalLight', true) as THREE.DirectionalLight | undefined)?.shadow, spv = shadowCam ? new THREE.Matrix4().multiplyMatrices(shadowCam.camera.projectionMatrix, shadowCam.camera.matrixWorldInverse) : pv;
  const seen = ids ? visibleItems(p, list.filter((d) => !d.shadow && d.obj.visible), w, h) : null, rows = new Map<string, DetailRow>();
  for (const d of list) {
    const name = (d.shadow ? 'Schatten: ' : '') + nameOf(d.obj, d.shadow ? (d.obj.material as THREE.Material) : d.mat, p); let q = rows.get(name); if (!q) rows.set(name, (q = { name, calls: 0, items: 0, tris: 0, verts: 0, bytes: 0, out: 0, back: 0, tiny: 0, dust: 0, away: 0, hidden: 0 })); q.calls += d.calls; q.tris += d.tris;
    q.bytes += weightOf(d.obj.geometry) * d.tris; if (/Figuren|Effekte|Wetter/.test(name)) { q.items++; q.verts += vertsOf(d.obj, d.tris); continue; }
    const g = d.obj.geometry, pos = g.attributes.position!, ix = g.index, W = d.shadow ? shadowCam!.mapSize.x : w, H = d.shadow ? shadowCam!.mapSize.y : h, xy = new Float64Array(pos.count * 3), mark = new Int32Array(pos.count); let nr = 0;
    for (const it of itemsOf(d.obj)) {
      nr++; q.items++; M.multiplyMatrices(d.shadow ? spv : pv, it.m); const lost = seen && !d.shadow && !seen.has(d.obj.id * 65536 + nr - 1); let inside = 0;
      for (let i = it.from; i < it.from + it.count; i += 3) {
        const v = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); for (const k of v) if (mark[k] !== nr) { mark[k] = nr; q.verts++; A.set(pos.getX(k), pos.getY(k), pos.getZ(k), 1).applyMatrix4(M); xy[k * 3] = A.x / A.w; xy[k * 3 + 1] = A.y / A.w; xy[k * 3 + 2] = A.w; }
        const [a, b, c] = v as [number, number, number], X = (k: number) => xy[k * 3]!, Y = (k: number) => xy[k * 3 + 1]!;
        if (Math.min(X(a), X(b), X(c)) > 1 || Math.max(X(a), X(b), X(c)) < -1 || Math.min(Y(a), Y(b), Y(c)) > 1 || Math.max(Y(a), Y(b), Y(c)) < -1) { q.out++; continue; } inside++;
        const area = ((X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a))) * W * H / 8; if (area < 0) q.back++; if (Math.abs(area) < 2) q.tiny++; if (Math.abs(area) < 0.5) q.dust++;
      }
      if (!inside) q.away += it.count / 3; else if (lost) q.hidden += it.count / 3;
    }
  }
  for (const q of rows.values()) q.bytes = Math.round(q.bytes / Math.max(1, q.tris)); for (const q of rows.values()) for (const k of ['out', 'away', 'back', 'tiny', 'dust', 'hidden'] as const) q[k] = +(q[k] / Math.max(1, q.tris)).toFixed(3);
  return { rows: [...rows.values()].sort((a, b) => b.tris - a.tris), px: [w, h], calls, tris: triangles };
}
/** Schlüssel (Netz · Nummer) aller Dinge, von denen mindestens ein Bildpunkt übrig bleibt */
function visibleItems(p: Peek, list: Drawn[], w: number, h: number): Set<number> {
  const { gl } = p, scale = Math.min(1, 1100 / Math.max(w, h)), W = Math.round(w * scale), H = Math.round(h * scale), rt = new THREE.WebGLRenderTarget(W, H), scene = new THREE.Scene(), keys: number[] = [0], made: THREE.Material[] = [], old = gl.getRenderTarget(), auto = gl.autoClear, shadow = gl.shadowMap.enabled, tone = gl.toneMapping; scene.matrixWorldAutoUpdate = false;
  for (const d of list) {
    const o = d.obj; if ((d.mat as THREE.ShaderMaterial).isShaderMaterial || d.mat.transparent || !(o.geometry as THREE.BufferGeometry).attributes.position) continue; const base = keys.length, items = itemsOf(o); items.forEach((_, i) => keys.push(o.id * 65536 + i));
    const batch = (o as unknown as THREE.BatchedMesh).isBatchedMesh, inst = (o as THREE.InstancedMesh).isInstancedMesh;
    items.forEach((it, i) => { if (batch || inst || i === 0) { const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position!); g.setIndex(o.geometry.index); g.setDrawRange(it.from, it.count); g.boundingSphere = new THREE.Sphere(undefined, 1e6); const n = base + i, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uId: { value: new THREE.Vector3((n & 255) / 255, ((n >> 8) & 255) / 255, (n >> 16) / 255) } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uId; void main(){ gl_FragColor=vec4(uId,1.); }' }); made.push(m); const c = new THREE.Mesh(g, m); c.frustumCulled = false; c.matrixWorld.copy(it.m); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; scene.add(c); } });
  }
  gl.shadowMap.enabled = false; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(rt); gl.autoClear = true; const clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(); gl.setClearColor(0, 1); gl.render(scene, p.rig.cam); const buf = new Uint8Array(W * H * 4), out = new Set<number>(); gl.readRenderTargetPixels(rt, 0, 0, W, H, buf);
  for (let i = 0; i < buf.length; i += 4) { const n = buf[i]! + buf[i + 1]! * 256 + buf[i + 2]! * 65536; if (n && keys[n] !== undefined) out.add(keys[n]!); }
  gl.setRenderTarget(old); gl.autoClear = auto; gl.shadowMap.enabled = shadow; gl.toneMapping = tone; gl.setClearColor(clear, alpha); rt.dispose(); for (const m of made) m.dispose(); return out;
}
