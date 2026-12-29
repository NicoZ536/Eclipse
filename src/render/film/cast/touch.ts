/**
 * Hände, die wirklich anfassen: Je Seite nennt der Film den Berührpunkt in der Szene, wohin die Finger zeigen und wohin die Handfläche.
 * Daraus folgen Lage des Handgelenks (vor dem Auflösen des Arms) und Drehung der Hand (danach). Nur die Filme von Paket Z3 binden das ein.
 */
import * as THREE from 'three';
import { ARM_OUT, B, type V3 } from '../../figures/core/rig';
import { curve, slopes } from '../../../film/curve';
import { C, type Pose } from '../../figures/anim/pose';
import type { ExtraCtx } from '../../figures/model';
import type { Hands, Puppet, Role } from '../puppet';

export interface Grab {
  /** Mitte dessen, was die Hand umfasst oder berührt (Szene, m) */ at: V3;
  /** Richtung der Finger und der Handfläche (Szene) */ fingers: V3; palm: V3;
  /** Anteil 0..1; 0 = Haltung der Pose */ k?: number;
  /** Abstand der Handmitte vom Berührpunkt entgegen der Handfläche (m) */ hollow?: number;
  /** Punkt und Richtungen gelten im Raum der Figur selbst */ own?: boolean;
  /** Berührpunkt so weit hinter der Handmitte zu den Fingern hin (m) */ along?: number;
}
export type Side = 'R' | 'L';
/** Punkte und Richtungen gelten im Raum, in dem die Figur steht: in der Szene oder, wenn sie in einem Boot sitzt, im Boot. */
/** Was die Hände zur Zeit `t` tun; `null` = frei */
export type Plan = (t: number) => Partial<Record<Side, Grab | null>>;

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), basis = new THREE.Matrix4(), turn = new THREE.Quaternion();
const REST: Record<Side, THREE.Quaternion> = { L: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -ARM_OUT), R: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ARM_OUT) };

