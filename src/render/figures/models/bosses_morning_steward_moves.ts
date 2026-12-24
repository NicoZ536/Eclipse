/**
 * Bewegungen des Haushofmeisters. Phase 1: gemessen und gerade, jede Geste ist eine Anweisung. Phase 2: weit ausholend, vornübergebeugt. Phase 3: die linke Hand liegt vor den Augen, der rechte Arm schlägt blind.
 * Die Schlüssel sind für alle Phasen gleich, damit jeder Angriff wiederzuerkennen bleibt; `stewardLife` legt die Haltung der Phase darüber.
 */
import type { V3 } from '../core/rig';
import type { ClipSet, MoveSet, StanceOverride } from '../anim/clips';
import { C, type ClipOpt, type Key, type Pose } from '../anim/pose';
import type { ExtraCtx } from '../model';
import { phases } from './bosses_b_parts';
import { gesture } from './bosses_gesture';
import { lean as W } from './enemies_c_bits';
import { ease } from './morning_kit';

const PI2 = Math.PI * 2, strike = (heft: number, o: ClipOpt = {}): ClipOpt => ({ strike: true, heft, gaze: 0.6, blend: 0.18, follow: 0.18, swing: 0.11, ...o }), hold = (dur: number, o: ClipOpt = {}): ClipOpt => ({ phased: false, dur, blend: 0.24, ...o });
export const STANCE: StanceOverride = { hip: [0, 0, 0], hipR: [0, -0.08, 0], spine: [0.02, 0.02, 0], chest: [-0.02, 0.03, 0], head: [-0.02, 0.04, 0.02], R: [-0.66, -0.4, 0.4], dR: [-0.16, 1, 0.04], L: [-0.3, -0.42, 0.46], dL: [-1, 0.1, 0.2], fR: [0, 0, -0.02], fL: [0, 0, 0.06] };
/** Leuchter waagerecht durch den Raum, beide Hände am Schaft */
const SWEEP: Key[] = [
  { u: 0.45, R: [-0.5, -0.2, 0.36], dR: [-0.7, 0.6, 0.2], two: 1, hip: [0, -0.04, -0.04], hipR: [0, -0.3, 0], spine: [0.02, -0.2, 0], chest: [0, -0.28, 0], head: [-0.05, 0.5, 0] },
  { u: 0.86, R: [-0.6, -0.12, -0.04], dR: [-0.9, 0.2, -0.4], two: 1, hip: [-0.03, -0.1, -0.1], hipR: [0, -0.52, 0], spine: [0.02, -0.34, 0.03], chest: [0.02, -0.5, 0.06], head: [-0.06, 1.05, 0], fL: [0.02, 0.06, 0.06, -0.2], fR: [-0.03, 0, -0.18] },
  { u: 1.06, R: [-0.14, -0.3, 0.84], dR: [-0.05, -0.1, 1], two: 1, hip: [0, -0.15, 0.14], hipR: [0.1, 0.14, 0], spine: [0.14, 0.06, 0], chest: [0.12, 0.06, 0], head: [-0.3, -0.1, 0], fL: [0.03, 0, 0.36], fR: [-0.04, 0, -0.26, 0.5] },
  { u: 1.4, R: [0.3, -0.24, 0.7], dR: [0.95, -0.04, 0.35], two: 0.7, hip: [0.04, -0.15, 0.14], hipR: [0.1, 0.5, 0], spine: [0.14, 0.38, 0], chest: [0.1, 0.5, -0.05], head: [-0.26, -0.85, 0], fL: [0.03, 0, 0.36], fR: [-0.04, 0, -0.28, 0.6] },
  { u: 2.2, R: [0.0, -0.4, 0.62], dR: [0.4, 0.7, 0.5], two: 0.4, hip: [0, -0.06, 0.06], hipR: [0.04, 0.16, 0], spine: [0.06, 0.14, 0], chest: [0.04, 0.16, 0], fL: [0.02, 0, 0.22], fR: [-0.02, 0, -0.14, 0.2] } ];
