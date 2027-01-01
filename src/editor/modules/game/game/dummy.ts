import * as THREE from 'three';
import { presetCamera } from '../../../../pack/shape/controls';
import type { Look } from '../../../../pack/shape/game';
import { type Limb, LIMBS, type Pose, type Turn, restPose } from '../../../../pack/shape/motions';
import type { OwnPack } from '../../../../pack/view/game/pack';
import { Stage } from '../../../../pack/view/game/stage';
import { grow } from '../../../core/wheel';

/** Was die Figur dem Fenster „Bewegungen“ meldet */
export interface DummyEars { limb(l: Limb): void; /** am Glied gezogen; `done` beim Loslassen */ turn(l: Limb, to: Turn, done: boolean): void; key(e: KeyboardEvent): void }
const DEG = 180 / Math.PI, LIMB_IDS = Object.keys(LIMBS) as Limb[];
/** Drehung, die ein Glied aus der Ruhelage (hängend oder aufrecht) in diese Richtung bringt. `d` steht im Raum des Glieds. */
export function turnToward(l: Limb, d: THREE.Vector3): Turn {
  const rest = l === 'body' || l === 'head' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, -1, 0), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(rest, d.clone().normalize())); return [e.x, e.y, e.z].map((v) => Math.round(v * DEG)) as Turn;
}

/** Eine einzelne Figur zum Verstellen: Ziehen an einem Glied führt es dem Zeiger nach, Ziehen daneben dreht den Blick. */
export class Dummy {
  private canvas = document.createElement('canvas'); private stage: Stage; private shape!: ReturnType<Stage['make']>; private cam = new THREE.PerspectiveCamera(35, 1, 0.05, 200); private orbit = { yaw: 0.55, pitch: 0.18, far: 6 }; private raf = 0; private box: THREE.Box3Helper; private limb: Limb = 'armR'; private pose: Pose = restPose(); private sig = '';
  constructor(root: HTMLElement, private pack: OwnPack, look: Look, public ears: DummyEars, done: (off: () => void) => void) {
    this.canvas.style.cssText = 'display:block;width:100%;height:100%;outline:0;touch-action:none'; this.canvas.tabIndex = 0; root.append(this.canvas); this.stage = new Stage(this.canvas, pack.game, presetCamera('iso'), async (id) => { const f = this.pack.files[id]; return f ? Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0)).buffer : null; });
    const { scene } = this.stage; scene.background = new THREE.Color('#2b2a33'); const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshStandardMaterial({ color: '#3d3b47', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); scene.traverse((o) => { if (o instanceof THREE.DirectionalLight) o.position.set(4, 9, 6); }); for (const o of scene.children) if (o instanceof THREE.Mesh && o !== floor) o.visible = false;
    this.box = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#f2c766')); scene.add(this.box); this.use(pack, look); this.wire(); const loop = () => { this.raf = requestAnimationFrame(loop); this.draw(); }; this.raf = requestAnimationFrame(loop); const size = new ResizeObserver(() => this.stage.resize()); size.observe(root); done(() => { cancelAnimationFrame(this.raf); size.disconnect(); this.stage.dispose(); });
  }
  use(pack: OwnPack, look: Look) { this.pack = pack; const sig = JSON.stringify(look); if (sig === this.sig) return; this.sig = sig; if (this.shape) this.stage.scene.remove(this.shape.node); this.shape = this.stage.make(look); this.stage.scene.add(this.shape.node); this.orbit.far = Math.max(3, Math.hypot(...look.size) * 2.6); this.show(this.pose, this.limb); }
  show(pose: Pose, limb: Limb) { this.pose = pose; this.limb = limb; this.stage.strikePose(this.shape, pose); }
  /** Stelle eines Glieds im Bild, für Prüfläufe mit echter Maus */
  spot(l: Limb): { x: number; y: number } | null { const o = this.shape.parts[l]; if (!o) return null; const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(this.cam); return { x: ((c.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - c.y) / 2) * this.canvas.clientHeight }; }
  private get height() { return this.shape.look.size[1]; }
  private draw() {
    const o = this.orbit, c = this.cam, y = this.height * 0.55; c.aspect = this.stage.cam.aspect; c.position.set(Math.sin(o.yaw) * Math.cos(o.pitch) * o.far, y + Math.sin(o.pitch) * o.far, Math.cos(o.yaw) * Math.cos(o.pitch) * o.far); c.lookAt(0, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const part = this.shape.parts[this.limb]; this.box.visible = !!part; if (part) this.box.box.setFromObject(part); this.stage.gl.render(this.stage.scene, c);
  }
  private ray(e: PointerEvent) { const b = this.canvas.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam); return r; }
  private hit(e: PointerEvent): Limb | null { const h = this.ray(e).intersectObject(this.shape.node, true)[0]; for (let o: THREE.Object3D | null = h?.object ?? null; o; o = o.parent) { const l = LIMB_IDS.find((x) => this.shape.parts[x] === o && (x === 'body' || this.shape.parts.armL)); if (l) return l; } return null; }
  private aim(e: PointerEvent, l: Limb): Turn | null {
    const part = this.shape.parts[l]!, at = part.getWorldPosition(new THREE.Vector3()), p = this.ray(e).ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(this.cam.getWorldDirection(new THREE.Vector3()), at), new THREE.Vector3()); if (!p || !part.parent) return null; const d = part.parent.worldToLocal(p).sub(part.position); return d.length() < 0.02 ? null : turnToward(l, d);
  }
  private wire() {
    let held: { l: Limb | null; x: number; y: number; moved: boolean; last: Turn | null } | null = null; const { canvas } = this;
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.focus(); const l = e.button ? null : this.hit(e); if (l) this.ears.limb(l); held = { l, x: e.clientX, y: e.clientY, moved: false, last: null }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; if (!held.moved && Math.hypot(dx, dy) < 4) return; held.moved = true; if (!held.l) { this.orbit.yaw -= dx * 0.01; this.orbit.pitch = Math.max(-0.2, Math.min(1.4, this.orbit.pitch + dy * 0.008)); held.x = e.clientX; held.y = e.clientY; return; } const t = this.aim(e, held.l); if (t) { held.last = t; this.ears.turn(held.l, t, false); } });
    const end = () => { const h = held; held = null; if (h?.l && h.last) this.ears.turn(h.l, h.last, true); }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.orbit.far = Math.max(1.5, Math.min(60, this.orbit.far / grow(e, 0.001))); }, { passive: false }); canvas.addEventListener('keydown', (e) => this.ears.key(e));
  }
}
