/** Panzerkrabbe: Sie trägt den abgebrochenen Bug eines Bootes kieloben als Panzer, vorn und seitlich dicht, mit Muscheln besetzt. Hinten endet er: Dort liegt ihr weicher, heller Hinterleib frei. Rechts eine Schere, fast so groß wie sie selbst. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { C, type Key, type Pose } from '../anim/pose';
import { I, LIMB, twoBone } from '../anim/biped';
import { leather, stone } from '../parts/body';
import { surface } from './enemies_a_util';
import { DARK, PI, SEA, barnacle, clam, hawser, kelp, lerp } from './enemies_e_bits';

const RAW = { raw: true, noise: 0.3 };
const CHITIN = stone('#5a6d70', '#7f918b', RAW), CHITD = stone('#414f57', '#56666a', RAW), CLAW = stone('#7d9089', '#c3c6ad', RAW), TIP = SEA.shell, SOFT = stone('#e0c9b0', '#c6a994', { raw: true, noise: 0.18 }), SOFTD = stone('#b89c8b', '#a3887c', RAW), JOINT = leather('#8f9c8c', '#6c7a70', RAW);
/** Hüftpunkte und Fußpunkte der sechs Laufbeine (links): Ansatz, Fuß, Gruppe im Dreitakt */
const LEGS: [V3, V3, 0 | 1][] = [[[0.4, 0.36, 0.2], [1.0, 0, 0.42], 0], [[0.44, 0.36, -0.02], [1.12, 0, -0.06], 1], [[0.4, 0.36, -0.24], [0.96, 0, -0.52], 0]], LU = 0.46, LL = 0.62;