/** Stoß wie mit einem Degen: aufrecht, ein Arm auf dem Rücken */
const THRUST: Key[] = [
  { u: 0.45, R: [-0.3, -0.24, 0.3], dR: [0, 0.4, 0.9], L: [0.3, -0.5, -0.3], hip: [0, -0.02, -0.06], hipR: [0, -0.34, 0], spine: [0, -0.16, 0], chest: [-0.03, -0.24, 0], head: [-0.04, 0.6, 0] },
  { u: 0.86, R: [-0.46, -0.12, -0.18], dR: [0.3, 0.05, 1], L: [0.3, -0.46, -0.34], hip: [0, -0.08, -0.17], hipR: [-0.03, -0.5, 0], spine: [-0.02, -0.24, 0], chest: [-0.08, -0.34, 0], head: [-0.02, 0.95, 0], fL: [0.02, 0.07, 0.04, -0.2], fR: [-0.03, 0, -0.24] },
  { u: 1.06, R: [-0.06, -0.12, 0.98], dR: [-0.04, 0.0, 1], L: [0.34, -0.5, -0.4], hip: [0, -0.2, 0.26], hipR: [0.1, 0.24, 0], spine: [0.12, 0.12, 0], chest: [0.1, 0.16, 0], head: [-0.26, -0.44, 0], fL: [0.03, 0, 0.54], fR: [-0.04, 0, -0.34, 0.6] },
  { u: 1.45, R: [-0.04, -0.12, 0.99], dR: [-0.05, 0.0, 1], L: [0.34, -0.5, -0.42], hip: [0, -0.22, 0.3], hipR: [0.12, 0.28, 0], spine: [0.14, 0.14, 0], chest: [0.12, 0.2, 0], head: [-0.3, -0.52, 0], fL: [0.03, 0, 0.54], fR: [-0.04, 0, -0.36, 0.7] },
  { u: 2.3, R: [-0.26, -0.36, 0.56], dR: [0, 0.8, 0.5], hip: [0, -0.06, 0.08], fL: [0.02, 0, 0.26], fR: [-0.02, 0, -0.16, 0.2] } ];
