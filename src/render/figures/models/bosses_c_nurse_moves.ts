/**
 * Bewegungen der Amme: Phase 1 sparsam und freundlich, Phase 2 weit und vom Sturm getragen, Phase 3 über die Decke gekrümmt, der rechte Arm schlägt allein.
 * Grundfassung sind die Clips der ersten Phase; `shift` mischt die Fassungen der späteren Phasen darüber. Hände in Armlängen ab Schulter (rechts = -X), Blick nach links = +.
 */
import { turning } from '../anim/turning';
import * as THREE from 'three';
import type { ClipSet, MoveSet, StanceOverride } from '../anim/clips';
import { stancePose } from '../anim/clips';
import { C, bakeClip, newPose, poseOf, sampleClip, type Clip, type ClipOpt, type Key, type Pose } from '../anim/pose';
import type { ExtraCtx } from '../model';
import type { V3 } from '../core/rig';
import { gesture } from './bosses_gesture';
import { shop, type Work } from './wardens_craft';
const angle = turning();

/** Weltnahe Richtung oder Lage ins Brustsystem, p = Summe der Nickwinkel von Hüfte, Rücken, Brust */
const W = (p: number, x: number, y: number, z: number): V3 => [x, y * Math.cos(p) + z * Math.sin(p), z * Math.cos(p) - y * Math.sin(p)];
export const ease = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sway = (p: Pose, u: number, at: number, c: number, a: number, w = 7, d = 2) => { if (u > at) p[c]! += a * Math.sin((u - at) * w) * Math.exp(-(u - at) * d); };

// ---------------------------------------------------------------- Haltungen
export const STANCE1: StanceOverride = { hip: [0, -0.02, 0], hipR: [0.04, -0.1, 0], spine: [0.12, 0, 0.02], chest: [0.12, 0.03, 0.02], head: [-0.4, 0.1, 0.05], R: W(0.28, -0.42, -0.6, 0.44), dR: W(0.28, -0.14, 0.87, 0.47), L: W(0.28, -0.27, -0.38, 0.52), dL: [-1, 0, 0.2], fR: [0, 0, -0.06], fL: [0.01, 0, 0.1] };
/** Aufgerichtet im Sturm, Laterne hoch, die Decke weht am ausgestreckten Arm */
const STANCE2: StanceOverride = { ...STANCE1, hip: [0, 0.02, 0.02], hipR: [0.02, -0.16, 0], spine: [0.0, -0.04, -0.03], chest: [-0.06, -0.04, -0.03], head: [-0.24, 0.12, 0.08], R: W(-0.04, -0.62, -0.26, 0.5), dR: W(-0.04, -0.3, 0.9, 0.3), L: W(-0.04, 0.74, -0.3, 0.26), dL: [0, 0, 1] };
/** Über das Bündel gebeugt, Blick von unten, die offene Laterne weit vom Leib */
const STANCE3: StanceOverride = { ...STANCE1, hip: [0.02, -0.1, 0], hipR: [0.08, 0.14, 0.03], spine: [0.24, 0.05, 0.05], chest: [0.26, 0.04, 0.05], head: [-0.62, -0.02, 0.2], R: W(0.58, -0.62, -0.5, 0.34), dR: W(0.58, -0.42, 0.86, 0.34), L: W(0.58, -0.36, -0.2, 0.5), dL: [-1, 0.2, 0] };

// ---------------------------------------------------------------- Fassungen Phase 1
const SWEEP: Key[] = [
  { u: 0.5, R: [-0.66, -0.25, 0.4], dR: [-0.6, 0.3, 0.6], L: W(0.28, 0.05, -0.38, 0.56), hipR: [0.03, -0.26, 0], spine: [0.1, -0.22, 0], chest: [0.1, -0.3, 0.02], head: [-0.36, 0.5, 0.04] },
  { u: 0.86, R: [-0.76, -0.14, 0.3], dR: [-0.66, 0.06, 0.72], L: W(0.28, 0.1, -0.3, 0.6), hip: [-0.05, -0.05, -0.08], hipR: [0.02, -0.42, 0], spine: [0.1, -0.36, 0], chest: [0.1, -0.5, 0.05], head: [-0.34, 0.95, 0.06] },
  { u: 1.06, R: [-0.18, -0.36, 0.84], dR: [-0.12, -0.08, 0.98], L: W(0.3, 0.2, -0.42, 0.4), hip: [0, -0.09, 0.09], hipR: [0.06, 0.06, 0], spine: [0.16, 0.02, 0], chest: [0.16, 0.02, 0], head: [-0.42, 0, 0], fL: [0.03, 0, 0.26] },
  { u: 1.36, R: [0.34, -0.3, 0.74], dR: [0.5, -0.02, 0.86], L: W(0.3, 0.36, -0.5, 0.1), hip: [0.05, -0.07, 0.07], hipR: [0.05, 0.42, 0], spine: [0.13, 0.36, 0], chest: [0.12, 0.5, -0.05], head: [-0.4, -0.7, 0], fL: [0.03, 0, 0.26] },
  { u: 1.8, R: [0.38, -0.4, 0.66], dR: [0.6, 0.1, 0.78], L: W(0.3, 0.3, -0.52, 0.16), hip: [0.04, -0.05, 0.05], hipR: [0.04, 0.4, 0], spine: [0.12, 0.32, 0], chest: [0.12, 0.44, -0.04], head: [-0.4, -0.6, 0], fL: [0.03, 0, 0.26] },
  { u: 2.45, R: [-0.1, -0.5, 0.62], dR: [0.1, 0.85, 0.5], hipR: [0.04, 0.1, 0], spine: [0.12, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.4, -0.1, 0] }];
const SLAM: Key[] = [
  { u: 0.4, R: W(0.24, -0.34, -0.2, 0.55), dR: W(0.24, -0.06, 1, 0.12), hip: [0, -0.05, 0], spine: [0.12, 0, 0], chest: [0.12, 0, 0], head: [-0.36, 0.1, 0] },
  { u: 0.86, R: [-0.34, 0.34, 0.48], dR: [-0.06, 1, 0], L: W(0, 0.12, -0.34, 0.56), hip: [0, 0.03, -0.05], hipR: [-0.04, -0.14, 0], spine: [-0.04, 0, 0], chest: [-0.1, -0.06, 0], head: [-0.34, 0.14, 0], fR: [0, 0, -0.06, 0.4], fL: [0.01, 0, 0.1, 0.4] },
  { u: 1.06, R: W(0.42, -0.28, -0.62, 0.52), dR: W(0.42, -0.04, 1, 0.1), L: W(0.42, 0.2, -0.36, 0.5), hip: [0, -0.13, 0.03], hipR: [0.08, -0.06, 0], spine: [0.18, 0, 0], chest: [0.18, 0, 0], head: [-0.5, 0.06, 0] },
  { u: 1.36, R: W(0.46, -0.28, -0.6, 0.5), dR: W(0.46, -0.04, 1, 0.08), L: W(0.46, 0.22, -0.32, 0.5), hip: [0, -0.16, 0.03], hipR: [0.1, -0.06, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [-0.52, 0.06, 0] },
  { u: 2.1, R: W(0.36, -0.3, -0.58, 0.48), dR: W(0.36, -0.05, 1, 0.14), hip: [0, -0.08, 0.01], hipR: [0.06, -0.08, 0], spine: [0.15, 0, 0], chest: [0.15, 0, 0], head: [-0.46, 0.08, 0] }];
/** Setzt die Laterne wie eine Teetasse auf den Boden, das Feuer läuft hinaus */
const GROUND: Key[] = [
  { u: 0.45, R: [-0.46, -0.12, 0.5], dR: W(0.2, -0.2, 0.95, 0.2), hip: [0, 0, -0.05], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.3, 0.1, 0] },
  { u: 0.86, R: [-0.42, 0.06, 0.62], dR: W(0.1, -0.12, 0.8, 0.58), L: W(0.1, 0.2, -0.34, 0.5), hip: [0, 0.01, -0.09], hipR: [0, -0.16, 0], spine: [0.02, -0.04, 0], chest: [-0.02, -0.06, 0], head: [-0.24, 0.16, 0] },
  { u: 1.06, R: W(0.76, -0.2, -0.42, 0.84), dR: W(0.76, -0.1, -0.7, 0.72), L: W(0.76, 0.42, -0.2, 0.46), hip: [0, -0.26, 0.06], hipR: [0.18, 0, 0], spine: [0.29, 0.02, 0], chest: [0.29, 0.02, 0], head: [-0.74, 0.02, 0.06], fL: [0.03, 0, 0.24], fR: [0, 0.01, -0.2, 0.6] },
  { u: 1.36, R: W(0.82, -0.2, -0.44, 0.84), dR: W(0.82, -0.1, -0.72, 0.7), L: W(0.82, 0.46, -0.16, 0.44), hip: [0, -0.29, 0.07], hipR: [0.2, 0, 0], spine: [0.31, 0.02, 0], chest: [0.31, 0.02, 0], head: [-0.76, 0.02, 0.1], fL: [0.03, 0, 0.24], fR: [0, 0.01, -0.2, 0.6] },
  { u: 2.0, R: W(0.76, -0.22, -0.42, 0.8), dR: W(0.76, -0.12, -0.62, 0.78), L: W(0.76, 0.36, -0.3, 0.42), hip: [0, -0.24, 0.05], hipR: [0.17, 0, 0], spine: [0.29, 0, 0], chest: [0.29, 0, 0], head: [-0.66, 0.04, 0.1], fL: [0.03, 0, 0.24], fR: [0, 0.01, -0.2, 0.6] }];
