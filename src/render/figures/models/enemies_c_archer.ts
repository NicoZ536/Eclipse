/** Zinnenwache: der letzte Posten auf der Burgmauer. Harnisch unter blauem Waffenrock, bleiches Knochenvisier, um den Helm wuchs das Eis zur Zackenkrone; der Umhang fror im Wind fest. Schwere Armbrust mit Steigbügel, vorn wuchs ein Eisdorn. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { Key } from '../anim/pose';
import { strike } from '../anim/strikes';
import { arm, cloth, foreFrame, leather, leg, metal } from '../parts/body';
import { belt, cape, capeChains, chainSkin, pauldron, skirt, skirtChains } from '../parts/gear';
import { hand } from './enemies_b_bits';
import { rift } from './enemies_a_util';
import { DARK, FROST, PI, bump, icicles, lean, lerp, shard } from './enemies_c_bits';
import { grip } from './grip';

const RAW = { raw: true, noise: 0.3 }, T: Skin = ['hips', 'spine', 'chest'];
const PAD = leather('#474c5b', '#3a3f4c', RAW), LEATHER = leather('#6d6052', '#51483f', RAW), CAPE = cloth('#4b5f80', '#a9c4d6', { ...RAW, noise: 0.22 }), BLUE = FROST.blue, WOOD = leather('#7b6f60', '#5f564b', RAW), CROWN = metal('#a9cadd', '#eaf4f8', { ...RAW, metal: 0.25 }), CORD = cloth('#e2dcc8', undefined, RAW);
/** Armbrust, Maße entlang des Schafts ab der Abzugshand: Nuss, ruhende Sehne, Steigbügel, Dornspitze */
export const NUT = 0.1, SLACK = 0.36, PULL = SLACK - NUT, TOP = -0.05; const FOOT = 0.74, TIP = 0.92;