/** Leuchter über den Kopf und mit der Krone voran auf den Boden */
const SLAM: Key[] = [
  { u: 0.4, R: [-0.2, -0.3, 0.56], dR: [0, 0.8, 0.5], two: 1, hip: [0, -0.1, -0.02], hipR: [0.05, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [-0.1, 0, 0] },
  { u: 0.86, R: [-0.2, 0.76, 0.12], dR: [0, 0.6, -0.8], two: 1, hip: [0, 0.03, -0.12], hipR: [-0.12, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.04, 0, 0], fR: [-0.03, 0, -0.18, 0.4], fL: [0.03, 0.08, 0.1, -0.1] },
  { u: 1.06, R: [-0.1, -0.34, 0.86], dR: [0, -0.42, 0.92], two: 1, hip: [0, -0.28, 0.16], hipR: [0.28, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.56, 0, 0], fR: [-0.05, 0, -0.32, 0.6], fL: [0.04, 0, 0.42] },
  { u: 1.5, R: [-0.1, -0.4, 0.84], dR: [0, -0.4, 0.92], two: 1, hip: [0, -0.32, 0.16], hipR: [0.32, 0, 0], spine: [0.33, 0, 0], chest: [0.26, 0, 0], head: [-0.6, 0, 0], fR: [-0.05, 0, -0.32, 0.65], fL: [0.04, 0, 0.42] },
  { u: 2.25, R: [-0.2, -0.36, 0.7], dR: [0, 0.4, 0.9], two: 0.6, hip: [0, -0.12, 0.08], hipR: [0.12, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.24, 0, 0], fL: [0.02, 0, 0.26], fR: [-0.03, 0, -0.16, 0.2] } ];
/** Schlüsselbund: reißt ihn vom Gürtel, lässt ihn einmal kreisen und schleudert ihn */
const THROW: Key[] = [
  { u: 0.24, L: [0.12, -0.92, 0.2], dL: [0.3, -0.6, 0.6], hip: [0, -0.03, 0], hipR: [0, 0.08, 0], chest: [0.04, 0.12, 0.06], head: [0.12, 0.3, 0] },
  { u: 0.55, L: [0.62, 0.2, 0.3], dL: [0.4, 0.8, 0], R: [-0.44, -0.4, 0.4], hip: [0, -0.02, -0.06], hipR: [0, 0.3, 0], spine: [0, 0.14, 0], chest: [-0.04, 0.24, 0], head: [-0.05, -0.4, 0] },
  { u: 0.86, L: [0.62, 0.52, -0.28], dL: [0.2, 0.9, -0.4], R: [-0.4, -0.38, 0.5], hip: [0, -0.06, -0.14], hipR: [-0.03, 0.46, 0], spine: [-0.03, 0.22, 0], chest: [-0.1, 0.34, 0], head: [-0.02, -0.8, 0], fL: [0.03, 0, -0.2], fR: [-0.02, 0.07, 0.08] },
  { u: 1.06, L: [0.16, 0.12, 0.96], dL: [0, 0.1, 1], R: [-0.56, -0.44, 0.1], hip: [0, -0.13, 0.18], hipR: [0.08, -0.22, 0], spine: [0.12, -0.12, 0], chest: [0.1, -0.16, 0], head: [-0.24, 0.4, 0], fR: [-0.02, 0, 0.36], fL: [0.03, 0, -0.26, 0.5] },
  { u: 1.45, L: [-0.12, -0.2, 0.92], dL: [-0.3, -0.2, 1], R: [-0.6, -0.4, 0], hip: [0, -0.15, 0.2], hipR: [0.1, -0.32, 0], spine: [0.14, -0.18, 0], chest: [0.12, -0.24, 0], head: [-0.26, 0.56, 0], fR: [-0.02, 0, 0.36], fL: [0.03, 0, -0.28, 0.6] },
  { u: 2.3, hip: [0, -0.04, 0.06], fR: [-0.01, 0, 0.16], fL: [0.01, 0, -0.1, 0.2] } ];
/** Fenster schließen: hebt den Leuchter hoch über alle, die Flammen schlagen auf, dann ein knapper Wink mit der Linken */
const UP: Key[] = [
  { u: 0.45, R: [-0.34, -0.2, 0.52], dR: [0, 0.98, 0.1], L: [0.2, -0.5, 0.5], hip: [0, -0.06, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [0.06, 0, 0] },
  { u: 0.96, R: [-0.34, 0.8, 0.3], dR: [-0.02, 1, 0.04], L: [0.5, 0.24, 0.56], dL: [0.2, 0.8, 0.5], hip: [0, 0.03, 0], hipR: [-0.02, -0.06, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0], head: [-0.3, 0, 0], fR: [0, 0, -0.02, 0.5], fL: [0, 0, 0.06, 0.4] },
  { u: 1.12, R: [-0.34, 0.84, 0.28], dR: [-0.02, 1, 0.02], L: [0.74, 0.02, 0.5], dL: [0.6, 0, 0.8], hip: [0, 0.03, 0], hipR: [-0.02, -0.06, 0], spine: [-0.07, 0, 0], chest: [-0.15, 0, 0], head: [-0.32, 0.2, 0], fR: [0, 0, -0.02, 0.5], fL: [0, 0, 0.06, 0.4] },
  { u: 2.05, R: [-0.34, 0.8, 0.3], dR: [-0.02, 1, 0.02], L: [0.8, -0.06, 0.42], dL: [0.7, -0.1, 0.7], hip: [0, 0.02, 0], spine: [-0.06, 0, 0], chest: [-0.13, 0, 0], head: [-0.28, 0.26, 0], fR: [0, 0, -0.02, 0.4], fL: [0, 0, 0.06, 0.3] } ];
/** Stößt den Schaft wie einen Zeremonienstab auf den Boden: Schatten laufen von dort aus */
const GROUND: Key[] = [
  { u: 0.5, R: [-0.3, 0.1, 0.56], dR: [0, 1, 0.04], two: 0.8, hip: [0, 0.02, -0.02], spine: [-0.03, 0, 0], chest: [-0.06, 0, 0], head: [-0.16, 0, 0], fR: [0, 0, -0.02, 0.3], fL: [0, 0, 0.06, 0.3] },
  { u: 0.9, R: [-0.28, 0.4, 0.5], dR: [0, 1, -0.02], two: 1, hip: [0, 0.03, -0.03], spine: [-0.06, 0, 0], chest: [-0.12, 0, 0], head: [-0.12, 0, 0], fR: [0, 0, -0.02, 0.5], fL: [0, 0, 0.06, 0.5] },
  { u: 1.06, R: W(0.4, -0.26, -0.46, 0.56), dR: W(0.4, 0, 1, 0.03), two: 1, hip: [0, -0.18, 0.02], hipR: [0.1, 0, 0], spine: [0.17, 0, 0], chest: [0.13, 0, 0], head: [-0.36, 0, 0], fR: [-0.04, 0, -0.14, 0.2], fL: [0.03, 0, 0.18] },
  { u: 2.05, R: W(0.44, -0.26, -0.48, 0.56), dR: W(0.44, 0, 1, 0.03), two: 1, hip: [0, -0.2, 0.02], hipR: [0.12, 0, 0], spine: [0.18, 0, 0], chest: [0.14, 0, 0], head: [-0.4, 0, 0], fR: [-0.04, 0, -0.14, 0.2], fL: [0.03, 0, 0.18] } ];
/** Diener rufen: zieht zweimal an der Klingelschnur, die nur er sieht */
const CALL: Key[] = [
  { u: 0.5, L: [0.2, 0.74, 0.42], dL: [0, 1, 0.1], hip: [0, 0.01, 0], hipR: [0, 0.06, 0], spine: [-0.03, 0, 0], chest: [-0.08, 0.06, -0.04], head: [-0.24, 0.2, 0] }, { u: 0.72, L: [0.14, 0.2, 0.48], dL: [0, 1, 0.1], hip: [0, -0.05, 0], chest: [0.04, 0.04, 0], head: [-0.06, 0.1, 0] }, { u: 0.9, L: [0.2, 0.74, 0.42], dL: [0, 1, 0.1], hip: [0, 0.01, 0], chest: [-0.08, 0.06, -0.04], head: [-0.2, 0.16, 0] },
  { u: 1.06, L: [0.12, -0.06, 0.5], dL: [0, 1, 0.1], hip: [0, -0.08, 0], spine: [0.05, 0, 0], chest: [0.06, 0.04, 0], head: [-0.04, 0, 0] }, { u: 1.45, L: [0.66, -0.1, 0.56], dL: [0.5, 0.1, 0.8], hip: [0, -0.02, 0], chest: [-0.03, 0.1, 0], head: [-0.1, 0.3, 0] }, { u: 2.1, L: [0.7, -0.14, 0.52], dL: [0.5, 0.1, 0.8], head: [-0.1, 0.34, 0] } ];
const ROAR: Key[] = [
  { u: 0.55, R: [-0.3, -0.5, 0.4], L: W(0.4, -0.04, 0.3, 0.5), dL: [-0.5, 0.8, 0], hip: [0, -0.14, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.26, 0, 0] },
  { u: 1.06, R: [-0.76, 0.1, 0.26], dR: [-0.4, 0.9, 0.1], L: [0.82, 0.24, 0.24], dL: [0.6, 0.7, 0.2], hip: [0, 0.03, 0], hipR: [-0.05, 0, 0], spine: [-0.12, 0, 0], chest: [-0.24, 0, 0], head: [-0.34, 0, 0], jaw: 1, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] },
  { u: 2.05, R: [-0.78, 0.04, 0.24], dR: [-0.44, 0.9, 0.1], L: [0.84, 0.18, 0.22], dL: [0.6, 0.7, 0.2], hip: [0, 0.02, 0], hipR: [-0.04, 0, 0], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0], jaw: 0.8, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] } ];