/** Hebt die Laterne und sammelt alles Feuer ein: langer Zug nach oben, die freie Hand schützt die Flamme */
const RISE: Key[] = [
  { u: 0.4, R: W(0.44, -0.3, -0.6, 0.6), dR: W(0.44, -0.1, 0.1, 1), L: W(0.44, 0.02, -0.5, 0.56), hip: [0, -0.12, 0.02], hipR: [0.1, -0.06, 0], spine: [0.18, 0, 0], chest: [0.16, 0, 0], head: [-0.2, 0.14, 0] },
  { u: 0.94, R: W(-0.2, -0.3, 0.72, 0.42), dR: W(-0.2, -0.08, 1, 0.06), L: W(-0.2, 0.36, -0.05, 0.62), hip: [0, 0.03, -0.02], hipR: [-0.05, -0.1, 0], spine: [-0.06, 0, 0.03], chest: [-0.12, 0, 0.03], head: [-0.62, 0.1, 0.08], fR: [0, 0, -0.06, 0.4], fL: [0.01, 0, 0.1, 0.3] },
  { u: 1.5, R: W(-0.24, -0.26, 0.8, 0.36), dR: W(-0.24, -0.02, 1, 0), L: W(-0.24, 0.44, 0.1, 0.58), hip: [0, 0.04, -0.03], hipR: [-0.06, -0.1, 0], spine: [-0.08, 0, 0.04], chest: [-0.14, 0, 0.04], head: [-0.66, 0.08, 0.1], fR: [0, 0, -0.06, 0.45], fL: [0.01, 0, 0.1, 0.35] },
  { u: 2.05, R: W(-0.18, -0.3, 0.74, 0.4), dR: W(-0.18, -0.06, 1, 0.04), L: W(-0.18, 0.38, -0.02, 0.58), hip: [0, 0.02, -0.02], hipR: [-0.04, -0.1, 0], spine: [-0.05, 0, 0.03], chest: [-0.1, 0, 0.03], head: [-0.58, 0.1, 0.08] }];
/** Wiegenlied: nur das Gewicht wandert, die Lider sind zu */
const LULL_POSE: Omit<Key, 'u'> = { R: W(0.36, -0.58, -0.56, 0.42), dR: W(0.36, -0.08, 1, 0.06), L: W(0.36, -0.3, -0.36, 0.52), dL: [-1, 0, 0.1], hip: [0, -0.03, 0], hipR: [0.04, 0.05, 0], spine: [0.15, 0.04, 0.02], chest: [0.17, 0.08, 0.02], head: [0.16, 0.26, 0.16] };
const LULL: Key[] = [{ u: 0.7, ...LULL_POSE }, { u: 2.3, ...LULL_POSE }];
/** Pfeift durch die Finger und winkt die Hunde heran */
const WHISTLE: Key[] = [
  { u: 0.5, R: W(0.24, -0.42, -0.58, 0.44), dR: W(0.24, -0.08, 1, 0.1), L: W(0.24, -0.34, 0.22, 0.46), dL: [-0.4, 0.9, 0], hip: [0, -0.04, 0], spine: [0.1, 0, 0], chest: [0.12, 0.02, 0], head: [-0.14, 0.06, 0] },
  { u: 0.9, R: W(0.06, -0.44, -0.56, 0.42), dR: W(0.06, -0.08, 1, 0.1), L: W(0.06, -0.34, 0.24, 0.44), dL: [-0.4, 0.9, 0], hip: [0, 0.01, -0.05], hipR: [-0.02, -0.1, 0], spine: [0.02, 0, 0], chest: [-0.02, 0.02, 0], head: [-0.2, 0.06, 0] },
  { u: 1.06, R: W(0.0, -0.44, -0.54, 0.4), dR: W(0, -0.1, 1, 0.08), L: W(0, -0.34, 0.26, 0.42), dL: [-0.4, 0.9, 0], hip: [0, 0.03, -0.03], hipR: [-0.04, -0.1, 0], spine: [-0.03, 0, 0], chest: [-0.08, 0.04, 0], head: [-0.56, 0.04, 0] },
  { u: 1.6, R: W(0.0, -0.44, -0.54, 0.4), dR: W(0, -0.1, 1, 0.08), L: W(0, -0.32, 0.26, 0.42), dL: [-0.4, 0.9, 0], hip: [0, 0.03, -0.03], hipR: [-0.04, 0, 0], spine: [-0.03, 0.06, 0], chest: [-0.08, 0.1, 0], head: [-0.54, -0.2, 0] },
  { u: 2.1, L: W(0.16, 0.7, 0.18, 0.56), dL: [0.3, 0.6, 0.6], spine: [0.08, 0.14, 0], chest: [0.06, 0.2, 0], head: [-0.4, 0.1, 0.06] }, { u: 2.5, L: W(0.26, 0.42, -0.3, 0.6), dL: [-0.4, 0.2, 0.8], spine: [0.1, 0.04, 0], chest: [0.1, 0.06, 0] }];
/** Der leere Schlitten: holt mit der Decke am langen Arm weit hinten aus und zeigt ihm quer durch den Hof die Bahn, als hielte sie noch die Zügel */
const REINS: Key[] = [
  { u: 0.42, L: [0.72, -0.1, 0.1], dL: [0.6, 0.2, 0.4], R: W(0.1, -0.5, -0.48, 0.46), dR: W(0.1, -0.12, 1, 0.1), hip: [0.07, -0.06, -0.03], hipR: [0.04, 0.3, -0.04], spine: [0.08, 0.2, -0.04], chest: [0.04, 0.28, -0.06], head: [-0.24, -0.1, 0.1] },
  { u: 0.86, L: [0.74, 0.3, -0.4], dL: [0.5, 0.7, -0.3], R: W(0.0, -0.46, -0.44, 0.52), dR: W(0.0, -0.06, 1, 0.14), hip: [0.13, -0.1, -0.08], hipR: [0, 0.56, -0.06], spine: [0.02, 0.34, -0.08], chest: [-0.06, 0.5, -0.12], head: [-0.2, -0.1, 0.16] },
  { u: 1.06, L: [0.2, 0.2, 0.92], dL: [0, 0.3, 1], R: W(0.1, -0.6, -0.42, 0.3), dR: W(0.1, -0.2, 0.97, 0.06), hip: [-0.02, -0.12, 0.08], hipR: [0.08, -0.04, 0], spine: [0.1, -0.06, 0], chest: [0.08, -0.08, 0], head: [-0.36, 0.1, 0] },
  { u: 1.36, L: [-0.5, 0.06, 0.74], dL: [-0.8, 0.1, 0.5], R: W(0.1, -0.72, -0.36, 0.08), dR: W(0.1, -0.34, 0.94, 0), hip: [-0.12, -0.08, 0.08], hipR: [0.06, -0.46, 0.04], spine: [0.08, -0.32, 0.04], chest: [0.06, -0.46, 0.08], head: [-0.32, 0.7, 0] },
  { u: 1.9, L: [-0.44, -0.2, 0.68], dL: [-0.7, 0, 0.6], hip: [-0.08, -0.04, 0.05], hipR: [0.04, -0.44, 0.02], spine: [0.06, -0.26, 0.02], chest: [0.04, -0.38, 0.04], head: [-0.3, 0.2, 0.08] },
  { u: 2.5, L: [0.5, -0.4, 0.5], dL: [0.2, 0, 1], hipR: [0.03, -0.2, 0], spine: [0.04, -0.06, 0], chest: [0, -0.08, 0] }];
