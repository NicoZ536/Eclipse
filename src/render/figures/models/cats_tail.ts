/**
 * Der Schwanz der beiden Kater: Muskeln und Masse. `TailAim` sagt, wie der Kater ihn halten will; daraus entsteht Glied für Glied eine Sollhaltung.
 * Der wirkliche Schwanz ist eine Kette von Massepunkten: Schwerkraft zieht an ihr, sie bleibt beim Loslaufen und Drehen zurück und schwingt nach.
 * Federn holen jeden Punkt zur Sollhaltung zurück, an der Wurzel straff, zur Spitze hin immer weicher. Am Boden legt er sich auf, statt hindurchzugehen.
 */
import * as THREE from 'three';
import type { ExtraCtx } from '../model';
import { TAIL, type CatFrame } from './cats_skin';
import { clamp, lerp, Spring, wave } from './cats_ease';

export interface TailAim {
  /** Neigung der Wurzel (+ hängt) und Zunahme je Meter Schwanz (− biegt sich nach oben) */ root: number; curl: number; /** 0..1: die Spitze neigt sich wieder locker nach hinten */ bow: number;
  /** Drehung der Wurzel und Zunahme je Meter (+ nach links) */ side: number; swing: number;
  /** 0..1: nur die Spitze kippt im halben Kreis nach unten, von ihm aus nach rechts (Gizmo, wenn er läuft und jemanden sieht) */ crook: number;
  /** Zucken der Spitze −1..1 */ flick: number; /** wie lebhaft er sich wiegt 0..1 */ life: number;
  /** Gang: 0..1 und Phase in rad */ go: number; phase: number;
}
/** so viele Glieder gehören zur Spitze, die Gizmo abknickt */ const TIP = 4;
/** Die Wurzel biegt sich über mehrere Glieder aus der Ruhelage, sonst knickt die Haut am Ansatz: Anteil je Glied */ const EASE = [0.4, 0.57, 0.78, 0.94];
/** Eigenschwingung der Federn an Wurzel und Spitze, rad/s; Dämpfung (1 = schwingt nicht nach) */ const TIGHT = 44, LOOSE = 9, DAMP = 0.34;
/** Anteil der Schwerkraft, den die Muskeln nicht abfangen, m/s² */ const GRAVITY = 9.81 * 0.3;
/** Anteil der Dämpfung, der gegen die stehende Luft wirkt: Beim Laufen weht er dadurch ein wenig nach hinten */ const AIR = 0.32;
/** Reibung am Boden, 1/s */ const RUB = 9, /** Zeitschritt der Physik, s */ STEP = 1 / 120;

const qHip = new THREE.Quaternion(), qCurl = new THREE.Quaternion(), qSwing = new THREE.Quaternion(), euler = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0), want = new THREE.Vector3(), real = new THREE.Vector3(), anchor = new THREE.Vector3();
const points = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());

export class Tail {
  private readonly pitch: Spring[]; private readonly yaw: Spring[]; private readonly crook = new Spring(); private fresh = true;
  /** Massepunkte: Gelenk 1 … Spitze, ihr Ort und der im Schritt davor; Sollorte jetzt und im Bild davor. Alles im Raum des Tiers */
  private readonly at: THREE.Vector3[]; private readonly was: THREE.Vector3[]; private readonly goal: THREE.Vector3[]; private readonly goal0: THREE.Vector3[]; private readonly root0 = new THREE.Vector3(); private readonly aim: THREE.Quaternion[]; private readonly rest: number[]; private readonly len: number;
  /** Neigung jedes Glieds in Ruhelage, + hängt */ private readonly hang: number[];
  /** In Ruhelage hängt er in einem Bogen: Drehung jedes Glieds von dort in die gerade Richtung nach hinten */ private readonly straight: THREE.Quaternion[];
  constructor(frame: CatFrame) {
    const n = TAIL, { at, len, radius } = frame.tail, springs = () => Array.from({ length: n }, () => new Spring()); this.pitch = springs(); this.yaw = springs(); this.at = points(n); this.was = points(n); this.goal = points(n); this.goal0 = points(n); this.aim = Array.from({ length: n }, () => new THREE.Quaternion());
    this.len = len; this.straight = Array.from({ length: n }, (_, i) => new THREE.Quaternion().setFromUnitVectors(want.set(at[i + 1]![0] - at[i]![0], at[i + 1]![1] - at[i]![1], at[i + 1]![2] - at[i]![2]).normalize(), real.set(0, 0, -1)));
    this.hang = Array.from({ length: n }, (_, i) => Math.asin(clamp((at[i]![1] - at[i + 1]![1]) / Math.hypot(at[i + 1]![0] - at[i]![0], at[i + 1]![1] - at[i]![1], at[i + 1]![2] - at[i]![2]), -1, 1)));
    /** so hoch liegt die Mitte jedes Glieds über dem Boden, wenn er aufliegt */ this.rest = radius.map((r) => r + 0.0008);
  }
  /** Das Tier ist seit dem letzten Bild ein Stück gelaufen und hat sich gedreht; die Massepunkte bleiben in der Welt, wo sie waren */
  drag(mx: number, mz: number, ct: number, st: number) { for (const l of [this.at, this.was, this.goal0]) for (const p of l) shift(p, mx, mz, ct, st); shift(this.root0, mx, mz, ct, st); }

