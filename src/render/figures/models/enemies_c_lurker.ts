/** Schneegräber: flacher, breiter Wühler unter einer Kruste aus altem Schnee. Die Unterarme sind zu knöchernen Schaufeln mit Zinken verwachsen; im Buckel steckt noch die Wegmarke, die er beim Graben mitriss, und schneidet wie eine Finne durch den Schnee. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { C, type Key, type Pose } from '../anim/pose';
import { armFrame, cloth, foreFrame, leather } from '../parts/body';
import { rift } from './enemies_a_util';
import { DARK, FROST, PI, bump, icicles, lean, lerp, shard, tuft } from './enemies_c_bits';

const T: Skin = ['hips', 'spine', 'chest'], RAW = { raw: true, noise: 0.35 };
const HIDE = leather('#4b4f60', '#5f6678', { ...RAW, stipple: true }), FUR = leather('#575d70', '#8d9bae', RAW), DUSK = leather('#454a5c', '#6b7689', RAW), PALE = leather('#8f9fb1', '#d3dee7', RAW), CLAW = leather('#3c3f4b', '#6f7480', RAW), WOOD = leather('#857c70', '#a89f90', RAW), RAG = cloth('#b0935a', '#c9b98d', { ...RAW, noise: 0.2 });
/** Nickwinkel von Becken, Rücken und Brust im Stand und ihre Summe */ const HIP = 0.5, SPINE = 0.34, CHEST = 0.26, BENT = HIP + SPINE + CHEST;
/** Handziel aus Weltangaben bei Beugung p; `sg` = −1 rechts */
const at = (p: number, sg: number, x: number, up: number, fwd: number): V3 => lean(p, sg * x, up, fwd);
const both = (p: number, x: number, up: number, fwd: number): Pick<Key, 'R' | 'L'> => ({ R: at(p, -1, x, up, fwd), L: at(p, 1, x, up, fwd) });
const bend = (h: number, s: number, c: number, head: number, yaw = 0): Pick<Key, 'hipR' | 'spine' | 'chest' | 'head'> => ({ hipR: [h, yaw * 0.5, 0], spine: [s, yaw * 0.5, 0], chest: [c, yaw, 0], head: [head, -yaw * 1.6, 0] });