/** Dirigiert: der Leuchter schreibt langsame Bögen in die Luft */
const LEAD: Key[] = [{ u: 0.6, R: [-0.4, 0.1, 0.66], dR: [-0.1, 0.94, 0.3], L: [0.44, 0.1, 0.64], dL: [0.1, 0.7, 0.6], head: [-0.16, 0, 0], chest: [-0.06, 0, 0] }, { u: 2.3, R: [-0.4, 0.14, 0.66], dR: [-0.1, 0.94, 0.3], L: [0.44, 0.14, 0.64], dL: [0.1, 0.7, 0.6], head: [-0.16, 0, 0], chest: [-0.06, 0, 0] }];
const KNEE = { hip: [0, -0.5, 0] as V3, hipR: [0.1, 0, 0] as V3, fR: [-0.02, 0.02, -0.44, 1.2], fL: [0.03, 0, 0.2] };
/** Kniet: stützt sich auf den Leuchter, die freie Hand vor dem Gesicht */
const KNEEL: Key[] = [
  { u: 0.06, R: [-0.56, -0.1, 0.3], dR: [-0.3, 0.9, 0], L: W(-0.1, 0.0, 0.34, 0.46), dL: [-0.4, 0.9, 0], hip: [0, 0, -0.14], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0.04], head: [-0.2, -0.2, 0.1], fR: [-0.02, 0, -0.16, 0.2], fL: [0.02, 0, 0.08] },
  { u: 0.2, R: W(0.6, -0.3, 0.16, 0.6), dR: W(0.6, 0, 1, 0.06), L: W(0.6, 0.0, 0.3, 0.44), dL: [-0.5, 0.8, 0], ...KNEE, spine: [0.26, 0, 0.03], chest: [0.24, 0, 0.03], head: [0.1, 0.05, 0.06] },
  { u: 0.8, R: W(0.6, -0.3, 0.16, 0.6), dR: W(0.6, 0, 1, 0.06), L: W(0.6, 0.0, 0.3, 0.44), dL: [-0.5, 0.8, 0], ...KNEE, spine: [0.25, 0, -0.03], chest: [0.22, 0, -0.03], head: [0.14, -0.05, -0.05] },
  { u: 0.92, R: W(0.4, -0.32, -0.1, 0.56), dR: W(0.4, 0, 1, 0.06), hip: [0, -0.2, 0], spine: [0.14, 0, 0], chest: [0.12, 0, 0], fR: [-0.02, 0.01, -0.22, 0.5], fL: [0.02, 0, 0.14] } ];
