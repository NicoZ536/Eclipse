import * as THREE from 'three';
import type { Backdrop, GameSession, PerfInfo, RenderApi } from '../contracts/app';
import type { LevelMap, SimEvent } from '../contracts/sim';
import type { SettingsSave } from '../contracts/meta';
import { damp, lerp, lerpAngle } from '../core/math';
import { createFigure, type Figure } from './figures';
import { createEnvironment, type Environment } from './environment';
import { createFx, type Fx } from './fx';
import type { QualitySettings } from './quality';
import { qualityFor } from './quality';
import { engraveUniforms } from './style/engraving';

/** Verbindet Kamera, Umgebung, Figuren und Effekte. Eigentümer: Paket „Umgebung, Effekte & Performance“. */
class Renderer implements RenderApi {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(32, 1, 0.5, 220);
  private figs = new Map<number, Figure>(); private env: Environment | null = null; private fx: Fx; private q: QualitySettings = qualityFor('medium');
  private focus = new THREE.Vector3(); private dist = 26; private zoom = 1; yaw = Math.PI * 1.25; private ray = new THREE.Raycaster();
  perf: PerfInfo = { fps: 60, frameMs: 16, tier: 'medium', drawCalls: 0, triangles: 0, pixelRatio: 1, memoryMb: 0 };
  constructor(canvas: HTMLCanvasElement) { this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.gl.shadowMap.enabled = true; this.fx = createFx(this.scene, this.q); this.resize(); }
  setLevel(map: LevelMap | null) { this.env?.dispose(); this.env = null; for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); if (map) { this.env = createEnvironment(this.scene, map, this.q); this.focus.set(map.spawn.x, 0, map.spawn.z); } }
  setBackdrop(_b: Backdrop | null) {}
  applySettings(s: SettingsSave) { this.zoom = s.cameraZoom; this.yaw = Math.PI * 1.25 + s.cameraYaw; }
  resize() { const w = innerWidth, h = innerHeight; this.gl.setPixelRatio(Math.min(devicePixelRatio, 2) * this.q.renderScale); this.gl.setSize(w, h, false); const pr = this.gl.getPixelRatio(); engraveUniforms.uResolution.value.set(w * pr, h * pr); engraveUniforms.uLinePx.value = 4.2 * Math.max(1, pr); engraveUniforms.uOutlinePx.value = 1.3 * Math.max(1, pr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  rotateCamera(d: number) { this.yaw += d; } zoomCamera(d: number) { this.zoom = Math.min(1.4, Math.max(0.7, this.zoom + d)); }
  handle(e: SimEvent, s: GameSession) { this.fx.handle(e, s); }
  frame(s: GameSession | null, dt: number) {
    if (s) {
      const seen = new Set<number>(), al = s.alpha;
      for (const a of s.state.actors) { seen.add(a.id); let f = this.figs.get(a.id); if (!f) { f = createFigure(a, this.q); this.figs.set(a.id, f); this.scene.add(f.root); } f.root.position.set(lerp(a.px, a.x, al), a.y, lerp(a.pz, a.z, al)); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, dt, s); }
      for (const [id, f] of this.figs) if (!seen.has(id)) { this.scene.remove(f.root); f.dispose(); this.figs.delete(id); }
      const me = this.figs.get(s.localId); if (me) { this.focus.x = damp(this.focus.x, me.root.position.x, 8, dt); this.focus.z = damp(this.focus.z, me.root.position.z, 8, dt); }
      this.env?.update(dt, this.focus, s);
    }
    const d = this.dist * this.zoom, p = 0.92; this.cam.position.set(this.focus.x - Math.sin(this.yaw) * Math.cos(p) * d, Math.sin(p) * d, this.focus.z - Math.cos(this.yaw) * Math.cos(p) * d); this.cam.lookAt(this.focus.x, 0.8, this.focus.z);
    this.fx.update(dt, s, this.cam); this.gl.render(this.scene, this.cam);
    this.perf.drawCalls = this.gl.info.render.calls; this.perf.triangles = this.gl.info.render.triangles; this.perf.frameMs = lerp(this.perf.frameMs, dt * 1000, 0.05); this.perf.fps = 1000 / this.perf.frameMs;
  }
  private ndc(px: number, py: number) { return new THREE.Vector2((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1); }
  screenToGround(px: number, py: number) { this.ray.setFromCamera(this.ndc(px, py), this.cam); const o = this.ray.ray, t = -(o.origin.y - 0.9) / o.direction.y; return { x: o.origin.x + o.direction.x * t, z: o.origin.z + o.direction.z * t }; }
  worldToScreen(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; }
}
export const createRenderer = (c: HTMLCanvasElement): RenderApi => new Renderer(c);
