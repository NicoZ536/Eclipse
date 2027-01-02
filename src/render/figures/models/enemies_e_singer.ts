/** Nebelsängerin: schmale Gestalt in einem Kleid aus Segelresten, das am Saum zu Nebel wird. Ihr Haupt steckt in einem großen Schneckenhaus, aus dessen Mündung das Lied kommt; daran hängt der Schleier bis auf den Boden. */
import { turning } from '../anim/turning';
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { C, type Key, type Pose } from '../anim/pose';
import { bone, cloth } from '../parts/body';
import { chainSkin, skirt, skirtChains } from '../parts/gear';
import { surface } from './enemies_a_util';
import { hand, sleeve } from './enemies_b_bits';
import { tuck } from './bosses_b_parts';
import { PI, SEA, barnacle, hawser, kelp, lerp, pallid, ramp } from './enemies_e_bits';
const angle = turning();

const RAW = { raw: true, noise: 0.25 };
const ROBE = cloth('#5f7671', '#a9bdb2', RAW), VEIL = cloth('#a7bab1', '#dfe8df', { ...RAW, noise: 0.15 }), DEEP = cloth('#435853', '#5a706a', RAW), CONCH = bone('#e2d2b0', '#b99f7c', RAW), LIP = bone('#ecdcc0', '#cdb491', { raw: true, noise: 0.12 }), WISPS = 5;

