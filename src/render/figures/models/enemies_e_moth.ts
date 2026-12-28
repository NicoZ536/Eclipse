/** Lichtmotte: so groß wie ein Hund, dichter Pelz, vier staubige Flügel mit gemalten Augen. Sie schwebt mit schweren, langsamen Schlägen; von oben sieht man vor allem die Flügel. Im Turmlicht leuchten die Augen darauf auf, und sie schlägt schneller. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, leather } from '../parts/body';
import { tuft } from './enemies_c_bits';
import { PI, VOID, W, bump, deed, has, hide, lerp, ramp, raw, scene, soft, store, type Surf } from './desert_kit';

/** Pelz im Ton der Modelldatei */ const NAP: Paint = { c: '#b8925c', raw: true, noise: 0.05 };
const FURL = cloth('#efe2c2', '#cdb78c', { raw: true, noise: 0.3, stipple: true }), FUR = cloth('#c2a578', '#8d7150', { raw: true, noise: 0.35, stipple: true }), FURD = cloth('#5b463c', '#40312e', { raw: true, noise: 0.3, stipple: true }), WING: Paint = { c: '#d9c394', c2: '#a98a5e', raw: true, noise: 0.35 }, WINGL: Paint = { c: '#f0e3bf', raw: true, noise: 0.25 }, BAND: Paint = { c: '#6a5040', c2: '#4d3a34', raw: true, noise: 0.25 }, RING: Paint = { c: '#33262b', raw: true, noise: 0.05 }, DUSK: Paint = { c: '#3c6d72', raw: true, noise: 0.1 }, LEG = leather('#4b3a34', '#382b29', raw);
/** Vorderflügel (links): u von der Wurzel zur Spitze, v von der Vorderkante zum Saum; Oberseite zeigt nach −Z */
const fore: Surf = (u, v) => { const top = 0.03 + 0.42 * Math.sin(u * 1.75) + 0.05 * u, low = -0.05 - 0.13 * Math.sin(Math.min(1, u * 1.25) * PI * 0.62) + 0.16 * Math.max(0, u - 0.55), w = v > 0.9 ? 0.022 * Math.cos(u * PI * 11) : 0; return [0.05 + 1.08 * u - 0.12 * v * u * u - 0.02 * v, lerp(top, low + w, v), 0.03 * Math.sin(u * PI) + 0.05 * v * u]; };
/** Hinterflügel: rundlich, am Saum ein langer Zipfel */
const hind: Surf = (u, v) => { const a = lerp(0.42, -1.42, u), r = 0.66 * (0.86 + 0.14 * Math.cos((u - 0.4) * 4)) + 0.32 * bump(u, 0.8, 0.075) + 0.02 * Math.cos(u * PI * 9), k = v ** 0.85; return [0.05 + Math.cos(a) * r * k, -0.1 + Math.sin(a) * r * k * 1.02, 0.05 + 0.05 * Math.sin(v * PI)]; };
const disc = (c: [number, number], r: [number, number], n = 12): [number, number][] => Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * 2 * PI; return [c[0] + Math.sin(a) * r[0], c[1] - Math.cos(a) * r[1]]; });

