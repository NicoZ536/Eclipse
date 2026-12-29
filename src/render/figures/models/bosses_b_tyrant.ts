/** Karhaz, der Aschefürst: wandelnder Schmelzofen aus Basaltsäulen und schwarzem Eisen, Ofenmaul in der Brust, Dornenkrone, Amboss auf der Schulter, Schmiedehammer. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { gesture } from './bosses_gesture';
import { arm, armFrame, boot, cloth, fist, foreFrame, glow, leather, leg } from '../parts/body';
import { capeChains, gauntlet, greave, sash, vambrace } from '../parts/gear';
import { about } from './enemies_b_bits';
import { heavyClips } from './bosses_b_clips';
import { TYRANT_CLIPS, TYRANT_MOVES, TYRANT_POSES, TYRANT_STANCE, hammerDown } from './bosses_b_tyrant_clips';
import { PI, chainLinks, hash, jag, lerp, onto, phases, pose, relic, restHead, swell, tatters, tuck, type Fn } from './bosses_b_parts';
import { BASALT, CAP, EDGE, EMBER, GLUT, HOT, IRON, RIM, CLEFT, RUST, SLAG, anvil, emberBed, forgeHammer, furnace, pillar, slagBack, tyrantHead } from './bosses_b_tyrant_parts';

const MANTLE = cloth('#98683f', '#5e4238', { raw: true, noise: 0.25 }), APRON = leather('#9a6e48', '#6c4a38', { raw: true });

/** Säulen: Ansatz (x, Rumpfhöhe 0..1, z), Richtung, Länge, Radius, Ecken, Trommeln, Gruppe */
const PILLARS: [V3, V3, number, number, number, number, number][] = [
  [[-0.17, 0.72, -0.25], [-0.2, 0.93, -0.3], 0.8, 0.17, 6, 3, 1], [[0.12, 0.7, -0.28], [0.12, 0.86, -0.48], 0.6, 0.15, 5, 2, 1], [[-0.4, 0.7, -0.2], [-0.5, 0.8, -0.3], 0.5, 0.135, 7, 2, 0],
  [[0.34, 0.62, -0.22], [0.42, 0.74, -0.5], 0.4, 0.11, 5, 1, 2], [[-0.03, 0.52, -0.33], [0.0, 0.62, -0.78], 0.41, 0.12, 4, 1, 4], [[-0.29, 0.48, -0.3], [-0.35, 0.55, -0.76], 0.33, 0.1, 6, 1, 3], [[0.26, 0.44, -0.3], [0.36, 0.5, -0.78], 0.27, 0.105, 5, 1, 5],
  [[-0.47, 0.52, -0.12], [-0.8, 0.5, -0.36], 0.26, 0.07, 5, 1, 0], [[0.04, 0.95, -0.14], [0.08, 1, -0.12], 0.32, 0.075, 5, 1, 1], [[0.12, 0.34, -0.36], [0.16, 0.4, -0.9], 0.19, 0.066, 4, 1, 4], [[-0.44, 0.3, -0.2], [-0.62, 0.42, -0.66], 0.22, 0.062, 6, 1, 3],
];

/** Ecken der Schlagfläche und Keilspitze im Waffenrahmen */
const HAMMER_FACE: V3[] = [[0.2, -0.52, 1.14], [-0.2, -0.52, 1.14], [0.2, -0.52, 1.56], [-0.2, -0.52, 1.56], [0.22, -0.3, 1.58], [-0.22, -0.3, 1.58], [0, 0.76, 1.6], [0, 0.66, 1.46]];