export function snowLurker(detail: number): FigureModel {
  const b = body({ hipW: 0.17, spine: 0.17, chest: 0.2, neckH: 0.2, neck: 0.06, shW: 0.27, shH: 0.17, armU: 0.36, armL: 0.36, legU: 0.27, legL: 0.27, ankle: 0.08, foot: 0.15, head: 0.26 }), rig = bipedRig(b), H = b.hipH, sh = rig.at('armL')[1], LL = b.legU + b.legL, arm = b.armU + b.armL;
  const s = new Sculpt(rig, detail);
  // Rumpf: breiter Fladen, Rücken (−z) hoch gewölbt, Bauch flach
  const rows: [number, number, number, number][] = [[H - 0.24, 0.1, 0.06, 0.07], [H - 0.14, 0.24, 0.12, 0.17], [H + 0.04, 0.32, 0.15, 0.25], [H + 0.22, 0.37, 0.16, 0.29], [H + 0.4, 0.37, 0.16, 0.27], [H + 0.54, 0.29, 0.14, 0.19], [H + 0.64, 0.17, 0.11, 0.12], [H + 0.7, 0.08, 0.06, 0.06]];
  s.loft(rows.map(([y, x, f, k]): Ring => ({ p: [0, y, 0], r: [x, f], back: k, n: 2.15 })), HIDE, { skin: T, seg: 12, flat: true, crease: 60, caps: true, hatch: 0.1 });
  const back = (a: number, y: number, k = 1): V3 => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1]![0]) i++; const p = rows[i]!, q = rows[i + 1]!, f = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0]))); return [Math.sin(a) * lerp(p[1], q[1], f) * k, y, -Math.cos(a) * lerp(p[3], q[3], f) * k]; };
  shell(s, H, back); fringe(s, H, back); s.both(() => { digger(s); leg(s); }); s.keep(() => s.both((sd) => shovel(s, sd))); head(s, sh);
  return {
    key: 'snow_lurker', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.05, bound: 1.8, size: 1.12, dissolve: '#d5e8f1', tip: [0, -0.5, 0], opts: { digi: true, wide: 0.12, toeOut: 0.5, reach: 0 }, gait: { swing: 0, swingR: 0, lean: 0.3, sway: 1.4, bob: 0.7, stride: 0.95, lift: 0.9 },
    stance: { hip: [0, -0.2, -0.34], ...bend(HIP, SPINE, CHEST, -0.95), R: at(BENT, -1, 0.62, -0.5, 0.5), L: at(BENT, 1, 0.56, -0.5, 0.66), fR: [-0.06, 0, -0.34], fL: [0.06, 0, -0.16] },
    clips: { attack1: { k: scoop, o: { strike: true, heft: 0.6 } }, slam: { k: breach, o: { strike: true, heft: 1, fullBody: true } }, dash: { k: dive, o: { blend: 0.1, run: true, add: stroke } }, spawn: { k: burst, o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 } } },
    moves: { sn_dive: { k: plunge, o: { blend: 0.14, fullBody: true } }, sn_erupt: { k: erupt, o: { blend: 0.01, fullBody: true } } },
    // Schaufeln gehen mit: Jede setzt im Takt des gegenüberliegenden Fußes auf und bleibt am Boden, bis der sich hebt
    life: (c) => {
      if (c.clip && c.clip !== 'hit') return; const P = c.P, p = P[C.hipR]! + P[C.spine]! + P[C.chest]!, cs = Math.cos(p), sn = Math.sin(p), k = (LL / arm) * Math.min(1, c.speed * 8); if (k < 0.01) return;
      for (const [h, f, z0] of [[C.R, C.fL, -0.16], [C.L, C.fR, -0.34]] as const) { const up = P[f + 1]! * k * 1.5, fwd = Math.max(-0.5, Math.min(0.5, (P[f + 2]! - z0) * k)); P[h + 1]! += up * cs + fwd * sn; P[h + 2]! += fwd * cs - up * sn; }
    },
  };
}
/** Schaufelhieb: rechte Schaufel weit ausgeholt, dann flach über den Boden quer nach vorn, sie wirft Schnee auf */
const scoop: Key[] = [
  { u: 0.5, hip: [0.03, -0.24, -0.4], ...bend(0.42, 0.28, 0.2, -0.8, -0.3), R: at(0.9, -1, 0.9, 0.1, -0.1), L: at(0.9, 1, 0.5, -0.5, 0.7) },
  { u: 0.86, hip: [0.05, -0.22, -0.46], ...bend(0.32, 0.2, 0.08, -0.62, -0.55), R: at(0.6, -1, 0.8, 0.5, -0.36), L: at(0.6, 1, 0.42, -0.5, 0.74), fR: [-0.08, 0.06, -0.3] },
  { u: 0.97, hip: [0, -0.24, -0.26], ...bend(0.46, 0.32, 0.2, -0.8, -0.1), R: at(0.98, -1, 0.86, 0.05, 0.5) },
  { u: 1.06, hip: [-0.02, -0.28, -0.12], ...bend(0.52, 0.38, 0.28, -0.96, 0.24), R: at(1.18, -1, 0.14, -0.36, 0.92), L: at(1.18, 1, 0.66, -0.5, 0.3), fR: [-0.08, 0, 0.1], fL: [0.08, 0, -0.4, 0.3] },
  { u: 1.36, hip: [-0.05, -0.28, -0.08], ...bend(0.5, 0.36, 0.26, -0.94, 0.5), R: at(1.12, -1, -0.5, -0.1, 0.72), L: at(1.12, 1, 0.76, -0.42, 0.0) },
  { u: 1.95, hip: [-0.02, -0.25, -0.16], ...bend(0.5, 0.35, 0.26, -0.95, 0.24), R: at(1.12, -1, -0.1, -0.42, 0.78), L: at(1.12, 1, 0.66, -0.5, 0.3), fR: [-0.08, 0, 0.06], fL: [0.08, 0, -0.4, 0.2] },
];
/** Hervorbrechen: beide Schaufeln tief ins Weiß, dann schnellt der ganze Fladen senkrecht hoch und klatscht mit beiden Blättern nieder */
const breach: Key[] = [
  { u: 0.42, hip: [0, -0.34, -0.36], ...bend(0.66, 0.42, 0.36, -1.2), ...both(1.44, 0.4, -0.5, 0.72), root: [0, 0, 0, -0.18, 0] },
  { u: 0.72, hip: [0, 0.1, -0.24], ...bend(-0.1, -0.14, -0.16, 0.1), ...both(-0.4, 0.34, 0.9, 0.1), fR: [-0.1, 0, -0.3, 0.6], fL: [0.1, 0, -0.1, 0.5], root: [0, 0, 0, 0.3, 0] },
  { u: 0.86, hip: [0, 0.14, -0.2], ...bend(-0.2, -0.22, -0.24, 0.26), ...both(-0.66, 0.5, 0.86, -0.12), fR: [-0.12, 0.05, -0.3, 0.9], fL: [0.12, 0.05, -0.16, 0.8], root: [0, 0, 0, 0.62, 0] },
  { u: 0.97, hip: [0, -0.06, -0.1], ...bend(0.3, 0.16, 0.06, -0.3), ...both(0.52, 0.42, 0.5, 0.74), root: [0, 0, 0, 0.3, 0] },
  { u: 1.06, hip: [0, -0.34, -0.1], ...bend(0.62, 0.42, 0.34, -1.05), ...both(1.38, 0.34, -0.46, 0.86), fR: [-0.14, 0, -0.42, 0.4], fL: [0.14, 0, -0.3, 0.3], root: [0, 0, 0, 0, 0] },
  { u: 1.28, hip: [0, -0.46, -0.08], ...bend(0.7, 0.46, 0.38, -1.25), ...both(1.54, 0.42, -0.42, 0.84) },
  { u: 1.9, hip: [0, -0.38, -0.14], ...bend(0.64, 0.42, 0.34, -1.15), ...both(1.4, 0.44, -0.46, 0.76), fR: [-0.14, 0, -0.42, 0.4], fL: [0.14, 0, -0.3, 0.3], root: [0, 0, 0, 0, 0] },
];
/** Tauchen: der Leib legt sich flach, die Schaufeln kraulen (siehe `stroke`) */
const dive: Key[] = [
  { u: 0.55, hip: [0, -0.16, -0.5], ...bend(0.4, 0.26, 0.2, -0.75), ...both(0.86, 0.5, -0.1, 0.4) }, { u: 1, hip: [0, -0.44, -0.2], ...bend(0.78, 0.4, 0.3, -1.3), ...both(1.48, 0.36, -0.36, 0.9) },
  { u: 1.95, hip: [0, -0.44, -0.2], ...bend(0.78, 0.4, 0.3, -1.3), ...both(1.48, 0.36, -0.36, 0.9) }, { u: 2.3, hip: [0, -0.32, -0.36], ...bend(0.5, 0.34, 0.26, -0.95), ...both(1.1, 0.7, -0.45, 0.5) },
];
function stroke(P: Pose, t: number, u: number) {
  const w = Math.min(1, Math.max(0, (u - 0.7) / 0.3)) * Math.min(1, Math.max(0, (2.2 - u) / 0.25)); if (w <= 0) return; const a = t * 17, roll = 0.22 * Math.sin(a) * w;
  for (const [o, sg, f] of [[C.R, -1, a], [C.L, 1, a + PI]] as const) { const q = at(1.48, sg, 0.5 + 0.22 * Math.max(0, -Math.cos(f)), -0.3 + 0.3 * Math.sin(f), 0.38 + 0.54 * Math.cos(f)); for (let i = 0; i < 3; i++) P[o + i]! += (q[i]! - P[o + i]!) * w; }
  P[C.spine + 2]! += roll; P[C.chest + 1]! += roll * 0.8; P[C.head + 2]! -= roll * 0.8;
}
/** Auftauchen: erst durchstoßen die Schaufelblätter den Schnee, dann bricht der Buckel heraus und schlägt auf */
const burst: Key[] = [
  { u: 0, hip: [0, 0, -0.1], ...bend(-0.05, -0.05, -0.05, 0), ...both(-0.15, 0.2, 0.98, 0.1), fR: [-0.05, 0, -0.1, 0.9], fL: [0.05, 0, -0.1, 0.9], root: [0, 0, 0, -3.4, 0] },
  { u: 0.2, ...both(-0.15, 0.2, 0.98, 0.1), ...bend(-0.05, -0.05, -0.05, 0), root: [0, 0, 0, -2.2, 0] },
  { u: 0.34, ...both(-0.2, 0.6, 0.78, 0.0), ...bend(-0.12, -0.12, -0.16, 0.1), root: [0, 0, 0, -1.2, 0] },
  { u: 0.52, hip: [0, 0.1, -0.1], ...both(-0.5, 0.86, 0.44, -0.1), ...bend(-0.16, -0.2, -0.22, 0.2), fR: [-0.12, 0, -0.2, 0.9], fL: [0.12, 0, -0.1, 0.9], root: [0, 0, 0, 0.55, 0] },
  { u: 0.7, hip: [0, -0.4, -0.12], ...both(1.36, 0.46, -0.42, 0.8), ...bend(0.62, 0.42, 0.32, -1.05), fR: [-0.14, 0, -0.4, 0.3], fL: [0.14, 0, -0.26, 0.3], root: [0, 0, 0, 0, 0] },
  { u: 0.84, hip: [0, -0.34, -0.2], ...both(1.24, 0.5, -0.48, 0.74), ...bend(0.56, 0.38, 0.3, -1.05), root: [0, 0, 0, 0, 0] },
];
/** Eingraben: bäumt sich auf und fährt kopfüber hinein, die Schaufeln reißen den Schnee nach hinten; die Tiefe gibt die Simulation vor */
const plunge: Key[] = [
  { u: 0.4, hip: [0, -0.36, -0.4], ...bend(0.62, 0.4, 0.34, -1.1), ...both(1.36, 0.5, -0.46, 0.7) },
  { u: 0.84, hip: [0, 0.16, -0.24], ...bend(-0.12, -0.2, -0.22, 0.2), ...both(-0.54, 0.4, 0.9, 0.05), fR: [-0.1, 0, -0.3, 0.8], fL: [0.1, 0, -0.14, 0.7], root: [0, 0, 0, 0.4, 0] },
  { u: 1.0, hip: [0, 0.12, -0.1], ...bend(0.5, 0.2, 0.1, -0.4), ...both(0.8, 0.3, 0.3, 0.86), root: [0, 0, 0, 0.42, 0] },
  { u: 1.24, hip: [0, 0.3, -0.1], ...bend(1.2, 0.4, 0.3, -0.5), ...both(1.9, 0.26, -0.86, 0.4), fR: [-0.1, 0.3, -0.5, 0.9], fL: [0.1, 0.2, -0.4, 0.9], root: [0, 0, 0, 0.16, 0] },
  { u: 1.6, hip: [0, 0.42, -0.1], ...bend(1.4, 0.4, 0.3, -0.5), ...both(2.1, 0.7, -0.5, -0.3), fR: [-0.1, 0.8, -0.8, 1], fL: [0.1, 0.6, -0.7, 1], root: [0, 0, 0, 0, 0] },
  { u: 2, hip: [0, 0.3, -0.1], ...bend(1.3, 0.4, 0.3, -0.7), ...both(2, 0.4, -0.8, 0.4), fR: [-0.1, 0.5, -0.7, 1], fL: [0.1, 0.7, -0.8, 1] },
];
/** Aufbrechen: Als letzte Warnung stoßen die Schaufelspitzen durch den Schnee, dann schnellt der ganze Leib heraus und klatscht auf */
const erupt: Key[] = [
  { u: 0, hip: [0, 0, -0.1], ...bend(-0.05, -0.05, -0.05, 0), ...both(-0.15, 0.16, 0.99, 0.08), fR: [-0.05, 0, -0.1, 0.9], fL: [0.05, 0, -0.1, 0.9], root: [0, 0, 0, -1.5, 0] },
  { u: 0.45, ...both(-0.15, 0.16, 0.99, 0.08), root: [0, 0, 0, -0.95, 0] }, { u: 0.62, ...both(-0.15, 0.34, 0.94, 0.0), root: [0, 0, 0, -0.5, 0] }, { u: 0.8, ...both(-0.15, 0.2, 0.98, 0.1), root: [0, 0, 0, -0.42, 0] },
  { u: 1.0, hip: [0, 0.04, -0.1], ...bend(-0.08, -0.08, -0.1, 0.05), ...both(-0.26, 0.4, 0.9, 0.0), root: [0, 0, 0, -0.1, 0] },
  { u: 1.6, hip: [0, 0.1, -0.1], ...bend(-0.16, -0.2, -0.22, 0.2), ...both(-0.58, 0.8, 0.56, -0.1), fR: [-0.12, 0, -0.2, 0.9], fL: [0.12, 0, -0.1, 0.9], root: [0, 0, 0, 0.5, 0] },
  { u: 2.02, hip: [0, 0.06, -0.1], ...bend(0.0, -0.06, -0.1, 0.0), ...both(-0.16, 0.8, 0.6, 0.2), root: [0, 0, 0, 0.7, 0] },
  { u: 2.26, hip: [0, -0.4, -0.1], ...bend(0.64, 0.42, 0.34, -1.1), ...both(1.4, 0.44, -0.46, 0.8), fR: [-0.14, 0, -0.42, 0.4], fL: [0.14, 0, -0.28, 0.3], root: [0, 0, 0, 0, 0] },
  { u: 2.42, hip: [0, -0.46, -0.1], ...bend(0.68, 0.44, 0.36, -1.2), ...both(1.48, 0.5, -0.42, 0.78), root: [0, 0, 0, 0, 0] },
];
type Back = (a: number, y: number, k?: number) => V3;
/** Schneekruste in drei übereinandergeschobenen Schollen, links hoch verweht; in der Fuge ein kaltes Glimmen. Darin steckt schräg die Wegmarke. */
function shell(s: Sculpt, H: number, back: Back) {
  const from: V3 = [0, H + 0.2, 0], slab = (y0: number, y1: number, a0: number, a1: number, k: number, p: Paint, seed: number) => s.plate((u, v) => { const a = lerp(a0, a1, u), y = lerp(y0, y1, v) + 0.035 * Math.sin(a * 5 + seed) * (0.3 + v), q = back(a, y, k + 0.09 * v + 0.05 * bump(a, 0.45, 0.5)); return [q[0], q[1], q[2] - 0.03 * v]; }, p, { skin: T, trimPaint: FROST.ice, nu: 8, nv: 2, trim: 0.09, from, thick: 0.035, raise: 0.004, crease: 40, hatch: 0.2 });
  slab(H + 0.6, H + 0.34, -1.15, 1.25, 1.0, FROST.snow, 0); slab(H + 0.4, H + 0.12, -1.3, 1.2, 1.02, FROST.snow, 2); slab(H + 0.18, H - 0.14, -1.05, 1.2, 1.02, FROST.rime, 4);
  rift(s, (u, v) => back(lerp(-1.2, 1.2, u), lerp(H + 0.45, H + 0.28, v), 1.19), [[0.1, 0.55], [0.24, 0.35], [0.36, 0.6], [0.5, 0.42], [0.62, 0.66]], 0.02, FROST.core, { skin: T, from, lift: 0.03 });
  // Verwehung: weicher Haufen über der linken Schulter
  s.loft([{ p: [0.09, H + 0.02, -0.26], r: [0.1, 0.07] }, { p: [0.11, H + 0.14, -0.3], r: [0.2, 0.13] }, { p: [0.12, H + 0.32, -0.29], r: [0.21, 0.15] }, { p: [0.09, H + 0.46, -0.24], r: [0.15, 0.1] }, { p: [0.07, H + 0.54, -0.2], r: [0.05, 0.03] }].map((r, i) => ({ ...r, p: r.p as V3, r: r.r as [number, number], f: (a: number) => 1 + 0.08 * Math.sin(a * 3 + i) })), FROST.snow, { skin: T, seg: 9, flat: true, caps: true, crease: 70 });
  for (const [a, y, l, r] of [[-0.75, H + 0.3, 0.26, 0.055], [-1.0, H + 0.12, 0.2, 0.045], [-0.5, H + 0.08, 0.17, 0.045], [0.95, H + 0.02, 0.2, 0.05]] as const) { const q = back(a, y, 1.05); shard(s, a < -0.7 ? FROST.ice : FROST.deep, [q[0] * 0.9, q[1], q[2] * 0.9], [q[0] + Math.sin(a) * l * 0.75, q[1] - l * 0.5, q[2] - Math.cos(a) * l], r, T); }
  // Wegmarke: im Stand fast senkrecht, obere Kante gesplittert, ein Fetzen am Schaft
  s.keep(() => {
    const e = lean(BENT, 0.16, 1, -0.34), b: V3 = [0.03, H + 0.26, -0.3], m = (l: number, x = 0): V3 => [b[0] + e[0] * l + x, b[1] + e[1] * l + x * 0.12, b[2] + e[2] * l], o = { skin: 'chest', noOcc: true } as const;
    s.tube([m(-0.05), m(0.3), m(0.6)], 0.025, WOOD, { ...o, seg: 5, steps: 3, hatch: 0.1 }); for (const [x, l] of [[0.012, 0.13], [-0.014, 0.07]] as const) s.horn([m(0.58, x), m(0.58 + l * 0.6, x), m(0.58 + l, x * 1.6)], 0.02, WOOD, { ...o, seg: 4, steps: 2 });
    // Wegweiserbrett: zeigt nach links ins Nichts, nur eine Seite, schief genagelt
    s.loft([[0.05, 0.03], [0.04, 0.07], [-0.2, 0.075], [-0.24, 0.085], [-0.35, 0.006]].map(([x, h]): Ring => ({ p: m(0.4 - 0.28 * x!, x!), r: [h!, 0.017], n: 5 })), WOOD, { ...o, seg: 8, caps: true, crease: 28, hatch: 0.1 });
    s.loft([[0.03, 0.035], [0.02, 0.05], [-0.17, 0.05], [-0.2, 0.02]].map(([x, h]): Ring => ({ p: m(0.42 - 0.28 * x!, x!), r: [h! * 1.15, 0.026], n: 3 })), FROST.snow, { ...o, seg: 6, caps: true, crease: 50 });
    s.cloth((u, v) => { const q = m(0.24 - 0.08 * u - 0.05 * v, 0.02 + v * 0.26); return [q[0], q[1] - 0.03 * Math.sin(v * 8), q[2] - 0.05 * v]; }, RAG, { skin: 'chest', nu: 3, nv: 4, wear: 0.3, thick: 0.012, hem: FROST.rime, hemRows: 2 });
  });
}
/** Zottelsaum rings um den Fladen: verwischt die Kante zum Schnee */
function fringe(s: Sculpt, H: number, back: Back) {
  const dn = lean(BENT, 0, -1, 0), w = (q: V3, x: number, k: number, fwd = 0): V3 => { const f = lean(BENT, 0, 0, fwd); return [q[0] + x, q[1] + dn[1] * k + f[1], q[2] + dn[2] * k + f[2]]; };
  for (const sg of [1, -1]) for (let i = 0; i < 7; i++) { const y = lerp(H - 0.12, H + 0.5, i / 6), q = back(sg * 1.45, y, 0.98), l = 0.26 + 0.05 * Math.sin(i * 2.3 + sg); tuft(s, i % 3 === 1 ? PALE : i % 2 ? DUSK : FUR, [q, w(q, sg * l * 0.42, l * 0.4, -0.04), w(q, sg * l * 0.5, l, -0.1)], 0.085, T); }
  for (let i = 0; i < 6; i++) { const a = lerp(-1.1, 1.1, i / 5), q = back(a, H - 0.13, 0.95), l = 0.25 + 0.04 * Math.sin(i * 3.1); tuft(s, i % 2 ? FUR : DUSK, [q, w(q, Math.sin(a) * l * 0.3, l * 0.2, -l * 0.45), w(q, Math.sin(a) * l * 0.4, l * 0.75, -l * 0.8)], 0.085, ['hips', 'spine']); }
  icicles(s, FROST.ice, (t) => { const sg = Math.floor(t * 8) % 2 ? 1 : -1; return back(sg * 1.3, lerp(H - 0.05, H + 0.46, t), 1.06); }, 8, 0.2, 0.022, T, lean(BENT, 0, -1, 0), 1);
}
/** Grabarm: dicker Oberarm, der Unterarm läuft in ein knöchernes Schaufelblatt mit Zinken aus; das rechte ist größer, eine Zinke fehlt links */
function digger(s: Sculpt) {
  const U = s.rig.body.armU, L = s.rig.body.armL;
  armFrame(s, () => { s.loft([{ p: [-0.1, 0.05, 0], r: 0.09 }, { p: [0, 0, 0], r: [0.12, 0.13] }, { p: [0.005, -U * 0.5, 0], r: [0.095, 0.105] }, { p: [0, -U, 0], r: [0.068, 0.076] }, { p: [0, -U - L * 0.4, 0], r: [0.074, 0.086] }, { p: [0, -U - L * 0.75, 0], r: [0.05, 0.075] }], HIDE, { skin: ['shL', 'armL', 'foreL'], seg: 8, crease: 60, caps: true, hatch: 0.1 });
    for (const [y, z, l] of [[0.02, -0.06, 0.24], [-0.1, 0.05, 0.2], [-0.2, -0.05, 0.2]] as const) tuft(s, z < 0 ? FUR : PALE, [[0.07, y, z], [0.15, y - l * 0.35, z * 1.3], [0.12, y - l, z * 1.5]], 0.08, ['shL', 'armL']); });
}
/** Schaufelblatt am Unterarm; bleibt auch am importierten Körper */
function shovel(s: Sculpt, sd: 1 | -1) {
  const L = s.rig.body.armL, k = sd < 0 ? 1.16 : 1;
  foreFrame(s, () => {
    const len = 0.44 * k, y0 = -L * 0.5, wide = (v: number) => (0.06 + 0.17 * Math.sin(Math.min(1, v * 0.78 + 0.02) * PI * 0.62) ** 1.1) * k, fn = (u: number, v: number): V3 => { const a = u * 2 - 1; return [0.03 - 0.075 * a * a * (0.4 + v) + 0.05 * Math.sin(v * PI) - 0.03 * v, y0 - v * len * (1 - 0.16 * a * a), a * wide(v)]; };
    s.plate(fn, FROST.mask, { skin: 'foreL', trimPaint: FROST.tooth, nu: 6, nv: 4, trim: 0.07, from: [-0.4, y0 - 0.2, 0], thick: 0.022, inner: true, crease: 45, hatch: 0.1, ridge: (u, v) => 0.014 * Math.cos((u - 0.5) * 5 * 2 * PI) * v + 0.02 * bump(u, 0.5, 0.12) * (1 - v) });
    for (let i = 0; i < 5; i++) { if (sd > 0 && i === 3) continue; const u = 0.08 + i * 0.21, a = u * 2 - 1, q = fn(u, 0.93), l = (0.17 - 0.045 * Math.abs(a)) * k; s.horn([[q[0], q[1] + 0.03, q[2]], [q[0] - 0.005, q[1] - l * 0.5, q[2] * 1.08], [q[0] - 0.06, q[1] - l, q[2] * 1.12]], 0.038 * k, FROST.tooth, { skin: 'foreL', seg: 5, steps: 3, flat: 0.8, hatch: 0.1 }); }
    const z = 0.12 * k; shard(s, FROST.ice, fn(0.96, 0.4), [0.06, y0 - 0.12, z * 2.3], 0.04, 'foreL'); if (sd < 0) { shard(s, FROST.deep, fn(0.05, 0.55), [0.04, y0 - 0.3, -z * 2.4], 0.045, 'foreL'); rift(s, fn, [[0.62, 0.12], [0.55, 0.3], [0.66, 0.48], [0.58, 0.7]], 0.014, FROST.core, { skin: 'foreL', from: [-0.4, y0 - 0.2, 0], lift: 0.032 }); }
    s.horn([[0.02, -0.02, -0.03], [0.05, 0.08, -0.1], [0.03, 0.2, -0.12]], 0.045, FROST.tooth, { skin: 'foreL', seg: 5, steps: 3 }); // Ellbogensporn
  });
}
/** Kurze Hinterbeine mit Stemmkrallen */
function leg(s: Sculpt) {
  const l = s.rig.at('legL'), k = s.rig.at('shinL'), f = s.rig.at('footL');
  s.loft([{ p: [l[0] * 0.9, l[1] + 0.05, 0], r: 0.1 }, { p: [l[0], l[1] - 0.08, 0], r: [0.12, 0.13] }, { p: [k[0], k[1], 0], r: [0.072, 0.08] }, { p: [f[0], f[1] + 0.05, 0], r: [0.048, 0.054] }, { p: [f[0], 0.05, 0.03], r: [0.075, 0.09] }, { p: [f[0], 0.012, 0.04], r: [0.08, 0.1] }], HIDE, { skin: ['legL', 'shinL', 'footL'], seg: 7, flat: true, crease: 60, caps: true });
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.05; s.horn([[f[0] + x, 0.05, 0.08], [f[0] + x * 1.4, 0.055, 0.16], [f[0] + x * 1.7, 0.004, 0.23]], 0.026, CLAW, { skin: ['footL', 'toeL'], seg: 5, steps: 2 }); }
}
/** Keilschädel: breite, flache Knochenmaske mit Grabkante über der Nase, winzige weit außen liegende Augen, darunter ein Zapfenmaul */
function head(s: Sculpt, sh: number) {
  const h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], sk = 'head';
  s.loft([{ p: [0, sh + 0.02, -0.04], r: [0.17, 0.12] }, { p: P(0, -0.02, 0.0), r: [0.15, 0.12] }, { p: P(0, 0.09, 0.03), r: [0.13, 0.1] }, { p: P(0, 0.15, 0.03), r: [0.05, 0.04] }], HIDE, { skin: ['chest', 'neck', sk], seg: 8, flat: true, caps: true, crease: 60 });
  // z, halbe Breite, oben, unten, Mitte
  const R = [[-0.09, 0.12, 0.09, 0.05, 0.07], [0.0, 0.18, 0.11, 0.05, 0.06], [0.08, 0.185, 0.095, 0.045, 0.045], [0.17, 0.14, 0.07, 0.035, 0.025], [0.26, 0.105, 0.045, 0.028, 0.012], [0.32, 0.12, 0.028, 0.02, 0.012], [0.36, 0.1, 0.016, 0.012, 0.016]];
  const face = R.map(([z, w, u, d, y]): Ring => ({ p: P(0, y!, z!), r: [w!, d!], back: u!, n: 2.4, f: (a) => 1 - 0.1 * bump(Math.abs(a - 1.5 * PI), 0.6, 0.22) }));
  s.loft(face, FROST.mask, { skin: sk, seg: 12, caps: true, crease: 45, hatch: 0.1 });
  s.horn([P(0, 0.13, -0.1), P(0.005, 0.19, 0.02), P(0, 0.1, 0.18)], 0.035, FROST.tooth, { skin: sk, seg: 5, steps: 4, tip: 0.25, flat: 1.6 }); // Scheitelkamm
  for (let i = 0; i < 4; i++) { const x = lerp(-0.085, 0.085, i / 3); s.horn([P(x, 0.014, 0.34), P(x * 1.12, 0.012, 0.4), P(x * 1.2, -0.02, 0.45)], 0.02, FROST.tooth, { skin: sk, seg: 4, steps: 2, flat: 0.6 }); }
  s.both((sd) => {
    s.at(P(0.128, 0.1, 0.085), [-0.25, 0.75, -0.35], 1, () => { s.ball([0, 0, 0], [0.052, 0.034, 0.034], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([0, 0, 0.026], 0.018 * (sd > 0 ? 1 : 0.8), 0.022, FROST.glow, { skin: sk, seg: 5, noOcc: true, waist: 0.3 }); });
    s.at(P(0.105, 0.075, 0.17), [-0.2, 0.6, -0.2], 1, () => { s.ball([0, 0, 0], [0.026, 0.018, 0.02], DARK, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false }); s.gem([0, 0, 0.014], 0.009, 0.011, FROST.glow, { skin: sk, seg: 4, noOcc: true, waist: 0.3 }); });
    tuft(s, PALE, [P(0.14, 0.05, -0.04), P(0.24, 0.02, -0.08), P(0.27, -0.08, -0.16)], 0.07, [sk, 'neck']); tuft(s, FUR, [P(0.08, 0.12, -0.07), P(0.13, 0.17, -0.15), P(0.14, 0.12, -0.27)], 0.075, [sk, 'neck']);
  });
  s.ball(P(0, -0.02, 0.17), [0.11, 0.03, 0.13], DARK, { skin: sk, seg: 8, rows: 3, noOcc: true });
  icicles(s, FROST.ice, (t) => { const a = lerp(-1.3, 1.3, t); return P(Math.sin(a) * 0.12, 0.005, 0.12 + Math.cos(a) * 0.17); }, 9, 0.11, 0.018, sk, [0, -1, 0.05], 0.4);
}
