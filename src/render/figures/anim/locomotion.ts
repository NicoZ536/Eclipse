/**
 * Gehen, Laufen und Sprinten aus der tatsächlichen Geschwindigkeit. Der Fuß trägt genau so schnell nach hinten, wie die Figur vorwärts kommt, und geht mit derselben Geschwindigkeit in den Schwung und wieder heraus:
 * Beim Abdruck und beim Aufsetzen gibt es darum keinen Knick. Das Festhalten am Boden übernimmt feet.ts.
 */
import { C, type Pose } from './pose';
import type { Feet } from './feet';
import { Spring, cos, decay, sin } from './motion';
import { clamp, clamp01, lerp, smoothstep } from '../../../core/math';

export interface Gait {
  /** Armschwung 0..1 */ swing: number; /** Armschwung der Waffenhand */ swingR: number; /** Vorlage im Lauf */ lean: number; /** Hüftbewegung */ sway: number; /** Schritthöhe */ lift: number; /** Schrittlänge */ stride: number; /** Wippen */ bob: number;
  /** Schlurfen: ein Bein nachziehen 0..1 */ limp: number;
  /** Wucht: Der Fuß fällt schwer, der Körper sackt nach jedem Auftritt nach 0..1 */ stomp: number; /** Lauern: tief, Kopf ruhig auf einer Höhe, lange gleitende Schritte 0..1 */ prowl: number; /** Taumeln: der Oberkörper pendelt im eigenen Takt 0..1 */ wobble: number;
  /** Beckensenkung unterwegs in Beinlängen */ crouch: number; /** Wie weit der Lauf eine geduckte Grundhaltung aufrichtet 0..1 */ rise: number; /** Schrittfolge, 1 = üblich */ cadence: number; /** Anfersen im Lauf 0..1 */ heel: number; /** Fußabstand unterwegs, + = breiter */ track: number; /** Gegendrehung der Schultern */ twist: number;
}
export const GAIT: Gait = { swing: 1, swingR: 0.6, lean: 1, sway: 1, lift: 1, stride: 1, bob: 1, limp: 0, stomp: 0, prowl: 0, wobble: 0, crouch: 0, rise: 0.55, cadence: 1, heel: 1, track: 0, twist: 1 };
/** Eingaben des Gangs in einem Bild, siehe `walk` */
export class Pace { LL = 1; v = 0; lx = 0; lz = 0; hx = 0; hz = 0; wx = 0; wz = 0; dt = 0; upper = 0; legs = 0; }
const TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x);
/** Buckel über 0..1 mit Scheitel bei `at`, Höhe 1; steigt und endet ohne Knick */
export const hump = (s: number, at: number) => { const t = s < at ? s / at : (1 - s) / (1 - at); return t <= 0 ? 0 : t * t * (3 - 2 * t); };
/** Fußweg in Laufrichtung im Schwung: trifft Abdruck und Aufsetzen mit der Geschwindigkeit des Bodens. `L` = Weg im Stand, `m` = Bodengeschwindigkeit je Schwungphase */
export const reach = (s: number, L: number, m: number) => { const s2 = s * s, s3 = s2 * s; return L * (-0.5 + 3 * s2 - 2 * s3) - m * (2 * s3 - 3 * s2 + s); };

const cube = (x: number) => (x > 0 ? x * x * x : 0);

