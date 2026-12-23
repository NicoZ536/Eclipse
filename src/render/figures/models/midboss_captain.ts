/** Die Mauerhauptfrau: tote Offizierin in Schieferplatten, quer stehender Helmbusch, mannshoher Setzschild mit Zinnen, Partisane mit Kommandowimpel. */
import { Quaternion } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, bone, boot, cloth, fist, glow, leather, leg, metal, stone, strands, torso } from '../parts/body';
import { belt, cape, capeChains, cuirass, gauntlet, greave, pauldron, sash, tassets, vambrace } from '../parts/gear';
import { gorget, helm } from '../parts/helms';
import { weighted } from '../anim/weight';
import { gesture } from './bosses_gesture';
import { C } from '../anim/pose';
import { about, skull } from './enemies_b_bits';
import { DECAY, PI, blow, death, lerp, lunge, shake, state, wide, type Mv } from './midbosses_kit';

const raw = { raw: true, noise: 0.24 };
const SLATE = metal('#9ea3b4', '#6f748a', { raw: true, metal: 0.45, noise: 0.24 }), GOLD = metal('#dcb862', '#a88440', { raw: true, metal: 0.5 }), STONE = stone('#b9b4ac', '#8d8a90', { ...raw, stipple: false }), INDIGO = cloth('#626a96', '#444b72', raw), OCHRE = cloth('#c4a066', '#8f7044', raw), HAIR = cloth('#efe2c0', '#c8b48a', raw), BONE = bone('#f7edd2', '#d8c9a2', raw), HIDE = leather('#7a5a44', '#54402f', raw), WOOD = leather('#8a6a48', '#634a34', raw), EDGE = metal('#eef0f6', '#c0c6d4', { raw: true, metal: 0.4 }), SOUL = glow('#b483ff', 0.85), DARK: Paint = { c: '#17141f', noise: 0, ao: false };

