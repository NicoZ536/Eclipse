/** Aldric: alter Ritter der Bärenwache. Ein Bärenfell liegt mit Schädel und Pranken über seinen Schultern, davor ein großer gevierter Rundschild mit Bärentatze; eisgrauer Zopfbart, brünierter Stahl, Waffenrock in Ocker. */
import type { Builder } from './index';
import { bipedRig, body, type V3 } from '../core/rig';
import { SEAM, Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import { arm, bone, boot, fist, leather, leg, tinted, torso } from '../parts/body';
import { dye, eased, fullBeard, hairOf, hairShell, live, moustache, person, plait, plateOf, tress, mark, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { peltCollar, tufts } from '../parts/pelt';
import { belt, cape, capeChains, cuirass, gauntlet, greave, pauldron, vambrace } from '../parts/gear';
import { gorget } from '../parts/helms';
import { sword } from '../parts/weapons';
import { PI, banner, bannerChain, lerp } from './soulcaller_parts';
import { keyOf } from './companions_parts';

const FACE: Person = { tone: '#cf9d80', deep: '#8f5a48', warm: '#c9705a', iris: '#4f7396', rim: '#22344a', brow: '#e4ded0', lips: '#a8685a', lipLow: '#b67a69', age: 1, own: 0.5,
  build: { wide: 0.05, jaw: 0.14, nose: [1.3, 1.35, 0.7], ridge: 1.2, cheek: 0.7, gaunt: 0.45, open: 0.82, browW: 1.5, browTilt: 0.35 } };
const TRIM = ['#8b7a56', '#a58a55', '#bb9850', '#c9a14e', '#dbb054', '#ecc46a'];

/** Bärenschädel im Fell, Oberkiefer mit Zähnen; ruht auf der linken Schulter und schaut nach vorn außen. */
function bearHead(s: Sculpt, pelt: Paint, pale: Paint, ivory: Paint) {
  const p = s.rig.at('armL'), sk: Skin = ['shL', 'chest'], o = { skin: sk, crease: 48 }; s.at([p[0] + 0.005, p[1] + 0.12, 0.05], [-0.22, 0.12, -0.14], 1.36, () => {
    s.loft([{ p: [0, -0.02, -0.14], r: [0.05, 0.04] }, { p: [0, 0.006, -0.07], r: [0.098, 0.074] }, { p: [0, 0.014, 0.0], r: [0.106, 0.082] }, { p: [0, 0.01, 0.05], r: [0.088, 0.07] }, { p: [0, -0.004, 0.088], r: [0.056, 0.052] }, { p: [0, -0.014, 0.14], r: [0.045, 0.038], n: 2.5 }, { p: [0, -0.016, 0.178], r: [0.037, 0.032], n: 2.6 }, { p: [0, -0.016, 0.194], r: [0.02, 0.018] }], pelt, { ...o, seg: 11, caps: true, shade: (a, v) => 1 + 0.2 * Math.sin(a * 5 + v * 9) });
    s.loft([{ p: [0, 0.03, 0.08], r: [0.024, 0.02] }, { p: [0, 0.012, 0.13], r: [0.028, 0.022] }, { p: [0, 0.006, 0.176], r: [0.024, 0.016] }], pale, { ...o, seg: 7, caps: true, noOcc: true });
    s.ball([0, 0.002, 0.196], [0.021, 0.015, 0.013], { c: '#241c26', raw: true, noise: 0 }, { ...o, seg: 7, rows: 4, noOcc: true });
    s.both2(() => { s.loft([{ p: [0.06, 0.066, -0.03], r: [0.03, 0.012] }, { p: [0.076, 0.1, -0.036], r: [0.036, 0.016] }, { p: [0.082, 0.124, -0.04], r: [0.018, 0.01] }], pelt, { ...o, seg: 8, caps: true }); s.ball([0.075, 0.098, -0.022], [0.021, 0.021, 0.006], pale, { ...o, seg: 7, rows: 3, noOcc: true, line: false });
      s.tube([[0.028, 0.036, 0.082], [0.046, 0.042, 0.066], [0.064, 0.03, 0.05]], 0.006, { c: '#20171f', raw: true, noise: 0 }, { ...o, seg: 4, steps: 3, noOcc: true, line: false }); s.ball([0.044, 0.056, 0.062], [0.026, 0.012, 0.02], pelt, { ...o, seg: 6, rows: 3, noOcc: true, line: false });
      for (const [x, z, l] of [[0.024, 0.176, 0.044], [0.036, 0.15, 0.024], [0.041, 0.12, 0.02]] as const) s.horn([[x, -0.03, z], [x + 0.003, -0.03 - l * 0.6, z + 0.004], [x, -0.032 - l, z - 0.002]], 0.009, ivory, { ...o, seg: 5, steps: 2, noOcc: true, line: false }); });
  });
}
/** Pranke des Fells: läuft von der Schulter zur Brust, Krallen hängen über der Fibel. */
function paw(s: Sculpt, pts: V3[], pelt: Paint, claw: Paint) {
  const sk: Skin = ['chest', 'spine']; s.tube(pts, (t) => 0.05 - 0.012 * Math.sin(t * PI) + 0.01 * t ** 5, pelt, { skin: sk, seg: 8, steps: 8, flat: 0.62, hatch: 0.2 }); const e = pts[pts.length - 1]!; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.024; s.ball([e[0] + x, e[1] - 0.014, e[2] + 0.012], [0.015, 0.022, 0.016], pelt, { skin: sk, seg: 6, rows: 4, noOcc: true }); s.horn([[e[0] + x, e[1] - 0.026, e[2] + 0.02], [e[0] + x * 1.1, e[1] - 0.05, e[2] + 0.024], [e[0] + x * 1.1, e[1] - 0.068, e[2] + 0.012]], 0.0085, claw, { skin: sk, seg: 5, steps: 3, noOcc: true, line: false }); }
}
/** Gevierter Rundschild: Felder in Ocker und Knochenweiß, Bärentatze, Eisenrand mit Hiebkerben, Buckel. Rahmen held('L'). */
export function bearShield(s: Sculpt, sk: string, R: number, a: Paint, b: Paint, iron: Paint, ink: Paint) {
  const o = { skin: sk, noOcc: true }, rim = (w: number) => R * (1 + 0.01 * Math.sin(w * 7) - 0.12 * Math.exp(-(((w - 0.72) / 0.11) ** 2)) - 0.05 * Math.exp(-(((w - 3.9) / 0.09) ** 2))), dome = (r: number) => 0.09 - 0.1 * (r / R) ** 2, at = (w: number, v: number): V3 => { const r = lerp(R * 0.06, rim(w), v); return [Math.sin(w) * r, Math.cos(w) * r, dome(r)]; };
  for (let i = 0; i < 4; i++) s.plate((u, v) => at((i + u) * PI * 0.5, v), i % 2 ? b : a, { ...o, trimPaint: iron, nu: 5, nv: 4, trim: 0.055, side: 1, thick: 0.013, raise: 0.012, hatch: i % 2 ? 0.2 : 1.3 });
  const rand = Array.from({ length: 25 }, (_, i): V3 => { const w = (i / 24) * 2 * PI, r = rim(w); return [Math.sin(w) * r, Math.cos(w) * r, dome(r) + 0.006]; }); s.tube(rand, 0.021, iron, { ...o, seg: 6, steps: 24, caps: false });
  s.later(() => { const back = s.begin({ ...o }), pa = leather('#54402f'), mid = s.vert([0, 0, 0.05], pa, sk); let prev = -1; for (let i = 0; i <= 18; i++) { const q = at((i / 18) * 2 * PI, 0.99), id = s.vert([q[0], q[1], q[2] - 0.004], pa, sk); if (prev >= 0) s.tri(mid, id, prev); prev = id; } s.end(back); });
  // Tatze: Ballen und vier Zehen mit Krallen als Bemalung, je Fläche flach auf der Wölbung
  const flat = (u: number, v: number): V3 => { const x = (u - 0.5) * 2 * R, y = (0.5 - v) * 2 * R; return [x, y, dome(Math.hypot(x, y))]; }, blot = (cx: number, cy: number, rx: number, ry: number, tilt = 0, dent = 0) => s.patch(flat, [0.5 + cx, 0.5 - cy], Array.from({ length: 12 }, (_, i): [number, number] => { const w = (i / 12) * 2 * PI, k = 1 - dent * Math.max(0, -Math.cos(w)) ** 2, x = Math.sin(w) * rx * k, y = Math.cos(w) * ry * k; return [0.5 + cx + x * Math.cos(tilt) + y * Math.sin(tilt), 0.5 - (cy + y * Math.cos(tilt) - x * Math.sin(tilt))]; }), ink, { skin: sk, side: -1, lift: 0.0235 });
  blot(0, -0.1, 0.19, 0.13, 0, 0.35); for (const [x, y, t] of [[-0.22, 0.07, -0.5], [-0.08, 0.16, -0.15], [0.08, 0.16, 0.15], [0.22, 0.07, 0.5]] as const) { blot(x, y, 0.052, 0.075, t); s.patch(flat, [0.5 + x * 1.22, 0.5 - y * 1.0 - 0.115], [[0.5 + x * 1.12 - 0.022, 0.5 - y - 0.085], [0.5 + x * 1.12 + 0.022, 0.5 - y - 0.085], [0.5 + x * 1.4, 0.5 - y - 0.175]], ink, { skin: sk, side: -1, lift: 0.0235 }); }
  for (let i = 0; i < 8; i++) { const q = at(PI / 8 + i * PI * 0.25, 0.86); s.fine(() => s.ball([q[0], q[1], q[2] + 0.016], [0.013, 0.013, 0.009], iron, { ...o, seg: 6, rows: 4, line: false })); }
  s.fine(() => { for (const [x, y, w, l] of [[-0.2, 0.22, 0.8, 0.13], [0.24, -0.18, 0.5, 0.16], [0.12, 0.3, -0.7, 0.1]] as const) s.crack(flat, [[0.5 + x - Math.cos(w) * l * 0.5, 0.5 - y - Math.sin(w) * l * 0.5], [0.5 + x, 0.5 - y], [0.5 + x + Math.cos(w) * l * 0.5, 0.5 - y + Math.sin(w) * l * 0.5]], 0.005, SEAM, { skin: sk, side: -1, lift: 0.0245 }); }); // Hiebspuren
}

export const aldric: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.236, hipW: 0.12, neckH: 0.212, neck: 0.084, head: 0.254, armU: 0.29, armL: 0.268, legU: 0.415, legL: 0.41 })), hip = rig.body.hipH, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const shape = { y1: 0.36, w0: 0.27, w1: 0.44, z0: -0.2, z1: -0.36, cols: 3, segs: 4 }, cn = capeChains(rig, shape), front: V3[] = [[0, hip + 0.05, 0.158], [0, hip - 0.15, 0.192], [0, hip - 0.32, 0.207], [0, hip - 0.5, 0.212]]; bannerChain(rig, 'rock', 'hips', front, [0, 0, 1], { pad: 0.06, stiff: 0.08 }); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.87)), st = plateOf('#7d8492', '#525866'), worn = plateOf('#8b8a86', '#5f5e60', { noise: 0.25 }), tr = plateOf(TRIM[t]!, undefined, { metal: 0.6 }), mail = plateOf('#5b5d68', '#41424d', { noise: 0.5, metal: 0.25 }), lth = dye('#4f3626', '#35241b', { noise: 0.24 }), tan = dye('#8a6240', '#65452d', { noise: 0.24 }), tab = tinted('#c6c6d0', '#8c8c98'), pale = dye('#e2d6b8', '#bfae88'), pelt = dye('#6b4c33', '#4c3524', { noise: 0.35, stipple: true }), tip = dye('#9c774e', '#c19a69', { noise: 0.3, stipple: true }), tipDark = dye('#7d5b3b', '#9a7449', { noise: 0.3, stipple: true }), grey = hairOf('#c9c4b9', '#efeae0'), ivory = bone('#e8dcbc', '#c4b287', { raw: true });
  torso(s, mail, { chest: 1.02, waist: 1.12, depth: 1.08, belly: 0.35 });
  s.both((sd) => {
    arm(s, mail, { r: 1.14, muscle: 1.1 }); leg(s, tan, { r: 1.14 }); fist(s, lth, { size: 1.16 }); boot(s, lth, { sole: dye('#241a16'), shaft: 0.46, size: 1.2, cuff: tip });
    gauntlet(s, sd < 0 ? st : lth, { trim: tr, k: 1.16 }); vambrace(s, sd < 0 ? st : tan, { trim: tr, k: 1.18, elbow: sd < 0 }); greave(s, worn, { trim: tr, k: 1.18, thigh: t >= 3 });
  });
  cuirass(s, st, { trim: tr, k: 1.04, depth: 1.16, belly: false, low: 0.2, back: false }); s.both(() => { for (const [a0, a1, l] of [[0.5, 1.3, 0.27], [1.36, 2.2, 0.24]] as const) s.plate((u, v) => { const a = lerp(a0, a1, u), q = 1.16 * (1 + v * 0.2), e = 1 - (2 * u - 1) ** 2; return [Math.sin(a) * 0.17 * q, hip + 0.02 - v * l - e * 0.05 * v, Math.cos(a) * 0.145 * q]; }, worn, { skin: ['hips', 'legL'], trimPaint: tr, nu: 4, nv: 3, trim: 0.11, from: [0, hip, 0], thick: 0.013, inner: true, studs: 3, ridge: (u) => 0.012 * Math.exp(-(((u - 0.5) / 0.14) ** 2)) }); }); gorget(s, st, { trim: tr, k: 1.12 });
  belt(s, lth, { buckle: tr, pouch: tan, pouches: 1, r: [0.176, 0.154], h: 0.042 }); s.horn([[-0.2, hip + 0.02, -0.05], [-0.26, hip - 0.1, -0.03], [-0.24, hip - 0.21, 0.06], [-0.16, hip - 0.24, 0.15]], 0.046, ivory, { skin: 'hips', seg: 8, steps: 9, ribs: 0.04, tip: 0.32 }); s.fine(() => s.tube([[-0.19, hip + 0.04, -0.05], [-0.22, hip - 0.06, 0.1], [-0.17, hip - 0.2, 0.14]], 0.006, lth, { skin: 'hips', seg: 4, steps: 6, noOcc: true })); // Horn der Wache
  banner(s, 'rock', tab, front, { w0: 0.13, w1: 0.145, hem: pale, edge: pale, wear: 0.08, folds: 0.5, nu: 6, nv: 6 });
  s.right(() => pauldron(s, st, { trim: tr, size: 1.36 + t * 0.03, layers: 3, flare: 0.36, cap: worn }));
  // Bärenfell: Zottelkragen, Rücken mit Zottelreihen, Schädel links, Pranken über der Brust
  peltCollar(s, pelt, [tip, tipDark], { w: 0.3, d: 0.22, y: n[1] + 0.05, drop: 0.14, cols: 22, len: 0.5, gap: 0.42 }); const back = cape(s, cn, pelt, { ...shape, hem: tip, wear: 0.36, folds: 1.3, nv: 8, nu: 17 }); tufts(s, back, [tip, tipDark, pelt], { rows: 8, cols: 11, len: 0.16, fill: 0.85, w: 0.5 }); bearHead(s, pelt, tip, ivory);
  paw(s, [[0.17, n[1] - 0.02, 0.09], [0.13, n[1] - 0.09, 0.17], [0.05, n[1] - 0.155, 0.212]], pelt, ivory); paw(s, [[-0.17, n[1] - 0.02, 0.09], [-0.12, n[1] - 0.1, 0.17], [-0.045, n[1] - 0.18, 0.208]], pelt, ivory); s.at([0.0, n[1] - 0.128, 0.236], [PI / 2 - 0.15, 0, 0], 1, () => s.loft([[-0.006, 0.03], [0.004, 0.034], [0.01, 0.024], [0.018, 0.012]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), tr, { skin: 'chest', seg: 9, caps: true, crease: 30, noOcc: true }));
  // Kopf: zurückgekämmtes Haar im Knoten, buschige Brauen, Bart mit geflochtener Mitte
  person(s, FACE); mark(s, FACE, [[-0.27, 0.62], [-0.2, 0.52], [-0.21, 0.42], [-0.17, 0.33]], 0.011, { c: '#e8b9a0', raw: true, noise: 0, ao: false, glow: 0.5 });
  hairShell(s, FACE, grey, { line: (a) => lerp(0.86, 0.4, Math.min(1, a / 1.45) ** 1.5) - 0.22 * Math.max(0, a - 1.7), grow: 0.06, n: 9, rib: 0.024, nu: 26, nv: 7, vol: (a, y) => 0.05 * Math.max(0, -Math.cos(a)) * (1 - y) });
  s.both(() => { for (const [a, b] of [[1.15, 0.12], [1.5, 0.0], [1.9, -0.06]] as const) tress(s, FACE, grey, [[a * 0.8, 0.74, 0.05], [a, 0.55, 0.06], [a * 1.2, 0.3, 0.06], [a * 1.3, b, 0.1]], 0.1, { skin: ['head', 'neck'] }); }); s.ball([0, c[1] + H * 0.78, c[2] - H * 0.52], [0.05, 0.052, 0.042], grey, { skin: 'head', seg: 8, rows: 5 }); s.tube([[-0.034, c[1] + H * 0.8, c[2] - H * 0.42], [0, c[1] + H * 0.84, c[2] - H * 0.4], [0.034, c[1] + H * 0.8, c[2] - H * 0.42]], 0.014, lth, { skin: 'head', seg: 5, steps: 4, noOcc: true });
  fullBeard(s, FACE, grey, { len: 0.2, n: 9, r: 0.125, belly: 0.05, taper: 0.4 }); moustache(s, FACE, grey, { len: 1.3, r: 0.064, droop: 1.15 }); const bp: V3[] = [[0, c[1] - 0.075, c[2] + H * 0.62], [0, c[1] - 0.16, c[2] + H * 0.7], [0.004, c[1] - 0.25, c[2] + H * 0.62]]; plait(s, { ...grey, c: '#efeae0' }, (q) => curve(bp, q), 0.034, 'x_jaw', { n: 5, tie: tr, tuft: 0.05 });
  let top = 1; s.weapon('R', (k) => s.at([0, 0, 0], [0, 0.7, 0], 1, () => { top = sword(s, k, wt, { len: 0.84, w: 0.068 }); }));
  s.held('L', (k) => bearShield(s, k, 0.41 + wt * 0.004, tinted('#c4c4ce', '#a0a0ac', 0.95), pale, plateOf('#8d929e', '#646974'), dye('#4a2f22', undefined, { noise: 0.1, ao: false })));
  return { key: keyOf('c_guardian', look), geometry: s.finish({ ao: 0.85 }), rig, style: 'shield', tint: '#c98a2e', height: 1.87, size: 1.02, tip: [0, 0, top], gait: { swingR: 0.35, swing: 0.25, sway: 1.15, bob: 1.2, lift: 0.8, stride: 0.92 }, stance: { spine: [0.13, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.16, 0, 0], L: [0.26, -0.42, 0.56], dL: [0.5, 0.5, 0.72] }, opts: { handL: 'up', wide: 0.04 }, extra: (x) => live(x, { seed: 0.3, smile: 0.05, beam: 0.35, lids: 0.14, brows: -0.1, tilt: -0.25, gaze: 0.8 }) };
};
