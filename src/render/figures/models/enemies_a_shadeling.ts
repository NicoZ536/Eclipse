/** Schattling: kleines huschendes Wesen, fast nur Kopf, Augen und Zähne; Mähne, Ohren und Leib verwehen in Rauchfahnen. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, cloth, glow, skin } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { PI, VOID, bump, clawHand, lerp, limb, surface, tatter } from './enemies_a_util';

export function shadeling(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.17, legL: 0.17, ankle: 0.07, foot: 0.1, hipW: 0.065, spine: 0.08, chest: 0.1, shW: 0.1, shH: 0.1, neckH: 0.11, neck: 0.03, armU: 0.2, armL: 0.22, head: 0.38 })), H = rig.body.hipH, c = rig.at('head'), h = rig.body.head, cy = c[1] + h * 0.42, sh = rig.at('armL')[1];
  const trail = (n: string, parent: string, pts: V3[], stiff = 0.07) => rig.chain(n, parent, pts, { stiff, gravity: 1, drag: 2, collide: false });
  const smoke: V3[] = [[0, H + 0.04, -0.02], [0, H - 0.02, -0.18], [0.03, H - 0.1, -0.36], [-0.02, H - 0.12, -0.6]]; trail('sm', 'hips', smoke);
  const earL: V3[] = [[0.085, cy + 0.07, 0.0], [0.18, cy + 0.2, -0.13], [0.23, cy + 0.27, -0.32], [0.29, cy + 0.22, -0.54]], earR: V3[] = [[-0.085, cy + 0.07, 0.0], [-0.17, cy + 0.17, -0.14], [-0.24, cy + 0.17, -0.3], [-0.26, cy + 0.08, -0.46]]; trail('ea', 'head', earL, 0.14); trail('eb', 'head', earR, 0.14);
  const s = new Sculpt(rig, detail), fur: Paint = skin('#8b84a6', '#6a6488', { raw: true, noise: 0.35 }), wisp: Paint = cloth('#a29bbb', '#5a5478', { raw: true }), wisp2: Paint = cloth('#7d769c', '#48426a', { raw: true }), eye = glow('#ecd9ff', 1), rot = glow('#a35cff', 0.9), tooth = bone('#e2d8c0', '#b5a78c'), claw = skin('#7d769c', '#ddd3bc', { raw: true });
  // Kopf: flacher Schädel mit vorspringendem Fang, tiefe Augenhöhlen unter schrägen Brauen
  const skull = (u: number, v: number): V3 => { const a = u * 2 * PI - PI, e = (v - 0.5) * PI, ca = Math.cos(e), x = Math.sin(a) * ca, y = Math.sin(e), z = Math.cos(a) * ca, f = Math.max(0, z), ax = Math.abs(x); let r = 1 - 0.15 * bump(ax, 0.42, 0.26) * bump(y, 0.08, 0.24) * (f > 0.1 ? 1 : 0) + 0.12 * bump(ax, 0.34, 0.4) * bump(y, 0.48, 0.13) * f + 0.16 * bump(y, -0.42, 0.3) * f; r *= y < -0.5 ? 0.92 : 1; return [x * 0.165 * r * (1 + 0.14 * bump(y, -0.1, 0.4)), cy + y * (y > 0 ? 0.115 : 0.15) * r, 0.02 + (z > 0 ? z * 0.175 * r : z * 0.2)]; };
  surface(s, skull, fur, { skin: 'head', nu: 16, nv: 11, from: [0, cy, 0], hatch: 1.1, crease: 70, shade: (u, v) => { const a = Math.abs(u - 0.5) * 2 * PI; return 1.1 - 0.6 * bump(a, 0.5, 0.35) * bump(v, 0.53, 0.12) - 0.25 * bump(v, 0.15, 0.15) + 0.25 * bump(v, 0.68, 0.07); } });
  s.both((sd) => { const k = sd > 0 ? 1.1 : 0.94; // ungleiche Augen, nach innen abfallend
    s.at([0.07, cy + 0.024, 0.15], [0, 0.42, 0.42], 1, () => { s.ball([0, 0, 0], [0.058 * k, 0.04 * k, 0.026], VOID, { skin: 'head', seg: 9, rows: 4, noOcc: true, line: false }); s.ball([0, -0.002, 0.014], [0.046 * k, 0.028 * k, 0.022], eye, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }); });
    s.horn([[0.012, cy + 0.03, 0.192], [0.066, cy + 0.075, 0.178], [0.135, cy + 0.12, 0.1], [0.2, cy + 0.155, -0.02]], 0.026, wisp, { skin: 'head', seg: 4, steps: 5, flat: 0.7, hatch: 0 }); });
  const grin = (u: number, v: number): V3 => { const a = lerp(-0.95, 0.95, u); return [Math.sin(a) * 0.165, cy - 0.088 + 0.06 * (Math.abs(u - 0.5) * 2) ** 1.5 + (v - 0.5) * 0.062 * (1 - (2 * u - 1) ** 2), 0.022 + Math.cos(a) * 0.188]; };
  surface(s, grin, VOID, { skin: 'head', nu: 8, nv: 2, from: [0, cy, 0], noOcc: true, line: false }); for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.1, up = i % 2, q = grin(u, up ? 0.0 : 1), l = (0.03 + 0.02 * noise3(i * 1.7, 1, 1)) * (up ? -1 : 1); s.horn([q, [q[0], q[1] - l * -0.5, q[2] + 0.008], [q[0], q[1] + l, q[2] + 0.004]], 0.0125, tooth, { skin: 'head', seg: 4, steps: 2, noOcc: true }); }
  // Rauchohren und Mähne aus züngelnden Fahnen
  for (const [n, pts] of [['ea', earL], ['eb', earR]] as const) s.horn(pts, 0.062, wisp, { skin: chainSkin(rig, [n]), seg: 6, steps: 8, flat: 0.5, taper: 1.5, hatch: 0 });
  for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : 1, a = row ? (i - 6) * 0.62 : (i - 1.5) * 0.55, l = 0.17 + 0.13 * noise3(i * 2.1, 4, 2), x = Math.sin(a) * 0.13, y = Math.cos(a) * (row ? 0.05 : 0.095), z = row ? -0.1 : 0.0; s.horn([[x, cy + y - 0.02, z + 0.05], [x * 1.25, cy + y + 0.06 - row * 0.04, z - 0.05], [x * 1.55, cy + y + 0.02 - row * 0.08, z - 0.05 - l * 0.6], [x * 1.45, cy + y + 0.05 - row * 0.1, z - 0.06 - l]], 0.05, i % 2 ? wisp2 : wisp, { skin: 'head', seg: 4, steps: 5, flat: 0.55, taper: 1.6, hatch: 0 }); }
  // Leib, Glieder, Glutfaden in der Brust
  s.loft([{ p: [0, H - 0.05, 0], r: [0.045, 0.045] }, { p: [0, H + 0.02, 0], r: [0.075, 0.065] }, { p: [0, H + 0.12, 0], r: [0.068, 0.06] }, { p: [0, sh, -0.005], r: [0.088, 0.065] }, { p: [0, sh + 0.05, 0], r: [0.05, 0.05] }], fur, { skin: ['hips', 'spine', 'chest', 'neck'], seg: 8, flat: true, hatch: 1.2 });
  s.both(() => { armFrame(s, () => { limb(s, [[0.02, 0.03, -0.03], [-0.03, 0.034], [-0.12, 0.022], [-0.19, 0.022], [-0.26, 0.027], [-0.4, 0.015]], fur, { skin: ['shL', 'armL', 'foreL'], seg: 6 }); s.horn([[0.0, -0.18, -0.01], [0.012, -0.17, -0.06], [0.02, -0.12, -0.13]], 0.022, wisp2, { skin: 'foreL', seg: 4, steps: 3 }); }); clawHand(s, claw, { k: 0.75, len: 0.15, n: 3, r: 0.018, seg: 4 });
    const a = rig.at('footL'), l = rig.at('legL'); s.loft([{ p: [l[0], l[1] + 0.02, 0], r: 0.036 }, { p: [l[0], l[1] - 0.09, 0.006], r: 0.038 }, { p: [l[0], l[1] - 0.19, 0], r: 0.022 }, { p: [l[0], a[1] - 0.02, 0], r: 0.018 }], fur, { skin: ['legL', 'shinL'], seg: 6, flat: true });
    for (const x of [-0.026, 0, 0.026]) s.horn([[a[0] + x * 0.4, 0.05, -0.02], [a[0] + x, 0.045, 0.06], [a[0] + x * 1.6, 0.006, 0.14]], 0.021, claw, { skin: ['footL', 'toeL'], seg: 4, steps: 3 }); });
  // Rauchmantel in zwei Lagen, Schweif
  for (const [y0, len, r0, r1, n, sd, p] of [[H + 0.09, 0.2, 0.07, 0.13, 6, 5, wisp2], [sh + 0.06, 0.23, 0.06, 0.17, 6, 2, wisp]] as const) tatter(s, p, (u, v) => { const a = u * 2 * PI + 0.3, r = lerp(r0, r1, v ** 0.8); return [Math.sin(a) * r, y0 - v * len, Math.cos(a) * r * 0.9 - 0.01 - 0.06 * v * (1 - Math.cos(a))]; }, { skin: y0 > sh ? ['chest', 'spine'] : ['hips', 'spine'], n, nv: 3, from: [0, y0 - 0.1, 0], seed: sd, min: 0.6, tip: 0.45 });
  s.horn(smoke, 0.095, wisp2, { skin: chainSkin(rig, ['sm']), seg: 6, steps: 8, taper: 1.3, hatch: 0 }); s.horn([[0.03, H + 0.06, -0.05], [0.06, H + 0.04, -0.2], [0.1, H + 0.06, -0.36]], 0.05, wisp, { skin: ['hips', 'sm0'], seg: 5, steps: 5, hatch: 0 }); s.gem([0, sh - 0.045, 0.078], 0.02, 0.036, rot, { skin: 'chest', noOcc: true });

  return { key: 'shadeling', geometry: s.finish(), rig, style: 'claw', height: 1.0, stance: { hip: [0, -0.14, 0], hipR: [0.25, 0, 0], spine: [0.32, 0, 0], chest: [0.2, 0, 0], head: [-0.42, 0, 0.06], R: [-0.4, -0.6, 0.55], L: [0.42, -0.42, 0.62], fR: [-0.08, 0, -0.12], fL: [0.08, 0, 0.14] }, gait: { lean: 1.8, lift: 1.4, bob: 1.8, sway: 1.4 }, opts: { toeOut: 0.3 }, wind: 1.8, tip: [0, 0, 0.12] };
}
