/** Bausteine für weiche Bewegung in geschlossener Form: gleiche Kurve bei jeder Bildrate, keine Zuteilungen je Bild. */
import { C, type Pose } from './pose';

/** Sinus und Kosinus, auf 4e-7 genau: kleine Winkel als Reihe, große aus der Tabelle. Atem, Gang und Knochen brauchen je Figur und Bild rund hundert davon. */
const STEPS = 4096, TABLE = new Float64Array(STEPS + 1), PER = STEPS / (Math.PI * 2); for (let i = 0; i <= STEPS; i++) TABLE[i] = Math.sin((i / STEPS) * Math.PI * 2);
const look = (x: number): number => { const f = x * PER, i = Math.floor(f), k = i & (STEPS - 1), a = TABLE[k]!; return a + (TABLE[k + 1]! - a) * (f - i); };
export const sin = (x: number): number => { if (x < 0.8 && x > -0.8) { const q = x * x; return x * (1 - q * (0.16666667 - q * (0.0083333333 - q * 0.0001984127))); } return look(x); };
export const cos = (x: number): number => { if (x < 0.8 && x > -0.8) { const q = x * x; return 1 - q * (0.5 - q * (0.041666667 - q * (0.0013888889 - q * 0.0000248))); } return look(x + Math.PI / 2); };

/** e^-x für x ≥ 0 aus der Tabelle, auf 2e-7 genau */
const FADE = new Float64Array(4097); for (let i = 0; i <= 4096; i++) FADE[i] = Math.exp(-i / 1024);
export const decay = (x: number): number => { const f = x * 1024, i = f | 0; if (i >= 4096) return Math.exp(-x); const a = FADE[i]!; return a + (FADE[i + 1]! - a) * (f - i); };
/** Beiwerte der letzten Feder: Meist folgen mehrere mit gleicher Härte aufeinander. w, z, dt, Abklingen, Kosinus, Sinus/d */
const F = new Float64Array(6).fill(NaN);
function factors(w: number, z: number, dt: number) {
  F[0] = w; F[1] = z; F[2] = dt; F[3] = decay(z * w * dt); if (z >= 0.999) return; const d = w * Math.sqrt(1 - z * z), p = d * dt, q = p * p; if (p < 0.8) { F[4] = 1 - q * (0.5 - q * (0.041666667 - q * (0.0013888889 - q * 0.0000248))); F[5] = dt * (1 - q * (0.16666667 - q * (0.0083333333 - q * 0.0001984127))); } else { F[4] = Math.cos(p); F[5] = Math.sin(p) / d; }
}
/** Gedämpfte Feder auf ein bewegtes Ziel. `w` = Kreisfrequenz, `z` = Dämpfung (1 = kein Überschwingen). Zwischen zwei Bildern gilt der Mittelwert des Ziels. */
export class Spring {
  x = 0; v = 0; private was = NaN;
  step(goal: number, w: number, z: number, dt: number): number {
    if (goal === this.was) { const d = this.x - goal; if (d < 1e-5 && d > -1e-5 && this.v < 1e-4 && this.v > -1e-4) { this.x = goal; this.v = 0; return goal; } } // ruht
    const g = this.was === this.was ? (goal + this.was) / 2 : goal, a = this.x - g, v = this.v; this.was = goal; if (w !== F[0] || z !== F[1] || dt !== F[2]) factors(w, z, dt); const e = F[3]!;
    if (z >= 0.999) { const j = v + w * a; this.x = g + (a + j * dt) * e; this.v = (v - w * j * dt) * e; return this.x; }
    const k = v + z * w * a, c = F[4]!, n = F[5]!; this.x = g + e * (a * c + k * n); this.v = e * (v * c - (z * w * v + w * w * a) * n); return this.x;
  }
  /** springt ohne Schwung auf den Wert */ set(x: number) { this.x = x; this.v = 0; this.was = NaN; }
}

/**
 * Laufrichtung in der Welt. Bei einer Umkehr geht die Geschwindigkeit durch null, und die Richtung kippt in einem einzigen Bild. Die Füße dürfen das (der Gang spiegelt dabei seinen Takt), der Körper nicht:
 * `x`, `z` = Richtung der Füße, stets Länge 1, im Stillstand die letzte; `sx`, `sz` = Richtung des Körpers, schwenkt weich hinüber und ist im Stand kürzer.
 */
