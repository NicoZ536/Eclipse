/**
 * Bewegungen des Haushofmeisters. Phase 1: gemessen und gerade, jede Geste ist eine Anweisung. Phase 2: weit ausholend, vornübergebeugt. Phase 3: die linke Hand liegt vor den Augen, der rechte Arm schlägt blind.
 * Die Schlüssel sind für alle Phasen gleich, damit jeder Angriff wiederzuerkennen bleibt; `stewardLife` legt die Haltung der Phase darüber.
 */
import { turning } from '../anim/turning';
import type { V3 } from '../core/rig';
import type { ClipSet, MoveSet, StanceOverride } from '../anim/clips';
import { C, type ClipOpt, type Key, type Pose } from '../anim/pose';
import { bolder, forge, harder } from './force_kit';
import type { Move } from '../anim/strikes';
import type { ExtraCtx } from '../model';
import { phases } from './bosses_b_parts';
import { gesture } from './bosses_gesture';
import { lean as W } from './enemies_c_bits';
import { ease } from './morning_kit';
const angle = turning();

const PI2 = Math.PI * 2, strike = (heft: number, o: ClipOpt = {}): ClipOpt => ({ strike: true, heft, gaze: 0.6, blend: 0.18, follow: 0.18, swing: 0.11, ...o }), hold = (dur: number, o: ClipOpt = {}): ClipOpt => ({ phased: false, dur, blend: 0.24, ...o });
export const STANCE: StanceOverride = { hip: [0, 0, 0], hipR: [0, -0.08, 0], spine: [0.02, 0.02, 0], chest: [-0.02, 0.03, 0], head: [-0.02, 0.04, 0.02], R: [-0.66, -0.4, 0.4], dR: [-0.16, 1, 0.04], L: [-0.3, -0.61, 0.42], dL: [-1, 0.1, 0.2], fR: [0, 0, -0.02], fL: [0, 0, 0.06] };
/** Leuchter waagerecht durch den Raum, beide Hände am Schaft */
const SWEEP: Key[] = [
  { u: 0.45, R: [-0.5, -0.2, 0.36], dR: [-0.7, 0.6, 0.2], two: 1, hip: [0, -0.04, -0.04], hipR: [0, -0.3, 0], spine: [0.02, -0.2, 0], chest: [0, -0.28, 0], head: [-0.05, 0.5, 0] },
  { u: 0.86, R: [-0.6, -0.12, -0.04], dR: [-0.9, 0.2, -0.4], two: 1, hip: [-0.03, -0.1, -0.1], hipR: [0, -0.52, 0], spine: [0.02, -0.34, 0.03], chest: [0.02, -0.5, 0.06], head: [-0.06, 1.05, 0], fL: [0.02, 0.06, 0.06, -0.2], fR: [-0.03, 0, -0.18] },
  { u: 1.06, R: [-0.14, -0.3, 0.84], dR: [-0.05, -0.1, 1], two: 1, hip: [0, -0.15, 0.14], hipR: [0.1, 0.14, 0], spine: [0.14, 0.06, 0], chest: [0.12, 0.06, 0], head: [-0.3, -0.1, 0], fL: [0.03, 0, 0.36], fR: [-0.04, 0, -0.26, 0.5] },
  { u: 1.4, R: [0.3, -0.24, 0.7], dR: [0.95, -0.04, 0.35], two: 0.7, hip: [0.04, -0.15, 0.14], hipR: [0.1, 0.5, 0], spine: [0.14, 0.38, 0], chest: [0.1, 0.5, -0.05], head: [-0.26, -0.85, 0], fL: [0.03, 0, 0.36], fR: [-0.04, 0, -0.28, 0.6] },
  { u: 2.2, R: [0.0, -0.4, 0.62], dR: [0.4, 0.7, 0.5], two: 0.4, hip: [0, -0.06, 0.06], hipR: [0.04, 0.16, 0], spine: [0.06, 0.14, 0], chest: [0.04, 0.16, 0], fL: [0.02, 0, 0.22], fR: [-0.02, 0, -0.14, 0.2] } ];
