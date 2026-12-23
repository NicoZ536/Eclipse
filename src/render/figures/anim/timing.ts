/** Zeitkarten: aus der Zeit der Simulation wird die Clipzeit u (0..1 Ausholen, 1..2 Schlag, 2..3 Erholung). Die Simulation führt; beim Auslösen (t = windup) steht jede Waffe bei CONTACT. */
import { clamp, clamp01, lerp, smoothstep } from '../../../core/math';

/** Clipzeit der Berührung: im Bild des Treffers steht die Waffe am Ziel */ export const CONTACT = 1.06;
/** größte Spannung, von hier an fährt die Waffe los */ export const LOAD = 0.86;
/** Ende des Durchschwungs, der Körper hat überschwungen */ export const THROUGH = 1.36;
/** So lange dauert der Weg von der Spannung zum Ziel höchstens und der Durchschwung mindestens (s). In einem einzigen Bild wäre er nur ein Sprung. */
const SWING = 0.085, FOLLOW = 0.11;

/** Schläge mit eigener Zeitkarte: Ausholen dehnt sich mit der Vorwarnzeit, der Schlag selbst bleibt immer gleich schnell. Kurze Erholungen enden noch im Ausklang, den Rest trägt die Überblendung. */
export function strikeU(t: number, windup: number, active: number, recover: number): number {
  if (t < windup) { const f = clamp(SWING / windup, 0.1, 0.6), k = t / windup; return k < 1 - f ? (LOAD * k) / (1 - f) : LOAD + ((CONTACT - LOAD) * (k - 1 + f)) / f; }
  const s = t - windup, all = active + recover, a = Math.min(Math.max(FOLLOW, active * 0.45), all * 0.45), end = lerp(2.3, 3, clamp01((all - a - 0.2) / 0.4));
  if (s < a) { const k = s / a; return CONTACT + (THROUGH - CONTACT) * k * (1.5 - 0.5 * k); } return Math.min(3, THROUGH + ((end - THROUGH) * (s - a)) / Math.max(0.01, all - a));
}
/** Alle übrigen Bewegungen: gleichmäßig je Abschnitt; die letzten Hundertstel des Ausholens führen ohne Sprung in die Berührung. */
export function phaseU(t: number, windup: number, active: number, recover: number): number {
  const hits = windup > 0.05 && active < 0.4;
  if (t < windup) return t / windup + (hits ? (CONTACT - 1) * smoothstep(1 - (windup - t) / Math.min(0.07, windup)) : 0);
  if (t < windup + active) { const u = 1 + (t - windup) / active; return hits ? Math.max(CONTACT, u) : u; } return 2 + Math.min(1, (t - windup - active) / Math.max(0.01, recover));
}