/** Tod: Er nimmt die Hand von den Augen, sieht ins Licht, nickt und setzt sich in die Sonne */
const REST: Key[] = [
  { u: 0.12, R: [-0.4, -0.5, 0.4], dR: [-0.1, 0.96, 0.2], L: W(0.1, -0.06, 0.36, 0.46), dL: [-0.6, 0.8, 0], hip: [0, -0.04, -0.03], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [0.2, 0, 0.05] },
  { u: 0.3, R: [-0.36, -0.7, 0.3], dR: [-0.1, 0.9, 0.3], L: [0.2, -0.3, 0.56], dL: [0, 0.5, 0.8], hip: [0, -0.02, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.42, 0, 0.03] },
  { u: 0.42, L: [0.2, -0.6, 0.4], head: [-0.1, 0, 0.03] },
  { u: 0.62, R: W(0.2, -0.24, -0.6, 0.46), dR: [0.3, 0.1, 0.9], L: W(0.2, 0.24, -0.6, 0.46), dL: [-0.3, 0.1, 0.9], hip: [0, -0.86, -0.12], hipR: [-0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.3, 0, 0], fR: [-0.05, 0.02, 0.72, -0.5], fL: [0.05, 0.02, 0.66, -0.5] },
  { u: 0.82, R: W(0.24, -0.16, -0.7, 0.46), dR: [0.5, 0, 0.8], L: W(0.24, 0.16, -0.7, 0.46), dL: [-0.5, 0, 0.8], hip: [0, -0.88, -0.12], hipR: [-0.08, 0, 0], spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [-0.46, 0.08, 0.03], fR: [-0.05, 0.02, 0.72, -0.5], fL: [0.05, 0.02, 0.66, -0.5] },
  { u: 1, R: W(0.3, -0.12, -0.72, 0.46), dR: [0.6, 0, 0.7], L: W(0.3, 0.12, -0.72, 0.46), dL: [-0.6, 0, 0.7], hip: [0, -0.88, -0.12], hipR: [-0.06, 0, 0], spine: [0.2, 0, 0.02], chest: [0.14, 0, 0.03], head: [0.06, 0.1, 0.1], fR: [-0.05, 0.02, 0.72, -0.5], fL: [0.05, 0.02, 0.66, -0.5] } ];
