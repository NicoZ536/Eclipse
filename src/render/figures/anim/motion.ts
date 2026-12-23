/** Bausteine für weiche Bewegung in geschlossener Form: gleiche Kurve bei jeder Bildrate, keine Zuteilungen je Bild. */
import { C, type Pose } from './pose';

/** Gedämpfte Feder auf ein bewegtes Ziel. `w` = Kreisfrequenz, `z` = Dämpfung (1 = kein Überschwingen). Zwischen zwei Bildern gilt der Mittelwert des Ziels. */
export class Spring {
  x = 0; v = 0; private was = NaN;
  step(goal: number, w: number, z: number, dt: number): number {
    const g = this.was === this.was ? (goal + this.was) / 2 : goal, y = z * w, e = Math.exp(-y * dt), a = this.x - g; this.was = goal;
    if (z >= 0.999) { const j = this.v + w * a; this.x = g + (a + j * dt) * e; this.v = (this.v - w * j * dt) * e; return this.x; }
    const d = w * Math.sqrt(1 - z * z), c = Math.cos(d * dt), s = Math.sin(d * dt) / d, k = this.v + y * a; this.x = g + e * (a * c + k * s); this.v = e * (this.v * c - (y * this.v + w * w * a) * s); return this.x;
  }
  /** springt ohne Schwung auf den Wert */ set(x: number) { this.x = x; this.v = 0; this.was = NaN; }
}

/**
 * Trägheits-Überblendung: Beim Clipwechsel gilt sofort die neue Bewegung, und der Versatz der alten Pose klingt samt ihrer Geschwindigkeit darüber aus (kritisch gedämpft).
 * Lage und Tempo bleiben stetig, es gibt also weder Ruck noch stehenden Übergang.
 */
export class Inertia {
  private x = new Float32Array(C.N); private v = new Float32Array(C.N); private y = 20; private left = 0;
  /** `prev`, `vel`: letzte gezeigte Pose und ihr Tempo je Sekunde; `next`, `nextVel`: neue Pose an derselben Stelle. `time` = bis dahin ist der Versatz praktisch weg; `dt` = Zeit seit `prev`. */
  start(prev: Pose, vel: Pose, next: Pose, nextVel: Pose, time: number, dt = 0) {
    const y = (this.y = 5.4 / Math.max(0.02, time)), top = 0.5 * y; this.left = time * 2.6;
    for (let i = 0; i < C.N; i++) { const dv = vel[i]! - nextVel[i]!; this.x[i] = prev[i]! + vel[i]! * dt - next[i]!; this.v[i] = dv > top ? top : dv < -top ? -top : dv; }
    for (let i = C.root; i < C.root + 3; i++) { const d = this.x[i]! % (Math.PI * 2); this.x[i] = d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; } // auf dem kürzesten Weg zurück
  }
  /** Diese Kanäle hält jemand anders stetig */ release(channels: readonly number[]) { for (const c of channels) this.x[c] = this.v[c] = 0; }
  /** Drückt den Rest schneller weg, damit eine Berührung genau sitzt */ hurry(time: number) { const y = 5.4 / Math.max(0.02, time); if (y > this.y) this.y = y; }
  apply(P: Pose, dt: number) {
    if (this.left <= 0) return; this.left -= dt; const { x, v, y } = this, e = Math.exp(-y * dt), last = this.left <= 0;
    for (let i = 0; i < C.N; i++) { const j = v[i]! + y * x[i]!; x[i] = last ? 0 : (x[i]! + j * dt) * e; v[i] = (v[i]! - y * j * dt) * e; P[i]! += x[i]!; }
  }
  clear() { this.left = 0; }
}