const FORGED = glow('#d9882a', 0.42, '#f2b050'), WHITE = glow('#ffe2a0', 0.7, '#fff0c8');
/** Sitz der Schmiedeplatten: springen in 0,12 s auf den Leib, fliegen in 0,3 s davon */
const seats = new WeakMap<object, number[]>();
function plateK(c: ExtraCtx, i: number, on: number) { let k = seats.get(c.S); if (!k) seats.set(c.S, (k = [0, 0, 0, 0])); k[i] = on ? Math.min(1, k[i]! + c.dt / 0.12) : Math.max(0, k[i]! - c.dt / 0.3); return k[i]!; }
interface Mood { press: number; heat: number; breath: number; at: number }
const moods = new WeakMap<object, Mood>();
/** Hitze der Esse je Aktion: steigt beim Ausholen, entlädt sich danach */
const HEAT: Record<string, number> = { at_ashrain: 1, at_call: 0.9, at_forge: 0.8, at_flood: 1.2, at_hammer: 0.5, at_leap: 0.5, at_fissures: 0.6, at_sparks: 0.4, at_hunt: 0.5, phase: 1.2 };
/** geglättet und einmal je Bild: Hammer am Boden, Hitze, Atem */
function mood(c: ExtraCtx): Mood {
  let m = moods.get(c.S); if (!m) moods.set(c.S, (m = { press: 1, heat: 0, breath: 0, at: -1 })); if (m.at === c.t) return m; m.at = c.t;
  const want = hammerDown(c.act || c.clip, c.clip, c.u, c.phase), k = want > m.press ? 34 : 7; m.press += (want - m.press) * (1 - Math.exp(-k * c.dt));
  const intro = c.act === 'intro' ? Math.min(1, Math.max(0, (c.at - 0.55) * 4)) * 1.1 - 0.9 * Math.max(0, 1 - c.at * 1.8) : 0, h = c.act === 'intro' ? intro : HEAT[c.act] ? HEAT[c.act]! * (c.u < 1 ? c.u : Math.max(0, 1.6 - 0.6 * c.u)) : 0; m.heat += (h - m.heat) * (1 - Math.exp(-9 * c.dt));
  m.breath = Math.sin(c.t * 1.9) * (1 + 0.6 * Math.min(1, m.heat)); return m;
}
/** Sterben der Esse: letztes Auflodern, Flackern, Erlöschen */
const dying = (u: number) => (u < 0.08 ? 1 + 4 * u : u < 0.62 ? Math.max(0.12, (1.32 - (u - 0.08) * 1.9) * (0.82 + 0.18 * Math.sin(u * 74))) : Math.max(0.03, 0.12 - (u - 0.62) * 0.4));

