/** Sturmmöwe: groß wie ein Hund, vom Wetter zerrupft, ein gerissenes Tau mit Knoten um den Hals. Sie hält sich selbst in der Luft; im Sturzflug legt sie die Schwingen an, danach hockt sie kurz am Boden. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { B } from '../core/rig';
import { C, type Key } from '../anim/pose';
import { bone, leather, stone } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { DARK, PI, SEA, hawser, kelp, lerp, tuft } from './enemies_e_bits';

const RAW = { raw: true, noise: 0.25 };
const WHITE = stone('#d9dbd2', '#aeb6b2', { ...RAW, stipple: true }), GREY = leather('#75868a', '#93a19f', RAW), SLATE = leather('#56676d', '#6f8083', RAW), TIPS = leather('#39434b', '#525d63', RAW), BEAK = bone('#c9b283', '#9c8455', RAW), FOOT = leather('#a8946c', '#83704f', RAW), EYE = SEA.eye;
/** Kanäle der Haltung: linkes Bein trägt Spannweite, Schlagweite, Pfeilung und Hub der Schwingen, das rechte, wie weit die Füße ausgefahren sind */
const wing = (spread: number, beat: number, sweep = 0, lift = 0, feet = 0): Pick<Key, 'fL' | 'fR'> => ({ fL: [spread, beat, 0, sweep, lift], fR: [feet, 0, 0, 0, 0] });
/** Schwebehöhe über dem Boden im Stand; bei −`DOWN` sitzt sie */ const DOWN = 0.98;

