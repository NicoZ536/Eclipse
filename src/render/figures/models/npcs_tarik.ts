/** Tarik, der Lampenmacher: schlaksiger junger Mann aus der Wüste, hochgekrempelte Ärmel, Lederschürze voller Werkzeug, Lupenbrille auf der Stirn. Über dem Rücken trägt er ein Joch mit bunten Glaslampen, eine brennende hält er in der Linken. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, boot, cloth, fist, hairCap, leather, torso } from '../parts/body';
import { belt, cowl, strap } from '../parts/gear';
import { type FaceOpt, facePaint, limbPaint, throat, visage } from '../parts/face';
import { lively } from '../parts/character';
import { C } from '../anim/pose';
import type { Builder } from './index';
import { PI, armBand, box, gold, hoop, iron, lathe, poised, sleeve, trouser, trunk, wood, wrap } from './npcs_parts';
import { gest, stay } from './guests_kit';
import { W } from './desert_kit';

const SHIRT = cloth('#e4d8bb', '#b9a985', { noise: 0.26 }), PANTS = cloth('#4a6a70', '#324a50'), APRON = leather('#8a5f3c', '#5f4029', { noise: 0.3 }), DARK = leather('#4a372a', '#30231b'), SCARF = cloth('#d8a040', '#a0742c'), HAIR = cloth('#33241c', '#5c4231', { noise: 0.3 });
const GLASS: Paint[] = [{ c: '#4fb9b0', c2: '#8fe0d2', raw: true, noise: 0.05, glow: 0.75, ao: false }, { c: '#e3a83e', c2: '#ffd98a', raw: true, noise: 0.05, glow: 0.85, ao: false }, { c: '#7f9fd0', c2: '#b8d0ee', raw: true, noise: 0.05, glow: 0.7, ao: false }];
const FACE: FaceOpt = { tone: '#b98560', deep: '#80553f', warm: '#c67a58', iris: '#4a3526', jaw: 0.95, cheek: 1, gaunt: 0.15, nose: [1.05, 1.05, 0.3], brow: HAIR, browW: 1.15, browTilt: -0.35, lids: 0.05, smile: 0.9, lips: '#a5664f', lit: 1.3 };

/** Glaslampe, hängt vom Ursprung herab: Öse, Haube, bauchiges Glas in Bügeln, Fuß */
function lamp(s: Sculpt, k: number, glass: Paint, sk: string) {
  hoop(s, [0, -0.02 * k, 0], 0.02 * k, 0.005 * k, gold, sk, { n: 8, seg: 4 }); lathe(s, [0, -0.07 * k, 0], [[0.056 * k, -0.02 * k], [0.05 * k, 0], [0.018 * k, 0.034 * k]], gold, sk, { seg: 6 });
  s.loft([[-0.09, 0.04], [-0.13, 0.068], [-0.17, 0.07], [-0.215, 0.034]].map(([y, r]) => ({ p: [0, y! * k, 0] as V3, r: r! * k })), glass, { skin: sk, seg: 7, noOcc: true, caps: false, hatch: 0.3 }); for (let i = 0; i < 3; i++) { const a = i * PI / 1.5 + 0.4, x = Math.sin(a) * k, z = Math.cos(a) * k; s.tube([[x * 0.046, -0.085 * k, z * 0.046], [x * 0.078, -0.15 * k, z * 0.078], [x * 0.036, -0.22 * k, z * 0.036]], 0.0065 * k, gold, { skin: sk, seg: 3, steps: 3, noOcc: true }); } lathe(s, [0, -0.225 * k, 0], [[0.04 * k, -0.014 * k], [0.044 * k, 0], [0.03 * k, 0.014 * k]], gold, sk, { seg: 6 });
}

