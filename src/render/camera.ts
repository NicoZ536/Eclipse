import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { clamp, damp, lerp, lerpAngle } from '../core/math';

/** Isometrische Verfolgerkamera: sanft, dreh- und zoombar, Boss- und Koop-Rahmung, Erschütterung. */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(32, 1, 1, 160); readonly focus = new THREE.Vector3(); yaw = Math.PI * 1.25; zoom = 1; shakeScale = 1; reduced = false;
  private vyaw = this.yaw; private vzoom = 1; private wide = 0; private look = new THREE.Vector2(); private trauma = 0; private kx = 0; private kz = 0; private t = 0;
  snap(x: number, z: number) { this.focus.set(x, 0, z); this.look.set(0, 0); this.vyaw = this.yaw; this.vzoom = this.zoom; this.wide = 0; this.trauma = 0; this.kx = this.kz = 0; }
  rotate(d: number) { this.yaw += d; } zoomBy(d: number) { this.zoom = clamp(this.zoom + d, 0.7, 1.4); }
  shake(x: number, z: number, p: number) { const d = Math.hypot(x - this.focus.x, z - this.focus.z); this.trauma = Math.min(1, this.trauma + p * clamp(1.15 - d / 24, 0, 1)); }
  kick(dir: number, a: number) { const k = a * this.shakeScale * (this.reduced ? 0.3 : 1); this.kx += Math.sin(dir) * k; this.kz += Math.cos(dir) * k; const l = Math.hypot(this.kx, this.kz); if (l > 0.7) { this.kx *= 0.7 / l; this.kz *= 0.7 / l; } }
  resize(w: number, h: number) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  private pos(a: Actor, al: number, o: THREE.Vector2) { return o.set(lerp(a.px, a.x, al), lerp(a.pz, a.z, al)); }
  update(s: GameSession | null, dt: number) {
    this.t += dt; const a = new THREE.Vector2(), b = new THREE.Vector2(), me = s?.state.actors.find((x) => x.id === s.localId); let wide = 0;
    if (s && me) {
      this.pos(me, s.alpha, a); let tx = a.x, tz = a.y; const sp = me.dead || me.downed ? 0 : 0.22; this.look.x = damp(this.look.x, clamp(me.vx * sp, -1.6, 1.6), 2.4, dt); this.look.y = damp(this.look.y, clamp(me.vz * sp, -1.6, 1.6), 2.4, dt); tx += this.look.x; tz += this.look.y;
      const mate = s.state.actors.find((x) => x.kind === 'player' && x.id !== me.id && !x.dead); if (mate) { this.pos(mate, s.alpha, b); const d = b.distanceTo(a); if (d < 26) { const k = Math.min(5.5, d * 0.5) / Math.max(d, 0.01); tx += (b.x - a.x) * k; tz += (b.y - a.y) * k; wide = Math.max(wide, clamp((d - 9) / 14, 0, 1) * 0.3); } }
      const boss = s.state.run.bossId ? s.state.actors.find((x) => x.id === s.state.run.bossId && !x.dead) : undefined; if (boss) { this.pos(boss, s.alpha, b); const d = b.distanceTo(a); if (d < 24) { const k = Math.min(4, d * 0.32) / Math.max(d, 0.01); tx += (b.x - a.x) * k; tz += (b.y - a.y) * k; wide = Math.max(wide, 0.2 + clamp((d - 8) / 16, 0, 1) * 0.14); } }
      const far = Math.hypot(tx - this.focus.x, tz - this.focus.z); if (far > 25) this.snap(tx, tz); this.focus.x = damp(this.focus.x, tx, 7, dt); this.focus.z = damp(this.focus.z, tz, 7, dt);
    }
    this.wide = damp(this.wide, wide, 1.6, dt); this.vyaw = lerpAngle(this.vyaw, this.yaw, 1 - Math.exp(-10 * dt)); this.vzoom = damp(this.vzoom, this.zoom, 8, dt); this.trauma = Math.max(0, this.trauma - dt * 1.7); this.kx = damp(this.kx, 0, 11, dt); this.kz = damp(this.kz, 0, 11, dt);
    const asp = this.cam.aspect, d = 25 * this.vzoom * (1 + this.wide) * (asp < 1.25 ? Math.min(1.5, (1.25 / asp) ** 0.55) : 1), p = 0.9, q = this.trauma ** 2 * this.shakeScale * (this.reduced ? 0.25 : 1), n = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4;
    const fx = this.focus.x + this.kx + n(47, 1) * q * 0.4, fz = this.focus.z + this.kz + n(43, 4) * q * 0.4; this.cam.position.set(fx - Math.sin(this.vyaw) * Math.cos(p) * d, Math.sin(p) * d + n(51, 2) * q * 0.35, fz - Math.cos(this.vyaw) * Math.cos(p) * d); this.cam.up.set(0, 1, 0); this.cam.lookAt(fx, 0.7, fz); this.cam.rotateZ(n(37, 6) * q * 0.012); this.cam.updateMatrixWorld();
  }
}
