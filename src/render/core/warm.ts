import * as THREE from 'three';

/**
 * Übersetzte Programme behalten. Three.js wirft ein Programm weg, sobald sein letzter Stoff freigegeben ist: Starb der letzte Geist oder erlosch die letzte
 * brennende Figur, wurde beim nächsten mitten im Kampf neu übersetzt. Darum bleibt je Programm der erste Stoff, der es nutzt, von der Freigabe ausgenommen.
 * Es gibt nur einige Dutzend verschiedene Programme, die Menge ist also begrenzt.
 */
export class ProgramKeeper {
  private held = new WeakSet<object>(); private known = -1;
  constructor(private gl: THREE.WebGLRenderer) {}
  /** Nach jedem Bild aufrufen; arbeitet nur, wenn Programme hinzukamen oder wegfielen */
  keep(scene: THREE.Object3D) { const n = this.gl.info.programs?.length ?? 0; if (n !== this.known) { this.known = n; this.scan(scene); } }
  scan(scene: THREE.Object3D) {
    const props = (this.gl as unknown as { properties: { get(m: object): { programs?: Map<string, object> } } }).properties;
    scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) { let first = false; props.get(x).programs?.forEach((p) => { if (!this.held.has(p)) { this.held.add(p); first = true; } }); if (first) x.dispose = () => {}; } });
  }
}

/** Alle Schatten teilen sich einen Stoff, und Three.js wählt dessen Fassung nur beim Wechsel der Netzart neu: Welche es ist, hinge davon ab, was gerade zuerst Schatten wirft. Beim Vorwärmen wählt darum jedes Netz seine eigene. */
const fresh: THREE.Object3D['onBeforeShadow'] = (_r, _o, _c, _s, _g, depth) => { depth.needsUpdate = true; };
/** Ein- und zweiseitiger Werfer als Vertreter für Türen, Truhen und Boden, die beim Laden noch fehlen können */
const CASTERS = [THREE.FrontSide, THREE.DoubleSide].map((side) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, fog: false, toneMapped: false })); m.castShadow = true; m.frustumCulled = false; return m; });
/**
 * Zeichnet alles einmal in einen einzigen Bildpunkt, auch Unsichtbares, Leeres und außerhalb des Bildes Liegendes. Übersetzen allein genügt nicht: Den fertigen
 * Zeichenzustand legen Treiber (Metal, D3D) erst beim ersten Zeichnen an, und auch Puffer und Texturen gehen erst dann hinüber. So geschieht das beim Laden statt im Kampf.
 */
export function warmDraw(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget | null) {
  const undo: (() => void)[] = []; for (const m of CASTERS) scene.add(m);
  scene.traverse((o) => {
    if ((o as THREE.Light).isLight) return; if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); }
    const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.castShadow) { const own = m.onBeforeShadow; m.onBeforeShadow = fresh; undo.push(() => { m.onBeforeShadow = own; }); } if (m.frustumCulled) { m.frustumCulled = false; undo.push(() => { m.frustumCulled = true; }); }
    const g = m.geometry as THREE.InstancedBufferGeometry, i = m as unknown as THREE.InstancedMesh, b = m as unknown as THREE.BatchedMesh;
    if (i.isInstancedMesh && i.count === 0 && i.instanceMatrix.count) { i.count = 1; undo.push(() => { i.count = 0; }); }
    if (g.isInstancedBufferGeometry && g.instanceCount === 0) { g.instanceCount = 1; undo.push(() => { g.instanceCount = 0; }); }
    if (g.drawRange.count === 0) { const { start } = g.drawRange; g.setDrawRange(start, 3); undo.push(() => g.setDrawRange(start, 0)); }
    if (b.isBatchedMesh && b.instanceCount && !b.getVisibleAt(0)) { b.setVisibleAt(0, true); undo.push(() => { const own = b.userData.sieve as { settle(id: number): void } | undefined; if (own) own.settle(0); else b.setVisibleAt(0, false); }); }
  });
  const old = gl.getRenderTarget(); if (target) { target.scissor.set(0, 0, 1, 1); target.scissorTest = true; }
  try { gl.shadowMap.needsUpdate = true; gl.setRenderTarget(target); gl.render(scene, cam); }
  finally { for (const f of undo.reverse()) f(); for (const m of CASTERS) scene.remove(m); if (target) { target.scissor.set(0, 0, target.width, target.height); target.scissorTest = false; } gl.setRenderTarget(old); }
}