/** Auftritt: Verbeugung, dann der Leuchter zur Seite: „Bitte warten Sie draußen.“ */
const INTRO: Key[] = [
  { u: 0.02 }, { u: 0.3, R: [-0.6, -0.4, 0.3], dR: W(0.7, -0.1, 1, 0), L: W(0.7, 0.1, -0.5, 0.5), dL: [-0.9, 0.2, 0.2], hip: [0, -0.04, -0.08], hipR: [0.3, 0, 0], spine: [0.28, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0] }, { u: 0.42, R: [-0.6, -0.4, 0.3], dR: W(0.7, -0.1, 1, 0), L: W(0.7, 0.1, -0.5, 0.5), dL: [-0.9, 0.2, 0.2], hip: [0, -0.04, -0.08], hipR: [0.3, 0, 0], spine: [0.28, 0, 0], chest: [0.16, 0, 0], head: [0.12, 0, 0] },
  { u: 0.64, R: [-0.38, -0.36, 0.48], dR: [-0.04, 1, 0.06], L: [0.5, 0.1, 0.7], dL: [0.2, 0.7, 0.7], hip: [0, 0.01, 0], hipR: [0, 0.05, 0], spine: [-0.02, 0, 0], chest: [-0.06, 0.06, 0], head: [-0.12, 0, 0] }, { u: 0.8, L: [0.72, 0.0, 0.54], dL: [0.7, 0.1, 0.6], head: [-0.1, 0.4, 0] } ];