/** Schwenkt die Laterne wie ein Weihrauchfass von hinten unten nach vorn, Glut fliegt */
const THROW: Key[] = [
  { u: 0.5, R: [-0.66, -0.6, 0.1], dR: [-0.6, -0.5, 0.3], L: W(0.28, 0.12, -0.3, 0.6), hip: [0, -0.05, -0.05], hipR: [0.03, -0.3, 0], spine: [0.12, -0.16, 0], chest: [0.12, -0.24, 0], head: [-0.36, 0.44, 0] },
  { u: 0.86, R: [-0.78, -0.48, -0.1], dR: [-0.92, -0.36, 0.1], L: W(0.24, 0.16, -0.16, 0.66), hip: [0, -0.07, -0.1], hipR: [0, -0.42, 0], spine: [0.08, -0.24, 0], chest: [0.08, -0.36, 0.04], head: [-0.34, 0.76, 0] },
  { u: 1.06, R: [-0.24, -0.02, 0.94], dR: [-0.05, 0.2, 0.98], L: W(0.28, 0.4, -0.5, 0.06), hip: [0, -0.05, 0.12], hipR: [0.06, 0.12, 0], spine: [0.14, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.4, -0.1, 0], fL: [0.03, 0, 0.26] },
  { u: 1.36, R: [-0.16, 0.42, 0.82], dR: [0.1, 0.85, 0.5], L: W(0.2, 0.46, -0.5, -0.1), hip: [0, -0.02, 0.13], hipR: [0.04, 0.14, 0], spine: [0.08, 0.08, 0], chest: [0.02, 0.12, 0], head: [-0.34, -0.12, 0], fL: [0.03, 0, 0.26] },
  { u: 2.1, R: [-0.3, -0.1, 0.72], dR: [-0.05, 0.9, 0.34], hip: [0, -0.03, 0.06], hipR: [0.04, 0.06, 0], spine: [0.1, 0.04, 0], chest: [0.1, 0.06, 0], fL: [0.03, 0, 0.18] }];
/** Kleiner Hieb mit der Krücke, als schöbe sie ein Kind beiseite */
const TAP: Key[] = [
  { u: 0.86, R: [-0.5, 0.2, -0.1], dR: [-0.3, 0.86, -0.4], hip: [0, 0, -0.07], hipR: [0, -0.3, 0], spine: [0.06, -0.14, 0], chest: [0.02, -0.24, 0], head: [-0.32, 0.5, 0] },
  { u: 1.06, R: [-0.16, -0.12, 0.92], dR: [0.05, 0.02, 1], hip: [0, -0.07, 0.1], hipR: [0.08, 0.1, 0], spine: [0.17, 0.06, 0], chest: [0.18, 0.1, 0], head: [-0.46, -0.1, 0], fL: [0.03, 0, 0.24] },
  { u: 1.36, R: [0.05, -0.42, 0.78], dR: [0.3, -0.5, 0.8], hip: [0, -0.1, 0.1], hipR: [0.1, 0.18, 0], spine: [0.2, 0.1, 0], chest: [0.22, 0.16, 0], head: [-0.5, -0.24, 0], fL: [0.03, 0, 0.24] }, { u: 2.1, R: [-0.24, -0.4, 0.66], dR: [0, 0.7, 0.7], fL: [0.03, 0, 0.16] }];
/** Auftritt: über die Decke gebeugt, hebt den Kopf, leuchtet dem Gast ins Gesicht – ist es das Kind? –, nickt freundlich */
const INTRO: Key[] = [
  { u: 0.01, R: W(0.62, -0.36, -0.62, 0.3), dR: W(0.62, -0.1, 1, 0.08), L: W(0.62, -0.3, -0.36, 0.5), hip: [0, -0.07, 0], hipR: [0.08, 0.1, 0], spine: [0.26, 0.05, 0.02], chest: [0.28, 0.08, 0.02], head: [0.26, 0.2, 0.14] },
  { u: 0.09, R: W(0.62, -0.36, -0.62, 0.3), dR: W(0.62, -0.16, 1, 0.08), L: W(0.62, -0.3, -0.3, 0.5), hip: [0.09, -0.08, 0], hipR: [0.08, 0.14, 0.05], spine: [0.26, 0.07, 0.06], chest: [0.28, 0.12, 0.08], head: [0.24, 0.24, 0.22] },
  { u: 0.2, R: W(0.62, -0.36, -0.62, 0.3), dR: W(0.62, -0.02, 1, 0.08), L: W(0.62, -0.28, -0.38, 0.5), hip: [-0.08, -0.08, 0], hipR: [0.08, 0.04, -0.05], spine: [0.26, 0.02, -0.06], chest: [0.28, 0.02, -0.08], head: [0.3, 0.16, -0.02] },
  { u: 0.31, R: W(0.62, -0.36, -0.62, 0.3), dR: W(0.62, -0.1, 1, 0.08), L: W(0.62, -0.26, -0.26, 0.52), hip: [0.05, -0.09, 0], hipR: [0.08, 0.1, 0.03], spine: [0.28, 0.05, 0.03], chest: [0.3, 0.08, 0.03], head: [0.34, 0.26, 0.2] },
  { u: 0.44, R: W(0.4, -0.38, -0.5, 0.46), dR: W(0.4, -0.12, 0.95, 0.26), L: W(0.4, -0.12, -0.44, 0.48), hip: [0, -0.04, 0], hipR: [0.06, 0, 0], spine: [0.17, 0.02, 0], chest: [0.17, 0.02, 0], head: [-0.36, 0.06, 0] },
  { u: 0.58, R: W(0.32, -0.22, 0.16, 0.86), dR: W(0.32, -0.04, 0.86, 0.5), L: W(0.32, 0.04, -0.4, 0.5), hip: [0, -0.02, 0.09], hipR: [0.08, -0.12, 0], spine: [0.12, -0.03, 0], chest: [0.12, -0.03, 0], head: [-0.42, 0.1, 0.22], fL: [0.02, 0, 0.16] },
  { u: 0.74, R: W(0.34, -0.2, 0.18, 0.88), dR: W(0.34, 0, 0.86, 0.5), L: W(0.34, 0.04, -0.38, 0.5), hip: [0, -0.02, 0.1], hipR: [0.08, -0.12, 0], spine: [0.13, -0.03, 0], chest: [0.13, -0.03, 0], head: [-0.42, 0.06, -0.2], fL: [0.02, 0, 0.16] }, { u: 0.8, head: [-0.44, 0.1, 0.12], R: W(0.34, -0.24, 0.1, 0.84) },
  { u: 0.86, R: W(0.38, -0.34, -0.3, 0.6), dR: W(0.38, -0.1, 0.9, 0.42), hip: [0, -0.06, 0.03], hipR: [0.08, -0.1, 0], spine: [0.15, 0, 0], chest: [0.15, 0, 0], head: [-0.02, 0.08, 0.06] }, { u: 0.94, head: [-0.36, 0.1, 0.05] }];
