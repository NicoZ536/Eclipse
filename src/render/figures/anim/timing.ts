/** Zeitkarten: aus der Zeit der Simulation wird die Clipzeit u (0..1 Ausholen, 1..2 Schlag, 2..3 Erholung). Die Simulation führt; beim Auslösen (t = windup) steht jede Waffe bei CONTACT. */
import { clamp, clamp01, lerp, smoothstep } from '../../../core/math';

/** Clipzeit der Berührung: im Bild des Treffers steht die Waffe am Ziel */ export const CONTACT = 1.06;
/** größte Spannung, von hier an fährt die Waffe los */ export const LOAD = 0.86;
/** Ende des Durchschwungs, der Körper hat überschwungen */ export const THROUGH = 1.36;
/** So lange dauert der Weg von der Spannung zum Ziel höchstens und der Durchschwung mindestens (s). In einem einzigen Bild wäre er nur ein Sprung. */
const SWING = 0.085, FOLLOW = 0.11;

/** Kurve von a nach b in `len` Sekunden, Anfangs- und Endtempo m0, m1 je Sekunde; k = Fortschritt 0..1 */
const bend = (k: number, a: number, b: number, m0: number, m1: number, len: number) => { const k2 = k * k, k3 = k2 * k; return a + (b - a) * (3 * k2 - 2 * k3) + len * (m0 * (k3 - 2 * k2 + k) + m1 * (k3 - k2)); };
/** Schläge mit eigener Zeitkarte: Ausholen dehnt sich mit der Vorwarnzeit, der Schlag selbst bleibt immer gleich schnell. Kurze Erholungen enden noch im Ausklang, den Rest trägt die Überblendung. Das Tempo ist an allen Nahtstellen stetig. `swing`, `follow`: Sekunden von der Spannung zum Ziel und danach bis ans Ende des Durchschwungs; was groß und schwer ist, schwingt länger. */
export function strikeU(t: number, windup: number, active: number, recover: number, swing = SWING, follow = FOLLOW): number {
  const all = active + recover, a = Math.min(Math.max(follow, active * 0.45), all * 0.45), hit = Math.min((1.5 * (THROUGH - CONTACT)) / a, 6);
  if (t < windup) { const go = Math.min(windup * clamp(swing / windup, 0.1, 0.6), Math.max(swing, 0.14)), load = windup - go, turn = Math.min((LOAD / load) * 0.8, ((CONTACT - LOAD) / go) * 1.2); return t < load ? bend(t / load, 0, LOAD, (LOAD / load) * 1.1, turn, load) : bend((t - load) / go, LOAD, CONTACT, turn, Math.min(hit, (2.9 * (CONTACT - LOAD)) / go), go); }
  const s = t - windup, end = lerp(2.3, 3, clamp01((all - a - 0.2) / 0.4)), rest = Math.max(0.01, all - a), out = Math.min((0.9 * (THROUGH - CONTACT)) / a, (1.3 * (end - THROUGH)) / rest);
  return s < a ? bend(s / a, CONTACT, THROUGH, hit, out, a) : bend(Math.min(1, (s - a) / rest), THROUGH, end, out, (0.8 * (end - THROUGH)) / rest, rest);
}
/**
 * Anhaltende Wirkung (Strahl, Sturm, Sprung, Wirbel): Ausholen, Schlag und Durchschwung wie bei `strikeU`, danach läuft die Zeit gleichmäßig bis zum Ende der Wirkung (2) und durch die Erholung (3).
 * So behält jede Haltung im Wirkteil ihren Augenblick, etwa die Landung eines Sprungs.
 */
export function sustainU(t: number, windup: number, active: number, recover: number, swing = SWING, follow = FOLLOW): number {
  const f = Math.min(follow, active * 0.6), hold = active - f, rate = (2 - THROUGH) / hold, hit = Math.min((1.5 * (THROUGH - CONTACT)) / f, 6);
  if (t < windup) { const go = Math.min(windup * clamp(swing / windup, 0.02, 0.6), Math.max(swing, 0.14)), load = windup - go, turn = Math.min((LOAD / load) * 0.8, ((CONTACT - LOAD) / go) * 1.2); return t < load ? bend(t / load, 0, LOAD, (LOAD / load) * 1.1, turn, load) : bend((t - load) / go, LOAD, CONTACT, turn, Math.min(hit, (2.9 * (CONTACT - LOAD)) / go), go); }
  const s = t - windup; if (s < f) return bend(s / f, CONTACT, THROUGH, hit, Math.min(rate, (2.9 * (THROUGH - CONTACT)) / f), f);
  return s < active ? THROUGH + (s - f) * rate : 2 + Math.min(1, (s - active) / Math.max(0.01, recover));
}
/** Alle übrigen Bewegungen: gleichmäßig je Abschnitt; die letzten Hundertstel des Ausholens führen ohne Sprung in die Berührung. */
export function phaseU(t: number, windup: number, active: number, recover: number): number {
  const hits = windup > 0.05 && active < 0.4;
  if (t < windup) return t / windup + (hits ? (CONTACT - 1) * smoothstep(1 - (windup - t) / Math.min(0.07, windup)) : 0);
  if (t < windup + active) { const u = 1 + (t - windup) / active; return hits ? Math.max(CONTACT, u) : u; } return 2 + Math.min(1, (t - windup - active) / Math.max(0.01, recover));
}
