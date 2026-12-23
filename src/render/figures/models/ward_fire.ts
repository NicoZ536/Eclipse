/** Feuerstelle, die gehalten wird: Steinkranz mit gekreuzten Scheiten. Die Flammen zeichnet die Zone darüber, sie wachsen und schrumpfen mit dem Leben des Feuers. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { FigureModel } from '../model';
import { stone } from '../parts/body';

const PI = Math.PI;
export function wardFire(detail: number, /** ohne Scheite: nur der Steinkranz um einen anderen Ort */ logs = true): FigureModel {
  const rig = bipedRig(body({})), s = new Sculpt(rig, detail), rock = stone('#8f8a96', '#4a4654', { noise: 0.3 }), log = stone('#7a5638', '#3a2618', { stipple: false }), ember = stone('#d8743a', '#7a2a14', { stipple: false });
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 2 * PI, k = 0.85 + 0.3 * Math.abs(Math.sin(i * 2.3)), p: V3 = [Math.sin(a) * 0.72, 0.1 * k, Math.cos(a) * 0.72]; s.ball(p, [0.17 * k, 0.14 * k, 0.15 * k], rock, { skin: 'hips', seg: 7, rows: 5 }); }
  if (logs) for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.3, x = Math.sin(a), z = Math.cos(a); s.tube([[x * 0.56, 0.06, z * 0.56], [x * 0.24, 0.26, z * 0.24], [-x * 0.05, 0.46, -z * 0.05]], 0.062, i % 2 ? log : ember, { skin: 'hips', seg: 6, steps: 3 }); }
  return { key: logs ? 'ward_fire' : 'ward_site', geometry: s.finish(), rig, style: 'sword', height: 0.9, bound: 1.4, tip: [0, 0.4, 0], gait: { swing: 0, swingR: 0, lean: 0, sway: 0, lift: 0, stride: 0, bob: 0, limp: 0 } };
}
