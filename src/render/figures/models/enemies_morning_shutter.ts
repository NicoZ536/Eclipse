/** Ladenträger: breiter Hausknecht mit Schürze und Dienstmütze. Vor sich trägt er einen ganzen Fensterladen mit Beschlägen und ausgesägtem Herz, in der Rechten die Riegelstange. Im Tageslicht lässt er den Laden sinken und dreht das Gesicht weg. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import { strike } from '../anim/strikes';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, fist, neck, torso } from '../parts/body';
import { belt, skirt, skirtChains } from '../parts/gear';
import { PI, VOID, lerp, type Surf } from './enemies_a_util';
import { MORNING as M, mask, slow } from './morning_kit';
import { armBand, box, hoop, trouser, trunk, wrap } from './npcs_parts';
import { grip } from './grip';

const hold = { L: [-0.1, -0.36, 0.7] as V3, dL: [0.05, 0.03, 1] as V3 };
const CLIPS: ClipSet = {
  // Deckung: geht hinter dem Laden in die Knie, nur die Mütze schaut darüber
  guard: { o: { phased: false, dur: 1.5, loop: true, blend: 0.12 }, k: [0, 1].map((u) => ({ u, hip: [0, -0.2, 0.02] as V3, hipR: [0.1, -0.2, 0] as V3, spine: [0.16, 0.08, 0] as V3, chest: [0.1, 0.12, 0] as V3, head: [-0.12, 0.04, 0] as V3, L: [-0.2, -0.24, 0.74] as V3, dL: [0, 0.04, 1] as V3, R: [-0.5, -0.5, -0.12] as V3, dR: [0.05, 0.6, 0.8] as V3, fR: [-0.06, 0, -0.26, 0.15], fL: [0.05, 0, 0.26] })) },
  // Stoß: rennt mit dem ganzen Gewicht hinter dem Laden an
  thrust: { o: { strike: true, heft: 0.8, gaze: 0.7, blend: 0.16, follow: 0.14 }, k: [
    { u: 0.5, L: [-0.06, -0.4, 0.46], dL: [0.05, 0.06, 1], hip: [0, -0.14, -0.1], hipR: [0.02, 0.24, 0], spine: [0.06, 0.14, 0], chest: [0.02, 0.2, 0], R: [-0.5, -0.6, 0] },
    { u: 0.86, L: [0.0, -0.36, 0.36], dL: [0.05, 0.1, 1], hip: [0, -0.2, -0.18], hipR: [-0.02, 0.36, 0], spine: [0.02, 0.2, 0], chest: [-0.06, 0.28, 0], head: [-0.05, -0.5, 0], R: [-0.54, -0.5, -0.1], fL: [0.05, 0.08, 0.04, -0.2], fR: [-0.05, 0, -0.24] },
    { u: 1.06, L: [-0.12, -0.26, 0.94], dL: [0, 0.02, 1], hip: [0, -0.22, 0.26], hipR: [0.2, -0.22, 0], spine: [0.18, -0.1, 0], chest: [0.14, -0.12, 0], head: [-0.4, 0.3, 0], R: [-0.62, -0.5, -0.3], fL: [0.05, 0, 0.44], fR: [-0.06, 0, -0.36, 0.65] },
    { u: 1.4, L: [-0.12, -0.24, 0.96], dL: [0, 0.02, 1], hip: [0, -0.24, 0.3], hipR: [0.22, -0.26, 0], spine: [0.2, -0.12, 0], chest: [0.16, -0.14, 0], head: [-0.42, 0.34, 0], R: [-0.62, -0.5, -0.34], fL: [0.05, 0, 0.44], fR: [-0.06, 0, -0.38, 0.7] },
    { u: 2.2, ...hold, hip: [0, -0.12, 0.1], hipR: [0.08, -0.1, 0], fL: [0.05, 0, 0.32], fR: [-0.05, 0, -0.24, 0.3] } ] },
  // Fallbeil: hebt den Laden über den Kopf und lässt die Unterkante niederkrachen
  slam: { o: { strike: true, heft: 1, gaze: 0.5, blend: 0.16, follow: 0.15 }, k: [
    { u: 0.4, L: [-0.06, -0.5, 0.52], dL: [0, 0.1, 1], hip: [0, -0.2, -0.06], hipR: [0.12, 0, 0], spine: [0.14, 0, 0], chest: [0.08, 0, 0], R: [-0.4, -0.6, 0.2] },
    { u: 0.86, L: [-0.16, 0.7, 0.36], dL: [0, 0.5, 0.86], R: [-0.24, 0.5, 0.4], dR: [0.7, 0.7, 0], hip: [0, 0.03, -0.12], hipR: [-0.14, 0, 0], spine: [-0.16, 0, 0], chest: [-0.24, 0.05, 0], head: [0.16, 0, 0], fR: [-0.07, 0, -0.24, 0.4], fL: [0.06, 0.1, 0.12, -0.1] },
    { u: 1.06, L: [-0.12, -0.34, 0.9], dL: [0, -0.5, 0.86], R: [-0.3, -0.5, 0.6], dR: [0.6, 0.2, 0.7], hip: [0, -0.32, 0.16], hipR: [0.3, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.5, 0, 0], fR: [-0.09, 0, -0.3, 0.6], fL: [0.09, 0, 0.42] },
    { u: 1.42, L: [-0.12, -0.42, 0.86], dL: [0, -0.46, 0.88], R: [-0.36, -0.6, 0.5], hip: [0, -0.38, 0.16], hipR: [0.34, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.54, 0, 0], fR: [-0.09, 0, -0.3, 0.65], fL: [0.09, 0, 0.42] },
    { u: 2.15, ...hold, hip: [0, -0.2, 0.08], hipR: [0.14, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.24, 0, 0], fR: [-0.06, 0, -0.22, 0.3], fL: [0.06, 0, 0.3] } ] },
  // Riegelstange: kommt seitlich am Laden vorbei
  attack1: strike({ load: [[-0.7, 0.3, -0.24], [-0.4, 0.7, -0.6]], hit: [[-0.24, -0.1, 0.92], [0.1, 0.05, 1]], end: [[0.3, -0.42, 0.62], [0.8, -0.4, 0.5]], off: [[-0.04, -0.4, 0.62], [0.12, -0.42, 0.56], [0.34, -0.44, 0.4]], offDir: [[0.05, 0.03, 1], [0.4, 0.03, 0.9], [0.7, 0.03, 0.7]], twist: 0.75, pitch: 0.12, heft: 0.6 }),
};
CLIPS.sweep = CLIPS.attack1!; CLIPS.heavy = CLIPS.slam!;

export function shutterGuard(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.262, hipW: 0.135, spine: 0.17, chest: 0.22, neckH: 0.215, neck: 0.04, shH: 0.2, head: 0.25, armU: 0.31, armL: 0.29, legU: 0.4, legL: 0.38, ankle: 0.09, foot: 0.18 })); rig.pos[4 * 3 + 2] = 0.05;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const ap = { name: 'schurz', y0: H + 0.05, y1: 0.28, r0: [0.24, 0.235] as [number, number], r1: [0.29, 0.3] as [number, number], n: 3, segs: 3, az: [-1.2, 1.2] as [number, number] }, an = skirtChains(rig, { ...ap, stiff: 0.1 });
  const s = new Sculpt(rig, detail), form = { chest: 1.18, waist: 1.7, hip: 1.35, depth: 1.28, belly: 1.2 }, core = trunk(s, form), T: Skin = ['hips', 'spine', 'chest'];
  // ---- Leib: Hemd, zugeknöpfte Weste, lange Lederschürze
  torso(s, M.linen, form); neck(s, M.flesh, 1.5); wrap(s, M.livery, core, { t0: -0.06, t1: 0.98, grow: 0.02, az: [0.12, 2 * PI - 0.12], nu: 14, nv: 5, edge: M.liveryL, edgeW: 0.03, hem: M.liveryL, flare: 0.02, hatch: 0.15, rise: (a) => -0.26 * Math.max(0, Math.cos(a)) ** 5 });
  for (const t of [0.62, 0.44, 0.26]) { const q = core(0.13, t, 0.045); s.ball(q, 0.021, M.brass, { skin: T, seg: 6, rows: 4, noOcc: true }); }
  wrap(s, M.hide, core, { t0: 0.02, t1: 0.5, az: [-0.8, 0.8], grow: 0.045, nu: 7, nv: 3, hatch: 0.2, edge: M.woodL, edgeW: 0.05 }); skirt(s, an, M.hide, { ...ap, hem: M.woodL, folds: 0.5, foldN: 3, nu: 9, nv: 5, wear: 0.06, bulge: 0.04 }); belt(s, M.shoe, { y: H + 0.06, r: [0.245, 0.245], h: 0.028, buckle: M.brass });
  // Schlüsselring nur links, Lappen hinten
  s.keep(() => { hoop(s, [0.25, H - 0.03, 0.12], 0.055, 0.009, M.brass, 'hips', { rot: [0, 1, 0], n: 9 }); for (const [x, l] of [[-0.02, 0.13], [0.03, 0.16]] as const) { box(s, [0.262 + x * 0.4, H - 0.09 - l / 2, 0.13 + x], [0.01, l / 2, 0.012], M.brass, 'hips'); box(s, [0.262 + x * 0.4, H - 0.09 - l * 0.92, 0.15 + x], [0.008, 0.018, 0.026], M.brass, 'hips'); } });
  s.both((sd) => { trouser(s, M.plum, { r: 1.36, baggy: 0.1, to: 0.8 }); boot(s, M.shoe, { size: 1.3, shaft: 0.3, sole: M.woodD }); arm(s, M.flesh, { r: 1.24, muscle: 1.1, from: 0.34 }); arm(s, M.linen, { r: 1.5, to: 0.5 }); armBand(s, M.linenD, 0.47, 0.086, 0.03); fist(s, M.flesh, { size: 1.36 }); void sd; });
  // ---- Kopf: breite Maske, Backen, Schirmmütze tief in der Stirn
  const mc: V3 = [0, c[1] + h * 0.44, c[2] + 0.03]; s.ball([0, c[1] + h * 0.46, c[2] - 0.01], [h * 0.52, h * 0.56, h * 0.52], M.flesh, { skin: 'head', seg: 10, rows: 6 });
  mask(s, mc, { w: h * 1.12, h: h * 1.12, d: 0.13, brow: 0.86, jaw: 0.98, chin: 0.72, eye: [0.4, 0.4, 0.22, 0.13], tilt: -0.16, mouth: 'frown', nose: 1.5 });
  s.at([0.005, c[1] + h * 0.84, c[2]], [-0.46, 0.06, -0.12], 1, () => {
    s.loft([{ p: [0, -0.05, 0.005], r: [h * 0.55, h * 0.58] }, { p: [0, -0.01, 0], r: [h * 0.57, h * 0.6] }, { p: [0, 0.03, -0.005], r: [h * 0.74, h * 0.78], f: (a) => 1 + 0.04 * Math.sin(a * 4) }, { p: [0, 0.062, -0.01], r: [h * 0.7, h * 0.74] }, { p: [0, 0.085, -0.01], r: [h * 0.36, h * 0.4] }, { p: [0, 0.088, -0.01], r: 0.01 }], M.livery, { skin: 'head', seg: 13, flat: true, crease: 42, hatch: 1.2 });
    s.loft([-0.052, -0.046, -0.016, -0.01].map((y, i) => ({ p: [0, y, 0.004] as V3, r: [h * (i % 3 ? 0.6 : 0.55), h * (i % 3 ? 0.635 : 0.58)] as [number, number] })), M.brass, { skin: 'head', seg: 13, flat: true, crease: 30, noOcc: true });
    s.tube([-1, -0.5, 0, 0.5, 1].map((a): V3 => [Math.sin(a) * h * 0.61, -0.05, Math.cos(a) * h * 0.645]), 0.02, M.shoe, { skin: 'head', seg: 5, steps: 6, flat: 1.4 }); }); // schmaler Schirm: Von oben muss die Maske frei bleiben

  // ---- Fensterladen: zwei Lamellenfelder, darüber das Brett mit dem Herz; links stehen die Angeln über
  s.held('L', (k) => {
    const W2 = 0.43, y1 = 0.5, y0 = -0.92, so = { skin: k, noOcc: true } as const, z = 0.15, plank = (x: number, y: number, w: number, hh: number, p = M.sage, zz = z, t = 0.024, rot?: V3) => box(s, [x, y, zz], [w, hh, t], p, k, { hatch: w > hh ? PI / 2 : 0, ...(rot ? { rot } : {}) });
    for (const g of [1, -1]) plank(g * (W2 - 0.045), (y0 + y1) / 2, 0.05, (y1 - y0) / 2, M.sageL, z, 0.032); for (const [y, e] of [[y1 - 0.045, 0.05], [0.09, 0.04], [-0.42, 0.045], [y0 + 0.055, 0.06]] as const) plank(0, y, W2 - 0.09, e, M.sageL, z, 0.03);
    plank(0, 0.27, W2 - 0.09, 0.15, M.sage, z - 0.006, 0.016);
    for (const [a, b, n] of [[0.04, -0.37, 5], [-0.47, -0.84, 4]] as const) for (let i = 0; i < n; i++) plank(0, lerp(a, b, (i + 0.5) / n), W2 - 0.095, 0.043, i % 2 ? M.sage : M.sageL, z, 0.012, [0.5, 0, i === 3 && a < 0 ? 0.09 : 0]);
    // Herz: durchgesägt, dahinter ist es dunkel
    const heart = Array.from({ length: 16 }, (_, i): [number, number] => { const t = (i / 16) * 2 * PI, x = Math.sin(t) ** 3, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; return [0.5 + x * 0.42, 0.52 - y * 0.42]; }), fn: Surf = (u, v) => [lerp(-0.19, 0.19, u), lerp(0.46, 0.1, v), z + 0.012]; s.patch(fn, [0.5, 0.5], heart, VOID, { ...so, from: [0, 0.3, -1], lift: 0.012 });
    // Beschläge: Langbänder mit gerollten Angeln, Riegelhaken, Griff innen
    for (const y of [0.08, -0.72]) { s.tube([[W2 + 0.09, y, z + 0.02], [W2 - 0.02, y, z + 0.045], [0.08, y, z + 0.045], [-0.1, y + 0.02, z + 0.04]], (t) => 0.036 * (1 - 0.5 * t), M.iron, { ...so, seg: 5, steps: 5, flat: 0.45 }); s.loft([-0.06, 0.06].map((d) => ({ p: [W2 + 0.09, y + d, z + 0.02] as V3, r: 0.036 })), M.ironL, { ...so, seg: 7, caps: true, crease: 30 }); for (const x of [0.3, 0.12]) s.ball([x, y, z + 0.068], 0.02, M.ironL, { ...so, seg: 5, rows: 3 }); }
    s.tube([[-0.36, -0.1, z + 0.04], [-0.4, -0.06, z + 0.09], [-0.36, 0.02, z + 0.1], [-0.31, 0.02, z + 0.05]], 0.014, M.ironL, { ...so, seg: 5, steps: 5 }); s.tube([[-0.16, -0.02, z - 0.02], [-0.05, 0, -0.02], [0.05, 0, -0.02], [0.16, -0.02, z - 0.02]], 0.022, M.hide, { ...so, seg: 5, steps: 5 }); plank(0, -0.2, 0.055, 0.66, M.woodD, z - 0.045, 0.018, [0, 0, 0.5]);
  });
  // ---- Riegelstange mit Haken
  for (const side of ['R', 'L'] as const) grip(s, side, '#a79bab', { size: 1.35, wrist: 0.046, bare: true });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.36, 0], [0.005, 0.2, 0], [0, 0.78, 0]], 0.021, M.iron, { ...o, seg: 6, steps: 3, hatch: 0 }); s.tube([[0, 0.74, 0], [0, 0.86, 0], [0.07, 0.92, 0], [0.14, 0.86, 0], [0.13, 0.76, 0]], (t) => 0.026 * (1 - 0.45 * t), M.ironL, { ...o, seg: 6, steps: 7 }); s.ball([0, -0.38, 0], 0.036, M.ironL, { ...o, seg: 6, rows: 4 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.029, M.hide, { ...o, seg: 6, steps: 1 }); });

  // Im Licht sinkt der Laden: Er hängt seitlich am langen Arm, das Gesicht ist abgewandt
  const drop = slow(4.5), life = (x: ExtraCtx) => {
    const k = drop(x, x.lit && x.clip !== 'guard' ? 1 : 0), P = x.P; if (k < 0.01) return; const q = k * (x.clip && x.clip !== 'guard' ? 0.35 : 1), to = (i: number, v: number) => { P[i]! += (v - P[i]!) * q; };
    to(C.L, 0.5); to(C.L + 1, -0.8); to(C.L + 2, 0.24); to(C.dL, 0.86); to(C.dL + 1, 0.12); to(C.dL + 2, 0.5); P[C.head]! += 0.26 * q; P[C.head + 1]! -= 0.55 * q; P[C.head + 2]! -= 0.12 * q; P[C.spine]! += 0.1 * q; P[C.chest + 1]! -= 0.16 * q; to(C.R, -0.16); to(C.R + 1, 0.1); to(C.R + 2, 0.56); to(C.dR, 0.75); to(C.dR + 1, 0.55); to(C.dR + 2, 0.1);
  };
  return {
    key: 'shutter_guard', geometry: s.finish(), rig, style: 'shield', height: 1.78, size: 1.1, clips: CLIPS, life, dissolve: '#d9cfa8', bound: 2, tip: [0, 0, 0.9], opts: { handL: 'up', wide: 0.06, reach: 0.9, toeOut: 0.26 },
    stance: { hip: [0, -0.07, 0], hipR: [0.03, -0.16, 0], spine: [0.06, 0.05, 0], chest: [0.05, 0.08, 0], head: [-0.08, 0.04, 0.03], R: [-0.46, -0.66, 0.2], dR: [-0.1, 0.5, 0.86], ...hold, fR: [-0.05, 0, -0.14], fL: [0.05, 0, 0.16] },
    gait: { swing: 0.05, swingR: 0.25, sway: 1.2, bob: 1.2, lift: 0.8, stride: 0.85 },
  };
}
