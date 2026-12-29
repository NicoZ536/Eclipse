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
/** Kappung ohne Knick: bis 60 % der Grenze unverändert, danach weich gegen sie. Ein harter Anschlag änderte das Tempo in einem Bild, sobald der Wert ihn verlässt. */
export const soft = (x: number, lo: number, hi: number) => { const h = x < 0 ? -lo : hi, a = x < 0 ? -x : x; if (a <= 0.6 * h) return x; const t = (a - 0.6 * h) / (0.4 * h), y = h * (0.6 + (0.4 * t) / (1 + t)); return x < 0 ? -y : y; };
export class Spring {
  x = 0; v = 0; private was = NaN;
  step(goal: number, w: number, z: number, dt: number): number {
    if (goal === this.was) { const d = this.x - goal; if (d < 4e-5 && d > -4e-5 && this.v < 6e-4 && this.v > -6e-4) { this.x = goal; this.v = 0; return goal; } } // ruht
    const g = this.was === this.was ? (goal + this.was) / 2 : goal, a = this.x - g, v = this.v; this.was = goal; if (w !== F[0] || z !== F[1] || dt !== F[2]) factors(w, z, dt); const e = F[3]!;
    if (z >= 0.999) { const j = v + w * a; this.x = g + (a + j * dt) * e; this.v = (v - w * j * dt) * e; return this.x; }
    const k = v + z * w * a, c = F[4]!, n = F[5]!; this.x = g + e * (a * c + k * n); this.v = e * (v * c - (z * w * v + w * w * a) * n); return this.x;
  }
  /** springt ohne Schwung auf den Wert */ set(x: number) { this.x = x; this.v = 0; this.was = NaN; }
}

/** Mehrere gedämpfte Federn auf null (Stöße): dieselbe Rechnung wie `Spring`, aber in einem Durchgang über flache Felder. Je Feder Kreisfrequenz und Dämpfung (< 1) */
export class Shocks {
  readonly x: Float64Array; readonly v: Float64Array; private f: Float64Array; private dt = NaN;
  constructor(private w: readonly number[], private z: readonly number[]) { this.x = new Float64Array(w.length); this.v = new Float64Array(w.length); this.f = new Float64Array(w.length * 5); }
  /** false, sobald alles ruht */
  step(dt: number): boolean {
    const { x, v, f, w, z } = this, n = x.length; let live = false;
    if (dt !== this.dt) { this.dt = dt; for (let i = 0, o = 0; i < n; i++, o += 5) { const wi = w[i]!, zi = z[i]!; if (i && wi === w[i - 1] && zi === z[i - 1]) { for (let k = 0; k < 5; k++) f[o + k] = f[o + k - 5]!; continue; } if (wi !== F[0] || zi !== F[1] || dt !== F[2]) factors(wi, zi, dt); f[o] = F[3]!; f[o + 1] = F[4]!; f[o + 2] = F[5]!; f[o + 3] = zi * wi; f[o + 4] = wi * wi; } }
    for (let i = 0, o = 0; i < n; i++, o += 5) { const a = x[i]!, b = v[i]!; if (a < 4e-5 && a > -4e-5 && b < 6e-4 && b > -6e-4) { x[i] = v[i] = 0; continue; } live = true; const e = f[o]!, c = f[o + 1]!, s = f[o + 2]!, zw = f[o + 3]!; x[i] = e * (a * c + (b + zw * a) * s); v[i] = e * (b * c - (zw * b + f[o + 4]! * a) * s); }
    return live;
  }
  clear() { this.x.fill(0); this.v.fill(0); }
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
  constructor(/** größtes Drehtempo (rad/s) */ private turn = TURN) {}
  private x = 0; private y = 0; private z = 0; private on = false;
  reset() { this.on = false; }
  /** `p` ist eine Einheitsrichtung und wird an Ort und Stelle begrenzt */
  step(p: { x: number; y: number; z: number }, dt: number) {
    let x = p.x, y = p.y, z = p.z;
    const most = most1(this.turn, dt), c = this.x * x + this.y * y + this.z * z;
    if (this.on && c < 1 - most * most * 0.5) { const a = Math.acos(Math.max(-1, c)); if (a > most) { // Tangente vom alten zum neuen Ziel; genau gegenüber führt der Weg oben herum
      let tx = x - this.x * c, ty = y - this.y * c, tz = z - this.z * c, n = Math.sqrt(tx * tx + ty * ty + tz * tz); if (n < 0.05) { ty += 0.1; const k = ty * this.y + tx * this.x + tz * this.z; tx -= this.x * k; ty -= this.y * k; tz -= this.z * k; n = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; }
      const cs = Math.cos(most), sn = Math.sin(most) / n; x = this.x * cs + tx * sn; y = this.y * cs + ty * sn; z = this.z * cs + tz * sn; p.x = x; p.y = y; p.z = z; } }
    this.x = x; this.y = y; this.z = z; this.on = true;
  }
}
/** Dasselbe für die ganze Lage einer Hand: Wechselt sie zwischen eigenem Griff und Waffe, läge der kürzeste Weg sonst manchmal in einem einzigen Bild andersherum */
export class Grip {
  private x = 0; private y = 0; private z = 0; private w = 1; private on = false;
  reset() { this.on = false; }
  step(q: { x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): unknown }, dt: number, /** gemächlicher (rad/s): Die Hand löst sich, greift zu oder ist leer */ pace = 0) {
    let x = q.x, y = q.y, z = q.z, w = q.w, c = this.x * x + this.y * y + this.z * z + this.w * w; if (c < 0) { c = -c; x = -x; y = -y; z = -z; w = -w; }
    const most = pace ? pace * dt : most1(TURN, dt); if (this.on && c < 1 - (most * most) / 8) { const a = 2 * Math.acos(Math.min(1, c)); if (a > most) { const k = most / a, n = 1 / Math.sin(a / 2), p = Math.sin((a / 2) * (1 - k)) * n, r = Math.sin((a / 2) * k) * n; x = this.x * p + x * r; y = this.y * p + y * r; z = this.z * p + z * r; w = this.w * p + w * r; q.set(x, y, z, w); } }
    this.x = x; this.y = y; this.z = z; this.w = w; this.on = true;
  }
}
/** größtes Drehtempo einer Waffe (rad/s) */ const TURN = 60;
/** Drehung je Bild: mindestens 0,42 bei 120 Bildern, bei noch mehr Bildern dasselbe Tempo. Im Trefferstopp steht die Zeit fast still, die Waffe muss trotzdem ankommen: Dort gilt wieder das volle Maß. */ const most1 = (turn: number, dt: number) => Math.min(3, Math.max(dt < 0.003 ? 0.42 : 0.42 * Math.min(1, dt * 120), turn * dt));