export function ashTyrant(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.42, legL: 0.4, ankle: 0.11, hipW: 0.2, spine: 0.2, chest: 0.3, neckH: 0.31, neck: 0.06, shH: 0.25, shW: 0.44, armU: 0.42, armL: 0.4, head: 0.3, foot: 0.24 }));
  rig.pos[3 * 3 + 2] = 0.04; rig.pos[4 * 3 + 2] = 0.1;
  const hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), Y = (t: number) => hip + (sh - hip) * t;
  const capeS = { w0: 0.36, w1: 0.6, y0: Y(0.12), y1: 0.08, z0: -0.36, z1: -0.62 }, cn = capeChains(rig, { ...capeS, parent: 'hips', cols: 4, segs: 4, stiff: 0.06 });
  const front: V3[] = [0, 1, 2, 3].map((i) => [0.02, hip + 0.02 - i * 0.2, 0.33 - i * 0.012]); rig.chain('tab', 'hips', front, { stiff: 0.1, gravity: 7, drag: 4, pad: 0.07 });
  rig.chain('kette', 'hips', [0, 1, 2, 3].map((i): V3 => [-0.31 - i * 0.012, hip - 0.02 - i * 0.14, 0.14 + i * 0.01]), { stiff: 0.05, gravity: 9, drag: 2, pad: 0.05 });
  rig.chain('bart', 'head', [0.1, -0.35, -0.8, -1.25].map((y, i): V3 => [0, hd[1] + rig.body.head * y, hd[2] + rig.body.head * (0.62 + 0.06 * i)]), { hair: true, stiff: 0.12, gravity: 7, drag: 3, pad: 0.03, radial: [0, 0, 1], onto: 'chest' }); // hängt nur im Netz der Modelldatei
  // Basaltkamm: elf Säulen in drei Größen, schief um einen Gipfel rechts vom Kopf; sechs Gruppen heben sich in späteren Phasen
  const F: V3 = [0, Y(0.42), 0.02];
  const gd: V3[] = [[-0.6, 0.8, -0.2], [0, 1, -0.3], [0.6, 0.8, -0.2], [-0.5, 0.4, -0.8], [0, 0.4, -0.9], [0.5, 0.4, -0.8]], ridge = gd.map((_, i) => rig.bone('x_saeule' + i, 'chest', F));
  const FC: V3 = [0, Y(0.62), 0.33], xBed = rig.bone('x_glut', 'chest', FC), xSeam = rig.bone('x_fugen', 'chest', F), xVein = rig.bone('x_adern', 'chest', [0, Y(0.4), 0]), doorL = rig.bone('x_torL', 'chest', [0.23, FC[1], FC[2] - 0.05]), doorR = rig.bone('x_torR', 'chest', [-0.23, FC[1], FC[2] - 0.05]), jaw = rig.bone('x_kiefer', 'head', [0, hd[1] + 0.06, hd[2] + 0.02]);
  const PLATES: V3[] = [[0.47, sh + 0.1, 0.12], [-0.47, sh + 0.1, 0.12], [0.31, Y(0.5), 0.36], [-0.31, Y(0.5), 0.36]], plate = PLATES.map((p, i) => rig.bone('x_platte' + i, 'chest', p));
  const flame = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * 2 * PI + 0.2; return rig.bone('x_flamme' + i, 'head', [Math.sin(a) * 0.105, hd[1] + 0.34, hd[2] + 0.01 + Math.cos(a) * 0.12]); });
  const s = new Sculpt(rig, detail), from: V3 = [0, Y(0.5), 0];

  // ---- Leib: Kesselbauch aus Schlacke, nach oben zur Glut geneigt
  const lump = (y: number) => (a: number) => 1 + 0.12 * (noise3(Math.cos(a) * 2.4 + 5, y * 7, Math.sin(a) * 2.4) - 0.5) * 2;
  s.loft([[-0.24, 0.2, 0.17, 0.15], [-0.05, 0.3, 0.27, 0.2], [0.16, 0.35, 0.345, 0.22], [0.4, 0.38, 0.365, 0.27], [0.62, 0.41, 0.33, 0.33], [0.85, 0.42, 0.24, 0.36], [1.02, 0.36, 0.17, 0.32], [1.16, 0.2, 0.12, 0.2]].map(([t, x, z, b], i) => ({ p: [0, Y(t!), 0] as V3, r: [x!, z!] as [number, number], back: b!, n: 2.3, f: lump(i) })), SLAG, { skin: ['hips', 'spine', 'chest'], seg: 18, crease: 34, caps: 'end', flat: true, shade: (a, v) => 0.75 + 0.35 * Math.max(0, Math.sin(a)) * v });
  s.both(() => { arm(s, SLAG, { r: 2.05, muscle: 1.22 }); leg(s, SLAG, { r: 1.85, muscle: 1.12 }); boot(s, IRON, { sole: EDGE, size: 2.0, shaft: 0.3, toe: 0.1 }); greave(s, IRON, { trim: RIM, k: 2.0, spike: 1.6 }); fist(s, SLAG, { size: 2.3 }); });
  // ---- Rücken: Glutbett, davor der Säulenkamm, darunter eine zusammengebackene Schlackeplatte mit glimmenden Fugen
  emberBed(s, [0, Y(0.8), -0.17], [0.5, 0.4, 0.36], 'x_fugen');
  s.keep(() => {
    for (const [b, d, l, r, sides, drums, g] of PILLARS) onto(s, [b[0], Y(b[1]), b[2]], d, l * 9, () => pillar(s, 'x_saeule' + g, { r, y0: -0.14, y1: l, sides, seed: Math.round(l * 100), drums, step: r * (0.45 + hash(l * 31) * 0.7), ...(r > 0.09 ? { crack: CLEFT } : {}) }));
  });
  slagBack(s, Y, ['chest', 'spine'], 'x_adern');

  // ---- Ofenmaul: die eine Lichtquelle, nach schräg oben geöffnet
  const TILT = -0.52; s.at(FC, [TILT, 0, 0], 1, () => furnace(s, 0.235, 0.25, { skin: 'chest', bed: 'x_glut', doorL: 'x_torL' }));
  // Panzerreste an Flanken und Bauch
  const hull: Fn = (u, v) => { const a = lerp(-1.6, 1.6, u), t = lerp(0.95, -0.02, v), r = 0.36 + 0.06 * Math.sin(t * 2.4 + 0.3); return [Math.sin(a) * (r + 0.02), Y(t), Math.cos(a) * (0.27 + 0.1 * Math.sin(Math.min(1.2, 1.25 - t) * 1.9))]; };
  s.both((sd) => { for (const [u0, u1, v0, v1, k] of [[0.74, 0.98, 0.12, 0.5, 1], [0.72, 1.0, 0.5, 0.8, 2]] as const) relic(s, (u, v) => { const q = hull(lerp(u0, u1, u), lerp(v0, v1, v)), g = 1.05 + 0.06 * v; return [q[0] * g, q[1], q[2] * g]; }, IRON, { skin: ['chest', 'spine'], from, nu: 4, nv: 3, edge: EDGE, trim: RIM, trimW: 0.16, sides: ['v1'], thick: 0.026, inner: true, cut: k === 1 && sd < 0 ? { u0: jag(5, 0.3, 3) } : {} }); });
  relic(s, (u, v) => { const a = lerp(-1.0, 1.0, u), t = lerp(0.2, -0.04, v) - 0.06 * Math.cos(a); return [Math.sin(a) * 0.37, Y(t), Math.cos(a) * 0.37 + 0.012]; }, IRON, { skin: ['spine', 'hips'], from: [0, Y(0.1), 0], nu: 7, nv: 2, edge: EDGE, trim: RIM, trimW: 0.2, sides: ['v0'], thick: 0.022, cut: { v1: jag(12, 0.25, 6) } });

  // ---- Schultern: links der Amboss auf Eisenschalen, rechts eine Kuppel mit zwei großen Dornen
  const top: Skin = () => ['shL', 0.7, 'armL', 0.3], cap = (k: number): Fn => (u, v) => { const a = lerp(-2.0, 2.0, u), e = lerp(1.3, -0.4 - 0.15 * Math.cos(a), v), c = Math.cos(e), o = 1 + 0.25 * v * v; return [Math.cos(a) * c * 0.25 * k * o - 0.02, Math.sin(e) * 0.19 * k + 0.03, Math.sin(a) * c * 0.27 * k * o]; };
  s.both((sd) => armFrame(s, () => {
    for (let i = 2; i >= 1; i--) relic(s, (u, v) => { const a = lerp(-1.8, 1.8, u), q = (0.235 - i * 0.012) * (1 + 0.14 * v); return [Math.cos(a) * q, -0.04 - i * 0.1 - v * 0.15, Math.sin(a) * q * 1.06]; }, IRON, { skin: 'armL', from: [0, -0.1 - i * 0.09, 0], nu: 7, nv: 2, edge: EDGE, trim: RIM, trimW: 0.2, sides: ['v1'], thick: 0.022, cut: i === 2 && sd < 0 ? { v1: jag(3, 0.3, 7) } : {} });
    relic(s, cap(sd > 0 ? 0.94 : 1.06), IRON, { skin: top, from: [0, -0.05, 0], nu: 8, nv: 4, edge: EDGE, trim: RIM, trimW: 0.16, sides: ['v1'], thick: 0.032 });
  }));
  anvil(s, [0.5, sh + 0.36, 0.02], [0, -0.5, -0.16], 0.36, top); 
  s.right(() => armFrame(s, () => { for (const [a, e, l] of [[0.62, 0.5, 0.26], [-0.55, 0.5, 0.42]] as const) { const c = Math.cos(e), p: V3 = [Math.cos(a) * c * 0.25, Math.sin(e) * 0.19 + 0.03, Math.sin(a) * c * 0.27]; s.horn([[p[0] * 0.8, p[1] * 0.8, p[2] * 0.8], [p[0] * 1.45, p[1] + 0.09 + l * 0.2, p[2] * 1.45], [p[0] * 1.6, p[1] + 0.12 + l, p[2] * 1.65]], 0.1, IRON, { skin: top, seg: 6, steps: 5, crease: 20 }); } }));
  // ---- Unterarme: rechts Eisenstulpe mit Dornen, links nur Kette über glimmendem Stein
  s.right(() => { vambrace(s, IRON, { trim: RIM, k: 2.15 }); gauntlet(s, IRON, { trim: RIM, k: 2.0 }); foreFrame(s, () => { for (const [y, l] of [[-0.1, 0.15], [-0.23, 0.11]] as const) s.horn([[0.1, y, -0.02], [0.2, y + 0.02, -0.03], [0.2 + l * 0.4, y + l, -0.03]], 0.042, IRON, { skin: 'foreL', seg: 5, steps: 3, crease: 20 }); }); });
  foreFrame(s, () => { for (let i = 0; i < 3; i++) relic(s, (u, v) => { const a = lerp(-1.3, 1.3, u), r = 0.128 - i * 0.012; return [Math.cos(a) * r, -0.05 - i * 0.12 - v * 0.13, Math.sin(a) * r * 1.08]; }, CAP, { skin: 'foreL', from: [0, -0.1 - i * 0.12, 0], nu: 4, nv: 2, edge: BASALT, thick: 0.03, cut: { v1: jag(i * 5 + 2, 0.3, 4), u0: jag(i + 7, 0.2, 3) } }); chainLinks(s, (t) => [Math.cos(t * 13) * 0.135, -0.1 - t * 0.24, Math.sin(t * 13) * 0.14], 9, 0.05, RUST, 'foreL'); });

  // Weißglut: vier frisch geschmiedete Platten über Schultern und Brust; je Viertel Schild springt eine ab
  s.keep(() => {
    PLATES.forEach((p, i) => { const sd = i % 2 ? -1 : 1, top = i < 2; relic(s, (u, v) => { const a = lerp(-1, 1, sd > 0 ? u : 1 - u), h = lerp(1, -1, v); return top ? [p[0] + a * 0.21, p[1] + 0.15 * Math.cos(a * 1.15) - 0.05 * h, p[2] + 0.02 - h * 0.21] : [p[0] + a * 0.17 * (1 - 0.18 * v), p[1] + h * 0.24, p[2] + 0.1 * Math.cos(a * 1.2) - Math.abs(p[0] + a * 0.17) * 0.22]; }, FORGED, { skin: 'x_platte' + i, from: [p[0] * 0.6, p[1] - (top ? 0.2 : 0), p[2] - (top ? 0 : 0.2)], nu: 4, nv: 3, edge: HOT, trim: WHITE, trimW: 0.2, sides: ['v0', 'v1'], thick: 0.04, inner: true }); });
  });
  about(s, hd, 1.24, () => tyrantHead(s, 'x_kiefer')); // Gesicht und Krone größer: der Blick zählt auch von weit oben
  s.keep(() => {
    flame.forEach((_, i) => { const n = 'x_flamme' + i, o = rig.at(n), dx = o[0], dz = o[2] - hd[2] - 0.01, l = [0.42, 0.34, 0.5, 0.56, 0.4, 0.46][i]!; for (const [k, p, z] of [[1, GLUT, 0], [0.6, HOT, 0.03]] as const) s.horn([[o[0], o[1] - 0.03, o[2] + z], [o[0] + dx * 0.6 + 0.03, o[1] + l * 0.35 * k, o[2] + dz * 0.6 + z], [o[0] + dx * 0.5 - 0.03, o[1] + l * 0.7 * k, o[2] + dz * 0.5 + z], [o[0] + dx * 0.9 + 0.02, o[1] + l * k, o[2] + dz * 0.8 + z]], 0.1 * k, p, { skin: n, seg: 5, steps: 6, flat: 0.6, noOcc: true, taper: 1.5 }); });
  });

  // ---- Gürtel, Schmiedeschürze, Kette, Aschemantel, Hammer
  s.loft([{ p: [0, hip - 0.03, 0.01], r: [0.3, 0.27] }, { p: [0, hip - 0.02, 0.01], r: [0.335, 0.31] }, { p: [0, hip + 0.09, 0.01], r: [0.335, 0.315] }, { p: [0, hip + 0.1, 0.01], r: [0.3, 0.28] }], APRON, { skin: ['hips', 'spine'], seg: 16, flat: true, crease: 30 });
  s.at([0, hip + 0.035, 0.325], [0, 0, 0], 1, () => s.loft([{ p: [0, 0, 0], r: [0.12, 0.09], n: 4 }, { p: [0, 0, 0.03], r: [0.12, 0.09], n: 4 }, { p: [0, 0, 0.05], r: [0.08, 0.055], n: 4 }], RIM, { skin: 'hips', seg: 10, caps: true, crease: 20 }));
  sash(s, 'tab', APRON, { pts: front, w0: 0.2, w1: 0.24, nu: 8, nv: 8, wear: 0.24, edge: leather('#8f7a66', '#6a594b', { raw: true }) });
  s.both(() => { for (const [a0, a1, l] of [[0.72, 1.45, 0.34], [1.5, 2.3, 0.3]] as const) relic(s, (u, v) => { const a = lerp(a0, a1, u), q = 1 + v * 0.22; return [Math.sin(a) * 0.345 * q, hip + 0.01 - v * l * (1 - 0.16 * (2 * u - 1) ** 2), Math.cos(a) * 0.32 * q + 0.01]; }, IRON, { skin: ['hips', 'legL'], from: [0, hip, 0], nu: 4, nv: 3, edge: EDGE, trim: RIM, trimW: 0.14, sides: ['v1'], thick: 0.024, inner: true, cut: { v1: jag(a0 * 10, 0.12, 4) } }); });
  chainLinks(s, (t) => [-0.37 - t * 0.06, hip - 0.0 - t * 0.44, 0.2 + t * 0.02], 6, 0.058, RUST, 'hips', [0, 1, 2].map((k) => `kette${k}`));
  tatters(s, cn, MANTLE, { ...capeS, hem: EMBER, hemW: 0.06, strips: [[0, 0.26, 0.74], [0.26, 0.52, 1], [0.52, 0.76, 0.84], [0.76, 1, 0.95]], gap: 0.07, wear: 0.24, folds: 1.3, wrap: 0.24 });
  let tip = 0; s.weapon('R', (k) => { tip = forgeHammer(s, k); });

  const head = rig.id('head'), chestB = rig.id('chest'), extra = (cx: ExtraCtx) => {
    const m = mood(cx); restHead(cx, HAMMER_FACE, m.press); const p = phases(cx), S = cx.S, t = cx.t, br = 0.5 + 0.5 * m.breath, hot = m.heat, dead = cx.clip === 'death' ? dying(cx.u) : 1, burst = cx.pt < 9 ? Math.exp(-(((cx.pt - 1.55) / 0.3) ** 2)) : 0, open = (p.a * 0.07 + p.b * 0.12 + hot * 0.05 + burst * 0.16 + br * 0.012) * dead;
    for (let i = 0; i < ridge.length; i++) { const d = gd[i]!, w = open * (1 + 0.25 * swell(t, 1.4, i * 1.7)); pose(S, ridge[i]!, d[0] * w, d[1] * w, d[2] * w, d[2] * open * 0.7, 0, -d[0] * open * 0.7, 1 + open * 0.3); }
    S.s[xSeam] = lerp(0.74, 0.98, p.b * 0.7 + p.a * 0.3) * (0.7 + 0.3 * dead); S.s[xVein] = lerp(0.8, 1, p.a * 0.6 + p.b * 0.4) * (0.75 + 0.25 * dead); pose(S, xBed, 0, 0, (0.02 * p.a + 0.015 * br) * dead, 0, 0, 0, (0.84 + 0.1 * p.a + 0.05 * p.b + 0.12 * br + 0.22 * hot + 0.3 * burst) * dead);
    const gate = (0.3 + 0.16 * br + p.a * 1.0 + p.b * 0.3 + hot * 0.9 + burst * 0.5) * Math.min(1, dead + 0.3); pose(S, doorL, 0.02 * p.a, 0, 0, -0.25 * p.a, gate, 0); pose(S, doorR, -0.02 * p.a, 0, 0, -0.25 * p.a, -gate * 0.88, 0.1 * p.b);
    const ward = cx.shield ?? 0; for (let i = 0; i < 4; i++) { const on = ward > i * 0.25 ? 1 : 0, w = (S.s[plate[i]!] = 1, plateK(cx, i, on)); if (w < 0.02) { tuck(S, plate[i]!, chestB); continue; } const off = on ? 0 : 1 - w; pose(S, plate[i]!, (i % 2 ? -1 : 1) * 0.7 * off, 0.35 * off, 0.4 * off, 2 * off, 0, (i % 2 ? 1 : -1) * 2.4 * off, on ? w * (1 + 0.015 * m.breath) : Math.min(1, w * 1.6)); }
    pose(S, jaw, 0, -0.01 * cx.P[43]!, 0, 0.45 * cx.P[43]! + 0.04 * br);
    for (let i = 0; i < flame.length; i++) { const k = (p.a * 0.62 + p.b * 0.55 + hot * 0.35 + burst * 0.5) * dead; if (k < 0.02) { tuck(S, flame[i]!, head); continue; } pose(S, flame[i]!, 0, 0, 0, -0.08 + 0.1 * swell(t, 5.3, i), swell(t, 3, i * 2) * 0.4, 0.12 * swell(t, 6.1, i * 1.6), k * (1 + 0.14 * swell(t, 9, i * 2.1))); }
  };
  // Lebenszeichen: schwerer Atem, Gewicht von Fuß zu Fuß, beim Gehen zieht er den Hammer hinter sich her
  const life = (c: ExtraCtx) => {
    const P = c.P, m = mood(c), t = c.t; if (c.clip) { if (c.clip !== 'death' && c.clip !== 'stagger') P[C.chest]! += -0.035 * m.breath; return; }
    const own = c.act ? undefined : TYRANT_POSES[c.phase - 2]; if (own) { const f = 1 - 0.8 * Math.min(1, c.speed * 1.6); for (let i = 0; i < C.two; i++) P[i]! += own[i]! * (i < C.spine || i >= C.fR ? f : 1); if (c.phase > 2) { const b = Math.sin(t * 3.4); P[C.hip + 1]! -= 0.02 * b; P[C.chest]! -= 0.09 * b; P[C.head]! += 0.07 * Math.sin(t * 3.4 - 0.9); P[C.hip]! += 0.05 * Math.sin(t * 1.3); P[C.head + 2]! += 0.1 * Math.sin(t * 1.3 - 0.6); } }
    const w = c.phase === 2 ? 0 : Math.min(1, c.speed * 2.6), sway = Math.sin(t * 0.8) * (1 - w); P[C.chest]! += -0.12 * m.breath; P[C.spine]! += 0.05 * m.breath + 0.07 * w; P[C.R + 1]! += 0.05 * m.breath; P[C.L + 1]! += 0.06 * m.breath; P[C.head]! += 0.05 * Math.sin(t * 1.9 - 0.8);
    P[C.hip]! += 0.1 * sway; P[C.hipR + 2]! += 0.08 * sway; P[C.hipR + 1]! += 0.12 * Math.sin(t * 0.8 + 0.6) * (1 - w); P[C.spine + 2]! -= 0.06 * sway; P[C.hip + 1]! -= 0.03 * (1 + m.breath) * (1 - w);
    P[C.R]! += 0.1 * w; P[C.R + 1]! += 0.0; P[C.R + 2]! -= 0.62 * w; P[C.dR]! += 0.42 * w; P[C.dR + 2]! -= 0.86 * w; P[C.chest + 1]! -= 0.14 * w;
    const g = gesture(c, 5.4, 1.9), v = g.u * PI * 2; // abwechselnd: Asche abschnauben, den Nacken knacken lassen
    if (g.n % 2) { P[C.chest]! += (-0.3 * Math.sin(v) - 0.06) * g.k; P[C.head]! -= 0.4 * Math.sin(v) * g.k; P[C.jaw]! += 0.7 * g.k; P[C.L + 1]! += 0.22 * g.k; P[C.L]! += 0.16 * g.k; P[C.hip + 1]! -= 0.05 * g.k; }
    else { P[C.head + 2]! += 0.42 * Math.sin(v) * g.k; P[C.head + 1]! += 0.3 * Math.sin(v + 1) * g.k; P[C.chest + 1]! += 0.18 * Math.sin(v) * g.k; P[C.L + 1]! += 0.3 * g.k; P[C.L + 2]! += 0.36 * g.k; P[C.chest + 2]! += 0.12 * Math.sin(v) * g.k; }
  };
  return { key: 'ash_tyrant', geometry: s.finish(), rig, style: 'maul', height: 2.25, size: 1.06, bound: 2.9, tip: [0, 0, tip], extra, life, moves: TYRANT_MOVES, armour: '#ffe0a8', dissolve: '#ff8a2a', wind: 0.9, clips: { ...heavyClips({ roarR: [-0.75, -0.5, 0.15], roarD: [-0.55, 0.75, 0.2], roarL: [0.82, -0.3, 0.2] }), ...TYRANT_CLIPS }, gait: { swing: 0.16, swingR: 0.06, sway: 1.7, bob: 1.9, stride: 0.82, lean: 0.7, lift: 1.05 }, opts: { grip2: -0.36, wide: 0.13, toeOut: 0.36 },
    stance: TYRANT_STANCE };
}
