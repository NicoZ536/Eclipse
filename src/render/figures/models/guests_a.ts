/** Gerettete aus den Wäldern: Bertil der Müller mit seiner Tochter Svea, Jorid die Jägerin. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Ring } from '../core/sculpt';
import { arm, boot, cloth, fist, hairCap, leather, strands, torso } from '../parts/body';
import { belt, skirt, skirtChains } from '../parts/gear';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import { livingVisage } from '../parts/livevisage';
import { tempered } from '../parts/character';
import type { Builder } from './index';
import { PI, add, armBand, box, braid, bronze, faceLine, feather, hoop, iron, lathe, lerp, onHead, poised, sleeve, trouser, trunk, wood, wrap } from './npcs_parts';
import { FLOUR, LINEN, SOLE, SOOT, blot, gest, inKid, kidBones, kidLife, kidSculpt, pulse, stay, thaw } from './guests_kit';

/** Müller: kugelrund, von der Mütze bis zum Schuh bestäubt, Mehlsack auf der rechten Schulter. Links lehnt Svea an ihm und hält sich an seiner Schürze. */
const bertil: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.236, hipW: 0.132, spine: 0.15, chest: 0.19, neckH: 0.2, neck: 0.055, head: 0.25, armU: 0.29, armL: 0.27, legU: 0.37, legL: 0.36 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, sh = rig.at('armR');
  const apron = { name: 'apron', y0: h + 0.06, y1: 0.26, r0: [0.29, 0.33] as [number, number], r1: [0.31, 0.35] as [number, number], n: 4, segs: 3, az: [-1.25, 1.25] as [number, number] }, ap = skirtChains(rig, { ...apron, stiff: 0.14 });
  const tail: V3[] = [[0.075, 1.0, -0.075], [0.11, 0.9, -0.1], [0.12, 0.78, -0.115], [0.12, 0.68, -0.12]], girl = kidBones(rig, body({ shW: 0.112, hipW: 0.062, spine: 0.085, chest: 0.11, neckH: 0.15, neck: 0.045, shH: 0.125, head: 0.2, armU: 0.175, armL: 0.16, legU: 0.24, legL: 0.23, ankle: 0.06, foot: 0.105 }), [0.45, 0, 0.13]);
  for (const g of [1, -1]) rig.chain('zopf' + (g > 0 ? 'l' : 'r'), 'k_head', tail.map(([x, y, z]): V3 => [x * g + 0.45, y, z + 0.13]), { hair: true, stiff: 0.05, gravity: 7, drag: 3, pad: 0.05, collide: false });
  rig.bone('x_mehl', 'hips', [-0.1, h + 0.12, 0.42]);
  const s = new Sculpt(rig, detail), form = { chest: 1.2, waist: 2, hip: 1.38, depth: 1.36, belly: 2 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#d3a98a', deep: '#9a715a', warm: '#cf9a80', iris: '#4a5a62', jaw: 1.3, cheek: 1.9, browRidge: 0.8, age: 0.6, nose: [1.35, 1.7, 0.1], brow: cloth('#c9bba0'), browW: 1.5, browTilt: -0.5, smile: 1.3, lids: 0.35, lips: '#b37f6c', lit: 1.4 };
  const shirt = cloth('#7d8894', '#5f6a78', { noise: 0.35 }), white = cloth('#e3dac3', '#c4b899', { noise: 0.3 }), brown = cloth('#75654f', '#594c3c'), lth = leather('#5c4c3d', '#41362c'), felt = cloth('#b9ab90', '#94866c', { noise: 0.4 }), sack = cloth('#d9cba8', '#ab9b78', { noise: 0.35 }), stripe = cloth('#6f8396', '#5a6c80'), hair = cloth('#cdbf9f', '#a89a7c', { noise: 0.3 });
  torso(s, shirt, form); throat(s, facePaint(face), 1.5); s.both(() => { trouser(s, brown, { r: 1.34, baggy: 0.16, to: 0.86 }); boot(s, lth, { sole: SOLE, shaft: 0.34, size: 1.2 }); });
  s.both((g) => { arm(s, limbPaint(face), { r: 1.32, muscle: 1.05, from: 0.3 }); sleeve(s, shirt, { to: 0.5, r0: 0.1, r1: 0.092, puff: 0.14 }); armBand(s, white, 0.5, 0.094, 0.032); fist(s, limbPaint(face, '#dccdb6'), { size: 1.2, open: g > 0 ? 1 : 0 }); armBand(s, FLOUR, 0.9, 0.05, 0.02); });
  // Schürze: Latz über dem Bauch, breite Bahn, Mehl in Wolken darauf
  const bib = wrap(s, white, core, { t0: 0.02, t1: 0.8, az: [-1.05, 1.05], grow: 0.024, edge: LINEN, edgeW: 0.04, nu: 10, nv: 6, hatch: 0.2, folds: 0.4, foldN: 6, rise: (a) => -0.12 * a * a });
  const sk = skirt(s, ap, white, { ...apron, hem: LINEN, wear: 0.05, folds: 0.7, foldN: 4, nu: 14, nv: 6, bulge: 0.05 }), ck = ['hips', 'spine', 'chest'], mid: V3 = [0, h, 0];
  blot(s, bib, [0.4, 0.42], [0.22, 0.15], FLOUR, ck, mid); blot(s, bib, [0.72, 0.66], [0.1, 0.12], FLOUR, ck, mid); blot(s, sk.fn, [0.36, 0.3], [0.15, 0.17], FLOUR, sk.skin, mid, 0.012); blot(s, sk.fn, [0.68, 0.55], [0.11, 0.13], FLOUR, sk.skin, mid, 0.012);
  belt(s, lth, { y: h + 0.075, r: [0.298, 0.336], h: 0.026 }); for (const g of [1, -1]) s.tube([core(g * 0.75, 0.74, 0.035), core(g * 0.62, 0.95, 0.045), core(g * 1.5, 1.1, 0.045), core(g * 2.8, 0.9, 0.035)], 0.02, white, { skin: ['chest', 'spine'], seg: 5, steps: 9, flat: 1.8 });
  s.at([-0.19, h - 0.16, 0.305], [0.02, -0.5, 0], 1, () => { box(s, [0, 0, 0], [0.075, 0.07, 0.014], LINEN, ap[1]! + '0', { hatch: 0.3 }); s.tube([[0.02, 0.0, 0.01], [0.035, 0.14, 0.02]], 0.012, wood(), { skin: ap[1]! + '0', seg: 5, steps: 1 }); s.ball([0.038, 0.16, 0.022], [0.032, 0.036, 0.02], wood(), { skin: ap[1]! + '0', seg: 7, rows: 4, noOcc: true }); });
  wrap(s, shirt, core, { t0: -0.2, t1: 0.16, az: [1.0, 2 * PI - 1.0], grow: 0.03, flare: 0.04, nu: 13, nv: 3, skin: 'hips', wear: 0.05, hatch: 0.2 });
  // Mehlsack: liegt schwer auf Schulter und Nacken, vorn abgebunden, hinten hängt er durch
  const bag: [number, number, number, number, number][] = [[-0.03, 0.17, 0.42, 0.05, 0.05], [-0.025, 0.175, 0.36, 0.045, 0.045], [-0.02, 0.18, 0.31, 0.1, 0.09], [-0.012, 0.2, 0.19, 0.158, 0.135], [0, 0.21, 0.02, 0.178, 0.155], [0.0, 0.165, -0.16, 0.19, 0.165], [0.004, 0.06, -0.3, 0.182, 0.155], [0.006, -0.04, -0.38, 0.12, 0.1], [0.006, -0.07, -0.4, 0.05, 0.05]];
  const lump = (y: number) => (a: number) => 1 + 0.16 * (noise3(Math.cos(a) * 2 + 3, y * 9, Math.sin(a) * 2) - 0.5) + 0.03 * Math.sin(a * 5 + y * 8);
  s.keep(() => {
    s.at([sh[0] - 0.045, sh[1] + 0.01, 0], [0, -0.3, 0.12], 1.06, () => {
      const rings = bag.map(([x, y, z, a, b]): Ring => ({ p: [x, y, z], r: [a, b], f: lump(z) })); s.loft(rings, sack, { skin: 'chest', seg: 12, caps: true, crease: 60, hatch: 0.15, shade: (a, u) => 1 + 0.12 * Math.sin(a * 5 + u * 6) });
      /* Streifen: Umfang zwischen den Ringen des Sacks wie dessen Fläche, sonst taucht er ein und bleibt als dünner Strich übrig */ for (const [i, k] of [[3.4, 1.03], [5.5, 1.03]] as const) { const j = Math.floor(i), A = bag[j]!, B = bag[j + 1]!, la = lump(A[2]), lb = lump(B[2]), w = 0.024 / Math.abs(A[2] - B[2]), at = (f: number): Ring => { const mix = (n: number) => lerp(A[n]!, B[n]!, f), r: [number, number] = [mix(3) * k, mix(4) * k]; return { p: [mix(0), mix(1), mix(2)], r, f: (a) => lerp(A[3] * la(a), B[3] * lb(a), f) / mix(3) }; }; s.loft([at(i - j - w), at(i - j + w)], stripe, { skin: 'chest', seg: 12, crease: 50, noOcc: true }); }
      hoop(s, [-0.022, 0.178, 0.345], 0.054, 0.014, lth, 'chest', { n: 8 }); s.cloth((u, w) => { const a = u * 2 * PI; return [-0.03 + Math.sin(a) * (0.045 + 0.055 * w), 0.172 + Math.cos(a) * (0.04 + 0.045 * w), 0.36 + w * 0.09 + 0.014 * Math.sin(a * 4) * w]; }, sack, { skin: 'chest', nu: 12, nv: 2, from: [-0.03, 0.17, 0.4], thick: 0.01, wear: 0.15 });
      s.ball([-0.01, 0.335, 0.0], [0.1, 0.03, 0.16], FLOUR, { skin: 'chest', seg: 9, rows: 4, noOcc: true, line: false });
    });
  });
  // Kopf: Pausbacken, Schnauzer, flache Mütze schief wie ein Fladen
  visage(s, face); const fs = shapeOf(face), at = onHead(s, fs, 0.003); hairCap(s, hair, { r: 1.05, front: -0.1, back: 0.85 }); s.both(() => { const q = at(0.05, -0.36); s.horn([[H * 0.01, q[1], q[2] + 0.008], [H * 0.16, q[1] - H * 0.02, q[2] + 0.004], [H * 0.32, q[1] - H * 0.12, q[2] - H * 0.1], [H * 0.38, q[1] - H * 0.06, q[2] - H * 0.16]], H * 0.075, hair, { skin: 'head', seg: 6, steps: 5, flat: 0.8, taper: 2, noOcc: true }); });
  faceLine(s, fs, [[0.35, 0.02], [0.5, -0.06], [0.72, -0.04]], 0.02, FLOUR, 0.006); faceLine(s, fs, [[-0.5, 0.36], [-0.3, 0.44], [-0.1, 0.4]], 0.014, FLOUR, 0.006);
  s.at([0.008, c[1] + H * 0.86, c[2] - 0.004], [-0.1, 0.25, -0.17], 1, () => {
    s.loft([{ p: [0, -0.045, 0], r: [H * 0.4, H * 0.48] }, { p: [0, -0.02, 0], r: [H * 0.42, H * 0.5] }, { p: [0, 0.0, 0.01], r: [H * 0.62, H * 0.68], f: (a) => 1 + 0.04 * Math.sin(a * 3 + 1) }, { p: [0.0, 0.028, 0.012], r: [H * 0.66, H * 0.72], f: (a) => 1 + 0.05 * Math.sin(a * 3 + 1) }, { p: [0, 0.055, 0.008], r: [H * 0.5, H * 0.55] }, { p: [0, 0.064, 0.0], r: [H * 0.2, H * 0.22] }], felt, { skin: 'head', seg: 14, caps: 'end', flat: true, crease: 45, hatch: 1.3 });
    s.plate((u, w) => { const a = lerp(-0.95, 0.95, u); return [Math.sin(a) * H * (0.42 + 0.12 * w), -0.036 - 0.02 * w, Math.cos(a) * H * (0.48 + 0.26 * w)]; }, felt, { skin: 'head', nu: 7, nv: 1, trim: 0.15, trimPaint: brown, from: [0, -0.3, 0], thick: 0.012 }); s.ball([0, 0.068, 0], [0.018, 0.012, 0.018], felt, { skin: 'head', seg: 7, rows: 3, noOcc: true });
    s.ball([-0.04, 0.052, 0.04], [0.085, 0.018, 0.07], FLOUR, { skin: 'head', seg: 8, rows: 3, noOcc: true, line: false });
  });
  thaw(s, [0.32, 0.4, 0.48].map((u) => sk.fn(u, 0.99)), 0.075, 0.014, sk.skin);
  // Mehlwolke, wenn er sich die Schürze klopft
  s.keep(() => {
    for (const [x, y, z, r] of [[0, 0, 0, 0.07], [-0.09, 0.03, 0.01, 0.05], [0.08, 0.05, 0, 0.055], [0.01, 0.09, 0.02, 0.045]] as const) s.ball(add(rig.at('x_mehl'), [x, y, z]), [r, r * 0.8, r * 0.7], FLOUR, { skin: 'x_mehl', seg: 7, rows: 4, noOcc: true });
  });
  // ---- Svea: kornblumenblaues Kleid, helle Schürze, zwei blonde Zöpfe
  const f2: FaceOpt = { tone: '#dcb79b', deep: '#a57c66', warm: '#d8a48c', iris: '#3f6278', jaw: 0.75, cheek: 1.5, browRidge: 0.3, nose: [0.55, 0.9, 0], brow: cloth('#b0935a'), browW: 0.7, browTilt: -0.4, smile: 0.9, lids: 0.15, lips: '#b98070', lit: 1.44 }, blond = cloth('#dcc07a', '#b3934f', { noise: 0.25 }), blue = cloth('#6787a8', '#4c698a'), kid = kidSculpt(s, girl, detail * 0.72);
  s.keep(() => {
    inKid(kid, (k) => {
      const b = girl.rig.body, y = b.hipH, hd = girl.rig.at('head'), g = { chest: 0.98, waist: 0.8, hip: 1.2, depth: 0.66 }; torso(k, blue, g); throat(k, facePaint(f2), 0.62); k.both(() => { k.loft([{ p: [b.hipW, y - 0.18, 0], r: 0.036 }, { p: [b.hipW, y - 0.3, 0.0], r: 0.034 }, { p: [b.hipW, 0.05, 0], r: 0.026 }], LINEN, { skin: ['legL', 'shinL'], seg: 6, flat: true }); boot(k, lth, { size: 0.68, shaft: 0.3 }); sleeve(k, blue, { r0: 0.046, r1: 0.034, puff: 0.24, to: 0.9, cuff: LINEN, cuffLen: 0.05 }); fist(k, limbPaint(f2), { size: 0.62, open: 1 }); });
      const dress = (lap: number, a0: number, a1: number, y1: number) => (u: number, w: number): V3 => { const a = lerp(a0, a1, u), r = lerp(0.074, 0.19, w ** 0.85) + lap + 0.016 * w * Math.sin(a * 8); return [Math.sin(a) * r, lerp(y + 0.09, y1, w), Math.cos(a) * r * 0.92]; };
      k.cloth(dress(0, 0, 2 * PI, 0.2), blue, { skin: ['hips', 'legL', 'legR'], nu: 22, nv: 4, from: [0, 0.4, 0], thick: 0.01, hem: LINEN, hemW: 0.09, shade: (u) => 1 + 0.2 * Math.sin(u * 2 * PI * 8) }); const pin = dress(0.012, -0.95, 0.95, 0.27); k.cloth(pin, white, { skin: ['hips', 'legL', 'legR'], nu: 6, nv: 3, from: [0, 0.4, 0], thick: 0.008 }); blot(k, pin, [0.4, 0.6], [0.2, 0.16], FLOUR, ['hips', 'legL', 'legR'], [0, 0.4, 0]);
      k.loft([-1, 1].map((d): Ring => ({ p: [0, y + 0.085 + d * 0.014, 0], r: [0.082, 0.076] })), LINEN, { skin: ['hips', 'spine'], seg: 10, flat: true, crease: 40 });
      livingVisage(k, f2, { w: 0.088, h: 0.064, slant: 0.06, peak: 0.05, round: 2, big: 0.94, bag: 0, lashes: 2, lash: '#3b2a26' }, { w: 0.072, smile: 0.016, up: 0.015, low: 0.021, bow: 0.6, lip: '#b06f66', lipLow: '#c08478' }); hairCap(k, blond, { r: 1.09, front: 0.02, back: 0.8 }); for (const g of [1, -1]) { const p = tail.map(([x, yy, z]): V3 => [x * g, yy, z]), n = g > 0 ? 'zopfl' : 'zopfr'; braid(k, blond, [[g * 0.06, hd[1] + 0.09, -0.05], ...p], 0.024, ['head', n + '0', n + '1', n + '2'], { n: 6, tie: stripe, tail: 0.04 }); }
    });
  });
  const puff = rig.id('x_mehl'), svea = kidLife('svea', girl, { yaw: -0.42, mood: { seed: 5.7, smile: 0.35, beam: 0.8, lids: 0.04, brows: 0.2, gaze: 1.1 }, moves: [
    gest(3.2, ...stay({ u: 0.7, head: [-0.42, 0.45, 0.1], chest: [-0.06, 0.1, 0] }, 2.3, { head: [-0.48, 0.55, 0] })), // schaut zu ihm hoch
    gest(3.4, { u: 0.5, L: [0.5, -0.1, 0.5], head: [-0.15, 0.2, -0.1] }, { u: 0.8, L: [0.62, 0.25, 0.4] }, { u: 1.1, L: [0.4, 0.3, 0.46] }, { u: 1.4, L: [0.62, 0.25, 0.4] }, { u: 1.7, L: [0.4, 0.3, 0.46] }, { u: 2.1, L: [0.58, 0.18, 0.42], head: [-0.1, 0.2, -0.12] }), // winkt
    gest(2.8, { u: 0.5, fL: [0.02, 0.02, 0.1, 0.5], hip: [0, -0.03, 0] }, { u: 0.9, fL: [0.02, 0, 0.16, 0.6] }, { u: 1.3, fL: [0.02, 0.02, 0.04, 0.6], head: [0.3, -0.1, 0] }, { u: 1.7, fL: [0.02, 0, 0.16, 0.6], head: [0.3, 0.1, 0] }), // scharrt mit dem Fuß
  ], stance: { hip: [-0.05, -0.02, 0], hipR: [0, 0.05, 0.13], spine: [0.02, 0, 0.05], chest: [0, 0, 0.03], head: [-0.1, 0.1, 0.16], R: [-0.42, -0.42, 0.5], dR: [0, 0, 1], L: [0.02, -0.52, 0.55], dL: [0, 0, 1], fR: [0.01, 0, 0], fL: [0.03, 0, 0.05] } });
  return { key: 'npc_guest_mill', geometry: s.finish(), rig, style: 'sword', height: 1.72, bound: 2, tip: [0, 0, 0.12], gait: { sway: 1.6, bob: 1.2, swing: 0.2, swingR: 0 }, opts: { handL: 'up', wide: 0.05, toeOut: 0.36 },
    extra: (x) => { const t = x.idle === 1 ? x.it : -1; x.S.s[puff] = 1.15 * Math.max(pulse(t, 0.72, 1.35), pulse(t, 1.22, 2.1)); x.S.p[puff]!.y += Math.max(0, t - 0.7) * 0.09; svea(x); },
    rest: [
      gest(3.6, { u: 0.4, hip: [0.02, -0.12, 0], chest: [0.1, 0, 0.03], R: [-0.3, 0.1, 0.66] }, { u: 0.75, hip: [0.02, 0.0, 0], chest: [-0.1, 0, -0.06], R: [-0.3, 0.3, 0.64], head: [-0.05, 0.1, 0.12] }, { u: 1.15, hip: [0.02, -0.05, 0], chest: [0.04, 0.02, 0.02], R: [-0.3, 0.19, 0.67] }, ...stay({ u: 1.8, head: [-0.14, -0.15, 0], chest: [-0.06, 0, 0] }, 2.6)), // wuchtet den Sack zurecht, pustet durch
      gest(3.2, { u: 0.45, L: [-0.05, -0.5, 0.66], head: [0.3, 0, 0] }, { u: 0.7, L: [-0.2, -0.74, 0.5], head: [0.36, 0, 0] }, { u: 0.95, L: [-0.05, -0.56, 0.68] }, { u: 1.2, L: [-0.22, -0.8, 0.5] }, { u: 1.6, L: [0.0, -0.5, 0.66], head: [0.2, 0.1, 0] }), // klopft Mehl aus der Schürze
      gest(4, ...stay({ u: 0.7, head: [0.24, 0.62, 0.12], chest: [0.05, 0.12, 0.02] }, 3, { head: [0.28, 0.66, 0.08] }), { u: 1.2, L: [0.42, -0.6, 0.18] }, { u: 1.7, L: [0.34, -0.6, 0.3] }, { u: 2.2, L: [0.42, -0.6, 0.18] }, { u: 2.7, L: [0.34, -0.6, 0.3] }), // streicht Svea übers Haar
    ],
    ...poised({ hip: [0.02, -0.05, 0], hipR: [-0.04, 0.05, -0.02], spine: [-0.04, 0, 0.03], chest: [0, 0.03, -0.02], head: [0.03, 0.1, 0.05], R: [-0.3, 0.17, 0.68], dR: [0.3, 0.2, 1], L: [0.36, -0.62, 0.26], dL: [0.3, 0, 1], fR: [-0.03, 0, -0.03], fL: [0.03, 0, 0.06] }, { L: [0.24, -0.2, 0.68], head: [-0.06, 0.02, 0.02], chest: [-0.03, 0.08, 0] }, 3.2, { L: [0.4, -0.26, 0.58], head: [0.04, -0.04, -0.04] }) };
};

