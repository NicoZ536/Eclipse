/** Schattling: kniehoher Splitter Dunkelheit. Eine zerbrochene Schädelmaske sitzt schief auf einem Leib aus Rauch; wo sie fehlt, brennt das zweite Auge nackt im Dunkel. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, bone, cloth, glow, skin } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { PI, VOID, about, bump, clawHand, lerp, limb, rift, surface, tatter, type Surf } from './enemies_a_util';

export function shadeling(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.17, legL: 0.17, ankle: 0.07, foot: 0.1, hipW: 0.065, spine: 0.08, chest: 0.1, shW: 0.1, shH: 0.1, neckH: 0.11, neck: 0.03, armU: 0.22, armL: 0.24, head: 0.36 })), H = rig.body.hipH, c = rig.at('head'), cy = c[1] + rig.body.head * 0.42, sh = rig.at('armL')[1];
  const trail = (n: string, parent: string, pts: V3[], stiff = 0.07) => rig.chain(n, parent, pts, { stiff, gravity: 1, drag: 2, collide: false });
  // Rauchschweif am Leib, zwei ungleiche Fahnen vom Hinterkopf (keine Ohren: sie hängen nach hinten)
  const smoke: V3[] = [[0, H + 0.04, -0.02], [0, H - 0.02, -0.18], [0.04, H - 0.08, -0.38], [-0.03, H - 0.06, -0.64]]; rig.bone('x_qualm', 'hips', [0, H, 0]); trail('sm', 'x_qualm', smoke);
  const plumeA: V3[] = [[0.05, cy + 0.05, -0.08], [0.11, cy + 0.06, -0.27], [0.12, cy - 0.04, -0.46], [0.18, cy - 0.08, -0.7]], plumeB: V3[] = [[-0.07, cy + 0.02, -0.08], [-0.14, cy - 0.02, -0.22], [-0.15, cy - 0.12, -0.34], [-0.2, cy - 0.16, -0.46]]; 
  rig.bone('x_haar', 'head', [0, cy, 0]); trail('ea', 'x_haar', plumeA, 0.05); trail('eb', 'x_haar', plumeB, 0.05); // eigener Knochen in der Kopfmitte: der Schopf gleitet beim Beugen in den Nacken
  const s = new Sculpt(rig, detail);
  const dark: Paint = skin('#5b4f8a', '#3c3266', { raw: true, noise: 0.2 }), wisp: Paint = cloth('#7a58c8', '#4a3390', { raw: true }), wisp2: Paint = cloth('#5c45a0', '#a78be0', { raw: true }), mask = bone('#fbf2da', '#e6d8b6', { raw: true, noise: 0.08 }), claw = skin('#6b5ea0', '#f0e4c8', { raw: true }), eye = glow('#d3a8ff', 1), rot = glow('#a35cff', 0.9);

  // Kopf: dunkler Rauchball, darauf die schiefe Maske mit gezackter Bruchkante auf der rechten Seite
  about(s, [0, cy - 0.15, -0.05], 1.22, () => {
  s.ball([0, cy - 0.003, 0.008], [0.15, 0.165, 0.166], dark, { skin: 'head', seg: 11, rows: 7, hatch: 1 });
  s.at([0, cy, 0.0], [-0.06, 0.05, 0.13], 1, () => {
    const from: V3 = [0, 0, -0.1], edge = (v: number) => 0.3 + 0.12 * Math.sin(v * 19) * (0.5 + noise3(v * 9, 3, 1)) + 0.12 * bump(v, 0.45, 0.16); // fehlender Anteil rechts
    const full: Surf = (u, v) => { const y = lerp(0.152, -0.2, v), w = v < 0.45 ? 0.168 * Math.sqrt(Math.max(0.07, 1 - ((0.45 - v) / 0.45) ** 2.4)) : lerp(0.168, 0.075, ((v - 0.45) / 0.55) ** 1.5), a = ((u * 2 - 1) * w) / 0.16; return [Math.sin(a) * 0.16, y, 0.02 + Math.cos(a) * 0.165 - 3.4 * Math.max(0, y) ** 2 - 0.12 * y + 0.045 * bump(v, 0.78, 0.2) * Math.cos(a)]; };
    const face: Surf = (u, v) => full(lerp(edge(v), 1, u), v);
    s.plate(face, mask, { skin: 'head', nu: 8, nv: 8, trim: 0.055, from, thick: 0.018, raise: 0.003, hatch: 0.12, crease: 50, ridge: (u, v) => 0.02 * bump(v, 0.32, 0.06) * Math.min(1, Math.abs(u - 0.2) * 4) - 0.014 * bump(u, 0.62, 0.16) * bump(v, 0.47, 0.1) });
    const L = full(0.73, 0.475), R = full(0.27, 0.45);
    s.at([L[0], L[1], L[2] + 0.014], [-0.05, 0.42, 0.35], 1, () => { s.ball([0, 0, 0], [0.056, 0.047, 0.022], VOID, { skin: 'head', seg: 9, rows: 4, noOcc: true, line: false }); s.ball([-0.004, 0, 0.014], [0.026, 0.023, 0.014], eye, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); });
    s.at([R[0] * 0.92, R[1], R[2] - 0.002], [0, -0.4, 0.45], 1, () => s.ball([0, 0, 0], [0.043, 0.025, 0.024], eye, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }));
    s.horn([[0.012, -0.045, full(0.53, 0.58)[2] + 0.02], [0.02, -0.075, full(0.53, 0.66)[2] + 0.024]], 0.016, VOID, { skin: 'head', seg: 4, steps: 1, noOcc: true, line: false });
    rift(s, full, [[0.86, 0.02], [0.78, 0.13], [0.84, 0.22], [0.76, 0.32]], 0.016, rot, { skin: 'head', from, lift: 0.042 });
    // Fangzähne am Maskenrand, dahinter der dunkle Schlund
    for (let i = 0; i < 6; i++) { const u = 0.4 + i * 0.095, q = full(u, 0.97), l = 0.052 + 0.045 * noise3(i * 1.9, 1, 1); s.horn([[q[0], q[1] + 0.025, q[2]], [q[0] * 1.02, q[1] - l * 0.4, q[2] + 0.012], [q[0] * 0.95, q[1] - l, q[2] - 0.004]], 0.0165, mask, { skin: 'head', seg: 4, steps: 2, noOcc: true }); }
  });
  });
  s.horn(plumeA, 0.115, wisp, { skin: chainSkin(rig, ['ea']), seg: 6, steps: 8, flat: 0.7, taper: 1.4, hatch: 0 }); s.horn(plumeB, 0.09, wisp2, { skin: chainSkin(rig, ['eb']), seg: 5, steps: 6, flat: 0.7, taper: 1.4, hatch: 0 });
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.55, l = 0.15 + 0.14 * noise3(i * 2.1, 4, 2), x = Math.sin(a) * 0.13, y = Math.cos(a) * 0.1; s.horn([[x, cy + y - 0.02, 0.02], [x * 1.2, cy + y + 0.055, -0.08], [x * 1.4, cy + y + 0.03, -0.1 - l * 0.6], [x * 1.3, cy + y + 0.07, -0.12 - l]], 0.05, i % 2 ? wisp2 : wisp, { skin: 'x_haar', seg: 4, steps: 5, flat: 0.6, taper: 1.6, hatch: 0 }); }

  // Leib, Glieder, Glutriss in der Brust
  const trunk: Surf = (u, v) => { const a = u * 2 * PI + PI, y = lerp(H - 0.05, sh + 0.05, v), r = 0.045 + 0.045 * Math.sin(Math.min(1, v * 1.25) * PI * 0.62); return [Math.sin(a) * r * 1.1, y, Math.cos(a) * r * 0.9]; };
  surface(s, trunk, dark, { skin: ['hips', 'spine', 'chest', 'neck'], nu: 9, nv: 5, from: [0, H + 0.08, 0], hatch: 1.2 });
  rift(s, trunk, [[0.52, 0.12], [0.47, 0.34], [0.54, 0.55], [0.49, 0.85]], 0.026, rot, { skin: ['spine', 'chest'], from: [0, H + 0.08, 0], lift: 0.008 });
  s.both((sd) => {
    const k = sd > 0 ? 0.8 : 1.05, a = rig.at('footL'), l = rig.at('legL'); // rechts die größere Kralle
    armFrame(s, () => { limb(s, [[0.02, 0.03, -0.03], [-0.03, 0.036], [-0.13, 0.023], [-0.21, 0.024], [-0.29, 0.03], [-0.44, 0.018 * k]], dark, { skin: ['shL', 'armL', 'foreL'], seg: 6 }); s.horn([[0.0, -0.2, -0.01], [0.02, -0.17, -0.08], [0.03, -0.1, -0.16]], 0.026, wisp2, { skin: 'foreL', seg: 4, steps: 3 }); });
    clawHand(s, claw, { k: k * 1.25, len: sd > 0 ? 0.15 : 0.22, n: 3, r: 0.027, seg: 4 });
    limb(s, [[l[1] + 0.02, 0.038, l[0]], [l[1] - 0.09, 0.04, l[0], 0.006], [l[1] - 0.19, 0.024, l[0]], [a[1] - 0.02, 0.019, l[0]]], dark, { skin: ['legL', 'shinL'], seg: 6, flat: true });
    for (const x of [-0.028, 0, 0.028]) s.horn([[a[0] + x * 0.4, 0.05, -0.02], [a[0] + x, 0.045, 0.06], [a[0] + x * 1.7, 0.006, 0.15]], 0.022, claw, { skin: ['footL', 'toeL'], seg: 4, steps: 3 });
  });
  // Rauchmantel in zwei Lagen, Schweif
  for (const [y0, len, r0, r1, n, sd, p] of [[H + 0.09, 0.22, 0.07, 0.14, 6, 5, wisp2], [sh + 0.07, 0.25, 0.06, 0.185, 6, 2, wisp]] as const) tatter(s, p, (u, v) => { const a = u * 2 * PI + 0.3, r = lerp(r0, r1, v ** 0.8); return [Math.sin(a) * r, y0 - v * len, Math.cos(a) * r * 0.9 - 0.01 - 0.07 * v * (1 - Math.cos(a))]; }, { skin: y0 > sh ? ['chest', 'spine'] : ['hips', 'spine'], n, nv: 3, from: [0, y0 - 0.1, 0], seed: sd, min: 0.6, tip: 0.45 });
  s.horn(smoke, 0.1, wisp2, { skin: chainSkin(rig, ['sm']), seg: 6, steps: 8, taper: 1.3, hatch: 0 }); s.horn([[0.03, H + 0.06, -0.05], [0.08, H + 0.05, -0.2], [0.14, H + 0.1, -0.38]], 0.055, wisp, { skin: ['x_qualm', 'sm0'], seg: 5, steps: 5, hatch: 0 });

  // Schopf und Schweif nie steil aufrichten: was über die Waagerechte hinaus nach oben zeigte, wird zurückgedreht
  const weich = [[rig.id('x_haar'), rig.id('head')], [rig.id('x_qualm'), rig.id('hips')]] as const, v = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const extra = ({ S, P }: ExtraCtx) => { for (const [b, parent] of weich) { v.set(0, 0, -1).applyQuaternion(S.q[parent]!).applyAxisAngle(X, P[C.root + 1]!); const up = Math.atan2(v.y, -v.z) - 0.2; if (up > 0) S.q[b]!.multiply(q.setFromAxisAngle(X, -Math.min(up, 2))); } };
  return {
    key: 'shadeling', geometry: s.finish(), rig, style: 'claw', height: 0.95, extra,
    stance: { hip: [0, -0.18, 0], hipR: [0.25, 0, 0], spine: [0.34, 0, 0], chest: [0.22, 0, 0], head: [-0.85, 0, 0.08], R: [-0.46, -0.62, 0.5], L: [0.42, -0.42, 0.62], fR: [-0.08, 0, -0.12], fL: [0.08, 0, 0.14] },
    gait: { lean: 1.8, lift: 1.4, bob: 1.8, sway: 1.4 }, opts: { toeOut: 0.3 }, wind: 1.8, tip: [0, 0, 0.12],
  };
}
