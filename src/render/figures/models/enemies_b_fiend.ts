/** Glutteufel der Aschelande: kleiner, geduckter Unhold aus Basaltscherben, Schmelzofen in der Brust, Säulenstümpfe als Schlote auf dem Buckel, ein Horn abgebrochen. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, foreFrame, glow, handFrame, stone } from '../parts/body';
import { about, bump, DARK, lerp, PI, rift } from './enemies_b_bits';
import { FIEND_CLIPS, FIEND_MOVES, swell } from './enemies_b_moves';

type Pal = Record<'basalt' | 'crust' | 'ash' | 'horn' | 'ember' | 'flame', Paint>;
/** Kantiger Bruchstein-Umriss */
const chip = (k: number, sd: number) => (a: number) => 1 + k * Math.cos(a * 3 + sd) + k * 0.7 * Math.sin(a * 5 - sd);

export function emberFiend(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.7, hipW: 0.095, spine: 0.11, chest: 0.13, neckH: 0.15, neck: 0.06, shW: 0.185, shH: 0.14, armU: 0.25, armL: 0.28, legU: 0.34, legL: 0.36, ankle: 0.08, foot: 0.13, head: 0.24 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const tail: V3[] = [[0, hip, -0.1], [0.02, hip - 0.04, -0.27], [0.05, hip + 0.03, -0.42], [0.06, hip + 0.16, -0.52]]; rig.chain('tail', 'hips', tail, { stiff: 0.2, gravity: -2, drag: 3, collide: false });
  const mane: V3[] = [[0, hd[1] + 0.17, -0.15], [0, hd[1] + 0.2, -0.27], [0, hd[1] + 0.24, -0.42]]; rig.chain('mane', 'head', mane, { hair: true, stiff: 0.25, gravity: -5, drag: 3, collide: false }); rig.bone('x_core', 'chest', [0, sh - 0.12, 0.05]);
  const raw = { raw: true, noise: 0.4 }, s = new Sculpt(rig, detail), m: Pal = { basalt: stone('#6a5a62', '#483c48', { ...raw, stipple: false }), crust: stone('#a48e84', '#76645f', { ...raw, stipple: false }), ash: bone('#fbf0d4', '#e4d3aa', { raw: true, noise: 0.1 }), horn: bone('#6a4038', '#ffb866', raw), ember: glow('#ff941a', 0.75, '#ffb52e'), flame: glow('#ff8a14', 0.7, '#ffc648') };
  trunk(s, m, hip, sh); s.both((sd) => limbs(s, m, sd)); chimneys(s, m, sh); about(s, [0, hd[1] - 0.03, -0.05], 1.24, () => fiendHead(s, m)); // übergroß: helle Fratze zwischen glühenden Hornspitzen
  s.tube(tail, (t) => 0.058 * (1 - t * 0.5), m.basalt, { skin: ['hips', 'tail0', 'tail1', 'tail2'], seg: 5, steps: 5, crease: 20 });
  // Schwanzflamme: eine geschwungene Hauptzunge, links unten eine kleine Nebenzunge
  const e = tail[3]!, lick = (l: V3[], r: number) => s.tube(l.map((p) => [e[0] + p[0], e[1] + p[1], e[2] + p[2]] as V3), (t) => r * (1.75 * (t + 0.06) ** 0.55 * (1 - t) ** 0.95 + 0.02), m.flame, { skin: 'tail2', seg: 6, steps: 8, flat: 0.75, noOcc: true });
  lick([[0, -0.05, 0.03], [0.035, 0.09, -0.07], [-0.03, 0.23, -0.06], [0.035, 0.4, -0.16]], 0.1); lick([[0.01, -0.03, 0.01], [-0.07, 0.03, -0.05], [-0.09, 0.15, -0.08]], 0.055);
  for (const [x, l, r, d] of [[0.01, 0.95, 0.055, 0], [-0.075, 0.72, 0.042, -0.02]] as const) s.horn(mane.map((p, i): V3 => [x * (0.6 + i * 0.5), p[1] + (i === 1 ? 0.03 : 0) + d * i, p[2] * (i ? l : 1) + 0.03]), r, m.flame, { skin: ['mane0', 'mane1'], seg: 5, steps: 5, flat: 0.6, noOcc: true, taper: 1.7 });
  const core = rig.id('x_core'), chest = rig.id('chest'), spine = rig.id('spine');
  return {
    key: 'ember_fiend', geometry: s.finish(), rig, style: 'claw', height: 1.35, bound: 1.5, size: 1.06, dissolve: '#ff7a24', wind: 1.6, tip: [0, -0.08, 0.1], opts: { digi: true, wide: 0.08, toeOut: 0.35 }, gait: { swing: 1.2, lean: 1.4, bob: 1.5, stride: 1.1, sway: 1.3 },
    stance: { hip: [0, -0.18, 0], hipR: [0.26, 0.08, 0], spine: [0.34, 0, 0.04], chest: [0.22, 0.05, 0.03], head: [-0.82, -0.05, -0.1], R: [-0.4, -0.7, 0.48], L: [0.46, -0.44, 0.52] },
    // Ofen pulsiert; vor der Selbstzündung schwillt er an
    moves: FIEND_MOVES, clips: FIEND_CLIPS,
    extra: (c) => {
      const on = c.clip === 'roar' || c.clip === 'shout' ? swell(c.u) : 0; c.S.s[core]! *= 1 + 0.05 * Math.sin(c.t * 5.3) + 0.8 * on + 0.08 * on * Math.sin(c.t * 40);
      if (on > 0) { c.S.s[chest]! *= 1 + 0.2 * on; c.S.s[spine]! *= 1 + 0.12 * on; } // der ganze Leib bläht sich
    },
  };
}
function trunk(s: Sculpt, m: Pal, hip: number, sh: number) {
  const y = (t: number) => hip + (sh - hip) * t, T: Skin = ['hips', 'spine', 'chest'];
  const rows: [number, number, number, number, number][] = [[-0.26, 0.07, 0.06, 0.07, 0], [-0.02, 0.125, 0.085, 0.1, 0.4], [0.25, 0.1, 0.075, 0.095, 1.1], [0.55, 0.145, 0.115, 0.14, 2.3], [0.85, 0.185, 0.115, 0.16, 0.8], [1.06, 0.14, 0.08, 0.13, 2.9], [1.2, 0.07, 0.06, 0.07, 0]];
  s.loft(rows.map(([t, x, f, b, sd]): Ring => ({ p: [0, y(t), 0], r: [x, f], back: b, f: chip(0.05, sd) })), m.basalt, { skin: T, seg: 9, flat: true, caps: true, crease: 16, hatch: 0.8 });
  // Ofen: dunkle Höhle, Glutkern am eigenen Knochen, davor drei Steinrippen, rechts eine gebrochen
  s.ball([0, sh - 0.12, 0.075], [0.115, 0.11, 0.05], DARK, { skin: 'chest', seg: 8, rows: 4, noOcc: true }); s.ball([0, sh - 0.12, 0.09], [0.078, 0.078, 0.05], m.ember, { skin: 'x_core', seg: 7, rows: 4, noOcc: true });
  s.both((sd) => { for (let i = 0; i < 3; i++) { const q = sh - 0.055 - i * 0.062, cut = sd < 0 && i === 1; s.horn([[0.155, q + 0.02, 0.05], [0.115, q, 0.125], [cut ? 0.08 : 0.02, q - 0.022, cut ? 0.15 : 0.165]], 0.03, m.crust, { skin: ['chest', 'spine'], seg: 5, steps: 3, taper: 2.4, tip: cut ? 0.6 : 0.3, crease: 20 }); } });
  const bk = (u: number, v: number): V3 => { const a = lerp(PI - 1.5, PI + 1.5, u); return [Math.sin(a) * 0.165, y(lerp(0.0, 1.05, v)), Math.cos(a) * 0.145]; }, o = { skin: T, from: [0, y(0.5), 0] as V3, lift: 0.012 };
  rift(s, bk, [[0.5, 0], [0.42, 0.22], [0.54, 0.42], [0.45, 0.66], [0.56, 0.9]], 0.042, m.ember, o); rift(s, bk, [[0.46, 0.32], [0.26, 0.45], [0.16, 0.38]], 0.014, m.ember, o);
  // Rückenschollen beiderseits des Glutrisses, nach unten kleiner und versetzt
  for (const [a, v, w, h, sd] of [[0.62, 0.86, 0.62, 0.115, 0.3], [-0.72, 0.74, 0.58, 0.125, 1.7], [0.78, 0.5, 0.55, 0.1, 2.6], [-0.66, 0.36, 0.5, 0.095, 0.9]] as const) s.plate((u, q) => { const b = PI + a + (u - 0.5) * w * (1 - 0.35 * q), t = v - (q * h) / (sh - hip) + 0.03 * Math.sin(u * 5 + sd), k = 1.0 + 0.16 * q; return [Math.sin(b) * 0.175 * k, y(t), Math.cos(b) * 0.158 * k]; }, m.crust, { skin: T, nu: 2, nv: 1, trim: 0.16, from: [0, y(0.4), 0], thick: 0.022, crease: 14, hatch: 0.9 });
}
/** Dünne Oberarme, plumpe Scherbenfäuste mit drei Krallen; Sprunggelenkbeine. */
function limbs(s: Sculpt, m: Pal, sd: 1 | -1) {
  const b = s.rig.body, k = sd < 0 ? 1.18 : 1, seg = 7;
  armFrame(s, () => { s.loft([{ p: [-0.05, 0.03, 0], r: 0.05 }, { p: [0.005, 0.0, 0], r: [0.066, 0.075], f: chip(0.07, 1) }, { p: [0, -0.1, 0], r: 0.06 }, { p: [0, -b.armU, 0], r: 0.05 }], m.basalt, { skin: ['shL', 'armL', 'foreL'], seg, crease: 16, caps: true, hatch: 0.8 }); s.horn([[0.04, 0.03, -0.01], [0.1, 0.09, -0.03], [0.1, 0.19 * k, -0.08]], 0.05, m.horn, { skin: ['shL', 'armL'], seg: 5, steps: 3 }); });
  foreFrame(s, () => {
    s.loft([{ p: [0, 0.03, 0], r: 0.036 }, { p: [0, -0.05, 0], r: [0.052 * k, 0.06 * k], f: chip(0.08, 2) }, { p: [0.004, -0.17, 0], r: [0.07 * k, 0.078 * k], f: chip(0.08, 0.5) }, { p: [0, -b.armL + 0.02, 0], r: [0.05 * k, 0.062 * k] }, { p: [0, -b.armL - 0.05, 0], r: [0.04 * k, 0.062 * k] }], m.basalt, { skin: ['armL', 'foreL', 'handL'], seg, crease: 16, caps: true, hatch: 0.8 });
    const f = (u: number, v: number): V3 => { const a = lerp(-1.4, 1.4, u); return [Math.cos(a) * 0.071 * k, -0.02 - v * 0.22, Math.sin(a) * 0.078 * k]; }; rift(s, f, [[0.4, 0.05], [0.58, 0.3], [0.42, 0.55], [0.6, 0.85]], 0.028, m.ember, { skin: 'foreL', from: [0, -0.14, 0], lift: 0.008 });
    s.horn([[0, -0.02, -0.04], [0, 0.03, -0.1], [0.01, 0.1, -0.15]], 0.028, m.horn, { skin: 'foreL', seg: 5, steps: 2 });
  });
  handFrame(s, () => { for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.042 * k; s.horn([[0, -0.03, z], [0.012, -0.095, z * 1.5], [-0.055, -0.165 * k, z * 1.7]], 0.036 * k, m.horn, { skin: 'handL', seg: 5, steps: 3 }); } });
  const l = s.rig.at('legL'), q = s.rig.at('shinL'), f = s.rig.at('footL');
  s.loft([{ p: [l[0] * 0.8, l[1] + 0.06, 0], r: 0.06 }, { p: [l[0], l[1] - 0.05, 0], r: [0.085, 0.1], f: chip(0.06, 0) }, { p: [l[0], l[1] - 0.2, 0.0], r: [0.062, 0.07], f: chip(0.06, 2) }, { p: [q[0], q[1], -0.004], r: [0.05, 0.056] }, { p: [q[0], q[1] - 0.12, 0], r: [0.045, 0.052], f: chip(0.08, 1) }, { p: [f[0], f[1] + 0.06, 0], r: 0.034 }, { p: [f[0], f[1] - 0.02, 0.005], r: [0.044, 0.05] }, { p: [f[0], 0.012, 0.02], r: [0.05, 0.06] }], m.basalt, { skin: ['legL', 'shinL', 'footL'], seg, crease: 16, flat: true, caps: true, hatch: 0.8 });
  // Schollen hinten auf Schenkel und Wade, dazwischen glimmt die Kniekehle
  for (const [y0, y1, r0, r1, z] of [[l[1] - 0.03, l[1] - 0.21, 0.098, 0.076, 0], [q[1] - 0.03, q[1] - 0.2, 0.062, 0.05, -0.004]] as const) s.plate((u, v) => { const a = PI + 0.25 + (u - 0.5) * 2.1 * (1 - 0.3 * v), r = lerp(r0, r1, v) * (1 + 0.1 * v); return [lerp(l[0], q[0], v) + Math.sin(a) * r, lerp(y0, y1, v) - 0.03 * Math.cos((u - 0.5) * 5) * v, z + Math.cos(a) * r * 1.12]; }, m.crust, { skin: y0 > q[1] ? 'legL' : 'shinL', nu: 2, nv: 2, trim: 0.14, from: [l[0], (y0 + y1) / 2, 0], thick: 0.014, crease: 14, hatch: 0.9 });
  for (const x of [-0.034, 0.034]) s.horn([[f[0] + x * 0.6, 0.05, 0.02], [f[0] + x * 1.3, 0.052, 0.1], [f[0] + x * 1.8, 0.004, 0.19]], 0.042, m.horn, { skin: ['footL', 'toeL'], seg: 5, steps: 3 });
  s.horn([[q[0], q[1] + 0.02, -0.035], [q[0], q[1] + 0.06, -0.09], [q[0], q[1] + 0.14, -0.12]], 0.03, m.horn, { skin: 'shinL', seg: 4, steps: 2 });
}
/** Schlote aus geborstenem Basalt: krumm, ungleich dick, der Rand ausgebrochen; die Glut sitzt tief im Rohr. */
function chimneys(s: Sculpt, m: Pal, sh: number) {
  for (const [x, z, h, r, rx, rz, bend, sd] of [[0.085, -0.07, 0.24, 0.05, -0.5, -0.42, 0.05, 0], [-0.045, -0.085, 0.4, 0.08, -0.62, 0.14, -0.07, 2], [-0.15, -0.05, 0.15, 0.042, -0.3, 0.75, 0.02, 4], [0.03, -0.14, 0.12, 0.058, -1.2, -0.15, 0, 1]] as const) s.at([x, sh, z], [rx, 0, rz], 1, () => {
    const rim = (a: number) => h * (0.9 + 0.13 * Math.sin(a * 2 + sd) + 0.09 * Math.sin(a * 5 + sd * 2)), off = (t: number): [number, number] => [bend * t * t, 0.35 * bend * Math.sin(t * PI)];
    s.plate((u, v) => { const a = u * 2 * PI, t = 1 - v, y = lerp(-0.06, rim(a), t), q = r * (1.14 - 0.24 * t + 0.1 * bump(t, 0.45, 0.14) + 0.06 * Math.sin(a * 3 + sd)), [bx, bz] = off(t); return [Math.sin(a) * q + bx, y, Math.cos(a) * q + bz]; }, m.crust, { skin: 'chest', trimPaint: m.crust, nu: 7, nv: 3, trim: 0.07, closedU: true, from: [0, h * 0.4, 0], thick: 0.008, crease: 14, hatch: 0, inner: true });
    const [bx, bz] = off(0.75); s.ball([bx, h * 0.7, bz], [r * 0.86, 0.03, r * 0.86], m.ember, { skin: 'chest', seg: 6, rows: 3, noOcc: true });
  });
}
/** Aschebleiche Fratze unter Basaltkappe, Glutaugen, breites Glutmaul. */
function fiendHead(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head', M = 1.17; // Maske größer als der Kopf
  s.loft([{ p: P(0, -0.35, -0.12), r: 0.22 * H }, { p: P(0, 0.08, -0.06), r: [0.3 * H, 0.3 * H] }, { p: P(0, 0.42, -0.05), r: [0.42 * H, 0.36 * H] }, { p: P(0, 0.75, -0.04), r: [0.4 * H, 0.38 * H], back: 0.42 * H }, { p: P(0, 0.98, -0.08), r: [0.2 * H, 0.22 * H] }], m.basalt, { skin: ['neck', 'chest', sk], seg: 9, flat: true, caps: true, crease: 18, hatch: 0.8 });
  const f = (u: number, v: number): V3 => { const a = lerp(-1.2, 1.2, u), t = 1 - v, w = 0.2 + 0.27 * Math.sin(Math.min(1, 0.16 + t * 0.72) * PI) ** 0.8, eye = bump(Math.abs(a), 0.5, 0.24) * bump(t, 0.55, 0.11), snout = bump(a, 0, 0.4) * bump(t, 0.3, 0.2); return P(Math.sin(a) * w * M, -0.06 + 1.06 * t + 0.05 * Math.sin(a * 7) * t ** 4, 0.1 + (Math.cos(a) * 0.3 + 0.13 * snout - 0.15 * eye + 0.09 * bump(t, 0.72, 0.07) * bump(Math.abs(a), 0.45, 0.4)) * M - 0.08 * t * t - 0.26 * t ** 6); };
  s.plate(f, m.ash, { skin: sk, trimPaint: m.crust, nu: 8, nv: 7, trim: 0.06, from: P(0, 0.4, -0.1), thick: 0.018, crease: 32, hatch: 0.3 });
  s.both((sd) => {
    const e = f(0.5 + 0.5 / 2.3, 0.44); s.ball([e[0], e[1], e[2] + 0.02], [0.19 * H, 0.17 * H, 0.16 * H], DARK, { skin: sk, seg: 6, rows: 3, noOcc: true }); s.gem([e[0], e[1], e[2] + 0.054], 0.075 * H, 0.15 * H, m.ember, { skin: sk, rot: [0, 0.4, -1.05], noOcc: true, seg: 5, waist: 0.3 });
    // Hörner: links voll geschwungen, rechts abgebrochen
    if (sd > 0) s.horn([P(0.3, 0.74, 0.08), P(0.72, 0.92, 0.16), P(0.98, 1.34, 0.1), P(0.8, 1.78, 0.22)], 0.088, m.horn, { skin: sk, seg: 6, steps: 6, ribs: 0.07 }); else s.horn([P(0.3, 0.74, 0.08), P(0.66, 0.9, 0.14), P(0.86, 1.12, 0.14)], 0.09, m.horn, { skin: sk, seg: 6, steps: 4, ribs: 0.07, tip: 0.55 });
    s.horn([P(0.36, 0.42, -0.05), P(0.62, 0.44, -0.2), P(0.86, 0.58, -0.42)], 0.04, m.basalt, { skin: sk, seg: 4, steps: 2, flat: 0.5 });
  });
  const lip = [0.12, 0.31, 0.5, 0.69, 0.88].map((u, i): V3 => { const p = f(u, 0.78 - 0.045 * Math.abs(i - 2) ** 1.4); return [p[0], p[1], p[2] + 0.02]; }); s.tube(lip.map((p) => [p[0] * 1.06, p[1], p[2] - 0.006] as V3), (t) => 0.036 * Math.sin((0.1 + t * 0.8) * PI), DARK, { skin: sk, seg: 5, steps: 6, noOcc: true }); s.tube(lip.map((p) => [p[0], p[1] - 0.004, p[2] + 0.014] as V3), (t) => 0.019 * Math.sin((0.1 + t * 0.8) * PI), m.ember, { skin: sk, seg: 4, steps: 6, noOcc: true });
  for (let i = 0; i < 5; i++) { const p = f(0.22 + i * 0.14, 0.735 - 0.03 * Math.abs(i - 2) ** 1.3); s.horn([[p[0], p[1] + 0.012, p[2] + 0.02], [p[0], p[1] - 0.01, p[2] + 0.036], [p[0], p[1] - 0.042, p[2] + 0.03]], 0.017, m.ash, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
}