/** Haltung des Schilds vor dem Leib und dahinter der Spieß */
const SH: V3 = [0.02, -0.52, 0.56], SD: V3 = [0.2, 0.02, 0.98];
const MOVES: Mv = {
  intro: state(2.6, [ // rammt den Schild in den Boden, hebt die Partisane: Halt!
    { u: 0, L: [0.3, -0.3, 0.5], dL: [0.4, 0, 0.9], R: [-0.3, -0.4, 0.5], dR: [0, 1, 0.05] }, { u: 0.16, hip: [0, 0.02, 0], L: [0.1, -0.06, 0.66], dL: SD, chest: [-0.12, 0, 0] }, { u: 0.24, hip: [0, -0.2, 0.06], spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [-0.24, 0, 0], L: [0.02, -0.64, 0.66], dL: SD, fR: [-0.1, 0, -0.26, 0.3], fL: [0.1, 0, 0.2] }, { u: 0.45, hip: [0, -0.16, 0.05], L: [0.02, -0.62, 0.66], dL: SD, R: [-0.4, -0.2, 0.4], dR: [0, 1, 0.1] },
    { u: 0.62, hip: [0, -0.06, 0.02], spine: [-0.06, 0, 0], chest: [-0.14, -0.1, 0], head: [-0.1, 0, 0], R: [-0.44, 0.86, 0.12], dR: [0, 0.99, 0.12], L: [0.02, -0.62, 0.66], dL: SD, fR: [-0.1, 0, -0.2, 0.2], fL: [0.1, 0, 0.2] }, { u: 0.8, R: [-0.44, 0.84, 0.12], dR: [0, 0.99, 0.12], chest: [-0.14, -0.1, 0] }, { u: 1, hip: [0, -0.07, 0] }], { add: shake(0.05, 0.6, 0.85) }),
  turn: state(2.2, [ // stößt den Spieß zweimal auf, winkt die Schützen herunter
    { u: 0.14, R: [-0.4, 0.1, 0.44], dR: [0, 1, 0], hip: [0, 0, 0] }, { u: 0.22, R: [-0.4, -0.36, 0.46], dR: [0, 1, 0.03], hip: [0, -0.12, 0], chest: [0.1, 0, 0] }, { u: 0.34, R: [-0.4, 0.12, 0.44], dR: [0, 1, 0], hip: [0, 0, 0], chest: [-0.06, 0, 0] }, { u: 0.42, R: [-0.4, -0.36, 0.46], dR: [0, 1, 0.03], hip: [0, -0.14, 0], chest: [0.12, 0, 0] }, { u: 0.6, R: [-0.7, 0.7, 0.1], dR: [-0.5, 0.86, 0], hipR: [0, 0.4, 0], spine: [-0.06, 0.24, 0], chest: [-0.14, 0.36, 0], head: [-0.2, 0.5, 0], hip: [0, -0.06, 0], fR: [-0.12, 0, -0.18], fL: [0.12, 0, 0.18] }, { u: 0.76, R: [0.1, -0.1, 0.86], dR: [0.1, 0.3, 0.95], hipR: [0.06, -0.1, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [-0.1, 0, 0] }, { u: 1, hip: [0, -0.07, 0] }]),
  stagger: state(2, [{ u: 0.12, hip: [0.03, -0.1, -0.22], hipR: [-0.2, 0.3, 0], spine: [-0.2, 0.16, 0], chest: [-0.28, 0.2, 0], head: [-0.3, 0.1, 0.2], L: [0.7, -0.2, 0.3], dL: [0.8, 0.2, 0.4], R: [-0.7, 0, 0.2], dR: [-0.5, 0.8, 0.2], fR: [-0.12, 0, -0.38, 0.3], fL: [0.1, 0, 0.04] }, { u: 0.42, hip: [0, -0.42, 0.02], hipR: [0.2, 0.1, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [0.36, 0.1, 0.1], L: [0.12, -0.5, 0.6], dL: [0.3, 0.2, 0.92], R: [-0.34, -0.1, 0.6], dR: [0.02, 0.98, 0.12], fR: [-0.1, 0.02, -0.42, 1.15], fL: [0.12, 0, 0.26] }, { u: 0.86, hip: [0, -0.42, 0.02], hipR: [0.2, 0.1, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0, 0.1, 0.05], L: [0.12, -0.5, 0.6], dL: [0.3, 0.2, 0.92], R: [-0.34, -0.1, 0.6], dR: [0.02, 0.98, 0.12], fR: [-0.1, 0.02, -0.42, 1.15], fL: [0.12, 0, 0.26] }, { u: 1 }], { hold: true, blend: 0.06 }),
  // über den Schildrand hinweg
  wc_thrust: blow(lunge(0.9), [{ u: 0.6, R: [-0.5, 0.2, -0.2], dR: [0.7, -0.04, 0.7], L: SH, dL: SD, hipR: [0.04, -0.34, 0], spine: [0.08, -0.22, 0], chest: [0.02, -0.34, 0] }, { u: 0.92, R: [-0.52, 0.22, -0.34], dR: [0.78, -0.06, 0.62], hipR: [0.04, -0.42, 0], chest: [0.02, -0.42, 0] }, { u: 1.05, R: [0.06, 0.06, 0.98], dR: [-0.46, 0.16, 0.86], L: [0.3, -0.5, 0.36], dL: [0.6, 0, 0.8], hipR: [0.12, 0.26, 0], spine: [0.18, 0.18, 0], chest: [0.12, 0.28, 0], head: [-0.24, 0, 0] }, { u: 1.5, R: [0.06, 0.04, 0.96], dR: [-0.48, 0.16, 0.85], chest: [0.12, 0.3, 0] }, { u: 2.3, R: [-0.24, -0.3, 0.5], dR: [0.05, 0.4, 0.9], L: SH, dL: SD }]),
  wc_bash: blow(lunge(1.1, 0.05), [{ u: 0.6, L: [-0.16, -0.4, 0.34], dL: [-0.4, 0.1, 0.9], R: [-0.5, -0.6, -0.1], dR: [-0.2, 0.7, 0.6], hipR: [0.06, 0.34, 0], spine: [0.12, 0.2, 0], chest: [0.06, 0.34, 0] }, { u: 0.92, L: [-0.2, -0.38, 0.28], chest: [0.06, 0.42, 0] }, { u: 1.05, L: [0.14, -0.14, 0.96], dL: [0.2, 0.2, 0.96], R: [-0.5, -0.6, -0.3], hipR: [0.14, -0.22, 0], spine: [0.18, -0.12, 0], chest: [0.1, -0.2, 0], head: [-0.3, 0, 0] }, { u: 1.5, L: [0.26, -0.1, 0.92], dL: [0.4, 0.24, 0.88], chest: [0.1, -0.32, 0] }, { u: 2.3, L: SH, dL: SD, R: [-0.4, -0.6, 0.1] }]),
  // wuchtet den Setzschild hoch und lässt ihn wie ein Stück Mauer fallen
  wc_plant: blow(lunge(0.7, 0.1), [{ u: 0.5, L: [0.16, 0.36, 0.5], dL: [0.1, 0.4, 0.9], R: [-0.5, -0.4, 0.1], dR: [-0.2, 0.9, 0.3], hipR: [-0.1, 0.1, 0], spine: [-0.14, 0.06, 0], chest: [-0.2, 0.1, 0], head: [0.1, 0, 0] }, { u: 0.92, L: [0.14, 0.66, 0.34], dL: [0.1, 0.56, 0.8], hip: [0, 0.04, -0.12], spine: [-0.2, 0.06, 0], chest: [-0.3, 0.1, 0] }, { u: 1.05, L: [0.04, -0.2, 0.92], dL: [0.05, 0.6, 0.8], hip: [0, -0.34, 0.16], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.4, 0, 0] }, { u: 1.3, L: [0.04, -0.34, 0.84], dL: [0.05, 0.7, 0.72], hip: [0, -0.4, 0.16] }, { u: 2.2, L: [0.04, -0.34, 0.84], dL: [0.05, 0.6, 0.8], hip: [0, -0.34, 0.12], hipR: [0.24, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.3, 0, 0] }]),
  // Partisane hoch, dann fällt sie: Salve!
  wc_salvo: blow(wide(0.06), [{ u: 0.5, R: [-0.4, 0.84, 0.06], dR: [0, 0.98, -0.1], L: SH, dL: SD, spine: [-0.1, -0.06, 0], chest: [-0.18, -0.12, 0], head: [-0.24, 0, 0] }, { u: 0.92, R: [-0.4, 0.9, -0.04], dR: [0, 0.96, -0.24], chest: [-0.22, -0.16, 0], jaw: 0.2 }, { u: 1.05, R: [0.0, 0.1, 0.96], dR: [-0.3, 0.24, 0.92], hipR: [0.08, 0.12, 0], spine: [0.14, 0.1, 0], chest: [0.1, 0.18, 0], head: [-0.2, 0, 0], jaw: 1 }, { u: 1.8, R: [0.0, 0.06, 0.94], dR: [-0.3, 0.24, 0.92], jaw: 0.6 }, { u: 2.5, R: [-0.24, -0.4, 0.4] }]),
  // deutet auf einen Helden und führt die Spitze mit
  wc_hunt: blow(wide(0.08), [{ u: 0.55, R: [-0.6, 0.3, 0.4], dR: [-0.5, 0.4, 0.76], L: SH, dL: SD, hipR: [0, -0.24, 0], chest: [-0.06, -0.3, 0], head: [-0.1, 0.3, 0] }, { u: 1.05, R: [-0.06, 0.12, 0.98], dR: [0.03, 0, 1], hipR: [0.06, 0.1, 0], chest: [0.06, 0.16, 0], jaw: 0.8 }, { u: 1.9, R: [0.08, 0.1, 0.97], dR: [0.14, 0, 0.98], chest: [0.06, 0.22, 0] }, { u: 2.6, R: [-0.24, -0.4, 0.4] }]),
  wc_call: blow(wide(0.06), [{ u: 0.5, R: [-0.4, 0.1, 0.44], dR: [0, 1, 0], chest: [-0.1, 0, 0] }, { u: 0.92, R: [-0.4, 0.2, 0.4], dR: [0, 1, 0], chest: [-0.16, 0, 0], jaw: 0.4 }, { u: 1.05, R: [-0.4, -0.38, 0.46], dR: [0, 1, 0.03], hip: [0, -0.16, 0.02], chest: [0.12, 0, 0], jaw: 1 }, { u: 2, R: [-0.4, -0.36, 0.46], dR: [0, 1, 0.03], jaw: 0.3 }]),
};
const CLIPS = { death: death(2.6, [ // sinkt hinter dem Schild auf ein Knie und bleibt in Wachhaltung
  { u: 0.06, hip: [0.02, -0.08, -0.16], spine: [-0.2, 0.1, 0], chest: [-0.3, 0.14, 0], head: [-0.3, 0, 0], L: [0.6, -0.2, 0.4], dL: [0.6, 0.1, 0.8], R: [-0.7, 0.2, 0.2], dR: [-0.3, 0.9, 0.2], fR: [-0.12, 0, -0.32, 0.2], fL: [0.1, 0, 0.06] }, { u: 0.3, hip: [0, -0.4, 0.04], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0, 0, 0], L: [0.02, -0.5, 0.66], dL: SD, R: [-0.34, 0.06, 0.6], dR: [0.02, 1, 0.05], fR: [-0.1, 0.02, -0.42, 1.1], fL: [0.12, 0, 0.26] },
  { u: 0.52, hip: [0, -0.58, 0.04], spine: [0.2, 0, 0], chest: [0.14, 0, 0], head: [-0.16, 0, 0], L: [0.02, -0.3, 0.7], dL: SD, R: [-0.34, 0.2, 0.6], dR: [0.02, 1, 0.05], fR: [-0.1, 0.02, -0.48, 1.35], fL: [0.12, 0, 0.28] }, { u: 0.76, hip: [0, -0.6, 0.04], spine: [0.3, 0, 0], chest: [0.3, 0, 0], head: [0.5, 0, 0], L: [0.02, -0.3, 0.7], dL: SD, R: [-0.34, 0.16, 0.6], dR: [0.02, 1, 0.05] },
  { u: 1, hip: [0, -0.61, 0.04], hipR: [0.16, 0, 0], spine: [0.32, 0, 0], chest: [0.34, 0, 0], head: [0.62, 0, 0.06], L: [0.02, -0.3, 0.7], dL: SD, R: [-0.34, 0.14, 0.6], dR: [0.03, 1, 0.06], fR: [-0.1, 0.02, -0.48, 1.35], fL: [0.12, 0, 0.28] }]) };

