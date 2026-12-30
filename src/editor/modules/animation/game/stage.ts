/** Leere Bühne für eine einzelne Figur: Sie liegt als Hintergrundszene vor der Welt, gezeichnet vom Spiel selbst, also mit demselben Material, Licht und Tuschestil. */
import * as THREE from 'three';
import type { Kit } from '../../../game/kit';
import type { BackdropScene } from '../../../../render/backdrop';
import { THEMES } from '../../../../render/environment/theme';
import { engravedMaterial } from '../../../../render/style/engraving';

interface Host { back: BackdropScene | null; rig: { update(s: null, dt: number): void; cam: THREE.PerspectiveCamera }; post?: { theme(t: unknown): void }; resize(): void; gl: THREE.WebGLRenderer; env: { theme: { exposure: number } } | null }
export class Stage {
  private scene = new THREE.Scene(); /** Boden, Wand und Licht; wächst mit der Figur */ private set = new THREE.Group(); private sun: THREE.DirectionalLight; private grid: THREE.InstancedMesh; private held: { back: BackdropScene | null; paused: boolean; free: boolean; pose: Kit['view']['pose']; near: number; hidden: string } | null = null; private drop: (() => void)[] = []; private last = 0; /** Größe des Gezeigten (m) */ size = 1.9; readonly centre = new THREE.Vector3(0, 0.95, 0);
  /** wird in jedem Bild vor dem Zeichnen gerufen */ tick: (dt: number) => void = () => {}; /** Das Spiel hat ein anderes Bild verlangt */ closed: () => void = () => {};
  constructor(private kit: Kit) {
    const s = this.scene; s.background = new THREE.Color('#2a2833'); const sun = (this.sun = new THREE.DirectionalLight('#fff1dc', 2.7)); sun.position.set(3.4, 7.5, 5.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0008; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 26 });
    // Hohlkehle wie im Fotostudio: Der Boden geht rund in die Wand über, so entsteht am Horizont keine Kante, die der Tuschestil nachziehen würde
    const profile = [new THREE.Vector2(0, 0), new THREE.Vector2(7, 0), ...Array.from({ length: 10 }, (_, i) => { const a = ((i + 1) / 10) * (Math.PI / 2); return new THREE.Vector2(7 + Math.sin(a) * 7, 7 - Math.cos(a) * 7); }), new THREE.Vector2(14, 30)], cove = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), engravedMaterial({ color: '#77727f', vertexColors: false, side: THREE.DoubleSide }, { space: 'world', hatch: 0.3 })); cove.receiveShadow = true; cove.renderOrder = -10; (cove.material as THREE.Material).depthWrite = false; // ohne Tiefe: Sonst zöge der Tuschestil die Rundung als goldene Kante nach
    const line = new THREE.MeshBasicMaterial({ color: '#d8cfe0', transparent: true, opacity: 0.3, depthWrite: false }), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), n = 15, m = new THREE.Matrix4(); this.grid = new THREE.InstancedMesh(plane, line, n * 2); for (let i = 0; i < n; i++) { const at = i - (n - 1) / 2, w = at === 0 ? 0.03 : 0.014; this.grid.setMatrixAt(i, m.makeScale(w, 1, n - 1).setPosition(at, 0, 0)); this.grid.setMatrixAt(n + i, m.makeScale(n - 1, 1, 0.014).setPosition(0, 0, at)); } this.grid.position.y = 0.004; this.grid.frustumCulled = false; this.set.add(cove, this.grid); s.add(sun, sun.target, new THREE.HemisphereLight('#c3ccec', '#5d5148', 1.55), this.set);
    this.drop.push(() => { cove.geometry.dispose(); (cove.material as THREE.Material).dispose(); this.grid.dispose(); plane.dispose(); line.dispose(); sun.dispose(); });
  }
  get open() { return !!this.held; } get host(): Host { return this.kit.render as unknown as Host; }
  add(o: THREE.Object3D) { this.scene.add(o); } remove(o: THREE.Object3D) { this.scene.remove(o); }
  /** Bodenlinien ziehen unter einer laufenden Figur weg. */ roll(m: number) { this.grid.position.z = (this.grid.position.z - m / this.set.scale.x) % 1; }
  /** Große Bosse brauchen eine größere Halle; die Bodenlinien liegen dann entsprechend weiter auseinander. */
  fit(box: THREE.Box3) { const d = box.getSize(new THREE.Vector3()), size = (this.size = Math.max(d.y, d.x * 0.8, d.z * 0.8) * 1.16); box.getCenter(this.centre); const k = Math.max(1, Math.ceil(size / 2.4)), cam = this.sun.shadow.camera; this.set.scale.setScalar(k); this.sun.position.set(3.4 * k, 7.5 * k, 5.5 * k); Object.assign(cam, { left: -7 * k, right: 7 * k, top: 7 * k, bottom: -7 * k, far: 26 * k }); cam.updateProjectionMatrix(); }
  /** Steht noch ein Film im Bild, räumt er zuerst auf. Sonst merkte sich die Bühne ihn als Hintergrund und gäbe beim Schließen ein Bild ohne Schauplatz zurück. */
  endFilm() { const film = this.kit.part<{ readonly id: string | null; close(): void } | null>('cutscene'); if (film?.id) film.close(); }
  enter() {
    if (this.held) return; this.endFilm(); const { kit, host } = this, v = kit.view, ui = kit.ui.style; this.held = { back: host.back, paused: kit.clock.paused, free: v.free, pose: { ...v.pose }, near: v.camera.near, hidden: ui.opacity }; kit.clock.paused = true; /* Deckkraft statt `visibility`: Hinweise und Vorstellungen des Spiels setzen selbst `visible` und schienen sonst durch */ ui.opacity = '0'; host.back = this.picture; host.post?.theme(THEMES.hub); host.gl.toneMappingExposure = 1; v.camera.near = 0.05; v.camera.updateProjectionMatrix(); v.free = true; this.frame(); this.last = performance.now();
  }
  /** Rückt die Figur mitten ins Bild. */
  frame(yaw = -2.45) { const v = this.kit.view, d = Math.max(1.6, (this.size * 1.2) / Math.tan((35 * Math.PI) / 360) / Math.min(1, this.kit.view.camera.aspect * 1.1) / 1.55); Object.assign(v.pose, { fov: 35, yaw, pitch: 0.16, x: 0, y: 0, z: 0 }); const f = v.forward(); v.pose.x = this.centre.x - f.x * d; v.pose.y = this.centre.y + this.size * 0.05 - f.y * d; v.pose.z = this.centre.z - f.z * d; }
  leave() { const h = this.held; if (!h) return; this.held = null; const { kit, host } = this, v = kit.view; if (host.back === this.picture) { host.back = h.back; const t = h.back?.theme ?? host.env?.theme; if (t) { host.post?.theme(t); host.gl.toneMappingExposure = (t as { exposure: number }).exposure; } } kit.clock.paused = h.paused; kit.ui.style.opacity = h.hidden; v.free = h.free; Object.assign(v.pose, h.pose); v.camera.near = h.near; v.camera.updateProjectionMatrix(); }
  private picture: BackdropScene = (() => { const self = this; return { scene: this.scene, get camera() { return self.kit.view.camera; }, theme: THEMES.hub, update(_dt: number) { const now = performance.now(), dt = Math.min(0.1, (now - self.last) / 1000); self.last = now; self.kit.view.free = true; self.host.rig.update(null, 0); self.tick(dt); }, dispose() { /* Die App wechselt das Bild: Die Bühne räumt auf, die neue Szene bleibt */ if (self.held) { self.held.back = null; self.leave(); self.closed(); } } }; })();
  dispose() { this.leave(); for (const f of this.drop) f(); this.scene.clear(); }
}