const CURL = { R: [-0.4, -0.5, 0.5] as V3, dR: [0, -0.3, 1] as V3, L: [0.4, -0.5, 0.5] as V3, dL: [0, -0.3, 1] as V3 };
/** Höhe über dem Boden (m) */ const HOVER = 0.62;
const CLIPS: ClipSet = {
  // Flügelstaub: bäumt sich auf, alle vier Flügel hoch, dann ein einziger harter Schlag nach vorn
  cast: deed([{ u: 0.45, ...CURL, hip: [0, 0.12, -0.1], hipR: [0.3, 0, 0], spine: [0, 0, 0], chest: [-0.1, 0, 0], head: [-0.3, 0, 0] }, { u: 0.9, R: [-0.7, -0.1, 0.3], L: [0.7, -0.1, 0.3], hip: [0, 0.3, -0.24], hipR: [-0.1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.1, 0, 0] }, { u: 1.06, ...CURL, hip: [0, 0.06, 0.24], hipR: [0.86, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.6, 0, 0] }, { u: 1.5, ...CURL, hip: [0, 0.16, 0.06], hipR: [0.5, 0, 0], head: [-0.5, 0, 0] }, { u: 2.1, ...CURL, hip: [0, -0.04, 0], hipR: [0.72, 0, 0] }], { fullBody: false }),
  // Sturzflug: Flügel angelegt wie ein Pfeil, Kopf voran
  dash: deed([{ u: 0.5, ...CURL, hip: [0, 0.4, -0.3], hipR: [0.1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.05, 0, 0] }, { u: 0.9, ...CURL, hip: [0, 0.52, -0.4], hipR: [0.5, 0, 0], head: [-0.3, 0, 0] }, { u: 1.08, R: [-0.2, -0.2, 0.9], L: [0.2, -0.2, 0.9], dR: [0, 0, 1], dL: [0, 0, 1], hip: [0, -0.2, 0.3], hipR: [1.5, 0, 0], spine: [0.06, 0, 0], chest: [0, 0, 0], head: [-0.7, 0, 0], jaw: 1 }, { u: 1.9, R: [-0.2, -0.2, 0.9], L: [0.2, -0.2, 0.9], hip: [0, -0.26, 0.3], hipR: [1.42, 0, 0], head: [-0.7, 0, 0], jaw: 1 }, { u: 2.25, ...CURL, hip: [0, 0.24, 0], hipR: [0.05, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.1, 0, 0] }, { u: 2.7, ...CURL, hip: [0, 0.06, 0], hipR: [0.7, 0, 0] }]),
  stagger: scene(1.1, [{ u: 0.12, R: [-0.8, 0.1, 0.3], L: [0.8, 0.2, 0.3], hip: [0.2, -0.2, -0.3], hipR: [0.1, 0.3, 0.4], spine: [-0.1, 0, 0.1], chest: [-0.2, 0, 0.1], head: [-0.2, 0.3, 0.2] }, { u: 0.4, ...CURL, hip: [-0.1, -0.7, -0.1], hipR: [0.8, -0.2, -0.4], head: [0.1, -0.2, -0.2] }, { u: 0.7, ...CURL, hip: [0.1, -0.5, 0], hipR: [0.6, 0.1, 0.26], head: [-0.2, 0.1, 0.1] }]),
  // Der Flügelschlag setzt aus, sie trudelt zu Boden und zuckt noch einmal
  death: scene(1.4, [{ u: 0.14, R: [-0.8, 0.2, 0.3], L: [0.8, 0.2, 0.3], hip: [0, 0.3, -0.2], hipR: [-0.2, 0.3, 0.2], spine: [-0.2, 0, 0], chest: [-0.2, 0, 0], head: [-0.4, 0, 0], root: [0, 0, 0, 0, 0] }, { u: 0.5, ...CURL, hip: [0.1, -0.5, 0.1], hipR: [0.7, -0.3, -0.5], head: [0, 0, 0], root: [1.4, 0, 0, 0, 0] }, { u: 0.8, ...CURL, hip: [0, -1.62, 0], hipR: [1.32, 0, 0.12], spine: [0.1, 0, 0], chest: [0.06, 0, 0], head: [-0.2, 0.3, 0], root: [2.5, 0, 0, 0, 0] }, { u: 1.0, hip: [0, -1.5, 0], hipR: [1.26, 0, -0.06], root: [2.6, 0, 0, 0, 0] }, { u: 1.4, ...CURL, hip: [0, -1.64, 0], hipR: [1.4, 0, 0.1], spine: [0.1, 0, 0], chest: [0.05, 0, 0], head: [0, 0.4, 0.1], root: [2.65, 0, 0, 0, 0] }], { fix: true, hold: true }),
  spawn: { o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 }, k: [{ u: 0, ...CURL, hip: [0, -1.4, 0], hipR: [1.3, 0, 0] }, { u: 0.5, hip: [0, -0.4, 0], hipR: [0.3, 0.3, 0] }, { u: 0.8, hip: [0, 0.2, 0], hipR: [0.4, 0, 0] }] },
};
CLIPS.leap = CLIPS.dash!; CLIPS.attack1 = CLIPS.cast!;