/** Stoß wie mit einem Degen: aufrecht, ein Arm auf dem Rücken */
const THRUST: Key[] = [
  { u: 0.45, R: [-0.3, -0.24, 0.3], dR: [0, 0.4, 0.9], L: [0.36, -0.5, 0.12], hip: [0, -0.02, -0.06], hipR: [0, -0.34, 0], spine: [0, -0.16, 0], chest: [-0.03, -0.24, 0], head: [-0.04, 0.6, 0] },
  { u: 0.86, R: [-0.46, -0.12, -0.18], dR: [0.3, 0.05, 1], L: [0.4, -0.44, 0.2], hip: [0, -0.08, -0.17], hipR: [-0.03, -0.5, 0], spine: [-0.02, -0.24, 0], chest: [-0.08, -0.34, 0], head: [-0.02, 0.95, 0], fL: [0.02, 0.07, 0.04, -0.2], fR: [-0.03, 0, -0.24] },
  { u: 1.06, R: [-0.34, -0.12, 0.92], dR: [-0.38, 0.0, 0.92], L: [0.44, -0.5, -0.06], hip: [0, -0.2, 0.26], hipR: [0.1, 0.24, 0], spine: [0.12, 0.12, 0], chest: [0.1, 0.16, 0], head: [-0.26, -0.44, 0], fL: [0.03, 0, 0.54], fR: [-0.04, 0, -0.34, 0.6] },
  { u: 1.45, R: [-0.38, -0.12, 0.9], dR: [-0.45, 0.0, 0.89], L: [0.44, -0.5, -0.08], hip: [0, -0.22, 0.3], hipR: [0.12, 0.28, 0], spine: [0.14, 0.14, 0], chest: [0.12, 0.2, 0], head: [-0.3, -0.52, 0], fL: [0.03, 0, 0.54], fR: [-0.04, 0, -0.36, 0.7] },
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
/** Alle Läden zu: Er weist mit dem Leuchter auf jedes Fenster – rechts, links, vorn –, hebt ihn wie ein Taktgeber und stößt ihn auf. Schluss für heute */
const CURFEW: Key[] = [
  { u: 0.16, hip: [0, -0.02, 0], hipR: [0, -0.5, 0], spine: [-0.02, -0.2, 0], chest: [-0.06, -0.3, 0], head: [-0.06, -0.2, 0], R: [-0.8, 0.1, 0.4], dR: [-0.4, 0.9, 0.2], L: [0.2, -0.5, 0.3], fR: [-0.05, 0, -0.08], fL: [0.05, 0, 0.1] },
  { u: 0.3, hipR: [0, -0.56, 0], chest: [-0.06, -0.34, 0], head: [-0.06, -0.3, 0], R: [-0.84, 0.14, 0.4], dR: [-0.44, 0.88, 0.2] },
  { u: 0.42, hipR: [0, 0.4, 0], spine: [-0.02, 0.2, 0], chest: [-0.06, 0.34, 0], head: [-0.06, 0.4, 0], R: [0.1, 0.12, 0.8], dR: [0.2, 0.96, 0.1], L: [0.3, -0.5, -0.1] },
  { u: 0.56, hipR: [0, 0.44, 0], chest: [-0.06, 0.38, 0], head: [-0.06, 0.5, 0], R: [0.14, 0.16, 0.8], dR: [0.24, 0.95, 0.1] },
  { u: 0.68, hip: [0, -0.04, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [-0.1, 0, 0], R: [-0.2, 0.1, 0.86], dR: [0, 0.98, 0.2], L: [0.3, -0.5, 0.2] },
  { u: 0.86, hip: [0, 0.04, -0.06], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.2, 0, 0], R: [-0.3, 0.76, 0.4], dR: [0, 1, 0], L: [0.5, 0.1, 0.4], dL: [0.3, 0.8, 0.5], fR: [-0.05, 0, -0.08, 0.4], fL: [0.05, 0, 0.1, 0.4] },
  { u: 1.06, hip: [0, -0.18, 0.04], hipR: [0.12, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [-0.2, 0, 0], jaw: 0.6, R: [-0.3, -0.4, 0.6], dR: [0, 1, 0.05], L: [0.7, -0.2, 0.2], dL: [0.6, -0.6, 0.5], fR: [-0.08, 0, -0.16, 0.2], fL: [0.08, 0, 0.2] },
  { u: 1.6, hip: [0, -0.14, 0.02], hipR: [0.08, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.16, 0, 0], R: [-0.3, -0.4, 0.6], dR: [0, 1, 0.05], L: [0.66, -0.3, 0.2], fR: [-0.08, 0, -0.16, 0.2], fL: [0.08, 0, 0.2] },
];
/** Licht aussperren: breitet die Arme aus wie zwei Vorhanghälften, geht ihnen einen Schritt entgegen und zieht sie vor der Brust zu */
const DRAPE: Key[] = [
  { u: 0.3, hip: [0, -0.06, -0.02], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [0.06, 0, 0], R: [-0.4, -0.3, 0.6], dR: [0, 1, 0.1], L: [0.4, -0.3, 0.6], dL: [0, 0.3, 0.9] },
  { u: 0.86, hip: [0, 0.03, -0.12], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.26, 0, 0], head: [-0.24, 0, 0], R: [-0.9, 0.36, 0.1], dR: [-0.3, 0.95, 0], L: [0.9, 0.36, 0.1], dL: [0.6, 0.7, 0.2], fR: [-0.06, 0, -0.2, 0.3], fL: [0.06, 0.06, 0.1, -0.1] },
  { u: 1.06, hip: [0, -0.16, 0.14], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0], R: [-0.42, -0.1, 0.7], dR: [0.02, 0.98, 0.14], L: [0.0, -0.12, 0.74], dL: [-0.9, 0.2, 0.3], fR: [-0.06, 0, -0.32, 0.5], fL: [0.06, 0, 0.32] },
  { u: 1.7, hip: [0, -0.22, 0.12], hipR: [0.18, 0, 0], spine: [0.26, 0, 0], chest: [0.26, 0, 0], head: [0.1, 0, 0], R: [-0.42, -0.24, 0.6], dR: [0.02, 0.98, 0.16], L: [-0.04, -0.26, 0.6], dL: [-0.9, 0.2, 0.3], fR: [-0.06, 0, -0.32, 0.5], fL: [0.06, 0, 0.32] },
];
/** Schwarzes Wachs: holt den Leuchter weit über die Schulter und schüttelt ihn mit steifem Arm nach vorn aus */
const WAX: Key[] = [
  { u: 0.3, R: [-0.46, -0.2, 0.5], dR: [0, 0.96, 0.3], L: [0.2, -0.5, 0.46], hip: [0, -0.08, 0.04], hipR: [0.05, 0.1, 0], spine: [0.08, 0.05, 0], chest: [0.06, 0.08, 0], head: [0, -0.14, 0] },
  { u: 0.86, R: [-0.5, 0.62, -0.1], dR: [-0.2, 0.7, -0.7], L: [0.46, 0.0, 0.7], dL: [0, 0.5, 0.9], hip: [-0.03, -0.05, -0.17], hipR: [-0.1, -0.44, 0], spine: [-0.08, -0.2, 0], chest: [-0.18, -0.3, 0], head: [0.06, 0.74, 0], fR: [-0.04, 0, -0.26, 0, -0.3], fL: [0.03, 0, 0.1, -0.1] },
  { u: 1.06, R: [-0.2, 0.06, 0.94], dR: [0, 0.3, 0.95], L: [0.5, -0.4, -0.16], hip: [0.01, -0.16, 0.16], hipR: [0.14, 0.14, 0], spine: [0.14, 0.08, 0], chest: [0.12, 0.1, 0], head: [-0.32, -0.2, 0], fR: [-0.05, 0, -0.3, 0.5], fL: [0.04, 0, 0.38] },
  { u: 1.36, R: [-0.02, -0.2, 0.92], dR: [0.3, -0.2, 0.93], L: [0.56, -0.44, -0.3], hip: [0.03, -0.2, 0.2], hipR: [0.18, 0.34, 0], spine: [0.18, 0.18, 0], chest: [0.16, 0.24, 0], head: [-0.36, -0.5, 0], fR: [-0.05, 0, -0.3, 0.7], fL: [0.04, 0, 0.38] },
  { u: 1.8, R: [-0.3, -0.2, 0.72], dR: [0, 0.8, 0.6], hip: [0.01, -0.08, 0.1], hipR: [0.06, 0.16, 0], spine: [0.06, 0.08, 0], chest: [0.03, 0.1, 0], head: [-0.16, -0.24, 0], fR: [-0.03, 0, -0.14, 0.2], fL: [0.03, 0, 0.3] },
];
/** Alle in eine Reihe: stößt den Schaft neben sich auf; die flache Linke zieht die Linie, an der man zu stehen hat */
const ROWS: Key[] = [
  { u: 0.3, R: [-0.6, -0.2, 0.44], dR: [0, 1, 0.04], L: [0.1, -0.2, 0.6], dL: [-0.6, 0.4, 0.7], hip: [0, -0.05, 0], hipR: [0, 0.1, 0], spine: [0.04, 0.05, 0], chest: [0.02, 0.08, 0], head: [0, -0.1, 0] },
  { u: 0.86, R: [-0.62, 0.36, 0.42], dR: [0, 1, -0.04], L: [0.74, 0.14, 0.4], dL: [0.6, 0.8, 0.1], hip: [0, 0.04, -0.06], hipR: [-0.06, 0.1, 0], spine: [-0.08, 0.05, 0], chest: [-0.16, 0.08, 0], head: [-0.16, -0.1, 0], fR: [-0.04, 0, -0.08, 0.4], fL: [0.04, 0, 0.12, 0.3] },
  { u: 1.06, R: [-0.6, -0.42, 0.5], dR: [0.02, 1, 0.12], L: [0.36, -0.12, 0.9], dL: [0, 0, 1], hip: [-0.02, -0.2, 0.05], hipR: [0.12, 0.04, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.32, 0, 0], fR: [-0.06, 0, -0.16, 0.2], fL: [0.05, 0, 0.24], jaw: 0.6 },
  { u: 1.36, R: [-0.6, -0.44, 0.5], dR: [0.02, 1, 0.14], L: [0.4, -0.14, 0.9], dL: [0, 0, 1], hip: [-0.02, -0.24, 0.06], hipR: [0.14, 0.04, 0], spine: [0.18, 0, 0], chest: [0.14, 0, 0], head: [-0.36, 0, 0], fR: [-0.06, 0, -0.16, 0.25], fL: [0.05, 0, 0.24], jaw: 0.4 },
  { u: 1.95, R: [-0.62, -0.38, 0.44], dR: [-0.04, 1, 0.06], L: [0.86, -0.06, 0.3], dL: [0.9, 0, 0.3], hip: [0, -0.06, 0.02], hipR: [0.02, 0.2, 0], spine: [0.03, 0.1, 0], chest: [-0.02, 0.16, 0], head: [-0.1, 0.3, 0], fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.2], jaw: 0 },
];
/** Diener rufen: reißt zweimal an der Klingelschnur, die nur er sieht, und stößt dazu ungeduldig den Leuchter auf */
const BELL: Key[] = [
  { u: 0.3, R: [-0.62, -0.1, 0.42], dR: [-0.1, 1, 0], L: [0.26, 0.78, 0.36], dL: [0, 1, 0.1], hip: [0, 0.02, -0.02], hipR: [-0.03, 0.12, -0.03], spine: [-0.05, 0.05, -0.03], chest: [-0.12, 0.1, -0.07], head: [-0.24, 0.24, 0.06] },
  { u: 0.5, R: [-0.62, -0.44, 0.44], dR: [-0.1, 1, 0.06], L: [0.16, 0.1, 0.5], dL: [0, 1, 0.1], hip: [0.02, -0.14, 0.02], hipR: [0.06, 0, 0.02], spine: [0.08, 0, 0.02], chest: [0.08, 0, 0.04], head: [-0.06, 0.05, 0] },
  { u: 0.86, R: [-0.62, 0.06, 0.4], dR: [-0.1, 1, -0.03], L: [0.28, 0.84, 0.32], dL: [0, 1, 0.1], hip: [0, 0.04, -0.03], hipR: [-0.05, 0.14, -0.03], spine: [-0.06, 0.06, -0.03], chest: [-0.15, 0.12, -0.08], head: [-0.3, 0.26, 0.08], fR: [0, 0, -0.04, 0.3], fL: [0.02, 0, 0.08, 0.3] },
  { u: 1.06, R: [-0.62, -0.46, 0.46], dR: [-0.08, 1, 0.1], L: [0.14, -0.1, 0.52], dL: [0, 1, 0.1], hip: [0.02, -0.2, 0.04], hipR: [0.1, -0.02, 0.03], spine: [0.12, 0, 0.02], chest: [0.1, 0, 0.05], head: [-0.1, 0, 0], jaw: 0.5 },
  { u: 1.36, R: [-0.62, -0.44, 0.46], dR: [-0.08, 1, 0.1], L: [0.2, -0.3, 0.5], hip: [0.02, -0.2, 0.04], hipR: [0.1, 0, 0.02], spine: [0.12, 0, 0.02], chest: [0.1, 0, 0.04], head: [-0.12, 0, 0] },
  { u: 1.8, R: [-0.64, -0.38, 0.42], dR: [-0.14, 1, 0.04], L: [0.74, -0.02, 0.5], dL: [0.6, 0.1, 0.8], hip: [0, -0.03, 0], hipR: [0, 0.18, 0], spine: [0, 0.08, 0], chest: [-0.05, 0.14, 0], head: [-0.12, 0.36, 0], jaw: 0 },
];
/** Vorhang: greift hinter sich, reißt ihn um sich und zieht ihn Ruck um Ruck zusammen; am Ende (2,0) schlägt er ihn auf */
const CURTAIN: Key[] = [
  { u: 0.35, L: [0.5, 0.4, 0.3], dL: [0.3, 0.9, 0.2], R: [-0.6, -0.2, 0.36], dR: [-0.2, 1, 0], hip: [0, -0.02, -0.03], hipR: [0, 0.2, 0], spine: [-0.03, 0.1, 0], chest: [-0.08, 0.2, 0], head: [-0.1, 0.4, 0] },
  { u: 0.86, L: [0.8, 0.5, -0.3], dL: [0.4, 0.9, -0.2], R: [-0.62, -0.1, 0.4], dR: [-0.2, 1, 0], hip: [0.05, -0.06, -0.15], hipR: [-0.06, 0.5, -0.04], spine: [-0.06, 0.24, 0], chest: [-0.16, 0.4, -0.06], head: [-0.1, 0.6, 0], fR: [-0.03, 0, 0.14], fL: [0.04, 0, -0.2, 0, 0.3], jaw: 0.4 },
  { u: 1.06, L: [-0.24, -0.16, 0.56], dL: [-0.9, 0.3, 0.2], R: [-0.4, -0.3, 0.44], dR: [-0.1, 1, 0.1], hip: [0, -0.26, 0.06], hipR: [0.16, -0.16, 0.03], spine: [0.26, -0.1, 0], chest: [0.24, -0.18, 0.04], head: [-0.06, 0.2, 0], fR: [-0.05, 0, 0.12], fL: [0.05, 0, -0.18, 0.3, 0.2] },
  { u: 1.36, L: [-0.3, -0.2, 0.5], dL: [-0.9, 0.3, 0.2], R: [-0.34, -0.32, 0.42], dR: [-0.1, 1, 0.1], hip: [0, -0.32, 0.04], hipR: [0.18, -0.2, 0.03], spine: [0.3, -0.12, 0], chest: [0.28, -0.22, 0.04], head: [0.1, 0.2, 0], fR: [-0.05, 0, 0.12], fL: [0.05, 0, -0.18, 0.3, 0.2] },
  { u: 1.86, L: [-0.34, -0.24, 0.44], dL: [-0.9, 0.3, 0.2], R: [-0.32, -0.34, 0.38], dR: [-0.1, 1, 0.1], hip: [0, -0.4, 0.02], hipR: [0.22, -0.24, 0.03], spine: [0.34, -0.14, 0], chest: [0.34, -0.26, 0.04], head: [0.2, 0.2, 0], fR: [-0.05, 0, 0.12], fL: [0.05, 0, -0.18, 0.3, 0.2] },
  { u: 2, L: [0.84, 0.16, 0.24], dL: [0.6, 0.7, 0.2], R: [-0.8, 0.12, 0.26], dR: [-0.4, 0.9, 0.1], hip: [0, 0.0, 0.04], hipR: [-0.08, 0.08, 0], spine: [-0.12, 0, 0], chest: [-0.24, 0, 0], head: [-0.3, 0, 0], fR: [-0.06, 0, -0.12], fL: [0.05, 0, 0.16], jaw: 1 },
  { u: 2.16, L: [0.88, 0.14, 0.16], dL: [0.6, 0.7, 0.1], R: [-0.84, 0.1, 0.2], dR: [-0.46, 0.88, 0.1], hip: [0, 0.01, 0.03], hipR: [-0.1, 0.1, 0], spine: [-0.13, 0, 0], chest: [-0.26, 0, 0], head: [-0.32, 0, 0], jaw: 0.7 },
  { u: 2.55, R: [-0.64, -0.38, 0.42], dR: [-0.18, 1, 0.04], L: [0.3, -0.5, 0.4], dL: [-0.4, 0.1, 0.8], hip: [0, -0.06, 0], hipR: [0.03, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [0.02, 0, 0], jaw: 0 },
];
const gather: NonNullable<ClipOpt['add']> = (p, t, u) => { const w = ease(u, 1.2, 1.36) * (1 - ease(u, 1.84, 1.92)), q = Math.max(0, Math.sin(t * 9)) ** 3; p[C.hip + 1]! -= 0.05 * q * w; p[C.chest]! += 0.08 * q * w; p[C.chest + 1]! -= 0.12 * q * w; p[C.L]! -= 0.08 * q * w; p[C.head + 2]! += 0.03 * Math.sin(t * 31) * w; };
/**
 * Blind um sich schlagen: vier Hiebe im Takt der vier Warnflächen (0,85 · 1,25 · 1,65 · 2,05 s nach dem Auslösen), hin und her, bei jedem dreht er sich eine Vierteldrehung weiter und tritt sich dabei selbst aus dem Stand.
 * In Clipzeit liegen sie bei 1,58 · 1,71 · 1,85 · 1,98.
 */
const BLIND: Key[] = (() => {
  const TURN = Math.PI * 2, /** Der rechte Ballen steht genau unter ihm und dreht auf der Stelle, der linke tritt herum */ PIVOT = { fR: [0.14, 0, -0.22, 0.2] }, far = (u: number, s: 1 | -1, q: number): Key => ({ u, R: s < 0 ? [-0.84, -0.1, 0.1] : [0.34, -0.12, 0.72], dR: s < 0 ? [-0.86, 0.36, -0.4] : [0.9, 0.3, 0.1], hip: [0.06 * s, -0.12, -0.03], hipR: [0.06, 0.44 * s, -0.05 * s], spine: [0.12, 0.2 * s, 0], chest: [0.08, 0.36 * s, -0.08 * s], head: [-0.04, -0.4 * s, 0.1 * s], root: [TURN * q, 0, 0, 0, 0] }), mid = (u: number, q: number): Key => ({ u, R: [-0.22, -0.3, 0.9], dR: [0, -0.06, 1], hip: [0.02, -0.22, 0.08], hipR: [0.14, 0, 0], spine: [0.16, 0, 0], chest: [0.14, 0, 0], head: [-0.24, 0, 0.05], jaw: 0.8, root: [TURN * q, 0, 0, 0, 0], ...PIVOT, fL: [0.08, 0, 0.28] }), up = (u: number): Key => ({ u, ...PIVOT, fL: [0.1, 0.15, 0.14, 0.2] });
  return [
    { u: 0.35, R: [-0.6, -0.3, 0.5], dR: [-0.1, 0.96, 0.3], hip: [0, -0.1, 0], hipR: [0.08, 0.1, 0], spine: [0.16, 0.05, 0], chest: [0.12, 0.1, 0], head: [0.1, -0.3, 0], root: [0, 0, 0, 0, 0] },
    { ...far(0.86, -1, 0), fR: [-0.06, 0, -0.2, 0, -0.3], fL: [0.04, 0, 0.12], jaw: 0.3 }, { ...far(1.06, -1, 0), R: [-0.86, 0.0, 0.02], hip: [-0.07, -0.16, -0.08], jaw: 0.6 }, { ...far(1.4, -1, 0.02), R: [-0.88, 0.08, -0.06], dR: [-0.8, 0.4, -0.5], hip: [-0.08, -0.18, -0.1] },
    { u: 1.46, root: [0, 0, 0, 0, 0], ...PIVOT, fL: [0.04, 0, 0.12] }, up(1.52), mid(1.58, 0.25), far(1.635, 1, 0.25), up(1.675), mid(1.714, 0.5), far(1.77, -1, 0.5), up(1.81), mid(1.848, 0.75), far(1.905, 1, 0.75), up(1.945), mid(1.983, 1),
    { ...far(2.12, -1, 1), hip: [-0.06, -0.24, -0.04], jaw: 0.5, ...PIVOT, fL: [0.08, 0, 0.28] }, { u: 2.45, R: [-0.66, -0.4, 0.44], dR: [-0.3, 0.94, 0.16], hip: [0.04, -0.14, 0], hipR: [0.08, 0, 0.03], spine: [0.18, 0, 0.02], chest: [0.14, 0, 0.05], head: [0.1, 0.1, 0.05], jaw: 0.3, fR: [-0.03, 0, -0.06], fL: [0.04, 0, 0.1] }, { u: 3, root: [TURN, 0, 0, 0, 0] },
  ];
})();
/** Er bewegt sich nur so weit, wie es sich für einen Haushofmeister gehört; gerade darum sieht man, wenn es ihm entgleitet */
const { blow, revise } = forge('staff', STANCE as Omit<Key, 'u'>), dry = { raw: true, gaze: 0.6, blend: 0.18 } as const, stiff = (k: Key[], n = 1.25) => bolder(k, n, 1);
const mow = blow(stiff(SWEEP), { ...dry, main: 'both', swing: 0.2, follow: 0.24, heft: 0.8 }), jab = blow(THRUST, { ...dry, swing: 0.15, follow: 0.18, heft: 0.6 }), drop = blow(SLAM.map((k) => (k.u === 0.86 ? { ...k, two: 0, L: [0.46, 0.2, 0.5], dL: [0.2, 0.8, 0.5] } : k)), { ...dry, main: 'both', swing: 0.18, follow: 0.13, heft: 1, lead: 0.8 }), hurl = blow(THROW, { ...dry, main: 'L', swing: 0.17, follow: 0.2, heft: 0.5 }), knock = blow(ROWS, { main: 'both', swing: 0.16, follow: 0.12, heft: 0.6, lead: 0.7 }), ring = blow(BELL, { main: 'both', swing: 0.16, follow: 0.14, heft: 0.3 }), grieve = blow(ROAR.map((k) => (k.u === 0.55 ? { ...k, u: 0.86, hip: [0, -0.3, -0.04] as V3, hipR: [0.2, 0, 0] as V3, spine: [0.34, 0, 0] as V3, chest: [0.3, 0, 0] as V3 } : k)), { ...dry, main: 'both', swing: 0.2, follow: 0.2, heft: 0.5, add: shake(1.1, 2.1) });
export const STEWARD_CLIPS: ClipSet = {
  attack1: jab, attack2: mow, attack3: drop, sweep: mow, thrust: jab, slam: drop, heavy: drop, throw: hurl, cast: hurl,
  castUp: { k: UP, o: { ...mild, add: shake(1, 2.1, 0.5) } }, castGround: knock, summon: ring, roar: grieve, shout: grieve,
  channel: { k: LEAD, o: { ...mild, add: (p, t, u) => { const k = ease(u, 0.4, 0.8) * (1 - ease(u, 2.2, 2.7)), a = t * 3.1; p[C.R]! += 0.22 * Math.sin(a) * k; p[C.R + 1]! += 0.16 * Math.sin(a * 2) * k; p[C.L]! -= 0.22 * Math.sin(a) * k; p[C.L + 1]! += 0.16 * Math.sin(a * 2) * k; p[C.dR]! += 0.3 * Math.sin(a + 0.5) * k; p[C.chest + 1]! += 0.08 * Math.sin(a) * k; } } },
  dash: { k: THRUST, o: { ...strike(0.5), run: true } }, spawn: { k: INTRO, o: hold(2) }, stagger: { k: KNEEL, o: hold(3, { add: sob }) }, death: { k: REST, o: hold(3.8, { hold: true, fix: true, fullBody: true }) },
};
/** Phase 2: greift nach einem Vorhang und reißt ihn an sich. Phase 3 (`stewardLife` erkennt die Phase): schlägt die Hand vor die Augen und taumelt */
const SNATCH: Key[] = [
  { u: 0.12, L: [0.5, 0.5, 0.4], dL: [0.3, 0.9, 0.2], R: [-0.4, -0.4, 0.4], hip: [0, 0.01, -0.03], chest: [-0.1, 0.2, 0], spine: [-0.04, 0.1, 0], head: [-0.2, 0.4, 0] }, { u: 0.24, L: [0.74, 0.6, -0.1], dL: [0.4, 0.9, -0.1], hip: [0, 0.02, -0.06], hipR: [0, 0.2, 0], chest: [-0.14, 0.36, 0], spine: [-0.05, 0.16, 0], head: [-0.2, 0.7, 0] },
  { u: 0.36, L: W(0.6, -0.3, -0.1, 0.5), dL: [-0.9, 0.3, 0.2], R: [-0.34, -0.3, 0.4], hip: [0, -0.2, 0.04], hipR: [0.14, -0.1, 0], spine: [0.26, -0.08, 0], chest: [0.22, -0.16, 0], head: [-0.1, -0.1, 0] }, { u: 0.5, L: W(0.6, -0.3, -0.14, 0.5), dL: [-0.9, 0.3, 0.2], hip: [0, -0.2, 0.02], hipR: [0.14, -0.06, 0], spine: [0.26, -0.05, 0], chest: [0.22, -0.1, 0], head: [0.05, 0, 0] },
  { u: 0.66, R: [-0.76, 0.06, 0.26], dR: [-0.4, 0.9, 0.1], L: [0.8, 0.1, 0.24], dL: [0.6, 0.7, 0.2], hip: [0, 0.01, 0], hipR: [-0.03, 0, 0], spine: [-0.08, 0, 0], chest: [-0.18, 0, 0], head: [-0.3, 0, 0], jaw: 1, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] }, { u: 0.82, R: [-0.76, 0.0, 0.26], dR: [-0.4, 0.9, 0.1], L: [0.8, 0.06, 0.24], dL: [0.6, 0.7, 0.2], chest: [-0.16, 0, 0], spine: [-0.08, 0, 0], head: [-0.28, 0, 0], jaw: 0.6, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] } ];
