/**
 * Bewegungen des Ertrunkenen Orakels: Es steht nicht, es treibt. Jede Handlung kippt, dreht und trägt den ganzen Leib wie eine Welle; Arme und Kopf folgen, danach treibt er aus.
 * Ausholen 0..1, Wirkteil 1..2, Erholung 2..3; Hände in Armlängen ab Schulter (rechts = -X), root = [Drehung, Neigung, Rolle, Höhe, Drehpunkt].
 */
import { also, tries, within, type Add } from './bosses_labour';
import { arc, seenAt, staged } from './bosses_stage';
import { join } from '../anim/strikes';
import type { MoveSet } from '../anim/clips';
import type { Move } from '../anim/strikes';
import { weighted, type Lead, type Weight } from '../anim/weight';
import { C, poseOf, type Key, type Pose } from '../anim/pose';
import type { ExtraCtx } from '../model';
import { gesture } from './bosses_gesture';
import type { V3 } from '../core/rig';

const sway = (p: Pose, u: number, at: number, c: number, a: number, w = 7, d = 2) => { if (u > at) p[c]! += a * Math.sin((u - at) * w) * Math.exp(-(u - at) * d); };
const quake = (p: Pose, t: number, k: number) => { p[C.R]! += Math.sin(t * 41) * 0.02 * k; p[C.L]! += Math.sin(t * 37) * 0.02 * k; p[C.head + 2]! += Math.sin(t * 33) * 0.02 * k; };
/** beide Arme gespiegelt */
const both = (R: V3, d: V3 = [0, 0.3, 1]) => ({ R, dR: d, L: [-R[0], R[1], R[2]] as V3, dL: [-d[0], d[1], d[2]] as V3 });