export function stormGull(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.5, legL: 0.5, ankle: 0.02, hipH: 1.32, hipW: 0.1, spine: 0.1, chest: 0.1, shW: 0.1, armU: 0.2, armL: 0.2, head: 0.24 })), put = (n: string, p: V3) => { const i = rig.id(n) * 3; for (let k = 0; k < 3; k++) rig.pos[i + k] = p[k]!; };
  const Y = 1.32; put('hips', [0, Y, -0.12]); put('spine', [0, Y + 0.02, 0.0]); put('chest', [0, Y + 0.04, 0.14]); put('neck', [0, Y + 0.12, 0.3]); put('head', [0, Y + 0.26, 0.4]);
  const w1 = rig.bone('x_fl1L', 'chest', [0.1, Y + 0.12, 0.12]), w2 = rig.bone('x_fl2L', 'x_fl1L', [0.56, Y + 0.12, 0.14]), w3 = rig.bone('x_fl3L', 'x_fl2L', [0.98, Y + 0.12, 0.04]), v1 = rig.bone('x_fl1R', 'chest', [-0.1, Y + 0.12, 0.12]), v2 = rig.bone('x_fl2R', 'x_fl1R', [-0.56, Y + 0.12, 0.14]), v3 = rig.bone('x_fl3R', 'x_fl2R', [-0.98, Y + 0.12, 0.04]);
  const tail = rig.bone('x_stoss', 'hips', [0, Y, -0.36]), lg = rig.bone('x_fussL', 'hips', [0.1, Y - 0.12, -0.12]), rg = rig.bone('x_fussR', 'hips', [-0.1, Y - 0.12, -0.12]), jaw = rig.bone('x_schnabel', 'head', [0, Y + 0.28, 0.5]);
  const END: V3[] = [[0.1, Y + 0.02, 0.3], [0.14, Y - 0.1, 0.29], [0.16, Y - 0.23, 0.24], [0.16, Y - 0.36, 0.2], [0.15, Y - 0.5, 0.17]]; rig.chain('tau', 'chest', END, { stiff: 0.006, gravity: 11, drag: 2.4, collide: false });
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'];
  // Leib: schwere Brust, schmaler Bürzel. An Figuren mit Modelldatei füllt er nur die Achseln und bleibt darum unter deren Federn
  const CORE = 0.8;
  s.keep(() => s.loft([[-0.42, 0.0, 0.04, 0.03], [-0.34, 0.0, 0.1, 0.08], [-0.16, -0.01, 0.17, 0.15], [0.06, -0.02, 0.21, 0.2], [0.2, 0.0, 0.19, 0.19], [0.3, 0.06, 0.135, 0.15], [0.37, 0.14, 0.1, 0.11], [0.4, 0.22, 0.09, 0.1]].map(([z, y, w, h]) => ({ p: [0, Y + y!, z!] as V3, r: [w! * CORE, h! * CORE] as [number, number] })), WHITE, { skin: [...(T as string[]), 'neck', 'head'], seg: 10, caps: true, crease: 60, hatch: 0.1 }));
  for (let i = 0; i < 9; i++) { const a = lerp(-1.1, 1.1, (i % 5) / 4), z = i < 5 ? 0.14 : -0.1, l = 0.22 + 0.06 * Math.sin(i * 2.7); tuft(s, i % 3 ? WHITE : GREY, [[Math.sin(a) * 0.16, Y + Math.cos(a) * 0.15, z], [Math.sin(a) * 0.24, Y + Math.cos(a) * 0.22, z - l * 0.5], [Math.sin(a) * 0.25, Y + Math.cos(a) * 0.19, z - l * 1.2]], 0.075, T); } // gesträubtes Rückengefieder
  for (let i = 0; i < 7; i++) { const a = PI + lerp(-1.2, 1.2, i / 6); tuft(s, i % 2 ? WHITE : SEA.salt, [[Math.sin(a) * 0.17, Y + Math.cos(a) * 0.16, 0.18], [Math.sin(a) * 0.23, Y + Math.cos(a) * 0.24, 0.12], [Math.sin(a) * 0.2, Y + Math.cos(a) * 0.26 - 0.03, -0.06]], 0.075, T); }
  s.both((sd) => pinion(s, Y, sd)); stoss(s, Y); s.both((sd) => foot(s, Y, sd)); head(s, Y); s.keep(() => noose(s, Y, END));
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), bend = (S: { q: THREE.Quaternion[] }, i: number, x: number, y: number, z: number) => S.q[i]!.multiply(q.setFromEuler(e.set(x, y, z)));
  const phase = new WeakMap<object, number>();
  return {
    key: 'storm_gull', geometry: s.finish({ aoReach: 0.3 }), rig, style: 'float', height: 1.9, bound: 2.2, size: 1.12, dissolve: '#d5ddd8', tip: [0, 0, 0.06], opts: { hover: 0.001 }, wind: 1.6, decay: [1.6, 0.8],
    stance: { hip: [0, 0, 0], hipR: [-0.12, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0.1, 0, 0], R: [-0.3, -0.7, 0.3], L: [0.3, -0.7, 0.3], ...wing(1, 1) }, rest: [],
    clips: { dash: { k: dive, o: { blend: 0.16, fullBody: true } }, roar: { k: cry, o: { blend: 0.16 } }, attack1: { k: peck, o: { strike: true, heft: 0.3 } }, hit: { k: jolt, o: { phased: false, dur: 0.35, blend: 0.03 } }, stagger: { k: fall, o: { phased: false, dur: 1.1, fullBody: true, blend: 0.06 } }, stun: { k: [0, 1].map((u) => ({ u, ...sit, head: [0.5, 0, 0.3] as V3 })), o: { phased: false, dur: 1.6, loop: true, fullBody: true } }, death: { k: die, o: { phased: false, dur: 1.2, hold: true, fullBody: true, blend: 0.06 } }, spawn: { k: come, o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 } } },
    extra: (c) => {
      const S = c.S, P = c.P, sp = Math.min(1, Math.max(0, P[C.fL]!)), amp = P[C.fL + 1]!, sw = P[C.fL + 3]!, up = P[C.fL + 4]!, out = P[C.fR]!, run = c.speed;
      const ph = (phase.get(S) ?? c.t * 6) + c.dt * (6.5 + 5 * amp * (0.4 + 0.6 * run) + (amp > 1.2 ? 6 : 0)); phase.set(S, ph); const a = Math.max(0, amp) * (0.52 - 0.12 * run), b1 = Math.sin(ph) * a, b2 = Math.sin(ph - 1.0) * a * 0.9, b3 = Math.sin(ph - 1.7) * a * 0.7, f = 1 - sp;
      const lift = 0.16 + up;
      for (const [m, i1, i2, i3, d] of [[1, w1, w2, w3, 0.03], [-1, v1, v2, v3, -0.05]] as const) { // Schwinge: Oberarm, Unterarm, Hand; angelegt klappt sie nach hinten und unten
        S.q[i1]!.copy(S.q[B.chest]!); bend(S, i1, 0, m * (sw * 0.55 + f * 1.25), m * ((b1 + lift + d) * (1 - f * 0.6) - f * 0.5)); S.follow(i2); bend(S, i2, 0, m * (sw * 0.45 + f * 0.2), m * (b2 - 0.2 * sp + up * 0.3)); S.follow(i3); bend(S, i3, 0, m * (sw * 0.4 + f * 0.12), m * (b3 - 0.12 * sp - up * 0.1));
      }
      if (sp > 0.6 && amp > 0.2) for (const p of S.p) p.y -= Math.cos(ph - 0.3) * a * 0.09; // jeder Schlag hebt den Leib
      bend(S, tail, 0.18 * up - 0.15 * out + 0.06 * Math.sin(ph * 0.5), 0.12 * Math.sin(c.t * 1.7), 0.1 * Math.sin(c.t * 1.3)); for (const [i, g] of [[lg, 0], [rg, 1.3]] as const) { bend(S, i, 1.35 * (1 - out) + 0.08 * Math.sin(ph * 0.5 + g) * (1 - out) - P[C.hipR]! * out, 0, 0); S.s[i] = 1; }
      const open = Math.max(0, P[C.jaw]!); bend(S, jaw, 0.62 * open, 0, 0); // der Schnabel ist ihre Waffe
      S.p[B.wpnR]!.set(0, 0.03, 0.42).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); S.q[B.wpnR]!.copy(S.q[B.head]!);
    },
  };
}
const sit = { hip: [0, -DOWN, 0] as V3, hipR: [-0.22, 0, 0] as V3, ...wing(0.12, 0, 0, 0, 1) };
/** Sturzflug: steigt, steht einen Lidschlag still, kippt und fällt mit angelegten Schwingen; am Boden bremst sie, hockt und schüttelt sich */
const dive: Key[] = [
  { u: 0.4, hip: [0, 0.22, -0.1], hipR: [-0.5, 0, 0], head: [0.5, 0, 0], ...wing(1, 1.7, -0.1, 0.1) }, { u: 0.8, hip: [0, 0.46, -0.2], hipR: [-0.35, 0, 0], head: [0.6, 0, 0], jaw: 0.3, ...wing(1, 0.1, -0.2, 0.75) },
  { u: 0.98, hip: [0, 0.36, 0], hipR: [0.75, 0, 0], head: [-0.4, 0, 0], jaw: 0.1, ...wing(0.9, 0, 1.3, 0.35) }, { u: 1.3, hip: [0, -0.5, 0.1], hipR: [0.62, 0, 0], head: [-0.5, 0, 0], jaw: 0.5, ...wing(0.85, 0, 1.6, 0.2) },
  { u: 1.65, hip: [0, -0.84, 0.1], hipR: [0.2, 0, 0], head: [-0.2, 0, 0], jaw: 0.6, ...wing(0.95, 0, 1.0, 0.4, 0.3) }, { u: 2.02, hip: [0, -0.92, 0.05], hipR: [-0.4, 0, 0], head: [0.2, 0, 0], jaw: 0.2, ...wing(1, 0, 0, 0.8, 1) },
  { u: 2.25, ...sit, head: [0.3, 0, 0.1], jaw: 0.1 }, { u: 2.45, ...sit, head: [0.2, 0.5, 0.3] }, { u: 2.68, ...sit, hip: [0, -DOWN - 0.03, 0], hipR: [-0.3, 0, 0], head: [0.2, -0.4, -0.2] }, { u: 2.82, hip: [0, -0.8, 0], hipR: [-0.45, 0, 0], ...wing(1, 1.6, 0, 0.5, 0.7) }, { u: 3, hip: [0, -0.5, 0], hipR: [-0.35, 0, 0], ...wing(1, 1.8, 0, 0.1, 0.3) },
];
/** Kreischen: steht fast senkrecht in der Luft, Schwingen weit, Schnabel offen */
const cry: Key[] = [{ u: 0.6, hip: [0, -0.1, 0.05], hipR: [0.2, 0, 0], head: [0.5, 0, 0], ...wing(1, 1.2) }, { u: 1, hip: [0, 0.16, -0.1], hipR: [-0.85, 0, 0], head: [0.1, 0, 0], jaw: 1.1, ...wing(1, 0.7, -0.3, 0.35, 0.5) }, { u: 1.5, hip: [0, 0.18, -0.1], hipR: [-0.9, 0.05, 0.05], head: [0, 0.15, 0.1], jaw: 0.8, ...wing(1, 0.7, -0.35, 0.4, 0.5) }, { u: 2, hip: [0, 0.18, -0.1], hipR: [-0.86, -0.05, -0.05], head: [0.1, -0.15, -0.1], jaw: 1.2, ...wing(1, 0.7, -0.3, 0.35, 0.5) }, { u: 2.5, hip: [0, 0, 0], jaw: 0.1, ...wing(1, 1) }];
/** Schnabelhieb: rüttelt zurück, dann hackt der Kopf voran nach unten */
const peck: Key[] = [
  { u: 0.5, hip: [0, 0.1, -0.2], hipR: [-0.5, 0, 0], head: [-0.2, 0, 0], jaw: 0.3, ...wing(1, 1.5, -0.1, 0.2, 0.4) }, { u: 0.86, hip: [0, 0.12, -0.3], hipR: [-0.62, 0, 0], head: [-0.45, 0, 0], jaw: 0.9, ...wing(1, 0.3, -0.2, 0.7, 0.5) },
  { u: 1.05, hip: [0, -0.34, 0.42], hipR: [0.42, 0, 0], head: [0.35, 0, 0], jaw: 0.7, ...wing(1, 0, 0.7, 0.1, 0.4) }, { u: 1.14, jaw: 0 }, { u: 1.4, hip: [0, -0.3, 0.36], hipR: [0.2, 0.15, 0.2], head: [0.1, 0.3, 0.4], jaw: 0, ...wing(1, 0.8, 0.2, 0.3, 0.3) }, { u: 2.1, hip: [0, 0.02, -0.05], hipR: [-0.35, 0, 0], ...wing(1, 1.7, 0, 0.1) },
];
const jolt: Key[] = [{ u: 0.2, hip: [0.08, -0.12, -0.16], hipR: [-0.4, 0.2, 0.4], head: [-0.4, 0.3, 0.2], jaw: 1, ...wing(0.75, 0, 0.2, 0.6, 0.4) }];
/** aus der Luft geholt: taumelt herab, hockt mit hängenden Schwingen da */
const fall: Key[] = [{ u: 0.12, hip: [0.1, 0.05, -0.15], hipR: [-0.5, 0.3, 0.6], head: [-0.4, 0.4, 0.2], jaw: 1, ...wing(0.7, 0, 0, 0.8, 0.4) }, { u: 0.36, hip: [0, -DOWN, 0], hipR: [0.15, 0.2, -0.3], head: [0.5, 0.1, 0.2], jaw: 0.5, ...wing(0.8, 0, 0.3, -0.15, 1) }, { u: 0.78, hip: [0, -DOWN, 0], hipR: [0.02, 0.1, 0.16], head: [0.5, -0.2, -0.2], jaw: 0.3, ...wing(0.75, 0, 0.3, -0.12, 1) }];
const die: Key[] = [{ u: 0.12, hip: [0, 0.1, -0.1], hipR: [-0.7, 0.2, 0.3], head: [-0.5, 0.3, 0], jaw: 1, ...wing(1, 0, 0, 0.9, 0.3) }, { u: 0.42, hip: [0, -0.6, 0], hipR: [0.5, 0.6, 1.4], head: [0.3, 0.3, 0.2], jaw: 0.6, ...wing(0.7, 0, 0.3, 0.6, 0.3) }, { u: 0.62, hip: [0, -1.14, 0.05], hipR: [0.12, 0.9, 2.8], head: [-0.3, 0.3, 0.3], jaw: 0.7, ...wing(0.85, 0, 0.3, -0.2, 0.5) }, { u: 0.74, hip: [0, -1.08, 0.05], ...wing(0.9, 0, 0.3, -0.05, 0.6) }, { u: 1, hip: [0, -1.14, 0.05], hipR: [0.08, 0.95, 2.86], head: [-0.4, 0.4, 0.4], jaw: 0.5, ...wing(0.88, 0, 0.35, -0.24, 0.35) }];
const come: Key[] = [{ u: 0, hip: [0, 1.6, -1.2], hipR: [0.7, 0, 0], ...wing(0.8, 0, 1.4, 0.2) }, { u: 0.45, hip: [0, 0.1, -0.1], hipR: [0.1, 0, 0], ...wing(1, 0, 0.4, 0.5) }, { u: 0.65, hip: [0, -0.1, 0], hipR: [-0.55, 0, 0], jaw: 0.9, ...wing(1, 1.7, 0, 0.3, 0.4) }];