/** Bootsschale: t 0 hinten … 1 Steven, q −1 linker Dollbord über den Kiel (0) … 1 rechts; `g` hebt ab */
function bug(t: number, q: number, g = 0): V3 {
  const w = 0.72 * Math.max(0.02, 1 - Math.max(0, t) ** 2.5) ** 0.62 + g, keel = 1.06 - 0.3 * t ** 3 + g, rim = 0.3 + 0.16 * t * t, a = Math.abs(q), h = 1 - a ** 2.3; return [-Math.sign(q) * w * a ** 0.72, rim + (keel - rim) * h, lerp(-0.34, 0.74, t) + g * t];
}
export function shellCrab(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.23, legL: 0.23, ankle: 0.04, hipW: 0.24, spine: 0.03, chest: 0.05, shW: 0.44, shH: -0.06, neckH: -0.04, neck: 0.02, armU: 0.36, armL: 0.38, head: 0.2 }));
  for (let i = 3; i < 15; i++) rig.pos[i * 3 + 2]! += i < 5 ? 0.5 : 0.42;
  const pan = rig.bone('x_panzer', 'chest', [0, 0.5, -0.2]), leib = rig.bone('x_leib', 'hips', [0, 0.42, -0.26]), W = rig.at('wpnR'), V = rig.at('wpnL'), fr = rig.bone('x_fingerR', 'wpnR', [W[0], W[1] + 0.09, W[2] + 0.2]), fl = rig.bone('x_fingerL', 'wpnL', [V[0], V[1] + 0.04, V[2] + 0.1]);
  // Beine liegen in Ruhe neben der Figur, gesetzt werden sie je Bild
  const legs = [1, -1].flatMap((m) => LEGS.map(([a, f, g], i) => { const n = 'x_bein' + i, S = m > 0 ? 'L' : 'R', y = 1.3, x = m * (1.3 + 0.1 * i); return { m, a: [a[0] * m, a[1], a[2]] as V3, f: [f[0] * m, f[1], f[2]] as V3, g: m > 0 ? g : 1 - g, u: rig.bone(n + 'o' + S, 'hips', [x, y, a[2]]), l: rig.bone(n + 'u' + S, 'hips', [x, y - LU, a[2]]), e: rig.bone(n + 'e' + S, 'hips', [x, y - LU - LL, a[2]]) }; }));
  const s = new Sculpt(rig, detail);
  under(s); boat(s); belly(s); s.keep(() => s.both((sd) => { LEGS.forEach((_, i) => leg(s, 'x_bein' + i, sd < 0 && i === 1)); arm(s, sd); })); s.weapon('R', (k) => claw(s, k, 'x_fingerR', 1)); s.weapon('L', (k) => claw(s, k, 'x_fingerL', 0.48)); face(s);
  const v = new THREE.Vector3(), t = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0);
  return {
    key: 'shell_crab', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.15, bound: 2, dissolve: '#b9cfc0', tip: [0, 0, 0.62], opts: { reach: 0, wide: 0, toeOut: 0 }, gait: { swing: 0, swingR: 0, lean: 0.2, sway: 0.8, bob: 0.6, stride: 1, lift: 1.3 },
    stance: { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], R: [-0.2, -0.18, 0.62], dR: [0.42, 0.06, 0.9], L: [0.16, -0.24, 0.56], dL: [-0.6, -0.1, 0.8], fR: [0, 0, 0], fL: [0, 0, 0], jaw: 0.3 },
    clips: { attack1: { k: pinch, o: { strike: true, heft: 0.5 } }, slam: { k: slam, o: { blend: 0.2, fullBody: true, add: heave } }, dash: { k: scuttle, o: { blend: 0.14, run: true } }, stagger: { k: reel, o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 } }, death: { k: die, o: { phased: false, dur: 1.2, hold: true, fullBody: true, blend: 0.06 } } },
    extra: (c) => {
      const S = c.S, P = c.P, dead = c.clip === 'death' ? Math.min(1, c.u * 1.6) : 0, hq = S.q[0]!, hp = S.p[0]!;
      for (const l of legs) { // jeder Fuß gehört zu einem Takt des Zweibeiners: So stehen sie fest, auch seitwärts
        const o = l.g ? C.fL : C.fR; v.set(l.a[0], l.a[1] - S.rest[0]!.y, l.a[2]).applyQuaternion(hq).add(hp); t.set(l.f[0] + P[o]! * 0.46, Math.max(0, P[o + 1]!) * 0.9 + 0.02, l.f[2] + P[o + 2]! * 0.46);
        if (dead) { t.lerp(pole.set(l.a[0] * 1.3, l.a[1] - 0.62 + 0.03 * Math.sin(c.t * 9 + l.a[2] * 9), l.a[2] * 0.7), dead); }
        S.p[l.u]!.copy(v); pole.set(l.m * 0.6, 1, l.a[2] * 0.5); LIMB[0] = LU; LIMB[1] = LL; LIMB[2] = 0.02; twoBone(S, l.u, l.l, l.e, t, pole, 1, I); S.s[l.u] = S.s[l.l] = S.s[l.e] = 1; S.q[l.e]!.copy(S.q[l.l]!);
      }
      const open = P[C.jaw]!; S.q[fr]!.multiply(q.setFromAxisAngle(X, -0.75 * open)); S.q[fl]!.multiply(q.setFromAxisAngle(X, -0.6 * Math.max(open, 0.3 + 0.25 * Math.sin(c.t * 2.3))));
      // Der Panzer sitzt lose und klappert beim Laufen, der Hinterleib atmet
      const k = c.speed; S.q[pan]!.multiply(q.setFromEuler(e.set(0.03 * k * Math.sin(c.t * 19) + 0.12 * Math.max(0, P[C.hipR]!), 0, 0.035 * k * Math.sin(c.t * 15) + 0.015 * Math.sin(c.t * 1.1)))); S.q[leib]!.multiply(q.setFromEuler(e.set(0.05 * Math.sin(c.t * 2.2) - 0.05, 0.08 * Math.sin(c.t * 1.3) + 0.12 * k * Math.sin(c.t * 11), 0))); S.s[leib] = 1 + 0.025 * Math.sin(c.t * 2.2);
    },
  };
}
const both = (x: number, y: number, z: number, d: V3): Pick<Key, 'L' | 'dL'> => ({ L: [x, y, z], dL: d });
/** Zukneifen: die große Schere fährt weit auf, stößt vor und schnappt zu */
const pinch: Key[] = [
  { u: 0.5, hip: [0, 0.02, -0.3], hipR: [-0.06, -0.22, 0], chest: [0, -0.1, 0], R: [-0.5, 0.0, 0.2], dR: [0.3, 0.2, 0.9], ...both(0.1, -0.2, 0.6, [-0.4, 0, 0.9]), jaw: 0.9 },
  { u: 0.86, hip: [0, 0.05, -0.42], hipR: [-0.1, -0.34, 0.04], chest: [0, -0.16, 0], R: [-0.56, 0.1, 0.02], dR: [0.28, 0.16, 0.94], jaw: 1.25 },
  { u: 1.03, hip: [0, -0.05, 0.5], hipR: [0.06, 0.24, 0], chest: [0, 0.12, 0], R: [0.12, -0.14, 0.97], dR: [0.12, 0.0, 1], jaw: 1.15 }, { u: 1.1, R: [0.16, -0.14, 0.97], jaw: 0.02 },
  { u: 1.36, hip: [0, -0.05, 0.42], hipR: [0.05, 0.3, 0.06], R: [0.22, -0.08, 0.9], dR: [0.3, 0.12, 0.95], jaw: 0 }, { u: 2, hip: [0, 0, 0.2], hipR: [0, 0.16, 0], R: [0, -0.14, 0.8], dR: [0.3, 0.05, 0.95], jaw: 0.1 },
];
/** Scherenschlag: Sie stemmt sich vorn hoch, die Schere steht über dem Bug, dann kracht alles vornüber. Danach steckt sie fest, der Panzer kippt nach vorn und der Hinterleib liegt offen. */
const slam: Key[] = [
  { u: 0.4, hip: [0, -0.18, -0.1], hipR: [0.08, -0.1, 0], R: [-0.3, -0.3, 0.5], dR: [0.2, -0.1, 1], jaw: 0.2 },
  { u: 0.8, hip: [0, 0.5, -0.4], hipR: [-0.5, -0.12, 0.05], chest: [-0.05, 0, 0], R: [-0.1, 0.86, 0.42], dR: [0.1, 0.95, 0.3], ...both(0.4, 0.2, 0.7, [-0.3, 0.6, 0.7]), jaw: 0.6 },
  { u: 0.95, hip: [0, 0.54, -0.42], hipR: [-0.56, -0.14, 0.05], R: [-0.08, 0.9, 0.3], dR: [0.1, 1, 0.12], jaw: 0.7 },
  { u: 1.05, hip: [0, -0.16, 0.5], hipR: [0.34, 0.06, 0], R: [0.14, 0.12, 0.98], dR: [0.1, -0.22, 1], ...both(0.3, -0.2, 0.7, [-0.3, 0, 1]), jaw: 0.05 },
  { u: 1.4, hip: [0, -0.2, 0.52], hipR: [0.42, 0.06, 0], R: [0.14, 0.1, 0.98], dR: [0.1, -0.26, 1], jaw: 0 }, { u: 2.4, hip: [0, -0.1, 0.44], hipR: [0.36, 0.02, 0.02], R: [0.12, 0.1, 0.96], dR: [0.1, -0.24, 1], ...both(0.4, 0, 0.66, [-0.2, 0.3, 0.9]), jaw: 0.05 },
  { u: 2.7, hip: [0, 0.14, -0.1], hipR: [-0.08, 0, 0], R: [-0.1, 0.1, 0.8], dR: [0.2, 0.2, 1], jaw: 0.5 },
];
/** zerrt an der festsitzenden Schere */
const heave = (p: Pose, t: number, u: number) => { if (u < 1.5 || u > 2.5) return; const k = Math.max(0, Math.sin(t * 6)) ** 3 * 0.8; p[C.hip + 2]! -= 0.16 * k; p[C.hipR]! -= 0.08 * k; p[C.hipR + 1]! += 0.05 * Math.sin(t * 17) * k; };
/** Seitenlauf: Sie dreht dem Ziel die Flanke zu, duckt sich und rast seitwärts, die große Schere voran als Rammbock */
const scuttle: Key[] = [
  { u: 0.45, hip: [0, -0.2, 0], hipR: [0, 0, -0.05], root: [0.8, 0, 0, 0, 0], R: [-0.6, 0, 0.34], dR: [-0.5, 0.2, 0.8] }, { u: 0.85, hip: [0.3, -0.28, 0], hipR: [0, 0, -0.14], root: [1.4, 0, 0, 0, 0], R: [-0.78, 0.0, 0.3], dR: [-0.9, 0.1, 0.4], jaw: 0.1 },
  { u: 1.1, hip: [-0.24, -0.2, 0], hipR: [0, 0, 0.16], root: [1.45, 0, 0, 0, 0], R: [-0.9, 0.05, 0.3], dR: [-1, 0.05, 0.25], jaw: 0 }, { u: 2, hip: [-0.2, -0.16, 0], hipR: [0, 0, 0.12], root: [1.45, 0, 0, 0, 0], R: [-0.88, 0.05, 0.3], dR: [-1, 0.05, 0.25] }, { u: 2.8, root: [0.1, 0, 0, 0, 0], hip: [0, -0.06, 0] },
];
const reel: Key[] = [
  { u: 0.12, hip: [0, 0.3, -0.4], hipR: [-0.5, 0.1, 0.2], R: [-0.7, 0.5, 0.3], dR: [-0.4, 0.8, 0.4], ...both(0.7, 0.5, 0.3, [0.4, 0.8, 0.4]), jaw: 1 }, { u: 0.35, hip: [0, -0.36, 0.1], hipR: [0.3, -0.1, -0.12], R: [-0.5, -0.4, 0.7], dR: [-0.2, -0.2, 1], ...both(0.5, -0.3, 0.6, [0.2, -0.2, 1]), jaw: 0.6 }, { u: 0.8, hip: [0, -0.34, 0.06], hipR: [0.26, 0.08, 0.08], R: [-0.4, -0.4, 0.7], jaw: 0.3 },
];
/** Sterben: rollt über die Seite auf den Bug, die Beine ziehen sich zusammen */
const die: Key[] = [
  { u: 0.15, hip: [0, 0.2, 0], hipR: [-0.2, 0, 0.2], jaw: 1, root: [0, 0, 0, 0, 0] }, { u: 0.5, hip: [0, 0.2, 0], root: [0.2, 0.1, 1.7, 0.6, 0.8], R: [-0.6, 0.3, 0.4], dR: [-0.3, 0.7, 0.6] }, { u: 0.78, root: [0.3, 0.12, 2.75, 0.3, 0.8] }, { u: 1, hip: [0, 0, 0], root: [0.3, 0.12, 2.6, 0.24, 0.8], R: [-0.5, 0.1, 0.6], dR: [0.1, 0.5, 0.8], jaw: 0.4 },
];
/** Unterleib aus Chitin, tief unter dem Panzer */
function under(s: Sculpt) {
  s.loft([{ p: [0, 0.2, 0.05], r: [0.2, 0.2] }, { p: [0, 0.25, 0.06], r: [0.42, 0.36] }, { p: [0, 0.38, 0.05], r: [0.52, 0.46] }, { p: [0, 0.52, 0.02], r: [0.44, 0.42] }, { p: [0, 0.62, 0], r: [0.2, 0.2] }], CHITIN, { skin: ['hips', 'chest'], seg: 12, flat: true, caps: true, crease: 50 });
}
/** Bug: je Seite vier geklinkerte Planken ungleicher Länge, Kielbalken, Steven, zwei Spanten am Bruch */
function boat(s: Sculpt) {
  const sk = 'x_panzer', from: V3 = [0, 0.4, 0]; surface(s, (u, v) => bug(lerp(0.04, 0.97, v), lerp(-0.97, 0.97, u), -0.05), DARK, { skin: sk, nu: 10, nv: 3, from, flip: true, noOcc: true, line: false }); surface(s, (u, v) => bug(lerp(0.02, 0.98, v), lerp(-0.99, 0.99, u), -0.012), SEA.woodD, { skin: sk, nu: 10, nv: 4, from, crease: 40, line: false });
  const paints: Paint[][] = [[SEA.wood, SEA.paint, SEA.wood, SEA.woodL], [SEA.woodL, SEA.wood, SEA.paint, SEA.wood]], back = [[-0.06, 0.03, -0.1, 0.05], [0.04, -0.08, 0.0, -0.04]];
  for (const [j, sg] of [1, -1].entries()) for (let i = 0; i < 4; i++) {
    const q0 = 0.05 + i * 0.235, q1 = q0 + 0.262, t0 = back[j]![i]!; s.plate((u, v) => { const t = lerp(t0, 0.985, u); return bug(t, sg * lerp(q0, Math.min(1.02, q1), v), 0.006 + 0.028 * v + 0.012 * noise3(u * 5, i, j)); }, paints[j]![i]!, { skin: sk, trimPaint: i === 3 ? SEA.woodD : SEA.woodL, nu: 7, nv: 1, trim: 0.05, from, thick: 0.028, raise: 0.002, crease: 35, hatch: 0 });
  }
  s.loft([-0.12, 0.2, 0.5, 0.78, 0.94].map((t) => { const p = bug(t, 0, 0.04); return { p, r: [0.05, 0.075] as [number, number], n: 4 }; }), SEA.woodD, { skin: sk, seg: 8, caps: true, crease: 30, hatch: 0 });
  s.loft([{ p: [0, 0.4, 0.74], r: [0.055, 0.07], n: 4 }, { p: [0, 0.62, 0.84], r: [0.06, 0.085], n: 4 }, { p: [0.01, 0.92, 0.86], r: [0.055, 0.08], n: 4 }, { p: [0.03, 1.14, 0.78], r: [0.045, 0.065], n: 4 }, { p: [0.045, 1.24, 0.71], r: [0.015, 0.03], n: 3 }], SEA.wood, { skin: sk, seg: 8, caps: true, crease: 30, hatch: 0 }); // Steven
  hawser(s, Array.from({ length: 8 }, (_, i): V3 => { const a = (i / 7) * 2 * PI; return [0.01 + Math.sin(a) * 0.09, 0.93 + 0.02 * Math.sin(a), 0.855 + Math.cos(a) * 0.115]; }), 0.03, SEA.rope, sk, 9, 5); hawser(s, [[-0.08, 0.93, 0.84], [-0.2, 0.7, 0.72], [-0.34, 0.5, 0.66], [-0.32, 0.26, 0.72]], 0.028, SEA.rope, sk, 8, 5);
  for (const [t, w] of [[-0.03, 0.05], [0.2, 0.045]] as const) s.loft(Array.from({ length: 7 }, (_, i) => ({ p: bug(t, lerp(-1.04, 1.04, i / 6), t < 0 ? -0.035 : 0.05), r: [w, 0.04] as [number, number], n: 4 })), SEA.woodD, { skin: sk, seg: 6, caps: true, crease: 30, hatch: 0 }); // Spanten
  // Muscheln und Seepocken: links vorn dicht, rechts einzelne
  for (const [t, q, r, a] of [[0.72, -0.5, 0.19, 0.3], [0.54, -0.72, 0.17, -0.5], [0.44, -0.42, 0.15, 0.9], [0.62, 0.62, 0.17, -0.2], [0.3, 0.52, 0.14, 0.7]] as const) { const p = bug(t, q, 0.035); clam(s, [p[0], p[1] - r * 0.4, p[2] - 0.02], [-0.75 + 0.5 * Math.abs(q), -Math.sign(q) * (0.5 + 0.7 * (1 - t)), a * 0.5], r, sk, q < -0.6 ? SEA.mussel : SEA.shell); }
  for (const [t, q, r] of [[0.84, -0.3, 0.07], [0.33, -0.7, 0.075], [0.26, -0.55, 0.055], [0.8, 0.4, 0.065], [0.4, 0.3, 0.05]] as const) barnacle(s, bug(t, q, 0.02), [-q, 0.9, t * 0.6], r, sk);
  for (const [t, q, l] of [[0.28, -0.35, 0.5], [0.6, 0.3, 0.42]] as const) { const p = bug(t, q, 0.06), m = bug(t - 0.04, q * 1.9, 0.09), e = bug(t - 0.02, q * 2.7, 0.12); kelp(s, [p, m, e, [e[0] * 1.05, e[1] - l * 0.3, e[2]]], 0.06, SEA.kelp, sk); }
}
/** Weicher Hinterleib: helle, faltige Wülste, nach unten gerollt */
function belly(s: Sculpt) {
  const sk: Skin = 'x_leib', st: [number, number, number, number][] = [[-0.12, 0.5, 0.36, 0.26], [-0.34, 0.52, 0.42, 0.29], [-0.52, 0.5, 0.41, 0.28], [-0.7, 0.44, 0.35, 0.25], [-0.84, 0.34, 0.27, 0.2], [-0.9, 0.23, 0.18, 0.14], [-0.86, 0.13, 0.08, 0.07]];
  const rings = st.flatMap(([z, y, w, h], i) => { const n = st[i + 1]; return n ? [{ p: [0, y, z] as V3, r: [w, h] as [number, number] }, { p: [0, lerp(y, n[1], 0.72), lerp(z, n[0], 0.72)] as V3, r: [lerp(w, n[2], 0.72) * 0.86, lerp(h, n[3], 0.72) * 0.86] as [number, number] }] : [{ p: [0, y, z] as V3, r: [w, h] as [number, number] }]; });
  s.loft(rings, SOFT, { skin: sk, seg: 12, caps: true, crease: 70, hatch: 1.4, shade: (_a, v) => 1.05 - 0.2 * Math.abs(Math.sin(v * PI * 6)) });
  for (const [x, l] of [[0.16, 0.2], [-0.14, 0.24], [0.02, 0.18]] as const) s.horn([[x, 0.2, -0.82], [x * 1.4, 0.1, -0.86], [x * 1.3, 0.12, -0.86 + l * 0.7]], 0.045, SOFTD, { skin: sk, seg: 5, steps: 3 });
}
/** Laufbein im Ruhestand senkrecht: flacher Oberschenkel, dolchartiger Unterschenkel */
function leg(s: Sculpt, n: string, broken: boolean) {
  const a = s.rig.at(n + 'oL'), b = s.rig.at(n + 'uL'); s.loft([{ p: [a[0], a[1] + 0.04, a[2]], r: 0.05 }, { p: [a[0], a[1] - 0.05, a[2]], r: [0.07, 0.085] }, { p: [a[0], a[1] - LU * 0.6, a[2]], r: [0.066, 0.095] }, { p: [a[0], a[1] - LU, a[2]], r: [0.055, 0.065] }], broken ? CHITD : CHITIN, { skin: n + 'oL', seg: 6, caps: true, crease: 40 }); s.ball([b[0], b[1], b[2]], 0.068, JOINT, { skin: n + 'uL', seg: 6, rows: 4 });
  s.loft([{ p: [b[0], b[1], b[2]], r: 0.05 }, { p: [b[0], b[1] - LL * 0.25, b[2]], r: [0.056, 0.07] }, { p: [b[0], b[1] - LL * 0.62, b[2]], r: [0.04, 0.05] }, { p: [b[0], b[1] - LL * 0.7, b[2]], r: [0.036, 0.042] }], CHITD, { skin: n + 'uL', seg: 6, crease: 40 }); s.loft([{ p: [b[0], b[1] - LL * 0.68, b[2]], r: [0.042, 0.05] }, { p: [b[0], b[1] - LL * 1.02, b[2]], r: 0.008 }], TIP, { skin: n + 'uL', seg: 6, caps: true, crease: 30 });
}
function arm(s: Sculpt, sd: 1 | -1) {
  const p = s.rig.at('armL'), e = s.rig.at('foreL'), h = s.rig.at('handL'), k = sd < 0 ? 1.45 : 0.85, at = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  s.loft([{ p: at(p, e, -0.15), r: 0.07 * k }, { p: at(p, e, 0.2), r: [0.09 * k, 0.1 * k] }, { p: at(p, e, 0.8), r: [0.1 * k, 0.11 * k] }, { p: at(p, e, 1), r: 0.07 * k }], CHITIN, { skin: ['shL', 'armL'], seg: 7, caps: true, crease: 45 }); s.ball(e, 0.085 * k, JOINT, { skin: 'foreL', seg: 7, rows: 4 });
  s.loft([{ p: at(e, h, 0.05), r: 0.07 * k }, { p: at(e, h, 0.4), r: [0.105 * k, 0.12 * k] }, { p: at(e, h, 0.85), r: [0.1 * k, 0.115 * k] }, { p: at(e, h, 1), r: 0.07 * k }], CHITIN, { skin: 'foreL', seg: 7, caps: true, crease: 45 });
}
/** Schere im Waffenrahmen: +Y zur Spitze, +X unten; der bewegliche Finger sitzt oben. Die große trägt Höcker, eine Kerbe und Bewuchs. */
function claw(s: Sculpt, k: string, f: string, g: number) {
  const o = { skin: k } as const, big = g > 0.8, m = (x: number, y: number, z = 0): V3 => [x * g, y * g, z * g], r = (a: number, b: number): [number, number] => [a * g, b * g];
  s.loft([{ p: m(0.02, -0.1), r: r(0.1, 0.1) }, { p: m(0.02, 0.02), r: r(0.22, 0.16) }, { p: m(0.03, 0.2), r: r(0.27, 0.19) }, { p: m(0.06, 0.36), r: r(0.2, 0.15) }, { p: m(0.1, 0.44), r: r(0.12, 0.1) }], CLAW, { ...o, seg: 9, caps: true, crease: 50, hatch: 1.3, shade: (a) => 1 - 0.12 * Math.sin(a * 2) });
  s.loft([{ p: m(0.12, 0.3), r: r(0.13, 0.11) }, { p: m(0.15, 0.5), r: r(0.1, 0.085) }, { p: m(0.12, 0.68), r: r(0.07, 0.06) }, { p: m(0.04, 0.82), r: r(0.012, 0.012) }], TIP, { ...o, seg: 7, caps: true, crease: 45, hatch: 0.1 }); for (const y of [0.46, 0.57, 0.67]) s.horn([m(0.08, y), m(0.03, y + 0.02), m(-0.01, y + 0.02)], 0.035 * g, TIP, { ...o, seg: 5, steps: 2 });
  const q = { skin: f } as const; s.loft([{ p: m(-0.1, 0.16), r: r(0.09, 0.09) }, { p: m(-0.17, 0.34), r: r(0.115, 0.1) }, { p: m(-0.17, 0.54), r: r(0.09, 0.08) }, { p: m(-0.1, 0.74), r: r(0.055, 0.05) }, { p: m(0, 0.86), r: r(0.01, 0.01) }], CLAW, { ...q, seg: 7, caps: true, crease: 45, hatch: 0.1 }); for (const y of [0.42, 0.54, 0.66]) s.horn([m(-0.1, y), m(-0.05, y + 0.02), m(-0.005, y + 0.01)], 0.034 * g, TIP, { ...q, seg: 5, steps: 2 });
  if (!big) return; for (const [x, y, z, a] of [[-0.2, 0.06, 0.07, 0.07], [-0.2, 0.2, -0.05, 0.08], [0.02, 0.12, 0.17, 0.07], [0.1, 0.26, 0.15, 0.055]] as const) s.ball(m(x, y, z), a, CLAW, { ...o, seg: 6, rows: 4 });
  barnacle(s, m(-0.14, 0.12, 0.12), [-0.6, 0, 0.8], 0.085, k); barnacle(s, m(-0.04, 0.24, 0.17), [-0.2, 0.1, 1], 0.06, k); barnacle(s, m(-0.24, 0.14, -0.02), [-1, 0, 0], 0.06, k); kelp(s, [m(0.05, 0.05, 0.17), m(0.2, 0.0, 0.2), m(0.36, 0.05, 0.16)], 0.05, SEA.kelpD, k);
}
/** Stielaugen und Mundplatte vor dem Bug; ein Stiel ist gestutzt */
function face(s: Sculpt) {
  const h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], o = { skin: 'head' } as const;
  s.loft([{ p: P(0, -0.12, -0.12), r: [0.2, 0.1] }, { p: P(0, -0.04, -0.02), r: [0.27, 0.12] }, { p: P(0, 0.06, -0.04), r: [0.24, 0.11] }, { p: P(0, 0.12, -0.1), r: [0.14, 0.08] }], SEA.mask, { ...o, seg: 10, flat: true, caps: true, crease: 45 });
  s.both((sd) => { const l = sd > 0 ? 0.24 : 0.15, x = 0.2; s.tube([P(x - 0.04, 0.0, 0), P(x + 0.01, 0.04 + l * 0.5, 0.18), P(x + 0.05, 0.04 + l, 0.23)], 0.036, CHITIN, { ...o, seg: 5, steps: 3 }); s.ball(P(x + 0.055, 0.06 + l, 0.245), 0.07, DARK, { ...o, seg: 7, rows: 5, noOcc: true }); s.ball(P(x + 0.06, 0.07 + l, 0.285), [0.04, 0.04, 0.036], SEA.eye, { ...o, seg: 6, rows: 4, noOcc: true, line: false });
    s.horn([P(0.07, -0.02, 0.06), P(0.1, -0.1, 0.12), P(0.04, -0.17, 0.12)], 0.04, CHITIN, { ...o, seg: 5, steps: 3 }); s.horn([P(0.05, 0.06, 0.04), P(0.2 * sd + 0.12, 0.16, 0.3), P(0.34, 0.1, 0.52)], 0.016, JOINT, { ...o, seg: 4, steps: 4, noOcc: true }); });
}