export class Locomotion {
  /** Verletzt: hinkt so stark 0..1 */ hurt = 0;
  phase = Math.random(); /** 0 = Gehen, 1 = Laufen */ run = 0; /** Anteil des Sprints */ dash = 0; /** Anteil der Gangart 0..1 */ w = 0; /** Gewicht der Beine im letzten Bild */ legs = 0;
  private fade = new Spring(); private pace = new Spring(); private moving = false; /** Becken zeigt zur Laufrichtung, rückwärts von ihr weg */ private hips = new Spring(); private front = new Spring(); /** Laufrichtung der letzten Zeit */ private ux = 0; private uz = 1; private astern = false; /** Phasenversatz des Oberkörpers nach einer Kehrtwende, klingt weich aus */ private slip = new Spring(); /** langsam wandernder Takt, damit Taumelnde nicht wie ein Metronom pendeln */ private drift = Math.random() * 6;
  /** Der Gang übernimmt die Beine mitten aus einer anderen Bewegung (Ende der Rolle): Der hintere Fuß schwingt zuerst */
  enter(feet: Feet, hx: number, hz: number) { const was = this.phase; this.phase = feet.rear(hx, hz) === 0 ? 0.42 : 0.92; this.slip.x = fr(this.slip.x + was - this.phase + 0.5) - 0.5; }
  private one = new Pace();
  /** Dasselbe mit einzelnen Werten, für seltene Aufrufe (Film) */
  apply(P: Pose, G: Gait, feet: Feet, LL: number, v: number, lx: number, lz: number, hx: number, hz: number, wx: number, wz: number, dt: number, upper: number, legs: number) { Object.assign(this.one, { LL, v, lx, lz, hx, hz, wx, wz, dt, upper, legs }); this.walk(P, G, feet, this.one); }
  /** `I`: LL: Beinlänge, v: Geschwindigkeit in m/s (Modellmaßstab), lx/lz: Richtung des Körpers im Raum des Leibs, hx/hz: Richtung der Füße dort, wx/wz: in der Welt (siehe `Course`), upper/legs: Anteil an Oberkörper und Beinen */
  walk(P: Pose, G: Gait, feet: Feet, I: Pace) {
    const { LL, v, lx, lz, hx, hz, wx, wz, dt, upper, legs } = I;
    const goal = smoothstep((v - 0.15) / 0.6), size = Math.sqrt(LL / 0.89); if (goal > 0.02 && !this.moving) { this.moving = true; if (this.w < 0.2) { this.ux = wx; this.uz = wz; } const r = feet.rear(hx, hz) === 0; this.phase = this.w < 0.2 ? (r ? 0.64 : 0.14) : this.phase; } else if (goal <= 0.02) this.moving = false;
    const w = (this.w = clamp01(this.fade.step(goal, goal > this.w ? 34 : 17, 1, dt))); this.legs = legs * w; if (w <= 0.001) return;
    const near = 1 - decay(9 * dt), run = (this.run = clamp01(this.pace.step(smoothstep((v - 1.75 * size) / (2.3 * size)), 16, 1, dt))), dash = (this.dash += (clamp01((v - 6 * size) / (1.4 * size)) - this.dash) * near), back = clamp01(-lz), side = Math.abs(lx);
    // Schrittlänge und Takt: erst wird der Schritt länger, dann schneller
    const most = LL * lerp(1.65, lerp(3.35, 4.3, dash), run) * G.stride * (1 - 0.3 * back) * (1 - 0.25 * side); let T = (lerp(1.02, lerp(0.62, 0.54, dash), run) * size) / G.cadence; if (v * T > most) T = most / v; T = Math.max(0.27, T); this.phase = fr(this.phase + dt / T);
    const lame = Math.max(G.limp, this.hurt) * (1 - 0.5 * run), drag = (p: number) => (lame ? p + 0.05 * lame * sin(TAU * p) : p); // Schlurfende treten ungleichmäßig: Das kranke Bein wird schneller entlastet
    const duty = lerp(0.62, lerp(0.35, 0.25, dash), run), path = (v * T) / LL, turned = this.ux * wx + this.uz * wz; if (turned < -0.15) { const was = this.phase; this.phase = fr(duty - was + 1); this.slip.x = fr(this.slip.x + drag(was) - drag(this.phase) + 0.5) - 0.5; feet.flip = true; this.ux = wx; this.uz = wz; } else { this.ux += (wx - this.ux) * near; this.uz += (wz - this.uz) * near; } // Kehrt: Der Standfuß bleibt der Standfuß, nur liegt er jetzt auf der anderen Seite
    const L = path * duty, m = path * (1 - duty), k = this.legs;
    const pR = fr(drag(this.phase)), pL = fr(pR + 0.5 + 0.07 * lame);
    this.foot(P, C.fR, -1, pR, duty, L, m, hx, hz, lx, lz, k, lame, G, 0, feet); this.foot(P, C.fL, 1, pL, duty, L, m, hx, hz, lx, lz, k, 0, G, 1, feet); if (lame) { P[C.fR + 4]! -= k * lame * 0.45; P[C.fR]! -= k * lame * 0.04; } // das kranke Bein schleift nach außen gedreht
    const mid = duty / 2, pB = pR + this.slip.step(0, 9, 1, dt);
    // Alle Schwingungen eines Schritts aus einem Kreis: cos(a − b) = cos a · cos b + sin a · sin b, zweifacher Takt (cc, ss) ebenso
    const c1 = cos(TAU * pB), n1 = sin(TAU * pB), cc = 2 * c1 * c1 - 1, ss = 2 * n1 * c1, cm = cos(TAU * mid), sm = sin(TAU * mid), c2m = 2 * cm * cm - 1, s2m = 2 * sm * cm, t0 = 2 * TAU * lerp(0.05, mid, run), ct = cos(t0), st = sin(t0), s1 = c1 * cm + n1 * sm, mc = cc * c2m + ss * s2m, ms = ss * c2m - cc * s2m, kc = cc * ct + ss * st, ks = ss * ct - cc * st, c2 = kc, fwd = this.front.step(clamp((lz + 0.15) * 3, -1, 1), 16, 1, dt);
    // Schwerpunkt: im Gang am höchsten über dem Standbein, im Lauf federt er dort ein und fliegt dazwischen
    const thud = G.stomp && G.stomp * cube(cc * 0.637424 + ss * 0.770513), rise = (0.02 - P[C.hip + 1]!) * G.rise * run; P[C.hip + 1]! += k * (Math.max(0, rise) - lerp(0.025, 0.055, run) - G.crouch - 0.09 * G.prowl - (lerp(0.02, lerp(0.048, 0.034, dash), run) * c2 * G.bob) * (1 - 0.75 * G.prowl) - 0.045 * thud - lame * 0.085 * Math.max(0, s1));
    P[C.hip]! += k * (-lerp(0.036, 0.014, run) * s1 * G.sway - lame * 0.05 * Math.max(0, s1)); P[C.hip + 2]! += k * 0.02 * (mc * 0.309017 + ms * 0.951057) * lz;
    // Becken dreht mit dem Schwungbein nach vorn und sinkt auf dessen Seite; Brust und Arme halten dagegen, der Kopf bleibt ruhig
    let to = Math.atan2(hx, hz); if (Math.abs(to) > (this.astern ? 1.35 : 1.8)) { to -= Math.sign(to) * Math.PI; this.astern = true; } else this.astern = false; const dir = this.hips.step(clamp(to, -0.95, 0.95) * 0.8, 15, 1, dt);
    const hy = lerp(0.17, lerp(0.2, 0.27, dash), run) * G.sway * c1 * fwd, hr = -lerp(0.05, 0.06, run) * G.sway * s1 - lame * 0.09 * Math.max(0, s1), late = c1 * 0.960294 + n1 * 0.278991, cy = lerp(0.17, lerp(0.26, 0.34, dash), run) * late * fwd * lerp(0.5, 1, Math.max(G.swing, G.swingR)) * G.twist;
    P[C.hipR + 1]! += k * (hy + dir); P[C.hipR + 2]! += k * hr;
    const u = upper * w, lean = lerp(0.03, lerp(0.13, 0.25, dash), run) * G.lean + 0.12 * G.prowl, sway = G.wobble && G.wobble * sin((this.drift += dt * (0.24 + Math.PI / T))), pitch = 0.03 * run * (mc * 0.728969 + ms * 0.684547);
    P[C.hipR]! += k * (lean * 0.5 * lz + pitch * 0.5); P[C.hipR + 2]! -= k * lean * 0.5 * lx;
    P[C.spine]! += u * (lean * 0.45 * lz + pitch); P[C.spine + 1]! -= u * (hy + dir + cy) * 0.45; P[C.spine + 2]! -= u * (hr * 0.7 - 0.13 * sway); P[C.chest]! += u * (lean * 0.3 * lz + thud * 0.05); P[C.chest + 1]! -= u * (hy + dir + cy) * 0.55; P[C.chest + 2]! -= u * (hr * 0.6 - 0.12 * sway);
    P[C.head]! -= u * (lean * 0.95 * lz + pitch * 1.4 - thud * 0.09); P[C.head + 1]! += u * cy * 0.9; P[C.head + 2]! += u * (hr * 0.35 - 0.09 * sway);
    // Arme pendeln gegen die Beine, vorn hoch und nach innen, hinten tief; im Lauf sind die Ellbogen gebeugt
    const sw = lerp(0.2, lerp(0.42, 0.56, dash), run) * fwd, aR = -late, aL = late, up = run * lerp(0.2, 0.28, dash), R = u * G.swingR, Lf = u * G.swing;
    P[C.R + 2]! += R * sw * aR; P[C.R + 1]! += R * (up + (0.1 + 0.16 * run) * Math.max(0, aR) + 0.05 * run * Math.max(0, -aR)); P[C.R]! += R * 0.14 * run * Math.max(0, aR);
    P[C.L + 2]! += Lf * sw * aL; P[C.L + 1]! += Lf * (up + (0.1 + 0.16 * run) * Math.max(0, aL) + 0.05 * run * Math.max(0, -aL)); P[C.L]! -= Lf * 0.14 * run * Math.max(0, aL);
    // Was getragen wird, wippt im Takt nach
    const nod = u * (0.05 + 0.07 * run) * (kc * 0.425779 + ks * 0.904827); P[C.dR + 1]! -= nod; P[C.R + 1]! -= nod * 0.35; P[C.L + 1]! -= nod * 0.3;
  }
  /** Ein Fuß (Kanal o, Seite sg) bei Schrittphase p */
  private foot(P: Pose, o: number, sg: number, p: number, duty: number, L: number, m: number, hx: number, hz: number, lx: number, lz: number, k: number, lame: number, G: Gait, i: number, feet: Feet) {
    const { run, dash } = this, off = lerp(0.6, lerp(0.95, 1.1, dash), run) * (1 - 0.6 * lame), land = lerp(-0.3, lerp(-0.12, 0.08, dash), run) * (1 - lame) * (1 - G.prowl); let along: number, y = 0, pitch: number;
    if (p < duty) { const s = p / duty; along = L * (0.5 - s); pitch = s < 0.16 ? land * (1 - smoothstep(s / 0.16)) : s > 0.52 ? smoothstep((s - 0.52) / 0.48) * off : 0; feet.planted[i] = 1; feet.swing[i] = 0; }
    else {
      const s = (p - duty) / (1 - duty), room = 0.68 + P[C.hip + 1]!, lifted = lerp(0.12, lerp(0.36, 0.48, dash) * G.heel, run) * G.lift * (1 - lame * 0.7), high = Math.min(lifted, Math.max(0.1, room)) /* wer geduckt läuft, hebt den Fuß nicht bis an die Hüfte: Dort schlüge das Bein um */, late = G.stomp && G.stomp * 0.12 * sin(Math.PI * smoothstep((s - 0.35) / 0.65)); along = reach(s, L, m); feet.planted[i] = 0; feet.swing[i] = s;
      const q = (2 * s - 1) * (2 * s - 1); y = high * hump(s, lerp(0.36, 0.42, run)) + late + 0.038 * G.prowl * (1 - q * q); /* wer schleicht, hält den Fuß bis zuletzt frei */ const e = smoothstep(s * lerp(1.25, 1.1, run)); pitch = lerp(off + 0.35 * run * hump(s, 0.3), land, e);
    }
    const flat = Math.abs(lz), away = Math.abs(lx), wide = sg * (G.track + lerp(-0.012, -0.055, run) * flat + 0.05 * away), x = along * hx + wide, z = along * hz - lerp(0.13, 0.17, dash) * L * run * lz + run * 0.02 + 0.05 * lx * sg * away; pitch *= 0.45 + clamp01(lz * 1.4) * 0.55; // rückwärts und seitwärts rollt der Ballen kaum ab
    P[o] = lerp(P[o]!, x, k); P[o + 1] = lerp(P[o + 1]!, y, k); P[o + 2] = lerp(P[o + 2]!, z, k); P[o + 3] = lerp(P[o + 3]!, pitch, k); P[o + 4] = lerp(P[o + 4]!, 0, k);
  }
}