/** Phase 2: hält die Haube noch fest, dann reißt der Sturm sie fort und die Amme richtet sich darin auf */
const TEMPEST: Key[] = [
  { u: 0.1, R: W(0.5, -0.4, -0.4, 0.36), dR: W(0.5, -0.1, 1, 0), L: W(0.5, -0.12, 0.5, 0.42), dL: [-0.3, 0.9, 0.2], hip: [0, -0.1, -0.03], hipR: [0.1, 0.06, 0], spine: [0.2, 0.04, 0.03], chest: [0.22, 0.04, 0.03], head: [0.02, 0.1, 0.1] },
  { u: 0.26, R: W(0.6, -0.36, -0.42, 0.34), dR: W(0.6, -0.1, 1, 0), L: W(0.6, -0.14, 0.5, 0.4), dL: [-0.3, 0.9, 0.2], hip: [0, -0.16, -0.04], hipR: [0.12, 0.12, 0], spine: [0.25, 0.06, 0.05], chest: [0.26, 0.06, 0.05], head: [0.16, 0.1, 0.16] },
  { u: 0.35, R: W(-0.28, -0.66, 0.6, 0.2), dR: W(-0.28, -0.4, 0.95, 0), L: W(-0.28, 0.84, 0.36, 0.08), dL: [0.6, 0.6, 0.2], hip: [0, 0.06, -0.03], hipR: [-0.08, -0.1, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.34, 0.1, 0.06], jaw: 1 },
  { u: 0.45, hip: [0.08, 0.02, -0.06], hipR: [-0.06, 0.12, 0.06], spine: [-0.08, 0.08, 0.06], chest: [-0.12, 0.14, 0.08], head: [-0.3, -0.1, 0.12], R: W(-0.2, -0.74, 0.44, 0.24), L: W(-0.2, 0.8, 0.5, -0.1) }, { u: 0.56, hip: [-0.08, 0.08, 0.02], hipR: [-0.1, -0.24, -0.06], spine: [-0.14, -0.1, -0.06], chest: [-0.22, -0.18, -0.08], head: [-0.36, 0.3, -0.06], R: W(-0.32, -0.62, 0.72, 0.16), L: W(-0.32, 0.88, 0.16, 0.3) },
  { u: 0.68, R: W(-0.24, -0.7, 0.56, 0.24), dR: W(-0.24, -0.44, 0.92, 0.05), L: W(-0.24, 0.86, 0.3, 0.14), dL: [0.6, 0.6, 0.2], hip: [0, 0.07, -0.02], hipR: [-0.07, -0.16, 0], spine: [-0.1, -0.03, 0], chest: [-0.17, -0.04, 0], head: [-0.22, 0.16, 0.1], jaw: 1 },
  { u: 0.86, R: W(0, -0.62, -0.1, 0.5), dR: W(0, -0.3, 0.9, 0.3), L: W(0, 0.76, -0.16, 0.3), hip: [0, 0.02, 0.02], hipR: [0.02, -0.16, 0], spine: [0, -0.04, 0], chest: [-0.03, -0.04, 0], head: [-0.24, 0.12, 0.08] }];
/** Phase 3: schlägt die Laterne auf, damit alles Feuer zum Kind kann, kauert darüber und steht verändert wieder auf */
const RUPTURE: Key[] = [
  { u: 0.12, R: W(0.6, -0.4, -0.5, 0.34), dR: W(0.6, -0.1, 1, 0), hip: [0.05, -0.2, 0], hipR: [0.12, 0.1, 0.06], spine: [0.26, 0.04, 0.06], chest: [0.26, 0.04, 0.06], head: [0.1, 0.1, 0.2] },
  { u: 0.25, R: [-0.4, 0.84, 0.1], dR: [-0.1, 0.8, -0.6], hip: [0, 0.02, -0.05], hipR: [-0.02, -0.1, 0], spine: [0.02, -0.06, 0], chest: [-0.02, -0.1, 0], head: [-0.4, 0.2, 0.06] },
  { u: 0.325, R: W(0.86, -0.3, -0.34, 0.86), dR: W(0.86, -0.14, -0.66, 0.74), hip: [0, -0.3, 0.06], hipR: [0.2, 0.04, 0], spine: [0.33, 0.03, 0], chest: [0.33, 0.03, 0], head: [-0.5, 0.06, 0.1] },
  { u: 0.52, R: W(0.98, -0.4, -0.34, 0.74), dR: W(0.98, -0.3, -0.6, 0.76), hip: [0.02, -0.34, 0.04], hipR: [0.22, 0.12, 0.03], spine: [0.38, 0.06, 0.05], chest: [0.38, 0.06, 0.05], head: [0.12, 0.14, 0.2] },
  { u: 0.68, R: W(0.9, -0.44, -0.36, 0.7), dR: W(0.9, -0.3, -0.5, 0.8), hip: [0.02, -0.3, 0.03], hipR: [0.2, 0.12, 0.03], spine: [0.35, 0.06, 0.05], chest: [0.35, 0.06, 0.05], head: [-0.1, 0.1, 0.2] },
  { u: 0.86, R: W(0.4, -0.7, 0.16, 0.36), dR: W(0.4, -0.4, 0.9, 0.2), hip: [0.02, -0.06, 0], hipR: [0.06, 0.1, 0.03], spine: [0.17, 0.05, 0.05], chest: [0.17, 0.04, 0.05], head: [-0.56, 0, 0.24] }];
/** Sinkt am Stab auf ein Knie */
const KNEEL: Key[] = [
  { u: 0.05, R: W(0, -0.5, 0.06, 0.42), dR: W(0, -0.3, 1, -0.1), L: W(0, 0.5, 0, 0.3), hip: [0, 0.02, -0.12], hipR: [-0.08, 0, 0], spine: [-0.08, 0, 0.04], chest: [-0.12, 0, 0.05], head: [-0.6, 0, 0.14] },
  { u: 0.17, R: W(0.5, -0.3, 0.12, 0.62), dR: W(0.5, -0.06, 1, 0.08), L: W(0.5, 0.12, -0.6, 0.5), hip: [0, -0.52, 0], hipR: [0.12, 0.05, 0], spine: [0.22, 0, 0.04], chest: [0.24, 0, 0.05], head: [0.02, 0, 0.1], fR: [0, 0.02, -0.46, 1.2], fL: [0.02, 0, 0.18] },
  { u: 0.24, R: W(0.62, -0.3, 0.16, 0.6), dR: W(0.62, -0.1, 1, 0.06), L: W(0.62, 0.0, -0.6, 0.5), hip: [0, -0.49, 0], hipR: [0.14, 0.05, 0], spine: [0.27, 0, 0.05], chest: [0.3, 0, 0.06], head: [0.2, 0.04, 0.14], fR: [0, 0.02, -0.46, 1.2], fL: [0.02, 0, 0.18] },
  { u: 0.78, R: W(0.56, -0.3, 0.14, 0.6), dR: W(0.56, -0.1, 1, 0.06), L: W(0.56, 0.0, -0.58, 0.5), hip: [0, -0.5, 0], hipR: [0.12, 0.05, 0], spine: [0.24, 0, -0.03], chest: [0.26, 0, -0.04], head: [0.06, 0.04, -0.1], fR: [0, 0.02, -0.46, 1.2], fL: [0.02, 0, 0.18] },
  { u: 0.9, R: W(0.4, -0.34, -0.2, 0.56), dR: W(0.4, -0.08, 1, 0.1), hip: [0, -0.2, 0.02], hipR: [0.08, 0, 0], spine: [0.17, 0, 0], chest: [0.17, 0, 0], head: [-0.3, 0.06, 0], fR: [0, 0.01, -0.2, 0.5], fL: [0.02, 0, 0.16] }];
