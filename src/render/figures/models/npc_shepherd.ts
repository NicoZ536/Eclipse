/** Wendel, der Hirte: um die sechzig, wettergegerbt und gut gelaunt. Breiter Filzhut, dicke Schaffellweste, langer Stab mit eingerollter Krücke. Neben ihm steht ein Schaf mit eigenem Skelett im selben Netz; es grast, kaut und sieht zu ihm auf. */
import * as THREE from 'three';
import { bipedRig, body, type Rig, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { boot, cloth, fist, hairCap, leather, stone, torso } from '../parts/body';
import { belt, strap } from '../parts/gear';
import { limbPaint, shapeOf, visage, type FaceOpt } from '../parts/face';
import { tufts } from '../parts/pelt';
import { gest, pulse, stay } from './guests_kit';
import { tempered } from '../parts/character';
import type { Builder } from './index';
import { PI, add, armBand, beard, box, hat, hoop, lerp, poised, sleeve, trouser, trunk, wood, wrap } from './npcs_parts';

const raw = { raw: true, noise: 0.2 }, FLEECE = stone('#e6dcc6', '#c8bba2', { raw: true, noise: 0.22, glow: 0.1 }), FLEECED = stone('#cabda6', '#ab9d8a', { raw: true, noise: 0.25 }), FACE_S = stone('#5b4f58', '#443a47', { raw: true, noise: 0.15 });
/** Standplatz und Drehung des Schafs */ const AT: V3 = [0.72, 0, 0.12], YAW = -0.32, BACK = 0.6;

function sheepBones(rig: Rig) {
  const c = Math.cos(YAW), n = Math.sin(YAW), P = (x: number, y: number, z: number): V3 => [AT[0] + x * c + z * n, y, AT[2] - x * n + z * c]; // Schaf-Raum → Modellraum
  const leib = rig.bone('s_leib', 'hips', P(0, BACK - 0.14, 0)), hals = rig.bone('s_hals', 's_leib', P(0, BACK - 0.03, 0.26)), kopf = rig.bone('s_kopf', 's_hals', P(0, BACK + 0.14, 0.42)), ear = [1, -1].map((g) => rig.bone('s_ohr' + (g > 0 ? 'a' : 'b'), 's_kopf', P(g * 0.055, BACK + 0.2, 0.42))), kiefer = rig.bone('s_maul', 's_kopf', P(0, BACK + 0.12, 0.45)), legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([g, f], i) => rig.bone('s_bein' + i, 's_leib', P(g! * 0.11, BACK - 0.24, f! * 0.2))), schw = rig.bone('s_schwanz', 's_leib', P(0, BACK - 0.02, -0.34));
  return { leib, hals, kopf, ear, kiefer, legs, schw };
}
type Sheep = ReturnType<typeof sheepBones>;
function sheep(s: Sculpt) {
  s.at(AT, [0, YAW, 0], 1, () => {
    const o = { skin: 's_leib' } as const, lump = (a: number, i: number) => 0.9 + 0.22 * noise3(Math.cos(a) * 2.2 + 5, i * 0.9, Math.sin(a) * 2.2 + 3);
    s.loft([[-0.36, 0.06, 0.07], [-0.33, 0.15, 0.16], [-0.22, 0.2, 0.21], [-0.05, 0.215, 0.225], [0.12, 0.205, 0.215], [0.25, 0.165, 0.18], [0.31, 0.09, 0.11]].map(([z, x, y], i) => ({ p: [0, BACK - 0.14 + 0.012 * i, z] as V3, r: [x, y] as [number, number], f: (a: number) => lump(a, i) })), FLEECE, { ...o, seg: 13, caps: true, crease: 65 });
    // Locken auf Rücken und Flanken, dicht und ungleich
    for (let i = 0; i < 26; i++) { const t = i / 25, z = lerp(-0.31, 0.27, (i * 0.618) % 1), a = lerp(-1.75, 1.75, t), k = Math.sqrt(Math.max(0.1, 1 - (z / 0.4) ** 2)), r = 0.05 + 0.016 * ((i * 7) % 3); s.ball([Math.sin(a) * 0.2 * k, BACK - 0.12 + Math.cos(a) * 0.205 * k, z], [r, r * 0.8, r], i % 4 ? FLEECE : FLEECED, { ...o, seg: 6, rows: 4, noOcc: i % 2 > 0, hatch: 0.6 }); }
    const q = (n: string): { skin: string; noOcc: true } => ({ skin: n, noOcc: true }); s.loft([{ p: [0, BACK - 0.05, 0.22], r: [0.115, 0.125] }, { p: [0, BACK + 0.04, 0.32], r: [0.098, 0.105] }, { p: [0, BACK + 0.13, 0.39], r: [0.08, 0.085] }], FLEECE, { skin: 's_hals', seg: 9, crease: 65, caps: true });
    // Kopf: dunkel, lange Nase, Wollschopf
    s.loft([{ p: [0, BACK + 0.2, 0.36], r: [0.05, 0.05] }, { p: [0, BACK + 0.185, 0.41], r: [0.066, 0.07] }, { p: [0, BACK + 0.15, 0.49], r: [0.055, 0.058] }, { p: [0, BACK + 0.115, 0.56], r: [0.041, 0.042] }, { p: [0, BACK + 0.095, 0.595], r: [0.032, 0.03] }], FACE_S, { skin: 's_kopf', seg: 9, caps: true, crease: 55 }); s.loft([{ p: [0, BACK + 0.1, 0.45], r: [0.036, 0.022] }, { p: [0, BACK + 0.07, 0.565], r: [0.025, 0.014] }], FACE_S, { ...q('s_maul'), seg: 7, caps: true });
    for (const [x, y, z, r] of [[0, 0.265, 0.385, 0.05], [0.036, 0.25, 0.37, 0.042], [-0.036, 0.252, 0.37, 0.042], [0, 0.25, 0.425, 0.036]] as const) s.ball([x, BACK + y - 0.01, z], [r, r * 0.8, r], FLEECE, { ...q('s_kopf'), seg: 7, rows: 4 });
    for (const g of [1, -1]) { s.ball([g * 0.052, BACK + 0.185, 0.45], [0.012, 0.016, 0.016], { c: '#d9b25e', raw: true, noise: 0, ao: false }, { ...q('s_kopf'), seg: 6, rows: 4, line: false }); s.ball([g * 0.058, BACK + 0.184, 0.456], [0.007, 0.006, 0.01], { c: '#1d1726', noise: 0, ao: false, raw: true }, { ...q('s_kopf'), seg: 5, rows: 3, line: false }); s.horn([[g * 0.055, BACK + 0.205, 0.415], [g * 0.12, BACK + 0.2, 0.405], [g * 0.175, BACK + 0.165, 0.4]], 0.03, FACE_S, { ...q('s_ohr' + (g > 0 ? 'a' : 'b')), seg: 5, steps: 4, flat: 0.45, taper: 2.2 }); }
    for (const [i, g, f] of [[0, 1, 1], [1, -1, 1], [2, 1, -1], [3, -1, -1]] as const) { const x = g * 0.11, z = f * 0.2, top = BACK - 0.2; s.loft([[top, 0.055], [top - 0.1, 0.04], [top - 0.17, 0.028], [0.07, 0.023], [0.05, 0.03], [0.0, 0.032]].map(([y, r]) => ({ p: [x, y!, z + 0.008 * f] as V3, r: r! })), FACE_S, { skin: 's_bein' + i, seg: 6, flat: true, crease: 45, caps: 'end' }); }
    s.ball([0, BACK - 0.08, -0.37], [0.045, 0.075, 0.045], FLEECE, { ...q('s_schwanz'), seg: 6, rows: 4 }); // Halsband mit kleiner Glocke
    s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.104, BACK + 0.045 + Math.cos(a) * 0.075, 0.325 - Math.cos(a) * 0.075]; }), 0.012, leather('#7a5a3c', undefined, raw), { ...q('s_hals'), seg: 4, steps: 10, caps: false }); s.loft([{ p: [0, BACK - 0.05, 0.42], r: 0.012 }, { p: [0, BACK - 0.065, 0.42], r: 0.026 }, { p: [0, BACK - 0.105, 0.42], r: 0.036 }], { c: '#cfa552', c2: '#9a7738', raw: true, noise: 0.12, metal: 0.45 }, { ...q('s_hals'), seg: 7, caps: true, flat: true });
  });
}
/** Leben des Schafs, unabhängig von Wendels Becken: Es steht auf dem Boden, grast in Schüben, kaut, zuckt mit den Ohren; streichelt er es, hebt es den Kopf und drückt sich an ihn */
function sheepLife(b: Sheep) {
  const Q = new THREE.Quaternion(), A = new THREE.Vector3(), yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), YAW), X = new THREE.Vector3(1, 0, 0).applyQuaternion(yaw), Yy = new THREE.Vector3(0, 1, 0), Zz = new THREE.Vector3(0, 0, 1).applyQuaternion(yaw), mem = new WeakMap<object, { g: number; look: number }>(); void A;
  return (c: ExtraCtx) => {
    const S = c.S, t = c.t; let m = mem.get(S); if (!m) mem.set(S, (m = { g: 0, look: 0 })); const pet = c.idle === 0 ? pulse(c.it, 0.3, 4.2) ** 0.4 : 0, call = c.idle === 1 ? pulse(c.it, 0.4, 3.4) ** 0.4 : 0, phase = Math.sin(t * 0.29) + 0.5 * Math.sin(t * 0.47 + 1), want = pet + call > 0.05 ? 0 : phase > 0.25 ? 1 : 0, k = 1 - Math.exp(-2.6 * c.dt); m.g += (want - m.g) * k; m.look += (Math.max(pet, call) - m.look) * k;
    const turn = (i: number, ax: THREE.Vector3, a: number) => { S.q[i]!.multiply(Q.setFromAxisAngle(ax, a)); }, breath = Math.sin(t * 2.3) * 0.004; S.p[b.leib]!.copy(S.rest[b.leib]!); S.p[b.leib]!.y += breath - 0.02 * m.g; S.p[b.leib]!.x -= 0.05 * pet; S.q[b.leib]!.identity(); S.s[b.leib] = 1; turn(b.leib, X, 0.05 * m.g); turn(b.leib, Zz, 0.05 * pet + 0.012 * Math.sin(t * 0.8));
    S.follow(b.hals); turn(b.hals, X, 1.35 * m.g - 0.16 * m.look + 0.05 * Math.sin(t * 1.1) + 0.04 * Math.sin(t * 5.3) * m.g); turn(b.hals, Yy, 0.16 * Math.sin(t * 0.37) * (1 - m.look) - 0.5 * m.look); S.follow(b.kopf); turn(b.kopf, X, 0.28 * m.g - 0.42 * m.look + 0.1); turn(b.kopf, Zz, 0.2 * m.look + 0.05 * Math.sin(t * 0.9)); S.follow(b.kiefer); const chew = 0.5 + 0.5 * Math.sin(t * 7.5); turn(b.kiefer, X, 0.16 * chew); turn(b.kiefer, Yy, 0.12 * Math.sin(t * 3.75));
    b.ear.forEach((e, i) => { S.follow(e); const tw = Math.max(0, Math.sin(t * 1.3 + i * 2.4) - 0.93) * 9; turn(e, Zz, (i ? -1 : 1) * (-0.12 + 0.3 * tw * Math.sin(t * 38) - 0.25 * m.look)); });
    b.legs.forEach((l, i) => { S.p[l]!.copy(S.rest[l]!); S.q[l]!.identity(); S.s[l] = 1; const step = i === 0 ? Math.max(0, Math.sin(t * 0.61)) ** 14 : i === 3 ? Math.max(0, Math.sin(t * 0.53 + 2)) ** 14 : 0; turn(l, X, -0.4 * step); }); S.follow(b.schw); turn(b.schw, Zz, 0.35 * Math.sin(t * 13) * (Math.sin(t * 0.7) > 0.72 ? 1 : 0.05) + 0.2 * pet * Math.sin(t * 15));
  };
}

