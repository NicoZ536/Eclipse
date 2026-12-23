/** Leute aus dem Grenzland, die in Aufträgen befreit werden: drei einfache Arbeiter in Hemd, Hose und Stiefeln, jeder mit eigener Farbe, Haar und Kopfbedeckung. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, boot, cloth, fist, hairCap, leather, torso } from '../parts/body';
import { belt, cowl, hood, strap } from '../parts/gear';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import type { Trade } from '../../../data/chapters/folk';
import type { Builder } from './index';
import { armBand, band, beard, box, bronze, hat, hoop, lathe, poised, sleeve, trouser, trunk, wrap } from './npcs_parts';

interface Folk { shirt: [string, string]; vest?: [string, string]; pants: [string, string]; hair: [string, string]; tone: [string, string]; wide: number; belly: number; age: number; beard: number; top: 'cap' | 'straw' | 'bare' | 'hood' | 'beret'; cap: [string, string]; /** Schürze vorn */ apron?: [string, string]; /** Umhang bis zu den Waden */ cloak?: [string, string]; /** Umhängetasche an der Hüfte */ bag?: [string, string]; /** Halstuch */ scarf?: [string, string]; /** Laute auf dem Rücken */ lute?: boolean; /** Seilrolle über der Schulter */ rope?: boolean }
const FOLK: Folk[] = [
  { shirt: ['#a4493c', '#6f2f2a'], pants: ['#4f4c55', '#35333c'], hair: ['#6b4a30', '#a07a50'], tone: ['#c99a78', '#8a5f4a'], wide: 1.1, belly: 0.3, age: 0.5, beard: 0.17, top: 'cap', cap: ['#3f5a50', '#2b3f3a'] },
  { shirt: ['#cbbf9f', '#998c6e'], vest: ['#6a5138', '#463626'], pants: ['#5d503f', '#40372c'], hair: ['#c9c2b2', '#8f887a'], tone: ['#d2a98c', '#94705c'], wide: 1, belly: 0.6, age: 0.95, beard: 0.1, top: 'straw', cap: ['#c2a468', '#8d7443'] },
  { shirt: ['#5f7a86', '#40555f'], vest: ['#7a4e2f', '#523420'], pants: ['#48433c', '#302d29'], hair: ['#8a3f22', '#c06a3a'], tone: ['#d8b096', '#9c7460'], wide: 0.9, belly: 0, age: 0.1, beard: 0, top: 'bare', cap: ['#8a3f22', '#c06a3a'] },
  // Joren, Maeras toter Bruder: fahle Haut, verblichene Kleidung, der rote Schal ist das einzige Kräftige
  { shirt: ['#7d8688', '#565f62'], pants: ['#4a4a4c', '#323234'], hair: ['#4c4038', '#6e6056'], tone: ['#9fb0aa', '#66766f'], wide: 0.92, belly: 0, age: 0.35, beard: 0.06, top: 'bare', cap: ['#4c4038', '#6e6056'] },
];
const JOREN = 3;
/** Kleidung je Gewerbe. Jeder der drei behält Gesicht, Haar und Körperbau; wo drei Fassungen stehen, trägt jeder seine eigene. */
const TRADE: Record<Trade, Partial<Folk>[]> = {
  scout: [{ shirt: ['#5f6b46', '#3f4a30'], pants: ['#4d4436', '#332d24'], cloak: ['#4b5a3c', '#313d29'], top: 'hood', cap: ['#4b5a3c', '#313d29'], vest: undefined }],
  trader: [{ shirt: ['#d8c9a4', '#a4956f'], vest: ['#7d3440', '#54232c'], bag: ['#8a6238', '#5e4226'], top: 'beret', cap: ['#7d3440', '#54232c'] }, { shirt: ['#cbbf9f', '#998c6e'], vest: ['#3f5f74', '#2b4252'], bag: ['#8a6238', '#5e4226'] }, { shirt: ['#c98f3c', '#91652a'], vest: ['#4a4652', '#322f39'], bag: ['#6a4a30', '#48321f'], top: 'cap', cap: ['#4a4652', '#322f39'] }],
  mason: [{ shirt: ['#b9b0a0', '#857d70'], apron: ['#8f6f4c', '#644d34'], vest: undefined, scarf: ['#a4493c', '#6f2f2a'] }, { shirt: ['#a9a294', '#7b7569'], apron: ['#8a7a5c', '#665a44'], vest: undefined }, { shirt: ['#c0b49c', '#8b816d'], apron: ['#7d5f42', '#56412d'], vest: undefined, top: 'cap', cap: ['#8a7a5c', '#665a44'] }],
  fisher: [{ shirt: ['#4f7480', '#36525c'], pants: ['#6b6a5c', '#4a4a40'], rope: true, scarf: ['#c98f3c', '#91652a'], vest: undefined }, { shirt: ['#7f97a0', '#586b73'], pants: ['#59615c', '#3e4440'], rope: true, vest: undefined }, { shirt: ['#c2bba6', '#8c8674'], pants: ['#3f5560', '#2b3b44'], rope: true, scarf: ['#a4493c', '#6f2f2a'], vest: undefined, top: 'cap', cap: ['#3f5560', '#2b3b44'] }],
  pilgrim: [{ shirt: ['#a89a80', '#786d59'], cloak: ['#7a6a54', '#54493a'], top: 'hood', cap: ['#7a6a54', '#54493a'], vest: undefined, scarf: ['#d8cfb4', '#a39a80'] }],
  painter: [{ shirt: ['#ded6c0', '#a8a08a'], apron: ['#c9bfa4', '#948a72'], bag: ['#6a4a30', '#48321f'], top: 'beret', cap: ['#8f3f4a', '#612a33'], vest: undefined }, { shirt: ['#d6cdb6', '#a19881'], apron: ['#b9ae92', '#887e67'], top: 'beret', cap: ['#3f6a5c', '#2b493f'], vest: undefined }, { shirt: ['#e0d9c6', '#aaa28e'], apron: ['#c4b898', '#918669'], top: 'beret', cap: ['#46608a', '#304361'], vest: undefined, scarf: ['#c98f3c', '#91652a'] }],
  courier: [{ shirt: ['#46608a', '#304361'], bag: ['#a4703c', '#744e29'], scarf: ['#d8b060', '#a07f40'], top: 'cap', cap: ['#46608a', '#304361'], vest: ['#d8cfb4', '#a39a80'] }],
  smith: [{ shirt: ['#7a6f68', '#544c47'], apron: ['#4e3a2c', '#35271e'], vest: undefined, top: 'bare', scarf: ['#a4493c', '#6f2f2a'] }, { shirt: ['#8a8074', '#5f5850'], apron: ['#5a4230', '#3d2d21'], vest: undefined, top: 'cap', cap: ['#4e3a2c', '#35271e'] }, { shirt: ['#6a5f66', '#494147'], apron: ['#46362c', '#30251e'], vest: undefined }],
  minstrel: [{ shirt: ['#c9a050', '#94733a'], vest: ['#7d3440', '#54232c'], lute: true, top: 'beret', cap: ['#7d3440', '#54232c'], scarf: ['#e0d9c6', '#aaa28e'] }, { shirt: ['#5f8a78', '#416153'], vest: ['#c98f3c', '#91652a'], lute: true, top: 'beret', cap: ['#c98f3c', '#91652a'] }, { shirt: ['#7a5a8a', '#543e61'], vest: ['#d8c9a4', '#a4956f'], lute: true, top: 'beret', cap: ['#7a5a8a', '#543e61'] }],
};
const folk = (n: number, trade?: Trade): Builder => (_l, detail) => {
  const o: Folk = { ...FOLK[n]!, ...(trade ? TRADE[trade][n % TRADE[trade].length] : {}) }, rig = bipedRig(body({ shW: 0.2 * o.wide, hipW: 0.108 * o.wide, spine: 0.13, chest: 0.165, neckH: 0.21, neck: 0.075, head: 0.245, armU: 0.275, armL: 0.26, legU: 0.41, legL: 0.4 })), h = rig.body.hipH;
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
  if (o.apron) { const a = cloth(...o.apron, { noise: 0.3 }); wrap(s, a, core, { t0: -0.52, t1: 0.74, az: [-0.78, 0.78], grow: 0.06, flare: 0.05, edge: dark, edgeW: 0.05, nu: 8, nv: 7, skin: 'hips' }); }
  if (o.cloak) { const c = cloth(...o.cloak, { noise: 0.3 }); wrap(s, c, core, { t0: -1.05, t1: 1.03, az: [0.75, 2 * Math.PI - 0.75], grow: 0.085, flare: 0.16, edge: dark, edgeW: 0.04, nu: 16, nv: 8, skin: ['chest', 'hips'], folds: 0.02, foldN: 7 }); }
  if (o.bag) { const b = leather(...o.bag); strap(s, b, [0.11, rig.at('neck')[1] - 0.05, 0.07], [-0.15, h + 0.02, 0.1], { w: 0.022, bulge: 0.1 }); strap(s, b, [0.11, rig.at('neck')[1] - 0.05, -0.05], [-0.17, h + 0.02, -0.06], { w: 0.022, bulge: 0.08 }); box(s, [-0.225 * o.wide, h - 0.06, 0.03], [0.055, 0.1, 0.12], b, 'hips', { rot: [0, 0, -0.12] }); box(s, [-0.265 * o.wide, h - 0.02, 0.03], [0.026, 0.055, 0.125], cloth('#3a2a1e', '#271c14'), 'hips', { rot: [0, 0, -0.12] }); }
  if (o.rope) for (const k of [0, 1, 2]) hoop(s, [0.005 * k, h + 0.3, 0.005 * k], [0.215 + k * 0.012, 0.3 + k * 0.01], 0.014, cloth('#c9b483', '#94825a'), 'chest', { rot: [0.12, 1.571 + 0.12 * k, 0.72], n: 14, seg: 5 });
  if (o.lute) s.at([0.03, h + 0.3, -0.21], [0.1, 0, 0.62], 1, () => { const w = leather('#a8703a', '#744a26'), top = cloth('#d8b878', '#a88a54'); s.loft([[-0.2, 0.03], [-0.17, 0.11], [-0.07, 0.155], [0.05, 0.12], [0.14, 0.05], [0.19, 0.022]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.55] as [number, number] })), w, { skin: 'chest', seg: 10, caps: true }); box(s, [0, 0.33, 0], [0.02, 0.17, 0.014], leather('#4a3a2e', '#2f2620'), 'chest'); box(s, [0, 0.52, -0.02], [0.034, 0.05, 0.016], w, 'chest', { rot: [-0.4, 0, 0] }); lathe(s, [0, -0.06, -0.075], [[0.045, 0], [0.04, 0.012]], top, 'chest', { rot: [-1.571, 0, 0], seg: 10 }); });
  cowl(s, o.scarf ? cloth(...o.scarf) : o.cloak ? cloth(...o.cloak) : n === 0 ? cloth('#c9a050', '#94733a') : n === JOREN ? cloth('#b3261e', '#7a1712') : shirt, { w: 0.72, drop: n === JOREN ? 0.26 : 0.1, h: n === JOREN ? 0.09 : 0.045 });
  // Jorens Schal: dick um die Schultern gelegt, ein Ende hängt vorn bis zum Gürtel
  if (n === JOREN) { const wool = cloth('#b3261e', '#7a1712', { noise: 0.3 }); wrap(s, wool, core, { t0: 0.84, t1: 1.03, az: [0.02, 2 * Math.PI - 0.02], grow: 0.055, nu: 16, nv: 3 }); wrap(s, wool, core, { t0: 0.12, t1: 0.96, az: [0.12, 0.62], grow: 0.05, nu: 4, nv: 6 }); }
  visage(s, face); const fs = shapeOf(face); if (o.beard) beard(s, hair, fs, { len: o.beard, n: 8, rows: 2, r: 0.034, moustache: 1.05, wide: 1.05 });
  if (o.top === 'hood') hood(s, cloth(...o.cap, { noise: 0.3 }), { lining: dark, r: 1.06, peak: 0.5, brim: 0.5, face: null });
  else hairCap(s, hair, { r: o.top === 'bare' ? 1.1 : 1.03, front: o.top === 'bare' ? 0.02 : -0.06, back: 0.6 });
  if (o.top === 'cap') hat(s, cloth(...o.cap, { noise: 0.3 }), { r: 0.112, y: 0.66, rot: [-0.12, 0, 0.05], nu: 16, brim: () => [0.128, 0.03], crown: [{ p: [0, -0.01, 0], r: [0.114, 0.12] }, { p: [0, 0.06, -0.004], r: [0.108, 0.114] }, { p: [0.006, 0.115, -0.014], r: [0.076, 0.082] }, { p: [0.012, 0.142, -0.02], r: [0.034, 0.036] }] });
  if (o.top === 'straw') hat(s, cloth(...o.cap, { noise: 0.34 }), { r: 0.11, y: 0.72, rot: [-0.14, 0, -0.06], nu: 20, band: dark, brim: (a) => [0.25 + 0.012 * Math.sin(a * 5), 0.012 + 0.02 * Math.sin(a * 2)], crown: [{ p: [0, -0.02, 0], r: [0.106, 0.112] }, { p: [0, 0.07, 0], r: [0.094, 0.1] }, { p: [0, 0.095, 0], r: [0.06, 0.064] }] });
  if (o.top === 'beret') hat(s, cloth(...o.cap, { noise: 0.3 }), { r: 0.108, y: 0.7, rot: [-0.16, 0, 0.16], nu: 16, brim: () => [0.118, 0.022], crown: [{ p: [0, -0.01, 0], r: [0.112, 0.118] }, { p: [0.012, 0.035, -0.008], r: [0.158, 0.162] }, { p: [0.026, 0.07, -0.014], r: [0.128, 0.13] }, { p: [0.03, 0.088, -0.016], r: [0.03, 0.03] }] });
  if (o.top === 'bare' && !o.apron) band(s, (u, v) => core(u, v, 0.03), [[0.4, 0.98], [0.1, 0.7], [-0.25, 0.45]], 0.02, dark, ['chest', 'spine'], [0, 1.1, 0]);
  const stance = { hip: [0, -0.02, 0], hipR: [0.02, 0.05 * (n - 1), 0], spine: [0.05, 0, 0], chest: [0.05, 0.04, 0], head: [-0.03, 0.05, 0.02], R: [-0.24, -0.72, 0.1], dR: [-0.05, -0.8, 0.4], L: [0.24, -0.72, 0.1], dL: [0.05, -0.8, 0.4] } as { [k: string]: V3 };
  // Joren sitzt auf einer Stufe, die Unterarme auf den Knien, den Blick am Boden
  if (n === JOREN) Object.assign(stance, { hip: [0, -0.5, -0.16], hipR: [0, 0, 0], spine: [0.3, 0, 0], chest: [0.18, 0.05, 0], head: [0.22, 0.12, 0.05], R: [-0.17, -0.42, 0.34], dR: [0, -0.2, 0.9], L: [0.15, -0.44, 0.36], dL: [0, -0.2, 0.9] });
  return { key: n === JOREN ? 'npc_joren' : `npc_woodcutter${trade ? '_' + trade : ''}${n || ''}`, geometry: s.finish(), rig, style: 'focus', height: 1.84, tip: [0, 0, 0.1], gait: { sway: 1.1, bob: 1.1, swing: 1, swingR: 1 }, opts: { wide: 0.02, toeOut: 0.2 }, ...poised(stance, { R: [-0.12, -0.15, 0.42], dR: [0, 0.7, 0.6], head: [-0.08, 0.05, 0.05] }, 2.4) };
};
export const FREED_FOLK: Record<string, Builder> = { npc_woodcutter: folk(0), npc_woodcutter1: folk(1), npc_woodcutter2: folk(2), npc_joren: folk(JOREN), ...Object.fromEntries((Object.keys(TRADE) as Trade[]).flatMap((t) => [0, 1, 2].map((n) => [`npc_woodcutter_${t}${n || ''}`, folk(n, t)]))) };