/** Öffnung des Kiefers in diesem Bild */ const OPEN = new Quaternion();
export function wallCaptain(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.225, hipW: 0.115, head: 0.24, armU: 0.3, armL: 0.28, legU: 0.47, legL: 0.46, neckH: 0.23 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const cs = { y0: sh + 0.04, y1: 0.36, w0: 0.23, w1: 0.4, z0: -0.16, z1: -0.34, cols: 4, segs: 3 }, cn = capeChains(rig, { ...cs, stiff: 0.03 });
  const front: V3[] = [0, 1, 2, 3].map((i) => [0, hip + 0.02 - i * 0.17, 0.15 + (i ? 0.03 : 0)]); rig.chain('tab', 'hips', front, { stiff: 0.08, gravity: 7, drag: 4, pad: 0.05, radial: [0, 0, 1] });
  const wp = rig.at('wpnR'), pen: V3[] = [0, 1, 2, 3].map((i) => [wp[0] - 0.03 - i * 0.02, wp[1] - i * 0.13, wp[2] + 0.86]); rig.chain('wimpel', 'wpnR', pen, { stiff: 0.03, gravity: 6, drag: 2.4, collide: false });
  const jaw = rig.bone('x_kiefer', 'head', [0, hd[1] + 0.05, hd[2] + 0.02]), s = new Sculpt(rig, detail);
  torso(s, HIDE, { chest: 1, waist: 0.86, bust: 0.35 }); cuirass(s, SLATE, { trim: GOLD, k: 1.02, lame: SLATE, ridge: 1.2 }); tassets(s, SLATE, { trim: GOLD, len: 0.27 }); belt(s, HIDE, { buckle: GOLD, r: [0.17, 0.14] });
  s.both((sd) => { arm(s, HIDE, { r: 1.05 }); leg(s, INDIGO, { r: 1.12, baggy: 0.1 }); boot(s, HIDE, { sole: DARK, shaft: 0.32, size: 1.12 }); greave(s, SLATE, { trim: GOLD, k: 1.16 }); vambrace(s, SLATE, { trim: GOLD, k: 1.12 }); gauntlet(s, SLATE, { trim: GOLD, k: 1.1 }); fist(s, HIDE, { size: 1.15 }); pauldron(s, SLATE, { trim: GOLD, size: sd > 0 ? 1.18 : 1.42, layers: 3, flare: 0.36, ...(sd < 0 ? { cap: STONE } : {}) }); });
  sash(s, 'tab', INDIGO, { pts: front, w0: 0.11, w1: 0.14, wear: 0.24, hem: OCHRE, nu: 5, nv: 6 }); cape(s, cn, INDIGO, { ...cs, wear: 0.42, folds: 1.4, hem: OCHRE, nu: 16, nv: 6, wrap: 0.16 });
  // ---- Kopf übergroß: bleicher Schädel im offenen Helm, darüber der Helmbusch quer von Schulter zu Schulter
  about(s, [0, hd[1] - 0.06, 0], 1.32, () => {
    helm(s, SLATE, { trim: GOLD, open: true, gorget: false }); skull(s, BONE, { eyes: SOUL, k: 1.04, noJaw: true });
    const H = rig.body.head, Q = (x: number, y: number, z: number): V3 => [x * H, hd[1] + y * H, hd[2] + z * H]; s.tube([Q(0.24, 0.32, -0.02), Q(0.2, 0.1, 0.08), Q(0.1, 0.02, 0.32), Q(-0.1, 0.02, 0.32), Q(-0.2, 0.1, 0.08), Q(-0.24, 0.32, -0.02)], 0.034 * H * 1.6, BONE, { skin: 'x_kiefer', seg: 5, steps: 8 });
    s.plate((u, v) => { const a = lerp(-1.45, 1.45, u), r = lerp(0.62, 0.86, v) * H; return [Math.sin(a) * r, hd[1] + 0.46 * H + Math.cos(a) * r, hd[2] - 0.02]; }, GOLD, { skin: 'head', nu: 10, nv: 1, trim: 0.2, side: 1, thick: 0.05, inner: true });
    for (let i = 0; i < 15; i++) { const a = lerp(-1.42, 1.42, i / 14), l = (0.6 + 0.1 * Math.cos(a * 2)) * H * (i === 10 ? 0.55 : 1), o = (r: number, z: number): V3 => [Math.sin(a) * r, hd[1] + 0.46 * H + Math.cos(a) * r, hd[2] + z]; s.horn([o(0.76 * H, 0), o(0.76 * H + l * 0.6, 0.012 * (i % 3 - 1)), o(0.76 * H + l, -0.05)], 0.05, i % 2 ? OCHRE : INDIGO, { skin: 'head', seg: 5, steps: 3, flat: 0.9, taper: 0.5 }); }
  });
  strands(s, HAIR, [{ pts: [[-0.05, hd[1] + 0.02, -0.12], [-0.12, sh + 0.02, -0.2], [-0.15, sh - 0.24, -0.23], [-0.13, sh - 0.44, -0.24]], r: 0.05, flat: 0.8 }], ['head', 'chest', 'spine']); gorget(s, SLATE, { trim: GOLD, k: 1.12 });
  // ---- Setzschild: ein Stück Stadtmauer, oben drei Zinnen, in der Mitte das Tor von Valtheris
  s.held('L', (k) => s.at([0.02, 0.1, 0.09], [0, 0, 0], 1, () => {
    const W = 0.36, top = 0.6, bot = -0.66, bow = (x: number) => -0.42 * x * x;
    s.plate((u, v) => { const x = (u - 0.5) * 2 * W * (1 - 0.1 * v * v), y = lerp(top, bot, v) - 0.05 * Math.cos(u * PI * 2) * v; return [x, y, bow(x)]; }, STONE, { skin: k, trimPaint: SLATE, nu: 8, nv: 6, trim: 0.07, side: -1, thick: 0.05, inner: true, ridge: (u) => 0.035 * Math.exp(-(((u - 0.5) / 0.1) ** 2)) });
    for (const x of [-0.27, 0, 0.27]) s.at([x, top + 0.055, bow(x) + 0.005], [0, x * 0.8, 0], 1, () => s.loft([{ p: [0, -0.08, 0], r: [0.085, 0.04], n: 6 }, { p: [0, 0.06, 0], r: [0.085, 0.04], n: 6 }, { p: [0, 0.085, 0], r: [0.07, 0.03], n: 6 }], STONE, { skin: k, seg: 8, caps: true, crease: 20 }));
    for (const y of [0.34, -0.02, -0.38]) s.plate((u, v) => { const x = (u - 0.5) * 2 * W * 0.98; return [x, y - v * 0.055, bow(x) + 0.03]; }, SLATE, { skin: k, nu: 8, nv: 1, trim: 0.2, trimPaint: GOLD, side: -1, thick: 0.02 });
    s.plate((u, v) => { const a = (u - 0.5) * 2, h = lerp(0.24, -0.3, v), x = a * 0.13 * Math.min(1, Math.sqrt(Math.max(0, (0.26 - h) / 0.16))); return [x, h, bow(x) + 0.062]; }, GOLD, { skin: k, nu: 4, nv: 5, trim: 0.12, side: -1, thick: 0.018 });
    s.plate((u, v) => { const a = (u - 0.5) * 2, h = lerp(0.17, -0.26, v), x = a * 0.085 * Math.min(1, Math.sqrt(Math.max(0, (0.19 - h) / 0.14))); return [x, h, bow(x) + 0.086]; }, DARK, { skin: k, nu: 4, nv: 4, side: -1, thick: 0.01 }); s.gem([0, 0.0, 0.1], 0.035, 0.09, SOUL, { skin: k, noOcc: true });
  }));
  // ---- Partisane mit Wimpel
  let tip = 0; s.weapon('R', (k) => { s.tube([[0, -0.86, 0], [0, 1.0, 0]], 0.024, WOOD, { skin: k, seg: 6, steps: 2 }); s.horn([[0, -0.84, 0], [0, -0.94, 0], [0, -1.0, 0]], 0.03, SLATE, { skin: k, seg: 5, steps: 2 }); s.tube([[0, 0.96, 0], [0, 1.08, 0]], 0.036, GOLD, { skin: k, seg: 7, steps: 1 }); s.blade([{ y: 1.06, w: 0.04 }, { y: 1.1, w: 0.15 }, { y: 1.18, w: 0.075 }, { y: 1.5, w: 0.05 }, { y: 1.62, w: 0.004 }], SLATE, EDGE, { skin: k }); tip = 1.62; });
  sash(s, 'wimpel', OCHRE, { pts: pen, w0: 0.15, w1: 0.07, side: [0, 0, 1], wear: 0.3, point: 0.3, nu: 4, nv: 5, hem: INDIGO });

  const extra = (c: ExtraCtx) => { const j = c.P[C.jaw]!, S = c.S, q = S.q[jaw]!, a = 0.4 * Math.min(1, Math.max(0, j)) / 2; q.multiply(OPEN.set(Math.sin(a), 0, 0, Math.cos(a))); };
  const life = (c: ExtraCtx) => { if (c.clip) return; const P = c.P, g = gesture(c, 5, 1.5), w = Math.min(1, c.speed * 3); P[C.chest]! += 0.015 * Math.sin(c.t * 1.8); P[C.R + 1]! += 0.012 * Math.sin(c.t * 1.8); if (g.n % 2) { P[C.head + 1]! += 0.6 * Math.sin(g.u * PI * 2) * g.k; } else { P[C.R + 1]! += 0.16 * g.k; P[C.head]! -= 0.12 * g.k; } P[C.L + 1]! += 0.04 * w; };
  return {
    key: 'wall_captain', geometry: s.finish(), rig, style: 'shield', height: 2.1, size: 1.02, bound: 2.3, dissolve: '#b483ff', tip: [0, 0, tip], extra, life, wind: 0.9, decay: DECAY, clips: CLIPS, opts: { handL: 'up', wide: 0.05, toeOut: 0.24 }, gait: { swing: 0.12, swingR: 0.12, sway: 1.1, bob: 1.1, stride: 0.92 },
    stance: { hip: [0, -0.08, 0], hipR: [0.03, -0.24, 0], spine: [0.05, 0.08, 0], chest: [0.02, 0.1, 0], head: [-0.06, 0.06, 0], R: [-0.4, -0.36, 0.42], dR: [0.02, 0.96, 0.26], L: SH, dL: SD, fR: [-0.04, 0, -0.2], fL: [0.04, 0, 0.2] },
    moves: weighted(MOVES, { wc_thrust: { heft: 0.6, swing: 0.09, alts: [[{ u: 0.6, R: [-0.5, -0.3, -0.24], dR: [0.7, 0.14, 0.7] }, { u: 0.92, R: [-0.5, -0.3, -0.36], dR: [0.78, 0.14, 0.62] }, { u: 1.05, R: [0.06, -0.12, 0.98], dR: [-0.46, 0.26, 0.84] }, { u: 1.5, R: [0.06, -0.14, 0.96], dR: [-0.48, 0.26, 0.83] }]] }, wc_bash: { heft: 0.8 }, wc_plant: { heft: 1, swing: 0.12 }, wc_salvo: { heft: 0.4 }, wc_call: { heft: 0.6 } }),
  };
}
