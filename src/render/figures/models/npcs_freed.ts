/** Leute aus dem Grenzland, die in Aufträgen befreit werden: drei einfache Arbeiter in Hemd, Hose und Stiefeln, jeder mit eigener Farbe, Haar und Kopfbedeckung. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, boot, cloth, fist, hairCap, leather, torso } from '../parts/body';
import { belt, cowl, strap } from '../parts/gear';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import type { Builder } from './index';
import { armBand, band, beard, bronze, hat, poised, sleeve, trouser, trunk, wrap } from './npcs_parts';

interface Folk { shirt: [string, string]; vest?: [string, string]; pants: [string, string]; hair: [string, string]; tone: [string, string]; wide: number; belly: number; age: number; beard: number; top: 'cap' | 'straw' | 'bare'; cap: [string, string] }
const FOLK: Folk[] = [
  { shirt: ['#a4493c', '#6f2f2a'], pants: ['#4f4c55', '#35333c'], hair: ['#6b4a30', '#a07a50'], tone: ['#c99a78', '#8a5f4a'], wide: 1.1, belly: 0.3, age: 0.5, beard: 0.17, top: 'cap', cap: ['#3f5a50', '#2b3f3a'] },
  { shirt: ['#cbbf9f', '#998c6e'], vest: ['#6a5138', '#463626'], pants: ['#5d503f', '#40372c'], hair: ['#c9c2b2', '#8f887a'], tone: ['#d2a98c', '#94705c'], wide: 1, belly: 0.6, age: 0.95, beard: 0.1, top: 'straw', cap: ['#c2a468', '#8d7443'] },
  { shirt: ['#5f7a86', '#40555f'], vest: ['#7a4e2f', '#523420'], pants: ['#48433c', '#302d29'], hair: ['#8a3f22', '#c06a3a'], tone: ['#d8b096', '#9c7460'], wide: 0.9, belly: 0, age: 0.1, beard: 0, top: 'bare', cap: ['#8a3f22', '#c06a3a'] },
  // Joren, Maeras toter Bruder: fahle Haut, verblichene Kleidung, der rote Schal ist das einzige Kräftige
  { shirt: ['#7d8688', '#565f62'], pants: ['#4a4a4c', '#323234'], hair: ['#4c4038', '#6e6056'], tone: ['#9fb0aa', '#66766f'], wide: 0.92, belly: 0, age: 0.35, beard: 0.06, top: 'bare', cap: ['#4c4038', '#6e6056'] },
];
const JOREN = 3;
const folk = (n: number): Builder => (_l, detail) => {
  const o = FOLK[n]!, rig = bipedRig(body({ shW: 0.2 * o.wide, hipW: 0.108 * o.wide, spine: 0.13, chest: 0.165, neckH: 0.21, neck: 0.075, head: 0.245, armU: 0.275, armL: 0.26, legU: 0.41, legL: 0.4 })), h = rig.body.hipH;
  const s = new Sculpt(rig, detail), form = { chest: 1, waist: 1.05 + o.belly * 0.3, hip: 1.05, depth: 1.05, belly: o.belly }, core = trunk(s, form);
  const face: FaceOpt = { tone: o.tone[0], deep: o.tone[1], iris: '#3a4a3c', jaw: 1 + 0.12 * o.wide * (o.beard ? 1 : 0), cheek: 1.05, age: o.age, gaunt: 0.35, nose: [1.1, 1.1, 0.45], brow: cloth(o.hair[0]), browW: 1.2, browTilt: -0.25, lids: 0.2 };
  const shirt = cloth(...o.shirt), pants = cloth(...o.pants), dark = leather('#4a3a2e', '#2f2620'), hair = cloth(...o.hair, { noise: 0.28 }), patch: Paint = cloth('#8a7a5c', '#665a44');
  torso(s, shirt, form); throat(s, facePaint(face), 1.15);
  s.both(() => {
    trouser(s, pants, { r: 0.96, baggy: 0.12, patch }); boot(s, dark, { sole: leather('#2a211d'), shaft: 0.42, size: 1.08, cuff: leather('#6a5544') });
    arm(s, limbPaint(face), { r: 1.08, muscle: 1.1, from: 0.4 }); sleeve(s, shirt, { to: 0.6, r0: 0.082, r1: 0.076, puff: 0.12 }); armBand(s, shirt, 0.6, 0.084, 0.028); fist(s, limbPaint(face), { size: 1.12 });
  });
  // Hemdschoß unter dem Gürtel, darüber Weste oder Hosenträger
  wrap(s, shirt, core, { t0: -0.26, t1: 0.12, az: [0.2, 2 * Math.PI - 0.2], grow: 0.05, flare: 0.05, nu: 16, nv: 3, skin: 'hips' }); belt(s, dark, { y: h + 0.06, r: [0.158 * o.wide, 0.15 + o.belly * 0.03], h: 0.026, buckle: bronze });
  if (o.vest) { const v = cloth(...o.vest, { noise: 0.26 }); for (const az of [[0.32, Math.PI], [Math.PI, 2 * Math.PI - 0.32]] as [number, number][]) wrap(s, v, core, { t0: 0.04, t1: 1.02, az, grow: 0.022, edge: dark, edgeW: 0.05, nu: 9, nv: 6, hatch: 0.8 }); }
  else for (const g of [1, -1]) { strap(s, dark, [g * 0.085, h + 0.08, 0.15], [g * 0.1, rig.at('neck')[1] - 0.05, 0.1], { w: 0.019, bulge: 0.075 }); strap(s, dark, [g * 0.05, h + 0.08, -0.13], [g * 0.1, rig.at('neck')[1] - 0.05, -0.07], { w: 0.019, bulge: 0.06 }); }
  cowl(s, n === 0 ? cloth('#c9a050', '#94733a') : n === JOREN ? cloth('#b3261e', '#7a1712') : shirt, { w: 0.72, drop: n === JOREN ? 0.26 : 0.1, h: n === JOREN ? 0.09 : 0.045 });
  // Jorens Schal: dick um die Schultern gelegt, ein Ende hängt vorn bis zum Gürtel
  if (n === JOREN) { const wool = cloth('#b3261e', '#7a1712', { noise: 0.3 }); wrap(s, wool, core, { t0: 0.84, t1: 1.03, az: [0.02, 2 * Math.PI - 0.02], grow: 0.055, nu: 16, nv: 3 }); wrap(s, wool, core, { t0: 0.12, t1: 0.96, az: [0.12, 0.62], grow: 0.05, nu: 4, nv: 6 }); }
  visage(s, face); const fs = shapeOf(face); if (o.beard) beard(s, hair, fs, { len: o.beard, n: 8, rows: 2, r: 0.034, moustache: 1.05, wide: 1.05 });
  hairCap(s, hair, { r: o.top === 'bare' ? 1.1 : 1.03, front: o.top === 'bare' ? 0.02 : -0.06, back: 0.6 });
  if (o.top === 'cap') hat(s, cloth(...o.cap, { noise: 0.3 }), { r: 0.112, y: 0.66, rot: [-0.12, 0, 0.05], nu: 16, brim: () => [0.128, 0.03], crown: [{ p: [0, -0.01, 0], r: [0.114, 0.12] }, { p: [0, 0.06, -0.004], r: [0.108, 0.114] }, { p: [0.006, 0.115, -0.014], r: [0.076, 0.082] }, { p: [0.012, 0.142, -0.02], r: [0.034, 0.036] }] });
  if (o.top === 'straw') hat(s, cloth(...o.cap, { noise: 0.34 }), { r: 0.11, y: 0.72, rot: [-0.14, 0, -0.06], nu: 20, band: dark, brim: (a) => [0.25 + 0.012 * Math.sin(a * 5), 0.012 + 0.02 * Math.sin(a * 2)], crown: [{ p: [0, -0.02, 0], r: [0.106, 0.112] }, { p: [0, 0.07, 0], r: [0.094, 0.1] }, { p: [0, 0.095, 0], r: [0.06, 0.064] }] });
  if (o.top === 'bare') band(s, (u, v) => core(u, v, 0.03), [[0.4, 0.98], [0.1, 0.7], [-0.25, 0.45]], 0.02, dark, ['chest', 'spine'], [0, 1.1, 0]);
  const stance = { hip: [0, -0.02, 0], hipR: [0.02, 0.05 * (n - 1), 0], spine: [0.05, 0, 0], chest: [0.05, 0.04, 0], head: [-0.03, 0.05, 0.02], R: [-0.24, -0.72, 0.1], dR: [-0.05, -0.8, 0.4], L: [0.24, -0.72, 0.1], dL: [0.05, -0.8, 0.4] } as { [k: string]: V3 };
  // Joren sitzt auf einer Stufe, die Unterarme auf den Knien, den Blick am Boden
  if (n === JOREN) Object.assign(stance, { hip: [0, -0.5, -0.16], hipR: [0, 0, 0], spine: [0.3, 0, 0], chest: [0.18, 0.05, 0], head: [0.22, 0.12, 0.05], R: [-0.17, -0.42, 0.34], dR: [0, -0.2, 0.9], L: [0.15, -0.44, 0.36], dL: [0, -0.2, 0.9] });
  return { key: n === JOREN ? 'npc_joren' : `npc_woodcutter${n || ''}`, geometry: s.finish(), rig, style: 'focus', height: 1.84, tip: [0, 0, 0.1], gait: { sway: 1.1, bob: 1.1, swing: 1, swingR: 1 }, opts: { wide: 0.02, toeOut: 0.2 }, ...poised(stance, { R: [-0.12, -0.15, 0.42], dR: [0, 0.7, 0.6], head: [-0.08, 0.05, 0.05] }, 2.4) };
};
export const FREED_FOLK: Record<string, Builder> = { npc_woodcutter: folk(0), npc_woodcutter1: folk(1), npc_woodcutter2: folk(2), npc_joren: folk(JOREN) };
