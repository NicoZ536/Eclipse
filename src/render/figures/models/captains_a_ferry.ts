/** Imke, die Flößerin: breit wie eine Tür, barfuß, die Arme bloß und wettergegerbt. Über den Schultern liegt ein Umhang aus Tang mit Schwimmblasen, rechts sitzt eine große Muschelschale. Rechts führt sie die lange Stakstange mit Haken, links am Seil hängt der Anker: das Glied der Kette mit angeschmiedeten Armen. In der zweiten Phase wirft sie den Tang ab; darunter trägt sie das alte Rückenblech, an dem Seepocken wachsen. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, cloth, fist, hairCap, leg, lock, stone } from '../parts/body';
import { limbPaint, visage, type FaceOpt } from '../parts/face';
import { chainSkin } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, tuck, type Fn } from './bosses_b_parts';
import { scallop } from './enemies_b_bits';
import { kerchief } from './guests_kit';
import { braid, trouser } from './npcs_parts';
import { Strand, coil, cord, drawTrunk, hanging, ring, trunkOf, type Row } from './wardens_b_kit';
import { BLACK, BLACKL, HIDE, HIDED, IRON, LINEN, OLDGOLD, ROPE, STEEL, WOOD, bracer, raw, scratched, shed, sunLink } from './captains_a_kit';
import { FERRY_CLIPS, FERRY_MOVES, anchorOut, whirl } from './captains_a_ferry_clips';

const KELP = cloth('#75803f', '#4d5a30', { ...raw, noise: 0.4 }), KELPL = cloth('#a7a352', '#6f7a3c', { ...raw, noise: 0.35 }), KELPD = cloth('#4b5634', '#36422c', { ...raw, noise: 0.4 }), FLOAT: Paint = { c: '#c9b65c', c2: '#8f8a42', raw: true, noise: 0.15, stipple: true }, SHIRT = cloth('#5d7f8a', '#466470', raw), PANTS = cloth('#6b5d52', '#4c423c', raw), SCARF = cloth('#3f4f72', '#2f3c5a', raw), SHELL = stone('#e6d3bd', '#c69a86', { raw: true, noise: 0.1 }), HAIR = cloth('#c9b893', '#a08f6c', { raw: true, noise: 0.14 }), BARN = stone('#d9d5c4', '#aaa892', { raw: true, noise: 0.2 });
const FACE: FaceOpt = { tone: '#b87f62', deep: '#744538', warm: '#c46a55', iris: '#4f8a8a', nose: [1.15, 1.35, 0.7], brow: HAIR, browW: 1.5, browTilt: 0.7, lids: 0.5, age: 0.8, jaw: 1.5, cheek: 1.6, long: 1, smile: 0.25, lips: '#9a5648', lit: 1.42 }, SKIN = limbPaint(FACE);
/** Stakstange: Fuß und Spitze */ const FOOT = -1.12, TIP = 1.86, /** Seil zum Anker */ LINE = 9;

