/** Eine Pfote am Boden: Sie steht, bis das Ziel weit genug weg ist, und setzt dann in einem Bogen um. Der ganze Leib zieht über die stehenden Pfoten hinweg. */
import * as THREE from 'three';
import { clamp01, hump, lerp } from './cats_ease';

export class Paw {
  readonly at = new THREE.Vector3(); readonly from = new THREE.Vector3(); readonly to = new THREE.Vector3();
  /** Fortschritt des Schritts, 1 = steht; Dauer, s; Hubhöhe, m */ k = 1; dur = 0.24; lift = 0.02;
  /** 0..1: Pfote hängt beim Abheben locker nach hinten; streckt sich vor dem Aufsetzen nach vorn */ bend = 0; reach = 0;
  /** 0..1: wie viel Gewicht sie trägt */ load = 1;
  aim(x: number, y: number, z: number, dur: number, lift: number) { this.from.copy(this.at); this.to.set(x, y, z); this.k = 0; this.dur = dur; this.lift = lift; }
  step(dt: number) {
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.dur); const u = this.k, e = u * u * (3 - 2 * u);
      // Erst hoch, dann vor: Der Scheitel liegt in der ersten Hälfte, danach senkt sie sich weich
      this.at.lerpVectors(this.from, this.to, lerp(e, u, 0.25)); this.at.y += this.lift * Math.sin(Math.PI * Math.pow(u, 0.72)); this.bend = hump(u / 0.72); this.reach = hump((u - 0.42) / 0.58);
    } else { const f = Math.exp(-20 * dt); this.bend *= f; this.reach *= f; }
    const want = this.k < 1 ? clamp01(this.k * 6 - 5) + clamp01(1 - this.k * 7) : 1; this.load += (want - this.load) * (1 - Math.exp(-16 * dt));
  }
  /** Der Leib hat sich um (mx, mz) bewegt und gedreht: Die Pfote bleibt, wo sie am Boden steht */
  drag(mx: number, mz: number, ct: number, st: number) { for (const p of [this.at, this.from]) { const x = p.x - mx, z = p.z - mz; p.x = x * ct - z * st; p.z = x * st + z * ct; } if (this.k >= 1) this.to.copy(this.at); }
}