const wendel: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.212, hipW: 0.108, spine: 0.14, chest: 0.18, neckH: 0.225, neck: 0.075, head: 0.25, armU: 0.3, armL: 0.28, legU: 0.42, legL: 0.41 })), H = rig.body.hipH, c = rig.at('head'), h = rig.body.head, sh = rig.at('armL')[1], flock = sheepBones(rig);
  const s = new Sculpt(rig, detail), form = { chest: 1.04, waist: 1.12, hip: 1.1, depth: 1.06, belly: 0.5 }, core = trunk(s, form), mid: V3 = [0, H + 0.2, 0], T = ['hips', 'spine', 'chest'];
  const FACE: FaceOpt = { tone: '#c08e6d', deep: '#7f5a49', warm: '#cf8f70', iris: '#4f6a4a', jaw: 1.08, cheek: 1.45, age: 0.85, nose: [1.35, 1.35, 0.35], brow: cloth('#cfc8bb'), browW: 1.6, browTilt: -0.35, smile: 1.25, lids: 0.4, lips: '#a5705c', lit: 1.4 };
  const hair = cloth('#cdc6b8', '#a29b90', { noise: 0.25 }), shirt = cloth('#7f9079', '#627361', { noise: 0.25 }), pants = cloth('#86705a', '#66543f', { noise: 0.25 }), hide = leather('#6e5138', '#523b29'), felt = cloth('#8c7a54', '#6b5c40', { noise: 0.3 }), wrapC = cloth('#d3c4a2', '#ab9c7d', { noise: 0.25 });
  torso(s, shirt, form); s.both(() => { trouser(s, pants, { r: 1.12, baggy: 0.14, to: 0.68 }); boot(s, hide, { size: 1.14, shaft: 0.3, sole: leather('#30261f') }); const l = rig.at('shinL'); s.loft([[-0.02, 0.066], [-0.12, 0.071], [-0.26, 0.062]].map(([y, r]) => ({ p: [l[0], l[1] + y!, -0.008] as V3, r: r! })), wrapC, { skin: 'shinL', seg: 9, flat: true, crease: 50 }); for (const y of [-0.06, -0.14, -0.22]) hoop(s, [l[0], l[1] + y, -0.008], [0.072, 0.074], 0.008, hide, 'shinL', { rot: [PI / 2 + 0.16, 0, 0], n: 9 }); sleeve(s, shirt, { r0: 0.08, r1: 0.062, puff: 0.16, to: 0.62 }); armBand(s, shirt, 0.62, 0.066, 0.026); });
  // Unterarme und Hände nach den Ärmeln
  s.both((g) => { s.at(rig.at('foreL'), [0, 0, 0.32], 1, () => { const L = rig.body.armL; s.loft([[-0.02, 0.045], [-L * 0.35, 0.048], [-L * 0.8, 0.034], [-L, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), limbPaint(FACE), { skin: ['foreL', 'handL'], seg: 8, crease: 58 }); }); fist(s, limbPaint(FACE), { size: 1.16, open: g > 0 ? 1 : 0 }); });
  // Schaffellweste: vorn offen, Zotteln in drei Reihen, dicker Kragen
  const vf = wrap(s, FLEECE, core, { t0: -0.2, t1: 1.06, az: [0.34, 2 * PI - 0.34], grow: 0.04, flare: 0.035, nu: 18, nv: 7, edge: hide, edgeW: 0.03, folds: 0.5, foldN: 7, hatch: 0.5, skin: ['chest', 'spine', 'hips'] }); tufts(s, { fn: vf, skin: ['chest', 'spine', 'hips'] }, [FLEECE, FLEECED], { rows: 6, cols: 17, len: 0.13, lift: 0.03, v0: 0.12, v1: 0.9, w: 0.75, side: -1 });
  for (let i = 0; i < 15; i++) { const a = lerp(0.42, 2 * PI - 0.42, i / 14), n = rig.at('neck'), r = 0.125 + 0.012 * Math.sin(i * 2.7); s.ball([Math.sin(a) * r * 1.15, n[1] - 0.045 + 0.02 * (1 - Math.cos(a)) * 0.5, n[2] + Math.cos(a) * r], [0.045, 0.04, 0.045], i % 3 ? FLEECE : FLEECED, { skin: 'chest', seg: 7, rows: 4, noOcc: i % 2 > 0, hatch: 0.6 }); }
  s.both(() => { for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5, p = rig.at('armL'); s.ball([p[0] + 0.012 + Math.cos(a) * 0.066, p[1] - 0.02 - 0.03 * Math.abs(Math.sin(a)), Math.sin(a) * 0.078], [0.042, 0.04, 0.04], i % 3 ? FLEECE : FLEECED, { skin: ['shL', 'armL'], seg: 6, rows: 4, noOcc: true, hatch: 0.6 }); } });
  belt(s, hide, { y: H + 0.07, r: [0.176, 0.162], h: 0.026 }); for (const t of [0.72, 0.42]) { s.tube([core(0.36, t, 0.06), core(0, t - 0.02, 0.055), core(-0.36, t, 0.06)], 0.009, hide, { skin: T, seg: 4, steps: 4, noOcc: true }); s.loft([-0.028, 0.028].map((x) => ({ p: add(core(0, t - 0.02, 0.07), [x, 0, 0]), r: 0.012 })), wood(), { skin: T, seg: 6, caps: true, noOcc: true }); } // Knebel
  // Hirtentasche rechts, Flöte steckt darin; Riemen quer
  strap(s, hide, [0.17, sh + 0.05, 0.05], [-0.2, H + 0.06, 0.14], { w: 0.022, bulge: 0.13 });
  s.keep(() => { s.at([-0.25, H - 0.08, 0.06], [0, -0.9, 0.06], 1, () => { box(s, [0, 0, 0], [0.095, 0.085, 0.04], leather('#8a6a48', '#6d5237'), 'hips', { taper: 0.9, occ: true, hatch: 0.4 }); s.cloth((u, v) => [(u - 0.5) * 0.2, 0.09 - 0.095 * v, 0.043 + 0.012 * Math.sin(v * 3)], hide, { skin: 'hips', nu: 4, nv: 3, from: [0, 0, -0.2], thick: 0.01 }); s.tube([[0.04, 0.02, -0.01], [0.075, 0.2, -0.02]], 0.014, wood('#b08a5a', '#8c6b45'), { skin: 'hips', seg: 6, steps: 1, noOcc: true }); }); });
  // Kopf: Lachfalten, kurzer grauer Bart, breiter Hut mit Feldblume
  visage(s, FACE); hairCap(s, hair, { r: 1.08, front: -0.08, back: 1.0 }); beard(s, hair, shapeOf(FACE), { len: h * 0.42, n: 8, rows: 3, w: 0.8, r: 0.03, wide: 1.5, moustache: 1.15 });
  hat(s, felt, { r: h * 0.47, y: 0.8, rot: [-0.13, 0.05, 0.09], brim: (a) => [h * (1.14 + 0.07 * Math.sin(a * 2 + 0.6)), -0.028 + 0.04 * Math.abs(Math.sin(a)) - 0.016 * Math.cos(a) + 0.012 * Math.sin(a * 3)], crown: [{ p: [0, -0.02, 0], r: [h * 0.45, h * 0.48] }, { p: [0, 0.05, 0], r: [h * 0.44, h * 0.47] }, { p: [0.005, 0.12, -0.005], r: [h * 0.37, h * 0.41] }, { p: [0.01, 0.15, -0.01], r: [h * 0.22, h * 0.27] }, { p: [0.01, 0.138, -0.01], r: 0.01 }], band: hide, bandY: [0.022, 0.018, h * 0.47], edge: hide });
  s.at([c[0] - h * 0.44, c[1] + h * 0.98, c[2] + h * 0.12], [0.2, -1.2, 0.3], 1, () => { const o = { skin: 'head', noOcc: true } as const; for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; s.ball([Math.sin(a) * 0.024, Math.cos(a) * 0.024, 0], [0.015, 0.015, 0.007], { c: '#f0e6cb', raw: true, noise: 0.05, ao: false }, { ...o, seg: 5, rows: 3, line: false }); } s.ball([0, 0, 0.006], [0.013, 0.013, 0.008], { c: '#d9a93f', raw: true, noise: 0, ao: false }, { ...o, seg: 6, rows: 3 }); s.horn([[0, -0.01, -0.006], [0.02, -0.06, -0.01], [0.05, -0.08, -0.02]], 0.01, cloth('#6f8a57'), { ...o, seg: 4, steps: 3 }); });
  // Hirtenstab: höher als er selbst, die Krücke rollt sich ein
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const, w = wood('#a07a4e', '#7d5d3b'), top = 0.72, R = 0.12; s.tube([[0.01, -0.98, 0], [-0.008, -0.4, 0.006], [0.008, 0.1, -0.004], [0, top - 0.06, 0], [0, top + 0.02, 0.0], ...[0.4, 1.0, 1.6, 2.2, 2.8, 3.5, 4.2].map((a): V3 => { const r = R * (1 - a * 0.06); return [0.0, top + 0.03 + Math.sin(a) * r * 1.15, R - Math.cos(a) * r]; })], (t) => 0.029 - 0.006 * t ** 3 + 0.003 * Math.sin(t * 26), w, { ...o, seg: 7, steps: 24, hatch: 0 }); for (const y of [-0.05, 0.02, 0.09]) s.loft([-0.018, 0.018].map((d) => ({ p: [0, y + d, 0] as V3, r: 0.029 })), hide, { ...o, seg: 7, crease: 30 }); s.loft([-0.985, -0.9].map((y, i) => ({ p: [0.01, y, 0] as V3, r: 0.022 + 0.005 * i })), { c: '#7a7d86', raw: true, metal: 0.4 } as Paint, { ...o, seg: 7, caps: true }); s.tube([[0.0, 0.62, 0.03], [0.03, 0.52, 0.05], [0.02, 0.44, 0.03]], 0.013, wrapC, { ...o, seg: 4, steps: 3, flat: 0.4 }); });
  s.keep(() => {
    sheep(s);
  });
  const alive = sheepLife(flock);
  return { key: 'npc_guest_shepherd', geometry: s.finish(), rig, style: 'staff', height: 1.8, bound: 2.1, tip: [0, 0, 0.8], gait: { sway: 1.1, bob: 0.9, swing: 0.3, swingR: 0.05 }, opts: { handL: 'up', wide: 0.03, toeOut: 0.3 }, extra: alive,
    rest: [
      gest(4.4, { u: 0.5, hip: [0.05, -0.08, 0.02], spine: [0.16, 0.12, -0.08], L: [0.5, -0.62, 0.42], head: [0.2, 0.5, -0.1] }, { u: 0.9, L: [0.62, -0.6, 0.42] }, { u: 1.3, L: [0.48, -0.6, 0.5], head: [0.24, 0.56, -0.06] }, { u: 1.7, L: [0.62, -0.6, 0.42] }, { u: 2.1, L: [0.48, -0.6, 0.5] }, { u: 2.5, L: [0.62, -0.6, 0.42], head: [0.2, 0.5, -0.12] }, { u: 3.1, L: [0.48, -0.6, 0.48], spine: [0.16, 0.12, -0.08], hip: [0.05, -0.08, 0.02] }), // krault das Schaf
      gest(3.6, { u: 0.5, L: [0.0, 0.26, 0.42], dL: [-0.6, 0.7, 0], head: [-0.16, -0.5, 0] }, ...stay({ u: 0.9, L: [0.02, 0.3, 0.42], dL: [-0.6, 0.7, 0], head: [-0.2, -0.6, 0.04], chest: [-0.05, -0.16, 0], fR: [-0.02, 0, -0.04, 0.2] }, 2.6, { head: [-0.2, -0.25, 0], chest: [-0.05, -0.02, 0] })), // hält sich die Hand über die Augen und sucht den Hügel ab
      gest(3.8, ...stay({ u: 0.7, R: [-0.12, -0.12, 0.58], dR: [0.05, 1, 0.02], L: [0.12, -0.02, 0.6], dL: [-0.6, 0.5, 0.4], hip: [0.02, -0.06, 0.06], hipR: [0.08, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0.05, 0.1] }, 2.9, { head: [-0.24, -0.08, -0.06], hip: [-0.02, -0.06, 0.06] })), // stützt sich mit beiden Händen auf den Stab
    ],
    ...poised({ hip: [-0.02, -0.03, 0], hipR: [0, 0.04, 0.02], spine: [0.03, 0, -0.02], chest: [0.01, 0.03, 0.01], head: [-0.04, 0.06, 0.05], R: [-0.34, -0.26, 0.54], dR: [-0.04, 1, 0.05], L: [0.36, -0.68, 0.3], dL: [0.2, 0.1, 1], fR: [-0.02, 0, -0.04], fL: [0.03, 0, 0.06] }, { L: [0.34, -0.22, 0.62], dL: [0.2, 0.5, 0.8], head: [-0.08, 0, -0.03], chest: [-0.02, 0.08, 0] }, 3.2, { L: [0.5, -0.14, 0.52], head: [0.03, 0.02, 0.08] }) };
};
export const SHEPHERD: Record<string, Builder> = { npc_guest_shepherd: tempered(wendel, { seed: 15.2, lean: 0.04, smile: 0.35, beam: 0.85, lids: 0.1, brows: 0.15, gaze: 0.9 }) };
