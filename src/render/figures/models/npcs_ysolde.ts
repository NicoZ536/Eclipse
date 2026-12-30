/** Ysolde, Archivarin: hagere alte Gelehrte, genau und neugierig. Um die Schultern liegt ein Kragen aus beschriebenen Blättern, dazu ein tintenblaues Gewand, ein weißer Dutt voller Schreibfedern, Brille, Rollenköcher auf dem Rücken und das aufgeschlagene Buch, das sie zu Ende schreiben will. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { boot, fist, torso } from '../parts/body';
import { dye, eased, facePoint, fleshOf, hairOf, hairShell, live, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { PI, book, feather, hoop, lathe, lerp, openBook, poised, scroll, sleeve, trunk, wrap, writ } from './npcs_parts';
import { robeSkirt } from './npcs_robe';

const FACE: Person = { tone: '#dcb296', deep: '#8f6150', warm: '#cf7f6e', iris: '#8fb2c9', rim: '#3a566e', brow: '#d9d4c8', lips: '#ab6f62', lipLow: '#b97f70', age: 1, own: 0.52, throat: 0.86,
  build: { wide: -0.06, jaw: -0.12, chin: 0.7, nose: [1.35, 0.82, 1.1], cheek: 1.1, gaunt: 0.9, open: 0.9, browW: 0.8, browTilt: -0.55, browUp: 0.022, lip: 0.7,
    /* hellwach hinter der Brille: klein, rund und eng, blasse Iris, tiefe Säcke, gespitzter schmaler Mund */ eye: { w: 0.84, gap: -0.004, up: 1.06, low: 1.12, peak: 0.88, arc: 1.15, slant: -0.008, hood: 0.3, fold: 1.25, bag: 1, line: 0.5, lash: 0.35, ink: '#5a4a48', iris: 0.86, pupil: 0.8, core: '#dfe6e2', coreMix: 0.5, ring: 0.76 }, brow: { arch: 2, end: 1.5, from: 0.008 }, mouth: { w: 0.8, up: 0.55, low: 0.8, bow: 0.4, smile: -0.006, skew: 0.003, round: 1.3 } } };
const page: Paint = dye('#f0e4c4', '#d6c294', { noise: 0.12 }), ink: Paint = { c: '#2f2b48', noise: 0, raw: true, ao: false };

/** Kragen aus beschriebenen Blättern: zwei versetzte Kränze, jedes Blatt leicht gewellt, mit wenigen Schriftzeilen. */
function pageCollar(s: Sculpt, o: { r0: number; r1: number; y: number; rows: { n: number; len: number; w: number; from: number; tone: Paint }[] }) {
  const sw = s.rig.body.shW / 0.172, skin: Skin = (x, y) => { const k = Math.min(0.7, Math.max(0, (Math.abs(x) - 0.13) * 6)) * (y < 1.42 ? 1 : 0.6); return ['chest', 1 - k, x > 0 ? 'armL' : 'armR', k]; };
  o.rows.forEach((row, j) => { for (let i = 0; i < row.n; i++) { const a = lerp(0.36, 2 * PI - 0.36, (i + (j % 2 ? 0.5 : 0)) / (row.n - (j % 2 ? 0 : 1))), sa = Math.sin(a), ca = Math.cos(a), z = Math.sin(i * 5.1 + j * 2.3), l = row.len * (1 + 0.12 * z) * (1 + 0.12 * Math.abs(sa)), tilt = 0.16 * z; if (a > 2 * PI - 0.3) continue;
    const fn = (u: number, v: number): V3 => { const x = (u - 0.5) * row.w * (1 + 0.12 * v), k = Math.sin(Math.min(1, v * 1.02) * PI * 0.5), r = lerp(row.from, o.r1 + 0.012 * (1 - j), k ** 0.85) + 0.007 * Math.sin(u * PI * 2 + i) * v, q = r * (Math.abs(sa) * sw * 1.17 + (1 - Math.abs(sa)) * (ca > 0 ? 0.86 : 0.8)), X = x + tilt * v * l; return [sa * q + ca * X, o.y - 0.012 * j * -1 - l * (0.1 * v + 0.9 * v ** (2.1 + 1.1 * Math.abs(sa))) + 0.006 * Math.cos(u * PI * 3) * v, ca * q - sa * X - 0.012]; };
    s.cloth(fn, i % 2 ? row.tone : { ...row.tone, c: '#dccba0', c2: '#c2ac7a' }, { skin, nu: 2, nv: 4, from: [0, o.y - 0.25, 0], thick: 0.006, crease: 60, hatch: 0, noOcc: j > 0 });
    for (let q = 0; q < 3; q++) { const v = 0.42 + q * 0.17, e = (q + i) % 3 === 2 ? 0.55 : 0.84; s.crack(fn, [[0.16, v], [0.16 + (e - 0.16) * 0.5, v + 0.006], [e, v]], 0.0052, ink, { skin, from: [0, o.y - 0.25, 0], lift: 0.005, even: true }); } } });
}