  /** `hip`, `tilt` Drehung und Neigung des Beckens */
  update(c: ExtraCtx, t: number, dt: number, hip: number, tilt: number, a: TailAim) {
    const { S, rig } = c, n = TAIL, first = rig.id('x_tail0'); S.follow(first); const root = S.p[first]!; root.y = Math.max(root.y, this.rest[0]!);
    this.hold(root, t, dt, hip, tilt, a);
    if (this.fresh || this.root0.distanceTo(root) > 0.4) { for (let i = 0; i < n; i++) { this.at[i]!.copy(this.goal[i]!); this.was[i]!.copy(this.goal[i]!); this.goal0[i]!.copy(this.goal[i]!); } this.root0.copy(root); this.fresh = false; }
    if (dt > 0) this.swing(root, dt, 1 - 0.55 * a.crook);
    // Aus den Punkten zurück zu den Knochen: Jeder behält seine Sollhaltung und kippt auf dem kürzesten Weg in die wirkliche Richtung
    for (let i = 0; i < n; i++) { const j = first + i, from = i ? this.at[i - 1]! : root, to = this.at[i]!; if (i) S.follow(j); want.set(0, 0, -1).applyQuaternion(this.aim[i]!); real.copy(to).sub(from).normalize(); S.q[j]!.copy(this.aim[i]!).premultiply(qSwing.setFromUnitVectors(want, real)).multiply(this.straight[i]!); S.s[j] = 1; }
  }

  /** Sollhaltung: Was die Muskeln wollen, ohne Gewicht und Schwung */
  private hold(root: THREE.Vector3, t: number, dt: number, hip: number, tilt: number, a: TailAim) {
    const n = TAIL, { len } = this, crook = this.crook.step(a.crook, 7, 0.9, dt), at = anchor.copy(root); let p = 0, y = 0; qHip.setFromEuler(euler.set(0, hip, 0, 'YXZ'));
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), P = this.pitch[i]!, W = this.yaw[i]!;
      const wantP = (i ? a.curl * len : a.root) + a.bow * lerp(-0.055, 0.12, f) + 0.02 * a.life * wave(t, 1.25, -i * 0.45) + a.go * 0.02 * wave(2, a.phase, -i * 0.4);
      const wantY = (i ? a.swing * len * (0.62 + 0.5 * f) : a.side) + 0.05 * a.life * f * wave(t, 0.83, -i * 0.42) + a.go * lerp(0.022, 0.034, f) * wave(1, a.phase, -i * 0.36) + (f > 0.55 ? a.flick * 0.36 : 0);
      if (this.fresh) { P.x = wantP; W.x = wantY; } else { P.step(wantP, lerp(16, 9, f), 0.9, dt); W.step(wantY, lerp(20, 15, f), 0.9, dt); }
      p += P.x; y += W.x;
      // Der Boden: Ein Glied zeigt höchstens so weit nach unten, dass das nächste aufliegt
      const drop = (at.y - this.rest[i + 1]!) / len; let pp = clamp(i < EASE.length ? lerp(this.hang[i]! + tilt, p, EASE[i]!) : p, -1.55, 1.5); if (Math.sin(pp) > drop) { pp = Math.asin(clamp(drop, -0.6, 1)); if (i >= EASE.length) p = Math.min(p, pp); }
      const q = this.aim[i]!.setFromEuler(euler.set(-pp, y * (EASE[i] ?? 1), 0, 'YXZ')).premultiply(qHip); if (crook > 0.001 && i >= n - TIP) q.multiply(qCurl.setFromAxisAngle(Y, crook * Math.PI * Math.min(1, (i - (n - TIP) + 0.75) / (TIP - 1.3))));
      at.add(want.set(0, 0, -len).applyQuaternion(q)); this.goal[i]!.copy(at);
    }
  }

  /** Masse und Federn in kleinen, gleichmäßigen Schritten; `loose` < 1 hält ihn straffer */
  private swing(root: THREE.Vector3, dt: number, loose: number) {
    const n = TAIL, { len } = this, steps = Math.max(1, Math.min(12, Math.round(dt / STEP))), h = dt / steps, { at, was, goal, goal0, rest } = this;
    for (let s = 1; s <= steps; s++) {
      const u = s / steps; anchor.copy(this.root0).lerp(root, u); let from = anchor;
      for (let i = 0; i < n; i++) {
        const p = at[i]!, o = was[i]!, g = goal[i]!, g0 = goal0[i]!, f = i / (n - 1), w = lerp(TIGHT, LOOSE / loose, Math.sqrt(f)), grip = 2 * DAMP * w, onFloor = p.y <= rest[i + 1]! + 0.002 ? RUB : 0;
        for (const k of ['x', 'y', 'z'] as const) {
          const v = (p[k] - o[k]) / h, gv = (g[k] - g0[k]) / dt, to = g0[k] + (g[k] - g0[k]) * u, pull = w * w * (to - p[k]) - grip * (v - gv * (1 - AIR)) - (k === 'y' ? GRAVITY * (0.3 + 0.2 * f) : onFloor * v), nv = v + pull * h; o[k] = p[k]; p[k] += nv * h;
        }
        // Jedes Glied behält seine Länge; der Boden trägt
        p.y = Math.max(p.y, rest[i + 1]!); real.copy(p).sub(from); const d = real.length() || 1; p.copy(from).addScaledVector(real, len / d); from = p;
      }
    }
    for (let i = 0; i < n; i++) goal0[i]!.copy(goal[i]!); this.root0.copy(root);
  }
}
function shift(p: THREE.Vector3, mx: number, mz: number, ct: number, st: number) { const x = p.x - mx, z = p.z - mz; p.x = x * ct - z * st; p.z = x * st + z * ct; }