const shake = (a: number, b: number, k = 1): NonNullable<ClipOpt['add']> => (p, t, u) => { const q = ease(u, a, a + 0.08) * (1 - ease(u, b - 0.1, b)) * k; p[C.chest]! += Math.sin(t * 33) * 0.03 * q; p[C.head + 2]! += Math.sin(t * 27) * 0.05 * q; p[C.R + 1]! += Math.sin(t * 36) * 0.025 * q; p[C.L + 1]! += Math.sin(t * 31 + 1) * 0.025 * q; };
const sob: NonNullable<ClipOpt['add']> = (p, t, u) => { const q = ease(u, 0.2, 0.3) * (1 - ease(u, 0.76, 0.9)); p[C.chest]! += 0.04 * Math.sin(t * 3.6) * q; p[C.head]! -= 0.03 * Math.sin(t * 3.6 - 0.6) * q; };
const mild = { fullBody: true, blend: 0.22 } as const;
export const STEWARD_CLIPS: ClipSet = {
  attack1: { k: THRUST, o: strike(0.5) }, attack2: { k: SWEEP, o: strike(0.6) }, attack3: { k: SLAM, o: strike(0.9) }, sweep: { k: SWEEP, o: strike(0.8) }, thrust: { k: THRUST, o: strike(0.6) }, slam: { k: SLAM, o: strike(1) }, heavy: { k: SLAM, o: strike(1) }, throw: { k: THROW, o: strike(0.5) }, cast: { k: THROW, o: strike(0.5) },
  castUp: { k: UP, o: { ...mild, add: shake(1, 2.1, 0.5) } }, castGround: { k: GROUND, o: { ...mild, strike: true, heft: 0.5 } }, summon: { k: CALL, o: mild }, roar: { k: ROAR, o: { ...mild, add: shake(1, 2.1) } }, shout: { k: ROAR, o: { ...mild, add: shake(1, 2.1) } },
  channel: { k: LEAD, o: { ...mild, add: (p, t, u) => { const k = ease(u, 0.4, 0.8) * (1 - ease(u, 2.2, 2.7)), a = t * 3.1; p[C.R]! += 0.22 * Math.sin(a) * k; p[C.R + 1]! += 0.16 * Math.sin(a * 2) * k; p[C.L]! -= 0.22 * Math.sin(a) * k; p[C.L + 1]! += 0.16 * Math.sin(a * 2) * k; p[C.dR]! += 0.3 * Math.sin(a + 0.5) * k; p[C.chest + 1]! += 0.08 * Math.sin(a) * k; } } },
  dash: { k: THRUST, o: { ...strike(0.5), run: true } }, spawn: { k: INTRO, o: hold(2) }, stagger: { k: KNEEL, o: hold(3, { add: sob }) }, death: { k: REST, o: hold(3.8, { hold: true, fix: true, fullBody: true }) },
};
/** Phase 2: greift nach einem Vorhang und reißt ihn an sich. Phase 3 (`stewardLife` erkennt die Phase): schlägt die Hand vor die Augen und taumelt */
const SNATCH: Key[] = [
  { u: 0.12, L: [0.5, 0.5, 0.4], dL: [0.3, 0.9, 0.2], R: [-0.4, -0.4, 0.4], hip: [0, 0.01, -0.03], chest: [-0.1, 0.2, 0], spine: [-0.04, 0.1, 0], head: [-0.2, 0.4, 0] }, { u: 0.24, L: [0.74, 0.6, -0.1], dL: [0.4, 0.9, -0.1], hip: [0, 0.02, -0.06], hipR: [0, 0.2, 0], chest: [-0.14, 0.36, 0], spine: [-0.05, 0.16, 0], head: [-0.2, 0.7, 0] },
  { u: 0.36, L: W(0.6, -0.3, -0.1, 0.5), dL: [-0.9, 0.3, 0.2], R: [-0.34, -0.3, 0.4], hip: [0, -0.2, 0.04], hipR: [0.14, -0.1, 0], spine: [0.26, -0.08, 0], chest: [0.22, -0.16, 0], head: [-0.1, -0.1, 0] }, { u: 0.5, L: W(0.6, -0.3, -0.14, 0.5), dL: [-0.9, 0.3, 0.2], hip: [0, -0.2, 0.02], hipR: [0.14, -0.06, 0], spine: [0.26, -0.05, 0], chest: [0.22, -0.1, 0], head: [0.05, 0, 0] },
  { u: 0.66, R: [-0.76, 0.06, 0.26], dR: [-0.4, 0.9, 0.1], L: [0.8, 0.1, 0.24], dL: [0.6, 0.7, 0.2], hip: [0, 0.01, 0], hipR: [-0.03, 0, 0], spine: [-0.08, 0, 0], chest: [-0.18, 0, 0], head: [-0.3, 0, 0], jaw: 1, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] }, { u: 0.82, R: [-0.76, 0.0, 0.26], dR: [-0.4, 0.9, 0.1], L: [0.8, 0.06, 0.24], dL: [0.6, 0.7, 0.2], chest: [-0.16, 0, 0], spine: [-0.08, 0, 0], head: [-0.28, 0, 0], jaw: 0.6, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] } ];
export const STEWARD_MOVES: MoveSet = { intro: { k: INTRO, o: hold(2.6) }, phase: { k: SNATCH, o: hold(3.2, { add: shake(0.6, 0.9) }) }, stagger: { k: KNEEL, o: hold(6, { add: sob }) } };