const scenes: MoveSet = { intro: { k: INTRO, o: hold(2.6) }, phase: { k: SNATCH, o: hold(3.2, { add: shake(0.6, 0.9) }) }, stagger: { k: KNEEL, o: hold(6, { add: sob }) } };

const wild = (k: Key[]) => harder(k, 0.05, 0.1, 0.7), whole = (m: Move): Move => ({ ...m, o: { fullBody: true, ...m.o } });
export const STEWARD_MOVES: MoveSet = {
  intro: revise(whole(scenes.intro!)), phase: revise(whole(scenes.phase!)), stagger: scenes.stagger!,
  al_wax: blow(WAX, { swing: 0.17, follow: 0.2, heft: 0.5 }), al_curfew: blow(CURFEW, { main: 'both', swing: 0.18, follow: 0.13, heft: 0.7, lead: 0.7 }), al_close: blow(DRAPE, { main: 'both', swing: 0.22, follow: 0.2, heft: 0.4 }), al_curtain: blow(CURTAIN, { main: 'both', swing: 0.18, follow: 0.2, sustain: true, heft: 0.4, settle: 0, add: gather }), al_blind: blow(BLIND, { swing: 0.2, follow: 0.2, sustain: true, heft: 0, settle: 0, gaze: 0.3, lead: 0.4 }),
  'al_sweep@2': blow(wild(stiff(SWEEP, 1.5)), { ...dry, main: 'both', swing: 0.17, follow: 0.28, heft: 1 }), 'al_thrust@2': blow(wild(THRUST), { ...dry, swing: 0.13, follow: 0.2, heft: 0.8 }), 'al_slam@2': blow(wild(SLAM), { ...dry, main: 'both', swing: 0.16, follow: 0.13, heft: 1, lead: 0.8 }), 'al_keys@2': blow(wild(THROW), { ...dry, main: 'L', swing: 0.15, follow: 0.24, heft: 0.7 }),
};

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
  if (!dead) { const w = Math.sin(angle(c, 'atem', 1.3 + 0.9 * m.a)); P[C.chest]! -= 0.018 * w * (1 + m.a); P[C.R + 1]! += 0.012 * w; P[C.head]! += 0.014 * Math.sin(t * 1.3 - 0.8); }
  const g = gesture(c, 5.4, 2.4), k = g.k * (1 - m.b), u = g.u * PI2; if (k < 0.001) return;
  if (g.n % 2) { P[C.L]! += (-0.02 - P[C.L]!) * k; P[C.L + 1]! += (-0.06 + 0.03 * Math.sin(u * 2) - P[C.L + 1]!) * k; P[C.L + 2]! += (0.5 - P[C.L + 2]!) * k; P[C.head]! -= 0.12 * k; P[C.head + 1]! += 0.12 * Math.sin(u) * k; } // rückt die Fliege zurecht
  else { P[C.head]! += 0.16 * k; P[C.head + 1]! += 0.5 * k; P[C.L]! += 0.55 * k; P[C.L + 1]! += (-0.3 + 0.05 * Math.sin(u * 3)) * k; P[C.chest]! += 0.04 * k; } // zählt die Schlüssel am Bund
}
