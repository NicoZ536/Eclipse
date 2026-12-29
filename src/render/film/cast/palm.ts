/** Hände, die wirklich greifen: Die Finger liegen am Ding, nicht das Gelenk. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { V3 } from '../../figures/core/rig';
import type { ExtraCtx } from '../../figures/model';
import type { RiggedFigure } from '../../figures/figure';
import { B } from '../../figures/core/rig';

const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M = new Matrix4(), Q = new Quaternion(), E = new Vector3();
/** Hand legt sich mit der Fläche auf etwas: Finger entlang `f` (Raum der Figur), Handfläche zeigt nach `down` (Vorgabe: nach unten); `k` = Anteil */
export function lay(c: ExtraCtx, side: 'L' | 'R', f: V3, k = 1, down: V3 = [0, -1, 0]) {
  if (k <= 0) return; const g = side === 'L' ? 1 : -1; Y.set(-f[0], -f[1], -f[2]).normalize(); X.set(down[0], down[1], down[2]).multiplyScalar(-g); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); c.S.q[c.rig.id('hand' + side)]!.slerp(Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)), k);
}
/** Wohin das Handgelenk muss, damit die Finger `at` (Welt) erreichen: ein Stück zurück in Richtung des Ellbogens. `reach` = Gelenk bis Finger (m), `up` = darüber */
export function wristFor(fig: RiggedFigure, side: 'L' | 'R', at: Vector3, out: Vector3, reach = 0.085, up = 0.02): Vector3 { fig.boneWorld(side === 'L' ? B.foreL : B.foreR, E); E.sub(at); const l = E.length() || 1; return out.copy(at).addScaledVector(E, reach / l).add(X.set(0, up, 0)); }
/** Richtung vom Ellbogen zur Hand im Raum der Figur, für `lay` */
export function along(c: ExtraCtx, side: 'L' | 'R', flat = 0.4): V3 { const S = c.S, h = S.p[side === 'L' ? B.handL : B.handR]!, e = S.p[side === 'L' ? B.foreL : B.foreR]!; return [h.x - e.x, (h.y - e.y) * flat, h.z - e.z]; }
