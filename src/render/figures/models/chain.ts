/** Die Kette hinauf: Kettenwurm, Flickgeselle und die beiden Schmiede aus Brannocs Familie. Arnulf und Frauke tragen dieselbe Nase, dasselbe Rostrot im Haar und dieselbe Schürze wie er. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint } from '../core/sculpt';
import { arm, boot, fist, glow, torso } from '../parts/body';
import { dye, facePoint, fleshOf, fullBeard, hairOf, headPoint, live, moustache, person, plait, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, skirt, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import type { Builder } from './index';
import { PI, armBand, box, hoop, lathe, sleeve, trouser, trunk, wrap } from './npcs_parts';
import { CAPSULES, SOL, UPRIGHT, cap, deadFace, headed, soldierRig, uniform } from './soldiers_kit';
/** Hautton des Vaters in der Modelldatei */ const HAND: Paint = { c: '#e3b594', stipple: true, noise: 0.05 };

const EMBER = glow('#ff9a3c', 0.95, '#ffcf74'), IRON = plateOf('#8c8a94', '#5a5966', { noise: 0.24 }), DARK = plateOf('#5c5a68', '#3c3b48', { noise: 0.2 }), RUST = plateOf('#b0784e', '#7a5038', { noise: 0.34 }), GOLD = plateOf('#e0b04e', '#9f6f2a', { metal: 0.6 });

// ---------------------------------------------------------------- Kettenwurm
/** Sechs Glieder richten sich auf wie eine Schlange, sechs schleifen hinterher; vorn beißt ein aufgebogener Haken. */
const crawler: Builder = (_l, detail) => {
  const rig = bipedRig(body({ hipW: 0.05, legU: 0.2, legL: 0.18, spine: 0.24, chest: 0.26, neckH: 0.24, neck: 0.12, head: 0.24, shW: 0.12, armU: 0.12, armL: 0.12 })), h = rig.body.hipH, c = rig.at('head');
  const tail: V3[] = Array.from({ length: 8 }, (_, i) => [0.05 * Math.sin(i * 1.4), Math.max(0.1, h - 0.06 - i * 0.12), -0.08 - i * 0.2]); rig.chain('schwanz', 'hips', tail, { stiff: 0.05, gravity: 9, drag: 3.2, pad: 0.1 });
  const s = new Sculpt(rig, detail), link = (p: V3, k: number, skin: string, turn: number, paint: Paint, tilt = 0) => hoop(s, p, [0.115 * k, 0.175 * k], 0.042 * k, paint, skin, { rot: [tilt, turn, 0], n: 12, seg: 7 });
  // Aufgerichteter Leib: Glied für Glied um ein Viertel gedreht, wie sich eine Kette eben legt
  const sp = rig.at('spine'), ch = rig.at('chest'), nk = rig.at('neck');
  link([0, h, 0], 1.12, 'hips', 0, IRON); link([0, (h + sp[1]) / 2 + 0.09, 0], 1.08, 'spine', PI / 2, RUST); link([0, sp[1] + 0.2, 0.01], 1.05, 'spine', 0.1, IRON); link([0, ch[1] + 0.12, 0.02], 1.02, 'chest', PI / 2 + 0.1, IRON); link([0, nk[1] + 0.02, 0.03], 0.95, 'chest', 0, RUST);
  s.tube([[0, h - 0.1, 0], [0, ch[1], 0], [0, c[1], 0.03]], 0.026, EMBER, { skin: ['hips', 'spine', 'chest', 'neck'], seg: 5, steps: 9, noOcc: true, line: false }); // Glut, die das Ganze zusammenhält
  // Kopf: gesprengtes Glied, dessen Enden sich zu Zangen aufgebogen haben
  const P = (x: number, y: number, z: number): V3 => [x, c[1] + y, c[2] + z];
  s.ball(P(0, 0.06, 0.02), [0.1, 0.085, 0.12], DARK, { skin: 'head', seg: 9, rows: 5 }); s.both((g) => { const k = g > 0 ? 1 : 0.86; s.horn([P(0.05, 0.04, 0), P(0.17, 0.06, 0.1), P(0.16 * k, 0.02, 0.26), P(0.03, -0.03, 0.36 * k)], 0.056, IRON, { skin: 'head', seg: 7, steps: 7, tip: 0.2 }); s.gem(P(0.052, 0.1, 0.12), 0.022, 0.03, EMBER, { skin: 'head', seg: 5, noOcc: true, line: false }); });
  s.horn([P(0, 0.12, -0.08), P(0, 0.24, -0.06), P(0, 0.3, 0.05)], 0.035, RUST, { skin: 'head', seg: 5, steps: 4 });
  for (let i = 0; i < 7; i++) { const a = tail[i]!, b = tail[i + 1]!, k = 1 - i * 0.075, dir = Math.atan2(b[0] - a[0], b[2] - a[2]); s.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [PI / 2 - Math.atan2(a[1] - b[1], 0.2), dir, 0], 1, () => hoop(s, [0, 0, 0], [0.1 * k, 0.15 * k], 0.037 * k, i % 3 === 1 ? RUST : IRON, `schwanz${Math.min(i, 6)}`, { rot: [0, i % 2 ? PI / 2 : 0, 0], n: 10, seg: 6 })); }
  s.horn([tail[7]!, [tail[7]![0], 0.09, tail[7]![2] - 0.16], [tail[7]![0], 0.2, tail[7]![2] - 0.24]], 0.03, IRON, { skin: 'schwanz6', seg: 5, steps: 3 });
  return { key: 'link_crawler', geometry: s.finish(), rig, style: 'claw', height: 1.35, bound: 2.2, dissolve: '#ffb45a', stance: { hip: [0, -0.02, 0], spine: [-0.16, 0, 0], chest: [0.1, 0, 0], head: [0.24, 0, 0] }, gait: { sway: 3, bob: 0.4, swing: 0, swingR: 0 } };
};

