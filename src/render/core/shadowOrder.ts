/**
 * Schattenprogramme zusammen mit den übrigen in Auftrag geben. Three.js sucht sie erst im Schattendurchgang aus und bindet sie im selben Atemzug. Safari übersetzt zwar in Nebenfäden, aber wer ein Programm
 * gleich nach dem Auftrag bindet, steht, bis es fertig ist: Bei jeder Karte und jedem Film traf das fünf bis sieben Programme nacheinander, auch mitten im Anfangsfilm.
 * Bestellt wird über Stellvertreter mit derselben Kennung, wie sie der Schattendurchgang bildet (WebGLShadowMap, getDepthMaterial): Er findet das Programm dann fertig vor. Gezeichnet werden sie nie.
 */
import * as THREE from 'three';
import { onlyShadow } from './shadowOnly';

/** So dreht Three.js die Seiten im Schattendurchgang */ const TURNED: Record<THREE.Side, THREE.Side> = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
/** wie der eigene von Three.js */ const PLAIN = new THREE.MeshDepthMaterial();
/** Stellvertreter je Tiefenstoff und Fassung. Sie bleiben, denn mit dem letzten Stoff verschwände auch das Programm. */ const twins = new WeakMap<THREE.Material, Map<string, THREE.MeshDepthMaterial>>();
function twinOf(own: THREE.MeshDepthMaterial, m: THREE.Material): THREE.MeshDepthMaterial {
  const { map, alphaMap } = m as THREE.MeshBasicMaterial, side = m.shadowSide ?? TURNED[m.side], test = m.alphaToCoverage ? 0.5 : m.alphaTest, key = `${side}/${test > 0}/${map ? map.channel : '-'}/${alphaMap ? alphaMap.channel : '-'}`;
  let all = twins.get(own); if (!all) twins.set(own, (all = new Map())); let t = all.get(key);
  if (!t) { all.set(key, (t = own.clone())); t.onBeforeCompile = own.onBeforeCompile; t.customProgramCacheKey = own.customProgramCacheKey; t.side = side; t.alphaTest = test; } t.map = map ?? null; t.alphaMap = alphaMap ?? null; return t;
}
/** ein Ziel, das nicht die Leinwand ist: Daran hängt die Farbumrechnung im Programm */ const ASIDE = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
/** Bestellt die Schattenprogramme aller Werfer unter `part` und der einzelnen Netze `also`. false: hier wirft nichts Schatten */
export function orderShadows(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, part: THREE.Object3D = scene, also: readonly THREE.Mesh[] = []): boolean {
  if (!gl.shadowMap.enabled) return false; const stand = new THREE.Object3D(), used: THREE.MeshDepthMaterial[] = [];
  const add = (o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh || !mesh.castShadow) return;
    for (const m of [mesh.material].flat()) if (m && (m.visible || onlyShadow(m))) { const t = twinOf((mesh.customDepthMaterial as THREE.MeshDepthMaterial | undefined) ?? PLAIN, m); used.push(t); stand.children.push(Object.create(mesh, { material: { value: t }, children: { value: [] } }) as THREE.Object3D); }
  };
  part.traverse(add); also.forEach(add); if (!used.length) return false;
  let lit = false; scene.traverseVisible((o) => { if ((o as THREE.Light).isLight && o.castShadow) lit = true; }); if (!lit) return false;
  const { fog } = scene, was = gl.getRenderTarget(); scene.fog = null; /* im Schattendurchgang gibt es keinen */ gl.setRenderTarget(ASIDE);
  try { gl.compile(stand, cam, scene); } finally { scene.fog = fog; gl.setRenderTarget(was); for (const t of used) t.map = t.alphaMap = null; } return true;
}