export class Course {
  x = 0; z = 1; sx = 0; sz = 0; private a = new Spring(); private b = new Spring();
  step(vx: number, vz: number, dt: number) { const v2 = vx * vx + vz * vz; if (v2 > 0.06) { const k = 1 / Math.sqrt(v2); this.x = vx * k; this.z = vz * k; } const way = 1 / Math.sqrt(v2 + 0.16); this.sx = this.a.step(vx * way, 17, 1, dt); this.sz = this.b.step(vz * way, 17, 1, dt); }
  reset() { this.a.set(0); this.b.set(0); this.sx = this.sz = 0; }
}
/**
 * Trägheits-Überblendung: Beim Clipwechsel gilt sofort die neue Bewegung, und der Versatz der alten Pose klingt samt ihrer Geschwindigkeit darüber aus (kritisch gedämpft).
 * Lage und Tempo bleiben stetig, es gibt also weder Ruck noch stehenden Übergang.
 */
export class Inertia {
  private x = new Float32Array(C.N); private v = new Float32Array(C.N); private y = 20; private left = 0;
  /** `prev`, `vel`: letzte gezeigte Pose und ihr Tempo je Sekunde; `next`, `nextVel`: neue Pose an derselben Stelle. `time` = bis dahin ist der Versatz praktisch weg; `dt` = Zeit seit `prev`. */
  start(prev: Pose, vel: Pose, next: Pose, nextVel: Pose, time: number, dt = 0) {
    const y = (this.y = 5.4 / Math.max(0.02, time)), top = 0.5 * y; this.left = time * 1.9;
    for (let i = 0; i < C.N; i++) { const dv = vel[i]! - nextVel[i]!; this.x[i] = prev[i]! + vel[i]! * dt - next[i]!; this.v[i] = dv > top ? top : dv < -top ? -top : dv; }
    for (let i = C.root; i < C.root + 3; i++) { const d = this.x[i]! % (Math.PI * 2); this.x[i] = d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; } // auf dem kürzesten Weg zurück
  }
  /** Diese Kanäle hält jemand anders stetig */ release(channels: readonly number[]) { for (const c of channels) this.x[c] = this.v[c] = 0; }
  /** Drückt den Rest schneller weg, damit eine Berührung genau sitzt */ hurry(time: number) { const y = 5.4 / Math.max(0.02, time); if (y > this.y) this.y = y; }
  apply(P: Pose, dt: number) {
    if (this.left <= 0) return; this.left -= dt; const { x, v, y } = this, e = decay(y * dt), last = this.left <= 0;
    for (let i = 0; i < C.N; i++) { const j = v[i]! + y * x[i]!; x[i] = last ? 0 : (x[i]! + j * dt) * e; v[i] = (v[i]! - y * j * dt) * e; P[i]! += x[i]!; }
  }
  clear() { this.left = 0; }
  get active() { return this.left > 0; }
}
/**
 * Richtung mit begrenztem Drehtempo. Zwei fast entgegengesetzte Richtungen laufen beim Überblenden durch null, dort schlug die Waffe sonst in einem einzigen Bild um. Gewollte Schwünge bleiben unter der Grenze und unberührt.
 */
export class Heading {
  private x = 0; private y = 0; private z = 0; private on = false;
  reset() { this.on = false; }
  /** `p` ist eine Einheitsrichtung und wird an Ort und Stelle begrenzt */
  step(p: { x: number; y: number; z: number }, dt: number) {
    let x = p.x, y = p.y, z = p.z;
    const most = Math.min(3, Math.max(0.42, TURN * dt)), c = this.x * x + this.y * y + this.z * z;
    if (this.on && c < 1 - most * most * 0.5) { const a = Math.acos(Math.max(-1, c)); if (a > most) { // Tangente vom alten zum neuen Ziel; genau gegenüber führt der Weg oben herum
      let tx = x - this.x * c, ty = y - this.y * c, tz = z - this.z * c, n = Math.sqrt(tx * tx + ty * ty + tz * tz); if (n < 0.05) { ty += 0.1; const k = ty * this.y + tx * this.x + tz * this.z; tx -= this.x * k; ty -= this.y * k; tz -= this.z * k; n = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; }
      const cs = Math.cos(most), sn = Math.sin(most) / n; x = this.x * cs + tx * sn; y = this.y * cs + ty * sn; z = this.z * cs + tz * sn; p.x = x; p.y = y; p.z = z; } }
    this.x = x; this.y = y; this.z = z; this.on = true;
  }
}
/** größtes Drehtempo einer Waffe (rad/s) */ const TURN = 60;