export function lampMoth(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.23, legL: 0.21, ankle: 0.05, foot: 0.06, hipW: 0.07, spine: 0.1, chest: 0.12, shW: 0.12, shH: 0.1, neckH: 0.15, neck: 0.03, armU: 0.17, armL: 0.17, head: 0.2 })), H = rig.body.hipH, ch = rig.at('chest'), hd = rig.at('head');
  const AB: V3[] = [[0, H + 0.02, -0.06], [0, H - 0.12, -0.12], [0, H - 0.27, -0.15], [0, H - 0.42, -0.14]]; rig.chain('leib', 'hips', AB, { stiff: 0.16, gravity: 3, drag: 3, collide: false });
  const FW: V3 = [0.04, ch[1] + 0.1, -0.13], HW: V3 = [0.04, ch[1] - 0.02, -0.12], wings = [1, -1].map((g, i) => { const m = (p: V3): V3 => [p[0] * g, p[1], p[2]], f = rig.bone('x_vorn' + i, 'chest', m(FW)), t = rig.bone('x_spitze' + i, 'x_vorn' + i, m([FW[0] + 0.55, FW[1] + 0.14, FW[2]])), h = rig.bone('x_hinten' + i, 'chest', m(HW)), e = rig.bone('x_auge' + i, 'x_hinten' + i, m(HW)), d = rig.bone('x_blick' + i, 'x_spitze' + i, rig.at('x_spitze' + i)), a = rig.bone('x_fuehler' + i, 'head', m([0.04, hd[1] + 0.13, hd[2] + 0.03])); return { g, f, t, h, e, d, a }; });
  const s = new Sculpt(rig, detail);
  // Pelz: große Zottelkugel als Brust, darüber heller Kragen
  s.keep(() => {
    s.ball([0, ch[1] + 0.03, -0.01], [0.17, 0.19, 0.16], FUR, { skin: ['chest', 'spine'], seg: 10, rows: 7 }); s.ball([0, H + 0.02, -0.03], [0.12, 0.13, 0.12], FURD, { skin: ['hips', 'spine'], seg: 9, rows: 5 });
  });
  // Halskrause: schließt am Modell aus der Datei die Lücke, wenn der Kopf sich hebt
  s.plug(() => s.ball([0, 0.79, 0.07], [0.15, 0.115, 0.115], NAP, { skin: ['chest', 'neck'], seg: 10, rows: 7 }));
  // Innenpelz: füllt die Schnitte, an denen Flügel und Kopf vom Rumpf getrennt sind
  s.plug(() => s.loft([[0.34, 0.1, 0.07], [0.5, 0.145, 0.095], [0.68, 0.165, 0.115], [0.84, 0.16, 0.11], [0.94, 0.1, 0.07]].map(([y, x, z]) => ({ p: [0, y!, 0.08] as V3, r: [x!, z!] as [number, number] })), NAP, { skin: 'chest', seg: 10, caps: true, crease: 60 }));
  // … und am Hinterleib, wo der Hinterflügel saß
  s.plug(() => s.ball([0, 0.27, -0.1], [0.15, 0.14, 0.2], { c: '#6e4f35', raw: true, noise: 0.05 }, { skin: ['chest', 'leib1'], seg: 10, rows: 7 }));
  for (const [y, r, l, n, up, p, q] of [[0.17, 0.115, 0.17, 10, 0.5, FURL, WINGL], [0.08, 0.15, 0.16, 11, 0.1, FURL, FUR], [-0.02, 0.155, 0.15, 11, -0.35, FUR, FURD], [-0.12, 0.13, 0.13, 9, -0.6, FURD, FUR]] as const) for (let i = 0; i < n; i++) { const a = ((i + (y > 0.1 ? 0 : 0.5)) / n) * 2 * PI, x = Math.sin(a), z = Math.cos(a), b: V3 = [x * r * 0.85, ch[1] + y, z * r * 0.85 - 0.01], w = l * (0.85 + 0.3 * Math.abs(Math.sin(i * 2.7))); tuft(s, i % 3 === 1 ? q : p, [b, [b[0] + x * w * 0.62, b[1] + up * w * 0.5, b[2] + z * w * 0.62], [b[0] + x * w * 0.85, b[1] + (up - 0.7) * w * 0.8, b[2] + z * w * 0.85]], 0.055, ['chest', 'spine']); }
  // Hinterleib in Ringen, am Ende ein Pinsel
  const LB: Skin = ['hips', 'leib0', 'leib1', 'leib2']; for (let i = 0; i < 6; i++) { const t = i / 6, c = curve(AB, t), d = curve(AB, t + 0.13), r = [0.1, 0.118, 0.115, 0.1, 0.078, 0.05][i]!; s.loft([{ p: c, r: r * 0.8 }, { p: [lerp(c[0], d[0], 0.3), lerp(c[1], d[1], 0.3), lerp(c[2], d[2], 0.3)], r }, { p: d, r: r * 0.86 }], i % 2 ? FURL : FURD, { skin: LB, seg: 9, caps: true, crease: 46 }); } for (let i = 0; i < 5; i++) { const a = i * 1.26, e = AB[3]!; tuft(s, i % 2 ? FUR : FURL, [[e[0], e[1] + 0.04, e[2]], [e[0] + Math.sin(a) * 0.06, e[1] - 0.05, e[2] + Math.cos(a) * 0.05], [e[0] + Math.sin(a) * 0.04, e[1] - 0.14, e[2] + Math.cos(a) * 0.03]], 0.034, 'leib2'); }
  // Kopf: Knochenlarve mit großen dunklen Augen, gefiederte Fühler
  const HC: V3 = [0, hd[1] + 0.07, hd[2] + 0.02]; s.ball(HC, [0.1, 0.095, 0.095], FURD, { skin: 'head', seg: 9, rows: 6 }); s.plate((u, v) => { const a = lerp(-0.85, 0.85, u), e = lerp(0.95, -0.75, v), w = v > 0.55 ? 1 - (v - 0.55) * 1.3 : 1; return [HC[0] + Math.sin(a * w) * Math.cos(e) * 0.112, HC[1] + Math.sin(e) * 0.115, HC[2] + Math.cos(a * w) * Math.cos(e) * 0.108 + 0.02 * v * v]; }, W.bone, { skin: 'head', nu: 5, nv: 5, trim: 0.06, from: HC, thick: 0.014, crease: 30, hatch: 0.1, ridge: (u, v) => 0.014 * bump(u, 0.5, 0.1) * v });
  s.both(() => { s.ball([0.072, HC[1] + 0.018, HC[2] + 0.072], [0.05, 0.056, 0.046], VOID, { skin: 'head', seg: 9, rows: 6, noOcc: true }); s.ball([0.082, HC[1] + 0.036, HC[2] + 0.108], [0.02, 0.022, 0.012], W.tq, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); });
  for (const { g, a } of wings) { const k = rig.names[a]!, P: V3[] = [[g * 0.04, hd[1] + 0.13, hd[2] + 0.03], [g * 0.1, hd[1] + 0.26, hd[2] + 0.1], [g * 0.2, hd[1] + 0.36, hd[2] + 0.12], [g * 0.32, hd[1] + 0.4, hd[2] + 0.08]]; s.tube(P, (t) => 0.011 - 0.005 * t, FURD, { skin: k, seg: 4, steps: 7, noOcc: true });
    s.cloth((u, v) => { const c = curve(P, 0.18 + 0.8 * v), w = 0.075 * Math.sin(Math.min(1, v * 0.95 + 0.12) * PI) ** 0.7 * (u * 2 - 1) * (1 + 0.25 * Math.cos(v * 40)); return [c[0] - g * w * 0.55, c[1] + w * 0.8, c[2] - Math.abs(w) * 0.3]; }, FURL, { skin: k, nu: 2, nv: 10, side: 1, thick: 0.006, noOcc: true, crease: 50, hatch: 1.4 }); }
  // Beine: vorn zwei Greifer, hinten zwei hängende
  s.both(() => { const L = rig.body.armU + rig.body.armL; s.at(rig.at('armL'), [0, 0, 0.32], 1, () => s.loft([[0, 0.022], [-L * 0.2, 0.028], [-L * 0.5, 0.017], [-L * 0.75, 0.02], [-L, 0.01]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), LEG, { skin: ['armL', 'foreL'], seg: 6, caps: true })); const h = rig.at('handL'); for (const d of [-0.02, 0.02]) s.horn([h, [h[0] + d, h[1] - 0.04, h[2] + 0.02], [h[0] + d * 1.6, h[1] - 0.075, h[2] - 0.01]], 0.01, W.boneD, { skin: 'handL', seg: 4, steps: 2, noOcc: true });
    const q = rig.at('legL'), f = rig.at('footL'); s.loft([{ p: q, r: 0.026 }, { p: [q[0], q[1] - 0.09, 0], r: 0.032 }, { p: rig.at('shinL'), r: 0.018 }, { p: [q[0], q[1] - 0.32, 0], r: 0.019 }, { p: f, r: 0.011 }], LEG, { skin: ['legL', 'shinL'], seg: 6, caps: true }); s.horn([f, [f[0], f[1] - 0.04, f[2] + 0.03], [f[0], f[1] - 0.07, f[2] + 0.02]], 0.012, W.boneD, { skin: 'footL', seg: 4, steps: 2, noOcc: true }); });
  // Flügel
  for (const [i, { g }] of wings.entries()) {
    const F = (z = 0): Surf => (u, v) => { const p = fore(u, v); return [(FW[0] + p[0]) * g, FW[1] + p[1], FW[2] - p[2] - z]; }, G = (z = 0): Surf => (u, v) => { const p = hind(u, v); return [(HW[0] + p[0]) * g, HW[1] + p[1], HW[2] - p[2] + 0.03 - z]; }, fs: Skin = (_x, _y, _z, u) => { const k = ramp(u, 0.4, 0.66); return ['x_vorn' + i, 1 - k, 'x_spitze' + i, k]; }, hs = 'x_hinten' + i, from: V3 = [g * 0.4, FW[1], 1];
    s.cloth(F(), WING, { skin: fs, nu: 14, nv: 6, from, thick: 0.012, crease: 60, noOcc: true, hatch: 1.45, hem: BAND, hemW: 0.12, inner: 0.8, wear: 0.06, shade: (u, v) => 1 + 0.16 * Math.cos(u * 34) * v });
    s.cloth(G(), WING, { skin: hs, nu: 14, nv: 5, from, thick: 0.012, crease: 60, noOcc: true, hatch: 0.05, hem: BAND, hemW: 0.13, inner: 0.8, wear: 0.05, shade: (u, v) => 1 + 0.16 * Math.cos(u * 40) * v });
    // Zeichnung: gezackte Binden, helle Felder, Adern
    const on = { from, noOcc: true, line: false } as const, zig = (a: number, b: number, v0: number, n: number, k: number): [number, number][] => Array.from({ length: n }, (_, j): [number, number] => [lerp(a, b, j / (n - 1)), v0 + (j % 2 ? k : -k)]);
    s.crack(F(0.004), zig(0.12, 0.94, 0.72, 9, 0.05), 0.034, BAND, { ...on, skin: fs, lift: 0.006 }); s.crack(F(0.004), zig(0.16, 0.9, 0.56, 9, 0.05), 0.018, WINGL, { ...on, skin: fs, lift: 0.008 }); s.crack(G(0.004), zig(0.06, 0.95, 0.68, 9, 0.03), 0.03, BAND, { ...on, skin: hs, lift: 0.006 });
    s.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => F(0.008)(u, 0.01)), (t) => 0.026 - 0.016 * t, FURD, { skin: fs, seg: 5, steps: 8, noOcc: true });
    // Augen: dunkler Hof, Messingring, dämmriger Kern; darüber das Leuchten
    const eye = (fn: (z?: number) => Surf, c: [number, number], r: [number, number], skin: Skin, glowOn: string) => { s.patch(fn(0.004), c, disc(c, r), RING, { ...on, skin, lift: 0.01 }); s.patch(fn(0.004), c, disc(c, [r[0] * 0.8, r[1] * 0.8]), W.brassL, { ...on, skin, lift: 0.015 }); s.patch(fn(0.004), c, disc(c, [r[0] * 0.6, r[1] * 0.6]), RING, { ...on, skin, lift: 0.02 }); s.patch(fn(0.004), [c[0], c[1]], disc(c, [r[0] * 0.38, r[1] * 0.38], 8), DUSK, { ...on, skin, lift: 0.025 }); s.patch(fn(0.004), c, disc(c, [r[0] * 0.86, r[1] * 0.86]), W.sun, { ...on, skin: glowOn, lift: 0.03 }); s.patch(fn(0.004), c, disc(c, [r[0] * 0.46, r[1] * 0.46], 8), W.tq, { ...on, skin: glowOn, lift: 0.036 }); };
    eye(F, [0.7, 0.36], [0.115, 0.24], fs, 'x_blick' + i); eye(G, [0.42, 0.56], [0.2, 0.25], hs, 'x_auge' + i);
    for (const u of [0.12, 0.3, 0.48]) { const p = F(0.01)(u * 0.3, 0.4 + u * 0.4); tuft(s, FURL, [[p[0] - g * 0.05, p[1], p[2] - 0.01], [p[0] + g * 0.05, p[1] - 0.02, p[2] - 0.035], [p[0] + g * 0.13, p[1] - 0.05, p[2] - 0.02]], 0.045, 'x_vorn' + i); } // Pelz auf der Flügelwurzel
  }

  const K = soft(), beat = store(() => ({ p: Math.random() * 6 })), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  /** Flügelstellung: Winkel nach oben, Anlegen nach hinten; je Clip überschrieben */
  const wingAt = (c: ExtraCtx) => { const u = c.u; let up = 0.14, amp = 0.56, fold = 0; if (c.clip === 'cast' || c.clip === 'attack1') { const lift = ramp(u, 0.2, 0.86) * (1 - ramp(u, 0.92, 1.06)), hit = ramp(u, 0.94, 1.06) * (1 - ramp(u, 1.35, 1.8)); up = 0.26 + 1.0 * lift - 1.0 * hit; amp = 0.62 * (1 - Math.max(lift, hit)) + 0.06 * lift; } else if (c.clip === 'dash' || c.clip === 'leap') { fold = ramp(u, 0.86, 1.08) * (1 - ramp(u, 1.92, 2.2)); amp = 0.62 * (1 - fold) + 0.03; up = 0.26 + 0.35 * fold; } else if (c.clip === 'death') { const d = ramp(u, 0.1, 0.6); amp = 0.5 * (1 - d); up = 0.26 - 0.2 * d; } else if (c.clip === 'stagger') { amp = 0.3; } return { up, amp, fold }; };
  return {
    key: 'lamp_moth', geometry: s.finish({ aoReach: 0.2 }), rig, style: 'float', height: 1.35, bound: 1.8, tip: [0, 0, 0.1], clips: CLIPS, dissolve: '#f2dca6', wind: 0.6, opts: { hover: HOVER, toeOut: 0.1 },
    stance: { hip: [0, 0, 0], hipR: [0.86, 0, 0], spine: [0.06, 0, 0], chest: [0.04, 0, 0], head: [-0.78, 0, 0], ...CURL, fR: [0.05, 0.08, -0.2, 0.7], fL: [-0.05, 0.08, -0.28, 0.8] },
    life: (c) => { const m = beat(c.S), strong = K(c, 'kraft', has(c, 'empower') || has(c, 'haste') ? 1 : 0, 6), w = (9.5 + 6 * strong + 4 * c.speed) * (c.clip === 'stagger' ? 2.2 : 1); m.p += w * c.dt; const a = c.clip === 'death' ? 0 : wingAt(c).amp / 0.62; c.P[C.hip + 1]! -= 0.1 * a * Math.sin(m.p + 0.5); c.P[C.hipR]! += 0.035 * a * Math.sin(m.p + 1.2); if (!c.clip) { c.P[C.hip]! += 0.08 * Math.sin(c.t * 1.3); c.P[C.hipR + 2]! += 0.1 * Math.sin(c.t * 1.3 + 0.6); }  },
    extra: (c) => {
      const S = c.S, m = beat(S), { up, amp, fold } = wingAt(c), lit = K(c, 'blick', has(c, 'empower') || has(c, 'haste') ? 1 : 0, 5, 3) * (c.clip === 'death' ? 1 - ramp(c.u, 0.2, 0.7) : 1), s0 = Math.sin(m.p), s1 = Math.sin(m.p - 0.95), s2 = Math.sin(m.p - 0.45);
      for (const w of wings) { const g = w.g; S.q[w.f]!.multiply(q.setFromEuler(e.set(0.12 * s1 * amp, g * (up + amp * s0), g * -0.95 * fold))); S.follow(w.t); S.q[w.t]!.multiply(q.setFromEuler(e.set(0, g * 0.62 * amp * s1, g * -0.2 * fold))); S.q[w.h]!.multiply(q.setFromEuler(e.set(0, g * (up * 0.8 + amp * 0.85 * s2 - 0.05), g * -0.5 * fold)));
        for (const id of [w.e, w.d]) { S.follow(id); if (lit < 0.3) hide(c, id); } S.q[w.a]!.multiply(q.setFromEuler(e.set(0.1 * Math.sin(c.t * 2.4 + g) + 0.5 * fold, 0, g * -0.12 * Math.sin(c.t * 1.7 + g)))); }
    },
  };
}
