/** Kerzenlöscher: dürrer Diener in taubenblauer Livree. Auf dem Kopf steht eine dicke, halb gelöschte Kerze, ihr Wachs ist ihm über das Gesicht gelaufen und hat ein Auge verschlossen. Die Stange mit dem Löschhütchen ist länger als er; auf dem Rücken trägt er das Leintuch, mit dem er helle Plätze wieder zuhängt. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, fist, glow, leg, neck, torso } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { PI, VOID, lerp } from './enemies_a_util';
import { pose, tuck } from './bosses_b_parts';
import { MORNING as M, drips, ease, flame, mask } from './morning_kit';
import { grip } from './grip';
import { lathe, trunk, wrap } from './npcs_parts';

/** Abstand der Hütchenöffnung von der Faust */ const TIP = 1.72;
const full = { fullBody: true, blend: 0.18 } as const;
const CLIPS: ClipSet = {
  // Stoß: senkt die Stange, geht in den Ausfallschritt, das Hütchen schnellt weit vor
  thrust: { o: { strike: true, heft: 0.5, gaze: 0.8, blend: 0.18 }, k: [
    { u: 0.45, R: [-0.3, -0.4, 0.2], dR: [0.2, 0.2, 0.95], two: 1, hip: [0, -0.06, -0.08], hipR: [0.02, -0.3, 0], spine: [0.04, -0.12, 0], chest: [0, -0.2, 0], head: [-0.05, 0.5, 0] },
    { u: 0.86, R: [-0.42, -0.36, -0.12], dR: [0.32, 0.08, 1], two: 1, hip: [0, -0.12, -0.18], hipR: [0, -0.42, 0], spine: [0, -0.2, 0], chest: [-0.06, -0.3, 0], head: [-0.05, 0.75, 0], fL: [0.03, 0.06, 0.06, -0.2], fR: [-0.03, 0, -0.22] },
    { u: 1.06, R: [-0.06, -0.2, 0.94], dR: [-0.06, 0.02, 1], two: 0.6, hip: [0, -0.2, 0.24], hipR: [0.12, 0.2, 0], spine: [0.16, 0.12, 0], chest: [0.14, 0.14, 0], head: [-0.36, -0.36, 0], fL: [0.03, 0, 0.5], fR: [-0.04, 0, -0.34, 0.6] },
    { u: 1.4, R: [-0.04, -0.18, 0.98], dR: [-0.08, 0.02, 1], two: 0.3, hip: [0, -0.22, 0.28], hipR: [0.14, 0.26, 0], spine: [0.18, 0.14, 0], chest: [0.16, 0.18, 0], head: [-0.4, -0.44, 0], fL: [0.03, 0, 0.5], fR: [-0.04, 0, -0.36, 0.7] },
    { u: 2.2, R: [-0.26, -0.4, 0.5], dR: [0, 0.5, 0.86], two: 0.6, hip: [0, -0.08, 0.08], fL: [0.03, 0, 0.3], fR: [-0.03, 0, -0.2, 0.2] } ] },
  // Rauchkugel: rührt mit dem Hütchen über dem Kopf und kippt es dem Gegner entgegen
  cast: { o: { phased: true, blend: 0.2, add: (p, t, u) => { const k = ease(u, 0.2, 0.5) * (1 - ease(u, 0.85, 1)); p[18]! += 0.22 * Math.sin(t * 9) * k; p[20]! += 0.22 * Math.cos(t * 9) * k; } }, k: [
    { u: 0.5, R: [-0.24, 0.24, 0.5], dR: [-0.2, 1, -0.1], two: 1, hip: [0, 0, -0.04], hipR: [-0.02, -0.14, 0], spine: [-0.05, 0, 0], chest: [-0.1, -0.08, 0], head: [-0.24, 0.1, 0] },
    { u: 0.92, R: [-0.3, 0.36, 0.34], dR: [-0.15, 0.95, -0.4], two: 1, hip: [0, 0.01, -0.09], hipR: [-0.04, -0.24, 0], spine: [-0.08, -0.06, 0], chest: [-0.16, -0.14, 0], head: [-0.1, 0.36, 0] },
    { u: 1.06, R: [-0.12, -0.02, 0.84], dR: [0, 0.28, 0.96], two: 1, hip: [0, -0.1, 0.12], hipR: [0.08, 0.1, 0], spine: [0.12, 0.06, 0], chest: [0.1, 0.08, 0], head: [-0.26, -0.2, 0], fL: [0.02, 0, 0.3], fR: [-0.02, 0, -0.18, 0.3] },
    { u: 1.8, R: [-0.12, -0.06, 0.84], dR: [0, 0.2, 0.98], two: 1, hip: [0, -0.1, 0.12], hipR: [0.08, 0.12, 0], spine: [0.12, 0.08, 0], chest: [0.1, 0.1, 0], head: [-0.26, -0.24, 0], fL: [0.02, 0, 0.3], fR: [-0.02, 0, -0.18, 0.3] } ] },
  // Zuhängen: reckt die Stange nach oben, hakt ein und zieht das Tuch mit beiden Armen herab
  castGround: { o: full, k: [
    { u: 0.5, R: [-0.16, 0.5, 0.44], dR: [0.05, 1, 0.12], two: 1, hip: [0, 0.03, 0], spine: [-0.08, 0, 0], chest: [-0.16, 0, 0], head: [-0.5, 0, 0], fR: [-0.02, 0, -0.08, 0.5], fL: [0.02, 0, 0.1, 0.5] },
    { u: 0.94, R: [-0.14, 0.72, 0.36], dR: [0.05, 1, 0.16], two: 1, hip: [0, 0.05, 0.02], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.6, 0, 0], fR: [-0.02, 0, -0.08, 0.7], fL: [0.02, 0, 0.1, 0.7] },
    { u: 1.1, R: [-0.14, -0.3, 0.62], dR: [0, 0.6, 0.8], two: 1, hip: [0, -0.2, 0.04], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.18, 0, 0], head: [-0.3, 0, 0], fR: [-0.03, 0, -0.16, 0.3], fL: [0.03, 0, 0.22] },
    { u: 2.0, R: [-0.14, -0.42, 0.58], dR: [0, 0.4, 0.92], two: 1, hip: [0, -0.24, 0.04], hipR: [0.22, 0, 0], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.24, 0, 0], fR: [-0.03, 0, -0.16, 0.3], fL: [0.03, 0, 0.22] } ] },
};
CLIPS.attack1 = CLIPS.thrust!; CLIPS.castUp = CLIPS.cast!; CLIPS.throw = CLIPS.cast!; CLIPS.summon = CLIPS.castGround!; CLIPS.channel = CLIPS.castGround!;