export function ferrywoman(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.44, legL: 0.43, ankle: 0.09, foot: 0.22, hipW: 0.16, spine: 0.2, chest: 0.27, shW: 0.36, shH: 0.22, neckH: 0.25, neck: 0.07, armU: 0.41, armL: 0.4, head: 0.29 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.07;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0], sk: Skin = ['chest', 'spine', 'hips'];
  // Tang: fünf Stränge an einem Knochen, der in der zweiten Phase fortfliegt
  const pf = rig.bone('x_tang', 'chest', [0, sh, -0.15]), N = 6, cols = Array.from({ length: N }, (_, i) => { const a = lerp(1.35, 2 * PI - 1.35, i / (N - 1)), x = Math.sin(a), z = Math.cos(a), pts: V3[] = [0, 1, 2, 3].map((k) => { const v = k / 3, r = lerp(1, 1.42, v ** 0.8); return [x * 0.42 * r, sh + 0.02 - v * 1.02, z * 0.3 * r - 0.04]; }); rig.chain('tang' + i, 'x_tang', pts, { stiff: 0.05, gravity: 9, drag: 3.4, pad: 0.07, radial: [x, 0, z], ...(i ? { side: 'tang' + (i - 1) } : {}) }); return 'tang' + i; });
  const ZP = (m: number): V3[] => [[m * 0.1, hd[1] + 0.06, -0.06], [m * 0.17, hd[1] - 0.12, 0.02], [m * 0.19, hd[1] - 0.34, 0.16], [m * 0.17, hd[1] - 0.58, 0.24]]; for (const [m, n] of [[1, 'zopfa'], [-1, 'zopfb']] as const) rig.chain(n, 'head', ZP(m), { stiff: 0.05, gravity: 9, drag: 3, pad: 0.09, radial: [m * 0.4, 0, 1] });
  const WL = rig.at('wpnL'), anker = rig.bone('x_anker', 'chest', WL), bund = rig.bone('x_bund', 'wpnL', WL), LG = 0.12, L0: V3 = [0, 1.2, 0.8], seil = Array.from({ length: LINE }, (_, i) => rig.bone('x_seil' + i, 'chest', [L0[0], L0[1], L0[2] + i * LG]));
  const s = new Sculpt(rig, detail);

  // ---- Leib: Kreuz wie ein Ruderer, ärmelloses Hemd, breiter Gurt
  const T: Row[] = [[-0.26, 0.21, 0.17, 0.2], [-0.06, 0.255, 0.2, 0.23], [0.18, 0.225, 0.19, 0.19], [0.42, 0.25, 0.225, 0.2], [0.68, 0.33, 0.265, 0.235], [0.86, 0.355, 0.21, 0.23], [1.0, 0.27, 0.145, 0.18], [1.1, 0.14, 0.12, 0.13]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, SHIRT, 0.2);
  s.cloth((u, v) => { const a = lerp(-0.42, 0.42, u) * (1 - v * 0.75); return trunk(a, 1.0 - 0.34 * v, 0.014); }, SKIN, { skin: ['chest'], nu: 6, nv: 3, from: mid, thick: 0.004, noOcc: true, line: false }); s.tube([-1, -0.5, 0, 0.5, 1].map((x): V3 => { const q = trunk(x * 0.45 * (1 - 0.8 * (1 - Math.abs(x))), 1.0 - 0.36 * (1 - Math.abs(x)), 0.025); return q; }), 0.02, LINEN, { skin: 'chest', seg: 5, steps: 8, noOcc: true });
  ring(s, [0, Y(0.08), 0], [[-0.09, 0.235], [-0.08, 0.27], [0.08, 0.262], [0.09, 0.225]], HIDE, ['hips', 'spine'], { seg: 18, k: 0.86 }); s.plate((u, v) => [(u - 0.5) * 0.18, Y(0.08) + (0.5 - v) * 0.17, 0.236], BLACK, { skin: ['hips', 'spine'], trimPaint: BLACKL, nu: 3, nv: 3, trim: 0.16, from: [0, H, 0], thick: 0.024, crease: 20 });
  // Seil quer um den Leib, dreifach
  for (let i = 0; i < 3; i++) s.tube(Array.from({ length: 17 }, (_, j): V3 => { const a = (j / 16) * 2 * PI, sa = Math.sin(a), q = trunk(a, 0.52 + 0.44 * sa * -1 + (i - 1) * 0.055, 0.05 + 0.01 * (i % 2)); return [q[0], Math.min(q[1], sh + 0.1), q[2]]; }), (t) => 0.03 * (1 + 0.1 * Math.sin(t * 74)), ROPE, { skin: sk, seg: 6, steps: 28, caps: false, hatch: 0.9, crease: 60 });
  // Rückenblech mit Seepocken, vom Tang verdeckt
  { const f: Fn = (u, v) => trunk(PI + lerp(-1.15, 1.15, u), lerp(1.0, 0.24, v), 0.07); s.plate(f, BLACK, { skin: sk, trimPaint: BLACKL, nu: 6, nv: 4, trim: 0.08, from: mid, thick: 0.032, crease: 18, studs: 6 }); scratched(s, f, [0.56, 0.36], [0.17, 0.23], sk, mid, 0.046); for (let i = 0; i < 12; i++) { const u = 0.06 + 0.32 * hash(i * 3), v = 0.42 + 0.5 * hash(i * 5 + 1), q = f(u, v), r = 0.028 + 0.026 * hash(i * 7), n: V3 = [q[0], 0, q[2]], l = Math.hypot(n[0], n[2]); s.loft([[0, 1], [0.6, 0.86], [1.3, 0.5], [1.32, 0.3]].map(([d, k]) => ({ p: [q[0] + (n[0] / l) * (0.03 + d! * r), q[1], q[2] + (n[2] / l) * (0.03 + d! * r)] as V3, r: r * k! })), BARN, { skin: sk, seg: 6, caps: 'end', crease: 25, noOcc: true }); } }

  // ---- Beine: aufgekrempelte Hose, bloße Waden und Füße
  s.both((sd) => { leg(s, SKIN, { r: 1.32, muscle: 1.15, from: 0.4 }); trouser(s, PANTS, { r: 1.32, baggy: 0.12, to: 0.62 }); const a = rig.at('shinL'); ring(s, [a[0], a[1] - 0.09, -0.008], [[-0.06, 0.09], [-0.05, 0.118], [0.03, 0.124], [0.045, 0.1]], cloth('#8a7a69', undefined, raw), 'shinL', { seg: 9, k: 1.06 }); boot(s, SKIN, { size: 1.6, shaft: 0.1 }); for (const y of sd > 0 ? [0.12, 0.15, 0.18, 0.21, 0.24] : [0.12, 0.15]) s.tube(Array.from({ length: 9 }, (_, i): V3 => { const b = (i / 8) * 2 * PI; return [a[0] + Math.sin(b) * 0.066, y + 0.012 * Math.sin(b), Math.cos(b) * 0.072]; }), 0.014, ROPE, { skin: 'shinL', seg: 4, steps: 9, caps: false, noOcc: true }); });

  // ---- Arme: bloß, kräftig; rechts die Muschel, links Reste der Armschiene
  s.both(() => { arm(s, SKIN, { r: 1.72, muscle: 1.25 }); fist(s, HIDED, { size: 1.85 }); }); bracer(s, { k: 1.42 }); s.right(() => { for (const t of [0.62, 0.72, 0.82]) s.at(rig.at('foreL'), [0, 0, 0.32], 1, () => ring(s, [0, -t * 0.4, 0], [[-0.018, 0.07], [-0.012, 0.088], [0.012, 0.088], [0.018, 0.07]], ROPE, 'foreL', { seg: 8 })); });
  s.right(() => s.at([rig.at('armL')[0] + 0.02, sh + 0.06, 0], [0.0, PI / 2, 0.42], 1, () => s.at([0, -0.02, 0.1], [-0.75, 0, 0], 1, () => scallop(s, SHELL, stone('#c08f7c', undefined, raw), (() => ['armL', 0.3, 'shL', 0.7]) as Skin, { r: 0.34, span: 2.5, ribs: 9, depth: 0.12, nu: 18, nv: 5, inner: true }))));

  // ---- Kopf: breites Gesicht, Kopftuch, zwei dicke Zöpfe über der Brust
  visage(s, FACE); hairCap(s, HAIR, { r: 1.09 }); kerchief(s, SCARF, LINEN); for (const [m, n] of [[1, 'zopfa'], [-1, 'zopfb']] as const) braid(s, HAIR, ZP(m), 0.062, ['head', n + '0', n + '1', n + '2'], { n: 9, tie: SCARF, tail: 0.1 });
  for (const m of [1, -1]) ring(s, [m * h * 0.41, hd[1] + h * 0.26, hd[2] - 0.01], [[-0.02, 0.02], [0, 0.034], [0.02, 0.02]], OLDGOLD, 'head', { seg: 6 });

  // ---- Tang: untere Lage lange Blätter an den Strängen, darüber ein dichter Kragen
  s.keep(() => {
    const ck = chainSkin(rig, cols, false, 0.02) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], sheet: Fn = (u, v) => { const a = lerp(1.35, 2 * PI - 1.35, u), r = lerp(1, 1.42, v ** 0.8) * (1 + 0.05 * Math.sin(a * 9) * v); return [Math.sin(a) * 0.42 * r, sh + 0.02 - v * 1.02, Math.cos(a) * 0.3 * r - 0.04]; };
    s.cloth(sheet, KELPD, { skin: ck, nu: 16, nv: 6, from: [0, sh - 0.5, 0], thick: 0.02, wear: 0.4, crease: 70, hatch: 0.05, shade: (u) => 0.9 + 0.2 * Math.sin(u * 60) });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11 - row; i++) { const u = (i + 0.5 + (row % 2) * 0.3) / (11 - row * 0.6), v0 = row * 0.2, l = [0.72, 0.62, 0.46][row]! * (0.8 + 0.4 * hash(i + row * 9)), p = [KELP, KELPL, KELPD][(i * 2 + row) % 3]!, f = (t: number, o: number): V3 => { const q = sheet(Math.min(1, Math.max(0, u + 0.025 * Math.sin(t * 7 + i))), v0 + l * t), g = 1 + (0.06 + o * Math.sin(t * PI)) * (1 - row * 0.1); return [q[0] * g, q[1], q[2] * g - 0.012]; };
      s.loft([0, 0.12, 0.34, 0.6, 0.82, 1].map((t, j) => ({ p: f(t, 0.09), r: [[0.02, 0.05, 0.066, 0.058, 0.04, 0.006][j]! * (1 + 0.15 * Math.sin(j * 2.4 + i)), 0.014] as [number, number], v: t })), p, { skin: (_x, _y, _z, _u, v) => ck(0, 0, 0, Math.min(1, Math.max(0, u)), Math.min(1, v0 + l * v)), seg: 6, crease: 60, caps: true, noOcc: true, hatch: 0.05 });
      if ((i + row) % 3 === 0) { const q = f(0.42, 0.2); s.ball(q, [0.045, 0.055, 0.045], FLOAT, { skin: () => ck(0, 0, 0, u, v0 + l * 0.42), seg: 7, rows: 5, noOcc: true }); } }
    for (let row = 1; row >= 0; row--) for (let i = 0; i < 15; i++) { const a = lerp(0.75, 2 * PI - 0.75, (i + row * 0.5) / 14.5), x = Math.sin(a), z = Math.cos(a), l = 0.3 + 0.1 * hash(i * 3 + row), p = [KELPL, KELP, KELPD][(i + row) % 3]!, r0 = 0.16, at = (d: number, y: number): V3 => [x * (r0 * 1.25 + d * 1.15), sh + 0.13 + y - row * 0.04, z * (r0 + d * 0.8) - 0.03]; s.loft([[0, 0.02, 0.03], [0.09, 0.05, 0.055], [0.2, 0.03, 0.066], [l, -0.1, 0.052], [l + 0.12, -0.27, 0.01]].map(([d, y, w], j) => ({ p: at(d!, y!), r: [w!, 0.016] as [number, number], v: j / 4 })), p, { skin: 'x_tang', seg: 6, caps: true, crease: 60, noOcc: true, hatch: 0.05 }); }
    for (const a of [1.0, 1.9, 3.0, 4.2, 5.2]) s.ball([Math.sin(a) * 0.36, sh + 0.14, Math.cos(a) * 0.27 - 0.03], [0.05, 0.055, 0.05], FLOAT, { skin: 'x_tang', seg: 7, rows: 5, noOcc: true });
  });

  // ---- Stakstange: langer Schaft, Eisenschuh, Spitze mit Bootshaken
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, FOOT, 0], [0.01, -0.3, 0.004], [-0.008, 0.7, 0], [0, 1.56, 0]], (t) => 0.043 * (1 - 0.16 * t) * (1 + 0.05 * Math.sin(t * 25)), WOOD, { ...o, seg: 7, steps: 12, hatch: 0 }); for (const [a, b, r, p] of [[FOOT, FOOT + 0.14, 0.055, IRON], [-0.15, 0.15, 0.053, ROPE], [-0.64, -0.46, 0.053, ROPE], [1.4, 1.58, 0.054, IRON]] as const) s.loft([[a - 0.01, r * 0.75], [a, r], [b, r], [b + 0.01, r * 0.75]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), p, { ...o, seg: 7, crease: 30, caps: true, hatch: 1.3 });
    s.loft([[1.56, 0.042], [1.64, 0.052], [TIP, 0.004]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.8] as [number, number] })), STEEL, { ...o, seg: 5, caps: true, crease: 15 }); s.horn([[0.03, 1.54, 0], [0.16, 1.58, 0], [0.23, 1.48, 0], [0.2, 1.34, 0], [0.14, 1.3, 0]], 0.042, STEEL, { ...o, seg: 5, steps: 8, taper: 2.2, crease: 20 }); for (let i = 0; i < 3; i++) lock(s, KELP, [[0, 1.42, 0.03], [0.05 * i - 0.05, 1.3, 0.1], [0.06 * i - 0.05, 1.05 - i * 0.05, 0.1]], 0.035, { skin: k, steps: 4, flat: 0.3 }); });
  // ---- Anker: das Glied als Schaft, zwei geschmiedete Arme mit Flunken, Querstock
  s.keep(() => {
    s.at(WL, [0, 0, 0], 1, () => { const o = { skin: 'x_anker', noOcc: true } as const; s.at([0, -0.32, 0], [0, 0, 0], 1, () => sunLink(s, 0.115, 0.29, 0.044, 'x_anker')); s.tube([[0, -0.55, 0], [0, -0.78, 0]], 0.045, IRON, { ...o, seg: 6, steps: 1, crease: 25 }); s.tube([[-0.33, -0.56, 0], [-0.22, -0.74, 0], [0, -0.83, 0], [0.22, -0.74, 0], [0.33, -0.56, 0]], (t) => 0.052 - 0.045 * Math.abs(t - 0.5), IRON, { ...o, seg: 6, steps: 12, crease: 25 }); for (const m of [1, -1]) s.loft([[-0.12, 0.004], [-0.05, 0.075], [0.04, 0.05], [0.1, 0.004]].map(([d, w]) => ({ p: [m * (0.3 + d! * 0.36), -0.6 + d! * 0.92, 0] as V3, r: [0.022, w!] as [number, number] })), STEEL, { ...o, seg: 6, caps: true, crease: 20 }); s.tube([[0, -0.6, -0.22], [0, -0.6, 0.22]], 0.03, BLACKL, { ...o, seg: 5, steps: 1, crease: 25 }); for (let i = 0; i < 3; i++) lock(s, i % 2 ? KELP : KELPL, [[m0(i), -0.72, 0.03], [m0(i) * 1.2, -0.86, 0.06], [m0(i) * 1.1, -1.02, 0.03]], 0.034, { skin: 'x_anker', steps: 4, flat: 0.3 }); });
    s.at([WL[0], WL[1] - 0.13, WL[2]], [0, 0.4, 0], 1, () => coil(s, [0.11, 0.15], 0.021, 4, ROPE, 'x_bund', { depth: 0.12, loose: 0.08 })); cord(s, seil.map((_, i) => 'x_seil' + i), L0, LG, 0.021, ROPE);
  });
  function m0(i: number) { return (i - 1) * 0.16; }

  const hang = hanging(44, 3.2), hangB = hanging(60, 4), line = new Strand(seil, LG, 0.03), a = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Quaternion(), hip = new THREE.Vector3(), P = line.P;
  const extra = (c: ExtraCtx) => {
    const S = c.S, t = c.act === 'phase' ? c.at : c.pt, two = Math.min(1, Math.max(0, c.P[C.two]!)); shed(S, pf, B.chest, c.phase, t, 1.0, [0.5, 1.1, -1.6], 3);
    a.copy(S.p[B.wpnL]!); hangB(c, bund, a, 0.3); // Greift sie die Stange mit beiden Händen, hängt der Anker am Gurt
    hip.set(0.27, 0.02, 0.12).applyQuaternion(S.q[0]!).add(S.p[0]!); a.lerp(hip, two * two * (3 - 2 * two)); if (two > 0.6) tuck(S, bund, B.wpnL);
    const w = whirl(c.act, c.u), out = anchorOut(c.act, c.u); if (out > 0.001) { const d = out * 6.2; S.p[anker]!.set(a.x * (1 - 0.7 * out), lerp(a.y, 0.5, Math.min(1, out * 1.5)), a.z + d); S.q[anker]!.setFromAxisAngle(hip.set(1, 0, 0), -PI / 2 - out * 1.2); if (out > 0.6) tuck(S, anker, B.wpnL); else S.s[anker] = 1; P[3]!.set(a.x * 0.3, lerp(a.y, 0.4, out), a.z + Math.min(d, 3.4)); }
    else if (w > 0.01) { const f = c.at * 11, r = 0.6 * w; z.set(Math.sin(f) * r, 0.22 * w - 0.1, Math.cos(f) * r); S.p[anker]!.copy(a).addScaledVector(z, 0.7); z.normalize(); S.q[anker]!.setFromUnitVectors(hip.set(0, -1, 0), z); S.s[anker] = 1; P[3]!.copy(S.p[anker]!); }
    else { hang(c, anker, a, -0.35); P[3]!.copy(a); P[3]!.y -= 0.02; if (S.p[anker]!.y < 0.95) { const k = Math.min(1, (0.95 - S.p[anker]!.y) / 0.8); S.p[anker]!.y = Math.max(0.05, S.p[anker]!.y); S.q[anker]!.multiply(q.setFromAxisAngle(z.set(1, 0, 0), -1.5 * k)); } }
    P[0]!.copy(S.p[B.wpnL]!); const d = P[0]!.distanceTo(P[3]!), sag = out > 0 ? 0.05 : Math.max(0.03, 0.34 - 0.4 * d); P[1]!.copy(P[0]!).lerp(P[3]!, 0.33); P[1]!.y -= sag; P[2]!.copy(P[0]!).lerp(P[3]!, 0.7); P[2]!.y -= sag; line.lay(S, true);
  };
  // Ruhe: steht wie auf schwankendem Floß; lässt den Anker pendeln oder wringt sich die Zöpfe aus
  const life = (c: ExtraCtx) => { if (c.clip) return; const p = c.P, t = c.t, w = Math.min(1, c.speed * 3), r = Math.sin(t * 1.05) * (1 - w), b = Math.sin(t * 1.6); p[C.hip]! += 0.045 * r; p[C.hipR + 2]! += 0.05 * r; p[C.chest + 2]! -= 0.06 * r; p[C.head + 2]! -= 0.03 * r; p[C.chest]! -= 0.03 * b; p[C.R + 1]! += 0.02 * r; p[C.spine]! += 0.06 * w; const g = gesture(c, 5.2, 2.1), k = g.k; if (!k) return;
    if (g.n % 2) { p[C.L]! += 0.12 * k; p[C.L + 1]! += (0.1 + 0.06 * Math.sin(g.u * 14)) * k; p[C.L + 2]! += 0.16 * Math.sin(g.u * 9) * k; p[C.head]! += 0.14 * k; p[C.head + 1]! += 0.3 * k; } else { p[C.head + 1]! += 0.75 * Math.sin(g.u * PI * 2) * k; p[C.head]! -= 0.1 * k; p[C.hip + 1]! -= 0.04 * k; } };
  gripHand(s, 'R', { c: '#cfa988', stipple: true, noise: 0.05 }, 1.27); gripHand(s, 'L', { c: '#cfa988', stipple: true, noise: 0.05 }, 1.27); // Töne der Modelldatei
  return {
    key: 'cap_ferryman', geometry: s.finish(), rig, style: 'staff', height: 2.15, size: 1.1, bound: 3.4, tip: [0, 0, TIP], extra, life, clips: FERRY_CLIPS, moves: FERRY_MOVES, dissolve: '#ffd58a', wind: 0.9, opts: { grip2: -0.55, wide: 0.08, toeOut: 0.26 },
    stance: { hip: [0, -0.12, 0], hipR: [0.06, -0.22, 0], spine: [0.1, 0.05, 0], chest: [0.06, 0.08, 0], head: [-0.16, 0.1, 0], R: [-0.62, -0.32, 0.38], dR: [-0.1, 0.9, 0.36], L: [0.5, -0.42, 0.44], dL: [0.1, 0.1, 1], fR: [-0.07, 0, -0.18], fL: [0.07, 0, 0.18] },
    gait: { swing: 0.1, swingR: 0.05, stride: 1, sway: 1.5, bob: 1 },
  };
}