// ---------------------------------------------------------------- Flickgeselle
const mender: Builder = (_l, detail) => {
  const f = soldierRig({ legL: 0.4, shW: 0.21 }, 0.46, 1.06), s = new Sculpt(f.rig, detail), hide = dye('#8f6a44', '#5e4430', { noise: 0.32 }), { Y } = uniform(s, f, { bare: true, coat: hide, hem: dye('#4a372c'), pauldrons: [0, 0.94], bracers: [true, true], greaves: [false, true], sleeve: dye('#b9ad92', '#867a62', { noise: 0.28 }) });
  headed(s, 1.24, (P, h) => { deadFace(s, { half: true });
    // Lederkappe mit Ohrenklappen, darüber die Schweißerbrille: zwei Gläser glimmen, sie sind sein Gesicht
    cap(s, P, h, [[0.34, 0.5, 0.52, -0.05], [0.6, 0.5, 0.55, -0.04], [0.88, 0.42, 0.47, -0.05], [1.04, 0.2, 0.24, -0.06], [1.07, 0.03, 0.04, -0.06]], hide, { seg: 10, crease: 40 }); s.both(() => s.cloth((u, v) => P(0.47 + 0.05 * v, 0.44 - v * 0.62, 0.16 - u * 0.36), hide, { skin: 'head', nu: 3, nv: 3, side: 1, thick: 0.02, hem: SOL.edge, hemW: 0.12 }));
    s.tube([P(-0.52, 0.4, 0), P(-0.36, 0.42, 0.46), P(0.36, 0.42, 0.46), P(0.52, 0.4, 0)], 0.03 * h * 4, SOL.hideD, { skin: 'head', seg: 5, steps: 8, flat: 1.8, noOcc: true });
    s.both(() => s.at(P(0.22, 0.42, 0.56), [PI / 2 - 0.06, 0, -0.16], 1, () => { lathe(s, [0, 0, 0], [[0.05, -0.03], [0.056, 0.02], [0.044, 0.034]], SOL.brass, 'head', { seg: 10 }); lathe(s, [0, 0.026, 0], [[0.043, 0], [0.02, 0.008]], EMBER, 'head', { seg: 10, caps: 'end', line: false }); }));
    s.plate((u, v) => P((u - 0.5) * 0.74 * (1 - v * 0.3), 0.18 - v * 0.44, 0.56 - 1.1 * (u - 0.5) ** 2), dye('#c2563a', '#8a3a2a', { noise: 0.2 }), { skin: 'head', nu: 4, nv: 3, trim: 0.08, from: P(0, 0, -1), thick: 0.015 }); }); // Halstuch vor dem Mund
  // Kettenrolle quer über die Schulter, am Rücken der Kasten mit Nieten
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; hoop(s, [Math.sin(a) * 0.2 - 0.02, Y(0.52) + Math.cos(a) * 0.3, Math.cos(a) * -0.05 + (Math.sin(a) > 0 ? 0.15 : 0.13) * Math.cos(a * 0.5)], [0.034, 0.055], 0.013, i % 3 ? IRON : RUST, 'chest', { rot: [0, i % 2 ? PI / 2 : 0, -a], n: 8, seg: 5 }); }
  s.at([0.02, Y(0.5), -0.22], [0.08, 0, 0], 1, () => { box(s, [0, 0, 0], [0.13, 0.16, 0.07], hide, 'chest', { hatch: 1.2 }); for (const y of [-0.09, 0.09]) box(s, [0, y, 0], [0.135, 0.014, 0.075], SOL.brass, 'chest'); for (const x of [-0.07, 0, 0.07]) s.gem([x, 0.17, 0], 0.022, 0.03, EMBER, { skin: 'chest', seg: 6, noOcc: true, line: false }); });
  // Schraubenschlüssel, so lang wie sein Arm
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.2, 0], [0, 0.58, 0]], 0.028, SOL.steel, { ...o, seg: 6, steps: 2, flat: 1.5 }); lathe(s, [0, -0.04, 0], [[0.036, -0.12], [0.036, 0.12]], SOL.hideD, k, { seg: 7 }); s.ball([0, 0.6, 0], [0.075, 0.075, 0.035], SOL.edge, { ...o, seg: 8, rows: 4 }); for (const g of [1, -1]) s.horn([[g * 0.05, 0.61, 0], [g * 0.125, 0.68, 0], [g * 0.085, 0.8, 0]], 0.044, SOL.edge, { ...o, seg: 6, steps: 3, flat: 0.8, tip: 0.5 }); });
  return { key: 'link_mender', geometry: s.finish(), rig: f.rig, style: 'sword', height: 1.8, bound: 2.3, dissolve: '#ffb45a', capsules: CAPSULES, tip: [0, 0, 0.74], opts: { wide: 0.03 }, stance: { ...UPRIGHT, spine: [0.16, 0.04, 0], chest: [0.12, 0.08, 0], head: [-0.12, 0.04, 0], R: [-0.32, -0.6, 0.34], dR: [-0.1, 0.5, 0.86] }, gait: { bob: 1.3, sway: 1, swing: 0.5 } };
};

