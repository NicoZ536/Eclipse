/**
 * Gehen, Laufen und Sprinten aus der tatsächlichen Geschwindigkeit. Der Fuß trägt genau so schnell nach hinten, wie die Figur vorwärts kommt, und geht mit derselben Geschwindigkeit in den Schwung und wieder heraus:
 * Beim Abdruck und beim Aufsetzen gibt es darum keinen Knick. Das Festhalten am Boden übernimmt feet.ts.
 */
import { C, type Pose } from './pose';
import type { Feet } from './feet';
import { Spring } from './motion';
import { clamp, clamp01, damp, lerp, smoothstep } from '../../../core/math';

export interface Gait {
  /** Armschwung 0..1 */ swing: number; /** Armschwung der Waffenhand */ swingR: number; /** Vorlage im Lauf */ lean: number; /** Hüftbewegung */ sway: number; /** Schritthöhe */ lift: number; /** Schrittlänge */ stride: number; /** Wippen */ bob: number;
  /** Schlurfen: ein Bein nachziehen 0..1 */ limp: number;
  /** Wucht: Der Fuß fällt schwer, der Körper sackt nach jedem Auftritt nach 0..1 */ stomp: number; /** Lauern: tief, Kopf ruhig auf einer Höhe, lange gleitende Schritte 0..1 */ prowl: number; /** Taumeln: der Oberkörper pendelt im eigenen Takt 0..1 */ wobble: number;
  /** Beckensenkung unterwegs in Beinlängen */ crouch: number; /** Wie weit der Lauf eine geduckte Grundhaltung aufrichtet 0..1 */ rise: number; /** Schrittfolge, 1 = üblich */ cadence: number; /** Anfersen im Lauf 0..1 */ heel: number; /** Fußabstand unterwegs, + = breiter */ track: number; /** Gegendrehung der Schultern */ twist: number;
}
export const GAIT: Gait = { swing: 1, swingR: 0.6, lean: 1, sway: 1, lift: 1, stride: 1, bob: 1, limp: 0, stomp: 0, prowl: 0, wobble: 0, crouch: 0, rise: 0.55, cadence: 1, heel: 1, track: 0, twist: 1 };
const TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x);
/** Buckel über 0..1 mit Scheitel nahe `at`, Höhe 1 */
const hump = (s: number, at: number) => { const a = 1.5, b = (a * (1 - at)) / at, top = Math.pow(at, a) * Math.pow(1 - at, b); return s <= 0 || s >= 1 ? 0 : (Math.pow(s, a) * Math.pow(1 - s, b)) / top; };
/** Fußweg in Laufrichtung im Schwung: trifft Abdruck und Aufsetzen mit der Geschwindigkeit des Bodens. `L` = Weg im Stand, `m` = Bodengeschwindigkeit je Schwungphase */
const reach = (s: number, L: number, m: number) => { const s2 = s * s, s3 = s2 * s; return L * (-0.5 + 3 * s2 - 2 * s3) - m * (2 * s3 - 3 * s2 + s); };

