/**
 * Schattendurchgang ohne Ballast. Three.js zeichnet jeden Werfer im Ausschnitt der Lampe und speichert neben der Tiefe ein Farbbild, das niemand liest.
 * Hier entfällt dieses Farbbild, es zeichnet nur, wessen Schatten im Bild landen kann, und die Listen der Stapel gehen vor dem Durchgang hinüber.
 * Gezeichnet wird weiter in jedem Bild: Eine zwischengespeicherte Karte der ruhenden Welt müsste bei jeder Kamerabewegung neu entstehen und sonst je Bild kopiert werden, beides ist teurer als ihre rund zehn Aufrufe.
 */
import * as THREE from 'three';
import { uploadBatch } from './uploads';

const PV = new THREE.Matrix4(), DIR = new THREE.Vector3(), TIP = new THREE.Vector3();
/** Tiefer liegt kein sichtbarer Boden (Grund der Abgründe, dort deckt der Nebel) */ const FLOOR = -20, /** Zuschlag für Wind und weichen Schattenrand in Metern */ SLACK = 0.5;

/** Ausschnitt der Lampe, dazu die Frage, ob der Schatten der Kugel bis zum Boden das Bild streift */
export class CastFrustum extends THREE.Frustum {
  private view = new THREE.Frustum(); private dir = new THREE.Vector3(); private on = false;
  /** Vor jedem Durchgang: Blick der Kamera und Richtung des Lichts. Steht das Licht zu flach, gilt nur der Ausschnitt */
  aim(cam: THREE.Camera, dir: THREE.Vector3) { this.on = dir.y < -0.2; this.dir.copy(dir); this.view.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); }
  override intersectsSphere(s: THREE.Sphere) { return super.intersectsSphere(s) && this.reaches(s); }
  /** Kugel samt Schattenweg: verworfen nur, wenn beide Enden hinter derselben Bildebene liegen */
  reaches({ center, radius }: THREE.Sphere, /** genauer Halbmesser in Richtung der Bildseite k, siehe environment/sieve.ts */ of?: (k: number) => number) {
    if (!this.on) return true; const tip = TIP.copy(center).addScaledVector(this.dir, Math.max(0, (center.y + radius - FLOOR) / -this.dir.y));
    for (let k = 0; k < 6; k++) { const p = this.view.planes[k]!, d = Math.max(p.distanceToPoint(center), p.distanceToPoint(tip)) + SLACK; if (d < -radius || (of && d < 0 && k < 4 && d < -of(k))) return false; } return true;
  }
  /** Seiten des Bilds */ get sides(): readonly THREE.Plane[] { return this.view.planes; }
}

/** Karte wie die von Three.js (PCF), nur ist das ungenutzte Farbbild einkanalig */
function makeMap({ width: w, height: h }: THREE.Vector2, name: string) {
  const map = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat }), d = (map.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)); map.texture.name = d.name = `${name}.shadowMap`;
  d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return map;
}
/** Fasst seine Werfer unmittelbar vor dem Durchgang zusammen, siehe figures/core/herd.ts */ interface Gatherer { gather(gl: THREE.WebGLRenderer, light: THREE.Camera, frustum: THREE.Frustum): void; scatter(): void }
type Pass = { render: (lights: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => void; enabled: boolean };
/** Vor `installShadowOnly` aufrufen, denn erst dort werden die reinen Werfer sichtbar. Nach einem Kontextverlust erneut: Three.js legt den Schattendurchgang dabei neu an */
export function installShadowPass(gl: THREE.WebGLRenderer) {
  const pass = gl.shadowMap as unknown as Pass, render = pass.render, ctx = gl.getContext() as WebGL2RenderingContext, plain = new WeakSet<THREE.WebGLRenderTarget>();
  /** Zeichenpuffer der Karte abmelden: Das Farbbild wird weder geladen noch gespeichert. Three.js merkt sich seinen Stand je Bildpuffer und setzt ihn nicht zurück. */
  const bare = (map: THREE.WebGLRenderTarget) => { if (plain.has(map)) return; plain.add(map); const now = gl.getRenderTarget(); gl.setRenderTarget(map); ctx.drawBuffers([ctx.NONE]); gl.setRenderTarget(now); const again = () => { plain.delete(map); map.removeEventListener('dispose', again); }; map.addEventListener('dispose', again); };
  /** Liste der sichtbaren Dinge je Stapel schon jetzt bestimmen und hochladen, sonst unterbräche sie den Durchgang */
  const early = (o: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, light: THREE.Camera) => { const m = o as THREE.BatchedMesh; if (m.isBatchedMesh && m.visible && m.castShadow && !Array.isArray(m.material) && m.material.visible) { m.onBeforeShadow(gl, m as never, cam, light, m.geometry, m.material, null as never); uploadBatch(gl, m); } };
  pass.render = function (lights, scene, cam) {
    if (this.enabled) for (const l of lights) {
      const light = l as THREE.DirectionalLight, s = light.shadow; if (!light.isDirectionalLight || !s) continue; const own = s as unknown as { _frustum: THREE.Frustum };
      if (!s.map && gl.shadowMap.type === THREE.PCFShadowMap) { s.map = makeMap(s.mapSize, light.name); s.camera.updateProjectionMatrix(); } if (s.map) bare(s.map as THREE.WebGLRenderTarget);
      if (!(own._frustum instanceof CastFrustum)) own._frustum = new CastFrustum(); (own._frustum as CastFrustum).aim(cam, DIR.setFromMatrixPosition(light.target.matrixWorld).sub(TIP.setFromMatrixPosition(light.matrixWorld)).normalize());
      s.updateMatrices(light); for (const o of scene.children) { (o as Partial<Gatherer>).gather?.(gl, s.camera, own._frustum); early(o, scene, cam, s.camera); for (const c of o.children) early(c, scene, cam, s.camera); }
    }
    render.call(this, lights, scene, cam); for (const o of scene.children) (o as Partial<Gatherer>).scatter?.();
  };
}
