/**
 * Gewicht über jeder Bewegung: Der Körper hat Masse und folgt seiner Geschwindigkeit mit Verzug. Anlaufen legt ihn nach vorn, Bremsen zurück, Kurven hinein; beim Drehen führt der Kopf, dann kommt die Brust, zuletzt die Hüfte.
 * Dazu Treffer aus ihrer Richtung, Nachfedern nach schweren Schlägen, Atem, Wippen im Kampf und Erschöpfung.
 */
import { angleDiff, clamp, wrapAngle } from '../../../core/math';
import { C, type Pose } from './pose';
import { Spring, cos, decay, sin } from './motion';

/** Eigenheiten eines Körpers, siehe `BODY` in gaits.ts */
export interface BodyTraits { /** Trägheit: 1 = Held, mehr = schwerer */ mass: number; /** Neigung beim Anlaufen, Bremsen und in Kurven */ lean: number; /** Tiefe des Atems */ breath: number; /** Wippen in Kampfbereitschaft */ bounce: number; /** Schwanken im Stand */ sway: number }
export const BODY: BodyTraits = { mass: 1, lean: 1, breath: 1, bounce: 1, sway: 1 };

export class BodyDynamics {
  /** Geschwindigkeit in Weltrichtung (Modellmaßstab), ihr träger Schatten und die Eile dazwischen im Figurenraum */ vx = 0; vz = 0; private sx = new Spring(); private sz = new Spring(); fx = 0; fz = 0;
  private leanX = new Spring(); private leanZ = new Spring();
  /** Um so viel steht der Leib noch hinter der Blickrichtung (rad) */ lag = 0; private lagV = 0; /** So weit eilen Brust und Kopf der Hüfte voraus (rad), weich angefahren */ lead = 0; private ahead = new Spring(); /** Zusatzdrehung: Rückwärtssprünge behalten die alte Richtung */ hold = 0;
  /** Ausweichen vorbei: Der Leib dreht sich gelassen in die neue Richtung */ free() { this.hold = 0; this.easy = 0.45; } private easy = 0;
  private hitX = new Spring(); private hitZ = new Spring(); private hipX = new Spring(); private hipZ = new Spring(); private sink = new Spring(); private twist = new Spring(); private roll = new Spring(); private press = new Spring(); /** Stoßfedern schwingen noch */ private struck = false;
  /** Kampfbereitschaft 0..1, Erschöpfung 0..1 */ alert = 0; tired = 0; private t = Math.random() * 50; private life = 1;
  /** 1/√Masse */ private slow: number;
  constructor(readonly traits: BodyTraits) { this.slow = 1 / Math.sqrt(traits.mass); }
  reset() { for (const s of [this.ahead, this.sx, this.sz, this.leanX, this.leanZ, this.hitX, this.hitZ, this.hipX, this.hipZ, this.sink, this.twist, this.roll, this.press]) s.set(0); this.vx = this.vz = this.lag = this.lagV = this.hold = 0; }
  /** `wx`, `wz`: Weltgeschwindigkeit, `turn`: Drehung der Figur seit dem letzten Bild, `quick`: so viele Sekunden bleiben, bis der Leib genau stehen muss */
  move(wx: number, wz: number, yaw: number, turn: number, dt: number, quick: number) {
    this.vx = wx; this.vz = wz; const m = this.slow, y = 15 * m; this.sx.step(wx, y, 1, dt); this.sz.step(wz, y, 1, dt);
    // Drehen: Der Leib holt die Figur kritisch gedämpft ein
    this.easy = Math.max(0, this.easy - dt); const w = Math.max((26 - 22 * this.easy) * m, quick > 0 ? 5.5 / quick : 0), e = decay(w * dt); const a = wrapAngle(this.lag - turn - this.hold); const j = this.lagV + w * a; this.lag = (a + j * dt) * e + this.hold; this.lagV = (this.lagV - w * j * dt) * e;
    const h = yaw + this.lag, c = cos(h), s = sin(h), lx = clamp(wx - this.sx.x, -9, 9), lz = clamp(wz - this.sz.x, -9, 9); this.fx = this.leanX.step(lx * c - lz * s, y, 0.68, dt); this.fz = this.leanZ.step(lx * s + lz * c, y, 0.68, dt);
  }
  /** Stoß aus Weltrichtung `dir` (dorthin wird geworfen), `power` 0..1,5 */
  hit(yaw: number, dir: number, power: number) { const d = angleDiff(yaw + this.lag, dir), z = cos(d), x = sin(d), k = power / Math.sqrt(this.traits.mass); this.struck = true; this.hitZ.v += z * 9 * k; this.hitX.v += x * 9 * k; this.hipZ.v += z * 1.5 * k; this.hipX.v += x * 1.5 * k; this.sink.v -= 0.7 * k; this.twist.v += (Math.abs(x) > 0.3 ? -x : this.t % 2 > 1 ? 0.5 : -0.5) * 5 * k; }
  /** Rückstoß des eigenen Schlags: `spin` = Drehsinn des Durchschwungs, `heft` = Wucht */
  blow(spin: number, heft: number) { this.struck = true; this.twist.v += spin * 2.2 * heft; this.sink.v -= 0.7 * heft; this.hitZ.v += 1.3 * heft; this.roll.v -= spin * 1.1 * heft; }
  /** Schlag in die Deckung: Schild oder Klinge werden an den Leib gedrückt, der Stand gibt nach und stemmt sich zurück */
  brace(k: number) { this.struck = true; this.press.v += 4.2 * k; this.hipZ.v -= 1.7 * k; this.sink.v -= 1.1 * k; this.hitZ.v -= 1.6 * k; this.twist.v += (this.t % 2 > 1 ? 1.1 : -1.1) * k; }
  /** Aufkommen nach Sprung oder Sturz */ land(k: number) { this.struck = true; this.sink.v -= 1.6 * k; this.hitZ.v += 1.2 * k; }
  /** Schreibt die Trägheit in die Pose. `up` = Anteil des Oberkörpers, `plant` = wie fest die Figur steht. */
  apply(P: Pose, dt: number, up: number, grounded: number) {
    const { traits: T } = this, l = T.lean * grounded, fz = this.fz * l, fx = this.fx * l, brake = Math.max(0, -this.fz) * l;
    P[C.hip + 2]! += clamp(fz * 0.02, -0.11, 0.13); P[C.hip]! += clamp(fx * 0.017, -0.1, 0.1); P[C.hip + 1]! -= Math.min(0.16, brake * 0.017 + Math.sqrt(fx * fx + (fz > 0 ? fz * fz : 0)) * 0.009);
    P[C.hipR]! += clamp(fz * 0.042, -0.26, 0.3); P[C.hipR + 2]! -= clamp(fx * 0.042, -0.26, 0.26); P[C.spine]! += up * clamp(fz * 0.034, -0.2, 0.2); P[C.spine + 2]! -= up * clamp(fx * 0.012, -0.08, 0.08); P[C.chest]! += up * clamp(fz * 0.024, -0.14, 0.14);
    P[C.head]! -= up * clamp(fz * 0.062, -0.3, 0.38); P[C.head + 2]! += up * clamp(fx * 0.036, -0.2, 0.2); P[C.L]! += up * Math.min(0.12, brake * 0.02); P[C.R]! -= up * Math.min(0.1, brake * 0.016); P[C.L + 1]! += up * Math.min(0.14, brake * 0.024);
    // Drehfolge: Hüfte zuletzt, Brust früher, Kopf zuerst
    const lag = (this.lead = this.ahead.step(clamp(this.lag - this.hold, -1.5, 1.5), 40, 1, dt)); P[C.hipR + 1]! += this.lag; P[C.spine + 1]! -= lag * 0.12; P[C.chest + 1]! -= lag * 0.2; P[C.head + 1]! -= clamp(lag * 0.62, -0.8, 0.8); P[C.hipR + 2]! += clamp(this.lagV * 0.006, -0.06, 0.06);
    if (!this.struck) return; const m = this.slow, hz = this.hitZ.step(0, 20 * m, 0.42, dt), hx = this.hitX.step(0, 20 * m, 0.42, dt), pz = this.hipZ.step(0, 9.5 * m, 0.72, dt), px = this.hipX.step(0, 9.5 * m, 0.72, dt), sk = this.sink.step(0, 13 * m, 0.6, dt), tw = this.twist.step(0, 15 * m, 0.42, dt), ro = this.roll.step(0, 12 * m, 0.4, dt), pr = this.press.step(0, 17 * m, 0.55, dt);
    if (pr) { P[C.L + 2]! -= pr; P[C.R + 2]! -= pr * 0.7; P[C.L + 1]! += pr * 0.35; P[C.R + 1]! += pr * 0.25; P[C.head]! += pr * 0.5; }
    this.shake(P, hz, hx, pz, px, sk, tw, ro); if (!(hz || hx || pz || px || sk || tw || ro || pr)) this.struck = false;
  }
  /** Treffer und Rückstoß in die Pose */
  private shake(P: Pose, hz: number, hx: number, pz: number, px: number, sk: number, tw: number, ro: number) {
    P[C.chest]! += hz; P[C.spine]! += hz * 0.6; P[C.head]! -= hz * 0.55 - pz * 2; P[C.chest + 2]! -= hx * 0.8; P[C.spine + 2]! -= hx * 0.5; P[C.head + 2]! += hx * 0.4; P[C.hip]! += px; P[C.hip + 2]! += pz; P[C.hip + 1]! += clamp(sk, -0.2, 0.06) - Math.min(0.08, Math.abs(px) + Math.abs(pz)) * 0.5; P[C.hipR + 2]! -= px * 0.8; P[C.hipR]! += pz * 0.5;
    P[C.chest + 1]! += tw; P[C.spine + 1]! += tw * 0.6; P[C.head + 1]! -= tw * 0.9; P[C.chest + 2]! += ro; P[C.spine + 2]! += ro * 0.6; const fling = Math.min(0.3, Math.sqrt(hx * hx + hz * hz) * 0.9); P[C.R]! -= fling * 0.7; P[C.R + 1]! += fling * 0.5; P[C.L]! += fling * 0.7; P[C.L + 1]! += fling * 0.6;
  }
  /** Atem, Gewichtsverlagerung, Wippen und Müdigkeit. `rest` = steht ohne laufende Bewegung 0..1, `size` = Größe der Figur */
  breathe(P: Pose, dt: number, rest: number, still: number, size: number, dead = false) {
    const { traits: T, tired, alert } = this, q = 1 / Math.sqrt(Math.max(1, size)); this.t += dt * (1 + tired * 0.9 + alert * 0.25); const t = this.t * q, s = sin(t * 1.9), c = cos(t * 1.9), air = s + 0.22 * (2 * s * c * 0.62161 - (2 * c * c - 1) * 0.783327), after = s * 0.696707 - c * 0.717356, k = (0.034 + 0.03 * tired) * T.breath * (0.45 + 0.55 * still) * (this.life += ((dead ? 0 : 1) - this.life) * (1 - decay(12 * dt)));
    // Einatmen hebt Brust und Schultern, Ausatmen lässt sie sinken; Arme und Kopf kommen etwas später
    P[C.chest]! += -0.014 * this.life - k * air; P[C.spine]! += k * 0.5 * air; P[C.head]! += k * 0.45 * after; P[C.R + 1]! += rest * k * 0.95 * after; P[C.L + 1]! += rest * k * 1.05 * after; P[C.L]! += rest * k * 0.5 * after; P[C.R]! -= rest * k * 0.4 * after;
    if (rest * still > 0.004) {
      // Gewicht wandert in unregelmäßigen Abständen von Bein zu Bein, statt zu pendeln
      const a = sin(t * 0.43) + 0.5 * sin(t * 0.97 + 1.3), w = (a / (0.45 + Math.abs(a))) * T.sway * still * rest * (1 - 0.6 * alert); P[C.hip]! += w * 0.072; P[C.hip + 1]! -= rest * still * (0.008 * (1 + air) + Math.abs(w) * 0.012); P[C.hipR + 2]! += w * 0.075; P[C.hipR + 1]! += w * 0.07; P[C.spine + 2]! -= w * 0.075; P[C.chest + 2]! -= w * 0.045; P[C.chest + 1]! -= w * 0.075; P[C.R + 2]! += w * 0.02; P[C.head + 2]! += w * 0.03;
      const lk = sin(t * 0.31) + sin(t * 0.71 + 2) * 0.8; P[C.head + 1]! += rest * still * (1 - alert * 0.8) * (lk / (0.6 + Math.abs(lk))) * 0.24;
      // Kampfbereit: tiefer, auf den Ballen, kurzes ungleichmäßiges Wippen
      const b = alert * T.bounce * rest * still; if (b > 0.004) { const r = t * 5.6, a1 = 0.5 + 0.5 * sin(r), hop = a1 * (0.4 + 0.6 * a1) - 0.4; P[C.hip + 1]! += b * (-0.03 + 0.017 * hop); P[C.hip]! += b * 0.016 * sin(r * 0.5); P[C.hipR]! += b * 0.035; P[C.chest]! += b * (0.03 - 0.016 * hop); P[C.head]! -= b * 0.05; P[C.hip + 2]! += b * 0.02 * sin(r * 0.5 + 0.9); P[C.R + 1]! += b * (0.05 + 0.018 * sin(r - 0.7)); P[C.L + 1]! += b * (0.04 + 0.016 * sin(r - 0.9)); P[C.R + 2]! += b * 0.03; P[C.L + 2]! += b * 0.03; }
    }
    if (tired > 0) { P[C.spine]! += tired * 0.11; P[C.chest]! += tired * 0.1; P[C.head]! += tired * (0.05 + 0.05 * after); P[C.hip + 1]! -= tired * 0.03; P[C.hipR + 2]! += tired * 0.05; P[C.L]! -= rest * tired * 0.14; P[C.L + 1]! += rest * tired * 0.08; P[C.R + 1]! -= rest * tired * 0.1; }
  }
  /** Stimmung nachführen */ mood(alert: number, tired: number, dt: number) { if (alert !== this.alert) { this.alert += (alert - this.alert) * (1 - decay((alert > this.alert ? 6 : 1.2) * dt)); if (Math.abs(alert - this.alert) < 0.002) this.alert = alert; } if (tired !== this.tired) this.tired += (tired - this.tired) * (1 - decay(1.5 * dt)); if (this.tired < 0.002) this.tired = 0; }
}
