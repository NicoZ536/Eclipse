/** Gerettete aus Valtheris: Henrike die Schreiberin, Anselm der Glöckner. */
import { Quaternion, Vector3 } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring } from '../core/sculpt';
import { boot, cloth, fist, hairCap, leather, lock, metal, strands, torso } from '../parts/body';
import { belt, cowl, skirt, skirtChains } from '../parts/gear';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import { tempered } from '../parts/character';
import type { Builder } from './index';
import { PI, add, armBand, book, box, bronze, faceLine, feather, gold, hoop, lathe, lerp, onHead, poised, scroll, sleeve, trouser, trunk, wood, wrap } from './npcs_parts';
import { robeSkirt } from './npcs_robe';
import { INK, LINEN, SOLE, blot, gest, pulse, stay, thaw } from './guests_kit';

/** Schreiberin: klein und breit wie eine Glocke, Senfgelb mit schwarzen Schonärmeln, auf dem linken Arm ein Turm aus geretteten Büchern bis über ihren Kopf. */
const henrike: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.17, hipW: 0.115, spine: 0.12, chest: 0.155, neckH: 0.2, neck: 0.055, head: 0.24, armU: 0.26, armL: 0.25, legU: 0.36, legL: 0.36 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, w0 = rig.at('wpnL');
  const robe = { y0: h + 0.07, y1: 0.03, r0: [0.165, 0.15] as [number, number], r1: [0.37, 0.37] as [number, number], n: 8, segs: 3 }, rc = skirtChains(rig, robe);
  // Bücherturm: unten, Mitte, oben, jedes Drittel wackelt über dem darunter
  const lot: V3 = add(w0, [-0.05, 0.045, 0.06]), up1 = add(lot, [0, 0.2, 0]), up2 = add(lot, [0, 0.4, 0]); rig.bone('x_turm0', 'wpnL', lot); rig.bone('x_turm1', 'x_turm0', up1); rig.bone('x_turm2', 'x_turm1', up2);
  const s = new Sculpt(rig, detail), form = { chest: 1.0, waist: 1.32, depth: 1.12, bust: 0.9, hip: 1.15 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#d6b195', deep: '#9b7662', iris: '#4b4f38', jaw: 0.95, cheek: 1.6, age: 0.85, nose: [0.95, 1.15, 0.2], brow: cloth('#b9b3a8'), browW: 1, browTilt: -0.2, lips: '#ad7c6c', smile: 0.7, lids: 0.3, lit: 1.4 };
  const must = cloth('#b8924a', '#8a6a34', { noise: 0.25 }), cuffs = cloth('#454357', '#302e42', { noise: 0.2 }), pale = cloth('#d8cfb8', '#b1a68c'), grey = cloth('#aaa7a4', '#7e7b7c', { noise: 0.3 }), lth = leather('#5c4a3c', '#40342c');
  torso(s, must, form); throat(s, facePaint(face), 1.05); s.both(() => boot(s, lth, { shaft: 0.2, sole: SOLE }));
  robeSkirt(s, rc, must, { ...robe, folds: 7, depth: 0.2, nu: 30, nv: 6, hem: cuffs, hemW: 0.05, bulge: 0.12, rise: (a) => 0.02 + 0.015 * Math.sin(a * 3) });
  // helle Schreibschürze mit Tintenflecken und einem ganzen Handabdruck
  const pin = robeSkirtFront(s, rc, pale, robe), mid: V3 = [0, 0.5, 0];
  const bib = wrap(s, pale, core, { t0: 0.1, t1: 0.8, az: [-0.75, 0.75], grow: 0.02, edge: LINEN, nu: 7, nv: 4, hatch: 0.2 }); blot(s, bib, [0.3, 0.45], [0.13, 0.12], INK, ['chest', 'spine'], [0, 1, 0]); blot(s, bib, [0.68, 0.7], [0.06, 0.06], INK, ['chest', 'spine'], [0, 1, 0]);
  for (const [u, v, a, b] of [[0.32, 0.35, 0.12, 0.085], [0.5, 0.52, 0.05, 0.04], [0.7, 0.3, 0.07, 0.05], [0.62, 0.7, 0.13, 0.08], [0.24, 0.62, 0.04, 0.035]] as const) blot(s, pin.fn, [u, v], [a, b], INK, pin.skin, mid, 0.012);
  belt(s, lth, { y: h + 0.075, r: [0.178, 0.165], h: 0.022, buckle: bronze }); s.both((g) => { sleeve(s, must, { r0: 0.074, r1: 0.062, puff: 0.22 }); sleeve(s, cuffs, { from: 0.5, to: 0.95, r0: 0.088, r1: 0.068, folds: 0.6 }); armBand(s, pale, 0.5, 0.083, 0.014); fist(s, limbPaint(face), { size: 0.9, open: g > 0 ? 1 : 0 }); });
  s.right(() => { const a = rig.at('handL'); for (const [x, y, z, r] of [[0.03, -0.075, 0.02, 0.013], [0.045, -0.1, 0.0, 0.01], [0.018, -0.03, 0.036, 0.012]] as const) s.ball(add(a, [x, y, z]), [r, r * 1.2, r], INK, { skin: 'handL', seg: 6, rows: 4, noOcc: true, line: false }); });
  // Schultertuch, vorn gekreuzt
  s.cloth((u, v) => { const a = lerp(0.35, 2 * PI - 0.35, u), f = 0.5 + 0.5 * Math.cos(a), q = lerp(0.082, 0.285, v ** 0.7); return [Math.sin(a) * q * 1.1, 1.285 - 0.2 * v * (1 + 0.6 * (1 - f) ** 2) - f * 0.05 * v, Math.cos(a) * q * 0.86 - 0.01 + f * 0.04 * v]; }, cuffs, { skin: ['chest', 'armL', 'armR'], nu: 20, nv: 4, from: [0, 0.95, 0], thick: 0.014, hem: pale, hemW: 0.12, wear: 0.06, shade: (u) => 1 + 0.16 * Math.sin(u * 40) }); s.gem([0, 1.15, 0.2], 0.024, 0.026, gold, { skin: 'chest', noOcc: true });
  // Schlüsselbund und Rolle am Gürtel
  hoop(s, [-0.19, h + 0.0, 0.07], 0.036, 0.007, bronze, 'hips', { rot: [0, 0.7, 0], n: 9 }); for (const x of [-0.012, 0.014]) box(s, [-0.19 + x, h - 0.075, 0.075 + x], [0.008, 0.042, 0.007], bronze, 'hips'); scroll(s, [0.205, h - 0.04, -0.06], 0.032, 0.13, 'hips', { rot: [0.2, 0, 0.35], tie: cuffs });
  // Bücher: ungleich groß, jedes anders gedreht, dazwischen lose Blätter
  const B7: [number, number, number, number, string, string][] = [[0.15, 0.11, 0.045, 0.1, '#5a6d57', '#42523f'], [0.13, 0.1, 0.036, -0.25, '#8a6440', '#684a2e'], [0.14, 0.095, 0.03, 0.3, '#4b5f7c', '#36475f'], [0.125, 0.1, 0.045, -0.12, '#a08a5c', '#7a6844'], [0.115, 0.09, 0.03, 0.42, '#6b5876', '#4d3f57'], [0.13, 0.085, 0.036, -0.3, '#3f6a68', '#2e4f4e'], [0.1, 0.08, 0.028, 0.2, '#94693f', '#6d4c2c']]; let y = lot[1] - 0.02;
  s.keep(() => {
    B7.forEach(([x, z, t, yaw, a, b], i) => { y += t; book(s, [lot[0] + 0.012 * Math.sin(i * 2.3), y, lot[2] + 0.01 * Math.cos(i * 1.9)], [x, z, t], leather(a, b), 'x_turm' + (i < 2 ? 0 : i < 5 ? 1 : 2), { rot: [PI / 2, 0, yaw], ...(i % 3 === 0 ? { clasp: bronze } : {}) }); y += t + 0.002; });
    s.cloth((u, v) => [lot[0] + 0.03 + u * 0.16, y - 0.176 + 0.012 * Math.sin(u * 4) - u * 0.035, lot[2] - 0.03 + v * 0.13], { c: '#efe6cc', c2: '#d8c9a2', noise: 0.1 }, { skin: 'x_turm2', nu: 4, nv: 1, thick: 0.004, hatch: 0, noOcc: true }); thaw(s, [[lot[0] + 0.1, lot[1] - 0.005, lot[2] + 0.105], [lot[0] + 0.06, lot[1] - 0.005, lot[2] + 0.115]], 0.06, 0.012, 'x_turm0');
  });
  // Kopf: hoher grauer Knoten, Brille, große Gänsefeder steil im Haar
  visage(s, face); hairCap(s, grey, { r: 1.08, front: -0.02, back: 0.7 }); const top: V3 = [-0.01, c[1] + H * 1.04, c[2] - H * 0.16]; s.ball(top, [0.07, 0.058, 0.07], grey, { skin: 'head', seg: 10, rows: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; lock(s, grey, [[0.066, -0.03, 0], [0.074, 0.01, 0.03], [0.05, 0.045, 0.04], [0.006, 0.062, 0.02]].map(([x, yy, z]): V3 => [top[0] + x! * Math.cos(a) - z! * Math.sin(a), top[1] + yy!, top[2] + x! * Math.sin(a) + z! * Math.cos(a)]), 0.022, { flat: 0.8 }); }
  const at = onHead(s, shapeOf(face), 0); strands(s, grey, [1, -1].map((g) => ({ pts: [at(g * 0.5, 0.8), at(g * 1.15, 0.45), at(g * 1.3, -0.05), at(g * 1.2, g > 0 ? -0.45 : -0.25)].map((q): V3 => [q[0] * 1.08, q[1], q[2] * 1.05]), r: 0.017 })));
  s.keep(() => {
    feather(s, [add(top, [0.09, -0.05, 0.03]), add(top, [-0.02, 0.02, -0.02]), add(top, [-0.14, 0.12, -0.08]), add(top, [-0.24, 0.27, -0.1])], 0.046, cloth('#e6ddc8', '#b9b09a'), 'head', { side: [0.6, 0.45, 0.6] }); s.horn([add(top, [0.08, -0.045, 0.026]), add(top, [0.125, -0.075, 0.044])], 0.007, INK, { skin: 'head', seg: 4, steps: 1, noOcc: true });
  });
  const ey = c[1] + H * 0.475, ez = c[2] + H * 0.48; s.both(() => { hoop(s, [H * 0.135, ey, ez], H * 0.105, H * 0.014, cuffs, 'head', { rot: [0, 0.2, 0], n: 12 }); s.tube([[H * 0.235, ey + H * 0.02, ez - H * 0.03], [H * 0.38, ey + H * 0.04, ez - H * 0.42]], H * 0.012, cuffs, { skin: 'head', seg: 4, steps: 1, noOcc: true }); }); hoop(s, [0, ey, ez + H * 0.03], [H * 0.035, H * 0.028], H * 0.012, cuffs, 'head', { arc: [-PI / 2, PI / 2], n: 4 }); blot(s, (u, v) => at((u - 0.5) * 2, v * 2 - 1), [0.76, 0.36], [0.05, 0.035], INK, 'head', [0, ey, c[2]], 0.004);
  const T = [0, 1, 2].map((i) => rig.id('x_turm' + i)), sway = [0.008, 0.014, 0.022];
  return { key: 'npc_guest_archive', geometry: s.finish(), rig, style: 'focus', height: 1.72, tip: [0, 0, 0.1], gait: { sway: 0.9, bob: 0.6, swing: 0, swingR: 0.1, stride: 0.6, lift: 0.5 }, opts: { handL: 'up' },
    extra: ({ S, t, idle, it }) => { const w = 1 + (idle === 0 ? 5 * pulse(it, 0.2, 2) : 0); T.forEach((b, i) => { if (i) S.follow(b); S.q[b]!.x = S.q[b]!.z = 0; S.q[b]!.normalize(); const a = sway[i]! * w; Q.setFromAxisAngle(Z, a * Math.sin(t * 1.9 + i * 0.7) - 0.02 * i); S.q[b]!.multiply(Q); }); },
    rest: [
      gest(2.8, { u: 0.35, L: [0.1, -0.46, 0.6], chest: [0.02, 0, -0.08], R: [-0.1, -0.4, 0.6] }, { u: 0.7, L: [0.24, -0.44, 0.6], chest: [-0.02, 0, 0.09], hip: [-0.05, -0.05, 0], R: [-0.24, 0.0, 0.52], dR: [0.5, 0.6, 0.6], head: [-0.2, 0.3, 0.1] }, { u: 1.1, L: [0.12, -0.45, 0.6], chest: [0, 0, -0.06], hip: [0.04, -0.05, 0], R: [-0.24, 0.08, 0.5] }, ...stay({ u: 1.6, R: [-0.22, 0.02, 0.5], dR: [0.5, 0.6, 0.6], head: [-0.1, 0.26, 0.04] }, 2.2)), // der Turm wankt, sie fängt ihn
      gest(2.8, { u: 0.3, R: [-0.34, -0.5, 0.34] }, ...stay({ u: 0.75, R: [-0.24, 0.3, 0.4], dR: [0.3, 0.9, 0.1], head: [0.16, -0.05, 0.03] }, 1.2, { R: [-0.2, 0.36, 0.41], head: [0.04, -0.05, 0] }), { u: 1.6, R: [-0.34, -0.2, 0.4], head: [-0.06, 0, 0] }, { u: 2.1, R: [-0.34, -0.55, 0.34] }), // schiebt die Brille hoch
      gest(4, { u: 0.5, R: [-0.28, -0.5, 0.56], head: [0.2, 0.4, 0.1] }, { u: 0.9, R: [-0.24, -0.3, 0.55], head: [0.12, 0.42, 0.1] }, { u: 1.3, R: [-0.26, -0.24, 0.58] }, { u: 1.7, R: [-0.24, -0.1, 0.55], head: [0, 0.42, 0.08] }, { u: 2.1, R: [-0.26, -0.04, 0.58] }, { u: 2.5, R: [-0.24, 0.1, 0.55], head: [-0.16, 0.4, 0.05] }, ...stay({ u: 3, R: [-0.24, -0.2, 0.6], dR: [0, 1, 0.3], head: [0.0, 0, 0] }, 3.4)), // zählt ihre Bücher durch
    ],
    ...poised({ hip: [0.02, -0.025, 0], hipR: [0, 0.05, -0.03], spine: [0.06, 0, 0.03], chest: [0.06, 0.03, 0.03], head: [-0.04, -0.06, 0.05], R: [0.12, -0.66, 0.5], dR: [0.6, 0.1, 0.8], L: [0.14, -0.46, 0.6], dL: [0, 0, 1], fR: [-0.01, 0, 0.03], fL: [0.01, 0, 0.0] }, { R: [-0.24, -0.2, 0.62], dR: [-0.1, 0.9, 0.3], head: [-0.1, -0.02, -0.03] }, 3.4, { R: [-0.36, -0.28, 0.56], head: [0.08, -0.1, 0.05] }) };
};
/** vordere Schürzenbahn auf den Rockketten; liefert Fläche und Gewichtung für Flecken */
function robeSkirtFront(s: Sculpt, names: string[], p: Paint, o: { y0: number; y1: number; r0: [number, number]; r1: [number, number] }) {
  const n = names.length, fn = (u: number, v: number): V3 => { const a = lerp(-0.8, 0.8, u), k = lerp(0, 0.82, v), q = 1 + 0.05 * v * Math.sin(a * 9) + 0.12 * Math.sin(k * PI); return [Math.sin(a) * (lerp(o.r0[0], o.r1[0], k) * q + 0.034), lerp(o.y0, o.y1 + 0.03, k), Math.cos(a) * (lerp(o.r0[1], o.r1[1], k) * q + 0.034)]; };
  const skin = (_x: number, _y: number, _z: number, u: number, v: number): (string | number)[] => { const a = lerp(-0.8, 0.8, u) / (2 * PI), f = (((a % 1) + 1) % 1) * n, i = Math.floor(f) % n, k = f - Math.floor(f), j = (i + 1) % n, g = Math.min(1.999, v * 0.82 * 3), r = Math.floor(g), t = g - r; return [names[i]! + r, (1 - k) * (1 - t), names[j]! + r, k * (1 - t), names[i]! + (r + 1), (1 - k) * t, names[j]! + (r + 1), k * t]; };
  s.cloth(fn, p, { skin, nu: 9, nv: 5, from: [0, 0.4, 0], thick: 0.012, hem: LINEN, hemW: 0.05, wear: 0.05, hatch: 0.1, shade: (u) => 1 + 0.12 * Math.sin(u * 14) }); return { fn, skin };
}

/** Glöckner: schwerer alter Mann mit weißer Mähne, ein Glockenseil dreifach um den Bauch, die Handglocke in der Faust. Er hört schlecht, darum liegt die andere Hand am Ohr. */
const anselm: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.248, hipW: 0.125, spine: 0.15, chest: 0.2, neckH: 0.21, neck: 0.06, head: 0.252, armU: 0.31, armL: 0.29, legU: 0.42, legL: 0.41 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const coat = { name: 'coat', y0: h + 0.06, y1: 0.2, r0: [0.2, 0.18] as [number, number], r1: [0.31, 0.31] as [number, number], n: 8, segs: 3, az: [0.12, 2 * PI - 0.12] as [number, number] }, cc = skirtChains(rig, coat);
  const end: V3[] = [[0.12, h + 0.02, 0.23], [0.15, h - 0.16, 0.27], [0.16, h - 0.36, 0.3], [0.165, h - 0.54, 0.31]]; rig.chain('seil', 'hips', end, { stiff: 0.03, gravity: 9, drag: 2.5, pad: 0.1 });
  const g0 = rig.at('wpnR'), clap: V3 = add(g0, [0, 0, 0.14]); rig.chain('klopf', 'wpnR', [clap, add(clap, [0, 0, 0.19])], { stiff: 0.02, gravity: 12, drag: 1.2, collide: false });
  const s = new Sculpt(rig, detail), form = { chest: 1.06, waist: 1.5, hip: 1.2, depth: 1.18, belly: 0.75 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#c99b7c', deep: '#8d6450', warm: '#cc8f74', iris: '#5a7688', jaw: 1.3, cheek: 1.5, browRidge: 1.4, age: 1, nose: [1.6, 1.6, 0.5], brow: cloth('#ddd8cc'), browW: 2, browTilt: -0.3, smile: 0.5, lids: 0.35, lips: '#a87362', lit: 1.36 };
  const slate = cloth('#6f7c84', '#525e67', { noise: 0.26 }), cape = cloth('#8c8268', '#6a624d', { noise: 0.3 }), white = cloth('#dedace', '#b0aca4', { noise: 0.25 }), rope = cloth('#cdb98c', '#a08c62', { noise: 0.35 }), wool = cloth('#4f8480', '#386460'), lth = leather('#54463a', '#3b312a'), bell = metal('#c79a48', '#94692c', { noise: 0.2 });
  torso(s, slate, form); throat(s, facePaint(face), 1.45); s.both((g) => { trouser(s, cloth('#5a544c', '#443f3a'), { r: 1.1 }); boot(s, lth, { sole: SOLE, shaft: 0.45, size: 1.2 }); sleeve(s, slate, { r0: 0.098, r1: 0.074, puff: 0.1, cuff: cape, cuffLen: 0.11, cuffR: 0.014 }); fist(s, limbPaint(face), { size: 1.22, open: g > 0 ? 1 : 0 }); });
  wrap(s, slate, core, { t0: -0.02, t1: 1.02, az: [-0.15, 2 * PI - 0.25], grow: 0.02, nu: 18, nv: 5, edge: cape, edgeW: 0.022, folds: 0.4 }); skirt(s, cc, slate, { ...coat, hem: cape, edge: cape, folds: 0.9, foldN: 6, nu: 26, nv: 6, wear: 0.06, bulge: 0.1 });
  for (let i = 0; i < 3; i++) s.gem(core(0.02, 0.42 + i * 0.17, 0.035), 0.02, 0.02, bronze, { skin: ['chest', 'spine'], noOcc: true });
  // Schulterkragen aus Loden, links länger; Glocke als Stickerei auf dem Rücken
  const lod = (u: number, v: number): V3 => { const a = lerp(0.3, 2 * PI - 0.3, u), f = 0.5 + 0.5 * Math.cos(a), q = lerp(0.1, 0.345, v ** 0.7), sd = Math.sin(a); return [sd * q * 1.05, 1.47 - 0.26 * v * (1 + 0.35 * (1 - f) ** 2 + 0.2 * Math.max(0, sd)) - 0.02 * f * v, Math.cos(a) * q * (0.72 + 0.02 * f) - 0.015 + 0.02 * f * v]; }; s.cloth(lod, cape, { skin: ['chest', 'shL', 'shR'], nu: 22, nv: 4, from: [0, 1.15, 0], thick: 0.016, hem: slate, hemW: 0.08, wear: 0.1, shade: (u) => 1 + 0.16 * Math.sin(u * 38) }); cowl(s, white, { w: 0.6, drop: 0.09, h: 0.055 });
  // Glockenseil: drei Lagen um den Bauch, Knoten, die wollene Griffstelle hängt vorn herab
  for (let i = 0; i < 3; i++) { const y = h + 0.03 + i * 0.045, pts: V3[] = []; for (let j = 0; j <= 14; j++) { const a = (j / 14) * 2 * PI; pts.push([Math.sin(a) * (0.219 + 0.003 * i), y + 0.012 * Math.sin(a + i * 2), Math.cos(a) * (0.206 + 0.012 * i)]); } s.tube(pts, 0.0245, rope, { skin: ['hips', 'spine'], seg: 5, steps: 18, caps: false, hatch: 0.75 }); }
  s.keep(() => {
    s.ball([0.115, h + 0.065, 0.238], [0.046, 0.052, 0.038], rope, { skin: 'hips', seg: 8, rows: 5, hatch: 0.8 }); const cs = ['hips', 'seil0', 'seil1', 'seil2']; s.tube([[0.115, h + 0.05, 0.24], ...end], 0.0235, rope, { skin: cs, seg: 6, steps: 8, hatch: 0.75 }); const p1 = end[1]!, p2 = end[2]!; for (let i = 0; i < 4; i++) { const t = i / 4, q = (k: number): V3 => [lerp(p1[0], p2[0], k), lerp(p1[1], p2[1], k), lerp(p1[2], p2[2], k)]; s.loft([{ p: q(t), r: 0.037 }, { p: q(t + 0.12), r: 0.046 }, { p: q(t + 0.24), r: 0.037 }], i % 2 ? white : wool, { skin: ['seil1', 'seil0'], seg: 7, caps: true, crease: 60, noOcc: true }); }
    strands(s, rope, [-1, 0, 1].map((i) => ({ pts: [end[3]!, add(end[3]!, [i * 0.02, -0.05, 0.005]), add(end[3]!, [i * 0.03, -0.11, 0.01])] as V3[], r: 0.02 })), 'seil2');
    { const q = add(rig.at('hips'), [-0.225, 0.02, 0.05]); hoop(s, q, 0.045, 0.008, bronze, 'hips', { rot: [0, 1.2, 0], n: 9 }); box(s, add(q, [0, -0.13, 0]), [0.01, 0.09, 0.01], bronze, 'hips'); box(s, add(q, [0, -0.2, 0.03]), [0.009, 0.022, 0.026], bronze, 'hips'); }
  });
  // Kopf: Mähne steht nach hinten und zur Seite, Koteletten, kahler Fleck
  visage(s, face); const fs = shapeOf(face), at = onHead(s, fs, 0); hairCap(s, white, { r: 1.05, front: 0.32, back: 1 }); let id = 0;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) { const a = 1.15 + (i / (8 - row)) * (2 * PI - 2.3), y = 0.62 - row * 0.36, q = at(a, y), l = 0.075 + 0.045 * Math.abs(Math.sin(++id * 2.3)), w = Math.sin(a), z = Math.cos(a); lock(s, white, [[q[0] * 0.95, q[1] + 0.02, q[2]], [q[0] + w * l * 0.7, q[1] + 0.02 - row * 0.012, q[2] + z * l * 0.7 - 0.01], [q[0] + w * l * 0.95, q[1] - 0.05, q[2] + z * l * 0.95 - 0.015], [q[0] + w * l * (0.9 + 0.35 * (id % 2)), q[1] - 0.1 - 0.05 * (id % 3), q[2] + z * l * 1.05 - 0.02]], 0.043, { flat: 0.75 }); }
  s.both(() => { for (const [y, l] of [[0.0, 0.09], [-0.3, 0.1]] as const) { const q = at(1.05, y); lock(s, white, [q, [q[0] * 1.12, q[1] - l * 0.4, q[2] + 0.02], [q[0] * 1.0, q[1] - l, q[2] + 0.045]], 0.033, { flat: 0.65 }); } }); faceLine(s, fs, [[-0.5, 0.58], [-0.1, 0.63], [0.45, 0.57]], 0.006, { c: '#a9775f', noise: 0 }, 0.003);
  // Handglocke: gedrechselter Griff, Schulter, weiter Schlagring, Zierreifen; der Klöppel hängt frei darin
  s.weapon('R', (k) => { lathe(s, [0, 0, 0], [[0.012, -0.12], [0.027, -0.105], [0.024, -0.075], [0.017, -0.05], [0.02, 0.0], [0.017, 0.05], [0.026, 0.065]], wood('#7a5a3c', '#573f2a'), k, { seg: 8 });
    s.loft(([[0.066, 0.03], [0.08, 0.062], [0.115, 0.088], [0.19, 0.103], [0.26, 0.126], [0.295, 0.158], [0.31, 0.166], [0.3, 0.14], [0.2, 0.09]] as const).map(([y, r]): Ring => ({ p: [0, y, 0], r })), bell, { skin: k, seg: 14, crease: 32, noOcc: true, hatch: 1.4 }); for (const [y, r] of [[0.13, 0.095], [0.262, 0.131]] as const) hoop(s, [0, y, 0], r, 0.0075, bronze, k, { rot: [PI / 2, 0, 0], n: 14 }); });
  s.keep(() => {
    s.tube([clap, add(clap, [0, 0, 0.16])], 0.009, lth, { skin: 'klopf0', seg: 5, steps: 1, noOcc: true }); s.ball(add(clap, [0, 0, 0.18]), 0.034, lth, { skin: 'klopf0', seg: 8, rows: 5, noOcc: true });
  });
  thaw(s, [2.3, 2.65, 3.0].map((a) => [Math.sin(a) * 0.315, 0.21, Math.cos(a) * 0.315]), 0.08, 0.014, [cc[3]! + '2']);
  return { key: 'npc_guest_belfry', geometry: s.finish(), rig, style: 'sword', height: 1.86, tip: [0, 0, 0.32], gait: { sway: 1.4, bob: 1.1, swing: 0.1, swingR: 0.1 }, opts: { handL: 'up', wide: 0.05, toeOut: 0.32 },
    rest: [
      gest(3.6, { u: 0.4, R: [-0.4, 0.05, 0.62], dR: [0.35, -0.75, 0.5] }, ...[0, 1, 2, 3, 4].map((i): Key2 => ({ u: 0.7 + i * 0.32, R: [-0.4 + (i % 2 ? 0.1 : -0.08), 0.08, 0.64], dR: [i % 2 ? 0.75 : -0.6, -0.75, 0.3], chest: [0, i % 2 ? 0.05 : -0.05, 0] })), ...stay({ u: 2.4, R: [-0.4, -0.1, 0.6], dR: [0, -1, 0.15], head: [0.06, -0.35, -0.3] }, 3.1)), // läutet und lauscht dem Klang nach
      gest(3.6, ...stay({ u: 0.6, head: [0.1, -0.5, -0.32], chest: [0.12, -0.2, 0], spine: [0.1, -0.08, 0], hip: [0, -0.05, 0.05] }, 2.2, { head: [0.14, -0.55, -0.36] }), { u: 2.7, head: [-0.1, 0.1, 0.05], chest: [-0.04, 0, 0] }, { u: 2.95, head: [0.14, 0.1, 0] }, { u: 3.2, head: [-0.02, 0.1, 0] }), // beugt sich vor: „Wie bitte?“, dann nickt er
      gest(3.8, ...stay({ u: 0.7, R: [-0.1, -0.14, 0.66], dR: [0.95, -0.2, 0.2], head: [0.26, -0.1, 0] }, 1.6, { dR: [0.9, 0.3, 0.25] }), { u: 2, L: [0.0, -0.2, 0.62], dL: [-0.3, 0, 1], R: [-0.1, -0.2, 0.62], dR: [0.9, -0.1, 0.3] }, { u: 2.3, L: [-0.06, -0.18, 0.66] }, { u: 2.6, L: [0.04, -0.2, 0.6] }, { u: 2.9, L: [-0.06, -0.18, 0.66], head: [0.3, -0.05, 0] }), // besieht die Glocke und reibt sie blank
    ],
    ...poised({ hip: [-0.03, -0.035, 0], hipR: [-0.02, -0.06, 0.02], spine: [0.02, 0, 0], chest: [0.05, -0.04, 0.03], head: [0.04, -0.2, -0.16], R: [-0.4, -0.38, 0.5], dR: [-0.1, -1, 0.15], L: [-0.03, 0.4, 0.06], dL: [-0.4, 0.2, 0.9], fR: [-0.03, 0, -0.03], fL: [0.03, 0, 0.07] }, { L: [0.4, -0.18, 0.6], dL: [0.2, 0.3, 1], head: [-0.06, 0.02, 0.03], chest: [-0.02, 0.06, 0] }, 3.4, { L: [0.44, -0.32, 0.54], head: [0.1, 0.04, -0.03] }) };
};
type Key2 = import('../anim/pose').Key;
const Q = new Quaternion(), Z = new Vector3(0, 0, 1);
export const GUESTS_VALTHERIS: Record<string, Builder> = { npc_guest_archive: tempered(henrike, { seed: 7.1, lean: 0.32, smile: 0.2, beam: 0.6, lids: 0.06, brows: 0.2, tilt: 0.1, gaze: 1.3 }), npc_guest_belfry: tempered(anselm, { seed: 10.4, smile: 0.3, beam: 0.9, lids: 0.08, brows: 0.3, gaze: 0.8 }) };
