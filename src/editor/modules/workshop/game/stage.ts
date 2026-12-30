/** Leere Bühne der Werkstatt: eine Hintergrundszene, die das Spiel selbst zeichnet, mit eigenem Weltmaterial. Es läuft keine Welt; ob dahinter eine Szene wartet, ist gleich. */
import * as THREE from 'three';
import { dayAt } from '../../../../pack/shape/environment';
import type { BackdropScene } from '../../../../render/backdrop';
import type { BakedTextures } from '../../../../render/core/textures';
import { createWorldUniforms, worldMaterial } from '../../../../render/core/world';
import { THEMES, type Theme } from '../../../../render/environment/theme';
import { engravedMaterial } from '../../../../render/style/engraving';
import type { RegionId } from '../../../../contracts/ids';
import type { Kit } from '../../../game/kit';

interface Host { back: BackdropScene | null; rig: { update(s: null, dt: number): void }; post?: { theme(t: Theme): void } | null; gl: THREE.WebGLRenderer; env: { theme: Theme } | null; tex: BakedTextures }
interface Held { back: BackdropScene | null; paused: boolean; free: boolean; pose: Kit['view']['pose']; near: number; opacity: string }
/** so viele Lampen kann ein Gegenstand auf der Bühne zeigen; die Zahl steht fest, sonst übersetzte die Grafikkarte bei jeder neuen Lampe */ const LAMPS = 6;