export const tarik: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.182, hipW: 0.1, spine: 0.14, chest: 0.17, neckH: 0.215, neck: 0.085, head: 0.245, armU: 0.29, armL: 0.275, legU: 0.435, legL: 0.42 })), h = rig.body.hipH, sy = rig.at('neck')[1], hd = rig.at('head'), H = rig.body.head, P = (x: number, y: number, z: number): V3 => [hd[0] + x * H, hd[1] + y * H, hd[2] + z * H];
  // Joch: gebogener Stab quer über den Schultern, Lampen an kurzen Schnüren
  const rod: V3[] = [[-0.56, sy + 0.14, -0.2], [-0.3, sy + 0.3, -0.21], [0, sy + 0.35, -0.21], [0.3, sy + 0.32, -0.21], [0.6, sy + 0.18, -0.2]], hang: V3[] = [[-0.54, sy + 0.13, -0.2], [0.33, sy + 0.29, -0.21], [0.585, sy + 0.17, -0.2]]; hang.forEach((p, i) => rig.chain('lampe' + i, 'chest', [p, [p[0], p[1] - 0.12 - 0.07 * (i % 2), p[2]], [p[0], p[1] - 0.34 - 0.07 * (i % 2), p[2]]], { stiff: 0.03, gravity: 9, drag: 2.2, pad: 0.05 }));
  const own = rig.bone('x_handlampe', 'wpnL', rig.at('wpnL')), v = new THREE.Vector3(), e = new THREE.Euler();
  const s = new Sculpt(rig, detail), form = { chest: 0.94, waist: 0.95, hip: 1, depth: 0.98 }, core = trunk(s, form); torso(s, SHIRT, form); throat(s, facePaint(FACE), 1);
  s.both(() => { trouser(s, PANTS, { r: 0.94, baggy: 0.2 }); boot(s, DARK, { sole: leather('#2a211d'), shaft: 0.36, size: 1.04, cuff: APRON }); arm(s, limbPaint(FACE), { r: 0.94, muscle: 0.8, from: 0.34 }); sleeve(s, SHIRT, { to: 0.52, r0: 0.08, r1: 0.078, puff: 0.2 }); armBand(s, SHIRT, 0.53, 0.082, 0.03); fist(s, limbPaint(FACE), { size: 1.1 }); });
  wrap(s, SHIRT, core, { t0: -0.3, t1: 0.12, az: [0.2, 2 * PI - 0.2], grow: 0.045, flare: 0.05, nu: 12, nv: 2, skin: 'hips' });
  // Schürze mit Brustlatz, Taschen und Werkzeug, Brandflecken am Saum
  wrap(s, APRON, core, { t0: -0.62, t1: 0.82, az: [-0.74, 0.74], grow: 0.055, flare: 0.05, edge: DARK, edgeW: 0.05, nu: 7, nv: 6, skin: 'hips' }); belt(s, DARK, { y: h + 0.07, r: [0.168, 0.158], h: 0.022, buckle: gold }); for (const g of [1, -1]) { strap(s, APRON, [g * 0.085, h + 0.36, 0.15], [g * 0.09, sy - 0.03, 0.05], { w: 0.018, bulge: 0.03 }); strap(s, APRON, [g * 0.09, h + 0.08, -0.14], [-g * 0.09, sy - 0.03, -0.07], { w: 0.018, bulge: 0.06 }); }
  s.at([-0.085, h - 0.07, 0.205], [0.06, -0.35, 0], 1, () => { box(s, [0, 0, 0], [0.056, 0.062, 0.014], DARK, 'hips'); for (const [x, l, p] of [[-0.03, 0.1, iron], [0.0, 0.13, W.wood], [0.03, 0.085, gold]] as const) s.tube([[x, 0.03, 0.002], [x * 1.15, 0.03 + l, 0.004]], 0.011, p, { skin: 'hips', seg: 5, steps: 1, noOcc: true }); }); s.at([0.1, h - 0.06, 0.2], [0.06, 0.4, 0], 1, () => { box(s, [0, 0, 0], [0.05, 0.05, 0.016], DARK, 'hips'); s.cloth((u, v) => [(u - 0.5) * 0.08 + 0.02 * v, 0.055 - v * 0.17, 0.022 + 0.012 * Math.sin(u * 6 + v * 3)], W.linenL, { skin: 'hips', nu: 4, nv: 4, side: 1, thick: 0.01, noOcc: true }); });
  cowl(s, SCARF, { w: 0.7, drop: 0.12, h: 0.05 });
  // Kopf: Locken, Lupenbrille auf die Stirn geschoben
  visage(s, FACE); hairCap(s, HAIR, { r: 1.06, front: 0.0, back: 0.5 }); for (let i = 0; i < 10; i++) { const a = i * 2.4, e = 0.25 + 1.2 * ((i * 0.618) % 1), f = Math.cos(a); if (f > 0.35 && e < 0.7) continue; const q = P(Math.sin(a) * Math.cos(e) * 0.44, 0.56 + Math.sin(e) * 0.5, Math.cos(a) * Math.cos(e) * 0.48 - 0.03); s.ball(q, [0.053, 0.046, 0.053], HAIR, { skin: 'head', seg: 5, rows: 3, noOcc: true }); }
  s.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * PI; return P(Math.sin(a) * 0.47, 0.76 + 0.05 * Math.cos(a), Math.cos(a) * 0.51 - 0.02); }), 0.011, DARK, { skin: 'head', seg: 4, steps: 12, caps: false, flat: 0.6 }); for (const g of [1, -1]) s.at(P(g * 0.2, 0.84, 0.5), [-0.42, g * 0.3, 0], 1, () => { lathe(s, [0, 0, 0], [[0.044, -0.014], [0.048, 0.008], [0.036, 0.03]], gold, 'head', { rot: [PI / 2, 0, 0], seg: 8 }); s.ball([0, 0, 0.03], [0.034, 0.034, 0.012], g > 0 ? W.tq : GLASS[1]!, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }); });
  // Joch samt Lampen, Rückenkorb mit Glasrohren
  s.keep(() => {
    s.tube(rod, (t) => 0.017 + 0.006 * Math.sin(t * PI), wood('#8a6a44', '#604629'), { skin: 'chest', seg: 5, steps: 7 }); for (const x of [-0.08, 0.08]) s.tube([[x, h + 0.3, -0.19], [x * 0.9, sy + 0.1, -0.21], [x * 0.5, sy + 0.34, -0.21]], 0.014, wood(), { skin: 'chest', seg: 4, steps: 3 }); hang.forEach((p, i) => { const l = 0.12 + 0.07 * (i % 2); hoop(s, p, 0.026, 0.007, gold, 'chest', { rot: [0, PI / 2, 0], n: 8, seg: 4 }); s.tube([p, [p[0], p[1] - l, p[2]]], 0.006, W.rope, { skin: 'lampe' + i + '0', seg: 4, steps: 2, noOcc: true }); s.at([p[0], p[1] - l + 0.012, p[2]], [0, i, 0], 1, () => lamp(s, [1.05, 0.8, 1.2][i]!, GLASS[i]!, 'lampe' + i + '1')); });
    s.loft([[-0.02, 0.07], [0.04, 0.095], [0.24, 0.105], [0.26, 0.112], [0.28, 0.1]].map(([y, r]) => ({ p: [0, h + 0.12 + y!, -0.235] as V3, r: [r! * 1.25, r! * 0.85] as [number, number] })), W.straw, { skin: 'chest', seg: 8, caps: true }); for (const [x, l, a] of [[-0.07, 0.2, 0.1], [0.0, 0.14, -0.1], [0.06, 0.24, -0.2]] as const) s.tube([[x, h + 0.38, -0.235], [x - a * l, h + 0.38 + l, -0.25]], 0.017, W.glass, { skin: 'chest', seg: 6, steps: 1, noOcc: true });
  });
  // Rechts ein Putztuch, links die Lampe, an der er gerade arbeitet
  s.held('R', (k) => { s.cloth((u, v) => { const a = u * 2 * PI; return [Math.sin(a) * (0.05 + 0.03 * v), 0.04 - v * 0.17 - 0.03 * Math.sin(a * 2) * v, Math.cos(a) * (0.05 + 0.02 * v) + 0.01]; }, W.linenL, { skin: k, nu: 6, nv: 3, thick: 0.01, noOcc: true, wear: 0.2 }); }); s.keep(() => s.at(rig.at('wpnL'), [0, 0, 0], 1, () => { const k = 'x_handlampe'; hoop(s, [0, 0.0, 0], [0.05, 0.06], 0.008, gold, k, { n: 12, seg: 5 }); s.at([0, -0.045, 0], [0, 0.4, 0], 1, () => lamp(s, 1.25, GLASS[1]!, k)); }));
  rig.lidLean = 0.55; // Lidweg folgt der vorspringenden Wange der Modelldatei
  return lively({ key: 'npc_tarik', geometry: s.finish(), rig, style: 'focus', height: 1.84, bound: 1.7, gait: { sway: 1, bob: 1.1, swing: 0.24, swingR: 0.3 }, opts: { handL: 'up', toeOut: 0.22 },
    life: (c) => { const p = c.P, t = c.t; if (c.clip) return; p[C.head + 1]! += 0.04 * Math.sin(t * 0.9); p[C.hip]! += 0.01 * Math.sin(t * 0.7); p[C.L + 1]! += 0.012 * Math.sin(t * 1.9); },
    extra: (c) => { v.set(0, 0, 1).applyQuaternion(c.S.q[B.chest]!); c.S.q[own]!.setFromEuler(e.set(0.05 * Math.sin(c.t * 1.7) - 0.3 * c.speed * 0.2, Math.atan2(v.x, v.z), 0.06 * Math.sin(c.t * 1.3))); }, // die Lampe hängt immer lotrecht
    rest: [
      gest(4, ...stay({ u: 0.7, L: [-0.12, 0.02, 0.6], dL: [0, 1, 0], R: [0.12, -0.06, 0.6], dR: [0, 1, 0.1], head: [0.2, 0.08, 0.1], chest: [0.05, 0, 0] }, 1.0), { u: 1.3, R: [0.2, 0.02, 0.58] }, { u: 1.6, R: [0.1, -0.1, 0.62] }, { u: 1.9, R: [0.2, 0.02, 0.58] }, { u: 2.2, R: [0.1, -0.1, 0.62] }, ...stay({ u: 2.7, L: [0.1, 0.28, 0.62], R: [-0.2, -0.4, 0.42], head: [-0.18, 0.2, 0.05] }, 3.4, { head: [-0.2, 0.3, 0.1] })), // putzt die Lampe und hält sie prüfend hoch
      gest(3.4, ...stay({ u: 0.6, R: [0.14, 0.42, 0.4], dR: [0.2, 1, 0], head: [0.1, 0, 0], chest: [0.02, 0, 0] }, 1.0, { R: [0.14, 0.36, 0.42] }), ...stay({ u: 1.5, L: [-0.1, 0.12, 0.52], head: [0.22, 0.05, -0.12], R: [0.12, 0.38, 0.4] }, 2.4, { head: [0.24, 0.08, 0.12] }), { u: 2.7, R: [0.12, 0.44, 0.38] }), // rückt die Lupenbrille zurecht und sieht ganz genau hin
      gest(3.6, { u: 0.5, head: [-0.12, -0.5, 0.05], chest: [0, -0.1, 0] }, ...stay({ u: 0.9, R: [-0.5, 0.4, 0.3], dR: [-0.3, 1, 0], head: [-0.24, -0.62, 0.05], chest: [-0.06, -0.12, 0] }, 1.6, { R: [-0.44, 0.44, 0.34] }), { u: 2.1, R: [-0.24, -0.3, 0.5], head: [0.02, 0.2, 0] }, { u: 2.5, R: [-0.3, -0.1, 0.6], head: [0.1, 0.05, -0.05] }, { u: 2.8, head: [-0.02, 0.05, 0.05] }), // tippt eine Lampe am Joch an und nickt zufrieden
    ],
    ...poised({ hip: [-0.02, -0.02, 0], hipR: [0, -0.06, 0.02], spine: [0.02, 0, -0.01], chest: [0.02, -0.02, -0.01], head: [-0.02, 0.06, 0.05], R: [-0.16, -0.62, 0.34], dR: [0.1, 0.4, 0.9], L: [0.12, -0.34, 0.56], dL: [0, 1, 0.05], fR: [-0.03, 0, 0.04], fL: [0.04, 0, -0.02] }, { L: [0.02, 0.0, 0.72], R: [-0.4, -0.26, 0.56], dR: [-0.3, 0.6, 0.8], head: [-0.06, 0.1, -0.06], chest: [-0.02, 0.05, 0] }, 3, { R: [-0.56, -0.12, 0.46], head: [0.06, -0.08, 0.08] }) }, { seed: 6.4, smile: 0.5, beam: 0.95, lids: 0.04, brows: 0.25, tilt: 0.15, gaze: 1.2 });
};