// ---------------------------------------------------------------- Die Schmiede
const SOOT: Paint = { c: '#4e3a30', raw: true, noise: 0.4 };
/** Langer Hammer: der Kopf glüht an der Schlagseite, um den Stiel liegt ein Glied der Sonnenkette. */
function hammer(s: Sculpt, k: number, len: number) { s.weapon('R', (w) => {
  const st = plateOf('#74747f', '#4a4a57'), ed = plateOf('#c4c2c4', '#8e8b94'), y = len; s.tube([[0, -0.34, 0], [0, y, 0]], 0.028 * k, dye('#96683c', '#6a4628', { noise: 0.3 }), { skin: w, seg: 7, steps: 5, noOcc: true }); lathe(s, [0, 0, 0], [[0.036 * k, -0.14], [0.036 * k, 0.12]], dye('#43302a'), w, { seg: 7 }); lathe(s, [0, -0.35, 0], [[0.03 * k, -0.025], [0.045 * k, 0], [0.032 * k, 0.025]], GOLD, w, { seg: 7 });
  box(s, [0, y, 0], [0.17 * k, 0.12 * k, 0.12 * k], st, w, { hatch: 1.4 }); for (const x of [-0.11, 0.11]) box(s, [x * k, y, 0], [0.02 * k, 0.133 * k, 0.133 * k], GOLD, w); for (const g of [1, -1]) { box(s, [g * 0.205 * k, y, 0], [0.045 * k, 0.145 * k, 0.145 * k], ed, w, { hatch: 0.3 }); box(s, [g * 0.253 * k, y, 0], [0.006, 0.11 * k, 0.11 * k], EMBER, w, { line: false }); s.gem([0, y, g * 0.122 * k], 0.05 * k, 0.012, EMBER, { skin: w, rot: [PI / 2, 0, 0], seg: 8, noOcc: true, line: false }); }
  hoop(s, [0, y - 0.22 * k, 0], [0.06 * k, 0.09 * k], 0.018 * k, GOLD, w, { rot: [0.5, 0.4, 0], n: 10, seg: 6 }); }); }
