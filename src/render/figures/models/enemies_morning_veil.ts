/** Tuchgänger: ein Verlorener, der sich ein großes Leintuch über Kopf und Schultern gezogen hat, um durchs Licht zu kommen. Nur Maske und Hände schauen heraus. Reißt man ihm das Tuch herunter, steht darunter ein magerer Mensch im Nachthemd, der die Augen zukneift. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import { strike } from '../anim/strikes';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, leg, lock, neck, torso } from '../parts/body';
import { PI, bump, clawHand, lerp } from './enemies_a_util';
import { lean as W } from './enemies_c_bits';
import { MORNING as M, ease, hangPanels, hide, mask, panelBones, panelSkin } from './morning_kit';

const CLIPS: ClipSet = {
  // Greift aus dem Tuch heraus nach der Beute
  attack1: strike({ load: [[-0.56, 0.1, 0.1], [-0.2, 0.7, 0.4]], hit: [[-0.1, -0.12, 0.98], [0, -0.1, 1]], end: [[0.3, -0.5, 0.6], [0.4, -0.6, 0.7]], off: [[0.12, -0.46, 0.56], [0.2, -0.5, 0.4], [0.24, -0.54, 0.34]], twist: 0.7, pitch: 0.25, drive: 1.1, sink: 0.04, heft: 0.4 }),
  // Gespenst: reißt das Tuch mit beiden Armen hoch und wirft sich damit auf den Gegner
  slam: { o: { strike: true, heft: 0.7, gaze: 0.6, blend: 0.16, follow: 0.16 }, k: [
    { u: 0.4, hip: [0, -0.2, -0.04], hipR: [0.16, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.1, 0, 0], R: [-0.2, -0.5, 0.5], L: [0.2, -0.54, 0.5] },
    { u: 0.86, hip: [0, 0.04, -0.06], hipR: [-0.1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [0.1, 0, 0.12], R: [-0.62, 0.7, 0.24], dR: [-0.4, 1, 0.2], L: [0.66, 0.62, 0.22], dL: [0.4, 1, 0.2], fR: [-0.05, 0, -0.16, 0.35], fL: [0.05, 0.03, 0.1, 0.2] },
    { u: 1.06, hip: [0, -0.3, 0.2], hipR: [0.36, 0, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], head: [-0.66, 0, 0], R: [-0.3, -0.22, 0.92], dR: [-0.1, -0.4, 1], L: [0.32, -0.26, 0.9], dL: [0.1, -0.4, 1], fR: [-0.06, 0, -0.3, 0.6], fL: [0.06, 0, 0.36] },
    { u: 1.4, hip: [0, -0.36, 0.2], hipR: [0.4, 0, 0], spine: [0.36, 0, 0], chest: [0.3, 0, 0], head: [-0.6, 0, 0], R: [-0.26, -0.42, 0.84], dR: [0, -0.7, 0.8], L: [0.28, -0.46, 0.82], dL: [0, -0.7, 0.8], fR: [-0.06, 0, -0.32, 0.7], fL: [0.06, 0, 0.36] },
    { u: 2.1, hip: [0, -0.2, 0.08], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.16, 0, 0], head: [-0.4, 0, 0], R: [-0.2, -0.5, 0.6], L: [0.2, -0.54, 0.6], fL: [0.05, 0, 0.26] } ] },
};
CLIPS.heavy = CLIPS.slam!; CLIPS.sweep = CLIPS.attack1!;
interface Veil { off: number; on: number }

export function veilWalker(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.41, hipW: 0.085, shW: 0.165, shH: 0.19, spine: 0.13, chest: 0.18, neckH: 0.2, neck: 0.08, armU: 0.31, armL: 0.33, head: 0.26 })); rig.pos[3 * 3 + 2] = 0.01; rig.pos[4 * 3 + 2] = 0.05;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head, top = c[1] + h * 1.33;
  // Tuch: Linie über Scheitel, Schultern, Ellbogen bis zum Saum; vorn klafft es um Maske und Hände
  const ROW: [number, number, number, number, number][] = [[0, top, 0.012, 0.012, 0.05], [0.06, top - 0.035, 0.13, 0.16, 0.05], [0.14, c[1] + h * 0.78, 0.19, 0.225, 0.045], [0.23, c[1] + h * 0.28, 0.205, 0.225, 0.035], [0.31, sh + 0.05, 0.235, 0.18, 0.0], [0.4, sh - 0.05, 0.375, 0.255, 0], [0.54, sh - 0.3, 0.45, 0.33, 0], [0.78, H - 0.2, 0.42, 0.38, -0.01], [1, 0.17, 0.47, 0.45, -0.03]];
  const at = (a: number, v: number): V3 => { let i = 0; while (i < ROW.length - 2 && v > ROW[i + 1]![0]) i++; const p = ROW[i]!, q = ROW[i + 1]!, k = (v - p[0]) / (q[0] - p[0]), t = k * k * (3 - 2 * k) * 0.5 + k * 0.5, sd = Math.max(0, Math.sin(a - 2.5)), f = 1 + 0.075 * Math.max(0, v - 0.3) * Math.sin(a * 7 + 1.3 * Math.sin(a * 2)) + 0.05 * Math.max(0, v - 0.36) * Math.sin(a * 12 + 2); return [Math.sin(a) * lerp(p[2], q[2], t) * f, lerp(p[1], q[1], t) - 0.16 * Math.max(0, v - 0.6) * 2.5 * Math.max(0, Math.cos(a - 2.6)) ** 3 + 0.12 * Math.max(0, v - 0.7) * bump(a, 0.5, 0.5) * sd, p[4] + (q[4] - p[4]) * t + Math.cos(a) * lerp(p[3], q[3], t) * f]; };
  const gap = (v: number) => 0.62 * bump(v, 0.2, 0.09) + 0.13 + 0.42 * ease(v, 0.4, 1) + (v < 0.12 ? -0.17 * (1 - v / 0.12) : 0), V0 = 0.43, V1 = 0.72;
  const tuft = rig.bone('x_schopf', 'head', [0, c[1] + h * 0.45, 0.02]), head = rig.bone('x_tuchk', 'head', [0, c[1] + h * 0.5, 0.04]), chest = rig.bone('x_tuch', 'chest', [0, sh, 0]), pn = panelBones(rig, 'x_bahn', 'x_tuch', 7, at, V0, V1), all = [head, chest, ...pn.up, ...pn.low];
  const s = new Sculpt(rig, detail);

  // ---- Darunter: magerer Leib im Nachthemd
  const shirt = { ...M.plum, c: '#c9c3cf', c2: '#9a92ab' }, hem = M.linenD; torso(s, shirt, { chest: 0.92, waist: 0.86, depth: 0.86, gaunt: 0.8 }); neck(s, M.fleshL, 0.78);
  s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.12, 0.215, v) * (1 + 0.1 * v * Math.sin(a * 6)); return [Math.sin(a) * r, lerp(H + 0.07, 0.52, v) - 0.07 * v * Math.sin(a * 3 + 1), Math.cos(a) * r * 0.9]; }, shirt, { skin: ['hips', 'legL', 'legR'], nu: 13, nv: 4, from: [0, H - 0.1, 0], thick: 0.01, wear: 0.16, hem, hemW: 0.12, shade: (u, v) => 1 + 0.26 * Math.sin(u * 12 * PI) * v });
  s.both((sd) => { arm(s, M.fleshL, { r: 0.74 }); arm(s, shirt, { r: 0.98, to: sd > 0 ? 0.52 : 0.42 }); clawHand(s, M.fleshL, { len: 0.17, r: 0.0165, k: 1.25, curl: 0.8, seg: 5 }); leg(s, M.fleshL, { r: 0.72, from: 0.1 }); foot(s, rig.at('footL')); });
  // Kopf: übergroße Maske, dünnes Haar, eine Träne aus Wachs
  const mc: V3 = [0, c[1] + h * 0.42, c[2] + 0.035]; s.ball([0, c[1] + h * 0.52, c[2] - 0.02], [h * 0.42, h * 0.54, h * 0.46], M.flesh, { skin: 'x_schopf', seg: 9, rows: 6 });
  const f = mask(s, mc, { w: h * 1.2, h: h * 1.38, d: 0.14, jaw: 0.66, chin: 0.42, eye: [0.44, 0.43, 0.29, 0.13], tilt: 0.34, mouth: 'o', lampR: 0.36 });
  s.tube([0.53, 0.64, 0.76].map((v): V3 => { const q = f(0.74, v); return [q[0], q[1], q[2] + 0.018]; }), (t) => 0.008 + 0.007 * t, M.wax, { skin: 'head', seg: 4, steps: 4, noOcc: true, line: false });
  for (const [a, l, r] of [[2.2, 0.26, 0.03], [2.9, 0.32, 0.034], [3.6, 0.24, 0.03], [-2.0, 0.2, 0.026]] as const) { const x = Math.sin(a), z = Math.cos(a); lock(s, M.linenD, [[x * h * 0.2, c[1] + h * 0.98, c[2] + z * h * 0.2], [x * h * 0.47, c[1] + h * 0.7, c[2] + z * h * 0.5], [x * h * 0.52, c[1] + h * 0.5 - l * 0.4, c[2] + z * h * 0.56], [x * h * 0.46, c[1] + h * 0.45 - l, c[2] + z * h * 0.5]], r, { skin: 'x_schopf', flat: 0.4, steps: 5 }); }

  // ---- Das Leintuch
  const az = (u: number, v: number) => lerp(gap(v), 2 * PI - gap(v), u), tops = (_a: number, v: number): (string | number)[] => { const k = ease(v, 0.23, 0.33); return [...(k < 1 ? ['x_tuchk', 1 - k] : []), ...(k > 0 ? ['x_tuch', k] : [])]; };
  const sk = panelSkin(pn, tops, V0, V1, az);
  const sheet = (u: number, v: number): V3 => { const a = az(u, v), q = at(a, v), e = Math.min(u, 1 - u), w = 0.016 * Math.sin(v * 34 + (u < 0.5 ? 0 : 2)) * bump(e, 0, 0.05); return [q[0] + w, q[1], q[2] + 0.028 * bump(e, 0, 0.03) * bump(v, 0.2, 0.12)]; }, fold = (u: number, v: number) => Math.sin(az(u, v) * 7 + 1.3 * Math.sin(az(u, v) * 2));
  s.keep(() => {
    s.cloth(sheet, M.sheet, { skin: sk, nu: 22, nv: 12, from: [0, sh - 0.2, 0], thick: 0.014, crease: 62, hatch: 0.06, wear: 0.09, inner: 0.5, edge: M.linenD, edgeW: 0.022, shade: (u, v) => 1.03 + 0.34 * fold(u, v) * ease(v, 0.28, 0.6) - 0.1 * v });
    // Flicken, Stockflecken am Saum, eine gestickte Bordüre wie von einem Tafeltuch
    for (const [u, v, w, d] of [[0.3, 0.62, 0.07, 0.09], [0.66, 0.5, 0.055, 0.075]] as const) s.cloth((a, b) => { const q = sheet(u + (a - 0.5) * w, v + (b - 0.5) * d), l = Math.hypot(q[0], q[2]) || 1; return [q[0] * (1 + 0.012 / l), q[1], q[2] * (1 + 0.012 / l)]; }, M.liveryL, { skin: (x, y, z, a, b) => (sk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, u + (a - 0.5) * w, v + (b - 0.5) * d), nu: 3, nv: 3, from: [0, 0.7, 0], thick: 0.004, noOcc: true, line: false, hatch: 0.8 });
    s.crack(sheet, Array.from({ length: 27 }, (_, i) => [0.03 + (i / 26) * 0.94, 0.9] as [number, number]), 0.017, M.liveryL, { skin: sk, from: [0, 0.7, 0], even: true, lift: 0.014 });
  });

  const mem = new WeakMap<object, Veil>(), J: [number, number][] = [[B.foreL, 0.21], [B.foreR, 0.21], [B.shinL, 0.1], [B.shinR, 0.1], [B.armL, 0.08], [B.armR, 0.08]], Jup: [number, number][] = [...J, [B.handL, 0.06], [B.handR, 0.06]];
  const extra = (x: ExtraCtx) => {
    const S = x.S, on = (x.shield ?? 0) > 0; let m = mem.get(S); if (!m) mem.set(S, (m = { off: on ? 0 : 9, on: 1 })); m.off = on ? 0 : m.off + x.dt; m.on = on ? Math.min(1, m.on + x.dt * 4) : 1; if (!on && m.off > 0.75) { m.on = 0; hide(S, all, B.chest); return; }
    S.s[tuft] = m.off > 0 ? 1 : 0.62; // unter dem Tuch liegt das Haar an
    const up = Math.max(S.p[B.handL]!.y, S.p[B.handR]!.y) > S.p[B.chest]!.y + 0.16; hangPanels(x, pn, B.chest, up ? Jup : J, 0.04); for (const i of all) S.s[i] = 0.4 + 0.6 * m.on;
    // Heruntergerissen: Das Tuch fliegt zur Seite hoch, fällt zusammen und bleibt zurück
    if (m.off > 0) { const f = m.off, dx = 0.9 * f, dy = 1.5 * f - 3.6 * f * f, dz = -1.5 * f; for (const i of all) { const p = S.p[i]!; p.x += dx; p.z += dz; p.y = Math.max(0.05, (p.y - 1) * (1 - 0.8 * f) + 1 + dy); S.s[i] = Math.max(0.05, 1 - 1.25 * f); } }
  };
  // Im Licht ohne Tuch hält er sich die Hand vor die Augen
  const shy = new WeakMap<object, number>(), life = (x: ExtraCtx) => {
    const P = x.P, bare = (x.shield ?? 0) <= 0 && !x.clip ? (x.lit ? 1 : 0.35) : 0; let k = shy.get(x.S) ?? 0; k += (bare - k) * (1 - Math.exp(-7 * x.dt)); shy.set(x.S, k); if (k < 0.01) return; const q = x.lit ? k : 0;
    P[C.L]! += (-0.12 - P[C.L]!) * q; P[C.L + 1]! += (0.34 - P[C.L + 1]!) * q; P[C.L + 2]! += (0.5 - P[C.L + 2]!) * q; P[C.head]! += 0.3 * k; P[C.head + 1]! -= 0.3 * q; P[C.spine]! += 0.1 * k; P[C.chest + 1]! += 0.1 * Math.sin(x.t * 1.3) * k; P[C.R + 1]! -= 0.18 * k;
  };
  const p = 0.4;
  return {
    key: 'veil_walker', geometry: s.finish(), rig, style: 'claw', height: 1.72, extra, life, clips: CLIPS, cover: true, dissolve: '#efe2c0', bound: 1.9, tip: [0, -0.04, 0.16],
    stance: { hip: [0, -0.07, 0], hipR: [0.08, 0.05, 0], spine: [0.16, 0, 0.02], chest: [0.16, 0.02, 0.03], head: [-0.26, 0.05, -0.08], R: W(p, -0.12, -0.5, 0.6), dR: [0.3, 0.3, 1], L: W(p, 0.2, -0.36, 0.62), dL: [-0.4, 0.5, 0.8], fR: [-0.03, 0, -0.1], fL: [0.03, 0, 0.1] },
    gait: { swing: 0.15, swingR: 0.1, sway: 1.1, bob: 0.8, stride: 0.8, lift: 0.6 },
  };
}
/** Nackter Fuß, in Lumpen gewickelt */
function foot(s: Sculpt, a: V3) {
  s.loft([{ p: [a[0], a[1] + 0.1, 0], r: [0.035, 0.04] }, { p: [a[0], a[1], 0.005], r: [0.041, 0.052] }, { p: [a[0], 0.045, 0.035], r: [0.045, 0.092] }, { p: [a[0], 0.014, 0.05], r: [0.05, 0.12], n: 2.4 }, { p: [a[0], 0, 0.05], r: [0.046, 0.115], n: 2.4 }], M.linenD, { skin: ['shinL', 'footL', 'toeL'], seg: 7, flat: true, crease: 45, hatch: 1.2 });
  s.ball([a[0], 0.026, 0.165], [0.036, 0.02, 0.034], M.fleshL, { skin: 'toeL', seg: 6, rows: 3, noOcc: true });
}
