/** Große Schilde vor dem Körper: Sie hängen an der Brust und neigten sich mit ihr, bei gebeugtem Rücken fuhr die Unterkante durch die eigenen Beine. */
import { C } from './pose';

/**
 * Die Unterkante kippt höchstens leicht zu den Beinen, und die Hand schiebt den Schild vor die Knie. Als Lebenszeichen (`life`) auf die fertige Pose.
 * `out` = so weit ist der Arm dann mindestens gestreckt, `low` = tiefste Höhe der Hand unter der Schulter, beides in Armlängen.
 */
export function shieldClear(P: Float32Array, out = 0.86, low = -0.3): void {
  const lean = P[C.hipR]! + P[C.spine]! + P[C.chest]!, lies = Math.min(1, Math.max(0, (Math.abs(P[C.root + 1]!) + Math.abs(P[C.root + 2]!) - 0.1) / 0.8)); if (lean < 0.15 || lies >= 1) return; // liegt der Träger, liegt auch der Schild
  const x = P[C.dL]!, y = P[C.dL + 1]!, z = P[C.dL + 2]!, flat = Math.hypot(x, z), up = Math.atan2(y, flat), least = up + (Math.min(1.2, lean - 0.1) - up) * (1 - lies * lies * (3 - 2 * lies)); if (up >= least || flat < 1e-3) return;
  const len = Math.hypot(flat, y), k = (Math.cos(least) * len) / flat, near = Math.min(1, (least - up) * 2); P[C.dL] = x * k; P[C.dL + 1] = Math.sin(least) * len; P[C.dL + 2] = z * k;
  P[C.L + 2]! += Math.max(0, out - P[C.L + 2]!) * near; P[C.L + 1]! += Math.max(0, low - P[C.L + 1]!) * near;
}
