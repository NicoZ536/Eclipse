/** Haltung der GLB gegen die Ruhehaltung des Spiels: Das Skelett nimmt erst die Haltung des Modells an, danach wandert das Netz mit ihm in die Ruhehaltung. */
import { Quaternion, Vector3 } from 'three';
import { ARM_OUT, Rig } from '../../src/render/figures/core/rig';
import type { Settings, Vec3 } from './angaben';
import type { Weights } from './gewichte';

export interface Joint { rest: Vector3; posed: Vector3; /** Drehung Ruhe → Modell */ turn: Quaternion; /** Richtung in der Ruhe und Verhältnis der Längen Ruhe : Modell */ along: Vector3; stretch: number; /** Lage im Bauplan und Länge Modell : Bauplan, wenn das Skelett sich dem Modell anpasst */ old?: Vector3; grow?: number; /** Größe bewegter Teile gegen den Bauplan */ size?: number }
export interface Pose { rig: Rig; joints: Joint[] | null }

const at = (rig: Rig, i: number) => new Vector3(rig.pos[i * 3], rig.pos[i * 3 + 1], rig.pos[i * 3 + 2]);
/** Skelett in der Haltung des Modells; ohne Angaben ist es das des Spiels. */
export function poseOf(rig: Rig, pose: Settings['pose']): Pose {
  if (!pose || (pose.arms === undefined && !pose.joints)) return { rig, joints: null };
  const n = rig.names.length, given = new Map<number, Vector3>();
  for (const [name, p] of Object.entries(pose.joints ?? {})) given.set(rig.id(name), new Vector3(...p));
  const child = (i: number) => rig.parent.findIndex((p, j) => p === i && !rig.names[j]!.startsWith('x_') && !rig.chains.some((c) => c.first === j)), joints: Joint[] = [];
  for (let i = 0; i < n; i++) {
    const rest = at(rig, i), p = rig.parent[i]!, above = p >= 0 ? joints[p]! : null, turn = above ? above.turn.clone() : new Quaternion();
    const posed = given.get(i) ?? (above ? rest.clone().sub(above.rest).applyQuaternion(above.turn).add(above.posed) : rest.clone()), c = child(i), along = new Vector3(0, 1, 0); let stretch = 1;
    if (pose.arms !== undefined && (rig.names[i] === 'armL' || rig.names[i] === 'armR')) turn.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), ((pose.arms * Math.PI) / 180 - ARM_OUT) * (rig.names[i] === 'armL' ? 1 : -1)));
    if (c >= 0) {
      along.copy(at(rig, c)).sub(rest); const length = along.length() || 1; along.normalize(); const target = given.get(c);
      if (target) { const to = target.clone().sub(posed), l = to.length() || 1; turn.setFromUnitVectors(along, to.normalize()); stretch = length / l; }
    }
    joints.push({ rest, posed, turn, along, stretch });
  }
  const posedRig = new Rig(rig.body, rig.kind); posedRig.names = rig.names; posedRig.parent = rig.parent; for (const [k, v] of rig.index) posedRig.index.set(k, v);
  posedRig.pos = joints.flatMap((j) => j.posed.toArray());
  posedRig.chains = rig.chains.map((c) => { const j = joints[c.first + c.count - 1]!; return { ...c, tip: new Vector3(...c.tip).sub(j.rest).applyQuaternion(j.turn).add(j.posed).toArray() as Vec3 }; });
  return { rig: posedRig, joints };
}

/** Bringt die Punkte aus der Haltung des Modells in die Ruhehaltung des Spiels. */
export function toRest(P: Float64Array, w: Weights, joints: Joint[] | null): void {
  if (!joints) return;
  const back = joints.map((j) => j.turn.clone().invert()), v = new Vector3(), sum = new Vector3();
  for (let i = 0; i < P.length / 3; i++) {
    sum.set(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const weight = w.weight[i * 4 + k]!; if (!weight) continue; const b = w.index[i * 4 + k]!, j = joints[b]!;
      v.fromArray(P, i * 3).sub(j.posed).applyQuaternion(back[b]!); v.addScaledVector(j.along, v.dot(j.along) * (j.stretch - 1)).add(j.rest); sum.addScaledVector(v, weight);
    }
    sum.toArray(P, i * 3);
  }
}