const heavy = (p: Pose, t: number, u: number) => { const k = ease(u, 0.2, 0.3) * (1 - ease(u, 0.74, 0.86)); p[C.chest]! += 0.05 * Math.sin(t * 3.4) * k; p[C.head]! -= 0.04 * Math.sin(t * 3.4 - 0.6) * k; p[C.hip + 1]! += 0.008 * Math.sin(t * 3.4) * k; };
/** Tod: sieht noch einmal in die Flamme, setzt sich, stellt die Laterne ab und hält die Decke mit beiden Armen */
const REST: Key[] = [
  { u: 0.1, R: W(0.24, -0.3, -0.2, 0.66), dR: W(0.24, -0.04, 0.94, 0.3), hip: [0.03, -0.02, 0], spine: [0.1, 0, 0.03], chest: [0.1, -0.04, 0.03], head: [-0.22, -0.22, 0.02] },
  { u: 0.24, R: W(0.34, -0.36, -0.2, 0.6), dR: W(0.34, -0.1, 0.98, 0.14), L: W(0.34, -0.2, -0.36, 0.5), hip: [0, -0.24, -0.02], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], chest: [0.12, -0.02, 0], head: [0, -0.2, 0], fR: [0, 0.02, -0.3, 0.9], fL: [0, 0, 0.12, 0.2] },
  { u: 0.42, R: W(0.34, -0.5, -0.4, 0.6), dR: W(0.34, -0.3, 0.3, 0.8), L: W(0.34, -0.26, -0.34, 0.5), hip: [0, -0.74, -0.1], hipR: [-0.06, 0, 0], spine: [0.2, 0, 0], chest: [0.2, -0.04, 0], head: [-0.06, -0.3, 0], fR: [0.02, 0.02, -0.42, 1.25], fL: [-0.02, 0.02, -0.38, 1.25] },
  { u: 0.54, R: W(0.44, -0.54, -0.5, 0.6), dR: W(0.44, -0.3, 0.05, 0.9), L: W(0.44, -0.28, -0.32, 0.5), hip: [0, -0.74, -0.1], hipR: [-0.04, -0.06, 0], spine: [0.24, -0.04, -0.03], chest: [0.24, -0.06, -0.03], head: [0.1, -0.24, 0], fR: [0.02, 0.02, -0.42, 1.25], fL: [-0.02, 0.02, -0.38, 1.25] },
  { u: 0.72, R: W(0.4, 0.14, -0.44, 0.52), dR: [1, 0, 0.1], L: W(0.4, -0.3, -0.3, 0.5), hip: [0, -0.74, -0.1], hipR: [-0.06, 0.02, 0], spine: [0.22, 0.02, 0.02], chest: [0.24, 0.05, 0.02], head: [0.2, 0.16, 0.12], fR: [0.02, 0.02, -0.42, 1.25], fL: [-0.02, 0.02, -0.38, 1.25] },
  { u: 1, R: W(0.5, 0.16, -0.44, 0.5), dR: [1, 0, 0.1], L: W(0.5, -0.3, -0.3, 0.48), hip: [0, -0.74, -0.1], hipR: [-0.04, 0.02, 0], spine: [0.26, 0.02, 0.03], chest: [0.28, 0.06, 0.03], head: [0.4, 0.2, 0.22], fR: [0.02, 0.02, -0.42, 1.25], fL: [-0.02, 0.02, -0.38, 1.25] }];

const wide = (keys: Key[]): Key[] => keys.map((k) => ({ ...k, u: k.u * 3 })), /** wiegt sich von Fuß zu Fuß; alle paar Takte beugt sie sich über die Decke, dann sieht sie auf und singt in den Hof */ lullaby = (p: Pose, t: number, u: number) => {
  const k = ease(u, 0.2, 0.5) * (1 - ease(u, 2.1, 2.8)), a = Math.sin(t * 1.35), b = Math.sin(t * 1.35 - 0.5), d = Math.sin(t * 1.35 - 1), n = Math.sin(t * 0.45 - 0.8), up = n > 0 ? n * n * (3 - 2 * n) : 0, low = n < 0 ? n * n * (3 + 2 * n) : 0;
  p[C.hip]! += 0.1 * a * k; p[C.hip + 1]! += (0.03 * Math.cos(t * 2.7) - 0.02) * k; p[C.hipR + 1]! += 0.12 * b * k; p[C.hipR + 2]! += 0.07 * a * k; p[C.spine + 2]! += 0.08 * b * k; p[C.chest + 1]! += 0.14 * d * k; p[C.chest + 2]! += 0.08 * d * k; p[C.head + 2]! += 0.12 * Math.sin(t * 1.35 - 1.4) * k; p[C.L + 1]! += (0.06 * Math.cos(t * 1.35) + 0.08 * low) * k; p[C.R + 1]! += 0.05 * b * k; p[C.dR]! += 0.12 * d * k;
  p[C.spine]! += (0.1 * low - 0.08 * up) * k; p[C.chest]! += (0.12 * low - 0.16 * up) * k; p[C.head]! += (0.2 * low - 0.5 * up) * k; p[C.head + 1]! -= 0.3 * up * k; p[C.jaw]! += up * k * (0.5 + 0.4 * Math.sin(t * 5)); p[C.R + 1]! += 0.22 * up * k;
};
/** Zuletzt wiegt sie die Decke noch, immer langsamer, bis sie still sitzt */
const hush = (p: Pose, t: number) => { const k = ease(t, 1.7, 2.3) * (1 - 0.7 * ease(t, 3, 5)), a = Math.sin(t * 2.1), b = Math.sin(t * 2.1 - 0.6); p[C.hip]! += 0.03 * a * k; p[C.spine + 2]! += 0.06 * a * k; p[C.chest + 2]! += 0.07 * b * k; p[C.chest + 1]! += 0.05 * b * k; p[C.head + 2]! += 0.06 * Math.sin(t * 2.1 - 1.1) * k; p[C.L + 1]! += 0.03 * Math.cos(t * 2.1) * k; };
const gather = (p: Pose, t: number, u: number) => { if (u < 1) { const k = u * u; p[C.R]! += Math.sin(t * 31) * 0.01 * k; p[C.dR]! += Math.sin(t * 23) * 0.012 * k; } };
const A = shop(STANCE1).blow, own = (heft: number, o: Work = {}): Work => ({ raw: true, heft, fullBody: false, blend: 0.16, swing: 0.2, follow: 0.18, dip: 0.22, bold: 1.35, gaze: 0, ...o });
/** Schwung mit der Laterne: Sie pendelt vor und zurück, ehe die Amme sie herumzieht */
const SWINGS = A(SWEEP, own(0.7, { side: 1 })), SLAMS = A(SLAM, own(0.9, { add: gather })), THROWS = A(THROW, own(0.5, { side: 0.5 }));
export const CLIPS: ClipSet = {
  sweep: SWINGS, attack1: A(TAP, own(0.4)), attack2: SWINGS, attack3: SLAMS, heavy: SLAMS, slam: SLAMS,
  castGround: A(GROUND, own(0.35, { fullBody: true, swing: 0.18 })), castUp: { k: RISE, o: { blend: 0.18, add: gather } }, cast: THROWS, throw: THROWS, channel: { k: LULL, o: { blend: 0.35, add: lullaby } }, summon: { k: WHISTLE, o: { blend: 0.2, add: (p, _t, u) => sway(p, u, 2.0, C.L + 1, 0.1, 12, 3) } },
  roar: { k: wide(INTRO), o: { blend: 0.2, fullBody: true } }, shout: { k: WHISTLE, o: { blend: 0.2 } }, stagger: { k: KNEEL, o: { phased: false, dur: 1.4, fullBody: true, blend: 0.1, add: heavy } }, death: { k: REST, o: { phased: false, dur: 2.7, fix: true, hold: true, fullBody: true, blend: 0.18, add: hush } },
};
export const MOVES: MoveSet = { intro: { k: INTRO, o: { phased: false, dur: 2.6, fullBody: true, blend: 0.05 } }, phase: { k: TEMPEST, o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18 } }, stagger: { k: KNEEL, o: { phased: false, dur: 3.6, fullBody: true, blend: 0.1, add: heavy } }, ed_sledge: A(REINS, own(0.4, { side: -1 })) };