/** Schwinge links: Armfläche, Handfläche, gespreizte Fingerfedern. Rechts fehlt eine Handschwinge, links ist eine geknickt. */
function pinion(s: Sculpt, Y: number, sd: 1 | -1) {
  const y = Y + 0.12, from: V3 = [0.5, y - 1, 0], flat = (k1: string, k2: string | null): Skin => k2 ? (_x, _y, _z, u) => [k1, Math.min(1, 1.6 - 1.6 * Math.max(0, u - 0.45)), k2, Math.max(0, (u - 0.6) * 1.2)] : k1;
  s.tube([[0.08, y - 0.01, 0.12], [0.34, y + 0.015, 0.2], [0.56, y + 0.01, 0.16]], (t) => 0.052 - 0.012 * t, GREY, { skin: 'x_fl1L', seg: 6, steps: 4 }); s.tube([[0.55, y + 0.01, 0.16], [0.78, y + 0.012, 0.16], [1.0, y, 0.05]], (t) => 0.042 - 0.014 * t, GREY, { skin: 'x_fl2L', seg: 6, steps: 4 });
  const cloth = (x0: number, x1: number, z0: (u: number) => number, z1: (u: number) => number, p: Paint, hem: Paint, sk: Skin, dy: number, nu: number, wear: number) => s.cloth((u, v) => [lerp(x0, x1, u), y + dy + 0.03 * Math.sin(v * PI) - 0.02 * v, lerp(z0(u), z1(u) - 0.03 * Math.abs(Math.sin(u * nu * PI * 0.5)), v)], p, { skin: sk, nu, nv: 3, from, thick: 0.022, hem, hemRows: 2, hemW: 0.16, wear, crease: 50, hatch: 0, shade: (u) => 1 + 0.16 * Math.sin(u * nu * PI) });
  cloth(0.06, 0.6, (u) => 0.13 + 0.06 * u, (u) => -0.3 - 0.06 * u, GREY, SEA.salt, flat('x_fl1L', 'x_fl2L'), 0, 6, 0.16); cloth(0.54, 1.02, (u) => 0.18 - 0.12 * u, (u) => -0.36 + 0.05 * u, SLATE, TIPS, flat('x_fl2L', 'x_fl3L'), -0.004, 6, 0.14);
  cloth(0.1, 0.62, (u) => 0.15 + 0.05 * u, (u) => -0.06 - 0.05 * u, SLATE, GREY, 'x_fl1L', 0.03, 5, 0.2); // Deckfedern
  for (let i = 0; i < 5; i++) { if (sd < 0 && i === 2) continue; const a = lerp(0.15, 1.25, i / 4), l = (0.62 - 0.07 * i) * (sd > 0 && i === 3 ? 0.62 : 1), bx = 0.97 - 0.03 * i, bz = 0.05 - 0.07 * i, dx = Math.cos(a), dz = -Math.sin(a); s.loft([[0, 0.035], [0.3, 0.062], [0.75, 0.056], [1, 0.012]].map(([t, w]) => ({ p: [bx + dx * l * t!, y - 0.01 * i + 0.03 * Math.sin(t! * PI), bz + dz * l * t!] as V3, r: [w!, 0.014] as [number, number] })), i > 2 ? SLATE : TIPS, { skin: 'x_fl3L', seg: 5, caps: true, crease: 30, hatch: 0, noOcc: true }); }
}
function stoss(s: Sculpt, Y: number) { for (let i = 0; i < 5; i++) { const a = lerp(-0.5, 0.5, i / 4), l = i === 3 ? 0.2 : 0.36 - 0.04 * Math.abs(i - 2); s.loft([[0, 0.04], [0.5, 0.068], [0.9, 0.06], [1, 0.02]].map(([t, w]) => ({ p: [Math.sin(a) * l * t! + a * 0.08, Y + 0.02 - 0.012 * Math.abs(i - 2) - 0.03 * t!, -0.32 - Math.cos(a) * l * t!] as V3, r: [w!, 0.014] as [number, number] })), i % 2 ? GREY : WHITE, { skin: 'x_stoss', seg: 5, caps: true, crease: 30, hatch: 0, noOcc: true }); } }
/** Bein und Schwimmfuß, in Ruhe nach unten gestreckt */
function foot(s: Sculpt, Y: number, sd: 1 | -1) {
  const o = { skin: 'x_fussL' } as const, x = 0.1, z = -0.12; tuft(s, WHITE, [[x, Y - 0.08, z], [x + 0.03, Y - 0.17, z], [x + 0.01, Y - 0.27, z - 0.02]], 0.07, 'x_fussL', { flat: 0.9 }); s.tube([[x, Y - 0.14, z], [x, Y - 0.32, z]], 0.02, FOOT, { ...o, seg: 5, steps: 1 }); s.ball([x, Y - 0.24, z], 0.028, FOOT, { ...o, seg: 5, rows: 3 });
  for (const a of [-0.5, 0, 0.5]) s.horn([[x, Y - 0.31, z], [x + Math.sin(a) * 0.09, Y - 0.325, z + Math.cos(a) * 0.09], [x + Math.sin(a) * 0.17, Y - 0.34, z + Math.cos(a) * 0.17]], 0.02, FOOT, { ...o, seg: 4, steps: 2 }); s.cloth((u, v) => { const a = lerp(-0.5, 0.5, u), r = 0.02 + v * (0.14 - 0.03 * Math.cos((u - 0.5) * 4 * PI)); return [x + Math.sin(a) * r, Y - 0.325, z + Math.cos(a) * r]; }, FOOT, { ...o, nu: 4, nv: 1, side: -1, thick: 0.012, noOcc: true }); if (sd > 0) hawser(s, [[x - 0.03, Y - 0.26, z], [x + 0.04, Y - 0.27, z + 0.02], [x + 0.02, Y - 0.26, z - 0.04], [x - 0.03, Y - 0.26, z]], 0.014, SEA.rope, 'x_fussL', 5, 4);
}
/** Kopf: flacher Schädel, schwerer Hakenschnabel, dunkler Augenstreif mit hellem Punkt, wirrer Schopf */
function head(s: Sculpt, Y: number) {
  const P = (x: number, y: number, z: number): V3 => [x, Y + 0.26 + y, 0.4 + z], o = { skin: 'head' } as const;
  s.loft([{ p: P(0, 0.0, -0.1), r: [0.08, 0.08] }, { p: P(0, 0.03, -0.03), r: [0.115, 0.11] }, { p: P(0, 0.035, 0.06), r: [0.105, 0.098] }, { p: P(0, 0.02, 0.13), r: [0.065, 0.065] }], SEA.salt, { ...o, seg: 9, caps: true, crease: 55 });
  s.loft([{ p: P(0, 0.035, 0.1), r: [0.062, 0.05] }, { p: P(0, 0.04, 0.22), r: [0.044, 0.042] }, { p: P(0, 0.035, 0.32), r: [0.036, 0.04] }, { p: P(0, 0.0, 0.39), r: [0.024, 0.034] }, { p: P(0, -0.06, 0.405), r: [0.006, 0.01] }], BEAK, { ...o, seg: 7, caps: true, crease: 35, hatch: 0.1 }); const J = { skin: 'x_schnabel' } as const; s.loft([{ p: P(0, -0.015, 0.08), r: [0.054, 0.026] }, { p: P(0, -0.012, 0.22), r: [0.038, 0.022] }, { p: P(0, -0.008, 0.33), r: [0.012, 0.012] }], BEAK, { ...J, seg: 6, caps: true, crease: 35 }); s.loft([{ p: P(0, 0.004, 0.09), r: [0.042, 0.008] }, { p: P(0, 0.004, 0.27), r: [0.02, 0.006] }], DARK, { ...J, seg: 6, caps: true, noOcc: true, line: false });
  s.both((sd) => { s.at(P(0.09, 0.055, 0.07), [-0.1, 0.95, 0.1], 1, () => { s.ball([0, 0, 0], [0.05, 0.027, 0.024], DARK, { ...o, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([0.004, 0, 0.02], 0.015 * (sd > 0 ? 1.1 : 0.9), 0.016, EYE, { ...o, seg: 5, noOcc: true, waist: 0.3 }); }); s.tube([P(0.03, 0.1, 0.13), P(0.085, 0.105, 0.08), P(0.11, 0.07, 0.0)], 0.018, SEA.salt, { ...o, seg: 5, steps: 3 }); });
  for (const [x, l, h, p] of [[0, 0.24, 0.12, TIPS], [0.05, 0.2, 0.06, GREY], [-0.055, 0.26, 0.04, SLATE], [0.02, 0.16, 0.16, WHITE]] as const) tuft(s, p, [P(x, 0.11, 0.0), P(x * 1.6, 0.13 + h * 0.6, -l * 0.5), P(x * 2, 0.1 + h, -l)], 0.045, 'head');
}
/** Tauschlinge: zweimal um den Hals, Knoten, langes ausgefranstes Ende mit einem Splitter der Reling */
function noose(s: Sculpt, Y: number, END: V3[]) {
  for (const [y, z, r] of [[0.1, 0.3, 0.14], [0.16, 0.34, 0.125]] as const) hawser(s, Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 9) * 2 * PI; return [Math.sin(a) * r, Y + y - Math.cos(a) * 0.055, z + Math.cos(a) * r]; }), 0.03, SEA.rope, ['chest', 'neck'], 12, 5); s.ball([0.1, Y + 0.04, 0.33], [0.06, 0.05, 0.055], SEA.rope, { skin: 'chest', seg: 7, rows: 4 });
  const sk = chainSkin(s.rig, ['tau']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; s.tube(END, (t) => 0.024 * (1 + 0.12 * Math.sin(t * 34)), SEA.rope, { skin: (_x, _y, _z, _u, v) => sk(0, 0, 0, 0.5, v), seg: 5, steps: 10, hatch: 0.9 }); const e = END[4]!; s.ball([e[0], e[1] + 0.05, e[2]], [0.042, 0.045, 0.042], SEA.rope, { skin: 'tau3', seg: 6, rows: 4 }); for (const x of [-0.05, 0.0, 0.05]) s.horn([[e[0], e[1] + 0.03, e[2]], [e[0] + x * 0.8, e[1] - 0.05, e[2] + 0.02], [e[0] + x * 1.3, e[1] - 0.13, e[2]]], 0.018, SEA.rope, { skin: 'tau3', seg: 4, steps: 2 }); kelp(s, [[e[0], e[1], e[2]], [e[0] - 0.03, e[1] - 0.12, e[2] + 0.02], [e[0] - 0.01, e[1] - 0.24, e[2]]], 0.034, SEA.kelp, 'tau3');
}
