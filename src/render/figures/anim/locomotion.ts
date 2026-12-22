/** Schreibt Gang, Lauf und Seitschritt aus der tatsächlichen Geschwindigkeit in den Posenvektor. */
import { C, type Pose } from './pose';
import { clamp, clamp01, lerp, smoothstep } from '../../../core/math';

export interface Gait {
  /** Armschwung 0..1 */ swing: number; /** Armschwung der Waffenhand */ swingR: number; /** Vorlage im Lauf */ lean: number; /** Hüftbewegung */ sway: number; /** Schritthöhe */ lift: number; /** Schrittlänge */ stride: number; /** Wippen */ bob: number;
  /** Schlurfen: ein Bein nachziehen 0..1 */ limp: number;
}
export const GAIT: Gait = { swing: 1, swingR: 0.6, lean: 1, sway: 1, lift: 1, stride: 1, bob: 1, limp: 0 };
const TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x);

/** Ein Fuß (Kanal o, Seite sg) bei Schrittphase p; lame = Bein nachziehen, k = Anteil gegenüber der laufenden Pose */
function step(P: Pose, o: number, sg: number, p: number, duty: number, stride: number, lift: number, run: number, lx: number, lz: number, k: number, lame: number) {
  let along: number, y = 0, pitch: number;
  if (p < duty) { const s = p / duty; along = stride * duty * (0.5 - s); pitch = s < 0.18 ? lerp(-0.32, 0, s / 0.18) * (1 - lame) : s > 0.6 ? smoothstep((s - 0.6) / 0.4) * lerp(0.62, 0.95, run) : 0; }
  else { const s = (p - duty) / (1 - duty), e = s * s * (3 - 2 * s); along = stride * duty * (-0.5 + e) - run * 0.1 * Math.sin(Math.PI * s); y = lift * Math.sin(Math.PI * Math.min(1, s * (1.12 - 0.1 * s))) * (1 - lame * 0.75); pitch = lerp(lerp(0.62, 0.95, run), -0.32, smoothstep(s * 1.15)); }
  const pf = clamp(lz * 1.2, -0.6, 1), x = along * lx + (Math.abs(lx) > 0.5 ? sg * 0.05 : -sg * 0.05 * run);
  P[o] = lerp(P[o]!, x, k); P[o + 1] = lerp(P[o + 1]!, Math.max(0, y), k); P[o + 2] = lerp(P[o + 2]!, along * lz + run * 0.02, k); P[o + 3] = lerp(P[o + 3]!, pitch * (0.35 + 0.65 * Math.abs(pf)), k); P[o + 4] = lerp(P[o + 4]!, 0, k);
}

export class Locomotion {
  phase = Math.random(); run = 0; w = 0;
  /** v: Geschwindigkeit in m/s (Modellmaßstab), lx/lz: Richtung im Figurensystem, turn: Drehrate */
  apply(P: Pose, G: Gait, LL: number, v: number, lx: number, lz: number, turn: number, dt: number, upper: number, legs: number) {
    const turning = v < 0.35 ? clamp01((Math.abs(turn) - 1.2) / 3) : 0, w = Math.max(smoothstep((v - 0.12) / 0.5), turning); this.w = w; if (w <= 0.001) return;
    const run = smoothstep((v - 1.7 * Math.sqrt(LL / 0.89)) / (2.6 * Math.sqrt(LL / 0.89))); this.run = run;
    const maxStride = LL * lerp(1.5, 3.3, run) * G.stride; let T = lerp(1.0, 0.6, run) * Math.sqrt(LL / 0.89); if (v * T > maxStride) T = Math.max(0.3, maxStride / v); if (turning) T = 0.6;
    this.phase = fr(this.phase + dt / T); const duty = lerp(0.62, 0.36, run), stride = Math.min(v * T, maxStride) / LL, lift = lerp(0.13, 0.3, run) * G.lift * (turning ? 0.7 : 1);
    const pR = this.phase; step(P, C.fR, -1, pR, duty, stride, lift, run, lx, lz, legs * w, G.limp); step(P, C.fL, 1, fr(pR + 0.5), duty, stride, lift, run, lx, lz, legs * w, 0);
    const c1 = Math.cos(TAU * pR), bobPh = lerp(0.08, 0.18, run), k = legs * w;
    P[C.hip + 1]! += k * (-lerp(0.02, 0.05, run) - lerp(0.018, 0.045, run) * G.bob * Math.cos(2 * TAU * (pR - bobPh)) - G.limp * 0.05 * Math.max(0, -c1)); P[C.hip]! += k * 0.022 * G.sway * -Math.sin(TAU * pR) * (1 - run * 0.5);
    // Hüfte dreht zur Laufrichtung, Brust hält dagegen
    let dir = Math.atan2(lx, lz); if (Math.abs(dir) > 1.75) dir -= Math.sign(dir) * Math.PI; dir = clamp(dir, -0.85, 0.85) * (1 - turning) * 0.75;
    const hy = 0.16 * G.sway * c1 * lerp(1, 1.35, run); P[C.hipR + 1]! += k * (hy + dir); P[C.hipR + 2]! += k * 0.06 * G.sway * Math.sin(TAU * pR);
    const lean = lerp(0.04, 0.17, run) * G.lean + clamp01((v - 6) / 3) * 0.06, u = upper * w; P[C.hipR]! += k * lean * 0.45 * lz; P[C.hipR + 2]! -= k * lean * 0.5 * lx;
    P[C.spine]! += u * lean * 0.55 * lz; P[C.spine + 1]! -= u * (hy * 0.9 + dir * 0.5); P[C.chest + 1]! -= u * (hy * 1.3 + dir * 0.5); P[C.chest]! += u * lean * 0.3 * lz; P[C.head]! -= u * lean * 0.9 * lz; P[C.head + 1]! += u * hy * 1.2; P[C.chest + 2]! += u * -0.04 * G.sway * Math.sin(TAU * pR);
    const sw = lerp(0.24, 0.5, run); P[C.R + 2]! += u * sw * G.swingR * -c1; P[C.L + 2]! += u * sw * G.swing * c1; P[C.R + 1]! += u * run * 0.22 * G.swingR; P[C.L + 1]! += u * run * 0.26 * G.swing;
  }
}