// ---------------------------------------------------------------- Fassungen der späteren Phasen
type Table = Record<string, { k: Key[] }>;
/** Phase 2: der Sturm holt weiter aus und trägt sie, der linke Arm schlägt mit der Decke mit */
const SECOND: Table = {
  sweep: { k: [ // hoch angesetzt, der ganze Leib dreht mit dem Wind
    { u: 0.5, R: [-0.72, 0.3, 0.3], dR: [-0.6, 0.6, 0.5], L: [0.3, -0.1, 0.8], hipR: [0, -0.36, 0], spine: [-0.03, -0.3, 0], chest: [-0.08, -0.36, 0.06], head: [-0.2, 0.6, 0.04] },
    { u: 0.86, R: [-0.78, 0.36, 0.14], dR: [-0.66, 0.4, 0.6], L: [0.06, 0.02, 0.92], hip: [-0.06, 0.02, -0.12], hipR: [-0.04, -0.56, 0], spine: [-0.06, -0.44, 0], chest: [-0.12, -0.6, 0.12], head: [-0.18, 1.15, 0.06] },
    { u: 1.06, R: [-0.22, -0.16, 0.92], dR: [-0.14, -0.24, 0.96], L: [0.6, -0.1, 0.4], hip: [0, -0.08, 0.12], hipR: [0.08, 0.04, 0], spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [-0.32, 0, 0] },
    { u: 1.36, R: [0.3, -0.42, 0.76], dR: [0.42, -0.24, 0.86], L: [0.84, 0.16, -0.3], hip: [0.07, -0.08, 0.1], hipR: [0.06, 0.55, 0], spine: [0.08, 0.44, 0], chest: [0.1, 0.62, -0.08], head: [-0.32, -0.9, 0] },
    { u: 1.8, R: [0.38, -0.4, 0.66], dR: [0.55, 0.05, 0.8], L: [0.8, 0.24, -0.36], hip: [0.06, -0.05, 0.07], hipR: [0.04, 0.55, 0], spine: [0.06, 0.42, 0], chest: [0.06, 0.56, -0.06], head: [-0.3, -0.8, 0] },
    { u: 2.45, R: [-0.3, -0.3, 0.66], dR: [0, 0.9, 0.4], L: [0.7, -0.1, 0.2], hipR: [0.02, 0.14, 0], spine: [0.02, 0.1, 0], chest: [0, 0.12, 0], head: [-0.26, -0.1, 0] }] },
  slam: { k: [
    { u: 0.4, R: [-0.5, 0.1, 0.5], dR: [-0.1, 1, 0.1], L: [0.7, 0, 0.4], hip: [0, -0.04, 0], head: [-0.26, 0.1, 0] },
    { u: 0.86, R: [-0.42, 0.74, 0.3], dR: [-0.05, 1, -0.05], L: [0.6, 0.62, 0.2], hip: [0, 0.12, -0.05], hipR: [-0.08, -0.14, 0], spine: [-0.12, 0, 0], chest: [-0.2, -0.04, 0], head: [-0.4, 0.12, 0] },
    { u: 1.06, R: W(0.46, -0.34, -0.6, 0.5), dR: W(0.46, -0.04, 1, 0.1), L: W(0.46, 0.7, -0.5, 0.3), hip: [0, -0.17, 0.05], hipR: [0.12, -0.04, 0], spine: [0.18, 0, 0], chest: [0.18, 0, 0], head: [-0.52, 0.04, 0] },
    { u: 1.36, R: W(0.52, -0.34, -0.58, 0.48), dR: W(0.52, -0.04, 1, 0.1), L: W(0.52, 0.76, -0.36, 0.1), hip: [0, -0.2, 0.05], hipR: [0.14, -0.04, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [-0.56, 0.04, 0] },
    { u: 2.1, R: W(0.24, -0.5, -0.44, 0.46), dR: W(0.24, -0.14, 0.98, 0.14), hip: [0, -0.06, 0.02], spine: [0.08, 0, 0], chest: [0.08, 0, 0], head: [-0.38, 0.08, 0] }] },
  castUp: { k: [
    { u: 0.4, R: W(0.2, -0.7, -0.5, 0.36), dR: W(0.2, -0.6, 0.3, 0.7), L: W(0.2, 0.7, -0.6, 0.3), hip: [0, -0.12, 0], hipR: [0.06, -0.3, 0], spine: [0.08, -0.12, 0], chest: [0.08, -0.16, 0], head: [-0.3, 0.3, 0] },
    { u: 0.94, R: W(-0.3, -0.36, 0.86, 0.14), dR: W(-0.3, -0.06, 1, 0), L: W(-0.3, 0.66, 0.6, 0.2), dL: [0.3, 0.9, 0], hip: [0, 0.1, -0.03], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0], head: [-0.6, 0, 0.06] },
    { u: 1.5, R: W(-0.34, -0.3, 0.92, 0.1), dR: W(-0.34, 0, 1, 0), L: W(-0.34, 0.72, 0.62, 0.05), dL: [0.3, 0.9, 0], hip: [0, 0.12, -0.03], hipR: [-0.09, 0.2, 0], spine: [-0.12, 0.08, 0], chest: [-0.2, 0.1, 0], head: [-0.62, 0, 0.08] },
    { u: 2.05, R: W(-0.2, -0.4, 0.7, 0.24), dR: W(-0.2, -0.1, 1, 0.04), L: W(-0.2, 0.76, 0.3, 0.2), hip: [0, 0.06, -0.01], hipR: [-0.04, 0, 0], spine: [-0.07, 0, 0], chest: [-0.12, 0, 0], head: [-0.44, 0.06, 0.08] }] },
  throw: { k: [ // schaufelt mit dem linken Arm Schnee aus dem Sturm, die Laterne bleibt stehen
    { u: 0.5, L: [0.72, -0.6, 0.0], dL: [0.4, -0.7, 0], R: W(0.1, -0.5, -0.46, 0.46), dR: W(0.1, -0.16, 1, 0.1), hip: [0.03, -0.1, -0.04], hipR: [0.05, 0.3, 0], spine: [0.08, 0.16, -0.06], chest: [0.08, 0.26, -0.08], head: [-0.36, -0.4, 0] },
    { u: 0.86, L: [0.7, -0.42, -0.58], dL: [0.4, -0.3, -0.8], R: W(0.1, -0.46, -0.44, 0.52), dR: W(0.1, -0.1, 1, 0.14), hip: [0.03, -0.12, -0.1], hipR: [0.04, 0.5, 0], spine: [0.06, 0.26, -0.06], chest: [0.06, 0.42, -0.1], head: [-0.34, -0.8, 0] },
    { u: 1.06, L: [0.14, 0.02, 0.96], dL: [-0.1, 0.4, 0.9], R: W(0.1, -0.66, -0.4, 0.2), dR: W(0.1, -0.3, 0.95, 0), hip: [0, -0.05, 0.12], hipR: [0.08, -0.12, 0], spine: [0.12, -0.12, 0], chest: [0.1, -0.16, 0], head: [-0.4, 0.1, 0] },
    { u: 1.36, L: [-0.3, 0.42, 0.8], dL: [-0.6, 0.7, 0.4], R: W(0, -0.72, -0.36, 0.06), dR: W(0, -0.36, 0.93, 0), hip: [0, 0, 0.12], hipR: [0.06, -0.3, 0], spine: [0.06, -0.22, 0.03], chest: [0.02, -0.34, 0.05], head: [-0.36, 0.46, 0] },
    { u: 2.1, L: [0.5, 0, 0.66], hip: [0, 0, 0.05], hipR: [0.03, -0.18, 0], spine: [0.02, -0.08, 0], chest: [0, -0.1, 0], head: [-0.3, 0.2, 0] }] },
  roar: { k: wide(TEMPEST) }, phase: { k: TEMPEST },
};
{ const B2 = shop(STANCE2).blow; for (const n of ['sweep', 'slam', 'throw'] as const) SECOND[n] = B2(SECOND[n]!.k, own(1, { bold: 1.25 })); }
SECOND.cast = SECOND.throw!; SECOND.attack2 = SECOND.sweep!; SECOND.heavy = SECOND.attack3 = SECOND.slam!;
/** Phase 3: links nur noch die Decke, rechts rohe Hiebe von oben */
const THIRD: Table = {
  slam: { k: [ // schlägt die offene Laterne selbst auf den Boden
    { u: 0.45, R: [-0.6, 0.3, 0.3], dR: [-0.2, 0.9, 0], hip: [0, -0.02, -0.03], hipR: [0.02, 0, 0.02], spine: [0.12, 0, 0.03], chest: [0.1, -0.06, 0.03], head: [-0.5, 0.06, 0.16] },
    { u: 0.86, R: [-0.36, 0.88, -0.1], dR: [-0.05, 0.62, -0.78], hip: [0, 0.04, -0.08], hipR: [-0.04, -0.12, 0], spine: [0.02, -0.06, 0.02], chest: [-0.04, -0.14, 0.02], head: [-0.42, 0.24, 0.1] },
    { u: 1.06, R: W(0.88, -0.24, -0.36, 0.88), dR: W(0.88, -0.08, -0.64, 0.78), hip: [0, -0.26, 0.08], hipR: [0.2, 0.06, 0], spine: [0.34, 0.04, 0.02], chest: [0.34, 0.06, 0.02], head: [-0.8, -0.04, 0.16] },
    { u: 1.36, R: W(0.94, -0.22, -0.38, 0.86), dR: W(0.94, -0.06, -0.68, 0.74), hip: [0, -0.29, 0.08], hipR: [0.22, 0.08, 0], spine: [0.36, 0.04, 0.02], chest: [0.36, 0.06, 0.02], head: [-0.8, -0.06, 0.18] },
    { u: 2.1, R: W(0.76, -0.4, -0.34, 0.74), dR: W(0.76, -0.2, -0.2, 0.95), hip: [0, -0.2, 0.05], hipR: [0.14, 0.1, 0.02], spine: [0.3, 0.05, 0.04], chest: [0.3, 0.05, 0.04], head: [-0.72, 0, 0.2] }] },
  throw: { k: [ // schleudert das Feuer über die Schulter
    { u: 0.5, R: [-0.6, 0.36, 0.1], dR: [-0.3, 0.9, -0.2], hip: [0, -0.06, -0.05], hipR: [0.05, -0.16, 0], spine: [0.16, -0.08, 0.02], chest: [0.12, -0.14, 0.02], head: [-0.52, 0.3, 0.14] },
    { u: 0.86, R: [-0.48, 0.7, -0.42], dR: [-0.2, 0.4, -0.9], hip: [0, -0.04, -0.12], hipR: [0, -0.3, 0], spine: [0.08, -0.16, 0.02], chest: [0.02, -0.26, 0.02], head: [-0.44, 0.54, 0.1] },
    { u: 1.06, R: [-0.22, 0.24, 0.92], dR: [0, 0.16, 0.98], hip: [0, -0.12, 0.1], hipR: [0.12, 0.14, 0], spine: [0.24, 0.08, 0.02], chest: [0.22, 0.12, 0.02], head: [-0.66, -0.14, 0.16] },
    { u: 1.36, R: [-0.16, -0.3, 0.86], dR: [-0.05, -0.42, 0.9], hip: [0, -0.16, 0.11], hipR: [0.16, 0.16, 0], spine: [0.3, 0.09, 0.02], chest: [0.3, 0.12, 0.02], head: [-0.76, -0.3, 0.18] },
    { u: 2.1, R: [-0.4, -0.2, 0.66], dR: [-0.2, 0.7, 0.6], hip: [0, -0.12, 0.04], hipR: [0.1, 0.14, 0.02] }] },
  sweep: { k: SWEEP.map((k) => ({ ...k, ...(k.spine && k.chest && k.head ? { spine: [k.spine[0] + 0.12, k.spine[1], k.spine[2] + 0.03] as V3, chest: [k.chest[0] + 0.12, k.chest[1], k.chest[2] + 0.03] as V3, head: [k.head[0] - 0.24, k.head[1], k.head[2] + 0.14] as V3 } : {}), ...(k.dR && k.u > 1 && k.u < 2 ? { dR: [k.dR[0], k.dR[1] + 0.22, k.dR[2]] as V3 } : {}) })) },
  summon: { k: [ // keine Hand frei: stößt den Stab auf und ruft
    { u: 0.86, R: W(0.4, -0.5, 0.0, 0.46), dR: W(0.4, -0.12, 1, 0), hip: [0, -0.04, -0.02], spine: [0.18, 0.04, 0.05], chest: [0.18, 0.04, 0.05], head: [-0.5, 0, 0.16] }, { u: 1.06, R: W(0.5, -0.42, -0.56, 0.42), dR: W(0.5, -0.08, 1, 0.08), hip: [0, -0.13, 0], spine: [0.2, 0.04, 0.05], chest: [0.2, 0.04, 0.05], head: [-0.76, 0, 0.1] },
    { u: 1.8, R: W(0.4, -0.42, -0.56, 0.42), dR: W(0.4, -0.08, 1, 0.08), hip: [0, -0.1, 0], spine: [0.16, 0.04, 0.05], chest: [0.16, 0.04, 0.05], head: [-0.8, -0.3, 0.1] }, { u: 2.3, head: [-0.74, 0.24, 0.12] }] },
  ed_sledge: { k: [ // keine Hand frei: zieht die Bahn mit der offenen Laterne selbst durch den Schnee
    { u: 0.42, R: [-0.7, -0.4, 0.2], dR: [-0.6, 0.1, 0.8], hip: [-0.06, -0.12, -0.04], hipR: [0.06, -0.2, 0.05], spine: [0.22, -0.1, 0.04], chest: [0.22, -0.2, 0.06], head: [-0.6, 0.2, 0.2] },
    { u: 0.86, R: [-0.78, -0.3, -0.1], dR: [-0.85, -0.1, 0.4], hip: [-0.12, -0.18, -0.08], hipR: [0.06, -0.5, 0.08], spine: [0.24, -0.26, 0.06], chest: [0.22, -0.46, 0.1], head: [-0.6, 0.8, 0.2] },
    { u: 1.06, R: [-0.24, -0.5, 0.82], dR: [-0.1, -0.35, 0.95], hip: [0, -0.2, 0.08], hipR: [0.14, 0.1, 0], spine: [0.3, 0.06, 0.03], chest: [0.3, 0.06, 0.03], head: [-0.76, 0, 0.16] },
    { u: 1.4, R: [0.34, -0.4, 0.72], dR: [0.7, -0.1, 0.7], hip: [0.1, -0.16, 0.08], hipR: [0.12, 0.5, -0.03], spine: [0.28, 0.3, 0], chest: [0.28, 0.46, -0.03], head: [-0.74, -0.5, 0.1] },
    { u: 2.1, R: [0, -0.4, 0.7], dR: [0.2, 0.6, 0.7], hip: [0.04, -0.12, 0.03], hipR: [0.1, 0.3, 0], spine: [0.24, 0.12, 0.03], chest: [0.24, 0.18, 0.03], head: [-0.66, -0.1, 0.18] }] },
  roar: { k: wide(RUPTURE) }, phase: { k: RUPTURE },
};
{ const B3 = shop(STANCE3).blow; for (const n of ['sweep', 'slam', 'throw'] as const) THIRD[n] = B3(THIRD[n]!.k, own(1, { bold: 1.4 })); }
THIRD.cast = THIRD.throw!; THIRD.attack2 = THIRD.sweep!; THIRD.heavy = THIRD.attack3 = THIRD.slam!; THIRD.shout = THIRD.summon!;