/** Schürze mit Latz, wie sie in dieser Familie jeder trägt */
function apronOn(s: Sculpt, core: ReturnType<typeof trunk>, ap: string[], shape: Parameters<typeof skirt>[3], hide: Paint, edge: Paint, wide: number) {
  wrap(s, hide, core, { t0: 0.08, t1: 0.92, az: [-wide, wide], grow: 0.026, edge, edgeW: 0.05, nu: 10, nv: 6, hatch: 1.3, rise: (a) => -0.16 * a * a }); skirt(s, ap, hide, { ...shape, hem: edge, edge, wear: 0.14, folds: 0.5, foldN: 5, nu: 11, nv: 7, bulge: 0.04 });
  for (const g of [1, -1]) s.tube([core(g * 0.6, 0.84, 0.035), core(g * 0.55, 0.99, 0.045), core(g * 1.6, 1.12, 0.05), core(g * 2.75, 0.98, 0.04), core(g * -2.7, 0.5, 0.03)], 0.02, edge, { skin: ['chest', 'spine'], seg: 5, steps: 12, flat: 1.9 });
}
/** Kette, die sie an den Amboss bindet: vom Handgelenk herab, ihre Enden glühen */
function shackle(s: Sculpt, bones: string[], pts: V3[]) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]!, b = pts[i + 1]!; hoop(s, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [0.04, 0.066], 0.016, i > pts.length - 4 ? EMBER : IRON, bones[Math.min(i, bones.length - 1)]!, { rot: [0, i % 2 ? PI / 2 : 0, 0], n: 9, seg: 5 }); } }

