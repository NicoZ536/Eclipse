/** Renn: drahtiger Jäger, der gern Witze macht. Spitzhut mit langer Fasanenfeder, moosgrüner Mantel mit Kapuzenkragen, orangefarbener Schal, Fuchsschwanz am Köcher, mannshoher Bogen. */
import type { Builder } from './index';
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { bone, boot, fist, glow, leg, tinted, torso } from '../parts/body';
import { dye, eased, facePoint, fleshOf, hairOf, hairShell, live, moustache, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, cape, capeChains, chainSkin, cowl, skirtChains, strap, vambrace } from '../parts/gear';
import { tufts } from '../parts/pelt';
import { TIER_GLOW } from '../parts/weapons';
import { PI, lerp, robe } from './soulcaller_parts';
import { hat, hipPetals, keyOf, longbow, quiver } from './companions_parts';
import { bandolier, jerkin, softCap } from './shade_gear';
import { lathe, sleeve } from './npcs_parts';

const FACE: Person = { tone: '#d8a37c', deep: '#96604a', warm: '#d0705a', iris: '#7d9a52', rim: '#2e3d22', brow: '#7a3f1f', lips: '#b06a58', lipLow: '#c07c68', scalp: '#6b371c', own: 0.52, stubble: 0.7, age: 0.35,
  build: { wide: -0.02, jaw: 0.02, chin: 0.35, nose: [1.25, 1.0, 0.45], ridge: 0.4, cheek: 0.7, gaunt: 0.45, open: 0.92, browW: 1.3, browTilt: 0.05, browUp: 0.002,
    /* Schalk: schmale Männeraugen ohne Wimpern, von unten hochgezogen, Bernstein in Grün; breiter schiefer Mund */ eye: { w: 0.96, gap: 0.002, up: 0.8, low: 0.72, peak: 1.12, arc: 0.85, slant: 0.006, hood: 0.25, fold: 0.75, bag: 0.35, line: 0.5, lash: 0, ink: '#3a2016', iris: 0.84, core: '#d08a35', coreMix: 0.75, ring: 0.8 }, brow: { arch: 1.5, end: 0.7, blunt: 0.6 }, mouth: { w: 1.14, up: 0.6, low: 0.75, bow: 0.6, smile: 0.004, skew: 0.005 } } };