const S1 = stancePose('staff', 'frost_nurse', STANCE1), HOLD = new Set(['channel', 'death']);
const POSES = [S1, poseOf(STANCE2, S1), poseOf(STANCE3, S1)], BAKED: Map<string, Clip | null>[] = [new Map(), new Map(), new Map()];
/** Fassung eines Clips in Phase n + 1. Ohne eigene gilt die Grundfassung auf der Haltung der Phase; in der dritten bleibt der linke Arm dabei am Bündel. */
function version(n: number, key: string, act: boolean): Clip | null {
  const m = BAKED[n]!; let c = m.get(key); if (c !== undefined) return c; const base = act ? MOVES[key] : CLIPS[key as keyof ClipSet], own = n ? (n > 1 ? THIRD : SECOND)[key] : undefined;
  if (!base) c = null; else { const { add: _a, ...o } = base.o ?? {}, k = own?.k ?? base.k; c = bakeClip(POSES[n]!, n === 2 && !own && !HOLD.has(key) ? k.map(({ L: _l, dL: _d, ...r }) => r) : k, o); } m.set(key, c); return c;
}
export interface Mood { /** Phase ≥ 2, Phase ≥ 3 (0..1) */ a: number; b: number; at: number; key: string; was: Pose; off: Pose; tail: number; /** Hüfthöhe im Gleiten */ low: number; /** Stabschub durch die Faust */ slide: number; /** so weit steht der Stab auf (0..1), geht gleichmäßig */ plant: number; /** so weit hält er den Rock frei, und das Drehtempo dabei */ clear: THREE.Quaternion; swing: THREE.Vector3; /** Glut 0..2 */ fire: number; /** Bündel statt loser Decke */ wrap: number; lull: number; gale: number; /** Lage des Saums im letzten Bild */ hem: Float64Array; vx: number; vz: number; ax: number; az: number; px: number; pz: number }
const moods = new WeakMap<object, Mood>(), T0 = newPose(), TN = newPose(), D = newPose();
export function mood(c: ExtraCtx): Mood { let m = moods.get(c.S); if (!m) moods.set(c.S, (m = { a: c.phase > 1 ? 1 : 0, b: c.phase > 2 ? 1 : 0, at: -1, key: '', was: newPose(), off: newPose(), tail: 0, low: NaN, slide: 0, plant: 0, clear: new THREE.Quaternion(), swing: new THREE.Vector3(), fire: 1, wrap: c.phase > 2 ? 1 : 0, lull: 0, gale: 0, hem: new Float64Array(64).fill(NaN), vx: 0, vz: 0, ax: 0, az: 0, px: NaN, pz: NaN })); return m; }
/** Mischt die Haltung und Bewegung der jetzigen Phase über die Grundfassung; beim Wechsel des Clips klingt der alte Versatz aus. */
function shift(c: ExtraCtx, m: Mood) {
  const act = !!c.clip && !!MOVES[c.act] && (c.clip === 'roar' || c.clip === 'stagger' || c.clip === 'summon'), key = act ? c.act : c.clip, turn = key === 'phase' || key === 'roar', a = turn ? +(c.phase > 1) : m.a, b = turn ? +(c.phase > 2) : m.b, P = c.P;
  const pose = (n: number, out: Pose) => { const v = key ? version(n, key, act) : null; if (v) sampleClip(v, Math.min(v.end, c.u), out); else out.set(POSES[n]!); }; D.fill(0);
  if (a > 0.001) { pose(0, T0); for (const [n, w] of [[1, a * (1 - b)], [2, b]] as const) if (w > 0.001) { pose(n, TN); for (let i = 0; i < C.N; i++) D[i]! += (TN[i]! - T0[i]!) * w; } }
  if (key !== m.key) { m.key = key; for (let i = 0; i < C.N; i++) m.off[i] = m.was[i]! - D[i]!; m.tail = 1; } m.tail = Math.max(0, m.tail - c.dt / 0.32); const q = m.tail * m.tail * (3 - 2 * m.tail);
  for (let i = 0; i < C.N; i++) { if (i >= C.fR && i < C.two) continue; const v = (m.was[i] = D[i]! + m.off[i]! * q); P[i]! += v; }
}
/** Lebenszeichen: Atem, Gewicht, Gesten; im Sturm gleitet sie ohne Schritt */
export function nurseLife(c: ExtraCtx) {
  const m = mood(c), P = c.P, t = c.t, S = c.S; if (m.at !== c.t) { m.at = c.t; const up = c.phase > 1, last = c.phase > 2, on = c.pt > 20 ? 1 : ease(c.pt, 0.85, 1.7); m.a = Math.max(up ? (last ? 1 : on) : 0, up ? m.a : 0); m.b = last ? Math.max(m.b, on) : 0; }
  let i = 0; for (const h of c.rig.chains) if (h.name.startsWith('gown')) { const k = h.first + h.count - 1, p = S.p[k]!, q = S.q[k]!; m.hem.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); i++; }
  shift(c, m); const idle = c.clip ? 0 : 1, still = idle * Math.max(0, 1 - c.speed * 5), storm = m.a * (1 - m.b), breath = Math.sin(angle(c, 'atem', 1.5 + 0.7 * m.b));
  if (c.clip !== 'death' && c.clip !== 'channel') { P[C.chest]! -= 0.022 * breath * (1 + m.b); P[C.R + 1]! += 0.018 * breath; P[C.L + 1]! += 0.02 * Math.sin(t * 1.5 - 0.6); P[C.head]! += 0.02 * Math.sin(t * 1.5 - 0.9); }
  P[C.hip]! += 0.03 * Math.sin(t * 0.7) * still * (1 - m.a); P[C.hipR + 2]! += 0.025 * Math.sin(t * 0.7) * still; P[C.chest + 2]! -= 0.025 * Math.sin(t * 0.7 - 0.4) * still;
  // Gleiten: die Füße ruhen unter dem Rock, der Leib legt sich gegen den Wind und schwankt mit ihm
  const g = storm * idle; if (Number.isNaN(m.low)) m.low = P[C.hip + 1]!; m.low += (P[C.hip + 1]! - m.low) * (1 - Math.exp(-3 * c.dt));
  if (g > 0.01) { P[C.hip + 1]! += (m.low + 0.05 + 0.03 * Math.sin(t * 1.3) - P[C.hip + 1]!) * g; for (const f of [C.fR, C.fL]) { P[f + 1]! += (0.03 - P[f + 1]!) * g; P[f + 2]! += (-0.02 - P[f + 2]!) * g; P[f + 3]! += (0.35 - P[f + 3]!) * g; } P[C.hipR]! += (0.26 * c.speed + 0.03 * Math.sin(t * 2.1)) * g; P[C.hipR + 2]! += 0.05 * Math.sin(t * 1.1) * g; P[C.head]! -= 0.2 * c.speed * g; P[C.L + 1]! += 0.09 * Math.sin(t * 2.3) * g; P[C.L + 2]! -= (0.3 * c.speed - 0.05 * Math.sin(t * 2.9)) * g; P[C.R + 1]! += 0.04 * Math.sin(t * 1.7) * g; }
  P[C.head + 2]! += 0.03 * Math.sin(t * 1.9) * m.b * idle; P[C.hip]! += 0.035 * Math.sin(t * 1.35) * m.b * still; P[C.chest + 2]! += 0.04 * Math.sin(t * 1.35 - 0.5) * m.b * still; // Phase 3 wiegt sie unablässig
  const q = gesture(c, 5.6, 2.4), w = q.u * Math.PI * 2, k = q.k; if (k < 0.001) return;
  if (q.n % 2) { // rückt die Decke zurecht, sieht nach ihr
    P[C.head]! += 0.46 * k; P[C.head + 1]! += 0.16 * k; P[C.head + 2]! += 0.12 * k; P[C.chest]! += 0.07 * k; P[C.chest + 1]! += 0.12 * k; P[C.L + 1]! += (0.12 + 0.07 * Math.sin(w * 2)) * k; P[C.L]! -= 0.1 * k * (1 - storm); P[C.L + 2]! += 0.03 * Math.sin(w * 2) * k; P[C.hip + 1]! -= 0.02 * k;
  } else { // lauscht: hält inne, hebt die Laterne, dreht das Ohr
    P[C.head + 1]! += (q.n % 4 ? -0.62 : 0.6) * k; P[C.head + 2]! += (q.n % 4 ? 0.26 : -0.24) * k; P[C.head]! += 0.06 * k; P[C.chest + 1]! += (q.n % 4 ? -0.2 : 0.2) * k; P[C.R + 1]! += 0.16 * k; P[C.R + 2]! += 0.1 * k; P[C.hip + 2]! += 0.03 * k; P[C.chest]! += 0.04 * k;
  }
}
