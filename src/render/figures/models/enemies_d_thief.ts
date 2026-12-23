/** Wärmedieb: dürr und krumm vor Kälte unter einem Haufen gestohlener Decken. Im offenen Brustkorb liegt gestohlene Glut; saugt er, lodert sie auf und beleuchtet als Einziges seine Rippen. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, bone, boot, cloth, foreFrame, glow, leather, leg, neck, skin } from '../parts/body';
import { chainSkin, hood, skirtChains } from '../parts/gear';
import { PI, VOID, bump, clamp01, clawHand, lerp, profile, surface, type Surf } from './enemies_a_util';
import { pose } from './bosses_b_parts';
import { icicle } from './enemies_d_glacier';

type SkinFn = (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
const full = { fullBody: true, blend: 0.14 } as const;
const CLIPS: ClipSet = {
  // Klamme Finger: beide Hände schnappen nach vorn und reißen die Beute an die Brust
  attack1: { o: { strike: true, heft: 0.3, gaze: 0.8, blend: 0.12 }, k: [
    { u: 0.86, hip: [0, -0.2, -0.12], hipR: [0.1, -0.3, 0], spine: [0.1, -0.16, 0], chest: [0.02, -0.2, 0.06], head: [-0.2, 0.2, 0], R: [-0.66, -0.1, -0.1], dR: [-0.2, 0.3, 1], L: [0.5, -0.3, 0.1], dL: [0.2, 0.3, 1], fR: [-0.05, 0, -0.24], fL: [0.05, 0.03, 0.08, -0.1] },
    { u: 1.06, hip: [0, -0.22, 0.2], hipR: [0.26, 0.2, 0], spine: [0.26, 0.12, 0], chest: [0.2, 0.14, 0], head: [-0.6, -0.1, 0], R: [-0.02, -0.1, 1], dR: [0.3, -0.1, 1], L: [0.2, -0.24, 0.92], dL: [-0.3, -0.1, 1], fR: [-0.05, 0, -0.34, 0.6], fL: [0.06, 0, 0.34] },
    { u: 1.4, hip: [0, -0.24, 0.1], hipR: [0.2, 0.06, 0], spine: [0.32, 0.04, 0], chest: [0.3, 0.02, 0], head: [-0.4, 0, 0], R: [0.12, -0.42, 0.42], dR: [0.8, 0, 0.5], L: [-0.06, -0.52, 0.42], dL: [-0.8, 0, 0.5], fR: [-0.05, 0, -0.3, 0.5], fL: [0.06, 0, 0.3] },
    { u: 2.1, hip: [0, -0.2, 0.02], spine: [0.3, 0, 0], chest: [0.28, 0, 0], head: [-0.36, 0, 0], R: [0.12, -0.46, 0.4], dR: [0.8, 0, 0.5], L: [-0.06, -0.56, 0.4], dL: [-0.8, 0, 0.5] } ] },
  // Saugen: Arme strecken sich zur Beute, dann holt er die Wärme Hand über Hand ein; der Brustkorb klafft ihr entgegen
  channel: { o: { phased: true, blend: 0.18, add: (p, t, u) => { const k = clamp01((u - 0.95) * 5) * clamp01((2.15 - u) * 5), a = Math.sin(t * 6.5), b = Math.sin(t * 6.5 + PI); p[C.R + 2]! -= 0.3 * (0.5 + 0.5 * a) * k; p[C.R + 1]! -= 0.18 * (0.5 + 0.5 * a) * k; p[C.L + 2]! -= 0.3 * (0.5 + 0.5 * b) * k; p[C.L + 1]! -= 0.18 * (0.5 + 0.5 * b) * k; p[C.chest + 1]! += 0.1 * a * k; p[C.hip + 1]! += 0.012 * Math.sin(t * 13) * k; p[C.chest]! += Math.sin(t * 43) * 0.012 * k; } }, k: [
    { u: 0.45, hip: [0, -0.22, -0.06], hipR: [0.16, 0, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [-0.4, 0, 0], R: [0.05, -0.4, 0.42], dR: [0.5, 0.2, 0.9], L: [-0.02, -0.46, 0.42], dL: [-0.5, 0.2, 0.9] },
    { u: 1, hip: [0, -0.16, -0.04], hipR: [-0.04, 0, 0], spine: [-0.06, 0, 0], chest: [-0.2, 0, 0], head: [-0.16, 0, 0], R: [-0.4, -0.02, 0.92], dR: [0, 0.4, 0.9], L: [0.44, -0.08, 0.9], dL: [0, 0.4, 0.9], fR: [-0.06, 0, -0.22, 0.2], fL: [0.06, 0, 0.24] },
    { u: 2.05, hip: [0, -0.12, -0.08], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.26, 0, 0], head: [-0.2, 0, 0.06], R: [-0.4, 0.02, 0.88], dR: [0, 0.4, 0.9], L: [0.44, -0.04, 0.86], dL: [0, 0.4, 0.9], fR: [-0.06, 0, -0.22, 0.2], fL: [0.06, 0, 0.24] },
    { u: 2.5, hip: [0, -0.16, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.2, 0, 0], R: [0.1, -0.44, 0.4], dR: [0.8, 0.1, 0.5], L: [-0.06, -0.5, 0.4], dL: [-0.8, 0.1, 0.5] } ] },
  // Gestohlene Glut: krümmt sich um sie, dann reißt er die Decken auf
  roar: { o: { ...full, add: (p, t, u) => { if (u > 0.3 && u < 1) p[C.chest]! += Math.sin(t * 46) * 0.03 * u; if (u > 1.05 && u < 2.1) p[C.chest]! += Math.sin(t * 38) * 0.02; } }, k: [
    { u: 0.5, hip: [0, -0.34, 0], hipR: [0.34, 0, 0], spine: [0.42, 0, 0], chest: [0.4, 0, 0], head: [0.1, 0, 0], R: [0.14, -0.4, 0.4], dR: [0.9, 0, 0.4], L: [-0.1, -0.5, 0.42], dL: [-0.9, 0, 0.4], fR: [-0.06, 0, -0.1], fL: [0.06, 0, 0.12] },
    { u: 0.94, hip: [0, -0.4, 0], hipR: [0.4, 0, 0], spine: [0.46, 0, 0], chest: [0.44, 0, 0], head: [0.2, 0, 0], R: [0.16, -0.38, 0.36], dR: [0.9, 0, 0.4], L: [-0.12, -0.48, 0.38], dL: [-0.9, 0, 0.4], fR: [-0.06, 0, -0.1], fL: [0.06, 0, 0.12] },
    { u: 1.06, hip: [0, -0.02, 0.04], hipR: [-0.12, 0, 0], spine: [-0.26, 0, 0], chest: [-0.4, 0, 0], head: [-0.4, 0, 0.1], R: [-0.9, 0.2, 0.05], dR: [-0.6, 0.6, 0.3], L: [0.92, 0.08, 0.1], dL: [0.6, 0.6, 0.3], fR: [-0.1, 0, -0.16, 0.3], fL: [0.1, 0, 0.16] },
    { u: 1.9, hip: [0, -0.04, 0.04], hipR: [-0.1, 0, 0], spine: [-0.22, 0, 0], chest: [-0.36, 0, 0], head: [-0.36, 0, 0.1], R: [-0.92, 0.12, 0.05], dR: [-0.6, 0.6, 0.3], L: [0.92, 0.0, 0.1], dL: [0.6, 0.6, 0.3], fR: [-0.1, 0, -0.16, 0.3], fL: [0.1, 0, 0.16] },
    { u: 2.5, hip: [0, -0.22, 0], hipR: [0.2, 0, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [-0.1, 0, 0], R: [0.0, -0.6, 0.4], L: [0.1, -0.66, 0.4] } ] },
  // Davonhuschen: tief geduckt, die Beute mit beiden Armen umklammert
  dash: { o: { run: true, blend: 0.1 }, k: [
    { u: 0.7, hip: [0, -0.28, -0.08], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.6, 0, 0], R: [0.08, -0.12, 0.5], dR: [0.8, 0.3, 0.5], L: [-0.04, -0.24, 0.5], dL: [-0.8, 0, 0.5] },
    { u: 1.2, hip: [0, -0.22, 0.08], hipR: [0.42, 0, 0], spine: [0.32, 0, 0], chest: [0.24, 0, 0], head: [-0.75, 0, 0], R: [0.08, -0.12, 0.5], dR: [0.8, 0.3, 0.5], L: [-0.04, -0.24, 0.5], dL: [-0.8, 0, 0.5] },
    { u: 2, hip: [0, -0.22, 0.08], hipR: [0.4, 0, 0], spine: [0.32, 0, 0], chest: [0.24, 0, 0], head: [-0.72, 0, 0], R: [0.08, -0.12, 0.5], dR: [0.8, 0.3, 0.5], L: [-0.04, -0.24, 0.5], dL: [-0.8, 0, 0.5] } ] },
};
interface Fire { k: number; at: number }

export function warmthThief(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.41, hipW: 0.09, shW: 0.17, shH: 0.19, spine: 0.13, chest: 0.18, neckH: 0.18, neck: 0.08, armU: 0.34, armL: 0.36, head: 0.24 })); rig.pos[3 * 3 + 2] = -0.01; rig.pos[4 * 3 + 2] = 0.03; rig.pos[4 * 3 + 1]! += 0.05;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head;
  const long = { y0: sh - 0.1, y1: 0.3, r0: [0.27, 0.27] as [number, number], r1: [0.4, 0.42] as [number, number], az: [0.95, 2 * PI - 0.85] as [number, number], n: 4, segs: 2, name: 'decke' }, dn = skirtChains(rig, { ...long, parent: 'chest', stiff: 0.05, gravity: 9, drag: 4 });
  const drag: V3[] = [[-0.26, sh - 0.02, -0.04], [-0.37, sh - 0.42, -0.16], [-0.42, 0.28, -0.34], [-0.44, 0.04, -0.66]]; rig.chain('zipfel', 'chest', drag, { stiff: 0.03, gravity: 17, drag: 6, pad: 0.05, radial: [-0.7, 0, -0.7], lift: 0.75 });
  const FC: V3 = [0, sh - 0.17, 0.1], glut = rig.bone('x_glut', 'chest', FC), tongues = [0, 1, 2].map((i) => rig.bone('x_zunge' + i, 'chest', [(i - 1) * 0.06, FC[1] + 0.03, FC[2] + 0.05]));
  const s = new Sculpt(rig, detail), raw = { raw: true, noise: 0.28 };
  const flesh = skin('#9bacbf', '#7489a3', { raw: true }), claw = skin('#a6b7c7', '#3d5880', { raw: true }), ribs = bone('#d3d9da', '#aab6c0', { raw: true, glow: 0.2, ao: false }), mask = bone('#efe7d1', '#d2cdbf', { raw: true, noise: 0.06, stipple: true, glow: 0.32, ao: false }), rope = leather('#8a7657', '#6b5b46', raw), frost: Paint = cloth('#cfdde6', '#b4c8d6', { raw: true, noise: 0.15 });
  const plum = cloth('#756f86', '#625c74', raw), plumB = cloth('#a79fb8', undefined, raw), ochre = cloth('#b0955a', '#94794a', raw), ochreB = cloth('#6d5a3e', undefined, raw), slate = cloth('#7b8f9c', '#61758a', raw), slateB = cloth('#c9cfc9', undefined, raw), moss = cloth('#7d8870', '#69745f', raw), mossB = cloth('#a9b28a', undefined, raw), roll = cloth('#b39aa0', '#94808c', raw);
  const ember = glow('#ff9a3a', 0.85, '#ffd58a'), core = glow('#ffe3ae', 0.95), deep = glow('#c4561a', 0.5, '#ff9a3c'), cold = glow('#9fe4ff', 0.9);

  // Leib: Becken, eingefallener Bauch, Brust als Schale; vorn klafft sie
  const P = profile([[H - 0.1, 0.085, 0.075, 0.08, 0], [H + 0.02, 0.1, 0.075, 0.09, 0], [H + 0.13, 0.066, 0.052, 0.07, 0], [sh - 0.3, 0.13, 0.17, 0.11, 0], [sh - 0.16, 0.165, 0.2, 0.13, 0], [sh, 0.15, 0.085, 0.11, 0.0], [sh + 0.07, 0.07, 0.055, 0.07, 0], [sh + 0.14, 0.045, 0.045, 0.045, 0]]);
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(H - 0.1, sh + 0.12, v)), flesh, { skin: ['hips', 'spine', 'chest'], nu: 12, nv: 7, from: [0, H + 0.2, 0], shade: (u, v) => 0.85 + 0.2 * Math.cos(v * 40) * (1 - Math.abs(Math.cos(u * 2 * PI)) * 0.3) });
  const hole = (k: number, z: number): Surf => (u, v) => { const a = u * 2 * PI, r = (1 - v * 0.96) * k * (0.92 + 0.16 * noise3(Math.cos(a) * 2 + 4, Math.sin(a) * 2, 3)), q = P(Math.sin(a) * 1.05 * r, FC[1] + Math.cos(a) * 0.165 * r, 0.006); return [q[0], q[1], q[2] + z * (1 - v ** 2) - 0.05 * v]; };
  surface(s, hole(1.12, 0.004), VOID, { skin: 'chest', nu: 14, nv: 3, from: [0, FC[1], -0.6], noOcc: true, line: false }); surface(s, hole(0.92, 0.012), deep, { skin: 'chest', nu: 14, nv: 3, from: [0, FC[1], -0.6], noOcc: true, line: false });
  // Glut: drei verbackene Brocken, einer weiß
  s.ball([0.012, FC[1] + 0.0, FC[2] + 0.07], [0.105, 0.11, 0.08], ember, { skin: 'x_glut', seg: 7, rows: 5, noOcc: true, line: false, crease: 12 }); s.ball([-0.065, FC[1] - 0.06, FC[2] + 0.075], [0.06, 0.05, 0.05], ember, { skin: 'x_glut', seg: 6, rows: 4, noOcc: true, line: false, crease: 12 }); s.ball([0.02, FC[1] + 0.035, FC[2] + 0.11], [0.06, 0.058, 0.05], core, { skin: 'x_glut', seg: 6, rows: 4, noOcc: true, line: false, crease: 12 });
  tongues.forEach((_, i) => { const o = rig.at('x_zunge' + i), l = [0.2, 0.3, 0.17][i]!; s.horn([[o[0], o[1] - 0.04, o[2]], [o[0] * 1.3 + 0.03, o[1] + l * 0.35, o[2] + 0.06], [o[0] * 1.3 - 0.02, o[1] + l * 0.7, o[2] + 0.06], [o[0] * 1.6 + 0.02, o[1] + l, o[2] + 0.09]], 0.04, i === 1 ? core : ember, { skin: 'x_zunge' + i, seg: 5, steps: 5, flat: 0.6, taper: 1.5, noOcc: true, line: false }); });
  // Rippen greifen um die Glut, links eine gebrochen
  s.both((sd) => { for (let i = 0; i < 4; i++) { const y = FC[1] + 0.115 - i * 0.07, end = sd > 0 && i === 1 ? 0.85 : 0.24 + 0.05 * i, pts = [1.9, 1.35, 0.85, 0.5, end].map((a, k): V3 => { const q = P(Math.max(a, end), y - 0.012 * k, 0.018); return [q[0], q[1] - 0.01 * k, q[2] + [0, 0.02, 0.06, 0.075, 0.06][k]!]; }); s.tube(pts, (t) => 0.0165 * (1 - 0.35 * t), ribs, { skin: 'chest', seg: 4, steps: 5, noOcc: true }); } });

  // Beine in Lumpenwickeln, eins kürzer verbunden; Füße in Fellresten
  s.both((sd) => { leg(s, flesh, { r: 0.8 }); boot(s, sd > 0 ? leather('#75665a', '#5b4e49', raw) : cloth('#8a8577', '#6a665e', raw), { size: 1.1, shaft: 0.34, cuff: sd > 0 ? frost : rope }); const a = rig.at('shinL'); for (const y of sd > 0 ? [0.08] : [0.14, 0]) s.loft([[-0.03, 0.054], [-0.018, 0.068], [0.022, 0.066], [0.034, 0.052]].map(([d, r]) => ({ p: [a[0], a[1] + y + d!, 0.004] as V3, r: r! })), sd > 0 ? ochreB : plum, { skin: ['legL', 'shinL'], seg: 7, flat: true, crease: 40 }); });
  s.both((sd) => { arm(s, flesh, { r: 0.74, muscle: 0.9 }); clawHand(s, claw, { len: 0.23, r: 0.0145, k: 1.15, curl: 0.9, spread: 1.15, seg: 4 }); foreFrame(s, () => { for (const y of sd > 0 ? [0.14, 0.24] : [0.24]) s.loft([[0.03, 0.036], [0.018, 0.049], [-0.022, 0.046], [-0.032, 0.034]].map(([d, r]) => ({ p: [0, -y + d!, 0] as V3, r: r! })), sd > 0 ? mossB : ochreB, { skin: 'foreL', seg: 6, crease: 40 }); }); });

  // Decken: jede ein eigenes Stück mit eigener Webkante, übereinander geworfen; vorn bleibt die Glut frei
  const stripe = (fn: Surf, sk: SkinFn | Skin, v0: number, v1: number, p: Paint, nu: number, from: V3, u0 = 0, u1 = 1) => s.cloth((u, v) => { const q = fn(lerp(u0, u1, u), lerp(v0, v1, v)); return [from[0] + (q[0] - from[0]) * 1.018, q[1] + 0.004, from[2] + (q[2] - from[2]) * 1.018]; }, p, { skin: typeof sk === 'function' ? (x, y, z, u, v) => sk(x, y, z, lerp(u0, u1, u), lerp(v0, v1, v)) : sk, nu, nv: 1, from, thick: 0.004, noOcc: true, hatch: PI / 2, line: false });
  const crumple = (a: number, v: number, sd: number) => 1 + 0.1 * (noise3(Math.sin(a) * 2.2 + sd, v * 3, Math.cos(a) * 2.2) - 0.5) + 0.045 * (0.3 + v) * Math.sin(a * 7 + sd);
  const lf: Surf = (u, v) => { const a = lerp(long.az[0], long.az[1], u), k = crumple(a, v, 3), b = 1 + 0.12 * Math.sin(v * PI); return [Math.sin(a) * lerp(0.27, 0.4, v) * k * b, lerp(long.y0, long.y1, v) + 0.07 * Math.sin(a * 2 + 1) * v, Math.cos(a) * lerp(0.27, 0.42, v) * k * b]; }, ls = chainSkin(rig, dn) as SkinFn, mid: V3 = [0, H, 0];
  s.cloth(lf, plum, { skin: ls, nu: 15, nv: 4, from: mid, wear: 0.12, hem: frost, hemW: 0.09, thick: 0.03, crease: 50, hatch: 0.05, shade: (u) => 0.95 + 0.2 * Math.sin(lerp(long.az[0], long.az[1], u) * 7 + 3) }); stripe(lf, ls, 0.6, 0.68, plumB, 12, mid); stripe(lf, ls, 0.74, 0.77, plumB, 12, mid);
  const top: Skin = ['chest', 'shL', 'shR', 'armL', 'armR'], cap = (r: number, y0: number, y1: number, sd: number, az: [number, number]): Surf => (u, v) => { const a = lerp(az[0], az[1], u), q = Math.sin(Math.min(1, 0.22 + v * 0.95) * PI * 0.5), k = crumple(a, v, sd), back = 0.5 - 0.5 * Math.cos(a); return [Math.sin(a) * r * q * k * 1.06, lerp(y0, y1, v ** 1.5) + 0.05 * back * (1 - v) + 0.05 * Math.sin(a * 2 + sd) * v, 0.02 + Math.cos(a) * r * q * k * (0.86 + 0.22 * back) - 0.03 * back]; };
  const of = cap(0.325, sh + 0.02, H + 0.07, 9, [0.85, 2 * PI - 1.15]), sf = cap(0.35, sh + 0.22, sh - 0.14, 5, [0.72, 2 * PI - 0.66]);
  s.cloth(of, ochre, { skin: ['chest', 'spine', 'shL', 'shR'], nu: 13, nv: 4, from: mid, wear: 0.06, thick: 0.03, crease: 50, hem: ochreB, hemW: 0.08, hatch: 0.05, shade: (u, v) => 0.98 + 0.2 * v * Math.sin(lerp(0.85, 2 * PI - 1.15, u) * 7 + 9) }); stripe(of, ['chest', 'spine', 'shL', 'shR'], 0.7, 0.8, ochreB, 13, mid);
  s.cloth(sf, slate, { skin: top, nu: 14, nv: 3, from: [0, sh - 0.2, 0], thick: 0.028, crease: 50, hem: slateB, hemW: 0.12, hatch: 0.05, shade: (u, v) => 1 + 0.2 * v * Math.sin(u * 40) }); hood(s, slate, { r: 1.12, peak: 0.42, brim: 0.1, face: null, collar: false, edge: slateB });
  // Fransen am Schal
  for (let i = 0; i < 9; i++) { const u = 0.06 + i * 0.11, q = sf(u, 0.97), l = 0.07 + 0.04 * noise3(i * 2.1, 3, 1); s.horn([q, [q[0] * 1.03, q[1] - l * 0.5, q[2] * 1.03], [q[0] * 1.02, q[1] - l, q[2] * 1.02]], 0.017, slateB, { skin: top, seg: 4, steps: 1, noOcc: true, hatch: 0 }); }
  // rechts eine moosgrüne Decke, die weit nachschleift
  const zs = chainSkin(rig, ['zipfel']) as SkinFn, zf: Surf = (u, v) => { const n = 3, f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i, a = drag[i]!, b = drag[i + 1]!, x = u * 2 - 1, w = lerp(0.17, 0.25, Math.sin(v * PI * 0.8)) * x, c = 0.03 * Math.sin(u * 13 + v * 3) * (0.4 + v); return [lerp(a[0], b[0], k) - w * 0.55 - c - 0.05 * (1 - x * x) - (1 - v) * 0.04, lerp(a[1], b[1], k) + (1 - v) ** 3 * 0.14 * (1 - x * x) + Math.max(0, v - 0.85) * 0.1, lerp(a[2], b[2], k) + w - c * 0.4]; };
  s.cloth(zf, moss, { skin: zs, nu: 6, nv: 7, from: [0, H, 0.1], thick: 0.028, crease: 50, hem: frost, hemW: 0.08, hatch: 0.05, shade: (u, v) => 1 + 0.22 * Math.sin(u * 13 + v * 3) }); for (const v of [0.3, 0.5, 0.7]) stripe(zf, zs, v, v + 0.05, mossB, 6, [0, H, 0.1]);
  // Wulst: eine zusammengedrehte Decke liegt doppelt um Nacken und Schultern, ein Ende hängt links über die Brust
  { const k: Skin = ['chest', 'shL', 'shR'], coil = (r: number, y: number, a0: number, a1: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), b = 0.5 - 0.5 * Math.cos(a); return [Math.sin(a) * r, y + 0.09 * b + 0.02 * Math.sin(a * 3), 0.0 + Math.cos(a) * r * (0.72 + 0.2 * b) - 0.05 * b]; });
    const wound = (pts: V3[], r: number, p: Paint, n: number) => s.tube(pts, (q) => r * (0.55 + 0.45 * Math.min(1, Math.sin(Math.min(1, q) * PI) * 3)) * (1 + 0.12 * Math.sin(q * 34)), p, { skin: k, seg: 6, steps: n, crease: 60, hatch: 0.9 });
    wound(coil(0.255, sh + 0.06, 0.95, 2 * PI - 0.8, 14), 0.088, roll, 13); wound([...coil(0.2, sh + 0.15, 2 * PI - 0.9, 1.0, 10), [0.225, sh - 0.02, 0.2], [0.25, sh - 0.2, 0.24], [0.23, sh - 0.36, 0.23]], 0.07, mossB, 13);
    for (const [x, l] of [[-0.03, 0.1], [0.0, 0.14], [0.035, 0.11]] as const) s.horn([[0.23 + x, sh - 0.34, 0.23], [0.232 + x * 1.3, sh - 0.36 - l, 0.24]], 0.02, frost, { skin: k, seg: 4, steps: 1, noOcc: true, hatch: 0 }); }

  // Kopf: runde Maske mit aufgerissenen Augen und offenem Mund, an Nase und Kinn gefroren
  neck(s, flesh, 0.7); const mc: V3 = [0, hd[1] + h * 0.46, hd[2] + 0.03]; s.ball([0, mc[1], hd[2] + 0.0], [h * 0.4, h * 0.54, h * 0.46], cloth('#39404f', undefined, raw), { skin: 'head', seg: 8, rows: 5 });
  const face: Surf = (u, v) => { const x = u * 2 - 1, y = lerp(0.115, -0.15, v), w = 0.108 * Math.sqrt(Math.max(0.05, 1 - ((y + 0.0) / (y > 0 ? 0.15 : 0.19)) ** 2)), a = (x * w) / 0.12; return [Math.sin(a) * 0.12, mc[1] + y, mc[2] + Math.cos(a) * 0.112 - 2.4 * Math.max(0, y) ** 2 - 1.8 * Math.min(0, y + 0.06) ** 2]; }, mf: V3 = [0, mc[1], mc[2] - 0.2];
  s.plate(face, mask, { skin: 'head', nu: 7, nv: 7, trim: 0.06, from: mf, thick: 0.018, raise: 0.002, hatch: 0.1, crease: 30, ridge: (u, v) => { const d = Math.abs(u - 0.5); return 0.026 * bump(d, 0, 0.07) * bump(v, 0.5, 0.13) + 0.018 * bump(v, 0.24 + d * 0.3, 0.06) - 0.016 * bump(d, 0.23, 0.12) * bump(v, 0.42, 0.09) + 0.014 * bump(d, 0.36, 0.1) * bump(v, 0.6, 0.08) - 0.012 * bump(d, 0.3, 0.12) * bump(v, 0.78, 0.08); } });
  s.both(() => { const e = face(0.745, 0.42); s.ball([e[0], e[1], e[2] + 0.012], [0.027, 0.03, 0.014], VOID, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }); s.ball([e[0] - 0.002, e[1] - 0.004, e[2] + 0.024], [0.0105, 0.012, 0.006], cold, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); }); { const m = face(0.49, 0.8); s.ball([m[0], m[1], m[2] + 0.014], [0.021, 0.026, 0.01], VOID, { skin: 'head', seg: 7, rows: 4, noOcc: true, line: false }); }
  for (const [u, v, l] of [[0.5, 0.6, 0.07], [0.4, 0.97, 0.12], [0.58, 0.98, 0.08]] as const) { const q = face(u, v); icicle(s, [q[0], q[1], q[2] + 0.02], [q[0], q[1] - l, q[2] + 0.024], 0.015, frost, 'head'); }

  const fires = new WeakMap<object, Fire>();
  const extra = (c: ExtraCtx) => {
    const S = c.S, u = c.u; let f = fires.get(S); if (!f) fires.set(S, (f = { k: 0, at: 0 }));
    const want = c.clip === 'channel' ? (u < 1 ? 0.25 * u : u < 2.1 ? 0.5 + 0.5 * (u - 1) : 0.7) : c.clip === 'roar' ? (u < 1 ? 0.3 + 0.4 * u : u < 1.8 ? 1.25 : 0.1) : c.clip === 'death' ? -1 : 0; f.k += (want - f.k) * (1 - Math.exp(-(want > f.k ? 9 : 3) * c.dt));
    const k = f.k, live = 1 + Math.min(0, k), flick = 0.05 * Math.sin(c.t * 7.3) + 0.035 * Math.sin(c.t * 12.7 + 1); pose(S, glut, 0, 0, 0.012 * Math.max(0, k), 0, 0, 0.1 * Math.sin(c.t * 2.1), Math.max(0.05, (0.9 + flick + 0.62 * Math.max(0, k)) * live));
    for (let i = 0; i < 3; i++) { const w = Math.max(0.001, (0.36 + 0.95 * Math.max(0, k) + 0.12 * Math.sin(c.t * (6 + i) + i * 2)) * live); pose(S, tongues[i]!, 0, 0, 0.02, 0.2 * Math.sin(c.t * 5 + i), 0.5 * Math.sin(c.t * 3 + i * 2), 0.15 * Math.sin(c.t * 7 + i * 1.7), w); }
  };
  // Er friert ständig: Schauer laufen durch den Leib, dazwischen reibt er die Hände über der Glut
  const life = (c: ExtraCtx) => {
    const P0 = c.P, t = c.t; if (c.clip === 'death') return; const q = Math.max(0, Math.sin(t * 1.7) + Math.sin(t * 0.61) - 0.3), a = 0.012 * q; P0[C.chest + 2]! += Math.sin(t * 44) * a; P0[C.head + 2]! += Math.sin(t * 51 + 1) * a * 1.6; P0[C.R + 1]! += Math.sin(t * 47) * a; P0[C.L + 1]! += Math.sin(t * 43 + 2) * a;
    if (c.clip) return; const w = 1 - Math.min(1, c.speed * 3), r = w * (0.5 + 0.5 * Math.tanh(4 * Math.sin(t * 0.5))); P0[C.R]! += (0.22 + 0.02 * Math.sin(t * 9)) * r; P0[C.R + 1]! += (0.12 + 0.05 * Math.sin(t * 9)) * r; P0[C.L]! -= 0.16 * r; P0[C.L + 1]! += (0.16 - 0.05 * Math.sin(t * 9)) * r;
  };
  return {
    key: 'warmth_thief', geometry: s.finish(), rig, style: 'claw', height: 1.75, extra, life, clips: CLIPS, dissolve: '#ffb060', wind: 0.8, bound: 2.1, tip: [0, 0, 0.15],
    stance: { hip: [0, -0.15, -0.02], hipR: [0.08, 0.05, 0.02], spine: [0.14, 0.02, 0.03], chest: [0.0, 0, 0.05], head: [-0.04, 0, -0.1], R: [-0.2, -0.52, 0.5], dR: [0.5, 0, 0.9], L: [0.22, -0.6, 0.46], dL: [-0.5, 0, 0.9], fR: [-0.02, 0, -0.1], fL: [0.02, 0, 0.12] },
    gait: { swing: 0.25, swingR: 0.2, sway: 0.7, stride: 0.75, lift: 0.8, bob: 1.1 }, opts: { toeOut: -0.05 }, capsules: [{ a: B.hips, b: B.chest, r: 0.17 }, { a: B.chest, b: B.neck, r: 0.17 }, { a: B.legL, b: B.shinL, r: 0.09 }, { a: B.legR, b: B.shinR, r: 0.09 }],
  };
}