/** Jägerin: lang und hager, dunkler Wolfskragen, der Bogen steht quer über ihren Rücken hinaus. Was sie gesehen hat, zeichnet sie auf ein Brett. */
const jorid: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.178, hipW: 0.088, spine: 0.14, chest: 0.18, neckH: 0.245, neck: 0.055, head: 0.224, armU: 0.3, armL: 0.29, legU: 0.48, legL: 0.48 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const coat = { name: 'coat', y0: h + 0.08, y1: 0.56, r0: [0.118, 0.1] as [number, number], r1: [0.235, 0.22] as [number, number], n: 7, segs: 2, az: [0.3, 2 * PI - 0.3] as [number, number] }, cc = skirtChains(rig, coat);
  const s = new Sculpt(rig, detail), form = { chest: 0.95, waist: 0.82, depth: 0.9, bust: 0.3, gaunt: 0.4 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#c69a7c', deep: '#875f4c', iris: '#5d7a4a', jaw: 0.88, cheek: 1.8, gaunt: 1.1, browRidge: 1, long: 1.06, nose: [1.15, 0.75, 0.6], brow: cloth('#4c4238'), browW: 1, browTilt: 0.9, smile: -0.2, lids: 0.4, age: 0.35, lips: '#a5705e', lit: 1.36 };
  const loden = cloth('#66654a', '#4a4a37', { noise: 0.3 }), hide = leather('#8c6c49', '#654c35'), dark = leather('#453a31', '#322a24'), wolf = cloth('#7f7263', '#574d44', { noise: 0.4 }), silver = cloth('#c3bfb6', '#85807a', { noise: 0.3 }), ash = cloth('#a39a90', '#7b7068', { noise: 0.3 }), hair = cloth('#593820', '#462b18', { noise: 0.3 }), pants = leather('#5d5344', '#453d33'), horn = wood('#a27c4d', '#76563a');
  torso(s, LINEN, form); throat(s, facePaint(face), 0.95); s.both(() => { trouser(s, pants, { r: 0.82 }); boot(s, dark, { sole: SOLE, shaft: 0.72, size: 0.98, cuff: wolf }); sleeve(s, loden, { r0: 0.064, r1: 0.048, puff: 0.06, to: 0.92, cuff: hide, cuffLen: 0.22, cuffR: 0.008 }); fist(s, limbPaint(face), { size: 0.92 }); });
  // Lodenrock, links über rechts geschlossen, hinten geschlitzt
  wrap(s, loden, core, { t0: -0.02, t1: 1.0, az: [0.32, 2 * PI - 0.05], grow: 0.018, nu: 18, nv: 6, edge: hide, edgeW: 0.03, folds: 0.4 }); skirt(s, cc, loden, { ...coat, hem: hide, edge: hide, folds: 0.8, foldN: 5, nu: 22, nv: 5, wear: 0.08, bulge: 0.06 }); belt(s, dark, { y: h + 0.09, r: [0.132, 0.113], h: 0.027, buckle: bronze, pouch: hide, pouches: 1 });
  // Messer am Gurt, quer vor der Hüfte
  s.at([-0.105, h + 0.05, 0.135], [0.12, -0.4, -0.55], 1.3, () => { s.tube([[0, 0.02, 0], [0, 0.13, 0.004]], 0.015, horn, { skin: 'hips', seg: 6, steps: 2, noOcc: true }); box(s, [0, 0.015, 0], [0.026, 0.009, 0.014], bronze, 'hips'); s.loft([{ p: [0, 0, 0], r: [0.024, 0.012] }, { p: [0, -0.13, 0], r: [0.02, 0.01] }, { p: [0.012, -0.19, 0], r: [0.005, 0.005] }], dark, { skin: 'hips', seg: 6, caps: true, noOcc: true }); });
  // Wolfskragen: vorn weit offen, damit das Gesicht von oben frei steht; im Nacken dick, rechts hängt der Balg tiefer
  { const ny = n[1], rim: V3[] = []; for (let i = 0; i <= 12; i++) { const a = lerp(0.62, 2 * PI - 0.62, i / 12), f = 0.5 - 0.5 * Math.cos(a); rim.push([Math.sin(a) * 0.128, ny - 0.035 + 0.055 * f, Math.cos(a) * 0.105 - 0.025]); } s.tube(rim, (t) => 0.03 + 0.03 * Math.sin(t * PI) ** 0.6, wolf, { skin: ['chest', 'neck'], seg: 7, steps: 14 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14 - r; i++) { const a = lerp(0.6, 2 * PI - 0.6, (i + 0.5 * (r % 2)) / (13 - r)), sa = Math.sin(a), ca = Math.cos(a), f = 0.5 - 0.5 * ca, R = 0.125 + r * 0.03, l = 0.085 + 0.02 * ((i * 5 + r) % 3) + 0.05 * Math.max(0, -sa) * r * 0.5, y = ny + 0.045 * f - r * 0.042; strands(s, (i * 3 + r) % 5 === 1 ? silver : wolf, [{ pts: [[sa * R, y, ca * R * 0.82 - 0.02], [sa * (R + l * 0.6), y - 0.008, ca * (R + l * 0.6) * 0.84 - 0.02], [sa * (R + l * 0.92), y - l * 0.75, ca * (R + l * 0.92) * 0.84 - 0.02]], r: 0.036 }], ['chest', 'shL', 'shR']); } }
  // Bogen: von der linken Hüfte über die rechte Schulter, Sehne läuft über die Brust
  const limb: V3[] = [[0.42, 0.62, -0.2], [0.44, 0.82, -0.235], [0.3, 1.02, -0.25], [0.08, 1.2, -0.235], [-0.16, 1.44, -0.24], [-0.36, 1.68, -0.25], [-0.43, 1.88, -0.22], [-0.4, 1.99, -0.17]];
  s.keep(() => {
    s.tube(limb, (t) => 0.0125 + 0.0135 * Math.sin(t * PI) ** 0.7, horn, { skin: 'chest', seg: 6, steps: 18, noOcc: true, flat: 1.25 }); s.tube([[0.12, 1.17, -0.238], [0.03, 1.25, -0.234], [-0.05, 1.33, -0.236]], 0.031, dark, { skin: 'chest', seg: 6, steps: 3, noOcc: true }); for (const i of [0, 7]) { const p = limb[i]!; s.ball(p, [0.018, 0.024, 0.018], bronze, { skin: 'chest', seg: 6, rows: 4, noOcc: true }); }
    s.tube([limb[0]!, [0.2, 1.05, 0.03], core(0.55, 0.62, 0.05), core(-0.2, 0.86, 0.075), [-0.19, n[1] + 0.03, 0.08], [-0.3, 1.74, -0.12], limb[7]!], 0.0065, LINEN, { skin: 'chest', seg: 4, steps: 14, noOcc: true });
  });
  // Köcher an der rechten Hüfte, die Federn stehen nach hinten hinaus
  s.keep(() => {
    s.at([-0.17, h - 0.03, -0.11], [-0.62, 0.35, -0.12], 1, () => { lathe(s, [0, 0, 0], [[0.036, -0.24], [0.05, -0.23], [0.056, 0.13], [0.064, 0.14], [0.062, 0.17], [0.05, 0.165]], hide, 'hips', { seg: 8 }); for (const [x, z, l, p] of [[0.02, 0.012, 0.3, '#e2d9c2'], [-0.022, 0.014, 0.26, '#c7b27a'], [0.002, -0.024, 0.34, '#e2d9c2']] as const) { s.tube([[x, 0.1, z], [x * 1.3, l, z * 1.2]], 0.0065, horn, { skin: 'hips', seg: 4, steps: 1, noOcc: true }); feather(s, [[x * 1.1, l - 0.1, z], [x * 1.25, l - 0.03, z], [x * 1.35, l + 0.03, z * 1.2]], 0.026, cloth(p), 'hips', { side: [0.7, 0, 0.7], n: 4 }); } });
  });
  // Kopf: Haar über den Nacken nach rechts genommen, wo es in den Zopf des Körpers übergeht, graue Strähne, Hasenscharte aus alter Zeit
  s.keep(() => {
    livingVisage(s, face, { w: 0.088, h: 0.046, slant: 0.16, peak: 0.25, round: 2.6, droop: 0.2, big: 1.04, lash: '#251a1c' }, { w: 0.1, smile: -0.006, up: 0.02, low: 0.028, bow: 0.8, lip: '#996a5c', lipLow: '#ad7f6d' }); const fs = shapeOf(face), at = onHead(s, fs, 0); hairCap(s, hair, { r: 1.08, front: 0.1, back: 0.85 }); faceLine(s, fs, [[-0.37, -0.09], [-0.42, -0.21], [-0.36, -0.36]], 0.0065, { c: '#e2bda6', noise: 0, ao: false }, 0.009);
    const over = (q: V3, k: number): V3 => [q[0] * k, q[1], q[2] * k], plait: V3[] = [[-0.11, c[1] + 0.05, -0.012], [-0.118, c[1] - 0.005, 0.025], [-0.112, c[1] - 0.055, 0.075]];
    strands(s, hair, [{ pts: [at(0.3, 0.84), at(0.95, 0.5), at(1.25, 0.05), at(1.9, -0.3)].map((q) => over(q, 1.07)), r: 0.02 }]);
    strands(s, hair, [{ pts: [...[at(0.1, 0.86), at(-0.85, 0.55), at(-1.25, 0.1)].map((q) => over(q, 1.07)), ...plait], r: 0.024 }, { pts: [...[at(1.9, -0.05), at(2.7, -0.3), at(-2.7, -0.4), at(-2.0, -0.35)].map((q) => over(q, 1.06)), ...plait], r: 0.032 }, { pts: [...[at(-0.6, 0.9), at(-1.7, 0.5), at(-1.8, 0)].map((q) => over(q, 1.06)), ...plait], r: 0.028 }], ['head', 'shR']);
    strands(s, ash, [{ pts: [at(-0.02, 0.88), at(-0.95, 0.66), at(-1.42, 0.2), at(-1.6, -0.15)].map((q) => over(q, 1.13)), r: 0.011 }]);
  });
  // Zeichenbrett mit angefangener Skizze: Tannen, Tür, das Zeichen auf dem Befehl
  s.held('L', (k) => s.at([-0.13, 0.05, 0.05], [-0.62, 0.1, 0.04], 1, () => {
    box(s, [0, 0, 0], [0.19, 0.01, 0.145], wood('#9a7a52', '#7a5d3e'), k); const pg = (u: number, w: number): V3 => [(u - 0.5) * 0.33, 0.017 + 0.004 * Math.sin(u * 3), (w - 0.5) * 0.24]; s.cloth(pg, { c: '#efe6cc', c2: '#dccfae', noise: 0.1, ao: false }, { skin: k, nu: 3, nv: 2, from: [0, -0.2, 0], thick: 0.003, hatch: 0, noOcc: true });
    const ln = (pts: [number, number][], w = 0.0055) => s.crack(pg, pts, w, SOOT, { skin: k, from: [0, -0.2, 0], lift: 0.004, even: true }); for (const [x, y, r] of [[0.18, 0.7, 0.3], [0.33, 0.62, 0.24], [0.84, 0.74, 0.32]] as const) { ln([[x - r * 0.28, y], [x, y - r], [x + r * 0.28, y]]); ln([[x - r * 0.36, y + r * 0.4], [x, y - r * 0.35], [x + r * 0.36, y + r * 0.4]]); } ln([[0.48, 0.86], [0.49, 0.36], [0.58, 0.26], [0.67, 0.36], [0.68, 0.86]]); ln([[0.08, 0.9], [0.4, 0.86], [0.93, 0.91]], 0.004);
    for (const x of [0.15, -0.15]) box(s, [x, 0.02, -0.132], [0.012, 0.007, 0.016], iron, k); thaw(s, [[0.15, -0.006, 0.142], [0.115, -0.006, 0.142], [0.17, -0.006, 0.142]], 0.05, 0.011, k);
  }));
  s.weapon('R', (k) => { s.tube([[0, -0.05, 0], [0, 0.13, 0]], 0.0105, wood('#c2a274', '#9a7c54'), { skin: k, seg: 6, steps: 1, noOcc: true }); s.horn([[0, 0.125, 0], [0, 0.175, 0]], 0.011, SOOT, { skin: k, seg: 6, steps: 2, taper: 1, noOcc: true }); });
  const D: V3 = [0.12, -0.5, 0.66];
  return { key: 'npc_guest_lodge', geometry: s.finish(), rig, style: 'focus', height: 1.92, bound: 2.4, tip: [0, 0, 0.12], gait: { sway: 0.7, bob: 0.7, swing: 0.3, swingR: 0.2 }, opts: { handL: 'up', toeOut: 0.2 },
    rest: [
      gest(4.2, { u: 0.4, R: [0.2, -0.36, 0.66], dR: [0.2, -0.75, 0.5], head: [0.34, 0.16, 0] }, ...[0, 1, 2, 3, 4, 5].map((i): Key2 => ({ u: 0.7 + i * 0.4, R: [0.2 + 0.09 * (i % 2 ? 1 : -1), -0.4 - 0.03 * (i % 3), 0.66 + 0.02 * i], dR: [0.2, -0.75, 0.5], head: [0.38, 0.16, 0] })), { u: 3.3, R: [0.04, -0.36, 0.6], head: [0.1, 0, 0] }), // zeichnet
      gest(4.2, ...stay({ u: 0.7, R: [-0.05, 0.1, 0.95], dR: [0, 1, 0.1], head: [-0.02, -0.06, -0.14], chest: [0, 0.2, 0], hipR: [0, 0.1, 0] }, 1.7, { R: [-0.02, 0.05, 0.95] }), ...stay({ u: 2.3, R: [0.16, -0.38, 0.66], dR: [0.2, -0.75, 0.5], head: [0.36, 0.16, 0] }, 3.2, { R: [0.24, -0.42, 0.66] })), // misst mit dem Stift am ausgestreckten Arm
      gest(3.8, ...stay({ u: 0.35, head: [-0.06, -0.85, 0], chest: [-0.02, -0.22, 0], spine: [0, -0.1, 0], hip: [0, -0.07, 0] }, 1.5, { head: [-0.02, -0.95, 0.04] }), ...stay({ u: 2, head: [-0.06, 0.8, 0], chest: [0, 0.16, 0] }, 2.9, { head: [-0.02, 0.9, -0.04] })), // horcht auf und sucht den Waldrand ab
    ],
    ...poised({ hip: [-0.03, -0.025, 0], hipR: [0.02, -0.16, -0.03], spine: [0.02, 0.02, -0.02], chest: [0.02, 0.06, 0.02], head: [0.0, 0.1, -0.02], R: [0.02, -0.46, 0.56], dR: [0.2, 0.1, 1], L: D, dL: [0, 0, 1], fR: [-0.02, 0, -0.1], fL: [0.02, 0, 0.11] }, { L: [0.12, -0.3, 0.76], R: [0.2, -0.24, 0.74], dR: [0.3, -0.6, 0.6], head: [-0.05, 0, 0.03] }, 3.4, { head: [0.24, 0.1, 0], L: [0.12, -0.36, 0.76], R: [0.12, -0.28, 0.74] }) };
};
type Key2 = import('../anim/pose').Key;
export const GUESTS_WOODS: Record<string, Builder> = { npc_guest_mill: tempered(bertil, { seed: 2.3, lean: 0.36, smile: 0.4, beam: 0.95, lids: 0.08, brows: 0.2, gaze: 0.9 }), npc_guest_lodge: tempered(jorid, { seed: 14.8, smile: 0, beam: 0.25, lids: 0.12, brows: -0.25, tilt: -0.2, gaze: 1.35 }) };