const FRAUKE: Person = { tone: '#b9a08e', deep: '#7a5c50', warm: '#a8685a', iris: '#ffb45a', rim: '#3a2618', brow: '#7a4026', lips: '#94605a', lipLow: '#a87068', age: 0.25, own: 0.45, throat: 0.8, build: { wide: 0.0, jaw: 0.02, chin: 0.12, nose: [1.0, 1.35, 0.4], ridge: 1.2, cheek: 0.7, open: 0.98, browW: 1.2, browTilt: 0.4, browUp: 0 } };
/** `free`: ohne Fessel und Hammer, so steht sie nach dem Kampf auf dem Nagel */ const daughterAs = (free: boolean): Builder => (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.205, hipW: 0.11, neckH: 0.25, neck: 0.08, head: 0.25, armU: 0.3, armL: 0.28, legU: 0.45, legL: 0.44 })), h = rig.body.hipH, c = rig.at('head');
  const shape = { name: 'schurz', y0: h + 0.08, y1: 0.42, r0: [0.165, 0.15] as [number, number], r1: [0.24, 0.24] as [number, number], n: 3, segs: 3, az: [-1.0, 1.0] as [number, number] }, ap = skirtChains(rig, { ...shape, stiff: 0.1 }), wl = rig.at('wpnL'), lk: V3[] = Array.from({ length: 8 }, (_, i) => [wl[0], wl[1] - 0.02 - i * 0.1, wl[2] - 0.02 * i]), lb = (rig.chain('fessel', 'wpnL', lk, { stiff: 0.02, gravity: 11, drag: 1.8, collide: false }), lk.slice(1).map((_, i) => `fessel${i}`));
  const knot: V3[] = [[0.03, c[1] + 0.1, c[2] - 0.13], [0.05, c[1] - 0.08, c[2] - 0.2], [0.06, c[1] - 0.28, c[2] - 0.21], [0.06, c[1] - 0.48, c[2] - 0.19]]; rig.chain('zopf', 'head', knot, { hair: true, stiff: 0.06, gravity: 8, drag: 2.4, pad: 0.1 }); faceBones(rig);
  const s = new Sculpt(rig, detail), form = { chest: 0.95, waist: 0.94, hip: 1, depth: 0.95 }, core = trunk(s, form), shirt = dye('#c9bfa6', '#8f866e', { noise: 0.3 }), hide = dye('#8a603e', '#5e4029', { noise: 0.34 }), dark = dye('#43302a', '#2d201c'), hair = hairOf('#8f4526', '#cc7c46');
  torso(s, shirt, form); s.both((g) => { trouser(s, dye('#4c5270', '#363a54'), { r: 1.02, baggy: 0.1 }); boot(s, dark, { sole: dye('#1c1517'), shaft: 0.6, size: 1.05, cuff: hide }); arm(s, fleshOf(FRAUKE), { r: 1.12, muscle: 1.25, from: 0.1 }); sleeve(s, shirt, { to: 0.26, r0: 0.09, r1: 0.082, puff: 0.12, folds: 1.4 }); armBand(s, shirt, 0.27, 0.092, 0.03); fist(s, hide, { size: 1.22 }); for (const d of g > 0 ? [0.72, 0.8, 0.88] : [0.84]) armBand(s, g > 0 ? IRON : dark, d, 0.062, 0.022); });
  apronOn(s, core, ap, shape, hide, dark, 0.86); belt(s, dark, { y: h + 0.1, r: [0.168, 0.158], h: 0.036, buckle: GOLD });
  // zwei Wurfhämmer im Gürtel, hinten
  s.keep(() => {
    for (const g of [1, -1]) s.at([g * 0.13, h + 0.06, -0.15], [0.25, 0, g * 0.5], 1, () => { s.tube([[0, -0.16, 0], [0, 0.14, 0]], 0.014, dye('#96683c'), { skin: 'hips', seg: 5, steps: 2, noOcc: true }); box(s, [0, 0.16, 0], [0.066, 0.036, 0.036], IRON, 'hips'); });
  });
  person(s, FRAUKE); const at = headPoint(s, FRAUKE), f = facePoint(s, FRAUKE);
  for (const g of [1, -1]) for (let i = 0; i < 7; i++) { const a = g * (0.25 + i * 0.42); tress(s, FRAUKE, hair, [[a * 0.8, 0.96 - i * 0.03, 0.03], [a, 0.76 - i * 0.02, 0.055], [a + 0.2 * g, 0.52, 0.045], [g * 2.95, 0.42, 0.05]], 0.12, { flat: 0.5 }); }
  plait(s, hair, (q) => curve(knot, q), 0.052, 'zopf0', { n: 6, tie: GOLD, tuft: 0.08 });
  s.tube([-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => at(k * PI, 0.74 + 0.05 * Math.cos(k * PI), 0.05)), 0.026, dye('#c2563a', '#8a3a2a', { noise: 0.2 }), { skin: 'head', seg: 5, steps: 16, flat: 2.2, caps: false, noOcc: true }); // rotes Stirntuch
  s.tube([f(0.3, 0.42, 0.004), f(0.42, 0.4, 0.004), f(0.52, 0.44, 0.004)], 0.012, SOOT, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false }); if (!free) { s.keep(() => shackle(s, lb, lk)); hammer(s, 0.82, 0.78); }
  if (free) return { key: 'npc_frauke', geometry: s.finish({ ao: 0.85 }), rig, style: 'focus', height: 1.85, opts: { handR: 'up', handL: 'up' }, extra: (x) => live(x, { seed: 5.3, smile: 0.35, beam: 0.5, lids: 0.08, brows: 0.1, gaze: 0.9 }), gait: { sway: 0.8, bob: 1, swing: 0.25, swingR: 0.25 } };
  return { key: 'chain_daughter', geometry: s.finish({ ao: 0.85 }), rig, style: 'great', height: 1.85, bound: 2.7, dissolve: '#ffb45a', capsules: CAPSULES, tip: [0, 0, 0.9], opts: { grip2: -0.24, reach: 0.95, wide: 0.05 }, extra: (x) => live(x, { seed: 5.3, smile: -0.1, beam: 0.4, lids: 0.1, brows: -0.5, gaze: 0.9 }), stance: { hip: [0, -0.07, 0], hipR: [0, -0.34, 0], spine: [0.08, 0.06, 0], chest: [0.04, 0.12, 0], head: [-0.04, 0.12, 0], R: [-0.26, -0.42, 0.5], dR: [-0.5, 0.8, 0.34], two: 1, fR: [-0.08, 0, -0.18], fL: [0.08, 0, 0.18] }, gait: { sway: 0.8, bob: 1, swing: 0.2, swingR: 0.15 } };
};

