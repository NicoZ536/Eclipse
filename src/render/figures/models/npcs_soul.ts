/** Verlorene Seelen unterwegs. */
import { Euler } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Ring } from '../core/sculpt';
import { fist, glow } from '../parts/body';
import { cape, capeChains, cowl, hood, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { PI, add, hoop, lantern, lathe, poised, sleeve, trunk } from './npcs_parts';
import { tatters } from './soulcaller_parts';
import { EDGE, PALE, VEIL, ghostMask } from './summons_parts';

/** Verlorene Seele: hagerer junger Pilger, das Haupt gesenkt, Tränenspuren auf der Maske. Trägt eine erloschene Laterne vor sich her, an der anderen Hand hängt schlaff eine zerrissene Puppe; der lange Saum zerfasert zu Dunst. */
export const lostSoul: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.135, hipW: 0.074, spine: 0.12, chest: 0.14, neckH: 0.18, neck: 0.06, shH: 0.15, head: 0.215, armU: 0.225, armL: 0.21, legU: 0.33, legL: 0.32, ankle: 0.07, foot: 0.11 })), h = rig.body.hipH, n = rig.at('neck'), c = rig.at('head'), H = rig.body.head;
  const robe = { y0: h + 0.08, y1: -0.08, r0: [0.1, 0.09] as [number, number], r1: [0.21, 0.23] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, { ...robe, gravity: 1.5, stiff: 0.05, drag: 3 }), mist = { y0: h + 0.12, y1: -0.04, w0: 0.09, w1: 0.17, z0: -0.1, z1: -0.62 }, mc = capeChains(rig, { ...mist, name: 'mist', parent: 'hips', cols: 2, segs: 4, gravity: 0.6 });
  const hook = add(rig.at('wpnR'), [0, -0.09, 0]); rig.bone('x_lamp', 'wpnR', hook);
  const s = new Sculpt(rig, detail), tear = glow('#ffe6b0', 0.95), core = trunk(s, {}), hollow = { c: '#f4f0e6', raw: true, noise: 0, ao: false }, rag = { ...EDGE, c: '#6a6870' };
  // Schmale Totenmaske mit gesenkten Augen; sie verdeckt Kapuzenfutter und Hinterkopf
  ghostMask(s, [c[0], c[1] + H * 0.4, c[2] + H * 0.06], PALE, { w: H * 0.36, h: H * 0.52, d: H * 0.4, jaw: 0.36, cheek: 0.22, gaunt: 0.3, nu: 18, nv: 18, holes: [{ x: -0.37, y: 0.0, rx: 0.2, ry: 0.105, rot: 0.42 }, { x: 0.37, y: 0.0, rx: 0.2, ry: 0.105, rot: -0.42 }] });
  s.both((g) => s.tube([[H * 0.14, c[1] + H * 0.34, c[2] + H * 0.46], [H * 0.155, c[1] + H * 0.2, c[2] + H * 0.44], [H * 0.13, c[1] + H * (g > 0 ? 0.0 : 0.1), c[2] + H * 0.4]], (t) => 0.003 + 0.006 * t, tear, { skin: 'head', seg: 5, steps: 3, noOcc: true, line: false }));
  // feiner Riss über Stirn und Wange
  s.tube([[-H * 0.05, c[1] + H * 0.82, c[2] + H * 0.36], [-H * 0.1, c[1] + H * 0.7, c[2] + H * 0.43], [-H * 0.06, c[1] + H * 0.62, c[2] + H * 0.46], [-H * 0.13, c[1] + H * 0.54, c[2] + H * 0.44]], 0.0032, rag, { skin: 'head', seg: 4, steps: 6, noOcc: true, line: false });
  // Haarsträhnen fallen aus der Kapuze
  s.both((g) => { for (const [x, l] of [[0.33, 0.3], [0.39, 0.2]] as const) s.horn([[H * x * 0.8, c[1] + H * 0.72, c[2] + H * 0.34], [H * (x + 0.05), c[1] + H * 0.3, c[2] + H * 0.36], [H * (x - 0.02 * g), c[1] + H * 0.1 - l * 0.5, c[2] + H * 0.44], [H * (x + 0.04), c[1] - l, c[2] + H * 0.36]], 0.016, EDGE, { skin: ['head', 'chest'], seg: 5, steps: 7, flat: 0.5, taper: 1.6, noOcc: true }); });
  hood(s, VEIL, { r: 1.06, peak: 0.62, brim: -0.06, face: null, collar: false, edge: EDGE });
  s.loft([0, 0.25, 0.55, 0.8, 1.05].map((t): Ring => ({ p: core(0, t), r: 0.03 })), VEIL, { skin: ['hips', 'chest'], seg: 4, line: false, noOcc: true });
  s.both(() => { sleeve(s, VEIL, { r0: 0.056, r1: 0.05, bell: 0.17, cuff: EDGE, cuffLen: 0.02 }); fist(s, PALE, { size: 0.68 }); });
  // Gewand: tiefe Falten, langer zerfetzter Saum, dahinter ein Schleppen aus Dunst
  skirt(s, rc, VEIL, { ...robe, folds: 1.5, foldN: 5, nu: 30, nv: 8, wear: 0.62, bulge: 0.02 }); tatters(s, rc, EDGE, { y1: robe.y1, r0: [0.112, 0.102], r1: [0.232, 0.252], len: 0.62, gap: 0.7, wear: 0.5, n: 6, nu: 24 }); cape(s, mc, VEIL, { ...mist, folds: 1.3, wear: 0.65, nu: 10, nv: 8 });
  cowl(s, VEIL, { w: 1.6, drop: 0.34, h: 0.05, edge: EDGE }); cowl(s, EDGE, { w: 1.24, drop: 0.2, h: 0.07, edge: VEIL });
  // Pilgerstrick mit losem Ende und drei Knoten
  { const y = h + 0.1; hoop(s, [0, y, 0], [0.108, 0.1], 0.012, PALE, ['hips', 'spine'], { rot: [PI / 2, 0, 0], n: 12, seg: 5 }); const q: V3[] = [[-0.03, y, 0.105], [-0.045, y - 0.1, 0.135], [-0.04, y - 0.22, 0.155]]; s.tube(q, 0.009, PALE, { skin: 'hips', seg: 5, steps: 5, noOcc: true }); for (const p of q) s.ball(p, 0.017, PALE, { skin: 'hips', seg: 6, rows: 4, noOcc: true }); }
  // Schwarze Sonne auf der Brust: dunkle Scheibe, ungleiche Strahlen
  s.at([0.012, n[1] - 0.13, 0.192], [PI / 2 - 0.3, 0, 0], 1.05, () => { lathe(s, [0, 0, 0], [[0.034, -0.004], [0.034, 0.006]], hollow, 'chest', { seg: 10 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, l = i % 2 ? 0.054 : 0.07; s.horn([[Math.sin(a) * 0.034, 0, Math.cos(a) * 0.034], [Math.sin(a) * l, 0, Math.cos(a) * l]], 0.0095, PALE, { skin: 'chest', seg: 4, steps: 1, taper: 1, noOcc: true, line: false }); } });
  // Erloschene Laterne an kurzer Kette: leeres Glas, nur am Docht ein letzter Funke
  s.keep(() => {
    s.tube([rig.at('wpnR'), hook], 0.006, EDGE, { skin: ['wpnR', 'x_lamp'], seg: 4, steps: 2, noOcc: true }); lantern(s, hook, 1.6, PALE, hollow, 'x_lamp'); s.gem(add(hook, [0, -0.19, 0.066]), 0.014, 0.022, tear, { skin: 'x_lamp', noOcc: true, line: false });
  });
  // Puppe: hängt am Arm, Kopf vornüber, ein Schlappohr, ein Bein fehlt
  s.held('L', (k) => s.at([0, -0.01, 0.03], [0.1, -0.35, 0.12], 1.3, () => {
    s.tube([[0, 0.01, 0], [0.008, -0.05, 0], [0.026, -0.085, 0]], 0.0115, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); s.ball([0.062, -0.082, 0.022], [0.034, 0.038, 0.032], PALE, { skin: k, seg: 7, rows: 4, noOcc: true });
    s.horn([[0.08, -0.06, 0.012], [0.112, -0.078, 0.016], [0.118, -0.15, 0.02]], 0.0155, PALE, { skin: k, seg: 5, steps: 4, noOcc: true, taper: 1.8 });
    s.loft([{ p: [0.036, -0.085, 0], r: 0.016 }, { p: [0.034, -0.13, 0], r: [0.027, 0.021] }, { p: [0.03, -0.2, 0], r: [0.034, 0.026] }], rag, { skin: k, seg: 7, caps: true, flat: true, noOcc: true });
    s.tube([[0.044, -0.195, 0], [0.05, -0.245, 0.006], [0.046, -0.29, 0]], 0.012, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); s.tube([[0.052, -0.1, 0], [0.07, -0.15, 0.006], [0.068, -0.185, 0.01]], 0.01, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); }));
  const lamp = rig.id('x_lamp');
  return { key: 'npc_lost_soul', geometry: s.finish(), rig, style: 'float', height: 1.5, ghost: true, spirit: '#94c2c8', rim: '#2b5866', tip: [0, 0, 0.1], opts: { hover: 0.2, handL: 'up' }, wind: 1.5, extra: ({ S, t }) => { S.q[lamp]!.setFromEuler(SWAY.set(0.09 * Math.sin(t * 1.3), 0.5, 0.11 * Math.sin(t * 0.9 + 1))); },
    ...poised({ hip: [0, 0, 0], hipR: [0.02, 0, 0], spine: [0.06, 0, 0], chest: [0.05, 0.04, 0], head: [0.05, 0.08, 0.07], R: [-0.5, -0.2, 0.72], dR: [0.1, 0.2, 1], L: [0.22, -0.84, 0.2], dL: [0, 0, 1] }, { R: [-0.2, -0.04, 0.86], head: [-0.1, 0.02, -0.04], spine: [0.06, 0, 0] }, 4.4, { R: [-0.24, -0.12, 0.84], head: [0.06, 0.02, 0.04] }) };
};
const SWAY = new Euler();