/** Wo die linke Hand frei bleiben muss, auch wenn er sich die Augen zuhält */ const FREE: ReadonlySet<string> = new Set(['throw', 'cast', 'death', 'roar', 'shout']);
const eyes = new WeakMap<object, number>();
/** Anteil, zu dem die linke Hand vor den Augen liegt */ export const blind = (c: ExtraCtx) => eyes.get(c.S) ?? 0;
/** Haltung je Phase über jedem Clip, Atem und kleine Gewohnheiten */
export function stewardLife(c: ExtraCtx) {
  const P: Pose = c.P, t = c.t, m = phases(c), dead = c.clip === 'death', idle = c.clip ? 0 : 1, a = m.a * (dead ? 0 : 1) * (0.35 + 0.65 * idle), b = m.b * (dead ? 0 : 1), only = Math.max(0, m.a - m.b) * idle;
  // Phase 2: vorgebeugt, Leuchter schräg wie eine Keule, der Kopf ruckt
  P[C.spine]! += 0.12 * a; P[C.chest]! += 0.12 * a; P[C.head]! -= 0.2 * a; P[C.hip + 1]! -= 0.05 * a; P[C.R]! -= 0.04 * only; P[C.dR]! -= 0.3 * only; P[C.dR + 2]! += 0.2 * only; P[C.L]! += 0.78 * only; P[C.L + 1]! -= 0.12 * only; P[C.dL]! += 1.1 * only; P[C.head + 1]! += 0.16 * Math.sign(Math.sin(t * 2.3)) * Math.min(1, Math.abs(Math.sin(t * 2.3)) * 5) * only; P[C.chest + 2]! += 0.03 * Math.sin(t * 2.1) * only;
  // Phase 3: Hand vor die Augen, der Leib schwankt und weicht dem Licht aus
  let e = eyes.get(c.S) ?? 0; e += ((dead ? (c.u < 0.2 ? b : 0) : FREE.has(c.clip) ? 0.15 * b : b) - e) * (1 - Math.exp(-(dead ? 5 : 9) * c.dt)); eyes.set(c.S, e);
  if (e > 0.01) { const to = (i: number, v: number) => { P[i]! += (v - P[i]!) * e; }, bow = P[C.spine]! + P[C.chest]! + P[C.head]!, q = 0.4 + 0.25 * bow; to(C.L, -0.2); to(C.L + 1, 0.4 - 0.14 * bow); to(C.L + 2, q); to(C.dL, -0.85); to(C.dL + 1, 0.5); to(C.dL + 2, 0.1); P[C.two]! *= 1 - e; P[C.head + 2]! += 0.12 * e; P[C.chest + 1]! -= 0.12 * e * idle; }
  P[C.hip]! += 0.06 * Math.sin(t * 1.3) * b * idle; P[C.hipR + 2]! += 0.05 * Math.sin(t * 1.3 + 0.5) * b * idle; P[C.chest + 2]! -= 0.06 * Math.sin(t * 1.3 + 0.2) * b * idle; P[C.head + 1]! += 0.22 * Math.sin(t * 0.9) * b * idle; P[C.R]! -= 0.06 * b * idle; P[C.R + 1]! -= 0.08 * b * idle; P[C.dR]! -= 0.5 * b * idle; P[C.dR + 2]! += 0.2 * b * idle;
  if (!dead) { const w = Math.sin(t * (1.3 + 0.9 * m.a)); P[C.chest]! -= 0.018 * w * (1 + m.a); P[C.R + 1]! += 0.012 * w; P[C.head]! += 0.014 * Math.sin(t * 1.3 - 0.8); }
  const g = gesture(c, 5.4, 2.4), k = g.k * (1 - m.b), u = g.u * PI2; if (k < 0.001) return;
  if (g.n % 2) { P[C.L]! += (-0.02 - P[C.L]!) * k; P[C.L + 1]! += (-0.06 + 0.03 * Math.sin(u * 2) - P[C.L + 1]!) * k; P[C.L + 2]! += (0.5 - P[C.L + 2]!) * k; P[C.head]! -= 0.12 * k; P[C.head + 1]! += 0.12 * Math.sin(u) * k; } // rückt die Fliege zurecht
  else { P[C.head]! += 0.16 * k; P[C.head + 1]! += 0.5 * k; P[C.L]! += 0.55 * k; P[C.L + 1]! += (-0.3 + 0.05 * Math.sin(u * 3)) * k; P[C.chest]! += 0.04 * k; } // zählt die Schlüssel am Bund
}
