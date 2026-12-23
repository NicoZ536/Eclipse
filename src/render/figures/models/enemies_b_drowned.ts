/** Ertrunkener: aufgedunsener Pilger, an einen Anker gekettet; der rechte Arm ist zu einer Keule aus Kalk und Muscheln verwachsen, im Leib steht noch Meerwasser. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, bone, cloth, foreFrame, glow, leather, leg, metal, stone } from '../parts/body';
import { about, bump, DARK, hand, lerp, links, PI, ribbon, rift, scallop } from './enemies_b_bits';

type Pal = Record<'flesh' | 'pale' | 'lime' | 'shell' | 'lip' | 'coral' | 'weed' | 'weedL' | 'verd' | 'verdL' | 'rags' | 'sea' | 'mask', Paint>;
const T: Skin = ['hips', 'spine', 'chest'];

export function drowned(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.24, hipW: 0.13, neckH: 0.2, neck: 0.07, head: 0.27, armU: 0.31, armL: 0.31, legU: 0.4, legL: 0.39 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  // Tangsträhnen nur links und hinten: der kahle Schädel bleibt frei
  const weeds: V3[][] = [[[0.11, hd[1] + 0.2, -0.05], [0.2, hd[1] + 0.02, -0.08], [0.22, hd[1] - 0.2, -0.08], [0.21, hd[1] - 0.44, -0.07]], [[0.0, hd[1] + 0.2, -0.13], [-0.03, hd[1] - 0.02, -0.24], [-0.05, hd[1] - 0.26, -0.3], [-0.05, hd[1] - 0.56, -0.32]]];
  weeds.forEach((p, i) => rig.chain('weed' + 'ab'[i], 'head', p, { stiff: 0.06, gravity: 6, drag: 4, pad: 0.03 }));
  const raw = { raw: true, noise: 0.35 }, s = new Sculpt(rig, detail), m: Pal = {
    flesh: leather('#83b0a4', '#527f86', raw), pale: leather('#e6ead4', '#b4c4b0', { raw: true, noise: 0.2 }), lime: stone('#e2d8b8', '#aea284', raw), shell: bone('#f2e2cc', '#c8a698', { raw: true, noise: 0.2 }), lip: bone('#fbf2de', undefined, { raw: true }), coral: stone('#e09c86', '#f6d2ba', raw),
    weed: cloth('#57743e', '#728e4a', raw), weedL: cloth('#8ba458', '#647f40', raw), verd: metal('#96603e', '#6c4636', { ...raw, metal: 0.35 }), verdL: metal('#cd9058', '#96603e', { ...raw, metal: 0.35 }), rags: cloth('#6e6a7e', '#4c4a60', raw), sea: glow('#3fb4e6', 0.8), mask: bone('#fbf2dc', '#dfd2b4', { raw: true, noise: 0.15 }) };
  // Leib: schwerer Bauch, Fettfalten als Schraffur
  const y = (t: number) => hip + (sh - hip) * t, fold = (a: number, v: number) => 1 - 0.34 * bump(v, 0.17, 0.045) - 0.22 * bump(v, 0.62, 0.05) * Math.max(0, Math.sin(a)) - 0.2 * bump(a, PI / 2, 0.12) * bump(v, 0.75, 0.15);
  s.loft([[-0.22, 0.13, 0.1, 0.11], [-0.06, 0.2, 0.17, 0.15], [0.08, 0.235, 0.265, 0.155], [0.25, 0.235, 0.3, 0.145], [0.44, 0.215, 0.255, 0.14], [0.6, 0.208, 0.195, 0.14], [0.78, 0.215, 0.165, 0.145], [0.94, 0.205, 0.12, 0.125], [1.05, 0.14, 0.085, 0.1], [1.16, 0.085, 0.075, 0.075]].map(([t, x, f, b]) => ({ p: [0, y(t!), 0] as V3, r: [x!, f!] as [number, number], back: b!, n: 2.2 })), m.flesh, { skin: T, seg: 14, flat: true, crease: 60, shade: fold });
  belly(s, m, y);
  s.both((sd) => {
    arm(s, m.flesh, { r: sd < 0 ? 1.3 : 1.05, muscle: 1.1, to: 0.52 });
    if (sd > 0) { foreFrame(s, () => { const L = rig.body.armL; s.loft([[0.06, 0.046], [-0.2, 0.06], [-0.6, 0.05], [-1.02, 0.036]].map(([t, r]) => ({ p: [0, t! * L, 0] as V3, r: [r!, r! * 1.08] as [number, number] })), m.flesh, { skin: ['foreL', 'armL'], seg: 8, caps: true, crease: 60 }); }); hand(s, m.pale, { k: 1.25, fat: 1.3, open: true, claw: m.lip, clawLen: 0.035 }); }
    leg(s, m.flesh, { r: 1.15 });
    const l = rig.at('legL'), f = rig.at('footL');
    s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.128, 0.105, v) * (1 + 0.09 * Math.sin(a * 4 + v * 2) * v); return [l[0] + Math.sin(a) * r, l[1] + 0.04 - v * (sd < 0 ? 0.68 : 0.46), Math.cos(a) * r * 1.1]; }, m.rags, { skin: ['hips', 'legL', 'shinL'], nu: 9, nv: 4, from: [l[0], l[1] - 0.2, 0], wear: 0.35, shade: (u, v) => 1 + 0.22 * Math.sin(u * 8 * PI + v * 2) });
    s.loft([{ p: [f[0], 0.05, -0.06], r: [0.035, 0.045] }, { p: [f[0], 0.06, 0.0], r: [0.046, 0.058] }, { p: [f[0], 0.04, 0.09], r: [0.058, 0.038] }, { p: [f[0], 0.022, 0.19], r: [0.05, 0.02], n: 2.8 }], m.flesh, { skin: ['footL', 'toeL'], seg: 8, caps: true });
    for (let i = 0; i < 3; i++) s.horn([[f[0] + (i - 1) * 0.036, 0.026, 0.16], [f[0] + (i - 1) * 0.05, 0.024, 0.22], [f[0] + (i - 1) * 0.058, 0.006, 0.255]], 0.018, m.flesh, { skin: 'toeL', seg: 4, steps: 2 });
  });
  about(s, [0, hd[1] - 0.05, -0.05], 1.2, () => head(s, m)); s.right(() => { const f = rig.at('foreL'); about(s, [f[0], f[1], f[2]], 1.24, () => club(s, m)); }); anchor(s, m, sh); // Maske und Kalkkeule übergroß
  links(s, [[0.2, sh + 0.06, -0.13], [0.18, sh + 0.085, 0.06], [0.05, y(0.72), 0.21], [-0.08, y(0.46), 0.285], [-0.225, y(0.24), 0.17], [-0.26, y(0.1), -0.02]], 7, 0.085, m.verdL, T, { thick: 0.032 });
  weeds.forEach((p, i) => { const c = 'weed' + 'ab'[i]; ribbon(s, p, 0.075, i ? m.weedL : m.weed, { chain: c, nv: 7, side: i ? [0.95, 0, 0.1] : [0.2, 0, 0.97], wear: 0.2 }); ribbon(s, p.map(([a, b, d], k) => [a + 0.03, b + 0.01 - k * 0.035, d + 0.045] as V3), 0.045, i ? m.weed : m.weedL, { chain: c, nv: 6, side: [0.4, 0, 0.9] }); });
  // Pilgerhemd: nur noch ein Fetzen über der linken Schulter, darüber Tang
  s.cloth((u, v) => { const a = lerp(0.1, 3.4, u), q = lerp(1.08, 0.36 + 0.16 * Math.sin(a * 2.2), v), k = q > 0.95 ? 1 - (q - 0.95) * 3.3 : 1; return [Math.sin(a) * 0.25 * k, y(q), (Math.cos(a) > 0 ? Math.cos(a) * (0.17 + 0.13 * bump(q, 0.25, 0.3)) : Math.cos(a) * 0.17) * k]; }, m.rags, { skin: T, nu: 9, nv: 4, from: [0, y(0.5), 0], wear: 0.4, thick: 0.014, shade: (u, v) => 1 + 0.22 * Math.sin(u * 21 + v * 5) * (0.3 + v) });
  s.loft([{ p: [0, hip, 0.01], r: [0.2, 0.18] }, { p: [0, hip + 0.02, 0.012], r: [0.23, 0.205] }, { p: [0, hip + 0.045, 0.014], r: [0.21, 0.19] }], leather('#6e6252', undefined, raw), { skin: 'hips', seg: 12, flat: true, hatch: 0.9 });
  for (const [x, l] of [[0.07, 0.3], [-0.02, 0.38]] as const) ribbon(s, [[x, hip + 0.03, 0.2], [x * 1.2, hip - l * 0.5, 0.23], [x * 1.1, hip - l, 0.2]], 0.05, x > 0 ? m.weed : m.weedL, { skin: ['hips'], nv: 4, wear: 0.3 });
  return {
    key: 'drowned', geometry: s.finish(), rig, style: 'claw', height: 1.75, size: 0.92, bound: 1.8, dissolve: '#4fb0cc', tip: [0, -0.08, 0.1], opts: { wide: 0.05, toeOut: 0.3 }, gait: { swing: 0.55, swingR: 0.2, lean: 0.8, sway: 1.8, stride: 0.75, bob: 1.4, limp: 0.6 },
    stance: { hip: [0, -0.09, 0], hipR: [0.08, 0.12, 0.05], spine: [0.26, 0, 0.07], chest: [0.24, 0.08, 0.09], head: [-0.56, 0.05, -0.1], R: [-0.3, -0.88, 0.22], L: [0.36, -0.6, 0.46] },
    clips: { slam: { k: slamKeys } , attack1: { k: slamKeys } },
  };
}
/** Schwerer Arm: die Kalkkeule wird über den Kopf gewuchtet und reißt den Leib mit. */
const slamKeys = [
  { u: 0.65, hip: [0.02, -0.04, -0.1] as V3, hipR: [-0.08, -0.35, 0] as V3, spine: [-0.1, -0.22, -0.08] as V3, chest: [-0.16, -0.3, -0.1] as V3, head: [0.05, 0.5, 0] as V3, R: [-0.45, 0.72, -0.3] as V3, L: [0.4, -0.35, 0.6] as V3, fR: [-0.05, 0, -0.22, 0.2], fL: [0.05, 0.03, 0.08, -0.1] },
  { u: 0.9, R: [-0.4, 0.8, -0.36] as V3, chest: [-0.2, -0.34, -0.12] as V3 },
  { u: 1.14, hip: [0, -0.2, 0.14] as V3, hipR: [0.25, 0.1, 0] as V3, spine: [0.32, 0.1, 0.05] as V3, chest: [0.36, 0.16, 0.05] as V3, head: [-0.4, -0.1, 0] as V3, R: [-0.05, -0.2, 0.95] as V3, L: [0.6, -0.4, -0.2] as V3, fR: [-0.06, 0, -0.3, 0.45], fL: [0.06, 0, 0.32] },
  { u: 1.4, hip: [0, -0.28, 0.14] as V3, hipR: [0.32, 0.12, 0] as V3, spine: [0.38, 0.12, 0.05] as V3, chest: [0.4, 0.2, 0.05] as V3, head: [-0.5, -0.1, 0] as V3, R: [0.1, -0.78, 0.6] as V3 },
  { u: 2.2, hip: [0, -0.25, 0.12] as V3, hipR: [0.28, 0.1, 0] as V3, spine: [0.34, 0.1, 0.05] as V3, chest: [0.36, 0.18, 0.05] as V3, head: [-0.45, -0.1, 0] as V3, R: [0.08, -0.8, 0.55] as V3, L: [0.55, -0.5, 0.1] as V3, fR: [-0.06, 0, -0.3, 0.45], fL: [0.06, 0, 0.32] },
];
/** Aufgeplatzter Bauch: dunkler Spalt, dahinter leuchtet Meerwasser. */
function belly(s: Sculpt, m: Pal, y: (t: number) => number) {
  const fn = (u: number, v: number): V3 => { const a = lerp(-1.2, 1.2, u), t = lerp(0, 0.95, v), k = bump(t, 0.2, 0.3); return [Math.sin(a) * 0.225, y(t), Math.cos(a) * (0.15 + 0.15 * k)]; }, o = { skin: T, from: [0, y(0.4), 0] as V3 };
  const slit: [number, number][] = [[0.5, -0.02], [0.45, 0.1], [0.54, 0.24], [0.44, 0.38], [0.52, 0.52], [0.46, 0.66]];
  rift(s, fn, slit, 0.07, DARK, { ...o, lift: 0.008 }); rift(s, fn, slit.slice(0, 5).map(([a, b]) => [a, b + 0.02]), 0.042, m.sea, { ...o, lift: 0.012 });
}
/** Verwachsener Unterarm: Kalkklumpen, Fächermuscheln, Seepocken, unten eine stumpfe Faust. */
function club(s: Sculpt, m: Pal) {
  const L = s.rig.body.armL, lump = (a: number, d: number) => 1 + 0.14 * Math.cos(a * 3 + d * 6) + 0.08 * Math.cos(a * 5 - d * 9);
  foreFrame(s, () => {
    s.loft([[0.08, 0.05], [0.0, 0.085], [-0.25, 0.1], [-0.5, 0.125], [-0.8, 0.14], [-1.1, 0.15], [-1.35, 0.13], [-1.5, 0.05]].map(([t, r]) => ({ p: [-0.01, t! * L, 0.01 * Math.sin(t! * 6)] as V3, r: [r! * 0.95, r! * 1.05] as [number, number], f: (a: number) => lump(a, t!) })), m.lime, { skin: ['foreL', 'handL'], seg: 10, caps: true, crease: 38, shade: (a, v) => 0.95 + 0.25 * Math.cos(a * 3 + v * 7) });
    for (const [a, t, r, b] of [[0.2, -0.95, 0.045, 0.14], [1.4, -1.1, 0.05, 0.145], [-1.2, -0.7, 0.04, 0.12], [2.4, -0.8, 0.045, 0.13], [0.6, -0.45, 0.034, 0.115]] as const) cone(s, m.shell, [Math.cos(a) * b, t * L, Math.sin(a) * b], [Math.cos(a), 0.1, Math.sin(a)], r, 'foreL');
    for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.06; s.horn([[-0.02, -1.35 * L, z], [-0.08, -1.55 * L, z * 1.15], [-0.15, -1.5 * L, z * 1.2]], 0.04, m.lime, { skin: 'handL', seg: 5, steps: 3 }); }
  });
  // Muschelschuppen wachsen bis auf die Schulter
  armFrame(s, () => { for (const [x, yy, z, rx, r] of [[0.02, 0.05, 0.03, 0.75, 0.17], [0.03, 0.04, -0.07, 0.6, 0.15], [0.06, -0.06, 0, 1.4, 0.16]] as const) s.at([x, yy, z], [0, PI / 2 + z * 5, 0], 1, () => s.at([0, 0, 0], [rx, 0, 0], 1, () => scallop(s, m.shell, m.lip, ['armL', 'shL'], { r, ribs: 4, nu: 6, nv: 2, depth: 0.45 }))); });
  for (const [x, l, z] of [[0.16, 0.27, 0.02], [0.25, 0.19, -0.06]] as const) { const b: V3 = [x, s.rig.at('armL')[1] + 0.07, z]; s.horn([b, [b[0] + 0.02, b[1] + l * 0.5, b[2] - 0.02], [b[0] + 0.07, b[1] + l, b[2] - 0.01]], 0.05, m.coral, { skin: ['shL', 'armL'], seg: 5, steps: 3, tip: 0.4 }); s.horn([[b[0] + 0.02, b[1] + l * 0.45, b[2] - 0.02], [b[0] - 0.05, b[1] + l * 0.7, b[2]], [b[0] - 0.07, b[1] + l * 1.05, b[2]]], 0.04, m.coral, { skin: ['shL', 'armL'], seg: 5, steps: 3, tip: 0.4 }); }
}
/** Seepocke: offener Kegel */
function cone(s: Sculpt, p: Paint, c: V3, n: V3, r: number, sk: Skin) { const e = (k: number): V3 => [c[0] + n[0] * k * r, c[1] + n[1] * k * r, c[2] + n[2] * k * r]; s.loft([{ p: e(-0.4), r: r * 1.2 }, { p: e(0.95), r: r * 0.62 }, { p: e(0.5), r: r * 0.36 }], p, { skin: sk, seg: 6, crease: 30, hatch: 0, caps: 'end' }); }
/** Aufgequollener Kopf mit offenem Schlund, Stirn und Scheitel unter einer Kalkmaske: Brauenkante, tiefe Höhlen voll Meerlicht, rechts oben ausgebrochen. */
function head(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.34, -0.05), r: [0.34 * H, 0.3 * H] }, { p: P(0, -0.08, 0.0), r: [0.36 * H, 0.38 * H] }, { p: P(0, 0.08, 0.04), r: [0.38 * H, 0.42 * H], back: 0.36 * H }, { p: P(0, 0.26, 0.02), r: [0.4 * H, 0.43 * H], back: 0.4 * H }, { p: P(0, 0.5, 0), r: [0.36 * H, 0.38 * H] }, { p: P(0, 0.78, -0.02), r: [0.37 * H, 0.4 * H] }, { p: P(0, 0.95, -0.04), r: [0.24 * H, 0.28 * H] }, { p: P(0, 1.02, -0.05), r: [0.05 * H, 0.06 * H] }], m.flesh, { skin: [sk, 'neck', 'chest'], seg: 12, flat: true, caps: true, crease: 60, shade: (_a, v) => 1.02 - 0.3 * bump(v, 0.25, 0.05) });
  s.ball(P(0, 0.12, 0.41), [0.2 * H, 0.17 * H, 0.08 * H], DARK, { skin: sk, seg: 9, rows: 4, noOcc: true }); s.ball(P(0, 0.08, 0.45), [0.1 * H, 0.08 * H, 0.05 * H], m.sea, { skin: sk, seg: 6, rows: 3, noOcc: true });
  // Maske: Höhenwinkel e ab Augenlinie, Rand ausgebrochen; Höhlen eingezogen, Braue und Nasengrat stehen vor
  const f = (u: number, v: number): V3 => {
    const a = lerp(-1.42 + 0.5 * bump(v, 0.22, 0.16) + 0.12 * Math.sin(v * 17), 1.5 + 0.1 * Math.sin(v * 13), u), e = lerp(1.3 - 0.16 * Math.sin(a * 5), -0.36 - 0.2 * bump(Math.abs(a), 0.62, 0.3) + 0.08 * Math.sin(a * 9), v), x = Math.abs(a);
    const eye = bump(x, 0.5, 0.27) * bump(e, 0.2, 0.26), brow = bump(x, 0.5, 0.5) * bump(e, 0.6, 0.12), nose = bump(a, 0, 0.16) * bump(e, 0, 0.34), cheek = bump(x, 0.72, 0.25) * bump(e, -0.2, 0.14), k = 1 - 0.22 * eye + 0.17 * brow + 0.2 * nose + 0.13 * cheek;
    return P(Math.sin(a) * Math.cos(e) * 0.46 * k, 0.48 + Math.sin(e) * 0.6 * (0.6 + 0.4 * k), 0.0 + Math.cos(a) * Math.cos(e) * 0.5 * k); };
  s.plate(f, m.mask, { skin: sk, trimPaint: m.shell, nu: 12, nv: 10, trim: 0.05, from: P(0, 0.45, 0), thick: 0.02, crease: 42, hatch: 0.25, inner: true });
  rift(s, f, [[0.33, 0.02], [0.4, 0.14], [0.35, 0.25], [0.42, 0.36]], 0.009, DARK, { skin: sk, from: P(0, 0.45, 0), lift: 0.026 });
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.095; s.horn([P(x, 0.28, 0.46), P(x, 0.22, 0.49), P(x * 0.95, 0.14, 0.47)], 0.036 * H, m.lip, { skin: sk, seg: 4, steps: 1, noOcc: true, tip: 0.4 }); }
  s.both((sd) => { const k = sd < 0 ? 1.15 : 1; s.ball(P(0.215, 0.62, 0.375), [0.17 * H * k, 0.17 * H * k, 0.1 * H], DARK, { skin: sk, seg: 8, rows: 4, noOcc: true }); s.ball(P(0.21, 0.645, 0.43), [0.1 * H * k, 0.09 * H * k, 0.06 * H], m.sea, { skin: sk, seg: 6, rows: 3, noOcc: true }); });
  // Seepocken links auf dem Scheitel, von oben sichtbar
  for (const [x, y, z, r] of [[0.22, 1.0, -0.02, 0.036], [0.36, 0.86, -0.08, 0.03], [0.4, 0.68, 0.05, 0.022]] as const) cone(s, m.shell, P(x, y, z), [0.6, 0.75, z], r, sk);
}
/** Schiffsanker auf dem Rücken, Grünspan mit Kalkkruste: kantiger Bogen auf Nackenhöhe, links steht eine breite Schaufel über die Schulter, rechts ist die Flunke abgebrochen. */
function anchor(s: Sculpt, m: Pal, sh: number) {
  const o = { skin: 'chest' } as const;
  s.at([0.03, sh - 0.17, -0.3], [-0.2, 0, -0.2], [1.12, 1.12, 1.5], () => {
    s.loft([{ p: [0, -0.46, 0], r: [0.04, 0.034], n: 5 }, { p: [0, 0.24, 0], r: [0.05, 0.04], n: 5 }, { p: [0, 0.36, 0], r: [0.052, 0.036], n: 5 }, { p: [0, 0.43, 0], r: [0.014, 0.014], n: 5 }], m.verd, { ...o, seg: 8, flat: true, caps: true, crease: 25, hatch: 0.1 });
    const arc: [number, number, number][] = [[0, 0.36, 0.052], [0.2, 0.335, 0.048], [0.36, 0.23, 0.044], [0.48, 0.07, 0.036]], bow = (l: [number, number, number][], sg: number) => s.loft(l.map(([x, y, r]) => ({ p: [x * sg, y, 0] as V3, r: [r, r * 0.8] as [number, number], n: 6 })), m.verd, { ...o, seg: 8, caps: true, crease: 22, hatch: 0.2 });
    bow(arc, 1); bow([arc[0]!, arc[1]!, [0.3, 0.285, 0.03], [0.335, 0.27, 0.012]], -1);
    // Schaufel: Spatenblatt quer zum Bogen, Fläche nach oben und außen, Mittelgrat
    s.plate((u, v) => { const w = 0.03 + 0.15 * Math.sin(Math.min(1, v * 1.25 + 0.08) * PI) ** 0.8 * (1 - 0.35 * v), x = u * 2 - 1; return [lerp(0.3, 0.6, v) + 0.03 * (1 - Math.abs(x)), lerp(0.31, -0.12, v) + 0.04 * (1 - Math.abs(x)), x * w]; }, m.verdL, { ...o, trimPaint: m.verd, nu: 4, nv: 4, trim: 0.1, from: [0.2, 0, 0], thick: 0.02, inner: true, crease: 22, hatch: 0.1 });
    s.horn([[-0.31, 0.29, 0.03], [-0.37, 0.25, 0.05], [-0.39, 0.2, 0.03]], 0.022, m.verdL, { ...o, seg: 4, steps: 2 }); // Bruchzacke
    s.both2(() => s.loft([[0, -0.32, 0.028], [0.15, -0.32, 0.024], [0.2, -0.32, 0.042], [0.23, -0.32, 0.015]].map(([x, y, r]) => ({ p: [x!, y!, 0] as V3, r: r! })), m.verdL, { ...o, seg: 6, caps: true, crease: 30 }));
    const ring: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 2 * PI; ring.push([Math.sin(a) * 0.09, -0.54 + Math.cos(a) * 0.09, 0]); } s.tube(ring, 0.03, m.verd, { ...o, seg: 5, steps: 8, caps: false });
    s.loft([{ p: [0.01, 0.08, 0], r: [0.055, 0.05] }, { p: [0, 0.16, 0.005], r: [0.078, 0.066], f: (a) => 1 + 0.16 * Math.sin(a * 3) }, { p: [-0.01, 0.27, 0], r: [0.06, 0.05] }], m.lime, { ...o, seg: 8, caps: true, crease: 35 }); // Kalkkruste
    ribbon(s, [[-0.18, 0.31, 0], [-0.24, 0.1, -0.05], [-0.22, -0.14, -0.06]], 0.05, m.weed, { skin: 'chest', nv: 4, wear: 0.4 }); ribbon(s, [[0.24, 0.32, -0.03], [0.25, 0.1, -0.07], [0.2, -0.14, -0.07]], 0.06, m.weedL, { skin: 'chest', nv: 4, wear: 0.4 });
  });
}