export function fogSinger(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.45, legL: 0.44, ankle: 0.07, shW: 0.16, hipW: 0.08, spine: 0.13, chest: 0.16, neckH: 0.2, neck: 0.1, head: 0.22, armU: 0.32, armL: 0.32 })), H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const gown = { y0: H + 0.04, y1: 0.05, r0: [0.135, 0.125] as [number, number], r1: [0.34, 0.36] as [number, number], n: 5, segs: 2, name: 'kleid' }, gn = skirtChains(rig, { ...gown, stiff: 0.14, gravity: 5, drag: 5 });
  // Schleier: vom Gehäuse über den Rücken, unten liegt er auf
  const vp = (u: number): V3[] => { const x = u * 2 - 1; return [[x * 0.19, hd[1] + 0.2, -0.3 + 0.08 * x * x], [x * 0.27, sh - 0.08, -0.32 + 0.1 * x * x], [x * 0.34, 0.75, -0.42 + 0.1 * x * x], [x * 0.42, 0.2, -0.6 + 0.12 * x * x], [x * 0.46, 0.04, -0.98 + 0.2 * x * x]]; }, veil = [0, 0.5, 1].map((u, i) => { const n = 'schleier' + 'abc'[i]; rig.chain(n, 'head', vp(u), { stiff: 0.03, gravity: 5, drag: 3.2, pad: 0.07, radial: [0, 0, -1], lift: 1.25, ...(i ? { side: 'schleier' + 'abc'[i - 1] } : {}) }); return n; });
  const mist = Array.from({ length: WISPS }, (_, i) => rig.bone('x_dunst' + i, 'hips', [2 + i, 1, 0]));
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'], Y = (t: number) => lerp(H, sh, t);
  s.loft(([[-0.14, 0.1, 0.1], [0.05, 0.135, 0.125], [0.35, 0.112, 0.105], [0.7, 0.145, 0.12], [0.94, 0.15, 0.1], [1.06, 0.09, 0.075], [1.2, 0.048, 0.05]] as const).map(([t, x, z]) => ({ p: [0, Y(t), 0] as V3, r: [x, z] as [number, number] })), ROBE, { skin: T, seg: 10, flat: true, crease: 60, hatch: 0.1, shade: (a) => 0.9 + 0.2 * Math.abs(Math.sin(a * 4)) });
  skirt(s, gn, ROBE, { ...gown, hem: SEA.fog, hemRows: 3, wear: 0.36, folds: 1.3, foldN: 7, nu: 18, nv: 6, bulge: -0.1 });
  // Überwurf aus Fetzen, links länger; eine Schnur aus Schneckenschalen um die Hüfte
  s.cloth((u, v) => { const a = u * 2 * PI, l = 0.22 + 0.12 * Math.sin(a + 0.4), r = lerp(0.07, 0.24, v ** 0.8) * (1 + 0.06 * Math.sin(a * 5)); return [Math.sin(a) * r, sh + 0.12 - v ** 1.4 * l, Math.cos(a) * r * 0.82]; }, VEIL, { skin: (x, _y, _z, _u, v) => { const w = 0.5 * Math.min(1, Math.max(0, (Math.abs(x) - 0.1) / 0.1)) * v; return ['chest', 1 - w, x > 0 ? 'armL' : 'armR', w]; }, nu: 14, nv: 4, from: [0, sh - 0.1, 0], wear: 0.34, thick: 0.016, shade: (u, v) => 1 + 0.22 * Math.sin(u * 31) * v });
  hawser(s, Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 9) * 2 * PI; return [Math.sin(a) * 0.155, H + 0.05 + 0.035 * Math.sin(a), Math.cos(a) * 0.145]; }), 0.02, SEA.rope, ['hips', 'spine'], 10, 5); for (const [x, y, r] of [[0.1, -0.05, 0.05], [0.135, -0.17, 0.042], [0.115, -0.29, 0.036]] as const) s.loft([{ p: [x, H + y + r, 0.15], r: r * 0.5 }, { p: [x + 0.01, H + y, 0.165], r: r }, { p: [x + 0.02, H + y - r * 1.5, 0.16], r: r * 0.15 }], CONCH, { skin: 'hips', seg: 6, caps: true, crease: 35, noOcc: true });
  s.both((sd) => { sleeve(s, VEIL, { r0: 0.052, r1: 0.105, drop: sd > 0 ? 0.42 : 0.3, wear: 0.3, hem: SEA.fog, nu: 10, nv: 5 }); hand(s, SEA.flesh, { k: 1.05, fat: 0.9, open: true }); const a = s.rig.at('armL'), e = s.rig.at('foreL'), h = s.rig.at('handL'); s.tube([[a[0] - 0.03, a[1] + 0.01, 0], a, e, h], (t) => 0.056 - 0.026 * t, DEEP, { skin: ['shL', 'armL', 'foreL'], seg: 6, steps: 6 }); });
  conch(s); { const sk = chainSkin(rig, veil); s.cloth((u, v) => { const c = curve(vp(u), v); return [c[0] * (1 + 0.05 * Math.sin(v * 9)), c[1], c[2] + 0.028 * (0.4 + v) * Math.sin(u * PI * 6 + v * 2)]; }, VEIL, { skin: sk, nu: 11, nv: 10, side: 1, wear: 0.26, hem: SEA.fog, hemRows: 3, thick: 0.014, crease: 70, shade: (u, v) => 1 - 0.3 * Math.sin(u * PI * 6 + v * 2) * (0.4 + v) }); }
  // Nebelschwaden: gerollte Bänder, die um den Saum kreisen
  s.keep(() => {
    mist.forEach((_, i) => { const b = rig.at('x_dunst' + i), k = 1 - 0.1 * (i % 3); s.loft(Array.from({ length: 11 }, (_, j): Ring => { const t = j / 10, a = t * 4.6, r = 0.26 * k * (1 - 0.72 * t), w = 0.062 * k * Math.sin(PI * (0.05 + 0.9 * t ** 0.7)); return { p: [b[0] + 0.32 * k - r * Math.cos(a) - 0.12, b[1] + r * Math.sin(a) + 0.06 * t, b[2] + 0.05 * Math.sin(t * 6)], r: [w, w * 0.62] }; }), SEA.fog, { skin: 'x_dunst' + i, seg: 6, caps: true, crease: 75, noOcc: true, hatch: 0.1 }); });
  });
  const q = new THREE.Quaternion(), Yax = new THREE.Vector3(0, 1, 0), ease = new WeakMap<object, number>();
  return {
    key: 'fog_singer', geometry: s.finish(), rig, style: 'focus', height: 1.95, bound: 2, dissolve: '#d5e6de', wind: 1.5, tip: [0, 0, 0.12], opts: { reach: 0, wide: -0.01 }, gait: { swing: 0.1, swingR: 0.1, lean: 0.5, sway: 0.7, stride: 0.7, bob: 0.4, lift: 0.4 },
    stance: { hip: [0, -0.03, 0], hipR: [0, 0.08, 0.04], spine: [0.05, 0, -0.05], chest: [0.05, 0, -0.05], head: [0.1, 0.05, 0.14], R: [-0.16, -0.62, 0.42], dR: [0.5, 0.1, 0.8], L: [0.24, -0.5, 0.5], dL: [-0.4, 0.4, 0.8], fR: [0, 0, -0.06], fL: [0, 0, 0.08] },
    clips: { channel: { k: song, o: { blend: 0.25, add: swayed } }, cast: { k: breath, o: { blend: 0.18 } }, castUp: { k: lift, o: { blend: 0.2 } }, attack1: { k: breath, o: { blend: 0.18 } } },
    extra: (c) => { // beim Lied steigen die Schwaden auf und umkreisen sie weit
      const S = c.S, sing = c.clip === 'channel' ? ramp(c.u, 0.3, 1) * (1 - ramp(c.u, 2.1, 2.7)) : c.clip === 'castUp' ? 0.7 * ramp(c.u, 0.4, 1) * (1 - ramp(c.u, 1.6, 2.4)) : 0; let g = ease.get(S) ?? 0; g += (sing - g) * (1 - Math.exp(-6 * c.dt)); ease.set(S, g); const dead = c.clip === 'death', at = S.p[0]!;
      mist.forEach((b, i) => { if (dead && c.u > 0.6) { tuck(S, b, 0); return; } const a = angle(c, 'dunst', 0.5 + 1.1 * g) + (i / WISPS) * 2 * PI + 0.4 * Math.sin(i * 7), r = 0.36 + 0.34 * g + 0.05 * Math.sin(c.t * 1.7 + i * 2), way = (i * 0.37 + c.t * 0.22) % 1, y = 0.16 + 0.07 * Math.sin(c.t * 1.2 + i * 1.9) + g * (0.25 + 0.85 * way), thin = 1 - g * (1 - ramp(way, 0, 0.18) * (1 - ramp(way, 0.8, 1))); /* oben löst sich der Schwaden auf, unten entsteht er neu */ S.p[b]!.set(at.x + Math.sin(a) * r, y, at.z - 0.05 + Math.cos(a) * r); S.q[b]!.copy(q.setFromAxisAngle(Yax, a)); S.s[b] = (0.75 + 0.2 * Math.sin(c.t * 0.9 + i * 2.4)) * (1 + 0.35 * g) * thin; });
    },
  };
}
const swayed = (p: Pose, t: number, u: number) => { const k = ramp(u, 0.6, 1) * (1 - ramp(u, 2, 2.4)); p[C.hip]! += 0.05 * Math.sin(t * 2.1) * k; p[C.hipR + 2]! += 0.07 * Math.sin(t * 2.1) * k; p[C.chest + 2]! -= 0.1 * Math.sin(t * 2.1 + 0.4) * k; p[C.head + 2]! += 0.14 * Math.sin(t * 2.1 + 0.9) * k; p[C.R + 1]! += 0.1 * Math.sin(t * 2.1) * k; p[C.L + 1]! -= 0.1 * Math.sin(t * 2.1) * k; };
/** Lied: sie sammelt sich, hebt das Gehäuse und öffnet langsam die Arme, als zöge sie alle an sich */
const song: Key[] = [
  { u: 0.4, hip: [0, -0.07, 0.03], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [0.5, 0, 0], R: [0.0, -0.4, 0.56], dR: [0.4, 0.7, 0.4], L: [-0.0, -0.44, 0.6], dL: [-0.4, 0.7, 0.4] },
  { u: 1, hip: [0, 0, -0.06], hipR: [-0.05, 0, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [-0.42, 0, 0], R: [-0.74, 0.12, 0.5], dR: [-0.3, 0.5, 0.8], L: [0.74, 0.16, 0.5], dL: [0.3, 0.5, 0.8], jaw: 1 },
  { u: 1.5, R: [-0.84, 0.0, 0.34], dR: [-0.5, 0.4, 0.7], L: [0.84, 0.06, 0.34], dL: [0.5, 0.4, 0.7], head: [-0.36, 0.1, 0] }, { u: 2, hip: [0, 0, -0.06], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [-0.44, -0.08, 0], R: [-0.72, 0.16, 0.5], dR: [-0.3, 0.5, 0.8], L: [0.72, 0.1, 0.5], dL: [0.3, 0.5, 0.8] },
];
/** Kalter Hauch: aus der Mündung über die flache Rechte geblasen */
const breath: Key[] = [
  { u: 0.55, hip: [0, -0.04, -0.08], hipR: [-0.04, -0.2, 0], spine: [-0.08, -0.12, 0], chest: [-0.12, -0.16, 0], head: [-0.2, 0.36, 0.1], R: [0.02, 0.1, 0.46], dR: [0.7, 0.6, 0.2], L: [0.5, -0.4, 0.2] }, { u: 0.9, hip: [0, -0.04, -0.12], hipR: [-0.06, -0.26, 0], chest: [-0.18, -0.2, 0], head: [-0.26, 0.4, 0.1], R: [0.04, 0.14, 0.4], dR: [0.7, 0.6, 0.1], L: [0.56, -0.36, 0.1] },
  { u: 1.05, hip: [0, -0.1, 0.12], hipR: [0.12, 0.12, 0], spine: [0.16, 0.08, 0], chest: [0.18, 0.12, 0], head: [-0.12, -0.16, 0], R: [-0.12, 0.1, 0.96], dR: [0, 0.5, 0.9], L: [0.5, -0.5, -0.2], fL: [0.02, 0, 0.26], fR: [0, 0, -0.18, 0.2] }, { u: 1.7, hip: [0, -0.1, 0.12], chest: [0.16, 0.1, 0], head: [-0.1, -0.12, 0], R: [-0.16, 0.04, 0.95], dR: [0, 0.3, 1], L: [0.5, -0.5, -0.1], fL: [0.02, 0, 0.26], fR: [0, 0, -0.18, 0.2] },
  { u: 2.35, hip: [0, -0.07, 0.06], chest: [0.12, 0.06, 0], R: [-0.2, -0.1, 0.9], dR: [0, 0.2, 1], L: [0.4, -0.5, 0.1] },
];
/** Schleier: beide Arme heben das Tuch über den Kopf und breiten es zum Schützling hin aus */
const lift: Key[] = [
  { u: 0.5, hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.3, 0, 0], R: [-0.2, -0.84, 0.3], dR: [0, -0.6, 0.6], L: [0.2, -0.84, 0.3], dL: [0, -0.6, 0.6] }, { u: 0.95, hip: [0, 0.01, -0.04], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.14, 0, 0], head: [-0.34, 0, 0], R: [-0.36, 0.86, 0.26], dR: [-0.2, 0.9, 0.3], L: [0.36, 0.9, 0.2], dL: [0.2, 0.9, 0.3] },
  { u: 1.3, R: [-0.56, 0.7, 0.42], dR: [-0.3, 0.6, 0.7], L: [0.56, 0.74, 0.4], dL: [0.3, 0.6, 0.7], head: [-0.2, 0, 0], hip: [0, -0.03, 0.04] }, { u: 2, R: [-0.5, 0.2, 0.8], dR: [-0.1, 0.3, 1], L: [0.5, 0.24, 0.78], dL: [0.1, 0.3, 1], chest: [0.05, 0, 0], head: [-0.1, 0, 0] },
];
/** Schneckenhaus: weiter Umgang um das Haupt, darüber die Spitze in vier Stufen nach hinten oben gedreht; auf der Schulter des Umgangs Dornen, rechts länger. Vorn die ausgestellte Mündung mit dem Gesicht. */
function conch(s: Sculpt) {
  const { P, H } = pallid(s, { jaw: 0.16, k: 1.05, paint: { ...SEA.mask, glow: 0.2 } }), sk = 'head', TURNS = 4.2, A = new THREE.Vector3(0.08, 0.72, -0.69).normalize(), X = new THREE.Vector3(1, 0, 0).addScaledVector(A, -A.x).normalize(), Z = new THREE.Vector3().crossVectors(X, A), o = P(0, 0.42, -0.16);
  // Achse A von der Mündung zur Spitze; die Stufe wandert mit dem Winkel und macht so den Gang
  const at = (a: number, y: number, g = 0): V3 => { const k = (y * TURNS + a / (2 * PI)) % 1, saw = k < 0.78 ? k / 0.78 : (1 - k) / 0.22, r = ((y < 0.24 ? 0.56 + 0.42 * Math.sin((y / 0.24) * PI * 0.5) : 0.98 * (1 - ((y - 0.24) / 0.78) ** 0.86)) * (0.84 + 0.3 * (1 - saw)) + 0.015 + g) * H, h = (y * 2.75 - 0.35) * H, c = Math.cos(a) * r, d = Math.sin(a) * r; return [o[0] + A.x * h + X.x * c + Z.x * d, o[1] + A.y * h + X.y * c + Z.y * d, o[2] + A.z * h + X.z * c + Z.z * d]; };
  surface(s, (u, v) => at(u * 2 * PI, v * 0.985), CONCH, { skin: sk, nu: 12, nv: 20, from: P(0, 0.9, -0.7), crease: 42, hatch: 1.4, shade: (u, v) => { const k = (v * TURNS + u) % 1; return k < 0.14 || k > 0.86 ? 0.62 : 1.02 + 0.12 * Math.sin(u * 40); } });
  for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.85, b = at(a, 0.27), t = at(a, 0.3, 0.42 + (i > 2 ? 0.28 : 0)); s.horn([b, [lerp(b[0], t[0], 0.6), lerp(b[1], t[1], 0.6), lerp(b[2], t[2], 0.6)], [t[0] + A.x * 0.05, t[1] + A.y * 0.05, t[2] + A.z * 0.05]], 0.2 * H, LIP, { skin: sk, seg: 5, steps: 3 }); }
  s.cloth((u, v) => { const a = lerp(-2.5, 2.5, u), f = 1 + 0.05 * Math.sin(a * 6), k = lerp(0.66, 1.02, v ** 1.2) * f * (1 + (a < -0.4 && a > -1.6 ? 0.2 * v : 0)); return P(Math.sin(a) * k + 0.02, 0.5 + Math.cos(a) * k * 1.12, lerp(-0.1, 0.5, v) - 0.1 * v * v - (Math.abs(a) > 1.8 ? 0.3 * v : 0)); }, LIP, { skin: sk, nu: 16, nv: 3, from: P(0, 0.5, -0.4), thick: 0.03, hem: SEA.salt, hemRows: 2, crease: 55, hatch: 0.1, inner: 0.8, shade: (u) => 1 + 0.12 * Math.sin(u * 34) });
  barnacle(s, at(2.2, 0.2, 0.02), [-0.8, 0.5, 0.2], 0.17 * H, sk); kelp(s, [P(0.7, 0.6, 0.1), P(0.88, 0.0, 0.16), P(0.82, -0.7, 0.2), P(0.9, -1.3, 0.14)], 0.045, SEA.kelp, sk); kelp(s, [P(0.7, 0.8, -0.2), P(0.98, 0.3, -0.16), P(0.98, -0.5, -0.1)], 0.036, SEA.kelpD, sk);
}
