/**
 * Bewegungen des Hohlen Hirschs, je Fähigkeit eine eigene Silhouette. Ausholen 0..1, Wirkteil 1..2, Erholung 2..3 (Zeiten gibt die Simulation vor).
 * Der Stoß entsteht in der Hinterhand: Sie schiebt sich unter den Leib und streckt sich, der Rücken gibt es weiter, und das Geweih peitscht als Letztes und am schnellsten.
 * hip = Rumpf, hipR[0] < 0 bäumt auf, chest/head > 0 senkt den Hals, fR/fL Vorderhufe, dR/dL Hinterhufe (x, y, z in Beinlängen).
 */
import { also, tries, within, type Add } from './bosses_labour';
import { arc, settle, staged } from './bosses_stage';
import type { MoveSet } from '../anim/clips';
import type { Move } from '../anim/strikes';
import { weighted, type Lead, type Weight } from '../anim/weight';
import { C, type Key, type Pose } from '../anim/pose';

/** Zittern unter Spannung: wächst bis zum Schlag und bricht dann ab */
const strain = (p: Pose, t: number, u: number, a = 0.012) => { const k = u < 1 ? u * u : 0; p[C.hip]! += Math.sin(t * 61) * a * k; p[C.head + 2]! += Math.sin(t * 47) * a * 2.2 * k; };
/** Nachschwingen nach dem Schlag um Kanal `c` */
const ring = (p: Pose, u: number, at: number, c: number, a: number, w = 13, d = 3.4) => { if (u > at) p[c]! += a * Math.sin((u - at) * w) * Math.exp(-(u - at) * d); };
/** Scharren des rechten Vorderhufs: Zug nach hinten bei u, dazwischen gehoben */
const paw = (...at: number[]): Key[] => at.flatMap((u): Key[] => [{ u: u - 0.09, fR: [0, 0.34, 0.3] }, { u: u - 0.04, fR: [-0.01, 0.03, 0.26] }, { u, fR: [-0.01, 0, -0.34] }, { u: u + 0.045, fR: [0, 0.12, -0.3, 0.5] }]);
/** Kopf tief, Hals gestreckt: Lauf hinter dem Geweih */
const RAM = { chest: [0.56, 0, 0] as [number, number, number], head: [0.5, 0, 0] as [number, number, number] };

