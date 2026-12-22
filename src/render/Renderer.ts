import * as THREE from 'three';
import type { Backdrop, GameSession, PerfInfo, RenderApi } from '../contracts/app';
import type { LevelMap, SimEvent } from '../contracts/sim';
import type { SettingsSave } from '../contracts/meta';
import { lerp, lerpAngle } from '../core/math';
import { createFigure, type Figure } from './figures';
import { createEnvironment, type Environment, type EnvDeps } from './environment';
import { THEMES } from './environment/theme';
import { createFx, type Fx } from './fx';
import { createBackdrop, type BackdropScene } from './backdrop';
import { CameraRig } from './camera';
import { LightPool } from './core/lights';
import { createTextures, type BakedTextures } from './core/textures';
import { createWorldUniforms } from './core/world';
import { Post } from './post';
import { engraveUniforms } from './style/engraving';
import { deviceInfo, Governor, guessTier, pixelScale, qualityFor, type QualitySettings, type Tier } from './quality';

/** Verbindet Kamera, Umgebung, Figuren, Effekte und Nachbearbeitung. */
class Renderer implements RenderApi {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private rig = new CameraRig(); private figs = new Map<number, Figure>(); private stops = new Map<number, number>();
  private env: Environment | null = null; private map: LevelMap | null = null; private fx: Fx; private q: QualitySettings; private u = createWorldUniforms(); private tex: BakedTextures; private lights: LightPool; private post: Post | null = null; private back: BackdropScene | null = null; private backSpec: Backdrop | null = null; private gov: Governor; private device: Tier; private choice: SettingsSave['quality'] | null = null; private lastNow = 0; private lost = false; private tick = 0; private ray = new THREE.Raycaster(); private v = new THREE.Vector3();
  perf: PerfInfo = { fps: 60, frameMs: 16, tier: 'medium', drawCalls: 0, triangles: 0, pixelRatio: 1, memoryMb: 0 };
  constructor(private canvas: HTMLCanvasElement) {
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })); gl.info.autoReset = false; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NeutralToneMapping;
    this.device = guessTier(deviceInfo(gl.getContext())); this.gov = new Governor(true, this.device); this.q = qualityFor(this.device);
    // Kontextverlust (iOS bei Speicherdruck): Three.js lädt Puffer selbst neu, die GPU-gebackenen Texturen müssen wir neu erzeugen
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.tex.bake(gl); this.lost = false; this.gov.rest(3); this.resize(); });
    this.tex = createTextures(gl); this.lights = new LightPool(this.scene, this.q); this.fx = this.makeFx(); this.applyQuality(); this.resize();
  }
  get yaw() { return this.rig.yaw; }
  private get deps(): EnvDeps { return { scene: this.scene, q: this.q, u: this.u, tex: this.tex, lights: this.lights }; }
  private makeFx() { return createFx({ scene: this.scene, q: this.q, u: this.u, tex: this.tex, lights: this.lights, figure: (id) => this.figs.get(id), shake: (x, z, p) => this.rig.shake(x, z, p), kick: (d, a) => this.rig.kick(d, a), flash: (c, s, d) => this.post?.flash(c, s, d), shock: (x, z, s) => { const p = this.worldToScreen(x, 0.5, z); this.post?.shock(p.x / innerWidth, 1 - p.y / innerHeight, s); }, hitstop: (ids, t) => { for (const i of ids) this.stops.set(i, Math.max(t, this.stops.get(i) ?? 0)); }, heightAt: (x, z) => this.env?.field.heightAt(x, z) ?? 0 }); }
  private applyQuality() { this.post?.dispose(); this.post = this.q.postfx ? new Post(this.q.tier === 'high' ? 4 : 2) : null; if (this.env) this.post?.theme(this.env.theme); this.gl.shadowMap.enabled = this.q.shadows; this.u.uRimInk.value = this.q.outline === 'hull' ? 1 : 0; this.perf.tier = this.q.tier; }
  /** Stufe wechseln: Lichtvorrat, Effekte, Nachbearbeitung und Umgebung neu aufsetzen, Kameralage bleibt */
  private setTier(t: Tier) {
    if (this.q.tier === t) return; this.q = qualityFor(t); this.fx.dispose(); this.lights.configure(this.q); this.fx = this.makeFx(); this.applyQuality(); this.resize(); const m = this.map, f = this.rig.focus, x = f.x, z = f.z;
    if (m) { this.buildLevel(m); this.rig.snap(x, z); } if (this.backSpec) this.setBackdrop(this.backSpec);
  }
  setLevel(map: LevelMap | null) { if (map && this.gov.onLevel()) { this.map = null; this.setTier(this.gov.tier); } this.buildLevel(map); }
  private buildLevel(map: LevelMap | null) { this.env?.dispose(); this.env = null; this.map = map; for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); this.stops.clear(); this.fx.reset(); if (!map) return; this.env = createEnvironment(this.deps, map); this.post?.theme(this.env.theme); this.gl.toneMappingExposure = this.env.theme.exposure; this.rig.snap(map.spawn.x, map.spawn.z); this.warm(); }
  /** Shader vor dem ersten Bild übersetzen (auch unsichtbare Effektnetze) */
  private warm() { this.env?.update(0.016, this.rig.focus, null, this.rig.cam); if (this.post) this.post.warm(this.gl, this.scene, this.rig.cam); else this.gl.compile(this.scene, this.rig.cam); this.gov.rest(3); }
  setBackdrop(b: Backdrop | null) { this.back?.dispose(); this.back = null; this.backSpec = b; if (b) { this.back = createBackdrop(b, { q: this.q, u: this.u, tex: this.tex, lights: this.lights }); this.post?.theme(this.back?.theme ?? THEMES.hub); if (this.back) this.post?.warm(this.gl, this.back.scene, this.back.camera); this.gov.rest(3); } else if (this.env) this.post?.theme(this.env.theme); }
  private setZoom = 0;
  applySettings(s: SettingsSave) { if (s.cameraZoom !== this.setZoom) this.rig.zoom = this.setZoom = s.cameraZoom; /* von Hand gewählter Zoom bleibt bei anderen Änderungen */ this.rig.shakeScale = s.shake; this.rig.reduced = s.reducedMotion;
    if (s.quality !== this.choice) { this.choice = s.quality; const t = s.quality === 'auto' ? this.device : s.quality; this.gov = new Governor(s.quality === 'auto', t); this.setTier(t); this.resize(); } }
  resize() { const w = innerWidth, h = innerHeight, p = pixelScale(w, h, devicePixelRatio, this.q, this.gov.scale), r = p.ratio, c = this.post ? p.base : r; this.gov.min = p.min; if (this.gl.getPixelRatio() !== c) this.gl.setPixelRatio(c); this.gl.setSize(w, h, false); this.rig.resize(w, h); this.post?.setSize(Math.round(w * r), Math.round(h * r)); this.perf.pixelRatio = r; engraveUniforms.uResolution.value.set(w * r, h * r); engraveUniforms.uLinePx.value = Math.max(4.4, 4.6 * r); engraveUniforms.uOutlinePx.value = Math.max(1.1, 1.25 * r); }
  /** Die Stilvorgabe legt die Blickrichtung fest */ rotateCamera(_d: number) {} zoomCamera(d: number) { this.rig.zoomBy(d); }
  handle(e: SimEvent, s: GameSession) { this.fx.handle(e, s); }
  frame(s: GameSession | null, dt: number) {
    if (this.lost) return; const now = performance.now(), ms = now - this.lastNow; this.lastNow = now; const g = this.gov.frame(ms); if (g === 'tier') this.setTier(this.gov.tier); else if (g === 'scale') this.resize();
    const gl = this.gl; gl.info.reset(); this.tick++; gl.shadowMap.autoUpdate = this.q.tier === 'high' || !!this.back; if (!gl.shadowMap.autoUpdate && this.tick % 2 === 0) gl.shadowMap.needsUpdate = true; /* Mittel: Schatten mit halber Rate */ let scene = this.scene, cam: THREE.Camera = this.rig.cam, danger = 0;
    if (this.back) { this.back.update(dt, innerWidth / innerHeight); scene = this.back.scene; cam = this.back.camera; }
    else {
      if (s) { this.syncFigures(s, dt); danger = s.state.mood.danger; }
      this.rig.update(s, dt); this.env?.update(dt, this.rig.focus, s, this.rig.cam); this.fx.update(dt, s, this.rig.cam); this.lights.update(dt, this.rig.focus);
    }
    if (this.post) this.post.render(gl, scene, cam, dt, danger); else { gl.setRenderTarget(null); gl.render(scene, cam); }
    const k = this.q.tier === 'medium' ? 0.5 : 1; this.perf.drawCalls = Math.round(lerp(this.perf.drawCalls, gl.info.render.calls, k)); this.perf.triangles = Math.round(lerp(this.perf.triangles, gl.info.render.triangles, k)); if (ms < 250) this.perf.frameMs = lerp(this.perf.frameMs, ms, 0.05); this.perf.memoryMb = Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576); this.perf.fps = 1000 / this.perf.frameMs; (window as any).__renderPerf = this.perf;
  }
  private syncFigures(s: GameSession, dt: number) {
    const seen = new Set<number>(), al = s.alpha; let h2 = false;
    for (const a of s.state.actors) {
      seen.add(a.id); let f = this.figs.get(a.id); if (!f) { f = createFigure(a, this.q); this.figs.set(a.id, f); this.scene.add(f.root); }
      const st = this.stops.get(a.id) ?? 0; if (st > 0) st - dt > 0 ? this.stops.set(a.id, st - dt) : this.stops.delete(a.id);
      const x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al); f.root.position.set(x, a.y, z); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, st > 0 ? dt * 0.06 : dt, s);
      if (a.id === s.localId) this.u.uHero.value.set(x, 0, z); else if (a.kind === 'player' && !h2) { h2 = true; this.u.uHero2.value.set(x, 0, z); }
    }
    if (!h2) this.u.uHero2.value.set(1e4, 0, 1e4); for (const [id, f] of this.figs) if (!seen.has(id)) { this.scene.remove(f.root); f.dispose(); this.figs.delete(id); }
  }
  screenToGround(px: number, py: number) { this.ray.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1), this.rig.cam); const o = this.ray.ray, t = -(o.origin.y - 0.9) / o.direction.y; return { x: o.origin.x + o.direction.x * t, z: o.origin.z + o.direction.z * t }; }
  worldToScreen(x: number, y: number, z: number) { const v = this.v.set(x, y, z).project(this.rig.cam); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; }
}
export const createRenderer = (c: HTMLCanvasElement): RenderApi => new Renderer(c);
