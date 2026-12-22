import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { viewActor } from './stage';
import { clamp, damp, lerp, smoothstep } from '../core/math';

/** Verfolgerkamera nach docs/GRAFIKSTIL.md: 55° Neigung, 35° Bildwinkel, dreht sich nie; sanft, zoombar, Boss- und Koop-Rahmung, Erschütterung. */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(35, 1, 1, 160); readonly focus = new THREE.Vector3(); readonly yaw = Math.PI * 1.25; zoom = 1; shakeScale = 1; reduced = false;
  private vzoom = 1; private wide = 0; private look = new THREE.Vector2(); private v = new THREE.Vector3(); private lift = 0; private a = new THREE.Vector2(); private b = new THREE.Vector2(); private trauma = 0; private kx = 0; private kz = 0; private t = 0;
  snap(x: number, z: number) { this.focus.set(x, 0, z); this.look.set(0, 0); this.vzoom = this.zoom; this.wide = 0; this.lift = 0; this.trauma = 0; this.kx = this.kz = 0; }
  zoomBy(d: number) { this.zoom = clamp(this.zoom + d, 0.7, 1.4); }
  shake(x: number, z: number, p: number) { const d = Math.hypot(x - this.focus.x, z - this.focus.z); this.trauma = Math.min(1, this.trauma + p * clamp(1.15 - d / 24, 0, 1)); }
  kick(dir: number, a: number) { const k = a * this.shakeScale * (this.reduced ? 0.3 : 1); this.kx += Math.sin(dir) * k; this.kz += Math.cos(dir) * k; const l = Math.hypot(this.kx, this.kz); if (l > 0.7) { this.kx *= 0.7 / l; this.kz *= 0.7 / l; } }
  resize(w: number, h: number) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  private pos(a: Actor, al: number, o: THREE.Vector2) { return o.set(lerp(a.px, a.x, al), lerp(a.pz, a.z, al)); }
  /**
   * Große Bosse ganz zeigen: Ragt der Kopf unter die Bossleiste oder aus dem Bild, rückt der Ausschnitt nach und nach zum Boss und etwas heraus,
   * solange der Held selbst noch bequem im Bild bleibt. Regelt langsam, damit nichts pumpt.
   */
  private frameBoss(boss: Actor, me: THREE.Vector2, al: number, dt: number) {
    this.pos(boss, al, this.b); const h = clamp(boss.scale * 2.3, 2, 7), head = this.v.set(this.b.x, h, this.b.y).project(this.cam), over = Math.max(head.y - 0.6, Math.abs(head.x) - 0.82), far = this.b.distanceTo(me) > 26;
    const own = this.v.set(me.x, 0, me.y).project(this.cam), room = Math.min(own.y + 0.74, 0.86 - Math.abs(own.x)); // > 0: der Held hat noch Luft zum Rand
    const want = far ? -1 : room < 0 ? room * 4 : over > 0 ? Math.min(over * 2.5, room * 4) : over < -0.14 ? over + 0.14 : 0; this.lift = clamp(this.lift + clamp(want, -0.8, 1) * dt * 1.1, 0, 1);
  }
  update(s: GameSession | null, dt: number) {
    this.t += dt; const { a, b } = this, me = s ? viewActor(s) : undefined; let wide = 0;
    if (s && me) {
      this.pos(me, s.alpha, a); let tx = a.x, tz = a.y, boss: Actor | undefined, mx = 0, mz = 0, mw = 0; const sp = me.dead || me.downed ? 0 : 0.22;
      for (const x of s.state.actors) { if (x.dead) continue; if (x.id === s.state.run.bossId) boss = x; if (x.kind !== 'player' || x.id === me.id) continue;
        this.pos(x, s.alpha, b); const d = b.distanceTo(a), w = 1 - smoothstep((d - 17) / 9); mx += (b.x - a.x) * w; mz += (b.y - a.y) * w; mw += w; wide = Math.max(wide, clamp((d - 9) / 14, 0, 1) * 0.3 * w); }
      this.look.x = damp(this.look.x, clamp(me.vx * sp, -1.6, 1.6), 2.4, dt); this.look.y = damp(this.look.y, clamp(me.vz * sp, -1.6, 1.6), 2.4, dt); tx += this.look.x; tz += this.look.y;
      // Die Gefährten (ihr Schwerpunkt, nach Nähe gewichtet) und der Boss ziehen den Ausschnitt zu sich; jenseits der Sichtweite blendet der Zug stetig aus, damit nichts springt
      const pull = (x: Actor, share: number, most: number, zoom: (d: number) => number) => { this.pos(x, s.alpha, b); const d = b.distanceTo(a), w = 1 - smoothstep((d - 17) / 9), k = (Math.min(most, d * share) * w) / Math.max(d, 0.01); tx += (b.x - a.x) * k; tz += (b.y - a.y) * k; wide = Math.max(wide, zoom(d) * w); };
      if (mw > 0) { const x = mx / mw, z = mz / mw, d = Math.hypot(x, z), k = (Math.min(5.5, d * 0.5) * Math.min(1, mw)) / Math.max(d, 0.01); tx += x * k; tz += z * k; } if (boss) { pull(boss, 0.32, 4, (d) => 0.2 + clamp((d - 8) / 16, 0, 1) * 0.14); this.frameBoss(boss, a, s.alpha, dt); const d = b.distanceTo(a), k = (this.lift * 3.4) / Math.max(d, 0.01); tx += (b.x - a.x) * k; tz += (b.y - a.y) * k; wide += this.lift * 0.54; } else this.lift = damp(this.lift, 0, 1.5, dt);
      if (!Number.isFinite(tx + tz)) { tx = Number.isFinite(this.focus.x) ? this.focus.x : 0; tz = Number.isFinite(this.focus.z) ? this.focus.z : 0; this.look.set(0, 0); } // ungültige Lage (z. B. defektes Netzpaket) darf die Kamera nicht dauerhaft verlieren
      if (!(Math.hypot(tx - this.focus.x, tz - this.focus.z) <= 25)) this.snap(tx, tz); this.focus.x = damp(this.focus.x, tx, 7, dt); this.focus.z = damp(this.focus.z, tz, 7, dt);
    }
    this.wide = damp(this.wide, wide, 1.6, dt); this.vzoom = damp(this.vzoom, this.zoom, 8, dt); this.trauma = Math.max(0, this.trauma - dt * 1.7); this.kx = damp(this.kx, 0, 11, dt); this.kz = damp(this.kz, 0, 11, dt);
    const asp = this.cam.aspect, d = 21 * this.vzoom * (1 + this.wide) * (asp < 1.25 ? Math.min(1.5, (1.25 / asp) ** 0.55) : 1), p = (55 / 180) * Math.PI, q = this.trauma ** 2 * this.shakeScale * (this.reduced ? 0.25 : 1), n = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4;
    const fx = this.focus.x + this.kx + n(47, 1) * q * 0.4, fz = this.focus.z + this.kz + n(43, 4) * q * 0.4; this.cam.position.set(fx - Math.sin(this.yaw) * Math.cos(p) * d, Math.sin(p) * d + n(51, 2) * q * 0.35, fz - Math.cos(this.yaw) * Math.cos(p) * d); this.cam.up.set(0, 1, 0); this.cam.lookAt(fx, 0.7, fz); this.cam.rotateZ(n(37, 6) * q * 0.012); this.cam.updateMatrixWorld();
  }
}