const ARNULF: Person = { tone: '#a8948a', deep: '#6a5650', warm: '#90605a', iris: '#ffb45a', rim: '#3a2618', brow: '#c8c0b8', lips: '#80605c', lipLow: '#8f6e68', age: 1, own: 0.4, throat: 1.5, build: { wide: 0.12, jaw: 0.24, chin: 0.4, nose: [1.35, 1.85, 0.55], ridge: 1.7, cheek: 0.9, open: 0.7, browW: 2, browTilt: 0.3, browUp: -0.01 } };
/** `free`: Der Hammer steht neben ihm auf dem Boden, und keine Kette hält ihn mehr am Amboss */ const fatherAs = (free: boolean): Builder => (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.285, hipW: 0.14, spine: 0.15, chest: 0.19, neckH: 0.19, neck: 0.05, head: 0.26, armU: 0.33, armL: 0.32, legU: 0.4, legL: 0.38 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const shape = { name: 'schurz', y0: h + 0.1, y1: 0.26, r0: [0.215, 0.215] as [number, number], r1: [0.32, 0.33] as [number, number], n: 3, segs: 3, az: [-1.1, 1.1] as [number, number] }, ap = skirtChains(rig, { ...shape, stiff: 0.14 }), wl = rig.at('wpnL'), lk: V3[] = Array.from({ length: 9 }, (_, i) => [wl[0], wl[1] - 0.02 - i * 0.11, wl[2] - 0.02 * i]), lb = (rig.chain('fessel', 'wpnL', lk, { stiff: 0.02, gravity: 11, drag: 1.8, collide: false }), lk.slice(1).map((_, i) => `fessel${i}`));
  const bd: V3[] = [[0, c[1] - 0.06, c[2] + H * 0.6], [0, c[1] - 0.24, c[2] + H * 0.8], [0, c[1] - 0.44, c[2] + H * 0.82], [0, c[1] - 0.6, c[2] + H * 0.76]]; rig.chain('bart', 'head', bd, { hair: true, stiff: 0.12, gravity: 7, drag: 3, pad: 0.14 }); faceBones(rig);
  const s = new Sculpt(rig, detail), form = { chest: 1.12, waist: 1.5, hip: 1.16, depth: 1.24, belly: 0.65 }, core = trunk(s, form), shirt = dye('#a8a096', '#746c66', { noise: 0.3 }), hide = dye('#6e4c36', '#4a3224', { noise: 0.36 }), dark = dye('#3a2c2a', '#261c1c'), grey = hairOf('#a8a09a', '#e0dad0'), rusty = hairOf('#8a452a', '#c07a4a');
  torso(s, shirt, form); s.both((g) => { trouser(s, dye('#4c4854', '#34323e'), { r: 1.28, baggy: 0.14 }); boot(s, dark, { sole: dye('#17120f'), shaft: 0.5, size: 1.36, cuff: IRON }); arm(s, fleshOf(ARNULF), { r: 1.62, muscle: 1.42, from: 0.1 }); sleeve(s, shirt, { to: 0.3, r0: 0.125, r1: 0.115, puff: 0.12, folds: 1.5 }); armBand(s, shirt, 0.31, 0.125, 0.036); fist(s, hide, { size: 1.7 }); for (const d of [0.7, 0.8, 0.9]) armBand(s, g > 0 ? IRON : RUST, d, 0.09 - (d - 0.7) * 0.05, 0.03); });
  apronOn(s, core, ap, shape, hide, dark, 1.0); belt(s, dark, { y: h + 0.14, r: [0.222, 0.232], h: 0.046, buckle: GOLD });
  // Zeichen der Familie auf dem Latz: Hammer über einem Glied; es hängt auch über Brannocs Tür
  { const q = core(0, 0.66, 0.055); hoop(s, q, [0.055, 0.075], 0.012, GOLD, 'chest', { n: 12, seg: 5 }); s.at([q[0], q[1] + 0.01, q[2] + 0.012], [0, 0, 0], 1, () => { box(s, [0, 0.045, 0], [0.05, 0.02, 0.01], GOLD, 'chest'); box(s, [0, -0.02, 0], [0.011, 0.06, 0.009], GOLD, 'chest'); }); }
  // schwere Glieder über den Schultern: Er trägt die Kette, seit er hier oben ist
  s.keep(() => {
    for (const g of [1, -1]) for (let i = 0; i < 5; i++) hoop(s, core(g * (0.55 + i * 0.6), 1.0 + 0.05 * Math.sin(i * 1.6), 0.035), [0.066, 0.1], 0.026, i % 2 ? RUST : IRON, 'chest', { rot: [i % 2 ? PI / 2 : 0.4, g * (0.55 + i * 0.6), 0.6 * g], n: 10, seg: 6 });
  });
  person(s, ARNULF); for (const g of [1, -1]) for (let i = 0; i < 6; i++) { const a = g * (1.5 + i * 0.33); tress(s, ARNULF, grey, [[a - 0.1 * g, 0.64, 0.01], [a, 0.48, 0.06], [a + 0.05 * g, 0.28, 0.06], [a + 0.1 * g, 0.08 + 0.03 * (i % 2), 0.05]], 0.11, { flat: 0.5 }); }
  fullBeard(s, ARNULF, grey, { len: 0.24, n: 11, r: 0.15, belly: 0.07, taper: 0.35, up: 0.42 }); moustache(s, ARNULF, rusty, { len: 1.8, r: 0.08, droop: 1.3 }); plait(s, grey, (q) => curve(bd, q), 0.066, 'bart0', { n: 6, tie: GOLD, tuft: 0.09 });
  if (!free) { s.keep(() => shackle(s, lb, lk)); hammer(s, 1.28, 0.86); gripHand(s, 'R', HAND, 1.3); gripHand(s, 'L', HAND, 1.3); }
  else {
  s.keep(() => {
      const st = plateOf('#74747f', '#4a4a57'), ed = plateOf('#c4c2c4', '#8e8b94'); s.tube([[-0.62, 0.2, 0.16], [-0.6, 1.2, 0.1]], 0.036, dye('#96683c', '#6a4628', { noise: 0.3 }), { skin: 'footR', seg: 7, steps: 5, noOcc: true });
      box(s, [-0.62, 0.12, 0.16], [0.22, 0.12, 0.15], st, 'footR', { hatch: 1.4 }); for (const g of [1, -1]) { box(s, [-0.62 + g * 0.14, 0.12, 0.16], [0.026, 0.13, 0.166], GOLD, 'footR'); box(s, [-0.62 + g * 0.25, 0.12, 0.16], [0.05, 0.14, 0.18], ed, 'footR', { hatch: 0.3 }); }
  });
    return { key: 'npc_arnulf', geometry: s.finish({ ao: 0.85 }), rig, style: 'focus', height: 1.9, opts: { handR: 'up', handL: 'up' }, extra: (x) => live(x, { seed: 2.2, smile: 0.25, beam: 0.4, lids: 0.25, brows: 0.2, gaze: 0.7 }), gait: { sway: 1.6, bob: 1.2, swing: 0.2, swingR: 0.2 } };
  }
  return { key: 'chain_father', geometry: s.finish({ ao: 0.85 }), rig, style: 'great', height: 1.9, bound: 3, dissolve: '#ffb45a', capsules: CAPSULES, tip: [0, 0, 1.0], opts: { grip2: -0.26, reach: 1.05, wide: 0.1, toeOut: 0.3 }, extra: (x) => live(x, { seed: 2.2, smile: -0.2, beam: 0.3, lids: 0.3, brows: -0.2, gaze: 0.6 }), stance: { hip: [0, -0.09, 0], hipR: [0.04, -0.26, 0], spine: [0.14, 0.04, 0], chest: [0.12, 0.1, 0], head: [-0.16, 0.1, 0], R: [-0.3, -0.5, 0.5], dR: [-0.66, 0.68, 0.34], two: 1, fR: [-0.1, 0, -0.18], fL: [0.1, 0, 0.2] }, gait: { sway: 1.6, bob: 1.2, swing: 0.15, swingR: 0.1 } };
};
export const CHAIN_MODELS: Record<string, Builder> = { link_crawler: crawler, link_mender: mender, chain_daughter: daughterAs(false), chain_father: fatherAs(false), npc_frauke: daughterAs(true), npc_arnulf: fatherAs(true) };