export const renn: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.192, hipW: 0.1, neck: 0.05, head: 0.238, armU: 0.292, armL: 0.27, legU: 0.46, legL: 0.45 })), hip = rig.body.hipH, c = rig.at('head'), H = rig.body.head, nk = rig.at('neck');
  const shape = { y1: 0.56, w0: 0.18, w1: 0.31, z0: -0.15, z1: -0.29, cols: 3, segs: 3 }, cn = capeChains(rig, shape), sk = { y1: hip - 0.27, r0: [0.15, 0.12] as [number, number], r1: [0.225, 0.205] as [number, number], n: 6, segs: 2, name: 'tun' }, tn = skirtChains(rig, { ...sk, pad: 0.05, stiff: 0.12 });
  const brush: V3[] = [[-0.2, 1.12, -0.2], [-0.24, 0.98, -0.25], [-0.25, 0.82, -0.26], [-0.22, 0.66, -0.25]]; rig.chain('fuchs', 'chest', brush, { hair: true, stiff: 0.05, gravity: 7, drag: 3, pad: 0.12, radial: [-0.6, 0, -0.8] });
  { const p = rig.at('wpnL'), r = rig.at('wpnR'); rig.bone('x_nock', 'wpnL', [p[0], p[1] + 0.12, p[2]]); rig.bone('x_arrow', 'wpnR', r); } faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.9)), brass = plateOf(['#8d7a4e', '#a98d4f', '#bf9c50', '#d1aa52'][Math.min(3, t)]!), moss = dye('#5e6b3c', '#46522f'), rust = dye('#875335', '#613b25', { noise: 0.24 }), umber = dye('#553a29', '#3b281e', { noise: 0.24 }), trous = dye('#a08a62', '#7a6847'), shirt = dye('#e6d8b2', '#bfae84'), tab = tinted('#bcbcb6', '#7e7e78'), hair = hairOf('#7c4222', '#b0683a'), f1 = dye('#f2e8cc', '#d7c698', { noise: 0.05 }), f2 = dye('#cf7734', '#8a4a28', { noise: 0.05 }), scarf = dye('#c67c3c', '#9c5a28'), fox = dye('#c8692c', '#9c4a1e', { stipple: true, noise: 0.3 }), foxHi = dye('#e2894a', '#f0d9b4', { stipple: true }), thread: Paint = { c: '#e6d8b2', raw: true, noise: 0, ao: false };
  torso(s, moss, { chest: 0.98, waist: 0.92 });
  s.both((sd) => { sleeve(s, shirt, { r0: 0.072, r1: 0.05, puff: 0.24, to: 0.7, folds: 1.6 }); leg(s, trous, { r: 1.03, baggy: 0.1 }); fist(s, sd > 0 ? fleshOf(FACE) : umber, { size: 1.02 }); boot(s, umber, { sole: dye('#241a15'), shaft: 0.76, cuff: rust, size: 1.04, toe: 0.12 }); vambrace(s, sd > 0 ? rust : umber, { trim: brass, k: sd > 0 ? 1.18 : 1, elbow: false });
    s.fine(() => { const a = rig.at('shinL'); for (let i = 0; i < 4; i++) s.tube([[a[0] - 0.03, a[1] - 0.14 - i * 0.055, 0.068 - i * 0.005], [a[0] + 0.03, a[1] - 0.165 - i * 0.055, 0.068 - i * 0.005]], 0.005, thread, { skin: 'shinL', seg: 4, steps: 1, noOcc: true, line: false }); }); });
  robe(s, tn, moss, { ...sk, hem: rust, wear: 0.18, folds: 1.1, n: 8, nu: 22, dark: 0.7 }); hipPetals(s, [rust, dye('#a9683a', '#7a4522')], tn, { n: 7, len: 0.21, w: 0.066, r: [0.16, 0.13] });
  jerkin(s, rust, dye('#75401f', '#54301a', { noise: 0.24 }), dye('#c79a5c'), { top: 0.92 });
  belt(s, umber, { buckle: brass, pouch: dye('#8a6540', '#65482c'), pouches: 2, r: [0.166, 0.136] }); strap(s, umber, [0.16, 1.41, -0.12], [-0.15, 1.03, -0.13], { w: 0.026, bulge: 0.05 });
  bandolier(s, umber, plateOf('#b9bdc4'), brass, [0.16, 1.42, 0.115], [-0.14, 1.03, 0.13], { n: 3, bulge: 0.085 });
  // Jagdmesser mit Horngriff, daneben Hasenpfote als Glücksbringer
  s.at([-0.19, hip + 0.03, 0.03], [0.25, 0, -0.12], 1, () => { s.loft([{ p: [0, -0.26, 0], r: [0.006, 0.012] }, { p: [0, -0.19, 0], r: [0.016, 0.03] }, { p: [0, 0, 0], r: [0.02, 0.037] }], umber, { skin: 'hips', seg: 7, caps: true }); s.tube([[0, 0.01, 0], [0.004, 0.07, 0.006], [0, 0.13, 0.014]], (v) => 0.018 + 0.004 * Math.sin(v * 9), bone('#e2d4b0', '#b59f72', { raw: true }), { skin: 'hips', seg: 6, steps: 4 }); lathe(s, [0, 0.0, 0], [[0.024, -0.02], [0.03, -0.006], [0.03, 0.006], [0.022, 0.012]], brass, 'hips', { seg: 7 }); });
  s.fine(() => { s.tube([[0.1, hip + 0.02, 0.13], [0.105, hip - 0.05, 0.15]], 0.004, umber, { skin: 'hips', seg: 4, steps: 1, noOcc: true }); s.loft([{ p: [0.105, hip - 0.05, 0.15], r: 0.009 }, { p: [0.107, hip - 0.08, 0.153], r: 0.016 }, { p: [0.11, hip - 0.115, 0.16], r: 0.018 }, { p: [0.11, hip - 0.13, 0.165], r: 0.008 }], f1, { skin: 'hips', seg: 7, caps: true }); });
  s.right(() => softCap(s, rust, brass, 1.12 + t * 0.02));
  // Mantel mit gezacktem Saum, weiter Kapuzenkragen, dicker Schal
  const back = cape(s, cn, tab, { ...shape, hem: moss, wear: 0.24, folds: 1.3, nv: 8, nu: 13 }); s.fine(() => { for (const m of [0.3, 0.68]) s.seam(back.fn, [[m, 0.1], [m, 0.5], [m, 0.85]], 0.003, { skin: back.skin, side: 1, lift: 0.004 }); });
  s.keep(() => quiver(s, dye('#9a6c40', '#6b4727', { noise: 0.24 }), umber, [f1, f2, f1])); cowl(s, tab, { w: 1.1, h: 0.085, drop: 0.23, edge: moss });
  s.fine(() => { for (let i = 0; i < 3; i++) s.tube([[-0.034, nk[1] - 0.1 - i * 0.026, 0.158], [0.034, nk[1] - 0.112 - i * 0.026, 0.16]], 0.0045, thread, { skin: 'chest', seg: 4, steps: 1, noOcc: true, line: false }); });
  const ring = (y: number, r: number, ph: number): V3[] => Array.from({ length: 10 }, (_, k) => { const a = (k / 9) * 2 * PI; return [Math.sin(a) * r, nk[1] + y + 0.016 * Math.cos(a + ph), nk[2] + Math.cos(a) * r * 0.98]; }); s.tube(ring(0.062, 0.088, 0), (v) => 0.034 - 0.006 * Math.sin(v * 9), scarf, { skin: ['neck', 'chest'], seg: 6, steps: 12, caps: false }); s.tube(ring(0.02, 0.108, 1.2), (v) => 0.036 - 0.006 * Math.sin(v * 11), scarf, { skin: ['chest', 'neck'], seg: 6, steps: 12, caps: false });
  s.cloth((u, v) => [0.075 + (u - 0.5) * 0.085 + v * 0.02, nk[1] + 0.02 - v * 0.2 * (1 - 0.2 * Math.abs(u - 0.4)), 0.125 + 0.05 * Math.sin(v * 2.2)], scarf, { skin: ['chest'], nu: 4, nv: 4, side: -1, wear: 0.2, thick: 0.012, shade: (u) => 1 + 0.25 * Math.sin(u * 12) });
  // Fuchsschwanz am Köcher
  const tail = chainSkin(rig, ['fuchs']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], pt = (v: number): V3 => { const f = Math.min(2.999, v * 3), i = Math.floor(f), k = f - i, a = brush[i]!, b = brush[i + 1]!; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }, plump = (v: number) => 0.014 + 0.07 * Math.sin(Math.min(1, v * 1.02) ** 1.3 * PI) ** 0.8, bush = { fn: (u: number, v: number): V3 => { const q = pt(v), a = -u * 2 * PI, r = plump(v); return [q[0] + Math.sin(a) * r, q[1], q[2] + Math.cos(a) * r]; }, skin: ((x, y, z, _u, v) => tail(x, y, z, 0, v)) as typeof tail };
  s.keep(() => { s.cloth(bush.fn, { ...fox, c2: '#efe0c2' }, { skin: bush.skin, nu: 9, nv: 8, side: 1, thick: 0.004, crease: 75 }); tufts(s, bush, [fox, foxHi], { rows: 5, cols: 7, len: 0.2, lift: 0.02, v0: 0.08, v1: 0.78, fill: 0.9 }); });
  // Kopf: Sommersprossen, wirres Haar unter dem Hut, Schnurr- und Kinnbart
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, hair, { line: (a) => lerp(0.8, 0.3, Math.min(1, a / 1.5) ** 1.4) - 0.2 * Math.max(0, a - 1.6), grow: 0.055, n: 9, rib: 0.022, nu: 24, nv: 6 });
    s.both((g) => { for (const [a, y0, y1, o] of [[0.95, 0.62, 0.32, 0.12], [1.35, 0.55, 0.12, 0.13], [1.9, 0.5, 0.02, 0.15], [2.5, 0.5, -0.05, 0.16]] as const) tress(s, FACE, hair, [[a - 0.15, y0 + 0.12, 0.05], [a, y0 - 0.06, 0.09], [a + 0.08 * g, y1 + 0.08, o], [a + 0.2, y1, o + 0.07]], 0.085, { flat: 0.55 }); });
    tress(s, FACE, hair, [[0.1, 0.84, 0.05], [0.42, 0.76, 0.1], [0.62, 0.62, 0.12], [0.6, 0.5, 0.12]], 0.075, { flat: 0.5 }); // Locke lugt unter der Krempe hervor
    moustache(s, FACE, hair, { len: 0.9, r: 0.036, droop: -0.5 }); { const f = facePoint(s, FACE), q = f(0, 0.075, 0.01); for (const x of [-0.05, 0, 0.05]) tress2(s, hair, [f(x, 0.12, 0.008), [q[0] + x * H * 0.7, q[1] - 0.012, q[2] + 0.014], [q[0] + x * H * 0.2, q[1] - 0.05, q[2] + 0.02]], 0.022);
      s.fine(() => { for (let i = 0; i < 12; i++) { const x = (0.09 + 0.13 * ((i * 0.37) % 1)) * (i % 2 ? 1 : -1), y = 0.36 + 0.07 * ((i * 0.61) % 1); s.ball(f(x, y, 0.0025), 0.0016, { c: '#a8603c', raw: true, noise: 0, ao: false, glow: 0.4 }, { skin: 'head', seg: 5, rows: 3, noOcc: true, line: false }); } }); }
    hat(s, dye('#55682f', '#3f4e24'), umber, dye('#c79a5c'), f2);
  });
  s.weapon('L', (k) => longbow(s, k, wt, 'x_nock', scarf));
  // Pfeil in der Zughand: nur beim Spannen sichtbar
  s.at(rig.at('x_arrow'), [PI / 2, 0, 0], 1, () => { const o = { skin: 'x_arrow', noOcc: true }; s.tube([[0, 0, 0], [0, 0.72, 0]], 0.009, bone('#dcc79a', undefined, { raw: true }), { ...o, seg: 4, steps: 1 }); s.blade([{ y: 0.7, w: 0.004 }, { y: 0.72, w: 0.028 }, { y: 0.84, w: 0.001 }], plateOf('#9aa4b4'), wt >= 2 ? glow(TIER_GLOW[wt]!, 0.7) : plateOf('#dfe6f2'), o); s.both2(() => s.blade([{ y: 0.02, w: 0.004, x: 0.004 }, { y: 0.05, w: 0.018, x: 0.018 }, { y: 0.14, w: 0.003, x: 0.004 }], f1, f1, { ...o, line: false })); });
  const nock = rig.id('x_nock'), arrow = rig.id('x_arrow');
  return { key: keyOf('c_hunter', look), geometry: s.finish({ ao: 0.85 }), rig, style: 'bow', tint: '#74854a', height: 1.95, gait: { swing: 0.25, swingR: 0.9, sway: 0.9, bob: 1 }, stance: { spine: [0.08, 0.1, 0], head: [-0.08, 0, 0], L: [0.42, -0.6, 0.42], dL: [0.2, 0.9, 0.36] }, opts: { wide: 0.02 }, extra: (x) => { drawBow(x, nock, arrow); live(x, { seed: 1.6, smile: 0.45, beam: 0.8, lids: 0.08, brows: 0.3, gaze: 1.3, smirk: 0.75 }); } };
};
/** Bartsträhne am Kinn */
function tress2(s: Sculpt, p: Paint, pts: V3[], r: number) { s.horn(pts, r, p, { skin: 'x_jaw', seg: 6, steps: 4, flat: 0.7, taper: 1.8, noOcc: true }); }
const va = new THREE.Vector3(), vb = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1), BOWS = new Set(['bow', 'attack1', 'attack2', 'attack3', 'heavy', 'cast']);
/** Sehne und Pfeil folgen der Zughand, beim Lösen schnellt die Sehne zurück. */
function drawBow(x: ExtraCtx, nock: number, arrow: number) {
  const S = x.S, on = BOWS.has(x.clip) && x.u > 0.27 && x.u < 1.03; S.s[arrow] = on ? S.s[B.wpnR]! : 0.0001;
  if (!on) { if (BOWS.has(x.clip) && x.u >= 1.03 && x.u < 1.5) S.p[nock]!.add(va.set(0, 0.02 * Math.sin(x.u * 90) * (1.5 - x.u), 0).applyQuaternion(S.q[B.wpnL]!)); return; }
  va.copy(S.p[B.wpnR]!); S.p[nock]!.lerp(va, Math.min(1, (x.u - 0.27) * 8)); va.copy(S.p[nock]!); S.p[arrow]!.copy(va); vb.copy(S.p[B.wpnL]!).sub(va).normalize(); S.q[arrow]!.setFromUnitVectors(FWD, vb);
}
