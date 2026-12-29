/** Maera, Priesterin: freundlich und müde, sie bringt die Seelen der Verlorenen zur Ruhe. Kerzenkrone mit herablaufendem Wachs über der Kapuze, aschvioletter Chormantel mit gestickter schwarzer Sonne, daran Leinenstreifen mit den Namen der Toten; vor der Brust die Flammenschale. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { boot, fist, glow, torso } from '../parts/body';
import { dye, eased, fleshOf, hairOf, hairShell, live, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { chainSkin, cowl, hood, sash, skirtChains, sunMark } from '../parts/gear';
import type { Builder } from './index';
import { PI, add, girdle, hoop, lathe, lerp, mantleChains, mantleCloth, poised, sleeve, trunk, wrap, type MantleShape } from './npcs_parts';
import { robeSkirt } from './npcs_robe';

const FLAME = glow('#ffd27a', 0.9, '#fff0c4'), FIRE = glow('#ff9a3c', 0.75), WAX: Paint = { c: '#f2e6c4', c2: '#d8c492', raw: true, noise: 0.1, ao: false, glow: 0.2 };
const FACE: Person = { tone: '#b9845f', deep: '#6d4433', warm: '#bf6a54', iris: '#6b4526', rim: '#22150f', brow: '#3c2a20', lips: '#96554a', lipLow: '#a9665a', scalp: '#3a2a22', age: 0.45, own: 0.5, ears: false,
  build: { jaw: -0.06, chin: 0.1, nose: [1.0, 1.05, 0.15], cheek: 0.5, gaunt: 0.3, open: 0.84, browW: 0.62, browTilt: -0.75, browUp: 0.006, lip: 1.1,
    /* müde und gütig: große, schwere Lider, außen gesenkt, volle Unterlippe */ eye: { w: 1.04, slant: -0.02, up: 0.94, low: 1.1, peak: 0.95, hood: 0.4, fold: 1.4, bag: 0.75, line: 0.8, lash: 0.7, iris: 1.04, core: '#a06a34', coreMix: 0.3, ring: 0.86 }, brow: { arch: 1.5, end: 1.3 }, mouth: { w: 1.04, up: 0.85, low: 1.15, bow: 1.6, smile: 0.003 } } };

