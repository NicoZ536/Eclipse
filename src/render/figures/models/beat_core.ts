/** Brutkern: ein glühender Knoten in einem Kranz aus Dornen. Pocht, zuckt unter Treffern und zerplatzt. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { stone } from '../parts/body';

const PI = Math.PI, X = new THREE.Vector3(1, 0, 0);
export function beatCore(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.9 })), knot = rig.bone('x_kern', 'hips', [0, 0.62, 0]), s = new Sculpt(rig, detail), skin = stone('#6b3f7a', '#2a1234', { noise: 0.3 }), glow = { c: '#d58cff', raw: true, noise: 0, ao: false, glow: 1.1 }, horn = stone('#4a3a52', '#17101f', { stipple: false });
  s.ball([0, 0.62, 0], [0.5, 0.56, 0.5], skin, { skin: 'x_kern', seg: 12, rows: 9 });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI, y = 0.62 + 0.22 * Math.sin(i * 2.4); s.ball([Math.sin(a) * 0.43, y, Math.cos(a) * 0.43], [0.13, 0.16, 0.13], glow, { skin: 'x_kern', seg: 7, rows: 5 }); }
  s.ball([0, 1.12, 0], [0.16, 0.12, 0.16], glow, { skin: 'x_kern', seg: 7, rows: 5 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + 0.2, x = Math.sin(a), z = Math.cos(a), h = 0.75 + 0.3 * Math.abs(Math.sin(i * 1.9)), p: V3[] = [[x * 0.42, 0.02, z * 0.42], [x * 0.78, h * 0.42, z * 0.78], [x * 0.7, h, z * 0.7]]; s.tube(p, 0.075, horn, { skin: 'hips', seg: 6, steps: 4 }); }
  const extra = (c: ExtraCtx) => { const S = c.S, dead = c.clip === 'death', u = dead ? Math.min(1, c.u * 2.2) : 0; S.p[knot]!.copy(S.rest[knot]!); S.q[knot]!.setFromAxisAngle(X, 0.03 * Math.sin(c.t * 2.1)); S.s[knot] = dead ? Math.max(0.02, 1 + 0.25 * Math.sin(u * PI) - u) : 1 + 0.045 * Math.sin(c.t * 5) ** 3; };
  return { key: 'beat_core', geometry: s.finish(), rig, style: 'sword', height: 1.25, bound: 1.6, tip: [0, 0.6, 0], extra, clips: { death: { k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur: 1.1, fix: true, hold: true } }, spawn: { k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur: 0.4 } } }, rest: [], decay: [1, 0.7], dissolve: '#c58cff', gait: { swing: 0, swingR: 0, lean: 0, sway: 0, lift: 0, stride: 0, bob: 0, limp: 0 }, stance: { hip: [0, 0, 0], chest: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0] } };
}