export class Stage {
  readonly scene = new THREE.Scene(); readonly world = createWorldUniforms(); readonly skip = { value: 0 }; readonly material: THREE.MeshLambertMaterial; readonly lamps: THREE.PointLight[] = [];
  private set = new THREE.Group(); private floor: THREE.Mesh; private grid: THREE.InstancedMesh; private sun = new THREE.DirectionalLight('#fff', 3); private sky = new THREE.HemisphereLight('#fff', '#888', 1); private held: Held | null = null; private last = 0; private scale = 1; theme: Theme = THEMES.woods; region: RegionId = 'woods'; hour: number | null = null;
  /** vor jedem Bild */ tick: (dt: number) => void = () => {}; /** Das Spiel hat ein anderes Bild verlangt */ closed: () => void = () => {};
  constructor(private kit: Kit) {
    const { scene, sun, world } = this, blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; world.uLightMap.value = blank; world.uDetail.value = this.host.tex.detail.texture; world.uHero.value.set(1e4, 0, 1e4); world.uFogP.value.set(900, 1000, 0, 0); world.uMood.value.w = 0.7; this.material = worldMaterial(world, this.skip, { side: THREE.DoubleSide, firm: true, dim: true });
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0006; for (let i = 0; i < LAMPS; i++) { const l = new THREE.PointLight('#fff', 0, 8, 1.6); this.lamps.push(l); scene.add(l); }
    // Hohlkehle wie im Fotostudio: Boden und Wand gehen rund ineinander über, so zieht der Tuschestil keine Kante nach
    const profile = [new THREE.Vector2(0, 0), new THREE.Vector2(7, 0), ...Array.from({ length: 10 }, (_, i) => { const a = ((i + 1) / 10) * (Math.PI / 2); return new THREE.Vector2(7 + Math.sin(a) * 7, 7 - Math.cos(a) * 7); }), new THREE.Vector2(14, 34)]; this.floor = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), engravedMaterial({ color: '#77727f', vertexColors: false, side: THREE.DoubleSide }, { space: 'world', hatch: 0.3 })); this.floor.receiveShadow = true; this.floor.renderOrder = -10; (this.floor.material as THREE.Material).depthWrite = false;
    const line = new THREE.MeshBasicMaterial({ color: '#d8cfe0', transparent: true, opacity: 0.26, depthWrite: false }), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), n = 15, m = new THREE.Matrix4(); this.grid = new THREE.InstancedMesh(plane, line, n * 2); for (let i = 0; i < n; i++) { const at = i - (n - 1) / 2, w = at === 0 ? 0.028 : 0.012; this.grid.setMatrixAt(i, m.makeScale(w, 1, n - 1).setPosition(at, 0, 0)); this.grid.setMatrixAt(n + i, m.makeScale(n - 1, 1, w).setPosition(0, 0, at)); } this.grid.position.y = 0.004; this.grid.frustumCulled = false; this.set.add(this.floor, this.grid); scene.add(sun, sun.target, this.sky, this.set); scene.background = new THREE.Color('#2a2833'); this.light('woods', null);
  }
  private get host(): Host { return this.kit.render as unknown as Host; } get open() { return !!this.held; } get lines() { return this.grid.visible; } set lines(on) { this.grid.visible = on; }
  /** Licht eines Gebiets, auf Wunsch zu einer Uhrzeit */
  light(region: RegionId, hour: number | null) {
    this.region = region; this.hour = hour; const base = THEMES[region] ?? THEMES.woods, t: Theme = (this.theme = hour === null ? base : { ...base, ...(dayAt(hour) as Partial<Theme>) }), { world: u, sun, sky } = this; sun.color.set(t.moon); sun.intensity = t.moonI; sky.color.set(t.ambSky); sky.groundColor.set(t.ambGround); sky.intensity = t.ambI * 1.12;
    u.uMoonCol.value.set(t.moon).multiplyScalar(Math.min(1, t.moonI / 3)); u.uRim.value.set(t.rim).multiplyScalar(0.55); (this.scene.background as THREE.Color).set(t.fogDeep); ((this.floor.material as THREE.MeshLambertMaterial).color as THREE.Color).set(t.fog).lerp(new THREE.Color('#8c8794'), 0.62); this.aim(); this.tone(); }
  private aim() { const el = ((this.theme.sunEl ?? 50) * Math.PI) / 180, az = ((this.theme.sunAz ?? 0) * Math.PI) / 180, k = this.scale, d = new THREE.Vector3(-Math.cos(el) * Math.cos(az) * 0.72, Math.sin(el), Math.cos(el) * (0.68 + Math.sin(az) * 0.3)).normalize(), c = this.sun.shadow.camera; this.sun.position.copy(d).multiplyScalar(12 * k); this.world.uMoon.value.copy(d); Object.assign(c, { left: -7 * k, right: 7 * k, top: 7 * k, bottom: -7 * k, near: 0.1 * k, far: 30 * k }); c.updateProjectionMatrix(); this.sun.shadow.intensity = this.theme.shade ?? 1; }
  private tone() { if (!this.held) return; this.host.post?.theme(this.theme); this.host.gl.toneMappingExposure = this.theme.exposure; }
  /** Halle und Bodenlinien wachsen mit dem Gegenstand; die Linien liegen dann 1, 2, 5 oder 10 m auseinander */
  fit(size: number): number { const step = size < 1.2 ? 0.25 : size < 6 ? 1 : size < 14 ? 2 : size < 34 ? 5 : 10; this.scale = Math.max(0.3, step); this.set.scale.setScalar(this.scale); this.aim(); return step; }
  enter() {
    if (this.held) return; const { kit, host } = this, v = kit.view, film = kit.part<{ readonly id: string | null; close(): void } | null>('cutscene'); if (film?.id) film.close(); this.held = { back: host.back, paused: kit.clock.paused, free: v.free, pose: { ...v.pose }, near: v.camera.near, opacity: kit.ui.style.opacity }; kit.clock.paused = true; kit.ui.style.opacity = '0'; host.back = this.picture; this.tone(); v.camera.near = 0.02; v.camera.updateProjectionMatrix(); v.free = true; this.last = performance.now();
  }
  leave() { const h = this.held; if (!h) return; this.held = null; const { kit, host } = this, v = kit.view; if (host.back === this.picture) { host.back = h.back; const t = h.back?.theme ?? host.env?.theme; if (t) { host.post?.theme(t); host.gl.toneMappingExposure = t.exposure; } } kit.clock.paused = h.paused; kit.ui.style.opacity = h.opacity; v.free = h.free; Object.assign(v.pose, h.pose); v.camera.near = h.near; v.camera.updateProjectionMatrix(); }
  private picture: BackdropScene = (() => { const self = this; return { scene: this.scene, get camera() { return self.kit.view.camera; }, get theme() { return self.theme; }, update(_dt: number) { const now = performance.now(), dt = Math.min(0.1, (now - self.last) / 1000); self.last = now; self.kit.view.free = true; self.world.uTime.value += dt; self.world.uFocus.value.copy(self.kit.view.camera.position); self.host.rig.update(null, 0); self.tick(dt); }, dispose() { if (self.held) { self.held.back = null; self.leave(); self.closed(); } } }; })();
}