export function crownArcher(detail: number): FigureModel {
  const rig = bipedRig(body({ hipW: 0.105, shW: 0.22, legU: 0.47, legL: 0.46, head: 0.25, neckH: 0.25, neck: 0.085, armU: 0.3, armL: 0.29 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const coat = { y0: H + 0.03, y1: 0.36, r0: [0.18, 0.155] as [number, number], r1: [0.29, 0.29] as [number, number], n: 4, segs: 3, name: 'coat', az: [-1.75, 1.75] as [number, number] }, kn = skirtChains(rig, { ...coat, stiff: 0.08, pad: 0.05 });
  const cs = { y0: sh + 0.07, y1: 0.14, w0: 0.22, w1: 0.42, z0: -0.15, z1: -0.46, cols: 3, segs: 3 }, cn = capeChains(rig, { ...cs, stiff: 0.05, gravity: 9, drag: 1.6, lift: 0.75 });
  const w = rig.at('wpnR'); rig.bone('x_string', 'wpnR', [w[0], w[1] - TOP, w[2] + SLACK]); rig.bone('x_bolt', 'wpnR', [w[0], w[1] - TOP, w[2] + NUT]);
  const s = new Sculpt(rig, detail), Y = (t: number) => H + (sh - H) * t;
  // Waffenrock über dem Harnisch: Brust fällt vorn über die Gürtung
  s.loft([[-0.12, 0.155, 0.125], [0.06, 0.168, 0.135], [0.25, 0.15, 0.128], [0.55, 0.19, 0.165], [0.76, 0.215, 0.17], [0.92, 0.2, 0.135], [1.06, 0.13, 0.09], [1.14, 0.07, 0.065]].map(([t, x, z]) => ({ p: [0, Y(t!), 0] as V3, r: [x!, z!] as [number, number], n: 2.35 })), BLUE, { skin: T, seg: 12, flat: true, crease: 55, hatch: 0.1, shade: (a, v) => 1 + 0.14 * Math.cos(a * 9) * (1 - v) });
  const sf = skirt(s, kn, BLUE, { ...coat, hem: FROST.rime, hemRows: 2, wear: 0.22, folds: 0.9, foldN: 7, nu: 13, nv: 5 });
  emblem(s, Y); belt(s, LEATHER, { y: H + 0.045, r: [0.172, 0.142], buckle: FROST.silver, h: 0.03 });
  icicles(s, FROST.ice, (t) => sf.fn(t, 0.9), 7, 0.15, 0.02, (t: number): Skin => { const f = chainSkin(rig, kn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; return () => f(0, 0, 0, t, 0.95); }, [0, -1, 0], 1);
  s.both((sd) => {
    arm(s, PAD, { r: 1.08 }); bracer(s, sd); hand(s, PAD, { k: 1.12, fat: 1.25 }); leg(s, PAD, { r: 0.95, from: 0.1 }); boot(s);
    pauldron(s, FROST.steel, { trim: FROST.silver, size: sd > 0 ? 1.22 : 0.95, layers: sd > 0 ? 3 : 2, flare: 0.3 });
  });
  const cf = cape(s, cn, CAPE, { ...cs, wear: 0.2, folds: 1.5, nu: 11, nv: 6, wrap: 0.16, hem: FROST.rime });
  icicles(s, FROST.ice, (t) => { const q = cf.fn(t, 0.86); return [q[0], q[1], q[2] - 0.01]; }, 9, 0.24, 0.028, (t: number): Skin => { const f = cf.skin as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; return () => f(0, 0, 0, t, 0.95); }, [0, -0.98, -0.2], 2);
  // Der Umhang ist zur Eisplatte gefroren, ein Sprung läuft quer hindurch
  for (const l of [[[0.12, 0.42], [0.3, 0.5], [0.42, 0.44], [0.6, 0.58], [0.72, 0.54], [0.93, 0.7]], [[0.42, 0.44], [0.5, 0.28], [0.44, 0.12]], [[0.6, 0.58], [0.56, 0.74], [0.66, 0.9]]] as [number, number][][]) s.crack(cf.fn, l, 0.016, FROST.ice, { skin: cf.skin, side: 1, lift: 0.032 });
  collar(s, sh); helm(s); crossbow(s, rig.at('x_bolt'));
  // Schnee auf der linken Schulter
  s.loft([{ p: [0.23, sh + 0.115, -0.01], r: [0.12, 0.13], f: (a) => 1 + 0.12 * Math.sin(a * 3) }, { p: [0.23, sh + 0.185, -0.015], r: [0.085, 0.095] }, { p: [0.225, sh + 0.21, -0.015], r: 0.02 }], FROST.snow, { skin: ['shL', 'chest'], seg: 8, flat: true, crease: 70 });
  const iS = rig.id('x_string'), iB = rig.id('x_bolt'), iW = rig.id('wpnR'), iL = rig.id('wpnL'), ax = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), turn = new THREE.Matrix4();
  return {
    key: 'crown_archer', geometry: s.finish(), rig, style: 'bow', height: 2.0, size: 1, bound: 1.9, dissolve: '#a9d8f0', tip: [0, 0, TIP], opts: { grip2: 0.3, wide: 0.03, reach: TIP }, gait: { swing: 0.15, swingR: 0.15, bob: 0.9, sway: 0.7, lean: 0.8 }, wind: 0.5,
    stance: { hip: [0, -0.05, 0], hipR: [0.01, -0.3, 0], spine: [0.05, 0.1, 0.02], chest: [0.04, 0.16, 0], head: [-0.24, 0.04, 0.03], R: [-0.24, -0.62, 0.36], dR: [0.5, 0.1, 0.86], L: [0.2, -0.5, 0.6], two: 1, fR: [-0.05, 0, -0.18], fL: [0.04, 0, 0.16] },
    clips: { bow: { k: shoot, o: { strike: true, heft: 0.35, blend: 0.18 } }, attack1: { k: shoot, o: { strike: true, heft: 0.35, blend: 0.18 } }, thrust: butt },
    // Sehne liegt gespannt auf der Nuss, schnellt beim Schuss vor und folgt beim Spannen dem Haken der linken Hand
    extra: (c) => {
      // Der Bogen liegt waagerecht: Schaft um den Lauf drehen, bis die Nuss nach oben zeigt
      const S = c.S, q = S.q[iW]!; ax.set(0, 0, 1).applyQuaternion(q); up.set(0, 1, 0).addScaledVector(ax, -ax.y); if (up.lengthSq() > 0.02) { up.normalize(); side.crossVectors(up, ax); q.setFromRotationMatrix(turn.makeBasis(side, up, ax)); S.follow(iS); S.follow(iB); }
      const shot = c.clip === 'bow' || c.clip === 'attack1', u = c.u; let k = 1, bolt = true;
      if (shot && u >= 1.05 && u < 2.62) { bolt = false; k = 0; if (u > SPAN[0] && u <= SPAN[1]) k = Math.min(1, Math.max(0, (SLACK - d.copy(S.p[iL]!).sub(S.p[iW]!).dot(ax)) / PULL)) * Math.min(1, (u - SPAN[0]) / 0.1); else if (u > SPAN[1]) k = 1; else if (u < 1.3) k = -0.16 * Math.sin((u - 1.05) * 60) * (1.3 - u) * 4; }
      S.p[iS]!.addScaledVector(ax, -PULL * k); S.s[iB] = bolt ? 1 : 0.001;
    },
  };
}
/** Clipzeit, in der die linke Hand die Sehne führt */ export const SPAN = [1.98, 2.42] as const;
const DOWN = 0.95, UP = 0.42;
/** Anlegen, ruhig zielen, Rückstoß; danach Nase in den Schnee, Fuß in den Bügel und die Sehne mit dem ganzen Rücken auf die Nuss ziehen */
export const shoot: Key[] = [
  { u: 0.4, hip: [0, -0.07, -0.02], hipR: [0, -0.5, 0], spine: [0.04, 0.16, 0], chest: [0.02, 0.26, 0], head: [0, 0.1, 0], R: [-0.2, -0.1, 0.44], dR: [0.12, 0.06, 1], two: 1, fR: [-0.06, 0, -0.26, 0.1, -0.35], fL: [0.05, 0.02, 0.22] },
  { u: 0.86, hip: [0, -0.1, 0.02], hipR: [0.03, -0.52, 0], spine: [0.08, 0.16, 0.02], chest: [0.07, 0.28, 0.02], head: [0.0, 0.1, -0.2], R: [-0.17, 0.02, 0.44], dR: [0.1, -0.03, 1], two: 1, fR: [-0.06, 0, -0.28, 0.15, -0.4], fL: [0.05, 0, 0.26] },
  { u: 1.05, hip: [0, -0.1, 0.02], hipR: [0.03, -0.52, 0], spine: [0.08, 0.16, 0.02], chest: [0.07, 0.28, 0.02], head: [0.0, 0.1, -0.2], R: [-0.17, 0.02, 0.45], dR: [0.1, -0.03, 1] },
  { u: 1.15, hip: [0, -0.1, -0.08], hipR: [-0.04, -0.58, 0], spine: [-0.06, 0.1, 0], chest: [-0.12, 0.2, 0], head: [0.1, 0.16, -0.1], R: [-0.2, 0.08, 0.3], dR: [0.08, 0.34, 0.94], two: 1 },
  { u: 1.42, hip: [0, -0.09, -0.03], hipR: [0, -0.46, 0], spine: [0.04, 0.12, 0], chest: [0.02, 0.2, 0], head: [-0.02, 0.1, 0], R: [-0.2, -0.16, 0.42], dR: [0.12, 0.02, 1], two: 1, fR: [-0.06, 0, -0.28, 0.15, -0.4], fL: [0.05, 0, 0.26] },
  { u: 1.76, hip: [0, -0.16, -0.12], hipR: [0.26, -0.1, 0], spine: [0.3, 0, 0], chest: [0.24, 0.04, 0], head: [0.1, 0, 0], R: lean(0.8, 0.12, -0.62, 0.62), dR: lean(0.8, 0.04, -0.9, 0.42), two: 0.4, L: lean(0.8, -0.1, -0.8, 0.7), fR: [0.06, 0.2, 0.2, -0.1], fL: [0.06, 0, -0.12] },
  { u: 2.0, hip: [0, -0.24, -0.14], hipR: [0.32, -0.06, 0], spine: [0.36, 0, 0], chest: [0.27, 0.04, 0], head: [0.06, 0, 0], R: lean(DOWN, 0.24, -0.55, 0.66), dR: lean(DOWN, 0.02, -0.92, 0.36), two: 0, L: lean(DOWN, -0.36, -0.92, 0.74), fR: [0.12, 0.05, 0.36, -0.1], fL: [0.06, 0, -0.14] },
  { u: 2.38, hip: [0, -0.06, -0.14], hipR: [0.06, -0.06, 0], spine: [0.16, 0, 0], chest: [0.2, 0.02, 0], head: [0.14, 0, 0], R: lean(UP, 0.24, -0.68, 0.56), dR: lean(UP, 0.02, -0.92, 0.36), two: 0, L: lean(UP, -0.36, -0.76, 0.6), fR: [0.12, 0.05, 0.34, -0.1], fL: [0.06, 0, -0.14] },
  { u: 2.62, hip: [0, -0.08, -0.04], hipR: [0.06, -0.2, 0], spine: [0.1, 0.05, 0], chest: [0.1, 0.1, 0], R: [-0.24, -0.6, 0.46], dR: [0.3, -0.3, 0.9], two: 0.7, fR: [0, 0.08, 0.06] },
];
/** Kolbenstoß: die Armbrust kippt über die Schulter, der Kolben fährt mit der ganzen Körperdrehung nach vorn */
const butt = strike({ two: 1, load: [[-0.4, -0.46, 0.16], [0.3, 0.72, 0.62]], via: [[-0.3, -0.24, 0.52], [0.2, 0.98, 0.1]], hit: [[-0.02, -0.06, 0.8], [0.2, 0.66, -0.72]], end: [[0.24, 0.02, 0.78], [0.42, 0.5, -0.75]], twist: 1.1, pitch: 0.12, lead: 'R', drive: 1.35, sink: 0.05, heft: 0.6 });

/** Burgzeichen auf der Brust: drei silberne Zinken über einem Balken */
function emblem(s: Sculpt, Y: (t: number) => number) {
  const fn = (u: number, v: number): V3 => { const a = lerp(-0.75, 0.75, u), t = lerp(0.9, 0.36, v); return [Math.sin(a) * 0.2, Y(t), Math.cos(a) * (0.14 + 0.036 * bump(t, 0.68, 0.24))]; }, o = { skin: T, from: [0, Y(0.6), 0] as V3, lift: 0.012 };
  s.crack(fn, [[0.24, 0.62], [0.5, 0.65], [0.76, 0.62]], 0.017, FROST.silver, { ...o, even: true });
  for (const [u, h] of [[0.27, 0.36], [0.5, 0.2], [0.73, 0.4]] as const) s.crack(fn, [[u, 0.6], [u, (0.6 + h) / 2], [u, h]], 0.03, FROST.silver, o);
}
function bracer(s: Sculpt, sd: 1 | -1) {
  const L = s.rig.body.armL, k = sd > 0 ? 1.12 : 1; foreFrame(s, () => {
    s.plate((u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.072, 0.05, v) * k * (1 + 0.5 * Math.max(0, 0.16 - v)); return [Math.cos(a) * r, 0.02 - v * L * 0.95 + 0.03 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.06]; }, FROST.steel, { skin: 'foreL', trimPaint: FROST.silver, nu: 6, nv: 2, trim: 0.11, from: [0, -L * 0.5, 0], thick: 0.012, ridge: (u) => 0.012 * bump(u, 0.5, 0.09) });
    if (sd > 0) { s.tube([[0.03, -L - 0.02, 0.02], [0.02, -L - 0.12, 0.03], [-0.03, -L - 0.17, 0.02], [-0.08, -L - 0.13, 0.01]], (t) => 0.014 * (1 - 0.4 * t), FROST.silver, { skin: 'handL', seg: 5, steps: 5, noOcc: true }); // Spannhaken
      icicles(s, FROST.ice, (t) => [-0.05, -0.06 - t * 0.18, 0.0], 3, 0.11, 0.017, 'foreL', [-0.7, -0.7, 0], 1); }
  });
}
/** Schienbein und Fuß aus Stahl, Spitze verreift */
function boot(s: Sculpt) {
  const k = s.rig.at('shinL'), f = s.rig.at('footL');
  s.plate((u, v) => { const a = lerp(-2.1, 2.1, u), r = lerp(0.075, 0.052, v) * (1 + 0.2 * bump(v, 0, 0.12)); return [k[0] + Math.sin(a) * r, k[1] + 0.06 - v * 0.42 - 0.04 * Math.abs(a) * (1 - v), -0.006 + Math.cos(a) * r * 1.15]; }, FROST.steel, { skin: 'shinL', trimPaint: FROST.silver, nu: 6, nv: 3, trim: 0.1, from: [k[0], k[1] - 0.2, 0], thick: 0.012, ridge: (u) => 0.018 * bump(u, 0.5, 0.09) });
  s.loft([{ p: [f[0], f[1] + 0.09, -0.004], r: [0.054, 0.062] }, { p: [f[0], f[1], 0.0], r: [0.058, 0.074] }, { p: [f[0], 0.05, 0.045], r: [0.062, 0.12] }, { p: [f[0] + 0.004, 0.02, 0.07], r: [0.066, 0.158], n: 2.5 }, { p: [f[0] + 0.004, 0, 0.07], r: [0.062, 0.15], n: 2.5 }], FROST.steel, { skin: ['shinL', 'footL', 'toeL'], seg: 8, flat: true, crease: 40, hatch: 1.3 });
}
/** Halsberge und hoher, steif gefrorener Kragenrand des Umhangs */
function collar(s: Sculpt, sh: number) {
  const n = s.rig.at('neck');
  s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.09, 0.17, v ** 0.8); return [Math.sin(a) * r * 1.1, n[1] + 0.05 - v * 0.11 - 0.02 * v * Math.cos(a), n[2] + Math.cos(a) * r * 0.92]; }, FROST.steel, { skin: ['chest', 'neck'], trimPaint: FROST.silver, nu: 10, nv: 1, trim: 0.18, closedU: true, from: [0, n[1] - 0.05, n[2]], thick: 0.012 });
  s.cloth((u, v) => { const a = lerp(1.15, 2 * PI - 1.35, u), r = 0.175 + 0.075 * v + 0.012 * Math.sin(a * 7); return [Math.sin(a) * r * 1.12, sh + 0.04 + v * (0.16 + 0.05 * Math.sin(a * 5 + 1)), Math.cos(a) * r * 0.95 - 0.02]; }, CAPE, { skin: ['chest'], nu: 10, nv: 2, from: [0, sh + 0.1, 0], thick: 0.022, hem: FROST.rime, hemW: 0.2, hatch: 0.1 });
}
/** Helm: Stahlglocke mit Nackenschirm, davor ein Visier aus Knochen mit schmalem Schlitz; ringsum gewachsene Eiszacken, rechts hinten abgebrochen */
function helm(s: Sculpt) {
  const h = s.rig.body.head, c = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * h, c[1] + y * h, c[2] + z * h], sk = 'head', from = P(0, 0.45, 0);
  s.loft([{ p: P(0, 0.02, -0.02), r: [0.42 * h, 0.44 * h] }, { p: P(0, 0.42, -0.01), r: [0.47 * h, 0.52 * h] }, { p: P(0, 0.72, -0.02), r: [0.46 * h, 0.52 * h] }, { p: P(0, 0.98, -0.03), r: [0.36 * h, 0.41 * h] }, { p: P(0, 1.14, -0.04), r: [0.17 * h, 0.2 * h] }, { p: P(0, 1.18, -0.04), r: 0.02 * h }], FROST.steel, { skin: sk, seg: 12, flat: true, crease: 40, caps: 'start', hatch: 1.3 });
  s.plate((u, v) => { const a = lerp(1.5, 2 * PI - 1.5, u), r = 0.5 + 0.17 * v * v; return P(Math.sin(a) * r * 0.94, 0.26 - 0.44 * v, Math.cos(a) * r * 1.04); }, FROST.steel, { skin: sk, trimPaint: FROST.silver, nu: 7, nv: 2, trim: 0.12, from, thick: 0.012, inner: true });
  // Visier: spitz vorgezogen, oben Brauenkante, unten Atemschlitze
  const f = (u: number, v: number): V3 => { const a = lerp(-1.2, 1.2, u), x = Math.abs(a), t = 1 - v, keel = bump(a, 0, 0.32), k = 1.04 + 0.2 * keel * (0.45 + 0.55 * Math.sin(Math.min(1, 1.15 - t) * PI * 0.8)) + 0.05 * bump(t, 0.82, 0.12); return P(Math.sin(a) * 0.5 * k * (0.86 + 0.14 * t), lerp(-0.16 - 0.1 * keel, 0.8 - 0.05 * x, t), Math.cos(a) * 0.54 * k); };
  s.plate(f, FROST.mask, { skin: sk, trimPaint: FROST.silver, nu: 8, nv: 6, trim: 0.055, from, thick: 0.018, crease: 38, hatch: 0.1 });
  s.both((sd) => {
    const slit = [0.55, 0.66, 0.78, 0.88].map((u, i): V3 => { const q = f(u, 0.36 - i * 0.022); return [q[0] * 1.03, q[1], q[2] + 0.018]; }); s.tube(slit, (t) => 0.024 * Math.sin((0.16 + t * 0.72) * PI), DARK, { skin: sk, seg: 5, steps: 5, noOcc: true, line: false });
    s.gem([slit[1]![0], slit[1]![1], slit[1]![2] + 0.016], 0.014 * (sd > 0 ? 1 : 0.8), 0.024, FROST.glow, { skin: sk, seg: 5, noOcc: true, waist: 0.3, rot: [0, 0.5, 1.4] });
    for (let i = 0; i < 2; i++) rift(s, f, [[0.62 + i * 0.09, 0.62], [0.61 + i * 0.09, 0.74], [0.6 + i * 0.08, 0.86]], 0.009, null, { skin: sk, from, lift: 0.024 });
  });
  s.loft([0.7, 0.72, 0.84, 0.86].map((y, i) => ({ p: P(0, y, -0.01), r: [(i % 3 ? 0.53 : 0.48) * h, (i % 3 ? 0.585 : 0.53) * h] as [number, number] })), FROST.silver, { skin: sk, seg: 12, flat: true, crease: 30, hatch: 1.4 });
  const N = 9; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI + 0.12, stub = i === 5, front = Math.max(0, Math.cos(a)), l = stub ? 0.22 : 0.72 - 0.2 * front + 0.22 * Math.sin(i * 2.6), x = Math.sin(a), z = Math.cos(a); shard(s, i % 3 === 1 ? FROST.ice : CROWN, P(x * 0.5, 0.74, z * 0.55 - 0.01), P(x * (0.6 + 0.16 * l), 0.86 + l, z * (0.64 + 0.16 * l) - 0.06), 0.06 * (1 + 0.25 * front), sk, { seg: 5, flat: 0.8, root: 0.9, at: 0.22 }); }
  icicles(s, FROST.ice, (t) => f(lerp(0.22, 0.78, t), 0.97), 5, 0.1, 0.016, sk, [0, -1, 0.05], 0.8);
}
/** Armbrust im Waffenrahmen: +Y Lauf, −X oben, Z quer. Stahlbogen mit Eiskruste, Bügel vorn, darunter der Dorn */
function crossbow(s: Sculpt, bolt: V3) {
  grip(s, 'R', '#54688e', { size: 1.3, wrist: 0.067 });
  grip(s, 'L', '#54688e', { size: 1.3, wrist: 0.067 });
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const;
    s.loft([[-0.36, 0.05, 0.022, 0.03], [-0.3, 0.056, 0.026, 0.026], [-0.16, 0.03, 0.024, 0.01], [0.0, 0.032, 0.026, 0], [0.1, 0.044, 0.034, -0.006], [0.36, 0.036, 0.03, -0.008], [0.56, 0.034, 0.028, -0.01], [0.58, 0.02, 0.018, -0.01]].map(([y, x, z, dx]) => ({ p: [dx!, y!, 0] as V3, r: [x!, z!] as [number, number], n: 4 })), WOOD, { ...o, seg: 8, flat: true, caps: true, crease: 30, hatch: 0.1 });
    for (const [y, r] of [[NUT + 0.03, 0.05], [0.47, 0.046]] as const) s.loft([-0.024, -0.02, 0.02, 0.024].map((d, i) => ({ p: [-0.006, y + d, 0] as V3, r: [(i % 3 ? r : r * 0.8), (i % 3 ? r * 0.86 : r * 0.7)] as [number, number], n: 4 })), FROST.silver, { ...o, seg: 8, flat: true, crease: 30 });
    s.tube([[0.03, 0.05, 0], [0.09, 0.02, 0], [0.1, -0.09, 0]], 0.009, FROST.steel, { ...o, seg: 4, steps: 4 }); // Abzug
    // Bogen: je Seite ein breites Blatt, nach hinten gezogen, Enden aufgebogen; rechts mit dicker Eiskruste
    const limb = (t: number, sg: number): V3 => [TOP + 0.02 - 0.03 * t * t, 0.53 + 0.05 * Math.sin(t * PI) - 0.17 * t * t, sg * (0.02 + 0.56 * t)];
    for (const sg of [1, -1]) {
      s.tube([0, 0.25, 0.5, 0.75, 0.92].map((t) => limb(t, sg)), (t) => 0.036 - 0.018 * t, FROST.steel, { ...o, seg: 6, steps: 6, flat: 0.62 }); const e = limb(0.92, sg); s.horn([e, [e[0] - 0.01, e[1] - 0.01, e[2] + sg * 0.05], [e[0] - 0.02, e[1] + 0.07, e[2] + sg * 0.075]], 0.022, FROST.silver, { ...o, seg: 5, steps: 3 });
      s.tube([e, [TOP, SLACK, 0]], 0.0065, CORD, { skin: (_x, _y, _z, _u, v) => [k, 1 - v, 'x_string', v], seg: 3, steps: 1, noOcc: true, caps: false });
      for (const [t, l, p] of (sg > 0 ? [[0.3, 0.12, FROST.ice], [0.55, 0.16, FROST.deep], [0.8, 0.1, FROST.ice]] : [[0.6, 0.12, FROST.ice]]) as [number, number, Paint][]) { const q = limb(t, sg); shard(s, p, [q[0], q[1] - 0.02, q[2]], [q[0] - 0.02, q[1] + l, q[2] + sg * l * 0.55], 0.034, k, { noOcc: true }); }
    }
    s.tube([[-0.01, 0.57, 0.035], [-0.01, 0.64, 0.075], [-0.01, FOOT, 0.05], [-0.01, FOOT, -0.05], [-0.01, 0.64, -0.075], [-0.01, 0.57, -0.035]], 0.012, FROST.silver, { ...o, seg: 5, steps: 9 });
    shard(s, FROST.ice, [0.035, 0.4, 0], [0.025, TIP, 0], 0.036, k, { noOcc: true, flat: 0.7, at: 0.35 });
  });
  // Bolzen: Ursprung an der Nuss, Spitze in +Z des Knochens
  s.at(bolt, [0, 0, 0], 1, () => { const o = { skin: 'x_bolt', noOcc: true } as const; s.tube([[0, 0.006, 0], [0, 0.006, 0.46]], 0.012, WOOD, { ...o, seg: 5, steps: 1 }); s.at([0, 0.006, 0.52], [PI / 2, 0, 0], 1, () => s.gem([0, 0, 0], 0.028, 0.08, FROST.glow, { ...o, seg: 4 })); for (const r of [1.57, -1.57, 0]) s.at([0, 0.006, 0.02], [0, 0, r], 1, () => s.loft([{ p: [0, 0.018, 0], r: [0.004, 0.02] }, { p: [0, 0.018, 0.1], r: [0.004, 0.02] }, { p: [0, 0.01, 0.15], r: [0.003, 0.004] }], FROST.silver, { ...o, seg: 4, caps: true })); });
}