export class Locomotion {
  phase = Math.random(); /** 0 = Gehen, 1 = Laufen */ run = 0; /** Anteil des Sprints */ dash = 0; /** Anteil der Gangart 0..1 */ w = 0; /** Gewicht der Beine im letzten Bild */ legs = 0;
  private fade = new Spring(); private pace = new Spring(); private moving = false; /** Becken zeigt zur Laufrichtung, rückwärts von ihr weg */ private hips = new Spring(); private front = new Spring(); /** Laufrichtung der letzten Zeit */ private ux = 0; private uz = 1; private astern = false; /** Phasenversatz des Oberkörpers nach einer Kehrtwende, klingt aus */ private slip = 0; /** langsam wandernder Takt, damit Taumelnde nicht wie ein Metronom pendeln */ private drift = Math.random() * 6;
  /** v: Geschwindigkeit in m/s (Modellmaßstab), lx/lz: Richtung im Raum des Leibs, wx/wz: in der Welt, upper/legs: Anteil an Oberkörper und Beinen */
  apply(P: Pose, G: Gait, feet: Feet, LL: number, v: number, lx: number, lz: number, wx: number, wz: number, dt: number, upper: number, legs: number) {
    const goal = smoothstep((v - 0.15) / 0.6), size = Math.sqrt(LL / 0.89); if (goal > 0.02 && !this.moving) { this.moving = true; if (this.w < 0.2) { this.ux = wx; this.uz = wz; } const r = feet.rear(lx, lz) === 0; this.phase = this.w < 0.2 ? (r ? 0.64 : 0.14) : this.phase; } else if (goal <= 0.02) this.moving = false;
    const w = (this.w = clamp01(this.fade.step(goal, goal > this.w ? 34 : 17, 1, dt))); this.legs = legs * w; if (w <= 0.001) return;
    const run = (this.run = clamp01(this.pace.step(smoothstep((v - 1.75 * size) / (2.3 * size)), 16, 1, dt))), dash = (this.dash = damp(this.dash, clamp01((v - 6 * size) / (1.4 * size)), 9, dt)), back = clamp01(-lz), side = Math.abs(lx);
    // Schrittlänge und Takt: erst wird der Schritt länger, dann schneller
    const most = LL * lerp(1.65, lerp(3.35, 4.3, dash), run) * G.stride * (1 - 0.3 * back) * (1 - 0.25 * side); let T = (lerp(1.02, lerp(0.62, 0.54, dash), run) * size) / G.cadence; if (v * T > most) T = most / v; T = Math.max(0.27, T); this.phase = fr(this.phase + dt / T);
    const duty = lerp(0.62, lerp(0.35, 0.25, dash), run), path = (v * T) / LL, turned = this.ux * wx + this.uz * wz; if (turned < -0.15) { const was = this.phase; this.phase = fr(duty - was + 1); this.slip = fr(this.slip + was - this.phase + 0.5) - 0.5; this.ux = wx; this.uz = wz; } else { this.ux = damp(this.ux, wx, 9, dt); this.uz = damp(this.uz, wz, 9, dt); } // Kehrt: Der Standfuß bleibt der Standfuß, nur liegt er jetzt auf der anderen Seite
    const L = path * duty, m = path * (1 - duty), k = this.legs, lame = G.limp * (1 - 0.5 * run);
    // Schlurfende treten ungleichmäßig: Das kranke Bein wird schneller entlastet
    const pR = fr(this.phase + 0.05 * lame * Math.sin(TAU * this.phase)), pL = fr(pR + 0.5 + 0.07 * lame);
    this.foot(P, C.fR, -1, pR, duty, L, m, lx, lz, k, lame, G, 0, feet); this.foot(P, C.fL, 1, pL, duty, L, m, lx, lz, k, 0, G, 1, feet); if (lame) { P[C.fR + 4]! -= k * lame * 0.45; P[C.fR]! -= k * lame * 0.04; } // das kranke Bein schleift nach außen gedreht
    this.slip *= Math.exp(-10 * dt); const mid = duty / 2, pB = pR + this.slip, c1 = Math.cos(TAU * pB), s1 = Math.cos(TAU * (pB - mid)), c2 = Math.cos(2 * TAU * (pB - lerp(0.05, mid, run))), fwd = this.front.step(clamp((lz + 0.15) * 3, -1, 1), 20, 1, dt);
    // Schwerpunkt: im Gang am höchsten über dem Standbein, im Lauf federt er dort ein und fliegt dazwischen
    const thud = G.stomp * Math.pow(Math.max(0, Math.cos(TAU * (2 * pB - 0.14))), 3), rise = (0.02 - P[C.hip + 1]!) * G.rise * run; P[C.hip + 1]! += k * (Math.max(0, rise) - lerp(0.025, 0.055, run) - G.crouch - 0.09 * G.prowl - (lerp(0.02, lerp(0.048, 0.034, dash), run) * c2 * G.bob) * (1 - 0.75 * G.prowl) - 0.045 * thud - lame * 0.085 * Math.max(0, s1));
    P[C.hip]! += k * (-lerp(0.036, 0.014, run) * s1 * G.sway - lame * 0.05 * Math.max(0, s1)); P[C.hip + 2]! += k * 0.02 * Math.cos(2 * TAU * (pB - mid - 0.1)) * lz;
    // Becken dreht mit dem Schwungbein nach vorn und sinkt auf dessen Seite; Brust und Arme halten dagegen, der Kopf bleibt ruhig
    let to = Math.atan2(lx, lz); if (Math.abs(to) > (this.astern ? 1.35 : 1.8)) { to -= Math.sign(to) * Math.PI; this.astern = true; } else this.astern = false; const dir = this.hips.step(clamp(to, -0.95, 0.95) * 0.8, 15, 1, dt);
    const hy = lerp(0.17, lerp(0.2, 0.27, dash), run) * G.sway * c1 * fwd, hr = -lerp(0.05, 0.06, run) * G.sway * s1 - lame * 0.09 * Math.max(0, s1), late = Math.cos(TAU * (pB - 0.045)), cy = lerp(0.17, lerp(0.26, 0.34, dash), run) * late * fwd * lerp(0.5, 1, Math.max(G.swing, G.swingR)) * G.twist;
    P[C.hipR + 1]! += k * (hy + dir); P[C.hipR + 2]! += k * hr;
    const u = upper * w, lean = lerp(0.03, lerp(0.13, 0.25, dash), run) * G.lean + 0.12 * G.prowl, sway = G.wobble * Math.sin((this.drift += dt * (0.24 + Math.PI / T))), pitch = 0.03 * run * Math.cos(2 * TAU * (pB - mid - 0.06));
    P[C.hipR]! += k * (lean * 0.5 * lz + pitch * 0.5); P[C.hipR + 2]! -= k * lean * 0.5 * lx;
    P[C.spine]! += u * (lean * 0.45 * lz + pitch); P[C.spine + 1]! -= u * (hy + dir + cy) * 0.45; P[C.spine + 2]! -= u * (hr * 0.7 - 0.13 * sway); P[C.chest]! += u * (lean * 0.3 * lz + thud * 0.05); P[C.chest + 1]! -= u * (hy + dir + cy) * 0.55; P[C.chest + 2]! -= u * (hr * 0.6 - 0.12 * sway);
    P[C.head]! -= u * (lean * 0.95 * lz + pitch * 1.4 - thud * 0.09); P[C.head + 1]! += u * cy * 0.9; P[C.head + 2]! += u * (hr * 0.35 - 0.09 * sway);
    // Arme pendeln gegen die Beine, vorn hoch und nach innen, hinten tief; im Lauf sind die Ellbogen gebeugt
    const sw = lerp(0.2, lerp(0.42, 0.56, dash), run) * fwd, aR = -late, aL = late, up = run * lerp(0.2, 0.28, dash), R = u * G.swingR, Lf = u * G.swing;
    P[C.R + 2]! += R * sw * aR; P[C.R + 1]! += R * (up + (0.1 + 0.16 * run) * Math.max(0, aR) + 0.05 * run * Math.max(0, -aR)); P[C.R]! += R * 0.14 * run * Math.max(0, aR);
    P[C.L + 2]! += Lf * sw * aL; P[C.L + 1]! += Lf * (up + (0.1 + 0.16 * run) * Math.max(0, aL) + 0.05 * run * Math.max(0, -aL)); P[C.L]! -= Lf * 0.14 * run * Math.max(0, aL);
    // Was getragen wird, wippt im Takt nach
    const nod = u * (0.05 + 0.07 * run) * Math.cos(2 * TAU * (pB - lerp(0.05, mid, run) - 0.09)); P[C.dR + 1]! -= nod; P[C.R + 1]! -= nod * 0.35; P[C.L + 1]! -= nod * 0.3;
  }
  /** Ein Fuß (Kanal o, Seite sg) bei Schrittphase p */
  private foot(P: Pose, o: number, sg: number, p: number, duty: number, L: number, m: number, lx: number, lz: number, k: number, lame: number, G: Gait, i: number, feet: Feet) {
    const { run, dash } = this, off = lerp(0.6, lerp(0.95, 1.1, dash), run) * (1 - 0.6 * lame), land = lerp(-0.3, lerp(-0.12, 0.08, dash), run) * (1 - lame) * (1 - G.prowl); let along: number, y = 0, pitch: number;
    if (p < duty) { const s = p / duty; along = L * (0.5 - s); pitch = s < 0.16 ? land * (1 - smoothstep(s / 0.16)) : s > 0.52 ? smoothstep((s - 0.52) / 0.48) * off : 0; feet.planted[i] = 1; feet.swing[i] = 0; }
    else {
      const s = (p - duty) / (1 - duty), high = lerp(0.12, lerp(0.36, 0.48, dash) * G.heel, run) * G.lift * (1 - lame * 0.7), late = G.stomp * 0.12 * Math.sin(Math.PI * smoothstep((s - 0.35) / 0.65)); along = reach(s, L, m); feet.planted[i] = 0; feet.swing[i] = s;
      y = high * hump(s, lerp(0.36, 0.42, run)) + late; const e = smoothstep(s * lerp(1.25, 1.1, run)); pitch = lerp(off + 0.35 * run * hump(s, 0.3), land, e);
    }
    const flat = Math.abs(lz), away = Math.abs(lx), wide = sg * (G.track + lerp(-0.012, -0.055, run) * flat + 0.05 * away), x = along * lx + wide, z = (along - lerp(0.13, 0.17, dash) * L * run) * lz + run * 0.02 + 0.05 * lx * sg * away; pitch *= 0.45 + clamp01(lz * 1.4) * 0.55; // rückwärts und seitwärts rollt der Ballen kaum ab
    P[o] = lerp(P[o]!, x, k); P[o + 1] = lerp(P[o + 1]!, y, k); P[o + 2] = lerp(P[o + 2]!, z, k); P[o + 3] = lerp(P[o + 3]!, pitch, k); P[o + 4] = lerp(P[o + 4]!, 0, k);
  }
}