type Fn = (u: number, v: number) => V3;
type Bind = (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
/** Ausschnitt des Chormantels, um `lift` nach außen gerückt: liegt auf und schwingt mit ihm */
function onCope(f: Fn, sk: Bind, map: (u: number, v: number) => [number, number], lift: (u: number, v: number) => number): { fn: Fn; skin: Bind } {
  return { fn: (u, v) => { const p = f(...map(u, v)), l = Math.hypot(p[0], p[2]) || 1, k = 1 + lift(u, v) / l; return [p[0] * k, p[1] + 0.004, p[2] * k]; }, skin: (x, y, z, u, v) => sk(x, y, z, ...map(u, v)) };
}
/** Leinenstreifen mit dem Namen eines Toten */
function nameStrip(s: Sculpt, f: Fn, sk: Bind, u0: number, len: number, linen: Paint, ink: Paint) {
  const w = 0.03, { fn, skin } = onCope(f, sk, (u, v) => [u0 + (u - 0.5) * w * (1 + 0.15 * v), 0.225 + v * len], (u, v) => 0.016 + 0.012 * v + 0.004 * Math.sin(u * PI)), from: V3 = [0, 1, 0];
  s.cloth(fn, linen, { skin, nu: 2, nv: 4, from, thick: 0.004, wear: 0.12, hatch: 0, noOcc: true }); for (let i = 0; i < 3; i++) { const v = 0.4 + i * 0.18; s.crack(fn, [[0.2, v], [0.5, v + 0.01], [i === 1 ? 0.62 : 0.82, v]], 0.0045, ink, { skin, from, lift: 0.005, even: true }); }
}

export const maera: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.178, hipW: 0.103, spine: 0.13, chest: 0.17, neckH: 0.235, neck: 0.06, head: 0.236, armU: 0.28, armL: 0.262, legU: 0.45, legL: 0.44 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const robe = { y0: h + 0.1, y1: 0.035, r0: [0.122, 0.105] as [number, number], r1: [0.27, 0.275] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), cope: MantleShape = { name: 'cope', az: [0.95, 2 * PI - 0.95], y1: 0.05, cols: 6, segs: 4, flare: 1.55, deep: [0.182, 0.14], cut: (u) => 0.2 * (1 - Math.sin(u * PI)) }, cc = mantleChains(rig, cope);
  const st: V3[] = [[0, h + 0.09, 0.135], [0, h - 0.2, 0.225], [0, h - 0.45, 0.275], [0, h - 0.7, 0.3]]; rig.chain('stole', 'hips', st, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); rig.bone('x_flame', 'wpnL', add(rig.at('wpnL'), [-0.1, 0.09, 0.05])); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.92)), form = { chest: 0.98, waist: 0.9, depth: 0.95, bust: 0.7 }, core = trunk(s, form), gold = plateOf('#d6a849', '#9a6f2c'), bronze = plateOf('#a9743c', '#734a24'), ivory = dye('#efe4c8', '#c9b78f', { noise: 0.12 }), ash = dye('#7f7398', '#564b70', { noise: 0.22 }), dusk = dye('#4c4364', '#352e4a', { noise: 0.22 }), under = dye('#b59b70', '#8a7450'), hair = hairOf('#3f2c22', '#6a4a36'), ink: Paint = { c: '#3a3048', raw: true, noise: 0, ao: false }, thread: Paint = { c: '#e2b659', raw: true, noise: 0, ao: false, glow: 0.4 };
  torso(s, ivory, form); s.both(() => boot(s, dye('#6f543f', '#4b382a'), { shaft: 0.15 }));
  const gown = robeSkirt(s, rc, ivory, { ...robe, folds: 7, depth: 0.22, nu: 32, nv: 7, hem: ash, hemW: 0.09 }); s.fine(() => s.seam(gown.fn, Array.from({ length: 12 }, (_, i): [number, number] => [0.02 + i * 0.087, 0.885]), 0.004, { skin: gown.skin, from: [0, h - 0.3, 0], lift: 0.006, paint: thread }));
  s.both(() => { sleeve(s, ivory, { r0: 0.068, r1: 0.062, bell: 0.18, cuff: ash, cuffLen: 0.08, lining: dusk, folds: 1.4 }); fist(s, fleshOf(FACE), { size: 0.88, open: 1 }); });
  // Stola mit Sonne und Tropfen, breite Leibbinde, Kordel mit Quasten
  const sf = sash(s, 'stole', dusk, { pts: st, w0: 0.056, w1: 0.095, hem: gold, edge: gold, nu: 5, nv: 7, point: 0.12 }), sfs = chainSkin(rig, ['stole']); sunMark(s, { fn: sf, skin: sfs }, [0.5, 0.74], [0.26, 0.065], thread, { n: 8, star: true, ray: 1.45, from: [0, h - 0.4, 0], lift: 0.014 }); s.fine(() => { for (const v of [0.3, 0.42, 0.54]) s.crack((u, w) => sf(1 - u, w), [[0.5, v - 0.035], [0.5, v], [0.5, v + 0.03]], 0.009, thread, { skin: sfs, from: [0, h - 0.4, 0], lift: 0.013 }); });
  wrap(s, under, core, { t0: 0.1, t1: 0.36, grow: 0.018, nu: 16, nv: 4, hatch: 1.4, folds: 0.8, foldN: 5 }); for (const y of [0.115, 0.145]) girdle(s, h + y, [0.144, 0.124], 0.011, gold, ['hips', 'spine']);
  for (const [x, l] of [[-0.05, 0.3], [-0.078, 0.22]] as const) { s.tube([[x, h + 0.13, 0.126], [x - 0.012, h - 0.02, 0.19], [x - 0.016, h + 0.12 - l, 0.23]], 0.0065, gold, { skin: ['hips'], seg: 5, steps: 5, noOcc: true }); lathe(s, [x - 0.016, h + 0.12 - l, 0.232], [[0.007, 0.012], [0.017, 0.0], [0.012, -0.012], [0.02, -0.06]], gold, 'hips', { seg: 7 }); }
  // Chormantel: gestickte schwarze Sonne auf dem Rücken, Schulterkragen, Namensstreifen
  s.keep(() => {
    const mt = mantleCloth(s, cc, ash, { ...cope, hem: gold, hemW: 0.05, edge: ivory, folds: 1.15, foldN: 4, nu: 22, nv: 10 });
    { const f = mantleBack(rig.at('armL')[1], rig.body.shW + 0.075, cope), sk: Skin = (_x, y) => { const v = Math.min(3.99, Math.max(0, (rig.at('armL')[1] - y) / (rig.at('armL')[1] - 0.05)) * 4), i = Math.min(3, Math.floor(v)); return [cc[2]! + i, 0.5, cc[3]! + i, 0.5]; }; sunMark(s, { fn: f, skin: sk }, [0.5, 0.5], [0.2, 0.115], thread, { n: 12, star: true, ray: 1.7, from: [0, 0.9, 0], lift: 0.034 }); s.patch(f, [0.5, 0.5], Array.from({ length: 14 }, (_, i): [number, number] => [0.5 + Math.sin((i / 14) * 2 * PI) * 0.12, 0.5 - Math.cos((i / 14) * 2 * PI) * 0.07]), ink, { skin: sk, from: [0, 0.9, 0], lift: 0.044 }); }
    cowl(s, ivory, { w: 1.26, drop: 0.2, h: 0.055, edge: gold }); const ms = mt.skin as Bind; for (const [u, l] of [[0.07, 0.17], [0.19, 0.23], [0.31, 0.18], [0.42, 0.22], [0.58, 0.2], [0.7, 0.24], [0.81, 0.17], [0.93, 0.22]] as const) nameStrip(s, mt.fn, ms, u, l, dye('#f6edd6', '#d9c8a0'), ink);
    { const c1 = onCope(mt.fn, ms, (u, v) => [u, 0.02 + v * 0.225], (_u, v) => 0.006 + 0.02 * v); s.cloth(c1.fn, ivory, { skin: c1.skin, nu: 18, nv: 4, from: [0, 1.2, 0], thick: 0.01, hem: gold, hemW: 0.16, edge: gold, edgeW: 0.02 }); } // Schulterkragen liegt auf dem Mantel
  });
  s.at([0, n[1] - 0.13, 0.186], [0.12, 0, 0], 1, () => { hoop(s, [0, 0, 0], 0.036, 0.0095, gold, 'chest', { n: 12 }); s.at([0, 0, -0.004], [PI / 2, 0, 0], 1, () => lathe(s, [0, 0, 0], [[0.032, -0.004], [0.032, 0.006]], ink, 'chest', { seg: 12 })); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.horn([[Math.sin(a) * 0.04, Math.cos(a) * 0.04, 0], [Math.sin(a) * 0.064, Math.cos(a) * 0.064, -0.004]], 0.009, gold, { skin: 'chest', seg: 4, steps: 1, flat: 0.5, noOcc: true, line: false }); } });
  // Kopf: dunkles Haar mit einer grauen Strähne unter der Kapuze
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, hair, { line: (a) => lerp(0.86, 0.4, Math.min(1, a / 1.3) ** 1.3), grow: 0.03, n: 9, rib: 0.014, nu: 22, nv: 5 });
    s.both((g) => tress(s, FACE, g > 0 ? hair : { ...hair, c: '#a59a90', c2: '#cfc5b6' }, [[0, 0.87, 0.035], [0.4, 0.8, 0.065], [0.8, 0.64, 0.085], [1.08, 0.44, 0.09], [1.08, 0.22, 0.08], [1.0, 0.0, 0.09]], 0.075, { flat: 0.5, skin: ['head', 'neck'], steps: 8 }));
    hood(s, ash, { r: 1.03, brim: -0.08, peak: 0.12, face: null, collar: false, edge: gold });
  });
  // Kerzenkrone: ungleich lange Kerzen auf einem Reif, Wachs läuft über Reif und Kapuze
  s.keep(() => {
    s.at([0, c[1] + H * 0.8, c[2] - H * 0.12], [-0.16, 0, 0.05], 1, () => {
      const R = [H * 0.6, H * 0.68] as [number, number]; girdle(s, 0, R, 0.017, gold, 'head'); girdle(s, 0.034, R, 0.007, bronze, 'head');
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.3, x = Math.sin(a) * R[0] * 1.02, z = Math.cos(a) * R[1] * 1.02, l = [0.085, 0.05, 0.105, 0.065, 0.115, 0.055, 0.09, 0.07][i]!;
        lathe(s, [x, 0.02, z], [[0.02, -0.014], [0.034, 0.002], [0.026, 0.01]], gold, 'head', { seg: 7 }); lathe(s, [x, 0.028, z], [[0.024, 0], [0.0215, l * 0.6], [0.0225, l], [0.011, l - 0.005]], WAX, 'head', { seg: 7 }); s.horn([[x * 1.13, 0.026 + l * 0.85, z * 1.13], [x * 1.18, 0.02 + l * 0.35, z * 1.18], [x * 1.17, -0.02 - 0.03 * (i % 3), z * 1.17]], 0.013, WAX, { skin: 'head', seg: 5, steps: 3, noOcc: true, line: false });
        s.horn([[x, 0.022 + l, z], [x * 1.02, 0.056 + l, z * 1.02], [x + 0.007, 0.102 + l, z]], 0.02, FLAME, { skin: 'head', seg: 6, steps: 4, taper: 1.5, noOcc: true, line: false }); }
    });
  });
  // Flammenschale mit Löwenfüßen und Griffringen
  s.held('L', (k) => s.at([-0.1, 0.015, 0.05], [0, 0, 0], 1.16, () => { lathe(s, [0, 0, 0], [[0.034, -0.05], [0.022, -0.03], [0.052, -0.012], [0.1, 0.03], [0.116, 0.056], [0.104, 0.058], [0.08, 0.036]], bronze, k, { seg: 14, caps: 'start' }); lathe(s, [0, 0.026, 0], [[0.098, -0.007], [0.106, 0], [0.108, 0.008]], gold, k, { seg: 14, caps: false }); lathe(s, [0, 0.044, 0], [[0.094, 0], [0.05, 0.012]], FIRE, k, { seg: 10, caps: 'end', line: false }); for (const g of [1, -1]) hoop(s, [g * 0.12, 0.02, 0], 0.02, 0.0055, gold, k, { n: 8 }); }));
  s.keep(() => {
    s.at(rig.at('x_flame'), [0, 0, 0], 1.18, () => { for (const [x, z, l, r] of [[0, 0, 0.22, 0.054], [0.048, 0.02, 0.125, 0.035], [-0.042, 0.015, 0.15, 0.037], [0.0, -0.04, 0.12, 0.032]] as const) s.horn([[x, -0.04, z], [x * 1.5 + 0.014, l * 0.4, z * 1.4], [x * 0.7 - 0.006, l, z * 0.7]], r, r > 0.04 ? FLAME : FIRE, { skin: 'x_flame', seg: 7, steps: 5, taper: 1.5, noOcc: true, line: false }); });
  });
  const fl = rig.id('x_flame');
  return { key: 'npc_maera', geometry: s.finish({ ao: 0.85 }), rig, style: 'focus', height: 2.0, tip: [0, 0, 0.15], gait: { sway: 0.5, bob: 0.5, swing: 0.05, swingR: 0.05, stride: 0.55, lift: 0.5 }, opts: { handL: 'up', handR: 'up' }, extra: (x) => { x.S.s[fl] = 1 + 0.09 * Math.sin(x.t * 9) + 0.05 * Math.sin(x.t * 15.7); live(x, { seed: 5.2, smile: 0.25, beam: 0.5, lids: 0.24, brows: 0.05, tilt: 0.6, gaze: 0.7 }); },
    ...poised({ hip: [0, 0, 0], hipR: [0, 0.06, 0.02], spine: [0, 0, 0], chest: [-0.02, 0, 0.02], head: [0.1, 0.06, 0.04], R: [0.2, -0.5, 0.56], dR: [0, 0, 1], L: [-0.16, -0.44, 0.58], dL: [0, 0, 1], fR: [0, 0, 0], fL: [0, 0, 0.04] }, { L: [-0.14, -0.42, 0.7], R: [0.18, -0.48, 0.68], head: [-0.06, 0.02, 0], chest: [-0.05, 0, 0] }, 4, { L: [-0.14, -0.47, 0.7], R: [0.18, -0.53, 0.68], head: [0.12, 0, 0], spine: [0.06, 0, 0] }) };
};
/** Rückenfläche des Chormantels als ebene Bahn (u quer, v von der Schulter zum Saum), Grundlage für die Stickerei */
function mantleBack(top: number, sw: number, o: MantleShape) { const [sd, sx] = o.deep!; return (u: number, v: number): V3 => { const a = PI + (0.5 - u) * 1.5, g = lerp(1, o.flare!, v ** 0.8); return [Math.sin(a) * sw * g, lerp(top, o.y1, v), Math.cos(a) * (sd * g + sx * v) - 0.012]; }; }