export function candleSnuffer(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.54, legL: 0.53, ankle: 0.08, foot: 0.17, hipW: 0.08, spine: 0.15, chest: 0.19, shW: 0.165, shH: 0.2, neckH: 0.24, neck: 0.1, armU: 0.37, armL: 0.36, head: 0.25 })); rig.pos[4 * 3 + 2] = 0.05;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const tail = { name: 'schoss', y0: H + 0.09, y1: 0.62, r0: [0.135, 0.12] as [number, number], r1: [0.23, 0.27] as [number, number], n: 4, segs: 3, az: [1.5, 2 * PI - 1.5] as [number, number] }, tn = skirtChains(rig, { ...tail, stiff: 0.08 });
  const w = rig.at('wpnR'), puff = [0, 1, 2].map((i) => rig.bone('x_rauch' + i, 'wpnR', [w[0], w[1], w[2] + TIP])), wisp = [0, 1].map((i) => rig.bone('x_docht' + i, 'head', [0.01, c[1] + h * 1.9, c[2]]));
  const s = new Sculpt(rig, detail), form = { chest: 0.94, waist: 0.78, depth: 0.86, gaunt: 0.3 }, core = trunk(s, form), T = ['hips', 'spine', 'chest'];
  // ---- Livree: enger Frack mit hohem Stehkragen, Knöpfe in zwei Reihen, helle Weste
  torso(s, M.linen, form); neck(s, M.flesh, 0.8); wrap(s, M.livery, core, { t0: 0.1, t1: 1.02, az: [0.34, 2 * PI - 0.34], grow: 0.018, nu: 14, nv: 5, edge: M.liveryL, edgeW: 0.045, hatch: 0.12, rise: (a) => -0.1 * Math.max(0, Math.cos(a)) ** 4 }); skirt(s, tn, M.livery, { ...tail, hem: M.liveryL, hemRows: 1, edge: M.liveryL, folds: 0.5, foldN: 3, nu: 9, nv: 5, bulge: 0.03 });
  for (const t of [0.78, 0.54, 0.3]) for (const g of [1, -1]) s.ball(core(g * 0.55, t, 0.032), 0.02, M.brass, { skin: T, seg: 6, rows: 4, noOcc: true });
  const nk = rig.at('neck'); s.cloth((u, v) => { const a = lerp(0.5, 2 * PI - 0.5, u), r = lerp(0.1, 0.14, v); return [Math.sin(a) * r * 1.05, nk[1] - 0.03 + v * 0.15, nk[2] + Math.cos(a) * r]; }, M.livery, { skin: ['chest', 'neck'], nu: 12, nv: 2, from: [0, nk[1], 0], thick: 0.016, hem: M.liveryL, hemW: 0.22, hatch: 0.1 });
  s.ball([0, sh + 0.03, 0.095], [0.06, 0.035, 0.03], M.linen, { skin: 'chest', seg: 7, rows: 4 }); for (const g of [1, -1]) s.horn([[0, sh + 0.02, 0.1], [g * 0.035, sh - 0.06, 0.13], [g * 0.05, sh - 0.16, 0.13]], 0.034, M.linen, { skin: 'chest', seg: 5, steps: 3, flat: 0.4, taper: 3 });
  s.both((sd) => {
    arm(s, M.livery, { r: 0.96 }); fist(s, M.linen, { size: 1.12 }); leg(s, M.linen, { r: 0.96, from: 0.42 }); s.loft([[0.04, 0.095], [-0.16, 0.092], [-0.42, 0.066], [-0.56, 0.056]].map(([y, r]) => ({ p: [rig.at('legL')[0], H + y!, 0.004] as V3, r: [r! * 0.95, r!] as [number, number] })), M.plum, { skin: ['legL', 'shinL'], seg: 9, flat: true, crease: 45, hatch: 0.1 });
    s.at(rig.at('foreL'), [0, 0, 0.32], 1, () => { s.loft([[-0.22, 0.05], [-0.23, 0.066], [-0.33, 0.07], [-0.335, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), M.liveryL, { skin: 'foreL', seg: 8, crease: 30 }); });
    const f = rig.at('footL'); s.loft([{ p: [f[0], 0.12, -0.005], r: [0.042, 0.05] }, { p: [f[0], 0.075, 0.005], r: [0.05, 0.078] }, { p: [f[0], 0.04, 0.05], r: [0.053, 0.135] }, { p: [f[0], 0.008, 0.055], r: [0.056, 0.145], n: 2.5 }], M.shoe, { skin: ['footL', 'toeL'], seg: 8, flat: true, crease: 45, caps: true }); s.ball([f[0], 0.082, 0.085], [0.03, 0.018, 0.03], M.brass, { skin: 'footL', seg: 6, rows: 3, noOcc: true });
    if (sd > 0) lathe(s, [rig.body.shW + 0.005, sh + 0.045, 0], [[0.055, 0], [0.06, 0.02], [0.05, 0.085], [0.046, 0.09]], M.wax, 'shL', { seg: 8 }); // Kerzenstummel, nur links
  });
  drips(s, (t, y) => [rig.body.shW + 0.005 + Math.sin(t) * 0.065, sh + y, Math.cos(t) * 0.07], [[0.4, 0.06, -0.12], [1.5, 0.06, -0.2], [-0.5, 0.06, -0.06]], 0.017, ['armL', 'shL'] as never);
  // Zusammengerolltes Leintuch schräg auf dem Rücken
  s.keep(() => { s.at([0.0, sh - 0.12, -0.2], [0.12, 0, 0.95], 1, () => { s.loft([[-0.4, 0.05], [-0.39, 0.088], [-0.16, 0.1], [0.16, 0.1], [0.4, 0.09], [0.41, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.05 * Math.sin(a * 3 + y! * 6) })), M.sheet, { skin: 'chest', seg: 10, crease: 50, caps: true, hatch: 0, shade: (a) => 0.95 + 0.2 * Math.sin(a * 3) }); for (const y of [-0.2, 0.2]) s.loft([-0.025, 0.025].map((d) => ({ p: [0, y + d, 0] as V3, r: 0.108 })), M.hide, { skin: 'chest', seg: 10, crease: 30, noOcc: true }); }); });
  // ---- Kopf: schmale Maske, darüber die Kerze, Wachs fließt über Stirn und rechtes Auge
  const mc: V3 = [0, c[1] + h * 0.42, c[2] + 0.03]; s.ball([0, c[1] + h * 0.5, c[2] - 0.02], [h * 0.48, h * 0.56, h * 0.46], M.wax, { skin: 'head', seg: 9, rows: 6 });
  const f = mask(s, mc, { w: h * 1.16, h: h * 1.5, d: 0.14, brow: 0.95, jaw: 0.66, chin: 0.36, eye: [0.42, 0.42, 0.3, 0.13], tilt: -0.1, lampR: 0.4, mouth: 'frown', nose: 1.7 });
  lathe(s, [0.008, c[1] + h * 0.96, c[2]], [[h * 0.52, -0.045], [h * 0.47, 0.0], [h * 0.36, 0.04], [h * 0.345, 0.2], [h * 0.375, 0.225], [h * 0.3, 0.235], [h * 0.22, 0.21]], M.wax, 'head', { seg: 10, rot: [-0.06, 0, -0.07], crease: 40, k: 1.05 });
  s.tube([[0.02, c[1] + h * 1.78, c[2]], [0.03, c[1] + h * 1.98, c[2]], [0.05, c[1] + h * 2.06, c[2] + 0.01]], 0.014, M.wick, { skin: 'head', seg: 5, steps: 3, noOcc: true }); s.ball([0.05, c[1] + h * 2.07, c[2] + 0.01], 0.022, glow('#ff9a3a', 0.9, '#ffd58a'), { skin: 'head', seg: 5, rows: 3, noOcc: true, line: false });
  drips(s, (t, y) => { const v = y, q = f(t, v); return [q[0], q[1] + (v < 0.1 ? 0.02 : 0), q[2] + 0.02]; }, [[0.14, 0.04, 0.72], [0.32, 0.02, 0.4], [0.9, 0.05, 0.6]], 0.021, 'head'); s.ball((() => { const q = f(0.28, 0.43); return [q[0], q[1], q[2] + 0.02] as V3; })(), [0.056, 0.05, 0.026], M.wax, { skin: 'head', seg: 7, rows: 4, noOcc: true });

  // ---- Stange: Löschhütchen aus Messing, darunter der Haken mit dem Anzünddocht
  grip(s, 'R', '#f6ecd0', { size: 1.35, wrist: 0.058 });
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.95, 0], [0.012, -0.3, 0.006], [-0.01, 0.4, 0], [0, 1.3, 0], [0, 1.44, 0]], (t) => 0.024 - 0.005 * t, M.woodL, { ...o, seg: 6, steps: 6, hatch: 0 });
    lathe(s, [0, 1.4, 0], [[0.03, -0.04], [0.045, -0.02], [0.03, 0], [0.034, 0.02], [0.075, 0.12], [0.13, 0.29], [0.155, 0.32], [0.13, 0.325], [0.085, 0.2], [0.03, 0.14]], M.brass, k, { seg: 10, caps: false, crease: 40 }); s.loft([{ p: [0, 1.6, 0], r: 0.085 }, { p: [0, 1.665, 0], r: 0.112 }, { p: [0, 1.67, 0], r: 0.1 }], VOID, { ...o, seg: 10, caps: 'end', line: false }); s.loft([1.71, 1.735].map((y, i) => ({ p: [0, y, 0] as V3, r: [0.152, 0.146][i]! })), M.brass, { ...o, seg: 10, crease: 30 });
    s.tube([[0, 1.24, 0], [0.09, 1.3, 0], [0.14, 1.4, 0], [0.11, 1.5, 0]], 0.014, M.iron, { ...o, seg: 5, steps: 5 }); s.ball([0, -0.97, 0], 0.034, M.brass, { ...o, seg: 6, rows: 4 }); s.tube([[0, -0.08, 0], [0, 0.12, 0]], 0.032, M.hide, { ...o, seg: 6, steps: 1 }); });
  s.keep(() => { puff.forEach((_, i) => { const p = rig.at('x_rauch' + i); s.ball(p, [0.1, 0.085, 0.1], M.smoke, { skin: 'x_rauch' + i, seg: 7, rows: 5, noOcc: true }); s.ball([p[0] + 0.07, p[1] + 0.05, p[2] - 0.03], 0.065, M.smoke, { skin: 'x_rauch' + i, seg: 6, rows: 4, noOcc: true }); }); wisp.forEach((_, i) => flame(s, rig.at('x_docht' + i), 0.26, 0.035, M.smoke, M.smoke, 'x_docht' + i)); });

  const extra = (x: ExtraCtx) => {
    const S = x.S, on = x.clip === 'cast' || x.clip === 'throw' || x.clip === 'castUp' ? 1 : 0; for (let i = 0; i < 2; i++) { const q = (x.t * 0.6 + i * 0.5) % 1, k = Math.sin(q * PI) * 0.9; if (k < 0.1 || x.clip === 'death') { tuck(S, wisp[i]!, B.head); continue; } pose(S, wisp[i]!, 0.03 * Math.sin(x.t * 3 + i * 2) + 0.03, q * 0.2, -0.1 * q * (1 + 3 * x.speed), -(x.P[12]! * 0.5), 0, 0.3 * Math.sin(x.t * 2 + i), k); }
    // Rauch quillt aus dem Hütchen, sammelt sich beim Ausholen und stößt beim Kippen hinaus
    for (let i = 0; i < 3; i++) { const g = on ? ease(x.u, 0.15 + i * 0.2, 0.55 + i * 0.2) : 0, out = on ? ease(x.u, 1.02, 1.5) : 0, k = on ? g * (1 - ease(x.u, 1.2 + i * 0.12, 1.7 + i * 0.12)) : 0.32 * Math.sin(((x.t * 0.35 + i * 0.33) % 1) * PI) * (i ? 1 : 0); if (k < 0.08 || x.clip === 'death') { tuck(S, puff[i]!, B.wpnR); continue; } pose(S, puff[i]!, 0.05 * Math.sin(x.t * 4 + i * 2), 0.05 * Math.cos(x.t * 3.4 + i), 0.05 * i + out * (0.4 + 0.25 * i), x.t + i, 0, 0, k * (1 + 0.5 * out)); }
  };
  return {
    key: 'candle_snuffer', geometry: s.finish(), rig, style: 'staff', height: 2.2, extra, clips: CLIPS, dissolve: '#e8d9ae', bound: 2.7, tip: [0, 0, TIP], opts: { grip2: -0.42, reach: TIP },
    stance: { hip: [0, -0.02, 0], hipR: [0.0, -0.1, 0], spine: [0.1, 0.02, 0], chest: [0.1, 0.03, 0.03], head: [-0.14, 0.05, 0.08], R: [-0.46, -0.38, 0.42], dR: [-0.4, 0.9, -0.12], L: [0.1, -0.5, 0.42], dL: [-0.8, 0.2, 0.4], fR: [-0.01, 0, -0.05], fL: [0.01, 0, 0.09] },
    gait: { swing: 0.25, swingR: 0.05, sway: 0.7, bob: 0.7, lift: 1.1, stride: 0.95 },
  };
}