export const ysolde: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.172, hipW: 0.1, spine: 0.125, chest: 0.16, neckH: 0.225, neck: 0.065, head: 0.248, armU: 0.265, armL: 0.25, legU: 0.41, legL: 0.41 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const robe = { y0: h + 0.05, y1: 0.03, r0: [0.135, 0.115] as [number, number], r1: [0.31, 0.32] as [number, number], n: 8, segs: 3 }, rc = skirtChains(rig, robe);
  const long: V3[] = [[0.075, 1.3, 0.19], [0.1, 1.14, 0.205], [0.115, 0.96, 0.225], [0.125, 0.76, 0.25], [0.135, 0.56, 0.275], [0.145, 0.36, 0.305]], short: V3[] = [[-0.075, 1.3, 0.19], [-0.1, 1.14, 0.205], [-0.112, 0.98, 0.222], [-0.12, 0.8, 0.245]];
  rig.chain('writl', 'chest', long, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); rig.chain('writs', 'chest', short, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.92)), form = { chest: 0.98, waist: 0.98, depth: 0.95, bust: 0.35 }, core = trunk(s, form), blue = dye('#4a5f88', '#334569', { noise: 0.2 }), deep = dye('#2a3558', '#1d2542', { noise: 0.2 }), wine = dye('#6f4a58', '#4e3340'), sand = dye('#a98d61', '#7d6544', { noise: 0.2 }), grey = hairOf('#cfcabd', '#f3eee1'), lth = dye('#75533a', '#523826', { noise: 0.24 }), cream = dye('#e6d7ae', '#c8b27f'), ochre = dye('#c28f3c', '#94682a'), gold = plateOf('#d9ab4f', '#a0742f'), quill = dye('#f3ead3', '#8fa3c4');
  torso(s, blue, form); s.both(() => boot(s, lth, { shaft: 0.2, sole: dye('#2a1d17') }));
  // Unterrock sandfarben, darüber das tintenblaue Gewand mit breitem Goldsaum, vorn aufgeschlagen
  robeSkirt(s, rc, sand, { ...robe, part: [-1.5, 0.35], folds: 7, depth: 0.12, nu: 10, nv: 4 });
  const gown = robeSkirt(s, rc, blue, { ...robe, part: [-0.28, 2 * PI - 1.0], folds: 5, depth: 0.27, nu: 28, nv: 6, hem: ochre, hemW: 0.05, edge: cream, lap: (t) => 0.02 + 0.02 * t ** 8, rise: (a) => 0.2 * Math.exp(-(((a + 0.28) / 0.5) ** 2)) + 0.16 * Math.exp(-(((a - 2 * PI + 1.0) / 0.45) ** 2)) + 0.022 * Math.sin(a * 3 + 1) + 0.02 });
  s.fine(() => s.seam(gown.fn, Array.from({ length: 9 }, (_, i): [number, number] => [0.04 + i * 0.115, 0.9]), 0.004, { skin: gown.skin, from: [0, h - 0.3, 0], lift: 0.006, paint: cream }));
  s.both((sd) => { sleeve(s, blue, { r0: 0.074, r1: 0.06, bell: 0.13, puff: 0.12, cuff: cream, cuffLen: 0.09, lining: wine, folds: 1.4 }); fist(s, fleshOf(FACE), { size: 0.9 }); if (sd < 0) s.fine(() => { const p = rig.at('handL'); s.ball([p[0] + 0.012, p[1] - 0.09, p[2] + 0.04], [0.012, 0.014, 0.012], ink, { skin: 'handL', seg: 6, rows: 4, noOcc: true, line: false }); }); }); // Tinte an den Fingern
  wrap(s, deep, core, { t0: 0.02, t1: 0.86, az: [-0.55, 0.55], grow: 0.014, nu: 6, nv: 5, edge: ochre, edgeW: 0.07 }); for (let i = 0; i < 5; i++) s.ball(core(0, 0.14 + i * 0.14, 0.024), [0.012, 0.012, 0.008], gold, { skin: ['chest', 'spine'], seg: 7, rows: 4, noOcc: true });
  // Bahnen: links bis zum Knie, rechts kurz und eingerissen; darüber der Blätterkragen
  s.keep(() => {
    writ(s, 'writl', long, 0.06, ink, { lines: 9, hem: ochre }); writ(s, 'writs', short, 0.056, ink, { lines: 5, wear: 0.22 });
    pageCollar(s, { r0: 0.08, r1: 0.262, y: n[1] + 0.022, rows: [{ n: 13, len: 0.24, w: 0.125, from: 0.1, tone: page }, { n: 10, len: 0.135, w: 0.125, from: 0.075, tone: { ...page, c: '#fbf2da', c2: '#e6d4a8' } }] });
  });
  s.cloth((u, v) => { const a = lerp(0.42, 2 * PI - 0.42, u), r = lerp(0.064, 0.098, v ** 1.5), f = 0.5 + 0.5 * Math.cos(a); return [Math.sin(a) * r, n[1] + 0.02 + 0.055 * Math.sin(Math.min(1, v * 1.3) * PI * 0.5) - 0.03 * f - 0.028 * v ** 3, Math.cos(a) * r - 0.012]; }, blue, { skin: ['neck', 'chest'], nu: 14, nv: 3, from: [0, n[1], 0], side: -1, thick: 0.01, hem: ochre, hemW: 0.2, inner: 0.8 }); s.gem([0, n[1] - 0.085, 0.142], 0.026, 0.032, gold, { skin: 'chest', noOcc: true });
  // Gürtel: Buch mit Schließe, Tintenfass, Siegelstempel
  s.keep(() => {
    belt(s, lth, { y: h + 0.06, r: [0.146, 0.126], h: 0.028, buckle: gold }); book(s, [0.22, h - 0.1, 0.05], [0.074, 0.104, 0.042], wine, 'hips', { rot: [0.08, 1.3, 0.1], clasp: gold }); s.tube([[0.15, h + 0.06, 0.05], [0.212, h, 0.05]], 0.011, lth, { skin: 'hips', seg: 4, steps: 2 });
    lathe(s, [-0.19, h - 0.05, 0.06], [[0.02, -0.055], [0.04, -0.044], [0.042, -0.005], [0.018, 0.012], [0.026, 0.03]], deep, 'hips', { seg: 9 }); lathe(s, [-0.19, h - 0.05, 0.06], [[0.026, 0.02], [0.026, 0.032]], gold, 'hips', { seg: 8 }); s.fine(() => { lathe(s, [-0.165, h - 0.06, -0.05], [[0.012, -0.05], [0.02, -0.044], [0.02, -0.03], [0.009, -0.02], [0.012, 0.03], [0.016, 0.04]], gold, 'hips', { seg: 8 }); });
    // Rollenköcher quer über dem Rücken
    s.at([0.04, 1.17, -0.235], [0.14, 0, 0.58], 1.2, () => { lathe(s, [0, 0, 0], [[0.05, -0.25], [0.068, -0.24], [0.068, -0.18], [0.06, -0.17], [0.065, 0.13], [0.077, 0.14], [0.077, 0.18], [0.06, 0.185]], lth, 'chest', { seg: 10 }); for (const y of [-0.21, 0.16]) lathe(s, [0, y, 0], [[0.079, -0.011], [0.079, 0.011]], gold, 'chest', { seg: 10 }); for (const [x, z, l, r] of [[0.028, 0.012, 0.15, 0.029], [-0.026, 0.02, 0.1, 0.027], [-0.004, -0.028, 0.2, 0.03]] as const) scroll(s, [x, 0.13 + l, z], r, 0.12, 'chest', { rot: [z * 5, 0, -x * 5], tie: r > 0.028 ? wine : ochre, paint: page }); });
  });
  // Kopf: hoher Dutt mit Federn, Strähnen, runde Brille
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, grey, { line: (a) => lerp(0.84, 0.42, Math.min(1, a / 1.4) ** 1.7) - 0.24 * Math.max(0, a - 1.6), grow: 0.05, n: 13, rib: 0.016, nu: 28, nv: 7 });
  });
  const bun: V3 = [0, c[1] + H * 0.985, c[2] - H * 0.25]; // sitzt auf dem Haar auf
  s.keep(() => {
    s.at(bun, [-0.55, 0, 0], 1.3, () => { s.ball([0, 0.026, 0], [0.066, 0.052, 0.062], grey, { skin: 'head', seg: 11, rows: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; s.horn([[Math.sin(a) * 0.066, -0.006, Math.cos(a) * 0.063], [Math.sin(a + 0.7) * 0.07, 0.04, Math.cos(a + 0.7) * 0.066], [Math.sin(a + 1.6) * 0.02, 0.084, Math.cos(a + 1.6) * 0.02]], 0.026, i % 2 ? grey : { ...grey, c: '#f3eee1' }, { skin: 'head', seg: 5, steps: 4, flat: 0.8, taper: 3, noOcc: true }); } hoop(s, [0, -0.02, 0], 0.05, 0.017, grey, 'head', { rot: [PI / 2, 0, 0], n: 12, seg: 6 }); });
    tress(s, FACE, grey, [[0.9, 0.7, 0.05], [1.05, 0.5, 0.075], [1.0, 0.28, 0.08], [1.1, 0.12, 0.06]], 0.045); tress(s, FACE, grey, [[-0.85, 0.74, 0.05], [-1.1, 0.52, 0.08], [-1.0, 0.36, 0.09]], 0.04);
  });
  s.keep(() => {
    feather(s, [[-0.02, bun[1] - 0.05, bun[2] - 0.01], [-0.1, bun[1] + 0.11, bun[2] - 0.05], [-0.21, bun[1] + 0.18, bun[2] - 0.11], [-0.34, bun[1] + 0.17, bun[2] - 0.14]], 0.058, quill, 'head', { side: [0.35, 0.75, 0.55] }); feather(s, [[-0.01, bun[1] - 0.07, bun[2] - 0.02], [0.1, bun[1] + 0.1, bun[2] - 0.03], [0.17, bun[1] + 0.2, bun[2] - 0.06]], 0.034, wine, 'head', { side: [-0.5, 0.5, 0.7], n: 6 });
    { const f = facePoint(s, FACE); s.both(() => { const q = f(0.162, 0.485, 0.075); hoop(s, q, H * 0.108, H * 0.0115, gold, 'head', { rot: [0, 0.3, 0], n: 14, seg: 5 }); s.tube([[q[0] + H * 0.104, q[1] + H * 0.02, q[2] - H * 0.03], [c[0] + H * 0.36, q[1] + H * 0.03, c[2] - H * 0.04]], H * 0.01, gold, { skin: 'head', seg: 4, steps: 1, noOcc: true }); }); const q = f(0.062, 0.5, 0.085); s.tube([[q[0], q[1], q[2]], [0, q[1] + H * 0.018, q[2] + H * 0.045], [-q[0], q[1], q[2]]], H * 0.0105, gold, { skin: 'head', seg: 5, steps: 4, noOcc: true }); }
  });
  s.held('L', (k) => s.at([-0.05, 0.035, 0.05], [0.32, 0.25, 0.05], 1.42, () => openBook(s, 1, wine, k, ink)));
  s.weapon('R', (k) => feather(s, [[0, -0.06, 0], [0, 0.06, 0], [0.02, 0.22, 0], [0.09, 0.36, 0]], 0.042, quill, k, { side: [0, 0, 1] }));
  return { key: 'npc_ysolde', geometry: s.finish({ ao: 0.85 }), rig, style: 'focus', height: 1.78, tip: [0, 0, 0.2], gait: { sway: 0.7, bob: 0.7, swing: 0.1, swingR: 0.2, stride: 0.55, lift: 0.5 }, opts: { handL: 'up' }, extra: (x) => live(x, { seed: 4.4, smile: 0.15, beam: 0.45, lids: 0.1, brows: 0.35, tilt: 0.2, gaze: 1.5 }),
    ...poised({ hip: [0, -0.02, 0], hipR: [0.03, 0.06, 0.02], spine: [0.12, 0, 0], chest: [0.12, 0.06, 0.03], head: [0.04, 0.14, 0.05], R: [-0.1, -0.42, 0.5], dR: [-0.2, 0.9, -0.3], L: [-0.02, -0.5, 0.6], dL: [0, 0, 1], fR: [-0.01, 0, -0.03], fL: [0.01, 0, 0.05] }, { R: [-0.3, -0.12, 0.62], dR: [-0.15, 0.98, 0.1], head: [-0.12, 0.02, -0.05], spine: [0.06, 0, 0] }, 3.6, { R: [-0.42, -0.18, 0.58], head: [-0.06, -0.1, -0.02] }) };
};