export class Touch {
  private who: Puppet | null = null;
  private wrist = { R: new THREE.Vector3(), L: new THREE.Vector3() };
  private grip = { R: new THREE.Quaternion(), L: new THREE.Quaternion() };
  private weight = { R: 0, L: 0 };
  private goal = { R: new THREE.Vector3(), L: new THREE.Vector3() };
  /** So weit verfehlt das Handgelenk seinen Platz (m), zum Prüfen: 0 = die Hand sitzt */ readonly miss = { R: 0, L: 0 };
  private short = new THREE.Vector3(); private want = new THREE.Vector3(); private give = new THREE.Vector3(); 
  /** `reach`: so weit darf das Becken der Hand nachgeben (m) */ constructor(private plan: Plan, private reach = 0.17) {}
  bind(p: Puppet) { this.who = p; return p; }
  /**
   * Am Ende von `play` aufrufen: Reicht ein Arm nicht hin, geht der Leib mit, statt dass die Hand in der Luft stehen bleibt. Das Becken folgt in wenigen Bildern und kehrt in Ruhe zurück.
   */
  lean(P: Pose, dt: number) {
    const p = this.who; if (!p) return; const { legU, legL } = p.fig.model.rig.body, busy = this.weight.R + this.weight.L > 0;
    if (busy) { this.want.addScaledVector(this.short, 1 - Math.exp(-10 * dt)); if (this.short.lengthSq() < 1e-6) this.want.multiplyScalar(Math.exp(-0.8 * dt)); } else this.want.multiplyScalar(Math.exp(-2.4 * dt));
    this.want.clampLength(0, this.reach); this.give.lerp(this.want, 1 - Math.exp(-11 * dt));
    const k = 1 / (legU + legL); P[C.hip]! += this.give.x * k; P[C.hip + 1]! += Math.min(0, this.give.y) * k; P[C.hip + 2]! += this.give.z * k;
    P[C.spine]! += 0.9 * this.give.z; P[C.spine + 2]! -= 0.7 * this.give.x;
  }
  /** Schnitt: ohne Nachgeben neu beginnen */ reset() { this.short.set(0, 0, 0); this.want.set(0, 0, 0); this.give.set(0, 0, 0); this.weight.R = this.weight.L = 0; }
  /** Rolle samt Händen; `after` der Rolle läuft weiter */
  role(r: Role): Role {
    return { ...r, hands: (t, out) => this.hands(t, out), after: (c, t) => { r.after?.(c, t); this.after(c); } };
  }
  private hands(t: number, out: Hands) {
    const p = this.who, plan = this.plan(t);
    for (const side of ['R', 'L'] as const) {
      const g = plan[side], k = g?.k ?? 1;
      this.weight[side] = 0;
      if (!p || !g || k <= 0) continue;
      const { root, fig } = p, scale = root.scale.x, q = this.grip[side], s = side === 'L' ? -1 : 1;
      if (g.own) turn.identity(); else turn.copy(root.quaternion).invert();
      Y.set(-g.fingers[0], -g.fingers[1], -g.fingers[2]).normalize();
      X.set(s * g.palm[0], s * g.palm[1], s * g.palm[2]).addScaledVector(Y, -s * (g.palm[0] * Y.x + g.palm[1] * Y.y + g.palm[2] * Y.z)).normalize();
      Z.crossVectors(X, Y);
      q.setFromRotationMatrix(basis.makeBasis(X, Y, Z)).premultiply(turn);
      // vom Berührpunkt zurück zum Handgelenk: Griffmitte der Hand, dazu Tiefe der hohlen Hand
      const w = this.wrist[side], rest = fig.S.rest, hand = rest[side === 'R' ? B.handR : B.handL]!, mid = rest[side === 'R' ? B.wpnR : B.wpnL]!;
      w.set(g.at[0], g.at[1], g.at[2]); if (!g.own) w.sub(root.position).applyQuaternion(turn).divideScalar(scale);
      q.multiply(REST[side]);
      Z.copy(mid).sub(hand).applyQuaternion(q); w.sub(Z);
      Z.set(g.palm[0], g.palm[1], g.palm[2]).normalize().applyQuaternion(turn); w.addScaledVector(Z, -(g.hollow ?? 0.02) / scale);
      if (g.along) { Z.set(g.fingers[0], g.fingers[1], g.fingers[2]).normalize().applyQuaternion(turn); w.addScaledVector(Z, -g.along / scale); }
      this.goal[side].copy(w); out[side] = w; out[side === 'R' ? 'kR' : 'kL'] = k; this.weight[side] = k;
    }
  }
  private after(c: ExtraCtx) {
    this.short.set(0, 0, 0); let n = 0;
    for (const side of ['R', 'L'] as const) {
      const k = this.weight[side]; this.miss[side] = 0; if (k <= 0) continue;
      const hand = side === 'R' ? B.handR : B.handL; Z.copy(this.goal[side]).sub(c.S.p[hand]!); if (Z.lengthSq() > 1e-5) { this.short.addScaledVector(Z, k); n++; } if (k > 0.99) this.miss[side] = Z.length();
      c.S.q[hand]!.slerp(this.grip[side], k);
      // Zurechtgerückt wird mit der wirklichen Handlage: Was am Griff hängt, folgt ihr
      const w = side === 'R' ? B.wpnR : B.wpnL; c.S.follow(w); c.S.q[w]!.multiply(turn.copy(REST[side]).invert());
    }
    if (n) this.short.divideScalar(n);
  }
}
/** Faust um eine Stange: `rod` zeigt zum Daumen hin, `fingers` in Richtung des Unterarms */
export function around(side: Side, at: V3, rod: V3, fingers: V3, k = 1, hollow = 0): Grab {
  const s = side === 'R' ? 1 : -1; return { at, fingers, palm: [s * (rod[1] * fingers[2] - rod[2] * fingers[1]), s * (rod[2] * fingers[0] - rod[0] * fingers[2]), s * (rod[0] * fingers[1] - rod[1] * fingers[0])], k, hollow };
}
/** Weg durch Stützpunkte [Zeit, x, y, z], weich an jedem Punkt und ohne Überschwingen */
export function way(...keys: [t: number, x: number, y: number, z: number][]): (t: number) => V3 {
  const x = keys.map((k) => k[0]), cols = [1, 2, 3].map((i) => keys.map((k) => k[i]!)), ms = cols.map((c) => slopes(x, c));
  return (t) => cols.map((c, i) => curve(x, c, ms[i]!, t)) as V3;
}
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Zwei Griffe ineinander überblenden */
export const blendGrab = (a: Grab, b: Grab, k: number): Grab => ({ at: lerp3(a.at, b.at, k), fingers: lerp3(a.fingers, b.fingers, k), palm: lerp3(a.palm, b.palm, k), k: (a.k ?? 1) + ((b.k ?? 1) - (a.k ?? 1)) * k, hollow: (a.hollow ?? 0.02) + ((b.hollow ?? 0.02) - (a.hollow ?? 0.02)) * k, along: (a.along ?? 0) + ((b.along ?? 0) - (a.along ?? 0)) * k });