const POSES: Record<string, Move> = {
  // Tränen: Hände sammeln das Wasser vor dem Auge, der Kopf stößt vor
  do_tears: { o: { blend: 0.16, add: (p, _t, u) => sway(p, u, 1.3, C.chest, 0.1) }, k: [
    { u: 0.5, ...both([-0.16, 0.3, 0.6], [0.3, 0.9, 0.1]), hip: [0, 0.02, -0.12], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0], head: [-0.2, 0, 0] },
    { u: 0.92, ...both([-0.1, 0.36, 0.5], [0.4, 0.9, 0]), hip: [0, 0.06, -0.2], hipR: [-0.12, 0, 0], spine: [-0.16, 0, 0], chest: [-0.28, 0, 0], head: [-0.1, 0, 0] },
    { u: 1.06, ...both([-0.6, 0.2, 0.75], [-0.5, 0.4, 0.8]), hip: [0, -0.02, 0.24], hipR: [0.2, 0, 0], spine: [0.16, 0, 0], chest: [0.16, 0, 0], head: [-0.6, 0, 0], jaw: 1 },
    { u: 1.5, ...both([-0.92, -0.05, 0.3], [-0.8, 0.2, 0.5]), hip: [0, -0.04, 0.26], hipR: [0.2, 0, 0], spine: [0.14, 0, 0], chest: [0.12, 0, 0], head: [-0.56, 0, 0], jaw: 1 },
    { u: 2.2, ...both([-0.8, -0.2, 0.3]), hip: [0, 0, 0.14], hipR: [0.12, 0, 0], head: [-0.48, 0, 0], jaw: 0.4 }] },
  // Peitsche: ein Arm weit hinter dem Leib, dann peitscht er quer durch und reißt den Rumpf mit
  do_lash: { o: { blend: 0.14, add: (p, t, u) => { if (u < 1) quake(p, t, u * u * 0.6); sway(p, u, 1.5, C.chest + 1, 0.16); } }, k: [
    { u: 0.5, R: [-0.82, 0.2, -0.45], dR: [-0.6, 0.3, -0.7], L: [0.2, -0.1, 0.8], hip: [-0.06, 0, -0.12], hipR: [0, -0.45, 0], spine: [0, -0.35, 0.05], chest: [-0.06, -0.45, 0.08], head: [-0.36, 0.9, 0] },
    { u: 0.94, R: [-0.76, 0.42, -0.6], dR: [-0.4, 0.5, -0.8], L: [0.1, 0, 0.88], hip: [-0.1, 0.02, -0.18], hipR: [-0.02, -0.65, 0], spine: [-0.06, -0.45, 0.08], chest: [-0.1, -0.6, 0.12], head: [-0.3, 1.2, 0] },
    { u: 1.04, R: [-0.6, 0.1, 0.75], dR: [-0.7, 0, 0.7], L: [0.5, -0.2, 0.3], hip: [0.04, -0.04, 0.12], hipR: [0.08, 0.1, 0], spine: [0.08, 0.05, 0], chest: [0.08, 0, 0], head: [-0.46, 0.1, 0] },
    { u: 1.3, R: [0.5, -0.2, 0.82], dR: [0.7, -0.1, 0.7], L: [0.86, -0.3, -0.3], hip: [0.1, -0.06, 0.2], hipR: [0.1, 0.5, 0], spine: [0.1, 0.35, -0.05], chest: [0.12, 0.45, -0.08], head: [-0.5, -0.7, 0] },
    { u: 1.8, R: [0.7, -0.35, 0.5], dR: [0.95, -0.2, 0.2], L: [0.8, -0.4, -0.4], hip: [0.12, -0.04, 0.16], hipR: [0.08, 0.7, 0], spine: [0.08, 0.45, -0.06], chest: [0.1, 0.6, -0.1], head: [-0.46, -1.0, 0] },
    { u: 2.4, R: [0.3, -0.4, 0.6], hip: [0.06, 0, 0.08], hipR: [0.06, 0.4, 0], spine: [0.05, 0.25, 0], chest: [0.02, 0.35, 0], head: [-0.44, -0.6, 0] }] },
  // Geysire: Handflächen schieben von ganz unten nach oben, der Leib taucht erst tief ein
  do_geysers: { o: { blend: 0.16, add: (p, t, u) => { if (u < 1.05) quake(p, t, u * 0.7); sway(p, u, 1.4, C.hip + 1, 0.06); } }, k: [
    { u: 0.55, ...both([-0.42, -0.95, 0.24], [0.2, -0.2, 1]), hip: [0, -0.34, 0], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0] },
    { u: 0.94, ...both([-0.5, -0.9, 0.36], [0.2, -0.1, 1]), hip: [0, -0.44, 0], hipR: [0.26, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.05, 0, 0] },
    { u: 1.06, ...both([-0.6, 0.2, 0.7], [-0.1, 0.8, 0.6]), hip: [0, 0.05, 0], hipR: [-0.04, 0, 0], spine: [-0.05, 0, 0], chest: [-0.1, 0, 0], head: [-0.4, 0, 0] },
    { u: 1.4, ...both([-0.5, 0.92, 0.1], [-0.2, 0.98, 0]), hip: [0, 0.26, -0.04], hipR: [-0.12, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.5, 0, 0], jaw: 0.8 },
    { u: 2.1, ...both([-0.56, 0.84, 0.12], [-0.2, 0.98, 0]), hip: [0, 0.22, -0.04], hipR: [-0.1, 0, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.46, 0, 0], jaw: 0.5 }] },
  // Flut: beide Arme ziehen das Wasser zur Seite zurück und schieben die Wand waagrecht hinaus
  do_tide: { o: { blend: 0.16, add: (p, t, u) => { if (u < 1) quake(p, t, u * u); sway(p, u, 1.4, C.hip + 2, 0.08); } }, k: [
    { u: 0.55, R: [-0.55, -0.1, -0.4], dR: [-0.3, 0.6, -0.6], L: [0.1, -0.1, -0.1], dL: [-0.6, 0.6, 0.2], hip: [-0.06, 0.02, -0.24], hipR: [-0.12, -0.7, 0], spine: [-0.05, -0.4, 0], chest: [-0.1, -0.5, 0], head: [-0.36, 1.2, 0] },
    { u: 0.95, R: [-0.5, 0, -0.55], dR: [-0.3, 0.7, -0.6], L: [-0.05, 0, -0.1], dL: [-0.6, 0.7, 0], hip: [-0.08, 0.04, -0.32], hipR: [-0.18, -0.85, 0], spine: [-0.08, -0.45, 0], chest: [-0.14, -0.6, 0], head: [-0.3, 1.45, 0] },
    { u: 1.08, R: [-0.4, 0, 0.86], dR: [0, 0.95, 0.3], L: [0.4, 0, 0.8], dL: [0, 0.95, 0.3], hip: [0, -0.02, 0.24], hipR: [0.2, -0.1, 0], spine: [0.16, 0, 0], chest: [0.14, 0, 0], head: [-0.6, 0.1, 0] },
    { u: 1.4, R: [-0.36, -0.05, 0.98], dR: [0, 0.98, 0.2], L: [0.36, -0.05, 0.98], dL: [0, 0.98, 0.2], hip: [0, -0.06, 0.38], hipR: [0.3, 0, 0], spine: [0.22, 0, 0], chest: [0.2, 0, 0], head: [-0.76, 0, 0], jaw: 0.6 },
    { u: 2.2, R: [-0.4, -0.12, 0.9], dR: [0, 0.98, 0.2], L: [0.4, -0.12, 0.9], dL: [0, 0.98, 0.2], hip: [0, -0.04, 0.28], hipR: [0.22, 0, 0], spine: [0.18, 0, 0], chest: [0.16, 0, 0], head: [-0.66, 0, 0] }] },
  // Kreuzflut: Arme weit auseinander, dann schlagen beide Wände vor der Brust zusammen
  do_crosstide: { o: { blend: 0.16, add: (p, t, u) => { if (u < 1) quake(p, t, u * u); sway(p, u, 1.35, C.chest, 0.1); } }, k: [
    { u: 0.5, ...both([-0.96, 0.05, -0.1], [-0.6, 0.7, 0]), hip: [0, 0.08, -0.1], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.36, 0, 0] },
    { u: 0.95, ...both([-0.98, 0.2, -0.3], [-0.6, 0.8, -0.2]), hip: [0, 0.16, -0.14], hipR: [-0.14, 0, 0], spine: [-0.2, 0, 0], chest: [-0.36, 0, 0], head: [-0.36, 0, 0], jaw: 0.6 },
    { u: 1.07, ...both([-0.2, -0.05, 0.92], [0.2, 0.9, 0.2]), hip: [0, -0.06, 0.16], hipR: [0.14, 0, 0], spine: [0.16, 0, 0], chest: [0.18, 0, 0], head: [-0.6, 0, 0] },
    { u: 1.4, R: [0.18, -0.1, 0.84], dR: [0.6, 0.7, 0.2], L: [-0.18, 0.05, 0.9], dL: [-0.6, 0.7, 0.2], hip: [0, -0.12, 0.2], hipR: [0.18, 0, 0], spine: [0.22, 0, 0], chest: [0.24, 0, 0], head: [-0.62, 0, 0] },
    { u: 2.1, R: [0.12, -0.2, 0.8], dR: [0.6, 0.7, 0.2], L: [-0.14, -0.05, 0.86], dL: [-0.6, 0.7, 0.2], hip: [0, -0.08, 0.14], hipR: [0.14, 0, 0], spine: [0.18, 0, 0], chest: [0.18, 0, 0], head: [-0.54, 0, 0] }] },
  // Sog: die Arme holen in vier Zügen das Wasser heran, der Leib rollt sich ein – dann bricht er auf
  do_undertow: { o: { fullBody: true, blend: 0.18, add: (p, t, u) => { if (u < 1) { const s = Math.sin(u * 25), k = Math.min(1, u * 3) * (1 - u * 0.4); p[C.R + 2]! += s * 0.26 * k; p[C.L + 2]! -= s * 0.26 * k; p[C.R + 1]! += Math.cos(u * 25) * 0.12 * k; p[C.L + 1]! -= Math.cos(u * 25) * 0.12 * k; p[C.chest + 1]! += s * 0.12 * k; quake(p, t, u * u); } } }, k: [
    { u: 0.2, ...both([-0.6, -0.1, 0.8], [-0.2, 0.5, 0.8]), hip: [0, -0.04, 0.1], spine: [0.08, 0, 0], chest: [0.08, 0, 0], head: [-0.5, 0, 0] },
    { u: 0.92, ...both([-0.12, -0.28, 0.46], [0.6, 0.6, -0.2]), hip: [0, -0.36, 0], hipR: [0.22, 0, 0], spine: [0.36, 0, 0], chest: [0.36, 0, 0], head: [0.1, 0, 0], root: [-0.3, 0, 0, 0, 0] },
    { u: 1.05, ...both([-0.9, 0.2, 0.3], [-0.9, 0.4, 0.2]), hip: [0, 0.2, 0], hipR: [-0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.3, 0, 0], head: [-0.5, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0] },
    { u: 1.5, ...both([-0.86, 0.62, 0], [-0.7, 0.8, 0]), hip: [0, 0.38, -0.02], hipR: [-0.12, 0, 0], spine: [-0.18, 0, 0], chest: [-0.34, 0, 0], head: [-0.56, 0, 0], jaw: 1 },
    { u: 2.1, ...both([-0.86, 0.4, 0.05], [-0.7, 0.7, 0.1]), hip: [0, 0.26, 0], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.24, 0, 0], head: [-0.5, 0, 0], jaw: 0.4 },
    { u: 2.5, ...both([-0.6, -0.4, 0.4]), hip: [0, -0.1, 0], hipR: [0.08, 0, 0], spine: [0.08, 0, 0], chest: [0.05, 0, 0] }] },
  // Gezeitenschritt: dreht sich ein und taucht in die eigene Pfütze, steigt gegenüber wieder auf
  do_fade: { o: { fullBody: true, blend: 0.08 }, k: [
    { u: 0.4, ...both([-0.5, 0.6, 0.2], [-0.2, 0.95, 0]), hip: [0, 0.14, 0], chest: [-0.2, 0, 0], root: [0, 0, 0, 0, 0] },
    { u: 1, ...both([-0.2, 0.8, 0.1], [0, 1, 0]), hip: [0, -1.1, 0], hipR: [0, 0.4, 0], spine: [0.1, 0.3, 0], chest: [0.1, 0.3, 0], head: [-0.2, 0, 0], root: [2.6, 0, 0, 0, 0] },
    { u: 2, ...both([-0.2, 0.8, 0.1], [0, 1, 0]), hip: [0, -1.1, 0], root: [2.6, 0, 0, 0, 0] },
    { u: 2.5, ...both([-0.6, 0.6, 0.3], [-0.4, 0.8, 0.3]), hip: [0, 0.24, 0], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.4, 0, 0], root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }] },
  // Spiegel: Arme über Kreuz vor der Maske, dann reißt sie das eigene Bild auseinander
  do_mirrors: { o: { blend: 0.16, fullBody: true, add: (p, t, u) => { if (u < 1) quake(p, t, u * u * 1.4); else if (u < 2.2) p[C.chest + 2]! += Math.sin(t * 29) * 0.02; } }, k: [
    { u: 0.5, R: [0.36, -0.1, 0.6], dR: [0.6, 0.8, 0], L: [-0.36, 0.02, 0.68], dL: [-0.6, 0.8, 0], hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.2, 0, 0], chest: [0.24, 0, 0], head: [0, 0, 0] },
    { u: 0.94, R: [0.46, 0.05, 0.5], dR: [0.5, 0.86, 0], L: [-0.46, 0.16, 0.58], dL: [-0.5, 0.86, 0], hip: [0, -0.24, 0], hipR: [0.14, 0, 0], spine: [0.28, 0, 0], chest: [0.32, 0, 0], head: [0.16, 0, 0] },
    { u: 1.05, ...both([-0.9, 0.1, 0.36], [-1, 0.1, 0.2]), hip: [0, 0.1, 0], hipR: [-0.08, 0, 0], spine: [-0.14, 0, 0], chest: [-0.26, 0, 0], head: [-0.5, 0, 0], jaw: 1 },
    { u: 1.5, ...both([-1.0, 0.1, -0.12], [-1, 0.2, -0.1]), hip: [0, 0.18, -0.02], hipR: [-0.12, 0, 0], spine: [-0.18, 0, 0], chest: [-0.38, 0, 0], head: [-0.5, 0, 0], jaw: 1 },
    { u: 2.3, ...both([-0.94, 0, -0.05], [-1, 0.2, 0]), hip: [0, 0.12, 0], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.28, 0, 0], head: [-0.46, 0, 0], jaw: 0.4 }] },
  // Ertränken: steigt über die ganze Dauer aus dem Becken auf, alles strömt zu ihr – dann stürzt sie herab
  do_drown: { o: { fullBody: true, blend: 0.25, add: (p, t, u) => { if (u < 1) { quake(p, t, u * u * 1.6); p[C.chest]! += Math.sin(t * 2.6) * 0.05 * (1 - u); } } }, k: [
    { u: 0.12, ...both([-0.6, -0.8, 0.4], [0, -0.2, 1]), hip: [0, -0.3, 0], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [-0.05, 0, 0], root: [0, 0, 0, 0, 0] },
    { u: 0.5, ...both([-0.8, -0.1, 0.4], [-0.4, 0.5, 0.6]), hip: [0, 0.2, 0], hipR: [-0.04, 0, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0], head: [-0.4, 0, 0], root: [0, 0, 0, 0.45, 0] },
    { u: 0.94, ...both([-0.56, 0.9, 0], [0, 1, 0]), hip: [0, 0.3, -0.05], hipR: [-0.12, 0, 0], spine: [-0.18, 0, 0], chest: [-0.36, 0, 0], head: [-0.56, 0, 0], jaw: 1, root: [0, 0, 0, 1.0, 0] },
    { u: 0.985, ...both([-0.4, 0.96, 0.2], [0.1, 1, 0]), hip: [0, 0.34, -0.05], chest: [-0.3, 0, 0], jaw: 1, root: [0, 0, 0, 1.05, 0] },
    { u: 1.03, ...both([-0.6, -0.3, 0.8], [-0.2, -0.4, 0.9]), hip: [0, -0.2, 0.08], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [-0.4, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0] },
    { u: 1.22, ...both([-0.8, -0.74, 0.56], [-0.5, -0.6, 0.7]), hip: [0, -0.5, 0.1], hipR: [0.3, 0, 0], spine: [0.4, 0, 0], chest: [0.4, 0, 0], head: [-0.3, 0, 0], jaw: 0.8 },
    { u: 1.7, ...both([-0.86, -0.56, 0.4], [-0.6, -0.5, 0.6]), hip: [0, -0.32, 0.08], hipR: [0.26, 0, 0], spine: [0.34, 0, 0], chest: [0.32, 0, 0], head: [-0.24, 0, 0], jaw: 0.4 },
    { u: 2.4, ...both([-0.7, -0.6, 0.4]), hip: [0, -0.24, 0.04], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.2, 0, 0] }] },
  // Blick: neigt sich vor, reißt die Augen auf und hält mit gespreizten Armen gegen den Strahl; die Drehung liest life()
  do_gaze: { o: { fullBody: true, blend: 0.2, add: (p, t, u) => { if (u < 1) quake(p, t, u * u * 1.5); else if (u < 2) { /* der Strahl drückt ihn zurück: Arme rudern gegen, der Leib lehnt sich wellenweise hinein */ const w = within(u, 1.02, 2, 0.05), a = Math.sin(t * 2.6); p[C.head]! += Math.sin(t * 27) * 0.016; p[C.head + 2]! += 0.07 * Math.sin(t * 2.6 - 1.2) * w; p[C.hip]! += 0.07 * Math.sin(t * 1.3) * w; p[C.hip + 1]! += 0.08 * a * w; p[C.hip + 2]! += 0.07 * Math.sin(t * 2.6 - 0.6) * w; p[C.hipR]! += 0.06 * Math.sin(t * 2.6 - 0.6) * w; p[C.chest + 2]! += 0.12 * Math.sin(t * 1.3 + 0.7) * w; p[C.R + 1]! += 0.3 * Math.sin(t * 2.6 + 1) * w; p[C.L + 1]! += 0.3 * Math.sin(t * 2.6 + 2.2) * w; p[C.R + 2]! += 0.2 * Math.cos(t * 2.6 + 1) * w; p[C.L + 2]! += 0.2 * Math.cos(t * 2.6 + 2.2) * w; } } }, k: [
    { u: 0.5, ...both([-0.3, 0.3, 0.5], [0.5, 0.8, 0]), hip: [0, 0.1, -0.12], hipR: [-0.12, 0, 0], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [-0.4, 0, 0] },
    { u: 0.93, ...both([-0.2, 0.42, 0.44], [0.6, 0.8, 0]), hip: [0, 0.18, -0.18], hipR: [-0.18, 0, 0], spine: [-0.24, 0, 0], chest: [-0.4, 0, 0], head: [-0.5, 0, 0] },
    { u: 1.006, ...both([-0.8, 0.1, -0.2], [-0.7, 0.4, -0.4]), hip: [0, 0.1, 0.14], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.05, 0, 0], jaw: 1 },
    { u: 1.03, ...both([-0.9, 0.24, -0.3], [-0.7, 0.5, -0.4]), hip: [0, 0.14, 0.08], hipR: [0.16, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.05, 0, 0], jaw: 1 },
    { u: 1.98, ...both([-0.9, 0.2, -0.26], [-0.7, 0.5, -0.4]), hip: [0, 0.14, 0.08], hipR: [0.16, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.05, 0, 0], jaw: 1 },
    { u: 2.3, ...both([-0.5, -0.7, 0.3]), hip: [0, -0.2, 0], hipR: [0.16, 0, 0], spine: [0.26, 0, 0], chest: [0.26, 0, 0], head: [0.16, 0, 0] }] },
  // Echo (Spiegelbild): kurzer Fingerzeig, der Kopf nickt den Schuss hinaus
  do_echo: { o: { blend: 0.14, add: (p, t, u) => { if (u < 1) quake(p, t, u * u * 0.5); sway(p, u, 1.36, C.chest + 1, 0.12); } }, k: [
    { u: 0.45, R: [-0.3, -0.5, 0.5], dR: [0, -0.4, 0.9], L: [0.2, -0.4, 0.6], hip: [0, -0.16, -0.06], hipR: [0.06, -0.2, 0], spine: [0.16, -0.14, 0], chest: [0.2, -0.2, 0], head: [0.2, 0.3, 0] },
    { u: 0.9, R: [-0.6, 0.62, -0.26], dR: [-0.2, 0.9, -0.2], L: [0.2, -0.1, 0.76], dL: [0, 0.4, 0.9], hip: [0, 0.1, -0.2], hipR: [-0.1, -0.5, 0.05], spine: [-0.18, -0.3, 0.05], chest: [-0.24, -0.46, 0.1], head: [-0.3, 0.8, -0.1] },
    { u: 1.06, R: [-0.05, -0.02, 1], dR: [0, 0, 1], L: [0.66, -0.4, -0.3], dL: [0.5, -0.2, -0.6], hip: [0, -0.06, 0.26], hipR: [0.22, 0.26, 0], spine: [0.22, 0.2, 0], chest: [0.18, 0.32, 0], head: [-0.66, -0.5, 0], jaw: 0.8 },
    { u: 1.36, R: [0.3, -0.4, 0.78], dR: [0.4, -0.5, 0.8], L: [0.76, -0.2, -0.46], hip: [0, -0.16, 0.3], hipR: [0.28, 0.44, -0.04], spine: [0.28, 0.3, 0], chest: [0.26, 0.5, -0.08], head: [-0.6, -0.7, 0.1], jaw: 0.5 },
    { u: 2, R: [-0.1, -0.5, 0.7], L: [0.5, -0.5, 0.2], hip: [0, -0.12, 0.12], hipR: [0.12, 0.16, 0], spine: [0.16, 0.12, 0], chest: [0.14, 0.2, 0], head: [-0.3, -0.24, 0] }] },
  // Auftritt: steigt eingerollt und drehend aus dem Becken, entfaltet sich, das große Auge geht auf
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.02, add: (p, _t, u) => sway(p, u, 0.66, C.hip + 1, 0.12, 14, 5) }, k: [
    { u: 0.01, R: [0.3, -0.3, 0.42], dR: [0.6, 0.7, 0], L: [-0.3, -0.2, 0.5], dL: [-0.6, 0.7, 0], hip: [0, -1.2, 0], hipR: [0.2, 0, 0], spine: [0.44, 0, 0], chest: [0.44, 0, 0], head: [0.5, 0, 0], root: [-3.4, 0, 0, 0, 0] },
    { u: 0.18, R: [0.3, -0.3, 0.42], dR: [0.6, 0.7, 0], L: [-0.3, -0.2, 0.5], dL: [-0.6, 0.7, 0], hip: [0, -1.05, 0], hipR: [0.2, 0, 0], spine: [0.44, 0, 0], chest: [0.44, 0, 0], head: [0.5, 0, 0], root: [-2.7, 0, 0, 0, 0] },
    { u: 0.46, R: [0.3, -0.2, 0.44], dR: [0.6, 0.7, 0], L: [-0.3, -0.1, 0.52], dL: [-0.6, 0.7, 0], hip: [0, 0.2, 0], hipR: [0.1, 0, 0], spine: [0.34, 0, 0], chest: [0.36, 0, 0], head: [0.44, 0, 0], root: [-0.3, 0, 0, 0.1, 0] },
    { u: 0.58, R: [0.3, -0.16, 0.44], dR: [0.6, 0.7, 0], L: [-0.3, -0.06, 0.52], dL: [-0.6, 0.7, 0], hip: [0, 0.16, 0], hipR: [0.1, 0, 0], spine: [0.34, 0, 0], chest: [0.36, 0, 0], head: [0.4, 0, 0], root: [0, 0, 0, 0.1, 0] },
    { u: 0.65, ...both([-0.94, 0.26, 0.05], [-0.8, 0.6, 0]), hip: [0, 0.34, -0.03], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0], chest: [-0.38, 0, 0], head: [-0.6, 0, 0], jaw: 1, root: [0, 0, 0, 0.12, 0] },
    { u: 0.84, ...both([-0.94, 0.12, 0.1], [-0.8, 0.5, 0.2]), hip: [0, 0.28, -0.02], hipR: [-0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.3, 0, 0], head: [-0.56, 0, 0], jaw: 0.8, root: [0, 0, 0, 0.1, 0] }] },
  // Phasenwechsel: sinkt ein, alles Wasser stürzt nach innen, dann schießt sie hoch und spreizt sich ganz auf
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.16, add: (p, t, u) => { if (u < 0.27) quake(p, t, u * 6); else if (u < 0.7) quake(p, t, 0.6); } }, k: [
    { u: 0.12, R: [0.2, -0.4, 0.5], dR: [0.6, 0.6, 0], L: [-0.2, -0.3, 0.56], dL: [-0.6, 0.6, 0], hip: [0, -0.4, 0], hipR: [0.2, 0, 0], spine: [0.36, 0, 0], chest: [0.36, 0, 0], head: [0.3, 0, 0], root: [0, 0, 0, 0, 0] },
    { u: 0.25, R: [0.3, -0.3, 0.4], dR: [0.6, 0.7, 0], L: [-0.3, -0.2, 0.46], dL: [-0.6, 0.7, 0], hip: [0, -0.62, 0], hipR: [0.26, 0, 0], spine: [0.46, 0, 0], chest: [0.46, 0, 0], head: [0.5, 0, 0], root: [-0.6, 0, 0, 0, 0] },
    { u: 0.3, ...both([-0.86, 0.5, 0.1], [-0.6, 0.8, 0]), hip: [0, 0.3, 0], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0], chest: [-0.4, 0, 0], head: [-0.56, 0, 0], jaw: 1, root: [0, 0, 0, 0.5, 0] },
    { u: 0.45, ...both([-0.9, 0.5, -0.1], [-0.6, 0.8, 0]), hip: [0, 0.36, 0], hipR: [-0.12, 0, 0], spine: [-0.22, 0, 0], chest: [-0.44, 0, 0], head: [-0.6, 0, 0], jaw: 1, root: [1.6, 0, 0, 0.8, 0] },
    { u: 0.68, ...both([-0.7, 0.8, 0], [-0.3, 0.95, 0]), hip: [0, 0.36, 0], hipR: [-0.12, 0, 0], spine: [-0.22, 0, 0], chest: [-0.4, 0, 0], head: [-0.56, 0, 0], jaw: 1, root: [Math.PI * 2, 0, 0, 0.85, 0] },
    { u: 0.77, ...both([-0.8, -0.4, 0.5], [-0.5, -0.4, 0.7]), hip: [0, -0.3, 0.06], hipR: [0.16, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.44, 0, 0], jaw: 0.3, root: [Math.PI * 2, 0, 0, 0, 0] },
    { u: 0.9, ...both([-0.7, -0.2, 0.5]), hip: [0, 0.08, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.46, 0, 0], root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 1, root: [Math.PI * 2, 0, 0, 0, 0] }] },
  // Taumeln: der Auftrieb reißt ab, sie sackt in den Rock, Arme und Kopf hängen im Wasser
  stagger: { o: { phased: false, dur: 3.6, fullBody: true, blend: 0.08, add: (p, t, u) => {
    // treibt wie ertrunken, hebt sich zweimal am Auge empor und sinkt wieder ins Becken
    const w = within(u, 0.16, 0.86, 0.06); if (w <= 0) return; const [up, hit] = tries(t, [[0.9, 0.95], [2.1, 0.95]]), a = Math.sin(t * 2.3), b = Math.sin(t * 2.3 - 0.9);
    p[C.hip]! += 0.1 * a * w; p[C.hip + 1]! += (0.4 * up - 0.1 * hit) * w; p[C.spine]! -= 0.24 * up * w; p[C.chest]! += (0.05 * Math.sin(t * 4.6) - 0.3 * up + 0.12 * hit) * w; p[C.chest + 2]! += 0.17 * b * w; p[C.head]! += (0.24 * hit - 0.55 * up) * w; p[C.head + 2]! += (0.26 * Math.sin(t * 2.3 - 1.6) + 0.04 * up * Math.sin(t * 33)) * w;
    p[C.R]! += (0.14 * b - 0.3 * up) * w; p[C.L]! += (0.14 * b + 0.3 * up) * w; p[C.R + 1]! += (0.75 * up + 0.05 * a) * w; p[C.L + 1]! += (0.6 * up - 0.05 * a) * w; p[C.jaw]! += 0.5 * up * w;
  } }, k: [
    { u: 0.035, ...both([-0.8, 0.5, 0.2], [-0.5, 0.8, 0]), hip: [0, 0.06, -0.24], hipR: [-0.24, 0, 0], spine: [-0.26, 0, 0.05], chest: [-0.42, 0, 0.08], head: [-0.7, 0, 0.16], jaw: 1, root: [0, 0, 0, 0, 0] },
    { u: 0.15, ...both([-0.6, 0.1, 0.5], [-0.2, 0.2, 0.8]), hip: [0, -0.74, 0], hipR: [0.2, 0, 0], spine: [0.3, 0, 0.05], chest: [0.3, 0, 0.05], head: [0.1, 0, 0.1], jaw: 0.4 },
    { u: 0.23, R: [-0.42, -0.86, 0.3], dR: [0, -0.8, 0.5], L: [0.38, -0.88, 0.34], dL: [0, -0.8, 0.5], hip: [0, -0.66, 0], hipR: [0.26, 0, 0], spine: [0.44, 0, 0.08], chest: [0.42, 0, 0.1], head: [0.46, 0, 0.2], jaw: 0.3 },
    { u: 0.78, R: [-0.42, -0.84, 0.32], dR: [0, -0.8, 0.5], L: [0.38, -0.86, 0.36], dL: [0, -0.8, 0.5], hip: [0, -0.68, 0], hipR: [0.26, 0, 0], spine: [0.42, 0, -0.06], chest: [0.4, 0, -0.08], head: [0.42, 0, -0.16], jaw: 0.3 },
    { u: 0.9, ...both([-0.7, 0.1, 0.4], [-0.3, 0.6, 0.5]), hip: [0, 0.12, 0], hipR: [0, 0, 0], spine: [-0.06, 0, 0], chest: [-0.12, 0, 0], head: [-0.3, 0, 0], jaw: 0 }] },
};
/** Was die Strömung mit dem ganzen Leib macht: Drehung, Neigung, Rolle, Höhe um einen Drehpunkt an der Hüfte; dazu weiter ausholende Haltungen */
const TURN = Math.PI * 2, w = (yaw: number, pitch: number, roll: number, up: number) => [yaw, pitch, roll, up, 0.9];
/** Beide Handflächen schieben eine Wand vor sich her */
const push = (p: number, z: number, y: number) => both(seenAt(p, -0.4, y, z), seenAt(p, 0, 1, 0));
const DRIFT: Record<string, Key[]> = {
  do_tears: [{ u: 0.5, root: w(0, -0.16, 0.05, 0.08) }, { u: 0.92, root: w(0, -0.34, 0.08, 0.14) }, { u: 1.06, root: w(0, 0.24, 0, 0), ...both(seenAt(0.7, -0.56, 0.1, 0.8), seenAt(0.7, -0.4, 0.5, 0.8)) }, { u: 1.5, root: w(0, 0.44, -0.04, -0.04), ...both(seenAt(0.75, -0.94, 0.2, 0.3), seenAt(0.75, -0.8, 0.6, 0.3)), chest: [-0.02, 0, 0], head: [-0.62, 0, 0] }, { u: 2.05, root: w(0, 0.2, -0.05, 0) }, { u: 2.5, root: w(0, -0.06, 0, 0.03) }],
  do_lash: [{ u: 0.5, root: w(-0.4, -0.1, 0.14, 0.04) }, { u: 0.94, root: w(-0.8, -0.16, 0.26, 0.08), R: [-0.86, 0.5, -0.5] }, { u: 1.04, root: w(-0.1, 0.12, 0, 0), R: [-0.78, 0.1, 0.62] }, { u: 1.3, root: w(0.6, 0.22, -0.2, -0.04), R: [0.42, -0.16, 0.9], L: [0.9, 0.24, -0.4] }, { u: 1.8, root: w(0.95, 0.12, -0.26, 0), R: [0.72, 0.1, 0.5], L: [0.86, 0.3, -0.44] }, { u: 2.4, root: w(0.35, 0, -0.08, 0) }],
  do_geysers: [{ u: 0.55, root: w(0, 0.2, 0, -0.06) }, { u: 0.94, root: w(0, 0.3, 0, -0.08), hip: [0, -0.56, 0], head: [-0.34, 0, 0] }, { u: 1.06, root: w(0, 0, 0, 0.14) }, { u: 1.4, root: w(0, -0.18, 0, 0.46) }, { u: 2.05, root: w(0, -0.1, 0.05, 0.34) }, { u: 2.5, root: w(0, 0.08, 0, 0.02) }],
  do_tide: [{ u: 0.55, root: w(-0.3, -0.16, 0.1, 0.02) }, { u: 0.95, root: w(-0.5, -0.3, 0.16, 0.04), R: [-0.6, 0.24, -0.5], L: [0.1, 0.3, 0.1] }, { u: 1.08, root: w(0, 0.18, 0, 0), ...push(0.68, 0.84, 0) }, { u: 1.4, root: w(0.08, 0.42, -0.04, 0), ...push(1.1, 0.96, 0.04) }, { u: 2.1, root: w(0.04, 0.26, 0, 0), ...push(0.8, 0.86, -0.1) }, { u: 2.5, root: w(0, -0.06, 0, 0) }],
  do_crosstide: [{ u: 0.5, root: w(0, -0.08, 0, 0.16) }, { u: 0.95, root: w(0, -0.2, 0, 0.36), ...both([-0.96, 0.5, -0.24], [-0.6, 0.8, -0.2]) }, { u: 1.07, root: w(0, 0.16, 0, 0.1), ...both(seenAt(0.64, -0.22, 0.02, 0.94), seenAt(0.64, 0.2, 0.96, 0)) }, { u: 1.4, root: w(0, 0.36, 0, -0.06), R: seenAt(0.95, 0.16, -0.06, 0.88), L: seenAt(0.95, -0.16, 0.06, 0.92) }, { u: 2.1, root: w(0, 0.18, 0, 0) }, { u: 2.5, root: w(0, -0.05, 0, 0.04) }],
  // ein Strudel: Sie dreht sich mit dem Sog, zuletzt immer schneller, und öffnet sich wie eine Blüte
  do_undertow: [{ u: 0.2, root: w(-0.3, 0, 0.1, 0) }, { u: 0.5, root: w(0.7, 0.1, 0.16, -0.02) }, { u: 0.75, root: w(2.6, 0.16, 0.18, -0.04) }, { u: 0.92, root: w(4.7, 0.18, 0.1, -0.06) }, { u: 1.05, root: w(TURN, 0, 0, 0.1) }, { u: 1.5, root: w(TURN + 0.2, -0.16, 0, 0.42) }, { u: 2.1, root: w(TURN + 0.1, -0.08, 0, 0.24) }, { u: 2.5, root: w(TURN, 0.06, 0, 0) }, { u: 3, root: w(TURN, 0, 0, 0) }],
  do_mirrors: [{ u: 0.5, root: w(0, 0.08, 0.12, 0) }, { u: 0.72, root: w(0, 0.12, -0.16, 0) }, { u: 0.94, root: w(0, 0.16, 0.06, -0.04) }, { u: 1.05, root: w(0, -0.04, 0, 0.1) }, { u: 1.5, root: w(0, -0.2, 0, 0.3) }, { u: 2.3, root: w(0, -0.12, 0, 0.18) }],
};
/** Austreiben: Der Leib wiegt sich in zwei langen Wellen aus, zuletzt Kopf und Hände */
const ebb: Add = (p, _t, u) => { if (u < 1.8) return; const q = u - 1.8, k = Math.min(1, (3.4 - u) * 2), v = (lag: number) => { const x = q - lag; return x <= 0 ? 0 : Math.sin(x * 6.5) * Math.exp(-x * 1.5) * k; }, a = v(0), b = v(0.14), c = v(0.28); p[C.hip + 1]! += 0.07 * a; p[C.root + 2]! += 0.06 * a; p[C.spine + 2]! -= 0.06 * b; p[C.chest]! += 0.06 * b; p[C.head + 2]! -= 0.12 * c; p[C.R + 1]! += 0.14 * c; p[C.L + 1]! += 0.12 * c; };
const BASE: Record<string, Move> = Object.fromEntries(Object.entries(POSES).map(([id, m]) => { const d = DRIFT[id]; return [id, d ? { k: join(m.k, d), o: { ...m.o, add: m.o?.add ? also(m.o.add, ebb) : ebb } } : m]; }));
/** Die Welle geht voraus, der Leib folgt, die Hände kommen zuletzt */
const WAVE: Lead = { root: [0.05, 0.02], hip: [0.12, 0.04], hipR: [0.13, 0.04], spine: [0.04, 0], chest: [0.03, -0.03], head: [-0.01, -0.09], L: [0, -0.05] };
/** Gewicht und weitere Fassungen; der Leib ist beiderseits gleich, darum darf sie vieles auch spiegelverkehrt */
const HEFT: Record<string, Weight> = {
  do_tears: { heft: 0.45, follow: 0.18, mirror: true, alts: [
    [{ u: 0.5, R: [-0.72, -0.3, 0.4], dR: [-0.3, 0.2, 0.9], L: [0.05, 0.3, 0.66], dL: [-0.4, 0.9, 0.1], hipR: [-0.04, -0.3, 0], spine: [-0.1, -0.2, 0.06], chest: [-0.16, -0.3, 0.1], head: [-0.2, 0.6, 0.1] }, { u: 1.5, R: [-0.6, 0.3, 0.8], dR: [-0.3, 0.6, 0.8] }]] },
  do_lash: { heft: 0.8, swing: 0.13, follow: 0.2, alts: [
    [{ u: 0.5, R: [-0.74, -0.52, -0.38], dR: [-0.6, -0.4, -0.7], hip: [-0.06, -0.22, -0.1] }, { u: 0.94, R: [-0.8, -0.3, -0.56], dR: [-0.5, -0.1, -0.86], hip: [-0.1, -0.18, -0.16] }, { u: 1.3, R: [0.5, 0.06, 0.84], hip: [0.1, 0.02, 0.2] }, { u: 1.8, R: [0.68, 0.4, 0.48], dR: [0.86, 0.5, 0.1], hip: [0.12, 0.06, 0.14] }],
    [{ u: 0.25, R: [-0.2, 0.5, 0.7], dR: [0.2, 0.9, 0.3] }, { u: 0.5, R: [-0.34, 0.9, -0.05], dR: [0.1, 0.9, -0.4], L: [0.5, -0.1, 0.6], hip: [-0.02, 0.1, -0.1] }, { u: 0.76, R: [-0.68, 0.68, -0.44], dR: [-0.4, 0.6, -0.7] }] ] },
  do_geysers: { heft: 0.6, follow: 0.2, mirror: true, alts: [
    [{ u: 0.28, ...both([-0.86, 0, 0.3], [-0.6, 0.4, 0.6]), hip: [0, 0.02, 0] }, { u: 1.4, R: [-0.5, 0.92, 0.1], L: [0.66, 0.44, 0.44], dL: [0.3, 0.8, 0.4], chest: [-0.2, 0.2, -0.08], hipR: [-0.1, 0.16, 0] }, { u: 2.1, R: [-0.56, 0.86, 0.12], L: [0.62, 0.66, 0.34], dL: [0.3, 0.9, 0.2] }]] },
  do_tide: { heft: 0.6, follow: 0.22, swing: 0.13, mirror: true, alts: [[{ u: 0.28, R: [-0.4, 0.5, 0.4], dR: [-0.2, 0.9, 0.2], L: [0.36, 0.44, 0.5], dL: [0, 0.9, 0.2], hip: [0, 0.1, -0.06] }, { u: 0.95, hip: [-0.08, -0.14, -0.3] }, { u: 1.4, hip: [0, 0.02, 0.4], R: [-0.44, 0.24, 0.9], L: [0.44, 0.24, 0.9] }]] },
  do_crosstide: { heft: 0.7, follow: 0.18, mirror: true, alts: [[{ u: 0.5, ...both([-0.74, -0.5, 0.12], [-0.6, -0.2, 0.4]), hip: [0, -0.14, -0.06] }]] },
  do_undertow: { heft: 0.7, follow: 0.2, dip: 0, mirror: true },
  do_mirrors: { heft: 0.7, follow: 0.2, mirror: true },
  do_drown: { heft: 1, load: 0.985, hit: 1.03, through: 1.22, swing: 0.13, follow: 0.16, dip: 0, mirror: true, alts: [
    [{ u: 0.12, R: [0.3, -0.5, 0.5], dR: [0.6, 0.4, 0.2], L: [-0.3, -0.4, 0.56], dL: [-0.6, 0.4, 0.2], root: [0, 0, 0, 0, 0] }, { u: 0.5, R: [-0.5, 0.2, 0.7], dR: [-0.2, 0.9, 0.3], L: [0.7, -0.3, -0.1], dL: [0.4, 0.2, -0.5], root: [Math.PI, 0, 0.06, 0.45, 0] }, { u: 0.94, root: [Math.PI * 2, 0, 0, 1.0, 0] }, { u: 0.985, root: [Math.PI * 2, 0, 0, 1.05, 0] }, { u: 1.03, root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]] }, // schraubt sich in einer langsamen Drehung aus dem Becken empor
  do_gaze: { sustain: true, heft: 0.6, load: 0.93, hit: 1.006, through: 1.03, swing: 0.13, follow: 0.3, mirror: true, alts: [
    [{ u: 0.3, R: [0.2, 0.4, 0.44], dR: [0.6, 0.8, 0], L: [-0.2, 0.46, 0.46], dL: [-0.6, 0.8, 0], hip: [0, -0.06, -0.06], head: [-0.2, 0, 0], chest: [0.06, 0, 0] }, { u: 0.5, R: [0.26, 0.5, 0.36], dR: [0.6, 0.8, 0], L: [-0.26, 0.56, 0.38], dL: [-0.6, 0.8, 0], hip: [0, -0.16, -0.12], chest: [0.1, 0, 0], spine: [0.1, 0, 0] }, { u: 0.93, R: [0.3, 0.52, 0.34], dR: [0.6, 0.8, 0], L: [-0.3, 0.58, 0.36], dL: [-0.6, 0.8, 0], hip: [0, -0.24, -0.16], spine: [0.12, 0, 0], chest: [0.14, 0, 0], head: [-0.3, 0, 0] }]] }, // verhüllt das Auge mit beiden Armen und reißt sie auf
  do_fade: { even: true, mirror: true, alts: [[{ u: 0.4, R: [-0.9, 0.1, 0.2], dR: [-0.8, 0.4, 0], L: [0.9, 0.1, 0.2], dL: [0.8, 0.4, 0], hip: [0, 0.2, 0.04], chest: [-0.3, 0, 0], head: [-0.6, 0, 0] }, { u: 0.7, R: [-0.4, 0.86, 0], L: [0.4, 0.86, 0] }]] },
  do_echo: { heft: 0.3, alts: [[{ u: 0.5, R: [-0.6, -0.4, 0.2], hip: [0, -0.06, -0.06] }, { u: 0.9, R: [-0.56, -0.1, -0.2], dR: [-0.2, 0.4, 0.6] }]] },
};
for (const id of Object.keys(DRIFT)) Object.assign(HEFT[id]!, { lead: WAVE, swing: Math.max(HEFT[id]!.swing ?? 0, id === 'do_undertow' ? 0.2 : 0.15) });
/** Phase 2, zwischen den Spiegeln: Sie pendelt im Ausholen von einem Abbild zum anderen, die Hände laufen gegeneinander */
const mirror: Add = (p, _t, u) => { const k = arc(u, 0.06, 0.3, 0.66, 0.88), a = Math.sin(u * 17), b = Math.sin(u * 17 - 1); p[C.root + 2]! += 0.24 * a * k; p[C.hip]! += 0.16 * a * k; p[C.spine + 2]! -= 0.14 * b * k; p[C.head + 2]! += 0.26 * b * k; p[C.R + 1]! += 0.3 * b * k; p[C.L + 1]! -= 0.3 * b * k; };
/** Phase 3, das Auge führt: Es hebt sie am Nacken aus dem Wasser, der Leib hängt schlaff daran und wird erst im Schlag wieder gespannt; danach fällt sie in sich zusammen */
const strung: Add = (p, t, u) => { const k = arc(u, 0.06, 0.32, 0.62, 0.86), e = arc(u, 1.8, 2.15, 2.3, 2.75), s = Math.sin(t * 2.2); p[C.root + 3]! += 0.26 * k - 0.1 * e; p[C.root + 2]! += 0.1 * s * k; p[C.hipR]! += 0.12 * k; p[C.spine]! += 0.2 * k + 0.16 * e; p[C.chest]! += 0.14 * k + 0.16 * e; p[C.head]! -= 0.24 * k - 0.4 * e; p[C.head + 2]! += (0.24 + 0.08 * s) * k; for (const [h, m] of [[C.R, -1], [C.L, 1]] as const) { p[h]! += (0.36 * m - p[h]!) * k * 0.8; p[h + 1]! += (-0.92 - p[h + 1]!) * k * 0.8; p[h + 2]! += (0.06 * s - p[h + 2]!) * k * 0.8; } };
export const ORACLE_MOVES: MoveSet = { ...weighted(BASE, HEFT), ...staged(BASE, HEFT, { 2: { add: mirror, but: ['do_fade'] }, 3: { add: strung, but: ['do_fade', 'do_gaze'] } }) };
/** Tod: bäumt sich auf, greift nach oben und sinkt drehend in sich selbst zurück; das Auge bleibt bis zuletzt offen */
export const ORACLE_DEATH: Key[] = [
  { u: 0.049, ...both([-0.76, 0.4, 0.1], [-0.5, 0.8, 0]), hip: [0, 0.16, -0.08], hipR: [-0.12, 0, 0], spine: [-0.24, 0, 0], chest: [-0.42, 0, 0], head: [-0.6, 0, 0], jaw: 1, root: [0, 0, 0, 0, 0] },
  { u: 0.182, R: [-0.3, 0.92, 0.2], dR: [0, 1, 0], L: [0.6, 0.4, 0.4], hip: [0, 0.24, -0.04], hipR: [-0.12, 0, 0], spine: [-0.24, 0, 0.05], chest: [-0.4, 0, 0.08], head: [-0.66, 0, 0.1], jaw: 1, root: [0.3, 0, 0, 0.12, 0] },
  { u: 0.395, R: [-0.24, 0.9, 0.24], dR: [0, 1, 0], L: [0.5, 0.2, 0.5], hip: [0, -0.7, 0], hipR: [0.1, 0, 0], spine: [0.1, 0, 0.06], chest: [0, 0, 0.1], head: [-0.4, 0, 0.12], jaw: 0.6, root: [1.5, 0, 0, 0, 0] },
  { u: 0.607, R: [-0.2, 0.86, 0.26], dR: [0.1, 0.95, 0.1], L: [0.4, -0.2, 0.5], hip: [0, -1.5, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0.1], chest: [0.16, 0, 0.12], head: [-0.2, 0, 0.16], jaw: 0.3, root: [2.6, 0, 0, 0, 0] },
  { u: 0.76, R: [-0.1, 0.96, 0.16], dR: [0, 1, 0.1], L: [0.4, -0.4, 0.4], hip: [0, -1.46, 0], spine: [0.1, 0, 0.12], chest: [0, 0, 0.14], head: [-0.5, 0, 0.16], jaw: 0.5, root: [2.7, 0, 0, 0, 0] },
  { u: 1, R: [-0.06, 0.9, 0.2], dR: [0.5, 0.6, 0.5], L: [0.4, -0.6, 0.3], hip: [0, -2.3, 0], spine: [0.16, 0, 0.14], chest: [0.1, 0, 0.14], head: [-0.2, 0, 0.2], jaw: 0.1, root: [3, 0, 0, 0, 0] },
];
export const ORACLE_STANCE: Omit<Key, 'u'> = { hipR: [0.06, 0.12, 0], spine: [0.02, 0.02, 0.03], chest: [-0.04, 0.04, 0.02], head: [-0.44, -0.06, -0.05], R: [-0.52, -0.42, 0.56], L: [0.56, -0.06, 0.62] };
/** Phase 3: hängt schlaff am Auge (Abstand zur Grundhaltung) */
const LIMP = poseOf({ ...ORACLE_STANCE, hipR: [0.2, 0.12, 0.04], spine: [0.22, 0.02, 0.08], chest: [0.16, 0.04, 0.1], head: [-0.62, -0.06, 0.26], R: [-0.34, -0.94, 0.08], L: [0.38, -0.9, 0.02] }), FREE = poseOf(ORACLE_STANCE); for (let i = 0; i < C.N; i++) LIMP[i]! -= FREE[i]!;
/** Lebenszeichen: treibt spürbar auf und ab, Arme und Kopf folgen versetzt; beim Blick dreht der ganze Leib mit dem Strahl */
export function oracleLife(c: ExtraCtx) {
  const P = c.P, t = c.t, k = c.act ? 0.35 : 1, a = Math.sin(t * 1.25), b = Math.sin(t * 1.25 - 0.8), d = Math.sin(t * 1.25 - 1.6), s = Math.sin(t * 0.6);
  if (!c.act && !c.clip) { if (c.phase === 2) { const m = Math.sin(t * 0.8), f = 1 - c.speed; P[C.root + 2]! += 0.1 * m * f; P[C.R]! -= 0.24 * f; P[C.R + 1]! += (0.42 + 0.3 * m) * f; P[C.L]! += 0.16 * f; P[C.L + 1]! -= (0.1 + 0.3 * m) * f; P[C.chest + 1]! += 0.2 * m * f; P[C.head + 1]! -= 0.3 * m * f; } else if (c.phase > 2) { const f = 0.35 + 0.65 * (1 - c.speed), m = Math.sin(t * 0.9); for (let i = 0; i < C.fR; i++) P[i]! += LIMP[i]! * f; P[C.root + 3]! += (0.12 + 0.05 * a) * f; P[C.root + 2]! += 0.07 * m * f; P[C.head + 2]! += 0.1 * Math.sin(t * 0.9 - 1.2) * f; P[C.R + 2]! += 0.12 * Math.sin(t * 0.9 - 0.8) * f; P[C.L + 2]! += 0.12 * Math.sin(t * 0.9 - 1.4) * f; } }
  if (c.clip !== 'death') { P[C.hip + 1]! += 0.12 * a * k; P[C.hip]! += 0.05 * s * k; P[C.hipR + 2]! += 0.05 * s * k; P[C.spine]! += 0.04 * b * k; P[C.chest]! += 0.05 * d * k; P[C.chest + 2]! -= 0.05 * Math.sin(t * 0.6 - 0.8) * k; P[C.R + 1]! -= 0.12 * b * k; P[C.L + 1]! -= 0.12 * d * k; P[C.R]! -= 0.06 * d * k; P[C.L]! += 0.06 * b * k; P[C.head]! -= 0.05 * d * k; P[C.head + 2]! += (0.07 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 0.37)) * k; }
  const g = gesture(c, 5.2, 2), w = g.u * Math.PI * 2; // kreuzt langsam die Arme und legt das Haupt schief, als lausche sie
  P[C.R]! += 0.5 * g.k; P[C.L]! -= 0.5 * g.k; P[C.R + 1]! += 0.42 * g.k; P[C.L + 1]! += 0.34 * g.k; P[C.R + 2]! += 0.24 * g.k; P[C.L + 2]! += 0.24 * g.k; P[C.head + 2]! += (g.n % 2 ? 0.42 : -0.42) * g.k; P[C.head + 1]! += 0.18 * Math.sin(w) * g.k; P[C.chest]! += 0.12 * g.k; P[C.hip + 1]! += 0.14 * g.k;
  // Neigung im Lauf: der Leib legt sich in die Strömung
  P[C.hipR]! += 0.24 * c.speed * k; P[C.R + 2]! -= 0.45 * c.speed * k; P[C.L + 2]! -= 0.45 * c.speed * k;
  if (c.act === 'do_gaze' && c.sig && Number.isFinite(c.sig)) { const e = c.u < 1 ? 0 : c.u < 2 ? Math.min(1, (c.u - 1) * 18) : Math.max(0, 1 - (c.u - 2) * 3); P[C.root]! += c.sig * e * e * (3 - 2 * e); }
}