const BASE: Record<string, Move> = {
  // Geweih tief unter den Gegner, dann von unten durch ihn hindurch nach oben
  hs_gore: { o: { blend: 0.14, add: also((p, t, u) => strain(p, t, u), settle(1, 2)) }, k: [
    { u: 0.16, hip: [0, 0.02, 0.06], hipR: [0.03, 0, 0], chest: [-0.24, 0, 0], head: [-0.12, 0, 0], fR: [0, 0, 0.1], fL: [0, 0.1, 0.06] },
    { u: 0.5, hip: [0, -0.2, -0.24], hipR: [-0.05, 0, 0], spine: [0.12, 0, 0], chest: [0.74, 0, 0], head: [0.5, 0, 0], jaw: 0.1, fR: [-0.05, 0, 0.12], fL: [0.05, 0, 0.04], dR: [-0.05, 0, 0.08], dL: [0.05, 0, 0.16] },
    { u: 0.9, hip: [0, -0.32, -0.42], hipR: [-0.1, 0, 0], spine: [0.24, 0, 0], chest: [1, 0, 0], head: [0.74, 0, 0], jaw: 0.2, fR: [-0.08, 0, 0.14], fL: [0.09, 0, 0.06], dR: [-0.06, 0, 0.12], dL: [0.06, 0, 0.2] },
    { u: 0.97, hip: [0, -0.16, 0], hipR: [0.12, 0, 0], spine: [0.1, 0, 0], chest: [1.04, 0, 0], head: [0.84, 0, 0], jaw: 0.5 },
    { u: 1.04, hip: [0, 0, 0.3], hipR: [-0.08, 0, 0], spine: [-0.08, 0, 0], chest: [0.16, 0, 0], head: [-0.06, 0, 0], jaw: 0.9, fR: [-0.04, 0.05, 0.4], fL: [0.05, 0, 0.34], dR: [-0.04, 0, -0.26], dL: [0.04, 0, -0.12] },
    { u: 1.4, hip: [0, 0.16, 0.38], hipR: [-0.5, 0, 0], spine: [-0.18, 0, 0], chest: [-0.68, 0, 0], head: [-0.72, 0, 0], jaw: 1.2, fR: [-0.03, 0.46, 0.42], fL: [0.04, 0.3, 0.44], dR: [-0.04, 0, -0.34], dL: [0.04, 0, -0.16] },
    { u: 2, hip: [0, 0.1, 0.34], hipR: [-0.36, 0, 0], spine: [-0.1, 0, 0], chest: [-0.52, 0, 0], head: [-0.5, 0, 0], jaw: 0.8, fR: [-0.04, 0.3, 0.44], fL: [0.05, 0.14, 0.42] },
    { u: 2.36, hip: [0, -0.26, 0.2], hipR: [0.2, 0, 0], spine: [0.12, 0, 0], chest: [0.42, 0, 0], head: [0.3, 0, 0], jaw: 0.2, fR: [-0.07, 0, 0.3], fL: [0.07, 0, 0.24], dR: [-0.02, 0, -0.2], dL: [0.02, 0, -0.06] },
    { u: 2.72, hip: [0, -0.12, 0.08], hipR: [0.05, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0], fR: [-0.04, 0.05, 0.18], fL: [0.05, 0, 0.18], dR: [0, 0, -0.1], dL: [0, 0, 0] }] },
  // Weiter Kehrschwung von rechts unten nach links oben, der ganze Rumpf dreht mit
  hs_toss: { o: { blend: 0.14, add: also((p, t, u) => strain(p, t, u), settle(0.8, 1.6)) }, k: [
    { u: 0.14, hip: [0.05, -0.04, 0.04], hipR: [0, 0.1, -0.03], chest: [0.02, 0.26, -0.06], head: [0.02, 0.2, -0.1] },
    { u: 0.45, hip: [-0.06, -0.14, -0.12], hipR: [0, -0.2, 0.05], spine: [0, -0.22, 0], chest: [0.4, -0.6, 0.2], head: [0.3, -0.42, 0.35], jaw: 0.1, fR: [-0.1, 0, 0.02], fL: [0.05, 0.1, 0.06], dR: [-0.08, 0, 0.04], dL: [0.04, 0, 0.12] },
    { u: 0.92, hip: [-0.13, -0.26, -0.24], hipR: [0.02, -0.36, 0.12], spine: [0.06, -0.34, 0], chest: [0.6, -0.92, 0.32], head: [0.46, -0.66, 0.6], jaw: 0.2, fR: [-0.14, 0, 0.02], fL: [0.08, 0, 0.12], dR: [-0.12, 0, 0.06], dL: [0.04, 0, 0.16] },
    { u: 0.985, hip: [-0.02, -0.16, -0.02], hipR: [0.04, -0.04, 0.02], spine: [0.02, -0.2, 0], chest: [0.5, -0.84, 0.3], head: [0.4, -0.62, 0.6] },
    { u: 1.06, hip: [0.04, -0.06, 0.16], hipR: [0, 0.14, -0.04], spine: [0, 0.08, 0], chest: [0.12, 0.08, 0], head: [0, 0.06, -0.1], jaw: 0.8, fR: [-0.04, 0, 0.28], fL: [0.1, 0, 0.18], dR: [-0.1, 0, -0.12], dL: [0.04, 0, 0] },
    { u: 1.4, hip: [0.14, 0.04, 0.22], hipR: [-0.16, 0.36, -0.13], spine: [0, 0.32, 0], chest: [-0.46, 0.92, -0.32], head: [-0.48, 0.6, -0.62], jaw: 1, fR: [0, 0.22, 0.36], fL: [0.12, 0, 0.18], dR: [-0.1, 0, -0.18] },
    { u: 1.9, hip: [0.08, -0.12, 0.16], hipR: [0, 0.26, -0.04], spine: [0, 0.2, 0], chest: [0.02, 0.62, -0.2], head: [-0.02, 0.36, -0.3], jaw: 0.4, fR: [0, 0, 0.32], fL: [0.12, 0, 0.18] },
    { u: 2.4, hip: [0, -0.13, 0.03], hipR: [0.04, 0.06, 0], chest: [0.14, 0.12, 0], head: [0.1, 0.1, 0], fR: [0, 0.08, 0.16], fL: [0.05, 0, 0.1], dR: [-0.04, 0.04, -0.06] }] },
  // Bäumt sich bis kurz vor dem Schlag immer weiter auf, dann mit vollem Gewicht herunter
  hs_hoof: { o: { fullBody: true, add: also((p, t, u) => { strain(p, t, u, 0.018); if (u < 0.95) { p[C.fR + 1]! += 0.1 * Math.sin(t * 13) * u; p[C.fL + 1]! -= 0.1 * Math.sin(t * 13) * u; } }, settle(1.2, 1.5)) }, k: [
    { u: 0.2, hip: [0, -0.3, -0.16], hipR: [0.08, 0, 0], spine: [0.14, 0, 0], chest: [0.5, 0, 0], head: [0.34, 0, 0], fR: [-0.04, 0, 0.04], fL: [0.04, 0, 0.1], dR: [-0.06, 0, 0.08], dL: [0.06, 0, 0.18] },
    { u: 0.52, hip: [0, 0.12, -0.3], hipR: [-0.66, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [0.24, 0, 0], jaw: 0.6, fR: [-0.04, 0.72, 0.26], fL: [0.04, 0.56, 0.36], dR: [-0.08, 0, 0], dL: [0.08, 0, 0.12] },
    { u: 0.94, hip: [0, 0.3, -0.4], hipR: [-1, 0, 0], spine: [-0.22, 0, 0], chest: [-0.3, 0, 0], head: [0.3, 0, 0], jaw: 1.3, fR: [-0.05, 1.1, 0.12], fL: [0.05, 0.94, 0.26], dR: [-0.08, 0, 0], dL: [0.08, 0, 0.12] },
    { u: 0.985, hip: [0, 0.24, -0.14], hipR: [-0.5, 0, 0], chest: [-0.06, 0, 0], head: [0.3, 0, 0], fR: [-0.06, 0.62, 0.34], fL: [0.06, 0.54, 0.4] },
    { u: 1.03, hip: [0, 0, 0.06], hipR: [0.03, 0, 0], spine: [0.04, 0, 0], chest: [0.24, 0, 0], head: [0.2, 0, 0], jaw: 0.6, fR: [-0.08, 0, 0.12], fL: [0.08, 0, 0.16] },
    { u: 1.14, hip: [0, -0.22, 0.1] }, { u: 1.3, hip: [0, -0.38, 0.14], hipR: [0.32, 0, 0], spine: [0.16, 0, 0], chest: [0.74, 0, 0], head: [0.42, 0, 0], jaw: 0.3, fR: [-0.14, 0, 0.2], fL: [0.14, 0, 0.24], dR: [-0.08, 0.05, -0.04], dL: [0.08, 0, 0.06] },
    { u: 2.05, hip: [0, -0.26, 0.08], hipR: [0.16, 0, 0], chest: [0.44, 0, 0], head: [0.2, 0, 0], jaw: 0.3, fR: [-0.12, 0, 0.2], fL: [0.12, 0, 0.24], dR: [-0.06, 0, -0.04], dL: [0.06, 0, 0.04] },
    { u: 2.6, hip: [0, -0.02, 0], hipR: [-0.05, 0, 0], chest: [-0.12, 0, 0], head: [-0.08, 0, 0], fR: [0, 0.14, 0.12], fL: [0.05, 0, 0.12] }] },
  // Blick über die Schulter, Vorderläufe stemmen, Hinterhand senkt sich – beide Hinterhufe schlagen waagrecht aus
  hs_kick: { o: { fullBody: true, blend: 0.12, add: also((p, t, u) => strain(p, t, u), settle(1, 2.1)) }, k: [
    { u: 0.4, hip: [0.02, -0.14, -0.16], hipR: [-0.14, 0.12, 0], spine: [0, 0.28, 0], chest: [-0.12, 0.88, 0], head: [-0.05, 0.72, 0.1], fR: [-0.08, 0, 0.12], fL: [0.08, 0, 0.18], dR: [-0.03, 0, 0.1], dL: [0.03, 0, 0.2] },
    { u: 0.8, hip: [0.02, -0.32, -0.16], hipR: [-0.14, 0.12, 0], spine: [-0.1, 0.28, 0], chest: [0.05, 0.76, 0], head: [0.05, 0.66, 0.1], jaw: 0.2, fR: [-0.12, 0, 0.18], fL: [0.12, 0, 0.24], dR: [-0.03, 0, 0.22], dL: [0.03, 0, 0.28] },
    { u: 0.94, hip: [0, -0.02, 0.1], hipR: [0.42, 0.04, 0], spine: [0.16, 0.1, 0], chest: [0.44, 0.34, 0], head: [0.3, 0.34, 0], fR: [-0.12, 0, 0.16], fL: [0.12, 0, 0.22], dR: [-0.04, 0.5, 0.16], dL: [0.04, 0.55, 0.22] },
    { u: 1.02, hip: [0, 0.08, 0.26], hipR: [0.66, 0, 0], spine: [-0.06, 0, 0], chest: [0.42, 0, 0], head: [-0.18, 0, 0], jaw: 1, fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18], dR: [-0.1, 0.95, -0.9], dL: [0.1, 1.0, -0.84] },
    { u: 1.22, hip: [0, 0.1, 0.28], hipR: [0.7, 0, 0], spine: [-0.08, 0, 0], chest: [0.3, 0, 0], head: [-0.2, 0, 0], jaw: 1.1, dR: [-0.12, 0.98, -0.88], dL: [0.12, 1.04, -0.8] },
    { u: 1.66, hip: [0, 0.04, 0.2], hipR: [0.44, 0, 0], spine: [0.08, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0], jaw: 0.5, fR: [-0.12, 0, 0.12], fL: [0.12, 0, 0.18], dR: [-0.06, 0.56, -0.2], dL: [0.06, 0.62, -0.1] },
    { u: 2.1, hip: [0, -0.28, 0], hipR: [-0.14, 0, 0], spine: [0.1, 0, 0], chest: [-0.12, 0, 0], head: [-0.05, 0, 0], jaw: 0.2, fR: [-0.06, 0, 0.1], fL: [0.06, 0, 0.12], dR: [-0.07, 0, 0.02], dL: [0.07, 0, 0.1] }] },
  // Rückwärtssatz: tief in die Hocke, gestreckter Flug, federnde Landung
  hs_bound: { o: { fullBody: true, blend: 0.07, add: (p, _t, u) => ring(p, u, 1.95, C.hip + 1, -0.12, 9, 2.4) }, k: [
    { u: 0.55, hip: [0, -0.36, 0.16], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.3, 0, 0], head: [-0.1, 0, 0], jaw: 0.2, fR: [-0.08, 0, 0.26], fL: [0.08, 0, 0.3], dR: [-0.05, 0, 0.12], dL: [0.05, 0, 0.18] },
    { u: 0.95, hip: [0, -0.42, 0.22], hipR: [0.26, 0, 0], spine: [0.24, 0, 0], chest: [0.34, 0, 0], head: [-0.14, 0, 0], jaw: 0.4, fR: [-0.1, 0, 0.3], fL: [0.1, 0, 0.34], dR: [-0.05, 0, 0.12], dL: [0.05, 0, 0.18] },
    { u: 1.3, hip: [0, 0.42, -0.12], hipR: [-0.44, 0, 0], spine: [-0.2, 0, 0], chest: [-0.1, 0, 0], head: [0.3, 0, 0], jaw: 1, fR: [-0.03, 0.55, 0.86], fL: [0.05, 0.42, 0.9], dR: [-0.03, 0.36, -0.42], dL: [0.03, 0.3, -0.3] },
    { u: 1.72, hip: [0, 0.12, -0.12], hipR: [-0.3, 0, 0], spine: [-0.04, 0, 0], chest: [-0.05, 0, 0], head: [0.2, 0, 0], jaw: 0.4, fR: [-0.03, 0.44, 0.6], fL: [0.05, 0.36, 0.66], dR: [-0.06, 0, -0.24], dL: [0.06, 0, -0.14] },
    { u: 2, hip: [0, -0.34, -0.06], hipR: [0.06, 0, 0], spine: [0.16, 0, 0], chest: [0.32, 0, 0], head: [0.1, 0, 0], jaw: 0.1, fR: [-0.1, 0, 0.26], fL: [0.1, 0, 0.3], dR: [-0.06, 0, -0.05], dL: [0.06, 0, 0.06] },
    { u: 3, hip: [0, -0.2, -0.02], hipR: [0.02, 0, 0], spine: [0.06, 0, 0], chest: [0.12, 0, 0], head: [0.04, 0, 0], fR: [-0.05, 0, 0.14], fL: [0.05, 0, 0.16] }] },
  // Sturm: zweimal scharren, Geweih senken, Galopp, dann Bremsspur auf der Hinterhand
  hs_charge: { o: { run: true, blend: 0.12, add: (p, t, u) => { strain(p, t, u, 0.01); if (u > 0.55 && u < 0.97) { const k = within(u, 0.55, 0.97, 0.12); p[C.head + 1]! += Math.sin(t * 13) * 0.16 * k; p[C.head + 2]! += Math.sin(t * 13 + 0.9) * 0.14 * k; p[C.hip + 2]! += Math.sin(t * 9) * 0.03 * k; } if (u > 1 && u < 2) p[C.head + 2]! += Math.sin(t * 9) * 0.06; ring(p, u, 2.2, C.chest, 0.1); } }, k: [
    { u: 0.2, hip: [0, -0.06, -0.06], chest: [0.1, 0.1, 0], head: [0.1, 0, 0] }, ...paw(0.3, 0.58),
    { u: 0.6, hip: [0, -0.16, -0.16], hipR: [0.06, 0, 0], chest: [0.42, 0, 0], head: [0.42, 0, 0], jaw: 0.2 },
    { u: 0.94, hip: [0, -0.34, -0.44], hipR: [-0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.84, 0, 0], head: [0.66, 0, 0], jaw: 0.3, fR: [-0.05, 0, 0.16], fL: [0.06, 0, 0.22], dR: [-0.05, 0, 0.1], dL: [0.05, 0, 0.18] },
    { u: 1.08, hip: [0, 0.08, 0.26], hipR: [-0.22, 0, 0], spine: [-0.1, 0, 0], ...RAM, jaw: 0.9, fR: [-0.03, 0.4, 0.6], fL: [0.03, 0.32, 0.66], dR: [-0.03, 0, -0.5], dL: [0.03, 0, -0.42] },
    { u: 1.3, hip: [0, -0.02, 0.1], hipR: [0, 0, 0], spine: [0, 0, 0], ...RAM, jaw: 0.6 }, { u: 1.95, hip: [0, -0.02, 0.1], hipR: [0, 0, 0], ...RAM, jaw: 0.6, fR: [0, 0, 0.1], fL: [0, 0, 0.1], dR: [0, 0, 0], dL: [0, 0, 0] },
    { u: 2.14, hip: [0, -0.32, -0.26], hipR: [-0.24, 0.16, 0.06], spine: [0.1, 0.1, 0], chest: [-0.3, 0.2, 0], head: [-0.2, 0.15, 0], jaw: 1, fR: [-0.06, 0, 0.62], fL: [0.08, 0, 0.54], dR: [-0.08, 0, 0.42], dL: [0.08, 0, 0.5] },
    { u: 2.6, hip: [0, -0.18, -0.08], hipR: [-0.06, 0.04, 0], chest: [0.1, 0, 0], head: [0.05, 0, 0], jaw: 0.3, fR: [0, 0, 0.26], fL: [0.04, 0.08, 0.2], dR: [-0.03, 0, 0.14], dL: [0.03, 0, 0.2] }] },
  // Nebellauf: bäumt sich mit offenem Maul auf, taucht flach in den Nebel und kommt schlangengleich
  hs_mistrun: { o: { run: true, blend: 0.14, add: (p, t, u) => { strain(p, t, u); if (u > 1 && u < 2) { p[C.chest + 1]! += Math.sin(t * 7) * 0.24; p[C.spine + 1]! += Math.sin(t * 7 - 0.9) * 0.14; p[C.head + 1]! -= Math.sin(t * 7 + 0.6) * 0.16; } } }, k: [
    { u: 0.14, hip: [0, -0.18, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0] },
    { u: 0.42, hip: [0, 0.2, -0.24], hipR: [-0.56, 0, 0], spine: [-0.1, 0, 0], chest: [-0.4, 0, 0], head: [-0.36, 0, 0], jaw: 1.3, fR: [-0.03, 0.66, 0.34], fL: [0.03, 0.5, 0.46] },
    { u: 0.6, hip: [0, 0.16, -0.24], hipR: [-0.5, 0, 0], chest: [-0.5, 0.2, 0], head: [-0.4, 0.1, 0.1], jaw: 1.3, fR: [-0.03, 0.5, 0.42], fL: [0.03, 0.62, 0.4] },
    { u: 0.92, hip: [0, -0.42, -0.26], hipR: [0.12, 0, 0], spine: [0.2, 0, 0], chest: [0.66, 0, 0], head: [0.3, 0, 0], jaw: 0.4, fR: [-0.12, 0, 0.42], fL: [0.12, 0, 0.34], dR: [-0.08, 0, 0.1], dL: [0.08, 0, 0.18] },
    { u: 1.1, hip: [0, -0.06, 0.24], hipR: [-0.1, 0, 0], spine: [-0.12, 0, 0], chest: [0.5, 0, 0], head: [0.24, 0, 0], jaw: 1 }, { u: 1.9, hip: [0, -0.12, 0.12], chest: [0.46, 0, 0], head: [0.2, 0, 0], jaw: 1 },
    { u: 2.3, hip: [0, -0.24, -0.1], hipR: [-0.1, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], jaw: 0.5, fR: [0, 0, 0.36], fL: [0, 0, 0.3] }] },
  // Stampede: links, rechts, links stampfen – die Trommel vor der Herde
  hs_stampede: { o: { run: true, blend: 0.1, add: (p, t, u) => { strain(p, t, u); if (u > 1 && u < 2) p[C.head + 1]! += Math.sin(t * 12) * 0.12; } }, k: [
    { u: 0.12, fL: [0.02, 0.5, 0.36], hip: [-0.05, 0.04, -0.1], hipR: [-0.16, 0, -0.08], chest: [-0.2, 0.2, 0], head: [-0.1, 0, 0] }, { u: 0.24, fL: [0.04, 0, 0.24], hip: [0.02, -0.2, 0.04], hipR: [0.12, 0, 0.06], chest: [0.36, 0.1, 0], head: [0.3, 0, 0] },
    { u: 0.4, fL: [0.04, 0, 0.22], fR: [-0.02, 0.56, 0.4], hip: [0.05, 0.06, -0.12], hipR: [-0.2, 0, 0.08], chest: [-0.24, -0.2, 0], head: [-0.12, 0, 0] }, { u: 0.52, fR: [-0.04, 0, 0.26], hip: [-0.02, -0.22, 0.04], hipR: [0.13, 0, -0.06], chest: [0.4, -0.1, 0], head: [0.34, 0, 0] },
    { u: 0.7, fL: [0.03, 0.72, 0.44], fR: [-0.03, 0.62, 0.48], hip: [0, 0.18, -0.2], hipR: [-0.48, 0, 0], chest: [-0.3, 0, 0], head: [-0.2, 0, 0], jaw: 1.2 }, { u: 0.84, fL: [0.07, 0, 0.26], fR: [-0.07, 0, 0.22], hip: [0, -0.34, 0.04], hipR: [0.2, 0, 0], spine: [0.16, 0, 0], chest: [0.66, 0, 0], head: [0.6, 0, 0], jaw: 0.5 },
    { u: 1.08, hip: [0, 0.04, 0.24], hipR: [-0.12, 0, 0], spine: [-0.08, 0, 0], chest: [0.7, 0, 0], head: [0.62, 0, 0], jaw: 0.7 }, { u: 1.95, hip: [0, -0.04, 0.12], hipR: [0.03, 0, 0], chest: [0.66, 0, 0], head: [0.6, 0, 0], jaw: 0.7 },
    { u: 2.35, hip: [0, -0.3, -0.2], hipR: [-0.16, -0.12, 0], chest: [-0.1, -0.2, 0], head: [-0.1, 0, 0], fR: [-0.05, 0, 0.5], fL: [0.06, 0, 0.42], dR: [-0.05, 0, 0.36], dL: [0.05, 0, 0.3] }] },
  // Geweih in den Boden drehen, dann den Wurzelgrund aufreißen
  hs_roots: { o: { fullBody: true, blend: 0.14, add: (p, t, u) => { if (u > 0.4 && u < 1) { p[C.head + 2]! += Math.sin(t * 17) * 0.16; p[C.chest + 1]! += Math.sin(t * 17 + 0.8) * 0.1; p[C.hip + 2]! += Math.sin(t * 17) * 0.02; } ring(p, u, 1.3, C.chest, 0.14); } }, k: [
    { u: 0.16, hip: [0, 0.02, -0.12], hipR: [-0.12, 0, 0], chest: [-0.24, 0, 0], head: [-0.1, 0, 0] },
    { u: 0.42, hip: [0, -0.4, 0.14], hipR: [0.36, 0, 0], spine: [0.2, 0, 0], chest: [0.8, 0, 0], head: [0.5, 0, 0], jaw: 0.1, fR: [-0.18, 0, 0.14], fL: [0.18, 0, 0.2], dR: [-0.05, 0, -0.1], dL: [0.05, 0, 0] },
    { u: 0.93, hip: [0, -0.46, 0.12], hipR: [0.4, 0, 0], spine: [0.24, 0, 0], chest: [0.86, 0, 0], head: [0.56, 0, 0], jaw: 0.2, fR: [-0.2, 0, 0.2], fL: [0.2, 0, 0.26], dR: [-0.05, 0, -0.16], dL: [0.05, 0, -0.06] },
    { u: 0.99, hip: [0, -0.26, 0], hipR: [0.12, 0, 0], chest: [0.92, 0, 0], head: [0.7, 0, 0] }, // die Hinterhand reißt, das Geweih hängt noch im Grund
    { u: 1.05, hip: [0, -0.06, -0.08], hipR: [-0.14, 0, 0], spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], head: [-0.16, 0, 0], jaw: 1, fR: [-0.18, 0, 0.24], fL: [0.18, 0, 0.28] },
    { u: 1.5, hip: [0, 0.1, -0.16], hipR: [-0.36, 0, 0], spine: [-0.14, 0, 0], chest: [-0.66, 0, 0], head: [-0.6, 0, 0], jaw: 1.3, fR: [-0.16, 0.12, 0.3], fL: [0.18, 0, 0.28], dR: [-0.05, 0, -0.06], dL: [0.05, 0, 0.06] },
    { u: 2.1, hip: [0, 0.04, -0.1], hipR: [-0.24, 0, 0], chest: [-0.46, 0, 0], head: [-0.46, 0, 0], jaw: 0.9, fR: [-0.14, 0, 0.26], fL: [0.16, 0, 0.26] },
    { u: 2.5, hip: [0, -0.18, 0], hipR: [0.06, 0, 0], chest: [0.2, 0, 0], head: [0.14, 0, 0], jaw: 0.1, fR: [-0.08, 0, 0.14], fL: [0.08, 0, 0.16] }] },
  // Ruf: saugt den Atem ein, wirft das Geweih in den Nacken und röhrt mit gehobenem Lauf
  hs_call: { o: { fullBody: true, blend: 0.18, add: (p, t, u) => { if (u < 0.85) p[C.spine]! += Math.sin(t * 5) * 0.03 * u; if (u > 0.95 && u < 2.6) { p[C.head]! += Math.sin(t * 38) * 0.03; p[C.chest + 1]! += Math.sin(t * 5.2) * 0.12; p[C.jaw]! += Math.sin(t * 38) * 0.12; } } }, k: [
    { u: 0.35, hip: [0, -0.14, -0.08], hipR: [0.08, 0, 0], spine: [0.08, 0, 0], chest: [0.52, 0, 0], head: [0.5, 0, 0], jaw: 0.1, fR: [0, 0, 0.1] },
    { u: 0.82, hip: [0, -0.24, -0.16], hipR: [0.12, 0, 0], spine: [0.16, 0, 0], chest: [0.7, 0.1, 0], head: [0.74, 0, 0], jaw: 0.1, fR: [-0.03, 0, 0.16], fL: [0.05, 0, 0.1] },
    { u: 1.0, hip: [0, 0.04, 0.02], hipR: [-0.18, 0, 0], spine: [-0.14, 0, 0], chest: [-0.56, 0, 0], head: [-0.62, 0, 0], jaw: 1.4, fR: [-0.02, 0.4, 0.34, 0.4], fL: [0.05, 0, 0.12] },
    { u: 1.6, hip: [0, 0.07, 0.03], hipR: [-0.24, 0, 0], spine: [-0.18, 0, 0], chest: [-0.72, 0, 0], head: [-0.74, 0, 0], jaw: 1.5, fR: [-0.02, 0.48, 0.32, 0.5], fL: [0.05, 0, 0.12] },
    { u: 2.45, hip: [0, 0.05, 0.02], hipR: [-0.2, 0, 0], spine: [-0.14, 0, 0], chest: [-0.62, 0, 0], head: [-0.66, 0, 0], jaw: 1.3, fR: [-0.02, 0.36, 0.3, 0.4], fL: [0.05, 0, 0.12] },
    { u: 2.75, hip: [0, -0.12, 0], hipR: [0.04, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0], jaw: 0.2, fR: [0, 0, 0.12] }] },
  // Verschwinden: dreht sich in den eigenen Nebel ein und sinkt
  hs_vanish: { o: { fullBody: true, blend: 0.16 }, k: [
    { u: 0.3, hip: [0, 0, 0], hipR: [-0.1, -0.2, 0], chest: [-0.3, -0.5, 0], head: [-0.2, -0.4, 0], jaw: 0.6, fR: [0, 0.24, 0.12] },
    { u: 0.8, hip: [0.04, -0.26, -0.1], hipR: [0.06, 0.5, 0.1], spine: [0.1, 0.42, 0], chest: [0.44, 0.9, 0.2], head: [0.3, 0.7, 0.2], jaw: 0.2, fR: [0.12, 0, 0.2], fL: [0.2, 0, 0.02], dR: [-0.1, 0, 0], dL: [0, 0.1, -0.1] },
    { u: 1, hip: [0.04, -0.4, -0.1], hipR: [0.1, 0.8, 0.14], spine: [0.16, 0.5, 0], chest: [0.6, 1, 0.2], head: [0.36, 0.8, 0.2], fR: [0.12, 0, 0.2], fL: [0.2, 0, 0.02] },
    { u: 3, hip: [0.04, -0.62, -0.1], hipR: [0.12, 1.1, 0.16], spine: [0.2, 0.5, 0], chest: [0.8, 1, 0.2], head: [0.4, 0.8, 0.2] }] },
  // Auftritt (2,6 s): liegt im Laub, das Haupt hebt sich, die Läufe stemmen ihn hoch, dann der erste Ruf
  intro: { o: { phased: false, fullBody: true, blend: 0.01, add: (p, t, u) => { if (u > 0.62 && u < 0.86) { p[C.head]! += Math.sin(t * 36) * 0.03; p[C.jaw]! += Math.sin(t * 36) * 0.1; p[C.chest + 1]! += Math.sin(t * 6) * 0.1; } } }, k: [
    { u: 0, hip: [0, -0.56, 0], hipR: [0.06, 0, 0.08], spine: [0.08, 0.1, 0], chest: [0.95, 0.4, 0], head: [0.5, 0.2, 0], fR: [-0.16, 0.04, 0.34], fL: [0.16, 0.04, 0.4], dR: [-0.12, 0.03, 0.28], dL: [0.12, 0.03, 0.34] },
    { u: 0.14, hip: [0, -0.54, 0], hipR: [0.06, 0, 0.08], chest: [0.9, 0.4, 0], head: [0.5, 0.2, 0], fR: [-0.16, 0.04, 0.34], fL: [0.16, 0.04, 0.4], dR: [-0.12, 0.03, 0.28], dL: [0.12, 0.03, 0.34] },
    { u: 0.28, hip: [0, -0.5, -0.04], hipR: [0, 0, 0.04], chest: [0.05, -0.1, 0], head: [0, -0.1, 0], fR: [-0.14, 0.1, 0.36], fL: [0.14, 0.04, 0.4], dR: [-0.12, 0.03, 0.28], dL: [0.12, 0.03, 0.34] },
    { u: 0.38, hip: [0, -0.4, -0.02], hipR: [-0.24, 0, 0], chest: [0.1, 0, 0], head: [0.12, 0, 0], fR: [-0.08, 0, 0.36], fL: [0.12, 0.12, 0.4], dR: [-0.1, 0, 0.26], dL: [0.1, 0, 0.3] },
    { u: 0.5, hip: [0, -0.1, -0.06], hipR: [0.02, 0, 0], spine: [0.1, 0, 0], chest: [0.5, 0, 0], head: [0.5, 0, 0], jaw: 0.1, fR: [-0.06, 0, 0.22], fL: [0.08, 0, 0.2], dR: [-0.05, 0, 0.1], dL: [0.05, 0, 0.14] },
    { u: 0.58, hip: [0, -0.2, -0.12], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], chest: [0.66, 0, 0], head: [0.66, 0, 0], jaw: 0.1, fR: [-0.06, 0, 0.18], fL: [0.08, 0, 0.18], dR: [-0.05, 0, 0.04], dL: [0.05, 0, 0.1] },
    { u: 0.66, hip: [0, 0.14, -0.1], hipR: [-0.5, 0, 0], spine: [-0.16, 0, 0], chest: [-0.5, 0, 0], head: [-0.56, 0, 0], jaw: 1.5, fR: [-0.04, 0.6, 0.4], fL: [0.05, 0.36, 0.5], dR: [-0.05, 0, -0.04], dL: [0.05, 0, 0.08] },
    { u: 0.84, hip: [0, 0.12, -0.1], hipR: [-0.44, 0, 0], spine: [-0.14, 0, 0], chest: [-0.6, 0, 0], head: [-0.6, 0, 0], jaw: 1.4, fR: [-0.04, 0.5, 0.42], fL: [0.05, 0.42, 0.46], dR: [-0.05, 0, -0.04], dL: [0.05, 0, 0.08] },
    { u: 0.91, hip: [0, -0.28, 0.08], hipR: [0.18, 0, 0], spine: [0.1, 0, 0], chest: [0.4, 0, 0], head: [0.2, 0, 0], jaw: 0.4, fR: [-0.07, 0, 0.2], fL: [0.07, 0, 0.24] }] },
  // Phasenwechsel (3,2 s): Krampf in die Knie, Dornen brechen aus dem Rücken, hält zitternd, stampft in Kampfstellung
  phase: { o: { phased: false, fullBody: true, blend: 0.1, add: (p, t, u) => { if (u > 0.17 && u < 0.74) { const e = Math.sin(((u - 0.17) / 0.57) * Math.PI); p[C.chest]! += Math.sin(t * 5.2) * 0.1 * e; p[C.head + 1]! += Math.sin(t * 6.4) * 0.22 * e; p[C.chest + 1]! += Math.sin(t * 6.4 - 0.8) * 0.12 * e; p[C.fR + 1]! += Math.sin(t * 7.3) * 0.1 * e; p[C.fL + 1]! -= Math.sin(t * 7.3) * 0.1 * e; } /* bäumt sich gegen den Schmerz */ const k = u < 0.27 ? u / 0.27 : u < 0.74 ? 0.8 : 0; p[C.hip]! += Math.sin(t * 57) * 0.016 * k; p[C.head + 2]! += Math.sin(t * 43) * 0.045 * k; p[C.jaw]! += Math.sin(t * 38) * 0.1 * k; } }, k: [
    { u: 0.07, hip: [0, 0, -0.14], hipR: [-0.16, 0.06, 0.1], chest: [-0.5, 0.3, 0.1], head: [-0.4, 0.2, 0.1], jaw: 1.3, fR: [-0.03, 0.2, 0.16] },
    { u: 0.18, hip: [0, -0.4, 0.04], hipR: [0.34, 0, 0], spine: [0.26, 0, 0], chest: [0.7, 0, 0], head: [0.4, 0, 0], jaw: 0.6, fR: [-0.18, 0.03, 0.1], fL: [0.18, 0.03, 0.16], dR: [-0.06, 0, -0.1], dL: [0.06, 0, 0] },
    { u: 0.26, hip: [0, -0.48, 0.05], hipR: [0.38, 0, 0], spine: [0.34, 0, 0], chest: [0.86, 0, 0], head: [0.5, 0, 0], jaw: 0.3, fR: [-0.2, 0.03, 0.1], fL: [0.2, 0.03, 0.16], dR: [-0.06, 0, -0.1], dL: [0.06, 0, 0] },
    { u: 0.33, hip: [0, 0.28, -0.24], hipR: [-0.8, 0, 0], spine: [-0.26, 0, 0], chest: [-0.5, 0, 0], head: [-0.5, 0, 0], jaw: 1.6, fR: [-0.12, 0.96, 0.4], fL: [0.12, 0.8, 0.5], dR: [-0.06, 0, -0.06], dL: [0.06, 0, 0.08] },
    { u: 0.45, hip: [0.04, 0.2, -0.22], hipR: [-0.6, 0.12, 0.08], spine: [-0.18, 0.08, 0], chest: [-0.3, 0.4, 0.14], head: [-0.36, 0.26, 0.24], jaw: 1.2 }, { u: 0.58, hip: [-0.04, 0.3, -0.25], hipR: [-0.86, -0.1, -0.08], spine: [-0.26, -0.08, 0], chest: [-0.6, -0.4, -0.14], head: [-0.6, -0.26, -0.24], jaw: 1.6 },
    { u: 0.7, hip: [0, 0.24, -0.22], hipR: [-0.7, 0, 0], spine: [-0.2, 0, 0], chest: [-0.6, 0, 0], head: [-0.54, 0, 0], jaw: 1.5, fR: [-0.12, 0.8, 0.44], fL: [0.12, 0.9, 0.42], dR: [-0.06, 0, -0.06], dL: [0.06, 0, 0.08] },
    { u: 0.77, hip: [0, -0.34, 0.1], hipR: [0.24, 0, 0], spine: [0.14, 0, 0], chest: [0.56, 0, 0], head: [0.3, 0, 0], jaw: 0.6, fR: [-0.12, 0, 0.18], fL: [0.12, 0, 0.24], dR: [-0.04, 0, -0.06], dL: [0.04, 0, 0] },
    { u: 0.9, hip: [0, -0.24, 0.04], hipR: [0.12, 0, 0], chest: [0.36, 0, 0], head: [0.24, 0, 0], jaw: 0.4, fR: [-0.1, 0, 0.16], fL: [0.1, 0, 0.2] }] },
  // Taumeln: Vorderläufe knicken ein, das Geweih zieht ihn zu Boden, dann stemmt er sich hoch
  stagger: { o: { phased: false, fullBody: true, blend: 0.05, add: (p, t, u) => {
    // auf den Vorderknien: ringt nach Luft, stemmt sich zweimal hoch, die Hufe rutschen weg und er schlägt wieder hin
    const w = within(u, 0.12, 0.84, 0.05); if (w <= 0) return; const [up, hit] = tries(t, [[0.85, 0.85], [1.95, 0.95]]), b = Math.sin(t * 5.2);
    p[C.hip + 1]! += (0.2 * up - 0.1 * hit + 0.014 * b) * w; p[C.hipR]! -= (0.3 * up - 0.08 * hit) * w; p[C.hipR + 2]! += 0.07 * Math.sin(t * 2.3) * w; p[C.spine]! += (0.05 * b - 0.1 * up) * w; p[C.chest]! += (0.07 * b - 0.75 * up + 0.2 * hit) * w; p[C.chest + 1]! += 0.16 * Math.sin(t * 2.1) * w; p[C.head]! += (0.06 * Math.sin(t * 5.2 - 0.8) - 0.3 * up + 0.22 * hit) * w; p[C.head + 2]! += (0.14 * Math.sin(t * 2.1 + 1) + 0.05 * up * Math.sin(t * 34)) * w; p[C.jaw]! += (0.5 * up + 0.12 * b) * w;
    p[C.fR + 2]! += 0.34 * up * w; p[C.fR + 1]! += 0.05 * up * w; p[C.fL + 2]! += 0.16 * up * Math.max(0, Math.sin(t * 11)) * w; p[C.dR + 2]! -= 0.1 * up * w;
  } }, k: [
    { u: 0.035, hip: [0.1, 0.02, -0.26], hipR: [-0.3, 0.14, 0.18], spine: [0, 0.1, 0], chest: [-0.6, 0.45, 0.25], head: [-0.5, 0.35, 0.25], jaw: 1.4, fR: [-0.12, 0.4, 0.2], fL: [0.14, 0.1, 0.2] },
    { u: 0.1, hip: [-0.06, -0.3, 0.02], hipR: [0.42, -0.06, -0.1], spine: [0.12, 0, 0], chest: [0.5, -0.3, -0.1], head: [0.4, -0.2, -0.1], jaw: 0.6, fR: [-0.2, 0.05, -0.1, 0.8], fL: [0.2, 0.04, 0.16], dR: [-0.1, 0, -0.06], dL: [0.1, 0, 0.06] },
    { u: 0.17, hip: [0, -0.46, 0.06], hipR: [0.5, 0, 0.08], spine: [0.16, 0, 0], chest: [0.86, 0.2, 0.1], head: [0.3, 0.1, 0.15], jaw: 0.4, fR: [-0.2, 0.06, -0.14, 1], fL: [0.2, 0.06, -0.08, 1], dR: [-0.1, 0, -0.06], dL: [0.1, 0, 0.06] },
    { u: 0.78, hip: [0, -0.44, 0.05], hipR: [0.46, 0, 0.04], spine: [0.14, 0, 0], chest: [0.78, -0.15, -0.05], head: [0.28, -0.1, -0.1], jaw: 0.3, fR: [-0.2, 0.06, -0.14, 1], fL: [0.2, 0.06, -0.08, 1], dR: [-0.1, 0, -0.06], dL: [0.1, 0, 0.06] },
    { u: 0.87, hip: [0, -0.3, 0], hipR: [0.2, 0, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], jaw: 0.2, fR: [-0.12, 0, 0.2], fL: [0.18, 0.05, 0, 0.6], dR: [-0.06, 0, 0], dL: [0.06, 0, 0.06] },
    { u: 0.94, hip: [0, 0, -0.04], hipR: [-0.1, 0, 0], chest: [-0.2, 0.1, 0.2], head: [-0.2, 0.1, 0.25], jaw: 0.7, fR: [-0.05, 0, 0.12], fL: [0.06, 0, 0.14] }] },
};
/** Der Schub läuft von hinten nach vorn: Hinterläufe, Kreuz, Schulter, Hals, Haupt */
const PUSH: Lead = { dR: [0.13, 0], dL: [0.13, 0], hip: [0.1, 0.02], hipR: [0.085, 0.02], fR: [0.07, 0], fL: [0.07, 0], spine: [0.05, 0], chest: [0.01, -0.02], head: [-0.012, -0.07] };
/** Gewicht und weitere Fassungen; außer dem Kehrschwung (sein Bogen liegt fest) darf jede Bewegung auch spiegelverkehrt laufen */
const HEFT: Record<string, Weight> = {
  hs_gore: { heft: 0.9, swing: 0.2, follow: 0.18, load: 0.9, hit: 1.04, through: 1.4, lead: PUSH, mirror: true, alts: [[
    { u: 0.5, chest: [0.6, -0.36, 0.12], head: [0.48, -0.22, 0.22], spine: [0.1, -0.1, 0] }, { u: 0.9, chest: [0.94, -0.32, 0.12], head: [0.7, -0.18, 0.24] }, { u: 1.4, chest: [-0.6, 0.34, -0.1], head: [-0.64, 0.22, -0.34], spine: [-0.14, 0.14, 0], hipR: [-0.44, 0.12, -0.06], fR: [-0.03, 0.22, 0.42], fL: [0.04, 0.46, 0.44] }]] },
  hs_toss: { heft: 0.9, swing: 0.2, follow: 0.2, load: 0.92, hit: 1.06, through: 1.4, lead: PUSH, alts: [
    [{ u: 0.45, hip: [-0.04, 0.02, -0.16], hipR: [-0.1, -0.2, 0.05], chest: [-0.24, -0.5, 0.2], head: [-0.2, -0.4, 0.3] }, { u: 0.7, chest: [0.2, -0.76, 0.28], head: [0.2, -0.54, 0.5] }],
    [{ u: 0.45, fR: [-0.14, 0.12, 0.16], hip: [0.04, -0.12, -0.04] }, { u: 0.92, fR: [-0.22, 0, 0.26], hip: [-0.12, -0.32, -0.12] }, { u: 1.4, fR: [-0.1, 0, 0.3], fL: [0.2, 0.2, 0.4], hip: [0.12, -0.04, 0.2] }, { u: 1.9, fL: [0.16, 0, 0.36], fR: [-0.06, 0, 0.28] }] ] },
  hs_hoof: { heft: 1, swing: 0.13, follow: 0.16, load: 0.94, hit: 1.03, through: 1.3, dip: 0, mirror: true, lead: { hip: [0.06, 0.02], hipR: [0.07, 0.02], spine: [0.05, 0], fR: [0, 0], fL: [0.015, 0], chest: [0, -0.03], head: [-0.03, -0.07] }, alts: [[{ u: 0.52, fR: [-0.04, 0.46, 0.4], fL: [0.04, 0.78, 0.24], hipR: [-0.6, 0.08, 0.05] }, { u: 0.94, hipR: [-0.94, 0.12, 0.06], chest: [-0.34, 0.16, 0.06], fR: [-0.05, 0.84, 0.36], fL: [0.05, 1.12, 0.1] }]] },
  hs_kick: { heft: 0.9, swing: 0.16, follow: 0.1, load: 0.8, hit: 1.02, through: 1.22, dip: 0, mirror: true, lead: { hip: [0.07, 0], hipR: [0.08, 0], dR: [0, 0], dL: [0.012, 0], chest: [0.05, -0.06], head: [0.03, -0.09] } },
  hs_roots: { heft: 0.9, swing: 0.14, follow: 0.24, load: 0.93, hit: 1.05, through: 1.5, dip: 0, mirror: true, lead: PUSH, alts: [[{ u: 0.16, chest: [-0.1, 0.4, 0.12], head: [0, 0.3, 0.24] }, { u: 1.5, chest: [-0.6, 0.3, 0.1], head: [-0.56, 0.2, 0.3], hipR: [-0.34, 0.1, 0.05] }, { u: 2.1, chest: [-0.42, 0.18, 0.06], head: [-0.44, 0.1, 0.16] }]] },
  // Läufe und Sätze: Der Abdruck ist der Schlag, danach gilt die Zeit des Laufs. Beim Scharren und Stampfen spritzt die Erde auf einer festen Seite, darum hier keine Spiegelung
  hs_charge: { sustain: true, heft: 0.7, load: 0.94, hit: 1.04, through: 1.16, swing: 0.18, follow: 0.2, dip: 0, lead: PUSH, alts: [
    [{ u: 0.2, hip: [0, 0.06, -0.12], hipR: [-0.2, 0, 0], chest: [-0.3, 0.3, 0.05], head: [-0.3, 0.2, 0.1], jaw: 0.8 }, { u: 0.45, chest: [0.3, -0.34, 0.1], head: [0.3, -0.24, 0.2] }, { u: 0.6, chest: [0.44, 0.22, -0.1], head: [0.44, 0.16, -0.2], jaw: 0.3 }, { u: 1.08, hipR: [-0.24, 0, 0], hip: [0, 0.12, 0.2] }, { u: 2.14, hipR: [-0.2, -0.3, -0.08], hip: [0.05, -0.3, -0.2], chest: [-0.2, -0.36, 0], head: [-0.2, -0.2, 0] }]] }, // wirft das Haupt, wiegt das Geweih und bricht am Ende zur anderen Seite aus
  hs_bound: { sustain: true, heft: 0.4, load: 0.95, hit: 1.06, through: 1.3, swing: 0.1, follow: 0.105, dip: 0, mirror: true, alts: [[{ u: 0.55, hipR: [0.16, 0.24, 0.08], chest: [0.2, -0.3, 0.1] }, { u: 1.3, hipR: [-0.36, 0.2, 0.12], spine: [-0.14, 0.12, 0], chest: [-0.05, -0.24, 0.05], fR: [-0.1, 0.62, 0.7], fL: [0.05, 0.36, 0.96] }, { u: 1.72, hipR: [-0.24, 0.12, 0.04] }]] },
  hs_mistrun: { sustain: true, heft: 0.6, load: 0.92, hit: 1.04, through: 1.125, swing: 0.17, follow: 0.2, dip: 0, mirror: true, lead: PUSH, alts: [[{ u: 0.14, chest: [0.2, 0.5, 0.1], head: [0.1, 0.4, 0.1] }, { u: 0.42, hip: [0, 0.02, -0.16], hipR: [-0.12, 0.1, 0], chest: [-0.5, 0.2, 0.1], head: [-0.5, 0.1, 0.1], fR: [-0.03, 0.34, 0.24], fL: [0.03, 0, 0.12] }, { u: 0.6, hip: [0, -0.06, -0.2], hipR: [-0.05, 0, 0], chest: [-0.56, -0.24, -0.1], head: [-0.5, -0.1, -0.1], fR: [-0.03, 0, 0.2], fL: [0.03, 0, 0.16] }]] }, // röhrt im Stand, statt sich aufzubäumen
  hs_stampede: { sustain: true, heft: 0.8, load: 0.86, hit: 1.04, through: 1.17, swing: 0.16, follow: 0.2, dip: 0, lead: PUSH, alts: [[{ u: 0.12, chest: [-0.34, 0.34, 0.1], head: [-0.24, 0.2, 0.1], jaw: 0.8 }, { u: 0.4, chest: [-0.38, -0.34, -0.1], head: [-0.26, -0.2, -0.1], jaw: 0.8 }, { u: 0.7, hipR: [-0.6, 0, 0], chest: [-0.5, 0, 0], head: [-0.46, 0, 0], jaw: 1.4 }, { u: 2.35, hipR: [-0.12, 0.2, 0], chest: [-0.1, 0.26, 0] }]] },
  hs_vanish: { even: true, mirror: true },
  hs_call: { even: true, mirror: true, alts: [[{ u: 1.3, chest: [-0.6, 0.34, 0.06], head: [-0.68, 0.12, 0.1] }, { u: 1.6, chest: [-0.7, 0.1, 0] }, { u: 2.1, chest: [-0.64, -0.36, -0.06], head: [-0.7, -0.12, -0.1] }]] },
};
/** Phase 2, der Nebel führt ihn: tief und schlangengleich, der Hals wiegt sich, ehe er zustößt */
const mist: Add = (p, _t, u) => { const w = arc(u, 0.08, 0.35, 0.72, 0.9), s = Math.sin(u * 15), c = Math.sin(u * 15 - 1); p[C.hip + 1]! -= 0.07 * w; p[C.hip]! += 0.05 * c * w; p[C.spine + 1]! -= 0.16 * c * w; p[C.chest + 1]! += 0.34 * s * w; p[C.head + 1]! -= 0.24 * c * w; p[C.head + 2]! += 0.2 * s * w; };
/** Phase 3, der Splitter reißt an ihm: Krämpfe fahren durch den Leib, nach dem Schlag bricht er tiefer ein und reißt sich hoch */
const rage: Add = (p, t, u) => {
  const w = arc(u, 0.05, 0.2, 0.74, 0.88), q = (t * 2.3) % 1, j = Math.exp(-q * 7) * Math.min(1, q * 14) * w, v = Math.floor(t * 2.3) % 2 ? 1 : -1; p[C.chest]! -= 0.24 * j; p[C.chest + 1]! += 0.34 * v * j; p[C.head + 2]! += 0.55 * v * j; p[C.head]! -= 0.2 * j; p[C.spine + 1]! -= 0.12 * v * j; p[C.hipR + 2]! += 0.08 * v * j; p[C.jaw]! += 0.3 * w + 0.8 * j;
  const e = arc(u, 1.7, 2.05, 2.15, 2.6); p[C.hip + 1]! -= 0.12 * e; p[C.chest]! += 0.24 * e; p[C.head + 2]! += 0.14 * e * Math.sin(t * 27); p[C.jaw]! += 0.6 * e;
};
export const STAG_MOVES: MoveSet = { ...weighted(BASE, HEFT, true), ...staged(BASE, HEFT, {
  2: { add: mist, k: {
    // aus dem Kauern: kein Aufrichten mehr, der Stoß kommt flach aus dem Nebel
    hs_gore: [{ u: 0.16, hip: [0, -0.2, -0.05], hipR: [0, 0, 0], chest: [0.5, 0, 0], head: [0.2, 0, 0], fL: [0, 0, 0.06] }, { u: 0.5, hip: [0, -0.32, -0.26], chest: [0.86, 0, 0] }],
    hs_charge: [{ u: 0.2, hip: [0, -0.2, -0.1], chest: [0.4, 0, 0], head: [0.34, 0, 0] }, { u: 0.6, hip: [0, -0.3, -0.26], hipR: [0, 0, 0], chest: [0.7, 0, 0], head: [0.56, 0, 0] }, { u: 0.94, hip: [0, -0.42, -0.46], chest: [0.92, 0, 0], head: [0.66, 0, 0] }, { u: 1.08, hip: [0, -0.02, 0.32], hipR: [-0.12, 0, 0] }, { u: 2.14, hipR: [0.02, 0.2, 0.06], hip: [-0.04, -0.4, -0.3] }] } },
  3: { add: rage, k: {
    // stampft erst wild in den Boden, dann reißt er das Geweih aus der Tiefe hoch und kippt fast hintenüber
    hs_gore: [{ u: 0.16, hip: [0, 0.14, -0.14], hipR: [-0.44, 0, 0], chest: [-0.4, 0, 0], head: [-0.3, 0, 0], jaw: 1.2, fR: [-0.03, 0.5, 0.3], fL: [0.03, 0.36, 0.36] }, { u: 0.36, hip: [0, -0.34, -0.02], hipR: [0.22, 0, 0], chest: [0.9, 0, 0], head: [0.6, 0, 0], fR: [-0.1, 0, 0.16], fL: [0.1, 0, 0.1] }, { u: 1.4, hip: [0.05, 0.24, 0.34], hipR: [-0.7, 0.1, 0.1], chest: [-0.8, 0.16, 0.1], head: [-0.8, 0.1, 0.3], fR: [-0.03, 0.66, 0.36], fL: [0.04, 0.46, 0.4] }],
    hs_toss: [{ u: 0.14, chest: [-0.1, 0.6, -0.2], head: [-0.1, 0.4, -0.4], hipR: [-0.1, 0.2, -0.08], jaw: 1 }, { u: 1.4, hip: [0.18, -0.06, 0.24], hipR: [-0.08, 0.6, -0.2], fR: [0.06, 0.34, 0.4], dR: [0.02, 0, -0.2], dL: [0.12, 0.05, -0.06] }, { u: 1.9, hip: [0.12, -0.26, 0.14], hipR: [0.14, 0.44, -0.14], fR: [0.04, 0, 0.36] }],
    // zwei wütende Tritte in der Luft, der zweite zieht ihn höher
    hs_hoof: [{ u: 0.44, hip: [0, 0.16, -0.24], hipR: [-0.62, 0, 0], chest: [-0.3, 0, 0], fR: [-0.05, 0.8, 0.3], fL: [0.05, 0.5, 0.5], jaw: 1.4 }, { u: 0.68, hip: [0.03, 0.04, -0.2], hipR: [-0.44, 0.06, 0.06], chest: [0.2, 0, 0], fR: [-0.05, 0.4, 0.5], fL: [0.05, 0.66, 0.34] }, { u: 1.3, hip: [0, -0.46, 0.16], hipR: [0.4, 0, 0.05], chest: [0.92, 0, 0], head: [0.5, 0, 0.16], fR: [-0.2, 0, 0.24], fL: [0.18, 0, 0.18] }],
    hs_charge: [{ u: 0.2, hip: [0, 0.1, -0.18], hipR: [-0.34, 0, 0], chest: [-0.4, 0.3, 0.05], head: [-0.36, 0.2, 0.1], jaw: 1.2 }, { u: 0.45, chest: [0.4, -0.4, 0.1], head: [0.4, -0.3, 0.3] }, { u: 1.08, hipR: [-0.34, 0, 0], hip: [0, 0.18, 0.2] }, { u: 2.14, hipR: [-0.2, -0.36, -0.14], hip: [0.08, -0.38, -0.2], chest: [0.1, -0.4, 0], head: [0, -0.3, 0.2] }],
    phase: [{ u: 0.33, hipR: [-0.5, 0.2, 0.16], hip: [0.06, 0.1, -0.2], chest: [-0.7, 0.5, 0.2], head: [-0.6, 0.4, 0.4] }, { u: 0.45, hipR: [-0.86, -0.16, -0.12], hip: [-0.06, 0.28, -0.24], chest: [-0.4, -0.6, -0.2], head: [-0.4, -0.4, -0.4] }, { u: 0.58, hipR: [0.3, 0.1, 0.12], hip: [0.04, -0.4, 0.1], chest: [0.9, 0.3, 0.1], head: [0.5, 0.2, 0.3], fR: [-0.16, 0, 0.16], fL: [0.16, 0, 0.22] }] } },
}, true) };
/** Tod: ein letztes Aufbäumen, die Knie brechen, er fällt auf die Seite in sein eigenes Laub */
export const STAG_DEATH: Key[] = [
  { u: 0.062, hip: [0, 0.18, -0.2], hipR: [-0.6, 0, 0.1], spine: [-0.1, 0, 0], chest: [-0.6, 0.2, 0], head: [-0.55, 0, 0], jaw: 1.5, fR: [-0.05, 0.7, 0.3], fL: [0.05, 0.44, 0.5], root: [0, 0, 0, 0, 0] },
  { u: 0.135, hip: [0, 0.16, -0.2], hipR: [-0.54, 0.05, 0.14], chest: [-0.7, 0.3, 0.1], head: [-0.6, 0.1, 0], jaw: 1.3, fR: [-0.05, 0.56, 0.36], fL: [0.05, 0.52, 0.44], root: [0, 0, 0.04, 0, 0] },
  { u: 0.218, hip: [0, -0.4, 0.04], hipR: [0.36, 0, 0.1], spine: [0.1, 0, 0], chest: [0.6, -0.1, 0], head: [0.3, 0, 0], jaw: 0.5, fR: [-0.18, 0.05, -0.1, 0.8], fL: [0.18, 0.05, -0.04, 0.8], dR: [-0.08, 0, 0], dL: [0.08, 0, 0.1], root: [0, 0, 0.1, 0, 0] },
  { u: 0.27, hip: [0, -0.44, 0.04], hipR: [0.3, 0, 0.12], chest: [0.5, 0.1, 0.05], head: [0.2, 0, 0.1], jaw: 0.6, fR: [-0.18, 0.05, -0.08, 0.8], fL: [0.18, 0.05, 0, 0.8], dR: [-0.1, 0, 0.14], dL: [0.1, 0, 0.2], root: [0.02, 0, 0.16, 0, 0] },
  { u: 0.373, hip: [0, -0.6, 0], hipR: [0.05, 0, 0.06], spine: [0.04, 0.1, 0], chest: [0.42, 0.5, -0.1], head: [0.2, 0.3, -0.2], jaw: 0.9, fR: [-0.2, 0.08, 0.32], fL: [0.22, 0.1, 0.4], dR: [-0.14, 0.05, 0.32], dL: [0.16, 0.05, 0.38], root: [0.08, 0, 0.42, -0.02, 0] },
  { u: 0.415, hip: [0, -0.56, 0], chest: [0.36, 0.5, -0.1], head: [0.12, 0.3, -0.2], jaw: 0.8, root: [0.08, 0, 0.36, -0.02, 0] },
  { u: 0.519, hip: [0, -0.61, 0], hipR: [0.04, 0, 0.05], spine: [0.05, 0.1, 0], chest: [0.52, 0.5, -0.2], head: [0.24, 0.3, -0.25], jaw: 0.6, fR: [-0.2, 0.08, 0.34], fL: [0.22, 0.1, 0.42], dR: [-0.14, 0.05, 0.34], dL: [0.16, 0.05, 0.4], root: [0.08, 0, 0.38, -0.02, 0] },
  { u: 0.64, hip: [0, -0.6, 0], hipR: [0.04, 0, 0.05], spine: [0, 0.1, 0], chest: [0.02, 0.3, -0.1], head: [-0.2, 0.2, -0.1], jaw: 0.7, fR: [-0.2, 0.12, 0.44], fL: [0.22, 0.1, 0.42], dR: [-0.14, 0.05, 0.3], dL: [0.16, 0.05, 0.4], root: [0.08, 0, 0.36, -0.02, 0] },
  { u: 0.76, spine: [0.04, 0.1, 0], chest: [-0.08, 0.12, -0.06], head: [-0.3, 0.05, -0.05], jaw: 1.1, root: [0.08, 0, 0.35, -0.02, 0] },
  { u: 0.88, hip: [0, -0.62, 0], spine: [0.06, 0.1, 0], chest: [0.54, 0.44, -0.2], head: [0.3, 0.3, -0.26], jaw: 0.5, fR: [-0.2, 0.06, 0.32], root: [0.08, 0, 0.4, -0.02, 0] },
  { u: 1, hip: [0, -0.64, 0], chest: [0.6, 0.5, -0.24], head: [0.3, 0.34, -0.3], jaw: 0.35, root: [0.08, 0, 0.41, -0.02, 0] },
];
